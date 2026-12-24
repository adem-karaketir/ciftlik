// Sürüm 4.91: süt düşüşü uyarısı (örnek veriler, telefon). Kullanım: node tests/e2e/sutdusus.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
const d=p.getByRole('dialog');const git=n=>p.getByRole('link',{name:n,exact:true}).first().click();
await t('Tank takibinde uyarı yok',async()=>{await git('Süt');await p.getByRole('heading',{name:'Son 30 gün'}).waitFor();if(await p.getByText('Sütü düşen inekler').count())throw new Error('uyarı var')});
await t('Hayvan bazlı takipte Süt sayfası düşen ineği gösterir',async()=>{await git('Diğer');await p.locator('.menu button',{hasText:'Ayarlar'}).first().click();await p.getByRole('button',{name:'Bütün ayarları göster'}).click();
  await p.getByRole('button',{name:/Hayvan bazlı takip/}).click();await p.getByRole('button',{name:'Değişikliği onayla'}).click();await p.getByText('Hayvan bazlı takip seçildi').waitFor();
  await git('Süt');const n=p.locator('.note',{hasText:'Sütü düşen inekler'});await n.waitFor();const m=await n.innerText();if(!/Ceylan: Son ölçülen süt .* L; son ölçümlerdeki olağanı .* L \(%\d+ düşük\)/.test(m))throw new Error(m);
  if(await n.getByRole('link').count()!==1)throw new Error('birden çok inek');await n.scrollIntoViewIfNeeded();await p.screenshot({path:S+'/sutdusus-sut.png'})});
await t('İnek kartında uyarı ve bakılacaklar',async()=>{await p.locator('.note',{hasText:'Sütü düşen inekler'}).getByRole('link').click();const n=p.locator('.card .note',{hasText:'Sütü düştü'});await n.getByText(/veterineri arayın/).waitFor();
  await n.scrollIntoViewIfNeeded();await p.screenshot({path:S+'/sutdusus-kart.png'})});
await t('Görevler\'deki hatırlatma ineğin sayfasını açar',async()=>{await p.goto('http://localhost:5199/panel').catch(()=>{});await p.waitForTimeout(500);
  await git('Diğer');await p.locator('.menu button',{hasText:'Ayarlar'}).first().click();await p.getByRole('button',{name:'Bütün ayarları göster'}).click();
  if(await p.getByRole('button',{name:/Hayvan bazlı takip/}).getAttribute('aria-pressed')!=='true'){await p.getByRole('button',{name:/Hayvan bazlı takip/}).click();const o=p.getByRole('button',{name:'Değişikliği onayla'});if(await o.isVisible().catch(()=>false))await o.click()}
  await p.waitForTimeout(400);await git('Diğer');await p.locator('.menu button',{hasText:'Görevler'}).first().click();
  const h=p.getByText(/Sütü düştü: .*Ceylan/).first();await h.waitFor();await h.scrollIntoViewIfNeeded();await p.screenshot({path:S+'/sutdusus-gorev.png'});await h.click();await p.waitForURL(/hayvanlar\/10/)});
await t('Normal süt girilince uyarı kalkar',async()=>{await git('Süt');
  for(const sg of ['Sabah']){await p.getByRole('button',{name:'Süt ekle'}).first().click();await d.waitFor();
    await d.getByRole('radio',{name:sg}).or(d.getByRole('button',{name:sg,exact:true})).first().click();await d.locator('#isut-10').fill('19');await d.getByText('Bu ineklerin sütünü ayrı tuttum').click();await d.getByRole('button',{name:'Kaydet'}).click();
    await p.getByText(/sütü kaydedildi/).first().waitFor();await d.waitFor({state:'hidden'})}
  if(await p.getByText('Sütü düşen inekler').count())throw new Error('uyarı duruyor')});
const w=await p.evaluate(()=>document.documentElement.scrollWidth);if(w>390){fail++;console.log('✗ yatay taşma',w)}
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
