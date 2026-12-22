// Hayvan ekle > e-Devlet'ten doldur (Sürüm 3.54, deneme modu): sorgu sayfası açılır ve küpe kopyalanır, yapıştırılan sonuç forma yazılır,
// aşılar hayvanın aşı geçmişine kaydedilir, alakasız metinde uyarı, kesilmiş/erkek hayvan uyarısı, düzenlemede de sorgu (3.84).
// Kullanım: node tests/e2e/edevlet.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
const SONUC=`Büyükbaş Hayvan Bilgileri
Küpe No
TR500000542986
Doğum Tarihi
23/01/2019
Irkı
Simental
Türü
Sığır
Cinsiyeti
Dişi
Durumu
Canlı
Son Aşı Bilgileri
Aşı Tarihi	Aşı Grubu
16/09/2026	ŞAP
17/03/2026	ŞAP
29/04/2021	LSD
05/06/2020	LSD
16/09/2026	BRUCELLA
15/04/2019	BRUCELLA
Bu hizmeti e-Devlet Kapısı mobil uygulamasından kullanmak ister misiniz?`;
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1,permissions:['clipboard-read','clipboard-write']});
const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await c.route('https://www.turkiye.gov.tr/**',r=>r.fulfill({status:200,contentType:'text/html',body:'<h1>e-Devlet (taklit)</h1>'}));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;await p.screenshot({path:S+'/edevlet-hata'+fail+'.png'});console.log('✗',ad,e.message.split('\n')[0])}};
const go=async u=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(500)};
const d=p.locator('.sheet.show');
await p.clock.setFixedTime(new Date('2026-12-06T08:00:00'));
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
const rehber=p.getByRole('button',{name:'Şimdi değil'});if(await rehber.count())await rehber.click();
await t('Sorgu sayfası yeni sekmede açılır, küpe numarası panoya kopyalanır',async()=>{await go('/hayvanlar');await p.getByRole('button',{name:'Hayvan ekle'}).first().click();
  await d.getByLabel('Küpe no').fill('TR500000542986');await d.getByRole('button',{name:"e-Devlet'ten elle kopyala–yapıştır"}).click();
  const [yeni]=await Promise.all([c.waitForEvent('page'),d.getByRole('button',{name:'e-Devlet sorgu sayfasını aç'}).click()]);
  await yeni.waitForLoadState();if(!yeni.url().includes('gtvh-kupe-ile-buyukbas-hayvan-sorgulama'))throw new Error('adres '+yeni.url());await yeni.close();
  const pano=await p.evaluate(()=>navigator.clipboard.readText());if(pano!=='TR500000542986')throw new Error('pano '+pano);
  await d.getByText('Küpe numarası kopyalandı').waitFor()});
await t('Yapıştır: küpe, doğum tarihi, ırk, cinsiyet ve 6 aşı forma yazılır',async()=>{await p.evaluate(s=>navigator.clipboard.writeText(s),SONUC);
  await d.getByRole('button',{name:'Yapıştır',exact:true}).click();await d.getByText("e-Devlet'ten alınan bilgiler yazıldı:").waitFor();
  if(await d.getByLabel('Küpe no').inputValue()!=='542986')throw new Error('küpe');
  if(await d.getByLabel('Doğum tarihi',{exact:true}).inputValue()!=='2019-01-23')throw new Error('doğum '+await d.getByLabel('Doğum tarihi',{exact:true}).inputValue());
  if(await d.locator('#irk').inputValue()!=='Simental')throw new Error('ırk');
  await d.getByText("e-Devlet'teki aşıları da kaydet (6)").waitFor();if(await d.locator('.edevlet-asi li').count()!==6)throw new Error('aşı listesi');
  await d.locator('.edevlet-asi').getByText('Brusella').first().waitFor();await d.locator('.edevlet-asi').getByText('Nodüler ekzantem (LSD)').first().waitFor();
  await d.screenshot({path:S+'/edevlet-form.png'});
  const w=await p.evaluate(()=>document.documentElement.scrollWidth);if(w>390)throw new Error('yatay taşma '+w)});
await t('Kaydedince aşılar hayvanın sayfasında görünür',async()=>{await d.getByRole('button',{name:'Kaydet',exact:true}).click();await p.getByText('TR500000542986 kaydedildi').waitFor();
  if(!/\/hayvanlar\/./.test(p.url())){await go('/hayvanlar');await p.getByText('TR500000542986').first().click();await p.waitForTimeout(400)}
  const kart=p.locator('.card',{has:p.getByRole('heading',{name:'Aşılar'})});await kart.waitFor();const m=await kart.innerText();
  for(const x of ['Şap','Brusella','LSD'])if(!m.includes(x))throw new Error(x+' yok: '+m.slice(0,200));await kart.screenshot({path:S+'/edevlet-asilar.png'})});
await t('Alakasız metin yapıştırılınca uyarı, form değişmez',async()=>{await p.goto('http://localhost:5199/hayvanlar');await p.getByRole('button',{name:'Hayvan ekle'}).first().click();await d.getByLabel('Küpe no').waitFor();await p.waitForTimeout(500);
  await d.getByRole('button',{name:"e-Devlet'ten elle kopyala–yapıştır"}).click();const kutu=d.getByRole('textbox',{name:'e-Devlet sonucu'});await kutu.waitFor();await kutu.fill('merhaba');await d.getByText(/küpe numarası veya doğum tarihi bulunamadı/).waitFor();
  if(await d.getByLabel('Küpe no').inputValue()!=='')throw new Error('küpe doldu')});
await t('Kesilmiş erkek hayvan: Erkek seçilir, durum uyarısı çıkar',async()=>{await d.getByRole('textbox',{name:'e-Devlet sonucu'}).fill('Küpe No\tTR 06 1234567\nDoğum Tarihi\t02.03.2024\nIrkı\tHOLŞTAYN\nCinsiyeti\tErkek\nDurumu\tKesildi');
  await d.getByText(/durumu: Kesildi/).waitFor();if(await d.getByLabel('Küpe no').inputValue()!=='TR061234567')throw new Error('küpe');
  if(await d.locator('#irk').inputValue()!=='Holstein')throw new Error('ırk');if(await d.getByRole('group',{name:'Cinsiyet'}).getByRole('button',{name:'Erkek'}).getAttribute('aria-pressed')!=='true')throw new Error('erkek seçilmedi');
  await p.keyboard.press('Escape');await p.waitForTimeout(300)});
await t('Düzenlemede de e-Devlet: yanlış küpe düzeltilip sorgulanır, bilgiler ve aşı yazılır; ikinci kez aynı aşı yazılmaz (3.84)',async()=>{await go('/hayvanlar/4');await p.getByRole('button',{name:/Düzenle/}).first().click();await d.getByLabel('Küpe no').waitFor();
  await d.getByRole('button',{name:"e-Devlet'ten bilgileri getir"}).waitFor();
  const std=d.getByRole('button',{name:'Standart TR küpesi gir'});if(await std.count())await std.click();
  await d.getByLabel('Küpe il kodu (2 rakam)').fill('50');await d.getByLabel('Küpe no').fill('919191');
  await d.getByRole('button',{name:"e-Devlet'ten elle kopyala–yapıştır"}).click();
  const R='Küpe No\tTR500000919191\nDoğum Tarihi\t10.02.2021\nIrkı\tSimental\nCinsiyeti\tDişi\nDurumu\tCanlı\nSon Aşı Bilgileri\nAşı Tarihi\tAşı Grubu\n02/11/2026\tŞAP';
  await d.getByRole('textbox',{name:'e-Devlet sonucu'}).fill(R);await d.getByText("e-Devlet'ten alınan bilgiler yazıldı:").waitFor();
  if(await d.getByLabel('Doğum tarihi',{exact:true}).inputValue()!=='2021-02-10')throw new Error('doğum');
  await d.getByText("e-Devlet'teki aşıları da kaydet (1)").waitFor();
  await d.getByLabel('Küpe değişikliğinin nedeni').fill('Yanlış girilmişti');
  await d.getByRole('button',{name:'Kaydet',exact:true}).click();await p.getByText('Hayvan bilgileri güncellendi').waitFor();
  await p.locator('.hero-info').getByText('TR500000919191').waitFor();
  const kart=p.locator('.card',{has:p.getByRole('heading',{name:'Aşılar'})});await p.waitForTimeout(300);const at=await kart.innerText();if(!/Şap/.test(at))throw new Error('aşı yok: '+at.slice(0,400));
  await p.getByRole('button',{name:/Düzenle/}).first().click();await d.getByRole('button',{name:"e-Devlet'ten elle kopyala–yapıştır"}).click();
  await d.getByRole('textbox',{name:'e-Devlet sonucu'}).fill(R);await d.getByText("e-Devlet'ten alınan bilgiler yazıldı:").waitFor();
  if(await d.getByText(/e-Devlet'teki aşıları da kaydet/).count())throw new Error('aynı aşı yeniden önerildi');
  await p.keyboard.press('Escape');await p.waitForTimeout(300)});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
