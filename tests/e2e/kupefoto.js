// Hayvan ekle > Küpeyi fotoğrafla oku (Sürüm 3.55, deneme modu): çizilmiş sarı küpe resimleri telefonda (Tesseract) okunur,
// numara Küpe no alanına yazılır ve e-Devlet bölümü açılır; numarasız resimde uyarı. 3.82: gerçek küpeye benzer fotoğraf (küçük küpe, barkod, dar rakamlar). Kullanım: node tests/e2e/kupefoto.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
const kupe=(ust,alt,buyuk,aci=0)=>`<html><body style="margin:0;background:#6b7d4f;display:grid;place-items:center;width:900px;height:900px">
<div style="transform:rotate(${aci}deg);width:520px;height:600px;background:#f2c21b;border-radius:120px 120px 60px 60px;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Arial,sans-serif;font-weight:bold;color:#111;box-shadow:inset 0 0 40px rgba(0,0,0,.25)">
<div style="width:70px;height:70px;border-radius:50%;background:#c9a010;margin-bottom:30px"></div>
<div style="font-size:64px">${ust}</div><div style="font-size:64px">${alt}</div><div style="font-size:120px;letter-spacing:4px">${buyuk}</div></div></body></html>`;
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);
const r=await b.newPage({viewport:{width:900,height:900}});
for(const [ad,h] of [['k1',kupe('TR 50','0000','5429 86')],['k2',kupe('TR 06','1234','5678 90',-8)],['bos',kupe('','','')]]){await r.setContent(h);await r.screenshot({path:S+'/'+ad+'.png'})}await r.close();
const rb=await b.newPage({viewport:{width:900,height:900},deviceScaleFactor:3});await rb.setContent(kupe('TR 50','0000','5429 86',4));await rb.screenshot({path:S+'/k3.jpg',type:'jpeg',quality:80});await rb.close();
// Sürüm 3.82: gerçek küpeye benzer – küpe fotoğrafın küçük bir parçası, kahverengi tüy, "TR 50", barkod, dar ve uzun rakamlı "773273", sol tarafta gölge
const gercek=`<html><body style="margin:0;width:740px;height:1600px;background:linear-gradient(160deg,#8a4b2a,#5a2a18 60%,#3a1a10);position:relative;overflow:hidden">
<div style="position:absolute;left:60px;top:300px;width:520px;height:420px;border-radius:50%;background:#6e3420;transform:rotate(-20deg)"></div>
<div style="position:absolute;left:225px;top:450px;width:175px;height:235px;background:linear-gradient(90deg,#9a7a25,#e0c84a 45%,#e8d450);border-radius:18px 18px 10px 10px;display:flex;flex-direction:column;align-items:center;font-family:Arial,sans-serif;color:#222;transform:rotate(-2deg)">
<div style="width:26px;height:26px;border-radius:50%;background:#b89a30;margin-top:10px"></div>
<div style="font-size:30px;margin-top:14px;letter-spacing:1px">TR 50</div>
<div style="width:140px;height:26px;margin-top:6px;background:repeating-linear-gradient(90deg,#222 0 3px,transparent 3px 6px,#222 6px 10px,transparent 10px 12px)"></div>
<div style="font-size:64px;line-height:64px;transform:scaleX(.62);letter-spacing:2px;margin-top:6px">773273</div></div></body></html>`;
{const rg=await b.newPage({viewport:{width:740,height:1600}});await rg.setContent(gercek);await rg.screenshot({path:S+'/k4.jpg',type:'jpeg',quality:85});await rg.close();}
const c=await b.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;await p.screenshot({path:S+'/kupefoto-hata'+fail+'.png'});console.log('✗',ad,e.message.split('\n')[0])}};
const go=async u=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(500)};
const d=p.locator('.sheet.show');
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
const ac=async()=>{await go('/hayvanlar');await p.waitForTimeout(600);await p.getByRole('button',{name:'Hayvan ekle'}).first().click();await d.getByLabel('Küpe no').waitFor()};
await t('Düz çekilmiş küpe okunur, Küpe no dolar, e-Devlet bölümü açılır',async()=>{await ac();await d.getByLabel('Küpe fotoğrafı').setInputFiles(S+'/k1.png');
  await d.getByText(/Fotoğraftan okunan: /).waitFor({timeout:90000});const v=await d.getByLabel('Küpe no').inputValue();if(v!=='542986'||await d.getByLabel('Küpe il kodu (2 rakam)').inputValue()!=='50')throw new Error('okunan '+v);
  await d.getByRole('group',{name:"e-Devlet'ten doldur"}).waitFor();await d.screenshot({path:S+'/kupefoto-form.png'})});
await t('Eğik çekilmiş başka küpe okunur',async()=>{await d.getByLabel('Küpe fotoğrafı').setInputFiles(S+'/k2.png');await p.waitForTimeout(300);
  await d.getByText(/Fotoğraftan okunan: TR/).waitFor({timeout:90000});const v=await d.getByLabel('Küpe no').inputValue();if(v!=='1234567890')throw new Error('okunan '+v)});
await t('Büyük (telefon boyutunda, 2700 piksel) JPEG fotoğraf okunur',async()=>{await d.getByLabel('Küpe fotoğrafı').setInputFiles(S+'/k3.jpg');await p.waitForTimeout(300);
  await d.getByText(/Fotoğraftan okunan: TR50 0000542986/).waitFor({timeout:90000})});
await t('Gerçek küpeye benzer fotoğraf (küçük küpe, barkod, dar rakamlar, gölge): TR 50 / 773273 okunur',async()=>{await p.keyboard.press('Escape');await p.waitForTimeout(400);await ac();await d.getByLabel('Küpe fotoğrafı').setInputFiles(S+'/k4.jpg');
  await d.getByText(/Fotoğraftan okunan: TR50 0000773273/).waitFor({timeout:90000});
  if(await d.getByLabel('Küpe il kodu (2 rakam)').inputValue()!=='50'||await d.getByLabel('Küpe no').inputValue()!=='773273')throw new Error('okunan '+await d.getByLabel('Küpe no').inputValue());
  if(S)await p.screenshot({path:S+'/kupefoto-gercek.png'})});
await t('Numarasız resimde uyarı, alan değişmez',async()=>{await p.keyboard.press('Escape');await p.waitForTimeout(300);await ac();await d.getByLabel('Küpe fotoğrafı').setInputFiles(S+'/bos.png');
  await d.getByText(/Numara okunamadı/).waitFor({timeout:90000});if(await d.getByLabel('Küpe no').inputValue()!=='')throw new Error('alan doldu')});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
