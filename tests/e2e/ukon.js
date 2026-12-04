// UKON dana bıçak fiyatının otomatik alınması (deneme modu; /api/ukon yanıtı taklit edilir). Kullanım: node tests/e2e/ukon.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
let istek=0;
await p.route('**/api/ukon',r=>{istek++;r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({kaynak:'UKON',url:'https://www.ukon.org.tr/fiyatlar',raporTarihi:'2026-12-03',
  satirlar:[{bolge:'Ege Bölgesi',dana:601.7},{bolge:'İç Anadolu Bölgesi',dana:596.8},{bolge:'Ortalama',dana:600.91}]})})});
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
await t('Açılışta UKON kontrol edilir, yeni fiyat listeye girer',async()=>{if(istek<1)throw new Error('istek yok');
  await p.getByRole('link',{name:'Diğer'}).click();await p.locator('.menu button',{hasText:'Fiyat listesi'}).click();
  const k=p.locator('.card',{hasText:'Dana bıçak'});await k.getByText('₺596,80').first().waitFor();await k.getByText(/UKON haftalık tablo, İç Anadolu Bölgesi, 03\.12\.2026 \(otomatik/).waitFor();
  await k.getByText('Canlı hayvan kg fiyatı değildir',{exact:false}).waitFor();await k.screenshot({path:S+'/ukon.png'})});
await t('Aynı gün ikinci kez istenmez',async()=>{await p.getByRole('link',{name:'Ana Panel'}).click();await p.waitForTimeout(500);if(istek!==1)throw new Error('istek sayısı '+istek)});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
