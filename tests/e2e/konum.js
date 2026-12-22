// Kooperatif mesai saatleri ve süt toplayıcının konumu (Sürüm 3.97).
//  A) Deneme modu (vite :5199): Çalışanlar'da mesai kartı, mesai düzenleme ve denetimi, örnek güzergâhla konum haritası,
//     toplayıcı seçimi, gün değiştirme.
//  B) Sahte Supabase (vite :5299): yöneticiye kurulumda mesai sorulur ve kaydedilir; 40. dosya yokken sorulmaz ve not
//     çıkar; harita veritabanından gelir. Süt toplayıcı aydınlatmayı onaylar, mesaide konumu gönderilir (ara nokta ve
//     süt kaydı anı), onayını geri alır; mesai dışında konum gönderilmez.
//  C) Sürüm 3.98: üyenin toplama noktası (öneriyi onayla/kaldır, noktayı uzak kaydın yerine taşı), uzak kayıt işareti
//     ve uzak kayıt sınırı – deneme modunda ve sahte sunucuda; 41. dosya yokken not çıkar.
// Kullanım: node tests/e2e/konum.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
const koopGit=async(n,ad)=>{const l=n.getByRole('link',{name:ad});if(!(await l.isVisible()))await n.getByRole('button',{name:'Diğer'}).click();await l.click()};
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const iso=(d)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const bugun=iso(new Date());const bugunGun=((new Date().getDay()+6)%7)+1;
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mPk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const karo=async(p,say)=>p.route('https://tile.openstreetmap.org/**',r=>{say.n++;r.fulfill({status:200,contentType:'image/png',body:PNG})});
const kart=(p,ad)=>p.locator('.card',{has:p.locator('h2',{hasText:ad})}).first();

// ---------- A) Deneme ----------
{const c=await b.newContext({viewport:{width:390,height:844}});const er=[];
await c.addInitScript(()=>{try{localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}catch{}});
const p=await c.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
const k={n:0};await karo(p,k);
const go=async(u)=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(500)};
await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.waitForTimeout(600);
await t('Deneme: Çalışanlar sayfasında mesai saatleri kartı (varsayılan her gün 06:00–20:00) ve toplayıcı listesi',async()=>{await go('/kooperatif/calisanlar');
  await kart(p,'Mesai saatleri').getByText('Her gün, 06:00–20:00').waitFor();
  const L=kart(p,'Konumlar');await L.getByText('Serkan Aksoy').first().waitFor();await L.getByText('Cemal Uçar').first().waitFor()});
await t('Deneme: mesai düzenlenir; bitiş başlangıçtan önceyse uyarır; kaydedilince kart ve "Şu an mesai" güncellenir',async()=>{
  await kart(p,'Mesai saatleri').getByRole('button',{name:'Düzenle'}).click();const d=p.locator('.sheet.show');await d.getByText('Mesai günleri').waitFor();
  await d.getByLabel('Başlangıç').fill('18:00');await d.getByLabel('Bitiş').fill('06:00');await d.getByRole('button',{name:'Kaydet'}).click();await d.getByText('Mesai bitişi başlangıçtan sonra olmalı.').waitFor();
  await d.getByLabel('Başlangıç').fill('00:00');await d.getByLabel('Bitiş').fill('23:59');await d.getByRole('button',{name:'Kaydet'}).click();
  await p.getByText('Mesai saatleri kaydedildi').waitFor();await kart(p,'Mesai saatleri').getByText('Her gün, 00:00–23:59').waitFor();await kart(p,'Mesai saatleri').getByText('Şu an mesai').waitFor()});
await t('Deneme: bugünün örnek güzergâhı haritada çizilir (OpenStreetMap karoları, atıf), toplayıcı başına son konum ve süt kaydı sayısı yazar',async()=>{const L=kart(p,'Konumlar');
  await L.getByText(/Son konum \d\d:\d\d • \d+ nokta/).first().waitFor();await L.locator('.konum-harita .leaflet-interactive').first().waitFor();
  if(await L.locator('.konum-harita .leaflet-interactive').count()<5)throw new Error('işaret az');await L.getByText('OpenStreetMap').waitFor();
  await p.waitForTimeout(500);if(!k.n)throw new Error('karo istenmedi');if(S)await p.screenshot({path:S+'/konum-harita.png',fullPage:true})});
await t('Deneme: toplayıcıya dokununca yalnız onun güzergâhı; "Bütün toplayıcıları göster" ile geri; önceki güne geçilir, bugünden ileri gidilmez',async()=>{const L=kart(p,'Konumlar');
  const once=await L.locator('.konum-harita .leaflet-interactive').count();await L.getByRole('button',{name:/Serkan Aksoy/}).click();
  if(await L.getByRole('button',{name:/Serkan Aksoy/}).getAttribute('aria-pressed')!=='true')throw new Error('seçilmedi');await p.waitForTimeout(400);
  if(await L.locator('.konum-harita .leaflet-interactive').count()>=once)throw new Error('süzülmedi');
  await L.getByRole('button',{name:'Bütün toplayıcıları göster'}).click();await p.waitForTimeout(400);if(await L.locator('.konum-harita .leaflet-interactive').count()!==once)throw new Error('geri gelmedi');
  if(!await L.getByRole('button',{name:'Sonraki gün'}).isDisabled())throw new Error('ileri açık');await L.getByRole('button',{name:'Önceki gün'}).click();
  const d=new Date(Date.now()-86400e3);await L.locator('.konum-gun').getByText(d.toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'})).waitFor()});
await t('Deneme (3.98): dünkü güzergâhta 108 İbrahim Koç\'un süt kaydı "uzak kayıt" (haritada toplama noktaları); 109 Hatice Kurt\'un noktası onay bekler',async()=>{const L=kart(p,'Konumlar');
  await L.getByRole('button',{name:/Serkan Aksoy/}).getByText('1 uzak kayıt').waitFor();
  const N=L.locator('.konum-noktalar');await N.getByText('Bu gün 1 süt kaydı üyenin toplama noktasından uzakta yapıldı.').waitFor();
  await N.getByLabel('Uzak kayıtlar').getByText('108 – İbrahim Koç').waitFor();await N.getByLabel('Uzak kayıtlar').getByText(/noktaya 1,\d km/).waitFor();
  await N.getByLabel('Onay bekleyen toplama noktaları').getByText('109 – Hatice Kurt').waitFor();await N.getByText('6 üyenin toplama noktası onaylı.',{exact:false}).waitFor();
  if(await L.locator('.konum-harita .uye-nokta').count()!==7)throw new Error('toplama noktası işareti '+await L.locator('.konum-harita .uye-nokta').count());
  if(await L.locator('.konum-harita .uye-nokta.oneri').count()!==1)throw new Error('öneri işareti');
  if(S){await L.scrollIntoViewIfNeeded();await p.screenshot({path:S+'/konum-uzak.png',fullPage:true})}});
await t('Deneme (3.98): öneri onaylanır; uzak kaydın yerine nokta taşınınca uzak işareti kalkar; sınır değiştirilir',async()=>{const L=kart(p,'Konumlar');const N=L.locator('.konum-noktalar');
  await N.getByRole('button',{name:'109 – Hatice Kurt toplama noktasını onayla'}).click();await p.getByText('Toplama noktası onaylandı').waitFor();
  await N.getByText('7 üyenin toplama noktası onaylı.',{exact:false}).waitFor();if(await N.getByLabel('Onay bekleyen toplama noktaları').count())throw new Error('öneri kalmış');
  await N.getByRole('button',{name:'Noktayı buraya taşı'}).click();await p.getByText('Toplama noktası bu kaydın yerine taşındı').waitFor();await p.waitForTimeout(300);
  if(await N.getByLabel('Uzak kayıtlar').count())throw new Error('uzak kayıt kalmış');if(await L.getByText('1 uzak kayıt').count())throw new Error('satırda uzak kayıt kalmış');
  await N.getByLabel('Uzak kayıt sınırı').selectOption('500');await p.getByText('Uzak kayıt sınırı 500 m yapıldı').waitFor();
  if(await N.getByLabel('Uzak kayıt sınırı').inputValue()!=='500')throw new Error('sınır')});
if(er.length)console.log('HATA',er.join('|'));await c.close();}

// ---------- B) Sahte Supabase ----------
const UYELER=[{id:'u1',uye_no:'101',ad:'Ahmet Yılmaz',telefon:null,koy:'Yeşilova',aktif:true,farm_id:null,davet_kodu:'AAA-111',toplayici_id:'c1'},
  {id:'u2',uye_no:'102',ad:'Mehmet Kaya',telefon:null,koy:'Yeşilova',aktif:true,farm_id:null,davet_kodu:'AAA-112',toplayici_id:'c1'}];
const CALISANLAR=[{id:'c0',ad:'Ayşe Yönetici',telefon:null,rol:'yonetici',aktif:true,ana:true,kullanici_adi:null,eposta:'mudur@koop.test',son_giris:new Date().toISOString(),uye_sayisi:0,bugun_uye:0,bugun_kg:0,son_kayit:null,ben:true},
  {id:'c1',ad:'Serkan Aksoy',telefon:null,rol:'personel',aktif:true,ana:false,kullanici_adi:'serkan.aksoy',eposta:null,son_giris:null,uye_sayisi:2,bugun_uye:0,bugun_kg:0,son_kayit:null,ben:false}];
const HERGUN={gunler:[1,2,3,4,5,6,7],bas:'00:00',bit:'23:59'};
const YONETICI={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici',calisan_id:'c0',calisan_ad:'Ayşe Yönetici',ana:true};
const TOPLAYICI={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'personel',calisan_id:'c1',calisan_ad:'Serkan Aksoy',ana:false};
const kullanici=(bilgi)=>({id:'00000000-0000-4000-8000-0000000000e9',email:bilgi.rol==='personel'?'serkan.aksoy@personel.agrovia.invalid':'mudur@koop.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}});
const sayfa=async({bilgi,ben,konumlar,ek=true})=>{
  const c=await b.newContext({viewport:{width:1280,height:900},permissions:['geolocation'],geolocation:{latitude:37.5126,longitude:34.0466,accuracy:12}});
  const p=await c.newPage();p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const kayit={mesai:[],onay:[],ekle:[],nokta:[],sinir:[],konumlar:0,durum:{...ben}};const kk={n:0};await karo(p,kk);
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const m=r.request().method();const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});const yok=()=>js({code:'PGRST202',message:'Could not find the function'},404);
    if(u.pathname.startsWith('/auth/v1/user'))return js(kullanici(bilgi));
    if(u.pathname==='/rest/v1/rpc/kooperatif_bilgisi')return js(bilgi);
    if(u.pathname==='/rest/v1/kooperatif_uyeleri')return js(tek?UYELER[0]:UYELER);
    if(u.pathname==='/rest/v1/kooperatif_sut'){if(m!=='GET')return js([],201);return js([])}
    if(u.pathname==='/rest/v1/rpc/koop_calisanlar')return js(CALISANLAR);
    if(u.pathname==='/rest/v1/rpc/koop_konum_ben'){if(!ek)return yok();return js(kayit.durum)}
    if(u.pathname==='/rest/v1/rpc/koop_konumlar'){kayit.konumlar++;if(!ek)return yok();return js(konumlar)}
    if(u.pathname==='/rest/v1/rpc/koop_mesai_kaydet'){const g=r.request().postDataJSON();kayit.mesai.push(g);kayit.durum.mesai={gunler:g.p_gunler,bas:g.p_bas,bit:g.p_bit};return js(null)}
    if(u.pathname==='/rest/v1/rpc/koop_konum_onay'){const g=r.request().postDataJSON();kayit.onay.push(g);kayit.durum.onay=g.p_onay?new Date().toISOString():null;return js(null)}
    if(u.pathname==='/rest/v1/rpc/koop_uye_nokta'){kayit.nokta.push(r.request().postDataJSON());return js(null)}
    if(u.pathname==='/rest/v1/rpc/koop_uzak_sinir_kaydet'){kayit.sinir.push(r.request().postDataJSON());return js(null)}
    if(u.pathname==='/rest/v1/rpc/koop_konum_ekle'){kayit.ekle.push(r.request().postDataJSON());return js('kaydedildi')}
    if(u.pathname==='/rest/v1/farm_members')return js(tek?null:[]);
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk'); // 4.02: düzen seçilmiş (kurulumda sorulmaz)
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')},kullanici(bilgi));
  return {p,c,er,kayit,kk}};
const bitir=async(s)=>{if(s.er.length)console.log('HATA',s.er.join('|'));await s.c.close()};
const sek=(s)=>s.p.getByRole('navigation',{name:'Kooperatif bölümleri'});

let s=await sayfa({bilgi:YONETICI,ben:{mesai:null,onay:null,mesaide:false,toplayici:false},konumlar:{mesai:null,mesaide:false,calisanlar:[{id:'c1',ad:'Serkan Aksoy',aktif:true,onay:null,son:null}],noktalar:[]}});
await t('Sahte sunucu: yönetici ilk girişte kurulumda mesai saatlerini girer (gönderilen günler ve saatler)',async()=>{const p=s.p;await p.goto('http://localhost:5299/kooperatif');
  const d=p.locator('.sheet.show');await d.getByText('Kooperatif kurulumu: mesai saatleri').waitFor();
  await d.getByRole('button',{name:'Cumartesi'}).click();await d.getByRole('button',{name:'Pazar',exact:true}).click();await d.getByLabel('Başlangıç').fill('07:00');await d.getByLabel('Bitiş').fill('18:00');await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText('Mesai saatleri kaydedildi').waitFor();
  const g=s.kayit.mesai[0];if(!g||g.p_koop!=='k1'||JSON.stringify(g.p_gunler)!=='[1,2,3,4,5]'||g.p_bas!=='07:00'||g.p_bit!=='18:00')throw new Error(JSON.stringify(g));
  // kurulumdan sonra başlangıç rehberi önerilir (sırayla, üst üste değil)
  await p.waitForTimeout(600);if(await p.getByText('Kooperatif kurulumu: mesai saatleri').count())throw new Error('kurulum penceresi kapanmadı');
  await p.locator('.sheet.show').getByText('Kooperatif paneline hoş geldiniz!').waitFor();await p.locator('.sheet.show').getByRole('button',{name:'Şimdi değil'}).click();await p.waitForTimeout(400)});
await t('Sahte sunucu: Çalışanlar\'da toplayıcının onay vermediği yazar; konum yoksa açıklama çıkar',async()=>{const p=s.p;await koopGit(sek(s),'Çalışanlar');
  await kart(p,'Konumlar').getByText('Konum onayı vermedi').waitFor();await kart(p,'Konumlar').getByText(/Konum yalnız mesai saatlerinde alınır|Bugün henüz konum gelmedi|Mesai saatleri girilince/).waitFor();
  // 41. dosya yok (cevapta "uyeler" yok): toplama noktası bölümü yerine dosya notu
  await kart(p,'Konumlar').getByText(/20270109000001_kooperatif_toplama_noktasi\.sql \(41\. dosya\)/).waitFor()});
await bitir(s);

const z=(h,mm)=>{const d=new Date();d.setHours(h,mm,0,0);return d.toISOString()};
s=await sayfa({bilgi:YONETICI,ben:{mesai:HERGUN,onay:null,mesaide:true,toplayici:false},konumlar:{mesai:HERGUN,mesaide:true,calisanlar:[{id:'c1',ad:'Serkan Aksoy',aktif:true,onay:z(0,1),son:z(0,30)}],
  noktalar:[{calisan_id:'c1',zaman:z(0,10),lat:37.51,lng:34.04,dogruluk:10,kaynak:'ara',uye:null},{calisan_id:'c1',zaman:z(0,30),lat:37.52,lng:34.06,dogruluk:8,kaynak:'kayit',uye:'102 – Mehmet Kaya',uye_id:'u2',mesafe_m:1640,uzak:true}],
  uyeler:[{id:'u1',ad:'101 – Ahmet Yılmaz',lat:37.505,lng:34.03,onay:false,zaman:z(0,5),toplayici_id:'c1'},{id:'u2',ad:'102 – Mehmet Kaya',lat:37.5348,lng:34.06,onay:true,zaman:z(0,1),toplayici_id:'c1'}]}});
await t('Sahte sunucu: mesai girilmişse kurulum sorulmaz; harita veritabanındaki noktaları gösterir',async()=>{const p=s.p;await p.goto('http://localhost:5299/kooperatif/calisanlar');
  const L=kart(p,'Konumlar');await L.getByText('Son konum 00:30 • 2 nokta • 1 süt kaydı').waitFor();await L.locator('.konum-harita .leaflet-interactive').last().waitFor();
  if(await p.getByText('Kooperatif kurulumu: mesai saatleri').count())throw new Error('kurulum soruldu');await kart(p,'Mesai saatleri').getByText('Her gün, 00:00–23:59').waitFor()});
await t('Sahte sunucu (3.98): uzak kayıt ve onay bekleyen nokta veritabanından gelir; Onayla, Noktayı buraya taşı ve sınır doğru gönderilir',async()=>{const p=s.p;const L=kart(p,'Konumlar');const N=L.locator('.konum-noktalar');
  // başlangıç rehberi önerisi açıldıysa kapatılır
  const hg=p.locator('.sheet.show').getByRole('button',{name:'Şimdi değil'});try{await hg.waitFor({timeout:2500});await hg.click();await p.waitForTimeout(400)}catch{}
  await L.getByRole('button',{name:/Serkan Aksoy/}).getByText('1 uzak kayıt').waitFor();await N.getByLabel('Uzak kayıtlar').getByText(/00:30 • Serkan Aksoy • noktaya 1,6 km/).waitFor();
  await N.getByText('1 üyenin toplama noktası onaylı.',{exact:false}).waitFor();
  if(await L.locator('.konum-harita .uye-nokta').count()!==2)throw new Error('toplama noktası işareti');
  await N.getByRole('button',{name:'101 – Ahmet Yılmaz toplama noktasını onayla'}).click();await p.getByText('Toplama noktası onaylandı').waitFor();
  if(JSON.stringify(s.kayit.nokta[0])!==JSON.stringify({p_koop:'k1',p_uye:'u1',p_lat:37.505,p_lng:34.03}))throw new Error(JSON.stringify(s.kayit.nokta));
  await N.getByRole('button',{name:'Noktayı buraya taşı'}).click();await p.getByText('Toplama noktası bu kaydın yerine taşındı').waitFor();
  if(JSON.stringify(s.kayit.nokta[1])!==JSON.stringify({p_koop:'k1',p_uye:'u2',p_lat:37.52,p_lng:34.06}))throw new Error(JSON.stringify(s.kayit.nokta));
  await N.getByLabel('Uzak kayıt sınırı').selectOption('2000');await p.getByText('Uzak kayıt sınırı 2 km yapıldı').waitFor();
  if(JSON.stringify(s.kayit.sinir[0])!==JSON.stringify({p_koop:'k1',p_metre:2000}))throw new Error(JSON.stringify(s.kayit.sinir))});
await bitir(s);

s=await sayfa({bilgi:YONETICI,ben:{},konumlar:{},ek:false});
await t('Sahte sunucu: 40. dosya yokken kurulum sorulmaz, Çalışanlar\'da dosya notu çıkar',async()=>{const p=s.p;await p.goto('http://localhost:5299/kooperatif/calisanlar');
  await p.getByText(/20270108000001_kooperatif_konum\.sql \(40\. dosya\)/).waitFor();if(await p.getByText('Kooperatif kurulumu: mesai saatleri').count())throw new Error('kurulum soruldu')});
await bitir(s);

s=await sayfa({bilgi:TOPLAYICI,ben:{mesai:HERGUN,onay:null,mesaide:true,toplayici:true}});
await t('Sahte sunucu: toplayıcıya aydınlatma ve onay penceresi açılır; onaylayınca mesaide konumu gönderilir ("paylaşılıyor" şeridi)',async()=>{const p=s.p;await p.goto('http://localhost:5299/kooperatif');
  const d=p.locator('.sheet.show');await d.getByText('yalnız kooperatif yöneticileri').waitFor();await d.getByText(/90 gün sonra/).waitFor();
  await d.getByRole('button',{name:'Okudum, onaylıyorum'}).click();await p.getByText(/Onay verildi/).waitFor();
  if(JSON.stringify(s.kayit.onay[0])!==JSON.stringify({p_koop:'k1',p_onay:true}))throw new Error(JSON.stringify(s.kayit.onay));
  await p.locator('.konum-serit.acik').getByText('Mesai saatinde konumunuz paylaşılıyor').waitFor();await p.locator('.konum-serit.acik').getByText(/son \d\d:\d\d/).waitFor();
  const g=s.kayit.ekle[0];if(!g||g.p_koop!=='k1'||g.p_kaynak!=='ara'||Math.abs(g.p_lat-37.5126)>1e-6||Math.abs(g.p_lng-34.0466)>1e-6||g.p_dogruluk!==12)throw new Error(JSON.stringify(g));
  if(S)await p.screenshot({path:S+'/konum-toplayici.png'})});
await t('Sahte sunucu: süt kaydı anında konum "süt kaydı" olarak üyesiyle gönderilir',async()=>{const p=s.p;await sek(s).getByRole('link',{name:'Süt alımı'}).click();
  await p.getByLabel('Mehmet Kaya süt (L)').fill('40');await p.getByRole('button',{name:'Kaydet (1)'}).click();await p.getByText(/süt alımı kaydedildi/).waitFor();
  await p.waitForTimeout(500);const g=s.kayit.ekle.find(x=>x.p_kaynak==='kayit');if(!g||g.p_uye!=='u2'||Math.abs(g.p_lat-37.5126)>1e-6)throw new Error(JSON.stringify(s.kayit.ekle))});
await t('Sahte sunucu: toplayıcı onayını geri alır; şerit "Konum paylaşımı kapalı" olur ve konum gönderilmez',async()=>{const p=s.p;await p.locator('.konum-serit').click();
  const d=p.locator('.sheet.show');await d.getByRole('button',{name:'Onayı geri al'}).click();await p.getByText(/Onay geri alındı/).waitFor();
  if(JSON.stringify(s.kayit.onay[1])!==JSON.stringify({p_koop:'k1',p_onay:false}))throw new Error(JSON.stringify(s.kayit.onay));
  await p.locator('.konum-serit.bekle').getByText('Konum paylaşımı kapalı.').waitFor();const n=s.kayit.ekle.length;
  await p.getByLabel('Ahmet Yılmaz süt (L)').fill('30');await p.getByRole('button',{name:'Kaydet (1)'}).click();await p.getByText(/süt alımı kaydedildi/).waitFor();await p.waitForTimeout(500);
  if(s.kayit.ekle.length!==n)throw new Error('onaysız konum gönderildi')});
await bitir(s);

s=await sayfa({bilgi:TOPLAYICI,ben:{mesai:{gunler:[(bugunGun%7)+1],bas:'06:00',bit:'18:00'},onay:new Date().toISOString(),mesaide:false,toplayici:true}});
await t('Sahte sunucu: mesai dışında şerit "Mesai dışı" yazar, konum gönderilmez',async()=>{const p=s.p;await p.goto('http://localhost:5299/kooperatif');
  await p.locator('.konum-serit.kapali').getByText('Mesai dışı – konumunuz alınmıyor').waitFor();await p.waitForTimeout(1500);if(s.kayit.ekle.length)throw new Error('konum gönderildi');
  if(await p.locator('.sheet.show').count())throw new Error('onaylıyken pencere açıldı')});
await bitir(s);

console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
