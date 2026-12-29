-- Agrovia 95. veritabanı dosyası (20270307000001_asistan_aylik_hak.sql, aylık soru hakkı) testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon, service_role;
delete from public.ai_servis_cagri; delete from public.ai_kullanim;
insert into auth.users (id, email, email_confirmed_at) values ('00000000-0000-0000-0000-00000000d101', 'aia-sahip@agrovia.test', now()), ('00000000-0000-0000-0000-00000000d102', 'aia-koop@agrovia.test', now());
insert into public.farms (id, ad) values ('d1000000-0000-0000-0000-000000000001', 'AIA Çiftlik'), ('d1000000-0000-0000-0000-000000000002', 'AIA Öteki');
insert into public.farm_members (farm_id, user_id, rol, aktif) values ('d1000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000d101', 'sahip', true), ('d1000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-00000000d101', 'sahip', true)
  on conflict do nothing;
insert into public.kooperatifler (id, ad) values ('d2000000-0000-0000-0000-000000000001', 'AIA Koop');
insert into public.kooperatif_uyeleri (id, kooperatif_id, uye_no, ad) values ('d3000000-0000-0000-0000-000000000001', 'd2000000-0000-0000-0000-000000000001', '1', 'Üye');
update public.platform_ayarlari set deger = 'hayir' where anahtar = 'beta';
update public.ai_ayar set durum = 'acik', saglayici = 'taklit', kisi_sinir = 50, isletme_sinir = 200, genel_sinir = 1000;

create or replace function pg_temp.paket(p text) returns void language sql as $$
  insert into public.subscriptions (farm_id, plan_kod, durum, bitis) values ('d1000000-0000-0000-0000-000000000001', p, case p when 'deneme' then 'deneme' else 'aktif' end, now() + interval '30 days')
  on conflict (farm_id) do update set plan_kod = excluded.plan_kod, durum = excluded.durum, bitis = excluded.bitis $$;
create or replace function pg_temp.hak() returns int language sql as $$ select hak from public._ai_aylik('d1000000-0000-0000-0000-000000000001', null) $$;
create or replace function pg_temp.basla(p uuid default 'd1000000-0000-0000-0000-000000000001') returns jsonb language sql as $$
  select public.ai_sunucu_baslat('{"sub":"00000000-0000-0000-0000-00000000d101","role":"authenticated"}', p) $$;
-- Günlük ve dakikalık sınıra takılmasın diye başka kişinin, ayın ilk anında sorulmuş soruları
create or replace function pg_temp.doldur(n int, p_sonuc text default 'tamam', p_zaman timestamptz default public._ai_ay_basi()) returns void language sql as $$
  insert into public.ai_kullanim (user_id, farm_id, sonuc, zaman) select '00000000-0000-0000-0000-00000000d102', 'd1000000-0000-0000-0000-000000000001', p_sonuc, p_zaman from generate_series(1, n) $$;

-- 1: her pakette Paketler sayfasındaki hak; deneme, kurucu ve kurumsalda aylık sınır yok
do $$ declare r record; begin
  for r in select * from (values ('ucretsiz', 20), ('kucuk', 100), ('orta', 300), ('buyuk', 600), ('kurumsal', null), ('deneme', null), ('kurucu', null)) x(kod, n) loop
    perform pg_temp.paket(r.kod);
    if pg_temp.hak() is distinct from r.n then raise exception 'T1 % %', r.kod, pg_temp.hak(); end if; end loop;
  update public.platform_ayarlari set deger = 'evet' where anahtar = 'beta'; perform pg_temp.paket('deneme');
  if pg_temp.hak() is not null then raise exception 'T1 beta'; end if;
  update public.platform_ayarlari set deger = 'hayir' where anahtar = 'beta';
  perform pg_temp.paket('orta'); update public.subscriptions set bitis = now() - interval '30 days' where farm_id = 'd1000000-0000-0000-0000-000000000001';
  if pg_temp.hak() is distinct from 20 then raise exception 'T1 süresi biten küçük işletme %', pg_temp.hak(); end if;
  insert into _sonuc values (1, 'Aylık hak paketten gelir (20, 100, 300, 600); beta, deneme, kurucu ve kurumsalda aylık sınır yoktur; süresi bitip Ücretsize düşen işletme 20 alır', 'geçti'); end $$;

-- 2: yalnız bu ayki, haktan düşen ve bu işletmenin soruları sayılır
do $$ declare n int; begin
  perform pg_temp.paket('ucretsiz');
  perform pg_temp.doldur(5, 'tamam', public._ai_ay_basi() - interval '1 second'), pg_temp.doldur(5, 'hata'), pg_temp.doldur(5, 'bulunamadi'), pg_temp.doldur(5, 'hazir'), pg_temp.doldur(17), pg_temp.doldur(1, 'iptal');
  insert into public.ai_kullanim (user_id, farm_id, sonuc, zaman) values ('00000000-0000-0000-0000-00000000d102', 'd1000000-0000-0000-0000-000000000002', 'tamam', public._ai_ay_basi());
  select soru into n from public._ai_aylik('d1000000-0000-0000-0000-000000000001', null);
  if n <> 18 then raise exception 'T2 %', n; end if;
  if (public._ai_ay_basi() at time zone 'Europe/Istanbul')::text not like '%-01 00:00:00' then raise exception 'T2 ay başı'; end if;
  insert into _sonuc values (2, 'Geçen ayın, öteki işletmenin ve haktan düşmeyen sorular sayılmaz; ay Türkiye saatiyle başlar', 'geçti'); end $$;

-- 3: son iki hak: sayı iner, dolunca kota_ay döner, hata olursa hak geri gelir
do $$ declare j jsonb; q uuid; q2 uuid; begin
  j := pg_temp.basla(); q := (j ->> 'id')::uuid; if not (j ->> 'izin')::boolean or (j ->> 'kalan')::int <> 1 then raise exception 'T3 ilk %', j; end if;
  j := public.ai_sunucu_bitir(q, 'tamam'); if (j ->> 'kalan')::int <> 1 or (j ->> 'ay_kalan')::int <> 1 or (j ->> 'ay_hak')::int <> 20 or j ->> 'dolu' is not null then raise exception 'T3 bitir %', j; end if;
  j := pg_temp.basla(); q2 := (j ->> 'id')::uuid; if not (j ->> 'izin')::boolean or (j ->> 'kalan')::int <> 0 then raise exception 'T3 son %', j; end if;
  j := pg_temp.basla(); if (j ->> 'izin')::boolean or j ->> 'sebep' <> 'kota_ay' or (j ->> 'kalan')::int <> 0 then raise exception 'T3 dolu %', j; end if;
  j := public.ai_sunucu_bitir(q2, 'hata'); if (j ->> 'ay_kalan')::int <> 1 or j ->> 'dolu' is not null then raise exception 'T3 geri %', j; end if;
  perform pg_temp.doldur(1); j := pg_temp.basla(); if j ->> 'sebep' <> 'kota_ay' then raise exception 'T3 yeniden %', j; end if;
  if (pg_temp.basla('d1000000-0000-0000-0000-000000000002') ->> 'sebep') is not distinct from 'kota_ay' then raise exception 'T3 öteki işletme etkilendi'; end if;
  insert into _sonuc values (3, 'Aylık hak bitince soru başlamaz (kota_ay); hatalı soruda hak geri gelir; öteki işletme etkilenmez', 'geçti'); end $$;

-- 4: paket yükselince hemen açılır; ekrandaki bilgi; aylık sınırı olmayan pakette sayı boş gelir ve günlük sınır sürer
update public.ai_kullanim set zaman = zaman - interval '2 minutes' where user_id = '00000000-0000-0000-0000-00000000d101';
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000d101","role":"authenticated"}', true), set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000d101', true);
do $$ declare j jsonb; f uuid := 'd1000000-0000-0000-0000-000000000001'; begin
  j := public.ai_durum(f); if j ->> 'sebep' <> 'kota_ay' or (j ->> 'ay_kalan')::int <> 0 or (j ->> 'ay_hak')::int <> 20 or not (j ->> 'gorunur')::boolean then raise exception 'T4 dolu %', j; end if;
  perform pg_temp.paket('kucuk'); j := public.ai_durum(f); if j ->> 'sebep' is not null or (j ->> 'ay_kalan')::int <> 80 then raise exception 'T4 yükselen %', j; end if;
  perform pg_temp.paket('kurumsal'); j := public.ai_durum(f); if j ->> 'sebep' is not null or j ->> 'ay_hak' is not null or j ->> 'ay_kalan' is not null or (j ->> 'kalan')::int <= 0 then raise exception 'T4 sınırsız %', j; end if;
  update public.ai_ayar set durum = 'kapali'; j := public.ai_durum(f); if j ->> 'ay_hak' is not null or (j ->> 'gorunur')::boolean then raise exception 'T4 kapalı %', j; end if;
  update public.ai_ayar set durum = 'acik';
  insert into _sonuc values (4, 'Paket yükselince kalan hak hemen artar; aylık sınırı olmayan pakette yalnız günlük sınır uygulanır; kapalıyken sayı verilmez', 'geçti'); end $$;

-- 5: kooperatif: denemede sınır yok; abone olunca toplanan süte göre 300 / 1000; daha büyüğü teklif
do $$ declare k uuid := 'd2000000-0000-0000-0000-000000000001'; h int; r record; begin
  select hak into h from public._ai_aylik(null, k); if h is not null then raise exception 'T5 deneme %', h; end if;
  insert into public.kooperatif_abonelik (kooperatif_id, durum, bitis) values (k, 'aktif', now() + interval '30 days') on conflict (kooperatif_id) do update set durum = 'aktif', bitis = excluded.bitis;
  for r in select * from (values (900, 300), (9000, 1000), (20000, null)) x(kg, n) loop
    delete from public.kooperatif_sut where kooperatif_id = k;
    insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (k, 'd3000000-0000-0000-0000-000000000001', public._tr_bugun() - 1, r.kg);
    select hak into h from public._ai_aylik(null, k); if h is distinct from r.n then raise exception 'T5 % %', r.kg, h; end if; end loop;
  insert into _sonuc values (5, 'Kooperatifte deneme sınırsız, abonelikte günlük süte göre 300 veya 1.000 soru', 'geçti'); end $$;

-- 6: iç işlevler istemciye kapalı; hak sayısını kullanıcı değiştiremez
set local role authenticated;
do $$ begin
  begin perform public._ai_aylik('d1000000-0000-0000-0000-000000000001', null); raise exception 'T6 iç işlev'; exception when insufficient_privilege then null; end;
  begin perform public._ai_denetle('d1000000-0000-0000-0000-000000000001'); raise exception 'T6 denetle'; exception when insufficient_privilege then null; end;
  begin update public.plans set ai_aylik = 9999; raise exception 'T6 paket'; exception when insufficient_privilege then null; end;
  begin perform public.ai_sunucu_bitir(gen_random_uuid(), 'hata'); raise exception 'T6 bitir'; exception when insufficient_privilege then null; end;
  if not (public.ai_durum('d1000000-0000-0000-0000-000000000001') ? 'ay_kalan') then raise exception 'T6 durum'; end if;
  insert into _sonuc values (6, 'Kullanıcı sayaç işlevlerini çağıramaz, paketteki hakkı değiştiremez; kendi durumunu görür', 'geçti'); end $$;
reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
