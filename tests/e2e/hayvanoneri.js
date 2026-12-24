// Sürüm 4.53 – hayvana özel rasyon formunda "Eldeki yemlerle rasyon öner" (grup önerisinin aynısı: stoktaki yemler, ihtiyaç kontrolü,
// "Önerilen rasyonu kullan") – deneme modu, vite :5199. Kullanım: node tests/e2e/hayvanoneri.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const git=async(yol)=>{await p.evaluate((y)=>{history.pushState({},'',y);dispatchEvent(new PopStateEvent('popstate'))},yol);await p.waitForTimeout(300)};
const kart=()=>p.locator('.card',{has:p.getByRole('heading',{name:'Yem (rasyon)'})});
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);

await t('hayvan bazlı yem açılır',async()=>{await git('/ayarlar?bolum=hepsi');const k=p.getByRole('button',{name:/Hayvan bazlı \(gelişmiş\)/});await k.scrollIntoViewIfNeeded();await k.click();
  await p.locator('.sheet.show').getByRole('button',{name:'Değişikliği onayla'}).click();await p.getByText(/Özel rasyonu olan hayvan:/).waitFor()});

await t('sağmal inek: formda "Eldeki yemlerle rasyon öner"; hedef süt bu inek için, ihtiyaç kontrolü ve stok günü görünür',async()=>{await git('/hayvanlar/4');
  await kart().getByRole('button',{name:'Özel rasyon ver'}).click();const sh=p.locator('.sheet.show');
  await sh.getByRole('button',{name:'Eldeki yemlerle rasyon öner'}).click();
  await sh.getByText('Hedef süt (bu inek)').waitFor();await sh.getByText(/Bu ineğin ölçülen günlük ortalaması|Sürünün son 7 gün ortalaması/).waitFor();
  await sh.locator('.optim').getByText('Baş başına maliyet').waitFor();await sh.locator('.optim .ihtiyac').getByText('Enerji').waitFor();
  await sh.locator('.oneri-ozet').getByText(/İhtiyacı karşılıyor|Kontrol edin/).waitFor();await sh.getByText('Yalnız stokta olan yemler').waitFor();
  await sh.getByText(/stok ~\d+ gün|stokta yok|stok [\d.,]+ kg/).first().waitFor();
  if(await sh.getByText(/Grubun günlük yemi/).count())throw new Error('grup satırı tek hayvanda görünmemeli');
  await sh.getByRole('button',{name:'Önerilen rasyonu kullan'}).waitFor();
  const w=await p.evaluate(()=>document.documentElement.scrollWidth);if(w>390)throw new Error('taşma '+w);
  if(S)await p.screenshot({path:S+'/hayvanoneri-form.png'})});

await t('stok günü sürünün geri kalanının tüketimiyle hesaplanır (tek hayvana göre şişmez)',async()=>{const sh=p.locator('.sheet.show');
  const gunler=await sh.locator('.optim .glist').getByText(/stok ~\d+ gün/).allInnerTexts();const n=gunler.map(x=>+x.match(/\d+/)[0]);
  if(n.some(x=>x>365))throw new Error('stok günü çok yüksek: '+gunler.join(', '))});

await t('"Bu rasyonu forma aktar" alanları doldurur, kaydetmeden kalır',async()=>{const sh=p.locator('.sheet.show');
  await sh.getByRole('button',{name:'Bu rasyonu forma aktar'}).click();await sh.getByText('Forma aktarıldı – kaydetmeyi unutmayın').waitFor();
  const v=await sh.locator('input[inputmode="decimal"]').evaluateAll(a=>a.filter(x=>x.value&&x.value!=='0').length);if(v<2)throw new Error('dolu alan '+v);
  if(await kart().getByText('Hayvana özel').count())throw new Error('kaydetmeden kaydedildi')});

await t('"Önerilen rasyonu kullan" hayvana kaydeder; kart "Hayvana özel" olur',async()=>{const sh=p.locator('.sheet.show');
  await sh.getByRole('button',{name:'Önerilen rasyonu kullan'}).click();await p.getByText('Önerilen rasyon bu hayvana kaydedildi',{exact:false}).waitFor();
  await kart().getByText('Hayvana özel').waitFor();if(await p.locator('.sheet.show').count())throw new Error('pencere kapanmadı');
  if(S)await p.screenshot({path:S+'/hayvanoneri-kart.png'})});

await t('Yem sayfasında özel rasyon listesinde görünür; grup önerisi eskisi gibi çalışır',async()=>{await git('/yem');await p.getByText('Hayvana özel rasyon (1 hayvan)').waitFor();
  await p.getByRole('button',{name:'Eldeki yemlerle rasyon öner'}).first().click();const sh=p.locator('.sheet.show');
  await sh.getByLabel('Hangi grup için?').waitFor();await sh.getByText(/Grubun günlük yemi \(\d+ baş\)/).waitFor();await sh.getByRole('button',{name:'Kapat'}).click()});

await t('düve: hedef süt sorulmaz, ihtiyaç düve değerleriyle hesaplanır',async()=>{await git('/hayvanlar/16');
  await kart().getByRole('button',{name:'Özel rasyon ver'}).click();const sh=p.locator('.sheet.show');
  await sh.getByRole('button',{name:'Eldeki yemlerle rasyon öner'}).click();await sh.getByText(/İhtiyaç düve değerleriyle hesaplanır/).waitFor();
  if(await sh.getByText(/Hedef süt/).count())throw new Error('düvede hedef süt');
  await sh.locator('.optim').getByText(/Baş başına maliyet|dengeli rasyon kurulamıyor/).first().waitFor();await sh.getByRole('button',{name:'Kapat'}).click()});

await t('sayfa hatası yok',async()=>{if(er.length)throw new Error(er.join(' | '))});
console.log(`${ok} geçti, ${fail} kaldı`);await b.close()})();
