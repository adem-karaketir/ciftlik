// e-Devlet hayvan listesinden sürü yükleme (Sürüm 4.16, deneme modu): "Nasıl yaparım?" adımları, yapıştırılan listenin okunması,
// kayıtlı küpelerin atlanması, eksik bilgili satırların seçilememesi ve toplu ekleme (anne bağıyla).
// Kullanım: node tests/e2e/edevletsuru.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;if(S)await p.screenshot({path:S+'/edevletsuru-hata'+fail+'.png'});console.log('✗',ad,e.message.split('\n')[0])}};
const go=async u=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(500)};
const d=p.locator('.sheet.show');
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
const rehber=p.getByRole('button',{name:'Şimdi değil'});if(await rehber.count())await rehber.click();
await go('/hayvanlar');
const mevcut=(await p.locator('.arow .kupe').allTextContents()).map(x=>x.trim()).find(x=>/^TR/.test(x));
await t('Düğme açılır, Nasıl yaparım adımları ve e-Devlet bağlantısı görünür',async()=>{
  await p.getByRole('button',{name:'Hayvan ekle'}).first().click();await d.getByRole('button',{name:'Toplu kayıt'}).click();await d.getByRole('region',{name:'Nasıl yaparım'}).waitFor();
  await d.getByRole('button',{name:"e-Devlet'te aç"}).waitFor();await d.getByLabel('e-Devlet belgesi (PDF)').waitFor({state:'attached'});
  await d.getByRole('button',{name:'Nasıl yaparım?'}).click();if(await d.getByRole('region',{name:'Nasıl yaparım'}).count())throw new Error('kapanmadı');
  await d.getByRole('button',{name:'Nasıl yaparım?'}).click();await d.getByRole('region',{name:'Nasıl yaparım'}).waitFor();
  if(S)await p.screenshot({path:S+'/edevletsuru-adim.png'})});
await t('Yapıştırılan liste okunur; kayıtlı ve eksik satırlar seçilemez',async()=>{
  const metin=['Küpe No\tAna Küpe No\tDoğum Tarihi\tIrkı\tCinsiyeti',
    'TR 06 0099887701\t\t01.03.2019\tSiyah Alaca\tDişi',
    'TR 06 0099887702\tTR 06 0099887701\t15.04.2023\tSiyah Alaca\tDişi',
    'TR 06 0099887703\t\t\tSimental\t',
    mevcut+'\t\t01.01.2020\tMontofon\tDişi'].join('\n');
  await d.getByLabel('e-Devlet hayvan listesi').fill(metin);
  await d.getByText(/4\s*hayvan bulundu/).waitFor();await d.getByText(/1\s*tanesi zaten kayıtlı/).waitFor();
  await d.getByText(/1 hayvanın doğum tarihi veya cinsiyeti okunamadı/).waitFor();
  const kutular=d.getByRole('list',{name:'Bulunan hayvanlar'}).getByRole('checkbox');
  if(await kutular.count()!==4)throw new Error('satır '+await kutular.count());
  if(!(await kutular.nth(2).isDisabled())||!(await kutular.nth(3).isDisabled()))throw new Error('pasif değil');
  await d.getByText(/• Zaten kayıtlı/).waitFor();await d.getByText(/Anne TR/).waitFor();
  await d.getByRole('button',{name:'2 hayvanı ekle'}).waitFor();
  if(S)await p.screenshot({path:S+'/edevletsuru-liste.png'})});
await t('Ekle: iki hayvan sürüye girer, yavrunun annesi bağlanır',async()=>{
  await d.getByRole('button',{name:'2 hayvanı ekle'}).click();await p.getByText('2 hayvan sürüye eklendi').waitFor();await p.waitForTimeout(400);
  await p.getByPlaceholder('Küpe no veya isim ile ara').fill('0099887702');await p.waitForTimeout(300);
  await p.locator('.arow').first().click();await p.waitForTimeout(600);
  await p.getByText(/99887701/).first().waitFor();
  await p.getByText('İşletmede doğdu').first().waitFor()});
await t('Aynı liste yeniden yapıştırılınca hepsi kayıtlı görünür',async()=>{await go('/hayvanlar');
  await p.getByRole('button',{name:'Hayvan ekle'}).first().click();await d.getByRole('button',{name:'Toplu kayıt'}).click();
  await d.getByLabel('e-Devlet hayvan listesi').fill('TR 06 0099887701\t01.03.2019\tDişi\nTR 06 0099887702\t15.04.2023\tDişi');
  await d.getByText(/2\s*tanesi zaten kayıtlı/).waitFor();if(!(await d.getByRole('button',{name:'0 hayvanı ekle'}).isDisabled()))throw new Error('açık')});
await t('Hayvan ekle › Toplu kayıt sekmesi: adımlar, Yazdır/PDF anlatımı ve işletme no ayıklanır',async()=>{await p.keyboard.press('Escape');await p.waitForTimeout(400);if(await d.count()){await d.getByRole('button',{name:'Kapat'}).first().click();await p.waitForTimeout(400)}await go('/hayvanlar');
  await p.getByRole('button',{name:'Hayvan ekle'}).first().click();await d.getByRole('group',{name:'Kayıt şekli'}).waitFor();
  await d.getByRole('button',{name:'Toplu kayıt'}).click();
  const r=d.getByRole('region',{name:'Nasıl yaparım'});await r.waitFor();
  for(const a of ['Adım 1: Siteyi açın','Adım 2: Giriş yapın',"Adım 3: Yazdır'a basın",'Adım 4: PDF olarak kaydedin','Adım 5: Belgeyi seçin'])await r.getByRole('region',{name:a}).waitFor({state:'attached'});
  await r.getByRole('img',{name:/Kimliğimi Şimdi Doğrula/}).waitFor({state:'attached'});await r.getByRole('img',{name:/Yazdır/}).waitFor({state:'attached'});
  if(S)await r.screenshot({path:S+'/edevletsuru-rehber1.png'});
  await r.getByRole('button',{name:'Sonraki adım'}).click();await p.waitForTimeout(600);if(S)await r.screenshot({path:S+'/edevletsuru-rehber2.png'});
  await r.getByRole('button',{name:'3. adım'}).click();await p.waitForTimeout(600);if(S)await r.screenshot({path:S+'/edevletsuru-rehber3.png'});
  if(await r.getByRole('button',{name:'3. adım'}).getAttribute('aria-current')!=='true')throw new Error('adım geçmedi');
  const yuklu=await p.evaluate(()=>[...document.querySelectorAll('.er img')].every(i=>i.complete&&i.naturalWidth>0));if(!yuklu)throw new Error('görsel yüklenmedi');
  await d.getByRole('button',{name:"e-Devlet'te aç"}).waitFor();await d.getByRole('button',{name:'Bağlantıyı kopyala'}).waitFor();
  await d.getByLabel('e-Devlet hayvan listesi').fill('İşletme No\tKüpe No\tTür\tIrk\tCinsiyet\tDoğum Tarihi\nTR060000020230\tTR 06 0099887711\tSığır\tSimental\tDişi\t01.03.2019\nTR060000020230\tTR 06 0099887712\tSığır\tSimental\tErkek\t01.03.2024');
  await d.getByText(/2\s*hayvan bulundu/).waitFor();
  if(S)await p.screenshot({path:S+'/edevletsuru-sekme.png'});
  await d.getByRole('button',{name:'Tek hayvan'}).click();await d.getByLabel(/Küpe/).first().waitFor()});
if(er.length){fail++;console.log('✗ sayfa hataları',er)}
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
