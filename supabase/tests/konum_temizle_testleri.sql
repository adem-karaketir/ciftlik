-- Agrovia 95. veritabanı dosyası (20270307000001_konum_temizle.sql, Sürüm 5.33) testleri. Tek işlemde çalışır, sonunda geri alınır.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;

insert into public.kooperatifler (id, ad) values
  ('95000000-0000-0000-0000-00000000000a', 'Çalışan Kooperatif'), ('95000000-0000-0000-0000-00000000000b', 'Toplamayı Bırakan Kooperatif');
insert into public.kooperatif_yetkilileri (id, kooperatif_id, eposta, rol) values
  ('95000000-0000-0000-0000-0000000000a1', '95000000-0000-0000-0000-00000000000a', 'a@konum.test', 'personel'),
  ('95000000-0000-0000-0000-0000000000b1', '95000000-0000-0000-0000-00000000000b', 'b@konum.test', 'personel');
insert into public.kooperatif_konum (kooperatif_id, calisan_id, zaman, lat, lng)
  select k, c, now() - g, 38.6, 34.7
    from (values ('95000000-0000-0000-0000-00000000000a'::uuid, '95000000-0000-0000-0000-0000000000a1'::uuid),
                 ('95000000-0000-0000-0000-00000000000b'::uuid, '95000000-0000-0000-0000-0000000000b1'::uuid)) v(k, c),
         unnest(array[interval '1 hour', interval '88 days 23 hours', interval '89 days 1 hour', interval '200 days']) g;

-- 1: süresi dolanlar, yeni konum gelmeyen kooperatifte de silinir; süresi dolmayanlar kalır
do $$ begin
  perform public.konum_temizle();
  if exists (select 1 from public.kooperatif_konum where zaman < now() - interval '89 days') then raise exception 'T1 eski konum kaldı'; end if;
  if (select count(*) from public.kooperatif_konum where kooperatif_id = '95000000-0000-0000-0000-00000000000a') <> 2
    or (select count(*) from public.kooperatif_konum where kooperatif_id = '95000000-0000-0000-0000-00000000000b') <> 2 then raise exception 'T1 süresi dolmayan konum silindi'; end if;
  perform public.konum_temizle();
  if (select count(*) from public.kooperatif_konum where kooperatif_id::text like '95000000%') <> 4 then raise exception 'T1 ikinci çalışma kayıt sildi'; end if;
  insert into _sonuc values (1, 'Süresi dolan konumlar yeni konum gelmeyen kooperatifte de silinir, ötekiler kalır', 'geçti');
end $$;

-- 2: gece işi bir kez kuruludur
do $$ begin
  if (select count(*) from cron.job where jobname = 'agrovia-konum-temizle' and schedule = '40 1 * * *' and command = 'select public.konum_temizle()') <> 1 then raise exception 'T2 gece işi yok'; end if;
  insert into _sonuc values (2, 'Gece işi kurulu', 'geçti');
end $$;

-- 3: kullanıcı ve giriş yapmamış kişi temizliği çağıramaz
set local role authenticated;
do $$ begin
  begin perform public.konum_temizle(); raise exception 'T3 kullanıcı çağırdı'; exception when insufficient_privilege then null; end;
end $$;
set local role anon;
do $$ begin
  begin perform public.konum_temizle(); raise exception 'T3 girişsiz çağırdı'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (3, 'Temizliği kullanıcı ya da giriş yapmamış kişi çağıramaz', 'geçti');
end $$;
reset role;
select no || '. ' || test || ': ' || sonuc from _sonuc order by no;
rollback;
