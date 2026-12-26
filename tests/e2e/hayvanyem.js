// Sürüm 4.49 – hayvan bazlı yem (gelişmiş ayar, varsayılan kapalı; Bölüm 25.4) – deneme modu, vite :5199. Kullanım: node tests/e2e/hayvanyem.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
// Deneme verisi bellekte tutulur: sayfayı yenilemeden uygulama içinde gidilir
const git=async(yol)=>{await p.evaluate((y)=>{history.pushState({},'',y);dispatchEvent(new PopStateEvent('popstate'))},yol);await p.waitForTimeout(300)};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);

await t('varsayılan kapalı: hayvan sayfasında "Yem (rasyon)" kartı yok',async()=>{await git('/hayvanlar/4');await p.getByRole('heading',{name:/TR34 0004/}).waitFor();
  if(await p.getByRole('heading',{name:'Yem (rasyon)'}).count())throw new Error('kart görünüyor')});

await t('Ayarlar › Gelişmiş ayarlar: "Hayvan bazlı (gelişmiş)" seçilir, onay ekranı yeni davranışı anlatır',async()=>{await git('/ayarlar?bolum=hepsi');
  const k=p.getByRole('button',{name:/Hayvan bazlı \(gelişmiş\)/});await k.scrollIntoViewIfNeeded();await k.click();
  const sh=p.locator('.sheet.show');await sh.getByText('grubunun rasyonunu yemeye devam eder',{exact:false}).waitFor();
  if(S)await p.screenshot({path:S+'/hayvanyem-onay.png'});await sh.getByRole('button',{name:'Değişikliği onayla'}).click();
  await p.getByText(/Özel rasyonu olan hayvan:/).waitFor()});

await t('hayvan sayfası: kart "Grup varsayılanı" ve grubun rasyonu',async()=>{await git('/hayvanlar/4');const c=p.locator('.card',{has:p.getByRole('heading',{name:'Yem (rasyon)'})});
  await c.getByText('Grup varsayılanı').waitFor();await c.getByText('Sağmal İnek grubunun rasyonunu yiyor.').waitFor();await c.getByText('28 kg').waitFor()});

await t('özel rasyon ver: grup rasyonuyla dolu gelir, değiştirilip kaydedilir',async()=>{const c=p.locator('.card',{has:p.getByRole('heading',{name:'Yem (rasyon)'})});
  await c.getByRole('button',{name:'Özel rasyon ver'}).click();const sh=p.locator('.sheet.show');
  const f=sh.getByLabel('Süt yemi 19 HP');if(await f.inputValue()!=='8')throw new Error('başlangıç '+await f.inputValue());
  await f.fill('10');await sh.getByText('30 kg').waitFor();if(S)await p.screenshot({path:S+'/hayvanyem-form.png'});
  await sh.getByRole('button',{name:'Rasyonu kaydet'}).click();await c.getByText('Hayvana özel').waitFor();await c.getByText('30 kg').waitFor();
  if(S)await p.screenshot({path:S+'/hayvanyem-kart.png'})});

await t('Yem sayfası: özel rasyon listesi ve grupta "(+1 özel)"; günlük toplam değişir',async()=>{await git('/yem');
  await p.getByText('Hayvana özel rasyon (1 hayvan)').waitFor();await p.getByText(/baş \(\+1 özel\)/).first().waitFor();
  if(S)await p.screenshot({path:S+'/hayvanyem-yem.png',fullPage:true})});

await t('boş özel rasyon kaydedilmez (uyarı)',async()=>{await git('/hayvanlar/4');const c=p.locator('.card',{has:p.getByRole('heading',{name:'Yem (rasyon)'})});
  await c.getByRole('button',{name:'Düzenle'}).click();const sh=p.locator('.sheet.show');
  for(const ad of ['Süt yemi 19 HP','Mısır silajı','Yonca','Buğday samanı'])await sh.getByLabel(ad).fill('');
  await sh.getByRole('button',{name:'Rasyonu kaydet'}).click();await sh.getByText(/En az bir yemin miktarını girin/).waitFor();await p.keyboard.press('Escape');await p.getByRole('button',{name:'Kapat, silinsin'}).click();await p.waitForTimeout(300)});

await t('"Grup rasyonuna dön" onayla geri döner',async()=>{const c=p.locator('.card',{has:p.getByRole('heading',{name:'Yem (rasyon)'})});
  await c.getByRole('button',{name:'Grup rasyonuna dön'}).click();await p.getByRole('button',{name:'Evet, gruba dön'}).click();await c.getByText('Grup varsayılanı').waitFor()});

await t('grup bazlıya dönünce kart kaybolur',async()=>{await git('/ayarlar?bolum=hepsi');const k=p.getByRole('button',{name:/Grup bazlı \(varsayılan\)/});await k.scrollIntoViewIfNeeded();await k.click();
  await p.locator('.sheet.show').getByRole('button',{name:'Değişikliği onayla'}).click();await p.waitForTimeout(300);
  await git('/hayvanlar/4');await p.getByRole('heading',{name:/TR34 0004/}).waitFor();if(await p.getByRole('heading',{name:'Yem (rasyon)'}).count())throw new Error('kart duruyor')});

console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
