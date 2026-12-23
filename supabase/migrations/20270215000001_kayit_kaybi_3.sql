-- Agrovia 78. veritabanı dosyası (Sürüm 4.97) – 4.93'ün bağımsız incelemesinden (ChatGPT, E1 ve E2) çıkan düzeltmeler.
-- 1) inek_sut_kaydet aynı adla yenilenir. Tek fark: elle girilmiş miktarın yerine ölçümler geçerken elle ayrılmış ilaçlı süt
--    ölçümlerdekinden çoksa AZALTILMAZ. Azalma ancak kullanıcı görüp onayladıysa, inek_sut_kaydet_onayli ile yazılır.
--    Dönen değerde "kural": 78 vardır. Telefondaki karşılığı gunHesapla (src/domain/inekSut.ts).
-- 2) koop_islem_sonuc: cevabı gelmeyen cari kaydının sonucunu söyler. Yazılmamışsa numarayı kapatır ve onun yerine geçecek TEK numarayı
--    (halef) verir. İki sekme aynı işlemi sonuçlandırırsa ikisi de aynı halef numarasını alır: ödeme en çok bir kez yazılır.
-- Var olan kayıtlara dokunmaz (kooperatif_islem tablosuna boş bir sütun eklenir). Eski ön yüzle de çalışır; yeni ön yüz bu dosyadan
-- önce de çalışır (sonucu öğrenemezse kullanıcıya sorar). Tekrar çalıştırılabilir. 76. dosyadan sonra.

do $$ begin
  if to_regprocedure('public.koop_islem_kapat(uuid, uuid)') is null or to_regprocedure('public.inek_sut_kaydet_surumlu(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text, integer)') is null then
    raise exception 'Önce 75. ve 76. dosyalar (20270212000001_kayit_kaybi.sql, 20270213000001_kayit_kaybi_2.sql) çalıştırılmalı.';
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
                   when v_elle_kaldi or coalesce(current_setting('agrovia.ilacli_azalt', true), '') <> 'evet' then greatest(s.ilacli, v_eski_ilacli)
                   else s.ilacli end;
  if v_toplam < v_buz + v_har + v_dok + v_ilacli then
    raise exception 'Ayrılan süt toplamı, günün toplam sütünden fazla olamaz.';
  end if;

  insert into public.milk_days (farm_id, tarih, sabah_l, aksam_l, toplam_l, buzagi_l, harici_l, dokulen_l, ilacli_l, tek_giris, ilacli_ayri_onay, notlar)
  values (p_farm, p_tarih, v_sabah, v_aksam, v_toplam, v_buz, v_har, v_dok, v_ilacli, v_tek_kaldi, coalesce(p_ilacli_onay, false), nullif(trim(coalesce(p_not, '')), ''))
  on conflict (farm_id, tarih) do update set sabah_l = excluded.sabah_l, aksam_l = excluded.aksam_l, toplam_l = excluded.toplam_l,
    buzagi_l = excluded.buzagi_l, harici_l = excluded.harici_l, dokulen_l = excluded.dokulen_l, ilacli_l = excluded.ilacli_l,
    tek_giris = excluded.tek_giris, ilacli_ayri_onay = excluded.ilacli_ayri_onay, notlar = excluded.notlar;

  return jsonb_build_object('sabah', v_sabah, 'aksam', v_aksam, 'toplam', v_toplam, 'ilacli', v_ilacli, 'tek', v_tek_kaldi, 'kural', 78);
end $$;
revoke all on function public.inek_sut_kaydet(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text) from public, anon;
grant execute on function public.inek_sut_kaydet(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text) to authenticated;

-- Kullanıcı ilaçlı sütün azalacağını görüp onayladı. Yetki, sürüm koşulu (PT409) ve hesap öteki işlevlerdedir; burada yalnız onay bildirilir.
create or replace function public.inek_sut_kaydet_onayli(p_farm uuid, p_tarih date, p_sagim text, p_olcumler jsonb,
  p_buzagi numeric, p_harici numeric, p_dokulen numeric, p_ilacli_onay boolean, p_not text, p_surum integer) returns jsonb
language plpgsql security invoker set search_path = public, pg_temp as $$
declare r jsonb;
begin
  perform set_config('agrovia.ilacli_azalt', 'evet', true);
  r := public.inek_sut_kaydet_surumlu(p_farm, p_tarih, p_sagim, p_olcumler, p_buzagi, p_harici, p_dokulen, p_ilacli_onay, p_not, p_surum);
  perform set_config('agrovia.ilacli_azalt', '', true);  -- aynı işlemdeki sonraki kayda taşmasın (hata olursa işlemle geri alınır)
  return r;
end $$;
revoke all on function public.inek_sut_kaydet_onayli(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text, integer) from public, anon;
grant execute on function public.inek_sut_kaydet_onayli(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text, integer) to authenticated;

-- ---------------------------------------------------------------- 2) Cevabı gelmeyen cari kaydının sonucu
alter table public.kooperatif_islem add column if not exists halef uuid;
comment on column public.kooperatif_islem.halef is 'Yazılmadan kapatılan işlemin yerine geçecek tek numara (Sürüm 4.97). Kaç sekme sorarsa sorsun aynı numara döner.';

-- Döner: {islem, durum: 'yazildi', sonuc: satır sayısı} ya da {islem, durum: 'kapatildi', halef}. O sırada süren aynı numaralı kayıt varsa beklenir.
create or replace function public.koop_islem_sonuc(p_koop uuid, p_islem uuid) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.kooperatif_islem%rowtype;
begin
  perform public._koop_yonetici_sart(p_koop);
  if p_islem is null then raise exception 'İşlem numarası eksik.' using errcode = '22023'; end if;
  insert into public.kooperatif_islem (kooperatif_id, islem, ozet) values (p_koop, p_islem, 'KAPALI')
    on conflict (kooperatif_id, islem) do nothing;
  -- Aynı anda soran ikinci sekme burada bekler ve birincinin verdiği halefi okur
  select * into r from public.kooperatif_islem where kooperatif_id = p_koop and islem = p_islem for update;
  if r.ozet <> 'KAPALI' then return jsonb_build_object('islem', p_islem, 'durum', 'yazildi', 'sonuc', r.sonuc); end if;
  if r.halef is null then
    r.halef := gen_random_uuid();
    update public.kooperatif_islem set halef = r.halef where kooperatif_id = p_koop and islem = p_islem;
  end if;
  return jsonb_build_object('islem', p_islem, 'durum', 'kapatildi', 'halef', r.halef);
end $$;
revoke all on function public.koop_islem_sonuc(uuid, uuid) from public, anon;
grant execute on function public.koop_islem_sonuc(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
