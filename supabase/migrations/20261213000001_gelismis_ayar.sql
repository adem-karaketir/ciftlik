-- Agrovia – gelişmiş ayarlar: görev atama aç/kapa, görev bitince fotoğraf (Prompt Bölüm 14, 25; Sürüm 3.18)
-- Önce 20261212000001_gorev.sql çalıştırılmış olmalıdır. Tekrar çalıştırılması güvenlidir.
--
-- * Görev atama işletme ayarıdır (gorev_acik). Bu dosya çalıştırıldığında var olan işletmelerde AÇIK kalır,
--   yeni kurulan işletmelerde kapalı başlar; sahip/yönetici Ayarlar > Gelişmiş ayarlar'dan açar.
-- * Görev bitince fotoğraf (gorev_foto): kapali | istege (isteğe bağlı) | zorunlu.
-- * Fotoğraflar herkese kapalı "gorev-foto" alanında saklanır: <farm_id>/<task_id>/<dosya>.jpg; yalnız işletme üyeleri görür.
-- * Süt ve yem takip yöntemi (sut_takip, yem_takip) zaten bu tablodaydı; uygulama artık bunları da buradan okur
--   (önceden yalnız ayarı değiştiren telefonda saklanıyordu).

alter table public.farm_settings add column if not exists gorev_acik boolean not null default true;
alter table public.farm_settings alter column gorev_acik set default false;
alter table public.farm_settings add column if not exists gorev_foto text not null default 'kapali';
alter table public.farm_settings drop constraint if exists farm_settings_gorev_foto_check;
alter table public.farm_settings add constraint farm_settings_gorev_foto_check check (gorev_foto in ('kapali', 'istege', 'zorunlu'));

alter table public.tasks add column if not exists yapildi_foto text;

-- Fotoğraf alanı ve izinleri (Supabase Storage; yerel test veritabanında bu bölüm atlanır)
do $$
begin
  if to_regclass('storage.buckets') is null then return; end if;
  insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('gorev-foto', 'gorev-foto', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
  execute 'drop policy if exists gorev_foto_oku on storage.objects';
  execute 'drop policy if exists gorev_foto_ekle on storage.objects';
  execute 'drop policy if exists gorev_foto_sil on storage.objects';
  execute $p$create policy gorev_foto_oku on storage.objects for select to authenticated using (bucket_id = 'gorev-foto' and public.foto_uye_mi(name))$p$;
  execute $p$create policy gorev_foto_ekle on storage.objects for insert to authenticated with check (bucket_id = 'gorev-foto' and public.foto_uye_mi(name))$p$;
  execute $p$create policy gorev_foto_sil on storage.objects for delete to authenticated using (bucket_id = 'gorev-foto' and public.foto_uye_mi(name))$p$;
end $$;

-- Durum alanlarına fotoğraf da eklendi: doğrudan güncellemeyle değiştirilemez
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
    if coalesce(current_setting('agrovia.gorev_islem', true), '') <> '1' and
       (new.durum is distinct from old.durum or new.yapan is distinct from old.yapan or new.yapildi_zaman is distinct from old.yapildi_zaman
        or new.yapildi_not is distinct from old.yapildi_not or new.iptal_gerekce is distinct from old.iptal_gerekce
        or new.yapildi_foto is distinct from old.yapildi_foto) then
      raise exception 'Görevin durumu yalnız Yapıldı / Geri al / İptal ile değişir.' using errcode = 'P0001';
    end if;
  elsif new.yapildi_foto is not null then
    raise exception 'Yeni görevde fotoğraf olamaz.' using errcode = 'P0001';
  end if;
  return new;
end $$;

-- Fotoğraflı tamamlama. Fotoğraf önce gorev-foto alanına <farm_id>/<task_id>/ klasörüne yüklenir, yolu buraya verilir.
create or replace function public.gorev_tamamla(p_id uuid, p_not text, p_foto text) returns void
language plpgsql security definer set search_path = public as $$
declare t public.tasks; v_foto text := nullif(trim(coalesce(p_foto, '')), ''); v_ayar text;
begin
  select * into t from public.tasks where id = p_id for update;
  if not found or not public.uye_mi(t.farm_id) then raise exception 'Görev bulunamadı.' using errcode = 'P0001'; end if;
  if not (t.atanan is null or t.atanan = auth.uid() or public.yonetici_mi(t.farm_id)) then
    raise exception 'Bu görev başka bir kişiye verilmiş.' using errcode = '42501';
  end if;
  if t.durum <> 'bekliyor' then raise exception 'Bu görev zaten %.', case t.durum when 'yapildi' then 'tamamlanmış' else 'iptal edilmiş' end using errcode = 'P0001'; end if;
  select gorev_foto into v_ayar from public.farm_settings where farm_id = t.farm_id;
  if v_foto is null and coalesce(v_ayar, 'kapali') = 'zorunlu' then
    raise exception 'Bu işletmede görev bitince fotoğraf eklemek zorunludur.' using errcode = 'P0001';
  end if;
  if v_foto is not null and (v_foto not like t.farm_id::text || '/' || t.id::text || '/%' or v_foto like '%..%' or length(v_foto) > 200) then
    raise exception 'Fotoğraf yolu geçersiz.' using errcode = 'P0001';
  end if;
  perform set_config('agrovia.gorev_islem', '1', true);
  update public.tasks set durum = 'yapildi', yapan = auth.uid(), yapildi_zaman = now(),
    yapildi_not = nullif(left(trim(coalesce(p_not, '')), 500), ''), yapildi_foto = v_foto where id = p_id;
  perform set_config('agrovia.gorev_islem', '', true);
  perform public._gorev_sonraki(t);
end $$;

-- Eski (fotoğrafsız) çağrı da aynı kurallarla çalışır
create or replace function public.gorev_tamamla(p_id uuid, p_not text default null) returns void
language sql security definer set search_path = public as $$ select public.gorev_tamamla(p_id, p_not, null::text) $$;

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
  -- Fotoğraf dosyası silinmez (denetim kaydında yolu kalır); görev yeniden bekler
  update public.tasks set durum = 'bekliyor', yapan = null, yapildi_zaman = null, yapildi_not = null, yapildi_foto = null where id = p_id;
  perform set_config('agrovia.gorev_islem', '', true);
end $$;

revoke all on function public.gorev_tamamla(uuid, text, text), public.gorev_tamamla(uuid, text) from public, anon;
grant execute on function public.gorev_tamamla(uuid, text, text), public.gorev_tamamla(uuid, text) to authenticated;
