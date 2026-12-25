# 03 – Proje engeli: sertifikalı kapalı lazer modülü

**Durum: AÇIK ENGEL.** Bu rover'a takılabilecek, Sınıf 1 kapalı olduğu belgelenmiş, ayrı satılan bir ticari modül **bulunamadı** (25 Aralık 2026, internet araştırması). "Yok" demek değildir; üreticilere yazılı sorulmadan kapanmaz.

| Firma | Bulunan bilgi | Bize uygunluk |
|---|---|---|
| Carbon Robotics LaserWeeder G2 | Modül başına 2 × 240 W diyot lazer; en küçük makine 1769 kg; bir incelemede **Sınıf 4 lazer ürünü** olarak etiketli | Uygun değil: traktör ekipmanı, modül ayrı satılmıyor görünüyor |
| Luxeed, L&A | Bir karşılaştırma sitesi OEM'e lazer sattıklarını yazıyor | Doğrulanmadı, sorulacak |
| WeedBot, Escarda, Futonics | Bu aramada teknik veri bulunamadı | Sorulacak |

**Önemli:** Sınıf 1 niteliği lazere değil, muhafaza ve kilitlerle birlikte **bütüne** aittir. Altı açık bir modül tarlada toprağa tam oturmadığı için "kapalı" sayılması ayrıca zordur; en kritik teknik soru budur.

Lazerin hız sınırı da vardır: 240 W optik güçle, metrekarede 20 ot varsa kuramsal en iyi hız yaklaşık 144–432 m²/saattir (`calculations`, bölüm 8). Yoğun otta mekanik ünite belirgin biçimde hızlıdır.

## Öneri

1. **İlk prototip lazersiz:** kamera + haritalama + aynı yuvaya giren **mekanik çapa ünitesi**. Lazer yuvası (500 × 460 × 380 mm, 40 kg) boş veya enerjisiz modülle denenir.
2. Üreticilere sorulacaklar: ayrı satış var mı; IEC 60825-1 sınıfı ve test raporu; toprak yüzeyinde sızıntı ölçümü; güç, soğutma, ağırlık, haberleşme; kilit devresi; kuru anız yangın testi; Türkiye servisi ve fiyat.
3. Belgeli yanıt gelmeden Faz 6 başlamaz.

## Standartlar (araştırma sonucu)

| Belge | Durum | Not |
|---|---|---|
| ISO 18497-1…4:2024 | 2018 sürümünün yerini aldı | Tasarım ilkeleri, engel algılama, çalışma bölgesi, doğrulama |
| IEC 60825-1 | 2014 (3. baskı) hâlâ geçerli görünüyor | IEC sitesinden doğrulanmadı |
| ISO 13849-1:2023, ISO 12100 | Baskı bilgisi bu araştırmada doğrulanamadı | Satın alınmadan önce ISO kataloğundan bakılmalı |
| AB 2023/1230 Makine Tüzüğü | 20 Ocak 2027'de uygulanır | Türkiye uyumu ayrıca incelenmeli |

Kaynaklar: [antonrobots](https://antonrobots.com/carbon-robotics-laserweeder-g2-review/) · [Carbon Robotics G2](https://carbonrobotics.com/laserweeder-g2) · [agtecher](https://agtecher.com/en/laserweeder/) · [doz araştırması](https://www.frontiersin.org/journals/plant-science/articles/10.3389/fpls.2024.1375164/full) · [ISO 18497-1](https://www.sis.se/en/produkter/standardization/vocabularies/agriculture-vocabularies/iso-18497-12024/) · [AB 2023/1230](https://eur-lex.europa.eu/eli/reg/2023/1230/oj/eng) · [KWS pancar](https://www.kws.com/tr/tr/tarimsal-bilgiler/ekim/seker-pancari/) · [patates](https://www.erzincanpancar.com.tr/Kooperatif/Sayfa/2041)
