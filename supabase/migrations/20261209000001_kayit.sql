-- Agrovia – kendi kendine kayıt ve genişletilmiş kurulum (Prompt Bölüm 5, 39.2; Sürüm 3.10)
-- Önce 20261208000001_kurulum.sql çalıştırılmış olmalıdır. Tekrar çalıştırılması güvenlidir.
--
-- * E-postayla kayıt olan ve henüz hiçbir işletmeye bağlı olmayan kullanıcı, kendi işletmesini kurar ve sahibi olur.
--   Bunu yalnız aşağıdaki güvenli fonksiyon yapar; farms tablosuna doğrudan ekleme izni verilmez.
-- * Her hesap şimdilik tek işletmeye bağlıdır (zaten bir işletmede üye/personel olan yeni işletme kuramaz).
-- * Sihirbazın sorduğu işletme tipi, süt alıcısı ve yem tedarik şekli saklanır.

alter table public.farms add column if not exists isletme_tipi text check (isletme_tipi in ('sut', 'besi', 'karma'));
alter table public.farm_settings add column if not exists sut_alici text check (sut_alici in ('kooperatif', 'diger'));
alter table public.farm_settings add column if not exists yem_tedarik text check (yem_tedarik in ('kooperatif', 'bayi', 'diger'));

create or replace function public.isletme_olustur(p_ad text, p_ad_soyad text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_ad text := regexp_replace(trim(coalesce(p_ad, '')), '\s+', ' ', 'g');
begin
  if auth.uid() is null then
    raise exception 'Oturum bulunamadı. Lütfen yeniden giriş yapın.' using errcode = '42501';
  end if;
  -- Aynı anda iki istek gelirse ikinci işletme oluşmasın
  perform pg_advisory_xact_lock(hashtext('isletme_olustur:' || auth.uid()::text));
  if exists (select 1 from public.farm_members where user_id = auth.uid()) then
    raise exception 'Bu hesap zaten bir işletmeye bağlı.' using errcode = 'P0001';
  end if;
  if length(v_ad) < 2 or length(v_ad) > 120 then
    raise exception 'İşletme adı 2–120 karakter olmalı.' using errcode = 'P0001';
  end if;

  insert into public.farms (ad, kurulum_tamam, created_by) values (v_ad, false, auth.uid()) returning id into v_id;
  insert into public.farm_members (farm_id, user_id, rol, ad_soyad)
    values (v_id, auth.uid(), 'sahip', nullif(left(trim(coalesce(p_ad_soyad, '')), 120), ''));
  return v_id;
end $$;

revoke all on function public.isletme_olustur(text, text) from public, anon;
grant execute on function public.isletme_olustur(text, text) to authenticated;
