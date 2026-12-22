// Otomatik hatırlatmalar: zil sayısı, liste, görev olarak verme, ana panel bağlantısı (deneme modu). Kullanım: node tests/e2e/hatirlatma.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);
let n=0;
await t('Zilde hatırlatma sayısı, panelde bağlantı',async()=>{const z=p.getByRole('button',{name:/^Hatırlatmalar: \d+/});await z.waitFor();const l=await z.getAttribute('aria-label');n=+l.match(/: (\d+)/)[1];if(n<3)throw new Error('az hatırlatma '+n);
  // Sürüm 3.71: zilde yalnız acil sayısı; panelde "Bugün" kartı
  const acil=+(l.match(/(\d+) acil/)||[0,0])[1];const rozet=(await z.locator('.count').innerText()).trim();if(acil&&rozet!==String(acil))throw new Error('zil '+rozet+' / acil '+acil);
  await p.locator('.bugun-kart').getByRole('button',{name:/^Tümü \(\d+\)$/}).waitFor()});
await t('Zile dokununca Görevler ve hatırlatma listesi',async()=>{await p.getByRole('button',{name:/^Hatırlatmalar/}).click();await p.waitForURL('**/gorevler');
  const k=p.locator('.card',{hasText:'Otomatik hatırlatmalar'});await k.getByText('Doğuma hazırlık: TR34 0003 (Papatya)').waitFor();await k.getByText(/Yem siparişi ver/).waitFor();await k.screenshot({path:S+'/h-liste.png'})});
await t('Hatırlatmayı görev olarak ver → listeden kalkar',async()=>{await p.getByRole('button',{name:'Doğuma hazırlık: TR34 0003 (Papatya): görev olarak ver'}).click();const d=p.getByRole('dialog');
  if(await d.getByLabel('Yapılacak iş').inputValue()!=='Doğuma hazırlık: TR34 0003 (Papatya)')throw new Error('başlık dolmadı');
  if(!(await d.getByLabel('Hayvan (isteğe bağlı)').inputValue()))throw new Error('hayvan seçilmedi');
  await d.getByLabel('Kime').selectOption({label:'Hasan Çoban (örnek)'});await p.screenshot({path:S+'/h-form.png'});await d.getByRole('button',{name:'Görevi ver'}).click();
  await p.getByText(/kişisine verildi/).waitFor();if(await p.locator('.hatirlatma',{hasText:'Papatya'}).count())throw new Error('hatırlatma kalkmadı');
  await p.getByRole('button',{name:`Hatırlatmalar: ${n-1}`}).waitFor();await p.getByRole('button',{name:/^Bu hafta/}).click();await p.locator('.gorev',{hasText:'Doğuma hazırlık'}).waitFor()});
await t('Küpesi takılmamış buzağı: Küpe tak hatırlatması (20 gün geçti, acil) (Sürüm 3.51)',async()=>{const h=p.locator('.hatirlatma',{hasText:'Küpe tak: GEÇİCİ-22 (Badem)'});await h.waitFor();
  await h.getByText(/küpe süresi \(20 gün\) geçti/).waitFor()});
await t('Hatırlatmaya dokununca hayvan sayfası',async()=>{await p.locator('.hatirlatma',{hasText:'Gebelik kontrolü'}).locator('.gorev-govde').click();await p.waitForURL('**/hayvanlar/**');
  const w=await p.evaluate(()=>document.documentElement.scrollWidth);if(w>390)throw new Error('yatay taşma '+w)});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
