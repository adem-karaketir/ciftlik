// Kooperatife bağlı çiftlikte süt ve yem fiyatını kooperatif belirler (Sürüm 3.95).
// Bu dosya eski (Klasik) ana paneli sınar: görünüm Klasik başlatılır.
const KLASIK=()=>{try{if(!localStorage.getItem("agrovia_gorunum"))localStorage.setItem("agrovia_gorunum",JSON.stringify({gorunum:"klasik",mod:"acik",gunes:false,renk:"vadi"}))}catch(e){}};
//  A) Deneme modu (vite :5199): bağlı değilken fiyatlar serbest; bağlanınca süt ve üç yem kilitlenir ("Kooperatif" rozeti,
//     form yalnız dana bıçak), ana sayfa şeridi "Kooperatif" yazar; kooperatif yem ve süt fiyatını değiştirince çiftçide
//     sayfa yenilenmeden değişir; yem alımında liste güncelleme kapalı; bağlantı kalkınca yine serbest.
//  B) Sahte Supabase (vite :5299): kilitler ciftci_fiyat_kilitleri'nden okunur; 39. dosya yokken yalnız yem kilidi
//     (kooperatifin yem listesinden); bağlı olmayan çiftlik kilit sormaz.
//  Sürüm 3.96: torba ağırlığı kooperatifin torbasından gelir (kart, şerit, yem alımı önerisi).
// Kullanım: node tests/e2e/fiyatkilidi.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const iso=(d)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const bugun=iso(new Date());const AY=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
const buAy=AY[new Date().getMonth()];const gecenAyD=new Date(new Date().getFullYear(),new Date().getMonth()-1,1);const gecenAy=AY[gecenAyD.getMonth()];
const kart=(p,ad)=>p.locator('.card',{has:p.locator('.card-title, h2, h3',{hasText:new RegExp('^'+ad+'$')})}).first();

// ---------- A) Deneme ----------
{const c=await b.newContext({viewport:{width:390,height:844}});await c.addInitScript(KLASIK);const er=[];
await c.addInitScript(()=>{try{localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}catch{}});
const f=await c.newPage();f.setDefaultTimeout(10000);f.on('pageerror',e=>er.push(e.message));await f.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
const go=async(p,u)=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(500)};
await f.goto('http://localhost:5199/giris');await f.getByText('Örnek verilerle incele').click();await f.waitForTimeout(600);
await t('Deneme: kooperatife bağlı değilken bütün fiyatlar çiftçide serbest',async()=>{await go(f,'/fiyat');await kart(f,'Süt yemi').waitFor();
  if(await f.getByRole('button',{name:'Yeni fiyat'}).count()!==4||await f.locator('.koop-rozet').count())throw new Error('kilit var');
  await f.getByRole('button',{name:'Fiyat gir'}).first().click();if((await f.locator('#fiyat-urun option').count())!==4)throw new Error('seçenek');await f.keyboard.press('Escape');await f.waitForTimeout(300)});
await t('Deneme: bağlanınca süt ve yem fiyatı kilitlenir ("Kooperatif" rozeti), süt için hangi ayın fiyatı olduğu yazar, dana bıçak UKON\'dan gelir: elle fiyat girişi kalmaz',async()=>{await go(f,'/ayarlar?bolum=hepsi');const k=f.locator('.card',{hasText:'Kooperatifim'});
  await k.getByLabel('Davet kodu').fill('k7m-4px');await k.getByRole('button',{name:'Kooperatife bağlan'}).click();await k.getByText('Bağlı').waitFor();await k.locator('.koop-fiyat-not').waitFor();
  await go(f,'/fiyat');await f.getByText(/fiyatını Yeşilova Tarımsal Kalkınma Kooperatifi belirler/).waitFor();
  for(const ad of ['Süt','Süt yemi','Besi yemi','Buzağı yemi'])await kart(f,ad).locator('.koop-rozet').waitFor();
  if(await kart(f,'Dana bıçak').locator('.koop-rozet').count()||await f.getByRole('button',{name:'Yeni fiyat'}).count()!==0||await f.getByRole('button',{name:'Fiyat gir'}).count())throw new Error('dana');
  const sut=await kart(f,'Süt').innerText();if(!sut.includes(`${gecenAy} ${gecenAyD.getFullYear()} fiyatı • ${buAy} fiyatı henüz açıklanmadı`)||!sut.includes('₺19,00'))throw new Error(sut.slice(0,200));
  if(!(await kart(f,'Süt yemi').innerText()).includes('Süt yemi 19 protein'))throw new Error('ürün adı');
  // Sürüm 3.96: torba ağırlığı kooperatifin torbasından (buzağı yemi 40 kg)
  if(!(await kart(f,'Buzağı yemi').innerText()).includes('₺/torba • 40 kg torba')||!(await kart(f,'Süt yemi').innerText()).includes('₺/torba • 50 kg torba'))throw new Error('torba kg');
  if(!/öncekine göre ▲ %15,2/.test(await kart(f,'Buzağı yemi').innerText()))throw new Error('kg fiyatıyla değişim: '+await kart(f,'Buzağı yemi').innerText());
  await go(f,'/fiyat?ekle=sut');await f.waitForTimeout(400);if(await f.locator('#fiyat-urun').count())throw new Error('form açıldı');
  await f.keyboard.press('Escape');await f.waitForTimeout(300);if(S)await f.screenshot({path:S+'/fiyatkilidi-fiyat.png',fullPage:true})});
await t('Deneme: ana sayfanın fiyat şeridinde kooperatifin belirlediği fiyatlar "Kooperatif" diye işaretlenir',async()=>{await go(f,'/');const tk=f.locator('.ticker');await tk.waitFor();
  if(await tk.locator('.tick:not(.tick-koop) .tick-s',{hasText:/^Kooperatif •/}).count()!==4)throw new Error(await tk.innerText());await tk.locator('.tick-s',{hasText:`Kooperatif • ${gecenAy}`}).waitFor();
  if(!(await tk.locator('.tick',{hasText:'Buzağı yemi'}).innerText()).includes('40 kg'))throw new Error('şerit torba kg')});
const k=await c.newPage();k.setDefaultTimeout(10000);k.on('pageerror',e=>er.push(e.message));
await k.goto('http://localhost:5199/giris');await k.getByText('Kooperatif panelini incele (örnek)').click();
await t('Deneme: kooperatif yem fiyatını değiştirince çiftçinin fiyat listesinde sayfa yenilenmeden değişir',async()=>{await go(f,'/fiyat');const y=k.locator('.card',{hasText:'Yem fiyatları'});
  await y.getByRole('button',{name:'Süt yemi 19 protein fiyatını değiştir'}).click();const d=k.locator('.sheet.show');await d.getByLabel(/Fiyat/).fill('815');await d.getByRole('button',{name:'Kaydet'}).click();
  await k.getByText('Süt yemi 19 protein fiyatı güncellendi').waitFor();await kart(f,'Süt yemi').locator('.tank-buyuk',{hasText:'₺815,00'}).waitFor();if(!/öncekine göre ▲ %/.test(await kart(f,'Süt yemi').innerText()))throw new Error('değişim')});
await t('Deneme: kooperatif bu ayın süt fiyatını girince çiftçide o ayın fiyatı olur',async()=>{await go(k,'/kooperatif/hesap');await k.getByRole('heading',{name:'Aylık hesap'}).waitFor();
  await k.locator('#k_fiyat').fill('21,25');await k.locator('.koop-fiyat').getByRole('button',{name:'Kaydet'}).click();await k.getByText(/süt fiyatı kaydedildi/).waitFor();
  const s=kart(f,'Süt');await s.locator('.tank-buyuk',{hasText:'₺21,25'}).waitFor();if(!(await s.innerText()).includes(`${buAy} ${new Date().getFullYear()} fiyatı`)||(await s.innerText()).includes('henüz açıklanmadı'))throw new Error(await s.innerText())});
await t('Deneme: yem alımında kooperatifin belirlediği kalem için "fiyat listesini güncelle" çıkmaz',async()=>{await go(f,'/yem?ekle=1');const d=f.locator('.sheet.show');await d.locator('#alim-yem').waitFor();
  const v=await d.locator('#alim-yem option',{hasText:'Süt yemi'}).first().getAttribute('value');await d.locator('#alim-yem').selectOption(v);
  await d.getByLabel('Torba sayısı').fill('2');await d.getByLabel('Torba fiyatı').fill('700');await d.getByText('Liste fiyatını kooperatifiniz belirler').waitFor();
  if(await d.getByRole('switch',{name:/Fiyat listesini bu fiyatla güncelle/}).count())throw new Error('anahtar var');if(S)await d.screenshot({path:S+'/fiyatkilidi-yem.png'});
  // Sürüm 3.96: kooperatifin 40 kg'lık torba fiyatı bu yemin 50 kg'lık torbasına çevrilerek önerilir
  const bz=await d.locator('#alim-yem option',{hasText:'Buzağı'}).first().getAttribute('value');await d.locator('#alim-yem').selectOption(bz);
  if(await d.getByLabel('Torba fiyatı').inputValue()!=='1025')throw new Error('öneri '+await d.getByLabel('Torba fiyatı').inputValue());
  await d.getByText("Listede 40 kg'lık ₺820").waitFor();
  await f.keyboard.press('Escape');await f.getByRole('button',{name:'Kapat, silinsin'}).click();await f.waitForTimeout(300)});
await t('Deneme: bağlantı kalkınca fiyatlar yine çiftçide serbest, kooperatif fiyatları geçmişte kalır',async()=>{await go(f,'/ayarlar?bolum=hepsi');const kk=f.locator('.card',{hasText:'Kooperatifim'});
  await kk.getByRole('button',{name:'Kaldır'}).click();await f.locator('.sheet.show').getByRole('button',{name:/Kaldır|kaldır/}).last().click();await f.getByText('Kooperatif bağlantısı kaldırıldı').waitFor();
  await go(f,'/fiyat');await f.waitForTimeout(500);if(await f.locator('.koop-rozet').count()||await f.getByRole('button',{name:'Yeni fiyat'}).count()!==4)throw new Error('kilit kaldı');await kart(f,'Süt yemi').locator('.tank-buyuk',{hasText:'₺815,00'}).waitFor()});
if(er.length)console.log('HATA',er.join('|'));await c.close();}

// ---------- B) Sahte Supabase ----------
const U={id:'00000000-0000-4000-8000-0000000000d1',email:'ciftci@test.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const YEM=[{id:'a1',kooperatif_id:'k1',ad:'Süt yemi',urun:'sut_yemi',birim:'torba',torba_kg:50,fiyat:780,onceki_fiyat:750,guncelleme:new Date(Date.now()-3*3600e3).toISOString(),aktif:true,sira:1},
  {id:'a2',kooperatif_id:'k1',ad:'Saman',urun:null,birim:'balya',torba_kg:null,fiyat:250,onceki_fiyat:null,guncelleme:new Date(Date.now()-86400e3*3).toISOString(),aktif:true,sira:2}];
const FIYAT=[{urun:'sut',fiyat:18,gecerlilik:'2026-01-10',aciklama:null,kaynak:'elle'},{urun:'sut',fiyat:20,gecerlilik:iso(gecenAyD),aciklama:'Test Kooperatifi – süt fiyatı',kaynak:'kooperatif_duyurusu'},
  {urun:'sut_yemi',fiyat:780,gecerlilik:bugun,aciklama:'Test Kooperatifi – Süt yemi',kaynak:'kooperatif_duyurusu',torba_kg:40},{urun:'besi_yemi',fiyat:650,gecerlilik:bugun,aciklama:null,kaynak:'elle'}];
const sayfa=async({bagli=true,kilit=['sut','sut_yemi']}={})=>{const p=await b.newPage({viewport:{width:1280,height:900}});await p.addInitScript(KLASIK);p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));const kayit={kilit:0};
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/rpc/kooperatif_bilgisi')return js(null);
    if(u.pathname==='/rest/v1/rpc/ciftci_kooperatiflerim')return js(bagli?[{uye_id:'u1',kooperatif:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',uye_no:'101',ad:'Ahmet',bagli_sut:true}]:[]);
    if(u.pathname==='/rest/v1/rpc/ciftci_fiyat_kilitleri'){kayit.kilit++;return kilit?js(kilit):js({code:'PGRST202',message:'Could not find the function public.ciftci_fiyat_kilitleri'},404)}
    if(u.pathname==='/rest/v1/kooperatif_yem_fiyatlari')return js(YEM);
    if(u.pathname==='/rest/v1/price_entries')return js(FIYAT);
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk'); // 4.02: düzen seçilmiş
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1')},U);
  return {p,er,kayit}};
const git=async(s,yol)=>{await s.p.goto('http://localhost:5299'+yol);await s.p.getByRole('button',{name:'Şimdi değil'}).click({timeout:3000}).catch(()=>{})};
const bitir=async(s)=>{if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close()};

let s=await sayfa();
await t('Sahte sunucu: kilitler veritabanından okunur (süt ve süt yemi kilitli, besi yemi serbest), süt ay bilgisi yazar',async()=>{await git(s,'/fiyat');
  await kart(s.p,'Süt').locator('.koop-rozet').waitFor();await kart(s.p,'Süt yemi').locator('.koop-rozet').waitFor();
  if(await kart(s.p,'Besi yemi').locator('.koop-rozet').count())throw new Error('besi kilitli');await kart(s.p,'Besi yemi').getByRole('button',{name:'Yeni fiyat'}).waitFor();
  if(!(await kart(s.p,'Süt').innerText()).includes(`${gecenAy} ${gecenAyD.getFullYear()} fiyatı`))throw new Error('ay');
  if(!(await kart(s.p,'Süt yemi').innerText()).includes('40 kg torba')||!(await kart(s.p,'Besi yemi').innerText()).includes('50 kg torba'))throw new Error('torba kg');
  await s.p.locator('.koop-yem-fiyat',{hasText:'Saman'}).waitFor();if(await s.p.locator('.koop-yem-fiyat',{hasText:'Süt yemi'}).count())throw new Error('kart olarak görünen yem ikinci kez kart oldu')});
await bitir(s);
s=await sayfa({kilit:null});
await t('Sahte sunucu: 39. dosya yokken yalnız kooperatifin sattığı torba yemi kilitli (süt serbest)',async()=>{await git(s,'/fiyat');await kart(s.p,'Süt yemi').locator('.koop-rozet').waitFor();
  await s.p.waitForTimeout(500);if(await kart(s.p,'Süt').locator('.koop-rozet').count()||await s.p.locator('.card:not(.koop-yem-fiyat) .koop-rozet').count()!==1)throw new Error('kilit sayısı')});
await bitir(s);
s=await sayfa({bagli:false});
await t('Sahte sunucu: kooperatife bağlı olmayan çiftlik kilit sormaz, fiyatlar serbest',async()=>{await git(s,'/fiyat');await kart(s.p,'Süt').waitFor();await s.p.waitForTimeout(800);
  if(s.kayit.kilit||await s.p.locator('.koop-rozet').count()||await s.p.getByRole('button',{name:'Yeni fiyat'}).count()!==4)throw new Error('kilit')});
await bitir(s);
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
