-- 83. dosya (hesabim) testleri ve UYDURMA VERİLİ GEÇİŞ PROVASI. Tek işlem içinde çalışır, sonunda geri alınır. Süper kullanıcı ister (yalnız yerel).
-- Ana kural: özetteki her üyelik bugünkü yetki işlevleriyle birebir aynıdır; 83. dosya kurulurken ve hesabim çağrılırken hiçbir satır değişmez.
begin;
create temp table _sonuc (no int, test text, sonuc text); grant all on _sonuc to authenticated, anon;
create temp table _kisi (ad text primary key, id uuid default gen_random_uuid(), eposta text); grant select on _kisi to authenticated;
insert into _kisi (ad, eposta) select a, a || '@hesap.test' from unnest(array['sahip', 'yonetici', 'personel', 'pasif', 'silinmis', 'mudur', 'ek_mudur', 'pasif_sutcu', 'coklu', 'iki_ciftlik', 'bagsiz', 'onaysiz', 'gecici', 'gecici_sutcu', 'eposta_degisti', 'ciftci_kapali', 'acik_kapali', 'iki_kapali', 'baskasina_bagli']) a;
insert into _kisi (ad, eposta) values ('sutcu', 'sutcu@personel.agrovia.invalid');
insert into auth.users (id, email, email_confirmed_at) select id, eposta, case when ad <> 'onaysiz' then now() end from _kisi;
create or replace function pg_temp.k(p text) returns uuid language sql as $$ select id from _kisi where ad = p $$;

-- Çiftlik 1 ile kooperatif 1 bilerek AYNI numarayı taşır: tür olmadan numara yeterli değildir
insert into public.farms (id, ad) values ('e1000000-0000-4000-8000-000000000001', 'Prova Çiftlik 1'), ('e2000000-0000-4000-8000-000000000002', 'Prova Çiftlik 2');
insert into public.kooperatifler (id, ad, aktif) values ('e1000000-0000-4000-8000-000000000001', 'Prova Koop 1', true), ('e2000000-0000-4000-8000-000000000002', 'Prova Koop 2', true), ('e3000000-0000-4000-8000-000000000003', 'Kapalı Koop', false);
insert into public.farm_members (farm_id, user_id, rol, aktif, silindi)
  select v.f::uuid, pg_temp.k(v.a), v.r::public.uye_rolu, v.akt, v.s from (values
    ('e1000000-0000-4000-8000-000000000001', 'sahip', 'sahip', true, null::timestamptz), ('e1000000-0000-4000-8000-000000000001', 'yonetici', 'yonetici', true, null), ('e1000000-0000-4000-8000-000000000001', 'personel', 'personel', true, null),
    ('e1000000-0000-4000-8000-000000000001', 'pasif', 'personel', false, null), ('e1000000-0000-4000-8000-000000000001', 'silinmis', 'personel', false, now()), ('e1000000-0000-4000-8000-000000000001', 'gecici', 'personel', true, null),
    ('e2000000-0000-4000-8000-000000000002', 'coklu', 'sahip', true, null), ('e1000000-0000-4000-8000-000000000001', 'iki_ciftlik', 'personel', true, null), ('e2000000-0000-4000-8000-000000000002', 'iki_ciftlik', 'yonetici', true, null),
    ('e2000000-0000-4000-8000-000000000002', 'ciftci_kapali', 'personel', true, null)) v(f, a, r, akt, s);
insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, user_id, rol, aktif, ana)
  select v.k::uuid, (select eposta from _kisi where ad = v.a), case when v.bagli then pg_temp.k(v.a) end, v.r, v.akt, v.ana from (values
    ('e1000000-0000-4000-8000-000000000001', 'mudur', 'yonetici', true, true, true), ('e1000000-0000-4000-8000-000000000001', 'ek_mudur', 'yonetici', true, false, false), ('e1000000-0000-4000-8000-000000000001', 'sutcu', 'personel', true, false, true),
    ('e1000000-0000-4000-8000-000000000001', 'pasif_sutcu', 'personel', false, false, true), ('e1000000-0000-4000-8000-000000000001', 'coklu', 'personel', true, false, true), ('e2000000-0000-4000-8000-000000000002', 'coklu', 'yonetici', true, false, false),
    ('e3000000-0000-4000-8000-000000000003', 'mudur', 'yonetici', true, false, true), ('e1000000-0000-4000-8000-000000000001', 'onaysiz', 'yonetici', true, false, true), ('e2000000-0000-4000-8000-000000000002', 'eposta_degisti', 'yonetici', true, false, true),
    -- kapalı üyelik yalnız başka açık üyelik yoksa söylenir; geçici şifreli sütçü; satırı başka kişi numarasına bağlı kalmış yönetici
    ('e1000000-0000-4000-8000-000000000001', 'ciftci_kapali', 'personel', false, false, true), ('e1000000-0000-4000-8000-000000000001', 'acik_kapali', 'personel', false, false, true), ('e2000000-0000-4000-8000-000000000002', 'acik_kapali', 'personel', true, false, true),
    ('e1000000-0000-4000-8000-000000000001', 'iki_kapali', 'personel', false, false, true), ('e2000000-0000-4000-8000-000000000002', 'iki_kapali', 'yonetici', false, false, true), ('e1000000-0000-4000-8000-000000000001', 'gecici_sutcu', 'personel', true, false, true),
    ('e2000000-0000-4000-8000-000000000002', 'baskasina_bagli', 'personel', true, false, false)) v(k, a, r, akt, ana, bagli);
update public.kooperatif_yetkilileri set user_id = pg_temp.k('bagsiz') where eposta = 'baskasina_bagli@hesap.test';
update auth.users set email = 'yeni-adres@hesap.test' where id = pg_temp.k('eposta_degisti');

-- Bütün tabloların (public + hesaplar) parmak izi
create or replace function pg_temp.iz() returns text language plpgsql as $$
declare r record; v text := ''; p text; begin
  for r in select format('%I.%I', schemaname, tablename) t from pg_tables where schemaname = 'public' or (schemaname = 'auth' and tablename in ('users', 'sessions', 'identities')) order by 1 loop
    execute format('select count(*) || md5(coalesce(string_agg(md5(x::text), '''' order by md5(x::text)), '''')) from %s x', r.t) into p; v := v || r.t || p; end loop;
  return md5(v); end $$;
create temp table _iz (ne text, iz text);
-- Prova: 82. dosyadaki duruma dön → 83. dosyayı iki kez kur → geri al → yeniden kur
drop function public.hesabim();
insert into _iz select 'once', pg_temp.iz();
\o /dev/null
\ir ../migrations/20270220000001_hesabim.sql
\ir ../migrations/20270220000001_hesabim.sql
drop function public.hesabim();
\ir ../migrations/20270220000001_hesabim.sql
-- 85. dosya özeti de kişiye bağlar; 83 yeniden kurulduysa 85 de yeniden kurulur
\ir ../migrations/20270222000001_koop_kisi_yetkisi.sql
\o
insert into _iz select 'kurulum', pg_temp.iz();

create temp table _ozet (kisi text, j jsonb); create temp table _izin (kisi text, tur text, id uuid, izin boolean, rol text); grant all on _ozet, _izin to authenticated;
do $$ declare k record; f uuid; begin
  for k in select * from _kisi loop
    perform set_config('request.jwt.claims', json_build_object('sub', k.id, 'role', 'authenticated', 'email', k.eposta, 'app_metadata', json_build_object('sifre_degistir', k.ad like 'gecici%'))::text, true), set_config('request.jwt.claim.sub', k.id::text, true), set_config('role', 'authenticated', true);
    insert into _ozet select k.ad, public.hesabim();
    foreach f in array array['e1000000-0000-4000-8000-000000000001', 'e2000000-0000-4000-8000-000000000002', 'e3000000-0000-4000-8000-000000000003']::uuid[] loop
      insert into _izin values (k.ad, 'ciftlik', f, public.uye_mi(f), case when public.rol_var_mi(f, '{sahip}') then 'sahip' when public.rol_var_mi(f, '{yonetici}') then 'yonetici' when public.rol_var_mi(f, '{personel}') then 'personel' end),
        (k.ad, 'kooperatif', f, public.kooperatif_yetkili_mi(f), case when public.kooperatif_yonetici_mi(f) then 'yonetici' when public.kooperatif_yetkili_mi(f) then 'personel' end);
    end loop;
    perform set_config('role', 'postgres', true);
  end loop;
end $$;
insert into _iz select 'cagri', pg_temp.iz();
create temp view _u as select o.kisi, x->>'tur' tur, (x->>'id')::uuid id, x->>'rol' rol, x->>'durum' durum, x->'urunler' urunler, x from _ozet o, jsonb_array_elements(o.j->'uyelikler') x;

insert into _sonuc
select 1, 'açık üyelikler bugünkü yetki işlevleriyle birebir aynı (kişi × işletme × rol)', case when not exists (
    (select kisi, tur, id, rol from _u where durum = 'acik' except select kisi, tur, id, rol from _izin where izin) union all (select kisi, tur, id, rol from _izin where izin except select kisi, tur, id, rol from _u where durum = 'acik'))
  and (select count(*) from _izin where izin) = 15 and not exists (select 1 from _u where durum = 'acik' group by kisi, tur, id having count(*) > 1) then 'GECTI' else 'KALDI' end
union all select 2, 'geçiş provası: kurulum, geri alma, yeniden kurulum hiçbir satırı değiştirmedi', case when (select iz from _iz where ne = 'once') = (select iz from _iz where ne = 'kurulum') then 'GECTI' else 'KALDI' end
union all select 3, 'hesabim çağrısı hiçbir satırı değiştirmedi (kooperatif_yetkilileri.user_id dahil)', case when (select iz from _iz where ne = 'cagri') = (select iz from _iz where ne = 'kurulum') and (select provolatile from pg_proc where oid = 'public.hesabim()'::regprocedure) = 's' then 'GECTI' else 'KALDI' end
union all select 4, 'çok üyeli kişi hepsini görür; ürünler role göre, roller karışmaz', case when (select jsonb_agg(jsonb_build_array(tur, left(id::text, 2), rol, urunler) order by tur, id) from _u where kisi = 'coklu')
    = '[["ciftlik", "e2", "sahip", ["farm"]], ["kooperatif", "e1", "personel", ["milk"]], ["kooperatif", "e2", "yonetici", ["coop", "milk"]]]' then 'GECTI' else 'KALDI' end
union all select 5, 'pasif çiftlik üyesi, silinen, onaysız e-posta, şifresi geçici ve kaydı başka kişiye bağlı olan: üyelik yok; e-postası değişen kişi üyeliğini korur (85)', case when not exists (select 1 from _u where kisi in ('pasif', 'silinmis', 'onaysiz', 'gecici', 'gecici_sutcu', 'baskasina_bagli')) and exists (select 1 from _u where kisi = 'eposta_degisti' and rol = 'yonetici') then 'GECTI' else 'KALDI' end
union all select 6, 'kapatılmış sütçü yalnız kooperatifin adını görür (numara, rol yok); açık üyeliği olan görmez; iki kapalıdan biri söylenir; kapalı kooperatif görünmez', case when (select jsonb_agg(x) from _u where kisi = 'pasif_sutcu') = '[{"tur": "kooperatif", "ad": "Prova Koop 1", "durum": "kapali", "urunler": []}]'
    and (select jsonb_agg(x) from _u where kisi = 'iki_kapali') = '[{"tur": "kooperatif", "ad": "Prova Koop 2", "durum": "kapali", "urunler": []}]' and (select count(*) from _u where durum = 'kapali') = 2 and (select count(*) from _u where kisi in ('ciftci_kapali', 'acik_kapali')) = 2
    and not exists (select 1 from _u where id = 'e3000000-0000-4000-8000-000000000003') then 'GECTI' else 'KALDI' end
union all select 7, 'yönetilen hesap ve geçici şifre doğru işaretlenir', case when (select array_agg(kisi order by kisi) from _ozet where (j->>'yonetilen')::boolean) = '{sutcu}' and (select array_agg(kisi order by kisi) from _ozet where not (j->>'sifre_tamam')::boolean) = '{gecici,gecici_sutcu}' then 'GECTI' else 'KALDI' end
union all select 8, 'yalnız belirlenen alanlar döner (telefon, e-posta, kişi numarası sızmaz)', case when not exists (select 1 from _ozet, jsonb_object_keys(j) a where a not in ('surum', 'yonetilen', 'sifre_tamam', 'uyelikler')) and not exists (select 1 from _u, jsonb_object_keys(x) a where a not in ('tur', 'id', 'ad', 'rol', 'ana', 'durum', 'calisan_id', 'urunler'))
    and not exists (select 1 from _ozet o, _kisi k where o.j::text like '%' || k.id::text || '%' or o.j::text like '%' || k.eposta || '%') then 'GECTI' else 'KALDI' end
union all select 9, 'girişsiz çağıramaz; kişi numarası alan başka biçimi yok', case when not has_function_privilege('anon', 'public.hesabim()', 'execute') and (select count(*) from pg_proc where proname = 'hesabim') = 1 then 'GECTI' else 'KALDI' end;
-- Her açık üyeliğin adı, "ana" işareti ve çalışan numarası kaynak satırla karşılaştırılır
insert into _sonuc select 10, 'ad, ana ve çalışan numarası kaynak satırla aynı; sürüm 1; zorunlu alanlar tam', case when not exists (
    select 1 from _u u join _kisi k on k.ad = u.kisi where u.durum = 'acik' and (u.x->>'ad' is null or u.x->>'ana' is null or not u.x ? 'calisan_id' or (u.tur = 'ciftlik' and not exists (
        select 1 from public.farm_members m join public.farms f on f.id = m.farm_id where m.user_id = k.id and f.id = u.id and f.ad = u.x->>'ad' and (m.rol = 'sahip') = (u.x->>'ana')::boolean and u.x->>'calisan_id' is null))
      or (u.tur = 'kooperatif' and not exists (select 1 from public.kooperatif_yetkilileri y join public.kooperatifler p on p.id = y.kooperatif_id where (y.user_id = k.id or (y.user_id is null and y.eposta = k.eposta)) and p.id = u.id and p.ad = u.x->>'ad' and y.ana = (u.x->>'ana')::boolean and y.id::text = u.x->>'calisan_id'))))
  and not exists (select 1 from _ozet where j->'surum' is distinct from '1'::jsonb) then 'GECTI' else 'KALDI' end;
-- Kabul örneği: kooperatif üyeliği kapanınca aynı kişinin çiftliği etkilenmez
update public.kooperatif_yetkilileri set aktif = false where eposta = 'coklu@hesap.test';
do $$ declare v uuid := pg_temp.k('coklu'); begin
  perform set_config('request.jwt.claims', json_build_object('sub', v, 'role', 'authenticated', 'email', 'coklu@hesap.test')::text, true), set_config('request.jwt.claim.sub', v::text, true), set_config('role', 'authenticated', true);
  insert into _ozet select 'coklu_sonra', public.hesabim(); perform set_config('role', 'postgres', true);
end $$;
insert into _sonuc select 11, 'kooperatif üyeliği kapanınca çiftlik aynen kalır, kooperatif görünmez', case when (select jsonb_agg(x) from _u where kisi = 'coklu_sonra') = (select jsonb_agg(x) from _u where kisi = 'coklu' and tur = 'ciftlik') then 'GECTI' else 'KALDI' end;
select no, test, sonuc from _sonuc order by no;
select 'FARK', * from (select kisi, tur, id, rol from _u where durum = 'acik' and kisi <> 'coklu_sonra' except select kisi, tur, id, rol from _izin where izin) a union all select 'EKSIK', * from (select kisi, tur, id, rol from _izin where izin except select kisi, tur, id, rol from _u where durum = 'acik') b;
do $$ begin if exists (select 1 from _sonuc where sonuc <> 'GECTI') then raise exception 'KALDI: hesabim'; end if; end $$;
rollback;
