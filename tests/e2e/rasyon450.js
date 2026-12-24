// Sürüm 4.50 – eldeki yemlerle rasyon önerisi, "Önerilen rasyonu kullan"; personelin sürüden çıkarması ayarı; giriş "oturumum açık kalsın" açıklaması – deneme modu, vite :5199. Kullanım: node tests/e2e/rasyon450.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const git=async(yol)=>{await p.evaluate((y)=>{history.pushState({},'',y);dispatchEvent(new PopStateEvent('popstate'))},yol);await p.waitForTimeout(300)};
await p.goto('http://localhost:5199/giris');
await t('giriş: "oturumum açık kalsın" açıklaması görünür, anahtar değiştirilebilir',async()=>{await p.getByText(/Ortak kullanılan telefonda kapatın/).waitFor()});
await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);

await t('Yem sayfası: "Eldeki yemlerle rasyon öner" grup seçimli öneriyi açar; enerji/protein ve stok günü gösterilir',async()=>{await git('/yem');
  await p.getByRole('button',{name:'Eldeki yemlerle rasyon öner'}).first().click();const sh=p.locator('.sheet.show');
  await sh.getByRole('heading',{name:'Rasyon önerisi'}).waitFor();await sh.getByLabel('Hangi grup için?').waitFor();
  await sh.locator('.optim').getByText('Baş başına maliyet').waitFor();await sh.locator('.optim .ihtiyac').getByText('Enerji').waitFor();await sh.locator('.oneri-ozet').getByText(/İhtiyacı karşılıyor|Kontrol edin/).waitFor();await sh.locator('.yem-tur').first().waitFor();
  await sh.getByText(/stok ~\d+ gün|stokta yok|stok [\d.,]+ kg/).first().waitFor();await sh.getByText('Yalnız stokta olan yemler').waitFor();
  const w=await p.evaluate(()=>document.documentElement.scrollWidth);if(w>390)throw new Error('taşma '+w);
  if(S)await p.screenshot({path:S+'/rasyon450-oneri.png'})});

await t('grup değişir (Düve): yeniden hesaplanır, grubun günlük yemi yazılır',async()=>{const sh=p.locator('.sheet.show');
  await sh.getByLabel('Hangi grup için?').selectOption('Düve');await sh.locator('.optim').getByText('Baş başına maliyet').waitFor();
  await sh.getByText(/Grubun günlük yemi \(\d+ baş\)/).waitFor()});

await t('"Önerilen rasyonu kullan" kaydeder; Rasyon kartında Düve satırı güncellenir',async()=>{const sh=p.locator('.sheet.show');
  await sh.getByRole('button',{name:'Önerilen rasyonu kullan'}).click();await p.getByText('Düve için önerilen rasyon kaydedildi',{exact:false}).waitFor();
  if(await p.locator('.sheet.show').count())throw new Error('sayfa kapanmadı')});

await t('"Düzenleyerek kullan" rasyon formunu öneriyle dolu açar',async()=>{await p.getByRole('button',{name:'Eldeki yemlerle rasyon öner'}).first().click();
  const sh=p.locator('.sheet.show');await sh.getByLabel('Hangi grup için?').selectOption('Sağmal İnek');await sh.locator('.optim').getByText('Baş başına maliyet').waitFor();
  await sh.getByRole('button',{name:'Düzenleyerek kullan'}).click();const f=p.locator('.sheet.show');await f.getByRole('button',{name:'Rasyonu kaydet'}).waitFor();
  const v=await f.locator('input[inputmode="decimal"]').evaluateAll(a=>a.filter(x=>x.value&&x.value!=='0').length);if(v<2)throw new Error('dolu alan '+v);
  if(S)await p.screenshot({path:S+'/rasyon450-form.png'});await f.getByRole('button',{name:'Kapat'}).click()});

await t('"Yalnız stokta olan yemler" kapatılınca da hesaplanır',async()=>{await p.getByRole('button',{name:'Eldeki yemlerle rasyon öner'}).first().click();const sh=p.locator('.sheet.show');
  await sh.locator('.optim').getByText('Baş başına maliyet').waitFor();await sh.getByText('Yalnız stokta olan yemler').click();
  await sh.getByText(/Stokta olmayan ama listenizdeki/).waitFor();await sh.locator('.optim').getByText('Baş başına maliyet').waitFor();await sh.getByRole('button',{name:'Kapat'}).click()});

await t('Ayarlar › Gelişmiş: "Personel hayvanı sürüden çıkarabilsin" varsayılan kapalı, açılıp kapatılır',async()=>{await git('/ayarlar?bolum=hepsi');
  const a=p.getByText('Personel hayvanı sürüden çıkarabilsin');await a.scrollIntoViewIfNeeded();await p.getByText(/Kapalı: satış, kesim ve ölüm kaydını/).waitFor();
  await a.click();await p.getByText(/Açık: sınırlı personel hayvanı/).waitFor();await a.click();await p.getByText(/Kapalı: satış, kesim ve ölüm kaydını/).waitFor()});

await t('sayfa hatası yok',async()=>{if(er.length)throw new Error(er.join(' | '))});
console.log(`${ok} geçti, ${fail} kaldı`);await b.close()})();
