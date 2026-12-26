# 04 – X-Y ünitesi (0.2)

Sahibin fikri: 3D yazıcı gibi X ve Y'de gezen kafa; kamera otu bulur, kafa otun üstüne gider. Boş modül kutusunun yerine çizildi (`cad/xy_unite.py`).

| Özellik | Değer |
|---|---|
| Kafanın gezdiği alan | 370 × 240 mm (köprü sabit rover'da ileri-geri, kafa sağa-sola) |
| Aletin düşey hareketi | 77 mm; ucu çalışırken yerden 95 mm, yukarıda 172 mm |
| En alçak sabit parça | X motoru, yerden 259 mm; bitki boyu bunun altında olmalı |
| CAD ağırlığı | 6,5 kg (kablo ve cıvata hariç; hesapta 40 kg pay duruyor) |
| Tahrik | 3 küçük adım motoru, kayış, ray; Z ekseni ayrı |
| Kamera | Ünitenin önünde, aşağı bakar; LED aydınlatmalı |
| 0.12 notu | Lazerli araçta bu ünite kullanılmaz: seçilen modül kendi nişan alıyor (belge 03) |
| İlk alet | LED işaret ışığı (**lazer değil**) |
| Alet yuvası | Ø40, ortak; sonra küçük döner çapa |

**Çalışma:** rover durur → kamera görür → otlar sıralanır → kafa gider, işaretler → 200–240 mm ilerlenir. Kararsız kalınan bitkiye dokunulmaz.

**Hız tahmini** (kafa 0,5 m/s, 5 m/s²; duruş ve ilerleme 1,5 s; ölçülmedi):

| Alet | 5 ot/m² | 20 ot/m² |
|---|---|---|
| İşaret ışığı, 0,3 s | ~ 175 m²/sa | ~ 115 m²/sa |
| Döner çapa, iniş-kalkışla 1,1 s | ~ 145 m²/sa | ~ 75 m²/sa |

**Denetlenen:** kafanın 9 konumu × alet aşağıda/yukarıda = 18 durum, iz 900 ve 1400, ünite kalkık, dingil ±6°: iç içe geçen parça yok (salınım stoperi hariç). Kalkarken motorlarla boşluk 25 mm.

**Açık:** kayış gerdirme, kablo zinciri, toz körüğü, sınır anahtarları ve cıvatalar çizilmedi; köprü titreşimi hesaplanmadı. Gezen köprü parmak sıkıştırabilir: acil durdurma bunu da kesmeli, elle erişimde durmalı. Döner çapa takılırsa ayrı koruyucu gerekir. 0.3'te yan levhalar yerden 130 mm'ye indirildi, ön ve arkaya bitkilerin geçebileceği fırça perde eklendi. Üniteye lazer takılamaz: altı açıktır.
