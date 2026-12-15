# Agrovia tanıtım videosu – "Defterden Cebe"

Durum: taslak (8 Aralık 2026). Kurucu Şenol'un ağzından, birinci tekil kişiyle ve
"Agrovia'yı kurdum" diye geçmiş zamanla anlatılır. Yeni bir sohbette video
eklentisiyle (ManyMotions) bu dosyadan üretim yapılabilir.

## Temel bilgiler
- Anlatıcı: Şenol, Agrovia'nın kurucusu. 25 yıldır çiftçi, Nevşehir'de 30 hayvanlık aile işletmesi.
- Süre: ~55 sn (16:9). Kısa sürüm: 20–30 sn (9:16, sosyal medya).
- Müzik: telifsiz bağlama/kaval, sakin. Türkçe altyazı her sahnede.
- Kullanım: sitede ana sayfa döngüsü (sessiz, kısa kesit) + Hakkımızda sayfası (tam sürüm).
- Kural (prompt Bölüm 42): yapay zekâ ile üretilmiş sahne gerçekmiş gibi sunulmaz.
  Yapay zekâ ile canlandırılan sahne varsa son ekranda küçük not:
  "Bazı sahneler yapay zekâ ile canlandırılmıştır."
- Uydurma rakam yok ("binlerce çiftçi" gibi ifadeler kullanılmaz).

## Sahneler

### 1. Şafak – Kapadokya (0–7 sn)
Görüntü: Peribacaları arkasında gün doğuyor, ahırın ışığı yanık, Şenol kapıyı açıyor.
Ses (Şenol): "Yirmi beş yıldır her sabah bu saatte buradayım. Nevşehir'de, otuz hayvanla."

### 2. Ahır (7–15 sn)
Görüntü: Dirgenle saman, ineklerin başını okşama, süt kovası.
Ses: "Hayvanı tanırım, toprağı bilirim. Ama hesap başka iş."

### 3. Sorun (15–25 sn)
Görüntü: Mutfak masasında yıpranmış defter, kooperatif fişleri, kalem; yüzünde dalgın ifade.
Ses: "Otuz hayvanın hangisi ne zaman tohumlandı? Defter kayboldu mu, bir yıl gider."
Ekran yazısı: "Kızgınlık kaçtı = 21 gün kayıp"

### 4. Dönüm noktası (25–33 sn)
Görüntü: Akşam, masada defterin yanına telefon konuyor.
Ses: "Ben de dedim ki, bu defter cebime sığmalı. Agrovia'yı bu yüzden kurdum."

### 5. Agrovia telefonda (33–47 sn)
Görüntü: Ahırda telefona süt miktarı giriliyor; "tohumlama hatırlatması" bildirimi; kooperatif bakiyesi ekranı.
Ses: "Sütü, tohumlamayı, yemi, kooperatif hesabını… hepsi tek yerde. Unutursam o hatırlatıyor."
Ekran yazısı: "Süt • Üreme • Yem • Kooperatif — tek yerde"

### 6. Kapanış (47–55 sn)
Görüntü: Gün batımı, Şenol hayvanların arasında kameraya bakıyor.
Ses: "Toprağı da hayvanı da biz biliriz. Hesabını artık Agrovia tutuyor."
Son ekran: Agrovia logosu
- "Çiftliğinizin defteri artık cebinizde"
- "Nevşehir'de bir çiftçinin ihtiyacından doğdu."
- agrovia.com.tr • 60 gün ücretsiz

## Kısa sürüm (9:16, ~25 sn)
Sahne 1 (kısaltılmış) → 3 → 5 → 6. Ses: "Yirmi beş yıldır çiftçiyim. Defter kayboldu mu, bir yıl gider.
Agrovia'yı bu yüzden kurdum. Hesabını artık Agrovia tutuyor."

## Üretim notu
- En iyisi: Şenol'un gerçek görüntüsü (telefonla bile çekilebilir: şafak, ahır, telefon kullanımı)
  ve kendi sesi; yapay zekâ yalnız geçiş/manzara sahnelerinde.
- Uygulama ekranları gerçek uygulamadan (deneme modu) kaydedilir, uydurma ekran kullanılmaz.

## Üretilen sürümler
- 8 Aralık 2026 – ücretsiz sürüm (yapay zekâ ve kredi yok): `docs/video/cikti/agrovia_tanitim_16x9.mp4`
  (55 sn) ve `agrovia_tanitim_kisa_9x16.mp4` (30 sn). Sessiz; Şenol'un sözleri ekran yazısı.
  15 Aralık 2026'da işletme sahibinin isteğiyle depodan silindi; git geçmişinde durur
  (geri almak için: `git checkout b19b007 -- docs/video/cikti/`).
  Görseller `public/foto` (Pexels, temsilî; son ekranda belirtilir), uygulama ekranı yok.
  Yeniden üretmek için: `python3 scripts/video/tanitim_uret.py` (kısa sürüm: `--kisa`).
- ManyMotions sürümü ücretli olduğu için üretilmedi (5 sahne ~4.725 kredi).
- Sıradaki: Şenol'un gerçek fotoğrafı/görüntüsü ve sesi eklenecek.
