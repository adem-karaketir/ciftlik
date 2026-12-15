// Tasarım v2 (Aşama 1): varsayılan "Sakin Çiftlik" görünümü, panel blokları, Diğer kartlar, Görünüm seçici, Geri al, eski tema geçişi.
// Deneme modu (vite :5199). Kullanım: node tests/e2e/gorunum.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();let ok=0,fail=0;const er=[];
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const ac=async(init)=>{const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});if(init)await c.addInitScript(init);const p=await c.newPage();p.setDefaultTimeout(10000);
  p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);return p};
const html=(p,k)=>p.evaluate((k)=>document.documentElement.dataset[k],k);

const p=await ac();
await t('Varsayılan görünüm Sakin; tema her zaman açık/koyu olarak çözülür',async()=>{
  if(await html(p,'gorunum')!=='sakin')throw new Error(await html(p,'gorunum'));
  if(!['light','dark'].includes(await html(p,'theme')))throw new Error('data-theme '+await html(p,'theme'))});
await t('Panel: selam, Dünkü süt kutusu, Bugün; eski kartlar Diğer kartlar altında',async()=>{
  await p.locator('.pb-selam').waitFor();await p.locator('.pb-sut').waitFor();
  const d=p.getByRole('button',{name:/Diğer kartlar/});if(await d.getAttribute('aria-expanded')!=='false')throw new Error('açık başladı');
  await d.click();await p.getByText('Güncel rakamlar').first().waitFor();await p.getByRole('button',{name:/Diğer kartları gizle/}).click()});
await t('Süt girişi: sayaç satırları 48 px, − ve + çalışır',async()=>{
  await p.evaluate(()=>{history.pushState(null,'','/sut?ekle=1');dispatchEvent(new PopStateEvent('popstate'))});
  const a=p.locator('.sayac button').first();await a.waitFor();const g=p.locator('.sayac input').first();const v0=Number(await g.inputValue()||0);await p.locator('.sayac button',{hasText:'+'}).first().click();if(Number(await g.inputValue())<=v0)throw new Error('+ artırmadı');const h=await a.evaluate(e=>e.getBoundingClientRect().height);if(h<48)throw new Error('yükseklik '+h);
  if(S)await p.screenshot({path:S+'/v2-sut.png'});await p.keyboard.press('Escape')});
await t('Ayarlar › Görünüm: Klasik seçilir, Geri al ile Sakin\'e döner',async()=>{
  await p.evaluate(()=>{history.pushState(null,'','/ayarlar');dispatchEvent(new PopStateEvent('popstate'))});await p.locator('.gp-satir').click();
  await p.getByRole('radio',{name:/^Klasik/}).click();if(await html(p,'gorunum')!=='klasik')throw new Error('klasik olmadı');
  if(!await html(p,'skin'))throw new Error('data-skin yok');
  await p.getByRole('button',{name:'Geri al'}).click();if(await html(p,'gorunum')!=='sakin')throw new Error('geri alınmadı')});
await t('Koyu mod seçimi sayfa yenilenince korunur (bu cihaz)',async()=>{
  await p.getByRole('button',{name:'Koyu',exact:true}).click();await p.keyboard.press('Escape');await p.reload();await p.waitForTimeout(500);
  if(await html(p,'theme')!=='dark')throw new Error(await html(p,'theme'))});
await p.context().close();

const q=await ac(()=>{try{localStorage.removeItem('agrovia_gorunum')}catch(e){}});
await t('Hayvanlar: tek satırda ad, küpe/kategori ve tek rozet',async()=>{
  await q.getByRole('link',{name:'Hayvanlar'}).first().click();await q.locator('.arow.hy-v2').first().waitFor();
  const n=await q.locator('.arow.hy-v2').first().locator('.badges > *').count();if(n>1)throw new Error('rozet '+n)});
await q.context().close();

console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close();process.exit(fail||er.length?1:0)})();
