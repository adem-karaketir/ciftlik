// Süt kalitesi ve kalite primi (Sürüm 4.17, deneme modu): Finans › Süt kalitesi, prim kuralları, tahlil girişi,
// aylık ortalama, primin cariye işlenmesi (iki kez işlenmez); çiftçinin Süt sayfasında kooperatif tahlili kartı.
// Kullanım: node tests/e2e/koopkalite.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;const er=[];
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;if(S)await p.screenshot({path:S+'/koopkalite-hata'+fail+'.png'});console.log('✗',ad,e.message.split('\n')[0])}};
const c=await b.newContext({viewport:{width:1280,height:900}});
await c.addInitScript(()=>{try{if(!sessionStorage.getItem('t_bas')){sessionStorage.setItem('t_bas','1');localStorage.clear();
  localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}}catch{}});
let p=await c.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
const sekme=p.getByRole('navigation',{name:'Kooperatif bölümleri'});const d=p.locator('.sheet.show');
await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.getByRole('heading',{name:'Özet'}).waitFor();
await t('Finans › Süt kalitesi açılır; kural yokken ortalamalar görünür, prim sütunu yok',async()=>{
  await sekme.getByRole('link',{name:'Finans'}).click();await p.getByRole('navigation',{name:'Finans bölümleri'}).getByRole('link',{name:'Süt kalitesi'}).click();
  await p.getByRole('heading',{name:'Süt kalitesi'}).waitFor();await p.locator('.koop-kalite tbody tr').first().waitFor();
  await p.getByRole('button',{name:'Prim kurallarını yazın'}).waitFor();if(await p.locator('.koop-kalite th',{hasText:'Prim'}).count())throw new Error('kuralsız prim sütunu')});
await t('Prim kuralları kaydedilir; yanlış sınır reddedilir; prim sütunu ve toplam çıkar',async()=>{
  await p.getByRole('button',{name:'Prim kuralları',exact:true}).click();await d.getByText('Yağ',{exact:true}).waitFor();
  const shsSinir=d.locator('fieldset',{hasText:'Somatik hücre'}).locator('label',{hasText:'Bunun üstü kesinti'}).locator('input');
  await shsSinir.fill('100');await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText(/kesinti sınırı, iyi sınırından büyük/).waitFor();
  await shsSinir.fill('500');if(S)await p.screenshot({path:S+'/koopkalite-kural.png'});await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText('Prim kuralları kaydedildi').waitFor();
  await p.locator('.koop-kalite th',{hasText:'Prim'}).first().waitFor();await p.getByText('Prim − kesinti toplamı').waitFor()});
await t('Tahlil girişi: bugünün tahlili kaydedilir ve ayın ortalamasına girer',async()=>{
  // örnekte her ayın 10'unda ve 25'inde tahlil var; sayı günden güne değişir
  const g=new Date().getDate(),n=1+(g>10)+(g>25);
  await p.getByRole('button',{name:'Tahlil gir'}).click();await d.getByLabel('101 Yağ').waitFor();
  await d.getByLabel('101 Yağ').fill('25');await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText(/yüzde olarak yazın/).waitFor();
  await d.getByLabel('101 Yağ').fill('4,5');await d.getByLabel('101 Somatik hücre').fill('900');if(S)await p.screenshot({path:S+'/koopkalite-giris.png'});
  await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText('1 üyenin tahlili kaydedildi').waitFor();
  await p.locator('.koop-kalite tbody tr',{hasText:'101'}).getByText(`${n} tahlil ort.`).waitFor()});
await t('Primler cariye onayla işlenir; ikinci kez işlenmez',async()=>{
  const dug=p.getByRole('button',{name:/Primleri cariye işle/});await dug.click();await p.getByRole('dialog').getByRole('button',{name:'Evet, işle'}).click();
  await p.getByText(/üyenin kalite primi cariye işlendi/).waitFor();await p.getByRole('button',{name:'Bu ayın primleri cariye işlendi'}).waitFor();
  if(!(await p.getByRole('button',{name:'Bu ayın primleri cariye işlendi'}).isDisabled()))throw new Error('açık');if(S)await p.screenshot({path:S+'/koopkalite-tablo.png',fullPage:true})});
await t('Cari hesapta "Kalite primi" satırı görünür',async()=>{
  await p.getByRole('navigation',{name:'Finans bölümleri'}).getByRole('link',{name:'Cari hesaplar'}).click();await p.locator('.koop-cari tbody tr').first().click();
  await p.getByText(/Kalite primi – /).first().waitFor()});
// ---------- Çiftçi ----------
p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);
await t('Çiftçi: kooperatife bağlıyken Süt sayfasında kalite kartı (ay ortalaması, renkli SHS)',async()=>{
  await p.getByRole('link',{name:'Diğer'}).click();await p.locator('.menu button',{hasText:'Ayarlar'}).first().click();await p.getByRole('button',{name:'Bütün ayarları göster'}).click();const k=p.locator('.card',{hasText:'Kooperatifim'});
  await k.getByLabel('Davet kodu').fill('k7m-4px');await k.getByRole('button',{name:'Kooperatife bağlan'}).click();await k.getByText('Bağlı').waitFor();
  await p.getByRole('link',{name:'Süt'}).first().click();const q=p.locator('.card',{hasText:'Süt kalitesi (kooperatif tahlili)'});await q.waitFor();
  await q.locator('tbody tr').first().waitFor();if(S)await q.screenshot({path:S+'/koopkalite-ciftci.png'})});
if(er.length){fail++;console.log('✗ sayfa hataları',er)}
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
