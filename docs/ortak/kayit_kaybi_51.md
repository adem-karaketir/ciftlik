# Sürüm 5.1 – 4.98 incelemesinin düzeltmeleri

> **Güncelleme (24 Aralık 2026):** işletme sahibinin onayıyla 5.1–5.5 birlikte yayınlandı; 81. dosya canlıda çalıştırıldı ve doğrulandı. Aşağıdaki durum satırı yazıldığı güne aittir.

Kaynak: `codex/kayit-498-inceleme` dalındaki `docs/ortak/inceleme_kayit_498.md`. Karşılaştırma tabanı `12e1abc` (Sürüm 5.0).
**Durum:** hazır ve test edildi; canlıda değil. Yayın ve 81. dosya işletme sahibinin onayını bekliyor.

| Bulgu | Yapılan | Yer |
|---|---|---|
| E1 – gün satırı silinip/taşınıp yeniden kurulunca ilaçlı süt unutuluyordu | Yeni günün ilaçlı sütü ölçümlerin altına inemez; gün taşınamaz; giriş yapmış kullanıcı satırı doğrudan silemez. Ön yüz, gün satırı yokken de ölçümlere bakar | `20270218000001_kayit_kaybi_5.sql`, `src/data/yazSut.ts` |
| E2 – iki sekmenin ilk eşzamanlı ödemesi iki kez yazılıyordu | Kayıtlar Web Locks ile sıraya girer (en çok 30 sn); kilit yoksa iz yazıldıktan sonra yeniden bakılır; iz tutulamıyorsa önce sorulur; toplu ödemede üye sırası önemsiz | `src/data/tekSefer.ts`, `src/data/koopPara.ts` |
| E3 – dolu telefonda eski listeye geri yazmak öteki sekmenin kaydını siliyordu | Eski listeye hiçbir durumda geri yazılmaz; çıkarılamayan kayıt yerinde kalır ve söylenir; sunucuya yazılmışsa aynı sayfada yeniden gönderilmez | `src/data/bekleyen.ts` |
| E4 – geç kalan kopyalama "bitti" işaretini eziyordu | İşaret ayrı anahtarda: `agrovia_bitti_<kaydın anahtarı>` | `src/data/bekleyen.ts` |
| Orta | Çıkış işareti dururken kayıtlı oturum açılışta kullanılmaz; başka hesabın verisi ekrana gelmez; kodsuz 401/403 arıza metni "hesap kapandı" sayılmaz | `src/lib/cikis.ts`, `src/data/VeriContext.tsx`, `src/data/kaynak.ts` |

**Testler:** `src/data/kayitKaybi5.test.ts` (5.0 kodunda başarısız olanlar "[hata tekrarı]" diye işaretli), `supabase/tests/kayit_kaybi_5_testleri.sql`, `tests/e2e/kooppara.js` (gerçek tarayıcıda iki sekme).

**Bilinen sınırlar**
- Telefonda işaret için hiç yer yoksa ve sayfa kapanıp açılırsa, sunucuya yazılmış süt kaydı yeniden gönderilir; sunucudaki değerle aynıysa değişiklik yapmaz, farklıysa sorar.
- İki ayrı tarayıcı ya da iki ayrı telefon birbirinin izini göremez; tek ödeme güvencesi aynı tarayıcının sekmeleri içindir.
- Para listelerinde sunucu kesin satır sayısını hiç göndermezse okuma eski kurala döner (değiştirilmedi). 50.000 satırı aşan cari için sunucuda toplam ayrı iştir.

**Yeniden inceleme soruları**
1. E1: gün yeniden kurulduğunda satılabilir süt en çok 6 L mi? `insert … on conflict` dahil başka yol kaldı mı?
2. E2: iki sekmede aynı ödeme tek −500 satırı mı? Kilitli ve kilitsiz.
3. E3: hangi anda eklenirse eklensin B duruyor mu?
4. E4: silinen A için bekleyen sayısı sıfır mı? Çıkış işareti dururken ilk açılışta eski hesap yüklenebiliyor mu?
