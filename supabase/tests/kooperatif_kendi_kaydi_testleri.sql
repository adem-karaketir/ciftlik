-- Agrovia 91. veritabanı dosyası (20270303000001_kooperatif_kendi_kaydi.sql) testleri. Tek işlemde çalışır, geri alınır; başarısız test hata verip durur.
begin;
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-00000000b901', 'kb-platform@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000b902', 'KB-Koop@agrovia.test', now()), ('00000000-0000-0000-0000-00000000b903', 'kb-baska@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000b904', 'kb-onaysiz@agrovia.test', null), ('00000000-0000-0000-0000-00000000b905', 'kb-ciftci@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000b901');
insert into public.push_abonelik (user_id, endpoint, p256dh, auth) values ('00000000-0000-0000-0000-00000000b901', 'https://fcm.googleapis.com/fcm/send/kb-1', repeat('p', 87), repeat('a', 22)), ('00000000-0000-0000-0000-00000000b902', 'https://fcm.googleapis.com/fcm/send/kb-2', repeat('p', 87), repeat('a', 22));
insert into public.farms (id, ad) values ('b9000000-0000-0000-0000-000000000001', 'KB Çiftlik');
insert into public.farm_members (farm_id, user_id, rol, aktif) values ('b9000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000b905', 'sahip', true);
insert into public.kooperatifler (id, ad) values ('b9200000-0000-0000-0000-000000000001', 'KB Eski Koop');
create temp table _k (ad text primary key, id uuid); grant all on _k to authenticated;
create or replace function pg_temp.kim(p text) returns void language plpgsql as $$ declare u text := '00000000-0000-0000-0000-00000000' || p; begin
  perform set_config('request.jwt.claims', json_build_object('sub', u, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', u, true), set_config('role', 'authenticated', true); end $$;
create or replace function pg_temp.reddedilir(ad text, s text, kalip text) returns void language plpgsql as $$ begin
  begin execute s; exception when others then if sqlerrm !~ kalip then raise exception 'KALDI % : %', ad, sqlerrm; end if; return; end;
  raise exception 'KALDI % : reddedilmedi', ad; end $$;
create or replace function pg_temp.dogru(ad text, x boolean) returns void language plpgsql as $$ begin if x is not true then raise exception 'KALDI %', ad; end if; end $$;

-- 1: numara kuralı; eski kooperatif onaylı sayılır
select pg_temp.dogru('geçerli', public._vergi_no_gecerli('4840847211')), pg_temp.dogru('son hane', not public._vergi_no_gecerli('4840847212')),
  pg_temp.dogru('T.C. no', not public._vergi_no_gecerli('10000000146')), pg_temp.dogru('sıfır', not public._vergi_no_gecerli('0000000000')), pg_temp.dogru('boş', not public._vergi_no_gecerli(null));
select pg_temp.dogru('eski koop onaylı', (select onay = 'onayli' from public.kooperatifler where id = 'b9200000-0000-0000-0000-000000000001'));

-- 2: hesap hemen açılır; e-postası onaysız açamaz; ikinci kooperatif açılmaz
select pg_temp.kim('b904');
select pg_temp.reddedilir('onaysız', $q$select public.kooperatif_olustur('Yeşil Koop', 'Konya', 'Ereğli', 'Ali Veli')$q$, 'e-postanızı onaylayıp');
select pg_temp.kim('b902');
select pg_temp.reddedilir('ad', $q$select public.kooperatif_olustur(' ', 'Konya', 'Ereğli', 'Ali Veli')$q$, 'adını yazın');
insert into _k select 'yesil', public.kooperatif_olustur('Yeşil Koop', 'Konya', 'Ereğli', 'Ali Veli');
select pg_temp.dogru('panele girer', public.kooperatif_bilgisi() ->> 'rol' = 'yonetici' and (public.kooperatif_bilgisi() ->> 'ana')::boolean);
select pg_temp.reddedilir('ikinci koop', $q$select public.kooperatif_olustur('Mavi Koop', 'Konya', 'Ereğli', 'Ali Veli')$q$, 'zaten bir kooperatife');
select pg_temp.dogru('durum yok', public.kooperatif_onay_durumu((select id from _k where ad = 'yesil')) ->> 'onay' = 'yok');

-- 3: onaydan önce üye ve fiyat yazılır; süt, çalışan, sütçü daveti, çiftçi bağlantısı kapalı; onayı kendisi veremez
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select id, '1', 'Üye Bir' from _k where ad = 'yesil';
insert into public.kooperatif_fiyatlari (kooperatif_id, ay, fiyat) select id, date_trunc('month', current_date)::date, 20 from _k where ad = 'yesil';
create or replace function pg_temp.sut() returns void language sql as $$ insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) select kooperatif_id, id, public._tr_bugun(), 40 from public.kooperatif_uyeleri where ad = 'Üye Bir' $$;
select pg_temp.reddedilir('süt', 'select pg_temp.sut()', 'henüz onaylanmadı');
select pg_temp.reddedilir('kendi onayı', $q$update public.kooperatifler set onay = 'onayli'$q$, 'permission denied');
select pg_temp.reddedilir('onay işlevi', $q$select public.platform_kooperatif_onay_sonuc((select id from _k where ad = 'yesil'), true)$q$, 'platform yöneticisi');
select pg_temp.reddedilir('onay listesi', 'select * from public.platform_kooperatif_onaylari()', 'platform yöneticisi');
select pg_temp.reddedilir('tablo', 'select * from public.kooperatif_onay', 'permission denied');
select pg_temp.reddedilir('çalışan', $q$select public.koop_calisan_ac((select id from _k where ad = 'yesil'), 'sutcu1', 'Sütçü Bir', null, 'personel', 'Gizli1234')$q$, 'henüz onaylanmadı');
reset role;
select pg_temp.reddedilir('sütçü daveti', $q$insert into public.kooperatif_sutcu_davetleri (kooperatif_id, ad, kod_iz, bitis) select id, 'Sütçü', 'iz', now() + interval '1 day' from _k where ad = 'yesil'$q$, 'henüz onaylanmadı');
select pg_temp.reddedilir('çiftçi bağlantısı', $q$update public.kooperatif_uyeleri set farm_id = 'b9000000-0000-0000-0000-000000000001' where ad = 'Üye Bir'$q$, 'henüz onaylanmadı');

-- 4: onay isteği: hatalı numara ve telefon reddedilir, başkası gönderemez; yöneticiye bildirim yazılır
select pg_temp.kim('b903');
select pg_temp.reddedilir('başkası gönderemez', $q$select public.kooperatif_onaya_gonder((select id from _k where ad = 'yesil'), '4840847211', 'Veli Ali', '05321234567')$q$, 'ana yöneticisi');
select pg_temp.reddedilir('başkası göremez', $q$select public.kooperatif_onay_durumu((select id from _k where ad = 'yesil'))$q$, 'erişiminiz yok');
insert into _k select 'sahte', public.kooperatif_olustur('Sahte Koop', 'Konya', 'Ereğli', 'Veli Ali');
select public.kooperatif_onaya_gonder((select id from _k where ad = 'sahte'), '4840847211', 'Veli Ali', '05321234568');
select pg_temp.kim('b902');
select pg_temp.reddedilir('T.C. no', $q$select public.kooperatif_onaya_gonder((select id from _k where ad = 'yesil'), '10000000146', 'Ali Veli', '05321234567')$q$, 'Vergi numarası hatalı');
select pg_temp.reddedilir('telefon', $q$select public.kooperatif_onaya_gonder((select id from _k where ad = 'yesil'), '4840847211', 'Ali Veli', '123')$q$, 'Telefonu');
select public.kooperatif_onaya_gonder((select id from _k where ad = 'yesil'), '484 084 72 11', 'Ali Veli', '+90 532 123 45 67');
select pg_temp.dogru('bekliyor', public.kooperatif_onay_durumu((select id from _k where ad = 'yesil')) @> '{"onay":"bekliyor","telefon":"05321234567","vergi_no":"4840847211"}');
select pg_temp.reddedilir('iki kez', $q$select public.kooperatif_onaya_gonder((select id from _k where ad = 'yesil'), '4840847211', 'Ali Veli', '05321234567')$q$, 'sonucu bekleniyor');
select pg_temp.reddedilir('beklerken süt', 'select pg_temp.sut()', 'henüz onaylanmadı');
reset role;
select pg_temp.dogru('yöneticiye bildirim', (select count(*) = 2 and bool_and(hedef = '/yonetim') from public.push_anlik where user_id = '00000000-0000-0000-0000-00000000b901' and baslik = 'Kooperatif onay bekliyor'));

-- 5: ret nedeni zorunlu; düzeltip yeniden gönderir; onaylanınca işlemler açılır; aynı numara ikinci kez onaylanmaz
select pg_temp.kim('b901');
select pg_temp.dogru('aynı vergi uyarısı', (select ayni_vergi from public.platform_kooperatif_onaylari() where kooperatif_id = (select id from _k where ad = 'yesil')));
select pg_temp.reddedilir('nedensiz ret', $q$select public.platform_kooperatif_onay_sonuc((select id from _k where ad = 'yesil'), false)$q$, 'Ret nedenini');
select public.platform_kooperatif_onay_sonuc((select id from _k where ad = 'yesil'), false, 'Unvan levhayla aynı değil');
select pg_temp.reddedilir('beklemeyen', $q$select public.platform_kooperatif_onay_sonuc((select id from _k where ad = 'yesil'), true)$q$, 'bekleyen onay isteği yok');
select pg_temp.kim('b902');
select pg_temp.dogru('ret nedeni', public.kooperatif_onay_durumu((select id from _k where ad = 'yesil')) ->> 'cevap' = 'Unvan levhayla aynı değil');
select public.kooperatif_onaya_gonder((select id from _k where ad = 'yesil'), '4840847211', 'Ali Veli', '05321234567');
select pg_temp.kim('b901');
select public.platform_kooperatif_onay_sonuc((select id from _k where ad = 'yesil'), true);
select pg_temp.reddedilir('aynı numara', $q$select public.platform_kooperatif_onay_sonuc((select id from _k where ad = 'sahte'), true)$q$, 'onaylanmış başka');
select pg_temp.kim('b902');
select pg_temp.sut();
reset role;
update public.kooperatif_uyeleri set farm_id = 'b9000000-0000-0000-0000-000000000001' where ad = 'Üye Bir';
select pg_temp.dogru('kooperatife bildirim', (select count(*) = 2 from public.push_anlik where user_id = '00000000-0000-0000-0000-00000000b902' and hedef = '/kooperatif'));
-- 6: kapatılan kooperatifin sahibi yeni kooperatif açarak kapatmayı aşamaz
update public.kooperatifler set aktif = false where id = (select id from _k where ad = 'yesil');
select pg_temp.kim('b902');
select pg_temp.reddedilir('kapatma aşılmaz', $q$select public.kooperatif_olustur('Yeni Koop', 'Konya', 'Ereğli', 'Ali Veli')$q$, 'zaten bir kooperatife');
reset role;
rollback;
