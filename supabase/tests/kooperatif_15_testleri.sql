-- Agrovia süt toplama düzeni ve sabah/akşam kaydı (20270113000001_kooperatif_sut_toplama.sql) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000fd01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fd02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000fd03', 'mudur@koop-b.test', now()),
  ('00000000-0000-0000-0000-00000000fd04', 'sahip1@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fd06', 'sahip2@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000fd01');
insert into public.farms (id, ad) values ('fd000000-0000-0000-0000-000000000001', 'Çiftlik 1'), ('fd000000-0000-0000-0000-000000000002', 'Çiftlik 2');
insert into public.farm_members (farm_id, user_id, rol) values
  ('fd000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000fd04', 'sahip'),
  ('fd000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000fd06', 'sahip');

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
create or replace function pg_temp.hata(p_sql text) returns text language plpgsql as $$
begin execute p_sql; return 'yok';
exception when others then return sqlstate || ': ' || sqlerrm; end $$;
grant execute on function pg_temp.hata(text) to authenticated, anon;
-- RLS'siz okuyucular (yalnız test için)
create or replace function pg_temp.satis(p uuid) returns public.kooperatif_yem_satis language sql security definer as $$ select * from public.kooperatif_yem_satis where id = p $$;
grant execute on function pg_temp.satis(uuid) to authenticated;
create or replace function pg_temp.depo(p uuid) returns numeric language sql security definer as $$
  select coalesce(sum(miktar), 0) from public.kooperatif_depo_hareket where satis_id = p and not iptal $$;
grant execute on function pg_temp.depo(uuid) to authenticated;
create or replace function pg_temp.cari(p uuid) returns numeric language sql security definer as $$
  select coalesce(sum(tutar), 0) from public.kooperatif_cari where satis_id = p and not iptal $$;
grant execute on function pg_temp.cari(uuid) to authenticated;

select pg_temp.olarak('00000000-0000-0000-0000-00000000fd01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
insert into _k select 'b', public.platform_kooperatif_kaydet(null, 'B Kooperatifi', 'Sivas', '', 'mudur@koop-b.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd03');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into _k select 'bveli', public.koop_calisan_ac(pg_temp.k('b'), 'veli.b', 'B Çalışanı', null, 'personel', 'gecici123');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad, koy) select pg_temp.k('a'), g::text, 'Üye ' || g, 'Yeşilova' from generate_series(1, 3) g;
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');
insert into _k select 'ali', public.koop_calisan_ac(pg_temp.k('a'), 'ali.yem', 'Ali Şoför', null, 'personel', 'gecici123');
insert into _k select 'veli', public.koop_calisan_ac(pg_temp.k('a'), 'veli.yem', 'Veli Toplayıcı', null, 'personel', 'gecici123');
insert into _k select 'pasif', public.koop_calisan_ac(pg_temp.k('a'), 'pasif.yem', 'Pasif Kişi', null, 'personel', 'gecici123');
insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, torba_kg, fiyat, urun) values (pg_temp.k('a'), 'Süt yemi', 'torba', 50, 785, 'sut_yemi');
insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, fiyat, aktif) values (pg_temp.k('a'), 'Eski yem', 'torba', 500, false);
insert into _k select 'sy', id from public.kooperatif_yem_fiyatlari where ad = 'Süt yemi';
insert into _k select 'eski', id from public.kooperatif_yem_fiyatlari where ad = 'Eski yem';
reset role;
update public.kooperatif_yetkilileri set aktif = false where id = pg_temp.k('pasif');
insert into _k select 'ali_u', pg_temp.kullanici('ali.yem');
insert into _k select 'veli_u', pg_temp.kullanici('veli.yem');
create temp table _kod (uye text primary key, kod text);
grant all on _kod to authenticated;
insert into _kod select uye_no, davet_kodu from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');


-- hazırlık: ali'ye üye 1 ve 2 atanır; üye 1 çiftlik 1'e bağlı (bağlı süt modu); bu ayın fiyatı var (karneye yazılsın)
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
select public.koop_uye_ata(pg_temp.k('a'), pg_temp.k('ali'), array[pg_temp.k('u1'), pg_temp.k('u2')]);
insert into public.kooperatif_fiyatlari (kooperatif_id, ay, fiyat) values (pg_temp.k('a'), date_trunc('month', public._tr_bugun())::date, 19);
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd04');
do $$ begin perform public.kooperatif_baglan((select kod from _kod where uye = '1')); end $$;
reset role;
create or replace function pg_temp.gun(p_uye text, p_t date default public._tr_bugun()) returns numeric language sql security definer as $$
  select kg from public.kooperatif_sut where uye_id = pg_temp.k(p_uye) and tarih = p_t $$;
grant execute on function pg_temp.gun(text, date) to authenticated;
create or replace function pg_temp.sagim(p_uye text, p_v text, p_t date default public._tr_bugun()) returns numeric language sql security definer as $$
  select kg from public.kooperatif_sut_sagim where uye_id = pg_temp.k(p_uye) and tarih = p_t and vardiya = p_v $$;
grant execute on function pg_temp.sagim(text, text, date) to authenticated;
create or replace function pg_temp.son_gecmis(p_uye text) returns public.kooperatif_sut_gecmis language sql security definer as $$
  select * from public.kooperatif_sut_gecmis where uye_id = pg_temp.k(p_uye) order by zaman desc, id desc limit 1 $$;
grant execute on function pg_temp.son_gecmis(text) to authenticated;
create or replace function pg_temp.karne(p_farm uuid) returns numeric language sql security definer as $$
  select coalesce(sum(kabul_kg), 0) from public.milk_deliveries where farm_id = p_farm and tarih = public._tr_bugun() and koop_uye_id is not null $$;
grant execute on function pg_temp.karne(uuid) to authenticated;
create or replace function pg_temp.satir(p_uye text, p_kg numeric, p_g text default null) returns jsonb language sql as $$
  select jsonb_build_array(jsonb_build_object('uye_id', pg_temp.k(p_uye), 'kg', p_kg, 'gerekce', p_g)) $$;
grant execute on function pg_temp.satir(text, numeric, text) to authenticated;

-- 1: toplama düzeni – henüz seçilmemiş; yalnız yönetici seçer; her çalışan okur
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ begin
  if public.koop_sut_toplama(pg_temp.k('a')) is not null then raise exception 'T1 başta seçili'; end if;
  if pg_temp.hata(format('select public.koop_sut_toplama_kaydet(%L, ''sabah_aksam'')', pg_temp.k('a'))) not like '42501%' then raise exception 'T1 çalışan seçti'; end if;
  if pg_temp.hata(format('select public.koop_sut_toplama(%L)', pg_temp.k('b'))) not like '42501%' then raise exception 'T1 başka kooperatif'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ begin
  if pg_temp.hata(format('select public.koop_sut_toplama_kaydet(%L, ''haftalik'')', pg_temp.k('a'))) not like '22023%' then raise exception 'T1 geçersiz düzen'; end if;
  perform public.koop_sut_toplama_kaydet(pg_temp.k('a'), 'iki_gunde');
  perform public.koop_sut_toplama_kaydet(pg_temp.k('a'), 'sabah_aksam');
end $$;
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ begin
  if public.koop_sut_toplama(pg_temp.k('a')) <> 'sabah_aksam' then raise exception 'T1 okunan düzen'; end if;
  insert into _sonuc values (1, 'Toplama düzenini (günde bir / sabah ve akşam / iki günde bir) yalnız yönetici seçer; çalışanlar okur; başka kooperatif okuyamaz', 'geçti');
end $$;

-- 2: toplayıcı sabah ve akşamı ayrı girer; günün toplamı kendiliğinden yazılır; kurallar günlük kayıttaki gibi
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ declare a uuid := pg_temp.k('a'); g public.kooperatif_sut_gecmis; begin
  perform public.koop_sut_vardiya_kaydet(a, public._tr_bugun(), 'sabah', pg_temp.satir('u1', 80) || pg_temp.satir('u2', 50.25));
  if pg_temp.sagim('u1', 'sabah') <> 80 or pg_temp.gun('u1') <> 80 or pg_temp.gun('u2') <> 50.3 then raise exception 'T2 sabah: % %', pg_temp.gun('u1'), pg_temp.gun('u2'); end if;
  perform public.koop_sut_vardiya_kaydet(a, public._tr_bugun(), 'aksam', pg_temp.satir('u1', 70));
  if pg_temp.gun('u1') <> 150 or pg_temp.sagim('u1', 'aksam') <> 70 then raise exception 'T2 akşam toplamı %', pg_temp.gun('u1'); end if;
  g := pg_temp.son_gecmis('u1');
  if g.islem <> 'ekle' or g.eski_kg <> 80 or g.yeni_kg <> 150 or g.gerekce <> 'Akşam sütü eklendi' then raise exception 'T2 geçmiş: %', g; end if;
  if pg_temp.hata(format('select public.koop_sut_vardiya_kaydet(%L, %L, ''sabah'', %L)', a, public._tr_bugun(), pg_temp.satir('u1', 90))) not like '42501%yönetici%' then raise exception 'T2 toplayıcı kayıtlı sağımı değiştirdi'; end if;
  if pg_temp.hata(format('select public.koop_sut_vardiya_kaydet(%L, %L, ''sabah'', %L)', a, public._tr_bugun(), pg_temp.satir('u3', 10))) not like '42501%atanmamış%' then raise exception 'T2 atanmayan üye'; end if;
  if pg_temp.hata(format('select public.koop_sut_vardiya_kaydet(%L, %L, ''sabah'', %L)', a, public._tr_bugun() - 3, pg_temp.satir('u2', 10))) not like '42501%' then raise exception 'T2 eski gün'; end if;
  if pg_temp.hata(format('select public.koop_sut_vardiya_kaydet(%L, %L, ''sabah'', %L)', a, public._tr_bugun() + 1, pg_temp.satir('u2', 10))) not like '22023%' then raise exception 'T2 ileri gün'; end if;
  if pg_temp.hata(format('select public.koop_sut_vardiya_kaydet(%L, %L, ''ogle'', %L)', a, public._tr_bugun(), pg_temp.satir('u2', 10))) not like '22023%' then raise exception 'T2 geçersiz sağım'; end if;
  perform public.koop_sut_vardiya_kaydet(a, public._tr_bugun(), 'sabah', pg_temp.satir('u1', 80));  -- aynı değer: değişiklik yok
  insert into _sonuc values (2, 'Toplayıcı sabah ve akşamı ayrı girer, günün toplamı yazılır (geçmişte "Akşam sütü eklendi"); kayıtlı sağımı, atanmayan üyeyi, eski/ileri günü değiştiremez', 'geçti');
end $$;

-- 3: yönetici kayıtlı sağımı düzeltir: bağlı üyede gerekçe şart; günün toplamı ve çiftçinin karnesi güncellenir
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ declare a uuid := pg_temp.k('a'); g public.kooperatif_sut_gecmis; begin
  if pg_temp.karne('fd000000-0000-0000-0000-000000000001') <> 150 then raise exception 'T3 karne önce %', pg_temp.karne('fd000000-0000-0000-0000-000000000001'); end if;
  if pg_temp.hata(format('select public.koop_sut_vardiya_kaydet(%L, %L, ''sabah'', %L)', a, public._tr_bugun(), pg_temp.satir('u1', 85))) not like '22023%gerekçe%' then raise exception 'T3 gerekçesiz düzeltme'; end if;
  perform public.koop_sut_vardiya_kaydet(a, public._tr_bugun(), 'sabah', pg_temp.satir('u1', 85, 'Tartı hatası'));
  g := pg_temp.son_gecmis('u1');
  if pg_temp.gun('u1') <> 155 or g.gerekce <> 'Sabah sütü: Tartı hatası' then raise exception 'T3 düzeltme: % %', pg_temp.gun('u1'), g; end if;
  if pg_temp.karne('fd000000-0000-0000-0000-000000000001') <> 155 then raise exception 'T3 karne sonra %', pg_temp.karne('fd000000-0000-0000-0000-000000000001'); end if;
  perform public.koop_sut_vardiya_kaydet(a, public._tr_bugun(), 'sabah', pg_temp.satir('u2', 55));  -- bağlı olmayan üye: gerekçesiz
  if pg_temp.gun('u2') <> 55 then raise exception 'T3 bağlı olmayan üye'; end if;
  insert into _sonuc values (3, 'Yönetici kayıtlı sağımı düzeltir (bağlı üyede gerekçe şart, geçmişte "Sabah sütü: …"); günün toplamı ve çiftçinin karnesi güncellenir', 'geçti');
end $$;

-- 4: günlük ve sağım kaydı karışmaz
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ declare a uuid := pg_temp.k('a'); begin
  if pg_temp.hata(format('select public.koop_sut_kaydet(%L, %L, %L)', a, public._tr_bugun(), pg_temp.satir('u1', 200, 'Tartı hatası'))) not like '22023%sabah ve akşam%' then raise exception 'T4 günlük kayıt sağımlı günü değiştirdi'; end if;
  if pg_temp.hata(format('select public.koop_sut_kaydet(%L, %L, %L)', a, public._tr_bugun(), pg_temp.satir('u1', null, 'Tartı hatası'))) not like '22023%' then raise exception 'T4 günlük kayıt sağımlı günü sildi'; end if;
  perform public.koop_sut_kaydet(a, public._tr_bugun(), pg_temp.satir('u1', 155));  -- aynı toplam: sorun yok
  perform public.koop_sut_kaydet(a, public._tr_bugun() - 1, pg_temp.satir('u2', 100));
  if pg_temp.hata(format('select public.koop_sut_vardiya_kaydet(%L, %L, ''sabah'', %L)', a, public._tr_bugun() - 1, pg_temp.satir('u2', 60))) not like '22023%günlük toplam%' then raise exception 'T4 günlük günün üstüne sağım'; end if;
  if pg_temp.gun('u2', public._tr_bugun() - 1) <> 100 then raise exception 'T4 günlük kayıt bozuldu'; end if;
  insert into _sonuc values (4, 'Sabah/akşam girilmiş günün toplamı günlük kayıttan değişmez; günlük toplam girilmiş güne sabah/akşam eklenmez', 'geçti');
end $$;

-- 5: sağımı silmek: toplam düşer, ikisi de silinince günün kaydı silinir; sağım eklemek açık itirazı kapatmaz
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd04');
do $$ begin perform public.ciftci_itiraz_et('fd000000-0000-0000-0000-000000000001', pg_temp.k('u1'), public._tr_bugun(), 'miktar', 'Akşam sütü eksik'); end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ declare a uuid := pg_temp.k('a'); begin
  perform public.koop_sut_vardiya_kaydet(a, public._tr_bugun(), 'aksam', pg_temp.satir('u1', null, 'Yanlış üyeye yazıldı'));
  if pg_temp.gun('u1') <> 85 or pg_temp.sagim('u1', 'aksam') is not null then raise exception 'T5 akşam silme: %', pg_temp.gun('u1'); end if;
  if (select durum from public.kooperatif_itirazlar where uye_id = pg_temp.k('u1') and tarih = public._tr_bugun()) <> 'duzeltildi' then raise exception 'T5 düzeltme itirazı kapatmadı'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd04');
do $$ begin perform public.ciftci_itiraz_et('fd000000-0000-0000-0000-000000000001', pg_temp.k('u1'), public._tr_bugun(), 'miktar', 'Yine eksik'); end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
do $$ declare a uuid := pg_temp.k('a'); begin
  perform public.koop_sut_vardiya_kaydet(a, public._tr_bugun(), 'aksam', pg_temp.satir('u1', 72));
  if pg_temp.gun('u1') <> 157 then raise exception 'T5 akşam yeniden'; end if;
  if (select count(*) from public.kooperatif_itirazlar where uye_id = pg_temp.k('u1') and tarih = public._tr_bugun() and durum = 'acik') <> 1 then raise exception 'T5 sağım eklemek itirazı kapattı'; end if;
  perform public.koop_sut_vardiya_kaydet(a, public._tr_bugun(), 'aksam', pg_temp.satir('u1', 0, 'Tartı hatası'));
  perform public.koop_sut_vardiya_kaydet(a, public._tr_bugun(), 'sabah', pg_temp.satir('u1', null, 'Tartı hatası'));
  if pg_temp.gun('u1') is not null or pg_temp.karne('fd000000-0000-0000-0000-000000000001') <> 0 then raise exception 'T5 gün silinmedi: % %', pg_temp.gun('u1'), pg_temp.karne('fd000000-0000-0000-0000-000000000001'); end if;
  insert into _sonuc values (5, 'Sağım silinince toplam düşer, ikisi de silinince günün kaydı ve karne satırı silinir; düzeltme itirazı kapatır, yeni sağım eklemek kapatmaz', 'geçti');
end $$;

-- 6: sağım kayıtlarını yalnız yetkili görür (toplayıcı yalnız kendi üyelerini)
select pg_temp.olarak(pg_temp.k('veli_u'));
do $$ begin
  if exists (select 1 from public.kooperatif_sut_sagim) then raise exception 'T6 atanmayan toplayıcı gördü'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd03');
do $$ begin
  if exists (select 1 from public.kooperatif_sut_sagim) then raise exception 'T6 başka kooperatif gördü'; end if;
end $$;
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ begin
  if not exists (select 1 from public.kooperatif_sut_sagim where uye_id = pg_temp.k('u2')) then raise exception 'T6 toplayıcı kendi üyesini görmedi'; end if;
  insert into _sonuc values (6, 'Sabah/akşam kayıtlarını yönetici ve üyenin toplayıcısı görür; başka toplayıcı ve kooperatif göremez', 'geçti');
end $$;

-- T7: sabah bitirilen sefer akşam yeniden başlatılınca başlama saati yenilenir; bitmemiş sefere "başla" saati değiştirmez
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
insert into _k select 'rota', public.koop_rota_kaydet(pg_temp.k('a'), null, 'Yeşilova', pg_temp.k('ali'), 'gun', 'her_gun', null, null);
select pg_temp.olarak(pg_temp.k('ali_u'));
select public.koop_sefer(pg_temp.k('a'), pg_temp.k('rota'), true);
create or replace function pg_temp.sefer() returns public.kooperatif_sefer language sql security definer as $$ select * from public.kooperatif_sefer where rota_id = pg_temp.k('rota') $$;
grant execute on function pg_temp.sefer() to authenticated;
do $$ declare b0 timestamptz;
begin
  -- sabah seferini geriye al (aynı işlemde now() sabit olduğundan)
  perform set_config('role', 'postgres', true);
  update public.kooperatif_sefer set basla = now() - interval '10 hours' where rota_id = pg_temp.k('rota');
  perform set_config('role', 'authenticated', true);
  b0 := (pg_temp.sefer()).basla;
  perform public.koop_sefer(pg_temp.k('a'), pg_temp.k('rota'), true);
  if (pg_temp.sefer()).basla <> b0 then raise exception 'T7 bitmemiş seferin saati değişti'; end if;
  perform public.koop_sefer(pg_temp.k('a'), pg_temp.k('rota'), false);
  if (pg_temp.sefer()).bitis is null then raise exception 'T7 bitmedi'; end if;
  perform public.koop_sefer(pg_temp.k('a'), pg_temp.k('rota'), true);
  if (pg_temp.sefer()).bitis is not null or (pg_temp.sefer()).basla <> now() then raise exception 'T7 akşam başlangıcı yenilenmedi: %', (pg_temp.sefer()).basla; end if;
  insert into _sonuc values (7, 'Sabah bitirilen rota akşam yeniden başlatılınca başlama saati yenilenir', 'geçti');
end $$;

-- T8: "süt yok" işareti – toplayıcı yalnız kendi üyesini, sütü girilmemiş sağımı işaretler; kaldırabilir; başkası göremez
select pg_temp.olarak(pg_temp.k('ali_u'));
do $$ declare a uuid := pg_temp.k('a');
begin
  perform public.koop_sut_yok(a, pg_temp.k('u2'), public._tr_bugun(), 'aksam', true);
  perform public.koop_sut_yok(a, pg_temp.k('u2'), public._tr_bugun(), 'aksam', true); -- ikinci kez: hata yok
  if (select count(*) from public.kooperatif_sut_yok where uye_id = pg_temp.k('u2')) <> 1 then raise exception 'T8 işaret yazılmadı'; end if;
  if pg_temp.hata(format('select public.koop_sut_yok(%L, %L, %L, ''sabah'', true)', a, pg_temp.k('u3'), public._tr_bugun())) not like '42501%atanmamış%' then raise exception 'T8 atanmayan üye'; end if;
  if pg_temp.hata(format('select public.koop_sut_yok(%L, %L, %L, ''sabah'', true)', a, pg_temp.k('u2'), public._tr_bugun() + 1)) not like '22023%' then raise exception 'T8 ileri gün'; end if;
  if pg_temp.hata(format('select public.koop_sut_yok(%L, %L, %L, ''sabah'', true)', a, pg_temp.k('u2'), public._tr_bugun() - 3)) not like '42501%' then raise exception 'T8 eski gün'; end if;
  if pg_temp.hata(format('select public.koop_sut_yok(%L, %L, %L, ''ogle'', true)', a, pg_temp.k('u2'), public._tr_bugun())) not like '22023%' then raise exception 'T8 geçersiz sağım'; end if;
  if pg_temp.sagim('u2', 'sabah') is not null and pg_temp.hata(format('select public.koop_sut_yok(%L, %L, %L, ''sabah'', true)', a, pg_temp.k('u2'), public._tr_bugun())) not like '22023%girilmiş%' then raise exception 'T8 girilmiş sağıma süt yok'; end if;
  perform public.koop_sut_yok(a, pg_temp.k('u2'), public._tr_bugun(), 'aksam', false);
  if exists (select 1 from public.kooperatif_sut_yok where uye_id = pg_temp.k('u2')) then raise exception 'T8 kaldırılmadı'; end if;
  if pg_temp.hata(format('select public.koop_sut_yok(%L, %L, %L, ''gun'', true)', a, pg_temp.k('u2'), public._tr_bugun())) not like '22023%girilmiş%' then raise exception 'T8 girilmiş güne süt yok'; end if;
  perform public.koop_sut_yok(a, pg_temp.k('u2'), public._tr_bugun() - 2, 'gun', true);
end $$;
select pg_temp.olarak(pg_temp.k('veli_u'));
do $$ begin
  if exists (select 1 from public.kooperatif_sut_yok) then raise exception 'T8 başka toplayıcı gördü'; end if;
  if pg_temp.hata(format('select public.koop_sut_yok(%L, %L, %L, ''gun'', false)', pg_temp.k('a'), pg_temp.k('u2'), public._tr_bugun() - 2)) not like '42501%' then raise exception 'T8 başka toplayıcı kaldırdı'; end if;
  insert into _sonuc values (8, '"Süt yok" işaretini yalnız üyenin toplayıcısı ve yönetici koyar/kaldırır; ileri, eski ve girilmiş sağım işaretlenmez', 'geçti');
end $$;

-- T9: çiftçi kooperatifin sabah/akşam ölçümlerini görür; başka çiftlik göremez
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd02');
select public.koop_sut_vardiya_kaydet(pg_temp.k('a'), public._tr_bugun(), 'sabah', pg_temp.satir('u1', 40));
select pg_temp.olarak('00000000-0000-0000-0000-00000000fd04');
do $$ begin
  if not exists (select 1 from public.ciftci_kooperatif_sagim('fd000000-0000-0000-0000-000000000001', public._tr_bugun() - 1) where vardiya = 'sabah' and kg = 40) then raise exception 'T9 çiftçi sabahı görmedi'; end if;
  if pg_temp.hata(format('select * from public.ciftci_kooperatif_sagim(%L, %L)', 'fd000000-0000-0000-0000-000000000002', public._tr_bugun())) not like '42501%' then raise exception 'T9 başka çiftlik'; end if;
  insert into _sonuc values (9, 'Çiftçi kooperatifin sabah/akşam ölçümlerini görür; başka çiftliğinkini göremez', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
