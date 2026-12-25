// Kehribar teması (Sürüm 5.20): sıradaki iş, tuşlu süt girişi, alt çubuktaki +, hayvanın hayatı; başka temada hiçbiri görünmez.
// Deneme modu (vite :5199). Kullanım: node tests/e2e/kehribar.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;const er=[];
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const esit=(a,c)=>{if(a!==c)throw new Error(`${a} ≠ ${c}`)};
const ac=async(w,h,mob=true)=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:mob,isMobile:mob});const p=await c.newPage();p.setDefaultTimeout(8000);
  p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);return p};
const git=(p,y)=>p.evaluate((y)=>{history.pushState(null,'',y);dispatchEvent(new PopStateEvent('popstate'))},y);
const sec=async(p,ad)=>{await git(p,'/ayarlar?bolum=gorunum');await p.locator('.skins .skin',{has:p.locator('b',{hasText:ad})}).click()};
const tasma=(p)=>p.evaluate(()=>document.documentElement.scrollWidth>innerWidth);
const tus=(p,L)=>L.reduce((s,k)=>s.then(()=>p.locator('.tuslar').getByRole('button',{name:k,exact:true}).click()),Promise.resolve());

const p=await ac(390,745);
await t('Başka temada panel, süt girişi ve + aynen durur',async()=>{
  await p.locator('.bugun-kart').waitFor();esit(await p.locator('.siradaki').count(),0);await git(p,'/sut?ekle=1');await p.locator('.sayac').first().waitFor();esit(await p.locator('.lk').count(),0);await p.keyboard.press('Escape')});
await t('Kehribar seçilir, sıradaki iş en üstte',async()=>{
  await sec(p,'Kehribar');await p.waitForFunction(()=>document.documentElement.dataset.tema==='kehribar');await git(p,'/');await p.locator('.siradaki h2').waitFor();
  const [a,c]=await Promise.all([p.locator('.siradaki').boundingBox(),p.locator('.hero').first().boundingBox()]);if(a.y>c.y)throw new Error('sıra');esit(await tasma(p),false);if(S)await p.screenshot({path:S+'/kehribar-panel.png'})});
await t('"Sonra" sıradakine geçer, iş listede kalır; "Yaptım" tamamlar, geri alınır',async()=>{
  const h=p.locator('.siradaki h2'),ilk=await h.innerText();await p.locator('.si-sonra').click();if(await h.innerText()===ilk)throw new Error('geçmedi');
  await git(p,'/sut');await p.waitForTimeout(200);await git(p,'/');await h.waitFor();esit(await h.innerText(),ilk);
  await p.getByRole('button',{name:'Yaptım'}).click();await p.waitForFunction((x)=>document.querySelector('.siradaki h2').textContent!==x,ilk);
  await p.getByRole('button',{name:/Geri al/}).click();await p.waitForFunction((x)=>document.querySelector('.siradaki h2').textContent===x,ilk)});
await t('+ düğmesi çubuğun içinde ve her sayfada; satır kapatmaz',async()=>{
  for(const y of ['/','/finans','/diger']){await git(p,y);await p.waitForTimeout(150);const f=await p.locator('.fab').boundingBox(),n=await p.locator('.bottomnav').boundingBox();if(f.y<n.y||f.y+f.height>n.y+n.height+1)throw new Error(y+' dışarıda');
    const son=await p.locator('.navbtn').last().boundingBox();if(son.x+son.width>f.x+1)throw new Error(y+' Diğer ile çakışıyor')}});
await t('Süt: açılınca Sabah/Akşam ve tuşlar birlikte görünür, dokunmadan yazılır',async()=>{
  await git(p,'/sut?ekle=1');const s=p.getByLabel('Sabah');await s.waitFor();await p.waitForFunction(()=>document.activeElement?.dataset?.litre==='');await p.waitForTimeout(300);
  const [k,a]=await Promise.all([p.locator('.lk').nth(5).boundingBox(),p.locator('.tuslu-alt').boundingBox()]);if(k.y+k.height>a.y+1)throw new Error('kutular tuşların altında');
  esit(await s.getAttribute('inputmode'),'none');if(S)await p.screenshot({path:S+'/kehribar-sut.png'});
  await tus(p,['1','4','8']);esit(await s.inputValue(),'148');await p.getByLabel('Akşam').click();await tus(p,['1','5','3','Virgül','5','Virgül']);esit(await p.getByLabel('Akşam').inputValue(),'153,5')});
await t('Süt: dolu kutuya dokununca yeni rakam eskisinin yerine geçer; Sil son rakamı siler',async()=>{
  await p.getByLabel('Buzağı').click();await tus(p,['9']);esit(await p.getByLabel('Buzağı').inputValue(),'9');await tus(p,['5','Sil']);esit(await p.getByLabel('Buzağı').inputValue(),'9')});
await t('Süt: ilaçlı inek onayı sorulur, tuşlar uyarıyı örtmez; sonra kaydedilir',async()=>{
  const kay=p.getByRole('button',{name:'Kaydet'});await kay.click();const e=p.locator('.sheet .err');await e.waitFor();await p.waitForTimeout(500);esit(await p.locator('.tuslar').count(),0);
  const [r,a]=await Promise.all([e.boundingBox(),p.locator('.tuslu-alt').boundingBox()]);if(r.y+r.height>a.y+1)throw new Error('uyarı örtülü');
  await p.getByLabel('Akşam').click();await p.locator('.tuslar').waitFor();await p.getByRole('switch',{name:/ayrı sağdım/}).click();await kay.click();await p.getByText(/sütü kaydedildi: 301,5 L, tanka 292,5 L/).waitFor()});
await t('Hayvan: küpe, durum cümlesi, Kayıt ekle ve süzülen hayat listesi',async()=>{
  await git(p,'/hayvanlar');await p.getByPlaceholder(/ara/i).first().fill('Sarıkız');await p.locator('.arow').first().click();esit(await p.locator('.kulak-kupe').innerText(),'TR34 0001');
  if(!/Gebe ve kuruda\. Doğuma \d+ gün kaldı\./.test(await p.locator('.kupeli-durum').innerText()))throw new Error('cümle');esit(await p.locator('.hayat li b').first().innerText(),'Tahmini doğum');
  if(S)await p.screenshot({path:S+'/kehribar-hayvan.png'});await p.getByRole('button',{name:'Sağlık',exact:true}).click();if((await p.locator('.hayat li b').allInnerTexts()).includes('Tahmini doğum'))throw new Error('süzülmedi');
  await p.getByRole('button',{name:'Kayıt ekle'}).click();await p.getByRole('button',{name:'Tedavi / ilaç'}).click();await p.getByRole('dialog').getByText(/İlaç/).first().waitFor();await p.keyboard.press('Escape');esit(await tasma(p),false)});
await t('Kart düzenini kendi yapan kişinin sırası bozulmaz',async()=>{
  await git(p,'/');await p.getByRole('button',{name:'Paneli düzenle'}).click();await p.getByRole('button',{name:'Bugün yapılacaklar: aşağı taşı'}).click();await p.getByRole('button',{name:'Kaydet'}).click();await p.locator('.pd-bar').waitFor({state:'detached'});
  const [a,c]=await Promise.all([p.locator('.siradaki').boundingBox(),p.locator('.hero').first().boundingBox()]);if(a.y<c.y)throw new Error('sıra korunmadı')});
await p.context().close();

const k=await ac(360,640);
await t('360 genişlikte menü adları tek satır, sayfalar taşmaz, büyük kutular görünür',async()=>{
  await sec(k,'Kehribar');for(const y of ['/','/sut','/hayvanlar','/finans','/diger','/ayarlar']){await git(k,y);await k.waitForTimeout(250);if(await tasma(k))throw new Error('taşma '+y)}
  for(const h of await k.locator('.navbtn span').evaluateAll(L=>L.map(e=>e.getBoundingClientRect().height)))if(h>26)throw new Error('iki satır');
  await git(k,'/sut?ekle=1');await k.locator('.tuslar').waitFor();await k.waitForTimeout(300);const [x,a]=await Promise.all([k.locator('.lk').first().boundingBox(),k.locator('.tuslu-alt').boundingBox()]);if(x.y+x.height>a.y+1)throw new Error('örtülü');if(S)await k.screenshot({path:S+'/kehribar-sut-360.png'})});
await k.context().close();
const d=await ac(428,745);
await t('Dünkü litre kutunun altında yazar; kutular yine tuşların üstünde kalır',async()=>{
  await sec(d,'Kehribar');await git(d,'/sut?ekle=1');await d.getByLabel('Sabah').waitFor();
  const dun=await d.evaluate(()=>{const t=new Date();t.setDate(t.getDate()-1);return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`});
  await d.locator('.sheet input[type=date]').fill(dun);await d.getByRole('button',{name:'Sabah + akşam'}).click();await d.getByLabel('Sabah').click();await tus(d,['1','5','2']);await d.getByLabel('Akşam').click();await tus(d,['1','4','1']);
  const onay=d.getByRole('switch',{name:/ayrı sağdım/});if(await onay.count()&&await onay.getAttribute('aria-checked')!=='true')await onay.click();await d.getByRole('button',{name:'Kaydet'}).click();await d.locator('.sheet').waitFor({state:'detached'});
  await git(d,'/');await d.waitForTimeout(200);await git(d,'/sut?ekle=1');await d.getByText('Dün: 152 L').waitFor();await d.locator('.tuslar').waitFor();await d.waitForTimeout(300);if(S)await d.screenshot({path:S+'/kehribar-dun.png'});
  const [k,a]=await Promise.all([d.locator('.lk').nth(5).boundingBox(),d.locator('.tuslu-alt').boundingBox()]);if(k.y+k.height>a.y+1)throw new Error(`örtülü ${k.y+k.height} > ${a.y}`)});
await d.context().close();
const m=await ac(1280,850,false);
await t('Bilgisayarda tuş takımı yok, klavyeyle yazılır',async()=>{
  await sec(m,'Kehribar');await git(m,'/sut?ekle=1');await m.getByLabel('Sabah').waitFor();await m.waitForFunction(()=>document.activeElement?.dataset?.litre==='');await m.keyboard.type('120');await m.keyboard.press('Tab');await m.keyboard.type('110');
  esit(await m.getByLabel('Sabah').inputValue()+'/'+await m.getByLabel('Akşam').inputValue(),'120/110');esit(await m.locator('.tuslar').isVisible(),false)});

console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close();process.exit(fail||er.length?1:0)})();
