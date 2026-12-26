# 09 – Detay tasarım (0.6)

Hesapların tamamı: `calculations/detay_hesap_sonuc.md`. Resimler: `drawings/AGRO_ROVER_L1_teknik_resimler.pdf` (9 sayfa). Bacağın bütün parçaları: `cad/step/bacak_detay.step`.

## Bacağın içi

| Konu | Çözüm |
|---|---|
| Çevrim | 08B-1 zincir, 15/30 diş, 70 bakla. 14/28'de cıvata başıyla zincir arasında 0,35 mm kaldığı için büyütüldü |
| Açılma | Dış yüz tek kapak: 10 × M5 ve 2 konum pimi. Tekeri söküp kapağı alınca zincir ortaya çıkar |
| Zincir gergisi | Motor plakası dört yarıkta ±5 mm kayar; dış destek yatağı da kayar. Kapak açılmadan ayarlanır |
| Motorun korunması | Motor dişlisinin ucunda ikinci rulman (6002). Olmasa 3.750 N'luk zincir kuvveti motorun yatağına binerdi |
| Aks | Zincir kutusu içinde Ø32 omuz; dişli, burç, dış rulman ve göbek teker somunuyla bu omuza sıkışır. Dış rulman sabit, iç rulman serbest |
| Tork aktarımı | Büyük dişlide karşılıklı **iki** kama; tek kamanın payı 1,1 çıktı |
| Kızak bağlantısı | Kızak iç levhadan girip dış levhaya dayanır, iki yandan kaynak |
| Toz | Kapaklı rulman + çelik kapak halkası + göbek arasında dar boşluk. Fren için ayrıca kapak körüğü gerekir |

Montaj sırası: motor dişlisini motora bağla → motoru plakasıyla gövdeye tak → iç rulmanı aksa çak, aksı içeri sok → büyük dişli ve kamalar → zincir → kapak → dış rulman, halka → göbek, teker, somun → gergi → fren.

## Çapa ünitesi

Lazer ve X-Y ünitesiyle **aynı plakaya** takılır (6 cıvata). İki sıra, 45 cm sıra arası için 5 ayak; ayaklar kelepçeyle kaydırılıp başka sıra arasına ayarlanır. Kirişler ön ve arka tekerlerin arasından geçer. Kaldırılınca bıçaklar yerden 125 mm yukarıdadır. Seçenek: `python cad/agro_rover_l1.py --capa`.

- Hız 0,4 m/s'de yaklaşık **970 m²/saat** (saatte 1 dekar).
- Sıra arasının üçte ikisini işler; bitkinin iki yanında 7,5 cm bırakır.
- Çapa çekişi 750 N **varsayımdır**; ilk tarla denemesinde ölçülecek ilk şey budur.

## Fren kararı: dört fren kalıyor

> 0.7: dört fren kaldı, bir boy küçüldü (46 Nm). Aşağıdaki sayılar 0.6'nın 80 Nm freni ve 309 kg içindir; güncel paylar belge 11'de.

| | 4 fren | 2 fren |
|---|---|---|
| %18 yokuşta pay | 2,98 | 1,49 |
| Biri bozulursa, %18 | 2,23 | 0,75 → **araç kayar** |
| Açık tutma gücü | 200 W | 100 W |
| Tahmini fren parası | 83–158 bin TL | 42–79 bin TL |

İnsan yanında çalışan 309 kg'lık araçta tek arızayla kayma kabul edilemez. Tasarrufun yolu fren sayısı değil: (1) tutma akımını düşürmek (200 → 50 W; süre 6,1 → 7,9 saat; üretici onayı gerekir), (2) eşdeğer fren teklifi almak. İlanlarda 24 V 80 Nm sınıfı frenler 60–180 $ görünüyor. Ancak **belgesi ve tork testi olmayan fren takılmaz**.

## Bulunan ve düzeltilen hatalar

1. Saha kapasitesi 0,5 m/s ile hesaplanmıştı; güvenlik sınırı 0,4 m/s. Sayılar düştü.
2. Önceki bacakta zincir, dişli ve gergi yeri yoktu; ölçü değişti (motor ekseni 468 → 470 mm).
3. Mekanik alet gücü 150 W sanılıyordu; beş ayaklı çapada yaklaşık 440 W. Süre 5,0 değil **3,7 saat**.

## Denetim

11 konumda çakışma denetimi: iz 900, 1200, 1400; kalkık; ±6° salınım; X-Y, çapa ve kapalı modül. Yalnız bilinen temaslar var (lastik stoper; ray-araba model farkı). Zincir ile diş arasındaki küçük kesişim çizim sadeleştirmesidir.

**Yapılmadı:** yorulma, cıvata-kaynak modeli, titreşim, elektrik şeması, gerçek deney, bağımsız mühendis kontrolü.
