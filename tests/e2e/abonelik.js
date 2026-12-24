// Abonelik (Sürüm 3.59) sahte Supabase ile: deneme/ek süre/salt okunur şeritleri, Abonelik sayfası, SQL eki yokken, platform yönetimi.
// Ayrı Vite gerekir: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299
// Kullanım: node tests/e2e/abonelik.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const gun=(n)=>{const d=new Date();d.setDate(d.getDate()+n);d.setHours(23,0,0,0);return d.toISOString()};
const PLAN=[{kod:'deneme',ad:'Deneme',hayvan_limit:null,kullanici_limit:null,satista:false,sira:0,aciklama:'60 gün'},{kod:'kucuk',ad:'Küçük',hayvan_limit:30,kullanici_limit:2,satista:true,sira:1,aciklama:'30 hayvana kadar'},
  {kod:'orta',ad:'Orta',hayvan_limit:100,kullanici_limit:5,satista:true,sira:2,aciklama:'100 hayvana kadar'},{kod:'kurucu',ad:'Kurucu işletme',hayvan_limit:null,kullanici_limit:null,satista:false,sira:9}];
const sayfa=async({ab,rol='sahip',yol='/',platform=null})=>{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const yazilan={rpc:null};
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol,farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/rpc/abonelik_bilgisi')return ab?js(ab):js({code:'PGRST202',message:'Could not find the function public.abonelik_bilgisi'},404);
    if(u.pathname==='/rest/v1/plans')return ab?js(PLAN):js({code:'PGRST205',message:'no table plans'},404);
    if(u.pathname==='/rest/v1/subscription_events')return js([{zaman:gun(-20),islem:'Deneme başladı (60 gün)',plan_kod:'deneme',bitis:gun(40),tutar:null,notlar:null}]);
    if(u.pathname==='/rest/v1/rpc/platform_yonetici_durum')return r.fulfill({status:404,contentType:'application/json',body:'{"code":"PGRST202","message":"yok"}'}); // 87. dosya öncesi
    if(u.pathname==='/rest/v1/rpc/platform_yonetici_mi')return js(!!platform);
    if(u.pathname==='/rest/v1/rpc/platform_isletmeler')return js(platform||[]);
    if(u.pathname==='/rest/v1/rpc/platform_abonelik_guncelle'){yazilan.rpc=r.request().postDataJSON();return js(null)}
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1')},U);
  await p.goto(require('./yardimci/adres.cjs')(yol));await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:4000}).catch(()=>{});
  return {p,er,yazilan}};
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const bitir=async(s)=>{if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close()};
const deneme=(n)=>({plan_kod:'deneme',plan_ad:'Deneme',durum:'deneme',yazma:true,kayit_durum:'deneme',baslangic:gun(n-60),bitis:gun(n),donem:null,hayvan_limit:null,kullanici_limit:null,hayvan:12,kullanici:1,platform_yonetici:false});

let s=await sayfa({ab:deneme(40)});
await t('Deneme 40 gün: şerit yok; Abonelik sayfası durum, kalan gün, paketler ve önerilen paket',async()=>{await s.p.getByText('Test Çiftliği').first().waitFor();
  if(await s.p.locator('.abone-serit').count())throw new Error('şerit var');
  await s.p.goto('http://localhost:5299/abonelik');await s.p.getByText('40 gün kaldı').waitFor();await s.p.locator('.paket',{hasText:'Küçük'}).getByText('Size uygun').waitFor();
  await s.p.getByText('Deneme başladı (60 gün)').waitFor();
  const h=await s.p.locator('.paket',{hasText:'Küçük'}).getByRole('link',{name:/Bu pakete geç/}).getAttribute('href');if(!/^mailto:.*subject=.*K%C3%BC%C3%A7%C3%BCk/.test(h))throw new Error(h);
  if(S)await s.p.screenshot({path:S+'/abonelik.png',fullPage:true})});
await bitir(s);

s=await sayfa({ab:deneme(5)});
await t('Deneme 5 gün kala: sahibe bilgi şeridi; kapatılabilir',async()=>{const k=s.p.locator('.abone-serit');await k.getByText('Deneme sürenizin bitmesine 5 gün kaldı').waitFor();
  await k.getByRole('button',{name:'Uyarıyı kapat'}).click();if(await k.count())throw new Error('kapanmadı')});
await bitir(s);

s=await sayfa({ab:deneme(5),rol:'personel'});
await t('Personel deneme şeridini görmez; Diğer\'de Abonelik yok',async()=>{await s.p.getByText('Test Çiftliği').first().waitFor();await s.p.waitForTimeout(500);
  if(await s.p.locator('.abone-serit').count())throw new Error('şerit var');await s.p.goto('http://localhost:5299/diger');await s.p.getByText('Ayarlar').first().waitFor();
  if(await s.p.getByRole('button',{name:/^Abonelik/}).count())throw new Error('menüde var')});
await bitir(s);

const bitti={...deneme(-3),plan_kod:'kucuk',plan_ad:'Küçük',durum:'sona_erdi',yazma:false,kayit_durum:'aktif',hayvan_limit:30,kullanici_limit:2,hayvan:31,donem:'aylik'};
s=await sayfa({ab:bitti,rol:'personel'});
await t('Salt okunur: personele kapanmayan uyarı',async()=>{const k=s.p.locator('.abone-serit.danger');await k.getByText('Abonelik süreniz doldu').waitFor();await k.getByText(/İşletme sahibine/).waitFor();
  if(await k.getByRole('button',{name:'Uyarıyı kapat'}).count())throw new Error('kapatılabiliyor')});
await bitir(s);
s=await sayfa({ab:bitti});
await t('Salt okunur: sahibe Paketler düğmesi; Abonelik sayfasında verilerin silinmediği yazar',async()=>{await s.p.locator('.abone-serit').getByRole('button',{name:'Paketler'}).click();
  await s.p.getByText(/Kayıtlarınız silinmez/).first().waitFor();await s.p.locator('.paket',{hasText:'Küçük'}).getByText(/bu pakete sığmaz/).waitFor();
  if(S)await s.p.screenshot({path:S+'/abonelik-bitti.png',fullPage:true})});
await bitir(s);

s=await sayfa({ab:{...bitti,durum:'gecikmede',yazma:true}});
await t('Ek süre: "4 gün sonra salt okunur" uyarısı',async()=>{await s.p.locator('.abone-serit.warn').getByText(/4 gün sonra hesap salt okunur/).waitFor()});
await bitir(s);

s=await sayfa({ab:null,yol:'/diger'});
await t('SQL eki yokken: şerit ve Abonelik menüsü yok, uygulama çalışır',async()=>{await s.p.getByText('Ayarlar').first().waitFor();
  if(await s.p.getByRole('button',{name:/^Abonelik/}).count())throw new Error('menüde var');if(await s.p.locator('.abone-serit').count())throw new Error('şerit');
  await s.p.goto('http://localhost:5299/abonelik');await s.p.getByText(/20261226000001_abonelik\.sql/).waitFor()});
await bitir(s);

const F=[{farm_id:'f9',ad:'Yayla Çiftliği',il:'Sivas',olusturma:gun(-50),sahip_ad:'Ali',sahip_eposta:'ali@ornek.test',hayvan:42,kullanici:2,plan_kod:'deneme',kayit_durum:'deneme',durum:'deneme',bitis:gun(10),donem:null,notlar:null,son_giris:gun(-1)},
  {farm_id:'f1',ad:'Test Çiftliği',il:'Ankara',olusturma:gun(-90),sahip_ad:'Sahip',sahip_eposta:'sahip@ornek.test',hayvan:12,kullanici:1,plan_kod:'kurucu',kayit_durum:'aktif',durum:'aktif',bitis:null,donem:null,notlar:null,son_giris:gun(0)}];
s=await sayfa({ab:{...deneme(0),plan_kod:'kurucu',plan_ad:'Kurucu işletme',durum:'aktif',kayit_durum:'aktif',bitis:null,platform_yonetici:true},yol:'/diger',platform:F});
await t('Platform yöneticisi: Diğer menüsünde "Agrovia Yönetim" ayrı siteyi açar',async()=>{await s.p.context().route('https://yonetim.agrovia.com.tr/**',r=>r.fulfill({body:'yonetim'}));const [y]=await Promise.all([s.p.context().waitForEvent('page'),s.p.getByRole('button',{name:'Agrovia Yönetim'}).click()]);await y.waitForURL('https://yonetim.agrovia.com.tr/');await y.close()});
await bitir(s);
s=await sayfa({ab:deneme(0),yol:'/yonetim/isletmeler',platform:F});
await t('Yönetim sitesi › Hesaplar: süzgeç ve arama',async()=>{
  await s.p.getByText('Yayla Çiftliği').waitFor();await s.p.getByRole('button',{name:'Bitiyor (1)'}).click();if(await s.p.locator('.platform-satir').count()!==1)throw new Error('süzgeç');
  await s.p.getByRole('button',{name:'Tümü (2)'}).click();await s.p.getByPlaceholder(/İşletme, il/).fill('sivas');if(await s.p.locator('.platform-satir').count()!==1)throw new Error('arama')});
await t('Platform yöneticisi: havale ödemesiyle Orta paket, yıllık; doğru RPC',async()=>{await s.p.locator('.platform-satir',{hasText:'Yayla'}).click();const d=s.p.getByRole('dialog');
  await d.getByLabel('Paket').selectOption('orta');await d.getByRole('button',{name:'Yıllık'}).click();await d.getByLabel(/Alınan tutar/).fill('12000');
  if(S)await s.p.screenshot({path:S+'/platform-form.png'});
  await d.getByRole('button',{name:'Kaydet'}).click();await s.p.getByText('Abonelik güncellendi').waitFor();const r=s.yazilan.rpc;
  const bekl=new Date(gun(10));bekl.setFullYear(bekl.getFullYear()+1);
  if(!r||r.p_farm!=='f9'||r.p_plan!=='orta'||r.p_durum!=='aktif'||r.p_donem!=='yillik'||r.p_tutar!==12000||!/havale/.test(r.p_islem))throw new Error(JSON.stringify(r));
  if(new Date(r.p_bitis).toDateString()!==bekl.toDateString())throw new Error('bitiş '+r.p_bitis)});
await bitir(s);
s=await sayfa({ab:deneme(40),yol:'/platform'});
await t('Eski /platform adresi ana sayfaya döner; yönetici olmayana "Agrovia Yönetim" görünmez',async()=>{await s.p.waitForURL('http://localhost:5299/');await s.p.goto('http://localhost:5299/diger');await s.p.getByRole('button',{name:/^Ayarlar/}).first().waitFor();if(await s.p.getByText('Agrovia Yönetim').count())throw new Error('görünüyor')});
await bitir(s);
console.log(`${ok} geçti, ${fail} kaldı`);await b.close()})();
