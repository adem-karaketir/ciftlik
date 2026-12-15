# Sürüm 4.33: SECURITY DEFINER yetki taraması. Depo kökünde çalıştırın: python3 scripts/guvenlik/yetki_tarama.py
# Her işlevin son tanımını ve authenticated yetkisini migrations klasöründen çıkarır; yetki kontrolü görünmeyenleri listeler.
import re,glob,os,json
F={}  # name(argtypes) -> dict
fre=re.compile(r'create\s+(?:or\s+replace\s+)?function\s+public\.(\w+)\s*\((.*?)\)\s*returns(.*?)\$(\w*)\$(.*?)\$\4\$',re.S|re.I)
def sig(args):
    a=[]
    for x in re.split(r',(?![^()]*\))',args):
        x=re.sub(r'\bdefault\b.*','',x.strip(),flags=re.I).strip()
        if not x: continue
        t=x.split()
        if t[0].lower() in('in','out','inout'): t=t[1:]
        a.append(' '.join(t[1:]).lower() if len(t)>1 else t[0].lower())
    return ','.join(a)
for path in sorted(glob.glob('supabase/migrations/*.sql')):
    s=open(path).read()
    s2=re.sub(r'--[^\n]*','',s)
    events=[]
    for m in fre.finditer(s2):
        events.append((m.start(),'def',m))
    for m in re.finditer(r'(grant|revoke)\s+(?:all|execute)\s+on\s+function\s+public\.(\w+)\s*\(([^)]*)\)\s+(?:to|from)\s+([^;]+);',s2,re.I):
        events.append((m.start(),'acl',m))
    for m in re.finditer(r'drop\s+function\s+if\s+exists\s+public\.(\w+)\s*\(([^)]*)\)',s2,re.I):
        events.append((m.start(),'drop',m))
    for pos,k,m in sorted(events,key=lambda e:e[0]):
        if k=='def':
            n=m.group(1); key=n+'('+sig(m.group(2))+')'
            head=m.group(3); body=m.group(5)
            old=F.get(key,{})
            F[key]={'definer':bool(re.search(r'security\s+definer',head,re.I)),'body':body,'file':os.path.basename(path),'auth':old.get('auth',True)}  # default PUBLIC execute
        elif k=='acl':
            n=m.group(2); key=n+'('+','.join(x.strip().lower() for x in m.group(3).split(',') if x.strip())+')'
            who=m.group(4).lower()
            if key in F and ('authenticated' in who or 'public' in who):
                F[key]['auth']= m.group(1).lower()=='grant'
        else:
            key=m.group(1)+'('+','.join(x.strip().lower() for x in m.group(2).split(',') if x.strip())+')'
            F.pop(key,None)
chk=re.compile(r'(auth\.uid\(\)|_sart\(|_mi\(|_sahip_ciftlik|farm_members|kooperatif_yetkilileri|_ben\b|_benim|current_user|is_member|uye_mi|sahip_mi|yonetici_mi|_koop_rol)',re.I)
L=[(k,v) for k,v in F.items() if v['definer'] and v['auth']]
yok=[(k,v['file']) for k,v in L if not chk.search(v['body'])]
print(len(F),'işlev,',len(L),'definer+authenticated;',len(yok),'kontrolsüz görünen')
for k,f in sorted(yok): print(' ',k,f)
json.dump({k:{'file':v['file'],'kontrol':bool(chk.search(v['body']))} for k,v in L},open('/dev/null','w'),ensure_ascii=False,indent=1)
print('--- parametre kontrolü')
for k,v in sorted(L):
    b=v['body']
    for prm in ('p_farm','p_koop'):
        if re.search(r'\b'+prm+r'\b',k+b) and prm in b:
            if not re.search(r'(_mi|_sart|_hedef|sahip_mi|uye_mi|yonetici_mi|kooperatif_yetkili\w*)\s*\(\s*'+prm+r'\b',b) and not re.search(r'farm_members[^;]*'+prm,b,re.S):
                print('  ?',k,prm,v['file'])
