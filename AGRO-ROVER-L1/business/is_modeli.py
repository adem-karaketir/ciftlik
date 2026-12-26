"""Is modeli Excel'i (canli formullu). Calistir: python business/is_modeli.py"""
import sys,pathlib; K=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(K.parent/'calculations'))
import maliyet as M
from openpyxl import Workbook
from openpyxl.styles import Font,PatternFill,Alignment,Border,Side
from openpyxl.utils import get_column_letter as H
wb=Workbook(); BAS=PatternFill('solid',fgColor='1F5C33'); GIR=PatternFill('solid',fgColor='FFF7D6'); SON=PatternFill('solid',fgColor='E3F1E6'); ince=Side(style='thin',color='D0D5D1')
def sayfa(ad,baslik,aciklama,gen):
    w=wb.create_sheet(ad); w['A1']=baslik; w['A1'].font=Font(name='Arial',bold=True,size=14); w['A2']=aciklama; w['A2'].font=Font(name='Arial',italic=True,size=9,color='555555'); w['A2'].alignment=Alignment(wrap_text=True,vertical='top'); w.merge_cells(start_row=2,start_column=1,end_row=2,end_column=len(gen)); w.row_dimensions[2].height=42
    for i,g in enumerate(gen,1): w.column_dimensions[H(i)].width=g
    w.sheet_view.showGridLines=False; return w
def satir(w,r,v,bas=False,giris=(),fmt=None,son=False):
    for i,x in enumerate(v,1):
        c=w.cell(r,i,x); c.font=Font(name='Arial',size=10,bold=bas or son,color='FFFFFF' if bas else '1D4ED8' if i in giris else '000000'); c.border=Border(bottom=ince); c.alignment=Alignment(wrap_text=True,vertical='center')
        if bas: c.fill=BAS
        elif i in giris: c.fill=GIR
        elif son: c.fill=SON
        if fmt and i>1 and not isinstance(x,str) or fmt and isinstance(x,str) and x.startswith('='): c.number_format=fmt
wb.remove(wb.active)
v=sayfa('Varsayımlar','Varsayımlar – sarı hücreleri değiştirin, bütün sayfalar güncellenir','Mavi yazılı sayılar girdidir. "Varsayım" yazanların ölçümü yoktur; ilk saha denemesinde değişmelidir.',[52,16,14,70]); satir(v,4,['Girdi','Değer','Birim','Dayanak'],True)
G=[('yev','Günlük işçi yevmiyesi (aracı payı dahil)',1613,'TL','Adana-Mersin-Hatay tarifesi, 2026 (arama sonucu)'),('sa','Günlük işçi çalışma süresi',8,'saat','Varsayım'),
('capa','Elle çapa ücreti',1270,'TL/da','Ankara 2026: pancar 1. çapa 1.270; soğan 1.400; kabak 900; pancar 2. çapa 635'),('pay','Robotun sıra arası çapası bu emeğin ne kadarını azaltır',.5,'oran','Varsayım (alanın %67\'si, ama sıra üstü daha yavaş işlenir)'),
('fide','Sıra üstünde kalan el emeği, fideyle dikilen sebze',4.6,'saat/da','Hollanda derlemesi: 46 saat/ha'),('sogan','Sıra üstünde kalan el emeği, tohumla ekilen soğan',17.5,'saat/da','Aynı derleme: 175 saat/ha'),
('ust','Sıra üstü ünite bu emeğin ne kadarını azaltır',.7,'oran','Varsayım; ünite henüz denenmedi'),('hiz','Otonom hız',.4,'m/s','Güvenlik sınırı'),('en','Çapa iş genişliği',.9,'m','İki sıra × 45 cm'),('ver','Tarla verimi (dönüş, bekleme)',.75,'oran','Varsayım'),
('sira','Sıra arası, sıra üstü işte',.45,'m','Tek sıra işlenir'),('ots','Sıra üstünde metrede ot',3,'adet/m','Varsayım'),('otn','Ünitenin temizlediği ot',1,'adet/s','Varsayım; X-Y hareketi + işlem'),
('gun_sa','Günlük çalışma',6.7,'saat','Dört adet 50 Ah batarya: 4 × 2,0 saat = 8,0; değiştirme payıyla 6,7'),('gun','Sezonda çalışma günü',60,'gün','Varsayım'),('yil','Kullanım ömrü',5,'yıl','Varsayım'),('bak','Yıllık bakım',.15,'oran','Robot rehberi: satın alma bedelinin %15–20\'si'),('goz','Başında duran kişinin zaman payı',.5,'oran','Varsayım; ilk yıllar tam zaman (1) olabilir'),
('m_d','Prototip parça maliyeti, düşük',round(M.t[0]),'TL','Maliyet sayfası'),('m_y','Prototip parça maliyeti, yüksek',round(M.t[1]),'TL','Maliyet sayfası'),('bat2','Yedek bataryalar, 3 adet 50 Ah',100500,'TL','Adedi 33.500 TL, satıcı sayfasından okundu (belge 13)'),('hedef','Seri üretim hedef maliyeti',420000,'TL','HEDEF; teklif değildir (Maliyet düşürme sayfası)'),('kar','Satışta brüt pay (servis, garanti, vergi hariç)',.35,'oran','Varsayım')]
A={}
for i,(k,ad,d,b,n) in enumerate(G,5): satir(v,i,[ad,d,b,n],giris=(2,)); A[k]=f'Varsayımlar!$B${i}'; v.cell(i,2).number_format='0%' if b=='oran' else '#,##0' if d>100 else '0.0##'
v.freeze_panes='A5'
m=sayfa('Maliyet','Prototip maliyeti','Fiyatı bulunanlar ilan/arama sonucudur, satıcı sayfasında doğrulanmadı. Diğerleri dayanağı olmayan kaba tahmindir.',[70,16,16,50]); satir(m,4,['Kalem','Düşük (TL)','Yüksek (TL)','Dayanak'],True); r=5
for q in M.B: satir(m,r,[q[0],round(q[1]),round(q[2]),q[3]],giris=(2,3),fmt='#,##0'); r+=1
for q in M.T: satir(m,r,[q[0],q[1],q[2],'kaba tahmin'],giris=(2,3),fmt='#,##0'); r+=1
satir(m,r,['Beklenmeyen gider %15',f'=0.15*SUM(B5:B{r-1})',f'=0.15*SUM(C5:C{r-1})',''],fmt='#,##0'); satir(m,r+1,['TOPLAM',f'=SUM(B5:B{r})',f'=SUM(C5:C{r})','işlem modülü, yazılım, mühendis, belge hariç'],fmt='#,##0',son=True)
v[A['m_d'].split('!')[1].replace('$','')]=f'=Maliyet!B{r+1}'; v[A['m_y'].split('!')[1].replace('$','')]=f'=Maliyet!C{r+1}'; m.freeze_panes='A5'
h=sayfa('Kazanç hesabı','Bir robot bir sezonda ne kazandırır?','Üç iş ayrı ayrı hesaplanır. Traktörü olan çiftçi sıra arası çapayı zaten ucuza yapar; o çiftçi için yalnız sıra üstü sütunları geçerlidir.',[56,20,20,20]); satir(h,4,['','Sıra arası çapa','Sıra üstü, fide sebze','Sıra üstü, tohum soğan'],True)
ust=f"=MIN({A['hiz']},{A['otn']}/{A['ots']})*{A['sira']}*{A['ver']}*3.6"
def deger(k): return f"={A[k]}*{A['ust']}*{A['yev']}/{A['sa']}"
satir(h,5,['Hız (dekar/saat)',f"={A['hiz']}*{A['en']}*{A['ver']}*3.6",ust,ust],fmt='0.00')
satir(h,6,['Sezonda işlenen alan (dekar)']+[f"={c}5*{A['gun_sa']}*{A['gun']}" for c in 'BCD'],fmt='#,##0')
satir(h,7,['Azalan işçilik (TL/dekar)',f"={A['capa']}*{A['pay']}",deger('fide'),deger('sogan')],fmt='#,##0')
satir(h,8,['Sezonluk işçilik tasarrufu (TL)']+[f'={c}6*{c}7' for c in 'BCD'],fmt='#,##0')
satir(h,9,['Başında duran kişi (TL)']+[f"=-{A['yev']}*{A['gun']}*{A['goz']}"]*3,fmt='#,##0')
r=11
for ad,mal in (('Prototip, orta maliyet + yedek bataryalar',f"(({A['m_d']}+{A['m_y']})/2+{A['bat2']})"),('Seri üretim satış fiyatı (hedef maliyet / (1 − pay)) + yedek bataryalar',f"({A['hedef']}/(1-{A['kar']})+{A['bat2']})")):
    satir(h,r,[ad,'','',''],son=True); satir(h,r+1,['Yatırım (TL)']+[f'={mal}']*3,fmt='#,##0'); satir(h,r+2,['Yıllık bakım (TL)']+[f"=-{c}{r+1}*{A['bak']}" for c in 'BCD'],fmt='#,##0')
    satir(h,r+3,['Yılda elde kalan, amortismandan önce (TL)']+[f'={c}8+{c}9+{c}{r+2}' for c in 'BCD'],fmt='#,##0;[Red]-#,##0'); satir(h,r+4,['Geri ödeme (yıl)']+[f'=IF({c}{r+3}<=0,"ödemez",{c}{r+1}/{c}{r+3})' for c in 'BCD'],fmt='0.0'); satir(h,r+5,['Ömür boyunca kâr / zarar (TL)']+[f"={c}{r+3}*{A['yil']}-{c}{r+1}" for c in 'BCD'],fmt='#,##0;[Red]-#,##0',son=True); r+=7
satir(h,r,['5 yılda başa baş için en yüksek yatırım (TL)']+[f"=MAX(0,({c}8+{c}9)/({A['bak']}+1/{A['yil']}))" for c in 'BCD'],fmt='#,##0',son=True)
d=sayfa('Duyarlılık','Tohumla ekilen soğan, sıra üstü: 5 yılda başa baş için en yüksek yatırım (TL)','Soldan sağa ünitenin hızı (saniyede ot), yukarıdan aşağı sezondaki gün. Robotun fiyatı bu sayının altında olmalı.',[26,16,16,16,16,16]); satir(d,4,['Gün \\ ot/s',.034,.5,1,1.5,2],True)
for i,g in enumerate((30,45,60,90),5): satir(d,i,[g]+[f"=MAX(0,(MIN({A['hiz']},{c}$4/{A['ots']})*{A['sira']}*{A['ver']}*3.6*{A['gun_sa']}*$A{i}*'Kazanç hesabı'!$D$7-{A['yev']}*$A{i}*{A['goz']})/({A['bak']}+1/{A['yil']}))" for c in 'BCDEF'],fmt='#,##0')
d['A10']='0,034 ot/s: benzer araştırma robotunun hızı (metre başına 87 saniye, metrede 3 ot). Bu hızda iş para kazandırmaz; hedef en az 1 ot/s.'; d['A10'].font=Font(name='Arial',italic=True,size=9)
z=sayfa('Maliyet düşürme','Prototipten seri üretime maliyet düşürme listesi','Tasarruflar kaba tahmindir; teklif alınmadan kesin sayılmamalı. Güvenliği azaltan hiçbir kalem yoktur.',[54,18,80]); satir(z,4,['Kalem','Tahmini kazanç (TL)','Nasıl'],True)
Z=[('Eşdeğer park freni',70000,'İlanlarda 24 V 80 Nm sınıfı 60–180 $. Şart: belge + tork testi'),('Üretici sözleşmesiyle motor ve batarya',30000,'10+ adet alımda indirim varsayımı'),('Çelik ve talaşlı işlerde seri kesim, kaynak fikstürü',45000,'İkisi birlikte prototipte 65–124 bin TL; seri işte düşer'),('Montaj işçiliği (tekrar eden iş)',25000,'İlk araçtaki 30–60 bin TL yarıya iner'),('Tek kart elektronik',30000,'Sürücü, kontrol ve güç dağıtımını tek kutuda toplamak'),('Beklenmeyen gider payı %15 → %5',70000,'Tasarım oturunca')]
for i,q in enumerate(Z,5): satir(z,i,list(q),giris=(2,),fmt='#,##0')
n=5+len(Z); satir(z,n,['Toplam kazanç',f'=SUM(B5:B{n-1})',''],fmt='#,##0',son=True); satir(z,n+1,['Orta prototip maliyeti − kazanç',f"=({A['m_d']}+{A['m_y']})/2-B{n}",'Hedef maliyetle karşılaştırın'],fmt='#,##0',son=True); satir(z,n+2,['Hedefe kalan açık',f"=B{n+1}-{A['hedef']}",'Artı ise ek tasarruf gerekir'],fmt='#,##0;[Red]-#,##0',son=True)
for w in wb: w.page_setup.orientation='landscape'; w.page_setup.fitToWidth=1; w.page_setup.fitToHeight=0; w.sheet_properties.pageSetUpPr.fitToPage=True
wb.save(K/'AGRO_ROVER_L1_is_modeli.xlsx')
