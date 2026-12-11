-- =====================================================================
-- Agrovia – Sürüm 3.77: Kooperatif paneli 2. aşama
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
-- ÖNCE 20261231000001_kooperatif.sql çalıştırılmış olmalı.
--
-- 1) Aylık süt fiyatı: kooperatif her ay için kg fiyatını girer; Aylık hesap sayfası üye başı tutarı buna göre hesaplar.
-- 2) Çiftçinin davet koduyla bağlanması: çiftlik SAHİBİ, kooperatifin verdiği davet kodunu Ayarlar > Kooperatifim'e yazar;
--    üye kaydı onun çiftliğine bağlanır (kooperatif_uyeleri.farm_id). Bağı çiftçi istediği an kaldırabilir.
-- 3) Çiftçi, kooperatifin KENDİSİ için girdiği süt kayıtlarını ve aylık fiyatı okuyabilir (yalnız okuma, RPC ile).
--    Kooperatif çiftçinin hiçbir kaydını (hayvan, süt, para) GÖRMEZ; bu dosya ona böyle bir erişim vermez.
-- Uygulama bu dosya çalıştırılmadan da çalışır (fiyat cihazda tutulur, Kooperatifim bölümünde "yakında" yazar).
-- =====================================================================

-- ---------------- 1) Aylık fiyat ----------------
create table if not exists public.kooperatif_fiyatlari (
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  ay date not null check (extract(day from ay) = 1),
  fiyat numeric(10,3) not null check (fiyat > 0 and fiyat < 10000),
  guncelleme timestamptz not null default now(),
  primary key (kooperatif_id, ay)
);
alter table public.kooperatif_fiyatlari enable row level security;
grant select, insert, update, delete on public.kooperatif_fiyatlari to authenticated;
drop policy if exists koop_fiyat_hepsi on public.kooperatif_fiyatlari;
create policy koop_fiyat_hepsi on public.kooperatif_fiyatlari for all to authenticated
  using (public.kooperatif_yetkili_mi(kooperatif_id)) with check (public.kooperatif_yetkili_mi(kooperatif_id));

-- ---------------- 2) Davet koduyla bağlanma ----------------
-- Kullanıcının SAHİBİ olduğu çiftlik (birden fazlaysa en eskisi)
create or replace function public._sahip_ciftlik() returns uuid
language sql stable security definer set search_path = public as $$
  select m.farm_id from public.farm_members m join public.farms f on f.id = m.farm_id
  where m.user_id = auth.uid() and m.rol = 'sahip' and m.aktif order by f.created_at limit 1
$$;
revoke all on function public._sahip_ciftlik() from public, anon, authenticated;

-- Yanlış kod denemeleri: bir kullanıcı 1 saatte en çok 10 yanlış kod deneyebilir (kod tahminini zorlaştırır)
create table if not exists public.kooperatif_kod_denemeleri (
  user_id uuid not null references auth.users(id) on delete cascade,
  zaman timestamptz not null default now()
);
create index if not exists kooperatif_kod_denemeleri_k on public.kooperatif_kod_denemeleri (user_id, zaman);
alter table public.kooperatif_kod_denemeleri enable row level security;
revoke all on public.kooperatif_kod_denemeleri from anon, authenticated;

-- Yanlış kodda hata fırlatılmaz, {"hata": "..."} döner (deneme kaydı geri alınmasın diye)
create or replace function public.kooperatif_baglan(p_kod text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_farm uuid := public._sahip_ciftlik(); v_kod text; u record;
begin
  if v_farm is null then raise exception 'Kooperatife yalnız çiftlik sahibi bağlanabilir.' using errcode = '42501'; end if;
  if (select count(*) from public.kooperatif_kod_denemeleri where user_id = auth.uid() and zaman > now() - interval '1 hour') >= 10 then
    raise exception 'Çok fazla yanlış davet kodu denendi. Bir saat sonra tekrar deneyin.' using errcode = '54000';
  end if;
  v_kod := upper(regexp_replace(coalesce(p_kod, ''), '[^A-Za-z0-9]', '', 'g'));
  if length(v_kod) <> 6 then raise exception 'Davet kodu 6 karakterdir (ör. K7M-4PX).' using errcode = '22023'; end if;
  v_kod := substr(v_kod, 1, 3) || '-' || substr(v_kod, 4, 3);
  select ku.id, ku.uye_no, ku.ad, ku.farm_id, ku.aktif, k.ad as koop_ad, k.aktif as koop_aktif into u
  from public.kooperatif_uyeleri ku join public.kooperatifler k on k.id = ku.kooperatif_id where ku.davet_kodu = v_kod;
  if u.id is null or not u.koop_aktif or not u.aktif then
    insert into public.kooperatif_kod_denemeleri (user_id) values (auth.uid());
    delete from public.kooperatif_kod_denemeleri where zaman < now() - interval '1 day';
    return jsonb_build_object('hata', 'Bu davet kodu bulunamadı. Kodu kooperatifinizden kontrol edin.');
  end if;
  if u.farm_id is not null and u.farm_id <> v_farm then raise exception 'Bu davet kodu başka bir çiftliğe bağlı. Kooperatifinizle görüşün.' using errcode = '42501'; end if;
  update public.kooperatif_uyeleri set farm_id = v_farm where id = u.id;
  return jsonb_build_object('kooperatif', u.koop_ad, 'uye_no', u.uye_no, 'ad', u.ad);
end $$;
revoke all on function public.kooperatif_baglan(text) from public, anon;
grant execute on function public.kooperatif_baglan(text) to authenticated;

create or replace function public.kooperatif_ayril(p_uye uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_farm uuid := public._sahip_ciftlik();
begin
  if v_farm is null then raise exception 'Bu işlemi yalnız çiftlik sahibi yapabilir.' using errcode = '42501'; end if;
  update public.kooperatif_uyeleri set farm_id = null where id = p_uye and farm_id = v_farm;
end $$;
revoke all on function public.kooperatif_ayril(uuid) from public, anon;
grant execute on function public.kooperatif_ayril(uuid) to authenticated;

-- ---------------- 3) Çiftçinin okuması ----------------
-- Kullanıcının üyesi olduğu (sahip, ortak veya personel) çiftliğe bağlı kooperatif üyelikleri
create or replace function public.ciftci_kooperatiflerim(p_farm uuid) returns table (uye_id uuid, kooperatif text, il text, ilce text, uye_no text, ad text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.farm_members m where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif) then
    raise exception 'Bu çiftliğe erişiminiz yok.' using errcode = '42501';
  end if;
  return query select ku.id, k.ad, k.il, k.ilce, ku.uye_no, ku.ad from public.kooperatif_uyeleri ku
    join public.kooperatifler k on k.id = ku.kooperatif_id where ku.farm_id = p_farm and k.aktif order by k.ad;
end $$;
revoke all on function public.ciftci_kooperatiflerim(uuid) from public, anon;
grant execute on function public.ciftci_kooperatiflerim(uuid) to authenticated;

-- Kooperatifin bu çiftlik için girdiği günlük süt (p_bas tarihinden bugüne) ve o ayın fiyatı
create or replace function public.ciftci_kooperatif_sut(p_farm uuid, p_bas date) returns table (uye_id uuid, tarih date, kg numeric, fiyat numeric)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.farm_members m where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif) then
    raise exception 'Bu çiftliğe erişiminiz yok.' using errcode = '42501';
  end if;
  return query select s.uye_id, s.tarih, s.kg, f.fiyat from public.kooperatif_sut s
    join public.kooperatif_uyeleri ku on ku.id = s.uye_id
    left join public.kooperatif_fiyatlari f on f.kooperatif_id = s.kooperatif_id and f.ay = date_trunc('month', s.tarih)::date
    where ku.farm_id = p_farm and s.tarih >= greatest(p_bas, current_date - 400) order by s.tarih;
end $$;
revoke all on function public.ciftci_kooperatif_sut(uuid, date) from public, anon;
grant execute on function public.ciftci_kooperatif_sut(uuid, date) to authenticated;
