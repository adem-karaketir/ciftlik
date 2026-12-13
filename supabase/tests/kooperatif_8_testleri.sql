-- Agrovia kooperatif deposu, yem satışı, üye carisi ve tank doluluğu (20270106000001_kooperatif_para.sql) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000ff01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000ff02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000ff03', 'mudur@koop-b.test', now()),
  ('00000000-0000-0000-0000-00000000ff04', 'sahip1@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000ff05', 'yonetici1@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000ff06', 'sahip2@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000ff01');
insert into public.farms (id, ad) values ('f8000000-0000-0000-0000-000000000001', 'Çiftlik 1'), ('f8000000-0000-0000-0000-000000000002', 'Çiftlik 2');
insert into public.farm_members (farm_id, user_id, rol) values
  ('f8000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000ff04', 'sahip'),
  ('f8000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000ff05', 'yonetici'),
  ('f8000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000ff06', 'sahip');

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
create or replace function pg_temp.kullanici(p_kadi text) returns uuid language sql security definer as $$
  select user_id from public.user_profiles where kullanici_adi = p_kadi $$;
grant execute on function pg_temp.kullanici(text) to authenticated;
-- RLS'siz okuyucular (yalnız test için)
create or replace function pg_temp.stok(p_yem uuid) returns numeric language sql security definer as $$ select public._koop_depo_stok(p_yem) $$;
grant execute on function pg_temp.stok(uuid) to authenticated;
create or replace function pg_temp.uye_alan(p_uye uuid) returns table (tank_paylas boolean, bagli_sut boolean, tank_degisim timestamptz)
language sql security definer as $$ select tank_paylas, bagli_sut, tank_degisim from public.kooperatif_uyeleri where id = p_uye $$;
grant execute on function pg_temp.uye_alan(uuid) to authenticated;
-- Bir kayıt işinin hata kodunu döndürür (hata yoksa 'yok')
create or replace function pg_temp.hata(p_sql text) returns text language plpgsql as $$
begin execute p_sql; return 'yok';
exception when others then return sqlstate || ': ' || sqlerrm; end $$;
grant execute on function pg_temp.hata(text) to authenticated, anon;

select pg_temp.olarak('00000000-0000-0000-0000-00000000ff01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Sivas', '', 'mudur@koop-b.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff02');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad, koy) select pg_temp.k('a'), g::text, 'Üye ' || g, 'Köy' from generate_series(1, 5) g;
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri;
update public.kooperatif_uyeleri set aktif = false where id = pg_temp.k('u5');
insert into _k select 'ali', public.koop_calisan_ac(pg_temp.k('a'), 'ali.depo', 'Ali Toplayıcı', null, 'personel', 'gecici123');
select public.koop_uye_ata(pg_temp.k('a'), pg_temp.k('ali'), array[pg_temp.k('u1')]);
insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, torba_kg, fiyat) values (pg_temp.k('a'), 'Süt yemi', 'torba', 50, 785);
insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, fiyat) values (pg_temp.k('a'), 'Arpa ezmesi', 'kg', 11.5);
insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, fiyat, aktif) values (pg_temp.k('a'), 'Eski yem', 'torba', 500, false);
insert into _k select 'sy', id from public.kooperatif_yem_fiyatlari where ad = 'Süt yemi';
insert into _k select 'arpa', id from public.kooperatif_yem_fiyatlari where ad = 'Arpa ezmesi';
insert into _k select 'eski', id from public.kooperatif_yem_fiyatlari where ad = 'Eski yem';
-- Cari için süt: u3 ve u4 (Agrovia'ya bağlı değiller); geçen ay ve bu ay
insert into public.kooperatif_fiyatlari (kooperatif_id, ay, fiyat) values
  (pg_temp.k('a'), date_trunc('month', public._tr_bugun() - 40)::date, 20) on conflict do nothing;
insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values
  (pg_temp.k('a'), pg_temp.k('u3'), date_trunc('month', public._tr_bugun() - 40)::date + 2, 100.5),
  (pg_temp.k('a'), pg_temp.k('u3'), date_trunc('month', public._tr_bugun() - 40)::date + 3, 99.5),
  (pg_temp.k('a'), pg_temp.k('u4'), date_trunc('month', public._tr_bugun() - 40)::date + 2, 50),
  (pg_temp.k('a'), pg_temp.k('u3'), public._tr_bugun() - 1, 80);
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff03');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (pg_temp.k('b'), '9', 'B Üyesi');
reset role;
insert into _k select 'ub', id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('b');
insert into _k select 'yb', null;

-- 1: depo hareketleri ve stok (son sayım + sonrası)
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff02');
do $$ declare v uuid; r record; begin
  insert into _k select 'alis1', public.koop_depo_hareket_ekle(pg_temp.k('a'), pg_temp.k('sy'), 'alis', 100, public._tr_bugun() - 3, 610, 'Fabrikadan');
  insert into _k select 'fire1', public.koop_depo_hareket_ekle(pg_temp.k('a'), pg_temp.k('sy'), 'fire', 2, public._tr_bugun() - 2, null, 'Yırtık torba');
  if pg_temp.stok(pg_temp.k('sy')) <> 98 then raise exception 'T1 stok 98 değil: %', pg_temp.stok(pg_temp.k('sy')); end if;
  v := public.koop_depo_hareket_ekle(pg_temp.k('a'), pg_temp.k('sy'), 'sayim', 95, public._tr_bugun(), null, null);
  if (select miktar from public.kooperatif_depo_hareket where id = v) <> -3 or pg_temp.stok(pg_temp.k('sy')) <> 95 then raise exception 'T1 sayım yanlış'; end if;
  -- sayımdan önceye tarihli (unutulmuş) hareket stoğu değiştirmez; sayımdan önceki kaydın iptali de değiştirmez
  perform public.koop_depo_hareket_ekle(pg_temp.k('a'), pg_temp.k('sy'), 'alis', 7, public._tr_bugun() - 1, null, null);
  perform public.koop_depo_hareket_iptal(pg_temp.k('fire1'), 'Yanlış girildi');
  if pg_temp.stok(pg_temp.k('sy')) <> 95 then raise exception 'T1 sayım öncesi hareket stoğu değiştirdi: %', pg_temp.stok(pg_temp.k('sy')); end if;
  insert into _k select 'alis2', public.koop_depo_hareket_ekle(pg_temp.k('a'), pg_temp.k('sy'), 'alis', 10, public._tr_bugun(), null, null);
  if pg_temp.stok(pg_temp.k('sy')) <> 105 then raise exception 'T1 sayım sonrası alış eklenmedi'; end if;
  perform public.koop_depo_hareket_iptal(pg_temp.k('alis2'), 'Yanlış girildi');
  if pg_temp.stok(pg_temp.k('sy')) <> 95 then raise exception 'T1 iptal stoktan düşmedi'; end if;
  if pg_temp.hata(format('select public.koop_depo_hareket_iptal(%L, %L)', pg_temp.k('alis2'), 'yine')) not like '22023%zaten%' then raise exception 'T1 çift iptal'; end if;
  if pg_temp.hata(format('select public.koop_depo_hareket_ekle(%L, %L, ''duzeltme'', 3, null)', pg_temp.k('a'), pg_temp.k('sy'))) not like '22023%nedenini%' then raise exception 'T1 nedensiz düzeltme'; end if;
  if pg_temp.hata(format('select public.koop_depo_hareket_ekle(%L, %L, ''satis'', 3, null)', pg_temp.k('a'), pg_temp.k('sy'))) not like '22023%' then raise exception 'T1 doğrudan satış hareketi'; end if;
  if pg_temp.hata(format('select public.koop_depo_hareket_ekle(%L, %L, ''alis'', 3, %L)', pg_temp.k('a'), pg_temp.k('sy'), public._tr_bugun() + 1)) not like '22023%İleri%' then raise exception 'T1 ileri tarih'; end if;
  if pg_temp.hata(format('select public.koop_depo_hareket_ekle(%L, %L, ''fire'', -3, null)', pg_temp.k('a'), pg_temp.k('sy'))) not like '22023%' then raise exception 'T1 eksi fire'; end if;
  perform public.koop_depo_kritik(pg_temp.k('sy'), 20);
  select * into r from public.koop_depo_ozet(pg_temp.k('a')) where yem_id = pg_temp.k('sy');
  if r.stok <> 95 or r.kritik_stok <> 20 or r.sayim_tarih <> public._tr_bugun() or r.sayim_miktar <> 95 or r.son_alis <> public._tr_bugun() - 1 then raise exception 'T1 özet yanlış: %', row_to_json(r); end if;
  if (select olusturan_ad from public.kooperatif_depo_hareket where id = pg_temp.k('alis1')) is null then raise exception 'T1 yapan adı yok'; end if;
  insert into _sonuc values (1, 'Depo: alış, fire, sayım, düzeltme ve iptal; stok = son sayım + sonrası; sayım öncesi kayıt stoğu bozmaz; kritik stok ve özet', 'geçti');
end $$;

-- 2: yem satışı – depodan düşer, cariye yazılırsa üyenin borcu olur
do $$ declare v uuid; s record; c record; begin
  insert into _k select 's1', public.koop_yem_sat(pg_temp.k('a'), pg_temp.k('u3'), pg_temp.k('sy'), 10, null, null, 'cari', 'depo', 'Kasım');
  select * into s from public.kooperatif_yem_satis where id = pg_temp.k('s1');
  if s.tutar <> 7850 or s.birim_fiyat <> 785 or s.yem_ad <> 'Süt yemi' or s.torba_kg <> 50 or s.durum <> 'teslim' then raise exception 'T2 satış yanlış: %', row_to_json(s); end if;
  if pg_temp.stok(pg_temp.k('sy')) <> 85 then raise exception 'T2 stoktan düşmedi'; end if;
  select * into c from public.kooperatif_cari where satis_id = pg_temp.k('s1');
  if c.tur <> 'yem' or c.tutar <> -7850 or c.uye_id <> pg_temp.k('u3') or c.aciklama <> 'Süt yemi – 10 torba × ₺785,00' then raise exception 'T2 cari yanlış: %', row_to_json(c); end if;
  -- peşin satış cariye yazılmaz; fiyat elle değiştirilebilir; stok eksiye düşebilir (uyarı ekranda)
  insert into _k select 's2', public.koop_yem_sat(pg_temp.k('a'), pg_temp.k('u4'), pg_temp.k('arpa'), 12.5, 11, public._tr_bugun(), 'pesin', 'arac', null);
  if exists (select 1 from public.kooperatif_cari where satis_id = pg_temp.k('s2')) then raise exception 'T2 peşin cariye yazıldı'; end if;
  if (select tutar from public.kooperatif_yem_satis where id = pg_temp.k('s2')) <> 137.5 or pg_temp.stok(pg_temp.k('arpa')) <> -12.5 then raise exception 'T2 peşin satış yanlış'; end if;
  if pg_temp.hata(format('select public.koop_yem_sat(%L, %L, %L, 1, null, null, ''cari'')', pg_temp.k('a'), pg_temp.k('u3'), pg_temp.k('eski'))) not like '22023%satışta değil%' then raise exception 'T2 pasif yem satıldı'; end if;
  if pg_temp.hata(format('select public.koop_yem_sat(%L, %L, %L, 1, null, null, ''cari'')', pg_temp.k('a'), pg_temp.k('ub'), pg_temp.k('sy'))) not like 'P0002%' then raise exception 'T2 başka kooperatifin üyesine satış'; end if;
  if pg_temp.hata(format('select public.koop_yem_sat(%L, %L, %L, 1, null, null, ''cari'')', pg_temp.k('a'), pg_temp.k('u5'), pg_temp.k('sy'))) not like 'P0002%pasif%' then raise exception 'T2 pasif üyeye satış'; end if;
  if pg_temp.hata(format('select public.koop_yem_sat(%L, %L, %L, 0, null, null, ''cari'')', pg_temp.k('a'), pg_temp.k('u3'), pg_temp.k('sy'))) not like '22023%' then raise exception 'T2 sıfır miktar'; end if;
  if pg_temp.hata(format('select public.koop_yem_sat(%L, %L, %L, 1, null, null, ''veresiye'')', pg_temp.k('a'), pg_temp.k('u3'), pg_temp.k('sy'))) not like '22023%' then raise exception 'T2 geçersiz ödeme'; end if;
  insert into _sonuc values (2, 'Yem satışı depodan düşer; cariye yazılan satış üyenin carisine borç olur (açıklama Türkçe sayıyla); peşin satış cariye yazılmaz; pasif yem/üye ve başka kooperatif reddedilir', 'geçti');
end $$;

-- 3: satış iptali – satış, depo ve cari birlikte geri alınır; hiçbir şey silinmez
do $$ begin
  if pg_temp.hata(format('select public.koop_yem_satis_iptal(%L, %L)', pg_temp.k('s1'), ' ')) not like '22023%gerekçe%' then raise exception 'T3 gerekçesiz iptal'; end if;
  if pg_temp.hata(format('select public.koop_cari_iptal(%L, %L)', (select id from public.kooperatif_cari where satis_id = pg_temp.k('s1')), 'deneme')) not like '22023%Satışlar%' then raise exception 'T3 yem satırı cariden iptal edildi'; end if;
  perform public.koop_yem_satis_iptal(pg_temp.k('s1'), 'Yanlış üyeye yazılmış');
  if (select durum from public.kooperatif_yem_satis where id = pg_temp.k('s1')) <> 'iptal' then raise exception 'T3 satış iptal olmadı'; end if;
  if not (select iptal from public.kooperatif_cari where satis_id = pg_temp.k('s1')) or not (select iptal from public.kooperatif_depo_hareket where satis_id = pg_temp.k('s1')) then raise exception 'T3 cari/depo iptal olmadı'; end if;
  if pg_temp.stok(pg_temp.k('sy')) <> 95 then raise exception 'T3 stok geri gelmedi'; end if;
  if pg_temp.hata(format('select public.koop_yem_satis_iptal(%L, %L)', pg_temp.k('s1'), 'yine')) not like '22023%zaten%' then raise exception 'T3 çift iptal'; end if;
  if (select count(*) from public.kooperatif_yem_satis) <> 2 then raise exception 'T3 satış silindi'; end if;
  insert into _sonuc values (3, 'Satış gerekçeyle iptal edilir; depo ve cari de geri alınır, kayıtlar silinmez; yem satırı yalnız satıştan iptal edilir', 'geçti');
end $$;

-- 4: cari kayıtları – tahsilat, ödeme, avans, kesinti (çok üyeye), devreden bakiye ve düzeltme
do $$ declare n int; begin
  insert into _k select 's3', public.koop_yem_sat(pg_temp.k('a'), pg_temp.k('u3'), pg_temp.k('sy'), 2, 800, null, 'cari');
  n := public.koop_cari_ekle(pg_temp.k('a'), 'odeme', public._tr_bugun(), 'Geçen ay sütü', jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u3'), 'tutar', 1000)));
  n := n + public.koop_cari_ekle(pg_temp.k('a'), 'tahsilat', public._tr_bugun() - 5, null, jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u4'), 'tutar', 250)));
  n := n + public.koop_cari_ekle(pg_temp.k('a'), 'kesinti', null, '2027 aidatı', jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u3'), 'tutar', 150), jsonb_build_object('uye_id', pg_temp.k('u4'), 'tutar', 150)));
  n := n + public.koop_cari_ekle(pg_temp.k('a'), 'acilis', null, 'Eski yem borcu', jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u4'), 'tutar', -500)));
  n := n + public.koop_cari_ekle(pg_temp.k('a'), 'avans', null, null, jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'tutar', 300)));
  if n <> 6 then raise exception 'T4 eklenen sayısı %', n; end if;
  if (select tutar from public.kooperatif_cari where tur = 'odeme') <> -1000 or (select tutar from public.kooperatif_cari where tur = 'tahsilat') <> 250
     or (select sum(tutar) from public.kooperatif_cari where tur = 'kesinti') <> -300 or (select tutar from public.kooperatif_cari where tur = 'avans') <> -300 then raise exception 'T4 işaretler yanlış'; end if;
  if (select tarih from public.kooperatif_cari where tur = 'acilis') <> date_trunc('month', public._tr_bugun() - 40)::date then raise exception 'T4 devreden tarihi başlangıç değil'; end if;
  if pg_temp.hata(format('select public.koop_cari_ekle(%L, ''acilis'', null, null, %L::jsonb)', pg_temp.k('a'), jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u4'), 'tutar', 10)))) not like '23505%' then raise exception 'T4 ikinci devreden'; end if;
  if pg_temp.hata(format('select public.koop_cari_ekle(%L, ''odeme'', %L, null, %L::jsonb)', pg_temp.k('a'), public._tr_bugun() + 1, jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u3'), 'tutar', 10)))) not like '22023%İleri%' then raise exception 'T4 ileri tarih'; end if;
  if pg_temp.hata(format('select public.koop_cari_ekle(%L, ''odeme'', %L, null, %L::jsonb)', pg_temp.k('a'), date_trunc('month', public._tr_bugun() - 40)::date - 1, jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u3'), 'tutar', 10)))) not like '22023%başlıyor%' then raise exception 'T4 başlangıç öncesi'; end if;
  if pg_temp.hata(format('select public.koop_cari_ekle(%L, ''kesinti'', null, null, %L::jsonb)', pg_temp.k('a'), jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u3'), 'tutar', 10)))) not like '22023%Açıklama%' then raise exception 'T4 açıklamasız kesinti'; end if;
  if pg_temp.hata(format('select public.koop_cari_ekle(%L, ''odeme'', null, null, %L::jsonb)', pg_temp.k('a'), jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u3'), 'tutar', -10)))) not like '22023%' then raise exception 'T4 eksi ödeme'; end if;
  if pg_temp.hata(format('select public.koop_cari_ekle(%L, ''yem'', null, null, %L::jsonb)', pg_temp.k('a'), jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u3'), 'tutar', 10)))) not like '22023%türü%' then raise exception 'T4 elle yem satırı'; end if;
  if pg_temp.hata(format('select public.koop_cari_ekle(%L, ''odeme'', null, null, %L::jsonb)', pg_temp.k('a'), jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('ub'), 'tutar', 10)))) not like 'P0002%' then raise exception 'T4 başka kooperatifin üyesi'; end if;
  insert into _sonuc values (4, 'Cari: ödeme, avans ve kesinti eksi, tahsilat artı yazılır; kesinti birden çok üyeye; devreden bakiye başlangıç tarihinde ve üye başına bir tane; ileri/başlangıç öncesi tarih ve elle yem satırı reddedilir', 'geçti');
end $$;

-- 5: finans özeti – başlangıç, ay ay süt (kg) ve iptaller hariç cari toplamları
do $$ declare j jsonb; v_odeme uuid; begin
  j := public.koop_finans(pg_temp.k('a'));
  if (j->>'baslangic')::date <> date_trunc('month', public._tr_bugun() - 40)::date or not (j->>'baslangic_ayarli')::boolean then raise exception 'T5 başlangıç yanlış: %', j->>'baslangic'; end if;
  if (select (x->>'kg')::numeric from jsonb_array_elements(j->'sut') x where x->>'uye_id' = pg_temp.k('u3')::text and x->>'ay' = to_char(date_trunc('month', public._tr_bugun() - 40), 'YYYY-MM')) <> 200 then raise exception 'T5 u3 süt toplamı yanlış: %', j->'sut'; end if;
  if (select (x->>'toplam')::numeric from jsonb_array_elements(j->'cari') x where x->>'uye_id' = pg_temp.k('u3')::text and x->>'tur' = 'yem') <> -1600 then raise exception 'T5 iptal edilen satış toplama girdi: %', j->'cari'; end if;
  select id into v_odeme from public.kooperatif_cari where tur = 'odeme';
  perform public.koop_cari_iptal(v_odeme, 'Yanlış tutar');
  j := public.koop_finans(pg_temp.k('a'));
  if exists (select 1 from jsonb_array_elements(j->'cari') x where x->>'tur' = 'odeme') then raise exception 'T5 iptal edilen ödeme toplama girdi'; end if;
  if (select count(*) from public.kooperatif_cari where id = v_odeme and iptal and iptal_gerekce = 'Yanlış tutar' and iptal_eden_ad is not null) <> 1 then raise exception 'T5 iptal bilgisi yok'; end if;
  insert into _sonuc values (5, 'Finans özeti: başlangıç ilk para kaydında sabitlenir; üye ve ay başına süt kg; iptal edilen satış ve ödeme toplamlara girmez', 'geçti');
end $$;

-- 6: cari başlangıç tarihi: öncesinde kayıt varsa değişmez; devreden bakiyeler yeni tarihe taşınır
do $$ begin
  if pg_temp.hata(format('select public.koop_cari_baslangic(%L, %L)', pg_temp.k('a'), public._tr_bugun())) not like '22023%önce%' then raise exception 'T6 kayıt varken ileri alındı'; end if;
  perform public.koop_cari_baslangic(pg_temp.k('a'), date_trunc('month', public._tr_bugun() - 70)::date);
  if (public.koop_finans(pg_temp.k('a'))->>'baslangic')::date <> date_trunc('month', public._tr_bugun() - 70)::date then raise exception 'T6 başlangıç değişmedi'; end if;
  if (select tarih from public.kooperatif_cari where tur = 'acilis') <> date_trunc('month', public._tr_bugun() - 70)::date then raise exception 'T6 devreden taşınmadı'; end if;
  if pg_temp.hata(format('select public.koop_cari_baslangic(%L, %L)', pg_temp.k('a'), public._tr_bugun() + 1)) not like '22023%' then raise exception 'T6 ileri başlangıç'; end if;
  insert into _sonuc values (6, 'Cari başlangıç tarihi değiştirilebilir; öncesinde kayıt kalacaksa reddedilir; devreden bakiye yeni başlangıca taşınır', 'geçti');
end $$;

-- 7: yetki – süt toplayıcı, başka kooperatif, çiftçi ve doğrudan yazma
select pg_temp.olarak(pg_temp.kullanici('ali.depo'));
do $$ begin
  if exists (select 1 from public.kooperatif_cari) or exists (select 1 from public.kooperatif_yem_satis) or exists (select 1 from public.kooperatif_depo_hareket)
     or exists (select 1 from public.kooperatif_depo_ayar) or exists (select 1 from public.kooperatif_ayarlari) then raise exception 'T7 toplayıcı para kaydı gördü'; end if;
  if pg_temp.hata(format('select public.koop_finans(%L)', pg_temp.k('a'))) not like '42501%' then raise exception 'T7 toplayıcı finansı aldı'; end if;
  if pg_temp.hata(format('select * from public.koop_depo_ozet(%L)', pg_temp.k('a'))) not like '42501%' then raise exception 'T7 toplayıcı depoyu aldı'; end if;
  if pg_temp.hata(format('select public.koop_yem_sat(%L, %L, %L, 1, null, null, ''cari'')', pg_temp.k('a'), pg_temp.k('u1'), pg_temp.k('sy'))) not like '42501%' then raise exception 'T7 toplayıcı satış yaptı'; end if;
  if pg_temp.hata(format('select public.koop_cari_ekle(%L, ''odeme'', null, null, %L::jsonb)', pg_temp.k('a'), jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k('u1'), 'tutar', 10)))) not like '42501%' then raise exception 'T7 toplayıcı ödeme yazdı'; end if;
  if pg_temp.hata(format('select public.koop_depo_hareket_ekle(%L, %L, ''alis'', 5, null)', pg_temp.k('a'), pg_temp.k('sy'))) not like '42501%' then raise exception 'T7 toplayıcı depo hareketi'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff03');
do $$ begin
  if exists (select 1 from public.kooperatif_cari) or exists (select 1 from public.kooperatif_yem_satis) or exists (select 1 from public.kooperatif_depo_hareket) then raise exception 'T7 B yöneticisi A kayıtlarını gördü'; end if;
  if pg_temp.hata(format('select public.koop_finans(%L)', pg_temp.k('a'))) not like '42501%' then raise exception 'T7 B finansı aldı'; end if;
  if pg_temp.hata(format('select public.koop_yem_satis_iptal(%L, ''başkası'')', pg_temp.k('s3'))) not like '42501%' then raise exception 'T7 B satışı iptal etti'; end if;
  if pg_temp.hata(format('select public.koop_depo_kritik(%L, 1)', pg_temp.k('sy'))) not like '42501%' then raise exception 'T7 B kritik stok yazdı'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff04');
do $$ begin
  if exists (select 1 from public.kooperatif_cari) or exists (select 1 from public.kooperatif_yem_satis) or exists (select 1 from public.kooperatif_depo_hareket) then raise exception 'T7 çiftçi para kaydı gördü'; end if;
  if pg_temp.hata(format('select public.koop_finans(%L)', pg_temp.k('a'))) not like '42501%' then raise exception 'T7 çiftçi finansı aldı'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff02');
do $$ begin
  if pg_temp.hata(format('insert into public.kooperatif_cari (kooperatif_id, uye_id, tarih, tur, tutar) values (%L, %L, current_date, ''tahsilat'', 5)', pg_temp.k('a'), pg_temp.k('u3'))) not like '42501%' then raise exception 'T7 cariye doğrudan yazdı'; end if;
  if pg_temp.hata('update public.kooperatif_cari set tutar = 1') not like '42501%' then raise exception 'T7 cariyi doğrudan değiştirdi'; end if;
  if pg_temp.hata('delete from public.kooperatif_yem_satis') not like '42501%' then raise exception 'T7 satışı doğrudan sildi'; end if;
  if pg_temp.hata('delete from public.kooperatif_depo_hareket') not like '42501%' then raise exception 'T7 depo hareketini doğrudan sildi'; end if;
  if pg_temp.hata(format('insert into public.kooperatif_ayarlari (kooperatif_id, cari_baslangic) values (%L, current_date) on conflict (kooperatif_id) do update set cari_baslangic = excluded.cari_baslangic', pg_temp.k('a'))) not like '42501%' then raise exception 'T7 ayarı doğrudan yazdı'; end if;
  -- para kaydı olan üye ve hareketi olan yem silinemez
  if pg_temp.hata(format('delete from public.kooperatif_uyeleri where id = %L', pg_temp.k('u3'))) not like '23503%' then raise exception 'T7 hesabı olan üye silindi'; end if;
  if pg_temp.hata(format('delete from public.kooperatif_yem_fiyatlari where id = %L', pg_temp.k('sy'))) not like '23503%' then raise exception 'T7 hareketi olan yem silindi'; end if;
  insert into _sonuc values (7, 'Depo, satış ve cari yalnız yöneticide: toplayıcı, başka kooperatif ve çiftçi göremez, işlem yapamaz; tablolara doğrudan yazılamaz; para kaydı olan üye ve yem silinemez', 'geçti');
end $$;

-- 8: tank doluluğu – izin yalnız çiftlik sahibinde; kooperatif izinli üyelerin tankını görür
reset role;
create temp table _kod (uye text primary key, kod text);
grant all on _kod to authenticated;
insert into _kod select uye_no, davet_kodu from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');
update public.farm_settings set tank_kapasite_l = 1000 where farm_id = 'f8000000-0000-0000-0000-000000000001';
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff04');
do $$ begin
  perform public.kooperatif_baglan((select kod from _kod where uye = '1'));
  insert into public.milk_days (farm_id, tarih, toplam_l, buzagi_l) values ('f8000000-0000-0000-0000-000000000001', public._tr_bugun() - 1, 500, 20);
  insert into public.milk_deliveries (farm_id, tarih, alici, teslim_kg, kabul_kg, kg_l, birim_fiyat) values ('f8000000-0000-0000-0000-000000000001', public._tr_bugun() - 1, 'Başka alıcı', 103, 103, 1.03, 20);
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff06');
do $$ begin perform public.kooperatif_baglan((select kod from _kod where uye = '2')); end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff02');
do $$ begin
  if exists (select 1 from public.koop_uye_tanklari(pg_temp.k('a'))) then raise exception 'T8 izin yokken tank göründü'; end if;
  -- kooperatif izni ve karne ayarını kendisi değiştiremez
  update public.kooperatif_uyeleri set tank_paylas = true, bagli_sut = false where id = pg_temp.k('u1');
  if (select tank_paylas from pg_temp.uye_alan(pg_temp.k('u1'))) or not (select bagli_sut from pg_temp.uye_alan(pg_temp.k('u1'))) then raise exception 'T8 kooperatif izni/karne ayarını değiştirdi'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff05');
do $$ begin
  if pg_temp.hata(format('select public.ciftci_tank_paylas(%L, true)', pg_temp.k('u1'))) not like '42501%sahibi%' then raise exception 'T8 çiftlik yöneticisi izin verdi'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff06');
do $$ begin
  if pg_temp.hata(format('select public.ciftci_tank_paylas(%L, true)', pg_temp.k('u1'))) not like '42501%' then raise exception 'T8 başka çiftliğin sahibi izin verdi'; end if;
  perform public.ciftci_tank_paylas(pg_temp.k('u2'), true);
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff04');
do $$ begin
  perform public.ciftci_tank_paylas(pg_temp.k('u1'), true);
  if not (select tank_paylas from public.ciftci_kooperatiflerim('f8000000-0000-0000-0000-000000000001') where uye_id = pg_temp.k('u1')) then raise exception 'T8 üyelik listesinde izin yok'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff02');
do $$ declare r record; begin
  select * into r from public.koop_uye_tanklari(pg_temp.k('a')) where uye_id = pg_temp.k('u1');
  if r.tank_l <> 380 or r.kapasite_l <> 1000 or r.son_gun <> public._tr_bugun() - 1 or r.son_kayit is null then raise exception 'T8 tank yanlış: %', row_to_json(r); end if;
  if (select count(*) from public.koop_uye_tanklari(pg_temp.k('a'))) <> 2 then raise exception 'T8 yönetici iki üyeyi görmüyor'; end if;
end $$;
select pg_temp.olarak(pg_temp.kullanici('ali.depo'));
do $$ begin
  if (select string_agg(uye_id::text, ',') from public.koop_uye_tanklari(pg_temp.k('a'))) <> pg_temp.k('u1')::text then raise exception 'T8 toplayıcı atanmamış üyenin tankını gördü'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff03');
do $$ begin
  if pg_temp.hata(format('select * from public.koop_uye_tanklari(%L)', pg_temp.k('a'))) not like '42501%' then raise exception 'T8 başka kooperatif tankları aldı'; end if;
end $$;
-- çiftlikte yeni süt günü girilince "tank değişti" zamanı güncellenir; bağlantı kalkınca izin kapanır
reset role;
update public.kooperatif_uyeleri set tank_degisim = null where id = pg_temp.k('u1');
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff04');
do $$ begin
  insert into public.milk_days (farm_id, tarih, toplam_l) values ('f8000000-0000-0000-0000-000000000001', public._tr_bugun(), 300);
  if (select tank_degisim from pg_temp.uye_alan(pg_temp.k('u1'))) is null then raise exception 'T8 tank değişim zamanı yazılmadı'; end if;
  perform public.kooperatif_ayril(pg_temp.k('u1'));
  if (select tank_paylas from pg_temp.uye_alan(pg_temp.k('u1'))) then raise exception 'T8 ayrılınca izin kapanmadı'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000ff02');
do $$ begin
  if exists (select 1 from public.koop_uye_tanklari(pg_temp.k('a')) where uye_id = pg_temp.k('u1')) then raise exception 'T8 ayrılan üyenin tankı göründü'; end if;
  insert into _sonuc values (8, 'Tank doluluğu: izni yalnız çiftlik sahibi verir (kooperatif kendisi açamaz, karne ayarını da değiştiremez); kooperatif izinli üyelerin tank L ve kapasitesini görür, toplayıcı yalnız atananları; çiftlik kaydı "tank değişti" zamanını günceller; ayrılınca izin kapanır', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
