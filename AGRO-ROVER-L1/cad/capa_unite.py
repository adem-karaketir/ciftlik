"""Iki sirali mekanik capa unitesi: lazer/X-Y unitesiyle ayni hizli baglanti plakasina (18) takilir.
Kirisler on ve arka tekerleklerin ARASINDAN gectigi icin iz genisligine kadar uzanir. Ayaklar kiris uzerinde kayar.
Derinligi kaldirici ayarlar; kaldirilinca bicaklar yerden 125 mm yukaridadir."""
from parametreler import *
import cadquery as cq
BY=95; BZ=300                      # kirislerin y yeri (+-) ve alt yuksekligi
def ciz(h,dz=0):
    kutu,silz,sily,ekle,R=(h[k] for k in ('kutu','silz','sily','ekle','R'))
    e=lambda ad,s,*a,**k:ekle('20_capa_'+ad,s.translate((0,0,dz)),*a,**k)
    P=MOD_ALT_IS+MOD_Z                 # baglanti plakasinin alti
    g=None
    def b(q):
        nonlocal g; g=q if g is None else g.union(q)
    for s in (-1,1): b(kutu(-430,430,s*BY-20,s*BY+20,BZ,BZ+40).cut(kutu(-431,431,s*BY-17,s*BY+17,BZ+3,BZ+37)))
    for x in (-190,190):
        b(kutu(x-20,x+20,-BY+20,BY-20,BZ,BZ+40).cut(kutu(x-17,x+17,-BY+19,BY-19,BZ+3,BZ+37)))
        for s in (-1,1): b(kutu(x-20,x+20,s*BY-20,s*BY+20,BZ+40,P-8).cut(kutu(x-17,x+17,s*BY-17,s*BY+17,BZ+39,P-7)))
        b(kutu(x-22,x+22,-205,205,P-8,P))
    for x in (-190,190):
        for y in (-190,0,190): g=g.cut(silz(11,P-9,P+1,x,y))
    e('catisi',g,R['ANT'])
    sap=bic=kel=None; add=lambda t,q:q if t is None else t.union(q)
    for x,w,s in CAPA_AYAK:
        y=s*BY; ys=y+(-29 if s<0 else 29)
        kel=add(kel,kutu(x-25,x+25,*sorted((y+s*20,y+s*24)),BZ-14,BZ+54).union(kutu(x-25,x+25,*sorted((y+s*34,y+s*42)),BZ-14,BZ+54)))
        kel=kel.union(kutu(x-25,x+25,*sorted((y-s*20.2,y-s*26)),BZ-14,BZ+54))
        q=kutu(x-15,x+15,*sorted((y+s*24,y+s*34)),0,BZ+54)
        for z in (BZ-7,BZ+47): kel=kel.union(sily(8,*sorted((y-s*28,y+s*50)),x,z)); q=q.cut(sily(9,y-60,y+60,x,z))
        sap=add(sap,q)
        # kaz ayagi bicak: 4 mm, V bicim; ucu ileri (-Y)
        yb=y+s*29; v=cq.Workplane('XY').polyline([(x,yb-w*.45),(x+w/2,yb+w*.45),(x+w/2-32,yb+w*.45),(x,yb+5),(x-w/2+32,yb+w*.45),(x-w/2,yb+w*.45)]).close().extrude(4).translate((0,0,-CAPA_DERIN))
        v=v.union(kutu(x-15,x+15,yb-6,yb+6,-CAPA_DERIN,0)); bic=add(bic,v)
    e('kelepceleri',kel,R['YES'],tur='satin'); e('saplari',sap,R['CEL']); e('bicaklari',bic,R['CEL'],tur='satin')
