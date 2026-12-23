# Kayıt güvenliği – 4.97 incelemesinin düzeltmeleri (Sürüm 4.98)

- Dal: `claude/bold-carson-4lxn71`. Bu rapor yazılırken **main'de ve canlıda değil**. 79. veritabanı dosyası canlıda çalıştırılmadı.
- İncelenen rapor: [inceleme_kayit_497.md](inceleme_kayit_497.md) (dal `codex/kayit-497-inceleme`, `4d318ab`).
- "Önce" sonuçları 4.97 kodunda (`3297ca6`) alındı.

## 1. Sonuç

Dört yayın engeli de (Y1–Y4) **doğru çıktı**; yeniden üretildi ve kapatıldı. Orta önemdeki bulgular da işlendi.

Yeni testler hem 4.97 kodunda hem yeni kodda çalıştırıldı:

| Test | 4.97 kodunda | Yeni kodda |
|---|---|---|
| `src/data/kayitKaybi4.test.ts` + `src/lib/cikis.test.ts` (34 test) | **23 başarısız**, 11 başarılı | 34 başarılı |
| `supabase/tests/kayit_kaybi_4_testleri.sql` (7 test) | başarısız | 7 başarılı |
| `tests/e2e/ortaktelefon.js`, iki sekme testi | başarısız ("kopya geri yazıldı") | başarılı |

Başarısız 23 testten 20'si bildirilen hataların tekrarıdır (adında `[hata tekrarı]`). Kalan üçü yeni davranışı dener. SQL dosyası 4.97'de yeni işlevin imzası olmadığı için ilk adımda durur; sessiz azalmanın asıl kanıtı birim testleridir.

| Bulgu | Düzeltme öncesi | Şimdi |
|---|---|---|
| Y1 ölçülmüş ilaçlı süt | A 4 L ilaçlı + B 6 L → A 2 + B 8: ilaçlı 4 → 2 sormadan yazıldı. A silinince de aynı | Gün, sağım ve iki miktarla sorulur. Onaysız kayıtta ilaçlı süt eski miktarında kalır |
| Y2 günlük form | 4 → 1 L sormadan yazıldı | Aynı soru. Ölçümlerdeki ilaçlının altına onayla da inilemez |
| Y3 ödemenin izi | İz önce silinip sonra yazılıyordu; o anda ya da depo doluyken ikinci ödeme gitti | İz tek adımda üzerine yazılır; yazılamazsa "sonucu bilinmiyor" izi kalır ve sorulur |
| Y4 eski sekmenin kaydı | Son denetim ile silme arasında eklenen kayıt kayboldu | Eski liste hiç silinmez; işi biten kayıt ayrıca işaretlenir |

## 2. Nasıl düzeltildi

**Y1 ve Y2.** Kural tek yerdedir: günün ilaçlı sütü, nedeni ne olursa olsun (elle ayırma, ölçüm, silme), sormadan azalmaz. Form, internetsiz ekran, sonradan gönderme ve deneme modu aynı soruyu sorar. Onay gördüğünüz iki miktara bağlıdır; kayıtlı miktar arada değişirse yeniden sorulur. "Ayrı tanka koydum" onayı bu onayın yerine geçmez.

Kural veritabanında da vardır. `milk_days` üzerindeki tetikleyici doğrudan güncellemeyi de kapsar; açık kalmış eski sayfa bu yüzden ilaçlı sütü azaltamaz. Kaydın geri kalanı yazılır. Eski miktar yeni toplama sığmıyorsa kayıt açık bir hatayla reddedilir.

**Y3.** "Bitti" bilgisi aynı satırın üzerine yazılır. Kopma yaşanmadan yazılan ödeme için de 10 dakikalık iz bırakılır; aynı içerik başka sekmede kaydedilirse sorulur. İzde ad ve tutar yoktur, yalnız geri çevrilemeyen bir özet durur. Bilerek girilen ikinci ödeme onayla yazılır.

**Y4.** Canlıdaki eski liste yalnız okunur. Gönderilen ya da silinen kaydın satırına küçük bir "bitti" işareti konur, böylece eski listeden geri gelmez. Test, eski sekmenin yazmasını depoya dokunulan her adımda dener.

## 3. Orta ve düşük önemdekiler

| Bulgu | Karar |
|---|---|
| Sayfalı okumada kesin sayının kaybolması ya da değişmesi | Düzeltildi. İlk sayı saklanır, değişirse baştan okunur. Kayıt değiştiren okumalarda sayı gelmezse kayıt yapılmaz. Süt günü, teslim, cari, gelir-gider, fiyat ve stok listeleri de kesin sayı ister |
| Oturum silinemediği hâlde çıkış işaretinin kalkması | Düzeltildi. Oturum doğrudan silinir; silinemiyorsa işaret durur ve eski oturum açılmaz |
| Başka sekmede çıkıştan sonra kopyanın geri yazılması; geç gelen hatanın yeni kişinin kopyasını silmesi | Düzeltildi. Sayaç kopyayla aynı yerde ve aynı işlem içinde karşılaştırılır; hata yalnız o kişinin kopyasını siler |
| Genel 404'ün "hesap kapandı" sayılması | Düzeltildi. Kimlik hizmetinin kendi hata kodu aranır |
| 50.000'den çok cari hareket | **Kod değişmedi.** Uygulama eksik okuduğunu söyler, sessiz kalmaz. Kalıcı çözüm bakiyeyi sunucuda toplamaktır; ayrı iş olarak plana yazıldı. Bugün bu sayıya yakın işletme yok |
| 4.96 raporundaki "her gönderimde" sözü | Düzeltildi. Test, main ve `gelistirme/*` dallarında ve çekme isteklerinde çalışır |

## 4. Farklı yaptığım yer ve kalan sınırlar

1. **Kalıcı taslak numarası yerine içerik özeti kullandım.** İki sekme formu ayrı ayrı açtığında taslak numaraları da ayrı olur; numara bu çift ödemeyi yakalamaz, özet yakalar. İki ayrı telefonda bilgisi ulaşmış iki kayıt ise iki gerçek ödeme olabilir; bu durum engellenmez.
2. **Uyuyan eski sekme.** Eski liste silinmediği için, günlerce açık kalmış eski sürüm bir sekme listedeki kaydı bir kez daha gönderebilir. Kayıt kaybolmaz; ancak arada yapılan bir düzeltmenin üzerine eski değer yazılabilir. İlaçlı süt yine azalmaz. Listeyi silmek kayıp riskini geri getirdiği için bu sınırı seçtim. Sekme yenilenince biter.
3. **79. dosya çalıştırılmadan** yeni önyüz yine sorar, fakat veritabanı kuralı yoktur. Dosya yayınla birlikte çalıştırılmalıdır.
4. Üretim veritabanında ilaçlı sütü elle azaltacak düzeltme SQL'i onay ayarını açıkça vermelidir; yöntemi 79. dosyanın başında yazar.

## 5. Veritabanı

79. dosya: `20270216000001_kayit_kaybi_4.sql`. 78'den sonra çalışır, yoksa durur. Tekrar çalıştırılabilir; var olan satırları değiştirmez. `gun_sut_kaydet_onayli` eklenir, `inek_sut_kaydet_onayli` artık onaylanan miktarı da alır.

## 6. Denetimler

- Tür denetimi, eslint ve döngüsel bağımlılık temiz; 106 dosyada 2.619 birim testi geçti.
- Veritabanı: 79 dosya ikişer kez kuruldu, 36 SQL test dosyası, eşzamanlılık testleri ve yedekten dönüş tatbikatı PostgreSQL 17.12 ve 16'da geçti.
- Tarayıcı: 86 test dosyası çalıştırıldı (`csp` ve `site` hariç; kapsam dışı). İlk turda üç dosyada dört test başarısız oldu. Nedeni testlerdi: ikisi telefonda bilerek bırakılan "bitti" işaretini kalmış kayıt sayıyordu, ikisinde sahte sunucu satır sayısını bildirmiyordu. Testler düzeltildi, bu dosyalar yeniden çalıştırıldı ve geçti.
- Ödeme paketi `kooppara` son turda temiz: 16 / 16.

Gerçek telefonda, gerçek Supabase hizmetinde ve canlı veride **denenmedi**.

## 7. ChatGPT'ye yeniden inceleme soruları

1. Y1–Y4 senaryolarını yeniden kurun; kapanmayan yol var mı?
2. Tetikleyiciyi aşarak ilaçlı sütü azaltan bir yol var mı?
3. Bölüm 4'teki 1. ve 2. karara katılıyor musunuz? Katılmıyorsanız karşı örnek verin.
4. Eski listeyi silmemek başka bir ekranda sayım ya da görünüm hatası doğuruyor mu?
5. 79. dosyada yetki, sürüm denetimi ve ikinci kez çalıştırma güvenli mi?
