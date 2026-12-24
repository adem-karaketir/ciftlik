// Örnek modu (Sürüm 3.93): gerçek sitede "Örnek verilerle incele" sekmeyi sunucuya bağlanmadan örnek verilerle açar.
// Sahte Supabase (port 5299; VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299) ve deneme modu (port 5199).
// Kullanım: node tests/e2e/ornekmodu.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const U={id:'00000000-0000-4000-8000-0000000000s1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const TOKEN=JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U});
/** Sahte sunucu: her isteği sayar; oturum varsa "Test Çiftliği" döner */
const sayfa=async({farmName}={})=>{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(8000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const istek=[];
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());istek.push(u.pathname);const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk'); // 4.02: düzen seçilmiş
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((f)=>{localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali');if(f)localStorage.setItem('agrovia_farmName',JSON.stringify(f))},farmName||null);
  return {p,er,istek}};
const bayrak=(p)=>p.evaluate(()=>sessionStorage.getItem('agrovia_ornek'));
const serit=(p)=>p.locator('.ornek-serit');

// 1) Gerçek sitenin giriş ekranı
let s=await sayfa({farmName:'Gerçek Çiftliğim'});
await t('Giriş: örnek düğmeleri gerçek sitede de var; "sunucu henüz bağlanmadı" notu yok',async()=>{await s.p.goto('http://localhost:5299/giris');
  await s.p.getByRole('button',{name:'Örnek verilerle incele'}).waitFor();await s.p.getByRole('button',{name:'Kooperatif panelini incele (örnek)'}).waitFor();
  if(await s.p.getByText('sunucu henüz bağlanmadı').count())throw new Error('deneme notu görünüyor');
  if(S)await s.p.screenshot({path:S+'/ornek-giris.png'})});
let once=0;
await t('Örnek verilerle incele: örnek çiftlik açılır, şerit ve "Örnek modu" etiketi görünür, sunucuya hiç istek gitmez',async()=>{once=s.istek.length;
  await s.p.getByRole('button',{name:'Örnek verilerle incele'}).click();await s.p.waitForURL('http://localhost:5299/');
  await serit(s.p).getByText('Örnek modu:').waitFor();await s.p.locator('.demo-tag',{hasText:'Örnek modu'}).waitFor();
  if(await bayrak(s.p)!=='1')throw new Error('işaret yok');
  const ad=await s.p.locator('.farm-name').innerText();if(ad!=='Yeşilova Çiftliği')throw new Error('işletme adı: '+ad);
  await s.p.locator('.bottomnav').getByText('Süt').click();await s.p.waitForURL('**/sut');await serit(s.p).waitFor();
  await s.p.locator('.bottomnav').getByText('Hayvanlar').click();await s.p.waitForURL('**/hayvanlar');await serit(s.p).waitFor();
  if(S){await s.p.goto('http://localhost:5299/');await serit(s.p).waitFor();await s.p.screenshot({path:S+'/ornek-panel.png'})}
  if(s.istek.length!==once)throw new Error('sunucuya istek gitti: '+s.istek.slice(once).join(','))});
await t('Örnek modunda işletme adı değiştirilse de cihazdaki gerçek ad bozulmaz',async()=>{await s.p.goto('http://localhost:5299/ayarlar?bolum=hepsi');await serit(s.p).waitFor();
  await s.p.getByRole('button',{name:'Düzenle'}).first().click();const d=s.p.getByRole('dialog');await d.getByLabel('İşletme adı').fill('Yeni Örnek Adı');
  await d.getByRole('button',{name:'Kaydet'}).click();await s.p.locator('.farm-name',{hasText:'Yeni Örnek Adı'}).waitFor();
  const v=await s.p.evaluate(()=>localStorage.getItem('agrovia_farmName'));if(v!==JSON.stringify('Gerçek Çiftliğim'))throw new Error('cihazdaki ad: '+v);
  if(s.istek.length!==once)throw new Error('sunucuya istek gitti: '+s.istek.slice(once).join(','))});
await t('Başka sekmede açılan gerçek oturuma dokunulmaz; "Örnekten çık" ile o oturum aynen geri gelir',async()=>{
  await s.p.evaluate((x)=>localStorage.setItem('sb-sahte-auth-token',x),TOKEN);
  await s.p.locator('.bottomnav').getByText('Süt').click();await s.p.waitForURL('**/sut');
  if(s.istek.length!==once)throw new Error('örnek modunda istek: '+s.istek.slice(once).join(','));
  if(await s.p.evaluate(()=>localStorage.getItem('sb-sahte-auth-token'))!==TOKEN)throw new Error('oturum değişti');
  await serit(s.p).getByRole('button',{name:'Örnekten çık'}).click();
  await s.p.locator('.farm-name',{hasText:'Test Çiftliği'}).waitFor();
  if(await serit(s.p).count())throw new Error('şerit duruyor');if(await bayrak(s.p)!==null)throw new Error('işaret silinmedi');
  if(s.istek.length===once)throw new Error('gerçek moda geçmedi')});
if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close();

// 2) Çıkış, kooperatif örneği, kayıt bağlantısı, yönetim girişi, e-posta bağlantısı
s=await sayfa();
await t('Sürüm 4.48: örnek moddayken adres çubuğuna /giris yazılınca örnekten çıkılır, gerçek giriş ekranı açılır (panele dönülmez)',async()=>{await s.p.goto('http://localhost:5299/giris');
  await s.p.getByRole('button',{name:'Örnek verilerle incele'}).click();await serit(s.p).waitFor();
  await s.p.goto('http://localhost:5299/giris');await s.p.waitForURL('**/giris');await s.p.getByRole('button',{name:'Giriş yap'}).waitFor();
  if(await bayrak(s.p)!==null)throw new Error('örnek işareti duruyor');if(await serit(s.p).count())throw new Error('şerit duruyor')});
await t('Örnekten çık: giriş ekranı gerçek modda açılır, işaret silinir',async()=>{await s.p.goto('http://localhost:5299/giris');
  await s.p.getByRole('button',{name:'Örnek verilerle incele'}).click();await serit(s.p).waitFor();
  await serit(s.p).getByRole('button',{name:'Örnekten çık'}).click();await s.p.waitForURL('**/giris');
  await s.p.getByRole('button',{name:'Örnek verilerle incele'}).waitFor();
  if(await serit(s.p).count())throw new Error('şerit duruyor');if(await bayrak(s.p)!==null)throw new Error('işaret silinmedi')});
await t('Kooperatif panelini incele: örnek kooperatif, "Örnek modu" ve şerit; "Çıkış yap" örnekten çıkarır',async()=>{once=s.istek.length;
  await s.p.getByRole('button',{name:'Kooperatif panelini incele (örnek)'}).click();await s.p.waitForURL('**/kooperatif');
  await s.p.getByText('Yeşilova Tarımsal Kalkınma Kooperatifi').waitFor();await s.p.locator('.koop-ad small',{hasText:'Örnek modu'}).waitFor();await serit(s.p).waitFor();
  if(S)await s.p.screenshot({path:S+'/ornek-koop.png'});
  if(s.istek.length!==once)throw new Error('sunucuya istek gitti: '+s.istek.slice(once).join(','));
  await s.p.getByRole('button',{name:'Hesabım'}).click();await s.p.getByRole('button',{name:'Çıkış yap'}).click();await s.p.waitForURL('**/giris');await s.p.getByRole('button',{name:'Örnek verilerle incele'}).waitFor();
  if(await bayrak(s.p)!==null)throw new Error('işaret silinmedi')});
await t('Örnek modunda kayıt sayfası açılırsa örnekten çıkılır ve kayıt gerçek modda açılır',async()=>{
  await s.p.getByRole('button',{name:'Örnek verilerle incele'}).click();await serit(s.p).waitFor();
  await s.p.goto('http://localhost:5299/kayit');await s.p.waitForURL('**/kayit');
  await s.p.getByRole('heading',{name:'Hesap oluştur'}).waitFor();if(await s.p.getByText('Deneme modu:').count())throw new Error('deneme notu');
  if(await bayrak(s.p)!==null)throw new Error('işaret silinmedi')});
await t('Örnek modunda yönetim girişi adresi açılırsa örnekten çıkılır ve gerçek yönetim girişi gelir',async()=>{await s.p.goto('http://localhost:5299/giris');
  await s.p.getByRole('button',{name:'Örnek verilerle incele'}).click();await serit(s.p).waitFor();
  await s.p.goto('http://localhost:5299/yonetim/giris');await s.p.getByRole('heading',{name:'Yönetim girişi'}).waitFor();
  if(await bayrak(s.p)!==null)throw new Error('işaret silinmedi')});
await t('E-postadaki şifre yenileme bağlantısı örnek modunda açılsa da gerçek modda açılır',async()=>{await s.p.goto('http://localhost:5299/giris');
  await s.p.getByRole('button',{name:'Örnek verilerle incele'}).click();await serit(s.p).waitFor();
  await s.p.goto('http://localhost:5299/sifre-belirle#access_token=x.y.z&refresh_token=r&expires_in=3600&token_type=bearer&type=recovery');
  await s.p.getByRole('heading',{name:'Yeni şifre belirleyin'}).waitFor();if(await bayrak(s.p)!==null)throw new Error('işaret silinmedi');if(await serit(s.p).count())throw new Error('şerit')});
if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close();

// 3) Sunucusuz deneme sürümü eskisi gibi
const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(8000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
await p.addInitScript(()=>localStorage.setItem('agrovia_rehber_goruldu','1'));
await t('Deneme sürümü (sunucusuz): not görünür, düğme sayfayı yenilemeden açar, şerit yok, etiket "Deneme modu"',async()=>{await p.goto('http://localhost:5199/giris');
  await p.getByText('sunucu henüz bağlanmadı').waitFor();await p.getByRole('button',{name:'Örnek verilerle incele'}).click();await p.waitForURL('http://localhost:5199/');
  await p.locator('.demo-tag',{hasText:'Deneme modu'}).waitFor();if(await p.locator('.ornek-serit').count())throw new Error('şerit var');
  if(await p.evaluate(()=>sessionStorage.getItem('agrovia_ornek'))!==null)throw new Error('işaret konmuş')});
if(er.length)console.log('HATA',er.join('|'));
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
