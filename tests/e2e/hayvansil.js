// Hayvanı kalıcı silme (Sürüm 3.84, deneme modu): yalnız düzenleme formunda, iki adımlı onay, Vazgeç, silinince listeden kalkar,
// annesi olduğu hayvan varsa silinemez; Çıkış ekranından da silinebilir (3.85).
// Kullanım: node tests/e2e/hayvansil.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;if(S)await p.screenshot({path:S+'/hayvansil-hata'+fail+'.png'});console.log('✗',ad,e.message.split('\n')[0])}};
const go=async u=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(500)};
const d=p.locator('.sheet.show');
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
const rehber=p.getByRole('button',{name:'Şimdi değil'});if(await rehber.count())await rehber.click();
const ac=async()=>{await p.getByRole('button',{name:/Düzenle/}).first().click();await d.getByLabel('Küpe no').waitFor()};
let kupe='G-SIL-1';
await t('Hayvan eklerken silme düğmesi yok; düzenlemede var, Vazgeç ile kapanır',async()=>{await go('/hayvanlar');await p.getByRole('button',{name:'Hayvan ekle'}).first().click();await d.getByLabel('Küpe no').waitFor();
  if(await d.getByRole('button',{name:/Hayvanı sil/}).count())throw new Error('eklemede sil var');
  await d.getByText('Geçici numara (küpe henüz takılmadı)').click();await d.getByLabel('Küpe no').fill(kupe);
  await d.getByRole('button',{name:'Kaydet',exact:true}).click();await p.getByText(kupe+' kaydedildi').waitFor();await p.waitForTimeout(400);
  if(!/\/hayvanlar\/./.test(p.url()))throw new Error('hayvan sayfası açılmadı');await ac();
  await d.getByRole('button',{name:/Hayvanı sil/}).click();await d.getByText(/kalıcı olarak silinir/).waitFor();
  await d.getByRole('button',{name:'Vazgeç'}).click();await d.getByRole('button',{name:/Hayvanı sil/}).waitFor()});
await t('Evet, kalıcı sil: hayvan silinir, listeye dönülür, listede yok',async()=>{await d.getByRole('button',{name:/Hayvanı sil/}).click();
  if(S)await d.screenshot({path:S+'/hayvansil-onay.png'});
  await d.getByRole('button',{name:'Evet, kalıcı sil'}).click();await p.getByText(kupe+' silindi').waitFor();
  if(!/\/hayvanlar$/.test(p.url()))throw new Error('adres '+p.url());await p.waitForTimeout(300);
  if(await p.getByText(kupe,{exact:true}).count())throw new Error('listede hâlâ var')});
await t('Annesi olduğu hayvan varsa silinemez',async()=>{
  const anneYol=await p.evaluate(()=>{const a=[...document.querySelectorAll('a[href^="/hayvanlar/"]')].map(x=>x.getAttribute('href'));return a});
  let bulundu=false;
  for(const yol of anneYol.slice(0,12)){await go(yol);if(!(await p.getByRole('button',{name:/Düzenle/}).count()))continue;await ac();await d.getByRole('button',{name:/Hayvanı sil/}).click();
    if(await d.getByText(/annesi olarak kayıtlı/).count()){bulundu=true;if(!(await d.getByRole('button',{name:'Evet, kalıcı sil'}).isDisabled()))throw new Error('sil açık');break}
    await p.keyboard.press('Escape');await p.waitForTimeout(300)}
  if(!bulundu)throw new Error('anne hayvan bulunamadı')});
await t('Çıkış ekranından da silinir (3.85)',async()=>{await p.keyboard.press('Escape');await p.waitForTimeout(300);
  await go('/hayvanlar');await p.getByRole('button',{name:'Hayvan ekle'}).first().click();await d.getByLabel('Küpe no').waitFor();
  await d.getByText('Geçici numara (küpe henüz takılmadı)').click();await d.getByLabel('Küpe no').fill('G-SIL-2');
  await d.getByRole('button',{name:'Kaydet',exact:true}).click();await p.getByText('G-SIL-2 kaydedildi').waitFor();await p.waitForTimeout(400);
  await p.getByRole('button',{name:'Çıkış',exact:true}).click();await d.getByRole('button',{name:/Hayvanı sil/}).click();
  if(S)await d.screenshot({path:S+'/hayvansil-cikis.png'});
  await d.getByRole('button',{name:'Evet, kalıcı sil'}).click();await p.getByText('G-SIL-2 silindi').waitFor();
  if(!/\/hayvanlar$/.test(p.url()))throw new Error('adres '+p.url())});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
