// Sürüm 4.57 – rasyonda lif (NDF), kalsiyum ve fosfor: enerji hesabında çubuklar ve Ca/P oranı, rasyon önerisinde "Lif" ve
// "Mineral" (kalsiyum, fosfor) satırları (eksikse gram önerisi), yem kartında Ca / P / NDF alanları (mermer tozu) – deneme modu, vite :5199.
// Kullanım: node tests/e2e/rasyonmineral.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const git=async(yol)=>{await p.evaluate((y)=>{history.pushState({},'',y);dispatchEvent(new PopStateEvent('popstate'))},yol);await p.waitForTimeout(300)};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);

await t('Rasyon kartı: besin satırında lif (NDF) yazar',async()=>{await git('/yem');await p.locator('.ras-kutular .besin-satir').first().getByText(/yeterli|az|fazla/).first().waitFor();await p.getByRole('button',{name:'Bütün besin değerlerini göster'}).click();await p.locator('.ras-kutular .besin-satir').first().getByText(/Lif %\d+/).waitFor()});

await t('Enerji hesabı: lif, kalsiyum, fosfor çubukları ve Ca/P oranı; tabloda NDF ve Ca/P',async()=>{
  await p.getByRole('button',{name:/Enerji, kuru madde ve protein hesabı/}).click();const d=p.getByRole('dialog');
  for(const x of ['Lif (NDF)','Kalsiyum (Ca)','Fosfor (P)'])await d.locator('.hc',{hasText:x}).waitFor();
  await d.getByText(/Kalsiyum \/ fosfor oranı: [\d,]+/).waitFor();await d.locator('.besin-tablo').getByText(/NDF • Ca %[\d,]+ • P %[\d,]+/).first().waitFor();
  const w=await p.evaluate(()=>document.documentElement.scrollWidth);if(w>390)throw new Error('taşma '+w);
  if(S)await d.screenshot({path:S+'/rasyonmineral-enerji.png'});await d.getByRole('button',{name:'Kapat'}).click()});

await t('Rasyon önerisi: "Lif" ve "Mineral" (kalsiyum, fosfor) satırları; eksikse gram önerisi, önerilen rasyonda lif yeterli',async()=>{
  await p.getByRole('button',{name:'Eldeki yemlerle rasyon öner'}).first().click();const sh=p.locator('.sheet.show');
  await sh.locator('.optim').getByText('Baş başına maliyet').waitFor();const ih=sh.locator('.optim .ihtiyac');
  const lif=ih.locator('.ih',{hasText:'Lif'});await lif.waitFor();if(!(await lif.getAttribute('class')).includes('d-uygun'))throw new Error('lif uygun değil: '+await lif.innerText());
  const m=ih.locator('.ih',{hasText:'Mineral'});await m.getByText(/Ca %[\d,]+ • P %[\d,]+|Ca\/P oranı [\d,]+/).waitFor();
  const az=(await m.getAttribute('class')).includes('d-az'),tk=await sh.locator('[data-test="mineral-takviye"]').count();
  if(az&&!tk)throw new Error('eksik ama gram önerisi yok');if(tk)await sh.locator('[data-test="mineral-takviye"]').getByText(/g (mermer tozu|dikalsiyum fosfat)/).waitFor();
  for(const g of ['Düve','Kuru İnek','Tosun']){await sh.getByLabel('Hangi grup için?').selectOption(g);await sh.locator('.optim').getByText('Baş başına maliyet').waitFor();await p.waitForTimeout(200);
    const l=ih.locator('.ih',{hasText:'Lif'});if(!(await l.getAttribute('class')).includes('d-uygun'))throw new Error(g+' lif: '+await l.innerText())}
  if(S)await sh.screenshot({path:S+'/rasyonmineral-oneri.png'});await sh.getByRole('button',{name:'Kapat'}).click()});

await t('Yem kartı: mermer tozu – kalsiyum alanı, sınır dışı reddedilir, kuru maddeye çevrilip kartta görünür',async()=>{
  await p.locator('.card').getByRole('button',{name:'Yem ekle'}).first().click();await p.getByLabel('Yemin adı').fill('Mermer tozu');await p.locator('#yem-grup').selectOption('Mineral / katkı');
  await p.getByText(/tablo değeri kullanılır: Mermer tozu/).waitFor();await p.getByRole('button',{name:/Besin değerleri/}).click();
  await p.getByLabel('Kalsiyum (Ca)').fill('50');await p.getByRole('button',{name:'Dökme (kg)'}).click();await p.getByRole('button',{name:'Kaydet'}).click();await p.getByText(/Kalsiyum 0 ile 40/).waitFor();
  await p.getByLabel('Kalsiyum (Ca)').fill('38');await p.getByLabel('Fosfor (P)').fill('0');await p.getByText(/Hesapta kullanılacak.*Ca %38,38 • P %0/).waitFor();
  await p.getByRole('button',{name:'Kaydet'}).click();await p.waitForTimeout(400);
  await p.locator('.grow',{hasText:'Mermer tozu'}).first().click();await p.getByRole('dialog').getByText(/Ca %38,38/).waitFor();
  await p.getByRole('dialog').getByRole('button',{name:'Yem bilgilerini düzenle'}).click();await p.getByRole('button',{name:/Besin değerleri/}).waitFor();
  if(await p.getByLabel('Kalsiyum (Ca)').inputValue()!=='38')throw new Error('değer kalmadı');await p.keyboard.press('Escape')});

await t('Sayfa hatası yok',async()=>{if(er.length)throw new Error(er.join(' | '))});
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
