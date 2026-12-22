// Çiftçi gözüyle kullanım denemesinde bulunan hataların testleri (Sürüm 3.50, deneme modu, saat sabitlenir):
// Bu dosya eski (Klasik) ana paneli sınar: görünüm Klasik başlatılır.
const KLASIK=()=>{try{if(!localStorage.getItem("agrovia_gorunum"))localStorage.setItem("agrovia_gorunum",JSON.stringify({gorunum:"klasik",mod:"acik",gunes:false,renk:"vadi"}))}catch(e){}};
// İnek durumu grafiğinde tüm inek+düveler, doğum kaydı olmadan sağmal girilen inek, tedavide ineğin düveye dönmemesi, "Dünkü süt: Girilmedi", ilaç bekleme metni.
// Kullanım: node tests/e2e/ciftci.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});await p.addInitScript(KLASIK);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const go=async u=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(500)};
const d=p.locator('.sheet.show');
await p.clock.setFixedTime(new Date('2026-12-06T08:00:00'));
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
await t('İnek durumu: ortadaki sayı tüm inek + düve sayısı (dinlenmede ve genç dahil)',async()=>{const kart=p.locator('.card',{has:p.getByRole('heading',{name:'İnek durumu'})});await kart.waitFor();
  const orta=+(await kart.locator('.pie-center b').innerText());const dag=p.locator('.card',{has:p.getByRole('heading',{name:'Hayvan dağılımı'})});
  const sayi=async k=>+(await dag.locator('.pie-row',{hasText:k}).locator('.n').first().innerText());const top=await sayi('İnek')+await sayi('Düve');
  if(orta!==top)throw new Error(`ortada ${orta}, inek+düve ${top}`)});
await t('Tedavi girilen örnek inek "İnek" kalır, boş günü saçmalamaz',async()=>{await go('/hayvanlar/4');await p.getByRole('button',{name:'Tedavi / ilaç'}).click();
  await d.getByLabel('İlaç / tedavi').fill('Mastitis tüpü');await d.getByLabel('Süt bekleme').fill('3');await d.locator('button.primary').last().click();await p.waitForTimeout(500);
  const m=await p.locator('main').innerText();if(!/İnek • 4 yaş/.test(m))throw new Error('kategori: '+m.slice(0,120))});
await t('Süt sayfası: ilaç bekleme "3 gün daha"; son gün "bugün son gün"',async()=>{await go('/sut');await p.getByText(/Kara Gül \(3 gün daha\)/).waitFor();
  await p.clock.setFixedTime(new Date('2026-12-09T08:00:00'));await go('/');await go('/sut');await p.getByText(/Kara Gül \(bugün son gün\)/).waitFor()});
await t('Panel: dün süt girilmediyse "Dünkü süt: Girilmedi" (0 L değil)',async()=>{await go('/');await p.locator('.hero button',{hasText:'Dünkü süt'}).getByText('Girilmedi').waitFor();await p.clock.setFixedTime(new Date('2026-12-06T08:00:00'));await go('/')});
await t('Doğum kaydı olmadan alınan sağmal inek: son doğum tarihiyle "İnek • Boş • N gün"',async()=>{await go('/hayvanlar');await p.getByRole('button',{name:'Hayvan ekle'}).first().click();
  await d.getByLabel('Küpe no').fill('TR060000005555');await d.getByLabel('Doğum tarihi',{exact:true}).fill('2022-03-10');await d.getByRole('button',{name:'Satın alındı'}).click();await d.getByRole('button',{name:'Sağmal',exact:true}).click();
  await d.locator('label.toggle',{hasText:'Son doğum tarihini gireyim'}).locator('button').click();await d.getByLabel('Son doğum tarihi (yaklaşık)').fill('2026-10-06');if(S)await d.screenshot({path:S+'/sondogum.png'});
  await d.getByRole('button',{name:'Kaydet'}).click();await p.waitForTimeout(600);await go('/hayvanlar');const r=p.locator('main a',{hasText:'TR06 5555'}).first();const m=(await r.innerText()).replace(/\s+/g,' ');
  if(!/İnek/.test(m)||!/Boş • 61 gün/.test(m))throw new Error(m)});
await t('Son doğum girilmeden sağmal eklenen inek yine "İnek" sayılır, boş gün yazılmaz',async()=>{await p.getByRole('button',{name:'Hayvan ekle'}).first().click();
  await d.getByLabel('Küpe no').fill('TR060000006666');await d.getByLabel('Doğum tarihi',{exact:true}).fill('2021-05-10');await d.getByRole('button',{name:'Sağmal',exact:true}).click();await d.getByRole('button',{name:'Kaydet'}).click();await p.waitForTimeout(600);await go('/hayvanlar');
  const m=(await p.locator('main a',{hasText:'TR06 6666'}).first().innerText()).replace(/\s+/g,' ');if(!/İnek/.test(m)||/Boş • \d/.test(m))throw new Error(m)});
await t('Son doğum tarihi hayvan 20 aylık olmadan olamaz',async()=>{await p.getByRole('button',{name:'Hayvan ekle'}).first().click();await d.getByLabel('Küpe no').fill('TR060000007777');await d.getByLabel('Doğum tarihi',{exact:true}).fill('2024-06-01');
  await d.getByRole('button',{name:'Sağmal',exact:true}).click();await d.locator('label.toggle',{hasText:'Son doğum tarihini gireyim'}).locator('button').click();await d.getByLabel('Son doğum tarihi (yaklaşık)').fill('2025-06-01');
  await d.getByRole('button',{name:'Kaydet'}).click();await d.getByText('en az 20 aylık',{exact:false}).waitFor();await p.keyboard.press('Escape')});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
