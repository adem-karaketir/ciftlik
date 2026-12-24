-- Agrovia 86. veritabanı dosyası (20270223000001_sorun_bildir.sql, Sürüm 5.7) testleri. Tek işlemde çalışır, sonunda geri alınır.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-000000008601', 'kurucu86@agrovia.test', now()), ('00000000-0000-0000-0000-000000008602', 'a86@agrovia.test', now()), ('00000000-0000-0000-0000-000000008603', 'b86@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-000000008601');
create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'app_metadata', '{}'::json)::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;

select pg_temp.olarak('00000000-0000-0000-0000-000000008602');
do $$ declare i int; begin
  perform public.sorun_bildir('86000000-0000-0000-0000-000000000001', 'sorun', '  Süt kaydı bekliyor mu?  ', '/sut', 'abc1234', 'iPhone, uygulama');
  perform public.sorun_bildir('86000000-0000-0000-0000-000000000001', 'sorun', 'Süt kaydı bekliyor', '/sut', 'abc1234', 'iPhone, uygulama');
  if (select count(*) from public.sorunlarim()) <> 1 then raise exception 'T1 yinelenen istek ikinci satır açtı'; end if;
  perform public.sorun_bildir('86000000-0000-0000-0000-000000000001', 'sorun', 'Süt kaydı bekliyor', '/sut', 'abc1234', 'iPhone, uygulama');
  if (select metin || durum from public.sorunlarim()) <> 'Süt kaydı bekliyoryeni' then raise exception 'T1 içerik'; end if;
  insert into _sonuc values (1, 'Bildirim yazılır; aynı numarayla yeniden gönderilince tek satır kalır ve son yazılan geçerlidir', 'geçti');
  begin perform public.sorun_bildir(gen_random_uuid(), 'sorun', 'kısa', '/', '1', 'x'); raise exception 'T2 kısa'; exception when sqlstate '22023' then null; end;
  begin perform public.sorun_bildir(gen_random_uuid(), 'baska', 'yeterince uzun', '/', '1', 'x'); raise exception 'T2 tür'; exception when sqlstate '22023' then null; end;
  begin perform public.sorun_bildir(gen_random_uuid(), null, 'yeterince uzun', '/', '1', 'x'); raise exception 'T2 boş tür'; exception when sqlstate '22023' then null; end;
  begin perform 1 from public.sorun_bildirimleri; raise exception 'T2 tablo okundu'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.hata_kayitlari; raise exception 'T2 hata tablosu okundu'; exception when insufficient_privilege then null; end;
  begin perform public.platform_sorunlar(); raise exception 'T2 yönetici olmayan gördü'; exception when insufficient_privilege then null; end;
  begin perform public.platform_hatalar(); raise exception 'T2 hata listesi'; exception when insufficient_privilege then null; end;
  begin perform public.platform_sorun_guncelle('86000000-0000-0000-0000-000000000001', 'cozuldu', null); raise exception 'T2 güncelledi'; exception when insufficient_privilege then null; end;
  begin perform public._teknik_bilgi('a', 'a'); raise exception 'T2 iç işlev'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (2, 'Geçersiz bildirim reddedilir; kullanıcı tablolara ve yönetici işlevlerine erişemez', 'geçti');
  for i in 2..10 loop perform public.sorun_bildir(('86000000-0000-0000-0000-0000000000' || lpad(i::text, 2, '0'))::uuid, 'oneri', 'Öneri ' || i || ' uzun metin', '/x''; drop', 'ABC', '<b>'); end loop;
  begin perform public.sorun_bildir(gen_random_uuid(), 'oneri', 'Onbirinci bildirim', '/', '1', 'x'); raise exception 'T3 sınır yok'; exception when sqlstate 'P0001' then if sqlerrm not like 'Bugün çok%' then raise; end if; end;
  insert into _sonuc values (3, 'Günde en çok 10 bildirim', 'geçti');
end $$;

select pg_temp.olarak('00000000-0000-0000-0000-000000008603');
do $$ declare i int; begin
  if exists (select 1 from public.sorunlarim()) then raise exception 'T4 başkasının bildirimi göründü'; end if;
  begin perform public.sorun_bildir('86000000-0000-0000-0000-000000000001', 'sorun', 'Başkasının numarası', '/', '1', 'x'); raise exception 'T4 numara çakışması'; exception when sqlstate '22023' then null; end;
  insert into _sonuc values (4, 'Kişi başkasının bildirimini göremez, üstüne yazamaz', 'geçti');
  perform public.hata_bildir('TypeError', 'Cannot read properties of undefined', 'index-Ab1.js:12:34', '/hayvanlar/:id', 'abc1234', 'Android');
  perform public.hata_bildir('TypeError', 'Cannot read properties of undefined', 'index-Ab1.js:12:34', '/hayvanlar/:id', 'abc1234', 'Android');
  perform public.hata_bildir('Hata', 'Ayşe Yılmaz ayse@ornek.test 5.000 ₺', 'C:\gizli', '/hayvanlar?ad=Ayşe', 'abc1234', 'Android');
  perform public.hata_bildir('AliKaya', '', '', '/', '1', 'Android');
  perform public.hata_bildir('drop table; --', 'x', 'x', 'x', 'x', 'x');
  perform public.hata_bildir(null, null, null, null, null, null);
  for i in 1..40 loop perform public.hata_bildir('RangeError', 'Invalid array length', null, '/', 'abc1234', 'Android'); end loop;
end $$;

select pg_temp.olarak('00000000-0000-0000-0000-000000008601');
do $$ declare r record; begin
  if (select adet from public.platform_hatalar() where ad = 'TypeError') <> 2 then raise exception 'T5 sayım'; end if;
  select * into r from public.platform_hatalar() where ad = 'Hata';
  if r.mesaj || r.yer || r.sayfa <> '' then raise exception 'T5 kişisel içerik yazıldı: %', r; end if;
  if (select sum(adet) from public.platform_hatalar()) <> 20 then raise exception 'T5 günlük sınır %', (select sum(adet) from public.platform_hatalar()); end if;
  insert into _sonuc values (5, 'Aynı hata tek satırda sayılır; beklenmeyen biçimdeki içerik yazılmaz; kişi başına günde 20', 'geçti');
  if (select count(*) from public.platform_sorunlar()) <> 10 then raise exception 'T6 liste'; end if;
  if exists (select 1 from public.platform_sorunlar() where tur = 'oneri' and sayfa || surum || cihaz <> '') then raise exception 'T6 bozuk teknik bilgi yazıldı'; end if;
  perform public.platform_sorun_guncelle('86000000-0000-0000-0000-000000000001', 'cozuldu', ' Düzeltildi, yenileyin. ');
  begin perform public.platform_sorun_guncelle('86000000-0000-0000-0000-000000000001', 'silindi', null); raise exception 'T6 durum'; exception when sqlstate '22023' then null; end;
  begin perform public.platform_sorun_guncelle(gen_random_uuid(), 'yeni', null); raise exception 'T6 yok'; exception when sqlstate 'P0002' then null; end;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-000000008602');
do $$ begin
  begin perform public.sorun_bildir('86000000-0000-0000-0000-000000000001', 'sorun', 'Sonradan değişen yazı', '/', '1', 'x'); raise exception 'T6 bakılan bildirim değişti'; exception when sqlstate 'P0001' then if sqlerrm not like 'Bu bildirim%' then raise; end if; end;
  if (select durum || cevap from public.sorunlarim() where id = '86000000-0000-0000-0000-000000000001') <> 'cozulduDüzeltildi, yenileyin.' then raise exception 'T6 cevap görünmedi'; end if;
  insert into _sonuc values (6, 'Yönetici cevaplar, kişi cevabı görür', 'geçti');
end $$;
reset role; set local role anon;
do $$ begin
  begin perform public.sorun_bildir(gen_random_uuid(), 'sorun', 'Girişsiz bildirim', '/', '1', 'x'); raise exception 'T7'; exception when insufficient_privilege then null; end;
  begin perform public.hata_bildir('TypeError', '', '', '/', '1', 'x'); raise exception 'T7 hata'; exception when insufficient_privilege then null; end;
  begin perform public.sorunlarim(); raise exception 'T7 liste'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (7, 'Giriş yapmamış kişi hiçbirini çağıramaz', 'geçti');
end $$;
reset role;
do $$ begin
  insert into public.sorun_bildirimleri (id, user_id, tur, metin, durum, olusturma, guncelleme)
    select gen_random_uuid(), '00000000-0000-0000-0000-000000008603', 'sorun', 'Toplu bildirim', d, now() - make_interval(days => g), now() - make_interval(days => case when d = 'yeni' then 400 else g end)
      from generate_series(1, 364) g, unnest(array['yeni', 'kapandi']) d;
  insert into public.sorun_bildirimleri (id, user_id, tur, metin, durum, guncelleme) values (gen_random_uuid(), '00000000-0000-0000-0000-000000008603', 'sorun', 'Bir yıllık', 'cozuldu', now() - interval '366 days');
  insert into public.hata_kayitlari (gun, ad) values (current_date - 90, 'Hata'), (current_date - 80, 'Hata');
  perform public.sorun_temizle();
  if exists (select 1 from public.sorun_bildirimleri where metin = 'Bir yıllık') or exists (select 1 from public.hata_kayitlari where gun = current_date - 90) then raise exception 'T8 eski kayıt kaldı'; end if;
  if not exists (select 1 from public.hata_kayitlari where gun = current_date - 80) or (select count(*) from public.sorun_bildirimleri where metin = 'Toplu bildirim' and durum = 'yeni') <> 364 then raise exception 'T8 yeni ya da açık kayıt silindi'; end if;
  if not exists (select 1 from cron.job where jobname = 'agrovia-sorun-temizle') then raise exception 'T8 günlük silme kurulmadı'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-000000008601');
do $$ begin
  if (select count(*) from public.platform_sorunlar() where durum = 'yeni') < 190 or (select count(*) from public.platform_sorunlar() where durum in ('cozuldu', 'kapandi')) <> 200
    or (select max(toplam) from public.platform_sorunlar() where durum = 'yeni') < 364 then raise exception 'T8 kalabalık listede bitenler ya da gerçek sayı kayboldu'; end if;
  begin perform public.sorun_temizle(); raise exception 'T8 temizliği kullanıcı çağırdı'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  delete from auth.users where id = '00000000-0000-0000-0000-000000008602';
  if exists (select 1 from public.sorun_bildirimleri where user_id = '00000000-0000-0000-0000-000000008602') then raise exception 'T8 hesap silinince kaldı'; end if;
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'hata_kayitlari' and column_name ~ 'user|farm|koop') then raise exception 'T8 hata kaydında kimlik'; end if;
  insert into _sonuc values (8, 'Süresi dolan kayıt her gece silinir; kalabalık listede bitenler görünür; hesap silinince bildirimleri silinir; hata kaydında kişi ya da işletme sütunu yoktur', 'geçti');
end $$;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
