-- Agrovia fotoğraf deposu izinleri (Sürüm 4.96): hayvan, görev, profil ve yem teslim fotoğrafları her rolle denenir.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur. YALNIZ YEREL TEST VERİTABANINDA.
begin;
create temp table _sonuc (no int, test text, sonuc text);
insert into auth.users (id, email, email_confirmed_at) select ('00000000-0000-0000-0000-0000000f000' || i)::uuid, 'foto' || i || '@agrovia.test', now() from generate_series(1, 8) i;
-- 1 sahip A, 2 personel A, 3 çıkarılmış personel A, 4 sahip B, 5 kooperatif yöneticisi, 6 görevli çalışan, 7 görevli olmayan çalışan, 8 başka kooperatifin yöneticisi
insert into public.farms (id, ad) values ('f0000000-0000-0000-0000-00000000000a', 'Çiftlik A'), ('f0000000-0000-0000-0000-00000000000b', 'Çiftlik B');
insert into public.farm_members (farm_id, user_id, rol, aktif) values
  ('f0000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000f0001', 'sahip', true),
  ('f0000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000f0002', 'personel', true),
  ('f0000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000f0003', 'personel', false),
  ('f0000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000f0004', 'sahip', true);
insert into public.kooperatifler (id, ad) values ('f1000000-0000-0000-0000-000000000001', 'Koop 1'), ('f1000000-0000-0000-0000-000000000002', 'Koop 2');
insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, rol) values
  ('f1000000-0000-0000-0000-000000000001', 'foto5@agrovia.test', 'yonetici'), ('f1000000-0000-0000-0000-000000000002', 'foto8@agrovia.test', 'yonetici');
insert into public.kooperatif_yetkilileri (id, kooperatif_id, eposta, rol) values
  ('f2000000-0000-0000-0000-000000000006', 'f1000000-0000-0000-0000-000000000001', 'foto6@agrovia.test', 'personel'),
  ('f2000000-0000-0000-0000-000000000007', 'f1000000-0000-0000-0000-000000000001', 'foto7@agrovia.test', 'personel');
set local session_replication_role = replica;  -- yalnız hazırlık: üyelik bağlama ve satış adımları atlanır
insert into public.kooperatif_uyeleri (id, kooperatif_id, uye_no, ad, farm_id) values ('f3000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', '1', 'Üye A', 'f0000000-0000-0000-0000-00000000000a');
insert into public.kooperatif_yem_satis (id, kooperatif_id, uye_id, yem_id, yem_ad, birim, tarih, miktar, birim_fiyat, odeme, durum, teslim_calisan_id) values
  ('f4000000-0000-0000-0000-000000000001', 'f1000000-0000-0000-0000-000000000001', 'f3000000-0000-0000-0000-000000000001', gen_random_uuid(), 'Süt yemi', 'torba', current_date, 1, 1, 'cari', 'bekliyor', 'f2000000-0000-0000-0000-000000000006');
set local session_replication_role = origin;

create temp table _alan (alan text, klasor text, okur text, ekler text, tasir text);  -- izinli kullanıcı numaraları
insert into _alan values
  ('hayvan-foto', 'f0000000-0000-0000-0000-00000000000a/h1', '12', '12', '12'),
  ('gorev-foto', 'f0000000-0000-0000-0000-00000000000a/g1', '12', '12', ''),
  ('profil-foto', '00000000-0000-0000-0000-0000000f0001', '12', '1', '1'),
  ('profil-foto', '00000000-0000-0000-0000-0000000f0002', '12', '2', '2'),
  ('koop-teslim-foto', 'f1000000-0000-0000-0000-000000000001/f4000000-0000-0000-0000-000000000001', '1256', '56', '');
insert into storage.objects (bucket_id, name) select alan, klasor || '/asil.jpg' from _alan;
grant select on _alan to authenticated, anon;

create function pg_temp.kisi(i int) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', case when i = 0 then '{"role":"anon"}' else json_build_object('sub', '00000000-0000-0000-0000-0000000f000' || i, 'role', 'authenticated', 'email', 'foto' || i || '@agrovia.test')::text end, true);
  perform set_config('request.jwt.claim.sub', case when i = 0 then '' else '00000000-0000-0000-0000-0000000f000' || i end, true);
  perform set_config('role', case when i = 0 then 'anon' else 'authenticated' end, true);
end $$;
-- Komutu dener, etkilenen satır sayısını verir ve geri alır; izin hatası 0 sayılır, başka hata testi durdurur
create function pg_temp.dene(p_sql text) returns int language plpgsql as $$
declare n int;
begin
  begin execute p_sql; get diagnostics n = row_count; raise exception using errcode = 'ZZ001', message = n::text;
  exception when sqlstate 'ZZ001' then return sqlerrm::int; when insufficient_privilege then return 0; end;
end $$;
grant execute on function pg_temp.kisi(int), pg_temp.dene(text) to authenticated, anon;

-- T1–T4: her kişi (0 = girişsiz) × her alan × oku / ekle / değiştir / sil
do $$
declare a record; i int; w text; n int := 0;
begin
  for a in select * from _alan loop for i in 0..8 loop
    perform pg_temp.kisi(i);
    w := format('where bucket_id = %L and name = %L', a.alan, a.klasor || '/asil.jpg');
    if pg_temp.dene('select 1 from storage.objects ' || w) <> (position(i::text in a.okur) > 0)::int then raise exception 'T1 okuma: % % kişi %', a.alan, a.klasor, i; end if;
    if pg_temp.dene(format('insert into storage.objects (bucket_id, name) values (%L, %L)', a.alan, a.klasor || '/yeni.jpg')) <> (position(i::text in a.ekler) > 0)::int then raise exception 'T2 ekleme: % % kişi %', a.alan, a.klasor, i; end if;
    if pg_temp.dene('update storage.objects set metadata = ''{}'' ' || w) <> (position(i::text in a.tasir) > 0)::int then raise exception 'T3 değiştirme: % % kişi %', a.alan, a.klasor, i; end if;
    if pg_temp.dene('delete from storage.objects ' || w) <> (position(i::text in a.ekler) > 0)::int then raise exception 'T4 silme: % % kişi %', a.alan, a.klasor, i; end if;
    n := n + 4; perform set_config('role', 'postgres', true);
  end loop; end loop;
  insert into _sonuc values (1, n || ' deneme: 5 klasör × 9 kişi × oku/ekle/değiştir/sil', 'GEÇTİ');
end $$;

-- T5: kendi fotoğrafını başkasının klasörüne veya başka alana taşıyamaz; listede yalnız izinli fotoğraflar görünür
do $$
declare n int;
begin
  perform pg_temp.kisi(1);
  if pg_temp.dene($q$update storage.objects set name = 'f0000000-0000-0000-0000-00000000000b/x.jpg' where bucket_id = 'hayvan-foto'$q$) <> 0 then raise exception 'T5 başka işletmeye taşındı'; end if;
  if pg_temp.dene($q$update storage.objects set bucket_id = 'koop-teslim-foto' where bucket_id = 'hayvan-foto'$q$) <> 0 then raise exception 'T5 başka alana taşındı'; end if;
  if pg_temp.dene($q$update storage.objects set name = '00000000-0000-0000-0000-0000000f0002/x.jpg' where bucket_id = 'profil-foto'$q$) <> 0 then raise exception 'T5 başka profile taşındı'; end if;
  perform pg_temp.kisi(4); select count(*) into n from storage.objects; if n <> 0 then raise exception 'T5 yabancı % fotoğraf gördü', n; end if;
  perform pg_temp.kisi(0); select count(*) into n from storage.objects; if n <> 0 then raise exception 'T5 girişsiz % fotoğraf gördü', n; end if;
  perform set_config('role', 'postgres', true);
  insert into _sonuc values (5, 'taşıma ve listeleme', 'GEÇTİ');
end $$;

-- T6: bozuk yollar hata vermeden reddedilir
do $$
declare y text; b text;
begin
  perform pg_temp.kisi(1);
  foreach b in array array['hayvan-foto', 'gorev-foto', 'profil-foto', 'koop-teslim-foto', 'olmayan-alan'] loop
    foreach y in array array['x.jpg', '', '/x.jpg', '../f0000000-0000-0000-0000-00000000000a/x.jpg', 'F0000000-0000-0000-0000-00000000000A/x.jpg ', 'f0000000/x.jpg', 'f1000000-0000-0000-0000-000000000001/------------------------------------/x.jpg'] loop
      if y like 'F0%' and b in ('hayvan-foto', 'gorev-foto') then continue; end if;  -- büyük harfli kendi işletme kimliği aynı işletmedir
      if pg_temp.dene(format('insert into storage.objects (bucket_id, name) values (%L, %L)', b, y)) <> 0 then raise exception 'T6 bozuk yol kabul edildi: % %', b, y; end if;
    end loop; end loop;
  perform set_config('role', 'postgres', true);
  insert into _sonuc values (6, 'bozuk yollar', 'GEÇTİ');
end $$;

-- T7: bütün alanlar herkese kapalı, boyut ve tür sınırlı
do $$ begin
  if (select count(*) from storage.buckets where not public and file_size_limit <= 5242880 and allowed_mime_types <@ array['image/jpeg', 'image/png', 'image/webp']) <> 4 or (select count(*) from storage.buckets) <> 4 then raise exception 'T7 alan ayarları'; end if;
  insert into _sonuc values (7, 'dört alan herkese kapalı', 'GEÇTİ');
end $$;
select * from _sonuc order by no;
rollback;
