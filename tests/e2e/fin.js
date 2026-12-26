const {chromium}=require('playwright');const S=process.argv[2];
// Bu dosya eski (Klasik) ana paneli sınar: görünüm Klasik başlatılır.
const KLASIK=()=>{try{if(!localStorage.getItem("agrovia_gorunum"))localStorage.setItem("agrovia_gorunum",JSON.stringify({gorunum:"klasik",mod:"acik",gunes:false,renk:"vadi"}))}catch(e){}};
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844}});await p.addInitScript(KLASIK);const er=[];p.on('pageerror',e=>er.push(e.message));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(500);
const bal=async()=>await p.locator('.fin-hero .hero-bal').innerText();
await t('Finans açılır',async()=>{await p.goto('http://localhost:5199/finans');await p.getByText('ekstresi').first().waitFor()});
await p.screenshot({path:S+'/f1.png',fullPage:true});
let b0;await t('Tahsilat ekle',async()=>{b0=await bal();await p.getByRole('button',{name:'Tahsilat / ödeme'}).click();await p.getByLabel('Tutar').fill('1000');await p.screenshot({path:S+'/f2.png'});
  await p.getByRole('button',{name:'Kaydet'}).click();await p.waitForTimeout(300);const b1=await bal();if(b1===b0)throw new Error(b0+' '+b1);console.log('  ',b0,'→',b1)});
await t('Tahsilat iptal',async()=>{await p.getByRole('button',{name:/Süt parası ödemesi iptal et/}).click();await p.getByRole('button',{name:'İptal et'}).click();await p.waitForTimeout(300);if(await bal()!==b0)throw new Error(await bal())});
await t('Önceki ay → kapat',async()=>{await p.getByRole('button',{name:'Önceki ay'}).click();await p.getByRole('button',{name:'Ayı kapat'}).click();await p.locator('.sheet').getByRole('button',{name:'Ayı kapat'}).click();await p.waitForTimeout(300);await p.locator('.ay-sec').getByText('Kapalı').waitFor()});
await t('Kapalı aya hareket engeli',async()=>{await p.getByRole('button',{name:'Tahsilat / ödeme'}).click();await p.getByLabel('Tutar').fill('50');
  const d=new Date();d.setDate(0);const iso=d.toISOString().slice(0,10);await p.getByLabel('Tarih').fill(iso);await p.getByRole('button',{name:'Kaydet'}).click();await p.getByText(/kapatılmış/).waitFor();await p.keyboard.press('Escape');await p.getByRole('button',{name:'Kapat, silinsin'}).click();await p.waitForTimeout(300)});
await t('Ayı yeniden aç',async()=>{await p.getByRole('button',{name:'Ayı yeniden aç'}).click();await p.getByLabel('Gerekçe').fill('Deneme açılışı');await p.getByRole('button',{name:'Ayı aç'}).click();await p.waitForTimeout(300);await p.locator('.ay-sec').getByText('Açık').waitFor()});
await t('Panel Ekstre → Finans',async()=>{await p.goto('http://localhost:5199/');await p.getByRole('button',{name:/Ekstre/}).first().click();await p.waitForURL(/finans/)});
await p.setViewportSize({width:1400,height:900});await p.goto('http://localhost:5199/finans');await p.waitForTimeout(400);await p.screenshot({path:S+'/f3.png'});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
