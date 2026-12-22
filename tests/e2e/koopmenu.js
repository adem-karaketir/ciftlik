// Kooperatif paneli telefonda (Sürüm 4.43): menü altta, en çok 5 düğme; yöneticide Depo, Rotalar, Çalışanlar, Agrovia AI "Diğer" menüsünde.
// Bilgisayarda bütün sekmeler üstte yan yana. Deneme modu (vite :5199). Kullanım: node tests/e2e/koopmenu.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const ac=async(gen)=>{const c=await b.newContext({viewport:{width:gen,height:780}});await c.addInitScript(()=>{try{localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}catch{}});
  const p=await c.newPage();p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
  await p.route('https://router.project-osrm.org/**',r=>r.fulfill({status:503}));await p.route('https://tile.openstreetmap.org/**',r=>r.fulfill({status:404}));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.getByRole('heading',{name:'Özet'}).waitFor();return {c,p,er}};
const nav=(p)=>p.getByRole('navigation',{name:'Kooperatif bölümleri'});

{const {c,p,er}=await ac(360);
await t('Telefon (360 px): menü ekranın altında; 5 düğme (Özet, Süt alımı, Üyeler, Finans, Diğer); sayfa en üstten açılır; yatay kaydırma yok',async()=>{
  const k=await nav(p).boundingBox();if(k.y+k.height<770)throw new Error('menü altta değil '+JSON.stringify(k));
  const g=[];for(const a of ['Özet','Süt alımı','Üyeler','Finans'])if(await nav(p).getByRole('link',{name:a,exact:true}).isVisible())g.push(a);
  if(g.length!==4||!(await nav(p).getByRole('button',{name:'Diğer'}).isVisible()))throw new Error('düğmeler '+g);
  for(const a of ['Depo','Rotalar','Çalışanlar','Agrovia AI'])if(await nav(p).getByRole('link',{name:a}).isVisible())throw new Error(a+' açıkta');
  if(await p.evaluate(()=>scrollY)!==0)throw new Error('sayfa kaydırılmış açıldı');
  if(await p.evaluate(()=>document.documentElement.scrollWidth)>360)throw new Error('yatay kaydırma');if(S)await p.screenshot({path:S+'/koopmenu-tel.png'})});
await t('"Diğer" menüsü açılır (Depo, Rotalar, Çalışanlar, Agrovia AI); Esc ve boşluğa dokunmak kapatır; Rotalar açılınca menü kapanır ve "Diğer" seçili görünür',async()=>{
  const d=nav(p).getByRole('button',{name:'Diğer'});await d.click();if(await d.getAttribute('aria-expanded')!=='true')throw new Error('açılmadı');
  for(const a of ['Depo','Rotalar','Çalışanlar','Agrovia AI'])await nav(p).getByRole('link',{name:a}).waitFor();if(S)await p.screenshot({path:S+'/koopmenu-diger.png'});
  await p.keyboard.press('Escape');await nav(p).getByRole('link',{name:'Depo'}).waitFor({state:'hidden'});
  await d.click();await p.locator('.koop-diger-perde').click({position:{x:20,y:200}});await nav(p).getByRole('link',{name:'Depo'}).waitFor({state:'hidden'});
  await d.click();await nav(p).getByRole('link',{name:'Rotalar'}).click();await p.getByRole('heading',{name:'Rotalar'}).waitFor();
  await nav(p).getByRole('link',{name:'Rotalar'}).waitFor({state:'hidden'});if(!/active/.test(await d.getAttribute('class')))throw new Error('Diğer seçili değil')});
await t('Toplayıcı önizlemesinde 3 düğme, "Diğer" yok',async()=>{await koopGit(p,'Çalışanlar');await p.locator('main').getByText('Cemal Uçar').first().click();
  await p.locator('.sheet.show').getByRole('button',{name:'Ekranını önizle'}).click();await p.getByRole('heading',{name:/^Merhaba/}).waitFor();
  if(await nav(p).getByRole('button',{name:'Diğer'}).count())throw new Error('Diğer var');if(await nav(p).getByRole('link').count()!==3)throw new Error('düğme sayısı')});
if(er.length)console.log('HATA',er.join('|'));await c.close()}
async function koopGit(p,ad){const n=nav(p);const l=n.getByRole('link',{name:ad});if(!(await l.isVisible()))await n.getByRole('button',{name:'Diğer'}).click();await l.click()}

for(const gen of [720,800,1280]){const {c,p,er}=await ac(gen);
await t('Tablet/bilgisayar ('+gen+' px): 8 sekme üstte yan yana, hepsi görünür, "Diğer" yok',async()=>{
  for(const a of ['Özet','Süt alımı','Üyeler','Finans','Depo','Rotalar','Çalışanlar','Agrovia AI']){const l=nav(p).getByRole('link',{name:a,exact:true});if(!(await l.isVisible()))throw new Error(a);
    const k=await l.boundingBox();if(k.x+k.width>gen||k.y>200)throw new Error(a+' dışarıda')}
  if(await nav(p).getByRole('button',{name:'Diğer'}).isVisible())throw new Error('Diğer görünüyor')});
if(er.length)console.log('HATA',er.join('|'));await c.close()}
await b.close();console.log(`${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})();
