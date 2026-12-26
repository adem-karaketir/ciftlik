"""Kucuk sema cizici: her sembol hem cizilir hem devre listesine (D) girer. Boylece denetlenen devre, cizilen devredir."""
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle,Circle,Polygon
W,H=420,297; D=[]; SAYFA=[]          # D: (tur, etiket, uc1, uc2, kosul)
class Sayfa:
    def __init__(s,no,ad,toplam=8,surum='elektrik şeması 0.16'):
        s.no=no; s.f=plt.figure(figsize=(W/25.4,H/25.4)); s.a=s.f.add_axes([0,0,1,1]); s.a.set_xlim(0,W); s.a.set_ylim(0,H); s.a.axis('off'); s.tel=[]; s.uc=[]; s.yazi=[]; s.etiket={}
        s.a.add_patch(Rectangle((8,8),W-16,H-16,fill=False,lw=1)); s.a.add_patch(Rectangle((W-158,8),150,20,fill=False,lw=.8)); s.a.plot([W-158,W-8],[18,18],'k',lw=.5)
        s.y(W-155,23,ad,9,b=1); s.y(W-155,13,f'AGRO ROVER L1 · {surum} · ÖN TASARIM',6.5); s.y(W-11,13,f'Sayfa {no}/{toplam}',7,ha='right'); SAYFA.append(s)
    def y(s,x,y,t,b_=6.5,ha='left',va='center',b=0,c='k',**k): t_=s.a.text(x,y,t,fontsize=b_,ha=ha,va=va,color=c,fontweight='bold' if b else None,**k); s.yazi.append(t_); return t_
    def hat(s,p,lw=.9,c='k',ls='-'): s.a.plot([q[0] for q in p],[q[1] for q in p],c=c,lw=lw,ls=ls,solid_capstyle='round')
    def t(s,net,*p,no=None,kalin=False,c='k'):
        "iletken; no=(x,y) verilirse tel adi yazilir"
        s.hat(p,1.8 if kalin else .9,c); s.tel+=[(net,a,b) for a,b in zip(p,p[1:])]
        if no: s.y(no[0],no[1],net,5.5,c='#1a55a8')
    def nokta(s,x,y): s.a.add_patch(Circle((x,y),.8,color='k'))
    def git(s,net,x,y,yon,nere):
        "baska sayfaya giden uc"
        s.uc.append((net,(x,y))); s.etiket.setdefault(net,[]).append((x,y)); d={'sag':(1,'left'),'sol':(-1,'right')}[yon]
        s.a.add_patch(Polygon([(x,y),(x+d[0]*2.5,y+1.6),(x+d[0]*2.5,y-1.6)],fill=False,lw=.8)); s.y(x+d[0]*3.5,y,f'{net}  → {nere}' if yon=='sag' else f'{nere} ←  {net}',5.8,ha=d[1],c='#1a55a8')
    def e(s,tur,ad,x,y,n1,n2,yat=False,not_='',h=12,kosul=None,yaz=None):
        P=(lambda a,b:(x+a,y+b)) if yat else (lambda a,b:(x+b,y-a)); L=lambda *q,**k:s.hat([P(*i) for i in q],**k)
        if tur in('NO','NC','Q'): L((0,0),(4,0)); L((8.5,0),(h,0))
        if tur=='NO': L((8.5,0),(3.2,-3.4))
        if tur=='NC': L((8.5,0),(3.2,2.6)); L((4,0),(4,2.6))
        if tur=='Q': s.a.add_patch(Rectangle((min(P(4,-2.5)[0],P(8.5,2.5)[0]),min(P(4,-2.5)[1],P(8.5,2.5)[1])),*((4.5,5) if yat else (5,4.5)),fill=False,lw=.9)); q=P(6.25,0); s.y(q[0],q[1],'T',5,ha='center')
        if tur in('F','R','BOBIN','FREN'):
            a0,a1,g={'F':(3,9,1.3),'R':(2.5,9.5,1.8),'BOBIN':(3.5,8.5,4.2),'FREN':(3.5,8.5,4.2)}[tur]; L((0,0),(h if tur=='F' else a0,0)); L((a1,0),(h,0)); L((a0,-g),(a1,-g),(a1,g),(a0,g),(a0,-g))
            if tur=='FREN': L((a0,-g),(a1,g))
        if tur=='V': L((0,0),(3.5,0)); L((8.5,0),(h,0)); L((3.5,-1.6),(8.5,-1.6),(8.5,1.6),(3.5,1.6),(3.5,-1.6)); L((9.6,-2.8),(2.6,2.4))
        if tur=='DIYOT': L((0,0),(h,0)); L((4,-2),(4,2),(8,0),(4,-2)); L((8,-2),(8,2))
        if tur in('M','H'): L((0,0),(2,0)); L((10,0),(h,0)); s.a.add_patch(Circle(P(6,0),4,fill=False,lw=.9)); q=P(6,0); s.y(q[0],q[1],'M' if tur=='M' else '⊗',7,ha='center')
        s.uc+=[(n1,P(0,0)),(n2,P(h,0))]; D.append((tur,ad,n1,n2,kosul))
        yz=yaz or ad
        if yat: s.y(x+6,y+5.6,yz,6.2,ha='center',b=1); not_ and s.y(x+6,y-5.2,not_,5,ha='center',va='top')
        else: s.y(x-5.4,y-5.8 if not not_ else y-4.2,yz,6.2,ha='right',b=1); not_ and s.y(x-5.4,y-6.4,not_,5,ha='right',va='top')
    def kutu(s,ad,x,y,g,h,uclar,not_='',renk='none',yb=7.5):
        "uclar: (kenar L/R/T/B, konum, net, uc adi)"
        s.a.add_patch(Rectangle((x,y),g,h,fc=renk,ec='k',lw=1.1)); s.y(x+g/2,y+h/2+(2.6 if not_ else 0),ad,yb,ha='center',b=1); not_ and s.y(x+g/2,y+h/2-.4,not_,5.4,ha='center',va='top')
        for k,q,net,u in uclar:
            p={'L':(x,q),'R':(x+g,q),'T':(q,y+h),'B':(q,y)}[k]; s.uc.append((net,p)); D.append(('UC',ad,net,u,None))
            d={'L':(1,0,'left'),'R':(-1,0,'right'),'T':(0,-2.2,'center'),'B':(0,2.2,'center')}[k]; u and s.y(p[0]+d[0],p[1]+d[1],u,5,ha=d[2])
    def sifir(s,x,y,net='0V'):
        s.uc.append((net,(x,y))); s.etiket.setdefault(net,[]).append((x,y)); s.hat([(x-3,y),(x+3,y)],1.6); s.y(x+3.8,y,net,5.2)
def erc():
    "cizim denetimi: bagsiz uc, farkli tellerin degmesi, bir telin kopuk parcalari, yazi cakismasi"
    h=[]; on=lambda p,a,b:min(a[0],b[0])-.01<=p[0]<=max(a[0],b[0])+.01 and min(a[1],b[1])-.01<=p[1]<=max(a[1],b[1])+.01
    for s in SAYFA:
        for n,p in s.uc:
            if not any(m==n and on(p,a,b) for m,a,b in s.tel) and not any(m==n and q is not p and abs(q[0]-p[0])+abs(q[1]-p[1])<.02 for m,q in s.uc): h.append(f's{s.no} bagsiz uc {n} {p}')
            h+=[f's{s.no} yanlis tele degen uc {n}/{m} {p}' for m,a,b in s.tel if m!=n and on(p,a,b)]
        for i,(n,a,b) in enumerate(s.tel):
            if a[0]!=b[0] and a[1]!=b[1]: h.append(f's{s.no} egik tel {n}')
            for m,c,d in s.tel[i+1:]:
                if m!=n and any((on(q,c,d)) for q in (a,b)) or m!=n and any(on(q,a,b) for q in (c,d)): h.append(f's{s.no} degen teller {n}/{m} {a}{b}')
        for n in {t[0] for t in s.tel}:
            P=[('t',a,b) for m,a,b in s.tel if m==n]; E={tuple(q) for q in s.etiket.get(n,[])}; g=list(range(len(P)))
            def k(i):
                while g[i]!=i: i=g[i]
                return i
            for i,(_,a,b) in enumerate(P):
                for j,(_,c,d) in enumerate(P[:i]):
                    if on(a,c,d) or on(b,c,d) or on(c,a,b) or on(d,a,b): g[k(i)]=k(j)
            gr={k(i) for i in range(len(P))}
            if len(gr)>1:
                for r in gr:
                    if not any(on(e,P[i][1],P[i][2]) for e in E for i in range(len(P)) if k(i)==r): h.append(f's{s.no} kopuk tel {n} {P[r][1]}')
        R=s.f.canvas.get_renderer(); inv=s.a.transData.inverted(); B=[(t.get_text(),t.get_window_extent(R).transformed(inv)) for t in s.yazi if t.get_text()]
        for i,(t,b) in enumerate(B):
            if b.x0<8 or b.x1>W-8 or b.y0<8 or b.y1>H-8: h.append(f's{s.no} yazi tasiyor "{t[:40]}"')
            for u,c in B[i+1:]:
                if min(b.x1,c.x1)-max(b.x0,c.x0)>.3 and min(b.y1,c.y1)-max(b.y0,c.y0)>.3: h.append(f's{s.no} yazi ustuste "{t[:25]}" / "{u[:25]}"')
            for n,p,q in s.tel:
                if min(b.x1,max(p[0],q[0]))-max(b.x0,min(p[0],q[0]))>=0 and min(b.y1-.3,max(p[1],q[1]))-max(b.y0+.3,min(p[1],q[1]))>=0: h.append(f's{s.no} yazi tel ustunde "{t[:30]}" ({n})'); break
    return h
