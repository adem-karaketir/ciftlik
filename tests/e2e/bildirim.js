// Sürüm 4.37: telefona bildirim. Üretim derlemesinde (vite preview :5399; service worker yalnız üretimde) push olayı gelince
// bildirim gösterilir mi (Sürüm 4.68: anlık bildirimin ayrı etiketi); Ayarlar'da "Telefona bildirim" kartı; deneme modunda açılmaz.
// Hazırlık: npx vite build --outDir /tmp/claude-0/dist_csp && npx vite preview --outDir /tmp/claude-0/dist_csp --port 5399 --strictPort
// Kullanım: node tests/e2e/bildirim.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];const U='http://localhost:5399';
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const c=await b.newContext({viewport:{width:390,height:844}});await c.grantPermissions(['notifications'],{origin:U});
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
await c.addInitScript(()=>{try{localStorage.setItem('agrovia_rehber_goruldu','1')}catch{}});
await c.route(/open-meteo|project-osrm|tile\.openstreetmap/,r=>r.fulfill({status:503,body:''}));
const p=await c.newPage();p.setDefaultTimeout(15000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto(U+'/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
await t('Service worker kurulur',async()=>{await p.waitForFunction(()=>navigator.serviceWorker.controller||navigator.serviceWorker.getRegistration().then(r=>!!r&&!!r.active),null,{timeout:20000});
  await p.evaluate(()=>navigator.serviceWorker.ready)});
await t('Push gelince bildirim gösterilir (başlık, metin, hedef); bozuk veride varsayılan yazı',async()=>{
  // Başsız tarayıcı bildirim izni vermediği için gösterme işlevi yakalanır; push olayı service worker'da elle tetiklenir
  const sw=c.serviceWorkers()[0]||await c.waitForEvent('serviceworker');
  const L=JSON.parse(await sw.evaluate(async()=>{const got=[];self.registration.showNotification=(t,o)=>{got.push({t,b:o.body,h:o.data.hedef,g:o.tag});return Promise.resolve()};
    self.dispatchEvent(new PushEvent('push',{data:JSON.stringify({baslik:'Bugün 2 hatırlatma',metin:'Doğuma hazırlık: TR34 0001 • Aşı: Şap',hedef:'/hayvanlar/5'})}));
    self.dispatchEvent(new PushEvent('push',{data:'bozuk'}));
    self.dispatchEvent(new PushEvent('push',{data:JSON.stringify({baslik:'X',metin:'Y',hedef:'https://kotu.site'})}));
    self.dispatchEvent(new PushEvent('push',{data:JSON.stringify({baslik:'Sütünüz reddedildi',metin:'Z',hedef:'/sut',etiket:'agrovia-anlik-1a2b'})}));
    self.dispatchEvent(new PushEvent('push',{data:JSON.stringify({baslik:'K',metin:'Z',hedef:'/sut',etiket:'baska <b>'})}));
    self.dispatchEvent(new PushEvent('push',{data:JSON.stringify({baslik:'P',metin:'Z',hedef:'//kotu.site/x'})}));
    self.dispatchEvent(new PushEvent('push',{data:JSON.stringify({baslik:'R',metin:'Z',hedef:'/\\kotu.site'})}));
    await new Promise(r=>setTimeout(r,200));return JSON.stringify(got)}));
  if(L.length!==7)throw new Error('sayı '+L.length);
  // Sürüm 4.68: anlık bildirim kendi etiketiyle gelir (sabah hatırlatmasının yerine geçmez); geçersiz etiket kullanılmaz
  if(L[0].g!=='agrovia-hatirlatma'||L[3].g!=='agrovia-anlik-1a2b'||L[3].h!=='/sut'||L[4].g!=='agrovia-hatirlatma')throw new Error('etiket '+JSON.stringify(L.map(x=>x.g)));
  if(L[0].t!=='Bugün 2 hatırlatma'||!/Şap/.test(L[0].b)||L[0].h!=='/hayvanlar/5')throw new Error(JSON.stringify(L[0]));
  if(L[1].t!=='Agrovia'||L[1].h!=='/gorevler')throw new Error('bozuk veri '+JSON.stringify(L[1]));
  if(L[2].h!=='/gorevler')throw new Error('dış adrese gitmemeli '+L[2].h);
  // Sürüm 4.69: "//site" ve "/\\site" de dış adrestir
  if(L[5].h!=='/gorevler'||L[6].h!=='/gorevler')throw new Error('dış adres '+L[5].h+' '+L[6].h)});
await t('Ayarlar: Telefona bildirim kartı; deneme modunda açılmaz, açıklama yazar',async()=>{await p.goto(U+'/ayarlar?bolum=hepsi');const k=p.locator('.card',{has:p.getByRole('heading',{name:'Telefona bildirim'})});
  await k.waitFor();await k.getByText('Deneme modunda bildirim gönderilmez').waitFor();await k.getByRole('switch',{name:'Her sabah hatırlatmaları gönder'}).click();
  await k.getByText(/yalnız gerçek hesapta/).waitFor();await k.screenshot({path:S+'/bildirim-kart.png'})});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
