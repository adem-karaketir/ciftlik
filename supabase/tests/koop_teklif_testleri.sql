-- Agrovia 92. veritabanı dosyası (20270304000001_koop_teklif.sql) testleri. Tek işlemde çalışır, geri alınır; başarısız test hata verip durur.
begin;
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-00000000c201', 'kt-platform@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000c202', 'kt-koop@agrovia.test', now()), ('00000000-0000-0000-0000-00000000c203', 'kt-sutcu@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000c201');
insert into public.kooperatifler (id, ad, il, ilce) values ('c2000000-0000-0000-0000-000000000001', 'KT Koop', 'Konya', 'Ereğli');
insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, rol, ana, aktif, user_id, ad) values
  ('c2000000-0000-0000-0000-000000000001', 'kt-koop@agrovia.test', 'yonetici', true, true, '00000000-0000-0000-0000-00000000c202', 'Ayşe'),
  ('c2000000-0000-0000-0000-000000000001', 'kt-sutcu@agrovia.test', 'personel', false, true, '00000000-0000-0000-0000-00000000c203', 'Sütçü');
insert into public.kooperatif_uyeleri (id, kooperatif_id, uye_no, ad) values ('c3000000-0000-0000-0000-000000000001', 'c2000000-0000-0000-0000-000000000001', '1', 'KT Üye');
insert into public.push_abonelik (user_id, endpoint, p256dh, auth) select u, 'https://push.test/' || u, repeat('p', 87), repeat('a', 22) from unnest(array['00000000-0000-0000-0000-00000000c201', '00000000-0000-0000-0000-00000000c202', '00000000-0000-0000-0000-00000000c203']::uuid[]) u;
create or replace function pg_temp.kim(p uuid) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', p::text, true); end $$;
create or replace function pg_temp.beklenen(ad text, bulunan anyelement, istenen anyelement) returns void language plpgsql as $$ begin
  if bulunan is distinct from istenen then raise exception 'KALDI % : % (beklenen %)', ad, bulunan, istenen; end if; end $$;
create or replace function pg_temp.reddedilir(ad text, s text, kalip text) returns void language plpgsql as $$ begin
  begin execute s; exception when others then if sqlerrm !~ kalip then raise exception 'KALDI % : %', ad, sqlerrm; end if; return; end;
  raise exception 'KALDI % : reddedilmedi', ad; end $$;
create or replace function pg_temp.kala(n int) returns void language sql as $$
  update public.kooperatif_abonelik set durum = 'deneme', bitis = ((public._tr_bugun() + n) + time '23:30') at time zone 'Europe/Istanbul' where kooperatif_id = 'c2000000-0000-0000-0000-000000000001' $$;
create or replace function pg_temp.push(k text) returns bigint language sql as $$ select count(*) from public.push_anlik where kaynak like k || '%' $$;
create or replace function pg_temp.iste(d text) returns text language sql as $$ select format('select public.kooperatif_abonelik_iste(%L, %L)', 'c2000000-0000-0000-0000-000000000001', d) $$;

-- 1: paket sınırları ve günlük ortalama (iki günde bir toplanan süt: ilk ve son alım arasındaki güne bölünür)
select pg_temp.beklenen('paket', (select string_agg(public._koop_uygun_paket(l), ',' order by l) from unnest(array[0, 3000, 3001, 10000, 10001]) l), 'k3000,k3000,k10000,k10000,teklif');
insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) select 'c2000000-0000-0000-0000-000000000001', 'c3000000-0000-0000-0000-000000000001', public._tr_bugun() - n, 900 from unnest(array[1, 3, 5]) n;
select pg_temp.beklenen('ortalama', public._koop_gunluk_litre('c2000000-0000-0000-0000-000000000001'), 540);

-- 2: beta açıkken istek ve hatırlatma yok; yetki
select pg_temp.kim('00000000-0000-0000-0000-00000000c202');
select pg_temp.reddedilir('beta istek', pg_temp.iste('aylik'), 'gerekmiyor');
select pg_temp.beklenen('beta hatırlatma', public.koop_deneme_hatirlat(), 0);
select pg_temp.kim('00000000-0000-0000-0000-00000000c203');
select pg_temp.reddedilir('sütçü göremez', $s$select public.kooperatif_teklif('c2000000-0000-0000-0000-000000000001')$s$, 'yöneticisi görür');
select pg_temp.reddedilir('sütçü isteyemez', pg_temp.iste('aylik'), 'yöneticisi gönderir');

-- 3: hatırlatma 14, 3 ve 0 gün kala kooperatif yöneticisine, 7 gün kala platforma; aynı gün ikinci kez gitmez
select pg_temp.kim('00000000-0000-0000-0000-00000000c201'); select public.platform_beta_ayarla(false);
select pg_temp.kala(20); select pg_temp.beklenen('20 gün', public.koop_deneme_hatirlat(), 0);
select pg_temp.kala(14); select public.koop_deneme_hatirlat(); select public.koop_deneme_hatirlat();
select pg_temp.beklenen('14 gün', (select array_agg(user_id) from public.push_anlik where kaynak like 'koop-deneme:%'), array['00000000-0000-0000-0000-00000000c202']::uuid[]);
select pg_temp.kala(7); select public.koop_deneme_hatirlat();
select pg_temp.beklenen('7 gün', (select array_agg(user_id) from public.push_anlik where kaynak like 'koop-deneme-yonetim:%'), array['00000000-0000-0000-0000-00000000c201']::uuid[]);
select pg_temp.kala(0); select public.koop_deneme_hatirlat();
select pg_temp.beklenen('bugün', (select count(*) from public.push_anlik where baslik = 'Ücretsiz denemeniz bugün bitiyor'), 1::bigint);

-- 4: istek: bir bildirim; yeniden gönderince dönem değişir, ikinci bildirim gitmez; istek varken hatırlatılmaz
select pg_temp.kim('00000000-0000-0000-0000-00000000c202'); select pg_temp.kala(3);
select pg_temp.reddedilir('dönem', pg_temp.iste('haftalik'), 'Aylık veya yıllık');
select public.kooperatif_abonelik_iste('c2000000-0000-0000-0000-000000000001', 'aylik'), public.kooperatif_abonelik_iste('c2000000-0000-0000-0000-000000000001', 'yillik');
select pg_temp.beklenen('istek bildirimi', pg_temp.push('koop-abone:'), 1::bigint);
select pg_temp.beklenen('teklif', (select (b ->> 'litre') || (b ->> 'paket') || (b ->> 'istek_donem') from public.kooperatif_teklif('c2000000-0000-0000-0000-000000000001') b), '540k3000yillik');
select pg_temp.beklenen('istek varken', public.koop_deneme_hatirlat(), 0);
select pg_temp.reddedilir('liste yetki', 'select * from public.platform_kooperatif_istekleri()', 'platform yöneticisi');

-- 5: süresi bitmiş, salt okunur kooperatif de isteyebilir; süre uzatılınca istek kapanır, sonra yeniden istenebilir
update public.kooperatif_abonelik set bitis = now() - interval '2 days';
select public.kooperatif_abonelik_iste('c2000000-0000-0000-0000-000000000001', 'aylik');
select pg_temp.kim('00000000-0000-0000-0000-00000000c201');
select pg_temp.beklenen('liste', (select paket || donem || litre || isteyen from public.platform_kooperatif_istekleri()), 'k3000aylik540Ayşe');
select public.platform_kooperatif_abonelik_kaydet('c2000000-0000-0000-0000-000000000001', 'aktif', now() + interval '30 days', null);
select pg_temp.beklenen('kapandı', (select count(*) from public.platform_kooperatif_istekleri()), 0::bigint);
select pg_temp.kim('00000000-0000-0000-0000-00000000c202');
select pg_temp.reddedilir('aktifken', pg_temp.iste('aylik'), 'gerekmiyor');

-- 6: tablo ve iç işlevler doğrudan kullanılamaz
set local role authenticated;
select pg_temp.reddedilir('tablo', 'select * from public.kooperatif_abonelik_istek', 'permission denied');
select pg_temp.reddedilir('hatırlat', 'select public.koop_deneme_hatirlat()', 'permission denied');
reset role;
rollback;
