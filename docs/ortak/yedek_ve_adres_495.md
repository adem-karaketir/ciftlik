# Sürüm 4.95 – yedekten dönüş tatbikatı ve adres tutarlılığı

23 Aralık 2026 · Claude · Dal: `claude/bold-carson-4lxn71` · **main'de ve canlıda değil.** Veritabanı dosyası yok. Kaynak: [4.89 denetimi](teknik_denetim_489.md) madde 8 ve yedekten dönüş.

## 1. Yedek: bulunan durum
- Canlı Supabase hesabı **ücretsiz planda** (23 Aralık 2026'da salt okunur bakıldı). [Supabase belgesine](https://supabase.com/docs/guides/platform/backups) göre otomatik günlük yedek yalnız ücretli planlarda alınır. **Yani canlı verinin otomatik yedeği yok.**
- Ücretli planda da yedek **fotoğrafları içermez**; yalnız kayıtlarını içerir.

## 2. Tatbikat
`scripts/yedek/tatbikat.sh`, yalnız yerel PostgreSQL ve uydurma veriyle. Yedek alınır, boş veritabanına dönülür, karşılaştırılır.

| Kontrol | Sonuç |
|---|---|
| Satırlar | 82 tablonun hepsi aynı (36'sı dolu, 297 satır) |
| Erişim kuralı, işlev, tetik, tablo, kısıt, dizin | 127, 241, 97, 83, 443, 197 tanım aynı |
| Yetki testi, dönülen veritabanında | 5/5 |

`BOZ=1` ile dönülen veritabanı bilerek bozulunca tatbikat başarısız oluyor (denetim çalışıyor). Dönüşte sıra önemlidir: önce kişiler, sonra uygulama tabloları.

**Kanıtlamadıkları:** canlı yedekten dönüş, büyük veri süresi, fotoğraflar, zamanlanmış görevler, sunucu işlevleri ve hesap ayarları. Prompt'taki "canlı günlük yedekten dönüş" ölçütü (madde 123) hâlâ **açık**.

## 3. Karar bekleyen (işletme sahibi)
Canlı yedek için ücretli plan (Supabase belgesindeki örnekte ayda 25 dolar; günlük yedek, 7 gün saklama) veya ücretsiz planda düzenli elle yedek. 75. ve 76. dosya canlıda çalıştırılmadan önce bir yedek alınmalıdır (prompt Bölüm 33).

## 4. Adres
Uygulama adresi metinlerde elle yazılıydı. Artık uygulamada `src/lib/adres.ts`, sitede `site/src/ayar.ts` içindedir. `site/adres.test.ts` uygulama, site, Android kabuğu ve hata sayfasının aynı adreste kaldığını, Android paket kimliğinin değişmediğini denetler. Hiçbir adres değişmedi. Destek e-postasına dokunulmadı (çalışan kutu yok, karar bekliyor).
