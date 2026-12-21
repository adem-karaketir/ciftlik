-- =====================================================================
-- Agrovia 69. veritabanı dosyası (Sürüm 4.62) – süt toplamada antibiyotik hızlı testi
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 68. dosyadan (toplamada kalite) SONRA çalıştırın.
--
-- İşletme sahibinin kararı (21 Aralık 2026): bu da kooperatifte GELİŞMİŞ AYAR olsun (varsayılan kapalı).
--  * Yönetici "Toplamada kalite" açıkken ayrıca "Antibiyotik hızlı testi"ni açar.
--  * Test pozitifse süt REDDEDİLİR: o sağımın (veya günün) süt kaydı olmaz, tanka alınmaz, ödenmez;
--    reddedilen litre ayrıca not edilir. Yöneticinin Özet'inde uyarı çıkar, bağlı çiftçi kendi sonucunu görür.
--  * Süt kaydı varken "pozitif" yazılamaz (önce yönetici süt kaydını siler; uygulama bunu kendisi yapar);
--    pozitif kayıt varken o üyenin o sağımına süt girilemez.
-- 1) kooperatif_toplama_ayar.antibiyotik_acik; koop_toplama_ayar "antibiyotik" anahtarını da döndürür.
-- 2) kooperatif_toplama_kalite.antibiyotik (negatif / pozitif) ve red_litre.
-- 3) Yeni imzalar: koop_toplama_ayar_kaydet(.., p_antibiyotik), koop_toplama_kalite_yaz(.., p_antibiyotik, p_red_litre).
--    Eski imzalar kalır (eski önyüz çalışmaya devam eder; antibiyotik alanlarına dokunmaz).
-- 4) Süt tablolarına koruma: pozitif kayıt varken süt yazılamaz.
-- 5) ciftci_kooperatif_toplama_kalite yeni sütunlarla yeniden kurulur.
-- =====================================================================

do $$ begin
  if to_regclass('public.kooperatif_toplama_kalite') is null or to_regclass('public.kooperatif_sut_sagim') is null then
    raise exception 'Önce 45. (20270113000001_kooperatif_sut_toplama.sql) ve 68. (20270205000001_toplama_kalite.sql) dosyaları çalıştırın, sonra bu dosyayı.';
  end if;
end $$;

-- ---------------- 1) Ayar ----------------
alter table public.kooperatif_toplama_ayar add column if not exists antibiyotik_acik boolean not null default false;

create or replace function public.koop_toplama_ayar(p_koop uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare a public.kooperatif_toplama_ayar;
begin
  if not public.kooperatif_yetkili_mi(p_koop) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  select * into a from public.kooperatif_toplama_ayar where kooperatif_id = p_koop;
  return jsonb_build_object('acik', coalesce(a.acik, false), 'sinir', coalesce(a.sicaklik_sinir, 8), 'antibiyotik', coalesce(a.antibiyotik_acik, false));
end $$;
revoke all on function public.koop_toplama_ayar(uuid) from public, anon;
grant execute on function public.koop_toplama_ayar(uuid) to authenticated;

create or replace function public.koop_toplama_ayar_kaydet(p_koop uuid, p_acik boolean, p_sinir numeric, p_antibiyotik boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_sinir numeric := round(coalesce(p_sinir, 8), 1);
begin
  perform public._koop_yonetici_sart(p_koop);
  if v_sinir < 1 or v_sinir > 20 then raise exception 'Sıcaklık sınırı 1 ile 20 °C arasında olmalı.' using errcode = '22023'; end if;
  insert into public.kooperatif_toplama_ayar (kooperatif_id, acik, sicaklik_sinir, antibiyotik_acik)
  values (p_koop, coalesce(p_acik, false), v_sinir, coalesce(p_antibiyotik, false))
  on conflict (kooperatif_id) do update set acik = excluded.acik, sicaklik_sinir = excluded.sicaklik_sinir, antibiyotik_acik = excluded.antibiyotik_acik,
    guncelleme = now(), guncelleyen = auth.uid();
end $$;
revoke all on function public.koop_toplama_ayar_kaydet(uuid, boolean, numeric, boolean) from public, anon;
grant execute on function public.koop_toplama_ayar_kaydet(uuid, boolean, numeric, boolean) to authenticated;

-- ---------------- 2) Kayıt sütunları ----------------
alter table public.kooperatif_toplama_kalite add column if not exists antibiyotik text;
alter table public.kooperatif_toplama_kalite add column if not exists red_litre numeric(7,1);
alter table public.kooperatif_toplama_kalite drop constraint if exists kooperatif_toplama_kalite_antibiyotik;
alter table public.kooperatif_toplama_kalite add constraint kooperatif_toplama_kalite_antibiyotik
  check (antibiyotik is null or antibiyotik in ('negatif', 'pozitif'));
alter table public.kooperatif_toplama_kalite drop constraint if exists kooperatif_toplama_kalite_red;
alter table public.kooperatif_toplama_kalite add constraint kooperatif_toplama_kalite_red
  check (red_litre is null or (antibiyotik = 'pozitif' and red_litre > 0 and red_litre < 100000));
alter table public.kooperatif_toplama_kalite drop constraint if exists kooperatif_toplama_kalite_bos;
alter table public.kooperatif_toplama_kalite add constraint kooperatif_toplama_kalite_bos
  check (sicaklik is not null or alkol is not null or numune is not null or antibiyotik is not null);
comment on column public.kooperatif_toplama_kalite.antibiyotik is 'Antibiyotik hızlı testi (Sürüm 4.62): pozitifse süt reddedilir, süt kaydı olmaz ve ödenmez';
comment on column public.kooperatif_toplama_kalite.red_litre is 'Antibiyotik pozitif olduğu için reddedilen süt (litre); yalnız bilgi';

-- Eski imza (68. dosya): antibiyotik alanlarına dokunmadan yazar; dört alan da boşsa siler
create or replace function public.koop_toplama_kalite_yaz(p_koop uuid, p_uye uuid, p_tarih date, p_vardiya text,
  p_sicaklik numeric, p_alkol text, p_numune text) returns void
language plpgsql security definer set search_path = public as $$
declare e public.kooperatif_toplama_kalite;
begin
  select * into e from public.kooperatif_toplama_kalite where uye_id = p_uye and tarih = p_tarih and vardiya = p_vardiya;
  perform public.koop_toplama_kalite_yaz(p_koop, p_uye, p_tarih, p_vardiya, p_sicaklik, p_alkol, p_numune, e.antibiyotik, e.red_litre);
end $$;
revoke all on function public.koop_toplama_kalite_yaz(uuid, uuid, date, text, numeric, text, text) from public, anon;
grant execute on function public.koop_toplama_kalite_yaz(uuid, uuid, date, text, numeric, text, text) to authenticated;

create or replace function public.koop_toplama_kalite_yaz(p_koop uuid, p_uye uuid, p_tarih date, p_vardiya text,
  p_sicaklik numeric, p_alkol text, p_numune text, p_antibiyotik text, p_red_litre numeric) returns void
language plpgsql security definer set search_path = public as $$
declare v_num text := nullif(trim(coalesce(p_numune, '')), ''); v_s numeric := round(p_sicaklik, 1);
  v_red numeric := round(p_red_litre, 1); a public.kooperatif_toplama_ayar; v_eski text;
begin
  if not public.kooperatif_yetkili_mi(p_koop) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  select * into a from public.kooperatif_toplama_ayar where kooperatif_id = p_koop;
  if not coalesce(a.acik, false) then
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
  if p_antibiyotik is not null and p_antibiyotik not in ('negatif', 'pozitif') then raise exception 'Antibiyotik testi negatif veya pozitif olmalı.' using errcode = '22023'; end if;
  if v_red is not null and (coalesce(p_antibiyotik, '') <> 'pozitif' or v_red <= 0 or v_red >= 100000) then
    raise exception 'Reddedilen süt yalnız antibiyotik testi pozitifken, 0''dan büyük girilir.' using errcode = '22023';
  end if;
  select antibiyotik into v_eski from public.kooperatif_toplama_kalite where uye_id = p_uye and tarih = p_tarih and vardiya = p_vardiya;
  -- Antibiyotik testi kapalıyken yeni sonuç girilemez (eski sonuç aynen korunabilir)
  if p_antibiyotik is distinct from v_eski and p_antibiyotik is not null and not coalesce(a.antibiyotik_acik, false) then
    raise exception 'Antibiyotik hızlı testi kapalı. Kooperatif yöneticisi Süt alımı › Gelişmiş ayar''dan açar.' using errcode = '22023';
  end if;
  -- Pozitif: o sağımın (günün) süt kaydı olmamalı
  if p_antibiyotik = 'pozitif' and (
      (p_vardiya = 'gun' and exists (select 1 from public.kooperatif_sut where uye_id = p_uye and tarih = p_tarih))
      or (p_vardiya <> 'gun' and exists (select 1 from public.kooperatif_sut_sagim where uye_id = p_uye and tarih = p_tarih and vardiya = p_vardiya))) then
    raise exception 'Bu sütün kaydı var. Reddetmek için önce süt kaydı silinmeli (kooperatif yöneticisi).' using errcode = '22023';
  end if;
  if v_s is null and p_alkol is null and v_num is null and p_antibiyotik is null then
    delete from public.kooperatif_toplama_kalite where uye_id = p_uye and tarih = p_tarih and vardiya = p_vardiya;
    return;
  end if;
  insert into public.kooperatif_toplama_kalite (kooperatif_id, uye_id, tarih, vardiya, sicaklik, alkol, numune, antibiyotik, red_litre, guncelleyen_ad)
  values (p_koop, p_uye, p_tarih, p_vardiya, v_s, p_alkol, v_num, p_antibiyotik, v_red, public._koop_gorunen_ad(p_koop))
  on conflict (uye_id, tarih, vardiya) do update set sicaklik = excluded.sicaklik, alkol = excluded.alkol, numune = excluded.numune,
    antibiyotik = excluded.antibiyotik, red_litre = excluded.red_litre,
    guncelleyen = auth.uid(), guncelleyen_ad = excluded.guncelleyen_ad, guncelleme = now();
end $$;
revoke all on function public.koop_toplama_kalite_yaz(uuid, uuid, date, text, numeric, text, text, text, numeric) from public, anon;
grant execute on function public.koop_toplama_kalite_yaz(uuid, uuid, date, text, numeric, text, text, text, numeric) to authenticated;

-- ---------------- 4) Reddedilen süte kayıt girilemez ----------------
create or replace function public._koop_sut_red_kontrol() returns trigger language plpgsql security definer set search_path = public as $$
declare v text := 'gun';
begin
  if tg_table_name = 'kooperatif_sut_sagim' then v := to_jsonb(new)->>'vardiya'; end if;
  if tg_op = 'UPDATE' and old.kg is not distinct from new.kg then return new; end if;
  if exists (select 1 from public.kooperatif_toplama_kalite q where q.uye_id = new.uye_id and q.tarih = new.tarih and q.vardiya = v and q.antibiyotik = 'pozitif') then
    raise exception 'Bu süt antibiyotik testi pozitif olduğu için reddedildi; kayıt girilemez. Önce kalite kaydındaki antibiyotik sonucunu değiştirin.' using errcode = '22023';
  end if;
  return new;
end $$;
revoke all on function public._koop_sut_red_kontrol() from public, anon, authenticated;
drop trigger if exists kooperatif_sut_red_kontrol on public.kooperatif_sut;
create trigger kooperatif_sut_red_kontrol before insert or update on public.kooperatif_sut
  for each row execute function public._koop_sut_red_kontrol();
drop trigger if exists kooperatif_sut_sagim_red_kontrol on public.kooperatif_sut_sagim;
create trigger kooperatif_sut_sagim_red_kontrol before insert or update on public.kooperatif_sut_sagim
  for each row execute function public._koop_sut_red_kontrol();

-- ---------------- 5) Çiftçi kendi kayıtlarını görür ----------------
drop function if exists public.ciftci_kooperatif_toplama_kalite(uuid, date);
create function public.ciftci_kooperatif_toplama_kalite(p_farm uuid, p_bas date)
returns table (uye_id uuid, tarih date, vardiya text, sicaklik numeric, alkol text, numune text, sinir numeric, antibiyotik text, red_litre numeric)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.farm_members m where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif) then
    raise exception 'Bu çiftliğe erişiminiz yok.' using errcode = '42501';
  end if;
  return query select q.uye_id, q.tarih, q.vardiya, q.sicaklik, q.alkol, q.numune, coalesce(a.sicaklik_sinir, 8::numeric), q.antibiyotik, q.red_litre
    from public.kooperatif_toplama_kalite q
    join public.kooperatif_uyeleri ku on ku.id = q.uye_id
    left join public.kooperatif_toplama_ayar a on a.kooperatif_id = q.kooperatif_id
    where ku.farm_id = p_farm and q.tarih >= greatest(p_bas, public._tr_bugun() - 400) order by q.tarih, q.vardiya;
end $$;
revoke all on function public.ciftci_kooperatif_toplama_kalite(uuid, date) from public, anon;
grant execute on function public.ciftci_kooperatif_toplama_kalite(uuid, date) to authenticated;

notify pgrst, 'reload schema';
