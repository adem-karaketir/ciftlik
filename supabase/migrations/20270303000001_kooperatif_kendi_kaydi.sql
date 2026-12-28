-- Agrovia 91. veritabanı dosyası (Sürüm 5.31) – Kooperatif hesabını kendisi açar, işlemlerden önce onay ister.
-- İşletme sahibinin kararı (28 Aralık 2026): hesap hemen açılır ve kişi panele girer; gerçek işlemlerden önce vergi numarasını yazıp
-- onaya gönderir; platform yöneticisine bildirim gelir, onaylayınca işlemler açılır.
--
-- * kooperatifler.onay: yok → bekliyor → onayli | reddedildi (düzeltip yeniden gönderir). Bugüne kadarki ve yönetim panelinden açılan kooperatifler onaylıdır.
-- * Onaydan önce AÇIK: panelin tamamını gezme, mesai ve toplama düzeni, süt ve yem fiyatı, üye listesi.
--   Onaydan önce KAPALI: süt alımı, yem satışı, cari ve ödeme, depo, sefer, çiftçi hesabının bağlanması, çalışan hesabı ve sütçü daveti.
-- * Vergi numarasının yazım kuralı (10 hane, son hanesi denetim) burada bakılır; kime ait olduğuna platform yöneticisi bakar.
-- * Bildirim 70. dosyadaki kuyruğu kullanır; yalnız telefonunda Agrovia bildirimi açık olana gider. Yönetim sitesinde bekleyen sayısı her durumda görünür.
-- Tekrar çalıştırılabilir. 90. dosyadan sonra. Uygulama bu dosya çalıştırılmadan da çalışır.

create or replace function public._vergi_no_gecerli(p text) returns boolean
language plpgsql immutable set search_path = public, pg_temp as $$
declare t int; v int; s int := 0;
begin
  if p is null or p !~ '^[0-9]{10}$' or p = '0000000000' then return false; end if;
  for i in 1..9 loop
    t := (substr(p, i, 1)::int + 10 - i) % 10;
    v := (t * (2 ^ (10 - i))::int) % 9;
    s := s + case when t <> 0 and v = 0 then 9 else v end;
  end loop;
  return (10 - s % 10) % 10 = substr(p, 10, 1)::int;
end $$;

alter table public.kooperatifler add column if not exists onay text not null default 'onayli';
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'kooperatifler_onay_check') then
    alter table public.kooperatifler add constraint kooperatifler_onay_check check (onay in ('yok', 'bekliyor', 'reddedildi', 'onayli'));
  end if;
end $$;

-- Onay bilgisi ayrı tabloda: çalışanlar yetkilinin telefonunu ve vergi numarasını okuyamaz
create table if not exists public.kooperatif_onay (
  kooperatif_id uuid primary key references public.kooperatifler(id) on delete cascade,
  vergi_no text not null check (public._vergi_no_gecerli(vergi_no)),
  yetkili_ad text not null check (length(yetkili_ad) between 3 and 80),
  telefon text not null check (telefon ~ '^0[0-9]{10}$'),
  cevap text check (cevap is null or length(cevap) <= 300),
  gonderim int not null default 1,
  gonderildi timestamptz not null default now(),
  sonuc_zamani timestamptz
);
alter table public.kooperatif_onay enable row level security;
revoke all on public.kooperatif_onay from anon, authenticated;

-- ---------------- 1) Hesap açma ----------------
create or replace function public.kooperatif_olustur(p_ad text, p_il text, p_ilce text, p_yetkili_ad text) returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_e text := public._onayli_eposta(); v_id uuid;
begin
  if auth.uid() is null or v_e is null then raise exception 'Önce e-postanızı onaylayıp giriş yapın.' using errcode = '42501'; end if;
  if not public._sifre_tamam() then raise exception 'Önce şifrenizi değiştirin.' using errcode = '42501'; end if;
  if length(trim(coalesce(p_ad, ''))) not between 3 and 120 then raise exception 'Kooperatifin adını yazın.' using errcode = '22023'; end if;
  if length(trim(coalesce(p_il, ''))) not between 2 and 40 or length(trim(coalesce(p_ilce, ''))) not between 2 and 40 then raise exception 'İl ve ilçeyi yazın.' using errcode = '22023'; end if;
  if length(trim(coalesce(p_yetkili_ad, ''))) not between 3 and 80 then raise exception 'Adınızı ve soyadınızı yazın.' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended('koop_olustur:' || auth.uid(), 0)); -- düğmeye iki kez basılırsa tek kooperatif açılır
  -- Kapatılmış kaydı olan da yeni kooperatif açamaz: kapatılan kooperatif yeniden kurularak kapatma aşılmaz
  if exists (select 1 from public.kooperatif_yetkilileri y where y.user_id = auth.uid() or y.eposta = v_e) then raise exception 'Hesabınız zaten bir kooperatife bağlı.' using errcode = '22023'; end if;
  insert into public.kooperatifler (ad, il, ilce, onay) values (trim(p_ad), trim(p_il), trim(p_ilce), 'yok') returning id into v_id;
  insert into public.kooperatif_yetkilileri (kooperatif_id, eposta, rol, ana, aktif, user_id, ad) values (v_id, v_e, 'yonetici', true, true, auth.uid(), trim(p_yetkili_ad));
  return v_id;
end $$;
revoke all on function public.kooperatif_olustur(text, text, text, text) from public, anon;
grant execute on function public.kooperatif_olustur(text, text, text, text) to authenticated;

-- ---------------- 2) Onay isteği ----------------
create or replace function public._koop_ana_mi(p_koop uuid) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
    where y.kooperatif_id = p_koop and k.aktif and y.aktif and y.ana and y.rol = 'yonetici' and public._yetkili_benim(y.user_id, y.eposta))
$$;
revoke all on function public._koop_ana_mi(uuid) from public, anon, authenticated;

-- Panelin okuduğu durum; ayrıntıyı yalnız ana yönetici görür
create or replace function public.kooperatif_onay_durumu(p_koop uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare v jsonb;
begin
  if not coalesce(public.kooperatif_yetkili_mi(p_koop), false) then raise exception 'Bu kooperatife erişiminiz yok.' using errcode = '42501'; end if;
  select jsonb_build_object('onay', k.onay) || case when public._koop_ana_mi(p_koop) then
      jsonb_build_object('ana', true, 'vergi_no', o.vergi_no, 'yetkili_ad', coalesce(o.yetkili_ad, (select y.ad from public.kooperatif_yetkilileri y where y.kooperatif_id = p_koop and y.ana limit 1)), 'telefon', o.telefon, 'cevap', o.cevap)
    else '{}'::jsonb end into v
  from public.kooperatifler k left join public.kooperatif_onay o on o.kooperatif_id = k.id where k.id = p_koop;
  return v;
end $$;
revoke all on function public.kooperatif_onay_durumu(uuid) from public, anon;
grant execute on function public.kooperatif_onay_durumu(uuid) to authenticated;

-- Telefon bildirimi: kaydı hiçbir zaman engellemez
create or replace function public._koop_onay_bildir(p_kisiler uuid[], p_kaynak text, p_baslik text, p_metin text, p_hedef text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare n int;
begin
  insert into public.push_anlik (user_id, kaynak, baslik, metin, hedef)
  select distinct u, left(p_kaynak, 200), left(p_baslik, 120), left(p_metin, 400), p_hedef from unnest(p_kisiler) u
   where exists (select 1 from public.push_abonelik a where a.user_id = u) on conflict (user_id, kaynak) do nothing;
  get diagnostics n = row_count;
  if n > 0 then perform public._push_anlik_tetikle(); end if;
exception when others then raise warning 'Kooperatif onay bildirimi yazılamadı: %', sqlerrm;
end $$;
revoke all on function public._koop_onay_bildir(uuid[], text, text, text, text) from public, anon, authenticated;

create or replace function public.kooperatif_onaya_gonder(p_koop uuid, p_vergi_no text, p_yetkili_ad text, p_telefon text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_tel text := regexp_replace(coalesce(p_telefon, ''), '[^0-9]', '', 'g'); v_no text := regexp_replace(coalesce(p_vergi_no, ''), '\s', '', 'g'); k public.kooperatifler; n int;
begin
  if not public._koop_ana_mi(p_koop) then raise exception 'Onay isteğini kooperatifin ana yöneticisi gönderir.' using errcode = '42501'; end if;
  if not public._vergi_no_gecerli(v_no) then raise exception 'Vergi numarası hatalı. 10 haneli numarayı vergi levhasından yazın.' using errcode = '22023'; end if;
  if length(trim(coalesce(p_yetkili_ad, ''))) not between 3 and 80 then raise exception 'Adınızı ve soyadınızı yazın.' using errcode = '22023'; end if;
  if v_tel ~ '^90[0-9]{10}$' then v_tel := '0' || substr(v_tel, 3); elsif v_tel ~ '^[1-9][0-9]{9}$' then v_tel := '0' || v_tel; end if;
  if v_tel !~ '^0[0-9]{10}$' then raise exception 'Telefonu 0 ile başlayarak 11 hane yazın.' using errcode = '22023'; end if;
  select * into k from public.kooperatifler where id = p_koop for update;
  if k.onay = 'onayli' then raise exception 'Kooperatifiniz zaten onaylı.' using errcode = '22023'; end if;
  if k.onay = 'bekliyor' then raise exception 'Onay isteğiniz bize ulaştı; sonucu bekleniyor.' using errcode = '22023'; end if;
  if coalesce((select gonderim from public.kooperatif_onay where kooperatif_id = p_koop), 0) >= 10 then raise exception 'Çok fazla istek gönderildi. Bizimle iletişime geçin.' using errcode = '22023'; end if;
  insert into public.kooperatif_onay as o (kooperatif_id, vergi_no, yetkili_ad, telefon) values (p_koop, v_no, trim(p_yetkili_ad), v_tel)
  on conflict (kooperatif_id) do update set vergi_no = excluded.vergi_no, yetkili_ad = excluded.yetkili_ad, telefon = excluded.telefon, cevap = null, sonuc_zamani = null, gonderim = o.gonderim + 1, gonderildi = now()
  returning gonderim into n;
  update public.kooperatifler set onay = 'bekliyor' where id = p_koop;
  perform public._koop_onay_bildir((select array_agg(user_id) from public.platform_admins), 'koop-onay:' || p_koop || ':' || n,
    'Kooperatif onay bekliyor', k.ad || ' (' || k.ilce || ' / ' || k.il || ') vergi numarasını yazdı. Yönetim sitesinden bakın.', '/yonetim');
end $$;
revoke all on function public.kooperatif_onaya_gonder(uuid, text, text, text) from public, anon;
grant execute on function public.kooperatif_onaya_gonder(uuid, text, text, text) to authenticated;

-- ---------------- 3) Platform yöneticisi ----------------
create or replace function public.platform_kooperatif_onaylari() returns table (kooperatif_id uuid, onay text, vergi_no text, yetkili_ad text, telefon text, cevap text, gonderildi timestamptz, ayni_vergi boolean)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ekran yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  return query select k.id, k.onay, o.vergi_no, o.yetkili_ad, o.telefon, o.cevap, o.gonderildi,
    exists (select 1 from public.kooperatif_onay d where d.vergi_no = o.vergi_no and d.kooperatif_id <> k.id)
  from public.kooperatifler k left join public.kooperatif_onay o on o.kooperatif_id = k.id;
end $$;
revoke all on function public.platform_kooperatif_onaylari() from public, anon;
grant execute on function public.platform_kooperatif_onaylari() to authenticated;

create or replace function public.platform_kooperatif_onay_sonuc(p_koop uuid, p_onay boolean, p_cevap text default null) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare k public.kooperatifler; o public.kooperatif_onay; v_kisi uuid[];
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu işlem yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  if p_onay is null then raise exception 'Onay veya ret seçin.' using errcode = '22023'; end if;
  select * into k from public.kooperatifler where id = p_koop for update;
  if k.id is null then raise exception 'Kooperatif bulunamadı.' using errcode = '22023'; end if;
  if k.onay <> 'bekliyor' then raise exception 'Bu kooperatifin bekleyen onay isteği yok.' using errcode = '22023'; end if;
  select * into o from public.kooperatif_onay where kooperatif_id = p_koop;
  perform pg_advisory_xact_lock(hashtextextended('koop_vergi:' || o.vergi_no, 0)); -- aynı numara iki kooperatifte birden onaylanmaz
  if p_onay and exists (select 1 from public.kooperatif_onay d join public.kooperatifler dk on dk.id = d.kooperatif_id where d.vergi_no = o.vergi_no and dk.id <> p_koop and dk.onay = 'onayli') then
    raise exception 'Bu vergi numarasıyla onaylanmış başka bir kooperatif var.' using errcode = '22023'; end if;
  if not p_onay and length(trim(coalesce(p_cevap, ''))) < 3 then raise exception 'Ret nedenini yazın; kooperatif bunu görür.' using errcode = '22023'; end if;
  update public.kooperatifler set onay = case when p_onay then 'onayli' else 'reddedildi' end where id = p_koop;
  update public.kooperatif_onay set cevap = case when p_onay then null else left(trim(p_cevap), 300) end, sonuc_zamani = now() where kooperatif_id = p_koop;
  select array_agg(y.user_id) into v_kisi from public.kooperatif_yetkilileri y where y.kooperatif_id = p_koop and y.aktif and y.rol = 'yonetici' and y.user_id is not null;
  perform public._koop_onay_bildir(v_kisi, 'koop-onay-sonuc:' || p_koop || ':' || o.gonderim, case when p_onay then 'Kooperatifiniz onaylandı' else 'Onay için düzeltme gerekiyor' end,
    case when p_onay then 'Süt alımına, yem ve cari kayıtlarına başlayabilirsiniz.' else left(trim(p_cevap), 300) end, '/kooperatif');
end $$;
revoke all on function public.platform_kooperatif_onay_sonuc(uuid, boolean, text) from public, anon;
grant execute on function public.platform_kooperatif_onay_sonuc(uuid, boolean, text) to authenticated;

-- ---------------- 4) Onaydan önce kapalı işlemler ----------------
create or replace function public._koop_onay_gerekli(p_koop uuid) returns void
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if exists (select 1 from public.kooperatifler where id = p_koop and onay <> 'onayli') then
    raise exception 'Kooperatifiniz henüz onaylanmadı. Bu işlem, vergi numaranızı yazıp onaya gönderdikten ve onaylandıktan sonra açılır.' using errcode = 'P0001';
  end if;
end $$;
revoke all on function public._koop_onay_gerekli(uuid) from public, anon, authenticated;

-- 90. dosyadaki işlev; onay denetimi eklendi
create or replace function public._koop_yazma_kontrol() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_koop uuid := coalesce(new.kooperatif_id, old.kooperatif_id);
begin
  -- Oturumsuz işler (hesap silme, gece temizliği) ve kooperatifin kendisi silinirken gelen silmeler durdurulmaz
  if auth.uid() is null or not exists (select 1 from public.kooperatifler where id = v_koop) then return coalesce(new, old); end if;
  if tg_table_name not in ('kooperatif_uyeleri', 'kooperatif_fiyatlari', 'kooperatif_yem_fiyatlari') then perform public._koop_onay_gerekli(v_koop); end if;
  if not (select e.yazma from public._koop_abonelik_etkin(v_koop) e) then
    raise exception 'Kooperatifinizin süresi doldu; panel salt okunur. Kayıtlarınız silinmez, görebilir ve Excel''e aktarabilirsiniz. Devam etmek için bizimle iletişime geçin.' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end $$;

-- Çiftçi hesabı, onaylanmamış kooperatife bağlanamaz
create or replace function public._koop_bag_onay() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if new.farm_id is not null and old.farm_id is distinct from new.farm_id and exists (select 1 from public.kooperatifler where id = new.kooperatif_id and onay <> 'onayli') then
    raise exception 'Bu kooperatifin hesabı henüz onaylanmadı. Onaylanınca bağlanabilirsiniz.' using errcode = 'P0001'; end if;
  return new;
end $$;
revoke all on function public._koop_bag_onay() from public, anon, authenticated;
drop trigger if exists kooperatif_uyeleri_bag_onay on public.kooperatif_uyeleri;
create trigger kooperatif_uyeleri_bag_onay before update of farm_id on public.kooperatif_uyeleri for each row execute function public._koop_bag_onay();

-- Çalışan hesabı ve sütçü daveti (kooperatifi açan ana yönetici hariç)
create or replace function public._koop_calisan_onay() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_table_name = 'kooperatif_yetkilileri' then if (to_jsonb(new) ->> 'ana')::boolean then return new; end if; end if;
  perform public._koop_onay_gerekli(new.kooperatif_id);
  return new;
end $$;
revoke all on function public._koop_calisan_onay() from public, anon, authenticated;
drop trigger if exists kooperatif_yetkilileri_onay on public.kooperatif_yetkilileri;
create trigger kooperatif_yetkilileri_onay before insert on public.kooperatif_yetkilileri for each row execute function public._koop_calisan_onay();
drop trigger if exists kooperatif_sutcu_davetleri_onay on public.kooperatif_sutcu_davetleri;
create trigger kooperatif_sutcu_davetleri_onay before insert on public.kooperatif_sutcu_davetleri for each row execute function public._koop_calisan_onay();

notify pgrst, 'reload schema';
