-- =====================================================================
-- Agrovia 38. veritabanı dosyası (Sürüm 3.94) – kooperatif deposu, yem satışı, üye carisi ve tank doluluğu
-- (Bölüm 43.5.8, 43.5.9; 43.5.13 adım 4'ün ilk kısmı)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 37. dosyadan SONRA çalıştırın
-- (eski kooperatif dosyalarından 30. veya 34. dosyayı sonradan yeniden çalıştırırsanız bu dosyayı da bir kez daha çalıştırın).
--
-- 1) Depo: kooperatifin yem listesindeki her kalemin depo stoğu. Fabrikadan alış, fire, sayım ve düzeltme hareketleri;
--    stok = son sayımda sayılan + sayımdan sonraki hareketler. Kritik stok seviyesi (yalnız kooperatif görür).
-- 2) Yem satışı: üye, yem, miktar, birim fiyat (liste fiyatı önerilir), ödeme (cariye / peşin), teslim (depodan / araçla).
--    Satış depodan düşer; cariye yazılan satış üyenin carisine borç olarak geçer. Satış silinmez, gerekçeyle iptal
--    edilir; iptalde depo ve cari de geri alınır.
-- 3) Üye carisi: devreden bakiye, tahsilat, ödeme, avans, kesinti (aidat, stopaj…) ve düzeltme kayıtları. Süt bedeli
--    ayrıca yazılmaz: süt alımından ve o ayın fiyatından hesaplanır (Aylık hesap ile aynı). Para kaydı silinmez,
--    gerekçeyle iptal edilir. Cari başlangıç tarihinden (varsayılan: ilk süt kaydının ayı) itibaren tutulur.
-- 4) Tank doluluğu: çiftlik SAHİBİ Ayarlar › Kooperatifim'de izin verirse kooperatif o çiftliğin tahmini tank
--    miktarını ve kapasitesini görür (süt toplayıcı yalnız kendisine atanan üyelerinkini). Çiftliğin başka hiçbir kaydı
--    görünmez. İzin o bağlantıya özeldir; bağlantı kaldırılınca kapanır; kooperatif izni kendisi açamaz.
--    Ayrıca kooperatif, çiftçinin "kooperatif sütü karneme kendiliğinden yazılsın" ayarını da artık değiştiremez.
-- Yetki: depo, satış ve cari yalnız kooperatif YÖNETİCİSİNDE; süt toplayıcı ve çiftçi görmez.
-- Kayıtlar yalnız bu dosyadaki işlevlerle yazılır (tablolara doğrudan yazma kapalı).
-- Uygulama bu dosya çalıştırılmadan da eskisi gibi çalışır (Depo ve Finans bölümleri "SQL eki gerekli" yazar).
-- =====================================================================

do $$ begin
  if to_regprocedure('public.kooperatif_yonetici_mi(uuid)') is null or to_regprocedure('public.koop_uye_erisim_mi(uuid,uuid)') is null then
    raise exception 'Önce 37. dosyayı (20270105000001_kooperatif_calisan.sql) çalıştırın, sonra bu dosyayı.';
  end if;
  if to_regclass('public.kooperatif_yem_fiyatlari') is null then
    raise exception 'Önce 36. dosyayı (20270104000001_kooperatif_yem.sql) çalıştırın.';
  end if;
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'kooperatif_uyeleri' and column_name = 'bagli_sut') then
    raise exception 'Önce 34. dosyayı (20270102000001_kooperatif_4.sql) çalıştırın.';
  end if;
end $$;

-- ---------------- 1) Üye kaydının korunan alanları ----------------
alter table public.kooperatif_uyeleri add column if not exists tank_paylas boolean not null default false;
-- Tank değişince kooperatif ekranı (canlı) yenilensin diye güncellenir; çiftliğin başka bilgisi taşınmaz
alter table public.kooperatif_uyeleri add column if not exists tank_degisim timestamptz;
create index if not exists kooperatif_uyeleri_farm on public.kooperatif_uyeleri (farm_id) where farm_id is not null;

-- Kooperatif çalışanı bağlantıyı, davet kodunu, çiftçinin karne ayarını ve tank iznini değiştiremez (yalnız çiftçinin işlevleri)
create or replace function public._koop_uye_koru() returns trigger language plpgsql as $$
begin
  if current_user = 'authenticated' then
    if tg_op = 'INSERT' then
      new.farm_id := null; new.davet_kodu := public._koop_davet_kodu_bicim();
      new.bagli_sut := false; new.tank_paylas := false; new.tank_degisim := null;
    else
      new.farm_id := old.farm_id; new.davet_kodu := old.davet_kodu; new.kooperatif_id := old.kooperatif_id;
      new.bagli_sut := old.bagli_sut; new.tank_paylas := old.tank_paylas; new.tank_degisim := old.tank_degisim;
    end if;
  end if;
  -- Bağlantı değişince (çiftçi ayrıldı, başka çiftlik bağlandı, çiftlik silindi) tank izni kapanır
  if tg_op = 'UPDATE' and new.farm_id is distinct from old.farm_id then new.tank_paylas := false; end if;
  return new;
end $$;
drop trigger if exists kooperatif_uye_koru on public.kooperatif_uyeleri;
create trigger kooperatif_uye_koru before insert or update on public.kooperatif_uyeleri for each row execute function public._koop_uye_koru();

-- ---------------- 2) Tank doluluğu paylaşımı ----------------
-- Çiftlik sahibi izni açar/kapatır
create or replace function public.ciftci_tank_paylas(p_uye uuid, p_acik boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_farm uuid;
begin
  select farm_id into v_farm from public.kooperatif_uyeleri where id = p_uye;
  if v_farm is null then raise exception 'Bu kooperatif kaydı çiftliğinize bağlı değil.' using errcode = '42501'; end if;
  if not exists (select 1 from public.farm_members m where m.farm_id = v_farm and m.user_id = auth.uid() and m.rol = 'sahip' and m.aktif) then
    raise exception 'Bu ayarı yalnız çiftlik sahibi değiştirebilir.' using errcode = '42501';
  end if;
  update public.kooperatif_uyeleri set tank_paylas = coalesce(p_acik, false), tank_degisim = now() where id = p_uye and farm_id = v_farm;
end $$;
revoke all on function public.ciftci_tank_paylas(uuid, boolean) from public, anon;
grant execute on function public.ciftci_tank_paylas(uuid, boolean) to authenticated;

-- Çiftçinin üyelik listesi tank iznini de döndürür (dönüş tipi değiştiği için önce kaldırılır)
drop function if exists public.ciftci_kooperatiflerim(uuid);
create function public.ciftci_kooperatiflerim(p_farm uuid) returns table (uye_id uuid, kooperatif text, il text, ilce text, uye_no text, ad text, bagli_sut boolean, tank_paylas boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.farm_members m where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif) then
    raise exception 'Bu çiftliğe erişiminiz yok.' using errcode = '42501';
  end if;
  return query select ku.id, k.ad, k.il, k.ilce, ku.uye_no, ku.ad, ku.bagli_sut, ku.tank_paylas from public.kooperatif_uyeleri ku
    join public.kooperatifler k on k.id = ku.kooperatif_id where ku.farm_id = p_farm and k.aktif order by k.ad;
end $$;
revoke all on function public.ciftci_kooperatiflerim(uuid) from public, anon;
grant execute on function public.ciftci_kooperatiflerim(uuid) to authenticated;

-- Çiftlikte süt günü, teslimat veya tank sayımı değişince izinli bağlantının "tank_degisim" zamanı güncellenir.
-- Aynı işlem içinde bir kez yazılır; hata olursa çiftliğin kaydı asla engellenmez.
create or replace function public._koop_tank_haber() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_farm uuid;
begin
  if tg_op = 'DELETE' then v_farm := old.farm_id; else v_farm := new.farm_id; end if;
  begin
    update public.kooperatif_uyeleri set tank_degisim = now()
    where farm_id = v_farm and tank_paylas and tank_degisim is distinct from now();
  exception when others then null;
  end;
  return null;
end $$;
revoke all on function public._koop_tank_haber() from public, anon, authenticated;
drop trigger if exists milk_days_koop_tank on public.milk_days;
create trigger milk_days_koop_tank after insert or update or delete on public.milk_days for each row execute function public._koop_tank_haber();
drop trigger if exists milk_deliveries_koop_tank on public.milk_deliveries;
create trigger milk_deliveries_koop_tank after insert or update or delete on public.milk_deliveries for each row execute function public._koop_tank_haber();
drop trigger if exists farm_settings_koop_tank on public.farm_settings;
create trigger farm_settings_koop_tank after update of tank_sayim_zamani, tank_sayim_l, tank_kapasite_l on public.farm_settings
  for each row execute function public._koop_tank_haber();

-- Kooperatifin gördüğü: izin veren bağlı üyelerin tahmini tank miktarı (L), kapasitesi ve son kayıt zamanı.
-- Yönetici bütün üyelerinkini, süt toplayıcı yalnız kendisine atananlarınkini görür.
create or replace function public.koop_uye_tanklari(p_koop uuid)
returns table (uye_id uuid, tank_l numeric, kapasite_l numeric, sayim_zamani timestamptz, son_kayit timestamptz, son_gun date)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.kooperatif_yetkili_mi(p_koop) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  return query
  select u.id, round(t.tank_l, 1), coalesce(s.tank_kapasite_l, 1500)::numeric, s.tank_sayim_zamani,
    greatest(s.tank_sayim_zamani,
      (select max(coalesce(d.updated_at, d.created_at)) from public.milk_days d where d.farm_id = u.farm_id),
      (select max(x.created_at) from public.milk_deliveries x where x.farm_id = u.farm_id)),
    (select max(d.tarih) from public.milk_days d where d.farm_id = u.farm_id)
  from public.kooperatif_uyeleri u
  join public.v_tank t on t.farm_id = u.farm_id
  left join public.farm_settings s on s.farm_id = u.farm_id
  where u.kooperatif_id = p_koop and u.aktif and u.farm_id is not null and u.tank_paylas
    and public.koop_uye_erisim_mi(p_koop, u.id);
end $$;
revoke all on function public.koop_uye_tanklari(uuid) from public, anon;
grant execute on function public.koop_uye_tanklari(uuid) to authenticated;

-- ---------------- 3) Kooperatif ayarları (cari başlangıcı) ----------------
create table if not exists public.kooperatif_ayarlari (
  kooperatif_id uuid primary key references public.kooperatifler(id) on delete cascade,
  cari_baslangic date,
  guncelleme timestamptz not null default now()
);
alter table public.kooperatif_ayarlari enable row level security;
revoke all on public.kooperatif_ayarlari from anon, authenticated;
grant select on public.kooperatif_ayarlari to authenticated;
drop policy if exists koop_ayar_oku on public.kooperatif_ayarlari;
create policy koop_ayar_oku on public.kooperatif_ayarlari for select to authenticated using (public.kooperatif_yonetici_mi(kooperatif_id));

-- Cari başlangıcı: ayarlanmışsa o tarih; yoksa ilk süt kaydının ayının ilk günü (kayıt yoksa bu ayın ilk günü)
create or replace function public._koop_cari_baslangic(p_koop uuid) returns date
language sql stable security definer set search_path = public as $$
  select coalesce((select a.cari_baslangic from public.kooperatif_ayarlari a where a.kooperatif_id = p_koop),
                  date_trunc('month', coalesce((select min(s.tarih) from public.kooperatif_sut s where s.kooperatif_id = p_koop), public._tr_bugun()))::date)
$$;
revoke all on function public._koop_cari_baslangic(uuid) from public, anon, authenticated;

-- İlk para kaydında başlangıç sabitlenir (sonradan eski süt girilse bile başlangıç kaymaz)
create or replace function public._koop_cari_sabitle(p_koop uuid) returns date
language plpgsql security definer set search_path = public as $$
declare v_bas date := public._koop_cari_baslangic(p_koop);
begin
  insert into public.kooperatif_ayarlari (kooperatif_id, cari_baslangic) values (p_koop, v_bas)
  on conflict (kooperatif_id) do update set cari_baslangic = coalesce(public.kooperatif_ayarlari.cari_baslangic, excluded.cari_baslangic);
  return public._koop_cari_baslangic(p_koop);
end $$;
revoke all on function public._koop_cari_sabitle(uuid) from public, anon, authenticated;

-- Türkçe sayı yazımı: binlik nokta, ondalık virgül (ör. 1.250,00); p_ondalik null ise gereksiz sıfırlar atılır (12,5)
create or replace function public._tr_sayi(p numeric, p_ondalik int default null) returns text
language sql immutable set search_path = public as $$
  select case when p_ondalik is null
    then replace(replace(replace(rtrim(rtrim(to_char(p, 'FM999,999,999,990.99'), '0'), '.'), ',', '#'), '.', ','), '#', '.')
    else replace(replace(replace(to_char(round(p, p_ondalik), 'FM999,999,999,990.' || repeat('0', greatest(p_ondalik, 1))), ',', '#'), '.', ','), '#', '.') end
$$;
revoke all on function public._tr_sayi(numeric, int) from public, anon, authenticated;

-- ---------------- 4) Yem satışı ----------------
create table if not exists public.kooperatif_yem_satis (
  id uuid primary key default gen_random_uuid(),
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  uye_id uuid not null references public.kooperatif_uyeleri(id),
  yem_id uuid not null references public.kooperatif_yem_fiyatlari(id),
  yem_ad text not null,
  birim text not null check (birim in ('torba', 'kg', 'balya')),
  torba_kg numeric(5,1),
  tarih date not null,
  miktar numeric(12,2) not null check (miktar > 0 and miktar < 1000000),
  birim_fiyat numeric(12,2) not null check (birim_fiyat > 0 and birim_fiyat < 1000000),
  tutar numeric(14,2) generated always as (round(miktar * birim_fiyat, 2)) stored,
  odeme text not null check (odeme in ('cari', 'pesin')),
  teslim text not null default 'depo' check (teslim in ('depo', 'arac')),
  aciklama text check (aciklama is null or length(aciklama) <= 200),
  -- 'bekliyor' ve 'itiraz' çiftçinin teslim onayı (sonraki adım) içindir
  durum text not null default 'teslim' check (durum in ('bekliyor', 'teslim', 'itiraz', 'iptal')),
  olusturan uuid default auth.uid(),
  olusturan_ad text,
  zaman timestamptz not null default now(),
  iptal_zaman timestamptz,
  iptal_eden_ad text,
  iptal_gerekce text check (iptal_gerekce is null or length(iptal_gerekce) <= 200)
);
create index if not exists kooperatif_yem_satis_koop on public.kooperatif_yem_satis (kooperatif_id, tarih);
create index if not exists kooperatif_yem_satis_uye on public.kooperatif_yem_satis (uye_id, tarih);
create index if not exists kooperatif_yem_satis_yem on public.kooperatif_yem_satis (yem_id);

-- ---------------- 5) Depo ----------------
create table if not exists public.kooperatif_depo_hareket (
  id uuid primary key default gen_random_uuid(),
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  yem_id uuid not null references public.kooperatif_yem_fiyatlari(id),
  tarih date not null,
  tur text not null check (tur in ('alis', 'satis', 'iade', 'fire', 'sayim', 'duzeltme')),
  -- İşaretli miktar (kalemin biriminde): + depoya giren, − çıkan. Sayımda: sayılan − sayım anındaki stok (bilgi için)
  miktar numeric(12,2) not null check (abs(miktar) < 10000000),
  sayilan numeric(12,2) check (sayilan is null or (sayilan >= 0 and sayilan < 10000000)),
  birim_maliyet numeric(12,2) check (birim_maliyet is null or (birim_maliyet > 0 and birim_maliyet < 1000000)),
  aciklama text check (aciklama is null or length(aciklama) <= 200),
  satis_id uuid references public.kooperatif_yem_satis(id),
  olusturan uuid default auth.uid(),
  olusturan_ad text,
  zaman timestamptz not null default now(),
  iptal boolean not null default false,
  iptal_zaman timestamptz,
  iptal_eden_ad text,
  iptal_gerekce text check (iptal_gerekce is null or length(iptal_gerekce) <= 200),
  constraint kooperatif_depo_sayim check ((tur = 'sayim') = (sayilan is not null)),
  constraint kooperatif_depo_sifir check (tur = 'sayim' or miktar <> 0),
  constraint kooperatif_depo_giris check (tur not in ('alis', 'iade') or miktar > 0),
  constraint kooperatif_depo_cikis check (tur not in ('satis', 'fire') or miktar < 0),
  constraint kooperatif_depo_satis check ((tur = 'satis') = (satis_id is not null))
);
create index if not exists kooperatif_depo_hareket_yem on public.kooperatif_depo_hareket (yem_id, tarih, zaman);
create index if not exists kooperatif_depo_hareket_koop on public.kooperatif_depo_hareket (kooperatif_id, tarih);
create index if not exists kooperatif_depo_hareket_satis on public.kooperatif_depo_hareket (satis_id) where satis_id is not null;

-- Kritik stok seviyesi (bağlı çiftçiler yem listesini okuyabildiği için ayrı tabloda; yalnız yönetici görür)
create table if not exists public.kooperatif_depo_ayar (
  yem_id uuid primary key references public.kooperatif_yem_fiyatlari(id) on delete cascade,
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  kritik_stok numeric(12,2) check (kritik_stok is null or (kritik_stok >= 0 and kritik_stok < 10000000))
);

-- Bir kalemin (p_tarih, p_zaman) anındaki stoğu: o andan önceki son sayımda sayılan + sayımla o an arasındaki hareketler
create or replace function public._koop_depo_stok_an(p_yem uuid, p_tarih date, p_zaman timestamptz) returns numeric
language sql stable security definer set search_path = public as $$
  with s as (
    select h.tarih, h.zaman, h.sayilan from public.kooperatif_depo_hareket h
    where h.yem_id = p_yem and h.tur = 'sayim' and not h.iptal and (h.tarih, h.zaman) < (p_tarih, p_zaman)
    order by h.tarih desc, h.zaman desc limit 1)
  select coalesce((select s.sayilan from s), 0)
    + coalesce((select sum(h.miktar) from public.kooperatif_depo_hareket h
                where h.yem_id = p_yem and not h.iptal and h.tur <> 'sayim' and (h.tarih, h.zaman) <= (p_tarih, p_zaman)
                  and (not exists (select 1 from s) or (h.tarih, h.zaman) > (select s.tarih, s.zaman from s))), 0)
$$;
revoke all on function public._koop_depo_stok_an(uuid, date, timestamptz) from public, anon, authenticated;
create or replace function public._koop_depo_stok(p_yem uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select public._koop_depo_stok_an(p_yem, 'infinity'::date, 'infinity'::timestamptz)
$$;
revoke all on function public._koop_depo_stok(uuid) from public, anon, authenticated;

-- Depo özeti: her kalemin stoğu, kritik seviyesi, son sayımı, son alışı ve son 30 günde satılan miktar
create or replace function public.koop_depo_ozet(p_koop uuid)
returns table (yem_id uuid, stok numeric, kritik_stok numeric, sayim_tarih date, sayim_miktar numeric, son_alis date, son30_satis numeric, hareket bigint)
language plpgsql stable security definer set search_path = public as $$
declare v_bugun date := public._tr_bugun();
begin
  perform public._koop_yonetici_sart(p_koop);
  return query
  select y.id, public._koop_depo_stok(y.id), a.kritik_stok, sy.tarih, sy.sayilan,
    (select max(h.tarih) from public.kooperatif_depo_hareket h where h.yem_id = y.id and h.tur = 'alis' and not h.iptal),
    coalesce((select -sum(h.miktar) from public.kooperatif_depo_hareket h where h.yem_id = y.id and h.tur = 'satis' and not h.iptal and h.tarih > v_bugun - 30), 0),
    (select count(*) from public.kooperatif_depo_hareket h where h.yem_id = y.id)
  from public.kooperatif_yem_fiyatlari y
  left join public.kooperatif_depo_ayar a on a.yem_id = y.id
  left join lateral (select h.tarih, h.sayilan from public.kooperatif_depo_hareket h
                     where h.yem_id = y.id and h.tur = 'sayim' and not h.iptal order by h.tarih desc, h.zaman desc limit 1) sy on true
  where y.kooperatif_id = p_koop
  order by y.sira, y.ad;
end $$;
revoke all on function public.koop_depo_ozet(uuid) from public, anon;
grant execute on function public.koop_depo_ozet(uuid) to authenticated;

-- Tarih kuralı: ileri tarih olmaz, en çok bir yıl geri
create or replace function public._koop_para_tarih(p_tarih date) returns date
language plpgsql stable security definer set search_path = public as $$
begin
  if p_tarih is null then return public._tr_bugun(); end if;
  if p_tarih > public._tr_bugun() then raise exception 'İleri bir tarihe kayıt girilemez.' using errcode = '22023'; end if;
  if p_tarih < public._tr_bugun() - 366 then raise exception 'Bir yıldan eski tarihe kayıt girilemez.' using errcode = '22023'; end if;
  return p_tarih;
end $$;
revoke all on function public._koop_para_tarih(date) from public, anon, authenticated;

-- Depo hareketi: 'alis' (fabrikadan alış, + miktar), 'fire' (kayıp, miktar pozitif yazılır, stoktan düşer),
-- 'sayim' (sayılan miktar; stok bu sayıya eşitlenir), 'duzeltme' (işaretli miktar). Dönüş: hareket id'si
create or replace function public.koop_depo_hareket_ekle(p_koop uuid, p_yem uuid, p_tur text, p_miktar numeric, p_tarih date,
  p_birim_maliyet numeric default null, p_aciklama text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_tarih date; v_miktar numeric; v_sayilan numeric; v_zaman timestamptz := clock_timestamp();
  v_acik text := nullif(left(trim(coalesce(p_aciklama, '')), 200), '');
begin
  perform public._koop_yonetici_sart(p_koop);
  if not exists (select 1 from public.kooperatif_yem_fiyatlari where id = p_yem and kooperatif_id = p_koop) then
    raise exception 'Yem bulunamadı.' using errcode = 'P0002';
  end if;
  v_tarih := public._koop_para_tarih(p_tarih);
  if p_miktar is null or abs(p_miktar) >= 10000000 then raise exception 'Miktarı yazın.' using errcode = '22023'; end if;
  p_miktar := round(p_miktar, 2);
  if p_tur = 'alis' then
    if p_miktar <= 0 then raise exception 'Alış miktarı sıfırdan büyük olmalı.' using errcode = '22023'; end if;
    v_miktar := p_miktar;
  elsif p_tur = 'fire' then
    if p_miktar <= 0 then raise exception 'Fire miktarı sıfırdan büyük olmalı.' using errcode = '22023'; end if;
    v_miktar := -p_miktar;
  elsif p_tur = 'duzeltme' then
    if p_miktar = 0 then raise exception 'Düzeltme miktarı sıfır olamaz.' using errcode = '22023'; end if;
    if v_acik is null then raise exception 'Düzeltmenin nedenini yazın.' using errcode = '22023'; end if;
    v_miktar := p_miktar;
  elsif p_tur = 'sayim' then
    if p_miktar < 0 then raise exception 'Sayılan miktar eksi olamaz.' using errcode = '22023'; end if;
    v_sayilan := p_miktar;
    v_miktar := v_sayilan - public._koop_depo_stok_an(p_yem, v_tarih, v_zaman);
  else
    raise exception 'Hareket türü alış, fire, sayım veya düzeltme olmalı.' using errcode = '22023';
  end if;
  if p_tur = 'alis' and p_birim_maliyet is not null and (p_birim_maliyet <= 0 or p_birim_maliyet >= 1000000) then
    raise exception 'Alış fiyatı geçersiz.' using errcode = '22023';
  end if;
  insert into public.kooperatif_depo_hareket (kooperatif_id, yem_id, tarih, tur, miktar, sayilan, birim_maliyet, aciklama, olusturan_ad, zaman)
  values (p_koop, p_yem, v_tarih, p_tur, v_miktar, v_sayilan, case when p_tur = 'alis' then p_birim_maliyet end, v_acik,
          public._koop_gorunen_ad(p_koop), v_zaman)
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.koop_depo_hareket_ekle(uuid, uuid, text, numeric, date, numeric, text) from public, anon;
grant execute on function public.koop_depo_hareket_ekle(uuid, uuid, text, numeric, date, numeric, text) to authenticated;

-- Yanlış girilen depo hareketini iptal eder (silinmez). Satış hareketi satışla birlikte iptal edilir.
create or replace function public.koop_depo_hareket_iptal(p_id uuid, p_gerekce text) returns void
language plpgsql security definer set search_path = public as $$
declare h record; v_g text := nullif(left(trim(coalesce(p_gerekce, '')), 200), '');
begin
  select * into h from public.kooperatif_depo_hareket where id = p_id for update;
  if not found then raise exception 'Kayıt bulunamadı.' using errcode = 'P0002'; end if;
  perform public._koop_yonetici_sart(h.kooperatif_id);
  if h.iptal then raise exception 'Bu kayıt zaten iptal edilmiş.' using errcode = '22023'; end if;
  if h.tur in ('satis', 'iade') then raise exception 'Satış kaydını Satışlar listesinden iptal edin.' using errcode = '22023'; end if;
  if v_g is null or length(v_g) < 3 then raise exception 'İptal gerekçesini yazın.' using errcode = '22023'; end if;
  update public.kooperatif_depo_hareket set iptal = true, iptal_zaman = now(), iptal_eden_ad = public._koop_gorunen_ad(h.kooperatif_id), iptal_gerekce = v_g
  where id = p_id;
end $$;
revoke all on function public.koop_depo_hareket_iptal(uuid, text) from public, anon;
grant execute on function public.koop_depo_hareket_iptal(uuid, text) to authenticated;

-- Kritik stok seviyesi (boş: uyarı yok)
create or replace function public.koop_depo_kritik(p_yem uuid, p_kritik numeric) returns void
language plpgsql security definer set search_path = public as $$
declare v_koop uuid;
begin
  select kooperatif_id into v_koop from public.kooperatif_yem_fiyatlari where id = p_yem;
  if v_koop is null then raise exception 'Yem bulunamadı.' using errcode = 'P0002'; end if;
  perform public._koop_yonetici_sart(v_koop);
  if p_kritik is not null and (p_kritik < 0 or p_kritik >= 10000000) then raise exception 'Kritik stok seviyesi geçersiz.' using errcode = '22023'; end if;
  insert into public.kooperatif_depo_ayar (yem_id, kooperatif_id, kritik_stok) values (p_yem, v_koop, round(p_kritik, 2))
  on conflict (yem_id) do update set kritik_stok = excluded.kritik_stok;
end $$;
revoke all on function public.koop_depo_kritik(uuid, numeric) from public, anon;
grant execute on function public.koop_depo_kritik(uuid, numeric) to authenticated;

-- ---------------- 6) Üye carisi ----------------
-- Tutar üyenin gözünden işaretlidir: + kooperatif üyeye borçlanır (tahsilat, alacaklı devreden),
-- − üye borçlanır veya alacağı azalır (yem, ödeme, avans, kesinti). Süt bedeli burada tutulmaz (hesaplanır).
create table if not exists public.kooperatif_cari (
  id uuid primary key default gen_random_uuid(),
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  uye_id uuid not null references public.kooperatif_uyeleri(id),
  tarih date not null,
  tur text not null check (tur in ('acilis', 'yem', 'tahsilat', 'odeme', 'avans', 'kesinti', 'duzeltme')),
  tutar numeric(14,2) not null check (tutar <> 0 and abs(tutar) < 100000000),
  aciklama text check (aciklama is null or length(aciklama) <= 200),
  satis_id uuid references public.kooperatif_yem_satis(id),
  olusturan uuid default auth.uid(),
  olusturan_ad text,
  zaman timestamptz not null default now(),
  iptal boolean not null default false,
  iptal_zaman timestamptz,
  iptal_eden_ad text,
  iptal_gerekce text check (iptal_gerekce is null or length(iptal_gerekce) <= 200),
  constraint kooperatif_cari_eksi check (tur not in ('yem', 'odeme', 'avans', 'kesinti') or tutar < 0),
  constraint kooperatif_cari_arti check (tur <> 'tahsilat' or tutar > 0),
  constraint kooperatif_cari_satis check ((tur = 'yem') = (satis_id is not null))
);
create index if not exists kooperatif_cari_uye on public.kooperatif_cari (uye_id, tarih);
create index if not exists kooperatif_cari_koop on public.kooperatif_cari (kooperatif_id, tarih);
create unique index if not exists kooperatif_cari_satis_tek on public.kooperatif_cari (satis_id) where satis_id is not null;
-- Bir üyenin geçerli tek devreden bakiyesi olur (değiştirmek için eskisi iptal edilir)
create unique index if not exists kooperatif_cari_acilis_tek on public.kooperatif_cari (uye_id) where tur = 'acilis' and not iptal;

-- Satır güvenliği: yalnız yönetici okur; hiç kimse doğrudan yazamaz (işlevler yazar)
do $$
declare t text;
begin
  foreach t in array array['kooperatif_yem_satis', 'kooperatif_depo_hareket', 'kooperatif_depo_ayar', 'kooperatif_cari'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format('drop policy if exists koop_para_oku on public.%I', t);
    execute format('create policy koop_para_oku on public.%I for select to authenticated using (public.kooperatif_yonetici_mi(kooperatif_id))', t);
  end loop;
end $$;

-- Yem satışı: depodan düşer; ödeme 'cari' ise üyenin carisine borç yazılır. Dönüş: satış id'si
create or replace function public.koop_yem_sat(p_koop uuid, p_uye uuid, p_yem uuid, p_miktar numeric, p_birim_fiyat numeric, p_tarih date,
  p_odeme text, p_teslim text default 'depo', p_aciklama text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare y record; v_id uuid; v_tarih date; v_fiyat numeric; v_tutar numeric; v_ad text;
  v_acik text := nullif(left(trim(coalesce(p_aciklama, '')), 200), '');
begin
  perform public._koop_yonetici_sart(p_koop);
  if not exists (select 1 from public.kooperatif_uyeleri where id = p_uye and kooperatif_id = p_koop and aktif) then
    raise exception 'Üye bulunamadı veya pasif.' using errcode = 'P0002';
  end if;
  select * into y from public.kooperatif_yem_fiyatlari where id = p_yem and kooperatif_id = p_koop;
  if not found then raise exception 'Yem bulunamadı.' using errcode = 'P0002'; end if;
  if not y.aktif then raise exception 'Bu yem satışta değil. Önce yem listesinde "Satışta" anahtarını açın.' using errcode = '22023'; end if;
  if p_odeme is null or p_odeme not in ('cari', 'pesin') then raise exception 'Ödeme şekli cari veya peşin olmalı.' using errcode = '22023'; end if;
  if coalesce(p_teslim, 'depo') not in ('depo', 'arac') then raise exception 'Teslim şekli depodan veya araçla olmalı.' using errcode = '22023'; end if;
  if p_miktar is null or p_miktar <= 0 or p_miktar >= 1000000 then raise exception 'Miktarı yazın.' using errcode = '22023'; end if;
  v_fiyat := round(coalesce(p_birim_fiyat, y.fiyat), 2);
  if v_fiyat <= 0 or v_fiyat >= 1000000 then raise exception 'Birim fiyatı yazın.' using errcode = '22023'; end if;
  v_tarih := public._koop_para_tarih(p_tarih);
  if p_odeme = 'cari' and v_tarih < public._koop_cari_sabitle(p_koop) then
    raise exception 'Cari % tarihinde başlıyor; daha önceki bir tarihe cariye satış yazılamaz.', to_char(public._koop_cari_baslangic(p_koop), 'DD.MM.YYYY') using errcode = '22023';
  end if;
  v_ad := public._koop_gorunen_ad(p_koop);
  insert into public.kooperatif_yem_satis (kooperatif_id, uye_id, yem_id, yem_ad, birim, torba_kg, tarih, miktar, birim_fiyat, odeme, teslim, aciklama, olusturan_ad)
  values (p_koop, p_uye, p_yem, y.ad, y.birim, y.torba_kg, v_tarih, round(p_miktar, 2), v_fiyat, p_odeme, coalesce(p_teslim, 'depo'), v_acik, v_ad)
  returning id, tutar into v_id, v_tutar;
  insert into public.kooperatif_depo_hareket (kooperatif_id, yem_id, tarih, tur, miktar, satis_id, olusturan_ad, zaman)
  values (p_koop, p_yem, v_tarih, 'satis', -round(p_miktar, 2), v_id, v_ad, clock_timestamp());
  if p_odeme = 'cari' then
    insert into public.kooperatif_cari (kooperatif_id, uye_id, tarih, tur, tutar, aciklama, satis_id, olusturan_ad)
    values (p_koop, p_uye, v_tarih, 'yem', -v_tutar,
            left(y.ad || ' – ' || public._tr_sayi(round(p_miktar, 2)) || ' ' || y.birim || ' × ₺' || public._tr_sayi(v_fiyat, 2), 200),
            v_id, v_ad);
  end if;
  return v_id;
end $$;
revoke all on function public.koop_yem_sat(uuid, uuid, uuid, numeric, numeric, date, text, text, text) from public, anon;
grant execute on function public.koop_yem_sat(uuid, uuid, uuid, numeric, numeric, date, text, text, text) to authenticated;

-- Satışı iptal eder (silinmez): satış, depo hareketi ve cari satırı iptal olarak işaretlenir
create or replace function public.koop_yem_satis_iptal(p_id uuid, p_gerekce text) returns void
language plpgsql security definer set search_path = public as $$
declare s record; v_g text := nullif(left(trim(coalesce(p_gerekce, '')), 200), ''); v_ad text;
begin
  select * into s from public.kooperatif_yem_satis where id = p_id for update;
  if not found then raise exception 'Satış bulunamadı.' using errcode = 'P0002'; end if;
  perform public._koop_yonetici_sart(s.kooperatif_id);
  if s.durum = 'iptal' then raise exception 'Bu satış zaten iptal edilmiş.' using errcode = '22023'; end if;
  if v_g is null or length(v_g) < 3 then raise exception 'İptal gerekçesini yazın.' using errcode = '22023'; end if;
  v_ad := public._koop_gorunen_ad(s.kooperatif_id);
  update public.kooperatif_yem_satis set durum = 'iptal', iptal_zaman = now(), iptal_eden_ad = v_ad, iptal_gerekce = v_g where id = p_id;
  update public.kooperatif_depo_hareket set iptal = true, iptal_zaman = now(), iptal_eden_ad = v_ad, iptal_gerekce = v_g where satis_id = p_id and not iptal;
  update public.kooperatif_cari set iptal = true, iptal_zaman = now(), iptal_eden_ad = v_ad, iptal_gerekce = v_g where satis_id = p_id and not iptal;
end $$;
revoke all on function public.koop_yem_satis_iptal(uuid, text) from public, anon;
grant execute on function public.koop_yem_satis_iptal(uuid, text) to authenticated;

-- Cari kaydı ekler (bir veya birden çok üyeye). p_satirlar: [{"uye_id": "...", "tutar": 123.45}, ...]
-- tahsilat, odeme, avans, kesinti: tutar pozitif yazılır, işaret türden gelir. acilis, duzeltme: işaretli
-- (+ kooperatif üyeye borçlu / üye alacaklı, − üye borçlu). Dönüş: eklenen satır sayısı
create or replace function public.koop_cari_ekle(p_koop uuid, p_tur text, p_tarih date, p_aciklama text, p_satirlar jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare r jsonb; v_n integer := 0; v_tarih date; v_bas date; v_tutar numeric; v_uye uuid; v_ad text;
  v_acik text := nullif(left(trim(coalesce(p_aciklama, '')), 200), '');
begin
  perform public._koop_yonetici_sart(p_koop);
  if p_tur is null or p_tur not in ('acilis', 'tahsilat', 'odeme', 'avans', 'kesinti', 'duzeltme') then
    raise exception 'Kayıt türü geçersiz.' using errcode = '22023';
  end if;
  if jsonb_typeof(p_satirlar) is distinct from 'array' or jsonb_array_length(p_satirlar) = 0 or jsonb_array_length(p_satirlar) > 5000 then
    raise exception 'Geçersiz liste.' using errcode = '22023';
  end if;
  if p_tur in ('kesinti', 'duzeltme') and v_acik is null then raise exception 'Açıklama yazın (ör. 2027 aidatı).' using errcode = '22023'; end if;
  v_bas := public._koop_cari_sabitle(p_koop);
  v_tarih := case when p_tur = 'acilis' then v_bas else public._koop_para_tarih(p_tarih) end;
  if v_tarih < v_bas then
    raise exception 'Cari % tarihinde başlıyor; daha önceki bir tarihe kayıt girilemez.', to_char(v_bas, 'DD.MM.YYYY') using errcode = '22023';
  end if;
  v_ad := public._koop_gorunen_ad(p_koop);
  for r in select * from jsonb_array_elements(p_satirlar) loop
    v_uye := (r->>'uye_id')::uuid;
    v_tutar := round(nullif(r->>'tutar', '')::numeric, 2);
    if not exists (select 1 from public.kooperatif_uyeleri where id = v_uye and kooperatif_id = p_koop) then
      raise exception 'Üye bulunamadı.' using errcode = 'P0002';
    end if;
    if v_tutar is null or v_tutar = 0 or abs(v_tutar) >= 100000000 then raise exception 'Tutarı yazın.' using errcode = '22023'; end if;
    if p_tur in ('tahsilat', 'odeme', 'avans', 'kesinti') then
      if v_tutar < 0 then raise exception 'Tutarı eksi işaretsiz yazın.' using errcode = '22023'; end if;
      if p_tur <> 'tahsilat' then v_tutar := -v_tutar; end if;
    end if;
    insert into public.kooperatif_cari (kooperatif_id, uye_id, tarih, tur, tutar, aciklama, olusturan_ad)
    values (p_koop, v_uye, v_tarih, p_tur, v_tutar, v_acik, v_ad);
    v_n := v_n + 1;
  end loop;
  return v_n;
end $$;
revoke all on function public.koop_cari_ekle(uuid, text, date, text, jsonb) from public, anon;
grant execute on function public.koop_cari_ekle(uuid, text, date, text, jsonb) to authenticated;

-- Cari kaydını iptal eder (silinmez). Yem satırı satışla birlikte iptal edilir.
create or replace function public.koop_cari_iptal(p_id uuid, p_gerekce text) returns void
language plpgsql security definer set search_path = public as $$
declare c record; v_g text := nullif(left(trim(coalesce(p_gerekce, '')), 200), '');
begin
  select * into c from public.kooperatif_cari where id = p_id for update;
  if not found then raise exception 'Kayıt bulunamadı.' using errcode = 'P0002'; end if;
  perform public._koop_yonetici_sart(c.kooperatif_id);
  if c.iptal then raise exception 'Bu kayıt zaten iptal edilmiş.' using errcode = '22023'; end if;
  if c.tur = 'yem' then raise exception 'Yem satışını Depo › Satışlar''dan iptal edin; cari satırı da geri alınır.' using errcode = '22023'; end if;
  if v_g is null or length(v_g) < 3 then raise exception 'İptal gerekçesini yazın.' using errcode = '22023'; end if;
  update public.kooperatif_cari set iptal = true, iptal_zaman = now(), iptal_eden_ad = public._koop_gorunen_ad(c.kooperatif_id), iptal_gerekce = v_g
  where id = p_id;
end $$;
revoke all on function public.koop_cari_iptal(uuid, text) from public, anon;
grant execute on function public.koop_cari_iptal(uuid, text) to authenticated;

-- Cari başlangıç tarihini değiştirir. Öncesinde iptal edilmemiş kayıt varsa reddedilir; devreden bakiyeler yeni tarihe taşınır.
create or replace function public.koop_cari_baslangic(p_koop uuid, p_tarih date) returns void
language plpgsql security definer set search_path = public as $$
declare v_n integer;
begin
  perform public._koop_yonetici_sart(p_koop);
  if p_tarih is null or p_tarih > public._tr_bugun() then raise exception 'Başlangıç tarihi bugünden sonra olamaz.' using errcode = '22023'; end if;
  if p_tarih < public._tr_bugun() - 3660 then raise exception 'Başlangıç tarihi çok eski.' using errcode = '22023'; end if;
  select count(*) into v_n from public.kooperatif_cari where kooperatif_id = p_koop and not iptal and tur <> 'acilis' and tarih < p_tarih;
  if v_n > 0 then
    raise exception 'Bu tarihten önce % hesap kaydı var. Daha erken bir tarih seçin veya o kayıtları iptal edin.', v_n using errcode = '22023';
  end if;
  if exists (select 1 from public.kooperatif_yem_satis where kooperatif_id = p_koop and durum <> 'iptal' and odeme = 'cari' and tarih < p_tarih) then
    raise exception 'Bu tarihten önce cariye yazılmış yem satışı var. Daha erken bir tarih seçin.' using errcode = '22023';
  end if;
  insert into public.kooperatif_ayarlari (kooperatif_id, cari_baslangic, guncelleme) values (p_koop, p_tarih, now())
  on conflict (kooperatif_id) do update set cari_baslangic = excluded.cari_baslangic, guncelleme = now();
  update public.kooperatif_cari set tarih = p_tarih where kooperatif_id = p_koop and tur = 'acilis' and tarih <> p_tarih;
end $$;
revoke all on function public.koop_cari_baslangic(uuid, date) from public, anon;
grant execute on function public.koop_cari_baslangic(uuid, date) to authenticated;

-- Finans ekranının verisi (tek çağrı): cari başlangıcı, üye ve tür başına cari toplamları (iptaller hariç) ve
-- başlangıçtan bu yana üye ve ay başına süt (kg). Süt tutarı ekranda o ayın fiyatıyla hesaplanır.
create or replace function public.koop_finans(p_koop uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_bas date;
begin
  perform public._koop_yonetici_sart(p_koop);
  v_bas := public._koop_cari_baslangic(p_koop);
  return jsonb_build_object(
    'baslangic', v_bas,
    'baslangic_ayarli', exists (select 1 from public.kooperatif_ayarlari a where a.kooperatif_id = p_koop and a.cari_baslangic is not null),
    'cari', coalesce((select jsonb_agg(jsonb_build_object('uye_id', c.uye_id, 'tur', c.tur, 'toplam', c.toplam, 'adet', c.adet, 'son', c.son))
                      from (select uye_id, tur, sum(tutar) as toplam, count(*) as adet, max(tarih) as son from public.kooperatif_cari
                            where kooperatif_id = p_koop and not iptal group by uye_id, tur) c), '[]'::jsonb),
    'sut', coalesce((select jsonb_agg(jsonb_build_object('uye_id', s.uye_id, 'ay', s.ay, 'kg', s.kg))
                     from (select uye_id, to_char(tarih, 'YYYY-MM') as ay, round(sum(kg), 1) as kg from public.kooperatif_sut
                           where kooperatif_id = p_koop and tarih >= v_bas group by uye_id, to_char(tarih, 'YYYY-MM')) s), '[]'::jsonb));
end $$;
revoke all on function public.koop_finans(uuid) from public, anon;
grant execute on function public.koop_finans(uuid) to authenticated;

-- ---------------- 7) Canlı ekran ----------------
do $$
declare t text;
begin
  if not exists (select 1 from pg_publication where pubname = 'supabase_realtime') then return; end if;
  foreach t in array array['kooperatif_cari', 'kooperatif_yem_satis', 'kooperatif_depo_hareket', 'kooperatif_depo_ayar', 'kooperatif_ayarlari'] loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
