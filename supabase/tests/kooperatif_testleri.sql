-- Agrovia kooperatif paneli (20261231000001_kooperatif.sql) güvenlik testleri.
-- Tek işlem içinde çalışır ve sonunda geri alınır (veri bırakmaz). Başarısız olan test hata verip durur.
begin;
create temp table _sonuc (no int, test text, sonuc text);
grant all on _sonuc to authenticated, anon;

insert into auth.users (id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000aa01', 'kurucu@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000aa02', 'mudur@yesilova-koop.test', now()),
  ('00000000-0000-0000-0000-00000000aa03', 'Mudur@Baska-Koop.test', now()),
  ('00000000-0000-0000-0000-00000000aa04', 'ciftci@agrovia.test', now()),
  ('00000000-0000-0000-0000-00000000aa05', 'sahte@yesilova-koop.test', null);
insert into public.platform_admins (user_id) values ('00000000-0000-0000-0000-00000000aa01');

create or replace function pg_temp.olarak(p uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', p::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function pg_temp.olarak(uuid) to authenticated, anon;
create temp table _k (ad text primary key, id uuid);
grant all on _k to authenticated;

-- 1: platform yöneticisi kooperatif açar
select pg_temp.olarak('00000000-0000-0000-0000-00000000aa01');
insert into _k select 'yesilova', public.platform_kooperatif_kaydet(null, 'Yeşilova Kooperatifi', 'Konya', 'Ereğli', ' MUDUR@yesilova-koop.test ');
insert into _k select 'baska', public.platform_kooperatif_kaydet(null, 'Başka Kooperatif', 'Sivas', '', 'mudur@baska-koop.test');
do $$ begin
  if (select count(*) from public.platform_kooperatifler()) <> 2 then raise exception 'T1 iki kooperatif listelenmeli'; end if;
  if (select yonetici_eposta from public.platform_kooperatifler() where ad = 'Yeşilova Kooperatifi') <> 'mudur@yesilova-koop.test' then raise exception 'T1 e-posta küçük harfe çevrilmeli'; end if;
  insert into _sonuc values (1, 'Platform yöneticisi kooperatif açar, e-posta düzgün kaydedilir', 'geçti');
end $$;

-- 2: platform yöneticisi olmayan kooperatif açamaz / listeleyemez
select pg_temp.olarak('00000000-0000-0000-0000-00000000aa04');
do $$ begin
  begin perform public.platform_kooperatif_kaydet(null, 'Korsan', '', '', 'x@y.test'); raise exception 'T2 açabildi';
  exception when insufficient_privilege then null; end;
  begin perform * from public.platform_kooperatifler(); raise exception 'T2 listeledi';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (2, 'Çiftçi kooperatif açamaz ve listeyi göremez', 'geçti');
end $$;

-- 3: çiftçi için kooperatif_bilgisi boş; kooperatif tablolarında hiçbir şey görmez
do $$ begin
  if public.kooperatif_bilgisi() is not null then raise exception 'T3 çiftçi kooperatif olarak görünmemeli'; end if;
  if (select count(*) from public.kooperatifler) <> 0 then raise exception 'T3 kooperatifleri görmemeli'; end if;
  insert into _sonuc values (3, 'Çiftçi kooperatif paneline yönlenmez, kooperatifleri göremez', 'geçti');
end $$;

-- 4: onaylı e-postalı müdür kendi kooperatifini görür, user_id bağlanır
select pg_temp.olarak('00000000-0000-0000-0000-00000000aa02');
do $$ declare v jsonb := public.kooperatif_bilgisi(); begin
  if v is null or v->>'ad' <> 'Yeşilova Kooperatifi' or v->>'rol' <> 'yonetici' then raise exception 'T4 bilgi yanlış: %', v; end if;
  if (select count(*) from public.kooperatifler) <> 1 then raise exception 'T4 yalnız kendi kooperatifini görmeli'; end if;
  insert into _sonuc values (4, 'Müdür girişte kendi kooperatifini alır, başkasını görmez', 'geçti');
end $$;

-- 5: müdür üye ekler, süt girer; davet kodu otomatik; farm_id atayamaz
do $$ declare u uuid; k uuid := (select id from _k where ad = 'yesilova'); begin
  insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad, koy, farm_id, davet_kodu)
    values (k, '101', 'Ahmet Yılmaz', 'Yeşilova', '10000000-0000-0000-0000-000000000099', 'AAA-AAA') returning id into u;
  insert into _k values ('uye101', u);
  if (select farm_id from public.kooperatif_uyeleri where id = u) is not null then raise exception 'T5 farm_id atanmamalı'; end if;
  -- Sürüm 4.14: davet kodu sütunu doğrudan okunamaz; yönetici koop_davet_kodlari ile görür
  if (select d.davet_kodu from public.koop_davet_kodlari(k) d where d.uye_id = u) !~ '^[A-Z0-9]{3}-[A-Z0-9]{3}$' or (select d.davet_kodu from public.koop_davet_kodlari(k) d where d.uye_id = u) = 'AAA-AAA' then raise exception 'T5 davet kodu otomatik olmalı'; end if;
  insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (k, u, current_date, 310.5);
  insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (k, u, current_date, 320) on conflict (uye_id, tarih) do update set kg = excluded.kg;
  if (select kg from public.kooperatif_sut where uye_id = u and tarih = current_date) <> 320 then raise exception 'T5 güncelleme olmadı'; end if;
  insert into _sonuc values (5, 'Müdür üye ekler ve süt girer; davet kodu ve çiftlik bağlantısını değiştiremez', 'geçti');
end $$;

-- 6: başka kooperatifin müdürü (büyük harfli e-posta ile kayıtlı) Yeşilova verisini göremez, yazamaz
select pg_temp.olarak('00000000-0000-0000-0000-00000000aa03');
do $$ declare k uuid := (select id from _k where ad = 'yesilova'); u uuid; begin
  if public.kooperatif_bilgisi()->>'ad' <> 'Başka Kooperatif' then raise exception 'T6 kendi kooperatifi gelmeli'; end if;
  if (select count(*) from public.kooperatif_uyeleri) <> 0 or (select count(*) from public.kooperatif_sut) <> 0 then raise exception 'T6 başka kooperatifin verisini gördü'; end if;
  begin insert into public.kooperatif_uyeleri (kooperatif_id, uye_no, ad) values (k, '999', 'Sızma'); raise exception 'T6 yazabildi';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (6, 'Başka kooperatifin müdürü Yeşilova üyelerini ve sütünü göremez, ekleyemez', 'geçti');
end $$;

-- 7: başka kooperatifin müdürü, Yeşilova üyesinin kimliğini bilse de ona süt yazamaz
do $$ begin
  begin
    insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg)
      values ((select id from _k where ad = 'baska'), (select id from _k where ad = 'uye101'), current_date, 50);
    raise exception 'T7 başka kooperatifin üyesine süt yazıldı';
  exception when insufficient_privilege then null; end;
  insert into _sonuc values (7, 'Süt kaydı yalnız aynı kooperatifin üyesine yazılabilir', 'geçti');
end $$;

-- 8: onaysız e-postayla açılmış hesap kooperatife giremez
select pg_temp.olarak('00000000-0000-0000-0000-00000000aa05');
reset role;
insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, rol) select id, 'sahte@yesilova-koop.test', 'personel' from _k where ad = 'yesilova';
select pg_temp.olarak('00000000-0000-0000-0000-00000000aa05');
do $$ begin
  if public.kooperatif_bilgisi() is not null then raise exception 'T8 onaysız e-posta girmemeli'; end if;
  if (select count(*) from public.kooperatif_uyeleri) <> 0 then raise exception 'T8 onaysız hesap üyeleri gördü'; end if;
  insert into _sonuc values (8, 'E-postası onaylanmamış hesap kooperatif paneline giremez', 'geçti');
end $$;

-- 9: yönetici e-postası değişince eski müdür erişimi kaybeder; pasif kooperatif kapanır
select pg_temp.olarak('00000000-0000-0000-0000-00000000aa01');
select public.platform_kooperatif_kaydet((select id from _k where ad = 'yesilova'), 'Yeşilova Kooperatifi', 'Konya', 'Ereğli', 'yeni@yesilova-koop.test');
select public.platform_kooperatif_kaydet((select id from _k where ad = 'baska'), 'Başka Kooperatif', 'Sivas', '', 'mudur@baska-koop.test', false);
select pg_temp.olarak('00000000-0000-0000-0000-00000000aa02');
do $$ begin
  if public.kooperatif_bilgisi() is not null or (select count(*) from public.kooperatif_uyeleri) <> 0 then raise exception 'T9 eski müdür hâlâ giriyor'; end if;
  insert into _sonuc values (9, 'Yönetici e-postası değişince eski müdürün erişimi kalkar', 'geçti');
end $$;
select pg_temp.olarak('00000000-0000-0000-0000-00000000aa03');
do $$ begin
  if public.kooperatif_bilgisi() is not null then raise exception 'T10 pasif kooperatif açılmamalı'; end if;
  insert into _sonuc values (10, 'Pasif yapılan kooperatifin paneli açılmaz', 'geçti');
end $$;

-- 11: anonim kullanıcı hiçbir şeye erişemez
reset role;
set local role anon;
do $$ begin
  begin perform public.kooperatif_bilgisi(); raise exception 'T11 anonim çağırdı'; exception when insufficient_privilege then null; end;
  begin perform 1 from public.kooperatif_uyeleri; raise exception 'T11 anonim okudu'; exception when insufficient_privilege then null; end;
  insert into _sonuc values (11, 'Giriş yapmamış kişi kooperatif verisine erişemez', 'geçti');
end $$;

reset role;
select no, test, sonuc from _sonuc order by no;
rollback;
