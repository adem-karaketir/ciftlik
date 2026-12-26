// Kooperatif yem fiyat listesi ve canlı güncelleme (Sürüm 3.90; 4.07: "Diğer" ürünler şeritte kutu + Fiyat sayfasında geçmiş grafiği).
// Bu dosya eski (Klasik) ana paneli sınar: görünüm Klasik başlatılır.
const KLASIK=()=>{try{if(!localStorage.getItem("agrovia_gorunum"))localStorage.setItem("agrovia_gorunum",JSON.stringify({gorunum:"klasik",mod:"acik",gunes:false,renk:"vadi"}))}catch(e){}};
//  A) Deneme modu (vite :5199): aynı tarayıcıda iki sekme – kooperatif fiyatı değiştirir, çiftçinin ana panelinde sayfa yenilenmeden değişir.
//  B) Sahte Supabase (vite :5299): çiftçi ana panelinde kooperatif yem fiyatları; kooperatif panelinde yem ekleme isteği.
// Kullanım: node tests/e2e/koopyem.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};

// ---------- A) Deneme ----------
{const c=await b.newContext({viewport:{width:1280,height:900}});await c.addInitScript(KLASIK);const er=[];
await c.addInitScript(()=>{try{localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.removeItem('agrovia_demo_koop_yem')}catch{}});
const f=await c.newPage();f.setDefaultTimeout(10000);f.on('pageerror',e=>er.push(e.message));await f.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
await f.goto('http://localhost:5199/giris');await f.getByText('Örnek verilerle incele').click();await f.waitForTimeout(600);
const go=async(p,u)=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(400)};
await t('Deneme: bağlı değilken ana panelde kooperatif kutusu ve Canlı işareti yok',async()=>{await f.getByRole('heading',{name:'Güncel rakamlar'}).waitFor();if(await f.locator('.tick-koop').count()||await f.locator('.rakamlar .canli').count())throw new Error('görünüyor')});
await t('Deneme: davet koduyla bağlanınca şeritte kooperatifin "Diğer" ürünleri (arpa, yonca) kutu olarak ve "Canlı" işareti; torba yemler kendi kutusunda "Kooperatif"',async()=>{await go(f,'/ayarlar?bolum=hepsi');const k=f.locator('.card',{hasText:'Kooperatifim'});
  await k.getByLabel('Davet kodu').fill('k7m-4px');await k.getByRole('button',{name:'Kooperatife bağlan'}).click();await k.getByText('Bağlı').waitFor();
  await go(f,'/');const y=f.locator('.rakamlar');await y.locator('.tick-koop',{hasText:'Yonca balyası'}).waitFor();await y.locator('.canli').waitFor();
  if(await y.locator('.tick-koop').count()!==2)throw new Error('kutu sayısı '+await y.locator('.tick-koop').count());
  if(!/₺\/balya/.test(await y.locator('.tick-koop',{hasText:'Yonca'}).innerText()))throw new Error('birim');
  await y.locator('.tick',{hasText:'Süt yemi'}).getByText(/^Kooperatif •/).waitFor();if(S)await f.locator('.rakamlar').screenshot({path:S+'/koopyem-ciftci.png'})});
const k=await c.newPage();k.setDefaultTimeout(10000);k.on('pageerror',e=>er.push(e.message));
await k.goto('http://localhost:5199/giris');await k.getByText('Kooperatif panelini incele (örnek)').click();
await t('Deneme: kooperatif Özet\'te yem fiyat listesi',async()=>{const y=k.locator('.card',{hasText:'Yem fiyatları'});await y.getByText('Süt yemi 19 protein').waitFor();
  if(await y.locator('.koop-yem-liste li').count()!==5)throw new Error('sayı');if(S)await y.screenshot({path:S+'/koopyem-koop.png'})});
await t('Deneme: kooperatif fiyatı değiştirir → çiftçinin ana panelinde sayfa yenilenmeden değişir ve vurgulanır',async()=>{const y=k.locator('.card',{hasText:'Yem fiyatları'});
  await y.getByRole('button',{name:'Süt yemi 19 protein fiyatını değiştir'}).click();const d=k.locator('.sheet.show');await d.getByLabel(/Fiyat/).fill('815');if(S)await d.screenshot({path:S+'/koopyem-form.png'});
  await d.getByRole('button',{name:'Kaydet'}).click();await k.getByText('Süt yemi 19 protein fiyatı güncellendi').waitFor();await y.getByText('₺815').waitFor();await y.getByText('az önce').first().waitFor();
  const r=f.locator('.rakamlar .tick',{hasText:'Süt yemi'});await r.getByText('₺815,00').waitFor();await f.locator('.rakamlar .tick.yeni',{hasText:'Süt yemi'}).waitFor();await f.getByText(/Kooperatifi fiyatı güncelledi\./).waitFor();
  if(S)await f.locator('.rakamlar').screenshot({path:S+'/koopyem-canli.png'})});
await t('Deneme: kooperatif yonca fiyatını değiştirir → şeritteki yonca kutusu değişir, vurgulanır, değişim oku',async()=>{const y=k.locator('.card',{hasText:'Yem fiyatları'});
  await y.getByRole('button',{name:'Yonca balyası fiyatını değiştir'}).click();const d=k.locator('.sheet.show');await d.getByLabel(/Fiyat/).fill('374');await d.getByRole('button',{name:'Kaydet'}).click();
  await k.getByText('Yonca balyası fiyatı güncellendi').waitFor();const r=f.locator('.tick-koop',{hasText:'Yonca'});await r.getByText('₺374,00').waitFor();await f.locator('.tick-koop.yeni',{hasText:'Yonca'}).waitFor();
  if(!/▲ %10/.test(await r.innerText()))throw new Error('değişim: '+await r.innerText())});
await t('Deneme: yonca kutusuna dokununca Fiyat sayfasında yonca kartı: Kooperatif rozeti, geçmiş grafiği ve son değişiklikler',async()=>{await f.locator('.tick-koop',{hasText:'Yonca'}).click();
  const c=f.locator('.koop-yem-fiyat',{hasText:'Yonca balyası'});await c.waitFor();await c.locator('.koop-rozet').waitFor();await c.locator('svg[role="img"], svg').first().waitFor();
  if(!new URL(f.url()).hash.startsWith('#ky-'))throw new Error('adres '+f.url());if(!/₺374,00/.test(await c.innerText()))throw new Error('son değişiklik listede yok');
  if(await f.locator('.koop-yem-fiyat').count()!==2)throw new Error('kart sayısı '+await f.locator('.koop-yem-fiyat').count());
  if(await f.locator('.koop-yem-fiyat',{hasText:'Süt yemi 19'}).count())throw new Error('torba yem ikinci kez kart oldu');if(S)await c.screenshot({path:S+'/koopyem-yonca-gecmis.png'});await go(f,'/')});
await t('Deneme: kooperatif yem ekler ve satıştan kaldırır; çiftçi yalnız satıştakileri görür',async()=>{const y=k.locator('.card',{hasText:'Yem fiyatları'});
  await y.getByRole('button',{name:'Yem ekle'}).click();const d=k.locator('.sheet.show');await d.getByLabel('Yemin adı').fill('Mısır silajı');await d.getByRole('button',{name:'Kilo'}).click();await d.getByLabel(/Fiyat/).fill('3,2');
  await d.getByRole('button',{name:'Ekle'}).click();await k.getByText('Mısır silajı eklendi').waitFor();await f.locator('.tick-koop',{hasText:'Mısır silajı'}).waitFor();
  await y.getByRole('button',{name:'Yonca balyası fiyatını değiştir'}).click();await d.locator('label.toggle',{hasText:'Satışta'}).locator('button').click();await d.getByRole('button',{name:'Kaydet'}).click();await k.waitForTimeout(500);
  await f.waitForFunction(()=>![...document.querySelectorAll('.tick-koop')].some(l=>l.textContent.includes('Yonca balyası')));if(!await y.locator('li.pasif',{hasText:'Yonca'}).count())throw new Error('pasif değil')});
await t('Deneme: aynı yem türü ikinci kez eklenemez; kaldırılan kalem çiftçiden de kalkar',async()=>{const y=k.locator('.card',{hasText:'Yem fiyatları'});
  await y.getByRole('button',{name:'Yem ekle'}).click();const d=k.locator('.sheet.show');await d.getByLabel('Yemin adı').fill('Süt yemi 21');await d.getByLabel(/Fiyat/).fill('900');await d.getByRole('button',{name:'Süt yemi',exact:true}).click();
  await d.getByRole('button',{name:'Ekle'}).click();await d.getByText('Bu yem türü listede zaten var.').waitFor();await k.keyboard.press('Escape');await k.getByRole('button',{name:'Kapat, silinsin'}).click();await k.waitForTimeout(300);
  await y.getByRole('button',{name:'Mısır silajı fiyatını değiştir'}).click();await d.getByRole('button',{name:'Listeden kaldır'}).click();await d.getByRole('button',{name:'Evet, kaldır'}).click();
  await k.getByText('Mısır silajı listeden kaldırıldı').waitFor();await f.waitForFunction(()=>![...document.querySelectorAll('.tick-koop')].some(l=>l.textContent.includes('Mısır silajı')))});
if(er.length)console.log('HATA',er.join('|'));await c.close();}

// ---------- B) Sahte Supabase ----------
const U={id:'00000000-0000-4000-8000-0000000000d1',email:'ciftci@test.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const YEM=[{id:'a1',kooperatif_id:'k1',ad:'Süt yemi',urun:'sut_yemi',birim:'torba',torba_kg:50,fiyat:780,onceki_fiyat:750,guncelleme:new Date(Date.now()-3*3600e3).toISOString(),aktif:true,sira:1},
  {id:'a2',kooperatif_id:'k1',ad:'Saman',urun:null,birim:'balya',torba_kg:null,fiyat:250,onceki_fiyat:null,guncelleme:new Date(Date.now()-86400e3*3).toISOString(),aktif:true,sira:2}];
const sayfa=async({koop=false,yemTablo=true,gecmis=[]}={})=>{const p=await b.newPage({viewport:{width:1280,height:900}});await p.addInitScript(KLASIK);p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));const kayit={yem:[]};
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const m=r.request().method();const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/rpc/kooperatif_bilgisi')return js(koop?{id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici'}:null);
    if(u.pathname==='/rest/v1/rpc/ciftci_kooperatiflerim')return js([{uye_id:'u1',kooperatif:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',uye_no:'101',ad:'Ahmet',bagli_sut:true}]);
    if(u.pathname==='/rest/v1/kooperatif_yem_fiyat_gecmisi'){kayit.gecmisSorgu=u.search;if(!gecmis)return js({code:'PGRST205',message:'Could not find the table'},404);return js(gecmis)}
    if(u.pathname==='/rest/v1/kooperatif_yem_fiyatlari'){if(!yemTablo)return js({code:'PGRST205',message:'Could not find the table'},404);
      if(m==='POST'){kayit.yem.push(r.request().postDataJSON());return js([],201)}return js(YEM)}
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
await t('Sahte sunucu: çiftçinin şeridinde kooperatifin samanı kutu olarak (Kooperatif etiketi, ₺/balya); torba süt yemi ayrı kutu olmaz',async()=>{await git(s,'/');const y=s.p.locator('.rakamlar');
  const r=y.locator('.tick-koop',{hasText:'Saman'});await r.getByText('₺250,00').waitFor();await y.locator('.canli').waitFor();if(!/Kooperatif •/.test(await r.innerText())||!/₺\/balya/.test(await r.innerText()))throw new Error(await r.innerText());
  if(await y.locator('.tick-koop').count()!==1)throw new Error('kutu sayısı')});
await bitir(s);
s=await sayfa({gecmis:[{yem_id:'a2',fiyat:200,zaman:new Date(Date.now()-86400e3*60).toISOString()},{yem_id:'a2',fiyat:230,zaman:new Date(Date.now()-86400e3*25).toISOString()}]});
await t('Sahte sunucu: Fiyat sayfasında saman kartı veritabanındaki geçmişle grafik ve son değişiklikler; geçmiş 13 ayla sınırlı istenir',async()=>{await git(s,'/fiyat');
  const c=s.p.locator('.koop-yem-fiyat',{hasText:'Saman'});await c.waitFor();await c.getByText('Son 13 hafta').waitFor();const m=await c.innerText();
  if(!/₺200,00/.test(m)||!/₺230,00/.test(m))throw new Error(m);if(!s.kayit.gecmisSorgu||!/zaman=gte\./.test(s.kayit.gecmisSorgu))throw new Error('sorgu '+s.kayit.gecmisSorgu)});
await bitir(s);
s=await sayfa({gecmis:null});
await t('Sahte sunucu: 46. dosya yokken saman kartı yalnız güncel fiyatla görünür, hata yok',async()=>{await git(s,'/fiyat');const c=s.p.locator('.koop-yem-fiyat',{hasText:'Saman'});await c.getByText('₺250',{exact:false}).first().waitFor();
  await s.p.waitForTimeout(500);if(await c.locator('.muted',{hasText:'Son 1'}).count())throw new Error('grafik çıktı');if(s.er.length)throw new Error(s.er.join('|'))});
await bitir(s);
s=await sayfa({yemTablo:false});
await t('Sahte sunucu: 36. dosya yokken ana panel normal, kooperatif kutusu görünmez',async()=>{await git(s,'/');await s.p.getByRole('heading',{name:'Güncel rakamlar'}).waitFor();await s.p.waitForTimeout(800);if(await s.p.locator('.tick-koop').count())throw new Error('görünüyor')});
await bitir(s);
console.log(`${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
