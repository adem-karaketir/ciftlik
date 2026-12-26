// Sürüm 4.40 (Paket 5): Türkçe harf / boşluk duyarsız arama, satın alınan hayvanda doğum tarihi, süt formunda tanka giden ve
// kapasite onayı, şifre göster, personel şifre notu, + düğmesinin kaydırınca çekilmesi. Deneme modu (vite :5199).
// Kullanım: node tests/e2e/paket5.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n').slice(0,3).join(' / '))}};
await p.goto('http://localhost:5199/giris');
await t('Giriş: şifre göster / gizle düğmesi',async()=>{const s=p.getByLabel('Şifre',{exact:true});await s.fill('abc123');if(await s.getAttribute('type')!=='password')throw new Error('açık');
  await p.getByRole('button',{name:'Şifreyi göster'}).click();if(await s.getAttribute('type')!=='text')throw new Error('gösterilmedi');await p.getByRole('button',{name:'Şifreyi gizle'}).click()});
await t('Şifremi unuttum: personele "işletme sahibinize sorun" notu',async()=>{await p.getByRole('button',{name:'Şifremi unuttum'}).click();
  await p.locator('.sheet.show').getByText(/Personel misiniz\?/).waitFor().catch(async()=>{await p.locator('.sheet.show').getByText(/Deneme modunda/).waitFor()});await p.keyboard.press('Escape');await p.waitForTimeout(300)});
await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);
await p.getByRole('link',{name:'Hayvanlar'}).first().click();await p.locator('.arow').first().waitFor();
const ara=async(q)=>{await p.locator('#hq').fill(q);await p.waitForTimeout(150);return p.locator('.arow').allInnerTexts()};
await t('Arama: "kara gul" → Kara Gül, "KARAGÜL" → Kara Gül, "tr340004" → TR34 0004, "sarikiz" → Sarıkız',async()=>{
  for(const [q,bek] of [['kara gul','Kara Gül'],['KARAGÜL','Kara Gül'],['sarikiz','Sarıkız']]){const L=await ara(q);if(!L.length||!L.every(x=>x.includes(bek)))throw new Error(q+': '+L.length)}
  const L=await ara('tr340004');if(L.length!==1)throw new Error('küpe '+L.length);await ara('')});
await t('Satın alınan hayvanda doğum tarihi bugün kalırsa kaydedilmez',async()=>{await p.getByRole('button',{name:/Hayvan ekle/}).first().click();const d=p.locator('.sheet.show');
  await d.getByLabel('Küpe no').fill('TR060000007777');await d.getByRole('button',{name:'Satın alındı'}).click();await d.getByRole('button',{name:/Kaydet/}).last().click();
  await d.getByText(/Satın alınan hayvanın doğum tarihini girin/).waitFor();await d.locator('.tarih-yazi').first().waitFor();if(S)await d.screenshot({path:S+'/p5-satin.png'});
  await p.keyboard.press('Escape');await p.getByRole('button',{name:'Kapat, silinsin'}).click();await p.waitForTimeout(300)});
await t('+ düğmesi aşağı kaydırınca kenara çekilir, yukarı kaydırınca geri gelir',async()=>{await p.mouse.wheel(0,900);await p.waitForTimeout(400);
  if(!(await p.locator('.fab.gizli').count()))throw new Error('çekilmedi');await p.mouse.wheel(0,-600);await p.waitForTimeout(400);if(await p.locator('.fab.gizli').count())throw new Error('geri gelmedi')});
await p.evaluate(()=>{history.pushState({},'','/sut');dispatchEvent(new PopStateEvent('popstate'))});
await t('Süt ekle: boşken "Tanka giden" eksi görünmez; kapasite aşınca ayrı "Yine de kaydet" düğmesi',async()=>{await p.evaluate(()=>scrollTo(0,0));await p.getByRole('button',{name:'Süt ekle'}).first().click();const d=p.locator('.sheet.show');
  await d.getByText('Günlük toplam',{exact:true}).click();const tg=await d.locator('.ozet, .sut-tanka').innerText();if(/−|-\d/.test(tg))throw new Error('eksi: '+tg);
  await d.getByLabel('Günün toplam sütü',{exact:true}).fill('99000');
  const onay=d.locator('label.toggle',{hasText:'ayrı sağdım'}).locator('button');if(await onay.count())await onay.click();
  await d.getByRole('button',{name:'Kaydet',exact:true}).click();
  await d.getByText(/tank kapasiteniz/).waitFor();await d.getByRole('button',{name:'Yine de kaydet'}).waitFor();await d.getByRole('button',{name:'Kaydet',exact:true}).click();await d.getByText(/tank kapasiteniz/).waitFor();
  await d.getByRole('button',{name:'Vazgeç, düzelteyim'}).click();if(await d.getByText(/tank kapasiteniz/).count())throw new Error('uyarı kalmadı değil');
  if(S)await d.screenshot({path:S+'/p5-sut.png'});await p.keyboard.press('Escape');await p.getByRole('button',{name:'Kapat, silinsin'}).click();await p.waitForTimeout(300)});
await t('Ayarlar: Adımı değiştir ve Şifremi değiştir düğmeleri; ad kaydedilir',async()=>{await p.evaluate(()=>{history.pushState({},'','/ayarlar?bolum=hepsi');dispatchEvent(new PopStateEvent('popstate'))});
  await p.getByRole('button',{name:'Adımı değiştir'}).click();const d=p.locator('.sheet.show');await d.getByLabel('Adınız soyadınız').fill('Ali Veli');await d.getByRole('button',{name:'Kaydet'}).click();
  await p.getByText('Adınız kaydedildi').waitFor();await p.locator('.profil-foto').getByText('Ali Veli').waitFor()});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close();process.exit(fail?1:0)})();
