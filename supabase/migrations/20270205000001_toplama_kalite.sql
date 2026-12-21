-- =====================================================================
-- Agrovia 68. veritabanı dosyası (Sürüm 4.58) – süt toplamada kalite: sıcaklık, alkol testi, numune numarası
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 45. dosyadan (süt toplama) SONRA çalıştırın.
--
-- İşletme sahibinin kararları (21 Aralık 2026):
--  * Kooperatifte GELİŞMİŞ AYAR: varsayılan kapalı; yönetici açar ve sıcaklık sınırını (°C) kendisi belirler.
--  * Alkol testi pozitif çıkarsa süt yine kaydedilir; kayıt kırmızı işaretlenir ve yöneticiye uyarı çıkar
--    (sütün alınıp alınmayacağına toplayıcı sahada karar verir).
--  * Bağlı çiftçi kendi sütünün sıcaklık, alkol testi ve numune numarasını görür.
-- 1) kooperatif_toplama_ayar: açık mı, sıcaklık sınırı (satır yoksa kapalı, sınır 8 °C).
-- 2) kooperatif_toplama_kalite: üye + gün + sağım ('gun' günde bir / iki günde bir; 'sabah', 'aksam') başına
--    sıcaklık (°C), alkol testi (negatif / pozitif), numune no. Yazma yalnız koop_toplama_kalite_yaz ile
--    (süt kaydıyla aynı kurallar: toplayıcı yalnız kendi üyeleri, bugün ve önceki iki gün).
-- 3) ciftci_kooperatif_toplama_kalite: bağlı çiftçi kendi kayıtlarını okur.
-- =====================================================================

do $$ begin
  if to_regprocedure('public.koop_uye_erisim_mi(uuid,uuid)') is null then
    raise exception 'Önce 37. dosyayı (20270105000001_kooperatif_calisan.sql) çalıştırın, sonra bu dosyayı.';
  end if;
end $$;

-- ---------------- 1) Gelişmiş ayar ----------------
create table if not exists public.kooperatif_toplama_ayar (
  kooperatif_id uuid primary key references public.kooperatifler(id) on delete cascade,
  acik boolean not null default false,
  sicaklik_sinir numeric(3,1) not null default 8 check (sicaklik_sinir >= 1 and sicaklik_sinir <= 20),
  guncelleme timestamptz not null default now(),
  guncelleyen uuid default auth.uid()
);
alter table public.kooperatif_toplama_ayar enable row level security;
revoke all on public.kooperatif_toplama_ayar from anon, authenticated;

-- Her çalışan okur: {"acik": false, "sinir": 8}
create or replace function public.koop_toplama_ayar(p_koop uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.kooperatif_toplama_ayar;
begin
  if not public.kooperatif_yetkili_mi(p_koop) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  select * into a from public.kooperatif_toplama_ayar where kooperatif_id = p_koop;
  return jsonb_build_object('acik', coalesce(a.acik, false), 'sinir', coalesce(a.sicaklik_sinir, 8));
end $$;
revoke all on function public.koop_toplama_ayar(uuid) from public, anon;
grant execute on function public.koop_toplama_ayar(uuid) to authenticated;

-- Yalnız yönetici değiştirir
create or replace function public.koop_toplama_ayar_kaydet(p_koop uuid, p_acik boolean, p_sinir numeric) returns void
language plpgsql security definer set search_path = public as $$
declare v_sinir numeric := round(coalesce(p_sinir, 8), 1);
begin
  perform public._koop_yonetici_sart(p_koop);
  if v_sinir < 1 or v_sinir > 20 then raise exception 'Sıcaklık sınırı 1 ile 20 °C arasında olmalı.' using errcode = '22023'; end if;
  insert into public.kooperatif_toplama_ayar (kooperatif_id, acik, sicaklik_sinir) values (p_koop, coalesce(p_acik, false), v_sinir)
  on conflict (kooperatif_id) do update set acik = excluded.acik, sicaklik_sinir = excluded.sicaklik_sinir, guncelleme = now(), guncelleyen = auth.uid();
end $$;
revoke all on function public.koop_toplama_ayar_kaydet(uuid, boolean, numeric) from public, anon;
grant execute on function public.koop_toplama_ayar_kaydet(uuid, boolean, numeric) to authenticated;

-- ---------------- 2) Toplamadaki kalite kayıtları ----------------
create table if not exists public.kooperatif_toplama_kalite (
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  uye_id uuid not null references public.kooperatif_uyeleri(id) on delete cascade,
  tarih date not null,
  vardiya text not null check (vardiya in ('gun', 'sabah', 'aksam')),
  sicaklik numeric(4,1) check (sicaklik is null or (sicaklik >= -5 and sicaklik <= 45)),
  alkol text check (alkol is null or alkol in ('negatif', 'pozitif')),
  numune text check (numune is null or (length(numune) between 1 and 30)),
  guncelleyen uuid default auth.uid(),
  guncelleyen_ad text,
  guncelleme timestamptz not null default now(),
  primary key (uye_id, tarih, vardiya),
  constraint kooperatif_toplama_kalite_bos check (sicaklik is not null or alkol is not null or numune is not null)
);
create index if not exists kooperatif_toplama_kalite_tarih on public.kooperatif_toplama_kalite (kooperatif_id, tarih);
alter table public.kooperatif_toplama_kalite enable row level security;
revoke all on public.kooperatif_toplama_kalite from anon, authenticated;
grant select on public.kooperatif_toplama_kalite to authenticated;
drop policy if exists koop_toplama_kalite_oku on public.kooperatif_toplama_kalite;
create policy koop_toplama_kalite_oku on public.kooperatif_toplama_kalite for select to authenticated
  using (public.koop_uye_erisim_mi(kooperatif_id, uye_id));

-- Yazar; üç alan da boşsa kayıt silinir
create or replace function public.koop_toplama_kalite_yaz(p_koop uuid, p_uye uuid, p_tarih date, p_vardiya text,
  p_sicaklik numeric, p_alkol text, p_numune text) returns void
language plpgsql security definer set search_path = public as $$
declare v_num text := nullif(trim(coalesce(p_numune, '')), ''); v_s numeric := round(p_sicaklik, 1);
begin
  if not public.kooperatif_yetkili_mi(p_koop) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  if not coalesce((select acik from public.kooperatif_toplama_ayar where kooperatif_id = p_koop), false) then
    raise exception 'Toplamada kalite kaydı kapalı. Kooperatif yöneticisi Süt alımı › Gelişmiş ayar''dan açar.' using errcode = '22023';
  end if;
  if p_vardiya is null or p_vardiya not in ('gun', 'sabah', 'aksam') then raise exception 'Geçersiz sağım.' using errcode = '22023'; end if;
  if p_tarih is null or p_tarih > public._tr_bugun() then raise exception 'İleri tarihe kayıt girilemez.' using errcode = '22023'; end if;
  if not public.kooperatif_yonetici_mi(p_koop) and p_tarih < public._tr_bugun() - 2 then
    raise exception 'Süt toplayıcı yalnız bugünün ve önceki iki günün kaydını girebilir.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.kooperatif_uyeleri where id = p_uye and kooperatif_id = p_koop) then
    raise exception 'Üye bu kooperatife ait değil.' using errcode = '42501';
  end if;
  if not public.koop_uye_erisim_mi(p_koop, p_uye) then
    raise exception 'Bu üye size atanmamış. Atamayı kooperatif yöneticisi yapar.' using errcode = '42501';
  end if;
  if v_s is not null and (v_s < -5 or v_s > 45) then raise exception 'Sıcaklık -5 ile 45 °C arasında olmalı.' using errcode = '22023'; end if;
  if p_alkol is not null and p_alkol not in ('negatif', 'pozitif') then raise exception 'Alkol testi negatif veya pozitif olmalı.' using errcode = '22023'; end if;
  if v_num is not null and length(v_num) > 30 then raise exception 'Numune numarası en çok 30 karakter olabilir.' using errcode = '22023'; end if;
  if v_s is null and p_alkol is null and v_num is null then
    delete from public.kooperatif_toplama_kalite where uye_id = p_uye and tarih = p_tarih and vardiya = p_vardiya;
    return;
  end if;
  insert into public.kooperatif_toplama_kalite (kooperatif_id, uye_id, tarih, vardiya, sicaklik, alkol, numune, guncelleyen_ad)
  values (p_koop, p_uye, p_tarih, p_vardiya, v_s, p_alkol, v_num, public._koop_gorunen_ad(p_koop))
  on conflict (uye_id, tarih, vardiya) do update set sicaklik = excluded.sicaklik, alkol = excluded.alkol, numune = excluded.numune,
    guncelleyen = auth.uid(), guncelleyen_ad = excluded.guncelleyen_ad, guncelleme = now();
end $$;
revoke all on function public.koop_toplama_kalite_yaz(uuid, uuid, date, text, numeric, text, text) from public, anon;
grant execute on function public.koop_toplama_kalite_yaz(uuid, uuid, date, text, numeric, text, text) to authenticated;

-- ---------------- 3) Çiftçi kendi kayıtlarını görür ----------------
create or replace function public.ciftci_kooperatif_toplama_kalite(p_farm uuid, p_bas date)
returns table (uye_id uuid, tarih date, vardiya text, sicaklik numeric, alkol text, numune text, sinir numeric)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.farm_members m where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif) then
    raise exception 'Bu çiftliğe erişiminiz yok.' using errcode = '42501';
  end if;
  return query select q.uye_id, q.tarih, q.vardiya, q.sicaklik, q.alkol, q.numune, coalesce(a.sicaklik_sinir, 8::numeric)
    from public.kooperatif_toplama_kalite q
    join public.kooperatif_uyeleri ku on ku.id = q.uye_id
    left join public.kooperatif_toplama_ayar a on a.kooperatif_id = q.kooperatif_id
    where ku.farm_id = p_farm and q.tarih >= greatest(p_bas, public._tr_bugun() - 400) order by q.tarih, q.vardiya;
end $$;
revoke all on function public.ciftci_kooperatif_toplama_kalite(uuid, date) from public, anon;
grant execute on function public.ciftci_kooperatif_toplama_kalite(uuid, date) to authenticated;
