-- =====================================================================
-- Agrovia 46. veritabanı dosyası (Sürüm 4.07) – kooperatif yem fiyatlarının geçmişi
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 36. dosyadan (kooperatif yem fiyatları) SONRA çalıştırın.
--
-- İşletme sahibinin isteği (14 Aralık 2026): kooperatifin sattığı her ürünün (yonca, saman, silaj gibi "Diğer" ürünler
-- dahil) fiyat geçmişi tutulsun; bağlı çiftçi Fiyat sayfasında grafiğini görsün.
--  1) kooperatif_yem_fiyat_gecmisi: her fiyat değişikliğinde bir satır (fiyat, torba ağırlığı, zaman). Elle yazılmaz;
--     kooperatif_yem_fiyatlari tablosuna eklenen veya fiyatı değişen her kalemde veritabanı kendisi yazar.
--  2) Okuma: kooperatif yetkilileri ve kooperatife bağlı çiftliklerin üyeleri (yem listesindeki kuralın aynısı).
--  3) Eski kalemler için başlangıç: geçmişi olmayan her kaleme güncel fiyatı (güncelleme zamanıyla) yazılır; önceki fiyatı
--     biliniyorsa o da kalemin eklendiği zamana yazılır (yaklaşık; tam tarih bilinmiyor).
-- Bu dosya çalıştırılmadıysa uygulama yalnız güncel fiyatı gösterir (grafik çıkmaz), hata vermez.
-- =====================================================================

create table if not exists public.kooperatif_yem_fiyat_gecmisi (
  id bigint generated always as identity primary key,
  yem_id uuid not null references public.kooperatif_yem_fiyatlari(id) on delete cascade,
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  fiyat numeric(12,2) not null check (fiyat > 0),
  torba_kg numeric(5,1),
  zaman timestamptz not null default now()
);
create index if not exists kooperatif_yem_gecmis_yem on public.kooperatif_yem_fiyat_gecmisi (yem_id, zaman);
create index if not exists kooperatif_yem_gecmis_koop on public.kooperatif_yem_fiyat_gecmisi (kooperatif_id, zaman);

alter table public.kooperatif_yem_fiyat_gecmisi enable row level security;
revoke all on public.kooperatif_yem_fiyat_gecmisi from anon, authenticated;
grant select on public.kooperatif_yem_fiyat_gecmisi to authenticated;

drop policy if exists koop_yem_gecmis_sec on public.kooperatif_yem_fiyat_gecmisi;
create policy koop_yem_gecmis_sec on public.kooperatif_yem_fiyat_gecmisi for select to authenticated
  using (public.kooperatif_yetkili_mi(kooperatif_id) or public.kooperatif_ciftcisi_mi(kooperatif_id));

-- Kalem eklenince veya fiyatı / torba ağırlığı değişince geçmişe bir satır yazılır
create or replace function public._koop_yem_gecmis() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.fiyat = old.fiyat and new.torba_kg is not distinct from old.torba_kg then return null; end if;
  insert into public.kooperatif_yem_fiyat_gecmisi (yem_id, kooperatif_id, fiyat, torba_kg, zaman)
    values (new.id, new.kooperatif_id, new.fiyat, new.torba_kg, now());
  return null;
end $$;
revoke all on function public._koop_yem_gecmis() from public, anon, authenticated;
drop trigger if exists kooperatif_yem_gecmis on public.kooperatif_yem_fiyatlari;
create trigger kooperatif_yem_gecmis after insert or update on public.kooperatif_yem_fiyatlari
  for each row execute function public._koop_yem_gecmis();

-- Başlangıç: geçmişi olmayan kalemler (dosya tekrar çalıştırılırsa yeniden yazılmaz)
insert into public.kooperatif_yem_fiyat_gecmisi (yem_id, kooperatif_id, fiyat, torba_kg, zaman)
  select y.id, y.kooperatif_id, y.onceki_fiyat, y.torba_kg, y.olusturma
  from public.kooperatif_yem_fiyatlari y
  where y.onceki_fiyat is not null and y.onceki_fiyat > 0 and y.olusturma < y.guncelleme
    and not exists (select 1 from public.kooperatif_yem_fiyat_gecmisi g where g.yem_id = y.id);
insert into public.kooperatif_yem_fiyat_gecmisi (yem_id, kooperatif_id, fiyat, torba_kg, zaman)
  select y.id, y.kooperatif_id, y.fiyat, y.torba_kg, y.guncelleme
  from public.kooperatif_yem_fiyatlari y
  where not exists (select 1 from public.kooperatif_yem_fiyat_gecmisi g where g.yem_id = y.id and g.zaman = y.guncelleme);
