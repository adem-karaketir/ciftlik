// Sürüm 4.24 (deneme modu): tohumlama kaydı olmayan boş inek gebe çıktığında tohumlama aynı formda girilir; doğal aşımda tosun fotoğraflı karttan seçilir.
// Kullanım: node tests/e2e/gebebirlikte.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;if(S)await p.screenshot({path:S+'/gebebirlikte-hata'+fail+'.png'});console.log('✗',ad,e.message.split('\n')[0])}};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
const rehber=p.getByRole('button',{name:'Şimdi değil'});if(await rehber.count())await rehber.click();
const d=p.getByRole('dialog');const git=async(u)=>{await p.evaluate((u)=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(400)};
await t('Boş inekte Gebelik kontrolü › Gebe: tohumlama alanları açılır, tahmini doğum görünür',async()=>{await git('/hayvanlar/16');
  await p.getByRole('button',{name:'Üreme kaydı'}).click();await d.waitFor();await d.getByLabel('Olay').selectOption('gebelik_kontrol');
  await d.getByText(/tohumlama kaydı yok/).first().waitFor();await d.getByRole('button',{name:'Gebe',exact:true}).click();
  await d.getByRole('group',{name:'Tohumlama bilgisi'}).waitFor();await d.getByText(/Tahmini doğum:/).waitFor();
  await d.getByRole('button',{name:'Boğa (doğal)'}).click();const k=d.getByRole('radiogroup',{name:'Boğa seçin'}).getByRole('radio');
  if(await k.count()<2)throw new Error('tosun kartı yok');await k.first().click();
  if(S)await d.screenshot({path:S+'/gebebirlikte-form.png'})});
await t('Kaydet: tohumlama ve gebelik birlikte yazılır, hayvan gebe görünür',async()=>{await d.getByRole('button',{name:'Kaydet'}).click();
  await p.getByText(/Tohumlama ve gebelik kaydedildi; tahmini doğum/).waitFor();await p.waitForTimeout(400);
  await p.locator('[data-test="gebelik-cubugu"]').waitFor();await p.getByText(/Boğa • TR\d{2} \d+/).first().waitFor()});
await t('Çok yakın tohumlama tarihi reddedilir',async()=>{await git('/hayvanlar/6');
  await p.getByRole('button',{name:'Üreme kaydı'}).click();await d.waitFor();await d.getByLabel('Olay').selectOption('gebelik_kontrol');
  await d.getByRole('button',{name:'Gebe',exact:true}).click();const tl=d.getByRole('group',{name:'Tohumlama bilgisi'}).locator('input').first();
  const bugun=await d.getByLabel('Tarih',{exact:true}).inputValue();await tl.fill(bugun);await d.getByRole('button',{name:'Kaydet'}).click();
  await d.getByText(/en az 25 gün önce/).waitFor()});
if(er.length){fail++;console.log('✗ sayfa hataları',er)}
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
