-- Agrovia 87. veritabanı dosyası (Sürüm 5.8) – yönetim paneline iki adımlı giriş. 86. dosyadan sonra çalışır.
-- * Platform yöneticisi telefonunu eşleştirdiyse, yönetim işlevleri ancak 6 haneli kod girilmiş oturumda çalışır. Şifreyi ele geçiren kişi panele giremez.
-- * Telefon eşleştirilmemişse hiçbir şey değişmez; dosyayı çalıştırmak kimseyi dışarıda bırakmaz.
-- * Yöneticinin kendi çiftliğindeki işler (menü, Agrovia AI) kod istemez: bunlar platform_hesabi_mi ile yalnız hesaba bakar, başkasının bilgisini vermez.
-- * Çiftçi, personel ve kooperatif hesaplarına dokunmaz. Var olan kayıt değişmez. Tekrar çalıştırılabilir.
-- Bütün eşleştirilmiş cihazlar kaybolursa (yalnız Supabase SQL Editor'den, hesap sahibince): docs/ortak/yonetim_iki_adim.md

create or replace function public.platform_hesabi_mi() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.platform_admins where user_id = auth.uid())
$$;
revoke all on function public.platform_hesabi_mi() from public, anon, authenticated;

create or replace function public.platform_yonetici_mi() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select public.platform_hesabi_mi() and (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
    or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.factor_type = 'totp' and f.status = 'verified'))
$$;

-- Panel hangi ekranı göstereceğini buradan öğrenir. hayir: yönetici değil • kur: telefon eşleştirilmemiş • kod: kod girilmeli • tamam
create or replace function public.platform_yonetici_durum() returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select case when not public.platform_hesabi_mi() then 'hayir' when not public.platform_yonetici_mi() then 'kod'
    when exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.factor_type = 'totp' and f.status = 'verified') then 'tamam' else 'kur' end
$$;
revoke all on function public.platform_yonetici_durum() from public, anon;
grant execute on function public.platform_yonetici_durum() to authenticated;

-- Aşağıdaki üçü 60. ve 74. dosyalardaki hâlleriyle aynıdır; yalnız yönetici denetimi hesaba bakar
create or replace function public.abonelik_bilgisi(p_farm uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare s public.subscriptions; p public.plans; e record; v_hayvan int; v_kul int;
begin
  if not public.uye_mi(p_farm) then raise exception 'Bu işletmeye erişiminiz yok.' using errcode = '42501'; end if;
  select * into s from public.subscriptions where farm_id = p_farm;
  select * into p from public.plans where kod = coalesce(s.plan_kod, 'deneme');
  select * into e from public.abonelik_etkin(p_farm);
  select count(*) into v_hayvan from public.animals where farm_id = p_farm and yasam = 'Aktif' and not is_demo;
  select count(*) into v_kul from public.farm_members where farm_id = p_farm and aktif;
  return jsonb_build_object('plan_kod', p.kod, 'plan_ad', p.ad, 'durum', e.durum, 'yazma', e.yazma, 'kayit_durum', s.durum,
    'baslangic', s.baslangic, 'bitis', s.bitis, 'donem', s.donem, 'hayvan_limit', p.hayvan_limit, 'kullanici_limit', p.kullanici_limit,
    'hayvan', v_hayvan, 'kullanici', v_kul, 'platform_yonetici', public.platform_hesabi_mi(), 'beta', public.beta_acik());
end $$;
create or replace function public._ai_genel_uygun(a public.ai_ayar) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select a.durum not in ('secili', 'acik') or a.saglayici = 'taklit' or (a.zdr_onay is not null and a.sinir_onay is not null) or public.platform_hesabi_mi()
$$;
create or replace function public._ai_yetki(p_farm uuid, p_koop uuid) returns text
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare a public.ai_ayar; v_secili boolean; v_kapali boolean;
begin
  if auth.uid() is null then return 'giris'; end if;
  if num_nonnulls(p_farm, p_koop) <> 1 then return 'uye_degil'; end if;
  if p_farm is not null then
    if not coalesce(public.uye_mi(p_farm), false) then return 'uye_degil'; end if;
    select secili, kapali into v_secili, v_kapali from public.ai_isletme where farm_id = p_farm;
  else
    if not coalesce(public.kooperatif_yetkili_mi(p_koop), false) then return 'uye_degil'; end if;
    select secili, kapali into v_secili, v_kapali from public.ai_kooperatif where kooperatif_id = p_koop;
  end if;
  select * into a from public.ai_ayar where id = 1;
  if a.durum is null or a.durum = 'kapali'
     or (a.durum = 'yalniz_yonetici' and not public.platform_hesabi_mi())
     or (a.durum = 'secili' and not coalesce(v_secili, false))
     or not public._ai_genel_uygun(a) then return 'kapali'; end if;
  if coalesce(v_kapali, false) then return 'isletme_kapali'; end if;
  if p_farm is not null and not coalesce((select e.yazma from public.abonelik_etkin(p_farm) e), false) then return 'abonelik'; end if;
  return null;
end $$;

-- Başka işletmenin abonelik durumu, kimliği bilinse de sorulamaz: bu işlevi yalnız veritabanının kendi işlevleri çağırır (5.8 incelemesi)
revoke execute on function public.abonelik_etkin(uuid) from public, anon, authenticated;

notify pgrst, 'reload schema';
