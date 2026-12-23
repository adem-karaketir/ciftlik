-- Agrovia 80. veritabanı dosyası (20270217000001_sutcu_davet_kodu.sql) testleri: süt toplayıcı davet kodu.
-- Tek işlem içinde çalışır ve sonunda geri alınır. Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;
insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000fa01', 'mudur@sd-a.test', now()), ('00000000-0000-0000-0000-00000000fa02', 'mudur@sd-b.test', now()),
  ('00000000-0000-0000-0000-00000000fa03', 'ikinci@sd-a.test', now()), ('00000000-0000-0000-0000-00000000fa04', 'ciftci@sd.test', now());
insert into public.kooperatifler (id, ad) values ('fa000000-0000-4000-8000-000000000001', 'Davet A Koop'), ('fa000000-0000-4000-8000-000000000002', 'Davet B Koop');
insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, rol, user_id) values
  ('fa000000-0000-4000-8000-000000000001', 'mudur@sd-a.test', 'yonetici', '00000000-0000-0000-0000-00000000fa01'),
  ('fa000000-0000-4000-8000-000000000002', 'mudur@sd-b.test', 'yonetici', '00000000-0000-0000-0000-00000000fa02'),
  ('fa000000-0000-4000-8000-000000000001', 'ikinci@sd-a.test', 'yonetici', '00000000-0000-0000-0000-00000000fa03');
create or replace function pg_temp.olarak(p uuid, p_e text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated', 'email', p_e, 'app_metadata', '{}'::json)::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true); perform set_config('role', 'authenticated', true);
end $$;
create or replace function pg_temp.girissiz(p_ip text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', '', true); perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.headers', json_build_object('cf-connecting-ip', p_ip)::text, true); perform set_config('role', 'anon', true);
end $$;
create or replace function pg_temp.hata(p_sql text) returns text language plpgsql as $$
begin execute p_sql; return 'yok'; exception when others then return sqlstate; end $$;
grant execute on all functions in schema pg_temp to authenticated, anon;
create temp table _d (ad text primary key, j jsonb); grant all on _d to authenticated, anon;

-- 1: kod biçimi, süresi, özet saklama; listede kod yok
select pg_temp.olarak('00000000-0000-0000-0000-00000000fa01', 'mudur@sd-a.test');
insert into _d select 'ali', public.koop_sutcu_davet_ver('fa000000-0000-4000-8000-000000000001', '  Ali   Sütçü ', '0532 111 22 33');
do $$ declare j jsonb; r record; begin
  select x.j into j from _d x where ad = 'ali';
  if j->>'kod' !~ '^[ACDEFGHJKMNPRTUVWXY34679]{4}-[ACDEFGHJKMNPRTUVWXY34679]{4}$' or j->>'ad' <> 'Ali Sütçü' then raise exception 'T1: %', j; end if;
  if (j->>'bitis')::timestamptz not between now() + interval '71 hours' and now() + interval '73 hours' then raise exception 'T1 süre'; end if;
  select * into r from public.koop_sutcu_davetleri('fa000000-0000-4000-8000-000000000001');
  if r.ad <> 'Ali Sütçü' or not r.gecerli or to_jsonb(r)::text like '%' || (j->>'kod') || '%' then raise exception 'T1 liste: %', r; end if;
end $$;
reset role;
do $$ begin
  if exists (select 1 from public.kooperatif_sutcu_davetleri d, _d x where to_jsonb(d)::text like '%' || (x.j->>'kod') || '%' or to_jsonb(d)::text like '%' || replace(x.j->>'kod', '-', '') || '%') then raise exception 'T1 kod düz saklanmış'; end if;
  insert into _sonuc values (1, 'Kod 8 karakter, 3 gün geçerli; yalnız özeti saklanır, listede görünmez', 'geçti');
end $$;

-- 2: yalnız kendi kooperatifinin yöneticisi kod verir, listeler, iptal eder; tablolar kapalı
do $$ declare k record; f text; begin
  for k in select * from (values ('00000000-0000-0000-0000-00000000fa02'::uuid, 'mudur@sd-b.test'), ('00000000-0000-0000-0000-00000000fa04', 'ciftci@sd.test')) x(id, e) loop
    perform pg_temp.olarak(k.id, k.e);
    foreach f in array array['select public.koop_sutcu_davet_ver(''fa000000-0000-4000-8000-000000000001'', ''Kötü Niyetli'', null)', 'select * from public.koop_sutcu_davetleri(''fa000000-0000-4000-8000-000000000001'')',
      format('select public.koop_sutcu_davet_iptal(''fa000000-0000-4000-8000-000000000001'', %L)', (select j->>'id' from _d where ad = 'ali')),
      'select * from public.kooperatif_sutcu_davetleri', 'select * from public.sutcu_kod_denemeleri',
      'select public._koop_calisan_olustur(''fa000000-0000-4000-8000-000000000001'', ''sizan'', ''Sızan'', null, ''yonetici'', ''gecici123'', false)', 'select public._sutcu_davet_bul(''x'')'] loop
      if pg_temp.hata(f) <> '42501' then raise exception 'T2 % : %', k.e, f; end if;
    end loop;
  end loop;
  -- B yöneticisi A'nın davetini kendi kooperatifi üzerinden yenileyemez, iptal edemez
  perform pg_temp.olarak('00000000-0000-0000-0000-00000000fa02', 'mudur@sd-b.test');
  if pg_temp.hata(format('select public.koop_sutcu_davet_ver(''fa000000-0000-4000-8000-000000000002'', null, null, %L)', (select j->>'id' from _d where ad = 'ali'))) <> 'P0001'
    or pg_temp.hata(format('select public.koop_sutcu_davet_iptal(''fa000000-0000-4000-8000-000000000002'', %L)', (select j->>'id' from _d where ad = 'ali'))) <> 'P0001' then raise exception 'T2 çapraz'; end if;
  perform pg_temp.girissiz('10.0.0.1');
  foreach f in array array['select public.koop_sutcu_davet_ver(''fa000000-0000-4000-8000-000000000001'', ''Kötü Niyetli'', null)', 'select * from public.koop_sutcu_davetleri(''fa000000-0000-4000-8000-000000000001'')', 'select * from public.kooperatif_sutcu_davetleri',
    'select public._koop_calisan_olustur(''fa000000-0000-4000-8000-000000000001'', ''sizan'', ''Sızan'', null, ''yonetici'', ''gecici123'', false)', 'select public._sutcu_yanlis_kod()', 'select public._sutcu_kod_iz(''x'')'] loop
    if pg_temp.hata(f) <> '42501' then raise exception 'T2 girişsiz: %', f; end if;
  end loop;
  insert into _sonuc values (2, 'Kod vermek, görmek ve iptal etmek yalnız o kooperatifin yöneticisine açık; tablolar ve iç işlevler kapalı', 'geçti');
end $$;

-- 3: sütçü koda bakar; zayıf şifre ve alınmış ad kodu harcamaz; hesap açılır; kod ikinci kez kullanılamaz
do $$ declare v text := (select j->>'kod' from _d where ad = 'ali'); r jsonb; begin
  perform pg_temp.girissiz('10.0.0.2');
  r := public.sutcu_davet_bak(lower(replace(v, '-', ' ')));
  if r->>'kooperatif' <> 'Davet A Koop' or r->>'ad' <> 'Ali Sütçü' then raise exception 'T3 bak: %', r; end if;
  if public.sutcu_davet_kullan(v, 'ali.sutcu', 'kisa1')->>'hata' not like 'Şifre en az%' then raise exception 'T3 şifre'; end if;
  if public.sutcu_davet_kullan(v, 'A!', 'uzunsifre1')->>'hata' not like 'Kullanıcı adı 3%' then raise exception 'T3 ad'; end if;
  r := public.sutcu_davet_kullan(v, 'Ali.Sutcu', 'kendisifrem7');
  if not (r->>'tamam')::boolean or r->>'kullanici' <> 'ali.sutcu' then raise exception 'T3 kullan: %', r; end if;
  if public.sutcu_davet_kullan(v, 'ali.iki', 'kendisifrem7')->>'hata' not like 'Bu kod geçerli değil%' or public.sutcu_davet_bak(v)->>'hata' is null then raise exception 'T3 ikinci kullanım'; end if;
end $$;
reset role;
do $$ declare y record; u record; begin
  select * into y from public.kooperatif_yetkilileri where ad = 'Ali Sütçü';
  select * into u from auth.users where id = y.user_id;
  if y.kooperatif_id <> 'fa000000-0000-4000-8000-000000000001' or y.rol <> 'personel' or not y.aktif or y.ana or y.telefon <> '0532 111 22 33' then raise exception 'T3 görev: %', y; end if;
  if u.raw_app_meta_data ? 'sifre_degistir' or u.raw_user_meta_data ? 'sifre_degistir' or exists (select 1 from public._sifre_degisim where user_id = u.id) then raise exception 'T3 şifre yeniden isteniyor'; end if;
  if (select count(*) from public.kooperatif_yetkilileri where kooperatif_id = 'fa000000-0000-4000-8000-000000000001') <> 3 then raise exception 'T3 fazla hesap'; end if;
  perform pg_temp.girissiz('10.0.0.3');
  if public.kullanici_eposta('ali.sutcu', 'kendisifrem7') is null then raise exception 'T3 giriş yapılamıyor'; end if;
  reset role;
  perform pg_temp.olarak(y.user_id, u.email);
  if public.kooperatif_bilgisi()->>'rol' <> 'personel' or public.kooperatif_yonetici_mi('fa000000-0000-4000-8000-000000000001') then raise exception 'T3 yetki'; end if;
  if pg_temp.hata('select public.koop_sutcu_davet_ver(''fa000000-0000-4000-8000-000000000001'', ''Başkası Biri'', null)') <> '42501' then raise exception 'T3 sütçü kod verebiliyor'; end if;
  insert into _sonuc values (3, 'Kod bir kez kullanılır; hatalı şifre/ad kodu harcamaz; hesap yalnız süt toplayıcı olur, kod veremez', 'geçti');
end $$;

-- 4: alınmış kullanıcı adı, yenileme, iptal, süre, pasif kooperatif, görevden ayrılan yönetici
do $$ declare a jsonb; b jsonb; K uuid := 'fa000000-0000-4000-8000-000000000001'; bak text; begin
  perform pg_temp.olarak('00000000-0000-0000-0000-00000000fa03', 'ikinci@sd-a.test');
  a := public.koop_sutcu_davet_ver(K, 'Veli Sütçü', null);
  b := public.koop_sutcu_davet_ver(K, null, null, (a->>'id')::uuid);
  if b->>'id' <> a->>'id' or b->>'kod' = a->>'kod' or b->>'ad' <> 'Veli Sütçü' then raise exception 'T4 yenile: % %', a, b; end if;
  perform pg_temp.girissiz('10.0.0.4');
  if public.sutcu_davet_bak(a->>'kod')->>'hata' is null then raise exception 'T4 eski kod geçerli'; end if;
  if public.sutcu_davet_kullan(b->>'kod', 'ali.sutcu', 'kendisifrem7')->>'hata' not like 'Bu kullanıcı adı alınmış%' then raise exception 'T4 alınmış ad'; end if;
  if public.sutcu_davet_bak(b->>'kod')->>'ad' <> 'Veli Sütçü' then raise exception 'T4 kod harcandı'; end if;
  foreach bak in array array['update public.kooperatifler set aktif = %s where id = ''fa000000-0000-4000-8000-000000000001''', 'update public.kooperatif_yetkilileri set aktif = %s where eposta = ''ikinci@sd-a.test''',
      'update public.kooperatif_sutcu_davetleri set bitis = case when %s then now() + interval ''1 day'' else now() end where kullanma is null'] loop
    perform set_config('role', 'postgres', true); execute format(bak, 'false');
    perform pg_temp.girissiz('10.0.0.4');
    if public.sutcu_davet_kullan(b->>'kod', 'veli.sutcu', 'kendisifrem7')->>'hata' not like 'Bu kod geçerli değil%' then raise exception 'T4 geçerli kaldı: %', bak; end if;
    perform set_config('role', 'postgres', true); execute format(bak, 'true');
  end loop;
  perform pg_temp.olarak('00000000-0000-0000-0000-00000000fa01', 'mudur@sd-a.test');
  perform public.koop_sutcu_davet_iptal(K, (b->>'id')::uuid);
  if exists (select 1 from public.koop_sutcu_davetleri(K)) then raise exception 'T4 iptal edilen listede'; end if;
  perform pg_temp.girissiz('10.0.0.4');
  if public.sutcu_davet_kullan(b->>'kod', 'veli.sutcu', 'kendisifrem7')->>'hata' is null then raise exception 'T4 iptal edilen kullanıldı'; end if;
  insert into _sonuc values (4, 'Yenilenen, iptal edilen, süresi dolan kod; kapalı kooperatifin ve görevden ayrılan yöneticinin kodu geçersiz', 'geçti');
end $$;

-- 5: aynı adresten 20 yanlış denemeden sonra doğru kod da kabul edilmez; başka adres etkilenmez
do $$ declare a jsonb; i int; begin
  perform pg_temp.olarak('00000000-0000-0000-0000-00000000fa01', 'mudur@sd-a.test');
  a := public.koop_sutcu_davet_ver('fa000000-0000-4000-8000-000000000001', 'Can Sütçü', null);
  perform pg_temp.girissiz('10.0.0.5');
  for i in 1..20 loop if public.sutcu_davet_bak('AAAA-' || lpad(i::text, 4, '3'))->>'hata' not like 'Bu kod%' then raise exception 'T5 %', i; end if; end loop;
  if public.sutcu_davet_bak(a->>'kod')->>'hata' not like 'Çok fazla%' or public.sutcu_davet_kullan(a->>'kod', 'can.sutcu', 'kendisifrem7')->>'hata' not like 'Çok fazla%' then raise exception 'T5 sınır yok'; end if;
  perform pg_temp.girissiz('10.0.0.6');
  if public.sutcu_davet_bak(a->>'kod')->>'ad' <> 'Can Sütçü' then raise exception 'T5 başka adres'; end if;
  insert into _sonuc values (5, 'Aynı adresten saatte 20 yanlış kod; başka adres etkilenmez', 'geçti');
end $$;

-- 6: yöneticinin hesap açması eskisi gibi (geçici şifre, ilk girişte değiştirme)
do $$ declare v uuid; begin
  perform set_config('role', 'postgres', true);
  perform pg_temp.olarak('00000000-0000-0000-0000-00000000fa01', 'mudur@sd-a.test');
  v := public.koop_calisan_ac('fa000000-0000-4000-8000-000000000001', 'eski.usul', 'Eski Usul', null, 'personel', 'gecici123');
  if pg_temp.hata('select public.koop_calisan_ac(''fa000000-0000-4000-8000-000000000002'', ''baska.koop'', ''Başka'', null, ''personel'', ''gecici123'')') <> '42501' then raise exception 'T6 yetki'; end if;
  perform set_config('role', 'postgres', true);
  if not exists (select 1 from public.kooperatif_yetkilileri y join auth.users u on u.id = y.user_id join public._sifre_degisim s on s.user_id = u.id
    where y.id = v and (u.raw_app_meta_data->>'sifre_degistir')::boolean and (u.raw_user_meta_data->>'sifre_degistir')::boolean) then raise exception 'T6 geçici şifre işareti yok'; end if;
  insert into _sonuc values (6, 'Yöneticinin geçici şifreyle hesap açması değişmedi', 'geçti');
end $$;

select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
