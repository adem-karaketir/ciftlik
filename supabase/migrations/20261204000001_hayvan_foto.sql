-- Agrovia – hayvan fotoğrafları (Supabase Storage)
-- Fotoğraflar herkese kapalı "hayvan-foto" alanında, işletme klasörü altında saklanır: <farm_id>/<animal_id>/<dosya>.jpg
-- Yalnız o işletmenin üyeleri görür ve yükler. Tarayıcı fotoğrafı yüklemeden önce küçültür (en çok ~1280 px).
-- Tekrar çalıştırılması güvenlidir.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('hayvan-foto', 'hayvan-foto', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Dosya yolunun ilk klasörü işletme kimliğidir; üyelik buna göre denetlenir
create or replace function public.foto_uye_mi(p_ad text) returns boolean
language sql stable security definer set search_path = public as $$
  select case when split_part(p_ad, '/', 1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
              then public.uye_mi(split_part(p_ad, '/', 1)::uuid) else false end
$$;
revoke execute on function public.foto_uye_mi(text) from public, anon;
grant execute on function public.foto_uye_mi(text) to authenticated;

drop policy if exists hayvan_foto_oku on storage.objects;
drop policy if exists hayvan_foto_ekle on storage.objects;
drop policy if exists hayvan_foto_guncelle on storage.objects;
drop policy if exists hayvan_foto_sil on storage.objects;
create policy hayvan_foto_oku on storage.objects for select to authenticated using (bucket_id = 'hayvan-foto' and public.foto_uye_mi(name));
create policy hayvan_foto_ekle on storage.objects for insert to authenticated with check (bucket_id = 'hayvan-foto' and public.foto_uye_mi(name));
create policy hayvan_foto_guncelle on storage.objects for update to authenticated using (bucket_id = 'hayvan-foto' and public.foto_uye_mi(name)) with check (bucket_id = 'hayvan-foto' and public.foto_uye_mi(name));
create policy hayvan_foto_sil on storage.objects for delete to authenticated using (bucket_id = 'hayvan-foto' and public.foto_uye_mi(name));
