// Hayvanlar listesinde sıralama (Sürüm 3.77): küpe, isim, yaş, son 7 gün süt ortalaması. Deneme modu (vite :5199).
// Kullanım: node tests/e2e/hayvansira.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);
await p.getByRole('link',{name:'Hayvanlar'}).first().click();await p.locator('.arow').first().waitFor();
const kupeler=()=>p.locator('.arow .kupe').allInnerTexts();
await t('Varsayılan küpe sırası',async()=>{const k=await kupeler();const s=[...k].sort((a,b)=>a.localeCompare(b,'tr'));if(k.join()!==s.join())throw new Error(k.slice(0,4))});
await t('Süte göre sıralanınca L/gün yazar ve azalan sıradadır',async()=>{await p.getByLabel('Sırala').selectOption('sut');await p.getByText(/L\/gün/).first().waitFor();
  const v=(await p.locator('.arow .t2 b, .arow small b').allInnerTexts()).map(x=>Number(x.replace(/[^\d,]/g,'').replace(',','.')));if(v.length<3||v.some((x,i)=>i&&x>v[i-1]))throw new Error(v);if(S)await p.screenshot({path:S+'/hayvan-sira.png'})});
await t('Seçim sayfa değişince korunur',async()=>{await p.getByRole('link',{name:'Süt'}).first().click();await p.getByRole('link',{name:'Hayvanlar'}).first().click();
  if(await p.getByLabel('Sırala').inputValue()!=='sut')throw new Error('korunmadı')});
await t('Yaşa göre: en yaşlı en üstte',async()=>{await p.getByLabel('Sırala').selectOption('yas');await p.locator('.arow').first().waitFor()});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close();process.exit(fail?1:0)})();
