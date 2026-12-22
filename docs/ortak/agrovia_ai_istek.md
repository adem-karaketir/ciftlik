# Agrovia AI – Akıllı Çiftlik Asistanı (işletme sahibinin isteği, 22 Aralık 2026)

**Durum: sırada bekliyor.** İlk adım yalnız etki analizi, teknik mimari ve Faz 1 planıdır; plan işletme sahibince onaylanmadan kod yazılmaz.

## 1. Görev
Büyükbaş çiftlik ve kooperatif platformuna modüler, güvenli, Türkçe konuşabilen ve işletme verilerini analiz edebilen bir yapay zekâ asistanı.
- Önce AGENTS.md, CLAUDE.md, iş panosu ve ana geliştirme prompt'unun güncel sürümü tamamen incelenir.
- Mevcut modüller, hesaplama çekirdeği, Supabase şeması, kullanıcı rolleri, RLS politikaları, abonelik sistemi ve Android altyapısı analiz edilir.
- Geliştirmeden önce kapsamlı etki analizi ve uygulama planı hazırlanır, işletme sahibinin onayı alınır.

## 2. Temel mimari
- Mevcut React, TypeScript ve Supabase altyapısı korunur.
- Yapay zekâ sağlayıcısından bağımsız bir API adaptör katmanı.
- İlk pilot: Groq üzerindeki uygun Qwen ve GPT-OSS modelleri Türkçe başarı, hız, maliyet ve fonksiyon çağırma bakımından karşılaştırılır.
- Gemini, Cloudflare ve Ollama gibi alternatiflere geçiş mümkün olur.
- API anahtarları istemcide bulunmaz; bütün istekler kimliği doğrulanmış Supabase Edge Function üzerinden yürür.
- Gizli anahtar işletme sahibinden istenmez; ilgili yönetim panelinde kendisinin tanımlaması için adımlar yazılır.

## 3. Faz 1 – Temel sohbet (önce yalnız bu)
- "Agrovia AI" menüsü ve sohbet ekranı; premium, sade, mevcut temalarla uyumlu mobil arayüz.
- Türkçe soru-cevap, önerilen sorular, Agrovia bilgi bankası ve kullanım rehberleri.
- Yüklenme durumu, iptal, hata ve yeniden deneme.
- Kullanıcı ve işletme bazlı kullanım kotası; yönetici tarafından açılıp kapatılabilir.
- Müşteriye ait kişisel veya işletme verisi ilk fazda dış AI servisine gönderilmez.
- İnternet yokken açık durum mesajı; AI servisi kapalıyken ana uygulama çalışmaya devam eder.

## 4. Faz 2 – İşletme verisi analizi (Faz 1 onaylandıktan sonra)
- Hayvan, süt, üreme, yem, finans, sağlık ve görev modüllerine salt okunur, sunucuda yetki kontrolü yapılan izinli fonksiyonlar.
- Mevcut hesaplama fonksiyonları yeniden yazılmaz. Serbest SQL veya doğrudan veritabanı erişimi verilmez.
- Cevapta gerçek veri, ölçüm tarihi, hesaplama kapsamı ve gerektiğinde ilgili ekranın bağlantısı bulunur. Veri yoksa sayı uydurulmaz, eksik belirtilir.

## 5. Sonraki fazlar (her biri ayrı onayla)
- Faz 3: Kooperatif AI ve toplama analizleri.
- Faz 4: Akıllı günlük raporlar, anomali tespiti ve tahminler.
- Faz 5: Sesli asistan, belge ve görsel işleme.
- Faz 6: Kullanıcı onayına bağlı kayıt hazırlama.
- Faz 7: Gerçek işletmelerde pilot kullanım ve ticari ölçeklendirme.

## 6. Güvenlik
- Başka işletmenin verisini sorgulamak hiçbir koşulda mümkün olmaz; kimlik, işletme üyeliği ve rol sunucuda doğrulanır; istemcinin gönderdiği işletme kimliğine doğrudan güvenilmez.
- İlk sürümlerde yazma, silme ve değiştirme yetkisi yoktur.
- Prompt injection, kota aşımı, yetki yükseltme ve veri sızıntısı testleri hazırlanır.
- Hassas bilgi sağlayıcıya gönderilmez. Tedavi teşhisi ve ilaç reçetesi oluşturulmaz.
- KVKK, veri işleme koşulları ve dış servise aktarım için işletme sahibinin onayı alınır.

## 7. Test ve teslimat
- Ayrı geliştirme dalı; iş panosu düzenli güncellenir.
- Her fazda `npm run denetim`, ilgili E2E ve SQL testleri; AI API için taklit servisle tekrarlanabilir testler; mevcut modüllerde regresyon kontrolü.
- Test senaryoları, değişiklik listesi ve bilinen sınırlamalar raporlanır. ChatGPT'den bağımsız inceleme istenir.
- İşletme sahibinin onayı olmadan main'e gönderilmez ve yayınlanmaz.
