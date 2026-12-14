-- Agrovia 50. veritabanı dosyası (20270118000001_guvenlik_2.sql, Sürüm 4.14) testleri:
-- ilk girişte şifre değiştirme zorunluluğu (veritabanında), davet kodunun toplayıcıdan gizlenmesi,
-- ilaç bekleme tarihlerinin korunması, hayvan silinince görevin kalması, bcrypt 10 tur.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000f201', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000f202', 'mudur@koop-g.test', now()),
  ('00000000-0000-0000-0000-00000000f204', 'sahip@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000f201');
insert into public.farms (id, ad) values ('f2000000-0000-0000-0000-000000000001', 'Çiftlik G');
insert into public.farm_members (farm_id, user_id, rol) values ('f2000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000f204', 'sahip');
-- sifre_degistir: oturum anahtarındaki app_metadata işareti (GoTrue'nun yazdığı gibi)
create or replace function pg_temp.olarak(p uuid, p_isaret boolean default false) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated',
    'app_metadata', case when p_isaret then json_build_object('sifre_degistir', true) else '{}'::json end)::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid, boolean) to authenticated, anon;
create temp table _k (ad text primary key, id uuid);
grant all on _k to authenticated;
create or replace function pg_temp.k(p text) returns uuid language sql security definer as $$ select id from _k where ad = p $$;
grant execute on function pg_temp.k(text) to authenticated;

-- 1: personel hesabı işaretli açılır; işaret app_metadata'da, bcrypt 10 tur; işaretliyken işletme verisi görünmez
select pg_temp.olarak('00000000-0000-0000-0000-00000000f204');
insert into _k select 'p', public.personel_ac('f2000000-0000-0000-0000-000000000001', 'g.personel', 'G Personel', 'personel', 'Gecici123');
insert into public.animals (farm_id, kupe, cinsiyet, dogum_tarihi, giris) values ('f2000000-0000-0000-0000-000000000001', 'TR0000000001', 'D', current_date - 900, 'İşletmede doğdu');
reset role;
do $$ begin
  if (select (raw_app_meta_data ->> 'sifre_degistir')::boolean from auth.users where id = pg_temp.k('p')) is not true then raise exception 'T1 app_metadata işareti yok'; end if;
  if (select encrypted_password from auth.users where id = pg_temp.k('p')) not like '$2a$10$%' then raise exception 'T1 bcrypt turu 10 değil'; end if;
  if not exists (select 1 from public._sifre_degisim where user_id = pg_temp.k('p')) then raise exception 'T1 eski şifre izi yok'; end if;
end $$;
select pg_temp.olarak(pg_temp.k('p'), true);
do $$ begin
  if exists (select 1 from public.animals) then raise exception 'T1 şifresini değiştirmeden hayvan gördü'; end if;
  if public.uye_mi('f2000000-0000-0000-0000-000000000001') then raise exception 'T1 uye_mi işaretliyken doğru'; end if;
  -- şifre değiştirmeden işaret kaldırılamaz
  begin perform public.sifre_degisti(); raise exception 'T1 şifre değişmeden işaret kalktı'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (1, 'Geçici şifreli hesapta işaret değiştirilemeyen yerde (app_metadata), bcrypt 10 tur; şifre değişmeden işletme verisi görünmez, işaret kaldırılamaz', 'geçti');
end $$;
reset role;

-- 2: şifre değişince işaret kalkar ve erişim gelir
update auth.users set encrypted_password = extensions.crypt('YeniSifre9', extensions.gen_salt('bf', 10)) where id = pg_temp.k('p');
select pg_temp.olarak(pg_temp.k('p'), true);
do $$ begin perform public.sifre_degisti(); end $$;
reset role;
do $$ begin
  if (select raw_app_meta_data ? 'sifre_degistir' from auth.users where id = pg_temp.k('p')) then raise exception 'T2 işaret kalkmadı'; end if;
  if exists (select 1 from public._sifre_degisim where user_id = pg_temp.k('p')) then raise exception 'T2 iz silinmedi'; end if;
end $$;
select pg_temp.olarak(pg_temp.k('p'), false);
do $$ begin
  if not exists (select 1 from public.animals) then raise exception 'T2 şifre değişince hayvan görmedi'; end if;
  insert into _sonuc values (2, 'Şifre gerçekten değişince işaret kalkar, yeni oturumda erişim gelir', 'geçti');
end $$;
reset role;

-- 3: sahip şifreyi sıfırlayınca işaret yeniden konur
select pg_temp.olarak('00000000-0000-0000-0000-00000000f204');
do $$ begin perform public.personel_sifre('f2000000-0000-0000-0000-000000000001', pg_temp.k('p'), 'Sifirla456'); end $$;
reset role;
do $$ begin
  if (select (raw_app_meta_data ->> 'sifre_degistir')::boolean from auth.users where id = pg_temp.k('p')) is not true
     or not exists (select 1 from public._sifre_degisim where user_id = pg_temp.k('p')) then raise exception 'T3 sıfırlamada işaret konmadı'; end if;
  insert into _sonuc values (3, 'Şifre sıfırlanınca işaret ve eski şifre izi yeniden konur', 'geçti');
end $$;

-- 4: davet kodu: toplayıcı ve sütun okuması kapalı, yönetici fonksiyonla görür
select pg_temp.olarak('00000000-0000-0000-0000-00000000f201');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'G Kooperatifi', 'Konya', '', 'mudur@koop-g.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000f202');
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('a'), '1', 'Üye 1');
insert into _k select 'u1', id from public.kooperatif_uyeleri where uye_no = '1';
insert into _k select 'top', public.koop_calisan_ac(pg_temp.k('a'), 'g.toplayici', 'G Toplayıcı', null, 'personel', 'Gecici123');
do $$ begin perform public.koop_uye_ata(pg_temp.k('a'), pg_temp.k('top'), array[pg_temp.k('u1')]); end $$;
do $$ declare n int; begin
  begin perform davet_kodu from public.kooperatif_uyeleri; raise exception 'T4 yönetici sütunu doğrudan okudu'; exception when insufficient_privilege then null; end;
  select count(*) into n from public.koop_davet_kodlari(pg_temp.k('a')) where davet_kodu ~ '^[A-Z0-9]{3}-[A-Z0-9]{3}$';
  if n <> 1 then raise exception 'T4 yönetici kodu göremedi'; end if;
  if (select count(*) from public.kooperatif_uyeleri) <> 1 then raise exception 'T4 diğer sütunlar okunamadı'; end if;
end $$;
reset role;
update auth.users set encrypted_password = extensions.crypt('Toplayici9', extensions.gen_salt('bf', 10)) where email = 'g.toplayici@personel.agrovia.invalid';
delete from public._sifre_degisim where user_id = (select id from auth.users where email = 'g.toplayici@personel.agrovia.invalid');
insert into _k select 'topu', id from auth.users where email = 'g.toplayici@personel.agrovia.invalid';
select pg_temp.olarak(pg_temp.k('topu'), false);
do $$ begin
  if (select count(*) from public.kooperatif_uyeleri) <> 1 then raise exception 'T4 toplayıcı atanan üyeyi görmedi'; end if;
  begin perform davet_kodu from public.kooperatif_uyeleri; raise exception 'T4 toplayıcı davet kodunu okudu'; exception when insufficient_privilege then null; end;
  if exists (select 1 from public.koop_davet_kodlari(pg_temp.k('a'))) then raise exception 'T4 toplayıcı fonksiyonla kodu gördü'; end if;
  insert into _sonuc values (4, 'Davet kodu sütunu doğrudan okunamaz; yalnız kooperatif yöneticisi koop_davet_kodlari ile görür, toplayıcı görmez', 'geçti');
end $$;
-- işaretli toplayıcı kooperatif verisine erişemez
select pg_temp.olarak(pg_temp.k('topu'), true);
do $$ begin
  if exists (select 1 from public.kooperatif_uyeleri) then raise exception 'T5 işaretli toplayıcı üye gördü'; end if;
  insert into _sonuc values (5, 'Şifresini değiştirmesi gereken kooperatif çalışanı üye ve süt göremez', 'geçti');
end $$;
reset role;

-- 6: ilaç bekleme tarihleri: başkasının kaydını personel değiştiremez, kendi kaydını ve yönetici değiştirebilir
do $$ declare t uuid; t2 uuid; a uuid := (select id from public.animals where kupe = 'TR0000000001'); begin
  insert into public.treatments (farm_id, animal_id, ilac, baslangic, sut_bekleme_bitis, created_by)
    values ('f2000000-0000-0000-0000-000000000001', a, 'Antibiyotik', current_date, current_date + 5, '00000000-0000-0000-0000-00000000f204') returning id into t;
  insert into public.treatments (farm_id, animal_id, ilac, baslangic, sut_bekleme_bitis, created_by)
    values ('f2000000-0000-0000-0000-000000000001', a, 'Vitamin', current_date, current_date + 2, pg_temp.k('p')) returning id into t2;
  insert into _k values ('t', t), ('t2', t2);
end $$;
select pg_temp.olarak(pg_temp.k('p'), false);
do $$ begin
  begin update public.treatments set sut_bekleme_bitis = current_date where id = pg_temp.k('t'); raise exception 'T6 personel başkasının bekleme tarihini kısalttı';
  exception when insufficient_privilege then null; end;
  update public.treatments set notlar = 'Kontrol edildi' where id = pg_temp.k('t');
  update public.treatments set sut_bekleme_bitis = current_date + 3 where id = pg_temp.k('t2');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000f204');
do $$ begin
  update public.treatments set sut_bekleme_bitis = current_date + 4 where id = pg_temp.k('t');
  insert into _sonuc values (6, 'İlaç bekleme tarihini yalnız kaydı giren veya sahip/yönetici değiştirir; not serbest', 'geçti');
end $$;

-- 7: hayvan silinince ona bağlı görev kalır, hayvan bağı boşalır
do $$ declare a uuid := (select id from public.animals where kupe = 'TR0000000001'); g uuid; begin
  insert into public.tasks (farm_id, baslik, animal_id, baslangic) values ('f2000000-0000-0000-0000-000000000001', 'Kontrol', a, current_date) returning id into g;
  delete from public.treatments where animal_id = a;
  delete from public.animals where id = a;
  if not exists (select 1 from public.tasks where id = g and animal_id is null) then raise exception 'T7 görev silindi veya bağ kalmadı'; end if;
  insert into _sonuc values (7, 'Hayvan silinince ona bağlı görev kalır, hayvan bağı boşalır', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
