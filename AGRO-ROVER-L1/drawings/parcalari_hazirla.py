"""Teknik resim icin parcalari yerel eksene alir -> drawings/kaynak/*.step ve olculer.json. Levhalar XY duzleminde: X' = -(z-200), Y' = y, Z' = x."""
import sys,pathlib,json,math
K=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(K.parent/'cad')); sys.argv=[sys.argv[0],'--basit']
import cadquery as cq, bacak_detay as B, agro_rover_l1 as M; from parametreler import *
r=TEK_CAP/2; D={a:s for a,s,*_ in B.ciz(0,0,-1,30)}
yat=lambda s:s.translate((0,0,-r)).rotate((0,0,0),(0,1,0),-90)
def yaz(ad,s): cq.exporters.export(cq.Workplane(obj=s.val() if s.solids().size()==1 else cq.Compound.makeCompound(s.solids().vals())),str(K/'kaynak'/f'{ad}.step'))
yaz('aks',D['04_aks'].translate((0,0,-r)))
for a,b in (('govde','03_bacak_zincir_kutusu'),('kapak','03_bacak_kapagi'),('motor_plakasi','03_motor_plakasi'),('disli_30','03_disli_30')): yaz(a,yat(D[b]))
yaz('disli_15',yat(D['03_disli_15_flansli'].translate((0,-MOTOR_DY,r-MOTOR_Z))))
al=lambda ad:next(q['s'] for q in M.parca if q['ad']==ad); ic=BACAK_IC(900); yc=-DINGIL/2
wq=lambda s,t:cq.Workplane(obj=s.translate(cq.Vector(*t)))
yaz('gobek',yat(wq(al('04_gobek_sag_on'),(-ic,-yc,0)))); yaz('fren_flansi',yat(wq(al('03_fren_flansi_sag_on'),(-ic,-yc,0))))
kz=al('02_kizak_sag_on'); b=kz.BoundingBox(); yaz('kizak',wq(kz,(-b.xmin,-(b.ymin+b.ymax)/2,-(b.zmin+b.zmax)/2)))
kr=al('02_teleskopik_kiris_arka'); b2=kr.BoundingBox(); yaz('kiris',wq(kr,(0,-DINGIL/2,-KIRIS_Z)))
import capa_unite; L=[]
capa_unite.ciz(dict(kutu=M.kutu,silz=M.silz,sily=M.sily,ekle=lambda ad,s,*a,**k:L.append((ad,s)),R=dict(YES=0,CEL=0,GRI=0,ANT=0))); yaz('capa',dict(L)['20_capa_catisi'])
json.dump(dict(kizak=[b.xlen,b.ylen,b.zlen],C=B.C_,DY=MOTOR_DY,DZ=MOTOR_Z-r,R1=B.R1,R2=B.R2,KAPAK=B.KAPAK,SAC=B.IC_SAC,KAYMA=B.KAYMA,BY=capa_unite.BY,BZ=capa_unite.BZ,FL=FREN_FL),open(K/'kaynak'/'olculer.json','w'))
