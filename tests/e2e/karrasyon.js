// Kârlılıkta tarihli rasyon ve yem fiyatı (Sürüm 4.60) – deneme modu (vite :5199).
//  Hayvan kartındaki "Yem maliyeti" o gün geçerli rasyonla hesaplanır: bugün grubun rasyonu değişince yalnız bugünün maliyeti değişir,
//  yılın geri kalanı eski rasyonla kalır (eskiden bütün yıl yeni rasyonla yeniden hesaplanıyordu). Rapor notu ve kart notu yeni hesabı anlatır.
// Kullanım: node tests/e2e/karrasyon.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
const sayi=(s)=>Number(String(s).replace(/[^\d,]/g,'').replace(',','.'));
const git=async(yol)=>{await p.evaluate((y)=>{history.pushState({},'',y);dispatchEvent(new PopStateEvent('popstate'))},yol);await p.waitForTimeout(300)};
const menu=async(ad)=>{await p.getByRole('link',{name:'Diğer'}).click();await p.locator('.menu button',{hasText:ad}).first().click()};
const nazli=async()=>{await menu('Raporlar');await p.waitForURL('**/rapor');await p.getByRole('link',{name:'Bütün raporlar'}).click();await p.getByRole('button',{name:'Kârlılık'}).click();
  await p.getByRole('heading',{name:'En çok kazandıran 10 hayvan'}).waitFor();await p.locator('.rp-tablo tbody tr a',{hasText:'Nazlı'}).first().click();
  const k=p.locator('.card',{hasText:'Maliyet ve kârlılık'});await k.locator('.kar-satir',{hasText:'Yem maliyeti'}).waitFor();return k};
const yemMal=async(k)=>sayi(await k.locator('.kar-satir',{hasText:'Yem maliyeti'}).locator('.g3').innerText());
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
let y1=0,gunluk=0;
await t('Rapor notu ve kart notu: "o gün geçerli olan rasyon × o günkü yem fiyatı"',async()=>{await menu('Raporlar');await p.waitForURL('**/rapor');await p.getByRole('link',{name:'Bütün raporlar'}).click();
  await p.getByRole('button',{name:'Kârlılık'}).click();await p.getByText(/o gün geçerli olan grup rasyonu .* × o günkü yem fiyatı/).waitFor();
  const k=await nazli();await k.getByText(/grup rasyonu \(o gün geçerli olan\) × o günkü yem fiyatı × gün/).waitFor();y1=await yemMal(k);if(!(y1>0))throw new Error('yem maliyeti '+y1);
  if(S)await k.screenshot({path:S+'/karrasyon-once.png'})});
await t('Bugün Sağmal İnek rasyonu iki katına çıkarılır (Yem sayfası)',async()=>{await git('/yem');await p.getByRole('heading',{name:'Yem ve rasyon'}).waitFor();
  await p.getByRole('button',{name:/^Sağmal İnek rasyonunu düzenle/}).first().click();const sh=p.locator('.sheet.show');await sh.getByRole('button',{name:'Rasyonu kaydet'}).waitFor();
  const kutular=sh.locator('input[inputmode=decimal]');const n=await kutular.count();let deg=0;
  for(let i=0;i<n;i++){const v=await kutular.nth(i).inputValue();if(v.trim()){await kutular.nth(i).fill(String(sayi(v)*2).replace('.',','));deg++}}
  if(!deg)throw new Error('rasyonda yem yok');await sh.getByRole('button',{name:'Rasyonu kaydet'}).click();await p.waitForTimeout(500)});
await t('Kârlılık: yalnız bugünün yem maliyeti değişir; geçmiş günler eski rasyonla kalır',async()=>{const k=await nazli();const y2=await yemMal(k);gunluk=y2-y1;
  if(!(y2>y1))throw new Error(`artmadı: ${y1} → ${y2}`);if(!(gunluk<y1*0.05))throw new Error(`bütün yıl yeniden hesaplanmış gibi: ${y1} → ${y2}`);
  if(S)await k.screenshot({path:S+'/karrasyon-sonra.png'})});
await t('"Bu ay" ve "Yaşam boyu" dönemlerinde de fark yalnız bir günlük',async()=>{const k=p.locator('.card',{hasText:'Maliyet ve kârlılık'});
  await k.getByRole('button',{name:'Bu ay'}).click();await p.waitForTimeout(200);const ay=await yemMal(k);
  await k.getByRole('button',{name:'Yaşam boyu'}).click();await p.waitForTimeout(200);const om=await yemMal(k);if(!(om>=ay&&ay>gunluk))throw new Error(`ay ${ay}, ömür ${om}, gün farkı ${gunluk}`)});
if(er.length){fail++;console.log('✗ sayfa hataları:',er.slice(0,3).join(' | '))}
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
