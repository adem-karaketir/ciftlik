-- Agrovia 52. veritabanı dosyası (Sürüm 4.18) – BSKS İcmal-1 aylık süt listesi için üye bilgileri (rakip/pazar raporu, madde 4).
-- Kooperatif her üyesi için TÜRKVET işletme numarasını ve sağmal inek sayısını yazar; aylık İcmal Excel'i bunlarla
-- ve ayın süt toplamıyla hazırlanır, inek başına günlük süt olağan dışıysa uyarılır.
-- TC kimlik numarası Agrovia'da TUTULMAZ (KVKK; resmî forma kooperatif kendisi yazar).
-- Yalnız kooperatif YÖNETİCİSİ okur ve yazar. Tekrar çalıştırılabilir. 51. dosyadan sonra çalıştırılır.

create table if not exists public.kooperatif_uye_bsks (
  uye_id uuid primary key references public.kooperatif_uyeleri(id) on delete cascade,
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  isletme_no text check (isletme_no is null or isletme_no ~ '^TR[0-9]{6,14}$'),
  inek_sayisi integer check (inek_sayisi is null or (inek_sayisi >= 0 and inek_sayisi < 10000)),
  guncelleme timestamptz not null default now()
);
create index if not exists kooperatif_uye_bsks_koop on public.kooperatif_uye_bsks (kooperatif_id);

create or replace function public._koop_bsks_kontrol() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.kooperatif_uyeleri u where u.id = new.uye_id and u.kooperatif_id = new.kooperatif_id) then
    raise exception 'Üye bu kooperatife ait değil.' using errcode = '42501';
  end if;
  new.guncelleme := now();
  return new;
end $$;
revoke all on function public._koop_bsks_kontrol() from public, anon, authenticated;
drop trigger if exists kooperatif_uye_bsks_kontrol on public.kooperatif_uye_bsks;
create trigger kooperatif_uye_bsks_kontrol before insert or update on public.kooperatif_uye_bsks
  for each row execute function public._koop_bsks_kontrol();

alter table public.kooperatif_uye_bsks enable row level security;
revoke all on public.kooperatif_uye_bsks from anon, authenticated;
grant select, insert, update, delete on public.kooperatif_uye_bsks to authenticated;
drop policy if exists koop_bsks_hepsi on public.kooperatif_uye_bsks;
create policy koop_bsks_hepsi on public.kooperatif_uye_bsks for all to authenticated
  using (public.kooperatif_yonetici_mi(kooperatif_id)) with check (public.kooperatif_yonetici_mi(kooperatif_id));
