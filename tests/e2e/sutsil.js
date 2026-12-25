// Süt kaydını silme (Sürüm 5.22, deneme modu): çiftlikte gün, kooperatifte üye kaydı. Kullanım: node tests/e2e/sutsil.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const er=[];
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n').slice(0,2).join(' '))}};
const ac=async(dugme,w=390)=>{const c=await b.newContext({viewport:{width:w,height:844}});const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>er.push(e.message));
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
  await p.goto('http://localhost:5199/giris');await p.getByText(dugme).click();await p.waitForTimeout(800);return p};
const p=await ac('Örnek verilerle incele'),d=p.getByRole('dialog');
const satir=n=>p.locator('.card',{hasText:'Günlük kayıtlar'}).locator('.grow').nth(n),bugun=()=>satir(0);
await t('Çiftlik: kaydı olmayan günde sil düğmesi yok; 200 L girilir',async()=>{await p.getByRole('link',{name:'Süt',exact:true}).click();await bugun().click();await d.waitFor();
  if(await d.getByRole('button',{name:'Bu kaydı sil'}).count())throw new Error('kayıtsız günde düğme var');
  const L=d.locator('[data-litre], input[inputmode="decimal"]');await L.first().fill('200');if(await d.getByRole('button',{name:'Akşama geç'}).count())await d.getByRole('button',{name:'Akşama geç'}).click();
  await d.getByText('Bu ineklerin sütünü ayrı sağdım, yukarıdaki toplama katmadım').click();await d.getByRole('button',{name:'Kaydet',exact:true}).click();
  if(await d.getByRole('button',{name:'Yine de kaydet'}).isVisible().catch(()=>false))await d.getByRole('button',{name:'Yine de kaydet'}).click();await d.waitFor({state:'hidden'});await bugun().getByText('200 L').first().waitFor()});
await t('Çiftlik: önce sorar, vazgeçilir, sonra silinir',async()=>{await bugun().click();await d.waitFor();await d.locator('.sheet-title, h2').first().click().catch(()=>{});
  const sil=d.getByRole('button',{name:'Bu kaydı sil'});await sil.scrollIntoViewIfNeeded();await p.waitForTimeout(350);await p.screenshot({path:S+'/sutsil-dugme.png'});await sil.click();
  await d.getByText(/200 L.*süt kaydı silinecek/).waitFor();await p.waitForTimeout(200);await p.screenshot({path:S+'/sutsil-onay.png'});
  await d.getByRole('button',{name:'Vazgeç'}).click();await sil.click();await d.getByRole('button',{name:'Evet, sil'}).click();
  await p.getByText(/süt kaydı silindi/).waitFor();await d.waitFor({state:'hidden'});await bugun().getByText('Kayıt yok').waitFor()});
await t('Çiftlik: teslim edilmiş günün sütü silinmez, nedeni yazar',async()=>{await satir(6).click();await d.waitFor();await d.getByRole('button',{name:'Bu kaydı sil'}).click();await d.getByRole('button',{name:'Evet, sil'}).click();
  await d.getByText(/teslim edilmiş görünüyor/).waitFor();await p.keyboard.press('Escape')});
for(const w of [390,360]){const k=await ac('Kooperatif panelini incele (örnek)',w),kd=k.getByRole('dialog');
await t(`Kooperatif (${w}): kutuya dokununca "Kaydı sil" çıkar, onayla yalnız o üye silinir`,async()=>{await k.goto('http://localhost:5199/kooperatif/sut').catch(()=>{});await k.waitForTimeout(500);
  await k.getByLabel('Ahmet Yılmaz süt (L)').waitFor();if(await k.getByRole('button',{name:/kaydı sil/}).count())throw new Error('dokunmadan düğme var');
  const alan=k.getByLabel('Ahmet Yılmaz süt (L)');await alan.fill('200');await k.getByRole('button',{name:'Kaydet (1)'}).click();await k.waitForTimeout(400);
  if(await kd.isVisible().catch(()=>false)){await kd.getByRole('radio').first().click().catch(()=>{});await kd.getByRole('button',{name:/Gerekçeyle/}).click().catch(()=>{})}
  await alan.click();const sil=k.getByRole('button',{name:'Ahmet Yılmaz: kaydı sil'});await sil.waitFor();await k.screenshot({path:S+`/sutsil-koop-${w}.png`});
  const tas=await k.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(tas>0)throw new Error('taşma '+tas);
  await sil.click();await kd.getByText(/200 L.*silinecek/).waitFor();await kd.getByRole('button',{name:'Evet, sil'}).click();await k.waitForTimeout(400);
  const ger=kd.getByRole('button',{name:/Gerekçeyle/});if(await ger.isVisible().catch(()=>false)){await kd.getByText('Yanlış',{exact:false}).first().click();await ger.click()}
  await k.getByText(/Ahmet Yılmaz: 200 L süt kaydı silindi/).waitFor();if(await alan.inputValue()!=='')throw new Error('kutu dolu')})}
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
