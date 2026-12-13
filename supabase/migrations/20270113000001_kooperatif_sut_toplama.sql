-- =====================================================================
-- Agrovia 45. veritabanı dosyası (Sürüm 4.02) – süt toplama düzeni: günde bir / sabah ve akşam / iki günde bir
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 37. dosyadan (çalışanlar) SONRA çalıştırın.
--
-- İşletme sahibinin kararı (13 Aralık 2026): kooperatif kurulumda sütün nasıl toplandığını seçer:
--   gunluk      – günde bir kez (önceki gibi tek kayıt)
--   sabah_aksam – sabah ve akşam ayrı toplanır; iki kayıt ayrı girilir, günün toplamı kendiliğinden hesaplanır
--   iki_gunde   – iki günde bir toplanır (toplama günü tek kayıt)
-- 1) kooperatif_sut_ayar: kooperatifin toplama düzeni (satır yoksa henüz seçilmemiş; uygulama "günde bir" sayar).
-- 2) kooperatif_sut_sagim: sabah / akşam ayrı süt kayıtları. Günün toplamı yine kooperatif_sut'ta tutulur; karne,
--    cari, hesap, itiraz ve geçmiş önceki gibi günlük toplamdan çalışır.
-- 3) koop_sut_vardiya_kaydet: bir sağımın (sabah/akşam) kayıtlarını yazar ve günün toplamını günceller. Kurallar
--    koop_sut_kaydet ile aynıdır (toplayıcı: yalnız kendi üyeleri, bugün ve önceki iki gün, kayıtlı miktarı değiştiremez;
--    Agrovia'ya bağlı üyenin kayıtlı sağımı gerekçeyle değişir).
-- 4) koop_sut_kaydet: sabah/akşam ayrı girilmiş günün toplamı buradan değiştirilemez (düzeltme sağım kaydından yapılır).
-- 5) koop_sefer: akşam yeniden başlatılan rota seferinin başlama saati yenilenir.
-- 6) ciftci_kooperatif_sagim: çiftçi kooperatifin sabah/akşam ölçümlerini görür.
-- 7) kooperatif_sut_yok + koop_sut_yok: toplayıcı sütü olmayan üyeyi "süt yok" diye işaretler; rota sıradakine geçer.
-- Çiftçi kendi sütünü (sağım ve tank) her zaman kendi uygulamasına girer; kooperatifin girdiği teslimat ayrıdır.
-- Uygulama bu dosya çalıştırılmadan da eskisi gibi (günde bir kayıt) çalışır.
-- =====================================================================

do $$ begin
  if to_regprocedure('public.koop_uye_erisim_mi(uuid,uuid)') is null then
    raise exception 'Önce 37. dosyayı (20270105000001_kooperatif_calisan.sql) çalıştırın, sonra bu dosyayı.';
  end if;
end $$;

-- ---------------- 1) Toplama düzeni ----------------
create table if not exists public.kooperatif_sut_ayar (
  kooperatif_id uuid primary key references public.kooperatifler(id) on delete cascade,
  toplama text not null default 'gunluk' check (toplama in ('gunluk', 'sabah_aksam', 'iki_gunde')),
  guncelleme timestamptz not null default now(),
  guncelleyen uuid default auth.uid()
);
alter table public.kooperatif_sut_ayar enable row level security;
revoke all on public.kooperatif_sut_ayar from anon, authenticated;

-- Toplama düzeni (her çalışan okur); null: henüz seçilmedi
create or replace function public.koop_sut_toplama(p_koop uuid) returns text
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.kooperatif_yetkili_mi(p_koop) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  return (select toplama from public.kooperatif_sut_ayar where kooperatif_id = p_koop);
end $$;
revoke all on function public.koop_sut_toplama(uuid) from public, anon;
grant execute on function public.koop_sut_toplama(uuid) to authenticated;

-- Yönetici seçer/değiştirir
create or replace function public.koop_sut_toplama_kaydet(p_koop uuid, p_toplama text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public._koop_yonetici_sart(p_koop);
  if p_toplama is null or p_toplama not in ('gunluk', 'sabah_aksam', 'iki_gunde') then
    raise exception 'Toplama düzenini seçin.' using errcode = '22023';
  end if;
  insert into public.kooperatif_sut_ayar (kooperatif_id, toplama) values (p_koop, p_toplama)
  on conflict (kooperatif_id) do update set toplama = excluded.toplama, guncelleme = now(), guncelleyen = auth.uid();
end $$;
revoke all on function public.koop_sut_toplama_kaydet(uuid, text) from public, anon;
grant execute on function public.koop_sut_toplama_kaydet(uuid, text) to authenticated;

-- ---------------- 2) Sabah / akşam kayıtları ----------------
create table if not exists public.kooperatif_sut_sagim (
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  uye_id uuid not null references public.kooperatif_uyeleri(id) on delete cascade,
  tarih date not null,
  vardiya text not null check (vardiya in ('sabah', 'aksam')),
  kg numeric(10,1) not null check (kg > 0 and kg < 100000),
  guncelleyen uuid default auth.uid(),
  guncelleme timestamptz not null default now(),
  primary key (uye_id, tarih, vardiya)
);
create index if not exists kooperatif_sut_sagim_tarih on public.kooperatif_sut_sagim (kooperatif_id, tarih);
alter table public.kooperatif_sut_sagim enable row level security;
revoke all on public.kooperatif_sut_sagim from anon, authenticated;
grant select on public.kooperatif_sut_sagim to authenticated;
drop policy if exists koop_sut_sagim_oku on public.kooperatif_sut_sagim;
create policy koop_sut_sagim_oku on public.kooperatif_sut_sagim for select to authenticated using (public.koop_uye_erisim_mi(kooperatif_id, uye_id));

-- Geçmiş yazıcı: sağım eklenmesi (ör. sabahın üstüne akşam) günün toplamını değiştirir ama bu bir düzeltme değildir:
-- geçmişe "ekle" olarak (eski → yeni toplam) yazılır, çiftçiye "kaydınız düzeltildi" denmez ve o günün itirazı
-- "düzeltildi" yapılmaz (yalnız bu dosyanın sağım kaydı "agrovia.sagim_ek" işaretini koyar; geri kalanı 32. dosyadaki gibidir)
create or replace function public._koop_sut_gecmis_yaz() returns trigger language plpgsql security definer set search_path = public as $$
declare v_g text := left(nullif(trim(coalesce(current_setting('agrovia.gerekce', true), '')), ''), 200);
        v_uye uuid; v_koop uuid; v_tarih date;
begin
  if tg_op = 'UPDATE' and old.kg is not distinct from new.kg then return null; end if;
  if tg_op = 'DELETE' then
    -- üye veya kooperatif silinirken (zincirleme silme) geçmiş yazılmaz
    if not exists (select 1 from public.kooperatif_uyeleri where id = old.uye_id) then return null; end if;
    v_uye := old.uye_id; v_koop := old.kooperatif_id; v_tarih := old.tarih;
  else
    v_uye := new.uye_id; v_koop := new.kooperatif_id; v_tarih := new.tarih;
  end if;
  insert into public.kooperatif_sut_gecmis (kooperatif_id, uye_id, tarih, islem, eski_kg, yeni_kg, gerekce, yapan, yapan_eposta)
  values (v_koop, v_uye, v_tarih,
          case when tg_op = 'INSERT' or (tg_op = 'UPDATE' and coalesce(current_setting('agrovia.sagim_ek', true), '') = '1') then 'ekle'
               when tg_op = 'UPDATE' then 'duzelt' else 'sil' end,
          case when tg_op = 'INSERT' then null else old.kg end,
          case when tg_op = 'DELETE' then null else new.kg end,
          v_g, auth.uid(), public._onayli_eposta());
  if tg_op <> 'INSERT' and coalesce(current_setting('agrovia.sagim_ek', true), '') <> '1' then
    update public.kooperatif_itirazlar set durum = 'duzeltildi', cevap = coalesce(v_g, cevap), sonuc_zaman = now()
    where uye_id = v_uye and tarih = v_tarih and durum = 'acik';
  end if;
  return null;
end $$;

-- ---------------- 3) Sağım kaydı ----------------
-- p_satirlar: [{"uye_id": "...", "kg": 80.5, "gerekce": "Tartı hatası"}, ...]; kg boş/0: o sağımın kaydı silinir.
-- Dönüş: işlenen satır sayısı
create or replace function public.koop_sut_vardiya_kaydet(p_koop uuid, p_tarih date, p_vardiya text, p_satirlar jsonb) returns integer
language plpgsql security definer set search_path = public as $$
declare r jsonb; v_kg numeric; v_n integer := 0; v_uye uuid; v_eski numeric; v_yon boolean; v_bagli boolean;
  v_gun numeric; v_toplam numeric; v_sagim_var boolean; v_g text; v_vad text := case p_vardiya when 'sabah' then 'Sabah' else 'Akşam' end;
begin
  if not public.kooperatif_yetkili_mi(p_koop) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  if p_vardiya is null or p_vardiya not in ('sabah', 'aksam') then raise exception 'Sabah veya akşam seçin.' using errcode = '22023'; end if;
  if jsonb_typeof(p_satirlar) <> 'array' or jsonb_array_length(p_satirlar) > 5000 then raise exception 'Geçersiz liste.' using errcode = '22023'; end if;
  if p_tarih is null or p_tarih > public._tr_bugun() then raise exception 'İleri tarihe süt girilemez.' using errcode = '22023'; end if;
  v_yon := public.kooperatif_yonetici_mi(p_koop);
  if not v_yon and p_tarih < public._tr_bugun() - 2 then
    raise exception 'Süt toplayıcı yalnız bugünün ve önceki iki günün sütünü girebilir; daha eski kayıtları kooperatif yöneticisi girer.' using errcode = '42501';
  end if;
  for r in select * from jsonb_array_elements(p_satirlar) loop
    v_uye := (r->>'uye_id')::uuid;
    v_kg := round(nullif(r->>'kg', '')::numeric, 1);
    if v_kg is not null and (v_kg < 0 or v_kg >= 100000) then raise exception 'Kilo hatalı.' using errcode = '22023'; end if;
    if v_kg = 0 then v_kg := null; end if;
    if not public.koop_uye_erisim_mi(p_koop, v_uye) then
      raise exception 'Bu üye size atanmamış. Atamayı kooperatif yöneticisi yapar.' using errcode = '42501';
    end if;
    select farm_id is not null into v_bagli from public.kooperatif_uyeleri where id = v_uye and kooperatif_id = p_koop;
    if v_bagli is null then raise exception 'Üye bu kooperatife ait değil.' using errcode = '42501'; end if;
    select kg into v_eski from public.kooperatif_sut_sagim where uye_id = v_uye and tarih = p_tarih and vardiya = p_vardiya for update;
    select kg into v_gun from public.kooperatif_sut where uye_id = v_uye and tarih = p_tarih for update;
    select exists (select 1 from public.kooperatif_sut_sagim where uye_id = v_uye and tarih = p_tarih) into v_sagim_var;
    if v_gun is not null and not v_sagim_var then
      raise exception 'Bu günün sütü günlük toplam olarak girilmiş (% kg). Sabah/akşam ayrı girmek için önce o günün kaydını yönetici silmeli.', replace(v_gun::text, '.', ',')
        using errcode = '22023';
    end if;
    if v_eski is not distinct from v_kg then v_n := v_n + 1; continue; end if;
    if v_eski is not null and not v_yon then
      raise exception 'Kaydedilmiş süt miktarını yalnız kooperatif yöneticisi düzeltebilir. Yanlışsa yöneticinize haber verin.' using errcode = '42501';
    end if;
    v_g := left(nullif(trim(coalesce(r->>'gerekce', '')), ''), 200);
    if v_eski is not null and v_bagli and v_g is null then
      raise exception 'Agrovia''ya bağlı üyenin kaydını değiştirmek için gerekçe seçin.' using errcode = '22023';
    end if;
    -- sağım kaydı
    if v_kg is null then
      delete from public.kooperatif_sut_sagim where uye_id = v_uye and tarih = p_tarih and vardiya = p_vardiya;
    else
      insert into public.kooperatif_sut_sagim (kooperatif_id, uye_id, tarih, vardiya, kg) values (p_koop, v_uye, p_tarih, p_vardiya, v_kg)
      on conflict (uye_id, tarih, vardiya) do update set kg = excluded.kg, guncelleyen = auth.uid(), guncelleme = now();
    end if;
    -- günün toplamı (karne, cari ve geçmiş bundan çalışır)
    select sum(kg) into v_toplam from public.kooperatif_sut_sagim where uye_id = v_uye and tarih = p_tarih;
    if v_eski is null then
      perform set_config('agrovia.gerekce', case when v_gun is null then '' else v_vad || ' sütü eklendi' end, true);
      perform set_config('agrovia.sagim_ek', '1', true);
    else
      perform set_config('agrovia.gerekce', v_vad || ' sütü: ' || v_g, true);
      perform set_config('agrovia.sagim_ek', '', true);
    end if;
    if v_toplam is null then
      delete from public.kooperatif_sut where uye_id = v_uye and tarih = p_tarih;
    else
      insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (p_koop, v_uye, p_tarih, v_toplam)
      on conflict (uye_id, tarih) do update set kg = excluded.kg where public.kooperatif_sut.kg is distinct from excluded.kg;
    end if;
    v_n := v_n + 1;
  end loop;
  perform set_config('agrovia.gerekce', '', true);
  perform set_config('agrovia.sagim_ek', '', true);
  return v_n;
end $$;
revoke all on function public.koop_sut_vardiya_kaydet(uuid, date, text, jsonb) from public, anon;
grant execute on function public.koop_sut_vardiya_kaydet(uuid, date, text, jsonb) to authenticated;

-- ---------------- 4) Günlük kayıt: sabah/akşam ayrı girilmiş gün korunur ----------------
-- (37. dosyadaki koop_sut_kaydet + sağım denetimi)
create or replace function public.koop_sut_kaydet(p_koop uuid, p_tarih date, p_satirlar jsonb) returns integer
language plpgsql set search_path = public as $$
declare r jsonb; v_kg numeric; v_n integer := 0; v_uye uuid; v_eski numeric; v_yon boolean;
begin
  if not public.kooperatif_yetkili_mi(p_koop) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  if jsonb_typeof(p_satirlar) <> 'array' or jsonb_array_length(p_satirlar) > 5000 then raise exception 'Geçersiz liste.' using errcode = '22023'; end if;
  v_yon := public.kooperatif_yonetici_mi(p_koop);
  if not v_yon and (p_tarih is null or p_tarih > public._tr_bugun() or p_tarih < public._tr_bugun() - 2) then
    raise exception 'Süt toplayıcı yalnız bugünün ve önceki iki günün sütünü girebilir; daha eski kayıtları kooperatif yöneticisi girer.' using errcode = '42501';
  end if;
  for r in select * from jsonb_array_elements(p_satirlar) loop
    v_uye := (r->>'uye_id')::uuid;
    v_kg := nullif(r->>'kg', '')::numeric;
    select kg into v_eski from public.kooperatif_sut where uye_id = v_uye and tarih = p_tarih;
    if not v_yon then
      if not public.koop_uye_erisim_mi(p_koop, v_uye) then
        raise exception 'Bu üye size atanmamış. Atamayı kooperatif yöneticisi yapar.' using errcode = '42501';
      end if;
      if v_eski is not null and (v_kg is null or v_kg <= 0 or round(v_kg, 1) <> v_eski) then
        raise exception 'Kaydedilmiş süt miktarını yalnız kooperatif yöneticisi düzeltebilir. Yanlışsa yöneticinize haber verin.' using errcode = '42501';
      end if;
    end if;
    if exists (select 1 from public.kooperatif_sut_sagim where uye_id = v_uye and tarih = p_tarih)
       and (v_kg is null or v_kg <= 0 or round(v_kg, 1) is distinct from v_eski) then
      raise exception 'Bu günün sütü sabah ve akşam ayrı girilmiş; düzeltmeyi Süt alımı''nda sabah veya akşam kaydından yapın.' using errcode = '22023';
    end if;
    perform set_config('agrovia.gerekce', left(coalesce(r->>'gerekce', ''), 200), true);
    if v_kg is not null and v_kg > 0 then
      insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (p_koop, v_uye, p_tarih, v_kg)
      on conflict (uye_id, tarih) do update set kg = excluded.kg where public.kooperatif_sut.kg is distinct from excluded.kg;
    else
      delete from public.kooperatif_sut where kooperatif_id = p_koop and uye_id = v_uye and tarih = p_tarih;
    end if;
    v_n := v_n + 1;
  end loop;
  perform set_config('agrovia.gerekce', '', true);
  return v_n;
end $$;
revoke all on function public.koop_sut_kaydet(uuid, date, jsonb) from public, anon;
grant execute on function public.koop_sut_kaydet(uuid, date, jsonb) to authenticated;

-- ---------------- Rota seferi: akşam yeniden başlatılınca başlama saati yenilenir ----------------
-- Sabah ve akşam toplayan kooperatifte aynı rota günde iki kez gidilir; sabah bitirilen sefer akşam "Toplamaya başla"
-- ile yeniden açılır ve başlama saati akşamın saati olur (42. dosyadaki koop_sefer'in yerine geçer).
create or replace function public.koop_sefer(p_koop uuid, p_rota uuid, p_basla boolean) returns void
language plpgsql security definer set search_path = public as $$
declare v_id uuid := public._koop_calisan_id(p_koop); r record;
begin
  if v_id is null then raise exception 'Bu kooperatifin çalışanı değilsiniz.' using errcode = '42501'; end if;
  select * into r from public.kooperatif_rota where id = p_rota and kooperatif_id = p_koop;
  if not found then raise exception 'Rota bulunamadı.'; end if;
  if r.calisan_id is distinct from v_id and not public.kooperatif_yonetici_mi(p_koop) then
    raise exception 'Bu rota size ait değil.' using errcode = '42501';
  end if;
  if p_basla then
    insert into public.kooperatif_sefer (kooperatif_id, rota_id, calisan_id, tarih) values (p_koop, p_rota, v_id, public._tr_bugun())
    on conflict (rota_id, tarih) do update set bitis = null,
      basla = case when public.kooperatif_sefer.bitis is not null then now() else public.kooperatif_sefer.basla end;
  else
    update public.kooperatif_sefer set bitis = now() where rota_id = p_rota and tarih = public._tr_bugun() and bitis is null;
    if not found then
      insert into public.kooperatif_sefer (kooperatif_id, rota_id, calisan_id, tarih, bitis) values (p_koop, p_rota, v_id, public._tr_bugun(), now())
      on conflict (rota_id, tarih) do nothing;
    end if;
  end if;
end $$;
revoke all on function public.koop_sefer(uuid, uuid, boolean) from public, anon;
grant execute on function public.koop_sefer(uuid, uuid, boolean) to authenticated;

-- ---------------- Çiftçi: kooperatifin sabah/akşam ölçümleri ----------------
-- Çiftlik üyesi (sahip, yönetici, personel) bağlı olduğu kooperatif kayıtlarının sağım ayrıntısını görür.
create or replace function public.ciftci_kooperatif_sagim(p_farm uuid, p_bas date)
returns table (uye_id uuid, tarih date, vardiya text, kg numeric)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.farm_members m where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif) then
    raise exception 'Bu çiftliğe erişiminiz yok.' using errcode = '42501';
  end if;
  return query select s.uye_id, s.tarih, s.vardiya, s.kg from public.kooperatif_sut_sagim s
    join public.kooperatif_uyeleri ku on ku.id = s.uye_id
    where ku.farm_id = p_farm and s.tarih >= greatest(p_bas, current_date - 400) order by s.tarih, s.vardiya desc;
end $$;
revoke all on function public.ciftci_kooperatif_sagim(uuid, date) from public, anon;
grant execute on function public.ciftci_kooperatif_sagim(uuid, date) to authenticated;

-- ---------------- 7) "Süt yok" işareti ----------------
-- Toplayıcı üyenin kapısına gittiğinde süt yoksa (ör. inek hasta, süt ayrı tutuldu) "Süt yok" der; rota sıradaki
-- durağa geçer, yönetici o üyenin neden girilmediğini görür. vardiya: 'gun' (günde bir / iki günde bir), 'sabah', 'aksam'.
-- Sonradan süt girilirse işaret anlamını yitirir (uygulama kayıtlı sütü esas alır).
create table if not exists public.kooperatif_sut_yok (
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  uye_id uuid not null references public.kooperatif_uyeleri(id) on delete cascade,
  tarih date not null,
  vardiya text not null check (vardiya in ('gun', 'sabah', 'aksam')),
  isaretleyen uuid default auth.uid(),
  zaman timestamptz not null default now(),
  primary key (uye_id, tarih, vardiya)
);
create index if not exists kooperatif_sut_yok_tarih on public.kooperatif_sut_yok (kooperatif_id, tarih);
alter table public.kooperatif_sut_yok enable row level security;
revoke all on public.kooperatif_sut_yok from anon, authenticated;
grant select on public.kooperatif_sut_yok to authenticated;
drop policy if exists koop_sut_yok_oku on public.kooperatif_sut_yok;
create policy koop_sut_yok_oku on public.kooperatif_sut_yok for select to authenticated using (public.koop_uye_erisim_mi(kooperatif_id, uye_id));

create or replace function public.koop_sut_yok(p_koop uuid, p_uye uuid, p_tarih date, p_vardiya text, p_var boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.kooperatif_yetkili_mi(p_koop) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  if p_vardiya is null or p_vardiya not in ('gun', 'sabah', 'aksam') then raise exception 'Geçersiz sağım.' using errcode = '22023'; end if;
  if p_tarih is null or p_tarih > public._tr_bugun() then raise exception 'İleri tarih işaretlenemez.' using errcode = '22023'; end if;
  if not public.kooperatif_yonetici_mi(p_koop) and p_tarih < public._tr_bugun() - 2 then
    raise exception 'Süt toplayıcı yalnız bugünü ve önceki iki günü işaretleyebilir.' using errcode = '42501';
  end if;
  if not exists (select 1 from public.kooperatif_uyeleri where id = p_uye and kooperatif_id = p_koop) then
    raise exception 'Üye bu kooperatife ait değil.' using errcode = '42501';
  end if;
  if not public.koop_uye_erisim_mi(p_koop, p_uye) then
    raise exception 'Bu üye size atanmamış. Atamayı kooperatif yöneticisi yapar.' using errcode = '42501';
  end if;
  if p_var then
    if (p_vardiya = 'gun' and exists (select 1 from public.kooperatif_sut where uye_id = p_uye and tarih = p_tarih))
       or (p_vardiya <> 'gun' and exists (select 1 from public.kooperatif_sut_sagim where uye_id = p_uye and tarih = p_tarih and vardiya = p_vardiya)) then
      raise exception 'Bu üyenin sütü girilmiş; "süt yok" denemez.' using errcode = '22023';
    end if;
    insert into public.kooperatif_sut_yok (kooperatif_id, uye_id, tarih, vardiya) values (p_koop, p_uye, p_tarih, p_vardiya)
    on conflict (uye_id, tarih, vardiya) do nothing;
  else
    delete from public.kooperatif_sut_yok where uye_id = p_uye and tarih = p_tarih and vardiya = p_vardiya;
  end if;
end $$;
revoke all on function public.koop_sut_yok(uuid, uuid, date, text, boolean) from public, anon;
grant execute on function public.koop_sut_yok(uuid, uuid, date, text, boolean) to authenticated;
