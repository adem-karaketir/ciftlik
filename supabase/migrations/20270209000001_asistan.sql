-- Agrovia – 72. veritabanı dosyası: Agrovia AI asistanı (Faz 1). Tekrar çalıştırılabilir; var olan hiçbir tabloyu değiştirmez.
-- Özellik KAPALI gelir (ai_ayar.durum = 'kapali'). Soru ve cevap metni hiçbir yerde saklanmaz; yalnız sayı, süre ve sonuç tutulur.
-- Önce 71. dosya (20270208000001_red_bildirim_duzeltme.sql) çalıştırılmış olmalı.

create table if not exists public.ai_ayar (
  id int primary key default 1 check (id = 1),
  durum text not null default 'kapali' check (durum in ('kapali', 'yalniz_yonetici', 'secili', 'acik')),
  saglayici text not null default 'groq' check (saglayici in ('groq', 'taklit')),
  model text not null default 'openai/gpt-oss-120b' check (model ~ '^[A-Za-z0-9._/:-]{1,80}$'),
  kisi_sinir int not null default 10 check (kisi_sinir between 0 and 500),
  isletme_sinir int not null default 25 check (isletme_sinir between 0 and 2000),
  genel_sinir int not null default 45 check (genel_sinir between 0 and 100000),
  guncelleme timestamptz not null default now()
);
insert into public.ai_ayar (id) values (1) on conflict (id) do nothing;
comment on table public.ai_ayar is 'Agrovia AI genel ayarı (tek satır). Gizli anahtar burada tutulmaz; Edge Function secrets içindedir.';

create table if not exists public.ai_isletme (
  farm_id uuid primary key references public.farms(id) on delete cascade,
  secili boolean not null default false,   -- "seçili işletmeler" denemesi: platform yöneticisi açar
  kapali boolean not null default false,   -- işletme sahibi kendi işletmesinde kapatır
  guncelleme timestamptz not null default now()
);

create table if not exists public.ai_kullanim (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  farm_id uuid not null references public.farms(id) on delete cascade,
  zaman timestamptz not null default now(),
  -- bekliyor, tamam, iptal, denetim: hak düşer • hata, bulunamadi, hazir: hak geri verilir
  sonuc text not null default 'bekliyor' check (sonuc in ('bekliyor', 'tamam', 'iptal', 'denetim', 'hata', 'bulunamadi', 'hazir')),
  hata_kod text,
  model text,
  giris_parca int,
  cikis_parca int,
  sure_ms int
);
comment on table public.ai_kullanim is 'Agrovia AI kullanım sayacı. Soru ve cevap metni YAZILMAZ. 90 günden eski satırlar silinir.';
create index if not exists ai_kullanim_zaman on public.ai_kullanim (zaman);
create index if not exists ai_kullanim_user on public.ai_kullanim (user_id, zaman);
create index if not exists ai_kullanim_farm on public.ai_kullanim (farm_id, zaman);

-- İstemciye tamamen kapalı: yalnız aşağıdaki işlevler
alter table public.ai_ayar enable row level security;
alter table public.ai_isletme enable row level security;
alter table public.ai_kullanim enable row level security;
revoke all on public.ai_ayar, public.ai_isletme, public.ai_kullanim from public, anon, authenticated;
grant select on public.ai_ayar to service_role;
grant select, update on public.ai_kullanim to service_role;

-- Türkiye gününün başlangıcı (UTC+3)
create or replace function public._ai_gun_basi() returns timestamptz
language sql stable set search_path = public, pg_temp as $$
  select date_trunc('day', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'
$$;

-- Açık mı, kaç hak kaldı? sebep: null (açık) | giris | uye_degil | kapali | isletme_kapali | abonelik | hiz | kota_kisi | kota_isletme | kota_genel
create or replace function public._ai_denetle(p_farm uuid, out sebep text, out kalan int, out sinir int)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare a public.ai_ayar; i public.ai_isletme; g timestamptz := public._ai_gun_basi(); v uuid := auth.uid();
  k int; f int; t int; deneme int;
begin
  kalan := 0; sinir := 0;
  if v is null then sebep := 'giris'; return; end if;
  if p_farm is null or not public.uye_mi(p_farm) then sebep := 'uye_degil'; return; end if;
  select * into a from public.ai_ayar where id = 1;
  select * into i from public.ai_isletme where farm_id = p_farm;
  if a.durum is null or a.durum = 'kapali'
     or (a.durum = 'yalniz_yonetici' and not public.platform_yonetici_mi())
     or (a.durum = 'secili' and not coalesce(i.secili, false)) then sebep := 'kapali'; return; end if;
  if coalesce(i.kapali, false) then sebep := 'isletme_kapali'; return; end if;
  if not (select e.yazma from public.abonelik_etkin(p_farm) e) then sebep := 'abonelik'; return; end if;
  sinir := a.kisi_sinir;
  select count(*) filter (where user_id = v and sonuc in ('bekliyor', 'tamam', 'iptal', 'denetim')),
         count(*) filter (where farm_id = p_farm and sonuc in ('bekliyor', 'tamam', 'iptal', 'denetim')),
         count(*) filter (where sonuc in ('bekliyor', 'tamam', 'iptal', 'denetim')),
         count(*) filter (where user_id = v)
    into k, f, t, deneme from public.ai_kullanim where zaman >= g;
  kalan := greatest(0, least(a.kisi_sinir - k, a.isletme_sinir - f, a.genel_sinir - t));
  -- Hakkı düşmeyen denemeler (hata, bulunamadı) de sınırsız değildir: günde en çok sınırın 3 katı
  if k >= a.kisi_sinir or deneme >= a.kisi_sinir * 3 then sebep := 'kota_kisi'; kalan := 0;
  elsif f >= a.isletme_sinir then sebep := 'kota_isletme';
  elsif t >= a.genel_sinir then sebep := 'kota_genel';
  elsif (select count(*) from public.ai_kullanim where user_id = v and zaman > now() - interval '1 minute') >= 3 then sebep := 'hiz';
  end if;
end $$;

-- Ekran için durum
create or replace function public.ai_durum(p_farm uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare d record;
begin
  select * into d from public._ai_denetle(p_farm);
  return jsonb_build_object('gorunur', coalesce(d.sebep, '') not in ('giris', 'uye_degil', 'kapali', 'isletme_kapali'),
    'isletme_kapali', d.sebep is not distinct from 'isletme_kapali', 'sebep', d.sebep, 'kalan', d.kalan, 'sinir', d.sinir);
end $$;

-- Soru başlat: kullanıcının kendi oturumuyla çağrılır. Kilit sayesinde aynı anda gelen istekler sınırı aşamaz.
create or replace function public.ai_soru_baslat(p_farm uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare d record; v_id uuid;
begin
  if auth.uid() is null then return jsonb_build_object('izin', false, 'sebep', 'giris', 'kalan', 0); end if;
  perform pg_advisory_xact_lock(hashtext('agrovia_ai_kota'));
  select * into d from public._ai_denetle(p_farm);
  if d.sebep is not null then return jsonb_build_object('izin', false, 'sebep', d.sebep, 'kalan', d.kalan); end if;
  delete from public.ai_kullanim where zaman < now() - interval '90 days';
  insert into public.ai_kullanim (user_id, farm_id) values (auth.uid(), p_farm) returning id into v_id;
  return jsonb_build_object('izin', true, 'id', v_id, 'kalan', greatest(0, d.kalan - 1));
end $$;

-- Soru bitir: yalnız sunucu işlevi (service_role). Bir satır yalnız bir kez kapatılır.
create or replace function public.ai_soru_bitir(p_id uuid, p_sonuc text, p_hata text default null, p_model text default null,
  p_giris int default null, p_cikis int default null, p_sure int default null) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_sonuc is null or p_sonuc = 'bekliyor' then raise exception 'Geçersiz sonuç' using errcode = '22023'; end if;
  update public.ai_kullanim set sonuc = p_sonuc, hata_kod = left(p_hata, 40), model = left(p_model, 80),
    giris_parca = p_giris, cikis_parca = p_cikis, sure_ms = p_sure
  where id = p_id and sonuc = 'bekliyor';
  return found;
end $$;

-- İşletme sahibi kendi işletmesinde kapatıp açar
create or replace function public.ai_isletme_kapat(p_farm uuid, p_kapali boolean) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if p_kapali is null then raise exception 'Geçersiz değer' using errcode = '22023'; end if;
  if not public.sahip_mi(p_farm) then raise exception 'Bu ayarı yalnız işletme sahibi değiştirir.' using errcode = '42501'; end if;
  insert into public.ai_isletme (farm_id, kapali) values (p_farm, p_kapali)
    on conflict (farm_id) do update set kapali = excluded.kapali, guncelleme = now();
  return p_kapali;
end $$;

-- Platform yöneticisi: özet, ayar, seçili işletme
create or replace function public.ai_yonetim_ozet() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare g timestamptz := public._ai_gun_basi();
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu bölüm yalnız platform yöneticisine açıktır.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'ayar', (select to_jsonb(a) - 'id' from public.ai_ayar a where id = 1),
    'bugun', (select jsonb_build_object('soru', count(*), 'hak', count(*) filter (where sonuc in ('bekliyor', 'tamam', 'iptal', 'denetim')), 'hata', count(*) filter (where sonuc = 'hata'))
              from public.ai_kullanim where zaman >= g),
    'hafta', (select jsonb_build_object('soru', count(*), 'tamam', count(*) filter (where sonuc = 'tamam'), 'hata', count(*) filter (where sonuc = 'hata'),
                'bulunamadi', count(*) filter (where sonuc = 'bulunamadi'), 'denetim', count(*) filter (where sonuc = 'denetim'),
                'kisi', count(distinct user_id), 'parca', coalesce(sum(coalesce(giris_parca, 0) + coalesce(cikis_parca, 0)), 0),
                'ort_ms', round(avg(sure_ms) filter (where sonuc = 'tamam'))) from public.ai_kullanim where zaman >= g - interval '6 days'),
    'isletmeler', (select coalesce(jsonb_agg(jsonb_build_object('id', f.id, 'ad', f.ad, 'secili', coalesce(i.secili, false), 'kapali', coalesce(i.kapali, false)) order by f.ad), '[]')
                   from (select id, ad from public.farms order by ad limit 500) f left join public.ai_isletme i on i.farm_id = f.id));
end $$;

create or replace function public.ai_ayarla(p_durum text, p_saglayici text, p_model text, p_kisi int, p_isletme int, p_genel int) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ayarı yalnız platform yöneticisi değiştirir.' using errcode = '42501'; end if;
  update public.ai_ayar set durum = p_durum, saglayici = p_saglayici, model = trim(p_model), kisi_sinir = p_kisi, isletme_sinir = p_isletme, genel_sinir = p_genel, guncelleme = now() where id = 1;
  return public.ai_yonetim_ozet();
end $$;

create or replace function public.ai_isletme_sec(p_farm uuid, p_secili boolean) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu ayarı yalnız platform yöneticisi değiştirir.' using errcode = '42501'; end if;
  insert into public.ai_isletme (farm_id, secili) values (p_farm, coalesce(p_secili, false))
    on conflict (farm_id) do update set secili = excluded.secili, guncelleme = now();
  return coalesce(p_secili, false);
end $$;

revoke all on function public._ai_gun_basi(), public._ai_denetle(uuid), public.ai_durum(uuid), public.ai_soru_baslat(uuid),
  public.ai_soru_bitir(uuid, text, text, text, int, int, int), public.ai_isletme_kapat(uuid, boolean), public.ai_yonetim_ozet(),
  public.ai_ayarla(text, text, text, int, int, int), public.ai_isletme_sec(uuid, boolean) from public, anon, authenticated;
grant execute on function public.ai_durum(uuid), public.ai_soru_baslat(uuid), public.ai_isletme_kapat(uuid, boolean), public.ai_yonetim_ozet(),
  public.ai_ayarla(text, text, text, int, int, int), public.ai_isletme_sec(uuid, boolean) to authenticated;
grant execute on function public.ai_soru_bitir(uuid, text, text, text, int, int, int) to service_role;

notify pgrst, 'reload schema';
