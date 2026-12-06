// Hayvan ekle > Küpeyi fotoğrafla oku (Sürüm 3.55, deneme modu): çizilmiş sarı küpe resimleri telefonda (Tesseract) okunur,
// numara Küpe no alanına yazılır ve e-Devlet bölümü açılır; numarasız resimde uyarı. Kullanım: node tests/e2e/kupefoto.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
const kupe=(ust,alt,buyuk,aci=0)=>`<html><body style="margin:0;background:#6b7d4f;display:grid;place-items:center;width:900px;height:900px">
<div style="transform:rotate(${aci}deg);width:520px;height:600px;background:#f2c21b;border-radius:120px 120px 60px 60px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Arial,sans-serif;font-weight:bold;color:#111;box-shadow:inset 0 0 40px rgba(0,0,0,.25)">
<div style="width:70px;height:70px;border-radius:50%;background:#c9a010;margin-bottom:30px"></div>
<div style="font-size:64px">${ust}</div><div style="font-size:64px">${alt}</div><div style="font-size:120px;letter-spacing:4px">${buyuk}</div></div></body></html>`;
(async()=>{const b=await chromium.launch();
const r=await b.newPage({viewport:{width:900,height:900}});
for(const [ad,h] of [['k1',kupe('TR 50','0000','5429 86')],['k2',kupe('TR 06','1234','5678 90',-8)],['bos',kupe('','','')]]){await r.setContent(h);await r.screenshot({path:S+'/'+ad+'.png'})}await r.close();
const rb=await b.newPage({viewport:{width:900,height:900},deviceScaleFactor:3});await rb.setContent(kupe('TR 50','0000','5429 86',4));await rb.screenshot({path:S+'/k3.jpg',type:'jpeg',quality:80});await rb.close();
const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;await p.screenshot({path:S+'/kupefoto-hata'+fail+'.png'});console.log('✗',ad,e.message.split('\n')[0])}};
const go=async u=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(500)};
const d=p.locator('.sheet.show');
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
const ac=async()=>{await go('/hayvanlar');await p.waitForTimeout(600);await p.getByRole('button',{name:'Hayvan ekle'}).first().click();await d.getByLabel('Küpe no').waitFor()};
await t('Düz çekilmiş küpe okunur, Küpe no dolar, e-Devlet bölümü açılır',async()=>{await ac();await d.getByLabel('Küpe fotoğrafı').setInputFiles(S+'/k1.png');
  await d.getByText(/Fotoğraftan okunan: /).waitFor({timeout:90000});const v=await d.getByLabel('Küpe no').inputValue();if(v!=='TR500000542986')throw new Error('okunan '+v);
  await d.getByRole('group',{name:"e-Devlet'ten doldur"}).waitFor();await d.screenshot({path:S+'/kupefoto-form.png'})});
await t('Eğik çekilmiş başka küpe okunur',async()=>{await d.getByLabel('Küpe fotoğrafı').setInputFiles(S+'/k2.png');await p.waitForTimeout(300);
  await d.getByText(/Fotoğraftan okunan: TR/).waitFor({timeout:90000});const v=await d.getByLabel('Küpe no').inputValue();if(v!=='TR061234567890')throw new Error('okunan '+v)});
await t('Büyük (telefon boyutunda, 2700 piksel) JPEG fotoğraf okunur',async()=>{await d.getByLabel('Küpe fotoğrafı').setInputFiles(S+'/k3.jpg');await p.waitForTimeout(300);
  await d.getByText(/Fotoğraftan okunan: TR500000542986/).waitFor({timeout:90000})});
await t('Numarasız resimde uyarı, alan değişmez',async()=>{await p.keyboard.press('Escape');await p.waitForTimeout(300);await ac();await d.getByLabel('Küpe fotoğrafı').setInputFiles(S+'/bos.png');
  await d.getByText(/Numara okunamadı/).waitFor({timeout:90000});if(await d.getByLabel('Küpe no').inputValue()!=='')throw new Error('alan doldu')});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
