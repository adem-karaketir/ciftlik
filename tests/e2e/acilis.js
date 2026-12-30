// Açılış ekranı (Sürüm 5.35): yavaş internette uygulama dosyaları inmeden inekli ekran görünür, video oynar, ilk sayfa gelince kalkar.
// Hazırlık: npx vite build --outDir /tmp/acdist && npx vite preview --outDir /tmp/acdist --port 5398 --strictPort
// Kullanım: node tests/e2e/acilis.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const S=process.argv[2];
const CSP=JSON.parse(fs.readFileSync(path.join(__dirname,'../../vercel.json'),'utf8')).headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
const U='http://localhost:5398';
(async()=>{const b=await chromium.launch();let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const ac=async(ayar={},bekletme=2500)=>{const c=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block',...ayar});const p=await c.newPage();p.setDefaultTimeout(15000);p.ihlal=[];p.istek=[];
  await p.exposeFunction('__csp',s=>p.ihlal.push(s));await p.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>window.__csp(e.violatedDirective+' '+e.blockedURI)));
  p.on('request',r=>p.istek.push(r.url()));
  await p.route(U+'/**',async r=>{const q=r.request();if(q.resourceType()==='document'){const y=await r.fetch();return r.fulfill({response:y,headers:{...y.headers(),'content-security-policy':CSP}})}
    if(/\/assets\/.*\.(js|css)$/.test(q.url())){if(bekletme===Infinity)return;await new Promise(s=>setTimeout(s,bekletme))}return r.continue()});
  return p};
const git=p=>p.goto(U+'/',{waitUntil:'commit'});
const kare=(p,ad)=>S&&p.screenshot({path:`${S}/acilis-${ad}.png`});
const videoVar=p=>p.evaluate(()=>!!document.querySelector('#acilis video'));
await t('Stil ve kod inmeden fotoğraf görünür, video oynar, güvenlik kuralına takılmaz',async()=>{const p=await ac();await git(p);await p.waitForTimeout(900);
  const boya=await p.evaluate(()=>performance.getEntriesByName('first-contentful-paint')[0]?.startTime);if(!(boya<1500))throw new Error('ilk görüntü '+boya);
  await p.locator('#acilis video.oynuyor').waitFor({timeout:1500});await kare(p,'telefon');
  const z=await p.evaluate(()=>document.querySelector('#acilis video').currentTime);await p.waitForTimeout(300);if(!(await p.evaluate(()=>document.querySelector('#acilis video').currentTime)>z))throw new Error('video durmuş');
  await p.locator('.krs-foto').waitFor();await p.locator('#acilis').waitFor({state:'detached',timeout:1500});await kare(p,'sonra');if(p.ihlal.length)throw new Error(p.ihlal.join(' | '))});
await t('Hareketi azalt açıksa video inmez, fotoğraf kalır',async()=>{const p=await ac({reducedMotion:'reduce'});await git(p);await p.waitForTimeout(900);await p.locator('#acilis-kare img').first().waitFor();await p.locator('#acilis-kare img[src*="inek-2.webp"]').waitFor();if(await videoVar(p)||p.istek.some(u=>/\.(webm|mp4)$/.test(u)))throw new Error('video indi')});
await t('Çok yavaş bağlantıda ve veri tasarrufunda video inmez',async()=>{for(const d of [{effectiveType:'3g'},{effectiveType:'4g',saveData:true}]){const p=await ac();await p.addInitScript(d=>Object.defineProperty(navigator,'connection',{value:d}),d);await git(p);await p.waitForTimeout(700);if(await videoVar(p)||p.istek.some(u=>u.includes('/acilis/')))throw new Error('indi: '+JSON.stringify(d))}});
await t('Net fotoğraf geç inerse (iPhone hız bildirmez) video başlamaz, net fotoğraf kalır',async()=>{const p=await ac({},4000);await p.addInitScript(()=>Object.defineProperty(navigator,'connection',{value:undefined}));await p.route('**/acilis/inek-2.webp',async r=>{await new Promise(s=>setTimeout(s,1200));return r.continue()});await git(p);await p.locator('#acilis-kare img[src*="inek-2.webp"]').waitFor();await p.waitForTimeout(500);if(await videoVar(p))throw new Error('video indi');
  const w=await p.evaluate(()=>document.querySelector('#acilis-kare img[src*="inek-2.webp"]').naturalWidth);if(w<1080)throw new Error('fotoğraf küçük '+w)});
await t('Dosyalar 8 saniyede inmezse "İnternet yavaş" yazısı çıkar',async()=>{const p=await ac({},Infinity);await git(p);await p.locator('#acilis-kare img').first().waitFor();if(await p.locator('#acilis-yavas').isVisible())throw new Error('erken');await p.locator('#acilis-yavas').waitFor({timeout:10000});await kare(p,'yavas')});
await t('Bilgisayar ve yan telefon ekranı',async()=>{for(const [ad,w,h] of [['bilgisayar',1366,768],['yan',844,390]]){const p=await ac({viewport:{width:w,height:h}});await git(p);await p.locator('#acilis video.oynuyor').waitFor({timeout:2000});await kare(p,ad);if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('taşma')}});
console.log(`\n${ok} geçti, ${fail} düştü`);await b.close();process.exit(fail?1:0)})();
