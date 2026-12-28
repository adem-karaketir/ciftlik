-- Agrovia 90. veritabanı dosyası (Sürüm 5.31) – Ücretsiz paket ve kooperatife ücretsiz deneme.
-- İşletme sahibinin kararı (28 Aralık 2026): 20 hayvana kadar çiftçiye süresiz ücretsiz; kooperatife 60 gün ücretsiz deneme.
--
-- * plans: "Ücretsiz" paket (20 hayvan, 2 kullanıcı). Küçük 50 / 3, Orta 150 / 5, Büyük 300 / 10.
-- * abonelik_etkin: süresi biten işletmenin aktif hayvanı 20 veya azsa salt okunur olmaz, 'ucretsiz' durumunda sürer.
--   Hayvan ve kullanıcı sınırı o durumda Ücretsiz paketinkidir. Beta, deneme, ücretli ve kurucu işletmeler değişmez.
-- * Kooperatifin yazdığı süt, çiftçinin aboneliği bitmiş olsa da karnesine geçer (üye çiftçi kooperatif hesabı için ödemez).
-- * kooperatif_abonelik: beta kapalıyken 60 gün, ilk süt alımıyla başlar. Beta açıkken kooperatif paneli ücretsizdir; beta kapanınca
--   süt almaya başlamış kooperatiflere o günden 60 gün verilir. Süre bitince panel salt okunur olur, kayıt silinmez.
-- Tekrar çalıştırılabilir. 89. dosyadan sonra. Uygulama bu dosya çalıştırılmadan da çalışır.

-- ---------------- 1) Paketler ----------------
insert into public.plans (kod, ad, hayvan_limit, kullanici_limit, aylik_fiyat, yillik_fiyat, aciklama, satista, sira) values
  ('ucretsiz', 'Ücretsiz', 20, 2, 0, 0, '20 hayvana kadar, 2 kullanıcı, tüm özellikler; süresiz', true, 1)
on conflict (kod) do update set ad = excluded.ad, hayvan_limit = excluded.hayvan_limit, kullanici_limit = excluded.kullanici_limit,
  aylik_fiyat = excluded.aylik_fiyat, yillik_fiyat = excluded.yillik_fiyat, aciklama = excluded.aciklama, satista = excluded.satista, sira = excluded.sira;
-- Fiyatlar KDV dahil (işletme sahibinin onayı, 28 Aralık 2026)
update public.plans set hayvan_limit = 50, kullanici_limit = 3, aylik_fiyat = 149, yillik_fiyat = 1490, aciklama = '50 hayvana kadar, 3 kullanıcı, tüm özellikler', sira = 2 where kod = 'kucuk';
update public.plans set hayvan_limit = 150, kullanici_limit = 5, aylik_fiyat = 399, yillik_fiyat = 3990, aciklama = '150 hayvana kadar, 5 kullanıcı, tüm özellikler', sira = 3 where kod = 'orta';
update public.plans set aylik_fiyat = 699, yillik_fiyat = 6990, sira = 4 where kod = 'buyuk';
update public.plans set sira = 5, aciklama = '300''den fazla hayvan; teklif ile' where kod = 'kurumsal';

-- ---------------- 2) Çiftlik: süre bitince 20 hayvana kadar ücretsiz ----------------
create or replace function public._ucretsize_uygun(p_farm uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select (select count(*) from public.animals where farm_id = p_farm and yasam = 'Aktif' and not is_demo)
      <= coalesce((select hayvan_limit from public.plans where kod = 'ucretsiz'), 20)
$$;
revoke all on function public._ucretsize_uygun(uuid) from public, anon, authenticated;

create or replace function public.abonelik_etkin(p_farm uuid, out durum text, out yazma boolean)
language plpgsql stable security definer set search_path = public as $$
declare s public.subscriptions;
begin
  select * into s from public.subscriptions where farm_id = p_farm;
  if not found or s.plan_kod = 'kurucu' then durum := 'aktif'; yazma := true; return; end if;
  if s.plan_kod = 'deneme' and public.beta_acik() then durum := 'beta'; yazma := true; return; end if;
  if s.plan_kod = 'ucretsiz' then durum := 'sona_erdi';                     -- süresi yoktur; aşağıda hayvan sayısına bakılır
  elsif s.durum = 'deneme' then
    if s.bitis is null or s.bitis > now() then durum := 'deneme'; else durum := 'sona_erdi'; end if;
  elsif s.bitis is null or s.bitis > now() then durum := 'aktif';           -- iptal edilen abonelik, ödenmiş dönem bitene kadar sürer
  elsif s.durum = 'aktif' and s.bitis + interval '7 days' > now() then durum := 'gecikmede';
  else durum := 'sona_erdi';
  end if;
  if durum = 'sona_erdi' and public._ucretsize_uygun(p_farm) then durum := 'ucretsiz'; end if;
  yazma := durum <> 'sona_erdi';
end $$;
revoke all on function public.abonelik_etkin(uuid) from public, anon, authenticated; -- yalnız veritabanının kendi işlevleri çağırır (5.8)

-- İşletmeye şu an uygulanan paket: süresi biten ve 20 hayvanı aşmayan işletmede Ücretsiz
create or replace function public._etkin_paket(p_farm uuid) returns public.plans
language sql stable security definer set search_path = public, pg_temp as $$
  select p.* from public.plans p where p.kod = case when (select e.durum from public.abonelik_etkin(p_farm) e) = 'ucretsiz' then 'ucretsiz'
    else coalesce((select s.plan_kod from public.subscriptions s where s.farm_id = p_farm), 'deneme') end
$$;
revoke all on function public._etkin_paket(uuid) from public, anon, authenticated;

create or replace function public.abonelik_bilgisi(p_farm uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s public.subscriptions; p public.plans; e record; v_hayvan int; v_kul int;
begin
  if not public.uye_mi(p_farm) then raise exception 'Bu işletmeye erişiminiz yok.' using errcode = '42501'; end if;
  select * into s from public.subscriptions where farm_id = p_farm;
  select * into p from public._etkin_paket(p_farm);
  select * into e from public.abonelik_etkin(p_farm);
  select count(*) into v_hayvan from public.animals where farm_id = p_farm and yasam = 'Aktif' and not is_demo;
  select count(*) into v_kul from public.farm_members where farm_id = p_farm and aktif;
  return jsonb_build_object('plan_kod', p.kod, 'plan_ad', p.ad, 'durum', e.durum, 'yazma', e.yazma, 'kayit_durum', s.durum,
    'baslangic', s.baslangic, 'bitis', case when e.durum = 'ucretsiz' then null else s.bitis end, 'donem', case when e.durum = 'ucretsiz' then null else s.donem end,
    'hayvan_limit', p.hayvan_limit, 'kullanici_limit', p.kullanici_limit,
    'hayvan', v_hayvan, 'kullanici', v_kul, 'platform_yonetici', public.platform_hesabi_mi(), 'beta', public.beta_acik());
end $$;

create or replace function public.abonelik_hayvan_siniri() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_limit int; v_say int;
begin
  if new.yasam <> 'Aktif' or new.is_demo then return new; end if;
  if tg_op = 'UPDATE' and old.yasam = 'Aktif' and not old.is_demo then return new; end if;
  select p.hayvan_limit into v_limit from public._etkin_paket(new.farm_id) p;
  if v_limit is null then return new; end if;
  select count(*) into v_say from public.animals where farm_id = new.farm_id and yasam = 'Aktif' and not is_demo and id <> new.id;
  if v_say >= v_limit then
    raise exception 'Paketinizin hayvan sınırı doldu (% hayvan). Daha fazla hayvan için Ayarlar › Abonelik''ten paketinizi yükseltin.', v_limit using errcode = 'P0001';
  end if;
  return new;
end $$;

create or replace function public.abonelik_kullanici_siniri() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_limit int; v_say int;
begin
  if not new.aktif then return new; end if;
  if tg_op = 'UPDATE' and old.aktif then return new; end if;
  select p.kullanici_limit into v_limit from public._etkin_paket(new.farm_id) p;
  if v_limit is null then return new; end if;
  select count(*) into v_say from public.farm_members where farm_id = new.farm_id and aktif and user_id <> new.user_id;
  if v_say >= v_limit then
    raise exception 'Paketinizin kullanıcı sınırı doldu (% kullanıcı). Daha fazla kullanıcı için Ayarlar › Abonelik''ten paketinizi yükseltin.', v_limit using errcode = 'P0001';
  end if;
  return new;
end $$;

-- Kooperatif ölçümü (yalnız _koop_karne_senk bu işareti koyar) abonelikten bağımsız yazılır
create or replace function public.abonelik_yazma_kontrol() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_farm uuid := coalesce(new.farm_id, old.farm_id); e record;
begin
  if current_setting('agrovia.temizlik', true) = 'acik' or current_setting('agrovia.koop_senk', true) = '1' then return coalesce(new, old); end if;
  select * into e from public.abonelik_etkin(v_farm);
  if not e.yazma then
    raise exception 'Abonelik süreniz doldu; hesabınız salt okunur. Kayıtlarınızı görebilir ve Excel''e aktarabilirsiniz. Yeni kayıt için Ayarlar › Abonelik''ten aboneliğinizi yenileyin.' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end $$;

-- ---------------- 3) Kooperatif: 60 gün ücretsiz deneme ----------------
create table if not exists public.kooperatif_abonelik (
  kooperatif_id uuid primary key references public.kooperatifler(id) on delete cascade,
  durum text not null default 'deneme' check (durum in ('deneme', 'aktif')),
  baslangic timestamptz,
  bitis timestamptz,
  notlar text check (notlar is null or length(notlar) <= 500),
  updated_at timestamptz not null default now(), updated_by uuid,
  check (durum = 'deneme' or bitis is not null)
);
alter table public.kooperatif_abonelik enable row level security;
revoke all on public.kooperatif_abonelik from anon, authenticated;

-- beta • baslamadi (ilk süt alımı bekleniyor) • deneme • aktif • gecikmede (7 gün ek süre) • sona_erdi (salt okunur)
create or replace function public._koop_abonelik_etkin(p_koop uuid, out durum text, out yazma boolean, out bitis timestamptz)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare s public.kooperatif_abonelik;
begin
  select * into s from public.kooperatif_abonelik where kooperatif_id = p_koop;
  bitis := s.bitis;
  if s.durum = 'aktif' and s.bitis > now() then durum := 'aktif';
  elsif public.beta_acik() then durum := 'beta'; bitis := null;
  elsif s.durum = 'aktif' then durum := case when s.bitis + interval '7 days' > now() then 'gecikmede' else 'sona_erdi' end;
  elsif s.bitis is null then durum := 'baslamadi';
  else durum := case when s.bitis > now() then 'deneme' else 'sona_erdi' end;
  end if;
  yazma := durum <> 'sona_erdi';
end $$;
revoke all on function public._koop_abonelik_etkin(uuid) from public, anon, authenticated;

create or replace function public.kooperatif_abonelik_bilgisi(p_koop uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare e record;
begin
  if not coalesce(public.kooperatif_yetkili_mi(p_koop), false) then raise exception 'Bu kooperatife erişiminiz yok.' using errcode = '42501'; end if;
  select * into e from public._koop_abonelik_etkin(p_koop);
  return jsonb_build_object('durum', e.durum, 'yazma', e.yazma, 'bitis', e.bitis);
end $$;
revoke all on function public.kooperatif_abonelik_bilgisi(uuid) from public, anon;
grant execute on function public.kooperatif_abonelik_bilgisi(uuid) to authenticated;

-- İlk süt alımı denemeyi başlatır (beta açıkken başlamaz)
create or replace function public._koop_deneme_baslat() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.beta_acik() then
    insert into public.kooperatif_abonelik as a (kooperatif_id, baslangic, bitis) values (new.kooperatif_id, now(), now() + interval '60 days')
    on conflict (kooperatif_id) do update set baslangic = excluded.baslangic, bitis = excluded.bitis, updated_at = now() where a.durum = 'deneme' and a.bitis is null;
  end if;
  return null;
end $$;
revoke all on function public._koop_deneme_baslat() from public, anon, authenticated;
drop trigger if exists kooperatif_sut_deneme on public.kooperatif_sut;
create trigger kooperatif_sut_deneme after insert on public.kooperatif_sut for each row execute function public._koop_deneme_baslat();

-- Salt okunur kooperatif: süt, yem, cari, depo, fiyat ve yeni üye kaydı durur. Çiftçinin kendi işlemleri (bağlantı, itiraz) etkilenmez.
create or replace function public._koop_yazma_kontrol() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_koop uuid := coalesce(new.kooperatif_id, old.kooperatif_id);
begin
  -- Oturumsuz işler (hesap silme, gece temizliği) ve kooperatifin kendisi silinirken gelen silmeler durdurulmaz
  if auth.uid() is null or not exists (select 1 from public.kooperatifler where id = v_koop) then return coalesce(new, old); end if;
  if not (select e.yazma from public._koop_abonelik_etkin(v_koop) e) then
    raise exception 'Kooperatifinizin süresi doldu; panel salt okunur. Kayıtlarınız silinmez, görebilir ve Excel''e aktarabilirsiniz. Devam etmek için bizimle iletişime geçin.' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end $$;
revoke all on function public._koop_yazma_kontrol() from public, anon, authenticated;
do $$
declare t text;
begin
  foreach t in array array['kooperatif_sut', 'kooperatif_sut_sagim', 'kooperatif_yem_satis', 'kooperatif_cari', 'kooperatif_depo_hareket', 'kooperatif_sefer',
    'kooperatif_fiyatlari', 'kooperatif_yem_fiyatlari', 'kooperatif_uyeleri'] loop
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'kooperatif_id') then
      execute format('drop trigger if exists %I on public.%I', t || '_abonelik', t);
      execute format('create trigger %I before %s on public.%I for each row execute function public._koop_yazma_kontrol()', t || '_abonelik',
        case when t = 'kooperatif_uyeleri' then 'insert' else 'insert or update or delete' end, t);
    else raise exception '% tablosunda kooperatif_id yok', t; end if;
  end loop;
end $$;

-- Beta kapanınca süt almaya başlamış kooperatiflere de o günden 60 gün
create or replace function public.platform_beta_ayarla(p_acik boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_once boolean := public.beta_acik(); v_n int := 0;
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu işlem yalnız platform yöneticisine açık.' using errcode = '42501'; end if;
  insert into public.platform_ayarlari (anahtar, deger) values ('beta', case when p_acik then 'acik' else 'kapali' end)
  on conflict (anahtar) do update set deger = excluded.deger, guncelleme = now();
  if v_once and not p_acik then
    insert into public.subscription_events (farm_id, islem, plan_kod, durum, bitis)
    select s.farm_id, 'Beta bitti: 60 gün ücretsiz deneme', 'deneme', 'deneme', now() + interval '60 days'
    from public.subscriptions s where s.plan_kod = 'deneme' and (s.bitis is null or s.bitis < now() + interval '60 days');
    update public.subscriptions s set durum = 'deneme', bitis = now() + interval '60 days', updated_at = now(), updated_by = auth.uid()
    where s.plan_kod = 'deneme' and (s.bitis is null or s.bitis < now() + interval '60 days');
    get diagnostics v_n = row_count;
    insert into public.kooperatif_abonelik as a (kooperatif_id, baslangic, bitis, updated_by)
    select k.id, now(), now() + interval '60 days', auth.uid() from public.kooperatifler k where exists (select 1 from public.kooperatif_sut s where s.kooperatif_id = k.id)
    on conflict (kooperatif_id) do update set baslangic = excluded.baslangic, bitis = excluded.bitis, updated_at = now(), updated_by = excluded.updated_by
      where a.durum = 'deneme' and (a.bitis is null or a.bitis < excluded.bitis);
  elsif p_acik and not v_once then
    insert into public.subscription_events (farm_id, islem, plan_kod, durum)
    select s.farm_id, 'Beta açıldı: ücretsiz', 'deneme', 'deneme' from public.subscriptions s where s.plan_kod = 'deneme';
  end if;
  return jsonb_build_object('beta', public.beta_acik(), 'deneme_verilen', v_n);
end $$;

-- Platform yöneticisi: kooperatiflerin süresini görür ve uzatır
create or replace function public.platform_kooperatif_abonelikleri() returns table (kooperatif_id uuid, durum text, bitis timestamptz, notlar text)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ekran yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  return query select k.id, e.durum, e.bitis, a.notlar from public.kooperatifler k
    cross join lateral public._koop_abonelik_etkin(k.id) e left join public.kooperatif_abonelik a on a.kooperatif_id = k.id;
end $$;
revoke all on function public.platform_kooperatif_abonelikleri() from public, anon;
grant execute on function public.platform_kooperatif_abonelikleri() to authenticated;

create or replace function public.platform_kooperatif_abonelik_kaydet(p_koop uuid, p_durum text, p_bitis timestamptz, p_notlar text default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu işlem yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  if p_durum is null or p_durum not in ('deneme', 'aktif') then raise exception 'Geçersiz durum.' using errcode = '22023'; end if;
  if p_bitis is null then raise exception 'Bitiş tarihi girin.' using errcode = '22023'; end if;
  insert into public.kooperatif_abonelik (kooperatif_id, durum, baslangic, bitis, notlar, updated_by) values (p_koop, p_durum, now(), p_bitis, nullif(trim(coalesce(p_notlar, '')), ''), auth.uid())
  on conflict (kooperatif_id) do update set durum = excluded.durum, baslangic = coalesce(public.kooperatif_abonelik.baslangic, excluded.baslangic), bitis = excluded.bitis,
    notlar = excluded.notlar, updated_at = now(), updated_by = excluded.updated_by;
end $$;
revoke all on function public.platform_kooperatif_abonelik_kaydet(uuid, text, timestamptz, text) from public, anon;
grant execute on function public.platform_kooperatif_abonelik_kaydet(uuid, text, timestamptz, text) to authenticated;

notify pgrst, 'reload schema';
