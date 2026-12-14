-- Agrovia kooperatif Excel ile açılış (20270115000001_kooperatif_acilis.sql) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000fc01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fc02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000fc03', 'mudur@koop-b.test', now()),
  ('00000000-0000-0000-0000-00000000fc04', 'sahip1@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000fc01');

create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;
create temp table _k (ad text primary key, id uuid);
grant all on _k to authenticated;
create or replace function pg_temp.k(p text) returns uuid language sql security definer as $$ select id from _k where ad = p $$;
grant execute on function pg_temp.k(text) to authenticated;
create or replace function pg_temp.hata(p_sql text) returns text language plpgsql as $$
begin execute p_sql; return 'yok';
exception when others then return sqlstate || ': ' || sqlerrm; end $$;
grant execute on function pg_temp.hata(text) to authenticated, anon;
-- RLS'siz sayaçlar
create or replace function pg_temp.say(p_sql text) returns bigint language plpgsql security definer as $$
declare n bigint; begin execute p_sql into n; return n; end $$;
grant execute on function pg_temp.say(text) to authenticated;
create or replace function pg_temp.ay() returns date language sql as $$ select date_trunc('month', public._tr_bugun())::date $$;
create or replace function pg_temp.dun() returns date language sql as $$ select public._tr_bugun() - 1 $$;
-- ayın 1'inde çalışırsa süt devri olamaz; o testler atlanır
create or replace function pg_temp.sut_var() returns boolean language sql as $$ select extract(day from public._tr_bugun()) > 1 $$;
grant execute on function pg_temp.ay(), pg_temp.dun(), pg_temp.sut_var() to authenticated;

select pg_temp.olarak('00000000-0000-0000-0000-00000000fc01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Konya', '', 'mudur@koop-b.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fc02');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad, telefon) values (pg_temp.k('a'), '101', 'Ahmet Yılmaz', '0532 000 00 01');
insert into _k select 'u101', id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a') and uye_no = '101';
insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, fiyat) values (pg_temp.k('a'), 'Süt yemi', 'torba', 650);
insert into _k select 'yem', id from public.kooperatif_yem_fiyatlari where kooperatif_id = pg_temp.k('a');

-- 1: isim farklıysa hiçbir şey yazılmaz (tek işlem)
do $$ declare h text; begin
  h := pg_temp.hata(format($q$select public.koop_acilis_yukle(%L, '{"uyeler":[{"no":"102","ad":"Yeni Üye","bakiye":-500},{"no":"101","ad":"Mehmet Kaya"}]}')$q$, pg_temp.k('a')));
  if h not like '%sistemde "Ahmet Yılmaz" adıyla kayıtlı, dosyada "Mehmet Kaya"%' then raise exception 'T1 hata mesajı: %', h; end if;
  if pg_temp.say(format('select count(*) from public.kooperatif_uyeleri where kooperatif_id = %L', pg_temp.k('a'))) <> 1 then raise exception 'T1 yarım yükleme: üye eklendi'; end if;
  if pg_temp.say(format('select count(*) from public.kooperatif_cari where kooperatif_id = %L', pg_temp.k('a'))) <> 0 then raise exception 'T1 yarım yükleme: bakiye yazıldı'; end if;
  insert into _sonuc values (1, 'Üye no sistemde başka isimle kayıtlıysa durur ve hiçbir satır yazılmaz', 'geçti');
end $$;

-- 2: yeni üye eklenir, var olan üye no ile eşleşir (büyük/küçük harf, İ/ı, boşluk farkı önemsiz); bakiye ayın 1'ine yazılır
do $$ declare r jsonb; v_bas date; begin
  r := public.koop_acilis_yukle(pg_temp.k('a'), jsonb_build_object('uyeler', jsonb_build_array(
    jsonb_build_object('no', '101', 'ad', '  AHMET   YILMAZ ', 'bakiye', -1250.50, 'telefon', '0533 999 99 99'),
    jsonb_build_object('no', '102', 'ad', 'Ayşe Işık', 'koy', 'Yeşilova', 'bakiye', 300),
    jsonb_build_object('no', '103', 'ad', 'Ali Demir'))));
  if (r->>'yeni_uye')::int <> 2 or (r->>'bakiye')::int <> 2 or (r->>'guncellenen')::int <> 0 then raise exception 'T2 sayılar: %', r; end if;
  if (r->>'baslangic')::date <> pg_temp.ay() then raise exception 'T2 başlangıç: %', r; end if;
  select f->>'baslangic' into v_bas from (select public.koop_finans(pg_temp.k('a')) f) x;
  if v_bas <> pg_temp.ay() then raise exception 'T2 cari başlangıcı %', v_bas; end if;
  if (select tutar from public.kooperatif_cari where uye_id = pg_temp.k('u101') and tur = 'acilis') <> -1250.50 then raise exception 'T2 borç yazılmadı'; end if;
  if (select tarih from public.kooperatif_cari where uye_id = pg_temp.k('u101') and tur = 'acilis') <> pg_temp.ay() then raise exception 'T2 bakiye tarihi'; end if;
  if (select telefon from public.kooperatif_uyeleri where id = pg_temp.k('u101')) <> '0532 000 00 01' then raise exception 'T2 güncelle seçilmeden telefon değişti'; end if;
  if (select koy from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a') and uye_no = '102') <> 'Yeşilova' then raise exception 'T2 köy yazılmadı'; end if;
  insert into _sonuc values (2, 'Yeni üyeler eklenir, var olan üye no ile eşleşir; devreden bakiye ayın 1''ine yazılır ve cari o gün başlar; seçilmezse telefon değişmez', 'geçti');
end $$;

-- 3: aynı dosya ikinci kez yüklenirse üye ve bakiye çoğalmaz; "güncelle" seçilince telefon/köy güncellenir
do $$ declare r jsonb; begin
  r := public.koop_acilis_yukle(pg_temp.k('a'), jsonb_build_object('guncelle', true, 'uyeler', jsonb_build_array(
    jsonb_build_object('no', '101', 'ad', 'Ahmet Yılmaz', 'bakiye', -1250.50, 'telefon', '0533 999 99 99'),
    jsonb_build_object('no', '102', 'ad', 'AYŞE IŞIK', 'bakiye', 300))));
  if (r->>'yeni_uye')::int <> 0 or (r->>'bakiye')::int <> 0 or (r->>'bakiye_atlanan')::int <> 2 or (r->>'guncellenen')::int <> 1 then raise exception 'T3 sayılar: %', r; end if;
  if pg_temp.say(format('select count(*) from public.kooperatif_cari where kooperatif_id = %L and tur = %L', pg_temp.k('a'), 'acilis')) <> 2 then raise exception 'T3 bakiye çoğaldı'; end if;
  if (select telefon from public.kooperatif_uyeleri where id = pg_temp.k('u101')) <> '0533 999 99 99' then raise exception 'T3 telefon güncellenmedi'; end if;
  insert into _sonuc values (3, 'Aynı dosya tekrar yüklenince üye ve bakiye çoğalmaz; "dosyadakiyle güncelle" seçilince telefon güncellenir', 'geçti');
end $$;

-- 4: ayın sütü (toplam kg) devir olarak yazılır, finansa katılır, günlük tabloya yazılmaz; tekrar yüklenirse çoğalmaz
do $$ declare r jsonb; v_kg numeric; begin
  if not pg_temp.sut_var() then insert into _sonuc values (4, 'Ayın sütü devri (ayın 1''i olduğu için atlandı)', 'atlandı'); return; end if;
  if pg_temp.hata(format($q$select public.koop_acilis_yukle(%L, '{"uyeler":[{"no":"101","ad":"Ahmet Yılmaz","sut_kg":500}]}')$q$, pg_temp.k('a'))) not like '%ayın sütü yazılmaz%' then
    raise exception 'T4 bitiş tarihsiz süt kabul edildi'; end if;
  if pg_temp.hata(format($q$select public.koop_acilis_yukle(%L, %L)$q$, pg_temp.k('a'), jsonb_build_object('sut_bitis', public._tr_bugun(), 'uyeler', '[]'::jsonb))) not like '%dünkü güne kadar%' then
    raise exception 'T4 bugünü kapsayan süt kabul edildi'; end if;
  r := public.koop_acilis_yukle(pg_temp.k('a'), jsonb_build_object('sut_bitis', pg_temp.dun(), 'uyeler', jsonb_build_array(
    jsonb_build_object('no', '101', 'ad', 'Ahmet Yılmaz', 'sut_kg', 1234.5), jsonb_build_object('no', '103', 'ad', 'Ali Demir', 'sut_kg', 0))));
  if (r->>'sut')::int <> 1 then raise exception 'T4 sayılar: %', r; end if;
  select (s->>'kg')::numeric into v_kg from jsonb_array_elements(public.koop_finans(pg_temp.k('a'))->'sut') s where s->>'uye_id' = pg_temp.k('u101')::text;
  if v_kg <> 1234.5 then raise exception 'T4 finansa katılmadı: %', v_kg; end if;
  if pg_temp.say(format('select count(*) from public.kooperatif_sut where uye_id = %L', pg_temp.k('u101'))) <> 0 then raise exception 'T4 günlük tabloya yazıldı'; end if;
  r := public.koop_acilis_yukle(pg_temp.k('a'), jsonb_build_object('sut_bitis', pg_temp.dun(), 'uyeler', jsonb_build_array(jsonb_build_object('no', '101', 'ad', 'Ahmet Yılmaz', 'sut_kg', 999))));
  if (r->>'sut_atlanan')::int <> 1 or (select kg from public.kooperatif_sut_devir where uye_id = pg_temp.k('u101')) <> 1234.5 then raise exception 'T4 tekrar yazıldı: %', r; end if;
  insert into _sonuc values (4, 'Ayın 1''inden düne kadarki süt üye başına toplam kg olarak yazılır, aylık hesaba katılır, günlük kayıtlara yazılmaz; ikinci yüklemede değişmez', 'geçti');
end $$;

-- 5: o günlerde uygulamada günlük süt kaydı olan üyeye ayın sütü yazılmaz (iki kez sayılmasın); günlük süt de finansa katılır
do $$ declare v_kg numeric; begin
  if not pg_temp.sut_var() then insert into _sonuc values (5, 'Günlük kayıtla çakışma (ayın 1''i olduğu için atlandı)', 'atlandı'); return; end if;
  insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) select pg_temp.k('a'), id, pg_temp.dun(), 40 from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a') and uye_no = '102';
  if pg_temp.hata(format($q$select public.koop_acilis_yukle(%L, %L)$q$, pg_temp.k('a'), jsonb_build_object('sut_bitis', pg_temp.dun(),
       'uyeler', jsonb_build_array(jsonb_build_object('no', '102', 'ad', 'Ayşe Işık', 'sut_kg', 300))))) not like '%uygulamada süt kaydı var%' then
    raise exception 'T5 çakışan süt kabul edildi'; end if;
  insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (pg_temp.k('a'), pg_temp.k('u101'), public._tr_bugun(), 25.5);
  select (s->>'kg')::numeric into v_kg from jsonb_array_elements(public.koop_finans(pg_temp.k('a'))->'sut') s where s->>'uye_id' = pg_temp.k('u101')::text;
  if v_kg <> 1260 then raise exception 'T5 devir + günlük toplamı: %', v_kg; end if;
  insert into _sonuc values (5, 'Üyenin o günlerde günlük süt kaydı varsa ayın sütü yazılmaz; devir ile sonraki günlük süt aynı ayda toplanır', 'geçti');
end $$;

-- 6: devir sütü düzeltilir ve silinir
do $$ begin
  if not pg_temp.sut_var() then insert into _sonuc values (6, 'Devir düzeltme (ayın 1''i olduğu için atlandı)', 'atlandı'); return; end if;
  perform public.koop_sut_devir_degistir(pg_temp.k('a'), pg_temp.k('u101'), pg_temp.ay(), 1000);
  if (select kg from public.kooperatif_sut_devir where uye_id = pg_temp.k('u101')) <> 1000 then raise exception 'T6 düzeltilmedi'; end if;
  perform public.koop_sut_devir_degistir(pg_temp.k('a'), pg_temp.k('u101'), pg_temp.ay(), 0);
  if exists (select 1 from public.kooperatif_sut_devir where uye_id = pg_temp.k('u101')) then raise exception 'T6 silinmedi'; end if;
  insert into _sonuc values (6, 'Yönetici devir sütünü düzeltir veya siler', 'geçti');
end $$;

-- 7: depodaki yem miktarı sayım olarak yazılır
do $$ declare r jsonb; begin
  r := public.koop_acilis_yukle(pg_temp.k('a'), jsonb_build_object('uyeler', '[]'::jsonb, 'yem', jsonb_build_array(jsonb_build_object('yem_id', pg_temp.k('yem'), 'miktar', 85))));
  if (r->>'yem')::int <> 1 or (r->>'baslangic') is not null then raise exception 'T7 sayılar: %', r; end if;
  if (select stok from public.koop_depo_ozet(pg_temp.k('a')) where yem_id = pg_temp.k('yem')) <> 85 then raise exception 'T7 stok'; end if;
  insert into _sonuc values (7, 'Depodaki yem miktarı bugünün tarihiyle sayım olarak yazılır', 'geçti');
end $$;

-- 8: yetki: başka kooperatifin yöneticisi yükleyemez, devir kayıtlarını göremez; devir tablosuna elle yazılamaz
select pg_temp.olarak('00000000-0000-0000-0000-00000000fc03');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
do $$ begin
  if pg_temp.hata(format($q$select public.koop_acilis_yukle(%L, '{"uyeler":[]}')$q$, pg_temp.k('a'))) not like '42501%' then raise exception 'T8 başka kooperatif yükledi'; end if;
  if pg_temp.hata(format($q$select public.koop_sut_devir_degistir(%L, %L, %L, 1)$q$, pg_temp.k('a'), pg_temp.k('u101'), pg_temp.ay())) not like '42501%' then raise exception 'T8 başka kooperatif düzeltti'; end if;
  if exists (select 1 from public.kooperatif_sut_devir) then raise exception 'T8 başka kooperatifin devri göründü'; end if;
  if pg_temp.hata(format('insert into public.kooperatif_sut_devir (kooperatif_id, uye_id, ay, bitis, kg) values (%L, %L, %L, %L, 1)', pg_temp.k('b'), pg_temp.k('u101'), pg_temp.ay(), pg_temp.ay())) not like '42501%' then
    raise exception 'T8 elle yazıldı'; end if;
  insert into _sonuc values (8, 'Başka kooperatifin yöneticisi yükleyemez, düzeltemez, devir kayıtlarını göremez; tabloya elle yazılamaz', 'geçti');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fc04');
do $$ begin
  if pg_temp.hata(format($q$select public.koop_acilis_yukle(%L, '{"uyeler":[]}')$q$, pg_temp.k('a'))) not like '42501%' then raise exception 'T8 çiftçi yükledi'; end if;
end $$;

-- 9: hesabı daha önce başlamış ve önceki ayda kaydı olan kooperatife devreden hesap yüklenmez; yalnız üye yüklenir
select pg_temp.olarak('00000000-0000-0000-0000-00000000fc03');
do $$ declare r jsonb; h text; begin
  insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('b'), '1', 'Eski Üye');
  perform public.koop_cari_baslangic(pg_temp.k('b'), (pg_temp.ay() - interval '1 month')::date);
  perform public.koop_cari_ekle(pg_temp.k('b'), 'tahsilat', (pg_temp.ay() - interval '1 month')::date, null,
    jsonb_build_array(jsonb_build_object('uye_id', (select id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('b')), 'tutar', 100)));
  h := pg_temp.hata(format($q$select public.koop_acilis_yukle(%L, '{"uyeler":[{"no":"2","ad":"Yeni Üye","bakiye":50}]}')$q$, pg_temp.k('b')));
  if h not like '%bu aydan önce kayıtları var%' then raise exception 'T9 kabul edildi: %', h; end if;
  r := public.koop_acilis_yukle(pg_temp.k('b'), '{"uyeler":[{"no":"2","ad":"Yeni Üye"}]}');
  if (r->>'yeni_uye')::int <> 1 then raise exception 'T9 yalnız üye yüklenemedi: %', r; end if;
  if (public.koop_finans(pg_temp.k('b'))->>'baslangic')::date <> (pg_temp.ay() - interval '1 month')::date then raise exception 'T9 başlangıç değişti'; end if;
  insert into _sonuc values (9, 'Hesabı önceden başlamış ve kaydı olan kooperatife devreden hesap yüklenmez (açık mesaj); yalnız üyeler yüklenir, başlangıç değişmez', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
