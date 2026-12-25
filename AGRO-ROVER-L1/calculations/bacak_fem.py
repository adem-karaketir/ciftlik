"""Bacak + kizak statik FEM (iz 1400, en acik konum): gmsh C3D10 + CalculiX. Calistir: python calculations/bacak_fem.py [eleman_mm]
Kaynakli govde, kapak, kizak ve aks TEK PARCA kabul edilir (civata, kaynak dikisi, rulman boslugu, temas yok). Teker yerine rijit kol vardir;
yuk lastigin yere degdigi noktadan verilir. Uc birim yuk cozulur, durumlar toplanir (lineer). Yorulma ve burkulma YOKTUR."""
import sys,subprocess,pathlib,tempfile,math,json
K=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(K.parent/'cad')); sys.argv=[sys.argv[0],*sys.argv[1:]]
from parametreler import *; import bacak_detay as B, cadquery as cq, numpy as np
h=float(sys.argv[1]) if len(sys.argv)>1 else 8; T=pathlib.Path(tempfile.mkdtemp())
ic=BACAK_IC(1400); hx=700; r=TEK_CAP/2; dl=30; UC=KIRIS_BOY/2      # kiris agzi
D={a:s for a,s,*_ in B.ciz(ic,0,-1,dl)}
kz=B.kutu(PIM_X[0],ic+BACAK_KAL-B.KAPAK,dl-25,dl+25,475,525).cut(B.kutu(PIM_X[0]-1,ic+BACAK_KAL-B.KAPAK+1,dl-20,dl+20,480,520))
s0=BACAK_IC(IZ_MIN)-PIM_X[1]
for i in range(30):
    x=ic-s0-i*IZ_ADIM/2
    if x>PIM_X[0]: kz=kz.cut(cq.Workplane('XY').center(x,dl).circle(6.25).extrude(100).translate((0,0,450)))
s=D['03_bacak_zincir_kutusu'].union(D['03_bacak_kapagi']).union(B.silx(178,ic-FREN_FL,ic,0,r).cut(B.silx(47,ic-FREN_FL-1,ic,0,r))).union(kz)
s=s.union(B.silx(47.2,ic-14,ic-2,0,r)).union(B.silx(47.2,ic+33,ic+45.05,0,r)).union(B.silx(25,ic-14,hx,0,r)).union(B.silx(32,ic-2,ic+10,0,r)).union(B.silx(80,hx-25,hx+25,0,r)).union(cq.Workplane('XY').box(50,60,r,centered=(True,True,False)).translate((hx,0,0)))
assert s.solids().size()==1; cq.exporters.export(s,str(T/'b.step'))
q=subprocess.run(['gmsh','-3','-order','2','-setnumber','Mesh.SecondOrderLinear','1','-nt','4','-format','inp','-clmax',str(h),'-clmin',str(h/3),'-o',str(T/'m.inp'),str(T/'b.step')],capture_output=True,text=True); assert q.returncode==0,q.stdout[-800:]
N={};E=[];mod=None;kal=[]
for l in (T/'m.inp').read_text().splitlines():
    if l.startswith('*'): mod='N' if l.upper().startswith('*NODE') else 'E' if 'C3D10' in l.upper() else None; continue
    v=[x for x in l.replace(' ','').split(',') if x]
    if mod=='N' and len(v)==4: N[int(v[0])]=tuple(map(float,v[1:]))
    elif mod=='E':
        kal+=map(int,v)
        while len(kal)>=11: E.append(kal[:11]); kal=kal[11:]
kul={n for e in E for n in e[1:]}; N={n:c for n,c in N.items() if n in kul}
sab=[n for n,c in N.items() if c[0]<=UC+.1 and abs(c[1]-dl)<25.1]; tab=[n for n,c in N.items() if c[2]<.01 and c[0]>hx-26]
o=['*NODE,NSET=HEP']+[f'{n},{c[0]:.6g},{c[1]:.6g},{c[2]:.6g}' for n,c in N.items()]+['*ELEMENT,TYPE=C3D10,ELSET=G']+[','.join(map(str,x)) for x in E]
o+=['*MATERIAL,NAME=S','*ELASTIC','210000,0.3','*SOLID SECTION,ELSET=G,MATERIAL=S','*NSET,NSET=UCN']+[f'{n},' for n in tab]+['*BOUNDARY']+[f'{n},1,3' for n in sab]
for d in (1,2,3): o+=['*STEP','*STATIC','*CLOAD,OP=NEW']+[f'{n},{d},{1000/len(tab):.8g}' for n in tab]+['*NODE PRINT,NSET=UCN','U','*EL PRINT,ELSET=G','S','*END STEP']
(T/'a.inp').write_text('\n'.join(o)+'\n'); q=subprocess.run(['ccx','a'],cwd=T,capture_output=True,text=True,env={'OMP_NUM_THREADS':'4','PATH':'/usr/bin:/bin'}); assert 'Job finished' in q.stdout,q.stdout[-1500:]
S=[];U=[];m=None
for l in (T/'a.dat').read_text().splitlines():
    if 'displacements' in l: m='U'; U.append([])
    elif 'stresses' in l: m='S'; S.append([])
    elif l.strip():
        v=l.split()
        if m=='U' and len(v)==4: U[-1].append([float(a) for a in v[1:]])
        elif m=='S' and len(v)==8: S[-1].append([float(a) for a in v])
S=[np.array(x) for x in S]; U=[np.array(x).mean(0) for x in U]
el={x[0]:np.mean([N[n] for n in x[1:5]],0) for x in E}; C=np.array([el[int(i)] for i in S[0][:,0]])
aks=(np.hypot(C[:,1],C[:,2]-r)<16.5); kol_=(C[:,0]>ic+45.2); bol={'Kızak':(C[:,0]<ic-15)&(C[:,0]>UC+8),'Gövde ve kapak':(C[:,0]>=ic-15)&~aks&~kol_,'Aks (Ø25)':aks&(C[:,0]<hx-26)}
Fz=320*9.81/4; rows=[]
DUR=(('Dört teker yerde, 2,5 kat',0,0,2.5*Fz),('Çapraz iki teker, 2,5 kat',0,0,5*Fz),('Yerinde dönüş: yan sürtünme + 1,5 kat',.6*1.5*Fz,0,1.5*Fz),('Dönüş, ters yön',-.6*1.5*Fz,0,1.5*Fz),('Teker çukura takılı, motor tepe torku',0,-1140,1.5*Fz))
for ad,fx,fy,fz in DUR:
    t=(fx*S[0][:,2:]+fy*S[1][:,2:]+fz*S[2][:,2:])/1000; a,b,c,d,f,g=t.T; vm=np.sqrt(.5*((a-b)**2+(b-c)**2+(c-a)**2)+3*(d*d+f*f+g*g)); u=(fx*U[0]+fy*U[1]+fz*U[2])/1000
    rows.append((ad,f'{np.linalg.norm(u):.2f}',*(f'{np.percentile(vm[k],99.9):.0f}' for k in bol.values()),*(f'{vm[k].max():.0f}' for k in bol.values())))
json.dump(dict(h=h,eleman=len(E),satir=rows),open(f'/tmp/claude-0/s/223073652202/scratchpad/bf_{h:g}.json','w'),ensure_ascii=False)
print(h,len(E),len(sab),len(tab)); [print(x) for x in rows]
