-- Agrovia 53. veritabanı dosyası (20270121000001_whatsapp_destek.sql, Sürüm 4.19) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000f501', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000f502', 'ciftci@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000f501');
create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'app_metadata', '{}'::json)::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;

select pg_temp.olarak('00000000-0000-0000-0000-00000000f501');
do $$ declare j jsonb; begin
  j := public.destek_ayarla('0532 123 45 67', ' Hafta içi 09.00–18.00 ');
  if j ->> 'whatsapp' <> '905321234567' or j ->> 'saatler' <> 'Hafta içi 09.00–18.00' then raise exception 'T1 %', j; end if;
  j := public.destek_ayarla('+90 (532) 765 43 21', null);
  if j ->> 'whatsapp' <> '905327654321' or j ->> 'saatler' is not null then raise exception 'T1b %', j; end if;
  if (public.destek_ayarla('532 765 43 21', null)) ->> 'whatsapp' <> '905327654321' then raise exception 'T1c'; end if;
  begin perform public.destek_ayarla('12345', null); raise exception 'T1 kısa numara'; exception when sqlstate '22023' then null; end;
  insert into _sonuc values (1, 'Yönetici numarayı yazar; 05xx, +90 ve 5xx biçimleri 90 ile başlayan rakamlara çevrilir; kısa numara reddedilir', 'geçti');
end $$;

select pg_temp.olarak('00000000-0000-0000-0000-00000000f502');
do $$ begin
  begin perform public.destek_ayarla('05321112233', null); raise exception 'T2 yönetici olmayan yazdı'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.platform_ayarlari; raise exception 'T2 tablo doğrudan okundu'; exception when insufficient_privilege then null; end;
  if public.destek_bilgisi() ->> 'whatsapp' <> '905327654321' then raise exception 'T2 okuma'; end if;
  insert into _sonuc values (2, 'Yönetici olmayan yazamaz, tabloyu doğrudan okuyamaz; destek_bilgisi okunur', 'geçti');
end $$;
reset role;
set local role anon;
do $$ begin
  if public.destek_bilgisi() ->> 'whatsapp' <> '905327654321' then raise exception 'T3 anon okuyamadı'; end if;
  begin perform public.destek_ayarla('05321112233', null); raise exception 'T3 anon yazdı'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (3, 'Giriş yapmamış ziyaretçi (site) numarayı okur, yazamaz; numara silinince boş döner', 'geçti');
end $$;
reset role;
select pg_temp.olarak('00000000-0000-0000-0000-00000000f501');
do $$ begin if (public.destek_ayarla('', null)) ->> 'whatsapp' is not null then raise exception 'T3 silinmedi'; end if; end $$;
reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
