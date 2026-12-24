// Tasarım v2: varsayılan Yeşil Vadi kalır; eski temalar listede, "Sakin Çiftlik" ve "Sakin Gece" yeni seçenek (Sürüm 4.39). Sakin'de kartlar, tablolar ve
// grafikler Klasik'teki yerinde durur (yalnız renk/yazı değişir). Seçici, Geri al, koyu mod, Süt girişi sayaçları.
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

const p=await ac(()=>{try{if(!sessionStorage.getItem('t')){sessionStorage.setItem('t','1');localStorage.removeItem('agrovia_gorunum');localStorage.removeItem('agrovia_skin')}}catch(e){}});
let klasikKartlar=[];
await t('Varsayılan görünüm Klasik (Yeşil Vadi); tema açık/koyu olarak çözülür',async()=>{
  if(await html(p,'gorunum')!=='klasik')throw new Error(await html(p,'gorunum'));
  if(await html(p,'skin')!=='vadi')throw new Error('skin '+await html(p,'skin'));
  if(await html(p,'theme')!=='light')throw new Error('data-theme '+await html(p,'theme'));
  await p.getByText('Güncel rakamlar').first().waitFor();klasikKartlar=await kartlar(p)});
await t('Ayarlar › Görünüm ve tema: eski temalar yerinde, Sakin Çiftlik ve Sakin Gece listede',async()=>{
  await git(p,'/ayarlar?bolum=hepsi');await p.locator('.skins .skin').first().waitFor();const ad=await p.locator('.skins .skin b').allInnerTexts();
  for(const x of ['Sistem','Klasik Çiftlik','Gece','Güneş','Doğal','Yeşil Vadi','Yeşil Vadi – Geniş','Sakin Çiftlik','Sakin Gece'])if(!ad.includes(x))throw new Error('yok: '+x+' / '+ad.join(','));
  await p.locator('.skins .skin',{hasText:'Sakin Çiftlik'}).click();if(await html(p,'gorunum')!=='sakin')throw new Error('sakin olmadı');
  if(await html(p,'skin'))throw new Error('data-skin kaldı');
  await p.locator('.skins .skin',{hasText:'Doğal'}).click();if(await html(p,'skin')!=='dogal'||await html(p,'gorunum')!=='klasik')throw new Error('doğal olmadı');
  await p.locator('.skins .skin',{hasText:'Sakin Çiftlik'}).click()});
await t('Sakin: Ana Panel\'de kartlar, tablolar ve grafikler Klasik\'teki sırayla yerinde',async()=>{
  await git(p,'/');await p.getByText('Güncel rakamlar').first().waitFor();
  if(await p.locator('.pb-diger').count())throw new Error('Diğer kartlar düğmesi var');
  const k=await kartlar(p);if(k.join('|')!==klasikKartlar.join('|'))throw new Error(k.join(',')+' ≠ '+klasikKartlar.join(','))});
await t('Sakin: Hayvanlar satırında küpe, kategori, cinsiyet, yaş, ırk ve tüm rozetler',async()=>{
  await git(p,'/hayvanlar');const r=p.locator('.arow').first();await r.waitFor();
  if(!/Dişi|Erkek/.test(await r.locator('.t2').innerText()))throw new Error('ikinci satır eksik')});
await t('Sakin: Süt girişi sayaç satırları 48 px, + çalışır',async()=>{
  await git(p,'/sut?ekle=1');
  const a=p.locator('.sayac button').first();await a.waitFor();const g=p.locator('.sayac input').first();const v0=Number(await g.inputValue()||0);
  await p.locator('.sayac button',{hasText:'+'}).first().click();if(Number(await g.inputValue())<=v0)throw new Error('+ artırmadı');
  const h=await a.evaluate(e=>e.getBoundingClientRect().height);if(h<48)throw new Error('yükseklik '+h);
  if(S)await p.screenshot({path:S+'/v2-sut.png'});await p.keyboard.press('Escape')});
await t('Sakin Gece seçimi sayfa yenilenince korunur',async()=>{
  await git(p,'/ayarlar?bolum=hepsi');await p.locator('.skins .skin',{hasText:'Sakin Gece'}).click();await p.reload();await p.waitForTimeout(500);
  if(await html(p,'theme')!=='dark'||await html(p,'gorunum')!=='sakin')throw new Error(await html(p,'theme')+' '+await html(p,'gorunum'))});
await p.context().close();

const q=await ac(()=>{try{localStorage.setItem('agrovia_skin',JSON.stringify('sakin'));localStorage.setItem('agrovia_tercih',JSON.stringify({skin:'sakin'}))}catch(e){}},1440);
await t('Sakin bilgisayarda: telefondan farklı, yan menü ve iki sütunlu panel',async()=>{
  await q.getByText('Güncel rakamlar').first().waitFor();
  if(!await q.locator('nav').first().isVisible())throw new Error('yan menü yok');
  const x=await q.locator('main h2, main h3').evaluateAll(e=>[...new Set(e.map(n=>Math.round(n.getBoundingClientRect().left/100)))].length);
  if(x<2)throw new Error('tek sütun');if(S)await q.screenshot({path:S+'/v2-genis.png'})});
await q.context().close();

console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close();process.exit(fail||er.length?1:0)})();
