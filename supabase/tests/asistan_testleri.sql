-- Agrovia 72. veritabanı dosyası (20270209000001_asistan.sql, Agrovia AI Faz 1) testleri. 73. ve 74. dosyalar da çalıştırılmış olmalı.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
-- Aynı anda iki istek testi ayrıdır: supabase/tests/asistan_es_zaman.sh
begin;
create temp table _sonuc (no int, test text, sonuc text);
create temp table _k (ad text primary key, id uuid);
grant all on _sonuc, _k to authenticated, anon, service_role;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000a101', 'ai-kurucu@agrovia.test', now()), ('00000000-0000-0000-0000-00000000a102', 'ai-sahip@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000a103', 'ai-personel@agrovia.test', now()), ('00000000-0000-0000-0000-00000000a104', 'ai-baska@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000a105', 'ai-pasif@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000a101');
insert into public.farms (id, ad) values ('a1000000-0000-0000-0000-000000000001', 'AI Test 1'), ('a1000000-0000-0000-0000-000000000002', 'AI Test 2');
insert into public.farm_members (farm_id, user_id, rol, aktif) values
  ('a1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000a101', 'yonetici', true), ('a1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000a102', 'sahip', true),
  ('a1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000a103', 'personel', true), ('a1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000a105', 'personel', false),
  ('a1000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000a104', 'sahip', true);
create or replace function pg_temp.olarak(p uuid, p_ek jsonb default '{}') returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'app_metadata', p_ek)::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
-- Sunucu işlevinin yaptığı gibi: o anki oturumun doğrulanmış içeriğiyle, sunucu yetkisiyle soru başlatır (74. dosya)
create or replace function pg_temp.basla(p uuid) returns jsonb language sql security definer as $$ select public.ai_sunucu_baslat(current_setting('request.jwt.claims')::jsonb, p) $$;
create or replace function pg_temp.sebep(p_farm uuid) returns text language sql as $$ select pg_temp.basla(p_farm) ->> 'sebep' $$;
grant execute on function pg_temp.olarak(uuid, jsonb), pg_temp.basla(uuid), pg_temp.sebep(uuid) to authenticated, anon, service_role;

-- 1: kapalı gelir
do $$ begin
  if (select durum from public.ai_ayar) <> 'kapali' then raise exception 'T1 başlangıç kapalı değil'; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000a102');
do $$ declare j jsonb; begin
  j := public.ai_durum('a1000000-0000-0000-0000-000000000001');
  if (j ->> 'gorunur')::boolean or j ->> 'sebep' <> 'kapali' then raise exception 'T1 %', j; end if;
  if pg_temp.sebep('a1000000-0000-0000-0000-000000000001') <> 'kapali' then raise exception 'T1 soru başladı'; end if;
  insert into _sonuc values (1, 'Özellik kapalı gelir; sahip bile göremez ve soru başlatamaz', 'geçti'); end $$;

-- 2: tablolar ve iç işlevler istemciye kapalı; ayarı yönetici olmayan değiştiremez
do $$ declare t text; begin
  foreach t in array array['ai_ayar', 'ai_isletme', 'ai_kullanim'] loop
    begin execute 'select 1 from public.' || t; raise exception 'T2 % okundu', t; exception when insufficient_privilege then null; end;
    begin execute 'delete from public.' || t; raise exception 'T2 % silindi', t; exception when insufficient_privilege then null; end;
  end loop;
  begin insert into public.ai_isletme (farm_id, secili) values ('a1000000-0000-0000-0000-000000000001', true); raise exception 'T2 yazıldı'; exception when insufficient_privilege then null; end;
  begin perform public._ai_denetle('a1000000-0000-0000-0000-000000000001'); raise exception 'T2 iç işlev'; exception when insufficient_privilege then null; end;
  begin perform public.ai_sunucu_bitir(gen_random_uuid(), 'hata'); raise exception 'T2 bitir'; exception when insufficient_privilege then null; end;
  begin perform public.ai_ayarla('acik', 'groq', 'x', 500, 500, 500); raise exception 'T2 ayarla'; exception when insufficient_privilege then null; end;
  begin perform public.ai_yonetim_ozet(); raise exception 'T2 özet'; exception when insufficient_privilege then null; end;
  begin perform public.ai_isletme_sec('a1000000-0000-0000-0000-000000000001', true); raise exception 'T2 seç'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (2, 'Tablolar, iç işlevler ve yönetici işlevleri istemciye kapalı', 'geçti'); end $$;
reset role;
set local role anon;
do $$ begin
  begin perform public.ai_durum('a1000000-0000-0000-0000-000000000001'); raise exception 'T3'; exception when insufficient_privilege then null; end;
  begin perform public.ai_sunucu_baslat('{}', 'a1000000-0000-0000-0000-000000000001'); raise exception 'T3'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (3, 'Giriş yapmamış ziyaretçi hiçbir AI işlevini çağıramaz', 'geçti'); end $$;
reset role;

-- 4: yalnız yönetici
select pg_temp.olarak('00000000-0000-0000-0000-00000000a101');
do $$ begin perform public.ai_ayarla('yalniz_yonetici', 'taklit', 'taklit', 2, 5, 6);
  if pg_temp.sebep('a1000000-0000-0000-0000-000000000001') is not null then raise exception 'T4 yönetici soramadı'; end if;
  if pg_temp.sebep('a1000000-0000-0000-0000-000000000002') <> 'uye_degil' then raise exception 'T4 yönetici üye olmadığı işletme adına sordu'; end if;
  begin perform public.ai_ayarla('yalniz_yonetici', 'baska', 'x', 1, 1, 1); raise exception 'T4 sağlayıcı'; exception when check_violation then null; end;
  begin perform public.ai_ayarla('yalniz_yonetici', 'groq', 'x y;', 1, 1, 1); raise exception 'T4 model'; exception when check_violation then null; end;
  begin perform public.ai_ayarla('yalniz_yonetici', 'groq', 'x', -1, 1, 1); raise exception 'T4 sınır'; exception when check_violation then null; end; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000a102');
do $$ begin if pg_temp.sebep('a1000000-0000-0000-0000-000000000001') <> 'kapali' then raise exception 'T4 sahip sordu'; end if;
  insert into _sonuc values (4, '"Yalnız yönetici" durumunda yalnız platform yöneticisi, o da üyesi olduğu işletmede sorar; hatalı ayar reddedilir', 'geçti'); end $$;

-- 5: seçili işletmeler
select pg_temp.olarak('00000000-0000-0000-0000-00000000a101');
do $$ begin perform public.ai_ayarla('secili', 'taklit', 'taklit', 2, 5, 6); perform public.ai_isletme_sec('a1000000-0000-0000-0000-000000000001', true); end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000a104');
do $$ begin if pg_temp.sebep('a1000000-0000-0000-0000-000000000002') <> 'kapali' then raise exception 'T5 seçilmeyen işletme sordu'; end if;
  if pg_temp.sebep('a1000000-0000-0000-0000-000000000001') <> 'uye_degil' then raise exception 'T5 başka işletme adına sordu'; end if;
  if pg_temp.sebep(null) <> 'uye_degil' then raise exception 'T5 boş işletme'; end if;
  begin perform public.ai_isletme_kapat('a1000000-0000-0000-0000-000000000001', true); raise exception 'T5 başkasının işletmesini kapattı'; exception when insufficient_privilege then null; end; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000a105');
do $$ begin if pg_temp.sebep('a1000000-0000-0000-0000-000000000001') <> 'uye_degil' then raise exception 'T5 pasif üye sordu'; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000a103', '{"sifre_degistir": true}');
do $$ begin if pg_temp.sebep('a1000000-0000-0000-0000-000000000001') <> 'uye_degil' then raise exception 'T5 şifresini değiştirmemiş personel sordu'; end if;
  insert into _sonuc values (5, 'Seçilmeyen işletme, başka işletmenin kimliği, pasif üye ve geçici şifresini değiştirmemiş personel soramaz', 'geçti'); end $$;

-- 6: hak sayımı ve geri verme
select pg_temp.olarak('00000000-0000-0000-0000-00000000a103');
do $$ declare j jsonb; begin
  j := pg_temp.basla('a1000000-0000-0000-0000-000000000001');
  if not (j ->> 'izin')::boolean or (j ->> 'kalan')::int <> 1 then raise exception 'T6 ilk %', j; end if;
  insert into _k values ('p1', (j ->> 'id')::uuid); end $$;
reset role; set local role service_role;
do $$ begin
  if not (public.ai_sunucu_bitir((select id from _k where ad = 'p1'), 'hata', 'zaman', 'm', null, null, 900) ->> 'kapandi')::boolean then raise exception 'T6 bitmedi'; end if;
  if (public.ai_sunucu_bitir((select id from _k where ad = 'p1'), 'tamam') ->> 'kapandi')::boolean then raise exception 'T6 ikinci kez kapandı'; end if;
  begin perform public.ai_sunucu_bitir((select id from _k where ad = 'p1'), 'bekliyor'); raise exception 'T6 bekliyor'; exception when sqlstate '22023' then null; end; end $$;
reset role;
select pg_temp.olarak('00000000-0000-0000-0000-00000000a103');
do $$ declare j jsonb; begin
  if (public.ai_durum('a1000000-0000-0000-0000-000000000001') ->> 'kalan')::int <> 2 then raise exception 'T6 hatada hak geri verilmedi'; end if;
  j := pg_temp.basla('a1000000-0000-0000-0000-000000000001'); insert into _k values ('p2', (j ->> 'id')::uuid); end $$;
reset role; set local role service_role;
do $$ begin perform public.ai_sunucu_bitir((select id from _k where ad = 'p2'), 'iptal'); end $$;
reset role;
select pg_temp.olarak('00000000-0000-0000-0000-00000000a103');
do $$ begin if (public.ai_durum('a1000000-0000-0000-0000-000000000001') ->> 'kalan')::int <> 1 then raise exception 'T6 iptalde hak geri verildi'; end if;
  insert into _sonuc values (6, 'Hatada hak geri verilir, iptalde verilmez; bir soru yalnız bir kez kapanır', 'geçti'); end $$;

-- 7: hız ve kişi sınırı
do $$ begin
  if pg_temp.sebep('a1000000-0000-0000-0000-000000000001') is not null then raise exception 'T7 üçüncü soru'; end if;
  if pg_temp.sebep('a1000000-0000-0000-0000-000000000001') <> 'kota_kisi' then raise exception 'T7 kişi sınırı'; end if; end $$;
reset role;
update public.ai_ayar set kisi_sinir = 10;
select pg_temp.olarak('00000000-0000-0000-0000-00000000a103');
do $$ begin if pg_temp.sebep('a1000000-0000-0000-0000-000000000001') <> 'hiz' then raise exception 'T7 hız sınırı'; end if;
  insert into _sonuc values (7, 'Kişi başı günlük sınır ve dakikada 3 soru sınırı çalışır', 'geçti'); end $$;

-- 8: işletme ve genel sınır; dünkü sorular sayılmaz; hatalı deneme de sınırsız değil
reset role;
delete from public.ai_kullanim;
insert into public.ai_kullanim (user_id, farm_id, sonuc, zaman) select '00000000-0000-0000-0000-00000000a102', 'a1000000-0000-0000-0000-000000000001', 'tamam', public._ai_gun_basi() - interval '1 minute' from generate_series(1, 50);
select pg_temp.olarak('00000000-0000-0000-0000-00000000a103');
do $$ begin if public.ai_durum('a1000000-0000-0000-0000-000000000001') ->> 'sebep' is not null then raise exception 'T8 dünkü sorular sayıldı'; end if; end $$;
reset role;
insert into public.ai_kullanim (user_id, farm_id, sonuc, zaman) select '00000000-0000-0000-0000-00000000a102', 'a1000000-0000-0000-0000-000000000001', 'tamam', public._ai_gun_basi() from generate_series(1, 5);
select pg_temp.olarak('00000000-0000-0000-0000-00000000a103');
do $$ begin if pg_temp.sebep('a1000000-0000-0000-0000-000000000001') <> 'kota_isletme' then raise exception 'T8 işletme sınırı'; end if; end $$;
reset role;
update public.ai_ayar set isletme_sinir = 100, genel_sinir = 5;
select pg_temp.olarak('00000000-0000-0000-0000-00000000a103');
do $$ begin if pg_temp.sebep('a1000000-0000-0000-0000-000000000001') <> 'kota_genel' then raise exception 'T8 genel sınır'; end if; end $$;
reset role;
update public.ai_ayar set genel_sinir = 100, kisi_sinir = 2;
delete from public.ai_kullanim;
insert into public.ai_kullanim (user_id, farm_id, sonuc, zaman) select '00000000-0000-0000-0000-00000000a103', 'a1000000-0000-0000-0000-000000000001', 'hata', public._ai_gun_basi() from generate_series(1, 6);
select pg_temp.olarak('00000000-0000-0000-0000-00000000a103');
do $$ begin if pg_temp.sebep('a1000000-0000-0000-0000-000000000001') <> 'kota_kisi' then raise exception 'T8 hatalı deneme sınırsız'; end if;
  insert into _sonuc values (8, 'İşletme ve platform sınırı çalışır; sayaç Türkiye gününe göre; hatalı denemeler de sınırlı', 'geçti'); end $$;

-- 9: abonelik ve sahibin kapatması
reset role;
delete from public.ai_kullanim;
update public.ai_ayar set durum = 'acik', kisi_sinir = 10;
update public.platform_ayarlari set deger = 'hayir' where anahtar = 'beta';
insert into public.animals (farm_id, kupe, cinsiyet, dogum_tarihi) select 'a1000000-0000-0000-0000-000000000001', 'TR-AIT' || g, 'D', '2022-01-01' from generate_series(1, 21) g; -- 20 hayvana kadar ücretsizdir (5.31)
insert into public.subscriptions (farm_id, plan_kod, durum, bitis) values ('a1000000-0000-0000-0000-000000000001', 'deneme', 'deneme', now() - interval '1 day')
  on conflict (farm_id) do update set plan_kod = 'deneme', durum = 'deneme', bitis = now() - interval '1 day';
select pg_temp.olarak('00000000-0000-0000-0000-00000000a102');
do $$ begin if pg_temp.sebep('a1000000-0000-0000-0000-000000000001') <> 'abonelik' then raise exception 'T9 süresi bitmiş abonelik: %', public.ai_durum('a1000000-0000-0000-0000-000000000001'); end if; end $$;
reset role;
update public.subscriptions set bitis = now() + interval '5 days' where farm_id = 'a1000000-0000-0000-0000-000000000001';
select pg_temp.olarak('00000000-0000-0000-0000-00000000a103');
do $$ begin begin perform public.ai_isletme_kapat('a1000000-0000-0000-0000-000000000001', true); raise exception 'T9 personel kapattı'; exception when insufficient_privilege then null; end; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000a102');
do $$ declare j jsonb; begin
  if public.ai_durum('a1000000-0000-0000-0000-000000000001') ->> 'sebep' is not null then raise exception 'T9 açık olmalı'; end if;
  perform public.ai_isletme_kapat('a1000000-0000-0000-0000-000000000001', true);
  j := public.ai_durum('a1000000-0000-0000-0000-000000000001');
  if j ->> 'sebep' <> 'isletme_kapali' or (j ->> 'gorunur')::boolean or not (j ->> 'isletme_kapali')::boolean then raise exception 'T9 kapanmadı %', j; end if;
  perform public.ai_isletme_kapat('a1000000-0000-0000-0000-000000000001', false);
  if public.ai_durum('a1000000-0000-0000-0000-000000000001') ->> 'sebep' is not null then raise exception 'T9 geri açılmadı'; end if;
  insert into _sonuc values (9, 'Süresi bitmiş işletmede kapalı; işletme sahibi kendi işletmesinde kapatıp açar, personel yapamaz', 'geçti'); end $$;

-- 10: temizlik, metin sütunu yok, özet
reset role;
insert into public.ai_kullanim (user_id, farm_id, sonuc, zaman) values ('00000000-0000-0000-0000-00000000a102', 'a1000000-0000-0000-0000-000000000001', 'tamam', now() - interval '91 days');
select pg_temp.olarak('00000000-0000-0000-0000-00000000a102');
do $$ begin perform pg_temp.basla('a1000000-0000-0000-0000-000000000001'); end $$;
reset role;
do $$ begin
  if exists (select 1 from public.ai_kullanim where zaman < now() - interval '90 days') then raise exception 'T10 eski satır silinmedi'; end if;
  if (select array_agg(column_name::text order by column_name) from information_schema.columns where table_schema = 'public' and table_name = 'ai_kullanim')
     <> array['cikis_parca', 'farm_id', 'giris_parca', 'hata_kod', 'id', 'kooperatif_id', 'model', 'sonuc', 'sure_ms', 'user_id', 'zaman'] then raise exception 'T10 beklenmeyen sütun (soru/cevap metni saklanmamalı)'; end if; end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000a101');
do $$ declare j jsonb; begin j := public.ai_yonetim_ozet();
  if (j -> 'bugun' ->> 'soru')::int <> 1 or j -> 'ayar' ->> 'durum' <> 'acik' or jsonb_array_length(j -> 'isletmeler') < 2 then raise exception 'T10 özet %', j; end if;
  insert into _sonuc values (10, '90 günden eski satır silinir; soru/cevap metni için sütun yok; yönetici özeti doğru', 'geçti'); end $$;
reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
