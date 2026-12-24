// Yönetim girişi ve paneli (Sürüm 3.64): giriş ekranındaki bağlantı, yönetici denetimi, özet, duyuru yazma, kullanıcıda duyuru şeridi.
// Deneme modu (port 5199: npx vite --port 5199) ve sahte Supabase (port 5299: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299).
// Kullanım: node tests/e2e/yonetim.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'kurucu@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const OZET={isletme:14,kullanici:23,sahip:14,hayvan:812,yeni_kullanici_7:3,yeni_kullanici_30:9,yeni_isletme_7:2,yeni_isletme_30:5,aktif_1:6,aktif_7:17,aktif_30:21,
  abonelik:{deneme:9,aktif:3,sona_erdi:1,kurucu:1},aylik:Array.from({length:12},(_,i)=>({ay:`2026-${String(i+1).padStart(2,'0')}`,kullanici:i,isletme:Math.floor(i/2)}))};
const DUY=[{id:'d1',baslik:'Yeni özellik: profil fotoğrafı',metin:'Artık profilinize fotoğraf ekleyebilirsiniz.',hedef:'herkes',ton:'bilgi',baslangic:new Date().toISOString(),bitis:null,aktif:true,olusturma:new Date().toISOString(),hedef_sayi:23,okuyan:8}];
const sayfa=async({yol,yonetici=true,ek=true,oturum=true,duyurularim=[],gen=390})=>{const p=await b.newPage({viewport:{width:gen,height:844},deviceScaleFactor:1});p.setDefaultTimeout(8000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const y={kaydet:null,durum:null,okundu:null,giris:false};
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});const yok=(f)=>js({code:'PGRST202',message:'Could not find the function public.'+f},404);
    if(u.pathname==='/auth/v1/token'){y.giris=true;return js({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user:U})}
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/rpc/platform_yonetici_durum')return r.fulfill({status:404,contentType:'application/json',body:'{"code":"PGRST202","message":"yok"}'}); // 87. dosya öncesi
    if(u.pathname==='/rest/v1/rpc/platform_yonetici_mi')return ek?js(yonetici):yok('platform_yonetici_mi');
    if(u.pathname==='/rest/v1/rpc/platform_ozet')return js(OZET);
    if(u.pathname==='/rest/v1/rpc/platform_duyurular')return js(DUY);
    if(u.pathname==='/rest/v1/rpc/platform_duyuru_kaydet'){y.kaydet=r.request().postDataJSON();return js('d2')}
    if(u.pathname==='/rest/v1/rpc/platform_duyuru_durum'){y.durum=r.request().postDataJSON();return js(null)}
    if(u.pathname==='/rest/v1/rpc/platform_isletmeler')return js([]);
    if(u.pathname==='/rest/v1/rpc/duyurularim')return js(duyurularim);
    if(u.pathname==='/rest/v1/rpc/duyuru_okundu_isaretle'){y.okundu=r.request().postDataJSON();return js(null)}
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk'); // 4.02: düzen seçilmiş
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript(([U,o])=>{if(o)localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1')},[U,oturum]);
  await p.goto('http://localhost:5299'+yol);if(yol==='/')await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:4000}).catch(()=>{});return {p,er,y}};
const bitir=async(s)=>{if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close()};

// Deneme modu: giriş ekranındaki bağlantı
let p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(8000);
await t('Giriş ekranında en altta "Yönetim girişi"; yönetim girişinde kayıt yok, geri dönülür',async()=>{await p.goto('http://localhost:5199/giris');
  await p.getByRole('link',{name:'Yönetim girişi'}).click();await p.waitForURL(/\/yonetim\/giris$/);await p.getByRole('heading',{name:'Yönetim girişi'}).waitFor();
  if(await p.getByRole('link',{name:'Hesap oluşturun'}).count())throw new Error('kayıt bağlantısı var');if(await p.getByText('Örnek verilerle incele').count())throw new Error('deneme düğmesi var');
  if(S)await p.screenshot({path:S+'/yonetim-giris.png'});
  await p.getByRole('link',{name:/Kullanıcı girişine dön/}).click();await p.waitForURL(/\/giris$/);await p.getByRole('link',{name:'Hesap oluşturun'}).waitFor()});
await p.close();

let s=await sayfa({yol:'/yonetim/giris',oturum:false});
await t('Yönetim girişi: şifreyle giriş › yönetim paneline gider',async()=>{await s.p.getByLabel('E-posta veya kullanıcı adı').fill('kurucu@ornek.test');await s.p.getByLabel('Şifre',{exact:true}).fill('GizliSifre1');
  await s.p.getByRole('button',{name:'Giriş yap'}).click();await s.p.waitForURL(/\/yonetim$/);await s.p.getByRole('heading',{name:'Özet'}).waitFor();if(!s.y.giris)throw new Error('giriş isteği yok')});
await bitir(s);

s=await sayfa({yol:'/yonetim',gen:1280});
await t('Özet: işletme, kullanıcı, kullanan sayıları, abonelikler ve aylık grafik',async()=>{await s.p.getByRole('heading',{name:'Özet'}).waitFor();
  const k=s.p.locator('.yonetim-kutular');await k.getByText('812').waitFor();await k.getByText('23').waitFor();await k.getByText('17').waitFor();await k.getByText('Bugün 6 • 30 günde 21').waitFor();
  await s.p.locator('.yonetim-abone').getByText('Salt okunur').waitFor();if(!(await s.p.locator('.yonetim svg[role="img"], .yonetim svg[aria-label]').count()))throw new Error('grafik yok');
  if(S)await s.p.screenshot({path:S+'/yonetim-ozet.png',fullPage:true})});
await t('Duyurular: liste, okunma sayısı; yeni duyuru önizleme ve doğru RPC',async()=>{await s.p.getByRole('link',{name:'Duyurular'}).click();await s.p.getByText('8 / 23 kişi okudu',{exact:false}).waitFor();
  await s.p.getByRole('button',{name:'Yeni duyuru'}).click();const d=s.p.getByRole('dialog');await d.getByLabel('Başlık').fill('Bakım çalışması');await d.getByLabel('Metin').fill('Pazar gecesi 02:00-03:00 arası kısa bakım yapılacak.');
  await d.getByRole('button',{name:'İşletme sahipleri'}).click();await d.getByRole('button',{name:'Önemli'}).click();await d.getByRole('button',{name:'Bitiş tarihi var'}).click();
  await d.locator('.duyuru-serit.onemli',{hasText:'Bakım çalışması'}).waitFor();if(S)await s.p.screenshot({path:S+'/yonetim-duyuru-form.png'});
  await d.getByRole('button',{name:'Yayınla'}).click();await s.p.getByText('Duyuru yayınlandı').waitFor();const r=s.y.kaydet;
  if(!r||r.p_id!==null||r.p_baslik!=='Bakım çalışması'||r.p_hedef!=='sahipler'||r.p_ton!=='onemli'||!r.p_bitis||new Date(r.p_bitis)<=new Date())throw new Error(JSON.stringify(r))});
await t('Duyuru yayından kaldırılır',async()=>{await s.p.getByRole('button',{name:'Yayından kaldır'}).click();await s.p.getByText('Duyuru yayından kaldırıldı').waitFor();
  if(s.y.durum?.p_id!=='d1'||s.y.durum?.p_aktif!==false)throw new Error(JSON.stringify(s.y.durum))});
await bitir(s);

s=await sayfa({yol:'/yonetim',yonetici:false});
await t('Yönetici olmayan hesap: "yetkisi yok", sayılar istenmez; uygulamaya geçebilir',async()=>{await s.p.getByText('Bu hesabın yönetim yetkisi yok').waitFor();
  if(await s.p.getByRole('heading',{name:'Özet'}).count())throw new Error('panel açıldı');await s.p.getByRole('button',{name:'Uygulamaya git'}).click();await s.p.waitForURL('http://localhost:5299/')});
await bitir(s);

s=await sayfa({yol:'/yonetim',ek:false});
await t('Abonelik eki yokken: "Yönetim henüz kurulmadı" ve ne yapılacağı',async()=>{await s.p.getByText('Yönetim henüz kurulmadı').waitFor();await s.p.getByText(/20261226000001_abonelik\.sql/).waitFor()});
await bitir(s);

s=await sayfa({yol:'/',duyurularim:[{id:'d9',baslik:'Yeni özellik geldi',metin:'Kullanıcı çıkarma eklendi.',ton:'bilgi',baslangic:new Date().toISOString()}]});
await t('Kullanıcı: duyuru şeridi görünür; Tamam › kaybolur ve okundu işaretlenir',async()=>{const d=s.p.locator('.duyuru-serit',{hasText:'Yeni özellik geldi'});await d.waitFor();
  if(S)await s.p.screenshot({path:S+'/duyuru-serit.png'});await d.getByRole('button',{name:'Tamam'}).click();await d.waitFor({state:'detached'});
  await s.p.waitForTimeout(300);if(s.y.okundu?.p_id!=='d9')throw new Error(JSON.stringify(s.y.okundu))});
await bitir(s);

console.log(`${ok} geçti, ${fail} kaldı`);await b.close()})();
