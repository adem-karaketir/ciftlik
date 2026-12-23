-- Agrovia yem teslim fotoğrafı (20270112000001_kooperatif_teslim_foto.sql) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000fd01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fd02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000fd03', 'mudur@koop-b.test', now()),
  ('00000000-0000-0000-0000-00000000fd04', 'sahip1@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fd06', 'sahip2@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000fd01');
insert into public.farms (id, ad) values ('fd000000-0000-0000-0000-000000000001', 'Çiftlik 1'), ('fd000000-0000-0000-0000-000000000002', 'Çiftlik 2');
insert into public.farm_members (farm_id, user_id, rol) values
  ('fd000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000fd04', 'sahip'),
  ('fd000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000fd06', 'sahip');

create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;
create temp table _k (ad text primary key, id uuid);
grant all on _k to authenticated;
create or replace function pg_temp.k(p text) returns uuid language sql security definer as $$ select id from _k where ad = p $$;
grant execute on function pg_temp.k(text) to authenticated;
create or replace function pg_temp.kullanici(p_kadi text) returns uuid language sql security definer as $$
  select user_id from public.user_profiles where kullanici_adi = p_kadi $$;
grant execute on function pg_temp.kullanici(text) to authenticated;
create or replace function pg_temp.hata(p_sql text) returns text language plpgsql as $$
begin execute p_sql; return 'yok';
exception when others then return sqlstate || ': ' || sqlerrm; end $$;
grant execute on function pg_temp.hata(text) to authenticated, anon;
-- RLS'siz okuyucular (yalnız test için)
create or replace function pg_temp.satis(p uuid) returns public.kooperatif_yem_satis language sql security definer as $$ select * from public.kooperatif_yem_satis where id = p $$;
grant execute on function pg_temp.satis(uuid) to authenticated;
create or replace function pg_temp.depo(p uuid) returns numeric language sql security definer as $$
  select coalesce(sum(miktar), 0) from public.kooperatif_depo_hareket where satis_id = p and not iptal $$;
grant execute on function pg_temp.depo(uuid) to authenticated;
create or replace function pg_temp.cari(p uuid) returns numeric language sql security definer as $$
  select coalesce(sum(tutar), 0) from public.kooperatif_cari where satis_id = p and not iptal $$;
grant execute on function pg_temp.cari(uuid) to authenticated;

select pg_temp.olarak('00000000-0000-0000-0000-00000000fd01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Sivas', '', 'mudur@koop-b.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd03');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into _k select 'bveli', public.koop_calisan_ac(pg_temp.k('b'), 'veli.b', 'B Çalışanı', null, 'personel', 'gecici123');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad, koy) select pg_temp.k('a'), g::text, 'Üye ' || g, 'Yeşilova' from generate_series(1, 3) g;
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');
insert into _k select 'ali', public.koop_calisan_ac(pg_temp.k('a'), 'ali.yem', 'Ali Şoför', null, 'personel', 'gecici123');
insert into _k select 'veli', public.koop_calisan_ac(pg_temp.k('a'), 'veli.yem', 'Veli Toplayıcı', null, 'personel', 'gecici123');
insert into _k select 'pasif', public.koop_calisan_ac(pg_temp.k('a'), 'pasif.yem', 'Pasif Kişi', null, 'personel', 'gecici123');
insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, torba_kg, fiyat, urun) values (pg_temp.k('a'), 'Süt yemi', 'torba', 50, 785, 'sut_yemi');
insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, fiyat, aktif) values (pg_temp.k('a'), 'Eski yem', 'torba', 500, false);
insert into _k select 'sy', id from public.kooperatif_yem_fiyatlari where ad = 'Süt yemi';
insert into _k select 'eski', id from public.kooperatif_yem_fiyatlari where ad = 'Eski yem';
reset role;
update public.kooperatif_yetkilileri set aktif = false where id = pg_temp.k('pasif');
insert into _k select 'ali_u', pg_temp.kullanici('ali.yem');
insert into _k select 'veli_u', pg_temp.kullanici('veli.yem');
create temp table _kod (uye text primary key, kod text);
grant all on _kod to authenticated;
insert into _kod select uye_no, davet_kodu from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');


-- hazırlık: üç gönderi (ali'ye iki, veli'ye bir); üye 1 çiftlik 1'e, üye 2 çiftlik 2'ye bağlı
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ declare a uuid := pg_temp.k('a'); begin
  insert into _k select 'g1', public.koop_yem_gonder(a, pg_temp.k('u1'), pg_temp.k('sy'), 5, null, null, 'cari', pg_temp.k('ali'), null);
  insert into _k select 'g2', public.koop_yem_gonder(a, pg_temp.k('u2'), pg_temp.k('sy'), 2, null, null, 'cari', pg_temp.k('ali'), null);
  insert into _k select 'g3', public.koop_yem_gonder(a, pg_temp.k('u3'), pg_temp.k('sy'), 1, null, null, 'pesin', pg_temp.k('veli'), null);
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd04');
do $$ begin perform public.kooperatif_baglan((select kod from _kod where uye = '1')); end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd06');
do $$ begin perform public.kooperatif_baglan((select kod from _kod where uye = '2')); end $$;
create or replace function pg_temp.yol(p_satis text, p_dosya text default '1.jpg') returns text language sql as $$ select pg_temp.k('a') || '/' || pg_temp.k(p_satis) || '/' || p_dosya $$;
grant execute on function pg_temp.yol(text, text) to authenticated;

-- 1: çalışan fotoğrafsız teslim edemez (eski tek parametreli çağrı da); başka teslimin veya kooperatifin yolu kabul edilmez
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ begin
  if pg_temp.hata(format('select public.koop_yem_teslim(%L)', pg_temp.k('g1'))) not like '22023%fotoğraf%' then raise exception 'T1 eski çağrı fotoğrafsız geçti'; end if;
  if pg_temp.hata(format('select public.koop_yem_teslim(%L, null)', pg_temp.k('g1'))) not like '22023%fotoğraf%' then raise exception 'T1 null fotoğraf geçti'; end if;
  if pg_temp.hata(format('select public.koop_yem_teslim(%L, %L)', pg_temp.k('g1'), pg_temp.yol('g2'))) not like '22023%ait değil%' then raise exception 'T1 başka teslimin fotoğrafı'; end if;
  if pg_temp.hata(format('select public.koop_yem_teslim(%L, %L)', pg_temp.k('g1'), pg_temp.k('b') || '/' || pg_temp.k('g1') || '/1.jpg')) not like '22023%ait değil%' then raise exception 'T1 başka kooperatif klasörü'; end if;
  if pg_temp.hata(format('select public.koop_yem_teslim(%L, %L)', pg_temp.k('g1'), pg_temp.yol('g1', '../x.jpg'))) not like '22023%' then raise exception 'T1 kötü dosya adı'; end if;
  if pg_temp.hata(format('select public.koop_yem_teslim(%L, %L)', pg_temp.k('g3'), pg_temp.yol('g3'))) not like '42501%' then raise exception 'T1 atanmayan teslim etti'; end if;
  if (select durum from pg_temp.satis(pg_temp.k('g1'))) <> 'bekliyor' then raise exception 'T1 durum değişti'; end if;
  insert into _sonuc values (1, 'Çalışan fotoğrafsız teslim edemez (eski çağrı dahil); fotoğraf yolu yalnız o teslimin klasöründe olabilir; atanmayan teslim edemez', 'geçti');
end $$;

-- 2: fotoğraflı teslim kaydedilir; yönetici fotoğrafsız da işaretler
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ declare s public.kooperatif_yem_satis; begin
  if pg_temp.hata(format('select public.koop_yem_teslim(%L, %L)', pg_temp.k('g1'), pg_temp.yol('g1', '17000.jpg'))) not like '22023%yüklenemedi%' then raise exception 'T2 yüklenmemiş fotoğrafla teslim'; end if;
  insert into storage.objects (bucket_id, name) values ('koop-teslim-foto', pg_temp.yol('g1', '17000.jpg'));
  perform public.koop_yem_teslim(pg_temp.k('g1'), ' ' || pg_temp.yol('g1', '17000.jpg') || ' ');
  s := pg_temp.satis(pg_temp.k('g1'));
  if s.durum <> 'teslim' or s.teslim_foto <> pg_temp.yol('g1', '17000.jpg') or pg_temp.depo(s.id) <> -5 or pg_temp.cari(s.id) <> -3925 then raise exception 'T2 teslim: %', s; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ declare s public.kooperatif_yem_satis; begin
  perform public.koop_yem_teslim(pg_temp.k('g2'));
  s := pg_temp.satis(pg_temp.k('g2'));
  if s.durum <> 'teslim' or s.teslim_foto is not null then raise exception 'T2 yönetici teslimi: %', s; end if;
  insert into _sonuc values (2, 'Fotoğraflı teslim yolu kaydeder, depo ve cari 43. dosyadaki gibi işler; yönetici fotoğrafsız da teslim işaretler', 'geçti');
end $$;

-- 3: fotoğraf izinleri – yükleyen: yönetici ve görevli çalışan; gören: bunlar ve üyenin çiftliği
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ begin
  if not public.koop_teslim_foto_yazar_mi(pg_temp.yol('g1')) or not public.koop_teslim_foto_okur_mu(pg_temp.yol('g1')) then raise exception 'T3 görevli çalışan'; end if;
  if public.koop_teslim_foto_yazar_mi(pg_temp.yol('g3')) then raise exception 'T3 başkasının teslimine yükledi'; end if;
  if public.koop_teslim_foto_yazar_mi(pg_temp.k('b') || '/' || pg_temp.k('g1') || '/1.jpg') then raise exception 'T3 yanlış kooperatif klasörü'; end if;
  if public.koop_teslim_foto_yazar_mi('x/y/z.jpg') or public.koop_teslim_foto_okur_mu(null) then raise exception 'T3 bozuk yol'; end if;
end $$;
select pg_temp.olarak(pg_temp.k('veli_u'));
do $$ begin
  if public.koop_teslim_foto_okur_mu(pg_temp.yol('g1')) then raise exception 'T3 başka çalışan gördü'; end if;
  if not public.koop_teslim_foto_yazar_mi(pg_temp.yol('g3')) then raise exception 'T3 veli kendi teslimi'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ begin
  if not public.koop_teslim_foto_yazar_mi(pg_temp.yol('g3')) or not public.koop_teslim_foto_okur_mu(pg_temp.yol('g1')) then raise exception 'T3 yönetici'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd03');
do $$ begin
  if public.koop_teslim_foto_okur_mu(pg_temp.yol('g1')) or public.koop_teslim_foto_yazar_mi(pg_temp.yol('g1')) then raise exception 'T3 başka kooperatifin yöneticisi'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd04');
do $$ begin
  if not public.koop_teslim_foto_okur_mu(pg_temp.yol('g1')) then raise exception 'T3 çiftçi kendi teslimini göremedi'; end if;
  if public.koop_teslim_foto_yazar_mi(pg_temp.yol('g1')) then raise exception 'T3 çiftçi yükleyebildi'; end if;
  if public.koop_teslim_foto_okur_mu(pg_temp.yol('g2')) then raise exception 'T3 çiftçi başka üyenin fotoğrafı'; end if;
  insert into _sonuc values (3, 'Fotoğrafı yönetici ve görevli çalışan yükler; yönetici, görevli çalışan ve üyenin çiftliği görür; başka çalışan, çiftçi ve kooperatif göremez', 'geçti');
end $$;

-- 4: çiftçi listesinde teslim fotoğrafının yolu gelir
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd04');
do $$ declare r record; begin
  select * into r from public.ciftci_yem_teslimleri('fd000000-0000-0000-0000-000000000001', null);
  if r.durum <> 'teslim' or r.teslim_foto <> pg_temp.yol('g1', '17000.jpg') or r.getiren <> 'Ali Şoför' then raise exception 'T4 çiftçi: %', r; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd06');
do $$ declare r record; begin
  select * into r from public.ciftci_yem_teslimleri('fd000000-0000-0000-0000-000000000002', null);
  if r.durum <> 'teslim' or r.teslim_foto is not null then raise exception 'T4 fotoğrafsız teslim: %', r; end if;
  insert into _sonuc values (4, 'Çiftçinin "Kooperatiften gelen yem" listesinde teslim fotoğrafının yolu gelir (fotoğrafsız yönetici tesliminde boş)', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
