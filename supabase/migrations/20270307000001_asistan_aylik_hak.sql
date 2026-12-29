-- Agrovia 95. veritabanı dosyası (Sürüm 5.33) – Agrovia AI için aylık soru hakkı.
-- Paketler sayfasında yazan haklar artık sayılır: Ücretsiz 20, Küçük 100, Orta 300, Büyük 600 soru (ayda, işletme başına);
-- kooperatif: günde 3.000 litreye kadar 300, 10.000 litreye kadar 1.000 soru.
--
-- * Günlük sınırlar (ai_ayar) aynen sürer; aylık hak onların üstüne eklenir. Önce hangisi dolarsa o durdurur.
-- * Ay, Türkiye saatiyle ayın 1'inde başlar. Haktan düşen soru günlük sayaçla aynıdır (_ai_sayilir): hata, hazır cevap ve bulunamayan konu düşmez.
-- * Uygulamanın kayıtlardan kendisinin hesapladığı cevaplar sunucuya gelmez, hiç sayılmaz.
-- * Beta, deneme, kurucu ve kurumsal işletmeler ile beta ve denemedeki kooperatiflerde aylık sınır yoktur; yalnız günlük sınır uygulanır.
-- * Hak sayısı pakettedir (plans.ai_aylik); sonradan elle değiştirilirse bu dosya yeniden çalıştırılınca bozulmaz.
-- Tekrar çalıştırılabilir. 92. dosyadan sonra. Uygulama bu dosya çalıştırılmadan da çalışır (aylık sayı görünmez).
-- Uygulama önce yayınlanır: aylık hak bitti mesajını uygulama yazar (eski "asistan" sunucu işlevi kota_ay sebebini bilmez, soruyu yine de durdurur).

do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'plans' and column_name = 'ai_aylik') then
    alter table public.plans add column ai_aylik int check (ai_aylik is null or ai_aylik >= 0);
    update public.plans set ai_aylik = case kod when 'ucretsiz' then 20 when 'kucuk' then 100 when 'orta' then 300 when 'buyuk' then 600 end
      where kod in ('ucretsiz', 'kucuk', 'orta', 'buyuk');
  end if;
end $$;
comment on column public.plans.ai_aylik is 'Ayda kaç Agrovia AI sorusu (işletme başına). Boşsa aylık sınır yok, yalnız günlük sınır uygulanır.';

-- Türkiye ayının başlangıcı
create or replace function public._ai_ay_basi() returns timestamptz
language sql stable set search_path = public, pg_temp as $$
  select date_trunc('month', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul'
$$;

-- Bu ayki hak ve haktan düşen soru. hak null: aylık sınır yok
create or replace function public._ai_aylik(p_farm uuid, p_koop uuid, out hak int, out soru int)
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if p_farm is not null then
    select p.ai_aylik into hak from public._etkin_paket(p_farm) p;
    select count(*) into soru from public.ai_kullanim where farm_id = p_farm and zaman >= public._ai_ay_basi() and public._ai_sayilir(sonuc, zaman);
  else
    if (select e.durum from public._koop_abonelik_etkin(p_koop) e) in ('aktif', 'gecikmede') then
      hak := case public._koop_uygun_paket(public._koop_gunluk_litre(p_koop)) when 'k3000' then 300 when 'k10000' then 1000 end;
    end if;
    select count(*) into soru from public.ai_kullanim where kooperatif_id = p_koop and zaman >= public._ai_ay_basi() and public._ai_sayilir(sonuc, zaman);
  end if;
end $$;

-- 74. dosyadaki denetim + aylık hak
create or replace function public._ai_denetle(p_farm uuid, out sebep text, out kalan int, out sinir int)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare a public.ai_ayar; g timestamptz := public._ai_gun_basi(); v uuid := auth.uid();
  k int; f int; t int; deneme int; ay record;
begin
  kalan := 0; sinir := 0;
  sebep := public._ai_yetki(p_farm, null);
  if sebep is not null then return; end if;
  select * into a from public.ai_ayar where id = 1;
  sinir := a.kisi_sinir;
  select count(*) filter (where user_id = v and public._ai_sayilir(sonuc, zaman)),
         count(*) filter (where farm_id = p_farm and public._ai_sayilir(sonuc, zaman)),
         count(*) filter (where public._ai_sayilir(sonuc, zaman)),
         count(*) filter (where user_id = v)
    into k, f, t, deneme from public.ai_kullanim where zaman >= g;
  select * into ay from public._ai_aylik(p_farm, null);
  kalan := greatest(0, least(a.kisi_sinir - k, a.isletme_sinir - f, a.genel_sinir - t, ay.hak - ay.soru)); -- hak null ise aylık sınır yoktur; least null değeri atlar
  -- Hakkı düşmeyen denemeler (hata, bulunamadı) de sınırsız değildir: günde en çok sınırın 3 katı
  if ay.soru >= ay.hak then sebep := 'kota_ay';
  elsif k >= a.kisi_sinir or deneme >= a.kisi_sinir * 3 then sebep := 'kota_kisi'; kalan := 0;
  elsif f >= a.isletme_sinir then sebep := 'kota_isletme';
  elsif t >= a.genel_sinir then sebep := 'kota_genel';
  elsif (select count(*) from public.ai_kullanim where user_id = v and zaman > now() - interval '1 minute') >= 3 then sebep := 'hiz';
  end if;
end $$;

create or replace function public._ai_denetle_koop(p_koop uuid, out sebep text, out kalan int, out sinir int)
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare a public.ai_ayar; g timestamptz := public._ai_gun_basi(); v uuid := auth.uid();
  k int; f int; t int; deneme int; ay record;
begin
  kalan := 0; sinir := 0;
  sebep := public._ai_yetki(null, p_koop);
  if sebep is not null then return; end if;
  select * into a from public.ai_ayar where id = 1;
  sinir := a.kisi_sinir;
  select count(*) filter (where user_id = v and public._ai_sayilir(sonuc, zaman)),
         count(*) filter (where kooperatif_id = p_koop and public._ai_sayilir(sonuc, zaman)),
         count(*) filter (where public._ai_sayilir(sonuc, zaman)),
         count(*) filter (where user_id = v)
    into k, f, t, deneme from public.ai_kullanim where zaman >= g;
  select * into ay from public._ai_aylik(null, p_koop);
  kalan := greatest(0, least(a.kisi_sinir - k, a.isletme_sinir - f, a.genel_sinir - t, ay.hak - ay.soru)); -- hak null ise aylık sınır yoktur; least null değeri atlar
  if ay.soru >= ay.hak then sebep := 'kota_ay';
  elsif k >= a.kisi_sinir or deneme >= a.kisi_sinir * 3 then sebep := 'kota_kisi'; kalan := 0;
  elsif f >= a.isletme_sinir then sebep := 'kota_isletme';
  elsif t >= a.genel_sinir then sebep := 'kota_genel';
  elsif (select count(*) from public.ai_kullanim where user_id = v and zaman > now() - interval '1 minute') >= 3 then sebep := 'hiz';
  end if;
end $$;

create or replace function public.ai_durum(p_farm uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare d record; ay record; v_gorunur boolean;
begin
  select * into d from public._ai_denetle(p_farm);
  v_gorunur := coalesce(d.sebep, '') not in ('giris', 'uye_degil', 'kapali', 'isletme_kapali');
  if v_gorunur then select * into ay from public._ai_aylik(p_farm, null); else select null::int as hak, null::int as soru into ay; end if;
  return jsonb_build_object('gorunur', v_gorunur, 'isletme_kapali', d.sebep is not distinct from 'isletme_kapali', 'sebep', d.sebep, 'kalan', d.kalan, 'sinir', d.sinir,
    'ay_hak', ay.hak, 'ay_kalan', case when ay.hak is not null then greatest(0, ay.hak - ay.soru) end);
end $$;

create or replace function public.ai_koop_durum(p_koop uuid) returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare d record; ay record; v_gorunur boolean;
begin
  select * into d from public._ai_denetle_koop(p_koop);
  v_gorunur := coalesce(d.sebep, '') not in ('giris', 'uye_degil', 'kapali', 'isletme_kapali');
  if v_gorunur then select * into ay from public._ai_aylik(null, p_koop); else select null::int as hak, null::int as soru into ay; end if;
  return jsonb_build_object('gorunur', v_gorunur, 'isletme_kapali', d.sebep is not distinct from 'isletme_kapali', 'sebep', d.sebep, 'kalan', d.kalan, 'sinir', d.sinir,
    'ay_hak', ay.hak, 'ay_kalan', case when ay.hak is not null then greatest(0, ay.hak - ay.soru) end);
end $$;

-- 74. dosyadaki kapanış + aylık hak
create or replace function public.ai_sunucu_bitir(p_id uuid, p_sonuc text, p_hata text default null, p_model text default null,
  p_giris int default null, p_cikis int default null, p_sure int default null, p_servis text default null, p_bekle int default null,
  p_sinir_istek int default null, p_sinir_parca int default null, p_sinir_dk_istek int default null, p_sinir_gun_parca int default null) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_kapandi boolean; q public.ai_kullanim; a public.ai_ayar; c public.ai_servis_cagri; g timestamptz := public._ai_gun_basi(); k int; f int; t int; ay record;
begin
  if p_sonuc is null or p_sonuc = 'bekliyor' then raise exception 'Geçersiz sonuç' using errcode = '22023'; end if;
  if p_servis is not null and p_servis not in ('bitti', 'ret', 'belirsiz') then raise exception 'Geçersiz servis sonucu' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtext('agrovia_ai_kota'));
  update public.ai_kullanim set sonuc = p_sonuc, hata_kod = left(p_hata, 40), model = left(p_model, 80), giris_parca = p_giris, cikis_parca = p_cikis, sure_ms = p_sure
    where id = p_id and sonuc = 'bekliyor';
  v_kapandi := found;
  -- Kullanım bilinmiyorsa "bitti" kabul edilmez: ayrılan miktar sayılmaya devam eder
  update public.ai_servis_cagri set giris = p_giris, cikis = p_cikis,
      durum = case when p_servis = 'bitti' and p_giris is not null and p_cikis is not null then 'bitti' when p_servis = 'ret' then 'ret' else 'belirsiz' end
    where soru_id = p_id and (durum = 'acik' or (durum = 'belirsiz' and p_servis = 'bitti')) returning * into c;
  -- p_sinir_istek: günlük istek • p_sinir_parca: dakikalık parça (cevap başlıkları) • ötekiler yalnız servis reddettiğinde öğrenilir
  if c.id is not null and (p_bekle > 0 or p_sinir_istek > 0 or p_sinir_parca > 0 or p_sinir_dk_istek > 0 or p_sinir_gun_parca > 0) then
    insert into public.ai_servis_durum as d (model, bekle_son, gun_istek, dk_parca, dk_istek, gun_parca, gozlem)
      values (c.model, case when p_bekle > 0 then now() + make_interval(secs => least(p_bekle, 86400)) end, nullif(greatest(p_sinir_istek, 0), 0), nullif(greatest(p_sinir_parca, 0), 0),
              nullif(greatest(p_sinir_dk_istek, 0), 0), nullif(greatest(p_sinir_gun_parca, 0), 0),
              case when p_sinir_istek > 0 or p_sinir_parca > 0 or p_sinir_dk_istek > 0 or p_sinir_gun_parca > 0 then now() end)
      on conflict (model) do update set bekle_son = greatest(d.bekle_son, excluded.bekle_son), gun_istek = coalesce(excluded.gun_istek, d.gun_istek),
        dk_parca = coalesce(excluded.dk_parca, d.dk_parca), dk_istek = coalesce(excluded.dk_istek, d.dk_istek), gun_parca = coalesce(excluded.gun_parca, d.gun_parca),
        gozlem = coalesce(excluded.gozlem, d.gozlem);
  end if;
  select * into q from public.ai_kullanim where id = p_id;
  if not found then return jsonb_build_object('kapandi', false); end if;
  select * into a from public.ai_ayar where id = 1;
  select count(*) filter (where user_id = q.user_id), count(*) filter (where farm_id = q.farm_id or kooperatif_id = q.kooperatif_id), count(*)
    into k, f, t from public.ai_kullanim where zaman >= g and public._ai_sayilir(sonuc, zaman);
  select * into ay from public._ai_aylik(q.farm_id, q.kooperatif_id);
  return jsonb_build_object('kapandi', v_kapandi, 'kalan', greatest(0, least(a.kisi_sinir - k, a.isletme_sinir - f, a.genel_sinir - t, ay.hak - ay.soru)),
    'ay_hak', ay.hak, 'ay_kalan', case when ay.hak is not null then greatest(0, ay.hak - ay.soru) end,
    'dolu', case when ay.soru >= ay.hak then 'kota_ay' when k >= a.kisi_sinir then 'kota_kisi' when f >= a.isletme_sinir then 'kota_isletme' when t >= a.genel_sinir then 'kota_genel' end);
end $$;

revoke all on function public._ai_ay_basi(), public._ai_aylik(uuid, uuid), public._ai_denetle(uuid), public._ai_denetle_koop(uuid) from public, anon, authenticated;
revoke all on function public.ai_durum(uuid), public.ai_koop_durum(uuid) from public, anon;
grant execute on function public.ai_durum(uuid), public.ai_koop_durum(uuid) to authenticated;

notify pgrst, 'reload schema';
