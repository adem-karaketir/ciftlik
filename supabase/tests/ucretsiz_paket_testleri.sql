-- Agrovia 90. veritabanı dosyası (20270302000001_ucretsiz_paket_koop_deneme.sql) testleri. Tek işlemde çalışır, geri alınır; başarısız test hata verip durur.
begin;
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-00000000d101', 'up-platform@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000d102', 'up-sahip@agrovia.test', now()), ('00000000-0000-0000-0000-00000000d103', 'up-koop@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000d101');
insert into public.farms (id, ad) values ('d1000000-0000-0000-0000-000000000001', 'UP Çiftlik');
insert into public.farm_members (farm_id, user_id, rol, aktif) values ('d1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000d102', 'sahip', true);
insert into public.kooperatifler (id, ad) values ('d2000000-0000-0000-0000-000000000001', 'UP Koop'), ('d2000000-0000-0000-0000-000000000002', 'UP Yeni Koop');
insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, rol, ana, aktif, user_id) values
  ('d2000000-0000-0000-0000-000000000001', 'up-koop@agrovia.test', 'yonetici', true, true, '00000000-0000-0000-0000-00000000d103');
insert into public.kooperatif_uyeleri (id, kooperatif_id, uye_no, ad, farm_id, bagli_sut) values
  ('d3000000-0000-0000-0000-000000000001', 'd2000000-0000-0000-0000-000000000001', '1', 'UP Üye', 'd1000000-0000-0000-0000-000000000001', true),
  ('d3000000-0000-0000-0000-000000000002', 'd2000000-0000-0000-0000-000000000002', '1', 'UP Üye 2', null, false);
create or replace function pg_temp.kim(p uuid) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', p::text, true); end $$;
create or replace function pg_temp.hayvan(n int) returns void language sql as $$
  insert into public.animals (farm_id, kupe, cinsiyet, dogum_tarihi) select 'd1000000-0000-0000-0000-000000000001', 'TR' || substr(gen_random_uuid()::text, 1, 13), 'D', '2022-01-01' from generate_series(1, n) g $$;
create or replace function pg_temp.beklenen(ad text, bulunan anyelement, istenen anyelement) returns void language plpgsql as $$ begin
  if bulunan is distinct from istenen then raise exception 'KALDI % : % (beklenen %)', ad, bulunan, istenen; end if; end $$;
create or replace function pg_temp.reddedilir(ad text, s text, kalip text) returns void language plpgsql as $$ begin
  begin execute s; exception when others then if sqlerrm !~ kalip then raise exception 'KALDI % : %', ad, sqlerrm; end if; return; end;
  raise exception 'KALDI % : reddedilmedi', ad; end $$;
create or replace function pg_temp.d() returns text language sql as $$ select durum from public.abonelik_etkin('d1000000-0000-0000-0000-000000000001') $$;
create or replace function pg_temp.k(n int default 1) returns text language sql as $$ select durum from public._koop_abonelik_etkin(('d2000000-0000-0000-0000-00000000000' || n)::uuid) $$;

-- 1: beta açıkken hiçbir şey değişmez; beta süresince yapılan süt alımı denemeyi başlatmaz
select pg_temp.beklenen('beta çiftlik', pg_temp.d(), 'beta'), pg_temp.beklenen('beta koop', pg_temp.k(), 'beta');
insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values ('d2000000-0000-0000-0000-000000000001', 'd3000000-0000-0000-0000-000000000001', public._tr_bugun() - 2, 50);
select pg_temp.beklenen('beta deneme başlamaz', (select count(*) from public.kooperatif_abonelik), 0::bigint);

-- 2: beta kapanınca süt almış kooperatife 60 gün, almamışa ilk alımda
select pg_temp.kim('00000000-0000-0000-0000-00000000d102');
select pg_temp.reddedilir('beta yetki', 'select public.platform_beta_ayarla(false)', 'platform yöneticisi');
select pg_temp.kim('00000000-0000-0000-0000-00000000d101');
select public.platform_beta_ayarla(false);
select pg_temp.beklenen('koop deneme', pg_temp.k(), 'deneme'), pg_temp.beklenen('yeni koop', pg_temp.k(2), 'baslamadi'), pg_temp.beklenen('çiftlik deneme', pg_temp.d(), 'deneme');
insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values ('d2000000-0000-0000-0000-000000000002', 'd3000000-0000-0000-0000-000000000002', public._tr_bugun(), 10);
select pg_temp.beklenen('ilk alımla başlar', (select bitis::date from public.kooperatif_abonelik where kooperatif_id = 'd2000000-0000-0000-0000-000000000002'), (now() + interval '60 days')::date);
update public.kooperatif_abonelik set bitis = now() + interval '5 days' where kooperatif_id = 'd2000000-0000-0000-0000-000000000002';
insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values ('d2000000-0000-0000-0000-000000000002', 'd3000000-0000-0000-0000-000000000002', public._tr_bugun() - 1, 10);
select pg_temp.beklenen('sonraki alım uzatmaz', (select bitis::date from public.kooperatif_abonelik where kooperatif_id = 'd2000000-0000-0000-0000-000000000002'), (now() + interval '5 days')::date);

-- 3: süresi biten çiftlik 20 hayvana kadar ücretsiz sürer, 21. hayvan eklenemez
update public.subscriptions set bitis = now() - interval '1 day' where farm_id = 'd1000000-0000-0000-0000-000000000001';
select pg_temp.hayvan(20);
select pg_temp.kim('00000000-0000-0000-0000-00000000d102');
select pg_temp.beklenen('20 hayvan', pg_temp.d(), 'ucretsiz');
select pg_temp.reddedilir('21. hayvan', 'select pg_temp.hayvan(1)', 'sınırı doldu \(20');
select pg_temp.beklenen('bilgi', (select (b ->> 'plan_kod') || (b ->> 'hayvan_limit') || (b ->> 'kullanici_limit') || (b ->> 'yazma') || coalesce(b ->> 'bitis', '-') from public.abonelik_bilgisi('d1000000-0000-0000-0000-000000000001') b), 'ucretsiz202true-');
update public.subscriptions set plan_kod = 'ucretsiz', durum = 'aktif', bitis = null where farm_id = 'd1000000-0000-0000-0000-000000000001';
select pg_temp.beklenen('elle verilen ücretsiz paket', pg_temp.d(), 'ucretsiz');
update public.subscriptions set plan_kod = 'kucuk', durum = 'aktif', bitis = now() + interval '10 days' where farm_id = 'd1000000-0000-0000-0000-000000000001';
select pg_temp.beklenen('ücretli', pg_temp.d(), 'aktif'); select pg_temp.hayvan(30);
select pg_temp.reddedilir('51. hayvan', 'select pg_temp.hayvan(1)', 'sınırı doldu \(50');

-- 4: 20'den çok hayvanla süre bitince salt okunur; kooperatifin sütü yine karneye geçer
update public.subscriptions set bitis = now() - interval '3 days' where farm_id = 'd1000000-0000-0000-0000-000000000001';
select pg_temp.beklenen('ek süre', pg_temp.d(), 'gecikmede');
update public.subscriptions set bitis = now() - interval '9 days' where farm_id = 'd1000000-0000-0000-0000-000000000001';
select pg_temp.beklenen('salt okunur', pg_temp.d(), 'sona_erdi');
select pg_temp.reddedilir('salt okunur yazma', 'select pg_temp.hayvan(1)', 'salt okunur');
select pg_temp.kim('00000000-0000-0000-0000-00000000d103');
insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values ('d2000000-0000-0000-0000-000000000001', 'd3000000-0000-0000-0000-000000000001', public._tr_bugun(), 77);
select pg_temp.beklenen('koop sütü karnede', (select kabul_kg::int from public.milk_deliveries where farm_id = 'd1000000-0000-0000-0000-000000000001' and tarih = public._tr_bugun()), 77);
select pg_temp.beklenen('işaret kapandı', coalesce(current_setting('agrovia.koop_senk', true), ''), '');

-- 5: süresi biten kooperatif salt okunur; çiftçinin bağlantısı etkilenmez; yönetici uzatınca açılır; başkası göremez
update public.kooperatif_abonelik set bitis = now() - interval '1 day' where kooperatif_id = 'd2000000-0000-0000-0000-000000000001';
select pg_temp.beklenen('koop bilgisi', public.kooperatif_abonelik_bilgisi('d2000000-0000-0000-0000-000000000001') ->> 'durum', 'sona_erdi');
select pg_temp.reddedilir('koop süt', $q$update public.kooperatif_sut set kg = 80 where uye_id = 'd3000000-0000-0000-0000-000000000001'$q$, 'salt okunur');
select pg_temp.reddedilir('koop üye', $q$insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values ('d2000000-0000-0000-0000-000000000001', '9', 'Yeni')$q$, 'salt okunur');
update public.kooperatif_uyeleri set farm_id = null where id = 'd3000000-0000-0000-0000-000000000001';
select pg_temp.reddedilir('başka koop', $q$select public.kooperatif_abonelik_bilgisi('d2000000-0000-0000-0000-000000000002')$q$, 'erişiminiz yok');
select pg_temp.reddedilir('koop uzatamaz', $q$select public.platform_kooperatif_abonelik_kaydet('d2000000-0000-0000-0000-000000000001', 'aktif', now() + interval '1 year')$q$, 'platform yöneticisi');
select pg_temp.reddedilir('koop liste', 'select * from public.platform_kooperatif_abonelikleri()', 'platform yöneticisi');
select pg_temp.kim('00000000-0000-0000-0000-00000000d101');
select public.platform_kooperatif_abonelik_kaydet('d2000000-0000-0000-0000-000000000001', 'aktif', now() + interval '1 year', 'havale');
select pg_temp.beklenen('uzatıldı', (select durum || notlar from public.platform_kooperatif_abonelikleri() where kooperatif_id = 'd2000000-0000-0000-0000-000000000001'), 'aktifhavale');
select pg_temp.kim('00000000-0000-0000-0000-00000000d103');
update public.kooperatif_sut set kg = 80 where uye_id = 'd3000000-0000-0000-0000-000000000001' and tarih = public._tr_bugun();
-- süresi bitmiş kooperatif silinebilir (bağlı kayıtlar takılmaz)
update public.kooperatif_abonelik set bitis = now() - interval '30 days';
delete from public.kooperatifler where id = 'd2000000-0000-0000-0000-000000000002';

-- 6: tablo dışarıya kapalı
set local role authenticated;
select pg_temp.reddedilir('tablo kapalı', 'select * from public.kooperatif_abonelik', 'permission denied');
reset role;
rollback;
