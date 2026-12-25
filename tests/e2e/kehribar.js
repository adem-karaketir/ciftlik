// Kehribar teması (Sürüm 5.20): örnek tasarımın ana sayfası, tam ekran süt yazma, fotoğrafla başlayan hayvan sayfası; başka temada hiçbiri görünmez.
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
  await p.locator('.bugun-kart').waitFor();esit(await p.locator('.khp').count(),0);await git(p,'/sut?ekle=1');await p.locator('.sayac').first().waitFor();esit(await p.locator('.lk').count(),0);await p.keyboard.press('Escape')});
await t('Kehribar seçilir; koyu bölüm ekran kenarına kadar, sıradaki iş en üstte',async()=>{
  await sec(p,'Kehribar');await p.waitForFunction(()=>document.documentElement.dataset.tema==='kehribar');await git(p,'/');await p.locator('.khp-is h1').waitFor();
  const [a,u]=await Promise.all([p.locator('.khp-gece').boundingBox(),p.locator('.topbar').boundingBox()]);esit(a.x+'/'+a.width,'0/390');if(Math.abs(a.y-u.y-u.height)>1)throw new Error('üst çubukla arası açık');esit(await tasma(p),false);
  await p.getByText('Bugünün sütü yazılmadı').waitFor();await p.getByText('Kooperatifteki alacağınız').waitFor();if(S)await p.screenshot({path:S+'/kehribar-panel.png'})});
await t('"Sonra" sıradakine geçer; "Yaptım" tamamlar, aynı yerden geri alınır; alttaki işe dokununca öne gelir',async()=>{
  const h=p.locator('.khp-is h1'),ilk=await h.innerText();await p.locator('.khp-sonra').click();if(await h.innerText()===ilk)throw new Error('geçmedi');
  await git(p,'/sut');await p.waitForTimeout(200);await git(p,'/');await h.waitFor();esit(await h.innerText(),ilk);
  await p.getByRole('button',{name:'Yaptım'}).click();await p.waitForFunction((x)=>document.querySelector('.khp-is h1').textContent!==x,ilk);
  await p.getByRole('button',{name:/Geri al/}).click();await p.waitForFunction((x)=>document.querySelector('.khp-is h1').textContent===x,ilk);
  const b=p.locator('.khp-sol .khp-satir').nth(1),ad=await b.locator('b').innerText();await b.click();await p.waitForFunction((x)=>document.querySelector('.khp-is h1').textContent===x,ad)});
await t('"Bütün kartlar" fiyatları ve grafikleri açar, Paneli düzenle çalışır; ürün geçişi altta',async()=>{
  esit(await p.locator('.rakamlar').count(),0);await p.getByRole('button',{name:/Bütün kartlar/}).click();await p.locator('.khp-detay .rakamlar').waitFor();esit(await p.locator('.khp-detay .hero').count(),0);
  await p.getByRole('button',{name:'Paneli düzenle'}).click();await p.locator('.pd-bar').waitFor();await p.getByRole('button',{name:'Vazgeç'}).click();esit(await p.locator('.urun-serit').count(),1);
  await p.locator('.urun-serit>button').click();await p.locator('.khp-urun .urun-menu').getByText('Agrovia Coop').waitFor();await p.keyboard.press('Escape')});
await t('+ düğmesi çubuğun içinde ve her sayfada; satır kapatmaz',async()=>{
  for(const y of ['/','/finans','/diger']){await git(p,y);await p.waitForTimeout(150);const f=await p.locator('.fab').boundingBox(),n=await p.locator('.bottomnav').boundingBox();if(f.y<n.y||f.y+f.height>n.y+n.height+1)throw new Error(y+' dışarıda');
    const son=await p.locator('.navbtn').last().boundingBox();if(son.x+son.width>f.x+1)throw new Error(y+' Diğer ile çakışıyor')}});
await t('Süt: açılınca Sabah/Akşam ve tuşlar birlikte görünür, dokunmadan yazılır',async()=>{
  await git(p,'/');await p.locator('.khp-sut').click();const s=p.getByLabel('Sabah');await s.waitFor();const w=await p.locator('.sheet').boundingBox();esit(Math.round(w.y)+'/'+Math.round(w.height),'0/745');await p.waitForFunction(()=>document.activeElement?.dataset?.litre==='');await p.waitForTimeout(300);
  const [k,a]=await Promise.all([p.locator('.lk').nth(5).boundingBox(),p.locator('.tuslu-alt').boundingBox()]);if(k.y+k.height>a.y+1)throw new Error('kutular tuşların altında');
  esit(await s.getAttribute('inputmode'),'none');if(S)await p.screenshot({path:S+'/kehribar-sut.png'});
  await tus(p,['1','4','8']);esit(await s.inputValue(),'148');await p.getByRole('button',{name:'Akşama geç'}).click();await tus(p,['1','5','3','Virgül','5','Virgül']);esit(await p.getByLabel('Akşam').inputValue(),'153,5')});
await t('Süt: dolu kutuya dokununca yeni rakam eskisinin yerine geçer; Sil son rakamı siler',async()=>{
  await p.getByLabel('Buzağı').click();await tus(p,['9']);esit(await p.getByLabel('Buzağı').inputValue(),'9');await tus(p,['5','Sil']);esit(await p.getByLabel('Buzağı').inputValue(),'9')});
await t('Süt: ilaçlı inek kutusu işaretlenmeden kaydetmez, uyarı görünür; sonra kaydedilir ve ana sayfaya yazılır',async()=>{
  const kay=p.getByRole('button',{name:'Kaydet'});await kay.click();const e=p.locator('.sheet .err');await e.waitFor();await p.waitForTimeout(500);esit(await p.locator('.tuslar').count(),0);
  const [r,a]=await Promise.all([e.boundingBox(),p.locator('.tuslu-alt').boundingBox()]);if(r.y+r.height>a.y+1)throw new Error('uyarı örtülü');
  await p.getByRole('checkbox',{name:/Pamuk ilaçlı/}).click();await kay.click();await p.getByText(/sütü kaydedildi: 301,5 L, tanka 292,5 L/).waitFor();await git(p,'/');await p.getByText('Bugün 301,5 L süt').waitFor();await p.getByText('Dünden 8,5 L fazla').waitFor()});
await t('Süt: gün değişir, not ve günlük toplam "Diğer seçenekler"de',async()=>{
  await p.locator('.khp-sut').click();await p.getByRole('heading',{name:'Süt düzelt'}).waitFor();await p.getByRole('button',{name:'Önceki gün'}).click();await p.locator('.tk-gun').getByText('Dün',{exact:true}).waitFor();await p.getByRole('button',{name:'Sonraki gün'}).click();
  await p.getByRole('button',{name:'Diğer seçenekler'}).click();await p.getByLabel(/^Not/).waitFor();await p.getByRole('button',{name:'Günlük toplam'}).click();await p.getByLabel('Günün toplam sütü').waitFor();await p.getByRole('button',{name:'Geri',exact:true}).click();await p.locator('.sheet').waitFor({state:'detached'})});
await t('Hayvan: küpe, durum cümlesi, Kayıt ekle ve süzülen hayat listesi',async()=>{
  await git(p,'/hayvanlar');await p.getByPlaceholder(/ara/i).first().fill('Sarıkız');await p.locator('.arow').first().click();esit(await p.locator('.kulak-kupe').innerText(),'TR34 0001');
  if(!/Gebe ve kuruda\. Doğuma \d+ gün kaldı\./.test(await p.locator('.kupeli-durum').innerText()))throw new Error('cümle');esit(await p.locator('.hayat li b').first().innerText(),'Tahmini doğum');
  const f=await p.locator('.hd-foto').boundingBox();esit([f.x,f.y,f.width].join('/'),'0/0/390');esit(await p.locator('.topbar').isVisible(),false);if(S)await p.screenshot({path:S+'/kehribar-hayvan.png'});
  esit(await p.locator('.kh-ac[open]').count(),0);await p.getByText('Kimlik bilgileri').click();await p.getByText('Soy ağacında göster').waitFor();await p.getByRole('button',{name:'Sağlık',exact:true}).click();if((await p.locator('.hayat li b').allInnerTexts()).includes('Tahmini doğum'))throw new Error('süzülmedi');
  await p.getByRole('button',{name:'Kayıt ekle'}).click();await p.getByRole('button',{name:'Tedavi / ilaç'}).click();await p.getByRole('dialog').getByText(/İlaç/).first().waitFor();await p.keyboard.press('Escape');esit(await tasma(p),false)});
await t('İnternet kesilince uyarı şeridi hayvan sayfasındaki geri düğmesinin altında kalmaz',async()=>{
  await p.context().setOffline(true);const u=p.locator('.cevrimdisi-serit').first();await u.waitFor();const g=p.locator('.kh-foto-ust').getByRole('button',{name:'Geri'});const [x,y]=await Promise.all([u.boundingBox(),g.boundingBox()]);
  await p.context().setOffline(false);if(y.y<x.y+x.height)throw new Error('üst üste');await g.click();await p.locator('.arow').first().waitFor()});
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
  await d.locator('.sheet input[type=date]').fill(dun);await d.getByRole('button',{name:'Diğer seçenekler'}).click();await d.getByRole('button',{name:'Sabah + akşam'}).click();await d.getByLabel('Sabah').click();await tus(d,['1','5','2']);await d.getByLabel('Akşam').click();await tus(d,['1','4','1']);
  const onay=d.getByRole('checkbox',{name:/ayrı sağdım/});if(await onay.count()&&await onay.getAttribute('aria-checked')!=='true')await onay.click();await d.getByRole('button',{name:'Kaydet'}).click();await d.locator('.sheet').waitFor({state:'detached'});
  await git(d,'/');await d.waitForTimeout(200);await git(d,'/sut?ekle=1');await d.getByText('Dün 152 L').waitFor();await d.locator('.tuslar').waitFor();await d.waitForTimeout(300);if(S)await d.screenshot({path:S+'/kehribar-dun.png'});
  const [k,a]=await Promise.all([d.locator('.lk').nth(5).boundingBox(),d.locator('.tuslu-alt').boundingBox()]);if(k.y+k.height>a.y+1)throw new Error(`örtülü ${k.y+k.height} > ${a.y}`)});
await d.context().close();
const m=await ac(1280,850,false);
await t('Bilgisayarda tuş takımı yok, klavyeyle yazılır',async()=>{
  await sec(m,'Kehribar');await git(m,'/sut?ekle=1');await m.getByLabel('Sabah').waitFor();await m.waitForFunction(()=>document.activeElement?.dataset?.litre==='');await m.keyboard.type('120');await m.keyboard.press('Tab');await m.keyboard.type('110');
  esit(await m.getByLabel('Sabah').inputValue()+'/'+await m.getByLabel('Akşam').inputValue(),'120/110');esit(await m.locator('.tuslar').isVisible(),false)});

console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close();process.exit(fail||er.length?1:0)})();
