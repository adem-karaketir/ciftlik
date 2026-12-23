-- Agrovia 81. veritabanı dosyası (Sürüm 5.1) – 4.98'in bağımsız incelemesinden (ChatGPT, E1) çıkan düzeltme.
-- 79. dosya yalnız VAR OLAN günün ilaçlı sütü azalırken çalışıyordu. Gün satırı silinip ya da başka tarihe taşınıp yeniden oluşturulursa
-- ineklerin ilaçlı ölçümleri hesaba katılmıyor, ilaçlı süt satılabilir görünüyordu. Kapatılan yollar:
-- 1) Yeni gün: ilaçlı süt, o günün inek ölçümlerindeki ilaçlı sütten az yazılamaz; sığmıyorsa kayıt reddedilir.
-- 2) Bir gün başka tarihe ya da işletmeye taşınamaz.
-- 3) Tek bir gün satırı doğrudan silinemez (uygulamada böyle bir düğme yoktur). Örnek verileri temizleme ve işletme silme eskisi gibi çalışır.
-- Var olan kayıtlara dokunmaz, eski ön yüzle de çalışır, tekrar çalıştırılabilir. 79. dosyadan sonra.

do $$ begin
  if to_regprocedure('public._ilacli_sinir(numeric)') is null then
    raise exception 'Önce 79. dosya (20270216000001_kayit_kaybi_4.sql) çalıştırılmalı.';
  end if;
end $$;

create or replace function public._milk_days_yeni_gun() returns trigger
language plpgsql security invoker set search_path = public, pg_temp as $$
declare v_olcum numeric;
begin
  -- "ekle ya da güncelle" ile var olan güne yazılıyorsa bu bir yeni gün değildir: orada 79. dosyanın tetikleyicisi korur, eski kayıtların düzeltilmesi engellenmez
  if exists (select 1 from public.milk_days where farm_id = new.farm_id and tarih = new.tarih) then return new; end if;
  select coalesce(round(sum(litre) filter (where ilacli), 1), 0) into v_olcum
    from public.cow_milk_records where farm_id = new.farm_id and tarih = new.tarih and litre is not null;
  if v_olcum > coalesce(new.ilacli_l, 0) then
    new.ilacli_l := v_olcum;
    if new.toplam_l < new.buzagi_l + new.harici_l + new.dokulen_l + new.ilacli_l then
      raise exception 'Bu günün inek ölçümlerinde % L ilaçlı süt var; ayrılan süt günün toplamını aşıyor. Önce ineklerin ölçümünü düzeltin.', replace(v_olcum::text, '.', ',');
    end if;
  end if;
  return new;
end $$;
revoke all on function public._milk_days_yeni_gun() from public, anon, authenticated;
drop trigger if exists milk_days_yeni_gun on public.milk_days;
create trigger milk_days_yeni_gun before insert on public.milk_days for each row execute function public._milk_days_yeni_gun();

create or replace function public._milk_days_tasinmaz() returns trigger
language plpgsql security invoker set search_path = public, pg_temp as $$
begin
  raise exception 'Süt günü başka tarihe ya da işletmeye taşınamaz. Doğru günü açıp yeniden girin.';
end $$;
revoke all on function public._milk_days_tasinmaz() from public, anon, authenticated;
drop trigger if exists milk_days_tasinmaz on public.milk_days;
create trigger milk_days_tasinmaz before update on public.milk_days for each row
  when (new.tarih is distinct from old.tarih or new.farm_id is distinct from old.farm_id) execute function public._milk_days_tasinmaz();

revoke delete on public.milk_days from authenticated;

notify pgrst, 'reload schema';
