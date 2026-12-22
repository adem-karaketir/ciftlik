// Sürüm 4.25 (deneme modu): Süt › Sağmal / Kuru ekranı – inek listesi, seçim, kaydetme ve kuruya çıkarma kaydı.
// Kullanım: node tests/e2e/sagmalkuru.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;if(S)await p.screenshot({path:S+'/sagmalkuru-hata'+fail+'.png'});console.log('✗',ad,e.message.split('\n')[0])}};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
const rehber=p.getByRole('button',{name:'Şimdi değil'});if(await rehber.count())await rehber.click();
const d=p.getByRole('dialog');const git=async(u)=>{await p.evaluate((u)=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(400)};
await t('Süt › Sağmal / Kuru: inekler fotoğraf ve seçimle listelenir, düve listede yok',async()=>{await git('/sut');
  await p.getByRole('button',{name:'Sağmal / Kuru'}).click();await d.waitFor();
  await d.getByRole('group',{name:'Benekli durumu'}).waitFor();if(await d.getByRole('group',{name:'Kiraz durumu'}).count())throw new Error('düve listede');
  await d.getByRole('button',{name:'Değişiklik yok, kapat'}).waitFor();
  if(S)await d.screenshot({path:S+'/sagmalkuru.png'})});
await t('Benekli Kuru seçilip kaydedilir; kuruya çıkarma kaydı yazılır',async()=>{
  await d.getByRole('group',{name:'Benekli durumu'}).getByRole('button',{name:'Kuru'}).click();await d.getByText(/1\s*değişiklik/).waitFor();
  await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText('1 ineğin durumu kaydedildi').waitFor();
  await git('/hayvanlar/2');await p.getByText('Kuruya çıkarma').first().waitFor()});
await t('Ekran yeniden açılınca Benekli Kuru seçili gelir',async()=>{await git('/sut');await p.getByRole('button',{name:'Sağmal / Kuru'}).click();await d.waitFor();
  if(await d.getByRole('group',{name:'Benekli durumu'}).getByRole('button',{name:'Kuru'}).getAttribute('aria-pressed')!=='true')throw new Error('kuru değil')});
if(er.length){fail++;console.log('✗ sayfa hataları',er)}
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
