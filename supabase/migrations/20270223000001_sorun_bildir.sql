-- Agrovia 86. veritabanı dosyası (Sürüm 5.7) – "Sorun bildir" ve kendiliğinden hata kaydı.
-- (83–85 numaraları platform hazırlığı taslaklarına ayrıldı; bu dosya onlara bağlı değildir, 82. dosyadan sonra çalışır.)
-- * sorun_bildirimleri: kullanıcının yazdığı sorun ya da öneri. Yanına yalnız sayfa adı, sürüm ve cihaz türü eklenir; çiftlik kaydı eklenmez.
-- * hata_kayitlari: ekranda oluşan yazılım hatasının özeti. Kişi, işletme ve kayıt içeriği TUTULMAZ; aynı hata tek satırda sayılır.
-- * Tablolara doğrudan erişim yoktur. Kişi yalnız kendi bildirimlerini, platform yöneticisi hepsini görür.
-- * Saklama: hata kaydı 90 gün, kapanmış bildirim 1 yıl. Hesap silinince kişinin bildirimleri de silinir.
-- Var olan hiçbir tabloyu ve işlevi değiştirmez. Dosya çalıştırılmadan uygulama eskisi gibi çalışır (düğme görünmez). Tekrar çalıştırılabilir.

create table if not exists public.sorun_bildirimleri (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  tur text not null check (tur in ('sorun', 'oneri')),
  metin text not null check (length(metin) between 5 and 1000),
  sayfa text not null default '',
  surum text not null default '',
  cihaz text not null default '',
  durum text not null default 'yeni' check (durum in ('yeni', 'bakiliyor', 'cozuldu', 'kapandi')),
  cevap text check (length(cevap) <= 1000),
  cevap_zamani timestamptz,
  olusturma timestamptz not null default now(),
  guncelleme timestamptz not null default now()
);
create index if not exists sorun_bildirimleri_kisi_ix on public.sorun_bildirimleri (user_id, olusturma desc);
create index if not exists sorun_bildirimleri_durum_ix on public.sorun_bildirimleri (durum, olusturma desc);

create table if not exists public.hata_kayitlari (
  gun date not null default current_date,
  ad text not null, mesaj text not null default '', yer text not null default '', sayfa text not null default '', surum text not null default '', cihaz text not null default '',
  adet integer not null default 1,
  son timestamptz not null default now(),
  primary key (gun, ad, mesaj, yer, sayfa, surum, cihaz)
);
-- Yalnız günlük sınır için: kim kaç hata gönderdi. Hatanın kendisine bağlanmaz, iki günden eskisi silinir.
create table if not exists public.hata_hakki (
  user_id uuid not null references auth.users(id) on delete cascade, gun date not null default current_date, adet integer not null default 1, primary key (user_id, gun)
);
alter table public.sorun_bildirimleri enable row level security;
alter table public.hata_kayitlari enable row level security;
alter table public.hata_hakki enable row level security;
revoke all on public.sorun_bildirimleri, public.hata_kayitlari, public.hata_hakki from anon, authenticated;

-- Tarayıcının gönderdiği teknik bilgiye güvenilmez: beklenen biçimde değilse boş yazılır
create or replace function public._teknik_bilgi(p text, p_kalip text) returns text
language sql immutable set search_path = public, pg_temp as $$ select case when p ~ p_kalip then p else '' end $$;
revoke all on function public._teknik_bilgi(text, text) from public, anon, authenticated;

create or replace function public.sorun_bildir(p_id uuid, p_tur text, p_metin text, p_sayfa text, p_surum text, p_cihaz text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_metin text := trim(coalesce(p_metin, '')); v_eski record;
begin
  if auth.uid() is null then raise exception 'Önce giriş yapın.' using errcode = '42501'; end if;
  if p_id is null or p_tur is null or p_tur not in ('sorun', 'oneri') then raise exception 'Geçersiz istek.' using errcode = '22023'; end if;
  if length(v_metin) not between 5 and 1000 then raise exception 'Mesajınız 5 ile 1000 karakter arasında olmalı.' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 86)); -- aynı kişinin iki isteği sınırı birlikte geçemesin
  select s.user_id, s.tur, s.metin, s.durum into v_eski from public.sorun_bildirimleri s where s.id = p_id for update; -- yönetici o sırada incelemeye alamasın
  if found then
    if v_eski.user_id <> auth.uid() then raise exception 'Geçersiz istek.' using errcode = '22023'; end if;
    if v_eski.tur = p_tur and v_eski.metin = v_metin then return; end if; -- bağlantı koptu, aynı bildirim yeniden gönderildi
    -- İlk gönderimin cevabı kaybolmuş, kişi yazısını değiştirip yeniden göndermiş: son yazdığı geçerlidir
    if v_eski.durum <> 'yeni' then raise exception 'Bu bildirim incelemeye alınmış. Eklemek istediğinizi yeni bildirim olarak yazın.' using errcode = 'P0001'; end if;
    update public.sorun_bildirimleri set tur = p_tur, metin = v_metin, guncelleme = now() where id = p_id;
    return;
  end if;
  if (select count(*) from public.sorun_bildirimleri where user_id = auth.uid() and olusturma > now() - interval '1 day') >= 10 then
    raise exception 'Bugün çok sayıda bildirim gönderdiniz. Yarın yeniden deneyin ya da destek hattına yazın.' using errcode = 'P0001';
  end if;
  insert into public.sorun_bildirimleri (id, user_id, tur, metin, sayfa, surum, cihaz) values (p_id, auth.uid(), p_tur, v_metin,
    public._teknik_bilgi(p_sayfa, '^/[a-z0-9/_:-]{0,60}$'), public._teknik_bilgi(p_surum, '^[a-z0-9.-]{1,20}$'), public._teknik_bilgi(p_cihaz, '^[A-Za-z0-9 ,.-]{1,40}$'));
end $$;
revoke all on function public.sorun_bildir(uuid, text, text, text, text, text) from public, anon;
grant execute on function public.sorun_bildir(uuid, text, text, text, text, text) to authenticated;

create or replace function public.sorunlarim() returns table (id uuid, tur text, metin text, durum text, cevap text, cevap_zamani timestamptz, olusturma timestamptz)
language sql stable security definer set search_path = public, pg_temp as $$
  select s.id, s.tur, s.metin, s.durum, s.cevap, s.cevap_zamani, s.olusturma from public.sorun_bildirimleri s
   where s.user_id = auth.uid() order by s.olusturma desc limit 20 $$;
revoke all on function public.sorunlarim() from public, anon;
grant execute on function public.sorunlarim() to authenticated;

create or replace function public.hata_bildir(p_ad text, p_mesaj text, p_yer text, p_sayfa text, p_surum text, p_cihaz text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_adet integer;
begin
  if auth.uid() is null or p_ad is null or p_ad not in ('Hata', 'TypeError', 'ReferenceError', 'RangeError', 'SyntaxError', 'NotFoundError', 'InvalidStateError', 'QuotaExceededError', 'DataError', 'SecurityError', 'NotAllowedError') then return; end if;
  insert into public.hata_hakki (user_id) values (auth.uid())
    on conflict (user_id, gun) do update set adet = public.hata_hakki.adet + 1 returning adet into v_adet;
  if v_adet > 20 then return; end if;
  insert into public.hata_kayitlari (ad, mesaj, yer, sayfa, surum, cihaz) values (p_ad,
    public._teknik_bilgi(p_mesaj, '^[A-Za-z ]{1,60}$'), public._teknik_bilgi(p_yer, '^[A-Za-z0-9_.-]{1,60}:[0-9]{1,7}(:[0-9]{1,7})?$'),
    public._teknik_bilgi(p_sayfa, '^/[a-z0-9/_:-]{0,60}$'), public._teknik_bilgi(p_surum, '^[a-z0-9.-]{1,20}$'), public._teknik_bilgi(p_cihaz, '^[A-Za-z0-9 ,.-]{1,40}$'))
    on conflict (gun, ad, mesaj, yer, sayfa, surum, cihaz) do update set adet = public.hata_kayitlari.adet + 1, son = now();
end $$;
revoke all on function public.hata_bildir(text, text, text, text, text, text) from public, anon;
grant execute on function public.hata_bildir(text, text, text, text, text, text) to authenticated;

-- Yönetici: bildirimler. Cevap verebilmek için kişinin adı ve işletme adı gelir; işletmenin kayıtları gelmez.
drop function if exists public.platform_sorunlar();
create function public.platform_sorunlar() returns table (
  id uuid, tur text, metin text, sayfa text, surum text, cihaz text, durum text, cevap text, olusturma timestamptz, kisi text, isletme text, toplam bigint)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ekran yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  -- Açık ve biten bildirimlerin her birinden en yeni 200'ü; "toplam" o bölümdeki gerçek sayıdır
  return query
  select s.id, s.tur, s.metin, s.sayfa, s.surum, s.cihaz, s.durum, s.cevap, s.olusturma, coalesce((select m.ad_soyad from public.farm_members m where m.user_id = s.user_id and m.aktif and m.ad_soyad is not null order by m.created_at limit 1), (select u.raw_user_meta_data ->> 'ad_soyad' from auth.users u where u.id = s.user_id))::text,
    (select string_agg(x.ad, ', ' order by x.ad) from (
       select f.ad from public.farm_members m join public.farms f on f.id = m.farm_id where m.user_id = s.user_id and m.aktif
       union select k.ad from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id where y.user_id = s.user_id and y.aktif) x)::text, s.toplam
  from (select b.*, row_number() over w sira, count(*) over (partition by b.durum in ('cozuldu', 'kapandi')) toplam from public.sorun_bildirimleri b
    window w as (partition by b.durum in ('cozuldu', 'kapandi') order by b.olusturma desc)) s
  where s.sira <= 200 order by s.olusturma desc;
end $$;
revoke all on function public.platform_sorunlar() from public, anon;
grant execute on function public.platform_sorunlar() to authenticated;

create or replace function public.platform_sorun_guncelle(p_id uuid, p_durum text, p_cevap text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_cevap text := nullif(trim(coalesce(p_cevap, '')), '');
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu işlem yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  if p_durum is null or p_durum not in ('yeni', 'bakiliyor', 'cozuldu', 'kapandi') or length(v_cevap) > 1000 then raise exception 'Geçersiz istek.' using errcode = '22023'; end if;
  update public.sorun_bildirimleri set durum = p_durum, guncelleme = now(),
    cevap_zamani = case when v_cevap is null then null when v_cevap is distinct from cevap then now() else cevap_zamani end, cevap = v_cevap where id = p_id;
  if not found then raise exception 'Bildirim bulunamadı.' using errcode = 'P0002'; end if;
end $$;
revoke all on function public.platform_sorun_guncelle(uuid, text, text) from public, anon;
grant execute on function public.platform_sorun_guncelle(uuid, text, text) to authenticated;

create or replace function public.platform_hatalar() returns table (ad text, mesaj text, yer text, sayfa text, surum text, adet bigint, cihazlar text, son timestamptz)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ekran yalnız platform yöneticisi içindir.' using errcode = '42501'; end if;
  return query
  select h.ad, h.mesaj, h.yer, h.sayfa, h.surum, sum(h.adet)::bigint, string_agg(distinct nullif(h.cihaz, ''), ', '), max(h.son)
    from public.hata_kayitlari h where h.gun > current_date - 14 group by h.ad, h.mesaj, h.yer, h.sayfa, h.surum order by max(h.son) desc limit 100;
end $$;
revoke all on function public.platform_hatalar() from public, anon;
grant execute on function public.platform_hatalar() to authenticated;

-- Aydınlatma metnindeki saklama süreleri: her gece kendiliğinden silinir (kimse bildirim göndermese de)
create or replace function public.sorun_temizle() returns void language sql security definer set search_path = public, pg_temp as $$
  delete from public.sorun_bildirimleri where durum in ('cozuldu', 'kapandi') and guncelleme < now() - interval '364 days';
  delete from public.hata_kayitlari where gun < current_date - 88;
  delete from public.hata_hakki where gun < current_date - 2;
$$;
revoke all on function public.sorun_temizle() from public, anon, authenticated;
do $$ begin
  if exists (select 1 from cron.job where jobname = 'agrovia-sorun-temizle') then perform cron.unschedule('agrovia-sorun-temizle'); end if;
  perform cron.schedule('agrovia-sorun-temizle', '20 1 * * *', 'select public.sorun_temizle()');
end $$;

notify pgrst, 'reload schema';
