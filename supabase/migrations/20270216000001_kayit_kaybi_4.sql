-- Agrovia 79. veritabanı dosyası (Sürüm 4.98) – 4.97'nin bağımsız incelemesinden (ChatGPT, Y1 ve Y2) çıkan düzeltmeler.
-- Kural: bir günün "ilaçlı" diye ayrılmış sütü, kullanıcı eski ve yeni miktarı görüp onaylamadan AZALMAZ; hangi yoldan yazılırsa yazılsın.
-- 1) milk_days tetikleyicisi: onaysız azalmada kaydın geri kalanı yazılır, ilaçlı süt eski miktarında kalır. Günlük form, internetsiz kayıtların
--    sonradan gönderilmesi ve henüz yenilenmemiş eski sayfanın doğrudan güncellemesi de buradan geçer. Hata yerine eski miktarın korunması
--    bilerek seçildi: canlıdaki eski sayfa, veritabanının reddettiği internetsiz kaydı telefondan siler.
-- 2) inek_sut_kaydet: 78. dosyadaki koruma yalnız "toplu girişin yerini ölçümler alınca" çalışıyordu; ölçümlerin kendisi değişince de çalışır.
-- 3) inek_sut_kaydet_onayli artık onaylanan miktarı da alır (p_ilacli): süt o miktarın altına inmez. 78'deki hâli kaldırılır (hiç yayınlanmadı).
-- 4) gun_sut_kaydet_onayli: günlük kayıtta onaylanan azalma. İneklerin ölçümlerindeki ilaçlı sütün altına inilemez; önce ölçüm düzeltilir.
-- Var olan kayıtlara dokunmaz. Eski ön yüzle de çalışır; yeni ön yüz bu dosyadan önce de çalışır (soruyu telefon sorar).
-- Tekrar çalıştırılabilir. 78. dosyadan sonra. 78. dosya sonradan yeniden çalıştırılırsa bu dosya da yeniden çalıştırılmalı.
-- Elle düzeltme gerekirse (SQL Editor), aynı işlemde önce: select set_config('agrovia.ilacli_onay', '0', true);

do $$ begin
  if to_regprocedure('public.koop_islem_sonuc(uuid, uuid)') is null then
    raise exception 'Önce 78. dosya (20270215000001_kayit_kaybi_3.sql) çalıştırılmalı.';
  end if;
end $$;

-- ---------------------------------------------------------------- 1) Ortak sınır ve tetikleyici
-- İlaçlı sütün bu işlemde inebileceği en düşük miktar: onay yoksa eski miktar, varsa onaylanan miktar (eskiyi aşmaz).
-- Ayarı yalnız aşağıdaki onaylı işlevler koyar; telefon doğrudan koyamaz.
create or replace function public._ilacli_sinir(p_eski numeric) returns numeric
language sql stable set search_path = public, pg_temp as $$
  select least(p_eski, coalesce(nullif(current_setting('agrovia.ilacli_onay', true), '')::numeric, p_eski)) $$;
revoke all on function public._ilacli_sinir(numeric) from public, anon;
grant execute on function public._ilacli_sinir(numeric) to authenticated;

create or replace function public._milk_days_ilacli_koru() returns trigger
language plpgsql security invoker set search_path = public, pg_temp as $$
declare v_olcum numeric; v_istenen numeric := new.ilacli_l;
begin
  select coalesce(round(sum(litre) filter (where ilacli), 1), 0) into v_olcum
    from public.cow_milk_records where farm_id = old.farm_id and tarih = old.tarih and litre is not null;
  -- Onaylı da olsa ölçümlerdeki ilaçlı sütün altına inilmez
  new.ilacli_l := greatest(new.ilacli_l, public._ilacli_sinir(old.ilacli_l), least(old.ilacli_l, v_olcum));
  if new.ilacli_l > v_istenen and new.toplam_l < new.buzagi_l + new.harici_l + new.dokulen_l + new.ilacli_l then
    raise exception 'Bu gün için % L ilaçlı süt ayrılmış; ayrılan süt günün toplamını aşıyor. İlaçlı sütü azaltmak için sayfayı yenileyip yeniden kaydedin.', replace(old.ilacli_l::text, '.', ',');
  end if;
  return new;
end $$;
revoke all on function public._milk_days_ilacli_koru() from public, anon, authenticated;
drop trigger if exists milk_days_ilacli_koru on public.milk_days;
create trigger milk_days_ilacli_koru before update on public.milk_days for each row
  when (new.ilacli_l < old.ilacli_l) execute function public._milk_days_ilacli_koru();

-- ---------------------------------------------------------------- 2) Hayvan bazlı süt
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
  -- Ölçümlerin söylediği ilaçlı süt. Kayıtlı olandan azsa kullanıcının onayladığı sınırın altına inilmez (hangi nedenle azaldığına bakılmaz)
  v_ilacli := case when not v_toplu then round(s.ilacli + greatest(0, v_eski_ilacli - o.ilacli), 1) when v_elle_kaldi then greatest(s.ilacli, v_eski_ilacli) else s.ilacli end;
  v_ilacli := greatest(v_ilacli, public._ilacli_sinir(v_eski_ilacli));
  if v_toplam < v_buz + v_har + v_dok + v_ilacli then
    raise exception 'Ayrılan süt toplamı, günün toplam sütünden fazla olamaz.%', case when v_ilacli > s.ilacli and v_eski_ilacli > 0
      then ' Bu gün için ' || replace(v_eski_ilacli::text, '.', ',') || ' L ilaçlı süt ayrılmış; azaltmak için sayfayı yenileyip yeniden kaydedin.' else '' end;
  end if;

  insert into public.milk_days (farm_id, tarih, sabah_l, aksam_l, toplam_l, buzagi_l, harici_l, dokulen_l, ilacli_l, tek_giris, ilacli_ayri_onay, notlar)
  values (p_farm, p_tarih, v_sabah, v_aksam, v_toplam, v_buz, v_har, v_dok, v_ilacli, v_tek_kaldi, coalesce(p_ilacli_onay, false), nullif(trim(coalesce(p_not, '')), ''))
  on conflict (farm_id, tarih) do update set sabah_l = excluded.sabah_l, aksam_l = excluded.aksam_l, toplam_l = excluded.toplam_l,
    buzagi_l = excluded.buzagi_l, harici_l = excluded.harici_l, dokulen_l = excluded.dokulen_l, ilacli_l = excluded.ilacli_l,
    tek_giris = excluded.tek_giris, ilacli_ayri_onay = excluded.ilacli_ayri_onay, notlar = excluded.notlar;

  return jsonb_build_object('sabah', v_sabah, 'aksam', v_aksam, 'toplam', v_toplam, 'ilacli', v_ilacli, 'tek', v_tek_kaldi, 'kural', 79);
end $$;
revoke all on function public.inek_sut_kaydet(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text) from public, anon;
grant execute on function public.inek_sut_kaydet(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text) to authenticated;

-- ---------------------------------------------------------------- 3) Hayvan bazlı süt, ilaçlı sütün azalması onaylı
-- p_ilacli: kullanıcının gördüğü ve onayladığı yeni miktar. Yetki, sürüm koşulu (PT409) ve hesap öteki işlevlerdedir.
drop function if exists public.inek_sut_kaydet_onayli(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text, integer);
create or replace function public.inek_sut_kaydet_onayli(p_farm uuid, p_tarih date, p_sagim text, p_olcumler jsonb,
  p_buzagi numeric, p_harici numeric, p_dokulen numeric, p_ilacli_onay boolean, p_not text, p_surum integer, p_ilacli numeric) returns jsonb
language plpgsql security invoker set search_path = public, pg_temp as $$
declare r jsonb;
begin
  if p_ilacli is null or p_ilacli < 0 then raise exception 'Onaylanan ilaçlı süt miktarı eksik.' using errcode = '22023'; end if;
  perform set_config('agrovia.ilacli_onay', p_ilacli::text, true);
  r := public.inek_sut_kaydet_surumlu(p_farm, p_tarih, p_sagim, p_olcumler, p_buzagi, p_harici, p_dokulen, p_ilacli_onay, p_not, p_surum);
  perform set_config('agrovia.ilacli_onay', '', true);  -- aynı işlemdeki sonraki kayda taşmasın (hata olursa işlemle geri alınır)
  return r;
end $$;
revoke all on function public.inek_sut_kaydet_onayli(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text, integer, numeric) from public, anon;
grant execute on function public.inek_sut_kaydet_onayli(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text, integer, numeric) to authenticated;

-- ---------------------------------------------------------------- 4) Günlük süt, ilaçlı sütün azalması onaylı
create or replace function public.gun_sut_kaydet_onayli(p_farm uuid, p_tarih date, p_surum integer, p_sabah numeric, p_aksam numeric, p_toplam numeric,
  p_buzagi numeric, p_harici numeric, p_dokulen numeric, p_ilacli numeric, p_tek boolean, p_ilacli_onay boolean, p_not text) returns integer
language plpgsql security invoker set search_path = public, pg_temp as $$
declare v_surum integer; v_olcum numeric;
begin
  if not public.uye_mi(p_farm) then raise exception 'Bu işletmeye kayıt yetkiniz yok.' using errcode = '42501'; end if;
  if p_ilacli is null or p_ilacli < 0 then raise exception 'Onaylanan ilaçlı süt miktarı eksik.' using errcode = '22023'; end if;
  -- inek_sut_kaydet ile aynı kilit ve aynı sıra: önce gün, sonra satır
  perform pg_advisory_xact_lock(hashtextextended(p_farm::text || '|' || p_tarih::text, 54));
  select version into v_surum from public.milk_days where farm_id = p_farm and tarih = p_tarih for update;
  if v_surum is null or v_surum <> coalesce(p_surum, 0) then raise exception 'Günün kaydı bu arada değişti.' using errcode = 'PT409'; end if;
  select coalesce(round(sum(litre) filter (where ilacli), 1), 0) into v_olcum
    from public.cow_milk_records where farm_id = p_farm and tarih = p_tarih and litre is not null;
  if round(p_ilacli, 1) < v_olcum then
    raise exception 'Bu günün inek ölçümlerinde % L ilaçlı süt var; ilaçlı süt bundan az yazılamaz. Önce ineklerin ölçümünü düzeltin.', replace(v_olcum::text, '.', ',');
  end if;
  perform set_config('agrovia.ilacli_onay', p_ilacli::text, true);
  update public.milk_days set sabah_l = p_sabah, aksam_l = p_aksam, toplam_l = p_toplam, buzagi_l = coalesce(p_buzagi, 0), harici_l = coalesce(p_harici, 0),
    dokulen_l = coalesce(p_dokulen, 0), ilacli_l = p_ilacli, tek_giris = coalesce(p_tek, false), ilacli_ayri_onay = coalesce(p_ilacli_onay, false),
    notlar = nullif(trim(coalesce(p_not, '')), '')
    where farm_id = p_farm and tarih = p_tarih returning version into v_surum;
  if v_surum is null then raise exception 'Bu işletmeye kayıt yetkiniz yok.' using errcode = '42501'; end if;
  perform set_config('agrovia.ilacli_onay', '', true);
  return v_surum;
end $$;
revoke all on function public.gun_sut_kaydet_onayli(uuid, date, integer, numeric, numeric, numeric, numeric, numeric, numeric, numeric, boolean, boolean, text) from public, anon;
grant execute on function public.gun_sut_kaydet_onayli(uuid, date, integer, numeric, numeric, numeric, numeric, numeric, numeric, numeric, boolean, boolean, text) to authenticated;

notify pgrst, 'reload schema';
