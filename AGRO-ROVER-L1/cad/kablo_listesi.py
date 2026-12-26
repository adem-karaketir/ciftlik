"""Kablo listesi (0.18): tek kaynak. ad, grup, dış çap (mm), damar kesiti (mm²; akım yolu için), baş, son. Eksen araç eksenidir; sol = -x.
Baş/son: elektronik kutusunun rakoru 'P..' veya nokta. Yollar kablo_rota.py ile bulunur, kablo_rotalari.json'a yazılır. Dış çaplar tahmindir (ürün seçilmedi)."""
HOL=lambda x:(x,-379,842)          # lazer kutusunun altındaki kablo geçişi
K=[
('batarya + → F1','guc',10,16,(262,625,665),(288,506,685)),('F1 → Q1','guc',10,16,(288,374,685),(284,448,742)),('Q1 → P24','guc',10,16,(284,452,770),'P24'),('batarya − → P25','guc',10,16,(262,625,710),'P25'),
('motor ön sol','guc',11,4,'P27',(-307.5,-234,612)),('motor ön sağ','guc',11,4,'P28',(307.5,-234,612)),('motor arka sol','guc',11,4,'P29',(-307.5,236,612)),('motor arka sağ','guc',11,4,'P30',(307.5,236,612)),
('X2 şarj → F1','guc',9,4,(-280,480,755),(284,510,700)),
('fren ön sol','sinyal',7,1.5,'P12',(-307.5,-264,612)),('fren ön sağ','sinyal',7,1.5,'P13',(307.5,-250,612)),('fren arka sol','sinyal',7,1.5,'P14',(-307.5,252,612)),('fren arka sağ','sinyal',7,1.5,'P15',(307.5,252,612)),
('CAN ön sol','sinyal',7,.5,'P16',(-307.5,-250,612)),('CAN ön sağ','sinyal',7,.5,'P17',(307.5,-264,612)),('CAN arka sol','sinyal',7,.5,'P18',(-307.5,266,612)),('CAN arka sağ','sinyal',7,.5,'P19',(307.5,266,612)),
('kaldırıcı sol','sinyal',8,2.5,'P10',(-248,-50,700)),('kaldırıcı sağ','sinyal',8,2.5,'P11',(248,50,700)),
('S1 ön stop','sinyal',6,.5,'P1',(-306,-582,700)),('ön tamponlar','sinyal',7,.5,'P5',(-306,-582,680)),('S2 arka stop','sinyal',6,.5,'P2',(285,638,710)),('arka tamponlar','sinyal',7,.5,'P6',(285,638,640)),
('S3 sol stop','sinyal',6,.5,'P3',(-307.5,0,775)),('S4 sağ stop','sinyal',6,.5,'P4',(307.5,0,775)),('S8 şarj kapağı','sinyal',6,.5,'P7',(-288,520,790)),
('S9 pim','sinyal',5,.5,'P9',(193,214,680)),('S10 pim','sinyal',5,.5,'P9',(-193,-214,680)),('S19 ön kapı','sinyal',6,.5,'P31',(306,-536,700)),
('batarya 2 + → F15','lazer',8,10,(-262,625,745),(-288,506,685)),('F15 → lazer kutusu','lazer',8,10,(-288,374,685),HOL(270)),('batarya 2 − → lazer kutusu','lazer',8,10,(-262,625,790),HOL(255)),('X8 şarj → F15','lazer',9,4,(-280,560,755),(-284,510,700)),
('lazer modülü gücü','lazer',12,6,HOL(120),(62,-229,828)),('modül güvenlik girişi','lazer',7,.5,HOL(140),(25,-229,828)),('S16 bakım kapağı','lazer',6,.5,HOL(235),(235,-215,835)),('X6 muhafaza fişi','lazer',10,.5,HOL(200),(100,-238,655)),
('soğutucu gücü','lazer',8,2.5,HOL(105),(-120,-268,842)),('B10 su akışı, A12 duman','lazer',7,.5,HOL(160),(-90,-236,830)),
('su gidiş','su',18,0,(-150,-268,836),(-55,-232,828)),('su dönüş','su',18,0,(-185,-268,836),(-15,-232,828)),
]
CIZILMEYEN='X5 el kumandası, S7 kurma, H1 lamba, H2 ses ve 4G anteni (araçtaki yerleri seçilmedi); H3 ve H4 uyarı lambaları (tepsinin üstünden); bacak üstündeki kısa kablolar.'
