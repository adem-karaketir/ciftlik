// Sürüm 4.34: Güvenlik başlığı (CSP). vercel.json'daki kural üretim derlemesine (vite preview :5399) eklenir; uygulamanın başlıca
// ekranlarında tarayıcı bir şeyi engellerse (securitypolicyviolation) test düşer.
// Hazırlık: npx vite build --outDir /tmp/claude-0/dist_csp && npx vite preview --outDir /tmp/claude-0/dist_csp --port 5399 --strictPort
// Kullanım: node tests/e2e/csp.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const S=process.argv[2];
const koopGit=async(n,ad)=>{const l=n.getByRole('link',{name:ad});if(!(await l.isVisible()))await n.getByRole('button',{name:'Diğer'}).click();await l.click()};
const V=JSON.parse(fs.readFileSync(path.join(__dirname,'../../vercel.json'),'utf8'));
const CSP=V.headers[0].headers.find(h=>h.key==='Content-Security-Policy').value;
const U='http://localhost:5399';
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const c=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const ihlal=[];await c.exposeFunction('__csp',(s)=>ihlal.push(s));
await c.addInitScript(()=>{document.addEventListener('securitypolicyviolation',e=>window.__csp(e.violatedDirective+' '+e.blockedURI));
  try{localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}catch{}});
// sayfa (HTML) yanıtlarına CSP eklenir; dış adresler sahte yanıtla karşılanır (ağ yok), yine de CSP'ye takılırsa ihlal yakalanır
await c.route(U+'/**',async(r)=>{const q=r.request();if(q.resourceType()!=='document')return r.continue();const y=await r.fetch();
  await r.fulfill({response:y,headers:{...y.headers(),'content-security-policy':CSP}})});
await c.route(/open-meteo|project-osrm|tile\.openstreetmap/,r=>r.fulfill({status:503,body:''}));
const p=await c.newPage();p.setDefaultTimeout(15000);const er=[];p.on('pageerror',e=>er.push(e.message));
const temiz=(ad)=>{if(ihlal.length){const m=ihlal.splice(0).join(' | ');throw new Error(ad+': '+m)}};
await t('Karşılama sayfası: kendi yazı tipi ve fotoğrafları yüklenir',async()=>{await p.goto(U+'/hosgeldiniz');await p.getByRole('radio',{name:'Kooperatif yönetiyorum'}).check();await p.waitForTimeout(600);if(!(await p.evaluate(()=>[...document.fonts].some(f=>f.family==='Mona'&&f.status==='loaded')&&document.querySelector('.krs-foto .yeni').naturalWidth>0)))throw new Error('yazı tipi veya fotoğraf yok');temiz('karşılama')});
await t('Giriş sayfası ve tema betiği (satır içi betik izinli)',async()=>{await p.goto(U+'/giris');await p.getByText('Örnek verilerle incele').waitFor();
  if(!await p.evaluate(()=>document.documentElement.hasAttribute('data-gorunum')&&document.documentElement.hasAttribute('data-theme')))throw new Error('tema betiği çalışmadı');temiz('giriş')});
await t('Çiftlik: panel, hayvanlar, süt',async()=>{await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(1500);
  for(const y of ['/hayvanlar','/sut','/yem','/rapor']){await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},y);await p.waitForTimeout(700)}
  if(S)await p.screenshot({path:S+'/csp-rapor.png'});temiz('çiftlik')});
await t('Tam rapor PDF (yazı tipi ve logo yüklenir)',async()=>{const k=p.locator('.card',{hasText:'Tam rapor'});
  const [d]=await Promise.all([p.waitForEvent('download',{timeout:90000}),k.getByRole('button',{name:'PDF raporu al'}).click()]);
  const f=await d.path();if(fs.readFileSync(f).subarray(0,5).toString()!=='%PDF-')throw new Error('PDF değil');temiz('pdf')});
await t('Excel raporu',async()=>{const k=p.locator('.card',{hasText:'Tam rapor'});
  const [d]=await Promise.all([p.waitForEvent('download',{timeout:60000}),k.getByRole('button',{name:'Excel raporu al'}).click()]);if(!/\.xlsx$/.test(d.suggestedFilename()))throw new Error(d.suggestedFilename());temiz('excel')});
await t('Kooperatif: özet, rotalar haritası, aylık hesap',async()=>{const q=await c.newPage();q.setDefaultTimeout(15000);q.on('pageerror',e=>er.push(e.message));
  await q.goto(U+'/giris');await q.getByText('Kooperatif panelini incele (örnek)').click();await q.getByRole('heading',{name:'Özet'}).waitFor();
  const sekme=q.getByRole('navigation',{name:'Kooperatif bölümleri'});await koopGit(sekme,'Rotalar');await q.locator('.leaflet-container').first().waitFor();
  await sekme.getByRole('link',{name:'Finans'}).click();await q.waitForTimeout(800);if(S)await q.screenshot({path:S+'/csp-koop.png'});await q.close();temiz('kooperatif')});
if(er.length)console.log('SAYFA HATASI',er.join(' | '));console.log(`\n${ok} geçti, ${fail} düştü`);await b.close();process.exit(fail?1:0)})();
