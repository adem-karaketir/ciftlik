// Tanıtım sitesi (Bölüm 42). Önce: npm run site:build. Kullanım: node tests/e2e/site.js <ekran-görüntüsü-klasörü>
// Vercel'deki davranışı taklit eden küçük bir sunucu açar: temiz adresler (cleanUrls), site/vercel.json'daki yönlendirmeler ve başlıklar, 404.html.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const S=process.argv[2];const KOK=path.join(__dirname,'../../site/dist');const V=JSON.parse(fs.readFileSync(path.join(__dirname,'../../site/vercel.json'),'utf8'));
const TUR={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.xml':'application/xml','.txt':'text/plain','.woff2':'font/woff2'};
const basliklar=V.headers.find(h=>h.source==='/(.*)').headers;
const sunucu=http.createServer((q,r)=>{const u=new URL(q.url,'http://x');let p=decodeURIComponent(u.pathname);
  for(const y of V.redirects){const re=new RegExp('^'+y.source.replace(/\/:yol\*/,'(?:/(.*))?')+'$');const m=p.match(re);
    if(m){const hedef=y.destination.replace('/:yol*',m[1]?'/'+m[1]:'')+u.search;r.writeHead(307,{Location:hedef});return r.end()}}
  if(p.endsWith('.html')&&p!=='/'){r.writeHead(308,{Location:p.slice(0,-5)});return r.end()}
  let f=path.join(KOK,p==='/'?'index.html':p);if(!fs.existsSync(f)||fs.statSync(f).isDirectory())f=f+'.html';
  const h={};for(const b of basliklar)if(b.key!=='Strict-Transport-Security')h[b.key]=b.key==='Content-Security-Policy'?b.value.replace('; upgrade-insecure-requests',''):b.value;
  if(!fs.existsSync(f)){r.writeHead(404,{...h,'Content-Type':TUR['.html']});return r.end(fs.readFileSync(path.join(KOK,'404.html')))}
  r.writeHead(200,{...h,'Content-Type':TUR[path.extname(f)]||'application/octet-stream'});r.end(fs.readFileSync(f))});
(async()=>{await new Promise(c=>sunucu.listen(5399,c));const A='http://localhost:5399';
// ana sayfanın telefondaki açılış geçişi ekran kartıyla çizilir; test bilgisayarında yazılımla benzetilir
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const sayfa=async(o={})=>{const p=await b.newPage({viewport:{width:o.w||390,height:o.h||844},deviceScaleFactor:1,colorScheme:o.koyu?'dark':'light',javaScriptEnabled:o.js!==false});
  p.setDefaultTimeout(6000);const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});return {p,er}};
const YOLLAR=['/','/ozellikler','/kooperatifler','/paketler','/sss','/hakkimizda','/iletisim','/kvkk','/kosullar','/gizlilik','/rehber','/rehber/kizginlik'];
const UYG='https://app.agrovia.com.tr';

await t('Bütün sayfalar 360 px genişlikte yatay kaydırmasız açılır; tek H1, başlık, açıklama, hata yok',async()=>{const {p,er}=await sayfa({w:360});
  for(const y of YOLLAR){const r=await p.goto(A+y);if(r.status()!==200)throw new Error(y+' '+r.status());
    const d=await p.evaluate(()=>({gen:document.documentElement.scrollWidth,h1:document.querySelectorAll('h1').length,t:document.title,ac:document.querySelector('meta[name=description]')?.content||'',can:document.querySelector('link[rel=canonical]')?.href,
      altsiz:[...document.images].filter(i=>!i.hasAttribute('alt')).length}));
    if(d.gen>360)throw new Error(`${y} yatay kaydırma ${d.gen}`);if(d.h1!==1)throw new Error(`${y} H1 sayısı ${d.h1}`);if(!d.t||d.t.length>75)throw new Error(`${y} başlık: ${d.t}`);
    if(d.ac.length<50||d.ac.length>160)throw new Error(`${y} açıklama ${d.ac.length}`);if(!d.can?.startsWith('https://www.agrovia.com.tr'))throw new Error(`${y} canonical ${d.can}`);if(d.altsiz)throw new Error(`${y} alt metinsiz görsel`)}
  if(er.length)throw new Error(er.join(' | '));await p.close()});

const hazir=p=>p.waitForFunction(()=>window.__agrovia);const git=(p,sec)=>p.locator(sec).evaluate(e=>scrollTo({top:e.getBoundingClientRect().top+scrollY-74,behavior:'instant'}));
await t('Ana sayfa (telefon): hesap açma, örnek ve giriş bağlantıları uygulamaya gider; menü açılır, Esc ile kapanır',async()=>{const {p,er}=await sayfa();await p.goto(A+'/');await hazir(p);
  for(const [yer,ad,h] of [['.hero','Ücretsiz hesap aç','/hosgeldiniz?kaynak=ana-giris'],['.hero','Örnek çiftliği gez','/ornek'],['header','Hesap aç','/hosgeldiniz?kaynak=ust-cubuk'],['.son','Ücretsiz hesap aç','/hosgeldiniz?kaynak=ana-son'],['.koop','Örnek kooperatifi gez','/ornek/kooperatif']]){
    const g=await p.locator(yer).getByRole('link',{name:ad,includeHidden:true}).getAttribute('href');if(g!==UYG+h)throw new Error(ad+' '+g)}
  await p.getByLabel('Menüyü aç').click();const g=await p.locator('#menu').getByRole('link',{name:'Giriş yap'}).getAttribute('href');if(g!==UYG+'/giris')throw new Error(g);
  await p.keyboard.press('Escape');await p.waitForTimeout(400);if(await p.locator('#menu').isVisible())throw new Error('menü kapanmadı');
  await p.getByLabel('Menüyü aç').click();await p.locator('#menu').getByRole('link',{name:'Paketler'}).click();await p.waitForURL(A+'/paketler');
  if(er.length)throw new Error(er.join(' | '));await p.close()});

await t('Ana sayfa (telefon): açılış ve bölüm geçişleri; süt, gebelik, kooperatif haritası, ekranlar, internet ve paket örnekleri çalışır',async()=>{const {p,er}=await sayfa();await p.goto(A+'/');await hazir(p);
  if(!await p.evaluate(()=>document.documentElement.classList.contains('sade')&&document.querySelectorAll('#duz>.p').length===4))throw new Error('telefon düzeni değil');
  if(S)await p.screenshot({path:S+'/site-ana-tel.png'});await p.evaluate(()=>scrollTo({top:innerHeight*.75,behavior:'instant'}));await p.locator('.hayvan.acik').waitFor();
  await git(p,'.sut');await p.waitForFunction(()=>document.querySelector('#s-top').textContent==='14.627 L');await p.locator('#gunsec').fill('10');if(await p.innerText('#s-top')!=='4.842 L')throw new Error('süt toplamı');
  await git(p,'.gebelik');await p.locator('#tarih').fill('2026-01-01');const d=await p.locator('.dur time').allInnerTexts();if(d.join('|')!=='10 Şubat 2026|12 Ağustos 2026|11 Ekim 2026 Pazar')throw new Error(d.join('|'));
  await git(p,'#harita');if(await p.locator('#harita #igne .kis').count())throw new Error('yönetici her çiftliği görmeli');await p.getByRole('button',{name:'Çiftçi',exact:true}).click();
  if(await p.locator('#harita #igne .kis').count()!==2||await p.locator('#harita #yollar .kis').count()!==2)throw new Error('çiftçide yalnız kendi yolu kalmalı');
  await p.getByRole('button',{name:'Süt toplayıcı'}).click();if(await p.locator('#rol-t .pr').first().innerText()!=='')throw new Error('toplayıcı para görüyor');if(S)await p.screenshot({path:S+'/site-ana-harita.png'});
  await git(p,'.uyg');await p.getByRole('button',{name:/^Süt/}).last().click();await p.locator('#ek img[src$="/sut.webp"]').waitFor();
  await git(p,'.dnm');await p.getByRole('button',{name:/Akşam sütünü kaydet/}).click();await p.getByText(/Telefona kaydedildi/).waitFor();await p.getByRole('switch').click();await p.getByText(/231 litre gönderildi/).waitFor();
  for(const [n,k] of [[20,'20 hayvana'],[21,'50 hayvana'],[150,'150 hayvana'],[300,'300 hayvana'],[301,'Daha büyük']]){await p.locator('#suru').fill(String(n));if(!(await p.locator('#pak .sen').innerText()).startsWith(k))throw new Error(n+' paket')}
  if(S)await p.screenshot({path:S+'/site-ana-tel-tam.png',fullPage:true});
  if(er.length)throw new Error(er.join(' | '));await p.close()});

await t('Dar ekranda dört bölüm de geçişle açılır, hareket tercihi ve yön değişimi izlenir',async()=>{
  const {p,er}=await sayfa({w:1024,h:1366});await p.goto(A+'/');await hazir(p);
  for(const ad of ['sut','gebelik','koop','uyg']){
    const sec='#duz .'+ad+' .m';
    await git(p,sec);
    await p.locator(sec+'.bolum-gorunur').waitFor();
    if(await p.locator(sec).evaluate(e=>getComputedStyle(e).animationName!=='bolum-girisi'))throw new Error(ad+' geçişi yok');
  }
  await p.emulateMedia({reducedMotion:'reduce'});
  if(await p.locator('#duz .uyg .m').evaluate(e=>getComputedStyle(e).animationName!=='none'))throw new Error('Hareket tercihi uygulanmadı');
  await p.setViewportSize({width:1024,height:768});
  await p.waitForSelector('#tuval .sut',{state:'attached'});
  if(er.length)throw new Error(er.join(' | '));await p.close();
});

await t('4K ekranda süt sahnesi açılır ve efektlerin piksel bütçesi korunur',async()=>{
  const {p,er}=await sayfa({w:3840,h:2160});await p.goto(A+'/');await hazir(p);
  await git(p,'#sut');await p.locator('.sut.acik').waitFor();
  for(const id of ['ms','kz']){
    if(await p.locator('#'+id).evaluate(e=>e.width*e.height>1920*1080))throw new Error(id+' çizim bütçesi');
  }
  if(er.length)throw new Error(er.join(' | '));await p.close();
});

await t('Ana sayfa (bilgisayar): geçişler kaydırmayla ilerler, içeriden bağlantı doğru bölüme gider; pencere daralınca telefon düzenine döner',async()=>{const {p,er}=await sayfa({w:1280,h:800});await p.goto(A+'/#kooperatif');await hazir(p);
  await p.locator('.koop.acik').waitFor();if(S)await p.screenshot({path:S+'/site-ana-masa-koop.png'});await p.locator('.koop').getByRole('link',{name:'Kooperatif paneli'}).click();await p.waitForURL(A+'/kooperatifler');
  await p.goto(A+'/');await hazir(p);for(const k of ['hayvan','sut','gebelik','uygulama']){await p.evaluate(k=>document.getElementById(k).scrollIntoView({behavior:'instant'}),k);await p.locator('.'+({uygulama:'uyg'}[k]||k)+'.acik').waitFor()}
  const bozuk=await p.evaluate(()=>[...document.querySelectorAll('#tuval .kat img')].filter(i=>!i.naturalWidth).length);if(bozuk)throw new Error('yüklenmeyen fotoğraf '+bozuk);
  await p.setViewportSize({width:390,height:844});await p.locator('html.sade #duz>.p').nth(3).waitFor();
  if(await p.locator('#duz>.p').count()!==4)throw new Error('telefon düzeni eksik');
  if(er.length)throw new Error(er.join(' | '));await p.close()});

await t('Ana sayfa: "Hareketi Azalt" açıkken yakınlaşma yok, sayfa düz açılır; ekran kartı çizimi yoksa da açılır',async()=>{
  const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));await p.goto(A+'/');await hazir(p);
  if(await p.getByText(/Geçişleri/).count())throw new Error('geçiş düğmesi kalkmalıydı');await p.evaluate(()=>scrollTo({top:innerHeight*.75,behavior:'instant'}));await p.locator('.hayvan.acik').waitFor();await c.close();
  const k=await sayfa();await k.p.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:g.call(this,t,...a)}});await k.p.goto(A+'/');await hazir(k.p);
  await k.p.evaluate(()=>scrollTo({top:innerHeight*.75,behavior:'instant'}));await k.p.locator('.hayvan.acik').waitFor();
  await git(k.p,'.uyg');await k.p.waitForSelector('#duz .uyg .m.bolum-gorunur');
  if(await k.p.locator('#ek .ilk').evaluate(e=>+getComputedStyle(e).opacity===0))throw new Error('uygulama görseli gizli');
  if(er.length||k.er.length)throw new Error([...er,...k.er].join(' | '));await k.p.close()});

await t('Diğer sayfalarda telefon menüsü açılır, sayfaya gider; dışarı dokununca kapanır',async()=>{const {p}=await sayfa();await p.goto(A+'/sss');await p.locator('.ust').getByRole('link',{name:'Ücretsiz dene'}).waitFor();
  await p.getByLabel('Menüyü aç').click();await p.locator('.menu-dar nav').getByRole('link',{name:'Paketler'}).click();await p.waitForURL(A+'/paketler');
  await p.getByLabel('Menüyü aç').click();await p.locator('.menu-dar nav').waitFor();await p.mouse.click(30,400);
  if(await p.locator('.menu-dar nav').isVisible())throw new Error('kapanmadı');await p.close()});

await t('Paket hesaplayıcı: 20 hayvan → Ücretsiz, 50 → Küçük, 51 → Orta, 500 → Kurumsal',async()=>{const {p,er}=await sayfa();await p.goto(A+'/paketler');
  for(const [n,ad] of [[20,'Ücretsiz'],[50,'Küçük'],[51,'Orta'],[500,'Kurumsal']]){await p.getByLabel(/Kaç hayvanınız var/).fill(String(n));await p.getByRole('button',{name:'Paketimi göster'}).click();
    await p.getByText(`${n} hayvan için önerilen paket: ${ad}.`).waitFor();if(await p.locator('.paket.uygun').count()!==1||await p.locator('.paket.uygun').getAttribute('data-ad')!==ad)throw new Error(ad)}
  await p.getByText(/Şu an beta/).first().waitFor();await p.getByText('149 TL').waitFor();await p.locator('label[for=donem-yil]').click();await p.getByText('1.490 TL').waitFor();if(await p.getByText('149 TL').isVisible())throw new Error('aylık fiyat kaldı');if(S)await p.screenshot({path:S+'/site-paketler-tel.png',fullPage:true});
  if(er.length)throw new Error(er.join(' | '));await p.close()});

await t('Masaüstü (1280) ekran görüntüsü; geniş menü görünür; telefon gece modunda da site açık renkte kalır',async()=>{const {p,er}=await sayfa({w:1280,h:800});await p.goto(A+'/');
  await hazir(p);await p.locator('#menu').getByRole('link',{name:'Özellikler'}).waitFor();if(await p.getByLabel('Menüyü aç').isVisible())throw new Error('dar menü görünüyor');
  if(S){await p.screenshot({path:S+'/site-ana-masa.png'});
    await p.goto(A+'/ozellikler');await p.screenshot({path:S+'/site-ozellikler-masa.png',fullPage:true})}
  const k=await sayfa({w:390,koyu:true});await k.p.goto(A+'/');const bg=await k.p.evaluate(()=>getComputedStyle(document.body).backgroundColor);if(bg==='rgb(19, 18, 14)'||!/^rgb\(2[0-9]{2}, 2[0-9]{2}, 2[0-9]{2}\)$/.test(bg))throw new Error('açık değil '+bg);
  if(S)await k.p.screenshot({path:S+'/site-ana-koyu.png'});if(er.length||k.er.length)throw new Error([...er,...k.er].join(' | '));await p.close();await k.p.close()});

await t('SSS açılır kapanır; JavaScript kapalıyken de içerik ve bağlantılar çalışır',async()=>{const {p}=await sayfa({js:false});await p.goto(A+'/sss');
  await p.getByText('İnternet olmadan çalışır mı?').click();await p.getByText(/Süt kayıtları telefonda saklanır, internet gelince/).waitFor();
  await p.getByText('Telefona bildirimi nasıl açarım (iPhone)?').click();await p.getByText(/Paylaş › Ana Ekrana Ekle deyin/).waitFor();
  await p.goto(A+'/');await p.getByText('Çiftliğin hafızası artık cebinizde').waitFor();for(const y of ['14.627 L','3.200 ₺','283. gün','29.100 ₺'])await p.getByText(y).waitFor();if(S)await p.screenshot({path:S+'/site-ana-betiksiz.png',fullPage:true});await p.close()});

await t('Kooperatifler sayfası: menüde, 3 rol, 9 özellik, bilgisayar çerçeveli ekranlar yükleniyor; ana sayfada kooperatif bölümü; SSS\'de Kooperatifler grubu',async()=>{const {p,er}=await sayfa({w:1280,h:800});await p.goto(A+'/');
  await hazir(p);await p.locator('#menu').getByRole('link',{name:'Kooperatifler'}).click();await p.waitForURL(A+'/kooperatifler');
  await p.getByRole('heading',{level:1,name:/Süt toplayan kooperatifin/}).waitFor();
  if(await p.locator('.rol-kart').count()!==3)throw new Error('rol sayısı');if(await p.locator('article.ozellik-satir').count()!==9)throw new Error('özellik sayısı');
  for(const ad of ['Kooperatif yöneticisi','Süt toplayıcı','Çiftçi (üye)'])await p.locator('.rol-kart h3',{hasText:ad}).waitFor();
  await p.getByText(/Kullanıcı adı ve şifreyle girer/).waitFor();
  const m=await p.locator('.hero').getByRole('link',{name:/İletişime geçin/}).getAttribute('href');if(m!=='/iletisim')throw new Error(m);
  const g=await p.locator('.hero').getByRole('link',{name:/Örnek paneli inceleyin/}).getAttribute('href');if(g!==UYG+'/ornek/kooperatif')throw new Error(g);
  for(let y=0;y<12000;y+=500){await p.evaluate(v=>scrollTo(0,v),y);await p.waitForTimeout(40)}await p.waitForTimeout(400);
  const bozuk=await p.evaluate(()=>[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src));if(bozuk.length)throw new Error('yüklenmeyen görsel '+bozuk.join(','));
  if(await p.locator('.tarayici').count()!==3)throw new Error('tarayıcı çerçevesi');
  await p.getByText('Toplayıcı süt fiyatını veya parayı görür mü?').click();await p.getByText(/Fiyat, tutar ve cari hesaplar yalnız yöneticide/).waitFor();
  if(S)await p.screenshot({path:S+'/site-kooperatifler-masa.png',fullPage:true});
  await p.goto(A+'/sss');await p.getByRole('heading',{name:'Kooperatifler'}).waitFor();
  if(er.length)throw new Error(er.join(' | '));await p.close()});

await t('Özellikler: toplu kayıt dört adımla, Agrovia\'nın farkı ve defter karşılaştırması görünür; yapay zekâ "Yakında" yazar, toplu aktarım artık yakında listesinde değil',async()=>{const {p,er}=await sayfa();await p.goto(A+'/ozellikler');
  if(await p.locator('#toplu .fark-adim li').count()!==4||await p.locator('#fark .fark-liste div').count()!==6||await p.locator('#fark tbody tr').count()!==5)throw new Error('madde sayısı');
  const yz=await p.locator('#yapay-zeka').innerText();if(await p.locator('.icindekiler a',{hasText:'Agrovia AI (yakında)'}).count()!==1||!/Yakında/.test(yz)||!/Örnek konuşma/.test(yz))throw new Error('yapay zekâ bölümü');if(S)await p.screenshot({path:S+'/site-ozellik-tel.png',fullPage:true});
  if(/toplu/i.test(await p.locator('.yakinda').innerText()))throw new Error('hâlâ yakında');if(er.length)throw new Error(er.join(' | '));await p.close()});

await t('Rehber: bütün bilgi bankası yazıları listelenir ve açılır; uyarı notu var',async()=>{const {p}=await sayfa();await p.goto(A+'/rehber');
  const n=await p.locator('.rehber-kart').count();if(n<20)throw new Error('yazı sayısı '+n);await p.locator('.rehber-kart').first().click();
  await p.getByText(/veteriner muayenesinin ve resmî aşı programının yerini tutmaz/).first().waitFor();await p.close()});

await t('Yasal metinler uygulamadakiyle aynı kaynaktan; çerez sayfası; alt bilgide resmî bağ yok notu',async()=>{const {p}=await sayfa();await p.goto(A+'/kvkk');
  await p.getByText(/6698 sayılı Kişisel Verilerin Korunması Kanunu/).waitFor();await p.getByText(/Sürüm \d+\.\d+ •/).waitFor();
  await p.goto(A+'/kosullar');await p.locator('main').getByRole('link',{name:'Aydınlatma Metni'}).click();await p.waitForURL(A+'/kvkk');
  await p.goto(A+'/gizlilik');await p.getByText(/takip çerezi kullanmaz/).waitFor();await p.getByText(/resmî bir bağı yoktur/).waitFor();await p.close()});

await t('Eski uygulama adresleri uygulamaya yönlenir (sorgu korunur); bilinmeyen adres 404; güvenlik başlıkları',async()=>{
  const al=(y)=>new Promise(c=>http.get(A+y,r=>{r.resume();c(r)}));
  for(const [y,h] of [['/giris',UYG+'/giris'],['/kayit?kaynak=x',UYG+'/kayit?kaynak=x'],['/sifre-belirle?code=abc',UYG+'/sifre-belirle?code=abc'],['/hayvanlar/12',UYG+'/hayvanlar/12'],['/ayarlar',UYG+'/ayarlar']]){
    const r=await al(y);if(r.statusCode!==307||r.headers.location!==h)throw new Error(`${y} → ${r.statusCode} ${r.headers.location}`)}
  const r=await al('/yok-boyle-sayfa');if(r.statusCode!==404)throw new Error('404 değil');
  const a=await al('/');if(!a.headers['content-security-policy']||a.headers['x-frame-options']!=='DENY')throw new Error('başlık yok')});

await t('404 sayfası: düğmeler kutunun içinde, sol kenara yapışık değil (Sürüm 4.44); kooperatif örnek paneli bağlantısı',async()=>{for(const w of [390,1280]){const {p}=await sayfa({w});await p.goto(A+'/yok-boyle-sayfa');
  const k=await p.getByRole('link',{name:'Ana sayfa',exact:true}).last().boundingBox();const h=await p.locator('main h1').boundingBox();
  if(!k||k.x<12||Math.abs(k.x-h.x)>2)throw new Error(`${w}: düğme x=${k&&k.x} başlık x=${h.x}`);
  if(S&&w===390)await p.screenshot({path:S+'/site-404.png'});await p.close()}
  const {p}=await sayfa();await p.goto(A+'/kooperatifler');const h=await p.locator('.hero').getByRole('link',{name:/Örnek paneli/}).getAttribute('href');if(h!==UYG+'/ornek/kooperatif')throw new Error(h);await p.close()});

await t('Sitemap ve robots: bütün sayfalar, 404 hariç',async()=>{const x=fs.readFileSync(path.join(KOK,'sitemap.xml'),'utf8');
  for(const y of YOLLAR)if(!x.includes(`<loc>https://www.agrovia.com.tr${y}</loc>`))throw new Error(y);if(x.includes('/404'))throw new Error('404 listede');
  if(!fs.readFileSync(path.join(KOK,'robots.txt'),'utf8').includes('Sitemap: https://www.agrovia.com.tr/sitemap.xml'))throw new Error('robots')});

await t('Ana sayfanın ilk yükü (telefon) 500 KB altında',async()=>{const {p}=await sayfa();await p.goto(A+'/',{waitUntil:'load'});await p.waitForTimeout(500);
  const top=await p.evaluate(()=>performance.getEntriesByType('navigation').concat(performance.getEntriesByType('resource')).reduce((t,e)=>t+e.decodedBodySize,0));if(top>500*1024)throw new Error((top/1024).toFixed(0)+' KB');console.log('   ilk yük',(top/1024).toFixed(0),'KB');await p.close()});

console.log(`${ok} geçti, ${fail} kaldı`);await b.close();sunucu.close()})();
