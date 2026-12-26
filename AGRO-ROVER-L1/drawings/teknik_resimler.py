"""Olculu teknik resimler. Once parcalari_hazirla.py; sonra: cad run drawings/teknik_resimler.py"""
import json,math
from pathlib import Path
from build123d import import_step
from cad.eng_drawing import Sheet, eng_drawing
K=Path(__file__).parent/'kaynak'; O=json.loads((K/'olculer.json').read_text()); oku=lambda a:import_step(str(K/f'{a}.step'))
NOT=['ON TASARIM - URETIMDEN ONCE MAKINE MUHENDISI ONAYLAMALIDIR.','KESKIN KENARLAR KIRILACAK 0,3-0,5 x 45.']
def S(no,ad,mal,olcek=1,boy='A2',ek=(),**k): return Sheet(boy,scale=olcek,title=ad,part_number=no,material=mal,revision='0.7',general_tolerance='ISO 2768-m',projection='THIRD ANGLE',notes=NOT+list(ek),**k)
def aks():
    s=S('AR-L1-101','TEKERLEK AKSI (4 ADET)','42CrMo4 +QT',1,ek=['RULMAN YERLERI d25 k6, Ra 0,8.','KAMA KANALLARI 8 P9, DERINLIK 4 (+0,2/0).','DISLI YERINDE KARSILIKLI IKI KANAL (180 DERECE).'])
    p=oku('aks'); f=s.view(p,'front',at=(250,290)); t=s.view(p,'top',at=(250,210)); r=s.view(p,'right',at=(405,290))
    f.dim((-60,0,12.5),(153,0,12)); f.dim((-60,0,12.5),(-2,0,16)); f.dim((-2,0,16),(10,0,16)); f.dim((10,0,16),(125,0,12.5)); f.dim((125,0,-12),(153,0,-12))
    f.dim((-60,0,-12.5),(-60,0,12.5),text='⌀25 k6'); f.dim((153,0,-12),(153,0,12),text='M24x2'); f.dim((-2,0,-16),(-2,0,16),text='⌀32',offset=-75)
    t.dim((-56,-4,8.5),(-24,-4,8.5)); t.dim((10.5,-4,8.5),(28.5,-4,8.5)); t.dim((56,-4,8.5),(112,-4,8.5)); return s
def kapak():
    s=S('AR-L1-103','BACAK KAPAGI (2 SAG, 2 SOL AYNA)','S355',.5,ek=['RULMAN YUVASI d47 H7, GOBEK KAYNAGINDAN SONRA ISLENECEK.','YUVA EKSENI KONUM PIMLERINE GORE 0,03 ICINDE.','10 x M5 HAVSA BASLI CIVATA, 2 x d6 H7 PIM. DELIK YERLERI: DXF.','CONTA: SIVI CONTA. TOZ BOYA, YUVALAR MASKELENIR.'])
    p=oku('kapak'); t=s.view(p,'top',at=(190,285)); f=s.view(p,'front',at=(190,190)); i=s.view(p,'iso',at=(380,305),scale=.35,label='1:3'); t.overall()
    t.hole((0,0,45),47,depth=12,fit='H7',angle=140); t.dim((0,0,45),(-O['DZ'],0,45),text='<>'); t.dim((0,0,45),(0,O['DY'],45),text='<>',orientation='v'); f.dim((83,0,40),(83,0,45),offset=14); return s
def govde():
    s=S('AR-L1-102','BACAK ZINCIR KUTUSU, KAYNAKLI (2 SAG, 2 SOL AYNA)','S355: 5 mm IC LEVHA, 3 mm CEVRE',.5,ek=['KIZAK IC LEVHADAN GIRER, DIS LEVHAYA DAYANIR; IKI YANDAN a4 KAYNAK.','FREN FLANSI KAYNAGINDAN SONRA d47 H7 YUVA KAPAKLA BIRLIKTE ISLENIR.','EKSEN ARALIGI %.2f mm, 08B-1 ZINCIR, 70 BAKLA.'%O['C'],'BOYA: CINKOLU ASTAR + TOZ BOYA.'])
    p=oku('govde'); t=s.view(p,'top',at=(260,270)); f=s.view(p,'front',at=(260,140)); i=s.view(p,'iso',at=(478,290),scale=.4,label='1:2,5'); t.overall()
    t.dim((0,0,0),(-O['DZ'],0,0)); t.dim((0,0,0),(0,O['DY'],0),orientation='v'); t.hole((0,0,5),47,thru=True,angle=230); f.dim((83,0,0),(83,0,40),offset=16); return s
def motor():
    s=S('AR-L1-104','MOTOR PLAKASI (2 SAG, 2 SOL AYNA)','S355, 8 mm',1,ek=['MOTOR: ROBSTRIDE 04, 12 x M5, d115,1 DAIRE.','4 YARIK M6 ICIN: ZINCIR GERGISI +-%d mm.'%O['KAYMA'],'GALVANIZ KAPLAMA.'])
    p=oku('motor_plakasi'); c=(-O['DZ'],O['DY'],0); t=s.view(p,'top',at=(190,280)); f=s.view(p,'front',at=(190,175)); i=s.view(p,'iso',at=(370,315),scale=.5,label='1:2'); t.overall()
    t.hole((*c[:2],0),60,thru=True,angle=20); a=math.radians(15); t.hole((c[0]-57.56*math.sin(a),c[1]+57.56*math.cos(a),0),5.5,thru=True,count=12,angle=120); f.dim((c[0]+77,c[1],-8),(c[0]+77,c[1],0),offset=14); return s
def disli():
    s=S('AR-L1-105','MOTOR DISLISI 15 DIS, FLANSLI (4 ADET)','42CrMo4 +QT, DIS SERTLESTIRME',1,ek=['DIS: ISO 606 08B-1, z=15, d61,08 BOLUM DAIRESI. RESIMDE DIS DIBI DISKI GOSTERILIR.','9 x d5,5 DELIK d36 DAIRE; 3 x d6 H7 PIM DELIGI MOTORLA BIRLIKTE.','UC d15 k6: 6002 RULMAN.'])
    p=oku('disli_15'); t=s.view(p,'top',at=(180,285)); f=s.view(p,'front',at=(180,200)); i=s.view(p,'iso',at=(370,305)); t.overall(); t.hole((0,18,23),5.5,thru=True,count=9,angle=100)
    f.dim((-7.5,0,45),(7.5,0,45),text='⌀15 k6'); f.dim((24,0,-7.5),(23.5,0,23.1)); f.dim((-24,0,-7.5),(-7.5,0,45)); return s
def gobek():
    s=S('AR-L1-106','TEKERLEK GOBEGI (4 ADET)','EN AW-6082-T6',1,ek=['ORTA DELIK d25 H7, KAMA KANALI 8 P9, 3,3 DERIN.','BIJON DAIRESI d100: JANT ALINDIKTAN SONRA OLCULUP KESINLESIR.','DOGAL ELOKSAL. CELIK AKSLA ARASINA MONTAJ MACUNU.'])
    p=oku('gobek'); t=s.view(p,'top',at=(175,280)); f=s.view(p,'front',at=(340,280)); t.overall(); t.hole((0,0,125),25,thru=True,fit='H7',angle=200); a=50*math.sin(math.pi/4); t.hole((-a,a,100),12.2,thru=True,count=4,angle=120)
    f.dim((-30,0,49),(-30,0,125)); f.dim((75,0,90.5),(75,0,102.5)); f.dim((-30,0,49),(30,0,49)); return s
def fren():
    s=S('AR-L1-107','FREN FLANSI (4 ADET)','S355',1,ek=['d47 H7 YUVA, BACAGA KAYNAKTAN SONRA ISLENIR.','FREN SURTUNME YUZU DUZLEMSELLIK 0,1, Ra 3,2; BOYANMAZ, YAGSIZ.','3 x M6 DIS, d132 DAIREDE (KENDRION BFK458-12).'])
    p=oku('fren_flansi'); t=s.view(p,'top',at=(180,280)); f=s.view(p,'front',at=(180,155)); i=s.view(p,'iso',at=(380,305)); t.overall(); t.hole((0,0,0),47,thru=True,fit='H7',angle=30); t.hole((66,0,0),6,thru=True,count=3,angle=30); f.dim((75,0,-14),(75,0,0),offset=14); return s
def kizak():
    s=S('AR-L1-108','TELESKOPIK KIZAK (4 ADET)','S355 KUTU PROFIL 50x50x5',.4,ek=['PIM DELIKLERI d12,5, ARALIK 25 mm.','YAN YARIK DURDURUCU CIVATA ICINDIR.','SICAK DALDIRMA GALVANIZ, KAYAN YUZ GRESLENIR; IC YUZEYLER DE KAPLANMALI.'])
    p=oku('kizak'); L=O['kizak'][0]; s.view(p,'iso',at=(390,350),scale=.2,label='1:5'); t=s.view(p,'top',at=(255,295)); f=s.view(p,'front',at=(255,230)); t.overall(); f.dim((L,0,-25),(L,0,25)); return s
def capa():
    s=S('AR-L1-201','CAPA UNITESI CATISI (1 ADET)','S235 KUTU 40x40x3, LEVHA 8 mm',.25,ek=['BUTUN BIRLESIMLER a3 CEVRE KAYNAK.','6 x d11: HIZLI BAGLANTI PLAKASINA.'])
    p=oku('capa'); t=s.view(p,'top',at=(190,305)); f=s.view(p,'front',at=(190,200)); r=s.view(p,'right',at=(375,200)); i=s.view(p,'iso',at=(400,315),scale=.14,label='1:7'); t.overall(); f.dim((430,0,300),(430,0,340)); f.dim((190,0,300),(190,0,420)); t.dim((0,-O['BY'],340),(0,O['BY'],340),orientation='v',text='190'); return s
@eng_drawing(out='AGRO_ROVER_L1_teknik_resimler.pdf')
def hepsi(): return [aks(),govde(),kapak(),motor(),disli(),gobek(),fren(),kizak(),capa()]
if __name__=='__main__': hepsi()
