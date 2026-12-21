-- 67. dosya – Kooperatifte üye başına kredi (borç) limiti (Sürüm 4.56; Bölüm 43.5.9, 41.3 madde 8i).
-- Sahibin kararı (21 Aralık 2026): kooperatif ayarlarında herkese bir genel limit, istenen üyeye ayrı limit; boş = limit yok.
-- Limit yalnız cariye yem satışında denetlenir: aşılırsa satış engellenmez, yönetici "Yine de kaydet" ile onaylar ve
-- satışın notuna "kredi limiti aşıldı" yazılır (önyüzde). Limitleri yalnız kooperatif yöneticisi görür ve değiştirir
-- (toplayıcı ve bağlı çiftçi göremez): tablo RLS açık ve politikasız, erişim yalnız aşağıdaki işlevlerle.
-- 66. dosyadan sonra çalıştırılır. Tekrar çalıştırılabilir.

create table if not exists public.kooperatif_kredi_limiti (
  id bigint generated always as identity primary key,
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  -- null: kooperatifin genel limiti; dolu: üyeye özel limit
  uye_id uuid references public.kooperatif_uyeleri(id) on delete cascade,
  limit_tl numeric(12,2) not null check (limit_tl > 0 and limit_tl < 100000000),
  guncelleme timestamptz not null default now(),
  guncelleyen_ad text
);
comment on table public.kooperatif_kredi_limiti is 'Sürüm 4.56: üye başına kredi (borç) limiti; uye_id null = genel limit. Yalnız koop_kredi_limitleri / koop_kredi_limit_ayarla ile erişilir.';
create unique index if not exists kooperatif_kredi_limiti_genel on public.kooperatif_kredi_limiti (kooperatif_id) where uye_id is null;
create unique index if not exists kooperatif_kredi_limiti_uye on public.kooperatif_kredi_limiti (uye_id) where uye_id is not null;
alter table public.kooperatif_kredi_limiti enable row level security;
revoke all on public.kooperatif_kredi_limiti from anon, authenticated;

-- Limitler: {"genel": 20000 | null, "uyeler": {"<uye_id>": 5000, ...}}
create or replace function public.koop_kredi_limitleri(p_koop uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  perform public._koop_yonetici_sart(p_koop);
  return jsonb_build_object(
    'genel', (select limit_tl from public.kooperatif_kredi_limiti where kooperatif_id = p_koop and uye_id is null),
    'uyeler', coalesce((select jsonb_object_agg(uye_id::text, limit_tl) from public.kooperatif_kredi_limiti where kooperatif_id = p_koop and uye_id is not null), '{}'::jsonb));
end $$;
revoke all on function public.koop_kredi_limitleri(uuid) from public, anon;
grant execute on function public.koop_kredi_limitleri(uuid) to authenticated;

-- Limit yazar veya kaldırır. p_uye null: genel limit; p_limit null: limit kaldırılır (üyede: genel limite döner)
create or replace function public.koop_kredi_limit_ayarla(p_koop uuid, p_uye uuid, p_limit numeric) returns void
language plpgsql security definer set search_path = public as $$
declare v_limit numeric := round(p_limit, 2);
begin
  perform public._koop_yonetici_sart(p_koop);
  if p_uye is not null and not exists (select 1 from public.kooperatif_uyeleri where id = p_uye and kooperatif_id = p_koop) then
    raise exception 'Üye bulunamadı.' using errcode = 'P0002';
  end if;
  if v_limit is not null and (v_limit <= 0 or v_limit >= 100000000) then
    raise exception 'Limit 0''dan büyük olmalı.' using errcode = '22023';
  end if;
  delete from public.kooperatif_kredi_limiti where kooperatif_id = p_koop and uye_id is not distinct from p_uye;
  if v_limit is not null then
    insert into public.kooperatif_kredi_limiti (kooperatif_id, uye_id, limit_tl, guncelleyen_ad)
    values (p_koop, p_uye, v_limit, public._koop_gorunen_ad(p_koop));
  end if;
end $$;
revoke all on function public.koop_kredi_limit_ayarla(uuid, uuid, numeric) from public, anon;
grant execute on function public.koop_kredi_limit_ayarla(uuid, uuid, numeric) to authenticated;
