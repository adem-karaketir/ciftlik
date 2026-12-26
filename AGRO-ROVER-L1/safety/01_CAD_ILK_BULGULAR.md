# CAD güvenlik bulguları – durum (sürüm 0.3, 25 Aralık 2026)

Yapay zekâ destekli bir ön incelemedir; mühendis denetiminin yerine geçmez. 0.3 değişiklikleri bağımsız olarak yeniden incelenmedi. "Çizildi" denen bir önlem **üretilip denenmeden kapanmış sayılmaz.**

| No | Bulgu | 0.3'te yapılan | Kalan iş |
|---|---|---|---|
| 1 | Tekerlek insana tampondan önce ulaşıyordu | Her tekerleğin dış ucuna 150 mm derin, yerden 130–270 mm yükseklikte tampon; bacağa bağlı, iz ayarıyla birlikte gider. Otonom hız sınırı 0,4 m/s: hesapla durma 80 mm, ezilme payı 105 mm | Basınca enerjiyi **donanımla** kesen emniyet kenarı seçimi, sertlik ve durma deneyi. Tampon yalnız ileri-geri yönü korur; **yandan yaklaşmayı ve yerinde dönüşü korumaz** |
| 2 | Acil durdurma butonları tekerleğin üstündeydi | Dört buton: ön, arka, iki yanın ortası | Güvenlik rölesi ve kablo şeması; yaylı frenle durma deneyi |
| 3 | Kızaklarda pim deliği yoktu | Her kızakta iki M12 pim, 50 mm adımlı delikler, çıkmayı önleyen durdurucu cıvata. Kiriş 60×4, kızak 50×5 S355: en kötü durumda güvenlik 2,4 (elle hesap) | Yorulma ve kaynak denetimi |
| 4 | Modül motorlara değiyordu; koruyucu ve kilit yoktu | Motor boşluğu 25 mm; iki yaylı bakım kilidi pimi | Bakım kilidi algılaması; pim dayanım hesabı |
| 5 | Ön salınım pimi çıkabiliyordu | Flanşlı pim, kopilyalı somun | – |
| 6 | Batarya sabit değildi; sigorta ve şalter yoktu | Cıvatalı kutu ayakları, iki kayış, ana sigorta, dışarıdan erişilen ana şalter, havalandırma tapası | Sigorta değeri ve elektrik şeması; kayış dayanımı |
| 7 | Aks rulmanı ve tekerlek emniyeti yoktu | İki rulman ve emniyetli tekerlek somunu | Rulman ömür hesabı. Kaldırma sapanı plastik gövdeye basıyor; lastik–bacak boşluğu 10 mm (çamur payı az) |
| 8 | Gezen X-Y köprüsü parmak sıkıştırabilir | Yan levhalar yerden 130 mm'ye indi, ön ve arkaya fırça perde | Acil durdurma zincirine bağlama. Alt açık: **lazer takılmaz** |

**Motorlu sürüşten önce şart:** donanımsal emniyet kenarı ve acil durdurma zinciri kurulup denenmeli, yandan ve dönüşte koruma çözülmeli, tasarımı yetkili bir makine mühendisi onaylamalı.

**0.7 (sade araç):** park frenleri küçüldü (46 Nm): %18 yokuşta pay 1,9, bir fren bozukken 1,4; %30'da bir fren bozulursa araç kayar. İlk saha sınırı %10. Emniyet teli incelendi, bitki sırasına değdiği için kullanılmadı; yan koruma açık kaldığından araç yalnız basılı tutulan kumandayla sürülür. X-Y ünitesi ilk araçta olmadığı için 8. bulgu ertelendi.

**0.8 (elektrik şeması):** 1. ve 2. bulgudaki emniyet kenarı ve stop zinciri, 4. bulgudaki bakım kilidi algılaması ve 6. bulgudaki sigorta değerleri çizildi (`documentation/12_ELEKTRIK.md`). Mantık denetimi temiz; **üretilip denenmeden kapanmış sayılmaz.** Yan koruma hâlâ açık.
