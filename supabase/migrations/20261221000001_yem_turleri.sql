-- =====================================================================
-- Agrovia – Sürüm 3.39: Kaba yem türleri ayrıldı (Saman, Silaj, Kuru ot / yonca)
-- Tekrar çalıştırılabilir. Supabase > SQL Editor'de bir kez Run. İsteğe bağlıdır.
--
-- Uygulamada yem türü listesine Saman, Silaj ve Kuru ot / yonca eklendi. Bu dosya, daha önce
-- "Kaba yem" türüyle kaydedilmiş yemleri adına bakarak yeni türe taşır (adında saman geçen → Saman,
-- silaj → Silaj, yonca / kuru ot / fiğ → Kuru ot / yonca). Adı bunlara uymayanlar "Kaba yem"
-- (ekranda "Diğer kaba yem") olarak kalır. Stok, alım, rasyon ve tüketim kayıtları değişmez.
-- Çalıştırılmasa da uygulama çalışır; yemi düzenleyip türünü elle seçmek de aynı sonucu verir.
-- =====================================================================

update public.feeds set grup = 'Saman'
  where grup = 'Kaba yem' and ad ~* 'saman';
update public.feeds set grup = 'Silaj'
  where grup = 'Kaba yem' and ad ~* 'silaj';
update public.feeds set grup = 'Kuru ot / yonca'
  where grup = 'Kaba yem' and (ad ~* 'yonca' or ad ~* 'kuru ?ot' or ad ~* 'fiğ|fig');
