-- =====================================================================
-- Agrovia – Sürüm 3.60: Profil fotoğrafı
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run.
--
-- * Her kullanıcı kendi profil fotoğrafını yükler, değiştirir, kaldırır (Ayarlar › Hesap).
-- * Fotoğraf herkese kapalı "profil-foto" alanında <kullanıcı_id>/<dosya>.jpg olarak saklanır.
--   Yalnız sahibi yükler/siler; aynı işletmede birlikte çalıştığı kullanıcılar görür (kullanıcı listesi, görevler, üst çubuk).
-- * Fotoğrafın yolu user_preferences.profil_foto alanındadır; uye_listesi fotoğraf yolunu da döndürür.
-- Uygulama bu dosya çalıştırılmadan da çalışır; Ayarlar "SQL eki gerekli" der.
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('profil-foto', 'profil-foto', false, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

alter table public.user_preferences add column if not exists profil_foto text;
alter table public.user_preferences drop constraint if exists user_preferences_profil_foto_check;
alter table public.user_preferences add constraint user_preferences_profil_foto_check
  check (profil_foto is null or (profil_foto like user_id::text || '/%' and length(profil_foto) <= 200));

-- Dosya yolunun ilk klasörü kullanıcı kimliğidir: kendisi veya aynı işletmede etkin üye olan biri görebilir
create or replace function public.profil_foto_gorebilir(p_ad text) returns boolean
language sql stable security definer set search_path = public as $$
  select case when split_part(p_ad, '/', 1) !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then false
              when split_part(p_ad, '/', 1)::uuid = auth.uid() then true
              else exists (select 1 from public.farm_members a join public.farm_members b on b.farm_id = a.farm_id
                           where a.user_id = auth.uid() and a.aktif and b.user_id = split_part(p_ad, '/', 1)::uuid and b.aktif) end
$$;
revoke execute on function public.profil_foto_gorebilir(text) from public, anon;
grant execute on function public.profil_foto_gorebilir(text) to authenticated;

drop policy if exists profil_foto_oku on storage.objects;
drop policy if exists profil_foto_ekle on storage.objects;
drop policy if exists profil_foto_guncelle on storage.objects;
drop policy if exists profil_foto_sil on storage.objects;
create policy profil_foto_oku on storage.objects for select to authenticated using (bucket_id = 'profil-foto' and public.profil_foto_gorebilir(name));
create policy profil_foto_ekle on storage.objects for insert to authenticated with check (bucket_id = 'profil-foto' and split_part(name, '/', 1) = auth.uid()::text);
create policy profil_foto_guncelle on storage.objects for update to authenticated
  using (bucket_id = 'profil-foto' and split_part(name, '/', 1) = auth.uid()::text) with check (bucket_id = 'profil-foto' and split_part(name, '/', 1) = auth.uid()::text);
create policy profil_foto_sil on storage.objects for delete to authenticated using (bucket_id = 'profil-foto' and split_part(name, '/', 1) = auth.uid()::text);

-- İşletmenin etkin kullanıcıları: fotoğraf yolu da döner (dönüş biçimi değiştiği için önce silinir)
drop function if exists public.uye_listesi(uuid);
create function public.uye_listesi(p_farm uuid) returns table (user_id uuid, ad text, rol text, foto text)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.uye_mi(p_farm) then raise exception 'Yetkiniz yok.' using errcode = '42501'; end if;
  return query
    select m.user_id, coalesce(nullif(m.ad_soyad, ''), p.kullanici_adi, 'Kullanıcı'), m.rol::text, t.profil_foto
    from public.farm_members m
    left join public.user_profiles p on p.user_id = m.user_id
    left join public.user_preferences t on t.user_id = m.user_id
    where m.farm_id = p_farm and m.aktif
    order by (m.rol = 'sahip') desc, 2;
end $$;
revoke all on function public.uye_listesi(uuid) from public, anon;
grant execute on function public.uye_listesi(uuid) to authenticated;

notify pgrst, 'reload schema';
