-- Agrovia 89. veritabanı dosyası (Sürüm 5.22) – yanlış girilen süt gününü onaylı silme.
-- 81. dosya süt gününün doğrudan silinmesini kapatmıştı (kazayla kayıp olmasın); yerine güvenli bir yol yoktu.
-- gun_sut_sil kuralları:
-- - Yalnız işletme sahibi ve yönetici siler; personel silemez. Doğrudan silme kapalı kalır.
-- - Kişi ekranda gördüğü toplamı gönderir; gün bu arada değiştiyse silinmez (PT409).
-- - Kapatılmış ayın günü silinmez.
-- - Silince teslimatlar girilen sütten fazla kalacaksa (süt teslim edilmişse) silinmez; önce teslimat iptal edilir ya da miktar düzeltilir.
-- - O günün inek ölçümleri de silinir: gün yeniden girilince eski ölçümler geri gelip toplamı bozmasın.
-- - Silinen gün ve ölçümler İşlem geçmişi'ne yazılır (var olan denetim tetikleyicileri).
-- Var olan kayıtlara dokunmaz, eski ön yüzle de çalışır, tekrar çalıştırılabilir. 82. dosyadan sonra.

do $$ begin
  if to_regprocedure('public.sut_ilacli_farklari(uuid)') is null then
    raise exception 'Önce 82. dosya (20270219000001_kayit_kaybi_6.sql) çalıştırılmalı.';
  end if;
end $$;

-- Döner: silinen inek ölçümü sayısı
create or replace function public.gun_sut_sil(p_farm uuid, p_tarih date, p_toplam numeric) returns integer
language plpgsql security definer set search_path = public, pg_temp as $$
declare g public.milk_days%rowtype; v_once numeric; v_sonra numeric; v_n integer;
begin
  if not coalesce(public.yonetici_mi(p_farm), false) then
    raise exception 'Süt kaydını yalnız işletme sahibi veya yönetici silebilir.' using errcode = '42501';
  end if;
  -- inek_sut_kaydet ile aynı kilit ve aynı sıra: önce gün, sonra satır
  perform pg_advisory_xact_lock(hashtextextended(p_farm::text || '|' || p_tarih::text, 54));
  select * into g from public.milk_days where farm_id = p_farm and tarih = p_tarih for update;
  if g.id is null or p_toplam is null or abs(g.toplam_l - p_toplam) > 0.05 then
    raise exception 'Bu günün kaydı bu arada değişti ya da silindi. Günü yeniden açıp bakın.' using errcode = 'PT409';
  end if;
  if exists (select 1 from public.coop_month_close c where c.farm_id = p_farm and c.ay = date_trunc('month', p_tarih)::date and c.durum = 'kapali') then
    raise exception 'Bu ay kapatılmış; süt kaydı silinemez. Önce ayı yeniden açın.';
  end if;
  select eksik_l into v_once from public.tank_hesapla(p_farm);
  delete from public.cow_milk_records where farm_id = p_farm and tarih = p_tarih;
  get diagnostics v_n = row_count;
  delete from public.milk_days where id = g.id;
  select eksik_l into v_sonra from public.tank_hesapla(p_farm);
  if coalesce(v_sonra, 0) > coalesce(v_once, 0) + 0.05 then
    raise exception 'Bu süt teslim edilmiş görünüyor; silinirse teslimatlar girilen sütten fazla kalır. Önce teslimatı iptal edin ya da bu günün miktarını düzeltin.';
  end if;
  return v_n;
end $$;
revoke all on function public.gun_sut_sil(uuid, date, numeric) from public, anon;
grant execute on function public.gun_sut_sil(uuid, date, numeric) to authenticated;
comment on function public.gun_sut_sil(uuid, date, numeric) is 'Sürüm 5.22: yanlış girilen süt gününü ve o günün inek ölçümlerini siler (sahip, yönetici).';

notify pgrst, 'reload schema';
