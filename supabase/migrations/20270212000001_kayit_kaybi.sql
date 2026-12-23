-- Agrovia 75. veritabanı dosyası (Sürüm 4.92) – kayıt kaybı ve çift ödeme.
-- 1) inek_sut_kaydet_surumlu: telefon, günün kaydını hangi sürümden okuyup birleştirdiyse o sürümü de gönderir. Arada başka
--    bir telefon yazdıysa hiçbir şey yazılmaz (PT409); telefon yeniden okur ve birleştirir. Asıl yazma işi 54. dosyadaki
--    inek_sut_kaydet'te kalır. Günlük (tank) kayıt için yeni işlev gerekmez: telefon milk_days.version ile koşullu günceller.
-- 2) koop_cari_ekle_tek: ödeme/tahsilat/avans/kesinti bir işlem numarasıyla yazılır. Cevap yolda kaybolup aynı kayıt yeniden
--    gönderilirse ikinci kez yazılmaz, ilk kaydın sonucu döner. Asıl kurallar 38. dosyadaki koop_cari_ekle'de kalır.
-- Eski işlevler değişmez: eski ön yüz bu dosyadan sonra da, yeni ön yüz bu dosyadan önce de çalışır. Var olan kayıtlara dokunmaz.
-- Tekrar çalıştırılabilir. 74. dosyadan sonra.

-- ---------------------------------------------------------------- 1) Hayvan bazlı süt, sürüm denetimli
-- p_surum: okunan milk_days.version; o gün kayıt yoksa 0
create or replace function public.inek_sut_kaydet_surumlu(p_farm uuid, p_tarih date, p_sagim text, p_olcumler jsonb,
  p_buzagi numeric, p_harici numeric, p_dokulen numeric, p_ilacli_onay boolean, p_not text, p_surum integer) returns jsonb
language plpgsql security invoker set search_path = public, pg_temp as $$
declare v_surum integer; v_sonuc jsonb;
begin
  if not public.uye_mi(p_farm) then raise exception 'Bu işletmeye kayıt yetkiniz yok.' using errcode = '42501'; end if;
  -- inek_sut_kaydet ile aynı kilit: aynı işletmenin aynı günü için bir yazan beklesin
  perform pg_advisory_xact_lock(hashtextextended(p_farm::text || '|' || p_tarih::text, 54));
  -- "for update": günlük toplamı doğrudan güncelleyen telefon da beklesin
  select version into v_surum from public.milk_days where farm_id = p_farm and tarih = p_tarih for update;
  if coalesce(v_surum, 0) <> coalesce(p_surum, 0) then
    raise exception 'Günün kaydı bu arada değişti.' using errcode = 'PT409';
  end if;
  v_sonuc := public.inek_sut_kaydet(p_farm, p_tarih, p_sagim, p_olcumler, p_buzagi, p_harici, p_dokulen, p_ilacli_onay, p_not);
  -- Gün boşken tam bu sırada başka bir telefon günlük toplamı eklediyse üzerine yazılmış olur (sürüm 1'den büyük): geri alınır
  if v_surum is null and (select version from public.milk_days where farm_id = p_farm and tarih = p_tarih) > 1 then
    raise exception 'Günün kaydı bu arada değişti.' using errcode = 'PT409';
  end if;
  return v_sonuc;
end $$;
revoke all on function public.inek_sut_kaydet_surumlu(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text, integer) from public, anon;
grant execute on function public.inek_sut_kaydet_surumlu(uuid, date, text, jsonb, numeric, numeric, numeric, boolean, text, integer) to authenticated;

-- ---------------------------------------------------------------- 2) Cari kaydı tek sefer
create table if not exists public.kooperatif_islem (
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  islem uuid not null,
  ozet text not null,          -- gönderilen içeriğin özeti: aynı numarayla farklı içerik kabul edilmez
  sonuc integer,               -- yazılan satır sayısı
  olusturan uuid default auth.uid(),
  zaman timestamptz not null default now(),
  primary key (kooperatif_id, islem)
);
comment on table public.kooperatif_islem is 'Sürüm 4.92: cari kayıtlarının işlem numaraları; aynı kaydın iki kez yazılmasını önler. Yalnız koop_cari_ekle_tek kullanır.';
alter table public.kooperatif_islem enable row level security;
revoke all on public.kooperatif_islem from public, anon, authenticated;

create or replace function public.koop_cari_ekle_tek(p_koop uuid, p_tur text, p_tarih date, p_aciklama text, p_satirlar jsonb, p_islem uuid) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_ozet text; r public.kooperatif_islem%rowtype; v_n integer;
begin
  perform public._koop_yonetici_sart(p_koop);
  if p_islem is null then raise exception 'İşlem numarası eksik.' using errcode = '22023'; end if;
  v_ozet := md5(jsonb_build_array(p_tur, p_tarih, coalesce(trim(p_aciklama), ''), p_satirlar)::text);
  -- Aynı numara aynı anda iki kez gelirse ikincisi birincinin bitmesini bekler
  insert into public.kooperatif_islem (kooperatif_id, islem, ozet) values (p_koop, p_islem, v_ozet)
    on conflict (kooperatif_id, islem) do nothing;
  if not found then
    select * into r from public.kooperatif_islem where kooperatif_id = p_koop and islem = p_islem;
    if r.ozet <> v_ozet then raise exception 'Bu işlem numarası başka bir kayıt için kullanılmış. Sayfayı yenileyip yeniden deneyin.' using errcode = '22023'; end if;
    return r.sonuc;
  end if;
  -- Kayıt reddedilirse hata bütün işlemi geri alır; numara da boşa çıkar
  v_n := public.koop_cari_ekle(p_koop, p_tur, p_tarih, p_aciklama, p_satirlar);
  update public.kooperatif_islem set sonuc = v_n where kooperatif_id = p_koop and islem = p_islem;
  return v_n;
end $$;
revoke all on function public.koop_cari_ekle_tek(uuid, text, date, text, jsonb, uuid) from public, anon;
grant execute on function public.koop_cari_ekle_tek(uuid, text, date, text, jsonb, uuid) to authenticated;

notify pgrst, 'reload schema';
