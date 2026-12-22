// Kooperatif üye kredi limiti (Sürüm 4.56, 67. dosya) – deneme modu (vite :5199).
//  Finans: genel limit notu ve "Genel limiti değiştir"; üye ekstresinde limit/kullanılabilir ve "Limiti değiştir" (üyeye özel ↔ genel);
//  Depo › Yem sat (cariye; üye alacaklıysa önce alacağı düşülür): limit aşılınca kırmızı uyarı, "Vazgeç" kaydetmez, "Yine de kaydet" kaydeder ve nota "Kredi limiti aşıldı" düşer;
//  peşin satışta limit uyarısı çıkmaz; limit üstündeki üyeye cari listesinde "Limit aşıldı" rozeti.
// Kullanım: node tests/e2e/kredilimit.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
const koopGit=async(n,ad)=>{const l=n.getByRole('link',{name:ad});if(!(await l.isVisible()))await n.getByRole('button',{name:'Diğer'}).click();await l.click()};
const sayi=(s)=>Number(String(s).replace(/[^\d,−-]/g,'').replace('−','-').replace(',','.'));
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const c=await b.newContext({viewport:{width:1280,height:900}});const er=[];
await c.addInitScript(()=>{try{if(!sessionStorage.getItem('t_bas')){sessionStorage.setItem('t_bas','1');localStorage.clear();
  localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}}catch{}});
const p=await c.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
const sekme=p.getByRole('navigation',{name:'Kooperatif bölümleri'});
const bakiye=async(ad)=>sayi(await p.locator('.koop-cari tbody tr',{hasText:ad}).locator('td.bakiye b').innerText());
const finans=async()=>{await sekme.getByRole('link',{name:'Finans'}).click();await p.getByRole('heading',{name:'Cari hesaplar'}).waitFor();await p.locator('.koop-cari tbody tr').first().waitFor()};
const depo=async()=>{await koopGit(sekme,'Depo');await p.getByRole('heading',{name:'Depo'}).waitFor();await p.locator('.depo-liste li').first().waitFor()};
const ekstre=async(ad)=>{await p.locator('.koop-cari tbody tr',{hasText:ad}).getByRole('button',{name:ad}).click();const d=p.locator('.sheet.show');await d.locator('.koop-limit').waitFor();return d};
const kapat=async()=>{await p.keyboard.press('Escape');await p.waitForTimeout(300)};
await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.getByRole('heading',{name:'Özet'}).waitFor();

await t('Finans: genel limit ₺15.000 görünür; değiştirilir ve kaldırılır',async()=>{await finans();const n=p.locator('.note',{hasText:'Kredi limiti'});
  await n.getByText('₺15.000').waitFor();await n.getByRole('button',{name:'Genel limiti değiştir'}).click();const d=p.locator('.sheet.show',{hasText:'Genel kredi limiti'});
  await d.getByLabel(/Genel kredi limiti/).fill('0');await d.getByRole('button',{name:'Kaydet'}).click();await d.getByText(/sıfırdan büyük/).waitFor();
  await d.getByLabel(/Genel kredi limiti/).fill('');await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText('Genel kredi limiti kaldırıldı').waitFor();
  await n.getByText('genel limit yok').waitFor();if(await p.locator('.koop-cari .badge',{hasText:'Limit aşıldı'}).count())throw new Error('limit yokken rozet');
  await n.getByRole('button',{name:'Genel limiti değiştir'}).click();await p.locator('.sheet.show').getByLabel(/Genel kredi limiti/).fill('15000');
  await p.locator('.sheet.show').getByRole('button',{name:'Kaydet'}).click();await n.getByText('₺15.000').waitFor()});

let b0=0,lim=0;
await t('Ekstre: üyeye özel limit verilir; genel limite döndürülür',async()=>{await finans();b0=await bakiye('Ayşe Demir');let d=await ekstre('Ayşe Demir');
  if(!/₺15\.000,00 \(genel\)/.test(await d.locator('.koop-limit').innerText()))throw new Error('genel: '+await d.locator('.koop-limit').innerText());
  lim=Math.max(0,-b0)+5000;await d.getByRole('button',{name:'Limiti değiştir'}).click();let f=p.locator('.sheet.show',{hasText:'kredi limiti'}).last();
  await f.getByRole('radio',{name:'Üyeye özel'}).click().catch(async()=>{await f.getByRole('button',{name:'Üyeye özel'}).click()});
  await f.getByLabel(/Üyeye özel kredi limiti/).fill(String(lim));await f.getByRole('button',{name:'Kaydet'}).click();await p.getByText(/Üyeye özel limit/).waitFor();await p.waitForTimeout(300);
  const tx=await p.locator('.sheet.show .koop-limit').innerText();if(!/üyeye özel/.test(tx)||!/kullanılabilir ₺5\.000,00/.test(tx))throw new Error('özel: '+tx);
  if(S)await p.locator('.sheet.show').first().screenshot({path:S+'/kredilimit-ekstre.png'});await kapat()});

await t('Depo: cariye satış limiti aşınca kırmızı uyarı; Vazgeç kaydetmez, "Yine de kaydet" kaydeder ve not düşer',async()=>{await depo();
  await p.getByRole('button',{name:'Yem sat'}).first().click();const d=p.locator('.sheet.show');await d.getByLabel('Üye',{exact:true}).selectOption({label:'103 – Ayşe Demir (Karapınar)'});
  await d.getByLabel(/^Miktar/).fill('1');await d.getByText(/Kredi limiti ₺5\.000,00|kullanılabilir/).first().waitFor();
  const N=Math.floor((lim+b0)/785)+2;await d.getByLabel(/^Miktar/).fill(String(N));await d.getByText('Kredi limiti aşılıyor.').waitFor();
  if(!/üyeye özel/.test(await d.locator('.note',{hasText:'Kredi limiti aşılıyor'}).innerText()))throw new Error('özel yazmıyor');
  await d.getByRole('button',{name:'Peşin'}).click();if(await d.getByText('Kredi limiti aşılıyor.').count())throw new Error('peşinde uyarı');
  await d.getByRole('button',{name:'Cariye yaz'}).click();await d.getByText('Kredi limiti aşılıyor.').waitFor();if(S)await d.screenshot({path:S+'/kredilimit-satis.png'});
  await d.getByRole('button',{name:'Satışı kaydet'}).click();await p.getByRole('button',{name:'Yine de kaydet'}).waitFor();await p.getByRole('button',{name:'Vazgeç'}).click();await p.waitForTimeout(300);
  if(!(await d.getByRole('button',{name:'Satışı kaydet'}).isVisible()))throw new Error('form kapandı');
  await d.getByRole('button',{name:'Satışı kaydet'}).click();await p.getByRole('button',{name:'Yine de kaydet'}).click();await p.getByText(new RegExp('Ayşe Demir: '+N+' torba .* satıldı')).waitFor();await p.waitForTimeout(300);
  await p.getByRole('button',{name:'Satışlar'}).click();await p.locator('.depo-satislar button',{hasText:'Ayşe Demir'}).first().click();
  await p.locator('.sheet.show').getByText(/Kredi limiti aşıldı – yönetici onayıyla \(limit ₺[\d.]+, satıştan sonra borç ₺/).waitFor();await kapat()});

await t('Finans: limit üstündeki üyeye "Limit aşıldı" rozeti; genel limite dönünce ekstre "genel" der',async()=>{await finans();
  await p.locator('.koop-cari tbody tr',{hasText:'Ayşe Demir'}).locator('.badge',{hasText:'Limit aşıldı'}).waitFor();await p.locator('.note',{hasText:'limitin üstünde'}).waitFor();
  const d=await ekstre('Ayşe Demir');if(!/aşıldı/.test(await d.locator('.koop-limit').innerText()))throw new Error('ekstre aşım yok');
  await d.getByRole('button',{name:'Limiti değiştir'}).click();const f=p.locator('.sheet.show',{hasText:'kredi limiti'}).last();
  await f.getByRole('radio',{name:/Genel limit/}).click().catch(async()=>{await f.getByRole('button',{name:/Genel limit/}).click()});
  await f.getByRole('button',{name:'Kaydet'}).click();await p.getByText('Üye genel limite döndü').waitFor();await p.waitForTimeout(300);
  if(!/\(genel\)/.test(await p.locator('.sheet.show .koop-limit').innerText()))throw new Error('genele dönmedi');await kapat()});

await t('Sayfa hatası yok',async()=>{if(er.length)throw new Error(er.join(' | '))});
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
