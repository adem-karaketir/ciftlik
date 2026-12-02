-- =====================================================================
-- Agrovia – Aşama 2: temel veritabanı şeması, güvenlik (RLS) ve denetim
-- Prompt v3.7: Bölüm 2–3 (farm_id, roller, RLS), 9 (süt), 10 & 35 (kooperatif),
-- 13 & 26 (yem), 23.2 (fiyat listeleri), 25 (takip modları), 30 (veri modeli), 40 (örnek veri)
-- Kurallar:
--   * İşletmeye ait her tabloda farm_id vardır; erişim farm_members üzerinden RLS ile sınırlanır.
--   * Finansal tablolar (kooperatif cari, ay kapanışı) sınırlı personele kapalıdır.
--   * Kooperatif ve stok hareketleri silinmez; düzeltme ters kayıtla yapılır.
--   * Her değişiklik audit_log tablosuna yazılır.
-- =====================================================================

-- ---------- Türler ----------
create type public.uye_rolu as enum ('sahip', 'yonetici', 'personel');
create type public.cinsiyet as enum ('D', 'E');
create type public.yasam_durumu as enum ('Aktif', 'Satıldı', 'Kesildi', 'Öldü');
create type public.laktasyon as enum ('Sağmal', 'Kuru');
create type public.saglik_isareti as enum ('Sağlıklı', 'Tedavide', 'Bekleme');
create type public.ureme_olayi as enum ('kizginlik', 'tohumlama', 'gebelik_kontrol', 'dogum', 'yavru_atma', 'kuruya_cikarma', 'sutten_kesme', 'veteriner_muayene');
create type public.koop_turu as enum ('acilis', 'sut', 'yem', 'tahsil', 'odeme', 'kesinti', 'mahsup');
create type public.fiyat_urunu as enum ('sut', 'sut_yemi', 'besi_yemi', 'buzagi_yemi', 'dana_bicak');
create type public.fiyat_kaynagi as enum ('elle', 'yem_alimi', 'kooperatif_duyurusu', 'ukon');
create type public.stok_hareketi as enum ('alim', 'tuketim', 'fire', 'duzeltme', 'iade');
create type public.sagim as enum ('sabah', 'aksam', 'tek');

-- ---------- Ortak yardımcılar ----------
create or replace function public.updated_trg() returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  new.updated_by := auth.uid();
  new.version := coalesce(old.version, 0) + 1;
  return new;
end $$;

-- ---------- İşletme ve üyelik ----------
create table public.farms (
  id uuid primary key default gen_random_uuid(),
  ad text not null check (length(trim(ad)) between 1 and 120),
  il text, ilce text, adres text, telefon text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  updated_at timestamptz, updated_by uuid, version int not null default 1
);

create table public.farm_members (
  farm_id uuid not null references public.farms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rol public.uye_rolu not null,
  ad_soyad text,
  aktif boolean not null default true,
  created_at timestamptz not null default now(),
  primary key (farm_id, user_id)
);
create index on public.farm_members (user_id);

-- Yetki kontrolleri RLS içinde kullanılır; security definer ile farm_members üzerindeki RLS'e takılmaz.
create or replace function public.uye_mi(p_farm uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.farm_members m
                 where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif)
$$;
create or replace function public.rol_var_mi(p_farm uuid, p_roller public.uye_rolu[]) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.farm_members m
                 where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif and m.rol = any (p_roller))
$$;
-- Finans ve yönetim: sahip + yönetici. Günlük işler: herkes.
create or replace function public.yonetici_mi(p_farm uuid) returns boolean
language sql stable as $$ select public.rol_var_mi(p_farm, array['sahip','yonetici']::public.uye_rolu[]) $$;
create or replace function public.sahip_mi(p_farm uuid) returns boolean
language sql stable as $$ select public.rol_var_mi(p_farm, array['sahip']::public.uye_rolu[]) $$;

-- ---------- İşletme ayarları (Bölüm 25.1) ----------
create table public.farm_settings (
  farm_id uuid primary key references public.farms(id) on delete cascade,
  sut_takip text not null default 'tank' check (sut_takip in ('tank','hayvan')),
  yem_takip text not null default 'grup' check (yem_takip in ('grup','hayvan')),
  kg_l numeric(4,3) not null default 1.030 check (kg_l between 0.98 and 1.06),
  tank_kapasite_l numeric(8,1) not null default 1500 check (tank_kapasite_l > 0),
  stok_esik_planla int not null default 14, stok_esik_kritik int not null default 7, stok_esik_acil int not null default 3,
  hedef_stok_gun int not null default 30,
  tahmin_yontemi text not null default 'rasyon' check (tahmin_yontemi in ('rasyon','son7','son30')),
  ukon_bolge text not null default 'İç Anadolu Bölgesi',
  ureme jsonb not null default '{"tohumYasAy":15,"kontrolGun":40,"gebelik":283,"kuruOnce":60,"dinlenme":60,"dongu":21,"sutKesmeGun":56}',
  updated_at timestamptz, updated_by uuid, version int not null default 1,
  check (stok_esik_planla > stok_esik_kritik and stok_esik_kritik > stok_esik_acil and stok_esik_acil > 0)
);

-- Yeni işletmeye varsayılan ayarlar otomatik eklenir
create or replace function public.farm_ayar_olustur() returns trigger language plpgsql security definer set search_path = public as $$
begin insert into public.farm_settings (farm_id) values (new.id) on conflict do nothing; return new; end $$;
create trigger farms_ayar_olustur after insert on public.farms for each row execute function public.farm_ayar_olustur();

create table public.configuration_history (
  id bigint generated always as identity primary key,
  farm_id uuid not null references public.farms(id) on delete cascade,
  ayar text not null, eski_deger text, yeni_deger text,
  gecerlilik date not null default current_date,
  degistiren uuid default auth.uid(),
  zaman timestamptz not null default now()
);

-- ---------- Hayvanlar (Bölüm 7, 30) ----------
create table public.animals (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  kupe text not null check (length(trim(kupe)) between 1 and 40),
  kupe_gecici boolean not null default false,
  isim text,
  cinsiyet public.cinsiyet not null,
  dogum_tarihi date not null check (dogum_tarihi <= current_date),
  dogum_tahmini boolean not null default false,
  irk text not null default 'Melez',
  yasam public.yasam_durumu not null default 'Aktif',
  laktasyon public.laktasyon,
  saglik public.saglik_isareti not null default 'Sağlıklı',
  anne_id uuid references public.animals(id),
  anne_metin text, baba_metin text,
  giris text not null default 'İşletmede doğdu' check (giris in ('İşletmede doğdu','Satın alındı')),
  amac text check (amac in ('Süt','Besi','Damızlık')),
  foto_yolu text,
  cikis_tarihi date, cikis_nedeni text, cikis_notu text,
  notlar text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid(),
  updated_at timestamptz, updated_by uuid, version int not null default 1,
  unique (farm_id, kupe),
  check (anne_id is null or anne_id <> id)
);
create index on public.animals (farm_id, yasam);

create table public.ear_tag_history (
  id bigint generated always as identity primary key,
  farm_id uuid not null references public.farms(id) on delete cascade,
  animal_id uuid not null references public.animals(id) on delete cascade,
  eski text not null, yeni text not null, gerekce text,
  tarih date not null default current_date, degistiren uuid default auth.uid()
);

-- Üreme olayları: üreme durumu bu olaylardan türetilir, elle değiştirilmez (Bölüm 15.2)
create table public.breeding_events (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  animal_id uuid not null references public.animals(id) on delete cascade,
  olay public.ureme_olayi not null,
  tarih date not null check (tarih <= current_date + 1),
  sonuc text,               -- gebelik kontrolü: 'gebe' / 'gebe_degil'; tohumlama: 'tutmadi' vb.
  boga text, yontem text,   -- tohumlama: suni / dogal
  maliyet numeric(12,2),
  notlar text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create index on public.breeding_events (animal_id, tarih);

-- İlaç bekleme süreleri (Bölüm 12.3)
create table public.treatments (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  animal_id uuid not null references public.animals(id) on delete cascade,
  ilac text not null, baslangic date not null, bitis date,
  sut_bekleme_bitis date, et_bekleme_bitis date,
  maliyet numeric(12,2), notlar text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create index on public.treatments (farm_id, sut_bekleme_bitis);

-- ---------- Süt (Bölüm 9, 23.4, 25.2–25.3) ----------
create table public.milk_days (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  tarih date not null check (tarih <= current_date),
  sabah_l numeric(8,1) check (sabah_l >= 0),
  aksam_l numeric(8,1) check (aksam_l >= 0),
  toplam_l numeric(8,1) not null check (toplam_l >= 0),
  buzagi_l numeric(8,1) not null default 0 check (buzagi_l >= 0),
  harici_l numeric(8,1) not null default 0 check (harici_l >= 0),
  dokulen_l numeric(8,1) not null default 0 check (dokulen_l >= 0),
  ilacli_l numeric(8,1) not null default 0 check (ilacli_l >= 0),
  satisa_ayrilan_l numeric(8,1) generated always as (toplam_l - buzagi_l - harici_l - dokulen_l - ilacli_l) stored,
  tek_giris boolean not null default false,
  ilacli_ayri_onay boolean not null default false,
  notlar text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid(),
  updated_at timestamptz, updated_by uuid, version int not null default 1,
  unique (farm_id, tarih),
  check (toplam_l >= buzagi_l + harici_l + dokulen_l + ilacli_l)
);

create table public.cow_milk_records (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  animal_id uuid not null references public.animals(id) on delete cascade,
  tarih date not null check (tarih <= current_date),
  sagim public.sagim not null,
  litre numeric(6,1) check (litre >= 0),     -- null = ölçülmedi (sıfır sayılmaz)
  ilacli boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid(),
  unique (animal_id, tarih, sagim)
);

create table public.milk_deliveries (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  tarih date not null check (tarih <= current_date),
  alici text not null default 'Kooperatif',
  teslim_kg numeric(10,1) not null check (teslim_kg > 0),
  kabul_kg numeric(10,1) not null check (kabul_kg > 0),
  kg_l numeric(4,3) not null,
  birim_fiyat numeric(10,2) not null check (birim_fiyat > 0),
  tutar numeric(14,2) generated always as (round(kabul_kg * birim_fiyat, 2)) stored,
  yag numeric(4,2), protein numeric(4,2), somatik int, bakteri int,
  ilacli_ayri_onay boolean not null default false,
  notlar text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid(),
  check (kabul_kg <= teslim_kg)
);

-- ---------- Fiyat listeleri (Bölüm 23.2, 27) ----------
create table public.price_entries (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  urun public.fiyat_urunu not null,
  torba_kg numeric(5,1),
  fiyat numeric(12,2) not null check (fiyat > 0),
  gecerlilik date not null,
  kaynak public.fiyat_kaynagi not null default 'elle',
  aciklama text,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid(),
  unique (farm_id, urun, gecerlilik)
);

-- Tüm işletmelere ortak piyasa fiyatları (UKON). Yalnız sunucu (service_role) yazar.
create table public.market_prices (
  id bigint generated always as identity primary key,
  kaynak text not null default 'ukon',
  bolge text not null,
  urun public.fiyat_urunu not null,
  fiyat numeric(12,2) not null check (fiyat between 50 and 5000),
  birim text not null default 'TRY_kg',
  rapor_tarihi date not null,
  alinma_zamani timestamptz not null default now(),
  ham_veri_izi text,
  durum text not null default 'onayli' check (durum in ('onayli','onay_bekliyor')),
  unique (kaynak, bolge, urun, rapor_tarihi)
);

-- Bir tarihte geçerli fiyat: gecerlilik <= tarih olan en son kayıt
create or replace function public.price_at(p_farm uuid, p_urun public.fiyat_urunu, p_tarih date)
returns numeric language sql stable as $$
  select fiyat from public.price_entries
  where farm_id = p_farm and urun = p_urun and gecerlilik <= p_tarih
  order by gecerlilik desc limit 1
$$;

-- ---------- Kooperatif cari (Bölüm 10, 35) ----------
create table public.coop_ledger (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  tarih date not null,
  tur public.koop_turu not null,
  aciklama text not null,
  miktar numeric(12,1), birim text check (birim in ('kg','torba')), birim_fiyat numeric(12,2),
  tutar numeric(14,2) not null,      -- işaretli: + alacak artırır (süt, ödeme), − azaltır (yem, tahsilat, kesinti)
  yem_urunu public.fiyat_urunu,
  kaynak_tablo text, kaynak_id uuid,
  ters_kayit_id uuid references public.coop_ledger(id),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid(),
  check ((tur in ('sut','odeme') and tutar >= 0) or (tur in ('yem','tahsil','kesinti') and tutar <= 0) or tur in ('mahsup','acilis') or ters_kayit_id is not null)
);
create unique index coop_ledger_kaynak_tekil on public.coop_ledger (kaynak_tablo, kaynak_id) where kaynak_id is not null;
create index on public.coop_ledger (farm_id, tarih);

create table public.coop_month_close (
  farm_id uuid not null references public.farms(id) on delete cascade,
  ay date not null check (extract(day from ay) = 1),
  devreden numeric(14,2) not null, ay_net numeric(14,2) not null, para numeric(14,2) not null, kapanis numeric(14,2) not null,
  durum text not null default 'kapali' check (durum in ('kapali','yeniden_acik')),
  kapatan uuid default auth.uid(), kapatma_zamani timestamptz not null default now(),
  gerekce text,
  primary key (farm_id, ay)
);

-- Aylık karne (A/B/C düzeni). Devreden = ay başından önceki tüm hareketler.
create or replace function public.koop_karne(p_farm uuid, p_ay date)
returns table (ay date, devreden numeric, acilis numeric, sut numeric, sut_kg numeric, yem numeric, yem_torba numeric,
               kesinti numeric, tahsil numeric, odeme numeric, mahsup numeric, ay_net numeric, para numeric, ay_sonu numeric)
language sql stable as $$
  with s as (select date_trunc('month', p_ay)::date as bas, (date_trunc('month', p_ay) + interval '1 month')::date as son),
  h as (select l.* from public.coop_ledger l, s where l.farm_id = p_farm and l.tarih >= s.bas and l.tarih < s.son),
  t as (select
      coalesce(sum(tutar) filter (where tur='acilis'),0) acilis,
      coalesce(sum(tutar) filter (where tur='sut'),0) sut,
      coalesce(sum(miktar) filter (where tur='sut'),0) sut_kg,
      coalesce(sum(tutar) filter (where tur='yem'),0) yem,
      coalesce(sum(miktar) filter (where tur='yem'),0) yem_torba,
      coalesce(sum(tutar) filter (where tur='kesinti'),0) kesinti,
      coalesce(sum(tutar) filter (where tur='tahsil'),0) tahsil,
      coalesce(sum(tutar) filter (where tur='odeme'),0) odeme,
      coalesce(sum(tutar) filter (where tur='mahsup'),0) mahsup
    from h),
  d as (select coalesce(sum(l.tutar),0) devreden from public.coop_ledger l, s where l.farm_id = p_farm and l.tarih < s.bas)
  select s.bas, d.devreden, t.acilis, t.sut, t.sut_kg, t.yem, t.yem_torba, t.kesinti, t.tahsil, t.odeme, t.mahsup,
         t.sut + t.yem + t.kesinti, t.tahsil + t.odeme + t.mahsup,
         d.devreden + t.acilis + t.sut + t.yem + t.kesinti + t.tahsil + t.odeme + t.mahsup
  from s, t, d
$$;

-- Kapalı aya hareket eklenemez/değiştirilemez (Bölüm 35.4)
create or replace function public.kapali_ay_kontrol() returns trigger language plpgsql as $$
declare v_farm uuid := coalesce(new.farm_id, old.farm_id); v_tarih date := coalesce(new.tarih, old.tarih);
begin
  if exists (select 1 from public.coop_month_close c where c.farm_id = v_farm and c.ay = date_trunc('month', v_tarih)::date and c.durum = 'kapali') then
    raise exception 'Bu ay kapatılmış. Düzeltme için önce ayı gerekçe yazarak yeniden açın.' using errcode = 'P0001';
  end if;
  if tg_op = 'UPDATE' and date_trunc('month', old.tarih) <> date_trunc('month', new.tarih)
     and exists (select 1 from public.coop_month_close c where c.farm_id = v_farm and c.ay = date_trunc('month', old.tarih)::date and c.durum = 'kapali') then
    raise exception 'Kapalı aydaki hareket başka aya taşınamaz.' using errcode = 'P0001';
  end if;
  return coalesce(new, old);
end $$;
create trigger coop_ledger_kapali_ay before insert or update or delete on public.coop_ledger for each row execute function public.kapali_ay_kontrol();

-- ---------- Yem, stok, rasyon (Bölüm 13, 26, 25.4–25.5) ----------
create table public.feeds (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  ad text not null, grup text not null,
  torba_kg numeric(5,1), balya_kg numeric(6,1),
  fiyat_urunu public.fiyat_urunu,
  min_stok_kg numeric(10,1),
  aktif boolean not null default true,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid(),
  unique (farm_id, ad)
);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  feed_id uuid not null references public.feeds(id),
  tarih date not null,
  tur public.stok_hareketi not null,
  kg numeric(12,1) not null,          -- işaretli: alım/iade(+ geri) pozitif, tüketim/fire negatif
  birim_fiyat_kg numeric(10,3),
  tedarikci text, kaynak text, kaynak_id uuid,
  ters_kayit_id uuid references public.stock_movements(id),
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid()
);
create index on public.stock_movements (feed_id, tarih);
create unique index stock_tuketim_tekil on public.stock_movements (feed_id, tarih, kaynak) where tur = 'tuketim' and kaynak = 'rasyon';

create table public.rations (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  hedef text not null check (hedef in ('grup','hayvan')),
  grup_adi text, animal_id uuid references public.animals(id) on delete cascade,
  baslangic date not null default current_date, bitis date,
  is_demo boolean not null default false,
  created_at timestamptz not null default now(), created_by uuid default auth.uid(),
  check ((hedef = 'grup' and grup_adi is not null and animal_id is null) or (hedef = 'hayvan' and animal_id is not null))
);
create table public.ration_items (
  ration_id uuid not null references public.rations(id) on delete cascade,
  feed_id uuid not null references public.feeds(id),
  kg_bas_gun numeric(6,2) not null check (kg_bas_gun > 0),
  primary key (ration_id, feed_id)
);

-- Güncel stok (kg) — çağıranın RLS'i uygulanır
create view public.v_feed_stock with (security_invoker = true) as
  select f.id as feed_id, f.farm_id, f.ad, f.grup, f.torba_kg, f.balya_kg, f.fiyat_urunu, f.min_stok_kg,
         coalesce(sum(m.kg), 0) as stok_kg
  from public.feeds f left join public.stock_movements m on m.feed_id = f.id
  group by f.id;

-- Tank bakiyesi = satışa ayrılan süt − teslim edilen (L)
create view public.v_tank with (security_invoker = true) as
  select f.id as farm_id,
    coalesce((select sum(satisa_ayrilan_l) from public.milk_days d where d.farm_id = f.id), 0)
    - coalesce((select sum(teslim_kg / kg_l) from public.milk_deliveries x where x.farm_id = f.id), 0) as tank_l
  from public.farms f;

-- ---------- Kullanıcı tercihleri ----------
create table public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  tema text not null default 'sistem' check (tema in ('sistem','klasik','gece','gunes','dogal')),
  yazi text not null default 'normal' check (yazi in ('normal','buyuk','cokbuyuk')),
  updated_at timestamptz not null default now()
);

-- ---------- Denetim kaydı (Bölüm 3.2, 20) ----------
create table public.audit_log (
  id bigint generated always as identity primary key,
  farm_id uuid,
  tablo text not null, kayit_id text, islem text not null,
  eski jsonb, yeni jsonb,
  kullanici uuid default auth.uid(),
  zaman timestamptz not null default now()
);
create index on public.audit_log (farm_id, zaman desc);

create or replace function public.denetim_trg() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
        v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
begin
  insert into public.audit_log (farm_id, tablo, kayit_id, islem, eski, yeni)
  values (coalesce((v_new->>'farm_id')::uuid, (v_old->>'farm_id')::uuid, (v_new->>'id')::uuid),
          tg_table_name, coalesce(v_new->>'id', v_old->>'id'), tg_op, v_old, v_new);
  return coalesce(new, old);
end $$;

do $$ declare t text;
begin
  foreach t in array array['farms','farm_members','farm_settings','animals','breeding_events','treatments','milk_days','cow_milk_records',
                           'milk_deliveries','price_entries','coop_ledger','coop_month_close','feeds','stock_movements','rations']
  loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.denetim_trg()', t || '_denetim', t);
  end loop;
  foreach t in array array['farms','farm_settings','animals','milk_days']
  loop
    execute format('create trigger %I before update on public.%I for each row execute function public.updated_trg()', t || '_surum', t);
  end loop;
end $$;

-- ---------- Satır düzeyi güvenlik (RLS) ----------
alter table public.farms enable row level security;
alter table public.farm_members enable row level security;
alter table public.farm_settings enable row level security;
alter table public.configuration_history enable row level security;
alter table public.animals enable row level security;
alter table public.ear_tag_history enable row level security;
alter table public.breeding_events enable row level security;
alter table public.treatments enable row level security;
alter table public.milk_days enable row level security;
alter table public.cow_milk_records enable row level security;
alter table public.milk_deliveries enable row level security;
alter table public.price_entries enable row level security;
alter table public.market_prices enable row level security;
alter table public.coop_ledger enable row level security;
alter table public.coop_month_close enable row level security;
alter table public.feeds enable row level security;
alter table public.stock_movements enable row level security;
alter table public.rations enable row level security;
alter table public.ration_items enable row level security;
alter table public.user_preferences enable row level security;
alter table public.audit_log enable row level security;

-- İşletme: üyeler görür, yalnız sahip düzenler. Yeni işletme açma Aşama 3'te (davet sistemiyle).
create policy farms_sec on public.farms for select to authenticated using (public.uye_mi(id));
create policy farms_guncelle on public.farms for update to authenticated using (public.sahip_mi(id)) with check (public.sahip_mi(id));

-- Üyelik: üye kendi işletmesinin üyelerini görür; yalnız sahip yönetir (kullanıcı açma sunucu fonksiyonuyla).
create policy uyeler_sec on public.farm_members for select to authenticated using (public.uye_mi(farm_id));
create policy uyeler_yonet on public.farm_members for all to authenticated using (public.sahip_mi(farm_id)) with check (public.sahip_mi(farm_id));

-- Ayarlar: üyeler okur; sahip ve yönetici değiştirir.
create policy ayar_sec on public.farm_settings for select to authenticated using (public.uye_mi(farm_id));
create policy ayar_guncelle on public.farm_settings for update to authenticated using (public.yonetici_mi(farm_id)) with check (public.yonetici_mi(farm_id));
create policy ayargecmis_sec on public.configuration_history for select to authenticated using (public.uye_mi(farm_id));
create policy ayargecmis_ekle on public.configuration_history for insert to authenticated with check (public.yonetici_mi(farm_id));

-- Günlük işletme verileri: tüm üyeler görür ve ekler/düzenler; silmeyi yalnız sahip yapar.
do $$ declare t text;
begin
  foreach t in array array['animals','breeding_events','treatments','milk_days','cow_milk_records','milk_deliveries','rations']
  loop
    execute format('create policy %I on public.%I for select to authenticated using (public.uye_mi(farm_id))', t || '_sec', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (public.uye_mi(farm_id))', t || '_ekle', t);
    execute format('create policy %I on public.%I for update to authenticated using (public.uye_mi(farm_id)) with check (public.uye_mi(farm_id))', t || '_guncelle', t);
    execute format('create policy %I on public.%I for delete to authenticated using (public.sahip_mi(farm_id))', t || '_sil', t);
  end loop;
end $$;
create policy kupe_gecmis_sec on public.ear_tag_history for select to authenticated using (public.uye_mi(farm_id));
create policy kupe_gecmis_ekle on public.ear_tag_history for insert to authenticated with check (public.uye_mi(farm_id));
create policy rasyon_kalem_sec on public.ration_items for select to authenticated
  using (exists (select 1 from public.rations r where r.id = ration_id and public.uye_mi(r.farm_id)));
create policy rasyon_kalem_yaz on public.ration_items for all to authenticated
  using (exists (select 1 from public.rations r where r.id = ration_id and public.yonetici_mi(r.farm_id)))
  with check (exists (select 1 from public.rations r where r.id = ration_id and public.yonetici_mi(r.farm_id)));

-- Yem ve stok: üyeler görür; tüketim/fire herkes; alım, iade, düzeltme sahip ve yönetici. Hareket silinmez.
create policy yem_sec on public.feeds for select to authenticated using (public.uye_mi(farm_id));
create policy yem_yaz on public.feeds for all to authenticated using (public.yonetici_mi(farm_id)) with check (public.yonetici_mi(farm_id));
create policy stok_sec on public.stock_movements for select to authenticated using (public.uye_mi(farm_id));
create policy stok_ekle on public.stock_movements for insert to authenticated
  with check (public.uye_mi(farm_id) and (tur in ('tuketim','fire') or public.yonetici_mi(farm_id)));

-- Fiyat listeleri: üyeler görür (ana panel şeridi); yalnız sahip ve yönetici girer.
create policy fiyat_sec on public.price_entries for select to authenticated using (public.uye_mi(farm_id));
create policy fiyat_yaz on public.price_entries for all to authenticated using (public.yonetici_mi(farm_id)) with check (public.yonetici_mi(farm_id));
create policy piyasa_sec on public.market_prices for select to authenticated using (durum = 'onayli');

-- Kooperatif cari ve ay kapanışı: finansal; sınırlı personel göremez. Hareket silinmez/değiştirilmez, ters kayıt eklenir.
create policy koop_sec on public.coop_ledger for select to authenticated using (public.yonetici_mi(farm_id));
create policy koop_ekle on public.coop_ledger for insert to authenticated with check (public.yonetici_mi(farm_id));
create policy kapanis_sec on public.coop_month_close for select to authenticated using (public.yonetici_mi(farm_id));
create policy kapanis_yaz on public.coop_month_close for all to authenticated using (public.yonetici_mi(farm_id)) with check (public.yonetici_mi(farm_id));

-- Tercihler: herkes yalnız kendi satırını.
create policy tercih_kendi on public.user_preferences for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Denetim kaydı: yalnız sahip okur; kimse değiştiremez (yazma tetikleyiciyle).
create policy denetim_sec on public.audit_log for select to authenticated using (farm_id is not null and public.sahip_mi(farm_id));

-- ---------- Erişim izinleri ----------
-- "Yeni tablolara API erişimini otomatik ver" kapalı olduğu için izinler burada tek tek verilir. anon hiçbir tabloya erişemez.
revoke all on all tables in schema public from anon;
grant select on public.farms, public.farm_members, public.farm_settings, public.configuration_history, public.animals, public.ear_tag_history,
  public.breeding_events, public.treatments, public.milk_days, public.cow_milk_records, public.milk_deliveries, public.price_entries,
  public.market_prices, public.coop_ledger, public.coop_month_close, public.feeds, public.stock_movements, public.rations,
  public.ration_items, public.user_preferences, public.audit_log, public.v_feed_stock, public.v_tank to authenticated;
grant update on public.farms, public.farm_settings to authenticated;
grant insert, update, delete on public.farm_members, public.animals, public.breeding_events, public.treatments, public.milk_days,
  public.cow_milk_records, public.milk_deliveries, public.price_entries, public.feeds, public.rations, public.ration_items,
  public.user_preferences, public.coop_month_close to authenticated;
grant insert on public.configuration_history, public.ear_tag_history, public.stock_movements, public.coop_ledger to authenticated;
grant all on all tables in schema public to service_role;
grant usage on all sequences in schema public to authenticated, service_role;
grant execute on function public.price_at(uuid, public.fiyat_urunu, date), public.koop_karne(uuid, date),
  public.uye_mi(uuid), public.yonetici_mi(uuid), public.sahip_mi(uuid), public.rol_var_mi(uuid, public.uye_rolu[]) to authenticated;
revoke execute on function public.price_at(uuid, public.fiyat_urunu, date), public.koop_karne(uuid, date) from anon, public;
