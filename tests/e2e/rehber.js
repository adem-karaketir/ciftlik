// Başlangıç rehberi ve yardım: başlat, önceki/sonraki, örnek yaptırma (hayvan kaydı → Yapıldı), tüm adımlar ile atlama, küçültme, tamamlama, ? yardım paneli, yardım merkezi araması (deneme modu). Kullanım: node tests/e2e/rehber.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const go=async u=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(400)};
const rh=p.getByRole('dialog',{name:'Başlangıç rehberi'});
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
await t('Örnek verilerle incelemede rehber kendiliğinden açılmaz; ? yardım paneli sayfaya göre açılır',async()=>{if(await rh.count())throw new Error('açıldı');
  await p.getByRole('button',{name:'Bu sayfanın yardımı'}).click();await p.getByRole('heading',{name:'Yardım: Ana panel'}).waitFor();await p.keyboard.press('Escape');await p.waitForTimeout(300)});
await t('Ayarlar > Rehberi baştan başlat: 1. adım, Önceki kapalı',async()=>{await go('/ayarlar?bolum=hepsi');await p.getByRole('button',{name:'Rehberi baştan başlat'}).click();
  await rh.getByRole('heading',{name:'Ana sayfa'}).waitFor();if(!(await rh.getByRole('button',{name:'Önceki'}).isDisabled()))throw new Error('önceki açık')});
await t('Sonraki → Hayvanlarınızı ekleyin; Kısayol formu açar, rehber küçülür; kaydedince Yapıldı',async()=>{await rh.getByRole('button',{name:'Sonraki'}).click();await rh.getByRole('heading',{name:/Hayvanlarınızı ekleyin/}).waitFor();
  await rh.getByRole('button',{name:/Kısayol/}).click();await p.getByRole('button',{name:/Başlangıç rehberini aç/}).waitFor();
  await p.getByLabel('Küpe no').fill('TR340000007777');await p.getByRole('button',{name:'Kaydet'}).click();await rh.getByText('Yapıldı').waitFor()});
await t('Önceki ile geri dönülür, Sonraki ile ilerlenir',async()=>{await rh.getByRole('button',{name:'Önceki'}).click();await rh.getByRole('heading',{name:'Ana sayfa'}).waitFor();
  await rh.getByRole('button',{name:'Sonraki'}).click();await rh.getByRole('button',{name:'Sonraki'}).click();await rh.getByRole('heading',{name:/Süt yazma/}).waitFor()});
await t('Bana göster: halka nereye basılacağını gösterir, hedefe basınca sıradakine geçer, son adımda Kaydet işaretlenir',async()=>{await rh.getByRole('button',{name:'Önceki'}).click();await rh.getByRole('heading',{name:/Hayvanlarınızı ekleyin/}).waitFor();
  await rh.getByRole('button',{name:/Bana göster/}).click();const bl=p.locator('.isr-balon');await bl.waitFor();await p.locator('.isr-halka').waitFor();await p.waitForTimeout(700);
  if(await rh.count())throw new Error('rehber kutusu açık kaldı');if(S)await p.screenshot({path:S+'/isaret_1.png'});
  const r1=await p.locator('.isr-halka').boundingBox();const n=await p.locator('a.navbtn[href="/hayvanlar"]').boundingBox();if(Math.abs(r1.x-n.x)>12)throw new Error('halka yanlış yerde');
  await p.locator('a.navbtn[href="/hayvanlar"]').click();await bl.getByText(/Hayvan ekle/).first().waitFor();
  await p.getByRole('button',{name:'Hayvan ekle'}).first().click();await bl.getByText(/küpe/i).first().waitFor();if(S)await p.screenshot({path:S+'/isaret_2.png'});
  for(let i=0;i<20&&await bl.count()&&!(await bl.getByRole('button',{name:'Bitti'}).count());i++){await bl.getByRole('button',{name:/Sonraki|Atla/}).click();await p.waitForTimeout(250)}
  await p.waitForTimeout(900);if(S)await p.screenshot({path:S+'/isaret_3.png'});if(await bl.count())await bl.getByRole('button',{name:'Bitti'}).click();await rh.waitFor();await p.keyboard.press('Escape');await p.waitForTimeout(300)});
await t('Tüm adımlar: yapılan işaretli, istenen adıma atlanır',async()=>{await rh.getByRole('button',{name:'Tüm adımlar'}).click();
  await rh.getByRole('listitem').filter({hasText:'Hayvanlarınızı ekleyin'}).locator('svg.ok').waitFor();
  await rh.getByRole('button',{name:'Aşı ve ilaç'}).click();await rh.getByRole('heading',{name:/Aşı ve ilaç/}).waitFor()});
await t('Sayfa yenilenince kaldığı adımdan devam eder',async()=>{await p.reload();await p.waitForTimeout(800);await rh.getByRole('heading',{name:/Aşı ve ilaç/}).waitFor()});
await t('Son adım → Tamamlandı → Rehberi bitir; bir daha açılmaz',async()=>{await rh.getByRole('button',{name:'Tüm adımlar'}).click();await rh.getByRole('button',{name:'Tamamlandı'}).click();
  await rh.getByRole('heading',{name:'Tamamlandı!'}).waitFor();if(S)await p.screenshot({path:S+'/rehber_son.png'});await rh.getByRole('button',{name:'Rehberi bitir'}).click();await p.waitForTimeout(300);
  if(await rh.count())throw new Error('kapanmadı');await p.reload();await p.waitForTimeout(800);if(await rh.count())throw new Error('yeniden açıldı')});
await t('Kapat (×) sorar; küçült seçeneği rehberi saklar',async()=>{await go('/yardim');await p.getByRole('button',{name:'Baştan başlat'}).or(p.getByRole('button',{name:'Rehberi başlat'})).first().click();
  await rh.getByRole('button',{name:'Rehberi kapat'}).click();await p.getByRole('button',{name:'Hayır, küçült ve sonra devam edeyim'}).click();await p.getByRole('button',{name:/Başlangıç rehberini aç/}).click();
  await rh.getByRole('button',{name:'Rehberi kapat'}).click();await p.getByRole('button',{name:'Evet, kapat'}).click();await p.waitForTimeout(300);if(await rh.count())throw new Error('kapanmadı')});
await t('Yardım merkezi: arama ve sözlük',async()=>{await p.locator('#yq').fill('ilaçlı');await p.getByText('İlaçlı süt nasıl takip edilir?').waitFor();
  await p.getByText('Bekleme bitene kadar',{exact:false}).first().waitFor();await p.locator('.yd-sozluk dt',{hasText:'İlaçlı süt'}).waitFor();
  const w=await p.evaluate(()=>document.documentElement.scrollWidth);if(w>390)throw new Error('taşma '+w)});
await t('Diğer menüsünde Yardım ve rehber açılır',async()=>{await go('/diger');await p.getByText('Yardım ve rehber').click();await p.getByRole('heading',{name:'Yardım ve rehber'}).waitFor()});
await t('Bütün adımların bütün işaretleri ekranda bulunur ve basınca ilerler (telefon ve bilgisayar, Yayla ve Kehribar; kooperatif paneli)',async()=>{const eksik=[];
  await Promise.all([['Yayla',428],['Kehribar',428],['Yayla',1280],['Kooperatif',428]].map(async([tema,w])=>{try{const q=await b.newPage({viewport:{width:w,height:845}});q.setDefaultTimeout(6000);await q.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await q.route('**/api/ukon',r=>r.fulfill({status:503}));
    const git=async u=>{await q.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await q.waitForTimeout(300)};const r2=q.getByRole('dialog',{name:'Başlangıç rehberi'}),bl=q.locator('.isr-balon'),yer=tema+' '+w,koop=tema==='Kooperatif',kok=koop?'/kooperatif':'/';
    await q.goto('http://localhost:5199/giris');await q.getByText('Örnek verilerle incele').click();await q.waitForTimeout(800);if(tema==='Kehribar'){await git('/ayarlar?bolum=gorunum');await q.locator('.skins .skin',{hasText:tema}).click()}
    if(koop){await git('/kooperatif');await q.getByRole('button',{name:'Kooperatif paneli yardımı'}).click();await q.getByRole('button',{name:/ehberi/}).first().click()}else{await git('/yardim');await q.getByRole('button',{name:/Baştan başlat|Rehberi başlat/}).first().click()}await r2.getByRole('button',{name:'Tüm adımlar'}).click();const n=await r2.locator('.rh-liste li').count()-1;await r2.getByRole('button',{name:'Geri'}).click();
    for(let i=0;i<n;i++){await git(kok);if(!await r2.count())await q.getByRole('button',{name:/Başlangıç rehberini aç/}).click();await r2.getByRole('button',{name:'Tüm adımlar'}).click();await r2.locator('.rh-liste li button').nth(i).click();const ad=(await r2.locator('h2').innerText()).split('\n')[0];await r2.getByRole('button',{name:/Bana göster/}).click();
      for(let k=0;k<20&&await bl.count();k++){const no=await bl.getAttribute('aria-label');await q.waitForFunction(()=>document.querySelector('.isr-halka')||/görünmüyor/.test(document.querySelector('.isr-balon')?.textContent||'')||!document.querySelector('.isr-balon'),null,{timeout:6000}).catch(()=>{});await q.waitForTimeout(450);
        if(!await bl.count())break;if((await bl.getAttribute('aria-label'))!==no)continue;const m=await bl.innerText();if(m.includes('görünmüyor')){eksik.push(yer+' '+ad+': '+no);await bl.getByRole('button').last().click();continue}
        if(await q.locator('.isr-halka.bas').count()&&!/Kaydet|Üyeyi ekle/.test(m)){const h=await q.locator('.isr-halka').boundingBox();await q.mouse.click(h.x+h.width/2,h.y+(m.includes('ineğe')?120:h.height/2));await q.waitForTimeout(600);if(await bl.count()&&(await bl.getAttribute('aria-label'))===no){eksik.push(yer+' '+ad+' basınca geçmedi: '+no);await bl.getByRole('button').last().click()}}
        else await bl.getByRole('button').last().click()}
      await q.keyboard.press('Escape');await q.waitForTimeout(150);await q.keyboard.press('Escape')}
    await q.close()}catch(e){eksik.push(tema+' '+w+' durdu: '+e.message.slice(0,300))}}));if(eksik.length)throw new Error(eksik.join(' | '))});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
