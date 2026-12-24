// Kullanıcıyı işletmeden çıkarma (Sürüm 3.63). Deneme modu (port 5199) ve sahte Supabase (port 5299; VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299).
// Kullanım: node tests/e2e/kullanicisil.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
// --- Deneme modu: sahip
let p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(8000);let er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
await p.addInitScript(()=>localStorage.setItem('agrovia_rehber_goruldu','1'));
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
await t('Sahip: Yönet › İşletmeden çıkar › onay; kullanıcı listeden kalkar; vazgeç çalışır',async()=>{await p.goto('http://localhost:5199/ayarlar?bolum=hepsi');
  const li=p.locator('.kul-liste li',{hasText:'Mehmet Usta'});await li.getByRole('button',{name:'Yönet'}).click();const d=p.getByRole('dialog');
  await d.getByRole('button',{name:'Pasifleştir'}).waitFor();await d.getByRole('button',{name:'İşletmeden çıkar'}).click();await d.getByText(/Bu işlem geri alınamaz/).waitFor();
  await d.getByRole('button',{name:'Vazgeç'}).click();await d.getByRole('button',{name:'İşletmeden çıkar'}).click();
  if(S)await p.screenshot({path:S+'/kullanici-sil-onay.png'});
  await d.getByRole('button',{name:'Evet, işletmeden çıkar'}).click();await p.getByText('Mehmet Usta (örnek) işletmeden çıkarıldı').waitFor();
  if(await p.locator('.kul-liste li',{hasText:'Mehmet Usta'}).count())throw new Error('listede duruyor');if(await p.locator('.kul-liste li',{hasText:'Hasan Çoban'}).count()!==1)throw new Error('diğeri gitti')});
if(er.length)console.log('HATA',er.join('|'));await p.close();

// --- Sahte Supabase: yönetici
const U={id:'00000000-0000-4000-8000-0000000000y1',email:'yon@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const L=[{user_id:'s1',ad_soyad:'Sahip Bey',rol:'sahip',aktif:true,kullanici_adi:null,eposta:'sahip@ornek.test',son_giris:null,ben:false,son_gorulme:null,silindi:false},
  {user_id:U.id,ad_soyad:'Yönetici Ayşe',rol:'yonetici',aktif:true,kullanici_adi:'ayse',eposta:null,son_giris:null,ben:true,son_gorulme:null,silindi:false},
  {user_id:'y2',ad_soyad:'Diğer Yönetici',rol:'yonetici',aktif:true,kullanici_adi:'diger',eposta:null,son_giris:null,ben:false,son_gorulme:null,silindi:false},
  {user_id:'p1',ad_soyad:'Personel Ali',rol:'personel',aktif:true,kullanici_adi:'ali',eposta:null,son_giris:null,ben:false,son_gorulme:null,silindi:false},
  {user_id:'p0',ad_soyad:'Eski Personel',rol:'personel',aktif:false,kullanici_adi:null,eposta:null,son_giris:null,ben:false,son_gorulme:null,silindi:true}];
const sayfa=async({liste=L,sil='ok'}={})=>{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(8000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const y={sil:null};let silindi=false;
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'yonetici',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/rpc/personel_listesi')return liste?js(silindi?liste.map(k=>k.user_id==='p1'?{...k,aktif:false,silindi:true}:k):liste):js({code:'42501',message:'Kullanıcı listesini yalnız işletme sahibi görür.'},403);
    if(u.pathname==='/rest/v1/rpc/personel_sil'){y.sil=r.request().postDataJSON();if(sil==='yok')return js({code:'PGRST202',message:'Could not find the function public.personel_sil(p_farm, p_user)'},404);silindi=true;return js(null)}
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1')},U);
  await p.goto('http://localhost:5299/ayarlar?bolum=hepsi');await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:3000}).catch(()=>{});return {p,er,y}};
let s=await sayfa();
await t('Yönetici: listeyi görür, çıkarılanı görmez; yalnız personelde Yönet; yalnız "İşletmeden çıkar"; doğru RPC',async()=>{const k=s.p.locator('.kul-liste');await k.getByText('Personel Ali').waitFor();
  if(await k.getByText('Eski Personel').count())throw new Error('çıkarılan listede');if(await s.p.getByRole('button',{name:'Personel ekle'}).count())throw new Error('personel ekle var');
  if(await k.getByRole('button',{name:'Yönet'}).count()!==1)throw new Error('Yönet sayısı '+await k.getByRole('button',{name:'Yönet'}).count());
  await k.locator('li',{hasText:'Personel Ali'}).getByRole('button',{name:'Yönet'}).click();const d=s.p.getByRole('dialog');
  for(const ad of ['Pasifleştir',/Şifresini sıfırla/,/yap$/])if(await d.getByRole('button',{name:ad}).count())throw new Error('sahip düğmesi: '+ad);
  await d.getByRole('button',{name:'İşletmeden çıkar'}).click();if(await d.getByText(/Pasifleştir/).count())throw new Error('pasif önerisi yöneticiye');
  await d.getByRole('button',{name:'Evet, işletmeden çıkar'}).click();await s.p.getByText('Personel Ali işletmeden çıkarıldı').waitFor();
  if(s.y.sil?.p_farm!=='f1'||s.y.sil?.p_user!=='p1')throw new Error(JSON.stringify(s.y.sil));
  await s.p.waitForTimeout(300);if(await s.p.locator('.kul-liste li',{hasText:'Personel Ali'}).count())throw new Error('listede kaldı');
  if(S)await s.p.screenshot({path:S+'/kullanici-yonetici.png'})});
await s.p.close();
s=await sayfa({sil:'yok'});
await t('SQL eki yokken: "SQL eki gerekli" mesajı',async()=>{await s.p.locator('.kul-liste li',{hasText:'Personel Ali'}).getByRole('button',{name:'Yönet'}).click();const d=s.p.getByRole('dialog');
  await d.getByRole('button',{name:'İşletmeden çıkar'}).click();await d.getByRole('button',{name:'Evet, işletmeden çıkar'}).click();await d.getByText(/20261228000001_kullanici_sil\.sql/).waitFor()});
await s.p.close();
s=await sayfa({liste:null});
await t('Yönetici, liste eki yokken Kullanıcılar kartını hiç görmez',async()=>{await s.p.getByText('Uygulama ve işletme').waitFor();await s.p.waitForTimeout(800);
  if(await s.p.getByText('Kullanıcılar',{exact:true}).count())throw new Error('kart görünüyor');if(s.er.length)throw new Error(s.er.join('|'))});
await s.p.close();
console.log(`${ok} geçti, ${fail} kaldı`);await b.close()})();
