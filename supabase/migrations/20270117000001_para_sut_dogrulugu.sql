-- Agrovia 49. veritabanı dosyası (Sürüm 4.13) – para ve süt doğruluğu (DUET raporu 2, Paket 1).
-- 1) Kooperatifin fiyatı henüz girilmemiş ayda ölçtüğü süt de çiftçinin karnesine (teslimat) yazılır: tank
--    boşalır, tutar "fiyat bekleniyor" kalır; fiyat girilince teslimat fiyatlı olarak yeniden yazılır ve cariye geçer.
-- 2) Teslimatın kilo, fiyat, tarih veya işletmesi sonradan değiştirilemez (cari ile tutarsızlık olmasın); düzeltme = sil + yeniden gir.
-- 3) Süt toplayıcının tarih sınırı (bugün ve önceki iki gün) doğrudan tabloya yazmada da geçerli.
-- 4) Kooperatiften yem alımının cari açıklaması "20 torba" (önceden "20.0 torba").
-- Tekrar çalıştırılabilir. 48. dosyadan sonra çalıştırılır.

-- ---------- 1) Fiyatsız kooperatif teslimatı ----------
alter table public.milk_deliveries alter column birim_fiyat drop not null;
alter table public.milk_deliveries drop constraint if exists milk_deliveries_birim_fiyat_check;
alter table public.milk_deliveries add constraint milk_deliveries_birim_fiyat_check
  check (case when birim_fiyat is null then koop_uye_id is not null else birim_fiyat > 0 end);

-- Teslimat → kooperatif carisi: fiyatsız (kooperatif ölçümü) teslimat cariye yazılmaz; silinirken cari satırı varsa ters kayıt atılır
create or replace function public.teslimat_cari() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_ilk uuid;
begin
  if tg_op = 'INSERT' then
    if new.birim_fiyat is null then return new; end if;
    insert into public.coop_ledger (farm_id, tarih, tur, aciklama, miktar, birim, birim_fiyat, tutar, kaynak_tablo, kaynak_id, is_demo)
    values (new.farm_id, new.tarih, 'sut', 'Süt teslimatı (' || new.alici || ')', new.kabul_kg, 'kg', new.birim_fiyat, new.tutar, 'milk_deliveries', new.id, new.is_demo)
    on conflict (kaynak_tablo, kaynak_id) where kaynak_id is not null do nothing;
    return new;
  end if;
  if old.is_demo then return old; end if;
  select id into v_ilk from public.coop_ledger where kaynak_tablo = 'milk_deliveries' and kaynak_id = old.id;
  if v_ilk is not null then
    insert into public.coop_ledger (farm_id, tarih, tur, aciklama, miktar, birim, birim_fiyat, tutar, kaynak_tablo, kaynak_id, ters_kayit_id)
    values (old.farm_id, old.tarih, 'sut', 'Süt teslimatı iptali', -old.kabul_kg, 'kg', old.birim_fiyat, -old.tutar, 'milk_deliveries_iptal', old.id, v_ilk);
  end if;
  return old;
end $$;
revoke all on function public.teslimat_cari() from public, anon, authenticated;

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
  if d.id is not null and v_kg is not null and d.kabul_kg = round(v_kg, 1) and d.birim_fiyat is not distinct from round(v_fiyat, 2) then return; end if;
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

-- Fiyatı girilmemiş aylardaki bağlı üyelerin son 60 günü bir kez eşitlenir (teslimatı eksik kalan günler yazılır)
do $$
declare r record;
begin
  for r in select distinct s.uye_id, s.tarih from public.kooperatif_sut s join public.kooperatif_uyeleri u on u.id = s.uye_id
           where u.bagli_sut and u.farm_id is not null and s.tarih >= public._tr_bugun() - 60
             and not exists (select 1 from public.milk_deliveries d where d.farm_id = u.farm_id and d.tarih = s.tarih)
  loop perform public._koop_karne_senk(r.uye_id, r.tarih); end loop;
end $$;

-- ---------- 2) Teslimat değiştirilemez ----------
create or replace function public._teslimat_degismez() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.kabul_kg, new.teslim_kg, new.birim_fiyat, new.tarih, new.farm_id) is distinct from (old.kabul_kg, old.teslim_kg, old.birim_fiyat, old.tarih, old.farm_id) then
    raise exception 'Teslimatın kilosu, fiyatı veya tarihi değiştirilemez; kaydı silip yeniden girin (kooperatif carisi buna göre düzelir).' using errcode = '42501';
  end if;
  return new;
end $$;
revoke all on function public._teslimat_degismez() from public, anon, authenticated;
drop trigger if exists milk_deliveries_degismez on public.milk_deliveries;
create trigger milk_deliveries_degismez before update on public.milk_deliveries for each row execute function public._teslimat_degismez();

-- ---------- 3) Süt toplayıcı tarih sınırı tabloda da ----------
create or replace function public._koop_sut_kontrol() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.kooperatif_uyeleri u where u.id = new.uye_id and u.kooperatif_id = new.kooperatif_id) then
    raise exception 'Üye bu kooperatife ait değil.' using errcode = '42501';
  end if;
  if auth.uid() is not null and not public.kooperatif_yonetici_mi(new.kooperatif_id)
     and (new.tarih > public._tr_bugun() or new.tarih < public._tr_bugun() - 2) then
    raise exception 'Süt toplayıcı yalnız bugünün ve önceki iki günün sütünü girebilir; daha eski kayıtları kooperatif yöneticisi girer.' using errcode = '42501';
  end if;
  new.guncelleyen := auth.uid(); new.guncelleme := now();
  return new;
end $$;
revoke all on function public._koop_sut_kontrol() from public, anon, authenticated;

-- ---------- 4) "20 torba" ----------
create or replace function public.yem_alim_cari() returns trigger
language plpgsql security definer set search_path = public as $$
declare f public.feeds; l public.coop_ledger; v_tutar numeric;
begin
  if new.tur <> 'alim' then return new; end if;
  if new.ters_kayit_id is not null then
    -- İptal: asıl alımın cari satırı varsa ters kaydı yazılır
    select * into l from public.coop_ledger where kaynak_tablo = 'stock_movements' and kaynak_id = new.ters_kayit_id;
    if found then
      insert into public.coop_ledger (farm_id, tarih, tur, aciklama, miktar, birim, birim_fiyat, tutar, yem_urunu, kaynak_tablo, kaynak_id, ters_kayit_id, is_demo)
      values (new.farm_id, new.tarih, 'yem', 'İptal: ' || l.aciklama, -l.miktar, l.birim, l.birim_fiyat, -l.tutar, l.yem_urunu, 'stock_movements', new.id, l.id, l.is_demo);
    end if;
    return new;
  end if;
  if coalesce(new.tedarikci, '') <> 'Kooperatif' then return new; end if;
  select * into f from public.feeds where id = new.feed_id;
  v_tutar := coalesce(new.torba_adet * new.torba_fiyat, new.kg * new.birim_fiyat_kg);
  if v_tutar is null or v_tutar <= 0 then raise exception 'Kooperatiften alınan yemin fiyatını girin (cariye borç yazılacak).'; end if;
  insert into public.coop_ledger (farm_id, tarih, tur, aciklama, miktar, birim, birim_fiyat, tutar, yem_urunu, kaynak_tablo, kaynak_id, is_demo)
  values (new.farm_id, new.tarih, 'yem',
          'Yem alımı – ' || f.ad || case when new.torba_adet is not null then ' (' || rtrim(to_char(new.torba_adet, 'FM999999990.99'), '.') || ' torba)' else '' end,
          coalesce(new.torba_adet, new.kg), case when new.torba_adet is not null then 'torba' else 'kg' end,
          coalesce(new.torba_fiyat, new.birim_fiyat_kg), -round(v_tutar, 2), f.fiyat_urunu, 'stock_movements', new.id, new.is_demo)
  on conflict (kaynak_tablo, kaynak_id) where kaynak_id is not null do nothing;
  return new;
end $$;
revoke all on function public.yem_alim_cari() from public, anon, authenticated;
