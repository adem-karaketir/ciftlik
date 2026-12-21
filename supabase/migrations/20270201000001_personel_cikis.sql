-- Sürüm 4.50 (64. veritabanı dosyası): sınırlı personelin hayvanı sürüden çıkarması işletme sahibinin ayarına bağlanır
-- (dış test raporu 6, H18). Satış, kesim, ölüm gibi çıkışlar para ve sürü sayısını etkiler; varsayılan olarak yalnız
-- işletme sahibi ve yönetici yapar. Sahip/yönetici Ayarlar › Gelişmiş ayarlar › "Personel hayvanı sürüden çıkarabilsin"
-- anahtarıyla izin verebilir.
-- 1) farm_settings.personel_cikis (varsayılan false).
-- 2) animals üzerinde tetikleyici: Aktif hayvanın yaşam durumu değişirken kullanıcı sahip/yönetici değilse ve izin kapalıysa
--    kayıt reddedilir. Personelin hayvanı "Aktif" olarak eklemesi ve diğer düzenlemeleri etkilenmez.
-- Tekrar çalıştırılabilir.

alter table public.farm_settings add column if not exists personel_cikis boolean not null default false;
comment on column public.farm_settings.personel_cikis is 'Sürüm 4.50: sınırlı personel hayvanı sürüden çıkarabilir mi (satış/kesim/ölüm…); varsayılan kapalı.';

create or replace function public.hayvan_cikis_yetki() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  -- yalnız oturum açmış kullanıcı işlemleri denetlenir (sunucu içi işlemler ve yönetim betikleri hariç)
  if auth.uid() is null then return new; end if;
  if new.yasam is distinct from old.yasam and old.yasam = 'Aktif'
     and not public.yonetici_mi(new.farm_id)
     and not coalesce((select personel_cikis from public.farm_settings where farm_id = new.farm_id), false) then
    raise exception 'Hayvanı sürüden çıkarma yetkiniz yok. İşletme sahibi Ayarlar › Gelişmiş ayarlar''dan izin verebilir.' using errcode = 'P0001';
  end if;
  return new;
end $$;
revoke all on function public.hayvan_cikis_yetki() from public, anon, authenticated;

drop trigger if exists animals_cikis_yetki on public.animals;
create trigger animals_cikis_yetki before update of yasam on public.animals
  for each row execute function public.hayvan_cikis_yetki();
