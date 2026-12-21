// Tanıtım sitesi (Bölüm 42). Önce: npm run site:build. Kullanım: node tests/e2e/site.js <ekran-görüntüsü-klasörü>
// Vercel'deki davranışı taklit eden küçük bir sunucu açar: temiz adresler (cleanUrls), site/vercel.json'daki yönlendirmeler ve başlıklar, 404.html.
const {chromium}=require('playwright');const http=require('http');const fs=require('fs');const path=require('path');
const S=process.argv[2];const KOK=path.join(__dirname,'../../site/dist');const V=JSON.parse(fs.readFileSync(path.join(__dirname,'../../site/vercel.json'),'utf8'));
const TUR={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.webp':'image/webp','.png':'image/png','.xml':'application/xml','.txt':'text/plain'};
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
const b=await chromium.launch();let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const sayfa=async(o={})=>{const p=await b.newPage({viewport:{width:o.w||390,height:o.h||844},deviceScaleFactor:1,colorScheme:o.koyu?'dark':'light',javaScriptEnabled:o.js!==false});
  // Canlı Supabase'e bağlanmadan boş destek bilgisiyle siteyi deterministik sınarız.
  await p.route('**/rest/v1/rpc/destek_bilgisi',r=>r.fulfill({status:200,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-allow-headers':'apikey, content-type','access-control-allow-methods':'POST, OPTIONS'},body:'{}'}));
  p.setDefaultTimeout(6000);const er=[];p.on('pageerror',e=>er.push(e.message));p.on('console',m=>{if(m.type()==='error')er.push(m.text())});return {p,er}};
const YOLLAR=['/','/ozellikler','/kooperatifler','/paketler','/sss','/hakkimizda','/iletisim','/kvkk','/kosullar','/gizlilik','/rehber','/rehber/kizginlik','/rehber/telefon-bildirimi'];
const UYG='https://app.agrovia.com.tr';

await t('Bütün sayfalar 360 px genişlikte yatay kaydırmasız açılır; tek H1, başlık, açıklama, hata yok',async()=>{const {p,er}=await sayfa({w:360});
  for(const y of YOLLAR){const r=await p.goto(A+y);if(r.status()!==200)throw new Error(y+' '+r.status());
    const d=await p.evaluate(()=>({gen:document.documentElement.scrollWidth,h1:document.querySelectorAll('h1').length,t:document.title,ac:document.querySelector('meta[name=description]')?.content||'',can:document.querySelector('link[rel=canonical]')?.href,
      altsiz:[...document.images].filter(i=>!i.hasAttribute('alt')).length}));
    if(d.gen>360)throw new Error(`${y} yatay kaydırma ${d.gen}`);if(d.h1!==1)throw new Error(`${y} H1 sayısı ${d.h1}`);if(!d.t||d.t.length>75)throw new Error(`${y} başlık: ${d.t}`);
    if(d.ac.length<50||d.ac.length>160)throw new Error(`${y} açıklama ${d.ac.length}`);if(!d.can?.startsWith('https://www.agrovia.com.tr'))throw new Error(`${y} canonical ${d.can}`);if(d.altsiz)throw new Error(`${y} alt metinsiz görsel`)}
  if(er.length)throw new Error(er.join(' | '));await p.close()});

await t('Ana sayfa (telefon): Ücretsiz dene, Önce örnekle dene ve giriş bağlantısı uygulamaya gider; ekran görüntüsü',async()=>{const {p,er}=await sayfa();await p.goto(A+'/');
  const h=await p.locator('.hero').getByRole('link',{name:/Ücretsiz dene/}).getAttribute('href');if(h!==UYG+'/kayit?kaynak=ana-giris')throw new Error(h);
  const g=await p.locator('.hero').getByRole('link',{name:'giriş yapın'}).getAttribute('href');if(g!==UYG+'/giris')throw new Error(g);
  // Sürüm 4.44: "Önce örnekle dene" hesap açmadan örnek çiftliği açar
  const o=await p.locator('.hero').getByRole('link',{name:/Önce örnekle dene/}).getAttribute('href');if(o!==UYG+'/ornek')throw new Error(o);
  await p.locator('.ust').getByRole('link',{name:'Ücretsiz dene'}).waitFor();
  if(S){await p.screenshot({path:S+'/site-ana-tel.png'});await p.screenshot({path:S+'/site-ana-tel-tam.png',fullPage:true})}
  if(er.length)throw new Error(er.join(' | '));await p.close()});

await t('Telefon menüsü açılır, sayfaya gider; dışarı dokununca kapanır',async()=>{const {p}=await sayfa();await p.goto(A+'/');
  await p.getByLabel('Menüyü aç').click();await p.locator('.menu-dar nav').getByRole('link',{name:'Paketler'}).click();await p.waitForURL(A+'/paketler');
  await p.getByLabel('Menüyü aç').click();await p.locator('.menu-dar nav').waitFor();await p.mouse.click(30,400);
  if(await p.locator('.menu-dar nav').isVisible())throw new Error('kapanmadı');await p.close()});

await t('Paket hesaplayıcı: 25 hayvan → Küçük, 30 → Orta (uygulamadaki kural), 500 → Kurumsal',async()=>{const {p,er}=await sayfa();await p.goto(A+'/paketler');
  for(const [n,ad] of [[25,'Küçük'],[30,'Orta'],[500,'Kurumsal']]){await p.getByLabel(/Kaç hayvanınız var/).fill(String(n));await p.getByRole('button',{name:'Göster'}).click();
    await p.getByText(`${n} hayvan için önerilen paket: ${ad}.`).waitFor();if(await p.locator('.paket.uygun').count()!==1||await p.locator('.paket.uygun h3').innerText()!==ad)throw new Error(ad)}
  await p.getByText(/şu an beta dönemindedir/).first().waitFor();if(S)await p.screenshot({path:S+'/site-paketler-tel.png',fullPage:true});
  if(er.length)throw new Error(er.join(' | '));await p.close()});

await t('Masaüstü (1280) ekran görüntüsü; geniş menü görünür; telefon gece modunda da site açık renkte kalır',async()=>{const {p,er}=await sayfa({w:1280,h:800});await p.goto(A+'/');
  await p.locator('.menu-genis').getByRole('link',{name:'Özellikler'}).waitFor();if(await p.getByLabel('Menüyü aç').isVisible())throw new Error('dar menü görünüyor');
  if(S){await p.screenshot({path:S+'/site-ana-masa.png'});await p.screenshot({path:S+'/site-ana-masa-tam.png',fullPage:true});
    await p.goto(A+'/ozellikler');await p.screenshot({path:S+'/site-ozellikler-masa.png',fullPage:true})}
  const k=await sayfa({w:390,koyu:true});await k.p.goto(A+'/');const bg=await k.p.evaluate(()=>getComputedStyle(document.body).backgroundColor);if(bg==='rgb(19, 18, 14)'||!/^rgb\(2[0-9]{2}, 2[0-9]{2}, 2[0-9]{2}\)$/.test(bg))throw new Error('açık değil '+bg);
  if(S)await k.p.screenshot({path:S+'/site-ana-koyu.png'});if(er.length||k.er.length)throw new Error([...er,...k.er].join(' | '));await p.close();await k.p.close()});

await t('SSS açılır kapanır; JavaScript kapalıyken de içerik ve bağlantılar çalışır',async()=>{const {p}=await sayfa({js:false});await p.goto(A+'/sss');
  await p.getByText('İnternet olmadan çalışır mı?').click();await p.getByText(/Şimdilik açılış ve kayıt için internet gerekir/).waitFor();
  await p.goto(A+'/');await p.getByText('Çiftliğinizin defteri artık cebinizde').waitFor();await p.close()});

await t('Kooperatifler sayfası: menüde, 3 rol, 6 özellik, bilgisayar çerçeveli ekranlar yükleniyor; ana sayfada kooperatif bölümü; SSS\'de Kooperatifler grubu',async()=>{const {p,er}=await sayfa({w:1280,h:800});await p.goto(A+'/');
  await p.locator('.menu-genis').getByRole('link',{name:'Kooperatifler'}).click();await p.waitForURL(A+'/kooperatifler');
  await p.getByRole('heading',{level:1,name:/Süt toplayan kooperatifin/}).waitFor();
  if(await p.locator('.rol-kart').count()!==3)throw new Error('rol sayısı');if(await p.locator('article.ozellik-satir').count()!==6)throw new Error('özellik sayısı');
  for(const ad of ['Kooperatif yöneticisi','Süt toplayıcı','Çiftçi (üye)'])await p.locator('.rol-kart h3',{hasText:ad}).waitFor();
  await p.getByText(/Kullanıcı adı ve şifreyle girer/).waitFor();
  const m=await p.locator('.hero').getByRole('link',{name:/İletişime geçin/}).getAttribute('href');if(m!=='/iletisim')throw new Error(m);
  const g=await p.locator('.hero').getByRole('link',{name:/Örnek paneli inceleyin/}).getAttribute('href');if(g!==UYG+'/ornek/kooperatif')throw new Error(g);
  for(let y=0;y<12000;y+=500){await p.evaluate(v=>scrollTo(0,v),y);await p.waitForTimeout(40)}await p.waitForTimeout(400);
  const bozuk=await p.evaluate(()=>[...document.images].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src));if(bozuk.length)throw new Error('yüklenmeyen görsel '+bozuk.join(','));
  if(await p.locator('.tarayici').count()!==3)throw new Error('tarayıcı çerçevesi');
  await p.getByText('Toplayıcı süt fiyatını veya parayı görür mü?').click();await p.getByText(/Fiyat, tutar ve cari hesaplar yalnız yöneticide/).waitFor();
  if(S)await p.screenshot({path:S+'/site-kooperatifler-masa.png',fullPage:true});
  await p.goto(A+'/');await p.locator('#kooperatifler').getByRole('link',{name:/Kooperatif paneli/}).click();await p.waitForURL(A+'/kooperatifler');
  await p.goto(A+'/sss');await p.getByRole('heading',{name:'Kooperatifler'}).waitFor();
  if(er.length)throw new Error(er.join(' | '));await p.close()});

await t('Rehber: bütün bilgi bankası yazıları listelenir ve açılır; uyarı notu var',async()=>{const {p}=await sayfa();await p.goto(A+'/rehber');
  const n=await p.locator('.rehber-kart').count();if(n<20)throw new Error('yazı sayısı '+n);await p.locator('.rehber-kart').first().click();
  await p.getByText(/veteriner muayenesinin ve resmî aşı programının yerini tutmaz/).first().waitFor();await p.close()});

await t('Telefon bildirimi rehberi: Rehber ve SSS bağlantıları, Android/iPhone adımları ve 4 soru',async()=>{const {p,er}=await sayfa({js:false,w:360});
  await p.goto(A+'/rehber');await p.getByRole('link',{name:/Telefona bildirim nasıl açılır/}).click();
  await p.waitForURL(A+'/rehber/telefon-bildirimi');await p.getByRole('heading',{level:1,name:'Telefona bildirim nasıl açılır?'}).waitFor();
  await p.getByRole('heading',{name:'Android telefonda'}).waitFor();await p.getByRole('heading',{name:/iOS 16.4/}).waitFor();
  await p.getByText(/Paylaş › Ana Ekrana Ekle seçeneğini seçin/).waitFor();await p.getByText(/Bu telefona anında bildir anahtarını açın/).waitFor();
  if(await p.locator('main details').count()!==4)throw new Error('SSS sayısı');
  await p.getByText('Bildirim gelmiyorsa ne yapmalıyım?').click();await p.getByText(/Telefonun Ayarlar › Bildirimler/).waitFor();
  if(await p.locator('main').getByRole('link',{name:'Agrovia’ya giriş yapın'}).getAttribute('href')!==UYG+'/giris')throw new Error('giriş adresi');
  await p.goto(A+'/sss');await p.getByRole('link',{name:/Adım adım bildirim rehberi/}).click();await p.waitForURL(A+'/rehber/telefon-bildirimi');
  if(er.length)throw new Error(er.join(' | '));await p.close()});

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
