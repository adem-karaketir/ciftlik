-- Agrovia 83. veritabanı dosyası (platform dönüşümü, 1. aşama) – merkezi hesap özeti. HENÜZ ÇALIŞTIRILMAZ: docs/ortak/platform_1_asama.md
-- hesabim(): giriş yapmış kişinin BÜTÜN üyeliklerini (çiftlik ve kooperatif) tek listede verir. Yalnız okur; hiçbir tabloyu değiştirmez.
--   • Kimliği oturumdan alır, dışarıdan kişi numarası kabul etmez. Yetki VERMEZ: her tablo ve işlev kendi denetimini sürdürür.
--   • Listelenen açık üyelik, bugünkü uye_mi / rol_var_mi / kooperatif_yetkili_mi / kooperatif_yonetici_mi ile birebir aynıdır (test: hesabim_testleri.sql).
--   • kooperatif_bilgisi() aksine kooperatif_yetkilileri.user_id alanını yazmaz ve birden çok kooperatifi de verir.
-- Var olan tablo ve işlevler değişmez, veri yazılmaz, eski ön yüz etkilenmez. Tekrar çalıştırılabilir. Geri alma: drop function public.hesabim();

do $$ begin
  if to_regprocedure('public._sifre_tamam()') is null or to_regprocedure('public._onayli_eposta()') is null then
    raise exception 'Önce güvenlik (20270118000001_guvenlik_2.sql) ve kooperatif dosyaları çalıştırılmalı.';
  end if;
end $$;

create or replace function public.hesabim() returns jsonb
language sql stable security definer set search_path = public, pg_temp as $$
  with acik as (
    select 'ciftlik' tur, f.id, f.ad, m.rol::text rol, m.rol = 'sahip' ana, null::uuid calisan_id, m.created_at zaman
      from public.farm_members m join public.farms f on f.id = m.farm_id
      where public._sifre_tamam() and m.user_id = auth.uid() and m.aktif
    union all
    select 'kooperatif', k.id, k.ad, y.rol, y.ana, y.id, y.olusturma
      from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
      where public._sifre_tamam() and k.aktif and y.aktif and y.eposta = public._onayli_eposta()),
  -- Kapatılmış kooperatif çalışanına, başka açık üyeliği YOKSA, yalnız kooperatifin adı söylenir (kooperatif_bilgisi ile aynı kural)
  kapali as (
    select k.ad from public.kooperatif_yetkilileri y join public.kooperatifler k on k.id = y.kooperatif_id
      where public._sifre_tamam() and k.aktif and not y.aktif and y.eposta = public._onayli_eposta() and not exists (select 1 from acik)
      order by (y.rol = 'yonetici') desc, y.olusturma limit 1)
  select case when auth.uid() is null then null else jsonb_build_object(
    'surum', 1,
    -- Şifresini işletme yöneticisinin verdiği hesap mı (kullanıcı adıyla açılmış)
    'yonetilen', coalesce((select a.email like '%@personel.agrovia.invalid' from auth.users a where a.id = auth.uid()), false),
    'sifre_tamam', public._sifre_tamam(),
    -- ana: çiftlikte işletme sahibi, kooperatifte ana yönetici. Tanınmayan tür veya rol hiçbir ürün almaz.
    'uyelikler', coalesce((select jsonb_agg(jsonb_build_object('tur', tur, 'id', id, 'ad', ad, 'rol', rol, 'ana', ana, 'durum', 'acik', 'calisan_id', calisan_id,
        'urunler', case when tur = 'ciftlik' and rol in ('sahip', 'yonetici', 'personel') then '["farm"]'::jsonb when tur = 'kooperatif' and rol = 'yonetici' then '["coop", "milk"]' when tur = 'kooperatif' and rol = 'personel' then '["milk"]' else '[]' end) order by tur, zaman, id) from acik), '[]'::jsonb)
      || coalesce((select jsonb_agg(jsonb_build_object('tur', 'kooperatif', 'ad', ad, 'durum', 'kapali', 'urunler', '[]'::jsonb)) from kapali), '[]'::jsonb)) end
$$;
revoke all on function public.hesabim() from public, anon;
grant execute on function public.hesabim() to authenticated;
comment on function public.hesabim() is 'Merkezi hesap özeti: kişinin bütün üyelikleri ve ürünleri. Yalnız okur; yetki vermez.';

select 'hesabim' as islev, provolatile = 's' as yalniz_okur, not has_function_privilege('anon', oid, 'execute') as girissiz_kapali from pg_proc where oid = 'public.hesabim()'::regprocedure;
