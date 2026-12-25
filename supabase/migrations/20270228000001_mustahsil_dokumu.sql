-- Agrovia 88. veritabanı dosyası (Sürüm 5.22) – ay sonu müstahsil dökümü.
-- 1) Kooperatifin kesinti oranları (stopaj, Bağ-Kur, borsa payı; yüzde). Oranı kooperatif mali müşavirine sorup yazar, Agrovia oran önermez.
--    Bir ayın oranı, o ay veya daha önce yazılmış en son orandır: yeni oran eski ayların dökümünü değiştirmez.
-- 2) Bağ-Kur kesilmeyecek üyeler (aynı kuralla: yazıldığı aydan başlar).
-- 3) Aynı üyeye aynı ayın müstahsil kesintisi iki kez yazılamaz (iki yönetici aynı anda işlese bile). İptal edilen satır sayılmaz.
-- Kesinti cariye var olan koop_cari_ekle ile "kesinti" olarak yazılır; cari yapısı ve var olan kayıtlar değişmez.
-- Yalnız kooperatif YÖNETİCİSİ okur ve yazar. T.C. kimlik numarası tutulmaz. Tekrar çalıştırılabilir.

create table if not exists public.kooperatif_mustahsil_oran (
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  ay date not null check (extract(day from ay) = 1),
  stopaj numeric(5,3) not null default 0 check (stopaj between 0 and 20),
  bagkur numeric(5,3) not null default 0 check (bagkur between 0 and 20),
  borsa numeric(5,3) not null default 0 check (borsa between 0 and 20),
  guncelleyen uuid default auth.uid(),
  guncelleme timestamptz not null default now(),
  primary key (kooperatif_id, ay)
);
comment on table public.kooperatif_mustahsil_oran is 'Müstahsil dökümü kesinti oranları (yüzde); ay: oranın geçerli olmaya başladığı ay.';

create table if not exists public.kooperatif_mustahsil_uye (
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  uye_id uuid not null references public.kooperatif_uyeleri(id) on delete cascade,
  ay date not null check (extract(day from ay) = 1),
  bagkur_yok boolean not null,
  guncelleyen uuid default auth.uid(),
  guncelleme timestamptz not null default now(),
  primary key (uye_id, ay)
);
create index if not exists kooperatif_mustahsil_uye_koop on public.kooperatif_mustahsil_uye (kooperatif_id);
comment on table public.kooperatif_mustahsil_uye is 'Bağ-Kur kesilmeyecek üyeler; ay: kararın geçerli olmaya başladığı ay.';

create or replace function public._koop_mustahsil_kontrol() returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if tg_table_name = 'kooperatif_mustahsil_uye' then
    if not exists (select 1 from public.kooperatif_uyeleri u where u.id = new.uye_id and u.kooperatif_id = new.kooperatif_id) then
      raise exception 'Üye bu kooperatife ait değil.' using errcode = '42501';
    end if;
  end if;
  if new.ay > public._tr_bugun() then raise exception 'İleri bir ay seçilemez.' using errcode = '22023'; end if;
  new.guncelleyen := auth.uid(); new.guncelleme := now();
  return new;
end $$;
revoke all on function public._koop_mustahsil_kontrol() from public, anon, authenticated;
drop trigger if exists kooperatif_mustahsil_oran_kontrol on public.kooperatif_mustahsil_oran;
create trigger kooperatif_mustahsil_oran_kontrol before insert or update on public.kooperatif_mustahsil_oran
  for each row execute function public._koop_mustahsil_kontrol();
drop trigger if exists kooperatif_mustahsil_uye_kontrol on public.kooperatif_mustahsil_uye;
create trigger kooperatif_mustahsil_uye_kontrol before insert or update on public.kooperatif_mustahsil_uye
  for each row execute function public._koop_mustahsil_kontrol();

alter table public.kooperatif_mustahsil_oran enable row level security;
alter table public.kooperatif_mustahsil_uye enable row level security;
revoke all on public.kooperatif_mustahsil_oran, public.kooperatif_mustahsil_uye from anon, authenticated;
grant select, insert, update on public.kooperatif_mustahsil_oran, public.kooperatif_mustahsil_uye to authenticated;
drop policy if exists koop_mustahsil_oran_hepsi on public.kooperatif_mustahsil_oran;
create policy koop_mustahsil_oran_hepsi on public.kooperatif_mustahsil_oran for all to authenticated
  using (public.kooperatif_yonetici_mi(kooperatif_id)) with check (public.kooperatif_yonetici_mi(kooperatif_id));
drop policy if exists koop_mustahsil_uye_hepsi on public.kooperatif_mustahsil_uye;
create policy koop_mustahsil_uye_hepsi on public.kooperatif_mustahsil_uye for all to authenticated
  using (public.kooperatif_yonetici_mi(kooperatif_id)) with check (public.kooperatif_yonetici_mi(kooperatif_id));

create unique index if not exists kooperatif_cari_mustahsil_tek on public.kooperatif_cari (uye_id, aciklama)
  where tur = 'kesinti' and not iptal and aciklama like 'Müstahsil kesintisi – %';

notify pgrst, 'reload schema';
