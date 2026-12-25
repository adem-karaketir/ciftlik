// Fiyat kutusu görünümü (Sürüm 4.08): "Güncel rakamlar" kartının sağ üstündeki düğmeyle beş seçenek; ana paneldeki fiyat kutularına ürüne göre simge / fotoğraf.
// Bu dosya eski (Klasik) ana paneli sınar: görünüm Klasik başlatılır.
const KLASIK=()=>{try{if(!localStorage.getItem("agrovia_gorunum"))localStorage.setItem("agrovia_gorunum",JSON.stringify({gorunum:"klasik",mod:"acik",gunes:false,renk:"vadi"}))}catch(e){}};
// Kullanım: node tests/e2e/fiyatkutu.js <ekran-görüntüsü-klasörü>   (vite :5199 deneme modu)
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const c=await b.newContext({viewport:{width:390,height:900}});await c.addInitScript(KLASIK);const er=[];
await c.addInitScript(()=>{try{localStorage.setItem('agrovia_rehber_goruldu','1')}catch{}});
const f=await c.newPage();f.setDefaultTimeout(10000);f.on('pageerror',e=>er.push(e.message));await f.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
await f.goto('http://localhost:5199/giris');await f.getByText('Örnek verilerle incele').click();await f.waitForTimeout(600);
const go=async(u)=>{await f.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await f.waitForTimeout(400)};
const ac=async()=>{await f.getByRole('button',{name:'Fiyat kutusu görünümünü seç'}).click();await f.locator('.sheet.show .kutu-secim').waitFor()};
const sec=async(g)=>{await ac();await f.locator('.sheet.show .kutu-secim').getByRole('button',{name:new RegExp('^'+g)}).click();await f.locator('.sheet.show').waitFor({state:'detached'})};
await t('Yandan fotoğraf: her kutuda ürünün kendi fotoğrafı',async()=>{await f.locator('.rakamlar .tick.tgs-yuvarlak').first().waitFor();await sec('Yandan fotoğraf');const r=f.locator('.rakamlar');await r.locator('.tick.tgs-yandan').first().waitFor();
  const bg=async(ad)=>r.locator('.tick',{hasText:ad}).first().locator('.tg-bg').evaluate(n=>n.style.backgroundImage);
  if(!/urun\/sut\.webp/.test(await bg('Süt')))throw new Error('süt');if(!/urun\/buzyem\.webp/.test(await bg('Buzağı yemi')))throw new Error('buzağı');if(!/urun\/dana\.webp/.test(await bg('Dana bıçak')))throw new Error('dana')});
await t('Kartın sağ üstündeki düğme: beş seçenek, seçili olan işaretli; Ayarlar\'da artık yok',async()=>{await ac();const k=f.locator('.sheet.show .kutu-secim');
  if(await k.getByRole('button').count()!==5)throw new Error('sayı');if(await k.getByRole('button',{name:/^Yandan fotoğraf/}).getAttribute('aria-pressed')!=='true')throw new Error('seçili değil');
  if(S)await f.locator('.sheet.show').screenshot({path:S+'/fiyatkutu-secim.png'});await f.getByRole('button',{name:'Kapat'}).click();
  await go('/ayarlar?bolum=hepsi');await f.getByText('Yazı boyutu').first().waitFor();if(await f.locator('.kutu-secim').count())throw new Error('ayarlarda var');await go('/')});
await t('Sade: görsel yok',async()=>{await sec('Sade');const r=f.locator('.rakamlar');await r.locator('.tick').first().waitFor();if(await r.locator('.tg').count())throw new Error('görsel var')});
await t('Simge: her kutuda simge',async()=>{await sec('Simge');const r=f.locator('.rakamlar');await r.locator('.tg-ikon svg').first().waitFor();
  if(await r.locator('.tg-ikon').count()!==await r.locator('.tick').count())throw new Error('eksik')});
await t('Küçük fotoğraf: yuvarlak resim yüklenir ve fiyatın üstüne binmez',async()=>{await sec('Küçük fotoğraf');const r=f.locator('.rakamlar');const im=r.locator('.tick',{hasText:'Süt yemi'}).locator('img.tg-yuv');await im.waitFor();
  await f.waitForFunction(()=>[...document.querySelectorAll('img.tg-yuv')].every(i=>i.complete&&i.naturalWidth>0));
  for(const tk of await r.locator('.tick').all()){const c=await tk.evaluate(n=>{const i=n.querySelector('.tg-yuv').getBoundingClientRect();const rg=document.createRange();rg.selectNodeContents(n.querySelector('.tick-p'));const p=rg.getBoundingClientRect();
    const ust=Math.min(i.bottom,p.bottom)-Math.max(i.top,p.top+p.height*0.2),yan=Math.min(i.right,p.right)-Math.max(i.left,p.left);return ust>0&&yan>0?n.innerText.split('\n')[0]:''});if(c)throw new Error('üst üste: '+c)}});
await t('Arka plan ve seçim kalıcı (sayfa yenilenince de)',async()=>{await sec('Arka plan');await f.locator('.rakamlar .tick.tgs-arkaplan').first().waitFor();
  await f.reload();await f.locator('.rakamlar .tick.tgs-arkaplan').first().waitFor()});
await t('Kooperatif "Diğer" ürünleri addan fotoğraf alır (yonca, arpa)',async()=>{await go('/ayarlar?bolum=hepsi');const k=f.locator('.card',{hasText:'Kooperatifim'});
  await k.getByLabel('Davet kodu').fill('k7m-4px');await k.getByRole('button',{name:'Kooperatife bağlan'}).click();await k.getByText('Bağlı').waitFor();await go('/');
  const r=f.locator('.rakamlar');const bg=async(ad)=>r.locator('.tick-koop',{hasText:ad}).locator('.tg-bg').evaluate(n=>n.style.backgroundImage);
  if(!/urun\/yonca\.webp/.test(await bg('Yonca')))throw new Error('yonca');if(!/urun\/arpa\.webp/.test(await bg('Arpa')))throw new Error('arpa');if(S)await r.screenshot({path:S+'/fiyatkutu-panel.png'})});
await t('Fotoğraf dosyaları sunuluyor',async()=>{for(const g of ['sut','sutyem','besiyem','buzyem','dana','arpa','yonca','saman','silaj','misir','kepek','yem']){const x=await f.request.get('http://localhost:5199/foto/urun/'+g+'.webp');if(x.status()!==200||!/webp/.test(x.headers()['content-type']))throw new Error(g)}});
await t('Sayfa hatası yok',async()=>{if(er.length)throw new Error(er.join(' | '))});
await b.close();console.log(`\n${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})();
