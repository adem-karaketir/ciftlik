// Profil fotoğrafı (Sürüm 3.60). Deneme modu (port 5199) ve sahte Supabase (port 5299; VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299).
// Kullanım: node tests/e2e/profilfoto.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAEAAAAAwCAIAAAAuKetIAAAAZElEQVR4nO3PUQkAIBTAwBfHEAYzviH8OITBAtxmnf11wwUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY0oAUNaEEDWtCAFjSgBQ1oQQNa0IAWNKAFDWhBA1rQgBY8dgGjn1CXaYd1KwAAAABJRU5ErkJggg==','base64');
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
// --- Deneme modu
let p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(8000);let er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
await p.addInitScript(()=>localStorage.setItem('agrovia_rehber_goruldu','1'));
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
await t('Başta baş harfler; Ayarlar > Hesap\'tan fotoğraf eklenir; üst çubukta ve kullanıcı listesinde görünür',async()=>{await p.getByRole('button',{name:'Ayarlar ve profil'}).click();await p.getByRole('button',{name:'Bütün ayarları göster'}).click();
  const k=p.locator('.profil-foto');await k.getByText('SÖ').or(k.getByText('S')).first().waitFor();
  await k.locator('input[type=file]').setInputFiles({name:'ben.png',mimeType:'image/png',buffer:PNG});await p.getByText('Profil fotoğrafınız kaydedildi').waitFor();
  await k.locator('.avatar img').waitFor();await p.locator('.topbar .avatar img').waitFor();await p.locator('.kul-liste li',{hasText:'(siz)'}).locator('.avatar img').waitFor();
  if(S)await p.screenshot({path:S+'/profil.png'})});
await t('Kaldır: fotoğraf gider, baş harfler döner',async()=>{await p.locator('.profil-foto').getByRole('button',{name:'Kaldır'}).click();await p.getByText('Profil fotoğrafı kaldırıldı').waitFor();
  if(await p.locator('.profil-foto .avatar img').count())throw new Error('hâlâ var');if(await p.locator('.topbar .avatar').count())throw new Error('üst çubukta kaldı')});
if(er.length)console.log('HATA',er.join('|'));await p.close();
// --- Sahte Supabase
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const sayfa=async(ek)=>{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const y={yukle:null,tercih:null,sil:null};let foto=null;
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const m=r.request().method();const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/rpc/uye_listesi')return js([ek?{user_id:U.id,ad:'Adem Bey',rol:'sahip',foto}:{user_id:U.id,ad:'Adem Bey',rol:'sahip'}]);
    if(u.pathname==='/storage/v1/object/sign/profil-foto'&&m==='POST')return js((r.request().postDataJSON().paths||[]).map(x=>({path:x,signedURL:'/object/sign/profil-foto/'+x+'?token=t',error:null})));
    if(u.pathname.startsWith('/storage/v1/object/sign/')&&m==='POST')return js([]);
    if(u.pathname.startsWith('/storage/v1/object/profil-foto/')&&m==='POST'){y.yukle=u.pathname;return js({Key:u.pathname})}
    if(u.pathname==='/storage/v1/object/profil-foto'&&m==='DELETE'){y.sil=r.request().postDataJSON();return js([])}
    if(u.pathname==='/rest/v1/user_preferences'&&m==='POST'){y.tercih={body:r.request().postDataJSON(),q:u.search,prefer:r.request().headers()['prefer']};const bb=Array.isArray(y.tercih.body)?y.tercih.body[0]:y.tercih.body;foto=bb.profil_foto;return js(null,201)}
    if(u.pathname.startsWith('/storage/'))return r.fulfill({status:200,contentType:'image/png',body:PNG});
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1')},U);
  await p.goto('http://localhost:5299/ayarlar?bolum=hepsi');await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:3000}).catch(()=>{});return {p,er,y}};
let s=await sayfa(true);
await t('Sahte Supabase: fotoğraf kendi klasörüne yüklenir, user_preferences\'e (user_id) yazılır, sonra görünür',async()=>{const k=s.p.locator('.profil-foto');await k.waitFor();
  await k.locator('input[type=file]').setInputFiles({name:'ben.png',mimeType:'image/png',buffer:PNG});await s.p.getByText('Profil fotoğrafınız kaydedildi').waitFor();
  if(!new RegExp('^/storage/v1/object/profil-foto/'+U.id+'/\\d+\\.jpg$').test(s.y.yukle||''))throw new Error('yol '+s.y.yukle);
  const bb=Array.isArray(s.y.tercih.body)?s.y.tercih.body[0]:s.y.tercih.body;if(bb.user_id!==U.id||!bb.profil_foto.startsWith(U.id+'/'))throw new Error(JSON.stringify(bb));
  if(!/on_conflict=user_id/.test(s.y.tercih.q)||!/merge-duplicates/.test(s.y.tercih.prefer||''))throw new Error(s.y.tercih.q);
  await k.locator('.avatar img').waitFor();await s.p.locator('.topbar .avatar img').waitFor()});
if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close();
s=await sayfa(false);
await t('SQL eki yokken: Ayarlar "SQL eki gerekli" der, yükleme yapılmaz',async()=>{await s.p.getByText(/20261227000001_profil_foto\.sql/).first().waitFor();
  await s.p.locator('.profil-foto input[type=file]').setInputFiles({name:'ben.png',mimeType:'image/png',buffer:PNG});await s.p.locator('.toast, [role=status]').getByText(/profil_foto\.sql/).first().waitFor();
  if(s.y.yukle)throw new Error('yüklendi')});
if(s.er.length)console.log('HATA',s.er.join('|'));
console.log(`${ok} geçti, ${fail} kaldı`);await b.close()})();
