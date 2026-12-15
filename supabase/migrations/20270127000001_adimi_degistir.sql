-- 59. dosya (Sürüm 4.40): kişi kendi adını değiştirebilir (Ayarlar › Hesap › "Adımı değiştir"). Tekrar çalıştırılabilir.
--  * farm_members satırını yalnız işletme sahibi düzenleyebildiği için (rol değişmesin) kişi kendi adını bu işlevle değiştirir.
--  * Yalnız ad_soyad değişir; rol, yetki ve işletme bağı değişmez. Kişinin üye olduğu bütün işletmelerde adı güncellenir.

create or replace function public.adimi_degistir(p_ad text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  v_ad text := nullif(left(regexp_replace(trim(coalesce(p_ad, '')), '\s+', ' ', 'g'), 120), '');
begin
  if auth.uid() is null then raise exception 'Oturum yok' using errcode = '42501'; end if;
  if v_ad is null or length(v_ad) < 2 then raise exception 'Adınızı ve soyadınızı yazın.' using errcode = '22023'; end if;
  update public.farm_members set ad_soyad = v_ad where user_id = auth.uid();
end $$;

revoke all on function public.adimi_degistir(text) from public, anon;
grant execute on function public.adimi_degistir(text) to authenticated;
