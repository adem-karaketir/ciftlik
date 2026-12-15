// Sürüm 4.27: Google Haritalar'da yol tarifi (deneme modu, vite :5199).
//  Yönetici rota sayfasında "Google Haritalar'da aç"; toplayıcı önizlemesinde Özet › Bugünkü rotalarım'da ve Süt alımı rota çubuğunda
//  sıradaki durağa "Yol tarifi" ve kalan duraklar bağlantısı; bağlantılar yeni sekmede, doğru koordinatlarla açılır.
// Kullanım: node tests/e2e/haritalink.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0],(e.stack.match(/haritalink\.c?js:(\d+)/)||[])[1]||'')}};
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mPk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const kart=(p,ad)=>p.locator('.card',{has:p.locator('h2',{hasText:ad})}).first();
const sekme=(p)=>p.getByRole('navigation',{name:'Kooperatif bölümleri'});
const c=await b.newContext({viewport:{width:390,height:844}});const er=[];
await c.addInitScript(()=>{try{localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}catch{}});
const p=await c.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('https://tile.openstreetmap.org/**',r=>r.fulfill({status:200,contentType:'image/png',body:PNG}));
await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.waitForTimeout(600);
const linkKontrol=async(L,araMin)=>{const h=await L.getAttribute('href');
  if(!h.startsWith('https://www.google.com/maps/dir/?api=1&destination='))throw new Error('href '+h);
  if(!/destination=-?\d+(\.\d+)?,-?\d+(\.\d+)?/.test(h))throw new Error('koordinat yok '+h);
  if(await L.getAttribute('target')!=='_blank'||!/noopener/.test(await L.getAttribute('rel')))throw new Error('yeni sekme değil');
  const ara=(h.match(/waypoints=([^&]*)/)||[,''])[1];const n=ara?ara.split('%7C').length:0;if(n<araMin)throw new Error('ara durak '+n);return h};

await t('Yönetici: Karapınar rotasında "Google Haritalar\'da aç" – kalan duraklar, araçla',async()=>{
  await sekme(p).getByRole('link',{name:'Rotalar'}).click();await p.getByRole('button',{name:'Karapınar rotasını aç'}).click();
  const L=kart(p,'Harita').getByRole('link',{name:"Rotayı Google Haritalar'da aç"});await L.waitFor();
  const h=await linkKontrol(L,0);if(!/travelmode=driving/.test(h))throw new Error('araç değil');
  await kart(p,'Harita').getByText("Karayolu km'si orada görünür",{exact:false}).waitFor();
  if(S)await p.screenshot({path:S+'/harita-yonetici.png'})});
await t('Toplayıcı önizlemesi: Özet › Bugünkü rotalarım – ilk durağa "Yol tarifi" ve "Kalan duraklar haritada"',async()=>{
  await sekme(p).getByRole('link',{name:'Çalışanlar'}).click();await p.locator('main').getByText('Serkan Aksoy').first().click();
  await p.locator('.sheet.show').getByRole('button',{name:'Ekranını önizle'}).click();await p.getByRole('heading',{name:'Süt alımı'}).waitFor();
  await sekme(p).getByRole('link',{name:'Özet'}).click();const li=kart(p,'Bugünkü rotalarım').locator('li',{hasText:'Yeşilova yayla'});
  const tek=li.getByRole('link',{name:"Sıradaki durağa Google Haritalar'da yol tarifi"});await tek.waitFor();await linkKontrol(tek,0);
  if((await tek.getAttribute('href')).includes('waypoints'))throw new Error('tek durakta ara durak');
  await linkKontrol(li.getByRole('link',{name:"Kalan durakları sırasıyla Google Haritalar'da aç"}),1);
  if(S)await li.screenshot({path:S+'/harita-ozet.png'})});
await t('Toplayıcı: Süt alımı rota çubuğunda yol tarifi; süt girilince sıradaki durağa göre değişir',async()=>{
  const li=kart(p,'Bugünkü rotalarım').locator('li',{hasText:'Yeşilova yayla'});await li.getByRole('button',{name:'Toplamaya başla'}).click();
  await p.getByRole('heading',{name:'Süt alımı'}).waitFor();const C=p.locator('.rota-sut-cubuk');
  const L=C.getByRole('link',{name:"Sıradaki durağa Google Haritalar'da yol tarifi"});const h1=await linkKontrol(L,0);
  await p.getByLabel('Zeynep Aydın süt (kg)').fill('47');await p.getByRole('button',{name:'Kaydet (1)'}).click();await p.getByText(/süt alımı kaydedildi: 47/).waitFor();await p.waitForTimeout(300);
  const h2=await linkKontrol(L,0);if(h1===h2)throw new Error('sıradaki değişmedi');
  if(await C.getByRole('link',{name:/Kalan durakları/}).count())throw new Error('tek durak kaldı ama kalanlar düğmesi var');
  if(S)await C.screenshot({path:S+'/harita-cubuk.png'});
  await C.getByRole('button',{name:'Bitir'}).click().catch(()=>{})});
await t('Sayfa hatası yok',async()=>{if(er.length)throw new Error(er.join(' | '))});
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
