// Hayvan bazlı süt ekleri (deneme modu): sağım sırası, ölçüm/tank farkı, laktasyon eğrisi. Kullanım: node tests/e2e/sutek.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
const d=p.getByRole('dialog');
await t('Ayarlar: hayvan bazlı seçince "Sağım sırası" düğmesi',async()=>{await p.getByRole('link',{name:'Diğer'}).click();await p.locator('.menu button',{hasText:'Ayarlar'}).first().click();await p.getByRole('button',{name:'Bütün ayarları göster'}).click();
  await p.getByRole('button',{name:/Hayvan bazlı takip/}).click();await p.getByRole('button',{name:'Değişikliği onayla'}).click();await p.getByText('Hayvan bazlı takip seçildi').waitFor();
  await p.getByRole('button',{name:'Sağım sırası'}).click();await d.getByRole('heading',{name:'Sağım sırası'}).waitFor();
  const ilk=await d.locator('.ssira li').first().locator('b').innerText();if(ilk!=='TR34 0002')throw new Error('ilk '+ilk)});
await t('İnek en üste ve numarayla taşınır; kaydedilir',async()=>{await d.getByRole('button',{name:'TR34 0015: en üste'}).click();
  await d.getByRole('textbox',{name:'TR34 0002 sıra numarası'}).fill('3');
  const s=await d.locator('.ssira li b').allInnerTexts();if(s[0]!=='TR34 0015'||s[2]!=='TR34 0002')throw new Error(s.slice(0,4).join(','));
  await d.screenshot({path:S+'/sagim-sira.png'});await d.getByRole('button',{name:'Sırayı kaydet'}).click();await p.getByText('Sağım sırası kaydedildi').waitFor()});
await t('Süt ekle listesi sağım sırasıyla gelir; "Sırayı değiştir" açılır',async()=>{await p.getByRole('link',{name:'Süt',exact:true}).click();await p.getByRole('button',{name:'Süt ekle'}).first().click();await d.waitFor();
  const s=await d.locator('.isut-satir .isut-ad b').allInnerTexts();if(s[0]!=='TR34 0015'||s[2]!=='TR34 0002')throw new Error(s.slice(0,4).join(','));
  await d.getByRole('button',{name:'Sırayı değiştir'}).click();await d.getByRole('heading',{name:'Sağım sırası'}).waitFor();await p.keyboard.press('Escape')});
await t('Tank sayımında ölçüm/tank farkı ve uyarı',async()=>{await p.getByRole('button',{name:/Tankı say/}).first().click();await d.waitFor();
  let h=parseFloat((await d.locator('.ozet b').first().innerText()).replace(/\./g,'').replace(',','.'));
  // örnek tank dün teslimat yapıldıysa boştur (Sürüm 3.51): önce 300 L sayılır
  if(h<40){await d.getByLabel('Tankta şu an kaç litre süt var?').fill('300');await d.getByRole('button',{name:/Kaydet/}).last().click();await d.waitFor({state:'detached'});
    await p.getByRole('button',{name:/Tankı say/}).first().click();await d.waitFor();h=parseFloat((await d.locator('.ozet b').first().innerText()).replace(/\./g,'').replace(',','.'));}
  await d.getByLabel('Tankta şu an kaç litre süt var?').fill(String(Math.round(h-40)));
  await d.getByText('Ölçüm/tank farkı').waitFor();await d.locator('.fark.eksi').getByText(/−40/).waitFor();await d.getByText(/Fark hiçbir ineğe dağıtılmaz/).waitFor();
  await d.screenshot({path:S+'/tank-fark.png'});await p.keyboard.press('Escape');await p.getByRole('button',{name:'Kapat, silinsin'}).click()});
await t('Teslimatta ölçüm/tank farkı gösterilir',async()=>{await p.getByRole('button',{name:/teslim et/i}).first().click();await d.waitFor();
  await d.getByText('Ölçüm/tank farkı').waitFor();await d.getByLabel('Teslim edilen').fill('100');await d.locator('.fark.eksi').waitFor();await p.keyboard.press('Escape');await p.getByRole('button',{name:'Kapat, silinsin'}).click()});
await t('İnek kartında laktasyon eğrisi ve toplamlar',async()=>{await p.getByRole('link',{name:'Hayvanlar'}).click();await p.getByText('Benekli').first().click();
  const k=p.locator('.card',{has:p.getByRole('heading',{name:'Süt'})});await k.getByText('Bu laktasyon').waitFor();await k.getByText(/Laktasyon eğrisi/).waitFor();
  await k.getByRole('img',{name:/Laktasyon eğrisi/}).waitFor();await k.getByText(/tepe \d+\. hafta/).waitFor();await k.screenshot({path:S+'/laktasyon.png'});
  const w=await p.evaluate(()=>document.documentElement.scrollWidth);if(w>390)throw new Error('yatay taşma '+w)});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
