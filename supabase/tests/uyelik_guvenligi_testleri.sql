-- 84. dosya (üyelik güvenliği: G1, G2, G3, G9) testleri. Tek işlemde çalışır, sonunda geri alınır; uydurma hesaplar.
-- 84. dosya olmadan ✗ veren satırlar hatanın kendisidir (önce hata tekrarlanır, sonra düzeltme doğrulanır).
begin;
create temp table _sonuc (no int, test text, sonuc text); grant all on _sonuc to authenticated;
create temp table _k (ad text primary key, id uuid default gen_random_uuid(), eposta text); grant select on _k to authenticated;
insert into _k (ad, eposta) select a, a || '@uye.test' from unnest(array['sahipA', 'sahipB', 'mudur', 'yeni', 'onaysiz', 'epostali']) a;
insert into _k (ad, eposta) select a, a || '@personel.agrovia.invalid' from unnest(array['ortak', 'ciftkoop', 'tek', 'sutcu', 'tekkoop', 'koopciftlik', 'sutcu2', 'pasifortak']) a;
insert into auth.users (id, email, email_confirmed_at, encrypted_password, raw_app_meta_data, raw_user_meta_data) select id, lower(eposta), case when ad <> 'onaysiz' then now() end, 'eski', '{}', '{}' from _k;
insert into auth.identities (provider_id, user_id, identity_data, provider) select id::text, id, jsonb_build_object('sub', id, 'email', lower(eposta)), 'email' from _k;
insert into auth.sessions (user_id) select id from _k;
create or replace function pg_temp.k(p text) returns uuid language sql as $$ select id from _k where ad = p $$;
insert into public.farms (id, ad) values ('a8400000-0000-4000-8000-00000000000a', 'Üye A'), ('a8400000-0000-4000-8000-00000000000b', 'Üye B');
insert into public.kooperatifler (id, ad, aktif) values ('a8400000-0000-4000-8000-00000000000a', 'Üye Koop', true); -- çiftlik A ile bilerek aynı numara
insert into public.farm_members (farm_id, user_id, rol, aktif) select ('a8400000-0000-4000-8000-00000000000' || f)::uuid, pg_temp.k(u), r::public.uye_rolu, akt from (values
  ('a', 'sahipA', 'sahip', true), ('b', 'sahipB', 'sahip', true), ('a', 'ortak', 'personel', true), ('b', 'ortak', 'personel', true), ('a', 'tek', 'personel', true), ('a', 'ciftkoop', 'personel', true),
  ('a', 'koopciftlik', 'personel', true), ('a', 'pasifortak', 'personel', true), ('b', 'pasifortak', 'personel', false), ('a', 'epostali', 'personel', true), ('b', 'epostali', 'yonetici', true)) v(f, u, r, akt);
insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, user_id, rol, aktif, ana) select 'a8400000-0000-4000-8000-00000000000a', lower(k.eposta), k.id, case when k.ad = 'mudur' then 'yonetici' else 'personel' end, true, k.ad = 'mudur'
  from _k k where k.ad in ('mudur', 'ciftkoop', 'sutcu', 'tekkoop', 'koopciftlik', 'sutcu2');

create or replace function pg_temp.gir(p text) returns void language plpgsql as $$ begin
  perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.k(p), 'role', 'authenticated', 'email', (select lower(eposta) from _k where ad = p))::text, true), set_config('request.jwt.claim.sub', pg_temp.k(p)::text, true); end $$;
-- Kişi olarak çağır; hata iletisini (yoksa 'tamam') döndür
create or replace function pg_temp.cagir(p text, q text) returns text language plpgsql as $$ declare v text := 'tamam'; begin
  perform pg_temp.gir(p); begin perform set_config('role', 'authenticated', true); execute q; exception when others then v := sqlerrm; end; perform set_config('role', 'postgres', true); return v; end $$;
create or replace function pg_temp.koop(p text) returns uuid language sql as $$ select id from public.kooperatif_yetkilileri where user_id = pg_temp.k(p) $$;
create or replace function pg_temp.durum(p text) returns text language sql as $$
  select (case when u.banned_until is null then 'acik' else 'kapali' end) || '/' || (select count(*) from auth.sessions s where s.user_id = u.id) || '/' || case when u.encrypted_password = 'eski' then 'eski' else 'yeni' end || '/' || case when u.email like '%@silindi.%' then 'silindi' else 'duruyor' end
  from auth.users u where u.id = pg_temp.k(p) $$;
create or replace function pg_temp.bak(n int, t text, gelen text, bek text) returns void language sql as $$ insert into _sonuc values (n, t, case when gelen is not distinct from bek then 'TAMAM' else 'KALDI: ' || coalesce(gelen, 'null') || ' (beklenen ' || bek || ')' end) $$;
create or replace function pg_temp.a() returns text language sql as $$ select '''a8400000-0000-4000-8000-00000000000a''' $$;

do $$
declare h text; red constant text := '%başka bir işletmede de kayıtlı%'; begin
  -- G1
  h := pg_temp.cagir('sahipA', format('select public.personel_sifre(%s, %L, %L)', pg_temp.a(), pg_temp.k('ortak'), 'yeniSifre7'));
  perform pg_temp.bak(1, 'G1: iki çiftlikte kayıtlı kişinin şifresi sıfırlanamaz', (h like red)::text || ' ' || pg_temp.durum('ortak'), 'true acik/1/eski/duruyor');
  h := pg_temp.cagir('sahipA', format('select public.personel_sifre(%s, %L, %L)', pg_temp.a(), pg_temp.k('ciftkoop'), 'yeniSifre7'));
  perform pg_temp.bak(2, 'G1: kooperatifte de çalışan personelin şifresi çiftlikten sıfırlanamaz', (h like red)::text || ' ' || pg_temp.durum('ciftkoop'), 'true acik/1/eski/duruyor');
  h := pg_temp.cagir('mudur', format('select public.koop_calisan_sifre(%s, %L, %L)', pg_temp.a(), pg_temp.koop('ciftkoop'), 'yeniSifre7'));
  perform pg_temp.bak(3, 'G1: çiftlikte de çalışan sütçünün şifresi kooperatiften sıfırlanamaz', (h like red)::text || ' ' || pg_temp.durum('ciftkoop'), 'true acik/1/eski/duruyor');
  h := pg_temp.cagir('sahipA', format('select public.personel_sifre(%s, %L, %L)', pg_temp.a(), pg_temp.k('pasifortak'), 'yeniSifre7'));
  perform pg_temp.bak(4, 'G1: öbür işletmede PASİF üyelik de korunur (yeniden açılabilir)', (h like red)::text || ' ' || pg_temp.durum('pasifortak'), 'true acik/1/eski/duruyor');
  h := pg_temp.cagir('sahipA', format('select public.personel_sifre(%s, %L, %L)', pg_temp.a(), pg_temp.k('tek'), 'yeniSifre7'));
  perform pg_temp.bak(5, 'Tek işletmeli personelde şifre sıfırlama bugünkü gibi çalışır', h || ' ' || pg_temp.durum('tek'), 'tamam acik/0/yeni/duruyor');
  h := pg_temp.cagir('mudur', format('select public.koop_calisan_sifre(%s, %L, %L)', pg_temp.a(), pg_temp.koop('tekkoop'), 'yeniSifre7'));
  perform pg_temp.bak(6, 'Tek kooperatifli sütçüde şifre sıfırlama bugünkü gibi çalışır', h || ' ' || pg_temp.durum('tekkoop'), 'tamam acik/0/yeni/duruyor');
  insert into auth.sessions (user_id) values (pg_temp.k('tek')), (pg_temp.k('tekkoop'));
  -- G2
  h := pg_temp.cagir('sahipA', format('select public.personel_durum(%s, %L, false)', pg_temp.a(), pg_temp.k('ortak')));
  perform pg_temp.bak(7, 'G2: A''da pasifleştirme B''deki üyeliği, hesabı ve oturumu kapatmaz', h || ' ' || pg_temp.durum('ortak') || ' ' || (select string_agg(aktif::text, ',' order by farm_id) from public.farm_members where user_id = pg_temp.k('ortak')), 'tamam acik/1/eski/duruyor false,true');
  perform pg_temp.gir('ortak');
  perform pg_temp.bak(8, 'G2: A''ya erişim yine de o anda kesilir', public.uye_mi('a8400000-0000-4000-8000-00000000000a')::text || ',' || public.uye_mi('a8400000-0000-4000-8000-00000000000b')::text, 'false,true');
  h := pg_temp.cagir('sahipB', format('select public.personel_durum(%L, %L, false)', 'a8400000-0000-4000-8000-00000000000b', pg_temp.k('ortak')));
  perform pg_temp.bak(9, 'G2: son açık üyelik de kapanınca hesap ve oturum kapanır', h || ' ' || pg_temp.durum('ortak'), 'tamam kapali/0/eski/duruyor');
  h := pg_temp.cagir('sahipA', format('select public.personel_durum(%s, %L, true)', pg_temp.a(), pg_temp.k('ortak')));
  perform pg_temp.bak(10, 'G2: yeniden açılınca hesap açılır, öbür işletmedeki pasiflik değişmez', h || ' ' || split_part(pg_temp.durum('ortak'), '/', 1) || ' ' || (select string_agg(aktif::text, ',' order by farm_id) from public.farm_members where user_id = pg_temp.k('ortak')), 'tamam acik true,false');
  h := pg_temp.cagir('mudur', format('select public.koop_calisan_guncelle(%s, %L, %L, null, %L, false)', pg_temp.a(), pg_temp.koop('ciftkoop'), 'Çift Koop', 'personel'));
  perform pg_temp.bak(11, 'G2: kooperatif pasifleştirince çiftlikteki hesabı sürer', h || ' ' || pg_temp.durum('ciftkoop'), 'tamam acik/1/eski/duruyor');
  h := pg_temp.cagir('mudur', format('select public.koop_calisan_guncelle(%s, %L, %L, null, %L, false)', pg_temp.a(), pg_temp.koop('sutcu2'), 'Sütçü İki', 'personel'));
  perform pg_temp.bak(12, 'Tek kooperatifli sütçüyü pasifleştirmek bugünkü gibi hesabı kapatır', h || ' ' || pg_temp.durum('sutcu2'), 'tamam kapali/0/eski/duruyor');
  h := pg_temp.cagir('sahipA', format('select public.personel_durum(%s, %L, false)', pg_temp.a(), pg_temp.k('epostali')));
  perform pg_temp.bak(13, 'G2: e-postalı kişide de öbür işletmedeki oturum kapanmaz', h || ' ' || pg_temp.durum('epostali'), 'tamam acik/1/eski/duruyor');
  -- G9
  h := pg_temp.cagir('sahipA', format('select public.personel_sil(%s, %L)', pg_temp.a(), pg_temp.k('koopciftlik')));
  perform pg_temp.bak(14, 'G9: çiftlikten silmek kooperatif hesabını ve oturumu kapatmaz', h || ' ' || pg_temp.durum('koopciftlik'), 'tamam acik/1/eski/duruyor');
  h := pg_temp.cagir('mudur', format('select public.koop_calisan_sil(%s, %L)', pg_temp.a(), pg_temp.koop('koopciftlik')));
  perform pg_temp.bak(15, 'G9: son üyelik de silinince hesap kapanır, kullanıcı adı boşa çıkar', h || ' ' || pg_temp.durum('koopciftlik'), 'tamam kapali/0/eski/silindi');
  h := pg_temp.cagir('mudur', format('select public.koop_calisan_sil(%s, %L)', pg_temp.a(), pg_temp.koop('ciftkoop')));
  perform pg_temp.bak(16, 'G9: kooperatiften silmek çiftlik hesabını ve oturumu kapatmaz', h || ' ' || pg_temp.durum('ciftkoop'), 'tamam acik/1/eski/duruyor');
  h := pg_temp.cagir('sahipA', format('select public.personel_sil(%s, %L)', pg_temp.a(), pg_temp.k('pasifortak')));
  perform pg_temp.bak(17, 'G9: öbür işletmede yalnız pasif üyelik kaldıysa oturum kapanır ama hesap silinmez', h || ' ' || pg_temp.durum('pasifortak'), 'tamam acik/0/eski/duruyor');
  h := pg_temp.cagir('sahipA', format('select public.personel_sil(%s, %L)', pg_temp.a(), pg_temp.k('tek')));
  perform pg_temp.bak(18, 'Tek işletmeli personeli silmek bugünkü gibi hesabı kapatır', h || ' ' || pg_temp.durum('tek'), 'tamam kapali/0/yeni/silindi');
  -- G3
  h := pg_temp.cagir('sutcu', 'select public.isletme_olustur(''Sütçünün Çiftliği'')');
  perform pg_temp.bak(19, 'G3: kullanıcı adlı sütçü çiftlik kuramaz', (h like '%kendi e-postanızla%')::text || ' ' || (select count(*) from public.farm_members where user_id = pg_temp.k('sutcu')), 'true 0');
  h := pg_temp.cagir('onaysiz', 'select public.isletme_olustur(''Onaysız Çiftlik'')');
  perform pg_temp.bak(20, 'G3: e-postası onaylanmamış hesap çiftlik kuramaz', (h like '%önce e-posta adresinizi onaylayın%')::text, 'true');
  h := pg_temp.cagir('yeni', 'select public.isletme_olustur(''Yeni Çiftlik'')');
  perform pg_temp.bak(21, 'E-postalı yeni kişi bugünkü gibi çiftlik kurar', h || ' ' || (select count(*) from public.farm_members where user_id = pg_temp.k('yeni') and rol = 'sahip'), 'tamam 1');
  h := pg_temp.cagir('mudur', 'select public.isletme_olustur(''Müdürün Çiftliği'')');
  perform pg_temp.bak(22, 'E-postalı kooperatif yöneticisi kendi çiftliğini kurabilir (davranış değişmedi)', h, 'tamam');
  h := pg_temp.cagir('sahipA', format('select public._baska_uyelik(%L, null, null, false)', pg_temp.k('sahipB')));
  perform pg_temp.bak(23, 'Yardımcı işlev dışarıdan çağrılamaz (başkasının üyeliği öğrenilemez)', (h like 'permission denied%')::text, 'true');
  -- Pasiflikten dönüş
  h := pg_temp.cagir('mudur', format('select public.koop_calisan_guncelle(%s, %L, %L, null, %L, true)', pg_temp.a(), pg_temp.koop('sutcu2'), 'Sütçü İki', 'personel'));
  perform pg_temp.bak(24, 'Pasif sütçü yeniden açılınca hesabı da açılır', h || ' ' || pg_temp.durum('sutcu2'), 'tamam acik/0/eski/duruyor');
  -- iki üründe birden kayıtlı kişi: ikisi de kapatır (hesap kapanır), kooperatif geri açar (hesap açılır, çiftlik kapalı kalır)
  insert into public.farm_members (farm_id, user_id, rol, aktif) values ('a8400000-0000-4000-8000-00000000000a', pg_temp.k('sutcu'), 'personel', true);
  h := pg_temp.cagir('sahipA', format('select public.personel_durum(%s, %L, false)', pg_temp.a(), pg_temp.k('sutcu'))) || ' ' || split_part(pg_temp.durum('sutcu'), '/', 1);
  h := h || ' ' || pg_temp.cagir('mudur', format('select public.koop_calisan_guncelle(%s, %L, %L, null, %L, false)', pg_temp.a(), pg_temp.koop('sutcu'), 'Sütçü', 'personel')) || ' ' || split_part(pg_temp.durum('sutcu'), '/', 1);
  h := h || ' ' || pg_temp.cagir('mudur', format('select public.koop_calisan_guncelle(%s, %L, %L, null, %L, true)', pg_temp.a(), pg_temp.koop('sutcu'), 'Sütçü', 'personel')) || ' ' || split_part(pg_temp.durum('sutcu'), '/', 1);
  perform pg_temp.bak(25, 'Çiftlik ve kooperatif kapatınca hesap kapanır; biri geri açınca açılır, öbürü kapalı kalır', h || ' ' || (select aktif from public.farm_members where user_id = pg_temp.k('sutcu'))::text, 'tamam acik tamam kapali tamam acik false');
end $$;
select no || '. ' || test || ' → ' || sonuc from _sonuc order by no;
do $$ begin if exists (select 1 from _sonuc where sonuc <> 'TAMAM') then raise exception 'KALDI: %', (select string_agg(no::text, ', ' order by no) from _sonuc where sonuc <> 'TAMAM'); end if; end $$;
rollback;
