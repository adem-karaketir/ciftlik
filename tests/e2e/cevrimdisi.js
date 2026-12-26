// İnternetsiz çalışma (Sürüm 4.09) sahte Supabase ile: üst çubukta Çevrimiçi/Çevrimdışı, süt kaydı telefonda bekler,
// internet yokken sayfa yenilenince telefondaki kopya açılır, internet gelince bekleyen kayıt gönderilir; çıkışta kopya silinir.
// Ayrı Vite gerekir: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299
// Kullanım: node tests/e2e/cevrimdisi.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const iso=(n)=>{const d=new Date();d.setDate(d.getDate()-n);const y=d.getFullYear(),m=String(d.getMonth()+1).padStart(2,'0'),g=String(d.getDate()).padStart(2,'0');return `${y}-${m}-${g}`};
const kur=async(kapaliBasla=false)=>{const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();p.setDefaultTimeout(12000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const d={kapali:kapaliBasla,sut:[],istek:0};
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');const m=r.request().method();
    if(d.kapali)return r.abort('internetdisconnected');d.istek++;
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Dere Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/farm_settings'){const x={farm_id:'f1',sut_takip:'tank'};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/milk_days'){if(m==='POST'){d.sut.push(r.request().postDataJSON());return js(null,201)}
      return js(d.sut.map((x)=>Array.isArray(x)?x[0]:x).map((x)=>({tarih:x.tarih,sabah_l:x.sabah_l,aksam_l:x.aksam_l,toplam_l:x.toplam_l,satisa_ayrilan_l:x.toplam_l,buzagi_l:0,harici_l:0,ilacli_l:0,dokulen_l:0,tek_giris:x.tek_giris,ilacli_ayri_onay:false,notlar:null,version:1})))}
    if(u.pathname==='/rest/v1/cow_milk_records'&&m==='GET')return r.fulfill({status:200,contentType:'application/json',headers:{'content-range':'*/0','access-control-allow-origin':'*','access-control-expose-headers':'content-range'},body:'[]'}); // gerçek sunucu gibi kesin sayı (5.1)
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1')},U);
  return {c,p,er,d}};
const ust=(p)=>p.locator('.topbar .bag-etiket');
const gec=async(p)=>{await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:3000}).catch(()=>{})};

let {c,p,er,d}=await kur();
await p.goto('http://localhost:5299/sut');await gec(p);
await t('İnternet varken üst çubukta "Çevrimiçi" yazar',async()=>{await ust(p).filter({hasText:/^Çevrimiçi$/}).waitFor();if(await p.locator('.cevrimdisi-serit').count())throw new Error('şerit var');
  if(S)await p.locator('.topbar').screenshot({path:S+'/cevrimdisi-ust-acik.png'})});
await t('İnternet gidince süt kaydı telefonda saklanır: ekranda görünür, "Çevrimdışı • 1 kayıt bekliyor" ve uyarı şeridi',async()=>{d.kapali=true;
  await p.getByRole('button',{name:'Süt ekle'}).first().click();const s=p.locator('.sheet.show');await s.getByRole('radio',{name:'Günlük toplam'}).click().catch(async()=>{await s.getByRole('button',{name:'Günlük toplam'}).click()});
  await s.getByLabel('Günün toplam sütü',{exact:true}).fill('47');await s.getByRole('button',{name:'Kaydet'}).click();
  await p.getByText(/İnternet yok: kayıt telefonda saklandı/).waitFor();await p.locator('.topbar .bag-etiket[aria-label="Çevrimdışı, 1 kayıt gönderilmeyi bekliyor"]').waitFor();await p.locator('.topbar .bag-say',{hasText:'1'}).waitFor();
  await p.locator('.cevrimdisi-serit').getByText(/Süt kayıtları telefonda saklanır/).waitFor();
  if(await p.locator('.sheet.show').count())throw new Error('form kapanmadı');if(d.sut.length)throw new Error('sunucuya gitti');
  if(S)await p.screenshot({path:S+'/cevrimdisi-kayit.png'})});
await t('İnternet yokken sayfa yenilenince telefondaki kopya açılır; bekleyen kayıt hâlâ görünür',async()=>{await p.reload();await gec(p);
  await p.locator('.topbar').getByText('Dere Çiftliği').waitFor();await p.locator('.cevrimdisi-serit').getByText(/Telefondaki son veriler gösteriliyor/).waitFor();
  await p.locator('.topbar .bag-etiket[aria-label="Çevrimdışı, 1 kayıt gönderilmeyi bekliyor"]').waitFor();await p.getByText(/47 L/).first().waitFor();
  if(S)await p.screenshot({path:S+'/cevrimdisi-kopya.png'})});
await t('İnternet gelince bekleyen kayıt kendiliğinden gönderilir (milk_days, 47 L), "Çevrimiçi" olur, şerit kalkar',async()=>{d.kapali=false;
  await p.getByText(/bekleyen süt kaydı gönderildi/).waitFor({timeout:40000});await ust(p).filter({hasText:/^Çevrimiçi$/}).waitFor();
  const x=d.sut.map((y)=>Array.isArray(y)?y[0]:y);if(x.length!==1||x[0].toplam_l!==47||x[0].tarih!==iso(0)||x[0].farm_id!=='f1')throw new Error(JSON.stringify(x));
  if(await p.locator('.cevrimdisi-serit').count())throw new Error('şerit kaldı');
  const L=await p.evaluate(()=>Object.keys(localStorage).filter((k)=>k.startsWith('agrovia_bekleyen_')));if(L.length)throw new Error('liste boşalmadı '+L)});
await t('Diğer kayıtlar (tank sayımı) internet yokken saklanmaz: açıkça "İnternet bağlantısı yok" der',async()=>{d.kapali=true;
  await p.getByRole('button',{name:'Tankı say / düzelt'}).click();const s=p.locator('.sheet.show');await s.getByLabel(/Tankta şu an kaç litre/).fill('40');await s.getByRole('button',{name:'Kaydet'}).click();
  await s.getByText(/İnternet bağlantısı yok gibi görünüyor/).waitFor();await s.getByRole('button',{name:'Kapat'}).click();await p.getByRole('button',{name:'Kapat, silinsin'}).click();
  if(await p.locator('.topbar .bag-say').count())throw new Error('bekleyen var')});
await t('Çıkış yapınca telefondaki veri kopyası silinir',async()=>{d.kapali=false;await p.evaluate(()=>window.dispatchEvent(new Event('online')));await ust(p).filter({hasText:/^Çevrimiçi$/}).waitFor({timeout:30000});
  await p.evaluate(()=>{history.pushState({},'','/ayarlar?bolum=hepsi');dispatchEvent(new PopStateEvent('popstate'))});await p.getByRole('button',{name:'Çıkış yap'}).click();await p.waitForTimeout(800);
  const n=await p.evaluate(()=>new Promise((coz)=>{const r=indexedDB.open('agrovia',1);r.onsuccess=()=>{const tx=r.result.transaction('kopya','readonly');const q=tx.objectStore('kopya').getAllKeys();q.onsuccess=()=>coz(q.result.filter((k)=>k[0]!=='#').length)};r.onerror=()=>coz(-1)}));
  if(n!==0)throw new Error('kopya sayısı '+n)});
if(er.length)console.log('HATA',er.join(' | '));await c.close();

({c,p,er,d}=await kur(true));
await t('Hiç yüklenmemiş telefonda internet yokken: açık mesaj; internet gelince kendiliğinden yüklenir',async()=>{await p.goto('http://localhost:5299/');
  await p.getByText(/daha önce yüklenmiş veri bulunamadı/).waitFor();await ust(p).count();d.kapali=false;await p.locator('.topbar').getByText('Dere Çiftliği').waitFor({timeout:40000})});
if(er.length)console.log('HATA',er.join(' | '));await c.close();
// Sürüm 5.5: kilit deposu açılamazsa kayıt gönderilmez, silinmez; açılınca hiçbir şeye basılmadan ve bağlantı değişmeden gönderilir
({c,p,er,d}=await kur());
await p.addInitScript(()=>{window.__bozuk=true;const o=IDBFactory.prototype.open;IDBFactory.prototype.open=function(ad,...x){if(ad==='agrovia_sahiplik'&&window.__bozuk)throw new DOMException('kapalı','UnknownError');return o.call(this,ad,...x)}});
await p.goto('http://localhost:5299/sut');await gec(p);
await t('[hata tekrarı] Kilit alınamazsa kayıt gönderilmez, nedeni söylenir; kilit düzelince kendiliğinden gönderilir',async()=>{await ust(p).filter({hasText:/^Çevrimiçi$/}).waitFor();d.kapali=true;
  await p.getByRole('button',{name:'Süt ekle'}).first().click();const s=p.locator('.sheet.show');await s.getByRole('radio',{name:'Günlük toplam'}).click().catch(async()=>{await s.getByRole('button',{name:'Günlük toplam'}).click()});
  await s.getByLabel('Günün toplam sütü',{exact:true}).fill('39');await s.getByRole('button',{name:'Kaydet'}).click();await p.getByText(/İnternet yok: kayıt telefonda saklandı/).waitFor();
  d.kapali=false;await p.getByText(/kilidi vermedi/).waitFor({timeout:40000});await ust(p).filter({hasText:/^Çevrimiçi/}).waitFor();if(d.sut.length)throw new Error('kilitsiz gönderildi');
  await p.getByText(/kilidi vermiyor/).waitFor();await p.getByRole('button',{name:'Yine de gönder'}).waitFor();if(S)await p.screenshot({path:S+'/cevrimdisi-kilitsiz.png'});
  await p.evaluate(()=>{window.__bozuk=false});await p.getByText(/bekleyen süt kaydı gönderildi/).waitFor({timeout:50000});if(d.sut.length!==1)throw new Error('istek '+d.sut.length);if(er.length)throw new Error(er[0])});
await c.close();
({c,p,er,d}=await kur());
await p.addInitScript(()=>{const o=IDBFactory.prototype.open;IDBFactory.prototype.open=function(ad,...x){if(ad==='agrovia_sahiplik')throw new DOMException('kapalı','UnknownError');return o.call(this,ad,...x)}});
await p.goto('http://localhost:5299/sut');await gec(p);
await t('Kilit deposu hiç açılmıyorsa: "Yine de gönder" önce başka pencereyi sorar, Vazgeç göndermez, onaylanınca kayıt bir kez gider ve uyarı kalkar',async()=>{await ust(p).filter({hasText:/^Çevrimiçi$/}).waitFor();d.kapali=true;
  await p.getByRole('button',{name:'Süt ekle'}).first().click();const s=p.locator('.sheet.show');await s.getByRole('radio',{name:'Günlük toplam'}).click().catch(async()=>{await s.getByRole('button',{name:'Günlük toplam'}).click()});
  await s.getByLabel('Günün toplam sütü',{exact:true}).fill('39');await s.getByRole('button',{name:'Kaydet'}).click();await p.getByText(/İnternet yok: kayıt telefonda saklandı/).waitFor();d.kapali=false;
  const g=p.getByRole('button',{name:'Yine de gönder'});await g.waitFor({timeout:40000});await g.click();await p.getByText(/başka bir pencerede ya da sekmede açık mı/).waitFor();await p.getByRole('button',{name:'Vazgeç'}).last().click();await p.waitForTimeout(500);if(d.sut.length)throw new Error('vazgeçince gönderildi');
  await g.click();await p.getByRole('button',{name:'Başka pencere yok, gönder'}).click();await p.getByText(/bekleyen süt kaydı gönderildi/).waitFor();await g.waitFor({state:'detached'});if(d.sut.length!==1)throw new Error('istek '+d.sut.length);if(er.length)throw new Error(er[0])});
await c.close();
await b.close();console.log(`\n${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})();
