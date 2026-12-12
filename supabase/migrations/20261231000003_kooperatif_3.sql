-- =====================================================================
-- Agrovia – Sürüm 3.79: Kooperatif süt kaydı geçmişi, düzeltme gerekçesi ve çiftçi itirazı
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
-- ÖNCE 20261231000001_kooperatif.sql ve 20261231000002_kooperatif_2.sql çalıştırılmış olmalı.
--
-- 1) Kayıt geçmişi: kooperatif_sut tablosundaki her ekleme, düzeltme ve silme kooperatif_sut_gecmis'e
--    kendiliğinden yazılır (eski kg, yeni kg, gerekçe, kim, ne zaman). Geçmiş değiştirilemez, silinemez.
-- 2) Gerekçe: Agrovia'ya BAĞLI bir üyenin kaydı düzeltilir veya silinirse gerekçe zorunludur
--    (Tartı hatası, Yanlış üyeye yazılmış, Yazım hatası, Diğer...). Bağlı olmayan üyelerde istenmez.
-- 3) Çiftçi (sahip veya yönetici) kooperatifin kendisi için girdiği bir günün kaydına itiraz edebilir;
--    kooperatif "Kayıt doğru" der veya kaydı düzeltir (düzeltince itiraz kendiliğinden "Düzeltildi" olur).
-- Çiftçi geçmişte yalnız kendi kayıtlarını görür; kooperatif çalışanının e-postası çiftçiye gösterilmez.
-- Uygulama bu dosya çalıştırılmadan da çalışır (geçmiş ve itiraz görünmez, süt eskisi gibi kaydedilir).
-- =====================================================================

-- ---------------- 1) Kayıt geçmişi ----------------
create table if not exists public.kooperatif_sut_gecmis (
  id bigint generated always as identity primary key,
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  uye_id uuid not null references public.kooperatif_uyeleri(id) on delete cascade,
  tarih date not null,
  islem text not null check (islem in ('ekle', 'duzelt', 'sil')),
  eski_kg numeric(10,1),
  yeni_kg numeric(10,1),
  gerekce text check (gerekce is null or length(gerekce) <= 200),
  yapan uuid,
  yapan_eposta text,
  zaman timestamptz not null default now()
);
create index if not exists kooperatif_sut_gecmis_uye on public.kooperatif_sut_gecmis (uye_id, tarih);
create index if not exists kooperatif_sut_gecmis_koop on public.kooperatif_sut_gecmis (kooperatif_id, tarih);
alter table public.kooperatif_sut_gecmis enable row level security;
revoke all on public.kooperatif_sut_gecmis from anon, authenticated;
grant select on public.kooperatif_sut_gecmis to authenticated;
drop policy if exists koop_sut_gecmis_oku on public.kooperatif_sut_gecmis;
create policy koop_sut_gecmis_oku on public.kooperatif_sut_gecmis for select to authenticated using (public.kooperatif_yetkili_mi(kooperatif_id));

-- ---------------- 3) İtirazlar (tablo; geçmiş tetikleyicisi açık itirazı kapatır) ----------------
create table if not exists public.kooperatif_itirazlar (
  id uuid primary key default gen_random_uuid(),
  kooperatif_id uuid not null references public.kooperatifler(id) on delete cascade,
  uye_id uuid not null references public.kooperatif_uyeleri(id) on delete cascade,
  farm_id uuid references public.farms(id) on delete set null,
  tarih date not null,
  sebep text not null check (sebep in ('miktar', 'bana_ait_degil', 'diger')),
  aciklama text check (aciklama is null or length(aciklama) <= 300),
  durum text not null default 'acik' check (durum in ('acik', 'dogru', 'duzeltildi')),
  cevap text check (cevap is null or length(cevap) <= 300),
  olusturan uuid,
  olusturma timestamptz not null default now(),
  sonuc_zaman timestamptz
);
create unique index if not exists kooperatif_itiraz_acik on public.kooperatif_itirazlar (uye_id, tarih) where durum = 'acik';
create index if not exists kooperatif_itiraz_koop on public.kooperatif_itirazlar (kooperatif_id, durum);
alter table public.kooperatif_itirazlar enable row level security;
revoke all on public.kooperatif_itirazlar from anon, authenticated;
grant select on public.kooperatif_itirazlar to authenticated;
drop policy if exists koop_itiraz_oku on public.kooperatif_itirazlar;
create policy koop_itiraz_oku on public.kooperatif_itirazlar for select to authenticated using (public.kooperatif_yetkili_mi(kooperatif_id));

-- Bağlı üyenin kaydı değişiyorsa gerekçe şart (kullanıcı isteğinde; yönetici SQL'inde aranmaz)
create or replace function public._koop_sut_gerekce_kontrol() returns trigger language plpgsql as $$
begin
  if current_user = 'authenticated'
     and (tg_op = 'DELETE' or old.kg is distinct from new.kg)
     and nullif(trim(coalesce(current_setting('agrovia.gerekce', true), '')), '') is null
     and exists (select 1 from public.kooperatif_uyeleri u where u.id = old.uye_id and u.farm_id is not null) then
    raise exception 'Agrovia''ya bağlı üyenin kaydını değiştirmek için gerekçe seçin.' using errcode = '22023';
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
drop trigger if exists kooperatif_sut_gerekce on public.kooperatif_sut;
create trigger kooperatif_sut_gerekce before update or delete on public.kooperatif_sut for each row execute function public._koop_sut_gerekce_kontrol();

-- Her değişikliği geçmişe yaz; düzeltme/silme o günün açık itirazını "duzeltildi" yapar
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
          case tg_op when 'INSERT' then 'ekle' when 'UPDATE' then 'duzelt' else 'sil' end,
          case when tg_op = 'INSERT' then null else old.kg end,
          case when tg_op = 'DELETE' then null else new.kg end,
          v_g, auth.uid(), public._onayli_eposta());
  if tg_op <> 'INSERT' then
    update public.kooperatif_itirazlar set durum = 'duzeltildi', cevap = coalesce(v_g, cevap), sonuc_zaman = now()
    where uye_id = v_uye and tarih = v_tarih and durum = 'acik';
  end if;
  return null;
end $$;
drop trigger if exists kooperatif_sut_gecmis on public.kooperatif_sut;
create trigger kooperatif_sut_gecmis after insert or update or delete on public.kooperatif_sut for each row execute function public._koop_sut_gecmis_yaz();

-- ---------------- 2) Gerekçeli kaydetme ----------------
-- Bir günün süt alımını yazar. p_satirlar: [{"uye_id": "...", "kg": 120.5, "gerekce": "Tartı hatası"}, ...]
-- kg boş/0 ise o günün kaydı silinir. Kullanıcının kendi yetkisiyle çalışır (RLS geçerli).
create or replace function public.koop_sut_kaydet(p_koop uuid, p_tarih date, p_satirlar jsonb) returns integer
language plpgsql set search_path = public as $$
declare r jsonb; v_kg numeric; v_n integer := 0;
begin
  if not public.kooperatif_yetkili_mi(p_koop) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  if jsonb_typeof(p_satirlar) <> 'array' or jsonb_array_length(p_satirlar) > 5000 then raise exception 'Geçersiz liste.' using errcode = '22023'; end if;
  for r in select * from jsonb_array_elements(p_satirlar) loop
    perform set_config('agrovia.gerekce', left(coalesce(r->>'gerekce', ''), 200), true);
    v_kg := nullif(r->>'kg', '')::numeric;
    if v_kg is not null and v_kg > 0 then
      insert into public.kooperatif_sut (kooperatif_id, uye_id, tarih, kg) values (p_koop, (r->>'uye_id')::uuid, p_tarih, v_kg)
      on conflict (uye_id, tarih) do update set kg = excluded.kg where public.kooperatif_sut.kg is distinct from excluded.kg;
    else
      delete from public.kooperatif_sut where kooperatif_id = p_koop and uye_id = (r->>'uye_id')::uuid and tarih = p_tarih;
    end if;
    v_n := v_n + 1;
  end loop;
  perform set_config('agrovia.gerekce', '', true);
  return v_n;
end $$;
revoke all on function public.koop_sut_kaydet(uuid, date, jsonb) from public, anon;
grant execute on function public.koop_sut_kaydet(uuid, date, jsonb) to authenticated;

-- ---------------- Çiftçinin okuması ----------------
-- Kooperatifin bu çiftlik için girdiği kayıtların geçmişi (yapan kişinin e-postası gösterilmez)
create or replace function public.ciftci_kooperatif_sut_gecmis(p_farm uuid, p_bas date)
returns table (uye_id uuid, tarih date, islem text, eski_kg numeric, yeni_kg numeric, gerekce text, zaman timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.farm_members m where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif) then
    raise exception 'Bu çiftliğe erişiminiz yok.' using errcode = '42501';
  end if;
  return query select g.uye_id, g.tarih, g.islem, g.eski_kg, g.yeni_kg, g.gerekce, g.zaman from public.kooperatif_sut_gecmis g
    join public.kooperatif_uyeleri ku on ku.id = g.uye_id
    where ku.farm_id = p_farm and g.tarih >= greatest(p_bas, current_date - 400) order by g.tarih, g.zaman, g.id;
end $$;
revoke all on function public.ciftci_kooperatif_sut_gecmis(uuid, date) from public, anon;
grant execute on function public.ciftci_kooperatif_sut_gecmis(uuid, date) to authenticated;

-- Çiftçinin itiraz etmesi (çiftlik sahibi veya yöneticisi; personel itiraz edemez)
create or replace function public.ciftci_itiraz_et(p_farm uuid, p_uye uuid, p_tarih date, p_sebep text, p_aciklama text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_koop uuid; v_id uuid;
begin
  if not exists (select 1 from public.farm_members m where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif and m.rol in ('sahip', 'yonetici')) then
    raise exception 'İtirazı çiftlik sahibi veya yöneticisi yapabilir.' using errcode = '42501';
  end if;
  select ku.kooperatif_id into v_koop from public.kooperatif_uyeleri ku where ku.id = p_uye and ku.farm_id = p_farm;
  if v_koop is null then raise exception 'Bu kooperatif kaydı çiftliğinize bağlı değil.' using errcode = '42501'; end if;
  if p_sebep is null or p_sebep not in ('miktar', 'bana_ait_degil', 'diger') then raise exception 'İtiraz sebebini seçin.' using errcode = '22023'; end if;
  if p_sebep = 'diger' and length(trim(coalesce(p_aciklama, ''))) < 3 then raise exception 'Lütfen kısaca açıklayın.' using errcode = '22023'; end if;
  if not exists (select 1 from public.kooperatif_sut s where s.uye_id = p_uye and s.tarih = p_tarih)
     and not exists (select 1 from public.kooperatif_sut_gecmis g where g.uye_id = p_uye and g.tarih = p_tarih) then
    raise exception 'Bu gün için kooperatif kaydı yok.' using errcode = '22023';
  end if;
  if (select count(*) from public.kooperatif_itirazlar where farm_id = p_farm and durum = 'acik') >= 30 then
    raise exception 'Çok fazla açık itirazınız var. Kooperatifin cevaplamasını bekleyin.' using errcode = '54000';
  end if;
  if exists (select 1 from public.kooperatif_itirazlar where uye_id = p_uye and tarih = p_tarih and durum = 'acik') then
    raise exception 'Bu gün için açık bir itirazınız zaten var.' using errcode = '23505';
  end if;
  insert into public.kooperatif_itirazlar (kooperatif_id, uye_id, farm_id, tarih, sebep, aciklama, olusturan)
  values (v_koop, p_uye, p_farm, p_tarih, p_sebep, nullif(left(trim(coalesce(p_aciklama, '')), 300), ''), auth.uid())
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.ciftci_itiraz_et(uuid, uuid, date, text, text) from public, anon;
grant execute on function public.ciftci_itiraz_et(uuid, uuid, date, text, text) to authenticated;

create or replace function public.ciftci_itirazlarim(p_farm uuid, p_bas date)
returns table (id uuid, uye_id uuid, tarih date, sebep text, aciklama text, durum text, cevap text, olusturma timestamptz, sonuc_zaman timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.farm_members m where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif) then
    raise exception 'Bu çiftliğe erişiminiz yok.' using errcode = '42501';
  end if;
  return query select i.id, i.uye_id, i.tarih, i.sebep, i.aciklama, i.durum, i.cevap, i.olusturma, i.sonuc_zaman
    from public.kooperatif_itirazlar i join public.kooperatif_uyeleri ku on ku.id = i.uye_id
    where ku.farm_id = p_farm and i.tarih >= greatest(p_bas, current_date - 400) order by i.olusturma;
end $$;
revoke all on function public.ciftci_itirazlarim(uuid, date) from public, anon;
grant execute on function public.ciftci_itirazlarim(uuid, date) to authenticated;

-- Kooperatifin "Kayıt doğru" cevabı (düzeltme ise kaydı düzeltmekle olur)
create or replace function public.koop_itiraz_cevapla(p_id uuid, p_cevap text) returns void
language plpgsql security definer set search_path = public as $$
declare v_koop uuid;
begin
  select kooperatif_id into v_koop from public.kooperatif_itirazlar where id = p_id and durum = 'acik';
  if v_koop is null then raise exception 'İtiraz bulunamadı veya zaten cevaplandı.' using errcode = '22023'; end if;
  if not public.kooperatif_yetkili_mi(v_koop) then raise exception 'Bu işlem için yetkiniz yok.' using errcode = '42501'; end if;
  update public.kooperatif_itirazlar set durum = 'dogru', cevap = nullif(left(trim(coalesce(p_cevap, '')), 300), ''), sonuc_zaman = now() where id = p_id;
end $$;
revoke all on function public.koop_itiraz_cevapla(uuid, text) from public, anon;
grant execute on function public.koop_itiraz_cevapla(uuid, text) to authenticated;
