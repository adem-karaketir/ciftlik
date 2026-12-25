-- 85. dosya (G4: kooperatif yetkisi e-postaya değil kişiye bağlı) testleri. Tek işlemde çalışır, sonunda geri alınır; uydurma hesaplar.
begin;
create temp table _sonuc (no int, test text, sonuc text); grant all on _sonuc to authenticated;
create temp table _k (ad text primary key, id uuid default gen_random_uuid(), eposta text); grant select on _k to authenticated;
insert into _k (ad, eposta) select a, a || '@kisi.test' from unnest(array['mudur', 'davetli', 'yabanci', 'ikinci', 'onaysiz']) a;
insert into _k (ad, eposta) values ('sutcu', 'sutcu@personel.agrovia.invalid');
insert into auth.users (id, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data) select id, eposta, case when ad <> 'onaysiz' then now() end, '{}', '{}' from _k;
create or replace function pg_temp.k(p text) returns uuid language sql as $$ select id from _k where ad = p $$;
insert into public.kooperatifler (id, ad, aktif) values ('a8500000-0000-4000-8000-00000000000a', 'Kişi Koop', true), ('a8500000-0000-4000-8000-00000000000b', 'Öbür Koop', true);
insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, user_id, rol, aktif, ana, ad) values
  ('a8500000-0000-4000-8000-00000000000a', 'mudur@kisi.test', pg_temp.k('mudur'), 'yonetici', true, true, 'Müdür'),
  ('a8500000-0000-4000-8000-00000000000a', 'davetli@kisi.test', null, 'yonetici', true, false, 'Davetli'),
  ('a8500000-0000-4000-8000-00000000000a', 'onaysiz@kisi.test', null, 'yonetici', true, false, 'Onaysız'),
  ('a8500000-0000-4000-8000-00000000000a', 'sutcu@personel.agrovia.invalid', pg_temp.k('sutcu'), 'personel', true, false, 'Sütçü'),
  ('a8500000-0000-4000-8000-00000000000b', 'ikinci@kisi.test', pg_temp.k('ikinci'), 'yonetici', true, true, 'İkinci');

create or replace function pg_temp.de(p text, q text) returns text language plpgsql as $$ declare v text; begin
  perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.k(p), 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', pg_temp.k(p)::text, true);
  begin perform set_config('role', 'authenticated', true); execute q into v; exception when others then v := 'HATA ' || sqlerrm; end; perform set_config('role', 'postgres', true); return coalesce(v, 'boş'); end $$;
create or replace function pg_temp.yet(p text) returns text language sql as $$
  select pg_temp.de(p, 'select public.kooperatif_yetkili_mi(''a8500000-0000-4000-8000-00000000000a'')::text || ''/'' || public.kooperatif_yonetici_mi(''a8500000-0000-4000-8000-00000000000a'')::text') $$;
create or replace function pg_temp.kim(p text) returns text language sql as $$ select coalesce((select k.ad from _k k where k.id = y.user_id), 'yok') from public.kooperatif_yetkilileri y where y.kooperatif_id = 'a8500000-0000-4000-8000-00000000000a' and y.ad = p $$;
create or replace function pg_temp.bak(n int, t text, gelen text, bek text) returns void language sql as $$ insert into _sonuc values (n, t, case when gelen is not distinct from bek then 'TAMAM' else 'KALDI: ' || coalesce(gelen, 'null') || ' (beklenen ' || bek || ')' end) $$;

do $$
declare k constant text := '''a8500000-0000-4000-8000-00000000000a'''; h text; begin
  -- Bugünkü davranış aynı kalır
  perform pg_temp.bak(1, 'Müdür ve sütçü bugünkü yetkisini korur', pg_temp.yet('mudur') || ' ' || pg_temp.yet('sutcu'), 'true/true true/false');
  perform pg_temp.bak(2, 'Yabancının ve başka kooperatifin yöneticisinin yetkisi yoktur', pg_temp.yet('yabanci') || ' ' || pg_temp.yet('ikinci'), 'false/false false/false');
  perform pg_temp.bak(3, 'Davetli onaylı adresiyle ilk girişte yetki alır', pg_temp.yet('davetli'), 'true/true');
  h := pg_temp.de('davetli', 'select public.kooperatif_bilgisi() ->> ''rol''');
  perform pg_temp.bak(4, 'İlk girişte kimlik bir kez yazılır', h || ' ' || pg_temp.kim('Davetli'), 'yonetici davetli');
  perform pg_temp.bak(5, 'Adresi onaylanmamış davetli yetki alamaz', pg_temp.yet('onaysiz') || ' ' || pg_temp.de('onaysiz', 'select public.kooperatif_bilgisi()::text'), 'false/false boş');
  -- G4: müdür e-postasını değiştirir, eski adresi bir yabancı alıp onaylar
  update auth.users set email = 'mudur.yeni@kisi.test' where id = pg_temp.k('mudur');
  perform pg_temp.bak(6, 'G4: e-postasını değiştiren müdür yetkisini kaybetmez', pg_temp.yet('mudur') || ' ' || pg_temp.de('mudur', 'select public.kooperatif_bilgisi() ->> ''rol'''), 'true/true yonetici');
  update auth.users set email = 'mudur@kisi.test' where id = pg_temp.k('yabanci');
  perform pg_temp.bak(7, 'G4: bırakılan adresi alan yabancı yetki kazanmaz', pg_temp.yet('yabanci') || ' ' || pg_temp.de('yabanci', 'select public.kooperatif_bilgisi()::text'), 'false/false boş');
  perform pg_temp.bak(8, 'G4: yabancının girişi kayıttaki kişiyi değiştirmez', pg_temp.kim('Müdür'), 'mudur');
  perform pg_temp.bak(9, 'G4: yabancı çalışan listesini göremez, sütçü numarası alamaz', (pg_temp.de('yabanci', format('select count(*)::text from public.koop_calisanlar(%s)', k)) like 'HATA%')::text, 'true');
  perform pg_temp.bak(10, 'Hesap özeti yabancıya bu kooperatifi göstermez, müdüre gösterir', (pg_temp.de('yabanci', 'select public.hesabim()::text') like '%Kişi Koop%')::text || ' ' || (pg_temp.de('mudur', 'select public.hesabim()::text') like '%Kişi Koop%')::text, 'false true');
  -- "Ben" denetimleri kişiye göre
  perform pg_temp.bak(11, 'Çalışan listesinde "ben" yeni e-postada da doğru kişidir', pg_temp.de('mudur', format('select string_agg(ad, '','') from public.koop_calisanlar(%s) where ben', k)), 'Müdür');
  perform pg_temp.bak(12, 'Müdür e-postasını değiştirse de kendi rolünü değiştiremez, kendini silemez',
    (pg_temp.de('mudur', format('select public.koop_calisan_sil(%s, %L)::text', k, (select id from public.kooperatif_yetkilileri where ad = 'Müdür' and user_id = pg_temp.k('mudur')))) like 'HATA%')::text, 'true');
  -- Aynı kişiye iki kayıt: bağlı kayıt önceliklidir, yetki kaybolmaz
  insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, rol, aktif, ad) values ('a8500000-0000-4000-8000-00000000000a', 'mudur.yeni@kisi.test', 'personel', true, 'Müdür yeni adres');
  perform pg_temp.bak(13, 'Yeni adresiyle ikinci kez eklenen müdür yönetici kalır', pg_temp.de('mudur', 'select public.kooperatif_bilgisi() ->> ''rol''') || ' ' || pg_temp.yet('mudur'), 'yonetici true/true');
  -- Kapatılan yetki
  update public.kooperatif_yetkilileri set aktif = false where user_id = pg_temp.k('davetli');
  perform pg_temp.bak(14, 'Pasif yetkili yetkisizdir; yalnız "kapalı" bilgisi alır', pg_temp.yet('davetli') || ' ' || pg_temp.de('davetli', 'select public.kooperatif_bilgisi() ->> ''kapali'''), 'false/false true');
  perform pg_temp.bak(15, 'Yardımcı işlev dışarıdan çağrılamaz', (pg_temp.de('yabanci', 'select public._yetkili_benim(null, ''mudur@kisi.test'')::text') like 'HATA permission denied%')::text, 'true');
  update public.kooperatif_yetkilileri set user_id = pg_temp.k('onaysiz') where eposta = 'onaysiz@kisi.test';
  perform pg_temp.bak(16, 'Kimliği bağlı olsa da onaylı adresi olmayan hesap yetki alamaz', pg_temp.yet('onaysiz'), 'false/false');
  -- Hesap silinince adres yeni sahibine yetki vermez
  update public.kooperatif_yetkilileri set aktif = true where user_id = pg_temp.k('davetli');
  delete from auth.users where id = pg_temp.k('davetli'); update auth.users set email = 'davetli@kisi.test' where id = pg_temp.k('yabanci');
  perform pg_temp.bak(17, 'Hesabı silinen yetkilinin adresini alan kişi yetki kazanmaz', pg_temp.yet('yabanci') || ' ' || pg_temp.kim('Davetli'), 'false/false yok');
end $$;
select no || '. ' || test || ' → ' || sonuc from _sonuc order by no;
do $$ begin if exists (select 1 from _sonuc where sonuc <> 'TAMAM') then raise exception 'KALDI: %', (select string_agg(no::text, ', ' order by no) from _sonuc where sonuc <> 'TAMAM'); end if; end $$;
rollback;
