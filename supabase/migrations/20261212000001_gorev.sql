-- Agrovia – görev (iş atama) sistemi (Prompt Bölüm 14; Sürüm 3.15)
-- Önce 20261211000001_cevrimici.sql çalıştırılmış olmalıdır. Tekrar çalıştırılması güvenlidir.
--
-- * Görevi işletme sahibi veya yönetici verir: bir kişiye ya da herkese (atanan boş).
-- * Görevi atanan kişi (herkese verilmişse herhangi bir üye) veya yönetici/sahip tamamlar; kim, ne zaman ve not kaydedilir.
-- * Görevler silinmez; iptal edilir (gerekçeyle). Tamamlanan görev geri alınabilir.
-- * Tekrarlayan görev (günlük/haftalık/aylık) tamamlanınca veya iptal edilince bir sonraki görev otomatik oluşur.
-- * Her değişiklik denetim kaydına yazılır.

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  farm_id uuid not null references public.farms(id) on delete cascade,
  baslik text not null check (length(trim(baslik)) between 2 and 120),
  aciklama text check (length(aciklama) <= 1000),
  atanan uuid references auth.users(id),
  animal_id uuid references public.animals(id),
  baslangic date not null default public.bugun_tr(),
  son_tarih date,
  oncelik text not null default 'normal' check (oncelik in ('normal', 'acil')),
  tekrar text not null default 'yok' check (tekrar in ('yok', 'gunluk', 'haftalik', 'aylik')),
  durum text not null default 'bekliyor' check (durum in ('bekliyor', 'yapildi', 'iptal')),
  yapan uuid references auth.users(id),
  yapildi_zaman timestamptz,
  yapildi_not text check (length(yapildi_not) <= 500),
  iptal_gerekce text check (length(iptal_gerekce) <= 300),
  onceki_id uuid references public.tasks(id),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz,
  check (son_tarih is null or son_tarih >= baslangic),
  check (durum <> 'yapildi' or yapildi_zaman is not null)
);
create index if not exists tasks_farm_durum on public.tasks (farm_id, durum, baslangic);
create unique index if not exists tasks_tekrar_tekil on public.tasks (onceki_id) where onceki_id is not null;

alter table public.tasks enable row level security;
drop policy if exists gorev_sec on public.tasks;
drop policy if exists gorev_ekle on public.tasks;
drop policy if exists gorev_guncelle on public.tasks;
create policy gorev_sec on public.tasks for select to authenticated using (public.uye_mi(farm_id));
create policy gorev_ekle on public.tasks for insert to authenticated
  with check (public.yonetici_mi(farm_id) and durum = 'bekliyor' and onceki_id is null and created_by = auth.uid());
-- Yönetici bekleyen görevi düzenleyebilir; durum değişiklikleri yalnız aşağıdaki fonksiyonlarla yapılır
create policy gorev_guncelle on public.tasks for update to authenticated
  using (public.yonetici_mi(farm_id) and durum = 'bekliyor') with check (public.yonetici_mi(farm_id) and durum = 'bekliyor');
revoke all on public.tasks from anon, authenticated;
grant select, insert, update on public.tasks to authenticated;

-- Atanan kişi bu işletmenin etkin üyesi olmalı; hayvan da bu işletmenin olmalı
create or replace function public.gorev_kontrol() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.atanan is not null and not exists (select 1 from public.farm_members where farm_id = new.farm_id and user_id = new.atanan and aktif) then
    raise exception 'Görev yalnız işletmenin etkin bir kullanıcısına verilebilir.' using errcode = 'P0001';
  end if;
  if new.animal_id is not null and not exists (select 1 from public.animals where id = new.animal_id and farm_id = new.farm_id) then
    raise exception 'Hayvan bu işletmeye ait değil.' using errcode = 'P0001';
  end if;
  if tg_op = 'UPDATE' then
    new.updated_at := now();
    if new.farm_id <> old.farm_id or new.created_by is distinct from old.created_by or new.onceki_id is distinct from old.onceki_id then
      raise exception 'Görevin işletmesi ve oluşturanı değiştirilemez.' using errcode = 'P0001';
    end if;
    -- Doğrudan güncellemede durum alanlarına dokunulamaz (fonksiyonlar oturum ayarıyla izin verir)
    if coalesce(current_setting('agrovia.gorev_islem', true), '') <> '1' and
       (new.durum is distinct from old.durum or new.yapan is distinct from old.yapan or new.yapildi_zaman is distinct from old.yapildi_zaman
        or new.yapildi_not is distinct from old.yapildi_not or new.iptal_gerekce is distinct from old.iptal_gerekce) then
      raise exception 'Görevin durumu yalnız Yapıldı / Geri al / İptal ile değişir.' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists tasks_kontrol on public.tasks;
create trigger tasks_kontrol before insert or update on public.tasks for each row execute function public.gorev_kontrol();

-- Denetim kaydı
drop trigger if exists tasks_denetim on public.tasks;
create trigger tasks_denetim after insert or update or delete on public.tasks for each row execute function public.denetim_trg();

-- Tekrarlayan görevin bir sonrakini oluşturur (bugünden sonraki ilk uygun tarih)
create or replace function public._gorev_sonraki(t public.tasks) returns void language plpgsql security definer set search_path = public as $$
declare
  adim interval := case t.tekrar when 'gunluk' then interval '1 day' when 'haftalik' then interval '7 days' else interval '1 month' end;
  v date := t.baslangic;
  sure int := case when t.son_tarih is null then null else t.son_tarih - t.baslangic end;
begin
  if t.tekrar = 'yok' then return; end if;
  loop
    v := (v + adim)::date;
    exit when v > public.bugun_tr();
  end loop;
  insert into public.tasks (farm_id, baslik, aciklama, atanan, animal_id, baslangic, son_tarih, oncelik, tekrar, onceki_id, created_by)
  values (t.farm_id, t.baslik, t.aciklama, t.atanan, t.animal_id, v, case when sure is null then null else v + sure end, t.oncelik, t.tekrar, t.id, t.created_by)
  on conflict (onceki_id) where onceki_id is not null do nothing;
end $$;
revoke all on function public._gorev_sonraki(public.tasks) from public, anon, authenticated;

create or replace function public.gorev_tamamla(p_id uuid, p_not text default null) returns void
language plpgsql security definer set search_path = public as $$
declare t public.tasks;
begin
  select * into t from public.tasks where id = p_id for update;
  if not found or not public.uye_mi(t.farm_id) then raise exception 'Görev bulunamadı.' using errcode = 'P0001'; end if;
  if not (t.atanan is null or t.atanan = auth.uid() or public.yonetici_mi(t.farm_id)) then
    raise exception 'Bu görev başka bir kişiye verilmiş.' using errcode = '42501';
  end if;
  if t.durum <> 'bekliyor' then raise exception 'Bu görev zaten %.', case t.durum when 'yapildi' then 'tamamlanmış' else 'iptal edilmiş' end using errcode = 'P0001'; end if;
  perform set_config('agrovia.gorev_islem', '1', true);
  update public.tasks set durum = 'yapildi', yapan = auth.uid(), yapildi_zaman = now(), yapildi_not = nullif(left(trim(coalesce(p_not, '')), 500), '') where id = p_id;
  perform set_config('agrovia.gorev_islem', '', true);
  perform public._gorev_sonraki(t);
end $$;

-- Yanlışlıkla "Yapıldı" denen görevi geri alır (tamamlayan kişi aynı gün, yönetici her zaman)
create or replace function public.gorev_geri_al(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t public.tasks;
begin
  select * into t from public.tasks where id = p_id for update;
  if not found or not public.uye_mi(t.farm_id) then raise exception 'Görev bulunamadı.' using errcode = 'P0001'; end if;
  if t.durum <> 'yapildi' then raise exception 'Yalnız tamamlanmış görev geri alınabilir.' using errcode = 'P0001'; end if;
  if not (public.yonetici_mi(t.farm_id) or (t.yapan = auth.uid() and (t.yapildi_zaman at time zone 'Europe/Istanbul')::date = public.bugun_tr())) then
    raise exception 'Bu görevi yalnız tamamlayan kişi aynı gün veya yönetici geri alabilir.' using errcode = '42501';
  end if;
  perform set_config('agrovia.gorev_islem', '1', true);
  update public.tasks set durum = 'bekliyor', yapan = null, yapildi_zaman = null, yapildi_not = null where id = p_id;
  perform set_config('agrovia.gorev_islem', '', true);
  -- Henüz başlanmamış sonraki tekrar kaldırılmaz; tekrar tekilliği ikinci kez oluşmasını engeller
end $$;

create or replace function public.gorev_iptal(p_id uuid, p_gerekce text default null) returns void
language plpgsql security definer set search_path = public as $$
declare t public.tasks;
begin
  select * into t from public.tasks where id = p_id for update;
  if not found or not public.uye_mi(t.farm_id) then raise exception 'Görev bulunamadı.' using errcode = 'P0001'; end if;
  if not public.yonetici_mi(t.farm_id) then raise exception 'Görevi yalnız yönetici veya işletme sahibi iptal eder.' using errcode = '42501'; end if;
  if t.durum <> 'bekliyor' then raise exception 'Yalnız bekleyen görev iptal edilebilir.' using errcode = 'P0001'; end if;
  perform set_config('agrovia.gorev_islem', '1', true);
  update public.tasks set durum = 'iptal', iptal_gerekce = nullif(left(trim(coalesce(p_gerekce, '')), 300), '') where id = p_id;
  perform set_config('agrovia.gorev_islem', '', true);
end $$;

-- Tekrarlayan görevi tamamen durdurur (bu ve sonraki tekrarlar oluşmaz)
create or replace function public.gorev_tekrar_durdur(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t public.tasks;
begin
  select * into t from public.tasks where id = p_id for update;
  if not found or not public.yonetici_mi(t.farm_id) then raise exception 'Görevi yalnız yönetici veya işletme sahibi değiştirir.' using errcode = '42501'; end if;
  update public.tasks set tekrar = 'yok' where id = p_id;
end $$;

-- Görev verirken ve listede ad göstermek için işletmenin etkin kullanıcıları (tüm üyeler görebilir)
create or replace function public.uye_listesi(p_farm uuid) returns table (user_id uuid, ad text, rol text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.uye_mi(p_farm) then raise exception 'Yetkiniz yok.' using errcode = '42501'; end if;
  return query
    select m.user_id, coalesce(nullif(m.ad_soyad, ''), p.kullanici_adi, 'Kullanıcı'), m.rol::text
    from public.farm_members m left join public.user_profiles p on p.user_id = m.user_id
    where m.farm_id = p_farm and m.aktif
    order by (m.rol = 'sahip') desc, 2;
end $$;

revoke all on function public.gorev_tamamla(uuid, text), public.gorev_geri_al(uuid), public.gorev_iptal(uuid, text),
  public.gorev_tekrar_durdur(uuid), public.uye_listesi(uuid) from public, anon;
grant execute on function public.gorev_tamamla(uuid, text), public.gorev_geri_al(uuid), public.gorev_iptal(uuid, text),
  public.gorev_tekrar_durdur(uuid), public.uye_listesi(uuid) to authenticated;
