// WhatsApp destek hattı (Sürüm 4.19): numara varsa giriş ekranında, yardım panelinde ve Yönetim › Ayarlar'da; yoksa hiç görünmez.
// Sahte Supabase (port 5299: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299).
// Kullanım: node tests/e2e/whatsapp.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'kurucu@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const sayfa=async({yol,destek,oturum=false,gen=390})=>{const p=await b.newPage({viewport:{width:gen,height:844},deviceScaleFactor:1});p.setDefaultTimeout(8000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const y={ayar:null};
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/rpc/platform_yonetici_durum')return r.fulfill({status:404,contentType:'application/json',body:'{"code":"PGRST202","message":"yok"}'}); // 87. dosya öncesi
    if(u.pathname==='/rest/v1/rpc/platform_yonetici_mi')return js(true);
    if(u.pathname==='/rest/v1/rpc/destek_bilgisi')return destek===undefined?js({code:'PGRST202',message:'Could not find the function public.destek_bilgisi'},404):js(destek);
    if(u.pathname==='/rest/v1/rpc/destek_ayarla'){y.ayar=r.request().postDataJSON();return js({whatsapp:'905551112233',saatler:y.ayar.p_saatler})}
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk');
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript(([U,o])=>{if(o)localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1')},[U,oturum]);
  await p.goto(require('./yardimci/adres.cjs')(yol));return {p,er,y}};
const bitir=async(s)=>{if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close()};

let s=await sayfa({yol:'/giris',destek:{whatsapp:'905321234567',saatler:'Hafta içi 09–18'}});
await t('Giriş ekranı: "WhatsApp\'tan yazın" bağlantısı doğru numaraya gider',async()=>{const a=s.p.getByRole('link',{name:/WhatsApp'tan yazın/});await a.waitFor();
  const h=await a.getAttribute('href');if(!h.startsWith('https://wa.me/905321234567?text='))throw new Error(h);if(S)await s.p.screenshot({path:S+'/wa-giris.png'})});
await bitir(s);

s=await sayfa({yol:'/giris',destek:{}});
await t('Numara yoksa giriş ekranında WhatsApp bağlantısı görünmez',async()=>{await s.p.getByRole('button',{name:'Giriş yap'}).waitFor();await s.p.waitForTimeout(600);
  if(await s.p.locator('a[href^="https://wa.me"]').count())throw new Error('bağlantı var')});
await bitir(s);

s=await sayfa({yol:'/giris'});
await t('53. dosya yokken giriş ekranı hatasız açılır, bağlantı görünmez',async()=>{await s.p.getByRole('button',{name:'Giriş yap'}).waitFor();await s.p.waitForTimeout(600);
  if(await s.p.locator('a[href^="https://wa.me"]').count())throw new Error('bağlantı var');if(s.er.length)throw new Error(s.er[0])});
await bitir(s);

s=await sayfa({yol:'/yardim',destek:{whatsapp:'905321234567',saatler:'Hafta içi 09–18'},oturum:true});
await t('Yardım merkezi: WhatsApp destek hattı numara ve saatle görünür',async()=>{const a=s.p.locator('a.wa-btn').first();await a.waitFor();
  await a.getByText('+90 532 123 45 67 • Hafta içi 09–18').waitFor()});
await bitir(s);

s=await sayfa({yol:'/yonetim/ayarlar',destek:{},oturum:true});
await t('Yönetim › Ayarlar: numara kaydedilir, "Bağlantıyı dene" çıkar',async()=>{await s.p.getByRole('heading',{name:'Ayarlar'}).waitFor();
  await s.p.getByLabel('WhatsApp numarası').fill('0555 111 22 33');await s.p.getByLabel(/Destek saatleri/).fill('Her gün 08–20');
  await s.p.getByRole('button',{name:'Kaydet'}).click();await s.p.getByRole('link',{name:'Bağlantıyı dene'}).waitFor();
  if(s.y.ayar.p_whatsapp!=='0555 111 22 33'||s.y.ayar.p_saatler!=='Her gün 08–20')throw new Error(JSON.stringify(s.y.ayar));
  if(await s.p.getByLabel('WhatsApp numarası').inputValue()!=='+90 555 111 22 33')throw new Error('biçim');if(S)await s.p.screenshot({path:S+'/wa-ayarlar.png'})});
await bitir(s);

await b.close();console.log(`${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})();
