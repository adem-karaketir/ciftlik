// Sürüm 4.36: besi hedef ağırlığı, hedefe kalan gün, toplu tartımda grup ve canlı artış (deneme modu). Kullanım: node tests/e2e/besihedef.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(8000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
const d=p.getByRole('dialog');const git=async(u)=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(300)};
const liste=p.locator('.card',{has:p.getByRole('heading',{name:'Besideki hayvanlar'})});
await git('/ayarlar?bolum=hepsi');await p.getByRole('switch',{name:'Besi takibi'}).click();await p.getByText('Besi takibi açıldı').waitFor();await git('/besi');
await t('Özette hedef ağırlık 600 kg; listede "Hedefe ~N gün" rozeti',async()=>{await p.getByText('Hedef ağırlık:').waitFor();await p.locator('.besi-hedef').getByText('600 kg').waitFor();
  await liste.getByText(/Hedefe ~\d+ gün/).first().waitFor()});
await t('Hedef değişir; düşük hedefte "Hedefe ulaştı"; geçersiz değer reddedilir',async()=>{await p.getByRole('button',{name:'Hedefi değiştir'}).click();await d.waitFor();
  const al=d.getByLabel(/Hedef \(kesim\) ağırlığı/);await al.fill('20');await d.getByRole('button',{name:'Kaydet'}).click();await d.getByText(/50–2000 kg/).waitFor();
  await al.fill('300');await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText('Hedef ağırlık: 300 kg').first().waitFor();
  await liste.getByText('Hedefe ulaştı').first().waitFor();await p.screenshot({path:S+'/besihedef.png',fullPage:true});
  await p.getByRole('button',{name:'Hedefi değiştir'}).click();await d.getByLabel(/Hedef \(kesim\) ağırlığı/).fill('650');await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText('Hedef ağırlık: 650 kg').first().waitFor()});
await t('Toplu tartım: grup seçimi listeyi süzer, canlı günlük artış ve hedefe kalan gün yazar, gruplar arası değerler birlikte kaydedilir',async()=>{
  await p.getByRole('button',{name:'Tartım gir'}).click();await d.waitFor();
  const grup=d.getByRole('group',{name:'Tartılacak grup'}).or(d.getByRole('radiogroup',{name:'Tartılacak grup'})).first();await grup.waitFor();
  const hepsi=await d.locator('.tartim-satir').count();
  const pasa=d.locator('.tartim-satir',{hasText:'Paşa'});const onc=await pasa.getByText(/Önceki:/).innerText();const kg=+onc.match(/Önceki: ([\d.]+(?:,\d)?)/)[1].replace('.','').replace(',','.');
  await d.getByLabel(/Paşa/).fill(String(Math.round(kg+5)));await pasa.getByText(/Günde \+[\d,]+ kg • hedefe ~\d+ gün/).waitFor();
  const btns=grup.locator('button,[role=radio]');const n=await btns.count();let degisti=false;
  for(let i=1;i<n;i++){await btns.nth(i).click();const c=await d.locator('.tartim-satir').count();if(c<hepsi){degisti=true;
      const ilk=d.locator('.tartim-satir input').first();await ilk.fill('350');break}}
  if(!degisti)throw new Error('grup süzmedi');
  await d.screenshot({path:S+'/besihedef-form.png'});
  await d.getByRole('button',{name:'Kaydet (2 hayvan)'}).click();await p.getByText('2 hayvanın tartımı kaydedildi').waitFor()});
await t('Hayvan kartında hedef satırı',async()=>{await liste.getByText(/Paşa/).click();await p.waitForURL('**/hayvanlar/**');
  const k=p.locator('.card',{has:p.getByRole('heading',{name:'Tartım ve kilo artışı'})});await k.getByText('Hedef ağırlık').waitFor();await k.getByText(/gün kaldı|ulaştı/).waitFor();
  const w=await p.evaluate(()=>document.documentElement.scrollWidth);if(w>390)throw new Error('yatay taşma '+w)});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
