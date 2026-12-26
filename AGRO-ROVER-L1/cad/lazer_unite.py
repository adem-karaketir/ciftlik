"""Lazer unitesi (0.12): SATIN ALINAN KAPALI lazer modulunun dis zarfi + mekanik koruma muhafazasi. Lazerin ici, optigi, surucusu cizilmez.
Ornek urun: L&A Rugged L&Aser. Brosur: 48 VDC 19 A, IP65, 55 lb, 4 x M10 flans, calisma alani 14 x 15,5 inc. Dis olcu 17 x 8 x 9 inc: arama sonucu, DOGRULANMADI.
Modul govdenin icinde, kopru levhasinin ustunde sabit durur. Alt muhafaza hizli baglanti plakasiyla iner kalkar.
Olcusu tahmin olanlar: flans payi, fisler, sogutucu, zemin anahtarlari. Calisma mesafesi brosurde YOK; yukseklik uretici yanitiyla kesinlesir."""
import cadquery as cq
MX,MY,MZ=203.2,431.8,228.6      # 8 x 17 x 9 inc
ALAN=(355.6,393.7)              # 14 x 15,5 inc; uzun kenar aracin boyunca varsayildi
SX,SY,ALT=245,225,40            # alt muhafaza yari olculeri ve sert kenarin yerden yuksekligi (asagidayken)
TX,TY=125,143                   # sabit ust baca yari olculeri; plakanin 300 x 300 acikligindan gecer
def ciz(h,dz,zk,zp,ust):
    "zk: kopru levhasinin ustu, zp: plakanin alti (dz dahil), ust: govde ustu"
    kutu,silx,sily,silz,ekle,R=(h[k] for k in ('kutu','silx','sily','silz','ekle','R'))
    def e(ad,s,*a,**k): ekle('21_lazer_'+ad,s,*a,**k)
    def bir(l):
        s=l[0]
        for t in l[1:]: s=s.union(t)
        return s
    kn=[(x,y) for x in (-70,70) for y in (-196,196)]      # 4 x M10 (yeri tahmin)
    m=kutu(-MX/2,MX/2,-MY/2,MY/2,zk,zk+12).union(kutu(-MX/2+6,MX/2-6,-MY/2+34,MY/2-34,zk+12,zk+MZ).edges('|Y').fillet(8))
    m=m.union(kutu(-MX/2+6,MX/2-6,-MY/2+34,MY/2-34,zk+12,zk+30))
    for x,y in kn: m=m.cut(silz(11,zk-1,zk+13,x,y))
    e('modulu_KAPALI_ticari',m,R['BEY'],kg=25,tur='satin')
    e('modul_civatalari',bir([silz(16,zk+12.05,zk+22,x,y).union(silz(9.8,zk-22,zk+12.05,x,y)).union(silz(18,zk-20,zk-10.05,x,y)) for x,y in kn]),R['CEL'],tur='satin')
    yy=-MY/2+34
    e('modul_fisleri',bir([sily(26,yy-42,yy-.05,x,z) for x,z in ((-55,zk+178),(-15,zk+178),(25,zk+178),(62,zk+178))]),R['SIY'],kg=.3,tur='satin')
    # sabit ust baca: modulun altindan plakanin icine kadar; isik gecirmez
    e('ust_bacasi',kutu(-TX,TX,-TY,TY,404,zk-10).cut(kutu(-TX+1.5,TX-1.5,-TY+1.5,TY-1.5,403,zk)).union(kutu(-TX,TX,-TY-14,TY+14,zk-11.5,zk-10).cut(kutu(-108,108,-TY+1.5,TY-1.5,zk-20,zk))).cut(bir([silz(20,zk-30,zk,x,y) for x,y in kn])),R['ANT'],'alu')
    # plaka ile baca arasi firca conta
    e('firca_conta',kutu(-149.5,149.5,-149.5,149.5,zp+.1,zp+7.9).cut(kutu(-TX-.5,TX+.5,-TY-.5,TY+.5,zp-1,zp+9)),R['SIY'],'plastik',tur='satin')
    # alt muhafaza: tavani plakaya civatali, dort yani kapali
    a=ALT+dz; g=kutu(-SX,SX,-SY,SY,a,zp-.05).cut(kutu(-SX+1.5,SX-1.5,-SY+1.5,SY-1.5,a-1,zp-2)).cut(kutu(-150,150,-150,150,zp-5,zp+1))
    for x in (-190,190):
        for y in (-190,0,190): g=g.cut(silz(11,zp-5,zp+1,x,y))
    e('alt_muhafaza',g,R['ANT'],'alu')
    et=kutu(-SX-4.1,SX+4.1,-SY-4.1,SY+4.1,a-34,a+30).cut(kutu(-SX-.1,SX+.1,-SY-.1,SY+.1,a-35,a+31))   # 4 mm kaucuk etek, yere oturur
    e('kaucuk_etek',et,R['SIY'],'lastik',tur='satin')
    e('etek_citasi',kutu(-SX-7.2,SX+7.2,-SY-7.2,SY+7.2,a+8,a+28).cut(kutu(-SX-4.2,SX+4.2,-SY-4.2,SY+4.2,a+7,a+29)),R['YES'],'alu')
    # dort kosede zemine degme anahtari: hepsi basili degilse modulun guvenlik girisi kesik (kablolu; yazilimsiz)
    za=[]
    for x in (-1,1):
        for y in (-1,1):
            X,Y=x*(SX-24),y*(SY-24); za.append(kutu(X-20,X+20,Y-20,Y+20,a+4,a+74).union(silz(12,a-34,a+4,X,Y)).union(silz(30,a-38,a-34,X,Y)))
    e('zemin_anahtarlari',bir(za),R['SAR'],kg=.6,tur='satin')
    e('LED_aydinlatma',bir([kutu(*sorted((s*(SX-1.6),s*(SX-18))),-120,120,zp-60,zp-50) for s in (-1,1)]),R['BEY'],kg=.3,tur='satin')
    # sivi sogutucu: brosur 500 W dis sogutma ister; urun secilmedi, yer tutucu
    ust+=4; dx=-128       # 0.14: tasiyici tepsinin ustunde, sola kaydi; saginda lazer kutusu (lazer_kutusu.py)
    c=kutu(-190,190,-470,-255,ust+12,ust+202).edges('|Z').fillet(12)
    for i in range(9): c=c.cut(kutu(-150,150,-471,-467,ust+35+i*17,ust+43+i*17))
    e('sogutucu_YER_TUTUCU',c.translate((dx,0,0)),R['GRI'],kg=12,tur='satin')
    e('sogutucu_ayaklari',bir([silz(24,ust+.05,ust+11.95,x+dx,y) for x in (-160,160) for y in (-440,-285)]),R['SIY'],'lastik',tur='satin')
