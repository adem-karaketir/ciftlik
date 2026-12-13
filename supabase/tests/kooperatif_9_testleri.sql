-- Agrovia kooperatif fiyat kilidi (20270107000001_kooperatif_fiyat_kilidi.sql) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000fe01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fe02', 'mudur@koop-a.test', now()),
  ('00000000-0000-0000-0000-00000000fe04', 'sahip1@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000fe06', 'sahip2@agrovia.test', now());
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000fe01');
insert into public.farms (id, ad) values ('f9000000-0000-0000-0000-000000000001', 'Çiftlik 1'), ('f9000000-0000-0000-0000-000000000002', 'Çiftlik 2');
insert into public.farm_members (farm_id, user_id, rol) values
  ('f9000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000fe04', 'sahip'),
  ('f9000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000fe06', 'sahip');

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
create temp table _kod (uye text primary key, kod text);
grant all on _kod to authenticated;
-- RLS'siz okuyucu: çiftliğin o kalemdeki fiyat kaydı (tarih → fiyat, kaynak)
create or replace function pg_temp.fy(p_farm uuid, p_urun text, p_tarih date) returns text language sql security definer as $$
  select fiyat::text || '/' || kaynak::text from public.price_entries where farm_id = p_farm and urun = p_urun::public.fiyat_urunu and gecerlilik = p_tarih $$;
grant execute on function pg_temp.fy(uuid, text, date) to authenticated;
-- Bugün geçerli fiyat
create or replace function pg_temp.guncel(p_farm uuid, p_urun text) returns text language sql security definer as $$
  select fiyat::text || '/' || kaynak::text from public.price_entries where farm_id = p_farm and urun = p_urun::public.fiyat_urunu and gecerlilik <= public._tr_bugun()
  order by gecerlilik desc limit 1 $$;
grant execute on function pg_temp.guncel(uuid, text) to authenticated;
create or replace function pg_temp.sayi(p_farm uuid, p_urun text, p_kaynak text) returns int language sql security definer as $$
  select count(*)::int from public.price_entries where farm_id = p_farm and urun = p_urun::public.fiyat_urunu and kaynak::text = p_kaynak $$;
grant execute on function pg_temp.sayi(uuid, text, text) to authenticated;
create or replace function pg_temp.hata(p_sql text) returns text language plpgsql as $$
begin execute p_sql; return 'yok';
exception when others then return sqlstate || ': ' || sqlerrm; end $$;
grant execute on function pg_temp.hata(text) to authenticated, anon;
create or replace function pg_temp.ay(p int) returns date language sql as $$ select (date_trunc('month', public._tr_bugun()) + make_interval(months => p))::date $$;
grant execute on function pg_temp.ay(int) to authenticated;

select pg_temp.olarak('00000000-0000-0000-0000-00000000fe01');
insert into _k select 'a', public.platform_kooperatif_kaydet(null, 'A Kooperatifi', 'Konya', '', 'mudur@koop-a.test');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
do $$ begin perform public.kooperatif_bilgisi(); end $$;
insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) select pg_temp.k('a'), g::text, 'Üye ' || g from generate_series(1, 3) g;
insert into _k select 'u' || uye_no, id from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');
insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, urun, birim, torba_kg, fiyat) values (pg_temp.k('a'), 'Süt yemi 19', 'sut_yemi', 'torba', 50, 785);
insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, birim, fiyat) values (pg_temp.k('a'), 'Arpa ezmesi', 'kg', 11.5);
insert into _k select 'sy', id from public.kooperatif_yem_fiyatlari where ad = 'Süt yemi 19';
-- Geçen ayın süt fiyatı ve üyenin geçen ayki sütü (başlangıç ayı = geçen ay); iki ay önceki fiyat başlangıçtan önce
insert into public.kooperatif_fiyatlari (kooperatif_id, ay, fiyat) values (pg_temp.k('a'), pg_temp.ay(-1), 20), (pg_temp.k('a'), pg_temp.ay(-2), 19.5);
insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (pg_temp.k('a'), pg_temp.k('u1'), pg_temp.ay(-1) + 3, 100);
reset role;
insert into _kod select uye_no, davet_kodu from public.kooperatif_uyeleri where kooperatif_id = pg_temp.k('a');
update public.kooperatif_uyeleri set olusturma = pg_temp.ay(-1) + 5 where id = pg_temp.k('u1');

-- 1: bağlanmadan önce çiftçi fiyatlarını kendisi girer
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe04');
do $$ declare f uuid := 'f9000000-0000-0000-0000-000000000001'; begin
  insert into public.price_entries (farm_id, urun, fiyat, gecerlilik) values
    (f, 'sut', 18, pg_temp.ay(-3) + 9), (f, 'sut', 19, public._tr_bugun() - 2);
  insert into public.price_entries (farm_id, urun, torba_kg, fiyat, gecerlilik) values
    (f, 'sut_yemi', 50, 700, public._tr_bugun()), (f, 'besi_yemi', 50, 650, public._tr_bugun() - 3);
  if public.ciftci_fiyat_kilitleri(f) <> '{}' then raise exception 'T1 bağlı değilken kilit var'; end if;
  insert into _sonuc values (1, 'Kooperatife bağlı olmayan çiftlik süt ve yem fiyatını kendisi girer (kilit yok)', 'geçti');
end $$;

-- 2: bağlanınca kooperatifin fiyatları yazılır; sonraki çiftçi fiyatları kalkar, öncekiler kalır
do $$ declare f uuid := 'f9000000-0000-0000-0000-000000000001'; begin
  perform public.kooperatif_baglan((select kod from _kod where uye = '1'));
  if pg_temp.fy(f, 'sut', pg_temp.ay(-1)) <> '20.00/kooperatif_duyurusu' then raise exception 'T2 geçen ayın süt fiyatı yazılmadı: %', pg_temp.fy(f, 'sut', pg_temp.ay(-1)); end if;
  if pg_temp.fy(f, 'sut', pg_temp.ay(-2)) is not null then raise exception 'T2 başlangıçtan önceki ay yazıldı'; end if;
  if pg_temp.fy(f, 'sut', public._tr_bugun() - 2) is not null and pg_temp.ay(-1) < public._tr_bugun() - 2 then raise exception 'T2 çiftçinin sonraki süt fiyatı kalmadı'; end if;
  if pg_temp.fy(f, 'sut', pg_temp.ay(-3) + 9) <> '18.00/elle' then raise exception 'T2 bağlanmadan önceki geçmiş silindi'; end if;
  if pg_temp.guncel(f, 'sut') <> '20.00/kooperatif_duyurusu' then raise exception 'T2 güncel süt fiyatı kooperatifinki değil: %', pg_temp.guncel(f, 'sut'); end if;
  if pg_temp.fy(f, 'sut_yemi', public._tr_bugun()) <> '785.00/kooperatif_duyurusu' then raise exception 'T2 aynı gün çiftçi fiyatının yerine geçmedi: %', pg_temp.fy(f, 'sut_yemi', public._tr_bugun()); end if;
  if pg_temp.guncel(f, 'besi_yemi') <> '650.00/elle' then raise exception 'T2 kooperatifin satmadığı yem değişti'; end if;
  if public.ciftci_fiyat_kilitleri(f) <> '{sut,sut_yemi}' then raise exception 'T2 kilitler yanlış: %', public.ciftci_fiyat_kilitleri(f); end if;
  insert into _sonuc values (2, 'Bağlanınca kooperatifin süt ay fiyatı (üyenin başlangıcından beri) ve yem torba fiyatı listeye yazılır; çiftçinin sonraki fiyatları kalkar, eski geçmişi kalır; satılmayan yem değişmez', 'geçti');
end $$;

-- 3: kilit – çiftçi kooperatifin kalemini giremez; yem alımındaki liste yazması sessizce atlanır; diğer kalemler serbest
do $$ declare f uuid := 'f9000000-0000-0000-0000-000000000001'; begin
  if pg_temp.hata(format('insert into public.price_entries (farm_id, urun, fiyat, gecerlilik) values (%L, ''sut'', 25, %L)', f, public._tr_bugun())) not like '%kooperatifiniz belirliyor%' then raise exception 'T3 süt fiyatı girildi'; end if;
  if pg_temp.hata(format('insert into public.price_entries (farm_id, urun, torba_kg, fiyat, gecerlilik) values (%L, ''sut_yemi'', 50, 600, %L) on conflict (farm_id, urun, gecerlilik) do update set fiyat = excluded.fiyat', f, public._tr_bugun())) not like '%kooperatifiniz belirliyor%' then raise exception 'T3 yem fiyatı değişti'; end if;
  if pg_temp.hata(format('update public.price_entries set fiyat = 1 where farm_id = %L and urun = ''sut''', f)) not like '%kooperatifiniz belirliyor%' then raise exception 'T3 süt kaydı güncellendi'; end if;
  if pg_temp.hata(format('insert into public.price_entries (farm_id, urun, torba_kg, fiyat, gecerlilik, kaynak) values (%L, ''sut_yemi'', 50, 600, %L, ''yem_alimi'') on conflict (farm_id, urun, gecerlilik) do update set fiyat = excluded.fiyat', f, public._tr_bugun())) <> 'yok' then raise exception 'T3 yem alımı hata verdi'; end if;
  if pg_temp.guncel(f, 'sut_yemi') <> '785.00/kooperatif_duyurusu' then raise exception 'T3 yem alımı fiyatı değiştirdi'; end if;
  insert into public.price_entries (farm_id, urun, torba_kg, fiyat, gecerlilik) values (f, 'besi_yemi', 50, 660, public._tr_bugun());
  insert into public.price_entries (farm_id, urun, fiyat, gecerlilik, kaynak) values (f, 'dana_bicak', 480, public._tr_bugun(), 'ukon');
  insert into _sonuc values (3, 'Kilit: çiftçi kooperatifin süt/yem fiyatını giremez, değiştiremez (açık hata); yem alımındaki liste yazması sessizce atlanır; diğer kalemler serbest', 'geçti');
end $$;

-- 4: kooperatif fiyatı değiştirince/silince çiftliğe yansır
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
do $$ begin
  update public.kooperatif_yem_fiyatlari set fiyat = 800 where id = pg_temp.k('sy');
  insert into public.kooperatif_fiyatlari (kooperatif_id, ay, fiyat) values (pg_temp.k('a'), pg_temp.ay(0), 21);
  update public.kooperatif_fiyatlari set fiyat = 21.5 where kooperatif_id = pg_temp.k('a') and ay = pg_temp.ay(0);
end $$;
reset role;
do $$ declare f uuid := 'f9000000-0000-0000-0000-000000000001'; begin
  if pg_temp.guncel(f, 'sut_yemi') <> '800.00/kooperatif_duyurusu' then raise exception 'T4 yem fiyatı yansımadı: %', pg_temp.guncel(f, 'sut_yemi'); end if;
  if pg_temp.fy(f, 'sut', pg_temp.ay(0)) <> '21.50/kooperatif_duyurusu' then raise exception 'T4 bu ayın süt fiyatı yansımadı: %', pg_temp.fy(f, 'sut', pg_temp.ay(0)); end if;
  if (select aciklama from public.price_entries where farm_id = f and urun = 'sut' and gecerlilik = pg_temp.ay(0)) not like 'A Kooperatifi – % süt fiyatı' then raise exception 'T4 açıklama yanlış'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
delete from public.kooperatif_fiyatlari where kooperatif_id = pg_temp.k('a') and ay = pg_temp.ay(0);
reset role;
do $$ declare f uuid := 'f9000000-0000-0000-0000-000000000001'; begin
  if pg_temp.fy(f, 'sut', pg_temp.ay(0)) is not null or pg_temp.guncel(f, 'sut') <> '20.00/kooperatif_duyurusu' then raise exception 'T4 silinen ay fiyatı kalktı mı: %', pg_temp.guncel(f, 'sut'); end if;
  if pg_temp.fy('f9000000-0000-0000-0000-000000000002', 'sut_yemi', public._tr_bugun()) is not null then raise exception 'T4 bağlı olmayan çiftliğe yazıldı'; end if;
  insert into _sonuc values (4, 'Kooperatif yem ve süt fiyatını değiştirince/silince bağlı çiftliğin listesine yansır; bağlı olmayan çiftliğe yazılmaz', 'geçti');
end $$;

-- 5: kooperatif yeni yem türü satınca kilitlenir, satışı bırakınca kilit kalkar
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
insert into public.kooperatif_yem_fiyatlari (kooperatif_id, ad, urun, birim, torba_kg, fiyat) values (pg_temp.k('a'), 'Besi yemi', 'besi_yemi', 'torba', 50, 690);
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe04');
do $$ declare f uuid := 'f9000000-0000-0000-0000-000000000001'; begin
  if pg_temp.guncel(f, 'besi_yemi') <> '690.00/kooperatif_duyurusu' then raise exception 'T5 besi yemi yazılmadı: %', pg_temp.guncel(f, 'besi_yemi'); end if;
  if public.ciftci_fiyat_kilitleri(f) <> '{sut,sut_yemi,besi_yemi}' then raise exception 'T5 kilitler: %', public.ciftci_fiyat_kilitleri(f); end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
update public.kooperatif_yem_fiyatlari set aktif = false where ad = 'Besi yemi';
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe04');
do $$ declare f uuid := 'f9000000-0000-0000-0000-000000000001'; begin
  if public.ciftci_fiyat_kilitleri(f) <> '{sut,sut_yemi}' then raise exception 'T5 satış bırakılınca kilit kalkmadı'; end if;
  insert into public.price_entries (farm_id, urun, torba_kg, fiyat, gecerlilik) values (f, 'besi_yemi', 50, 700, public._tr_bugun() + 1);
  insert into _sonuc values (5, 'Kooperatif yeni yem türü satınca listeye yazılır ve kilitlenir; satışı bırakınca çiftçi yine kendisi girer', 'geçti');
end $$;

-- 6: başka çiftlik kilit listesini okuyamaz; bağlı olmayan çiftlik serbest
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe06');
do $$ begin
  if pg_temp.hata('select public.ciftci_fiyat_kilitleri(''f9000000-0000-0000-0000-000000000001'')') not like '42501%' then raise exception 'T6 başka çiftliğin kilidi okundu'; end if;
  if public.ciftci_fiyat_kilitleri('f9000000-0000-0000-0000-000000000002') <> '{}' then raise exception 'T6 bağlı olmayan çiftlikte kilit'; end if;
  insert into public.price_entries (farm_id, urun, fiyat, gecerlilik) values ('f9000000-0000-0000-0000-000000000002', 'sut', 22, public._tr_bugun());
  insert into _sonuc values (6, 'Kilit listesini yalnız çiftliğin kendi üyeleri okur; bağlı olmayan çiftlik fiyatını girer', 'geçti');
end $$;

-- 7: üye pasife alınınca ve bağlantı kalkınca kilit kalkar; yeniden bağlanınca tekrar kayıt açılmaz
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
update public.kooperatif_uyeleri set aktif = false where id = pg_temp.k('u1');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe04');
do $$ begin
  if public.ciftci_fiyat_kilitleri('f9000000-0000-0000-0000-000000000001') <> '{}' then raise exception 'T7 pasif üyede kilit kaldı'; end if;
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe02');
update public.kooperatif_uyeleri set aktif = true where id = pg_temp.k('u1');
select pg_temp.olarak('00000000-0000-0000-0000-00000000fe04');
do $$ declare f uuid := 'f9000000-0000-0000-0000-000000000001'; n int; begin
  if public.ciftci_fiyat_kilitleri(f) <> '{sut,sut_yemi}' then raise exception 'T7 yeniden aktifte kilit yok'; end if;
  n := pg_temp.sayi(f, 'sut_yemi', 'kooperatif_duyurusu');
  perform public.kooperatif_ayril(pg_temp.k('u1'));
  if public.ciftci_fiyat_kilitleri(f) <> '{}' then raise exception 'T7 ayrılınca kilit kalmadı'; end if;
  if pg_temp.guncel(f, 'sut_yemi') <> '800.00/kooperatif_duyurusu' then raise exception 'T7 ayrılınca geçmiş silindi'; end if;
  insert into public.price_entries (farm_id, urun, fiyat, gecerlilik) values (f, 'sut', 23, public._tr_bugun() + 1);
  perform public.kooperatif_baglan((select kod from _kod where uye = '1'));
  if pg_temp.sayi(f, 'sut_yemi', 'kooperatif_duyurusu') <> n then raise exception 'T7 yeniden bağlanınca aynı fiyat tekrar yazıldı'; end if;
  if pg_temp.fy(f, 'sut', public._tr_bugun() + 1) is not null then raise exception 'T7 ayrıyken girilen ileri tarihli süt fiyatı kalktı mı'; end if;
  insert into _sonuc values (7, 'Üye pasife alınınca veya bağlantı kalkınca kilit kalkar, geçmiş kalır; yeniden bağlanınca aynı fiyat tekrar yazılmaz, kooperatif fiyatı yine geçerli olur', 'geçti');
end $$;

reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
