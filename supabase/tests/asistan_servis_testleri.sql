-- Agrovia 74. veritabanı dosyası (20270211000001_asistan_servis_kota.sql, yapay zekâ servis kotası ve güvenlik) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur. Aynı anda istek testi: asistan_es_zaman.sh
begin;
create temp table _sonuc (no int, test text, sonuc text);
create temp table _k (ad text primary key, id uuid);
grant all on _sonuc, _k to authenticated, anon, service_role;
delete from public.ai_servis_cagri; delete from public.ai_servis_durum; delete from public.ai_kullanim;
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-00000000c101', 'ais-kurucu@agrovia.test', now()), ('00000000-0000-0000-0000-00000000c102', 'ais-sahip@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000c101');
insert into public.farms (id, ad) values ('c1000000-0000-0000-0000-000000000001', 'AIS Çiftlik');
insert into public.farm_members (farm_id, user_id, rol, aktif) values ('c1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000c101', 'yonetici', true), ('c1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000c102', 'sahip', true);
insert into public.kooperatifler (id, ad) values ('c2000000-0000-0000-0000-000000000001', 'AIS Koop');
create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true), set_config('request.jwt.claim.sub', p::text, true), set_config('role', 'authenticated', true);
end $$;
-- Bekleyen bir soru satırı (kota denetimi olmadan) ve servis yeri ayırma
create or replace function pg_temp.soru() returns uuid language sql as $$ insert into public.ai_kullanim (user_id, farm_id) values ('00000000-0000-0000-0000-00000000c101', 'c1000000-0000-0000-0000-000000000001') returning id $$;
-- Soruyu soran kişi (T10 dışında platform yöneticisi) doğrulanmış kimliğiyle
create or replace function pg_temp.kim(u text default 'c101') returns jsonb language sql as $$ select jsonb_build_object('sub', '00000000-0000-0000-0000-00000000' || u, 'role', 'authenticated') $$;
create or replace function pg_temp.ayir(p int) returns text language sql as $$ select coalesce(x ->> 'sebep', 'izin') from public.ai_servis_ayir(pg_temp.soru(), p, pg_temp.kim()) x $$;
update public.ai_ayar set durum = 'yalniz_yonetici', saglayici = 'groq', model = 'openai/gpt-oss-120b', kisi_sinir = 10, isletme_sinir = 25, genel_sinir = 45, zdr_onay = null, sinir_onay = null,
  servis_dk_istek = 3, servis_gun_istek = 5, servis_dk_parca = 6000, servis_gun_parca = 12000;

-- 1: kullanıcı kendi oturumuyla hiçbir kota işlevini çağıramaz; eski açık işlevler yok
do $$ begin if to_regproc('public.ai_soru_baslat') is not null or to_regproc('public.ai_koop_soru_baslat') is not null or to_regproc('public.ai_soru_bitir') is not null then raise exception 'T1 eski işlev duruyor'; end if; end $$;
create or replace function pg_temp.kapali_mi(t text) returns void language plpgsql as $$ declare x text; begin
  foreach x in array array[
    $q$select public.ai_sunucu_baslat('{"sub":"00000000-0000-0000-0000-00000000c101","role":"authenticated"}', 'c1000000-0000-0000-0000-000000000001')$q$,
    $q$select public.ai_servis_ayir(gen_random_uuid(), 10, '{}')$q$, $q$select public._ai_yetki('c1000000-0000-0000-0000-000000000001', null)$q$, $q$select public.ai_sunucu_bitir(gen_random_uuid(), 'hata')$q$, 'select public._ai_yarim_kapat()', 'select * from public._ai_servis_sayac()', 'select public._ai_servis_ozet()',
    'select 1 from public.ai_servis_cagri', 'delete from public.ai_servis_cagri', 'select 1 from public.ai_servis_durum', 'update public.ai_ayar set servis_gun_istek = 100',
    'select public.ai_servis_ayarla(10, 100, 8000, 200000)', $q$select public.ai_onayla('zdr', true)$q$] loop
    begin execute x; raise exception 'T1 % çağırdı: %', t, x; exception when insufficient_privilege then null; end;
  end loop; end $$;
grant execute on function pg_temp.kapali_mi(text) to authenticated, anon;
select pg_temp.olarak('00000000-0000-0000-0000-00000000c102'); select pg_temp.kapali_mi('kullanıcı');
reset role; set local role anon; select pg_temp.kapali_mi('ziyaretçi'); reset role;
insert into _sonuc values (1, 'Kullanıcı ve ziyaretçi kota, servis sayacı ve onay işlevlerini doğrudan çağıramaz; eski açık işlevler kaldırıldı', 'geçti');

-- 2: soru başlatma: kimlik sunucunun doğruladığı kişidir; geçersiz kimlik ve iki yer reddedilir; çağıranın oturumu değişmeden kalır
set local role service_role;
select set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true);
do $$ declare j jsonb; k jsonb := '{"sub":"00000000-0000-0000-0000-00000000c101","role":"authenticated"}'; f uuid := 'c1000000-0000-0000-0000-000000000001'; begin
  foreach j in array array['{}', 'null', '{"sub":"x","role":"authenticated"}', '{"sub":"00000000-0000-0000-0000-00000000c101"}', '{"sub":"00000000-0000-0000-0000-00000000c101","role":"service_role"}']::jsonb[] loop
    if public.ai_sunucu_baslat(j, f) ->> 'sebep' is distinct from 'giris' then raise exception 'T2 kimlik %', j; end if; end loop;
  if public.ai_sunucu_baslat(k) ->> 'sebep' <> 'uye_degil' or public.ai_sunucu_baslat(k, f, 'c2000000-0000-0000-0000-000000000001') ->> 'sebep' <> 'uye_degil' then raise exception 'T2 yer'; end if;
  if public.ai_sunucu_baslat('{"sub":"00000000-0000-0000-0000-00000000c102","role":"authenticated"}', f) ->> 'sebep' <> 'kapali' then raise exception 'T2 sahip'; end if;
  j := public.ai_sunucu_baslat(k, f); if not (j ->> 'izin')::boolean or (j ->> 'kalan')::int <> 9 then raise exception 'T2 yönetici %', j; end if;
  if current_setting('request.jwt.claims') <> '{"role":"service_role"}' or auth.uid() is not null then raise exception 'T2 kimlik geri dönmedi'; end if; end $$;
reset role;
do $$ begin if (select count(*) from public.ai_kullanim where user_id = '00000000-0000-0000-0000-00000000c101') <> 1 then raise exception 'T2 kayıt'; end if;
  insert into _sonuc values (2, 'Soru yalnız doğrulanmış kişi adına başlar; bozuk kimlik, iki yer ve yetkisiz kişi reddedilir', 'geçti'); end $$;

-- 3: servis yeri: olmayan, bitmiş, eski ve ikinci kez kullanılan soru reddedilir; tek çağrı sınırı aşamaz
set local role service_role;
do $$ begin if public.ai_servis_ayir(gen_random_uuid(), 100, pg_temp.kim()) ->> 'sebep' <> 'soru' then raise exception 'T3 olmayan'; end if;
  begin perform public.ai_servis_ayir(gen_random_uuid(), 0, pg_temp.kim()); raise exception 'T3 sıfır'; exception when sqlstate '22023' then null; end; end $$;
reset role;
do $$ declare q uuid := pg_temp.soru(); j jsonb; begin
  j := public.ai_servis_ayir(q, 100, pg_temp.kim()); if not (j ->> 'izin')::boolean or j ->> 'saglayici' <> 'groq' or j ->> 'model' <> 'openai/gpt-oss-120b' then raise exception 'T3 %', j; end if;
  if public.ai_servis_ayir(q, 100, pg_temp.kim()) ->> 'sebep' <> 'soru' then raise exception 'T3 ikinci kez'; end if;
  q := pg_temp.soru(); update public.ai_kullanim set sonuc = 'iptal' where id = q; if public.ai_servis_ayir(q, 100, pg_temp.kim()) ->> 'sebep' <> 'soru' then raise exception 'T3 bitmiş'; end if;
  q := pg_temp.soru(); update public.ai_kullanim set zaman = now() - interval '3 minutes' where id = q; if public.ai_servis_ayir(q, 100, pg_temp.kim()) ->> 'sebep' <> 'soru' then raise exception 'T3 eski'; end if;
  if pg_temp.ayir(6001) <> 'servis_buyuk' then raise exception 'T3 büyük'; end if;
  insert into _sonuc values (3, 'Bir soru en çok bir servis çağrısı yapar; bitmiş, eski, olmayan ve çok büyük istek reddedilir', 'geçti'); end $$;

-- 4: dakikalık ve günlük istek/parça sınırı, kullanıcı hakkından bağımsız; başarısız çağrı da sayılır
delete from public.ai_servis_cagri;
do $$ declare i int; q uuid; begin
  for i in 1..3 loop if pg_temp.ayir(100) <> 'izin' then raise exception 'T4 %', i; end if; end loop;
  if pg_temp.ayir(100) <> 'servis_dk' then raise exception 'T4 dakikalık istek'; end if;
  update public.ai_servis_cagri set zaman = now() - interval '2 minutes';
  if pg_temp.ayir(4000) <> 'izin' or pg_temp.ayir(2001) <> 'servis_dk' then raise exception 'T4 dakikalık parça'; end if;
  update public.ai_servis_cagri set zaman = now() - interval '2 minutes';
  if pg_temp.ayir(10) <> 'izin' or pg_temp.ayir(10) <> 'servis_gun' then raise exception 'T4 günlük istek'; end if;
  update public.ai_servis_cagri set zaman = now() - interval '25 hours'; if pg_temp.ayir(10) <> 'izin' then raise exception 'T4 24 saat sonra'; end if;
  delete from public.ai_servis_cagri; insert into public.ai_servis_cagri (model, ayrilan, zaman) values ('m', 9000, now() - interval '5 hours');
  if pg_temp.ayir(3001) <> 'servis_gun' or pg_temp.ayir(3000) <> 'izin' then raise exception 'T4 günlük parça'; end if;
  delete from public.ai_servis_cagri; insert into public.ai_servis_cagri (model, ayrilan, zaman, durum) select 'm', 9000, now() - interval '5 hours', 'ret' from generate_series(1, 5);
  if pg_temp.ayir(10) <> 'servis_gun' then raise exception 'T4 reddedilen istek sayılmadı'; end if;
  insert into _sonuc values (4, 'Dakikalık ve 24 saatlik istek ve metin parçası sınırı çalışır; reddedilen çağrı da istek sayılır', 'geçti'); end $$;

-- 5: gerçek kullanım yazılır; bilinmeyen kullanım ayrılan kadar sayılır; ikinci kapanış bozmaz; kapanışta kalan hak ve dolan sınır döner
delete from public.ai_servis_cagri; delete from public.ai_kullanim;
do $$ declare q uuid := pg_temp.soru(); j jsonb; s record; begin
  perform public.ai_servis_ayir(q, 4000, pg_temp.kim());
  j := public.ai_sunucu_bitir(q, 'tamam', null, 'm', 900, 100, 5, 'bitti'); select * into s from public._ai_servis_sayac();
  if not (j ->> 'kapandi')::boolean or (j ->> 'kalan')::int <> 9 or j ->> 'dolu' is not null or s.dk_parca <> 1000 then raise exception 'T5 bitti % %', j, s; end if;
  j := public.ai_sunucu_bitir(q, 'hata', null, null, null, null, null, 'ret'); select * into s from public._ai_servis_sayac();
  if (j ->> 'kapandi')::boolean or (j ->> 'kalan')::int <> 9 or s.dk_parca <> 1000 then raise exception 'T5 ikinci % %', j, s; end if;
  q := pg_temp.soru(); perform public.ai_servis_ayir(q, 2000, pg_temp.kim()); perform public.ai_sunucu_bitir(q, 'iptal', p_servis => 'bitti');
  if (select durum from public.ai_servis_cagri where soru_id = q) <> 'belirsiz' or (select dk_parca from public._ai_servis_sayac()) <> 3000 then raise exception 'T5 belirsiz'; end if;
  update public.ai_ayar set kisi_sinir = 2; if public.ai_sunucu_bitir(q, 'iptal') ->> 'dolu' <> 'kota_kisi' then raise exception 'T5 dolu kişi'; end if;
  update public.ai_ayar set kisi_sinir = 10, isletme_sinir = 2; if public.ai_sunucu_bitir(q, 'iptal') ->> 'dolu' <> 'kota_isletme' then raise exception 'T5 dolu işletme'; end if;
  update public.ai_ayar set isletme_sinir = 25, genel_sinir = 2; if public.ai_sunucu_bitir(q, 'iptal') ->> 'dolu' <> 'kota_genel' then raise exception 'T5 dolu genel'; end if;
  update public.ai_ayar set genel_sinir = 45;
  if (public.ai_sunucu_bitir(gen_random_uuid(), 'hata') ->> 'kapandi')::boolean then raise exception 'T5 olmayan'; end if;
  begin perform public.ai_sunucu_bitir(q, 'bekliyor'); raise exception 'T5 bekliyor'; exception when sqlstate '22023' then null; end;
  insert into _sonuc values (5, 'Gerçek kullanım yazılır, bilinmeyen kullanım ayrılan kadar sayılır, soru iki kez kapanmaz, dolan sınırın adı döner', 'geçti'); end $$;

-- 6: yarım kalan soru: hak geri gelir, servis tarafı belirsiz sayılır; süren soru düşmeye devam eder
delete from public.ai_servis_cagri; delete from public.ai_kullanim;
do $$ declare q uuid := pg_temp.soru(); j jsonb; begin
  perform public.ai_servis_ayir(q, 1500, pg_temp.kim());
  if (select count(*) from public.ai_kullanim where public._ai_sayilir(sonuc, zaman)) <> 1 then raise exception 'T6 süren soru düşmedi'; end if;
  update public.ai_kullanim set zaman = greatest(now() - interval '4 minutes', public._ai_gun_basi()); update public.ai_kullanim set zaman = now() - interval '4 minutes'; update public.ai_servis_cagri set zaman = now() - interval '4 minutes';
  if exists (select 1 from public.ai_kullanim where public._ai_sayilir(sonuc, zaman)) then raise exception 'T6 yarım kalan düştü'; end if;
  perform public.ai_sunucu_baslat('{"sub":"00000000-0000-0000-0000-00000000c101","role":"authenticated"}', 'c1000000-0000-0000-0000-000000000001');
  if (select sonuc || hata_kod from public.ai_kullanim where id = q) <> 'hatayarim' or (select durum from public.ai_servis_cagri where soru_id = q) <> 'belirsiz' or (select gun_parca from public._ai_servis_sayac()) <> 1500 then raise exception 'T6 kapanmadı'; end if;
  -- Geç gelen gerçek kullanım bilgisi sayaca yazılır, kapanmış soruyu değiştirmez
  j := public.ai_sunucu_bitir(q, 'tamam', null, 'm', 700, 50, 1, 'bitti');
  if (j ->> 'kapandi')::boolean or (select gun_parca from public._ai_servis_sayac()) <> 750 then raise exception 'T6 geç bildirim %', j; end if;
  insert into _sonuc values (6, 'Yarım kalan soru 3 dakika sonra kapanır ve hak geri gelir; servis kullanımı güvenli yönde sayılır', 'geçti'); end $$;

-- 7: servisin bildirdikleri: "bekle" süresince çağrı yok; düşük sınır geçerli olur, yüksek sınır bizimkini artırmaz
delete from public.ai_servis_cagri; delete from public.ai_kullanim;
do $$ declare q uuid := pg_temp.soru(); j jsonb; begin
  perform public.ai_servis_ayir(q, 100, pg_temp.kim()); perform public.ai_sunucu_bitir(q, 'hata', 'sinir', p_servis => 'ret', p_bekle => 120);
  j := public.ai_servis_ayir(pg_temp.soru(), 100, pg_temp.kim()); if j ->> 'sebep' <> 'servis_bekle' or (j ->> 'bekle')::int not between 1 and 120 then raise exception 'T7 bekle %', j; end if;
  update public.ai_servis_durum set bekle_son = now() - interval '1 second'; delete from public.ai_servis_cagri;
  q := pg_temp.soru(); perform public.ai_servis_ayir(q, 100, pg_temp.kim()); perform public.ai_sunucu_bitir(q, 'tamam', null, 'm', 1, 1, 1, 'bitti', null, 2, 3000);
  if pg_temp.ayir(3001) <> 'servis_buyuk' or pg_temp.ayir(100) <> 'izin' or pg_temp.ayir(100) <> 'servis_gun' then raise exception 'T7 düşük sınır'; end if;
  delete from public.ai_servis_cagri; q := pg_temp.soru(); perform public.ai_servis_ayir(q, 100, pg_temp.kim()); perform public.ai_sunucu_bitir(q, 'tamam', null, 'm', 1, 1, 1, 'bitti', null, 14400, 999999);
  if pg_temp.ayir(6001) <> 'servis_buyuk' then raise exception 'T7 yüksek sınır bizimkini artırdı'; end if;
  -- Servis reddederken yazdığı dakikalık istek ve günlük parça sınırı da öğrenilir (hesaba özel daha düşük sınır)
  delete from public.ai_servis_cagri; delete from public.ai_servis_durum; q := pg_temp.soru(); perform public.ai_servis_ayir(q, 100, pg_temp.kim());
  perform public.ai_sunucu_bitir(q, 'hata', 'sinir', p_servis => 'ret', p_sinir_dk_istek => 2, p_sinir_gun_parca => 1000);
  if pg_temp.ayir(1001) <> 'servis_gun' or pg_temp.ayir(100) <> 'izin' or pg_temp.ayir(100) <> 'servis_dk' then raise exception 'T7 hesaba özel sınır'; end if;
  if (public._ai_servis_ozet() -> 'gozlem' ->> 'dk_istek')::int <> 2 or (public._ai_servis_ozet() -> 'gozlem' ->> 'gun_parca')::int <> 1000 then raise exception 'T7 özet'; end if;
  insert into _sonuc values (7, 'Servisin "bekle" süresine uyulur; bildirilen düşük sınır uygulanır, yüksek sınır kendiliğinden artırmaz', 'geçti'); end $$;

-- 8: deneme servisi sayılmaz; hesap silinince servis sayacı eksilmez; metin için sütun yok
delete from public.ai_servis_cagri; delete from public.ai_servis_durum;
do $$ begin
  update public.ai_ayar set saglayici = 'taklit'; if pg_temp.ayir(999999) <> 'izin' or exists (select 1 from public.ai_servis_cagri) then raise exception 'T8 deneme servisi'; end if;
  update public.ai_ayar set saglayici = 'groq'; perform pg_temp.ayir(500); delete from public.farms where id = 'c1000000-0000-0000-0000-000000000001';
  if (select gun_parca from public._ai_servis_sayac()) <> 500 then raise exception 'T8 silinince sayaç eksildi'; end if;
  if (select array_agg(column_name::text order by column_name) from information_schema.columns where table_schema = 'public' and table_name = 'ai_servis_cagri') <> array['ayrilan', 'cikis', 'durum', 'giris', 'id', 'model', 'soru_id', 'zaman'] then raise exception 'T8 sütun'; end if;
  insert into _sonuc values (8, 'Deneme servisi sayılmaz; işletme silinse de servis sayacı eksilmez; kişi, soru ve cevap yazılmaz', 'geçti'); end $$;

-- 9: iki onay olmadan gerçek servis başkalarına açılamaz; model değişince sınır onayı düşer; üst sınırlar aşılamaz
insert into public.farms (id, ad) values ('c1000000-0000-0000-0000-000000000002', 'AIS 2');
insert into public.farm_members (farm_id, user_id, rol, aktif) values ('c1000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000c102', 'sahip', true);
select pg_temp.olarak('00000000-0000-0000-0000-00000000c101');
do $$ declare m text := 'openai/gpt-oss-120b'; d text; j jsonb; begin
  foreach d in array array['secili', 'acik'] loop
    begin perform public.ai_ayarla(d, 'groq', m, 10, 25, 45); raise exception 'T9 onaysız %', d; exception when insufficient_privilege then null; end;
    perform public.ai_ayarla(d, 'taklit', m, 10, 25, 45); perform public.ai_ayarla('yalniz_yonetici', 'groq', m, 10, 25, 45); end loop;
  perform public.ai_onayla('zdr', true); begin perform public.ai_ayarla('acik', 'groq', m, 10, 25, 45); raise exception 'T9 tek onay'; exception when insufficient_privilege then null; end;
  perform public.ai_onayla('sinir', true); perform public.ai_ayarla('acik', 'groq', m, 10, 25, 45);
  begin perform public.ai_ayarla('acik', 'groq', 'openai/gpt-oss-20b', 10, 25, 45); raise exception 'T9 model'; exception when insufficient_privilege then null; end;
  begin perform public.ai_servis_ayarla(11, 90, 7000, 180000); raise exception 'T9 üst sınır'; exception when check_violation then null; end;
  begin perform public.ai_servis_ayarla(8, 101, 7000, 180000); raise exception 'T9 üst sınır'; exception when check_violation then null; end;
  begin perform public.ai_servis_ayarla(8, 90, 8001, 180000); raise exception 'T9 üst sınır'; exception when check_violation then null; end;
  begin perform public.ai_servis_ayarla(8, 90, 7000, 200001); raise exception 'T9 üst sınır'; exception when check_violation then null; end;
  begin perform public.ai_onayla('baska', true); raise exception 'T9 tür'; exception when sqlstate '22023' then null; end;
  j := public.ai_servis_ayarla(5, 50, 6000, 100000); if (j -> 'ayar' ->> 'servis_gun_istek')::int <> 50 or (j -> 'servis' ->> 'gun_istek')::int <> 1 then raise exception 'T9 özet %', j; end if; end $$;
reset role;
-- Onay geri alınırsa (veya tabloya elle yazılırsa) kullanıcıya kapanır
select pg_temp.olarak('00000000-0000-0000-0000-00000000c102');
do $$ begin if not (public.ai_durum('c1000000-0000-0000-0000-000000000002') ->> 'gorunur')::boolean then raise exception 'T9 onaylı görünmedi'; end if; end $$;
reset role; update public.ai_ayar set zdr_onay = null;
select pg_temp.olarak('00000000-0000-0000-0000-00000000c102');
do $$ begin if (public.ai_durum('c1000000-0000-0000-0000-000000000002') ->> 'gorunur')::boolean then raise exception 'T9 onaysız göründü'; end if; end $$;
reset role; update public.ai_ayar set saglayici = 'taklit';
select pg_temp.olarak('00000000-0000-0000-0000-00000000c102');
do $$ begin if not (public.ai_durum('c1000000-0000-0000-0000-000000000002') ->> 'gorunur')::boolean then raise exception 'T9 deneme servisi kapandı'; end if;
  insert into _sonuc values (9, 'Zero Data Retention ve plan sınırı onaylanmadan gerçek servis kimseye açılmaz; bugünkü "Herkes + deneme servisi" aynen çalışır', 'geçti'); end $$;
reset role;

-- 10: soru başladıktan SONRA değişen yayın, yetki, abonelik ve onay servis çağrısını durdurur; başka kişi adına yer ayrılmaz
delete from public.ai_servis_cagri; delete from public.ai_servis_durum; delete from public.ai_kullanim;
insert into public.ai_kooperatif (kooperatif_id, secili) values ('c2000000-0000-0000-0000-000000000001', true) on conflict (kooperatif_id) do update set secili = true, kapali = false;
create or replace function pg_temp.dene(degis text, geri text, beklenen text, koop boolean default false) returns void language plpgsql as $$
declare q uuid; x text; begin
  insert into public.ai_kullanim (user_id, farm_id, kooperatif_id) values ('00000000-0000-0000-0000-00000000c102', case when not koop then 'c1000000-0000-0000-0000-000000000002'::uuid end, case when koop then 'c2000000-0000-0000-0000-000000000001'::uuid end) returning id into q;
  execute degis;
  x := coalesce(public.ai_servis_ayir(q, 100, pg_temp.kim('c102')) ->> 'sebep', 'izin');
  if x <> beklenen then raise exception 'T10 % → % (beklenen %)', degis, x, beklenen; end if;
  if beklenen <> 'izin' and exists (select 1 from public.ai_servis_cagri where soru_id = q) then raise exception 'T10 çağrı sayıldı: %', degis; end if;
  if geri <> '' then execute geri; end if;
end $$;
do $$ declare a text := 'update public.ai_ayar set '; begin
  update public.ai_ayar set durum = 'acik', saglayici = 'groq', zdr_onay = now(), sinir_onay = now(), servis_dk_istek = 10, servis_gun_istek = 100, servis_dk_parca = 8000, servis_gun_parca = 200000;
  perform pg_temp.dene('select 1', '', 'izin');
  perform pg_temp.dene(a || $q$durum = 'kapali'$q$, a || $q$durum = 'acik'$q$, 'kapali');
  perform pg_temp.dene(a || $q$durum = 'yalniz_yonetici'$q$, a || $q$durum = 'acik'$q$, 'kapali');
  perform pg_temp.dene(a || $q$durum = 'secili'$q$, a || $q$durum = 'acik'$q$, 'kapali');
  perform pg_temp.dene(a || 'zdr_onay = null', a || 'zdr_onay = now()', 'kapali');
  perform pg_temp.dene(a || 'sinir_onay = null', a || 'sinir_onay = now()', 'kapali');
  perform pg_temp.dene($q$insert into public.ai_isletme (farm_id, kapali) values ('c1000000-0000-0000-0000-000000000002', true) on conflict (farm_id) do update set kapali = true$q$, $q$update public.ai_isletme set kapali = false where farm_id = 'c1000000-0000-0000-0000-000000000002'$q$, 'isletme_kapali');
  perform pg_temp.dene($q$update public.farm_members set aktif = false where farm_id = 'c1000000-0000-0000-0000-000000000002'$q$, $q$update public.farm_members set aktif = true where farm_id = 'c1000000-0000-0000-0000-000000000002'$q$, 'uye_degil');
  perform pg_temp.dene('select 1', '', 'uye_degil', true);
  -- Üyenin aboneliği soru sürerken bitti (20 hayvana kadar ücretsizdir; 21 hayvanla salt okunur olur)
  insert into public.animals (farm_id, kupe, cinsiyet, dogum_tarihi) select 'c1000000-0000-0000-0000-000000000002', 'TR-AIS' || g, 'D', '2022-01-01' from generate_series(1, 21) g;
  update public.platform_ayarlari set deger = 'hayir' where anahtar = 'beta';
  insert into public.subscriptions (farm_id, plan_kod, durum, bitis) values ('c1000000-0000-0000-0000-000000000002', 'deneme', 'deneme', now() + interval '1 day') on conflict (farm_id) do update set plan_kod = 'deneme', durum = 'deneme', bitis = now() + interval '1 day';
  perform pg_temp.dene('select 1', '', 'izin');
  perform pg_temp.dene($q$update public.subscriptions set bitis = now() - interval '1 day' where farm_id = 'c1000000-0000-0000-0000-000000000002'$q$, $q$update public.subscriptions set bitis = now() + interval '1 day' where farm_id = 'c1000000-0000-0000-0000-000000000002'$q$, 'abonelik');
  -- Kooperatif yetkilisi: önce yetkili, soru sürerken görevden alındı veya kooperatifte AI kapatıldı
  insert into public.kooperatif_yetkilileri (kooperatif_id, user_id, eposta, rol, aktif) select 'c2000000-0000-0000-0000-000000000001', id, email, 'personel', true from auth.users where id = '00000000-0000-0000-0000-00000000c102';
  perform pg_temp.dene('select 1', '', 'izin', true);
  perform pg_temp.dene('update public.ai_kooperatif set kapali = true', 'update public.ai_kooperatif set kapali = false', 'isletme_kapali', true);
  perform pg_temp.dene($q$update public.kooperatif_yetkilileri set aktif = false where user_id = '00000000-0000-0000-0000-00000000c102'$q$, '', 'uye_degil', true);
end $$;
do $$ declare q uuid := gen_random_uuid(); k jsonb; begin
  insert into public.ai_kullanim (id, user_id, farm_id) values (q, '00000000-0000-0000-0000-00000000c102', 'c1000000-0000-0000-0000-000000000002');
  foreach k in array array['{}', 'null', '{"sub":"x","role":"authenticated"}', '{"sub":"00000000-0000-0000-0000-00000000c101","role":"authenticated"}', '{"sub":"00000000-0000-0000-0000-00000000c102","role":"anon"}']::jsonb[] loop
    if public.ai_servis_ayir(q, 100, k) ->> 'sebep' is distinct from 'giris' then raise exception 'T10 kimlik %', k; end if; end loop;
  perform set_config('request.jwt.claims', '{"role":"service_role"}', true), set_config('request.jwt.claim.sub', '', true);
  if not (public.ai_servis_ayir(q, 100, pg_temp.kim('c102')) ->> 'izin')::boolean or current_setting('request.jwt.claims') <> '{"role":"service_role"}' or auth.uid() is not null then raise exception 'T10 kimlik geri dönmedi'; end if;
  insert into _sonuc values (10, 'Servis çağrısından hemen önce yayın ayarı, üyelik, abonelik, işletme/kooperatif kapatma ve iki gizlilik onayı yeniden denetlenir; başka kişi adına çağrı yapılamaz', 'geçti'); end $$;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
