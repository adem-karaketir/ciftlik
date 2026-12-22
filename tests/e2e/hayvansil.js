// Hayvanı kalıcı silme (Sürüm 3.84–3.86, deneme modu; Sürüm 4.44: sayfada açıkta durmaz, "Sürüden çıkar" penceresinin altından açılır), kutuya SİL yazılmadan silinmez,
// arşivdeki hayvan da doğrudan silinir, annesi olduğu hayvan varsa silinemez.
// Kullanım: node tests/e2e/hayvansil.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;if(S)await p.screenshot({path:S+'/hayvansil-hata'+fail+'.png'});console.log('✗',ad,e.message.split('\n')[0])}};
const go=async u=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(500)};
const d=p.locator('.sheet.show');
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
const rehber=p.getByRole('button',{name:'Şimdi değil'});if(await rehber.count())await rehber.click();
const ekle=async(k)=>{await go('/hayvanlar');await p.getByRole('button',{name:'Hayvan ekle'}).first().click();await d.getByLabel('Küpe no').waitFor();
  await d.getByText('Geçici numara (küpe henüz takılmadı)').click();await d.getByLabel('Küpe no').fill(k);
  await d.getByRole('button',{name:'Kaydet',exact:true}).click();await p.getByText(k+' kaydedildi').waitFor();await p.waitForTimeout(400);
  if(!/\/hayvanlar\/./.test(p.url()))throw new Error('hayvan sayfası açılmadı')};
const silDugme=()=>p.getByRole('button',{name:'Kalıcı olarak sil'});
// Aktif hayvanda: Sürüden çıkar › en alttaki "Kalıcı olarak sil"; arşivdekinde Arşivde kartındaki bağlantı
const silAc=async()=>{const c=p.getByRole('button',{name:'Sürüden çıkar',exact:true});if(await c.count()){await c.click();await d.getByRole('button',{name:'Öldü'}).waitFor()}
  await silDugme().click();await d.getByText(/kalıcı olarak silinir/).waitFor()};
await t('Tek Düzenle düğmesi; silme sayfada açıkta değil, Sürüden çıkar penceresinin altında; Vazgeç ile kapanır',async()=>{await ekle('G-SIL-1');
  if(await silDugme().count())throw new Error('sayfada açıkta sil var');
  const dz=await p.getByRole('button',{name:/Düzenle/}).count();if(dz!==1)throw new Error('Düzenle sayısı '+dz);
  await p.getByRole('button',{name:/Düzenle/}).click();await d.getByLabel('Küpe no').waitFor();if(await d.getByRole('button',{name:/Kalıcı|Hayvanı sil/}).count())throw new Error('düzenlemede sil var');await p.keyboard.press('Escape');await p.waitForTimeout(300);
  await silAc();if(S)await p.screenshot({path:S+'/hayvansil-pencere.png'});
  await d.getByRole('button',{name:'Vazgeç'}).click();await p.waitForTimeout(300);if(await d.count())throw new Error('pencere kapanmadı');if(await silDugme().count())throw new Error('sayfada sil kaldı')});
await t('SİL yazılmadan silinmez; SİL yazınca silinir ve listeye dönülür',async()=>{await silAc();const sil=p.getByRole('button',{name:'Sil',exact:true});
  if(!(await sil.isDisabled()))throw new Error('yazmadan açık');await p.getByLabel(/Onaylamak için kutuya/).fill('evet');if(!(await sil.isDisabled()))throw new Error('yanlış yazıyla açık');
  await p.getByLabel(/Onaylamak için kutuya/).fill('sil');if(await sil.isDisabled())throw new Error('sil yazınca kapalı');
  if(S)await d.screenshot({path:S+'/hayvansil-onay.png'});
  await sil.click();await p.getByText('G-SIL-1 kalıcı olarak silindi').waitFor();
  if(!/\/hayvanlar$/.test(p.url()))throw new Error('adres '+p.url());await p.waitForTimeout(300);
  if(await p.getByText('G-SIL-1',{exact:true}).count())throw new Error('listede hâlâ var')});
await t('Arşivdeki hayvan da arşivden çıkarmadan silinir',async()=>{await ekle('G-SIL-2');
  await p.getByRole('button',{name:'Sürüden çıkar',exact:true}).click();await d.getByRole('button',{name:'Öldü'}).click();await d.getByRole('button',{name:/olarak kaydet/}).click();await p.waitForTimeout(500);
  await p.getByText('Arşivde').first().waitFor();await silAc();await p.getByLabel(/Onaylamak için kutuya/).fill('SİL');
  await p.getByRole('button',{name:'Sil',exact:true}).click();await p.getByText('G-SIL-2 kalıcı olarak silindi').waitFor()});
await t('Annesi olduğu hayvan varsa silinemez',async()=>{
  const yollar=await p.evaluate(()=>[...document.querySelectorAll('a[href^="/hayvanlar/"]')].map(x=>x.getAttribute('href')));
  let bulundu=false;
  for(const yol of yollar.slice(0,15)){await go(yol);if(!(await p.getByRole('button',{name:'Sürüden çıkar',exact:true}).count()))continue;await silAc();
    if(await p.getByText(/annesi olarak kayıtlı/).count()){bulundu=true;if(!(await p.getByRole('button',{name:'Sil',exact:true}).isDisabled()))throw new Error('sil açık');break}
    await p.keyboard.press('Escape');await p.waitForTimeout(300)}
  if(!bulundu)throw new Error('anne hayvan bulunamadı')});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
