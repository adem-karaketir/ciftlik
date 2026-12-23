-- Agrovia 76. veritabanı dosyası (Sürüm 4.93) – 75. dosyanın bağımsız incelemesinden çıkan düzeltmeler.
-- 1) inek_sut_kaydet (54. dosya) aynı adla yenilenir. Telefondaki gunHesapla (src/domain/inekSut.ts) ile aynı kural:
--    a) Bir sağımın toplamı, ölçümlerin KAYITTAN ÖNCEKİ toplamına eşitse ölçümlerden gelmiştir: son ölçüm silinince toplam da silinir.
--    b) Eşit değilse elle (toplu) girilmiştir: yalnız o sağımın ölçümü değişirse yerini ölçümler alır, başka sağım dokunmaz.
--    c) "Günlük toplam" günü, ölçüm değişmedikçe olduğu gibi kalır. Elle yazılan ilaçlı süt bölümü korunur.
--    d) O tarihte süt beklemesi süren tedavisi olan ineğin ölçümü, telefon ne derse desin "ilaçlı" yazılır.
--    Dönen değerde "kural": 76 vardır; telefon bununla yeni kuralın çalıştığını anlar.
-- 2) koop_islem_kapat: cevabı gelmeyen cari kaydının yazılıp yazılmadığını söyler. Yazılmamışsa numarayı kapatır; yolda geciken
--    eski istek sonradan gelse bile yazamaz.
-- Var olan kayıtlara dokunmaz. Eski ön yüzle de çalışır; yeni ön yüz bu dosyadan önce de çalışır. Tekrar çalıştırılabilir. 75. dosyadan sonra.

-- "create table if not exists" yanlış kurulmuş bir tabloyu onarmaz: 75. dosyanın tablosu beklenen yapıda değilse burada durulur
do $$ begin
  if (select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'kooperatif_islem'
        and (column_name, data_type) in (('kooperatif_id', 'uuid'), ('islem', 'uuid'), ('ozet', 'text'), ('sonuc', 'integer'))) <> 4
     or not exists (select 1 from pg_constraint where conrelid = to_regclass('public.kooperatif_islem') and contype = 'p' and pg_get_constraintdef(oid) = 'PRIMARY KEY (kooperatif_id, islem)') then
    raise exception '75. dosya (20270212000001_kayit_kaybi.sql) çalıştırılmamış ya da kooperatif_islem tablosu beklenen yapıda değil.';
  end if;
end $$;

-- ---------------------------------------------------------------- 1) Hayvan bazlı süt
create or replace function public.inek_sut_kaydet(p_farm uuid, p_tarih date, p_sagim text, p_olcumler jsonb,
  p_buzagi numeric, p_harici numeric, p_dokulen numeric, p_ilacli_onay boolean, p_not text) returns jsonb
language plpgsql security invoker set search_path = public, pg_temp as $$
declare
  v_eski public.milk_days%rowtype;
  o record; s record;                          -- günün ölçümleri: kayıttan önce / sonra
  v_degisti boolean; v_eski_tek boolean; v_tek_kaldi boolean; v_elle_sabah boolean; v_elle_aksam boolean; v_toplu boolean := false; v_elle_kaldi boolean := false;
  v_sabah numeric; v_aksam numeric; v_ilacli numeric; v_toplam numeric; v_eski_ilacli numeric;
  v_buz numeric := coalesce(p_buzagi, 0); v_har numeric := coalesce(p_harici, 0); v_dok numeric := coalesce(p_dokulen, 0);
begin
  if not public.uye_mi(p_farm) then raise exception 'Bu işletmeye kayıt yetkiniz yok.' using errcode = '42501'; end if;
  if p_sagim is null or p_sagim not in ('sabah', 'aksam', 'tek') then raise exception 'Geçersiz sağım.'; end if;
  if v_buz < 0 or v_har < 0 or v_dok < 0 then raise exception 'Ayrılan süt eksi olamaz.'; end if;
  if jsonb_typeof(coalesce(p_olcumler, '[]'::jsonb)) <> 'array' or jsonb_array_length(coalesce(p_olcumler, '[]'::jsonb)) > 2000 then
    raise exception 'Geçersiz ölçüm listesi.';
  end if;
  -- Aynı işletmenin aynı günü için bir yazan beklesin (iki telefon aynı anda)
  perform pg_advisory_xact_lock(hashtextextended(p_farm::text || '|' || p_tarih::text, 54));

  select count(*) as n, round(sum(litre) filter (where sagim = 'sabah'), 1) as sabah, round(sum(litre) filter (where sagim = 'aksam'), 1) as aksam,
         round(sum(litre) filter (where sagim = 'tek'), 1) as tek, coalesce(round(sum(litre) filter (where ilacli), 1), 0) as ilacli
    into o from public.cow_milk_records where farm_id = p_farm and tarih = p_tarih and litre is not null;
  select exists (select 1 from jsonb_array_elements(coalesce(p_olcumler, '[]'::jsonb)) x
    left join public.cow_milk_records c on c.farm_id = p_farm and c.animal_id = (x->>'animal_id')::uuid and c.tarih = p_tarih and c.sagim = p_sagim::public.sagim
    where c.litre is distinct from round((x->>'litre')::numeric, 1)) into v_degisti;

  insert into public.cow_milk_records (farm_id, animal_id, tarih, sagim, litre, ilacli)
  select p_farm, (x->>'animal_id')::uuid, p_tarih, p_sagim::public.sagim, (x->>'litre')::numeric,
         coalesce((x->>'ilacli')::boolean, false) or exists (select 1 from public.treatments t where t.farm_id = p_farm and t.animal_id = (x->>'animal_id')::uuid
           and t.baslangic <= p_tarih and t.sut_bekleme_bitis >= p_tarih)
    from jsonb_array_elements(coalesce(p_olcumler, '[]'::jsonb)) x
  on conflict (animal_id, tarih, sagim) do update set litre = excluded.litre, ilacli = excluded.ilacli;

  select count(*) as n, round(sum(litre) filter (where sagim = 'sabah'), 1) as sabah, round(sum(litre) filter (where sagim = 'aksam'), 1) as aksam,
         round(sum(litre) filter (where sagim = 'tek'), 1) as tek, coalesce(round(sum(litre) filter (where ilacli), 1), 0) as ilacli
    into s from public.cow_milk_records where farm_id = p_farm and tarih = p_tarih and litre is not null;

  select * into v_eski from public.milk_days where farm_id = p_farm and tarih = p_tarih;
  v_eski_ilacli := coalesce(v_eski.ilacli_l, 0);
  -- Yalnız günün toplamı elle girilmiş: "günlük toplam" kaydı ya da ölçümlerle açıklanamayan, sabah/akşam ayrımı olmayan toplam
  v_eski_tek := coalesce(v_eski.tek_giris, false) or (v_eski.sabah_l is null and v_eski.aksam_l is null and coalesce(v_eski.toplam_l, 0) > 0
    and abs(v_eski.toplam_l - coalesce(o.tek, 0)) > 0.05);
  if v_eski_tek then v_eski.sabah_l := null; v_eski.aksam_l := null; end if;
  v_elle_sabah := v_eski.sabah_l is not null and (o.sabah is null or abs(v_eski.sabah_l - o.sabah) > 0.05);
  v_elle_aksam := v_eski.aksam_l is not null and (o.aksam is null or abs(v_eski.aksam_l - o.aksam) > 0.05);
  if v_elle_sabah and not (p_sagim = 'sabah' and v_degisti and s.sabah is not null) then
    v_sabah := v_eski.sabah_l; v_elle_kaldi := v_elle_kaldi or v_sabah > 0;
  else v_sabah := s.sabah; v_toplu := v_toplu or (v_elle_sabah and v_eski.sabah_l > 0 and s.sabah is not null); end if;
  if v_elle_aksam and not (p_sagim = 'aksam' and v_degisti and s.aksam is not null) then
    v_aksam := v_eski.aksam_l; v_elle_kaldi := v_elle_kaldi or v_aksam > 0;
  else v_aksam := s.aksam; v_toplu := v_toplu or (v_elle_aksam and v_eski.aksam_l > 0 and s.aksam is not null); end if;
  v_tek_kaldi := v_eski_tek and (not v_degisti or s.n = 0);
  v_toplu := v_toplu or (v_eski_tek and not v_tek_kaldi and v_eski.toplam_l > 0);
  v_toplam := case when v_tek_kaldi then v_eski.toplam_l else round(coalesce(v_sabah, 0) + coalesce(v_aksam, 0) + coalesce(s.tek, 0), 1) end;
  v_ilacli := case when not v_toplu then round(s.ilacli + greatest(0, v_eski_ilacli - o.ilacli), 1)
                   when v_elle_kaldi then greatest(s.ilacli, v_eski_ilacli) else s.ilacli end;
  if v_toplam < v_buz + v_har + v_dok + v_ilacli then
    raise exception 'Ayrılan süt toplamı, günün toplam sütünden fazla olamaz.';
  end if;

  insert into public.milk_days (farm_id, tarih, sabah_l, aksam_l, toplam_l, buzagi_l, harici_l, dokulen_l, ilacli_l, tek_giris, ilacli_ayri_onay, notlar)
  values (p_farm, p_tarih, v_sabah, v_aksam, v_toplam, v_buz, v_har, v_dok, v_ilacli, v_tek_kaldi, coalesce(p_ilacli_onay, false), nullif(trim(coalesce(p_not, '')), ''))
  on conflict (farm_id, tarih) do update set sabah_l = excluded.sabah_l, aksam_l = excluded.aksam_l, toplam_l = excluded.toplam_l,
    buzagi_l = excluded.buzagi_l, harici_l = excluded.harici_l, dokulen_l = excluded.dokulen_l, ilacli_l = excluded.ilacli_l,
    tek_giris = excluded.tek_giris, ilacli_ayri_onay = excluded.ilacli_ayri_onay, notlar = excluded.notlar;

  return jsonb_build_object('sabah', v_sabah, 'aksam', v_aksam, 'toplam', v_toplam, 'ilacli', v_ilacli, 'tek', v_tek_kaldi, 'kural', 76);
end $$;
revoke all on function public.inek_sut_kaydet(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text) from public, anon;
grant execute on function public.inek_sut_kaydet(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text) to authenticated;

-- ---------------------------------------------------------------- 2) Cevabı gelmeyen cari kaydının sonucu
-- Döner: yazıldıysa satır sayısı, yazılmadıysa null (numara kapanır). O sırada süren aynı numaralı kayıt varsa bitmesi beklenir.
create or replace function public.koop_islem_kapat(p_koop uuid, p_islem uuid) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.kooperatif_islem%rowtype;
begin
  perform public._koop_yonetici_sart(p_koop);
  if p_islem is null then raise exception 'İşlem numarası eksik.' using errcode = '22023'; end if;
  -- 'KAPALI' hiçbir içeriğin özeti olamaz (özet md5'tir): koop_cari_ekle_tek bu numarayı artık 22023 ile geri çevirir
  insert into public.kooperatif_islem (kooperatif_id, islem, ozet) values (p_koop, p_islem, 'KAPALI')
    on conflict (kooperatif_id, islem) do nothing;
  if found then return null; end if;
  select * into r from public.kooperatif_islem where kooperatif_id = p_koop and islem = p_islem;
  return case when r.ozet = 'KAPALI' then null else r.sonuc end;
end $$;
revoke all on function public.koop_islem_kapat(uuid, uuid) from public, anon;
grant execute on function public.koop_islem_kapat(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
