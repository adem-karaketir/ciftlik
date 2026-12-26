// Süt toplamada antibiyotik hızlı testi (Sürüm 4.62, 69. dosya) – deneme modu (vite :5199).
//  Ayrı gelişmiş ayar (varsayılan kapalı; toplamada kalite açıkken açılır). Pozitifse süt reddedilir:
//  kayıtlı süt (yönetici) gerekçeyle silinir, kutu "Reddedildi" olup kilitlenir, reddedilen litre not edilir;
//  Özet'te reddedilen süt uyarısı; ayarda anlık telefon bildirimi bölümü (4.68); sonuç kaldırılınca süt yeniden girilir; bağlı çiftçi reddedilen sütünü görür.
// Kullanım: node tests/e2e/antibiyotik.js <ekran-görüntüsü-klasörü>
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
const kutu=(ad)=>satir(ad).getByLabel(`${ad} süt (L)`);
const anahtar=async(d,etiket)=>{await d.getByRole('switch',{name:etiket}).click().catch(async()=>{await d.getByText(etiket,{exact:true}).click()})};
await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.getByRole('heading',{name:'Özet'}).waitFor();

await t('Ayar: antibiyotik seçeneği yalnız kalite açıkken çıkar; açılınca kalite formunda antibiyotik testi var',async()=>{await sutAlimi();
  await p.locator('[data-test=kalite-ayar-ac]').click();const d=p.locator('[data-test=kalite-ayar]');
  if(await d.getByText('Antibiyotik hızlı testi').count())throw new Error('kalite kapalıyken antibiyotik seçeneği var');
  await anahtar(d,'Toplamada kalite kaydı');await d.getByText('Antibiyotik hızlı testi').waitFor();await anahtar(d,'Antibiyotik hızlı testi');
  await d.getByText(/test pozitifse süt reddedilir/).waitFor();
  // Sürüm 4.68: reddedilen süt için bu telefona anlık bildirim (deneme modunda gönderilmez)
  const rb=d.locator('[data-test=red-bildirim]');await rb.waitFor();await rb.getByText(/Deneme modunda bildirim gönderilmez|desteklemiyor/).waitFor();
  await anahtar(d,'Antibiyotik hızlı testi');await rb.waitFor({state:'detached'});await anahtar(d,'Antibiyotik hızlı testi');await rb.waitFor();if(S)await p.locator('.sheet.show').screenshot({path:S+'/antibiyotik-ayar.png'});
  await d.getByRole('button',{name:'Kaydet'}).click();await p.locator('.koop-kalite-satir').getByText(/Açık/).waitFor();
  await satir('Mehmet Kaya').locator('[data-test=kalite-rozet]').click();await p.locator('[data-test=kalite-giris] [data-test=antibiyotik]').waitFor();
  await p.locator('.sheet.show').getByRole('button',{name:'Kapat'}).click();await p.locator('[data-test=kalite-giris]').waitFor({state:'detached'})});

await t('Yönetici: kayıtlı süt (Ahmet 40 L) pozitif çıkınca silinir, kutu "Reddedildi" ve kilitli, rozet kırmızı',async()=>{
  await kutu('Ahmet Yılmaz').fill('40');await p.locator('.koop-alt').getByRole('button',{name:/Kaydet/}).click();await p.getByRole('button',{name:'Evet, doğru'}).click();
  const g=p.locator('.sheet.show',{hasText:'Düzeltme gerekçesi'});
  if(await g.waitFor({timeout:1500}).then(()=>true,()=>false)){await g.getByRole('radio',{name:'Tartı hatası'}).click();await g.getByRole('button',{name:'Gerekçeyle kaydet'}).click()}
  await p.getByText(/süt alımı kaydedildi/).first().waitFor();
  await satir('Ahmet Yılmaz').locator('[data-test=kalite-rozet]').click();const d=p.locator('[data-test=kalite-giris]');
  await d.locator('[data-test=antibiyotik]').getByRole('button',{name:'Pozitif'}).click();
  if(await d.getByLabel(/Reddedilen süt/).inputValue()!=='40')throw new Error('reddedilen litre önerilmedi');
  await d.getByText(/Kaydedilmiş süt silinir/).waitFor();if(S)await p.locator('.sheet.show').screenshot({path:S+'/antibiyotik-giris.png'});
  await d.getByRole('button',{name:'Sütü reddet ve kaydet'}).click();await p.getByText('Ahmet Yılmaz: antibiyotik testi pozitif – süt reddedildi').waitFor();
  const k=kutu('Ahmet Yılmaz');if(!(await k.isDisabled())||await k.inputValue()!==''||!(await satir('Ahmet Yılmaz').locator('[data-test=red-etiket]').count()))throw new Error('kutu reddedildi değil');
  const r=satir('Ahmet Yılmaz').locator('[data-test=kalite-rozet]');await r.getByText('antibiyotik + (40 L reddedildi)').waitFor();
  if(!/sorun/.test(await r.getAttribute('class')))throw new Error('kırmızı değil');if(S)await p.locator('.koop-cizelge').screenshot({path:S+'/antibiyotik-tablo.png'})});

await t('İkinci üye (Mehmet) pozitif: litre yazılmadan reddedilir; "sütü girilmeyenler" sayısında eksik görünmez',async()=>{
  const bos=(await kutu('Mehmet Kaya').inputValue())==='';const once=Number((await p.getByText(/Yalnız sütü girilmeyenleri göster \(\d+\)/).innerText()).match(/\((\d+)\)/)[1]);
  await satir('Mehmet Kaya').locator('[data-test=kalite-rozet]').click();const d=p.locator('[data-test=kalite-giris]');
  await d.locator('[data-test=antibiyotik]').getByRole('button',{name:'Pozitif'}).click();await d.getByLabel(/Reddedilen süt/).fill('');
  await d.getByRole('button',{name:'Sütü reddet ve kaydet'}).click();await p.getByText('Mehmet Kaya: antibiyotik testi pozitif – süt reddedildi').waitFor();
  await satir('Mehmet Kaya').getByText('antibiyotik + (süt reddedildi)').waitFor();
  const sonra=Number((await p.getByText(/Yalnız sütü girilmeyenleri göster \(\d+\)/).innerText()).match(/\((\d+)\)/)[1]);
  if(sonra!==once-(bos?1:0))throw new Error(`sayı ${once} → ${sonra}`)});

await t('Özet: reddedilen süt uyarısı (2 kayıt, 40 L) ve satırlar',async()=>{await sekme.getByRole('link',{name:'Özet'}).click();
  const n=p.locator('.note',{hasText:'Toplamada kalite uyarısı'});await n.waitFor();await n.locator('[data-test=red-ozet]',{hasText:'2 kayıt, 40 L'}).waitFor();
  const tx=await n.innerText();if(!/Ahmet Yılmaz.*antibiyotik pozitif – 40 L süt reddedildi/.test(tx)||!/Mehmet Kaya.*antibiyotik pozitif – süt reddedildi/.test(tx))throw new Error(tx);
  if(S)await n.screenshot({path:S+'/antibiyotik-ozet.png'})});

await t('Sonuç Negatif yapılınca kutu açılır ve süt girilebilir',async()=>{await sutAlimi();await satir('Mehmet Kaya').locator('[data-test=kalite-rozet]').click();
  const d=p.locator('[data-test=kalite-giris]');await d.locator('[data-test=antibiyotik]').getByRole('button',{name:'Negatif (temiz)'}).click();
  await d.getByRole('button',{name:'Kaydet',exact:true}).click();await p.getByText('Mehmet Kaya: kalite kaydedildi').waitFor();
  const k=kutu('Mehmet Kaya');if(await k.isDisabled())throw new Error('kutu kilitli kaldı');await satir('Mehmet Kaya').getByText('antibiyotik −').waitFor()});

const p0=p;
await t('Çiftçi (Ahmet Yılmaz, bağlı): "Reddedilen süt" listesinde 40 L görünür',async()=>{
  const ls=await p0.evaluate(()=>({a:localStorage.getItem('agrovia_demo_koop_toplama_kalite_ayar'),k:localStorage.getItem('agrovia_demo_koop_toplama_kalite')}));
  const c2=await b.newContext({viewport:{width:390,height:844}});await c2.addInitScript((ls)=>{try{if(!sessionStorage.getItem('t_bas')){sessionStorage.setItem('t_bas','1');localStorage.clear();
    localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_demo_koop_toplama_kalite_ayar',ls.a);localStorage.setItem('agrovia_demo_koop_toplama_kalite',ls.k)}}catch{}},ls);
  const p=await c2.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);
  const menu=async(ad)=>{await p.getByRole('link',{name:'Diğer'}).click();await p.locator('.menu button',{hasText:ad}).first().click()};
  await menu('Ayarlar');await p.getByRole('button',{name:'Bütün ayarları göster'}).click();const k=p.locator('.card',{hasText:'Kooperatifim'});
  await k.getByLabel('Davet kodu').fill('k7m-4px');await k.getByRole('button',{name:'Kooperatife bağlan'}).click();await k.getByText('Bağlı').waitFor();
  await p.getByRole('link',{name:'Süt'}).first().click();const kart=p.locator('.card',{hasText:'Kooperatifin kaydettiği süt'});
  await kart.locator('[data-test=ciftci-red]',{hasText:'40 L reddedildi'}).waitFor();if(S)await kart.locator('.note',{hasText:'Reddedilen süt'}).screenshot({path:S+'/antibiyotik-ciftci.png'})});

if(er.length){fail++;console.log('✗ sayfa hataları:',er.slice(0,3).join(' | '))}
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
