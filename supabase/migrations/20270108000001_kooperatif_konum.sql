-- =====================================================================
-- Agrovia 40. veritabanı dosyası (Sürüm 3.97) – kooperatif mesai saatleri ve süt toplayıcının konumu
-- (Bölüm 43.5.13 adım 5, "konum ve harita" – Seçenek A, mesai saatine bağlı)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 37. dosyadan SONRA çalıştırın (38. ve 39. dosyalardan bağımsızdır).
--
-- 1) Mesai saatleri: kooperatif yöneticisi kurulumda (ve sonra Çalışanlar sayfasında) mesai günlerini ve saatlerini
--    girer (ör. Pazartesi–Cumartesi 06:00–18:00). Mesai girilmemişse hiç konum alınmaz.
-- 2) Konum yalnız MESAİ SAATİNDE ve yalnız SÜT TOPLAYICIDAN alınır; toplayıcı uygulamada aydınlatmayı okuyup onay
--    vermeden alınmaz (onayını istediği zaman geri alabilir). Konum, toplayıcının uygulaması açıkken birkaç dakikada
--    bir ve süt kaydı yaptığı anda gönderilir. Mesai dışında gönderilen konum veritabanı tarafından reddedilir.
-- 3) Konumları yalnız kooperatifin yöneticisi görür (Çalışanlar › Konumlar haritası). Kayıtlar 90 gün sonra silinir.
-- Saatler Türkiye saatine göredir (Europe/Istanbul).
-- =====================================================================

do $$ begin
  if to_regprocedure('public._koop_calisan_id(uuid)') is null or to_regprocedure('public.kooperatif_yonetici_mi(uuid)') is null then
    raise exception 'Önce 37. dosyayı (20270105000001_kooperatif_calisan.sql) çalıştırın, sonra bu dosyayı.';
  end if;
end $$;

-- ---------------- 1) Mesai saatleri ----------------
create table if not exists public.kooperatif_mesai (
  kooperatif_id uuid primary key references public.kooperatifler(id) on delete cascade,
  gunler smallint[] not null default '{1,2,3,4,5,6}',   -- ISO gün: 1 Pazartesi … 7 Pazar
  bas time not null default '06:00',
  bit time not null default '18:00',
  guncelleme timestamptz not null default now(),
  guncelleyen uuid,
  constraint kooperatif_mesai_saat check (bas < bit),
  constraint kooperatif_mesai_gun check (cardinality(gunler) between 1 and 7 and gunler <@ '{1,2,3,4,5,6,7}'::smallint[])
);
alter table public.kooperatif_mesai enable row level security;
revoke all on public.kooperatif_mesai from anon, authenticated;
grant select on public.kooperatif_mesai to authenticated;
drop policy if exists koop_mesai_oku on public.kooperatif_mesai;
create policy koop_mesai_oku on public.kooperatif_mesai for select to authenticated using (public.kooperatif_yetkili_mi(kooperatif_id));

-- Şu an (Türkiye saatiyle) kooperatifin mesaisi mi?
create or replace function public._koop_mesaide(p_koop uuid, p_an timestamptz default now()) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select extract(isodow from (p_an at time zone 'Europe/Istanbul'))::smallint = any (m.gunler)
                          and (p_an at time zone 'Europe/Istanbul')::time >= m.bas
                          and (p_an at time zone 'Europe/Istanbul')::time < m.bit
                   from public.kooperatif_mesai m where m.kooperatif_id = p_koop), false)
$$;
revoke all on function public._koop_mesaide(uuid, timestamptz) from public, anon, authenticated;

create or replace function public._koop_mesai_json(p_koop uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('gunler', to_jsonb(m.gunler), 'bas', to_char(m.bas, 'HH24:MI'), 'bit', to_char(m.bit, 'HH24:MI'))
  from public.kooperatif_mesai m where m.kooperatif_id = p_koop
$$;
revoke all on function public._koop_mesai_json(uuid) from public, anon, authenticated;

-- Yönetici mesaiyi kaydeder
create or replace function public.koop_mesai_kaydet(p_koop uuid, p_gunler smallint[], p_bas time, p_bit time) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.kooperatif_yonetici_mi(p_koop) then raise exception 'Mesai saatlerini yalnız kooperatif yöneticisi girer.' using errcode = '42501'; end if;
  if p_gunler is null or cardinality(p_gunler) = 0 then raise exception 'En az bir mesai günü seçin.'; end if;
  if p_bas is null or p_bit is null or p_bas >= p_bit then raise exception 'Mesai bitişi başlangıçtan sonra olmalı.'; end if;
  insert into public.kooperatif_mesai (kooperatif_id, gunler, bas, bit, guncelleme, guncelleyen)
  values (p_koop, (select array_agg(distinct g order by g) from unnest(p_gunler) g), p_bas, p_bit, now(), auth.uid())
  on conflict (kooperatif_id) do update set gunler = excluded.gunler, bas = excluded.bas, bit = excluded.bit, guncelleme = now(), guncelleyen = auth.uid();
end $$;
revoke all on function public.koop_mesai_kaydet(uuid, smallint[], time, time) from public, anon;
grant execute on function public.koop_mesai_kaydet(uuid, smallint[], time, time) to authenticated;

-- ---------------- 2) Toplayıcının onayı ve konum kayıtları ----------------
alter table public.kooperatif_yetkilileri add column if not exists konum_onay timestamptz;

create table if not exists public.kooperatif_konum (
  id bigint generated always as identity primary key,
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  calisan_id uuid not null references public.kooperatif_yetkilileri(id) on delete cascade,
  zaman timestamptz not null default now(),
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  dogruluk real check (dogruluk is null or dogruluk >= 0),
  kaynak text not null default 'ara' check (kaynak in ('ara', 'kayit')),
  uye_id uuid references public.kooperatif_uyeleri(id) on delete set null
);
create index if not exists kooperatif_konum_koop_zaman on public.kooperatif_konum (kooperatif_id, zaman);
create index if not exists kooperatif_konum_calisan_zaman on public.kooperatif_konum (calisan_id, zaman desc);
alter table public.kooperatif_konum enable row level security;
revoke all on public.kooperatif_konum from anon, authenticated;
grant select on public.kooperatif_konum to authenticated;
drop policy if exists koop_konum_oku on public.kooperatif_konum;
create policy koop_konum_oku on public.kooperatif_konum for select to authenticated using (public.kooperatif_yonetici_mi(kooperatif_id));

-- Toplayıcının kendi durumu: mesai, onay, şu an mesaide mi
create or replace function public.koop_konum_ben(p_koop uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_id uuid := public._koop_calisan_id(p_koop); y record;
begin
  if v_id is null then raise exception 'Bu kooperatifin çalışanı değilsiniz.' using errcode = '42501'; end if;
  select rol, konum_onay into y from public.kooperatif_yetkilileri where id = v_id;
  return jsonb_build_object('mesai', public._koop_mesai_json(p_koop), 'onay', y.konum_onay, 'mesaide', public._koop_mesaide(p_koop),
                            'toplayici', y.rol = 'personel');
end $$;
revoke all on function public.koop_konum_ben(uuid) from public, anon;
grant execute on function public.koop_konum_ben(uuid) to authenticated;

-- Toplayıcı onay verir (true) veya geri alır (false)
create or replace function public.koop_konum_onay(p_koop uuid, p_onay boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_id uuid := public._koop_calisan_id(p_koop);
begin
  if v_id is null then raise exception 'Bu kooperatifin çalışanı değilsiniz.' using errcode = '42501'; end if;
  update public.kooperatif_yetkilileri set konum_onay = case when p_onay then now() else null end where id = v_id;
end $$;
revoke all on function public.koop_konum_onay(uuid, boolean) from public, anon;
grant execute on function public.koop_konum_onay(uuid, boolean) to authenticated;

-- Konum ekle. Dönüş: 'kaydedildi' | 'mesai_disi' | 'onay_yok' | 'sik' | 'toplayici_degil'
create or replace function public.koop_konum_ekle(p_koop uuid, p_lat double precision, p_lng double precision, p_dogruluk real,
                                                  p_kaynak text default 'ara', p_uye uuid default null) returns text
language plpgsql security definer set search_path = public as $$
declare v_id uuid := public._koop_calisan_id(p_koop); y record; v_son timestamptz;
begin
  if v_id is null then raise exception 'Bu kooperatifin çalışanı değilsiniz.' using errcode = '42501'; end if;
  select rol, konum_onay into y from public.kooperatif_yetkilileri where id = v_id;
  if y.rol <> 'personel' then return 'toplayici_degil'; end if;
  if y.konum_onay is null then return 'onay_yok'; end if;
  if not public._koop_mesaide(p_koop) then return 'mesai_disi'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then raise exception 'Konum geçersiz.'; end if;
  if coalesce(p_kaynak, 'ara') not in ('ara', 'kayit') then raise exception 'Konum türü geçersiz.'; end if;
  if p_uye is not null and not exists (select 1 from public.kooperatif_uyeleri u where u.id = p_uye and u.kooperatif_id = p_koop) then p_uye := null; end if;
  -- ara noktalar en sık dakikada bir; günde en çok 1500 nokta
  select max(zaman) into v_son from public.kooperatif_konum where calisan_id = v_id and kaynak = 'ara';
  if coalesce(p_kaynak, 'ara') = 'ara' and v_son > now() - interval '50 seconds' then return 'sik'; end if;
  if (select count(*) from public.kooperatif_konum where calisan_id = v_id and zaman >= now() - interval '1 day') >= 1500 then return 'sik'; end if;
  insert into public.kooperatif_konum (kooperatif_id, calisan_id, lat, lng, dogruluk, kaynak, uye_id)
  values (p_koop, v_id, round(p_lat::numeric, 6), round(p_lng::numeric, 6), least(p_dogruluk, 100000), coalesce(p_kaynak, 'ara'), p_uye);
  -- 90 günden eski kayıtlar silinir
  delete from public.kooperatif_konum where kooperatif_id = p_koop and zaman < now() - interval '90 days';
  return 'kaydedildi';
end $$;
revoke all on function public.koop_konum_ekle(uuid, double precision, double precision, real, text, uuid) from public, anon;
grant execute on function public.koop_konum_ekle(uuid, double precision, double precision, real, text, uuid) to authenticated;

-- Yönetici: bir günün konumları, toplayıcıların onay durumu ve mesai (tek çağrı)
create or replace function public.koop_konumlar(p_koop uuid, p_gun date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.kooperatif_yonetici_mi(p_koop) then raise exception 'Konumları yalnız kooperatif yöneticisi görür.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'mesai', public._koop_mesai_json(p_koop),
    'mesaide', public._koop_mesaide(p_koop),
    'calisanlar', coalesce((select jsonb_agg(jsonb_build_object('id', y.id, 'ad', coalesce(y.ad, p.kullanici_adi, split_part(y.eposta, '@', 1)), 'aktif', y.aktif,
                                   'onay', y.konum_onay,
                                   'son', (select max(k.zaman) from public.kooperatif_konum k where k.calisan_id = y.id)) order by coalesce(y.ad, p.kullanici_adi, y.eposta))
                            from public.kooperatif_yetkilileri y left join public.user_profiles p on p.user_id = y.user_id
                            where y.kooperatif_id = p_koop and y.rol = 'personel'), '[]'::jsonb),
    'noktalar', coalesce((select jsonb_agg(jsonb_build_object('calisan_id', k.calisan_id, 'zaman', k.zaman, 'lat', k.lat, 'lng', k.lng, 'dogruluk', k.dogruluk,
                                 'kaynak', k.kaynak, 'uye', case when u.id is null then null else u.uye_no || ' – ' || u.ad end) order by k.zaman, k.id)
                          from public.kooperatif_konum k left join public.kooperatif_uyeleri u on u.id = k.uye_id
                          where k.kooperatif_id = p_koop and (k.zaman at time zone 'Europe/Istanbul')::date = p_gun), '[]'::jsonb));
end $$;
revoke all on function public.koop_konumlar(uuid, date) from public, anon;
grant execute on function public.koop_konumlar(uuid, date) to authenticated;

-- ---------------- Canlı ekran: yöneticinin haritası yeni nokta gelince kendiliğinden yenilenir ----------------
do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['kooperatif_konum', 'kooperatif_mesai'] loop
      if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;
