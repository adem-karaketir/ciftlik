-- Agrovia yetki matrisi (Sürüm 4.94): bütün tablolar ve işletme/kooperatif parametresi alan bütün işlevler, her rolle denenir.
-- YALNIZ YEREL TEST VERİTABANINDA çalışır (süper kullanıcı ister; tek işlem içinde kısıtlar kaldırılıp yapay satır konur, sonunda geri alınır).
-- Yeni eklenen tablo ve işlevler kendiliğinden kapsama girer.
begin;
create temp table _sonuc (no int, test text, sonuc text);
create temp table _gor (tablo text, rol text, satir int);
create temp table _acik (ne text);
grant all on _sonuc, _gor, _acik to authenticated, anon;

-- Çiftlik 1: sahip, yönetici, personel, çıkarılmış personel · Çiftlik 2: sahip · Kooperatif 1 (çiftlik 1 üyesi): yönetici, toplayıcı, pasif toplayıcı
-- Kooperatif 2: yönetici · hesabı olup hiçbir yere bağlı olmayan kişi
create temp table _kisi (rol text primary key, id uuid default gen_random_uuid());
insert into _kisi (rol) values ('sahip'), ('yonetici'), ('personel'), ('cikarilmis'), ('baska_sahip'), ('koop_yonetici'), ('toplayici'), ('pasif_toplayici'), ('baska_koop'), ('bagsiz');
insert into auth.users (id, email, email_confirmed_at) select id, rol || '@matris.test', now() from _kisi;
insert into public.farms (id, ad) values ('f1000000-0000-4000-8000-000000000001', 'Matris 1'), ('f2000000-0000-4000-8000-000000000002', 'Matris 2');
insert into public.farm_members (farm_id, user_id, rol, aktif) select 'f1000000-0000-4000-8000-000000000001', id, (case rol when 'cikarilmis' then 'personel' else rol end)::public.uye_rolu, rol <> 'cikarilmis' from _kisi where rol in ('sahip', 'yonetici', 'personel', 'cikarilmis');
insert into public.farm_members (farm_id, user_id, rol) select 'f2000000-0000-4000-8000-000000000002', id, 'sahip' from _kisi where rol = 'baska_sahip';
insert into public.kooperatifler (id, ad) values ('c1000000-0000-4000-8000-000000000001', 'Matris Koop 1'), ('c2000000-0000-4000-8000-000000000002', 'Matris Koop 2');
insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, user_id, rol, aktif)
  select case rol when 'baska_koop' then 'c2000000-0000-4000-8000-000000000002'::uuid else 'c1000000-0000-4000-8000-000000000001' end, rol || '@matris.test', id,
    case when rol like '%toplayici' then 'personel' else 'yonetici' end, rol <> 'pasif_toplayici' from _kisi where rol in ('koop_yonetici', 'toplayici', 'pasif_toplayici', 'baska_koop');
insert into public.kooperatif_uyeleri (id, kooperatif_id, uye_no, ad, farm_id) values ('ab000000-0000-4000-8000-000000000001', 'c1000000-0000-4000-8000-000000000001', '1', 'Matris Üye', 'f1000000-0000-4000-8000-000000000001');

-- Her tabloya çiftlik 1 ve kooperatif 1 için yapay satır (yalnız erişim denenir; iş kuralları başka testlerde)
set local session_replication_role = replica;
do $$ declare r record; begin
  for r in select c.conrelid::regclass t, c.conname from pg_constraint c join pg_namespace n on n.oid = c.connamespace where n.nspname = 'public' and c.contype in ('c', 'f') and c.conrelid <> 0 loop
    execute format('alter table %s drop constraint if exists %I cascade', r.t, r.conname); end loop;
end $$;
-- Ekleme cümleleri baştan hazırlanır (kısıtlı roller sütun listesini göremez)
create temp table _ekle as
select c.table_name::text tablo, format('insert into public.%I (%s) values (%s)', c.table_name, string_agg(quote_ident(column_name), ','), string_agg(case
      when column_name = 'farm_id' then '''f1000000-0000-4000-8000-000000000001''::uuid'
      when column_name = 'kooperatif_id' then '''c1000000-0000-4000-8000-000000000001''::uuid'
      when column_name = 'uye_id' then '''ab000000-0000-4000-8000-000000000001''::uuid'
      when column_default like '%auth.uid()%' then 'coalesce(auth.uid(), gen_random_uuid())'
      when data_type = 'USER-DEFINED' then format('(enum_range(null::public.%I))[1]', udt_name)
      when data_type = 'uuid' then 'gen_random_uuid()' when data_type in ('text', 'character varying') then 'md5(random()::text)'
      when data_type = 'boolean' then 'false' when data_type = 'date' then '(date ''2001-01-01'' + (random() * 9000)::int)' when data_type like 'timestamp%' then 'now()'
      when data_type in ('numeric', 'double precision', 'real') then '1' when data_type = 'jsonb' then '''{}''::jsonb' when data_type = 'ARRAY' then '''{}''' else '(1 + (random() * 9000)::int)' end, ',')) cumle
  from information_schema.columns c
  where table_schema = 'public' and is_generated = 'NEVER' and coalesce(identity_generation, '') <> 'ALWAYS'
    and ((is_nullable = 'NO' and column_default is null) or column_name in ('farm_id', 'kooperatif_id', 'uye_id') or column_default like '%auth.uid()%')
  group by c.table_name;
create or replace function pg_temp.satir_ekle(p_tablo text) returns void language plpgsql as $$
begin execute (select cumle from _ekle where tablo = p_tablo); end $$;
grant select on _ekle to authenticated, anon;
grant execute on function pg_temp.satir_ekle(text) to authenticated, anon;
create temp table _tablo as select t.tablename::text tablo,
    exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = t.tablename and c.column_name = 'kooperatif_id') koop
  from pg_tables t where t.schemaname = 'public'
    and exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = t.tablename and c.column_name in ('farm_id', 'kooperatif_id'));
grant select on _tablo, _kisi to authenticated, anon;
do $$ declare r record; n int; begin
  for r in select * from _tablo loop
    execute format('select count(*) from public.%I where %s', r.tablo, case when r.koop then 'kooperatif_id = ''c1000000-0000-4000-8000-000000000001''' else 'farm_id = ''f1000000-0000-4000-8000-000000000001''' end) into n;
    if n = 0 then perform pg_temp.satir_ekle(r.tablo); end if;
  end loop;
end $$;

create or replace function pg_temp.olarak(p_rol text) returns void language plpgsql security definer as $$
declare v uuid; begin
  select id into v from _kisi where rol = p_rol;
  perform set_config('request.jwt.claims', case when v is null then '' else json_build_object('sub', v, 'role', 'authenticated', 'email', p_rol || '@matris.test')::text end, true);
  perform set_config('request.jwt.claim.sub', coalesce(v::text, ''), true);
end $$;
grant execute on function pg_temp.olarak(text) to authenticated, anon;

-- 1: okuma ve yazma. (Pasif toplayıcının yalnız kendi görev satırını görmesi bilerek açıktır: "hesabınız kapatıldı" ekranı için.)
-- Her rol için görülen satır sayısı; yabancı roller hiçbir satırı okuyamaz, değiştiremez, silemez, ekleyemez
do $$
declare k record; r record; n int; kosul text; kol text; guncel text; yabanci boolean; ne text; bulgu text;
begin
  for k in select rol from _kisi union all select 'anon' loop
    perform set_config('role', 'postgres', true);
    perform pg_temp.olarak(k.rol);
    perform set_config('role', case k.rol when 'anon' then 'anon' else 'authenticated' end, true);
    for r in select * from _tablo loop
      kosul := case when r.koop then 'kooperatif_id = ''c1000000-0000-4000-8000-000000000001''' else 'farm_id = ''f1000000-0000-4000-8000-000000000001''' end;
      kol := case when r.koop then 'kooperatif_id' else 'farm_id' end;
      begin execute format('select count(*) from (select %I from public.%I where %s) x', kol, r.tablo, kosul || case when k.rol = 'pasif_toplayici' and r.tablo = 'kooperatif_yetkilileri' then ' and user_id is distinct from auth.uid()' else '' end) into n; exception when insufficient_privilege then n := -1; end;
      insert into _gor values (r.tablo, k.rol, n);
      yabanci := case when r.koop then k.rol not in ('sahip', 'yonetici', 'personel', 'koop_yonetici', 'toplayici') else k.rol not in ('sahip', 'yonetici', 'personel') end;
      if not yabanci then continue; end if;
      if n > 0 then insert into _acik values (format('%s okuyor: %s', k.rol, r.tablo)); end if;
      -- değiştirme izni verilmiş bir sütun seçilir (yoksa kapsam sütunu denenir ve izin hatası beklenir)
      select a.attname into guncel from pg_attribute a where a.attrelid = ('public.' || quote_ident(r.tablo))::regclass and a.attnum > 0 and not a.attisdropped and a.attgenerated = ''
        and has_column_privilege(a.attrelid, a.attnum, 'update') and has_column_privilege(a.attrelid, a.attnum, 'select') order by a.attnum limit 1;
      guncel := coalesce(guncel, kol);
      foreach ne in array array['update', 'delete', 'insert'] loop
        bulgu := null; -- değişken, geri alınan alt işlemden etkilenmez (tabloya içeride yazılsa bulgu da geri alınırdı)
        begin
          if ne = 'update' then execute format('update public.%I set %I = %I where %s', r.tablo, guncel, guncel, kosul);
          elsif ne = 'delete' then execute format('delete from public.%I where %s', r.tablo, kosul);
          else perform pg_temp.satir_ekle(r.tablo); end if;
          get diagnostics n = row_count;
          if n > 0 then bulgu := format('%s %s yapabiliyor: %s', k.rol, ne, r.tablo); end if;
          raise exception using errcode = 'ZZ001';
        exception when insufficient_privilege or sqlstate 'ZZ001' then null; end;
        if bulgu is not null then insert into _acik values (bulgu); end if;
      end loop;
      -- Filtresiz yazma: okuma izni olmasa da değiştirme / silme kuralı açık kalmış olabilir. Hiçbir satırı olmayan rollerle denenir.
      if k.rol in ('cikarilmis', 'bagsiz', 'anon') then
        foreach ne in array array['update', 'delete'] loop
          bulgu := null;
          begin
            execute case ne when 'update' then format('update public.%I set %I = null', r.tablo, guncel) else format('delete from public.%I', r.tablo) end;
            get diagnostics n = row_count;
            if n > 0 then bulgu := format('%s filtresiz %s yapabiliyor: %s', k.rol, ne, r.tablo); end if;
            raise exception using errcode = 'ZZ001';
          exception when insufficient_privilege or sqlstate 'ZZ001' then null; when others then bulgu := format('%s filtresiz %s satıra ulaşıyor: %s (%s)', k.rol, ne, r.tablo, sqlstate); end;
          if bulgu is not null then insert into _acik values (bulgu); end if;
        end loop;
      end if;
    end loop;
  end loop;
  perform set_config('role', 'postgres', true);
end $$;

-- 2: p_farm / p_koop / p_uye alan bütün işlevler, o işletme ya da kooperatifle ilgisi olmayan rollerle çağrılır.
-- Beklenen: hata ya da boş cevap. İçerik dönerse ya da veri değişirse açık sayılır.
create temp table _islev as
select p.oid::regprocedure::text imza, p.proname::text ad, p.proretset kume, coalesce(p.proargnames, '{}') && array['p_koop'] koop,
  (select string_agg(case coalesce(p.proargnames[i], '') when 'p_farm' then '''f1000000-0000-4000-8000-000000000001''' when 'p_koop' then '''c1000000-0000-4000-8000-000000000001''' when 'p_uye' then '''ab000000-0000-4000-8000-000000000001'''
      else case t when 'uuid'::regtype then '''ab000000-0000-4000-8000-000000000001''' when 'text'::regtype then '''x''' when 'date'::regtype then 'current_date' when 'timestamptz'::regtype then 'now()' when 'boolean'::regtype then 'true'
        when 'jsonb'::regtype then '''[]''' when 'integer'::regtype then '1' when 'numeric'::regtype then '1' when 'double precision'::regtype then '1' else 'null' end end || '::' || t::regtype, ', ' order by i)
    from unnest(p.proargtypes::oid[]) with ordinality x(t, i0), lateral (select i0::int i) y) arg
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.prokind = 'f' and p.prorettype <> 'trigger'::regtype and p.proargnames && array['p_farm', 'p_koop', 'p_uye'];
create temp table _cevap (islev text, rol text, sonuc text);
grant all on _islev, _cevap to authenticated, anon;
do $$
declare k record; f record; v text; n bigint;
begin
  for k in select unnest(array['cikarilmis', 'baska_sahip', 'pasif_toplayici', 'baska_koop', 'bagsiz', 'anon']) rol loop
    for f in select * from _islev loop
      perform set_config('role', 'postgres', true);
      perform pg_temp.olarak(k.rol);
      perform set_config('role', case k.rol when 'anon' then 'anon' else 'authenticated' end, true);
      begin
        execute format('select count(*), string_agg(x::text, '' | '') from public.%I(%s) x', f.ad, f.arg) into n, v;
        raise exception using errcode = 'ZZ001', message = left(n || ' satır: ' || coalesce(v, 'boş'), 200);
      exception when sqlstate 'ZZ001' then v := sqlerrm; when others then v := sqlstate || ' ' || left(sqlerrm, 120); end;
      insert into _cevap values (f.imza, k.rol, v);
    end loop;
  end loop;
  perform set_config('role', 'postgres', true);
end $$;

-- 3: tek kayıt kimliğiyle (p_id, p_yem…) çalışan işlevler, çiftlik 1 / kooperatif 1'in gerçek satırlarıyla. Yabancı rol satırı değiştirememeli.
create temp table _kimlik (ad text, tablo text, id uuid, arg text);
insert into _kimlik (ad, tablo, arg) values
  ('gorev_tamamla', 'tasks', '%L::uuid, ''x''::text'), ('gorev_tamamla', 'tasks', '%L::uuid, ''x''::text, null::text'), ('gorev_geri_al', 'tasks', '%L::uuid'), ('gorev_iptal', 'tasks', '%L::uuid, ''x'''), ('gorev_tekrar_durdur', 'tasks', '%L::uuid'),
  ('koop_itiraz_cevapla', 'kooperatif_itirazlar', '%L::uuid, ''x'''), ('koop_depo_hareket_iptal', 'kooperatif_depo_hareket', '%L::uuid, ''gerekçe'''), ('koop_depo_kritik', 'kooperatif_yem_fiyatlari', '%L::uuid, 1'),
  ('koop_cari_iptal', 'kooperatif_cari', '%L::uuid, ''gerekçe'''), ('koop_yem_satis_iptal', 'kooperatif_yem_satis', '%L::uuid, ''gerekçe'''), ('koop_yem_gonderi_ata', 'kooperatif_yem_satis', '%L::uuid, null::uuid'),
  ('koop_yem_teslim', 'kooperatif_yem_satis', '%L::uuid'), ('koop_yem_teslim', 'kooperatif_yem_satis', '%L::uuid, null::text');
do $$ declare k record; f record; v uuid; o text; s text; bozuk text; begin
  for f in select distinct tablo from _kimlik loop execute format('select id from public.%I where %s limit 1', f.tablo, case when f.tablo = 'tasks' then 'farm_id = ''f1000000-0000-4000-8000-000000000001''' else 'kooperatif_id = ''c1000000-0000-4000-8000-000000000001''' end) into v;
    update _kimlik set id = v where tablo = f.tablo; end loop;
  for k in select unnest(array['cikarilmis', 'baska_sahip', 'pasif_toplayici', 'baska_koop', 'bagsiz', 'anon']) rol loop
    for f in select * from _kimlik loop
      execute format('select t::text from public.%I t where id = %L', f.tablo, f.id) into o;
      perform pg_temp.olarak(k.rol);
      perform set_config('role', case k.rol when 'anon' then 'anon' else 'authenticated' end, true);
      begin execute format('select public.%I(' || f.arg || ')', f.ad, f.id); bozuk := 'hata vermedi'; exception when others then bozuk := sqlstate; end;
      perform set_config('role', 'postgres', true);
      execute format('select t::text from public.%I t where id = %L', f.tablo, f.id) into s;
      insert into _cevap values ('#' || f.ad || '(' || f.arg || ')', k.rol, bozuk);
      if o is null or s is distinct from o or bozuk = 'hata vermedi' then insert into _acik values (format('%s %s: %s', k.rol, f.ad, bozuk)); end if;
    end loop;
  end loop;
end $$;

-- 4: işlevlerden dönen cevaplar. Boş / hayır / "yetkin yok" dışında bir içerik dönerse açık sayılır
insert into _acik
select format('%s çağırıp cevap alıyor: %s → %s', rol, islev, sonuc) from _cevap
where islev not like '#%' and sonuc ~ '^[0-9]+ satır' and sonuc not in ('0 satır: boş', '1 satır: boş', '1 satır: false', '1 satır: ') and sonuc not like '%"sebep": "uye_degil"%'
  and not (islev like 'tank_hesapla(%' and sonuc = '1 satır: (0,0)')
  and not (islev like 'koop_karne(%' and sonuc ~ '\(\d{4}-\d\d-01(,0)+\)$')
  -- bilinen ve kabul edilen: yalnız "abonelik açık mı" bilgisi (çiftlik kimliği tahmin edilemez; kişi veya kayıt bilgisi içermez)
  and not (islev like 'abonelik_etkin(%');

-- 4b: farm_id taşımayan bağlı tablo (rasyon kalemleri) ve görünümler
insert into public.ration_items (ration_id, feed_id, kg_bas_gun) select r.id, f.id, 1 from public.rations r, public.feeds f where r.farm_id = 'f1000000-0000-4000-8000-000000000001' and f.farm_id = r.farm_id limit 1;
create temp table _gorunum as select c.relname::text ad from pg_class c where c.relkind = 'v' and c.relnamespace = 'public'::regnamespace
  and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'farm_id');
grant select on _gorunum to authenticated, anon;
do $$ declare k record; g record; n int; begin
  for k in select unnest(array['sahip', 'cikarilmis', 'baska_sahip', 'koop_yonetici', 'toplayici', 'pasif_toplayici', 'baska_koop', 'bagsiz', 'anon']) rol loop
    perform pg_temp.olarak(k.rol);
    perform set_config('role', case k.rol when 'anon' then 'anon' else 'authenticated' end, true);
    begin select count(*) into n from public.ration_items; exception when insufficient_privilege then n := -1; end;
    if k.rol = 'sahip' and n <> 1 then insert into _acik values ('rasyon kalemi test verisi yok'); elsif k.rol <> 'sahip' and n > 0 then insert into _acik values (k.rol || ' okuyor: ration_items'); end if;
    begin delete from public.ration_items where k.rol <> 'sahip'; get diagnostics n = row_count; exception when insufficient_privilege then n := 0; end;
    if n > 0 then insert into _acik values (k.rol || ' siliyor: ration_items'); end if;
    for g in select * from _gorunum loop
      if k.rol = 'sahip' then continue; end if;
      begin execute format('select count(*) from public.%I where farm_id = ''f1000000-0000-4000-8000-000000000001''', g.ad) into n; exception when insufficient_privilege then n := -1; end;
      if n > 0 then insert into _acik values (k.rol || ' okuyor: ' || g.ad); end if;
    end loop;
    perform set_config('role', 'postgres', true);
  end loop;
end $$;

-- 5: kontrolün kendisi çalışıyor mu (yalancı temiz olmasın)
insert into _sonuc
select 1, 'yetkili kişiler kendi kayıtlarını görüyor (test verisi dolu)', case when (select count(*) from _gor where rol = 'sahip' and satir > 0) >= 25 and (select count(*) from _gor where rol = 'koop_yonetici' and satir > 0) >= 20 then 'GECTI' else 'KALDI' end
union all select 2, 'kapsamdaki her tabloda çiftlik 1 / kooperatif 1 satırı var', case when not exists (select 1 from _tablo t where not exists (select 1 from _gor g where g.tablo = t.tablo)) then 'GECTI' else 'KALDI' end
union all select 3, 'para tablolarını sınırlı personel ve süt toplayıcısı göremez', case when not exists (select 1 from _gor where rol in ('personel', 'toplayici') and satir > 0 and tablo in ('coop_ledger', 'coop_month_close', 'finance_entries', 'kooperatif_cari', 'kooperatif_yem_satis', 'kooperatif_uye_bsks', 'kooperatif_fiyatlari')) then 'GECTI' else 'KALDI' end
union all select 4, 'kooperatif ve çiftlik birbirinin tablolarını doğrudan okuyamaz', case when not exists (select 1 from _gor g join _tablo t using (tablo) where g.satir > 0 and ((not t.koop and g.rol in ('koop_yonetici', 'toplayici')) or (t.koop and g.rol in ('sahip', 'yonetici', 'personel') and g.tablo not in ('kooperatif_yem_fiyatlari', 'kooperatif_yem_fiyat_gecmisi')))) then 'GECTI' else 'KALDI' end
union all select 5, format('%s tablo ve %s işlevde yabancı / çıkarılmış / girişsiz rollere açık yok', (select count(*) from _tablo), (select count(*) from _islev) + (select count(*) from _kimlik)), case when exists (select 1 from _acik) then 'KALDI' else 'GECTI' end;
select no, test, sonuc from _sonuc order by no;
select 'AÇIK: ' || ne from _acik order by 1;
rollback;
