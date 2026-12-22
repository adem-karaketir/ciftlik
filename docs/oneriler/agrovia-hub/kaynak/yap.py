import re,base64,pathlib,json
K=pathlib.Path(__file__).parent;N=next(p/'node_modules' for p in K.parents if (p/'node_modules/lucide-react').exists())
b=lambda p:base64.b64encode(pathlib.Path(p).read_bytes()).decode()
js='\n'.join((K/'src'/f).read_text() for f in ['1veri.js','2cekirdek.js','3ekran.js','4sense.js','5kabuk.js'])
M=dict(tractor='tractor',building='building-2',truck='truck',stetho='stethoscope',cpu='cpu',home='house',cow='beef',layers='layers',baby='baby',milk='milk',scale='scale',heart='heart-pulse',wheat='wheat',wallet='wallet',package='package',chart='chart-column',users='users',calendar='calendar',flask='flask-conical',tag='tag',percent='percent',receipt='receipt-text',book='book-open',map='map',factory='factory',bell='bell',gauge='gauge',check='check',shield='shield-check',info='info',compass='compass',qr='qr-code',life='life-buoy',target='circle-dot',router='router',thermo='thermometer',drop='droplet',camera='camera',zap='zap',arrow='arrow-right',history='history',plus='plus',chev='chevron-right',down='chevron-down',back='arrow-left',clock='clock',cloudoff='cloud-off',alert='triangle-alert',moon='moon',battery='battery-medium',video='video',signal='signal',refresh='refresh-cw',grid='grip',menu='menu',spark='sparkles',x='x',key='key-round',settings='settings',user='user',out='log-out',play='play',lock='lock',send='send')
I={}
for k,f in M.items():
    t=(N/f'lucide-react/dist/esm/icons/{f}.js').read_text()
    I[k]=''.join('<%s %s/>'%(m[1],' '.join(f'{a}="{v}"' for a,v in re.findall(r'(\w+): "([^"]*)"',m[2]) if a!='key')) for m in re.finditer(r'\[\s*"(\w+)",\s*\{([^}]*)\}',t))
    assert I[k],k
F={p.stem:'data:image/webp;base64,'+b(p) for p in (K/'img').glob('*.webp') if p.stem!='ciftlik'}
js=js.replace('/*FOTO*/{}',json.dumps(F)).replace('/*IKON*/{}',json.dumps(I))
css=(K/'src/stil.css').read_text()
fd=N/'@fontsource-variable/inter/files'
ff=''.join("@font-face{font-family:Inter;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,%s) format('woff2');unicode-range:%s}"%(b(fd/f'inter-{n}-wght-normal.woff2'),u) for n,u in [('latin','U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215'),('latin-ext','U+0100-0130,U+0132-0151,U+0154-02BA,U+1E00-1E9F,U+20A0-20AB,U+20AD-20C0')])
h=f'''<!DOCTYPE html>
<html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><meta http-equiv="Content-Security-Policy" content="default-src 'none';img-src data:;font-src data:;style-src 'unsafe-inline';script-src 'unsafe-inline'"><title>Agrovia Hub önizleme</title><style>{ff}{css}</style></head>
<body><div id="uyg"></div><div id="kat"></div><div id="tur"></div><div id="tost" role="status" aria-live="polite"></div><script>
{js}
</script></body></html>'''
(K.parent/'agrovia-hub-onizleme.html').write_text(h);print(len(h)//1024,'KB')
