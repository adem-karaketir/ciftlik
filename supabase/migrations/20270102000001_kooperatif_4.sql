-- =====================================================================
-- Agrovia – Sürüm 3.88: Kooperatif–çiftlik entegrasyonu (Bölüm 43.5.13 adım 1'in kalanı ve adım 2)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
-- ÖNCE 20261231000001_kooperatif.sql, 20261231000002_kooperatif_2.sql ve 20261231000003_kooperatif_3.sql çalıştırılmış olmalı.
--
-- 1) Tek kooperatif: bir çiftlik süt için aynı anda yalnız BİR kooperatif üyeliğine bağlanabilir.
-- 2) Bağlı süt modu: çiftlik kooperatife bağlıyken (bagli_sut) kooperatifin girdiği süt, çiftçinin karnesine
--    KENDİLİĞİNDEN ve TEK KEZ süt teslimatı olarak yazılır (milk_deliveries.koop_uye_id dolu; cari satırı mevcut
--    tetikleyiciyle oluşur). Kooperatif kaydı düzeltir veya silerse teslimat da iptal kaydı + yeni kayıtla düzelir.
--    Fiyat: kooperatifin o ayki fiyatı; yoksa çiftçinin fiyat listesindeki süt fiyatı; ikisi de yoksa o gün yazılmaz.
--    Çiftçinin o gün kendi girdiği teslimat varsa dokunulmaz (çift sayım olmaz). Abonelik salt okunur veya ay kapalıysa
--    yazılamaz; kooperatifin kaydı yine kaydedilir, çiftçi sonradan elle aktarabilir.
--    Kooperatifin yazdığı teslimatı çiftçi silemez (bağlıyken); yanlışsa itiraz eder.
--    Yeni bağlanan çiftlikte bağlı mod açık başlar; son 60 günün kayıtları da karneye yazılır.
-- 3) Ayrı tutulan süt uyarısı: çiftçi (sahip/yönetici) bir gün için "ilaçlı, ayrı tutulan süt var" bildirebilir;
--    kooperatif yalnız bu uyarıyı görür (hayvan, ilaç, hastalık bilgisi gitmez).
-- Kooperatif çiftçinin hiçbir kaydını (hayvan, süt günlüğü, para) GÖRMEZ; bu dosya böyle bir erişim vermez.
-- Uygulama bu dosya çalıştırılmadan da eskisi gibi çalışır ("karneye aktar" düğmesiyle).
-- =====================================================================

-- ---------------- 1) Tek kooperatif ----------------
create or replace function public._koop_tek_ciftlik() returns trigger
language plpgsql security definer set search_path = public as $$
declare v text;
begin
  if new.farm_id is null then return new; end if;
  if tg_op = 'UPDATE' and old.farm_id is not distinct from new.farm_id then return new; end if;
  select k.ad into v from public.kooperatif_uyeleri u join public.kooperatifler k on k.id = u.kooperatif_id
  where u.farm_id = new.farm_id and u.id <> new.id limit 1;
  if v is not null then
    raise exception 'Çiftliğiniz zaten % kooperatifine bağlı. Süt için aynı anda yalnız bir kooperatife bağlanabilirsiniz; önce Ayarlar › Kooperatifim''den o bağlantıyı kaldırın.', v using errcode = '23505';
  end if;
  return new;
end $$;
drop trigger if exists kooperatif_uyeleri_tek_ciftlik on public.kooperatif_uyeleri;
create trigger kooperatif_uyeleri_tek_ciftlik before insert or update of farm_id on public.kooperatif_uyeleri
  for each row execute function public._koop_tek_ciftlik();

-- ---------------- 2) Bağlı süt modu ----------------
alter table public.kooperatif_uyeleri add column if not exists bagli_sut boolean not null default false;
alter table public.milk_deliveries add column if not exists koop_uye_id uuid references public.kooperatif_uyeleri(id) on delete set null;
create index if not exists milk_deliveries_koop on public.milk_deliveries (koop_uye_id, tarih) where koop_uye_id is not null;

-- Bir üye ve gün için karnedeki teslimatı kooperatif kaydına eşitler
create or replace function public._koop_karne_senk(p_uye uuid, p_tarih date) returns void
language plpgsql security definer set search_path = public as $$
declare u record; v_kg numeric; v_fiyat numeric; v_kgl numeric; d record;
begin
  select ku.id, ku.farm_id, ku.bagli_sut, ku.kooperatif_id, k.ad as koop_ad into u
  from public.kooperatif_uyeleri ku join public.kooperatifler k on k.id = ku.kooperatif_id where ku.id = p_uye;
  if u.id is null or u.farm_id is null or not u.bagli_sut or p_tarih > current_date then return; end if;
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

create or replace function public._koop_sut_karne_trg() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then perform public._koop_karne_senk(old.uye_id, old.tarih); return null; end if;
  if tg_op = 'UPDATE' and (old.uye_id <> new.uye_id or old.tarih <> new.tarih) then perform public._koop_karne_senk(old.uye_id, old.tarih); end if;
  perform public._koop_karne_senk(new.uye_id, new.tarih);
  return null;
end $$;
drop trigger if exists kooperatif_sut_karne on public.kooperatif_sut;
create trigger kooperatif_sut_karne after insert or update or delete on public.kooperatif_sut
  for each row execute function public._koop_sut_karne_trg();

-- Ay fiyatı girilince/değişince o ayın bağlı kayıtları yeniden eşitlenir
create or replace function public._koop_fiyat_karne_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record; v_koop uuid := coalesce(new.kooperatif_id, old.kooperatif_id); v_ay date := coalesce(new.ay, old.ay);
begin
  for r in select s.uye_id, s.tarih from public.kooperatif_sut s join public.kooperatif_uyeleri u on u.id = s.uye_id
           where s.kooperatif_id = v_koop and u.farm_id is not null and u.bagli_sut
             and s.tarih >= v_ay and s.tarih < (v_ay + interval '1 month')::date
  loop perform public._koop_karne_senk(r.uye_id, r.tarih); end loop;
  return null;
end $$;
drop trigger if exists kooperatif_fiyat_karne on public.kooperatif_fiyatlari;
create trigger kooperatif_fiyat_karne after insert or update or delete on public.kooperatif_fiyatlari
  for each row execute function public._koop_fiyat_karne_trg();

-- Bağlıyken kooperatifin yazdığı teslimatı çiftçi silemez (kooperatif düzeltince kendiliğinden düzelir)
create or replace function public._koop_teslimat_koru() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.koop_uye_id is null or current_setting('agrovia.koop_senk', true) = '1' or current_setting('agrovia.temizlik', true) = 'acik' then return old; end if;
  if exists (select 1 from public.kooperatif_uyeleri where id = old.koop_uye_id and farm_id = old.farm_id and bagli_sut) then
    raise exception 'Bu teslimatı kooperatif girdi; kooperatif kaydı düzeltirse karneniz de kendiliğinden düzelir. Kayıt yanlışsa Süt sayfasından itiraz edin.' using errcode = '42501';
  end if;
  return old;
end $$;
drop trigger if exists milk_deliveries_koop_koru on public.milk_deliveries;
create trigger milk_deliveries_koop_koru before delete on public.milk_deliveries
  for each row execute function public._koop_teslimat_koru();

-- Kooperatifin yazdığı günün üstüne çiftçi elle teslimat giremez (çift sayım olmasın)
create or replace function public._koop_teslimat_cift() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.koop_uye_id is not null or new.is_demo then return new; end if;
  if exists (select 1 from public.milk_deliveries d join public.kooperatif_uyeleri u on u.id = d.koop_uye_id
             where d.farm_id = new.farm_id and d.tarih = new.tarih and u.farm_id = new.farm_id and u.bagli_sut) then
    raise exception 'Bu günün süt teslimatını kooperatif girdi; karnenizde zaten var. Miktar yanlışsa Süt sayfasından kooperatif kaydına itiraz edin.' using errcode = '23505';
  end if;
  return new;
end $$;
drop trigger if exists milk_deliveries_koop_cift on public.milk_deliveries;
create trigger milk_deliveries_koop_cift before insert on public.milk_deliveries
  for each row execute function public._koop_teslimat_cift();

-- Son 60 günün kayıtlarını eşitler (bağlanınca / bağlı mod açılınca)
create or replace function public._koop_karne_geriye(p_uye uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select tarih from public.kooperatif_sut where uye_id = p_uye and tarih >= current_date - 60 order by tarih
  loop perform public._koop_karne_senk(p_uye, r.tarih); end loop;
end $$;
revoke all on function public._koop_karne_geriye(uuid) from public, anon, authenticated;

-- Çiftlik sahibi bağlı modu açar/kapatır. Kapatınca karnedeki teslimatlar silinmez.
create or replace function public.kooperatif_bagli_sut(p_uye uuid, p_acik boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_farm uuid := public._sahip_ciftlik();
begin
  if v_farm is null then raise exception 'Bu ayarı yalnız çiftlik sahibi değiştirebilir.' using errcode = '42501'; end if;
  update public.kooperatif_uyeleri set bagli_sut = coalesce(p_acik, false) where id = p_uye and farm_id = v_farm;
  if not found then raise exception 'Bu kooperatif kaydı çiftliğinize bağlı değil.' using errcode = '42501'; end if;
  if p_acik then perform public._koop_karne_geriye(p_uye); end if;
end $$;
revoke all on function public.kooperatif_bagli_sut(uuid, boolean) from public, anon;
grant execute on function public.kooperatif_bagli_sut(uuid, boolean) to authenticated;

-- Bağlanma: bağlı mod açık başlar ve son 60 gün karneye yazılır (Sürüm 3.77'deki işlevin yerine)
create or replace function public.kooperatif_baglan(p_kod text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_farm uuid := public._sahip_ciftlik(); v_kod text; u record;
begin
  if v_farm is null then raise exception 'Kooperatife yalnız çiftlik sahibi bağlanabilir.' using errcode = '42501'; end if;
  if (select count(*) from public.kooperatif_kod_denemeleri where user_id = auth.uid() and zaman > now() - interval '1 hour') >= 10 then
    raise exception 'Çok fazla yanlış davet kodu denendi. Bir saat sonra tekrar deneyin.' using errcode = '54000';
  end if;
  v_kod := upper(regexp_replace(coalesce(p_kod, ''), '[^A-Za-z0-9]', '', 'g'));
  if length(v_kod) <> 6 then raise exception 'Davet kodu 6 karakterdir (ör. K7M-4PX).' using errcode = '22023'; end if;
  v_kod := substr(v_kod, 1, 3) || '-' || substr(v_kod, 4, 3);
  select ku.id, ku.uye_no, ku.ad, ku.farm_id, ku.aktif, k.ad as koop_ad, k.aktif as koop_aktif into u
  from public.kooperatif_uyeleri ku join public.kooperatifler k on k.id = ku.kooperatif_id where ku.davet_kodu = v_kod;
  if u.id is null or not u.koop_aktif or not u.aktif then
    insert into public.kooperatif_kod_denemeleri (user_id) values (auth.uid());
    delete from public.kooperatif_kod_denemeleri where zaman < now() - interval '1 day';
    return jsonb_build_object('hata', 'Bu davet kodu bulunamadı. Kodu kooperatifinizden kontrol edin.');
  end if;
  if u.farm_id is not null and u.farm_id <> v_farm then raise exception 'Bu davet kodu başka bir çiftliğe bağlı. Kooperatifinizle görüşün.' using errcode = '42501'; end if;
  update public.kooperatif_uyeleri set farm_id = v_farm, bagli_sut = true where id = u.id;
  perform public._koop_karne_geriye(u.id);
  return jsonb_build_object('kooperatif', u.koop_ad, 'uye_no', u.uye_no, 'ad', u.ad, 'bagli_sut', true);
end $$;
revoke all on function public.kooperatif_baglan(text) from public, anon;
grant execute on function public.kooperatif_baglan(text) to authenticated;

create or replace function public.kooperatif_ayril(p_uye uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_farm uuid := public._sahip_ciftlik();
begin
  if v_farm is null then raise exception 'Bu işlemi yalnız çiftlik sahibi yapabilir.' using errcode = '42501'; end if;
  update public.kooperatif_uyeleri set farm_id = null, bagli_sut = false where id = p_uye and farm_id = v_farm;
end $$;
revoke all on function public.kooperatif_ayril(uuid) from public, anon;
grant execute on function public.kooperatif_ayril(uuid) to authenticated;

-- Çiftçinin üyelik listesi bağlı mod bilgisini de döndürür (dönüş tipi değiştiği için önce kaldırılır)
drop function if exists public.ciftci_kooperatiflerim(uuid);
create function public.ciftci_kooperatiflerim(p_farm uuid) returns table (uye_id uuid, kooperatif text, il text, ilce text, uye_no text, ad text, bagli_sut boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.farm_members m where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif) then
    raise exception 'Bu çiftliğe erişiminiz yok.' using errcode = '42501';
  end if;
  return query select ku.id, k.ad, k.il, k.ilce, ku.uye_no, ku.ad, ku.bagli_sut from public.kooperatif_uyeleri ku
    join public.kooperatifler k on k.id = ku.kooperatif_id where ku.farm_id = p_farm and k.aktif order by k.ad;
end $$;
revoke all on function public.ciftci_kooperatiflerim(uuid) from public, anon;
grant execute on function public.ciftci_kooperatiflerim(uuid) to authenticated;

-- ---------------- 3) Ayrı tutulan süt uyarısı ----------------
create table if not exists public.kooperatif_ayri_sut (
  uye_id uuid not null references public.kooperatif_uyeleri(id) on delete cascade,
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  tarih date not null,
  bildirme timestamptz not null default now(),
  primary key (uye_id, tarih)
);
create index if not exists kooperatif_ayri_sut_koop on public.kooperatif_ayri_sut (kooperatif_id, tarih);
alter table public.kooperatif_ayri_sut enable row level security;
revoke all on public.kooperatif_ayri_sut from anon, authenticated;
grant select on public.kooperatif_ayri_sut to authenticated;
drop policy if exists koop_ayri_sut_oku on public.kooperatif_ayri_sut;
create policy koop_ayri_sut_oku on public.kooperatif_ayri_sut for select to authenticated using (public.kooperatif_yetkili_mi(kooperatif_id));

-- Çiftçi (sahip veya yönetici) dün, bugün veya yarın için bildirir ya da geri alır
create or replace function public.ciftci_ayri_sut_bildir(p_farm uuid, p_tarih date, p_var boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.yonetici_mi(p_farm) then raise exception 'Bu bildirimi çiftlik sahibi veya yönetici yapabilir.' using errcode = '42501'; end if;
  if p_tarih is null or p_tarih < current_date - 1 or p_tarih > current_date + 1 then raise exception 'Yalnız dün, bugün veya yarın için bildirilebilir.' using errcode = '22023'; end if;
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
    where ku.farm_id = p_farm and a.tarih >= current_date - 1 order by a.tarih;
end $$;
revoke all on function public.ciftci_ayri_sut_gunleri(uuid) from public, anon;
grant execute on function public.ciftci_ayri_sut_gunleri(uuid) to authenticated;
