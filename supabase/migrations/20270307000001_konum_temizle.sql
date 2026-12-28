-- Agrovia 95. veritabanı dosyası (Sürüm 5.33) – toplayıcı konumları her gece kendiliğinden silinir (Bölüm 43.5)
-- 40. dosyadan SONRA çalıştırılır; tekrar çalıştırılabilir. Tablo, sütun ve yetki değişmez.
--
-- Neden: 90 günden eski konumlar yalnız aynı kooperatifte yeni konum gelince siliniyordu (koop_konum_ekle). Toplayıcısı
-- konum göndermeyi bırakan kooperatifte eski kayıtlar kalıyordu; oysa toplayıcıya "90 gün sonra kendiliğinden silinir" yazıyoruz.
-- koop_konum_ekle değişmez, oradaki silme de sürer.
-- DİKKAT: Çalıştırıldıktan sonraki ilk gece, süresi dolmuş bütün konumlar kalıcı olarak silinir. Dosyanın kendisi kayıt silmez.

do $$ begin
  if to_regclass('public.kooperatif_konum') is null then
    raise exception 'Önce 40. dosyayı (20270108000001_kooperatif_konum.sql) çalıştırın, sonra bu dosyayı.';
  end if;
end $$;

-- Gece işi günde bir çalıştığı için sınır 89 gündür: hiçbir konum 90 günü aşmaz (sorun_temizle ile aynı yöntem)
create or replace function public.konum_temizle() returns void language sql security definer set search_path = public, pg_temp as $$
  delete from public.kooperatif_konum where zaman < now() - interval '89 days';
$$;
revoke all on function public.konum_temizle() from public, anon, authenticated;

do $$ begin
  if exists (select 1 from cron.job where jobname = 'agrovia-konum-temizle') then perform cron.unschedule('agrovia-konum-temizle'); end if;
  perform cron.schedule('agrovia-konum-temizle', '40 1 * * *', 'select public.konum_temizle()'); -- Türkiye saatiyle 04.40
end $$;

notify pgrst, 'reload schema';
