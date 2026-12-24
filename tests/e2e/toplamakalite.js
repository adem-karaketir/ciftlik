// Süt toplamada kalite (Sürüm 4.58, 68. dosya) – deneme modu (vite :5199).
//  Gelişmiş ayar varsayılan kapalı (Kalite düğmesi yok); yönetici açar, sıcaklık sınırını belirler (1–20 °C);
//  üye satırında Kalite: sıcaklık, alkol testi, numune no; alkol pozitif / sıcak süt kırmızı ve Özet'te uyarı; boşaltınca kayıt silinir;
//  kooperatife bağlı çiftçi (Ahmet Yılmaz, u1) kendi kalite kaydını görür.
// Kullanım: node tests/e2e/toplamakalite.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const c=await b.newContext({viewport:{width:1280,height:900}});const er=[];
await c.addInitScript(()=>{try{if(!sessionStorage.getItem('t_bas')){sessionStorage.setItem('t_bas','1');localStorage.clear();
  localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}}catch{}});
const p=await c.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
const sekme=p.getByRole('navigation',{name:'Kooperatif bölümleri'});
const sutAlimi=async()=>{await sekme.getByRole('link',{name:'Süt alımı'}).click();await p.getByRole('heading',{name:'Süt alımı'}).waitFor();await p.locator('.koop-tablo tbody tr').first().waitFor()};
const satir=(ad)=>p.locator('.koop-tablo tbody tr',{hasText:ad});
await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.getByRole('heading',{name:'Özet'}).waitFor();

await t('Varsayılan kapalı: Süt alımı\'nda "Gelişmiş ayar – Kapalı", Kalite düğmesi yok',async()=>{await sutAlimi();
  await p.getByText(/Gelişmiş ayar – toplamada kalite:/).waitFor();await p.locator('.koop-kalite-satir').getByText('Kapalı').waitFor();
  if(await p.locator('[data-test=kalite-rozet]').count())throw new Error('kapalıyken rozet var')});

await t('Yönetici açar: sınır 25 hata verir; 8 °C ile kaydedilince her satırda Kalite düğmesi',async()=>{await p.locator('[data-test=kalite-ayar-ac]').click();
  const d=p.locator('[data-test=kalite-ayar]');await d.getByRole('switch').click().catch(async()=>{await d.getByText('Toplamada kalite kaydı').click()});
  await d.getByLabel(/Sıcaklık sınırı/).fill('25');await d.getByText('1 ile 20 °C arasında olmalı.').waitFor();
  if(!(await d.getByRole('button',{name:'Kaydet'}).isDisabled()))throw new Error('hatalı sınırda Kaydet açık');
  await d.getByLabel(/Sıcaklık sınırı/).fill('8');if(S)await p.locator('.sheet.show').screenshot({path:S+'/toplamakalite-ayar.png'});await d.getByRole('button',{name:'Kaydet'}).click();
  await p.locator('.koop-kalite-satir').getByText(/Açık \(sınır 8 °C\)/).waitFor();await satir('Ahmet Yılmaz').locator('[data-test=kalite-rozet]').waitFor()});

await t('Normal kayıt: 4,3 °C, alkol negatif, numune N-101 → satırda özet, kırmızı değil',async()=>{await satir('Ahmet Yılmaz').locator('[data-test=kalite-rozet]').click();
  const d=p.locator('[data-test=kalite-giris]');await d.getByLabel(/Sütün sıcaklığı/).fill('4,3');await d.getByRole('button',{name:'Negatif (temiz)'}).click();
  await d.getByLabel('Numune no').fill('N-101');await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText('Ahmet Yılmaz: kalite kaydedildi').waitFor();
  const r=satir('Ahmet Yılmaz').locator('[data-test=kalite-rozet]');await r.getByText('4,3 °C • alkol − • numune N-101').waitFor();
  if(/sorun/.test(await r.getAttribute('class')))throw new Error('normal kayıt kırmızı')});

await t('Alkol pozitif + 9,5 °C: uyarı notu çıkar, yine kaydedilir, satır kırmızı',async()=>{await satir('Mehmet Kaya').locator('[data-test=kalite-rozet]').click();
  const d=p.locator('[data-test=kalite-giris]');await d.getByLabel(/Sütün sıcaklığı/).fill('9,5');await d.getByRole('button',{name:'Pozitif'}).click();
  await d.getByText(/Alkol testi pozitif.*Süt sınırdan sıcak \(9,5 °C > 8 °C\)/).waitFor();if(S)await p.locator('.sheet.show').screenshot({path:S+'/toplamakalite-giris.png'});
  await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText('Mehmet Kaya: kalite kaydedildi').waitFor();
  const r=satir('Mehmet Kaya').locator('[data-test=kalite-rozet]');await r.getByText('9,5 °C • alkol +').waitFor();
  if(!/sorun/.test(await r.getAttribute('class')))throw new Error('kırmızı değil');if(S)await p.locator('.koop-cizelge').screenshot({path:S+'/toplamakalite-tablo.png'})});

await t('Özet: yöneticiye kalite uyarısı; isme dokununca Süt alımı açılır',async()=>{await sekme.getByRole('link',{name:'Özet'}).click();
  const n=p.locator('.note',{hasText:'Toplamada kalite uyarısı'});await n.waitFor();const tx=await n.innerText();
  if(!/Mehmet Kaya/.test(tx)||!/alkol testi pozitif/.test(tx)||!/9,5 °C \(sınır 8 °C\)/.test(tx)||/Ahmet/.test(tx))throw new Error(tx);if(S)await n.screenshot({path:S+'/toplamakalite-ozet.png'});
  await n.getByRole('button',{name:'Mehmet Kaya'}).click();await p.getByRole('heading',{name:'Süt alımı'}).waitFor();await satir('Mehmet Kaya').locator('[data-test=kalite-rozet].sorun').waitFor()});

await t('Boşaltılan kayıt silinir; uyarı kaybolur',async()=>{await satir('Mehmet Kaya').locator('[data-test=kalite-rozet]').click();const d=p.locator('[data-test=kalite-giris]');
  await d.getByLabel(/Sütün sıcaklığı/).fill('');await d.getByRole('button',{name:'Yapılmadı'}).click();await d.getByRole('button',{name:'Kaydı sil'}).click();await p.getByText('Mehmet Kaya: kalite kaydedildi').waitFor();
  await satir('Mehmet Kaya').locator('[data-test=kalite-rozet]',{hasText:/^Kalite$/}).waitFor();
  await sekme.getByRole('link',{name:'Özet'}).click();await p.waitForTimeout(500);if(await p.locator('.note',{hasText:'Toplamada kalite uyarısı'}).count())throw new Error('uyarı kalmadı olmalıydı')});

await t('Kapatınca Kalite düğmeleri gizlenir, kayıt durur; yeniden açınca görünür',async()=>{await sutAlimi();await p.locator('[data-test=kalite-ayar-ac]').click();const d=p.locator('[data-test=kalite-ayar]');
  await d.getByRole('switch').click().catch(async()=>{await d.getByText('Toplamada kalite kaydı').click()});await d.getByRole('button',{name:'Kaydet'}).click();
  await p.locator('.koop-kalite-satir').getByText('Kapalı').waitFor();if(await p.locator('[data-test=kalite-rozet]').count())throw new Error('rozet kaldı');
  await p.locator('[data-test=kalite-ayar-ac]').click();await d.getByRole('switch').click().catch(async()=>{await d.getByText('Toplamada kalite kaydı').click()});await d.getByRole('button',{name:'Kaydet'}).click();
  await satir('Ahmet Yılmaz').getByText('4,3 °C • alkol − • numune N-101').waitFor()});

const p0=p;
await t('Çiftçi (Ahmet Yılmaz, bağlı): Süt sayfasında kooperatifin kalite kaydı görünür',async()=>{
  // çiftlik demosu yeni oturumda; kooperatif demosunun kalite kayıtları aynı tarayıcıda (localStorage) olduğu gibi taşınır
  const ls=await p0.evaluate(()=>({a:localStorage.getItem('agrovia_demo_koop_toplama_kalite_ayar'),k:localStorage.getItem('agrovia_demo_koop_toplama_kalite')}));
  const c2=await b.newContext({viewport:{width:390,height:844}});await c2.addInitScript((ls)=>{try{if(!sessionStorage.getItem('t_bas')){sessionStorage.setItem('t_bas','1');localStorage.clear();
    localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_demo_koop_toplama_kalite_ayar',ls.a);localStorage.setItem('agrovia_demo_koop_toplama_kalite',ls.k)}}catch{}},ls);
  const p=await c2.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);
  const menu=async(ad)=>{await p.getByRole('link',{name:'Diğer'}).click();await p.locator('.menu button',{hasText:ad}).first().click()};
  await menu('Ayarlar');await p.getByRole('button',{name:'Bütün ayarları göster'}).click();const k=p.locator('.card',{hasText:'Kooperatifim'});
  await k.getByLabel('Davet kodu').fill('k7m-4px');await k.getByRole('button',{name:'Kooperatife bağlan'}).click();await k.getByText('Bağlı').waitFor();
  await p.getByRole('link',{name:'Süt'}).first().click();const kart=p.locator('.card',{hasText:'Kooperatifin kaydettiği süt'});await kart.locator('tbody tr').first().waitFor();
  await kart.locator('[data-test=ciftci-kalite]',{hasText:'4,3 °C • alkol − • numune N-101'}).waitFor();if(S)await kart.screenshot({path:S+'/toplamakalite-ciftci.png'})});

if(er.length){fail++;console.log('✗ sayfa hataları:',er.slice(0,3).join(' | '))}
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
