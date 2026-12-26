"""Urun, fiyat ve baglanti listesi -> bom/AGRO_ROVER_L1_urun_listesi.xlsx ve documentation/13_URUN_FIYAT_LINK.md"""
import pathlib,sys
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment
from openpyxl.utils import get_column_letter as L
K=pathlib.Path(__file__).parents[1]; sys.path.insert(0,str(K/'calculations'))
from maliyet import USD,EUR
S,A='Sayfadan okundu','Arama sonucu, doğrulanmadı'
# asama, urun, adet, birim fiyat, para, dayanak, baglanti, STEP, not
U=[
(1,'RobStride 04 teker motoru',4,255,'USD',A,'https://www.robstride.com/products/robStride04','Gerçek (3. kişi modeli, ölçüsü üreticiyle aynı)','Kargo ve gümrük hariç'),
(1,'Kendrion INTORQ BFK458-12E park freni, 24 V',4,346,'USD',A,'https://www.amazon.com/Intorq-Lenze-BFK458-12E-Failsafe-Stator/dp/B00YI2FU10','Gerçek (üreticinin dosyası)','Yalnız bobinli gövde; disk ve göbek ayrı. Türkiye bayisinden teklif alınmalı'),
(1,'Orbus 48 V 50 Ah LiFePO4 batarya',1,33500,'TL',S,'https://www.orbus.com.tr/urun/orbus-48v-50ahlityum-aku-modulu','Yok, ölçüden çizildi','48×36×9 cm, 22 kg: 0.10 çizimine sığıyor. Şarj kesme 54 V (arama sonucu, motor sınırı 60 V). Sürekli 50 A ve fişin 38 mm boşluğa sığdığı sorulmalı'),
(1,'  seçenek: Exelon 48 V 50 Ah',0,42948.09,'TL',S,'https://www.aldemirsolarmarket.com/urun/exelon-48v-50ah-lifepo4-raf-tipi-lityum-aku','Yok','Şarj 54–55,5 V, sürekli 50 A, IP56: motora en uygun değerler. Stokta yok; 48×45×13 cm, 0.10 kutusuna da sığmıyor (derinlik 45 cm)'),
(1,'4.00-8 çapa makinesi teker takımı (çift, 27 mm akslı)',2,2749,'TL',S,'https://www.bakircioglumakina.com/urun/greentech-capa-makinasi-teker-takimi-4-00-x-80-27-mm-sabit-aks','Yok, ölçüden çizildi','Aksı kullanılmaz. Bijon dairesi sorulmalı, çizimdeki göbek 100 mm'),
(1,'  seçenek: Knott 2.50A×8 jant (lastiksiz)',0,17.44,'EUR',S,'https://www.knott-trailer-shop.com/rim_2_50ax8.html','Yok, ölçüden çizildi','Çizimdeki jant budur; stokta 1 adet'),
(1,'Sigma profil 40×40 hafif, 8 kanal (metre)',6,785.40,'TL',S,'https://www.cnc-marketi.com/urun/sigma-profil-40x40-sigma-profil-8-kanal','Gerçek (standart ölçü)','Stokta'),
(1,'Lineer kaldırıcı 24 V, 150 mm, 1000 N (SLA019)',2,7800,'TL',S,'https://keskinlerelektronik.com/sla019-24v-150mm-1000n-linear-actuator','Gerçek, araca takıldı (0.10)','Stokta yok. Kapalı boyu 291 mm (delik arası), iki adet; bağlantısı 0.10 çiziminde'),
(1,'Güvenlik rölesi, Pilz PNOZ s4 24 V DC',3,288.47,'EUR',A,'https://tr.farnell.com/pilz/750104/relay-safety-3pst-no-240vac-6a/dp/1704486','Aranmadı','KDV hariç. Yalnız biri kesin s4 (SR1). SR2 gecikmeli tip, SE emniyet kenarı rölesi olacak: modeli ve fiyatı ayrı sorulmalı (belge 12)'),
(1,'DC-DC çevirici 48/24 V 20 A, Mean Well DDR-480C-24',1,153.89,'GBP',S,'https://www.rapidonline.com/mean-well-ddr-480c-24-dc-dc-converter-24v-20a-480w-1-output-1-pc-05-0306','Aranmadı','KDV hariç; gerekenden (15 A) büyük'),
(1,'Ana kontaktör 150 A, Schaltbau C310, 12–24 V bobin',2,None,'','Fiyat bulunamadı','https://schaltbau.com/en/product/contactors/c310/','Aranmadı','0.11: C100 yerine seçildi. Ayna kontak üretici sayfasında yazıyor; tip numarası ve ölçü teklifle doğrulanmalı'),
(1,'Üç konumlu kumanda düğmesi, IDEC HE1G',1,None,'','Fiyat bulunamadı','https://www.idec.com/en-in/safety-explosion-protection/safety-components/grip-switches/he1g-grip-switch','Aranmadı','Acil stoplu tipi seçilecek'),
(1,'Raspberry Pi 5, 8 GB',1,13144.50,'TL',S,'https://www.robolinkmarket.com/raspberry-pi-5-8gb','Gerçek','Stokta yok. İlk araçta yalnız kayıt tutar: 1 GB yeter'),
(1,'  seçenek: Raspberry Pi 5, 1 GB',0,2586.64,'TL',A,'https://www.robotistan.com/raspberry-pi-5-1gb-en','Aynı kart ölçüsü','Önerilen'),
(1,'SKF 6005 rulman (25×47×12)',8,None,'','Fiyat aranmadı','','Gerçek (3. kişi modeli)','Yerel rulmancıdan'),
(1,'22 mm mantar acil stop ve kutusu',4,None,'','Fiyat aranmadı','','Genel model','IP65 ve iki NC kontak istenmeli'),
(3,'L&A Rugged L&Aser kapalı lazer modülü (0.12)',1,25000,'USD',S,'https://www.laudando.com/world-s-first-laser-weeder-trimmer','İstenmeli; dış zarfı çizildi','ABD dışına satılıyor. 48 V 19 A, 25 kg, IP65, 500 W dış soğutma ister. Lazer sınıfı ve muhafaza belgesi YAZMIYOR; belgesiz çalıştırılmaz'),
(3,'  bitki tanıma modeli (bir ürün için)',1,2500,'USD',S,'https://www.laudando.com/world-s-first-laser-weeder-trimmer','–','Bir kez ödenir'),
(3,'  seçenek: Opt Lasers Blue Reaper',0,None,'','Fiyat bulunamadı','https://optlasers.com/laser-weeding-systems','İstenmeli','Robot üreticilerine satılıyor görünüyor (arama sonucu); sayfa otomatik okumaya kapalı'),
(3,'NVIDIA Jetson Orin Nano Super',1,31736.40,'TL',S,'https://openzeka.com/urun/nvidia-jetson-orin-nano-developer-kit/','Bulunamadı','Stokta 39 adet'),
(3,'Luxonis OAK-D SR kamera',1,329,'USD',A,'https://shop.luxonis.com/products/oak-d-sr','Gerçek (üreticinin dosyası)','Eski ilan; kargo ve gümrük hariç'),
(3,'RTK konum ve yön kiti, ArduSimple',1,414,'EUR',A,'https://www.ardusimple.com/rtk-starter-kits/','Yok, yer tutucu','Stokta yok görünüyor'),
(3,'MGN12 ray ve MGN12H araba, 400 mm',3,1134,'TL',S,'https://www.motorobit.com/mgn12-linear-rail-guide-400mm-mgn12h-ball-bearing-block','Gerçek (standart ölçü)','Stokta yok'),
(3,'Sigma profil 20×40, 6 kanal (metre)',2,270,'TL',S,'https://www.cncdunyasi.com/urun/20-40-sigma-profil-kanal-6','Gerçek (standart ölçü)','Stokta yok; Robolink 918 TL, son 3 adet'),
(3,'NEMA 17 motor, 40 mm',3,None,'','Fiyat aranmadı','','Gerçek (standart ölçü)',''),
]
def tl(f,p): return None if f is None or p=='GBP' else f*{'TL':1,'USD':USD,'EUR':EUR}[p]
n=lambda x,d=0:f'{x:,.{d}f}'.replace(',','_').replace('.',',').replace('_','.')
def md():
    o=['# 13 – Ürün, fiyat ve bağlantı listesi (0.12, 26 Aralık 2026)','','`bom/urun_listesi.py` üretir; Excel hâli `bom/AGRO_ROVER_L1_urun_listesi.xlsx`. **"Sayfadan okundu"**: satıcı sayfası 26 Aralık 2026\'da açıldı. Diğer fiyatlar arama sonucudur, doğrulanmadı. Kur: 1 $ = 51,6 TL, 1 € = 55,3 TL. Yurt dışı ürünlerde kargo, gümrük ve KDV hariçtir.']
    for a,b in ((1,'İlk (yürüyen) araç'),(3,'Sonraki aşama: lazer, görme ve X-Y')):
        o+=['',f'## {b}','','| Ürün | Adet | Birim fiyat | Tutar (TL) | Dayanak | STEP | Not |','|---|---|---|---|---|---|---|']
        for q in U:
            if q[0]!=a: continue
            t=tl(q[3],q[4]); ad=q[1].strip(); ad=f'[{ad}]({q[6]})' if q[6] else ad
            o.append(f"| {ad} | {q[2] or 'seçenek'} | {n(q[3],0 if q[3]==int(q[3]) else 2)+' '+q[4] if q[3] else '–'} | {n(t*q[2]) if t and q[2] else '–'} | {q[5]} | {q[7]} | {q[8]} |")
    return '\n'.join(o+['','Çelik işleri, kablo, şarj cihazı, tampon ve işçilik gibi tahmin kalemleri: `06_MALIYET.md`.',''])
def xl():
    w=Workbook(); s=w.active; s.title='Ürün listesi'
    s['A1']='AGRO ROVER L1 – ürün, fiyat ve bağlantı listesi (26 Aralık 2026)'; s['A1'].font=Font(bold=True,size=14)
    s['A2']='Sarı satırlar doğrulanmadı veya fiyatsızdır. Yurt dışı ürünlerde kargo, gümrük, KDV hariç. Sterlin kuru bilinmiyor: B5 hücresine yazılınca hesaplanır.'
    for i,(k,v) in enumerate((('1 USD (TL)',USD),('1 EUR (TL)',EUR),('1 GBP (TL)',None)),3): s[f'A{i}']=k; s[f'B{i}']=v; s[f'B{i}'].font=Font(color='0000FF')
    h=7; B=['Aşama','Ürün','Adet','Birim fiyat','Para','Birim (TL)','Tutar (TL)','Fiyat dayanağı','Bağlantı','STEP dosyası','Not']
    for c,x in enumerate(B,1): q=s.cell(h,c,x); q.font=Font(bold=True,color='FFFFFF'); q.fill=PatternFill('solid',fgColor='2F5D3A')
    for r,q in enumerate(U,h+1):
        for c,x in enumerate(({1:'1 – yürüyen araç',3:'3 – lazer, görme, X-Y'}[q[0]],q[1],q[2],q[3],q[4]),1): s.cell(r,c,x)
        s.cell(r,6,f'=IF(D{r}="","",IF(E{r}="TL",D{r},IF(E{r}="USD",D{r}*$B$3,IF(E{r}="EUR",D{r}*$B$4,IF($B$5="","",D{r}*$B$5)))))')
        s.cell(r,7,f'=IF(OR(F{r}="",C{r}=0),"",C{r}*F{r})'); s.cell(r,8,q[5])
        if q[6]: s.cell(r,9,q[6]).hyperlink=q[6]; s.cell(r,9).font=Font(color='0563C1',underline='single')
        s.cell(r,10,q[7]); s.cell(r,11,q[8])
        for c in range(1,12):
            s.cell(r,c).alignment=Alignment(wrap_text=c in(2,8,9,10,11),vertical='top')
            if q[5]!=S: s.cell(r,c).fill=PatternFill('solid',fgColor='FFF4CC')
    e=h+len(U); s.cell(e+2,2,'Fiyatı olanların toplamı, aşama 1'); s.cell(e+2,7,f'=SUMIF(A{h+1}:A{e},"1*",G{h+1}:G{e})'); s.cell(e+3,2,'Fiyatı olanların toplamı, aşama 3'); s.cell(e+3,7,f'=SUMIF(A{h+1}:A{e},"3*",G{h+1}:G{e})')
    for r in (e+2,e+3): s.cell(r,2).font=s.cell(r,7).font=Font(bold=True)
    s.cell(e+4,2,'Çelik işleri, kablo, tampon, şarj ve işçilik dahil değil: documentation/06_MALIYET.md')
    for r in range(h+1,e+4):
        for c in (4,6,7): s.cell(r,c).number_format='#,##0.00' if c==4 else '#,##0'
    for c,g in enumerate((18,44,7,12,7,12,13,20,46,30,52),1): s.column_dimensions[L(c)].width=g
    s.freeze_panes='C8'; s.page_setup.orientation='landscape'; s.page_setup.fitToWidth=1; s.page_setup.fitToHeight=0; s.sheet_properties.pageSetUpPr.fitToPage=True
    w.save(K/'bom/AGRO_ROVER_L1_urun_listesi.xlsx')
if __name__=='__main__': (K/'documentation/13_URUN_FIYAT_LINK.md').write_text(md()); xl(); print(md())
