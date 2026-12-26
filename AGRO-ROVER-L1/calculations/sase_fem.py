"""Ana sase statik FEM: gmsh (C3D10) + CalculiX. Calistir: python calculations/sase_fem.py [eleman_mm]
0.5: sase sigma 40x40 (Ix 9,26 cm4, W 4,63 cm3). Kanalli kesit yerine ayni Ix'li kutu (40x40x2,65, E 70 GPa) cozulur:
sehim ve global egilme gerilmesi esdegerdir; kanal dudagi, civata ve kose baglantisi yerel gerilmesi bu modelde YOKTUR (elle bakildi).
Yuk 2,5 kat dinamik. Kaynak dikisi, burkulma ve yorulma bu analizde YOKTUR."""
import subprocess,re,sys,pathlib,tempfile,math
K=pathlib.Path(__file__).resolve().parent; sys.path.insert(0,str(K.parent/'cad')); from parametreler import *
h=float(sys.argv[1]) if len(sys.argv)>1 else 10; T=pathlib.Path(tempfile.mkdtemp())
import cadquery as cq
def kut(x0,x1,y0,y1): return cq.Workplane('XY').box(x1-x0,y1-y0,RAY,centered=False).translate((x0,y0,RAY_Z))
_t=2.65; _s=None
for x in (-RAY_X,RAY_X): q=kut(x-20,x+20,-RAY_BOY/2,RAY_BOY/2); _s=q if _s is None else _s.union(q)
for y in (*TRAVERS_Y,-DINGIL/2,DINGIL/2): _s=_s.union(kut(-RAY_X+20,RAY_X-20,y-20,y+20))
def ic_(x0,x1,y0,y1): return cq.Workplane('XY').box(x1-x0,y1-y0,RAY-2*_t,centered=False).translate((x0,y0,RAY_Z+_t))
for x in (-RAY_X,RAY_X): _s=_s.cut(ic_(x-20+_t,x+20-_t,-RAY_BOY/2-1,RAY_BOY/2+1))
for y in (*TRAVERS_Y,-DINGIL/2,DINGIL/2): _s=_s.cut(ic_(-RAY_X+20,RAY_X-20,y-20+_t,y+20-_t))
cq.exporters.export(_s,str(T/'es.step'))
subprocess.run(['gmsh','-3','-order','2','-format','inp','-clmax',str(h),'-clmin',str(h/2),'-o',str(T/'m.inp'),str(T/'es.step')],check=True,capture_output=True)
N,E={},[]; mod=None; kal=[]
for l in (T/'m.inp').read_text().splitlines():
    if l.startswith('*'):
        mod='N' if l.upper().startswith('*NODE') else ('E' if 'C3D10' in l.upper() else None); continue
    v=[x for x in l.replace(' ','').split(',') if x]
    if mod=='N' and len(v)==4: N[int(v[0])]=tuple(map(float,v[1:]))
    elif mod=='E':
        kal+=map(int,v)
        if len(kal)>=11: E.append(kal[:11]); kal=kal[11:]
kul={n for e in E for n in e[1:]}; N={n:c for n,c in N.items() if n in kul}
RU=RAY_Z+RAY; e=.01
ust=lambda y0,y1:[n for n,(x,y,z) in N.items() if abs(z-RU)<e and y0<=y<=y1 and abs(abs(x)-RAY_X)<=RAY/2+e]
arka=[n for n,(x,y,z) in N.items() if abs(z-RAY_Z)<e and abs(y-DINGIL/2)<=20+e and abs(abs(x)-RAY_X)<=20+e]
on=[n for n,(x,y,z) in N.items() if abs(y+DINGIL/2)<=20+e and abs(x)<=45]
k=2.5*9.81; yuk=[('batarya',50*k,ust(BAT_Y0,580)),('elektronik',14*k,ust(-550,-300)),('modul+kaldirma',60*k,ust(-225,225)),('govde+sensor',16*k,ust(-580,580))]
o=['*NODE,NSET=HEP']+[f'{n},{c[0]:.6g},{c[1]:.6g},{c[2]:.6g}' for n,c in N.items()]+['*ELEMENT,TYPE=C3D10,ELSET=G']+[','.join(map(str,x)) for x in E]
o+=['*NSET,NSET=MES']+[f'{n},' for n in sorted(set(arka+on))]+['*MATERIAL,NAME=S','*ELASTIC','70000,0.33','*SOLID SECTION,ELSET=G,MATERIAL=S','*BOUNDARY']+[f'{n},1,3' for n in arka]+[f'{n},1' for n in on]+[f'{n},3' for n in on]+['*STEP','*STATIC,SOLVER=SPOOLES','*CLOAD']
for ad,F,ns in yuk: assert ns,ad; o+=[f'{n},3,{-F/len(ns):.8g}' for n in ns]
o+=['*NODE PRINT,NSET=HEP','U','*EL PRINT,ELSET=G','S','*NODE PRINT,NSET=MES,TOTALS=ONLY','RF','*END STEP']
(T/'a.inp').write_text('\n'.join(o)+'\n'); q=subprocess.run(['ccx','a'],cwd=T,capture_output=True,text=True,env={'OMP_NUM_THREADS':'2','PATH':'/usr/bin:/bin'})
assert 'Job finished' in q.stdout,q.stdout[-1500:]
um=0; vm=[]; m=None; rf=''; el={x[0]:x[1:5] for x in E}
for l in (T/'a.dat').read_text().splitlines():
    if 'displacements' in l: m='U'
    elif 'stresses' in l: m='S'
    elif 'total force' in l: m='R'
    else:
        v=l.split()
        if m=='U' and len(v)==4: um=max(um,math.sqrt(sum(float(a)**2 for a in v[1:])))
        elif m=='S' and len(v)==8:
            a,b,c,d,f,g=map(float,v[2:]); s=math.sqrt(.5*((a-b)**2+(b-c)**2+(c-a)**2)+3*(d*d+f*f+g*g)); vm.append((s,int(v[0])))
        elif m=='R' and len(v)==3: rf=float(v[2]); m=None
vm.sort(); top=sum(y[1] for y in yuk); mx,en=vm[-1]; c=[sum(N[n][i] for n in el[en])/4 for i in range(3)]
r=f"| {h:g} | {len(E)} | {top:.0f} / {rf:.0f} | {um:.2f} | {mx:.0f} ({c[0]:.0f}, {c[1]:.0f}, {c[2]:.0f}) | {vm[int(len(vm)*.999)][0]:.0f} | {150/mx:.1f} |"
print(r)
