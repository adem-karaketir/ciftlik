// BSKS icmal (Sürüm 4.18, deneme modu): Finans › BSKS icmal, eksik bilgi ve olağan dışı inek başına süt uyarısı,
// işletme no biçim denetimi, bilgilerin kaydı, iki sayfalı Excel indirme.
// Kullanım: node tests/e2e/koopbsks.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;const er=[];
const c=await b.newContext({viewport:{width:1280,height:900},acceptDownloads:true});
await c.addInitScript(()=>{try{localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}catch{}});
const p=await c.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;if(S)await p.screenshot({path:S+'/koopbsks-hata'+fail+'.png',fullPage:true});console.log('✗',ad,e.message.split('\n')[0])}};
await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.getByRole('heading',{name:'Özet'}).waitFor();
const satir=(no)=>p.locator('.koop-bsks tbody tr',{has:p.locator('td.num',{hasText:new RegExp('^'+no+'$')})});
await t('Finans › BSKS icmal açılır; eksik ve olağan dışı satırlar uyarılır',async()=>{
  await p.getByRole('navigation',{name:'Kooperatif bölümleri'}).getByRole('link',{name:'Finans'}).click();
  await p.getByRole('navigation',{name:'Finans bölümleri'}).getByRole('link',{name:'BSKS icmal'}).click();await p.getByRole('heading',{name:'BSKS icmal'}).waitFor();
  await p.locator('.koop-bsks tbody tr').first().waitFor();await p.getByText(/üyede kontrol gerekiyor/).waitFor();
  await satir('106').getByText('İşletme no yok').waitFor();await satir('104').getByText(/çok yüksek/).waitFor();
  if(S)await p.screenshot({path:S+'/koopbsks.png',fullPage:true})});
await t('Yanlış işletme no kaydedilmez; doğrusu ve inek sayısı kaydedilince uyarı kalkar',async()=>{
  await p.getByLabel('106 işletme no').fill('12AB');await p.getByLabel('106 inek sayısı').fill('9');
  await p.getByRole('button',{name:/Bilgileri kaydet \(1\)/}).click();await p.getByText(/TR ile başlayan rakamlar/).waitFor();
  await p.getByLabel('106 işletme no').fill('tr 42 0000 555666');await p.getByRole('button',{name:/Bilgileri kaydet \(1\)/}).click();await p.getByText('1 üyenin bilgisi kaydedildi').waitFor();
  if(await p.getByLabel('106 işletme no').inputValue()!=='TR420000555666')throw new Error('biçim: '+await p.getByLabel('106 işletme no').inputValue());
  if(await satir('106').getByText('İşletme no yok').count())throw new Error('uyarı kalmadı değil')});
await t('Excel iki sayfa (İcmal, Bilgi) olarak iner',async()=>{
  const [d]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:"Excel'e indir"}).click()]);
  if(!/^bsks-icmal-\d{4}-\d{2}\.xlsx$/.test(d.suggestedFilename()))throw new Error(d.suggestedFilename());
  const buf=require('fs').readFileSync(await d.path());const s=buf.toString('latin1');if(!s.includes('xl/worksheets/sheet2.xml'))throw new Error('ikinci sayfa yok')});
if(er.length){fail++;console.log('✗ sayfa hataları',er)}
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
