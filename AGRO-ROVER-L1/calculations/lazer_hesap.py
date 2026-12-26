"""Lazerli arac on hesabi (0.12) -> lazer_hesap_sonuc.md. Lazer tasarimi degildir; satin alinan kapali modulun arac uzerindeki etkisi."""
import json,pathlib,sys
K=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(K.parent/'cad'))
from parametreler import *
oz=json.loads((K.parent/'cad/ozet_iz900_lazer.json').read_text()); M=oz['kutle_kg']+10; W=M*9.81; r=TEK_CAP/2000; eta=.68; v=OTONOM_HIZ
MOD_W,SOG_W,OPT,EN=48*19,300,235,.3556     # brosur: 48 V 19 A, 235 W, 14 inc. Sogutucunun 300 W'i VARSAYIM
o=['# Lazerli araç: ön hesap (0.13)','','> `calculations/lazer_hesap.py` üretir. Modül verisi L&A broşüründendir; soğutucu gücü (300 W) ve ot başına enerji varsayımdır.','','## Ağırlık','',
f'- Araç, lazer modülü, iki batarya ve soğutucuyla yaklaşık **{M:.0f} kg** (çizilen {oz["kutle_kg"]:.0f} + çizilmeyen 10).',f'- Tekerlek başına ortalama yük {W/4:.0f} N. Ağırlık merkezi yerden {oz["agirlik_merkezi"][2]} mm.']
g=lambda e,rr:W*(e+rr)*r/4
o+=[f'- %20 yokuş, işlenmiş tarla: tekerlek başına {g(.2,.15):.0f} Nm gerekir, motor sürekli {MOTOR_NM*ZINCIR*.95:.0f} Nm verir.',f'- Park freni: %18 yokuşta {g(.18,0):.0f} Nm gerekir, fren {FREN_NM} Nm ({FREN_NM/g(.18,0):.1f} kat); bir fren arızalıysa {FREN_NM*.75/g(.18,0):.1f} kat.']
h=W*.15*v/eta
o+=['','## Enerji (iki ayrı batarya, her birinden 1,9 kWh kullanılır)','','| Yük | W |','|---|---|']
Y=[('Yürüyüş, tam hızda',h),('Aracın elektroniği',100),('Park frenlerini açık tutma',4*FREN_W),('Lazer modülü, en çok (48 V × 19 A)',MOD_W),('Soğutucu (varsayım)',SOG_W)]; T=sum(y for _,y in Y)
E=48*BAT_AH*.8; LY=MOD_W+SOG_W; AY=T-LY
o+=[f'| {a} | {b:.0f} |' for a,b in Y]+[f'| **Toplam, en çok** | **{T:.0f}** |','',f'- 0.13 kararı: her bataryanın işi ayrı (belge 14). Lazer bataryası, lazer hep en çok güçte çalışırsa yaklaşık **{E/LY:.1f} saat**; araç bataryası {E/AY:.1f} saat yeter. Süreyi lazer bataryası belirler.',f'- İki batarya yan yana bağlansaydı {2*E/T:.1f} saat olurdu. Doluluk farkından doğan denetimsiz akım ve üretici izni belirsiz olduğu için seçilmedi.',
f'- En yüksek akım: araç bataryasından 46 A (satıcı 50 A\'yı yazılı onaylamalı), lazer bataryasından {19+SOG_W/48:.0f} A.',
'','## Hız','',f'Modülün çalışma eni {EN*1000:.0f} mm (14 inç), araç en çok {v} m/s. Kayıp sayılmadı; gerçek değer daha düşüktür.','','| Ot başına enerji | Saniyede ot | 5 ot/m² | 20 ot/m² | 80 ot/m² |','|---|---|---|---|---|']
for J in (100,300): o.append(f'| {J} J | {OPT/J:.1f} | '+' | '.join(f'{min(OPT/J/n,EN*v)*3600:.0f} m²/saat' for n in (5,20,80))+' |')
o+=['',f'Üretici, ot başına 50–800 ms yazıyor; 235 W ile bu {OPT*.05:.0f}–{OPT*.8:.0f} J eder ve varsayımla aynı mertebededir. **Bir dekar, orta otta (20 ot/m²) yaklaşık 2,4–7 saat sürer.** Hızı araç değil lazer belirler.']
(K/'lazer_hesap_sonuc.md').write_text('\n'.join(o)+'\n'); print('\n'.join(o))
