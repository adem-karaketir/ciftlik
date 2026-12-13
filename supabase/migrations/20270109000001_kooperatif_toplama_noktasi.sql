-- =====================================================================
-- Agrovia 41. veritabanı dosyası (Sürüm 3.98) – üyenin toplama noktası ve "uzak kayıt" işareti
-- (Bölüm 43.5.13 adım 5, konum ve harita – 3.97'nin devamı)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 40. dosyadan SONRA çalıştırın.
--
-- 1) Toplama noktası: süt toplayıcı bir üyenin sütünü ilk kez kaydettiği yer, o üyenin toplama noktası olarak
--    ÖNERİLİR (konum doğruluğu 100 m'den iyiyse). Yönetici Çalışanlar › Konumlar'da öneriyi onaylar veya kaldırır.
-- 2) Uzak kayıt: üyenin onaylı toplama noktası varsa, süt kaydının yapıldığı yer bu noktaya sınırdan (varsayılan
--    1 km; yönetici 500 m – 5 km arası seçer) uzaksa kayıt "uzak kayıt" olarak işaretlenir. Konum doğruluğu payı
--    düşülerek hesaplanır (yanlış alarm olmasın). Bu bir uyarıdır; süt kaydını engellemez.
-- 3) Toplama noktasını ve uzak kayıtları yalnız kooperatif yöneticisi görür ve değiştirir.
-- =====================================================================

do $$ begin
  if to_regprocedure('public.koop_konum_ekle(uuid,double precision,double precision,real,text,uuid)') is null
     or to_regclass('public.kooperatif_mesai') is null then
    raise exception 'Önce 40. dosyayı (20270108000001_kooperatif_konum.sql) çalıştırın, sonra bu dosyayı.';
  end if;
end $$;

-- ---------------- Sütunlar ----------------
alter table public.kooperatif_uyeleri add column if not exists nokta_lat double precision;
alter table public.kooperatif_uyeleri add column if not exists nokta_lng double precision;
alter table public.kooperatif_uyeleri add column if not exists nokta_onay boolean not null default false;
alter table public.kooperatif_uyeleri add column if not exists nokta_zaman timestamptz;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'kooperatif_uyeleri_nokta') then
    alter table public.kooperatif_uyeleri add constraint kooperatif_uyeleri_nokta check (
      (nokta_lat is null and nokta_lng is null and not nokta_onay)
      or (nokta_lat between -90 and 90 and nokta_lng between -180 and 180));
  end if;
end $$;

alter table public.kooperatif_mesai add column if not exists uzak_m integer not null default 1000;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'kooperatif_mesai_uzak') then
    alter table public.kooperatif_mesai add constraint kooperatif_mesai_uzak check (uzak_m between 100 and 20000);
  end if;
end $$;

alter table public.kooperatif_konum add column if not exists mesafe_m integer;
alter table public.kooperatif_konum add column if not exists uzak boolean not null default false;

-- İki nokta arası mesafe (metre, haversine)
create or replace function public._mesafe_m(a_lat double precision, a_lng double precision, b_lat double precision, b_lng double precision)
returns double precision language sql immutable set search_path = public as $$
  select 2 * 6371000 * asin(least(1, sqrt(power(sin(radians(b_lat - a_lat) / 2), 2)
         + cos(radians(a_lat)) * cos(radians(b_lat)) * power(sin(radians(b_lng - a_lng) / 2), 2))))
$$;

-- Bir üyenin süt kaydı noktalarının mesafesini ve "uzak" işaretini yeniden hesaplar (nokta onaylanınca/kaldırılınca)
create or replace function public._koop_uzak_hesapla(p_koop uuid, p_uye uuid) returns void
language sql security definer set search_path = public as $$
  update public.kooperatif_konum k
     set mesafe_m = case when u.nokta_lat is null then null else round(public._mesafe_m(u.nokta_lat, u.nokta_lng, k.lat, k.lng))::int end,
         uzak = coalesce(u.nokta_onay and public._mesafe_m(u.nokta_lat, u.nokta_lng, k.lat, k.lng) - coalesce(k.dogruluk, 0)
                         > coalesce((select m.uzak_m from public.kooperatif_mesai m where m.kooperatif_id = p_koop), 1000), false)
    from public.kooperatif_uyeleri u
   where u.id = p_uye and k.uye_id = u.id and k.kooperatif_id = p_koop and k.kaynak = 'kayit'
$$;
revoke all on function public._koop_uzak_hesapla(uuid, uuid) from public, anon, authenticated;

-- Mesai bilgisine uzak kayıt sınırı da eklenir
create or replace function public._koop_mesai_json(p_koop uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('gunler', to_jsonb(m.gunler), 'bas', to_char(m.bas, 'HH24:MI'), 'bit', to_char(m.bit, 'HH24:MI'), 'uzak_m', m.uzak_m)
  from public.kooperatif_mesai m where m.kooperatif_id = p_koop
$$;
revoke all on function public._koop_mesai_json(uuid) from public, anon, authenticated;

-- ---------------- Konum ekle (40. dosyadakinin yerine; imza aynı) ----------------
create or replace function public.koop_konum_ekle(p_koop uuid, p_lat double precision, p_lng double precision, p_dogruluk real,
                                                  p_kaynak text default 'ara', p_uye uuid default null) returns text
language plpgsql security definer set search_path = public as $$
declare v_id uuid := public._koop_calisan_id(p_koop); y record; v_son timestamptz; u record; v_mesafe double precision; v_uzak boolean := false;
begin
  if v_id is null then raise exception 'Bu kooperatifin çalışanı değilsiniz.' using errcode = '42501'; end if;
  select rol, konum_onay into y from public.kooperatif_yetkilileri where id = v_id;
  if y.rol <> 'personel' then return 'toplayici_degil'; end if;
  if y.konum_onay is null then return 'onay_yok'; end if;
  if not public._koop_mesaide(p_koop) then return 'mesai_disi'; end if;
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then raise exception 'Konum geçersiz.'; end if;
  if coalesce(p_kaynak, 'ara') not in ('ara', 'kayit') then raise exception 'Konum türü geçersiz.'; end if;
  if p_uye is not null and not exists (select 1 from public.kooperatif_uyeleri x where x.id = p_uye and x.kooperatif_id = p_koop) then p_uye := null; end if;
  -- ara noktalar en sık dakikada bir; günde en çok 1500 nokta
  select max(zaman) into v_son from public.kooperatif_konum where calisan_id = v_id and kaynak = 'ara';
  if coalesce(p_kaynak, 'ara') = 'ara' and v_son > now() - interval '50 seconds' then return 'sik'; end if;
  if (select count(*) from public.kooperatif_konum where calisan_id = v_id and zaman >= now() - interval '1 day') >= 1500 then return 'sik'; end if;
  p_lat := round(p_lat::numeric, 6); p_lng := round(p_lng::numeric, 6);
  -- süt kaydı ve üye belli: toplama noktası önerisi veya uzak kayıt denetimi
  if p_kaynak = 'kayit' and p_uye is not null then
    select nokta_lat, nokta_lng, nokta_onay into u from public.kooperatif_uyeleri where id = p_uye;
    if u.nokta_lat is null then
      if coalesce(p_dogruluk, 0) <= 100 then
        update public.kooperatif_uyeleri set nokta_lat = p_lat, nokta_lng = p_lng, nokta_onay = false, nokta_zaman = now() where id = p_uye;
      end if;
    else
      v_mesafe := public._mesafe_m(u.nokta_lat, u.nokta_lng, p_lat, p_lng);
      v_uzak := u.nokta_onay and v_mesafe - coalesce(p_dogruluk, 0)
                > coalesce((select m.uzak_m from public.kooperatif_mesai m where m.kooperatif_id = p_koop), 1000);
    end if;
  end if;
  insert into public.kooperatif_konum (kooperatif_id, calisan_id, lat, lng, dogruluk, kaynak, uye_id, mesafe_m, uzak)
  values (p_koop, v_id, p_lat, p_lng, least(p_dogruluk, 100000), coalesce(p_kaynak, 'ara'), p_uye, round(v_mesafe)::int, v_uzak);
  -- 90 günden eski kayıtlar silinir
  delete from public.kooperatif_konum where kooperatif_id = p_koop and zaman < now() - interval '90 days';
  return 'kaydedildi';
end $$;
revoke all on function public.koop_konum_ekle(uuid, double precision, double precision, real, text, uuid) from public, anon;
grant execute on function public.koop_konum_ekle(uuid, double precision, double precision, real, text, uuid) to authenticated;

-- ---------------- Yönetici: toplama noktasını onayla / değiştir / kaldır ----------------
-- p_lat, p_lng verilirse nokta bu yer olarak onaylanır; ikisi de null ise nokta kaldırılır (sonraki süt kaydı yeniden önerir).
create or replace function public.koop_uye_nokta(p_koop uuid, p_uye uuid, p_lat double precision, p_lng double precision) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.kooperatif_yonetici_mi(p_koop) then raise exception 'Toplama noktasını yalnız kooperatif yöneticisi değiştirir.' using errcode = '42501'; end if;
  if not exists (select 1 from public.kooperatif_uyeleri where id = p_uye and kooperatif_id = p_koop) then raise exception 'Üye bulunamadı.'; end if;
  if p_lat is null and p_lng is null then
    update public.kooperatif_uyeleri set nokta_lat = null, nokta_lng = null, nokta_onay = false, nokta_zaman = null where id = p_uye;
  elsif p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then
    raise exception 'Konum geçersiz.';
  else
    update public.kooperatif_uyeleri set nokta_lat = round(p_lat::numeric, 6), nokta_lng = round(p_lng::numeric, 6), nokta_onay = true, nokta_zaman = now() where id = p_uye;
  end if;
  perform public._koop_uzak_hesapla(p_koop, p_uye);
end $$;
revoke all on function public.koop_uye_nokta(uuid, uuid, double precision, double precision) from public, anon;
grant execute on function public.koop_uye_nokta(uuid, uuid, double precision, double precision) to authenticated;

-- ---------------- Yönetici: uzak kayıt sınırı (metre) ----------------
create or replace function public.koop_uzak_sinir_kaydet(p_koop uuid, p_metre integer) returns void
language plpgsql security definer set search_path = public as $$
declare v_uye uuid;
begin
  if not public.kooperatif_yonetici_mi(p_koop) then raise exception 'Bu ayarı yalnız kooperatif yöneticisi değiştirir.' using errcode = '42501'; end if;
  if p_metre is null or p_metre not between 100 and 20000 then raise exception 'Sınır 100 m ile 20 km arasında olmalı.'; end if;
  -- mesai girilmeden satır açılmaz (mesai yokken konum alınmaz kuralı bozulmasın)
  update public.kooperatif_mesai set uzak_m = p_metre, guncelleme = now(), guncelleyen = auth.uid() where kooperatif_id = p_koop;
  if not found then raise exception 'Önce mesai saatlerini girin.'; end if;
  for v_uye in select id from public.kooperatif_uyeleri where kooperatif_id = p_koop and nokta_onay loop
    perform public._koop_uzak_hesapla(p_koop, v_uye);
  end loop;
end $$;
revoke all on function public.koop_uzak_sinir_kaydet(uuid, integer) from public, anon;
grant execute on function public.koop_uzak_sinir_kaydet(uuid, integer) to authenticated;

-- ---------------- Yönetici: günün konumları (40. dosyadakinin yerine) – uzak kayıt ve toplama noktaları da gelir ----------------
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
                                 'kaynak', k.kaynak, 'uye', case when u.id is null then null else u.uye_no || ' – ' || u.ad end,
                                 'uye_id', k.uye_id, 'mesafe_m', k.mesafe_m, 'uzak', k.uzak) order by k.zaman, k.id)
                          from public.kooperatif_konum k left join public.kooperatif_uyeleri u on u.id = k.uye_id
                          where k.kooperatif_id = p_koop and (k.zaman at time zone 'Europe/Istanbul')::date = p_gun), '[]'::jsonb),
    'uyeler', coalesce((select jsonb_agg(jsonb_build_object('id', u.id, 'ad', u.uye_no || ' – ' || u.ad, 'lat', u.nokta_lat, 'lng', u.nokta_lng,
                                 'onay', u.nokta_onay, 'zaman', u.nokta_zaman, 'toplayici_id', u.toplayici_id) order by u.nokta_onay, u.uye_no)
                        from public.kooperatif_uyeleri u
                        where u.kooperatif_id = p_koop and u.aktif and u.nokta_lat is not null), '[]'::jsonb));
end $$;
revoke all on function public.koop_konumlar(uuid, date) from public, anon;
grant execute on function public.koop_konumlar(uuid, date) to authenticated;
