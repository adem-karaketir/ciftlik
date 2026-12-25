// Temalar (Sürüm 5.18): Yayla (varsayılan), Çayır, Kehribar (ayrı test: kehribar.js), Mehtap, Gün Işığı; kaldırılan temadaki kullanıcı en yakınında açılır, "Geniş ana panel" yalnız bilgisayarda düğme.
// Deneme modu (vite :5199). Kullanım: node tests/e2e/gorunum.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;const er=[];
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const ac=async(init,w=390)=>{const c=await b.newContext({viewport:{width:w,height:900},deviceScaleFactor:1});if(init)await c.addInitScript(init);const p=await c.newPage();p.setDefaultTimeout(10000);
  p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);return p};
const html=(p,k)=>p.evaluate((k)=>document.documentElement.dataset[k],k);
const git=(p,y)=>p.evaluate((y)=>{history.pushState(null,'',y);dispatchEvent(new PopStateEvent('popstate'))},y);
const kartlar=(p)=>p.locator('main h2, main h3').allInnerTexts();

const bekle=(p,k,v)=>p.waitForFunction(([k,v])=>(document.documentElement.dataset[k]??null)===v,[k,v]);
const sec=(p,ad)=>p.locator('.skins .skin',{has:p.locator('b',{hasText:ad})}).click();
const eski=(k)=>`if(!sessionStorage.getItem('t')){sessionStorage.setItem('t','1');localStorage.setItem('agrovia_skin','${JSON.stringify(k)}');localStorage.setItem('agrovia_tercih','${JSON.stringify({skin:k})}');localStorage.setItem('agrovia_gorunum',JSON.stringify({gorunum:'sakin',mod:'acik',gunes:false,renk:'vadi'}))}`;

const p=await ac();let ilkKartlar=[];
await t('Hiç seçmemiş kullanıcı Yayla ile açılır',async()=>{
  await bekle(p,'skin','vadi');await bekle(p,'theme','light');await bekle(p,'tema',null);await p.getByText('Güncel rakamlar').first().waitFor();ilkKartlar=await kartlar(p)});
await t('Listede yalnız beş tema; telefonda geniş panel düğmesi yok',async()=>{
  await git(p,'/ayarlar?bolum=gorunum');await p.locator('.skins .skin').first().waitFor();const ad=await p.locator('.skins .skin b').allInnerTexts();
  if(ad.join()!=='Yayla,Çayır,Kehribar,Mehtap,Gün Işığı')throw new Error(ad.join());
  if(await p.getByRole('switch',{name:/Geniş ana panel/}).count())throw new Error('düğme var');if(S)await p.screenshot({path:S+'/tema-liste.png'})});
for(const [ad,skin,theme,tema] of [['Çayır','vadi','light','cayir'],['Gün Işığı','gunes','light',null],['Mehtap','gece','dark',null]])
  await t(ad+' seçilir; kartların sırası değişmez, sayfa taşmaz, yenileyince korunur',async()=>{
    await git(p,'/ayarlar?bolum=gorunum');await sec(p,ad);const bak=async()=>{await bekle(p,'skin',skin);await bekle(p,'theme',theme);await bekle(p,'tema',tema)};await bak();
    if(await p.locator('.skins .skin[aria-pressed="true"] b').innerText()!==ad)throw new Error('seçili görünmüyor');
    await git(p,'/');await p.getByText('Güncel rakamlar').first().waitFor();const k=await kartlar(p);if(k.join('|')!==ilkKartlar.join('|'))throw new Error(k.join());
    if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('taşma');if(S)await p.screenshot({path:S+`/tema-${skin}-${tema}.png`});
    await p.reload();await bak()});
await t('Mehtap: karşılama kartında yazı koyu yeşil üstünde açık renk',async()=>{await git(p,'/');const r=await p.locator('.hero').first().evaluate(e=>getComputedStyle(e).color);if(r!=='rgb(243, 240, 233)')throw new Error(r)});
await t('Süt girişi sayaç satırları 48 px, + çalışır',async()=>{
  await git(p,'/sut?ekle=1');const a=p.locator('.sayac button').first();await a.waitFor();const g=p.locator('.sayac input').first();const v0=Number(await g.inputValue()||0);
  await p.locator('.sayac button',{hasText:'+'}).first().click();if(Number(await g.inputValue())<=v0)throw new Error('+ artırmadı');
  const h=await a.evaluate(e=>e.getBoundingClientRect().height);if(h<48)throw new Error('yükseklik '+h);await p.keyboard.press('Escape')});
await p.context().close();

for(const [k,skin,tema,ad] of [['sakin','vadi','cayir','Çayır'],['sakin-gece','gece',null,'Mehtap'],['dogal','vadi',null,'Yayla'],['klasik','vadi',null,'Yayla'],['sistem','vadi',null,'Yayla']])
  await t(`Kaldırılan "${k}" → ${ad}; seçim kaydı silinmez`,async()=>{const q=await ac(eski(k));await bekle(q,'skin',skin);await bekle(q,'tema',tema);
    if(await q.evaluate(()=>JSON.parse(localStorage.getItem('agrovia_tercih')).skin)!==k)throw new Error('kayıt değişti');
    await git(q,'/ayarlar?bolum=gorunum');if(await q.locator('.skins .skin[aria-pressed="true"] b').innerText()!==ad)throw new Error('seçili yanlış');await q.context().close()});

const g=await ac(eski('panorama'),1440);
await t('Bilgisayarda eski "Geniş" seçimi durur; Yayla seçili ve düğme açık, kapatınca iki sütun',async()=>{
  await bekle(g,'duzen','panorama');await git(g,'/ayarlar?bolum=gorunum');if(await g.locator('.skins .skin[aria-pressed="true"] b').innerText()!=='Yayla')throw new Error('Yayla seçili değil');
  const d=g.getByRole('switch',{name:/Geniş ana panel/});if(await d.getAttribute('aria-checked')!=='true')throw new Error('kapalı');if(S)await g.screenshot({path:S+'/tema-genis.png'});
  await d.click();await bekle(g,'duzen',null);await sec(g,'Çayır');await d.waitFor({state:'detached'})});
await g.context().close();

console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close();process.exit(fail||er.length?1:0)})();
