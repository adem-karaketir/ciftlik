-- Agrovia 35. veritabanı dosyası (Sürüm 3.89) – kooperatif sütünde Türkiye tarihi.
-- Sorun: 34. dosyadaki eşitleme "bugün"ü veritabanının saatine (UTC) göre alıyordu. Türkiye'de gece 00:00–03:00
-- arasında kooperatifin girdiği yeni günün sütü "ileri tarih" sayılıp çiftçinin karnesine yazılmıyordu.
-- Çözüm: bugün her yerde Türkiye saatine göre (Europe/Istanbul) alınır; son 7 günün bağlı kayıtları yeniden eşitlenir.
-- Tekrar çalıştırılabilir. 34. dosyadan sonra çalıştırılır.

create or replace function public._tr_bugun() returns date
language sql stable set search_path = public as $$ select (now() at time zone 'Europe/Istanbul')::date $$;
grant execute on function public._tr_bugun() to authenticated;

create or replace function public._koop_karne_senk(p_uye uuid, p_tarih date) returns void
language plpgsql security definer set search_path = public as $$
declare u record; v_kg numeric; v_fiyat numeric; v_kgl numeric; d record;
begin
  select ku.id, ku.farm_id, ku.bagli_sut, ku.kooperatif_id, k.ad as koop_ad into u
  from public.kooperatif_uyeleri ku join public.kooperatifler k on k.id = ku.kooperatif_id where ku.id = p_uye;
  if u.id is null or u.farm_id is null or not u.bagli_sut or p_tarih > public._tr_bugun() then return; end if;
  -- Çiftçinin o gün kendi girdiği (veya elle aktardığı) teslimat varsa dokunulmaz
  if exists (select 1 from public.milk_deliveries where farm_id = u.farm_id and tarih = p_tarih and koop_uye_id is null) then return; end if;
  select kg into v_kg from public.kooperatif_sut where uye_id = p_uye and tarih = p_tarih;
  select fiyat into v_fiyat from public.kooperatif_fiyatlari where kooperatif_id = u.kooperatif_id and ay = date_trunc('month', p_tarih)::date;
  if v_fiyat is null then
    select fiyat into v_fiyat from public.price_entries where farm_id = u.farm_id and urun = 'sut' and gecerlilik <= p_tarih order by gecerlilik desc limit 1;
  end if;
  select * into d from public.milk_deliveries where farm_id = u.farm_id and tarih = p_tarih and koop_uye_id = p_uye order by created_at desc limit 1;
  if v_kg is not null and v_fiyat is null then return; end if; -- fiyat yok: dokunma (fiyat girilince yazılır)
  if d.id is not null and v_kg is not null and d.kabul_kg = round(v_kg, 1) and d.birim_fiyat = round(v_fiyat, 2) then return; end if;
  if d.id is null and v_kg is null then return; end if;
  begin
    perform set_config('agrovia.koop_senk', '1', true);
    if d.id is not null then delete from public.milk_deliveries where id = d.id; end if;
    if v_kg is not null then
      select kg_l into v_kgl from public.farm_settings where farm_id = u.farm_id;
      insert into public.milk_deliveries (farm_id, tarih, alici, teslim_kg, kabul_kg, kg_l, birim_fiyat, notlar, koop_uye_id, created_by)
      values (u.farm_id, p_tarih, u.koop_ad, round(v_kg, 1), round(v_kg, 1), coalesce(v_kgl, 1.03), round(v_fiyat, 2), 'Kooperatif ölçümü', p_uye, null);
    end if;
    perform set_config('agrovia.koop_senk', '', true);
  exception when others then
    -- abonelik salt okunur, kapalı ay vb.: karneye yazılamadı; kooperatifin kaydı etkilenmez
    perform set_config('agrovia.koop_senk', '', true);
  end;
end $$;
revoke all on function public._koop_karne_senk(uuid, date) from public, anon, authenticated;

create or replace function public._koop_karne_geriye(p_uye uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select tarih from public.kooperatif_sut where uye_id = p_uye and tarih >= public._tr_bugun() - 60 order by tarih
  loop perform public._koop_karne_senk(p_uye, r.tarih); end loop;
end $$;
revoke all on function public._koop_karne_geriye(uuid) from public, anon, authenticated;

create or replace function public.ciftci_ayri_sut_bildir(p_farm uuid, p_tarih date, p_var boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.yonetici_mi(p_farm) then raise exception 'Bu bildirimi çiftlik sahibi veya yönetici yapabilir.' using errcode = '42501'; end if;
  if p_tarih is null or p_tarih < public._tr_bugun() - 1 or p_tarih > public._tr_bugun() + 1 then raise exception 'Yalnız dün, bugün veya yarın için bildirilebilir.' using errcode = '22023'; end if;
  if p_var then
    insert into public.kooperatif_ayri_sut (uye_id, kooperatif_id, tarih)
    select ku.id, ku.kooperatif_id, p_tarih from public.kooperatif_uyeleri ku join public.kooperatifler k on k.id = ku.kooperatif_id
    where ku.farm_id = p_farm and k.aktif
    on conflict (uye_id, tarih) do update set bildirme = now();
  else
    delete from public.kooperatif_ayri_sut a using public.kooperatif_uyeleri ku where a.uye_id = ku.id and ku.farm_id = p_farm and a.tarih = p_tarih;
  end if;
end $$;
revoke all on function public.ciftci_ayri_sut_bildir(uuid, date, boolean) from public, anon;
grant execute on function public.ciftci_ayri_sut_bildir(uuid, date, boolean) to authenticated;

create or replace function public.ciftci_ayri_sut_gunleri(p_farm uuid) returns table (tarih date)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.uye_mi(p_farm) then raise exception 'Bu çiftliğe erişiminiz yok.' using errcode = '42501'; end if;
  return query select distinct a.tarih from public.kooperatif_ayri_sut a join public.kooperatif_uyeleri ku on ku.id = a.uye_id
    where ku.farm_id = p_farm and a.tarih >= public._tr_bugun() - 1 order by a.tarih;
end $$;
revoke all on function public.ciftci_ayri_sut_gunleri(uuid) from public, anon;
grant execute on function public.ciftci_ayri_sut_gunleri(uuid) to authenticated;

-- Çiftçi süt fiyatını girince/değiştirince: kooperatif fiyatı olmayan günler bu fiyatla karneye yazılır (son 60 gün)
create or replace function public._koop_ciftci_fiyat_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_farm uuid := coalesce(new.farm_id, old.farm_id); v_bas date; r record;
begin
  if coalesce(new.urun, old.urun)::text <> 'sut' then return null; end if;
  v_bas := greatest(least(coalesce(new.gecerlilik, old.gecerlilik), coalesce(old.gecerlilik, new.gecerlilik)), public._tr_bugun() - 60);
  for r in select s.uye_id, s.tarih from public.kooperatif_sut s join public.kooperatif_uyeleri u on u.id = s.uye_id
           where u.farm_id = v_farm and u.bagli_sut and s.tarih >= v_bas loop
    perform public._koop_karne_senk(r.uye_id, r.tarih);
  end loop;
  return null;
exception when others then return null;
end $$;
revoke all on function public._koop_ciftci_fiyat_trg() from public, anon, authenticated;
drop trigger if exists price_entries_koop_karne on public.price_entries;
create trigger price_entries_koop_karne after insert or update or delete on public.price_entries
  for each row execute function public._koop_ciftci_fiyat_trg();

-- Son 7 günün bağlı üye kayıtlarını yeniden eşitle (atlanmış günler yazılır; aynı olanlara dokunulmaz)
do $$
declare r record;
begin
  for r in select s.uye_id, s.tarih from public.kooperatif_sut s join public.kooperatif_uyeleri u on u.id = s.uye_id
           where u.bagli_sut and u.farm_id is not null and s.tarih >= public._tr_bugun() - 7 loop
    perform public._koop_karne_senk(r.uye_id, r.tarih);
  end loop;
end $$;
