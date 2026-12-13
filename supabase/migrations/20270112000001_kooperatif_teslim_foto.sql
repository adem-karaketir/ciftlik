-- =====================================================================
-- Agrovia 44. veritabanı dosyası (Sürüm 4.01) – yem teslim fotoğrafı (Bölüm 43.5.9)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. 43. dosyadan SONRA çalıştırın.
--
-- İşletme sahibinin kararı (13 Aralık 2026): çiftçi teslimi onaylamaz; yemi götüren çalışan, yemi bıraktığı yerin
-- fotoğrafını çeker. Fotoğraf yöneticide (Depo › Satışlar) ve çiftçinin "Kooperatiften gelen yem" kartında görünür.
--
-- 1) kooperatif_yem_satis.teslim_foto: fotoğrafın yolu (<kooperatif_id>/<kayıt_id>/<dosya>.jpg).
-- 2) Fotoğraflar herkese kapalı "koop-teslim-foto" alanında saklanır. Yükleyebilen: kaydın yöneticisi veya
--    götürmekle görevli çalışan. Görebilen: bunlar ve kaydın üyesine bağlı çiftliğin kullanıcıları.
-- 3) koop_yem_teslim(p_id, p_foto): çalışan için fotoğraf zorunlu; yönetici fotoğrafsız da işaretleyebilir.
--    Eski tek parametreli koop_yem_teslim fotoğrafsız çağrıdır: yönetici için çalışır, çalışana fotoğraf ister.
-- 4) ciftci_yem_teslimleri: teslim_foto sütunu eklendi.
-- Uygulama bu dosya çalıştırılmadan da eskisi gibi çalışır (teslim fotoğrafsız kaydedilir).
-- =====================================================================

do $$ begin
  if to_regprocedure('public.koop_yem_teslim(uuid)') is null then
    raise exception 'Önce 43. dosyayı (20270111000001_kooperatif_yem_teslim.sql) çalıştırın, sonra bu dosyayı.';
  end if;
end $$;

-- ---------------- 1) Fotoğraf alanı ----------------
alter table public.kooperatif_yem_satis add column if not exists teslim_foto text;

-- Yol: <kooperatif_id>/<kayıt_id>/<dosya>; dönüş: kayıt id'si (biçim yanlışsa null)
create or replace function public._koop_teslim_foto_kayit(p_ad text) returns uuid
language plpgsql immutable set search_path = public as $$
begin
  if p_ad is null or p_ad !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}/[A-Za-z0-9_.-]{1,80}\.(jpg|jpeg|png|webp)$' then return null; end if;
  return split_part(p_ad, '/', 2)::uuid;
exception when others then return null;
end $$;
revoke all on function public._koop_teslim_foto_kayit(text) from public, anon, authenticated;

-- Yükleyebilir mi: kaydın kooperatif yöneticisi veya götürmekle görevli (aktif) çalışan
create or replace function public.koop_teslim_foto_yazar_mi(p_ad text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare v_id uuid := public._koop_teslim_foto_kayit(p_ad); s record; v_ben uuid;
begin
  if v_id is null then return false; end if;
  select kooperatif_id, teslim_calisan_id into s from public.kooperatif_yem_satis where id = v_id;
  if not found or s.kooperatif_id::text <> split_part(p_ad, '/', 1) then return false; end if;
  if public.kooperatif_yonetici_mi(s.kooperatif_id) then return true; end if;
  v_ben := public._koop_calisan_id(s.kooperatif_id);
  return v_ben is not null and s.teslim_calisan_id = v_ben;
end $$;
revoke all on function public.koop_teslim_foto_yazar_mi(text) from public, anon;
grant execute on function public.koop_teslim_foto_yazar_mi(text) to authenticated;

-- Görebilir mi: yükleyebilenler ve kaydın üyesine bağlı çiftliğin aktif kullanıcıları
create or replace function public.koop_teslim_foto_okur_mu(p_ad text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare v_id uuid := public._koop_teslim_foto_kayit(p_ad);
begin
  if v_id is null then return false; end if;
  if public.koop_teslim_foto_yazar_mi(p_ad) then return true; end if;
  return exists (select 1 from public.kooperatif_yem_satis s
    join public.kooperatif_uyeleri ku on ku.id = s.uye_id
    join public.farm_members m on m.farm_id = ku.farm_id and m.user_id = auth.uid() and m.aktif
    where s.id = v_id and s.kooperatif_id::text = split_part(p_ad, '/', 1));
end $$;
revoke all on function public.koop_teslim_foto_okur_mu(text) from public, anon;
grant execute on function public.koop_teslim_foto_okur_mu(text) to authenticated;

-- Supabase Storage alanı ve izinleri (yerel test veritabanında bu bölüm atlanır)
do $$
begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('koop-teslim-foto', 'koop-teslim-foto', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
  execute 'drop policy if exists koop_teslim_foto_oku on storage.objects';
  execute 'drop policy if exists koop_teslim_foto_ekle on storage.objects';
  execute 'drop policy if exists koop_teslim_foto_sil on storage.objects';
  execute $p$create policy koop_teslim_foto_oku on storage.objects for select to authenticated using (bucket_id = 'koop-teslim-foto' and public.koop_teslim_foto_okur_mu(name))$p$;
  execute $p$create policy koop_teslim_foto_ekle on storage.objects for insert to authenticated with check (bucket_id = 'koop-teslim-foto' and public.koop_teslim_foto_yazar_mi(name))$p$;
  execute $p$create policy koop_teslim_foto_sil on storage.objects for delete to authenticated using (bucket_id = 'koop-teslim-foto' and public.koop_teslim_foto_yazar_mi(name))$p$;
end $$;

-- ---------------- 2) Fotoğraflı teslim ----------------
-- p_foto: koop-teslim-foto alanına önce yüklenen dosyanın yolu (<kooperatif_id>/<kayıt_id>/<dosya>.jpg).
-- Çalışan için zorunlu, yönetici için isteğe bağlı. Kalan kurallar 43. dosyadaki gibidir.
create or replace function public.koop_yem_teslim(p_id uuid, p_foto text) returns void
language plpgsql security definer set search_path = public as $$
declare s record; v_ben uuid; v_ad text; v_tarih date := public._tr_bugun(); v_yon boolean;
  v_foto text := nullif(trim(coalesce(p_foto, '')), ''); v_var boolean;
begin
  select * into s from public.kooperatif_yem_satis where id = p_id for update;
  if not found then raise exception 'Kayıt bulunamadı.' using errcode = 'P0002'; end if;
  v_ben := public._koop_calisan_id(s.kooperatif_id);
  v_yon := public.kooperatif_yonetici_mi(s.kooperatif_id);
  if not v_yon and (v_ben is null or s.teslim_calisan_id is distinct from v_ben) then
    raise exception 'Bu teslim size atanmamış.' using errcode = '42501';
  end if;
  if s.durum = 'teslim' then raise exception 'Bu yem zaten teslim edilmiş.' using errcode = '22023'; end if;
  if s.durum <> 'bekliyor' then raise exception 'Bu gönderi iptal edilmiş.' using errcode = '22023'; end if;
  if v_foto is null and not v_yon then
    raise exception 'Yemi bıraktığınız yerin fotoğrafını çekin.' using errcode = '22023';
  end if;
  if v_foto is not null then
    if public._koop_teslim_foto_kayit(v_foto) is distinct from p_id or split_part(v_foto, '/', 1) <> s.kooperatif_id::text then
      raise exception 'Fotoğraf bu teslime ait değil.' using errcode = '22023';
    end if;
    if to_regclass('storage.objects') is not null then
      execute 'select exists (select 1 from storage.objects where bucket_id = $1 and name = $2)' into v_var using 'koop-teslim-foto', v_foto;
      if not v_var then raise exception 'Fotoğraf yüklenemedi. İnternet bağlantınızı kontrol edip yeniden deneyin.' using errcode = '22023'; end if;
    end if;
  end if;
  if s.odeme = 'cari' and v_tarih < public._koop_cari_sabitle(s.kooperatif_id) then
    raise exception 'Cari % tarihinde başlıyor.', to_char(public._koop_cari_baslangic(s.kooperatif_id), 'DD.MM.YYYY') using errcode = '22023';
  end if;
  v_ad := public._koop_gorunen_ad(s.kooperatif_id);
  update public.kooperatif_yem_satis set durum = 'teslim', tarih = v_tarih, teslim_zaman = now(), teslim_eden_ad = v_ad,
    teslim_calisan_id = coalesce(v_ben, teslim_calisan_id), teslim_foto = v_foto where id = p_id;
  insert into public.kooperatif_depo_hareket (kooperatif_id, yem_id, tarih, tur, miktar, satis_id, olusturan_ad, zaman)
  values (s.kooperatif_id, s.yem_id, v_tarih, 'satis', -s.miktar, s.id, v_ad, clock_timestamp());
  if s.odeme = 'cari' then
    insert into public.kooperatif_cari (kooperatif_id, uye_id, tarih, tur, tutar, aciklama, satis_id, olusturan_ad)
    values (s.kooperatif_id, s.uye_id, v_tarih, 'yem', -s.tutar,
            left(s.yem_ad || ' – ' || public._tr_sayi(s.miktar) || ' ' || s.birim || ' × ₺' || public._tr_sayi(s.birim_fiyat, 2), 200),
            s.id, v_ad);
  end if;
end $$;
revoke all on function public.koop_yem_teslim(uuid, text) from public, anon;
grant execute on function public.koop_yem_teslim(uuid, text) to authenticated;

-- Eski çağrı (fotoğrafsız): yönetici için çalışır; çalışana fotoğraf çekmesini söyler (atanmamışsa yine 42501)
create or replace function public.koop_yem_teslim(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.koop_yem_teslim(p_id, null);
end $$;
revoke all on function public.koop_yem_teslim(uuid) from public, anon;
grant execute on function public.koop_yem_teslim(uuid) to authenticated;

-- ---------------- 3) Çiftçi: fotoğraf yolu da gelir ----------------
drop function if exists public.ciftci_yem_teslimleri(uuid, date);
create function public.ciftci_yem_teslimleri(p_farm uuid, p_bas date)
returns table (id uuid, kooperatif text, yem_ad text, urun text, birim text, torba_kg numeric, miktar numeric, birim_fiyat numeric,
  tutar numeric, odeme text, durum text, tarih date, teslim_zaman timestamptz, getiren text, teslim_foto text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.farm_members m where m.farm_id = p_farm and m.user_id = auth.uid() and m.aktif) then
    raise exception 'Bu çiftliğe erişiminiz yok.' using errcode = '42501';
  end if;
  return query select s.id, k.ad, s.yem_ad, f.urun::text, s.birim, s.torba_kg, s.miktar, s.birim_fiyat, s.tutar, s.odeme, s.durum, s.tarih, s.teslim_zaman,
      coalesce(case when s.durum = 'teslim' then s.teslim_eden_ad end, y.ad), case when s.durum = 'teslim' then s.teslim_foto end
    from public.kooperatif_yem_satis s
    join public.kooperatif_uyeleri ku on ku.id = s.uye_id
    join public.kooperatifler k on k.id = s.kooperatif_id
    left join public.kooperatif_yem_fiyatlari f on f.id = s.yem_id
    left join public.kooperatif_yetkilileri y on y.id = s.teslim_calisan_id
    where ku.farm_id = p_farm and k.aktif
      and (s.durum = 'bekliyor' or (s.durum = 'teslim' and s.tarih >= greatest(coalesce(p_bas, current_date - 30), current_date - 400)))
    order by (s.durum = 'bekliyor') desc, s.tarih desc, s.zaman desc
    limit 200;
end $$;
revoke all on function public.ciftci_yem_teslimleri(uuid, date) from public, anon;
grant execute on function public.ciftci_yem_teslimleri(uuid, date) to authenticated;
