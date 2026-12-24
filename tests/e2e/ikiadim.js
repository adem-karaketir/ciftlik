// Yönetim paneline iki adımlı giriş (Sürüm 5.8, 87. dosya). Sahte Supabase 5299 portunda.
// Kullanım: node tests/e2e/ikiadim.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const an=new Date().toISOString(),SVG='<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200"><rect width="200" height="200" fill="white"/><path d="M20 20h50v50h-50z M130 20h50v50h-50z M20 130h50v50h-50z M100 100h30v30h-30z" fill="black"/></svg>';
const sayfa=async({f=[],aal='aal1',ek=true,yol='/yonetim',ua,gen=390}={})=>{const c=await b.newContext({viewport:{width:gen,height:844},deviceScaleFactor:1,...(ua?{userAgent:ua}:{})});const p=await c.newPage();p.setDefaultTimeout(8000);
  const y={f:f.map((ad,i)=>({id:'f'+i,friendly_name:ad,factor_type:'totp',status:'verified',created_at:an,updated_at:an})),aal,verify:[],silinen:[],er:[],bozuk:false};p.on('pageerror',e=>y.er.push(e.message));
  const U=()=>({id:'00000000-0000-4000-8000-0000000000a1',email:'kurucu@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{},factors:y.f});
  const J=()=>['{"alg":"HS256"}',JSON.stringify({sub:U().id,aal:y.aal,amr:[],exp:Math.floor(Date.now()/1000)+3600}),'x'].map(x=>Buffer.from(x).toString('base64url')).join('.');
  const oturum=()=>({access_token:J(),refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:U()});
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url()),m=r.request().method(),tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});const n=u.pathname.split('/rpc/')[1];let e;
    if(u.pathname==='/auth/v1/token')return js(oturum());if(u.pathname.startsWith('/auth/v1/user'))return js(U());
    if(u.pathname==='/auth/v1/factors'&&m==='POST'){const g=r.request().postDataJSON();e={id:'y'+y.f.length+Date.now(),friendly_name:g.friendly_name,factor_type:'totp',status:'unverified',created_at:an,updated_at:an};y.f.push(e);return js({id:e.id,type:'totp',friendly_name:e.friendly_name,totp:{qr_code:SVG,secret:'ORNEKANAHTAR234567',uri:'otpauth://totp/Agrovia%20Y%C3%B6netim:kurucu?secret=ORNEKANAHTAR234567&issuer=Agrovia'}})}
    if(e=/factors\/([^/]+)\/challenge/.exec(u.pathname))return js({id:'c1',type:'totp',expires_at:Math.floor(Date.now()/1000)+300});
    if(e=/factors\/([^/]+)\/verify/.exec(u.pathname)){const g=r.request().postDataJSON(),x=y.f.find(q=>q.id===e[1]);y.verify.push([x.friendly_name,g.code]);if(y.bozuk)return r.abort();
      if(g.code!==(x.friendly_name==='Cihaz 2'?'222222':'123456'))return js({code:'mfa_verification_failed',error_code:'mfa_verification_failed',msg:'Invalid TOTP code entered'},422);x.status='verified';y.aal='aal2';return js(oturum())}
    if((e=/factors\/([^/]+)$/.exec(u.pathname))&&m==='DELETE'){y.silinen.push(e[1]);y.f=y.f.filter(q=>q.id!==e[1]);if(!y.f.some(q=>q.status==='verified'))y.aal='aal1';return js({id:e[1]})}
    if(u.pathname.startsWith('/auth/v1/logout'))return js({});
    const kilit=y.f.some(q=>q.status==='verified')&&y.aal!=='aal2';
    if(n==='platform_yonetici_durum')return ek?js(kilit?'kod':y.f.some(q=>q.status==='verified')?'tamam':'kur'):js({code:'PGRST202',message:'Could not find the function public.platform_yonetici_durum'},404);
    if(n==='platform_yonetici_mi')return js(!kilit);if(n==='platform_ozet')return js(kilit?{code:'42501',message:'yok'}:{isletme:14,kullanici:23,sahip:14,hayvan:1,yeni_kullanici_7:0,yeni_kullanici_30:0,yeni_isletme_7:0,yeni_isletme_30:0,aktif_1:0,aktif_7:0,aktif_30:0,abonelik:{},aylik:[]},kilit?403:200);
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(n==='koop_sut_toplama')return js('gunluk');if(n)return js(null);return js(tek?null:[])});
  await p.addInitScript(([o])=>{if(!localStorage.getItem('sb-sahte-auth-token'))localStorage.setItem('sb-sahte-auth-token',JSON.stringify(o));localStorage.setItem('agrovia_rehber_goruldu','1')},[oturum()]);
  await p.goto('http://localhost:5299'+yol);return {p,y,son:async()=>{if(y.er.length)throw new Error(y.er.join('|'));if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('yatay taşma');await c.close()}}};
const ozet=(p)=>p.getByRole('heading',{name:'Özet'});

await Promise.all([
t('Eşleştirilmiş hesapta kod girilmeden panel görünmez; yanlış kod reddedilir, doğru kodla açılır',async()=>{const {p,y,son}=await sayfa({f:['Cihaz 1']});await p.getByRole('heading',{name:'Telefonunuzdaki kod'}).waitFor();if(await p.locator('.yonetim').count())throw new Error('panel göründü');
  const k=p.getByLabel('6 haneli kod');await k.fill('12');await p.getByRole('button',{name:'Panele gir'}).click();await p.getByText('6 rakamı yazın').waitFor();if(y.verify.length)throw new Error('eksik kod gitti');
  await k.fill('999999');await p.getByRole('button',{name:'Panele gir'}).click();await p.getByText('Kod yanlış').waitFor();if(S)await p.screenshot({path:S+'/ikiadim-kod.png'});
  await k.fill('123 456');await p.getByRole('button',{name:'Panele gir'}).click();await ozet(p).waitFor();await p.reload();await ozet(p).waitFor();await son()}),
t('İkinci cihazın kodu da geçer',async()=>{const {p,y,son}=await sayfa({f:['Cihaz 1','Cihaz 2']});await p.getByLabel('6 haneli kod').fill('222222');await p.getByRole('button',{name:'Panele gir'}).click();await ozet(p).waitFor();if(y.verify.length!==2)throw new Error('deneme '+y.verify.length);await son()}),
t('Bağlantı koparsa "kod yanlış" denmez, panel kapalı kalır',async()=>{const {p,y,son}=await sayfa({f:['Cihaz 1','Cihaz 2']});y.bozuk=true;await p.getByLabel('6 haneli kod').fill('123456');await p.getByRole('button',{name:'Panele gir'}).click();await p.getByRole('alert').waitFor();if(/yanlış/.test(await p.getByRole('alert').innerText()))throw new Error('yanlış dendi');if(await p.locator('.yonetim').count())throw new Error('açıldı');await son()}),
t('Kurulum: uyarı görünür, kare okutulur, kodla açılır; ikinci cihaz önerilir',async()=>{const {p,y,son}=await sayfa();await p.getByText('yalnız şifreyle açılıyor').waitFor();await p.getByRole('link',{name:/telefonunuzu eşleştirin/}).click();await p.getByRole('button',{name:'Telefonumu eşleştir'}).click();
  const f=p.locator('.sheet.show');await f.getByAltText('Telefonla okutulacak kare kod').waitFor();if(!await f.getByAltText('Telefonla okutulacak kare kod').evaluate(i=>i.complete&&i.naturalWidth>0))throw new Error('kare görünmüyor');
  if(await f.getByText('Bu telefona ekle').count())throw new Error('bilgisayarda telefon düğmesi');if(S){await p.waitForTimeout(400);await p.screenshot({path:S+'/ikiadim-kur.png'})}
  await f.getByLabel('6 haneli kod').fill('123456');await f.getByRole('button',{name:'Eşleştir'}).click();await p.getByText('İkinci bir cihaz').waitFor();await p.getByText('yalnız şifreyle açılıyor').waitFor({state:'detached'});if(S)await p.screenshot({path:S+'/ikiadim-ayar.png'});
  if(/ORNEKANAHTAR/.test(await p.evaluate(()=>JSON.stringify([{...localStorage},{...sessionStorage}]))))throw new Error('anahtar saklandı');await son()}),
t('Yarım bırakılan eşleştirme bir sonrakinde silinir',async()=>{const {p,y,son}=await sayfa({yol:'/yonetim/ayarlar'});await p.getByRole('button',{name:'Telefonumu eşleştir'}).click();await p.locator('.sheet.show').waitFor();await p.keyboard.press('Escape');await p.locator('.sheet.show').waitFor({state:'detached'});await p.getByRole('button',{name:'Telefonumu eşleştir'}).click();await p.locator('.sheet.show').waitFor();if(y.silinen.length!==1||y.f.length!==1)throw new Error(JSON.stringify(y.f));await son()}),
t('Telefonda "Bu telefona ekle" düğmesi vardır',async()=>{const {p,son}=await sayfa({yol:'/yonetim/ayarlar',ua:'Mozilla/5.0 (iPhone; CPU iPhone OS 19_1 like Mac OS X) AppleWebKit/605.1.15 Version/19.1 Mobile/15E148 Safari/604.1'});await p.getByRole('button',{name:'Telefonumu eşleştir'}).click();const h=await p.getByRole('link',{name:'Bu telefona ekle'}).getAttribute('href');if(!h.startsWith('otpauth://'))throw new Error(h);await son()}),
t('Son cihaz onayla kaldırılır; panel şifreyle açılmaya döner',async()=>{const {p,y,son}=await sayfa({f:['Cihaz 1'],aal:'aal2',yol:'/yonetim/ayarlar'});await p.getByRole('button',{name:'Cihaz 1 kaldır'}).click();await p.getByText('yalnız şifreyle açılır').waitFor();await p.getByRole('button',{name:'Evet, kaldır'}).click();await p.getByText('yalnız şifreyle açılıyor').waitFor();if(y.silinen[0]!=='f0')throw new Error('silinmedi');await son()}),
t('87. dosya yoksa panel eskisi gibi açılır, kart görünmez',async()=>{const {p,son}=await sayfa({ek:false,yol:'/yonetim/ayarlar'});await p.getByRole('heading',{name:'Ayarlar'}).waitFor();await p.waitForTimeout(400);if(await p.getByText('İki adımlı giriş').count())throw new Error('kart var');await son()}),
]);
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
