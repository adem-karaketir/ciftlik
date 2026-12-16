-- Agrovia 60. veritabanı dosyası (Sürüm 4.42) – Beta dönemi.
-- İşletme sahibinin kararı (16 Aralık 2026): uygulama beta olarak çıkar; beta açıkken herkes ücretsiz, süre ve hayvan sınırı yok;
-- beta kapanınca deneme paketindeki her işletmeye o günden 60 gün ücretsiz deneme verilir, sonra paket seçilir. Veriler silinmez.
-- * platform_ayarlari'na 'beta' anahtarı ('acik' = beta açık). Bu dosya ilk çalıştırıldığında beta AÇIK başlar;
--   tekrar çalıştırmak platform yöneticisinin seçimini değiştirmez.
-- * abonelik_etkin: beta açıkken deneme paketindeki işletme (süresi geçmiş olsa da) 'beta' durumundadır ve yazabilir.
--   Ücretli (aktif) ve kurucu işletmeler eskisi gibi. Deneme paketinde hayvan/kullanıcı sınırı zaten yok.
-- * abonelik_bilgisi ve destek_bilgisi (herkese açık) 'beta' bilgisini de verir (giriş ekranı ve site "Beta" yazar).
-- * platform_beta_ayarla(acik): yalnız platform yöneticisi. Kapatınca deneme paketindeki işletmelerin bitişi bugünden 60 gün yapılır
--   (bitişi daha ileride olan kısaltılmaz) ve abonelik geçmişine yazılır.
-- Tekrar çalıştırılabilir. 59. dosyadan sonra. Uygulama bu dosya çalıştırılmadan da çalışır (beta yazısı ve düğmesi görünmez).

alter table public.platform_ayarlari drop constraint if exists platform_ayarlari_anahtar_check;
alter table public.platform_ayarlari add constraint platform_ayarlari_anahtar_check check (anahtar in ('whatsapp_destek', 'destek_saatleri', 'beta'));
insert into public.platform_ayarlari (anahtar, deger) values ('beta', 'acik') on conflict (anahtar) do nothing;

create or replace function public.beta_acik() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.platform_ayarlari where anahtar = 'beta' and deger = 'acik')
$$;
revoke all on function public.beta_acik() from public;
grant execute on function public.beta_acik() to anon, authenticated;

create or replace function public.abonelik_etkin(p_farm uuid, out durum text, out yazma boolean)
language plpgsql stable security definer set search_path = public as $$
declare s public.subscriptions;
begin
  select * into s from public.subscriptions where farm_id = p_farm;
  if not found or s.plan_kod = 'kurucu' then durum := 'aktif'; yazma := true; return; end if;
  if s.plan_kod = 'deneme' and public.beta_acik() then durum := 'beta'; yazma := true; return; end if;
  if s.durum = 'deneme' then
    if s.bitis is null or s.bitis > now() then durum := 'deneme'; else durum := 'sona_erdi'; end if;
  elsif s.bitis is null or s.bitis > now() then durum := 'aktif';           -- iptal edilen abonelik, ödenmiş dönem bitene kadar sürer
  elsif s.durum = 'aktif' and s.bitis + interval '7 days' > now() then durum := 'gecikmede';
  else durum := 'sona_erdi';
  end if;
  yazma := durum <> 'sona_erdi';
end $$;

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
    'hayvan', v_hayvan, 'kullanici', v_kul, 'platform_yonetici', public.platform_yonetici_mi(), 'beta', public.beta_acik());
end $$;

create or replace function public.destek_bilgisi() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'whatsapp', (select deger from public.platform_ayarlari where anahtar = 'whatsapp_destek'),
    'saatler', (select deger from public.platform_ayarlari where anahtar = 'destek_saatleri'),
    'beta', public.beta_acik())
$$;
revoke all on function public.destek_bilgisi() from public;
grant execute on function public.destek_bilgisi() to anon, authenticated;

create or replace function public.platform_beta_ayarla(p_acik boolean) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_once boolean := public.beta_acik(); v_n int := 0;
begin
  if not public.platform_yonetici_mi() then raise exception 'Bu işlem yalnız platform yöneticisine açık.' using errcode = '42501'; end if;
  insert into public.platform_ayarlari (anahtar, deger) values ('beta', case when p_acik then 'acik' else 'kapali' end)
  on conflict (anahtar) do update set deger = excluded.deger, guncelleme = now();
  if v_once and not p_acik then
    insert into public.subscription_events (farm_id, islem, plan_kod, durum, bitis)
    select s.farm_id, 'Beta bitti: 60 gün ücretsiz deneme', 'deneme', 'deneme', now() + interval '60 days'
    from public.subscriptions s where s.plan_kod = 'deneme' and (s.bitis is null or s.bitis < now() + interval '60 days');
    update public.subscriptions s set durum = 'deneme', bitis = now() + interval '60 days', updated_at = now(), updated_by = auth.uid()
    where s.plan_kod = 'deneme' and (s.bitis is null or s.bitis < now() + interval '60 days');
    get diagnostics v_n = row_count;
  elsif p_acik and not v_once then
    insert into public.subscription_events (farm_id, islem, plan_kod, durum)
    select s.farm_id, 'Beta açıldı: ücretsiz', 'deneme', 'deneme' from public.subscriptions s where s.plan_kod = 'deneme';
  end if;
  return jsonb_build_object('beta', public.beta_acik(), 'deneme_verilen', v_n);
end $$;
revoke all on function public.platform_beta_ayarla(boolean) from public, anon;
grant execute on function public.platform_beta_ayarla(boolean) to authenticated;

notify pgrst, 'reload schema';
