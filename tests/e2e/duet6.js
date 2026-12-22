// Sürüm 4.48 – dış test raporu 6 (16 Aralık) 1. ve 2. grup düzeltmeleri (deneme modu, vite :5199). Kullanım: node tests/e2e/duet6.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);

await t('H8: zildeki sayı Bugün kartındaki "Tümü (n)" ile aynı',async()=>{const z=p.getByRole('button',{name:/^Hatırlatmalar: \d+/});await z.waitFor();
  const n=+(await z.getAttribute('aria-label')).match(/: (\d+)/)[1];const tum=await p.locator('.bugun-kart .bg-tum').innerText();
  if(tum!==`Tümü (${n})`)throw new Error(`zil ${n}, kart ${tum}`);
  const acil=+((await z.getAttribute('aria-label')).match(/(\d+) acil/)||[0,0])[1];const oz=await p.locator('.bugun-kart .bg-ozet').innerText().catch(()=>'');
  if(acil&&!oz.includes(`${acil} acil`))throw new Error(`zil ${acil} acil, kart "${oz}"`)});

await t('H11: tank kartında "Doluluk: %" yazar ("%16\'i" gibi ek yok)',async()=>{await p.goto('http://localhost:5199/sut');await p.getByText(/^Doluluk: %/).waitFor();
  if(await p.getByText(/Kapasitenin %/).count())throw new Error('eski yazı duruyor')});

await t('H6: hızlı işlemde "Tedavi / ilaç": hayvan seçilince tedavi formu açılır',async()=>{await p.goto('http://localhost:5199/');await p.getByRole('button',{name:'Hızlı işlem ekle'}).click();
  await p.getByRole('button',{name:'Tedavi / ilaç'}).click();await p.getByRole('heading',{name:'Hangi hayvan tedavi edildi?'}).waitFor();
  await p.locator('.picker .pick').first().click();await p.waitForURL(/\/hayvanlar\//);await p.locator('.sheet.show').getByText(/Tedavi/).first().waitFor();
  if(S)await p.screenshot({path:S+'/duet6-tedavi.png'});await p.keyboard.press('Escape')});

await t('H5: "Hangi inek doğurdu?" listesinde gebeler üstte, beklenen doğum yazılı',async()=>{await p.goto('http://localhost:5199/');await p.getByRole('button',{name:'Hızlı işlem ekle'}).click();
  await p.getByRole('button',{name:'Doğum'}).click();await p.getByRole('heading',{name:'Hangi inek doğurdu?'}).waitFor();
  const ilk=await p.locator('.picker .pick').first().innerText();if(!/Gebe • doğum/.test(ilk))throw new Error('ilk satır: '+ilk.replace(/\n/g,' '));
  if(S)await p.screenshot({path:S+'/duet6-dogum-liste.png'});await p.keyboard.press('Escape')});

// H2 (örnek moddan /giris) tests/e2e/ornekmodu.js'te sınanır (gerçek site + sahte sunucu gerekir)

// ---------- Kooperatif (örnek) ----------
await p.close();p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.getByRole('heading',{name:'Özet'}).waitFor();
await t('H17: örnek itiraz Agrovia\'ya bağlı üyeden (Mustafa Çelik)',async()=>{await p.locator('.koop-itiraz-kart').getByText('Mustafa Çelik').waitFor()});
await t('H13: aylık hesapta süt fiyatı "/ L" (kg yok)',async()=>{await p.goto('http://localhost:5199/kooperatif/hesap');await p.getByRole('heading',{name:/Aylık hesap/}).waitFor();
  await p.waitForTimeout(500);const m=await p.locator('main').innerText();if(/\/ kg/.test(m))throw new Error('kg duruyor');});
await t('H14: depodan cariye satışta üyenin bakiyesi / borçlu uyarısı',async()=>{await p.goto('http://localhost:5199/kooperatif/depo');await p.getByRole('heading',{name:/Depo/}).first().waitFor();
  await p.getByRole('button',{name:'Yem sat'}).first().click();const sh=p.locator('.sheet.show');await sh.getByLabel('Üye',{exact:true}).selectOption({label:'106 – Hüseyin Arslan (Karapınar)'});
  await sh.getByText(/Cari: |Bu üye borçlu/).waitFor();if(S)await p.screenshot({path:S+'/duet6-satis-bakiye.png'});await p.keyboard.press('Escape')});
await t('H16: toplayıcı önizlemesinde not yem fiyat listesini yalnız okuduğunu söyler',async()=>{await p.goto('http://localhost:5199/kooperatif/calisanlar');await p.getByRole('heading',{name:'Çalışanlar'}).waitFor();
  await p.locator('.koop-calisanlar button',{hasText:'Serkan Aksoy'}).click();await p.locator('.sheet.show').getByRole('button',{name:'Ekranını önizle'}).click();
  await p.locator('.koop-onizleme').getByText(/yem fiyat listesini üyeye söyleyebilsin diye yalnız okur/).waitFor()});

console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
