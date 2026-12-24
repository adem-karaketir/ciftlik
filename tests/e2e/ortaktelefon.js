// Ortak telefon ve uzun geçmiş (Sürüm 4.94), sahte Supabase ile: internetsiz çıkış, yarım kalan çıkış, süresi geçen kopya,
// işletmeden çıkarılan personel, çıkışta yolda olan yükleme, bekleyen kayıtla çıkış uyarısı, sunucu arızası, 5.000'den çok cari hareket; yarım çıkış ve doğrulanmamış e-posta bağlantısı (5.2).
// Ayrı Vite gerekir: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299
// Kullanım: node tests/e2e/ortaktelefon.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{let k;try{k=await kur();await fn(k);if(k.er.length)throw new Error('sayfa hatası: '+k.er.join(' | '));ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}finally{await k?.c.close()}};
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const gunIso=(n)=>new Date(Date.UTC(2010,0,1)+n*86400000).toISOString().slice(0,10);
const kur=async()=>{const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();p.setDefaultTimeout(12000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const d={kapali:false,uye:true,kullanici:200,beklet:null,cari:[],kisi:null};
  await c.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');const m=r.request().method();
    if(d.kapali)return r.abort('internetdisconnected');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)}).catch(()=>{});
    if(u.pathname.startsWith('/auth/v1/user'))return d.kullanici===200?js(d.kisi||U):js(d.kullanici===403?{code:403,error_code:'user_not_found',msg:'User from sub claim in JWT does not exist'}:{code:d.kullanici,msg:'x'},d.kullanici);
    if(u.pathname.startsWith('/auth/v1/logout'))return r.fulfill({status:204,body:''}).catch(()=>{});
    if(u.pathname==='/rest/v1/farm_members'){const x=d.uye?{farm_id:'f1',rol:'sahip',farms:{ad:'Dere Çiftliği',kurulum_tamam:true}}:null;return js(tek?x:x?[x]:[])}
    if(u.pathname==='/rest/v1/farm_settings'){if(d.beklet)await d.beklet;const x={farm_id:'f1',sut_takip:'tank'};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/coop_ledger'&&m==='GET'){const q=u.searchParams,o=Number(q.get('offset')||0),n=Math.min(Number(q.get('limit')||1000),1000);
      const L=(q.get('order')||'').startsWith('tarih.desc')?[...d.cari].reverse():d.cari;return js(L.slice(o,o+n))}
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{if(location.protocol==='about:')return;if(localStorage.getItem('deneme_hazir'))return;localStorage.setItem('deneme_hazir','1');localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1')},U);
  return {c,p,er,d}};
const ac=async(p,yol='/sut')=>{await p.goto('http://localhost:5299'+yol);await p.locator('.topbar').getByText('Dere Çiftliği').waitFor();await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:2500}).catch(()=>{})};
const kopya=(p,gun)=>p.evaluate((gun)=>new Promise((coz)=>{const r=indexedDB.open('agrovia',1);r.onerror=()=>coz(-1);r.onsuccess=()=>{const tx=r.result.transaction('kopya','readwrite'),s=tx.objectStore('kopya');const q=s.getAllKeys();
  if(gun!=null){const g=s.openCursor();g.onsuccess=()=>{const c=g.result;if(c){if(c.key[0]!=='#')c.update({...c.value,zaman:Date.now()-gun*86400000});c.continue()}}}tx.oncomplete=()=>{r.result.close();coz(q.result.filter((k)=>k[0]!=='#').length)}}}),gun);
const kopyaOlsun=async(p,n)=>{for(let i=0;i<40;i++){if(await kopya(p)===n)return;await p.waitForTimeout(150)}throw new Error('kopya sayısı '+await kopya(p)+', beklenen '+n)};
const git=(p,yol)=>p.evaluate((y)=>{history.pushState({},'',y);dispatchEvent(new PopStateEvent('popstate'))},yol);
const cik=async(p)=>{await git(p,'/ayarlar?bolum=hepsi');await p.getByRole('button',{name:'Çıkış yap'}).click()};
const oturum=(p)=>p.evaluate(()=>!!localStorage.getItem('sb-sahte-auth-token'));
const girisEkrani=(p)=>p.waitForURL(/\/giris/);

await t('[hata tekrarı] İnternetsiz çıkış: oturum telefondan silinir, sayfa yenilenince önceki kişi geri gelmez',async({p,d})=>{await ac(p);d.kapali=true;await cik(p);await girisEkrani(p);
  for(let i=0;i<40&&await oturum(p);i++)await p.waitForTimeout(200);if(await oturum(p))throw new Error('oturum telefonda kaldı');d.kapali=false;await p.goto('http://localhost:5299/sut');await girisEkrani(p)});
await t('Çıkış yarım kalıp uygulama kapanırsa bir sonraki açılışta tamamlanır',async({p})=>{await ac(p);await p.evaluate(()=>localStorage.setItem('agrovia_cikis','1'));await p.reload();await girisEkrani(p);
  if(await oturum(p))throw new Error('oturum kaldı');if(await p.evaluate(()=>localStorage.getItem('agrovia_cikis')))throw new Error('işaret kaldı')});
await t('[hata tekrarı] 30 günden eski kopya internetsiz açılmaz ve silinir; 29 günlük kopya açılır',async({p,d})=>{await ac(p);await kopyaOlsun(p,1);await kopya(p,29);d.kapali=true;await p.reload();await p.locator('.topbar').getByText('Dere Çiftliği').waitFor();
  await kopya(p,31);await p.reload();await p.getByText(/30 günden eski/).waitFor();if(S)await p.screenshot({path:S+'/ortak-eski-kopya.png'});await kopyaOlsun(p,0);d.kapali=false;await p.locator('.topbar').getByText('Dere Çiftliği').waitFor({timeout:40000})});
await t('[hata tekrarı] İşletmeden çıkarılan kişinin telefonundaki kopya silinir; internet kesilince eski veriler açılmaz',async({p,d})=>{await ac(p);await kopyaOlsun(p,1);d.uye=false;await p.reload();await p.getByRole('button',{name:'Çıkış yap'}).waitFor();await kopyaOlsun(p,0);
  d.kapali=true;await p.reload();await p.getByText(/daha önce yüklenmiş veri bulunamadı/).waitFor()});
await t('[hata tekrarı] Çıkış anında yolda olan yükleme kopyayı geri yazmaz',async({p,d})=>{await ac(p);await kopyaOlsun(p,1);await git(p,'/ayarlar?bolum=hepsi');const dugme=p.getByRole('button',{name:'Çıkış yap'});await dugme.waitFor();
  let birak;d.beklet=new Promise((c)=>{birak=c});const istek=p.waitForRequest(/farm_settings/);await p.evaluate(()=>{const s=Date.now;Date.now=()=>s()+600000;window.dispatchEvent(new Event('focus'))});await istek;
  await dugme.click();await girisEkrani(p);await kopyaOlsun(p,0);birak();await p.waitForTimeout(1500);if(await kopya(p)!==0)throw new Error('kopya geri yazıldı')});
await t('Başka sekmede çıkış yapılırken bu sekmede yolda olan yükleme kopyayı geri yazmaz (Sürüm 4.98)',async({c,p,d})=>{await ac(p);await kopyaOlsun(p,1);const p2=await c.newPage();p2.setDefaultTimeout(12000);
  await p2.addInitScript(()=>{window.BroadcastChannel=undefined;window.addEventListener('storage',(e)=>e.stopImmediatePropagation(),true)});
  await ac(p2);let birak;d.beklet=new Promise((k)=>{birak=k});const istek=p2.waitForRequest(/farm_settings/);
  await p2.evaluate(()=>{const s=Date.now;Date.now=()=>s()+600000;window.dispatchEvent(new Event('focus'))});await istek;await cik(p);await girisEkrani(p);await kopyaOlsun(p,0);birak();await p.waitForTimeout(1500);
  if(await kopya(p)!==0)throw new Error('kopya geri yazıldı')});
await t('[hata tekrarı] Gönderilmemiş süt kaydı varken çıkışta uyarı çıkar; vazgeçilir; çıkılırsa kayıt telefonda durur',async({p,d})=>{await ac(p);d.kapali=true;
  await p.getByRole('button',{name:'Süt ekle'}).first().click();const s=p.locator('.sheet.show');await s.getByRole('radio',{name:'Günlük toplam'}).click().catch(async()=>{await s.getByRole('button',{name:'Günlük toplam'}).click()});
  await s.getByLabel('Günün toplam sütü',{exact:true}).fill('47');await s.getByRole('button',{name:'Kaydet'}).click();await p.getByText(/kayıt telefonda saklandı/).waitFor();
  await cik(p);const u=p.locator('.sheet.show');await u.getByText(/1 süt kaydınız henüz gönderilmedi/).waitFor();if(S)await p.screenshot({path:S+'/ortak-cikis-uyari.png'});await u.getByRole('button',{name:'Vazgeç'}).click();if(/giris/.test(p.url()))throw new Error('çıktı');
  await p.getByRole('button',{name:'Çıkış yap'}).click();await p.locator('.sheet.show').getByRole('button',{name:'Yine de çık'}).click();await girisEkrani(p);
  const n=await p.evaluate(()=>Object.keys(localStorage).filter((k)=>/^agrovia_bekleyen_.*#/.test(k)).length);if(n!==1)throw new Error('bekleyen '+n);
  if(await p.evaluate(()=>JSON.parse(localStorage.getItem('agrovia_farmName')||'""')))throw new Error('işletme adı kaldı')});
await t('[hata tekrarı] Sunucu yoğunluğu (429) "erişim yok" sayılmaz ve kopya silinmez (500 hatasında kopya açılır); kapatılan hesapta (403) kopya silinir',async({p,d})=>{await ac(p);await kopyaOlsun(p,1);d.kullanici=500;await p.reload();await p.locator('.topbar').getByText('Dere Çiftliği').waitFor();await kopyaOlsun(p,1);d.kullanici=429;await p.reload();await p.getByText(/Sunucudan cevap alınamadı/).waitFor();await kopyaOlsun(p,1);
  d.kullanici=403;await p.reload();await p.getByText('Erişim yok').waitFor();await kopyaOlsun(p,0)});
await t('[hata tekrarı] 5.001. cari hareket: bakiye ve en yeni hareketler eksiksiz',async({p,d})=>{
  d.cari=Array.from({length:5001},(_,i)=>({id:'h'+String(i).padStart(6,'0'),farm_id:'f1',tarih:gunIso(i),created_at:gunIso(i)+'T08:00:00Z',tur:'sut',aciklama:'Süt '+(i+1),tutar:i===5000?700000:100,kaynak_tablo:null,ters_kayit_id:null,is_demo:false}));
  await ac(p);await kopyaOlsun(p,1);const k=await p.evaluate(()=>new Promise((coz)=>{const r=indexedDB.open('agrovia',1);r.onsuccess=()=>{const q=r.result.transaction('kopya').objectStore('kopya').getAll();q.onsuccess=()=>{const K=q.result.find((x)=>x.veri),L=K.veri.koop;coz({n:L.length,ilk:L[0].ac,son:L[L.length-1].ac,top:L.reduce((a,h)=>a+h.tutar,0),tavan:K.veri.tavan})}}}));
  if(k.n!==5001||k.ilk!=='Süt 1'||k.son!=='Süt 5001'||k.top!==1200000||(k.tavan||[]).length)throw new Error(JSON.stringify(k));
  await git(p,'/finans');await p.getByText(/1\.200\.000/).first().waitFor()});
// ---------- Sürüm 5.10: geç gelen cevap, düğmesiz hesap değişimi ----------
const donus=(p)=>p.evaluate(()=>{const s=Date.now;Date.now=()=>s()+600000;window.dispatchEvent(new Event('focus'))});
await t('[hata tekrarı] Geç gelen eski cevap yeni kaydı ekrandan ve telefondaki kopyadan silmez',async({p,d})=>{await ac(p,'/finans');await kopyaOlsun(p,1);
  let birak;d.beklet=new Promise((k)=>{birak=k});const cari=p.waitForResponse(/coop_ledger/),istek=p.waitForRequest(/farm_settings/);await donus(p);await cari;await istek;
  d.beklet=null;const bugun=new Date().toISOString().slice(0,10);d.cari=[{id:'c1',tarih:bugun,tur:'tahsilat',aciklama:'Yeni kayıt',tutar:-7654,created_at:bugun+'T08:00:00Z'}];await donus(p);
  const say=()=>p.evaluate(()=>new Promise((c)=>{const r=indexedDB.open('agrovia',1);r.onsuccess=()=>{const q=r.result.transaction('kopya').objectStore('kopya').getAll();q.onsuccess=()=>{r.result.close();c(q.result.filter((x)=>x&&x.veri).map((x)=>x.veri.koop.length).join())}}}));
  for(let i=0;i<60&&await say()!=='1';i++)await p.waitForTimeout(150);await p.getByText(/7\.654/).first().waitFor();birak();await p.waitForTimeout(1500);
  if(await say()!=='1')throw new Error('kopya eskidi: '+await say());if(!await p.getByText(/7\.654/).count())throw new Error('yeni kayıt ekrandan gitti')});
await t('[hata tekrarı] Çıkış düğmesine basılmadan başka hesap açıldıysa önceki işletmenin adı görünmez',async({p,d})=>{await ac(p);d.kisi={...U,id:'00000000-0000-4000-8000-0000000000b2',email:'yeni@ornek.test'};
  await p.evaluate((k)=>{const o=JSON.parse(localStorage.getItem('sb-sahte-auth-token'));localStorage.setItem('sb-sahte-auth-token',JSON.stringify({...o,user:k}))},d.kisi);
  let birak;d.beklet=new Promise((k)=>{birak=k});const istek=p.waitForRequest(/farm_settings/);await p.reload();await istek;await p.waitForTimeout(500);
  const m=await p.locator('body').innerText()+await p.title();birak();if(m.includes('Dere Çiftliği'))throw new Error('önceki işletme adı göründü');await p.locator('.topbar').getByText('Dere Çiftliği').waitFor()});
await t('[hata tekrarı] PDF hazırlanırken çıkış yapılırsa önceki kişinin raporu inmez',async({p})=>{await ac(p,'/rapor');let birak;const kapi=new Promise((k)=>{birak=k});let geldi;const istendi=new Promise((k)=>{geldi=k});
  await p.route(/pdfRapor/,async(r)=>{geldi();await kapi;await r.continue()});let indi=0;p.on('download',()=>{indi++});
  await p.locator('.card').filter({hasText:'Tam rapor'}).getByRole('button',{name:/PDF/}).click();await istendi;await cik(p);await girisEkrani(p);birak();await p.waitForTimeout(6000);if(indi)throw new Error('rapor indi')});
// ---------- Sürüm 5.2: yarım kalan çıkış + adreste e-posta bağlantısı. Eski kişinin oturumu hiçbir adresle geri gelmez ----------
const yarimBirak=async(p)=>{await ac(p);await p.evaluate(()=>localStorage.setItem('agrovia_cikis','1'))};
const eskiYok=async(p)=>{const m=await p.locator('body').innerText();if(m.includes('sahip@ornek.test')||m.includes('Dere Çiftliği'))throw new Error('eski hesap ekranda: '+m.slice(0,120));if(await p.locator('#s1').count())throw new Error('şifre alanı açık');if(await oturum(p))throw new Error('eski oturum telefonda')};
const JWT=(sub)=>['{"alg":"none"}',JSON.stringify({sub,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated'}),'x'].map((x)=>Buffer.from(x).toString('base64url')).join('.');
for(const [ad,yol] of [['#type=recovery','/sifre-belirle#type=recovery'],['?type=recovery','/sifre-belirle?type=recovery'],['kök adreste #type=recovery','/#type=recovery'],['#type=invite','/sifre-belirle#type=invite'],['süresi dolmuş bağlantı','/sifre-belirle#error=access_denied&error_code=otp_expired&type=recovery'],['uydurma anahtar','/sifre-belirle#access_token=uydurma&refresh_token=u&expires_in=3600&token_type=bearer&type=recovery']])
  await t(`[hata tekrarı] Yarım çıkış + doğrulanmamış bağlantı (${ad}): eski hesap ve şifre alanı açılmaz, oturum silinir`,async({p,d})=>{await yarimBirak(p);if(/uydurma/.test(yol))d.kullanici=403;await p.goto('about:blank');await p.goto('http://localhost:5299'+yol);
    await p.waitForTimeout(1500);await eskiYok(p);if(S&&ad==='#type=recovery')await p.screenshot({path:S+'/ortak-dogrulanmamis-baglanti.png'});await p.goto('http://localhost:5299/sut');await girisEkrani(p);await eskiYok(p)});
await t('[hata tekrarı] Çıkış yapılmamış, başka hesap açıkken doğrulanmamış bağlantı: o hesap için şifre alanı açılmaz; hesap kapanmaz',async({p})=>{await ac(p);await p.goto('about:blank');await p.goto('http://localhost:5299/sifre-belirle#type=recovery');
  await p.getByText(/Bağlantı doğrulanamadı/).waitFor();if(await p.locator('#s1').count())throw new Error('şifre alanı açık');if(!await oturum(p))throw new Error('oturum kapandı');await ac(p)});
await t('Yarım çıkış + geçerli bağlantı: yeni kişinin şifre alanı açılır, eski kişi görünmez',async({p,d})=>{await yarimBirak(p);d.kisi={...U,id:'00000000-0000-4000-8000-0000000000b2',email:'yeni@ornek.test'};
  await p.goto('about:blank');await p.goto(`http://localhost:5299/sifre-belirle#access_token=${JWT(d.kisi.id)}&refresh_token=yeni&expires_in=3600&token_type=bearer&type=recovery`);await p.locator('#s1').waitFor();
  const m=await p.locator('body').innerText();if(!m.includes('yeni@ornek.test')||m.includes('sahip@ornek.test'))throw new Error(m.slice(0,150))});
await b.close();console.log(`\n${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})();
