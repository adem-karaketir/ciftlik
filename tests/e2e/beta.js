// Beta dönemi (Sürüm 4.42, 60. dosya): giriş ekranı yazısı, Abonelik ekranı, Yönetim › Ayarlar › Beta dönemi aç/kapat.
// Sahte Supabase (port 5299). Kullanım: node tests/e2e/beta.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'kurucu@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const sayfa=async({yol,destek,oturum=false,gen=390,abone})=>{const p=await b.newPage({viewport:{width:gen,height:844},deviceScaleFactor:1});p.setDefaultTimeout(8000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const y={ayar:null,beta:null};
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/rpc/platform_yonetici_durum')return r.fulfill({status:404,contentType:'application/json',body:'{"code":"PGRST202","message":"yok"}'}); // 87. dosya öncesi
    if(u.pathname==='/rest/v1/rpc/platform_yonetici_mi')return js(true);
    if(u.pathname==='/rest/v1/rpc/destek_bilgisi')return destek===undefined?js({code:'PGRST202',message:'Could not find the function public.destek_bilgisi'},404):js(destek);
    if(u.pathname==='/rest/v1/rpc/platform_beta_ayarla'){y.beta=r.request().postDataJSON();return js({beta:y.beta.p_acik,deneme_verilen:3})}
    if(u.pathname==='/rest/v1/rpc/abonelik_bilgisi')return js(abone??{code:'PGRST202',message:'Could not find'},abone?200:404);
    if(u.pathname==='/rest/v1/rpc/destek_ayarla'){y.ayar=r.request().postDataJSON();return js({whatsapp:'905551112233',saatler:y.ayar.p_saatler})}
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk');
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript(([U,o])=>{if(o)localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1')},[U,oturum]);
  await p.goto(require('./yardimci/adres.cjs')(yol));return {p,er,y}};
const bitir=async(s)=>{if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close()};


const AB={plan_kod:'deneme',plan_ad:'Deneme',durum:'beta',yazma:true,kayit_durum:'deneme',baslangic:'2026-12-01T00:00:00Z',bitis:'2026-12-10T00:00:00Z',hayvan:120,kullanici:1,platform_yonetici:false,beta:true};
let s=await sayfa({yol:'/giris',destek:{beta:true}});
await t('Beta açıkken giriş ekranında "Beta • Şimdilik bütün özellikler ücretsiz" yazar',async()=>{await s.p.locator('.giris-beta').getByText('Şimdilik bütün özellikler ücretsiz').waitFor();if(S)await s.p.screenshot({path:S+'/beta-giris.png'})});
await bitir(s);
s=await sayfa({yol:'/giris',destek:{beta:false}});
await t('Beta kapalıyken ve 60. dosya yokken giriş ekranında beta yazısı yok',async()=>{await s.p.getByRole('button',{name:'Giriş yap'}).waitFor();await s.p.waitForTimeout(500);if(await s.p.locator('.giris-beta').count())throw new Error('beta var')});
await bitir(s);
s=await sayfa({yol:'/abonelik',destek:{beta:true},oturum:true,abone:AB});
await t('Abonelik: beta rozeti ve açıklama; deneme bitişi ve süresi doldu uyarısı görünmez',async()=>{await s.p.getByText('Beta – ücretsiz').first().waitFor();
  await s.p.getByText('Agrovia beta döneminde.').waitFor();if(await s.p.getByText('Deneme bitişi').count())throw new Error('deneme bitişi');
  if(await s.p.locator('.abone-serit').count())throw new Error('uyarı şeridi');if(S)await s.p.screenshot({path:S+'/beta-abonelik.png',fullPage:true})});
await bitir(s);
s=await sayfa({yol:'/yonetim/ayarlar',destek:{beta:true},oturum:true});
await t('Yönetim › Ayarlar: Beta açık; "Betayı kapat" onay ister, kapatınca 60 gün deneme verildiği söylenir, "Betayı aç" çıkar',async()=>{const K=s.p.locator('.card',{has:s.p.locator('h2',{hasText:'Beta dönemi'})});
  await K.getByText('Açık',{exact:true}).waitFor();await K.getByRole('button',{name:'Betayı kapat'}).click();
  const sh=s.p.locator('.sheet.show');await sh.getByText(/bugünden 60 gün/).waitFor();await sh.getByRole('button',{name:'Evet, betayı kapat'}).click();
  await s.p.getByText('Beta kapandı; 3 işletmeye 60 gün deneme verildi').waitFor();if(s.y.beta?.p_acik!==false)throw new Error(JSON.stringify(s.y.beta));
  await K.getByText('Kapalı',{exact:true}).waitFor();await K.getByRole('button',{name:'Betayı aç'}).click();await s.p.getByText('Beta açıldı: herkes ücretsiz').waitFor();if(s.y.beta.p_acik!==true)throw new Error('aç')});
await bitir(s);
s=await sayfa({yol:'/yonetim/ayarlar',destek:{},oturum:true});
await t('60. dosya yokken Beta kartı dosyanın çalıştırılması gerektiğini söyler',async()=>{await s.p.getByText(/20270128000001_beta_donemi\.sql/).waitFor()});
await bitir(s);

await b.close();console.log(`${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})();
