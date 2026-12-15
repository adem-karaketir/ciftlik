-- Agrovia 54. veritabanı dosyası (Sürüm 4.30) – rapor 4, Paket 4 "veri doğruluğu".
-- 1) H-01: hayvan bazlı sağımda günün toplamı telefonda değil veritabanında hesaplanır. İki kişi aynı gün aynı anda
--    (biri sabah, biri akşam ya da farklı inekler) girerse toplam artık birbirinin ineklerini kaybetmez:
--    inek_sut_kaydet ölçümleri yazar, günü kilitler, toplamı cow_milk_records'tan yeniden kurar ve milk_days'e yazar.
-- 2) H-03: doğum tek işlemde kaydedilir (dogum_kaydet): doğum olayı, yavrular ve annenin durumu ya hep birlikte yazılır
--    ya hiç yazılmaz; bağlantı yarıda kesilirse "doğurdu ama yavru yok" kalmaz.
-- İki fonksiyon da çağıranın yetkisiyle çalışır (security invoker): satır izinleri (RLS), abonelik, işletme bağı ve
-- denetim tetikleri eskisi gibi uygulanır. Ön yüz bu dosya çalıştırılmadan da eski yoldan çalışır.
-- Tekrar çalıştırılabilir. 53. dosyadan sonra.

-- ---------------------------------------------------------------- 1) Hayvan bazlı süt
-- p_olcumler: [{"animal_id": uuid, "litre": sayı|null, "ilacli": bool}] – yalnız değişen ölçümler; litre null = "ölçülmedi"
create or replace function public.inek_sut_kaydet(p_farm uuid, p_tarih date, p_sagim text, p_olcumler jsonb,
  p_buzagi numeric, p_harici numeric, p_dokulen numeric, p_ilacli_onay boolean, p_not text) returns jsonb
language plpgsql security invoker set search_path = public as $$
declare
  v_eski public.milk_days%rowtype;
  v_sabah numeric; v_aksam numeric; v_tek numeric; v_ilacli numeric; v_toplam numeric;
  v_buz numeric := coalesce(p_buzagi, 0); v_har numeric := coalesce(p_harici, 0); v_dok numeric := coalesce(p_dokulen, 0);
begin
  if not public.uye_mi(p_farm) then raise exception 'Bu işletmeye kayıt yetkiniz yok.' using errcode = '42501'; end if;
  if p_sagim not in ('sabah', 'aksam', 'tek') then raise exception 'Geçersiz sağım.'; end if;
  if v_buz < 0 or v_har < 0 or v_dok < 0 then raise exception 'Ayrılan süt eksi olamaz.'; end if;
  if jsonb_typeof(coalesce(p_olcumler, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_olcumler, '[]'::jsonb)) > 2000 then
    raise exception 'Geçersiz ölçüm listesi.';
  end if;
  -- Aynı işletmenin aynı günü için bir yazan beklesin (iki telefon aynı anda)
  perform pg_advisory_xact_lock(hashtextextended(p_farm::text || '|' || p_tarih::text, 54));

  insert into public.cow_milk_records (farm_id, animal_id, tarih, sagim, litre, ilacli)
  select p_farm, (o->>'animal_id')::uuid, p_tarih, p_sagim::public.sagim,
         case when o->>'litre' is null then null else (o->>'litre')::numeric end, coalesce((o->>'ilacli')::boolean, false)
    from jsonb_array_elements(coalesce(p_olcumler, '[]'::jsonb)) o
  on conflict (animal_id, tarih, sagim) do update set litre = excluded.litre, ilacli = excluded.ilacli;

  select * into v_eski from public.milk_days where farm_id = p_farm and tarih = p_tarih;
  -- Ölçülen sağımlar ölçümlerden; ölçülmeyen sağım, eski kayıt "günlük toplam" değilse eski değerinden (ön yüzdeki gunToplami ile aynı kural)
  select
    case when count(*) filter (where sagim = 'sabah') > 0 then round(sum(litre) filter (where sagim = 'sabah'), 1)
         when v_eski.farm_id is not null and not coalesce(v_eski.tek_giris, false) then v_eski.sabah_l end,
    case when count(*) filter (where sagim = 'aksam') > 0 then round(sum(litre) filter (where sagim = 'aksam'), 1)
         when v_eski.farm_id is not null and not coalesce(v_eski.tek_giris, false) then v_eski.aksam_l end,
    coalesce(round(sum(litre) filter (where sagim = 'tek'), 1), 0),
    case when count(*) > 0 then coalesce(round(sum(litre) filter (where ilacli), 1), 0) else coalesce(v_eski.ilacli_l, 0) end
    into v_sabah, v_aksam, v_tek, v_ilacli
    from public.cow_milk_records where farm_id = p_farm and tarih = p_tarih and litre is not null;
  v_toplam := round(coalesce(v_sabah, 0) + coalesce(v_aksam, 0) + v_tek, 1);
  if v_toplam < v_buz + v_har + v_dok + v_ilacli then
    raise exception 'Ayrılan süt toplamı, günün toplam sütünden fazla olamaz.';
  end if;

  insert into public.milk_days (farm_id, tarih, sabah_l, aksam_l, toplam_l, buzagi_l, harici_l, dokulen_l, ilacli_l, tek_giris, ilacli_ayri_onay, notlar)
  values (p_farm, p_tarih, v_sabah, v_aksam, v_toplam, v_buz, v_har, v_dok, v_ilacli, false, coalesce(p_ilacli_onay, false), nullif(trim(coalesce(p_not, '')), ''))
  on conflict (farm_id, tarih) do update set sabah_l = excluded.sabah_l, aksam_l = excluded.aksam_l, toplam_l = excluded.toplam_l,
    buzagi_l = excluded.buzagi_l, harici_l = excluded.harici_l, dokulen_l = excluded.dokulen_l, ilacli_l = excluded.ilacli_l,
    tek_giris = false, ilacli_ayri_onay = excluded.ilacli_ayri_onay, notlar = excluded.notlar;

  return jsonb_build_object('sabah', v_sabah, 'aksam', v_aksam, 'toplam', v_toplam, 'ilacli', v_ilacli);
end $$;
revoke all on function public.inek_sut_kaydet(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text) from public, anon;
grant execute on function public.inek_sut_kaydet(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text) to authenticated;

-- ---------------------------------------------------------------- 2) Doğum tek işlemde
-- p_yavrular: animals satırları (kupe, kupe_gecici, isim, cinsiyet, dogum_tarihi, irk, giris, anne_id, baba_id, baba_metin,
--             notlar, yasam, cikis_tarihi, cikis_nedeni). Döner: canlı yavruların id'leri (sırasıyla).
create or replace function public.dogum_kaydet(p_farm uuid, p_anne uuid, p_tarih date, p_olay boolean, p_sonuc text, p_notlar text,
  p_yavrular jsonb, p_anne_oldu boolean, p_anne_neden text) returns uuid[]
language plpgsql security invoker set search_path = public as $$
declare
  y jsonb; v_id uuid; v_ids uuid[] := '{}';
  r public.animals%rowtype;
begin
  if not public.uye_mi(p_farm) then raise exception 'Bu işletmeye kayıt yetkiniz yok.' using errcode = '42501'; end if;
  if not exists (select 1 from public.animals where id = p_anne and farm_id = p_farm) then
    raise exception 'Anne bu işletmede bulunamadı.';
  end if;
  if jsonb_typeof(coalesce(p_yavrular, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_yavrular, '[]'::jsonb)) > 6 then
    raise exception 'Geçersiz yavru listesi.';
  end if;

  if p_olay then
    insert into public.breeding_events (farm_id, animal_id, olay, tarih, sonuc, notlar)
    values (p_farm, p_anne, 'dogum', p_tarih, nullif(p_sonuc, ''), nullif(trim(coalesce(p_notlar, '')), ''));
  end if;

  for y in select * from jsonb_array_elements(coalesce(p_yavrular, '[]'::jsonb)) loop
    r := jsonb_populate_record(null::public.animals, y);
    insert into public.animals (farm_id, kupe, kupe_gecici, isim, cinsiyet, dogum_tarihi, irk, giris, anne_id, baba_id, baba_metin,
                                notlar, yasam, cikis_tarihi, cikis_nedeni)
    values (p_farm, r.kupe, coalesce(r.kupe_gecici, false), r.isim, r.cinsiyet, coalesce(r.dogum_tarihi, p_tarih), coalesce(nullif(r.irk, ''), 'Melez'), coalesce(nullif(r.giris, ''), 'İşletmede doğdu'),
            p_anne, r.baba_id, r.baba_metin, r.notlar, coalesce(r.yasam, 'Aktif'), r.cikis_tarihi, r.cikis_nedeni)
    returning id into v_id;
    if coalesce(r.yasam::text, 'Aktif') = 'Aktif' then v_ids := v_ids || v_id; end if;
  end loop;

  if p_anne_oldu then
    update public.animals set yasam = 'Öldü', cikis_tarihi = p_tarih, cikis_nedeni = coalesce(nullif(trim(coalesce(p_anne_neden, '')), ''), 'Doğumda öldü')
     where id = p_anne and farm_id = p_farm;
  else
    update public.animals set laktasyon = 'Sağmal' where id = p_anne and farm_id = p_farm;
  end if;
  return v_ids;
end $$;
revoke all on function public.dogum_kaydet(uuid, uuid, date, boolean, text, text, jsonb, boolean, text) from public, anon;
grant execute on function public.dogum_kaydet(uuid, uuid, date, boolean, text, text, jsonb, boolean, text) to authenticated;
