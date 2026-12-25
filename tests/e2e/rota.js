// Süt toplama rotaları (Sürüm 3.99).
//  A) Deneme modu (vite :5199): yönetici Rotalar sekmesi (liste, bugünkü ilerleme, toplayıcıya göre süzme, rotasız üyeler),
//     rota ekleme (seçili günler), durak ekleme (köy köy, başka rotadan taşıma), sıra değiştirme, çıkarma, harita, geçmiş,
//     silme; toplayıcı önizlemesinde "Bugünkü rotalarım", Toplamaya başla → Süt alımı rota sırasıyla, sıradaki durak, Bitir.
//  B) Sahte Supabase (vite :5299): 42. dosya yokken not çıkar, Süt alımı eskisi gibi; yönetici rota kaydı ve durak listesi
//     doğru parametrelerle gider; toplayıcı kendi rotasını başlatır (koop_sefer), rotadan süt girer, bitirir.
// Kullanım: node tests/e2e/rota.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
const koopGit=async(n,ad)=>{const l=n.getByRole('link',{name:ad});if(!(await l.isVisible()))await n.getByRole('button',{name:'Diğer'}).click();await l.click()};
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0],(e.stack.match(/rota\.c?js:(\d+)/)||[])[1]||'')}};
const iso=(d)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const bugun=iso(new Date());
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mPk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');
const karo=async(p)=>{await p.route('https://router.project-osrm.org/**',r=>r.fulfill({status:503}));return p.route('https://tile.openstreetmap.org/**',r=>r.fulfill({status:200,contentType:'image/png',body:PNG}))};
const kart=(p,ad)=>p.locator('.card',{has:p.locator('h2',{hasText:ad})}).first();
const rotaKart=(p,ad)=>p.getByRole('button',{name:ad+' rotasını aç'});
const demoAc=async()=>{const c=await b.newContext({viewport:{width:390,height:844}});const er=[];
  await c.addInitScript(()=>{try{localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}catch{}});
  const p=await c.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await karo(p);
  await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.waitForTimeout(600);return {c,p,er}};
const sekme=(p)=>p.getByRole('navigation',{name:'Kooperatif bölümleri'});

// ---------- A) Deneme: yönetici ----------
{const {c,p,er}=await demoAc();
await t('Deneme (4.41): yöneticinin Özet\'inde "Bugünkü toplama" haritası – 3 rota, 10 durak, her rotanın km\'si, Rotalar bağlantısı',async()=>{
  if(await p.locator('.rotalar-harita-kart').count())throw new Error('harita kapalı başlamadı');await p.getByRole('button',{name:'Rotaları haritada göster'}).click();
  const k=p.locator('.rotalar-harita-kart');await k.locator('.leaflet-container').waitFor();await k.getByText('Bugünkü toplama – rotalar ve yol').waitFor();
  await k.locator('.rota-durak-isaret').nth(9).waitFor();if(await k.locator('.rota-durak-isaret').count()!==10)throw new Error('durak sayısı');
  const km=k.locator('.rotalar-km-liste li');if(await km.count()!==3)throw new Error('km satırı '+await km.count());
  await km.filter({hasText:'Karapınar'}).getByText(/~\d+,\d km \(düz\)/).waitFor();await km.filter({hasText:'Yeşilova merkez'}).getByText('Bitti').waitFor();
  await k.getByRole('button',{name:/Karapınar/}).click();await k.getByText(/Karapınar • .*3\/4 durak/).waitFor();
  if(S)await p.screenshot({path:S+'/rota-ozet-harita.png',fullPage:true});
  await k.getByRole('button',{name:'Rotalar →'}).click();await p.getByRole('heading',{name:'Rotalar'}).waitFor();
  await sekme(p).getByRole('link',{name:'Özet'}).click();await p.getByRole('button',{name:'Rotaları haritada göster'}).waitFor()});
await t('Deneme: Rotalar sekmesi – 3 rota, istatistikler, bugünkü ilerleme (Yeşilova merkez tamam, Karapınar 3/4 ve sıradaki durak)',async()=>{
  await koopGit(sekme(p),'Rotalar');await p.getByRole('heading',{name:'Rotalar'}).waitFor();
  for(const a of ['Yeşilova merkez','Yeşilova yayla','Karapınar'])await rotaKart(p,a).waitFor();
  const st=await p.locator('.yonetim-kutular').innerText();if(!/Rotalarda\s*10/.test(st)||!/Rotasız üye\s*4/.test(st))throw new Error('istatistik '+st.replace(/\n/g,' '));
  await rotaKart(p,'Yeşilova merkez').getByText('Tamamlandı').waitFor();await rotaKart(p,'Yeşilova merkez').getByText('4/4').waitFor();
  await rotaKart(p,'Karapınar').getByText('3/4').waitFor();await rotaKart(p,'Karapınar').getByText(/sıradaki: Osman Polat/).waitFor();
  await rotaKart(p,'Karapınar').getByText(/~\d+,\d km planlı/).waitFor();
  if(await rotaKart(p,'Yeşilova yayla').locator('.rota-mini i').count()!==7)throw new Error('7 günlük çubuk yok');
  if(S)await p.screenshot({path:S+'/rota-liste.png',fullPage:true})});
await t('Deneme: Rotaların haritası – 3 rota kendi renginde, 10 durak; rotaya dokununca öne çıkar, "Rotayı aç" rotayı açar',async()=>{
  const k=p.locator('.rotalar-harita-kart');await k.locator('.leaflet-container').waitFor();
  const ch=k.locator('.rotalar-harita-cips .chip');if(await ch.count()!==3)throw new Error('rota çipi '+await ch.count());
  await k.locator('.rota-durak-isaret').nth(9).waitFor();if(await k.locator('.rota-durak-isaret').count()!==10)throw new Error('durak sayısı');
  const renkler=new Set(await ch.locator('.konum-nokta').evaluateAll((L)=>L.map((e)=>getComputedStyle(e).backgroundColor)));if(renkler.size!==3)throw new Error('renkler aynı');
  await k.getByRole('button',{name:/Karapınar/}).click();await k.getByText(/Karapınar • .*3\/4 durak/).waitFor();
  if(await k.locator('.rota-durak-isaret.soluk').count()!==6)throw new Error('öteki rotalar soluklaşmadı');
  await k.getByRole('button',{name:/Karapınar/}).click();await k.getByText('Harita nasıl okunur?').click();await k.getByText('Bir rotaya dokunun',{exact:false}).waitFor();
  if(await k.locator('.rota-durak-isaret.soluk').count())throw new Error('seçim kalkmadı');
  await k.getByRole('button',{name:/Yeşilova yayla/}).click();await k.getByRole('button',{name:'Rotayı aç →'}).click();
  await p.getByRole('heading',{name:/Yeşilova yayla/}).waitFor();if(S)await p.screenshot({path:S+'/rota-harita.png'});
  await p.getByRole('button',{name:'Rotalar'}).first().click();await rotaKart(p,'Karapınar').waitFor()});
await t('Deneme: toplayıcıya göre süzülür; rotasız üyeler listesi açılır',async()=>{
  await p.getByRole('button',{name:/Cemal Uçar \(1\)/}).click();await p.waitForTimeout(200);
  if(await rotaKart(p,'Yeşilova merkez').count())throw new Error('süzülmedi');await rotaKart(p,'Karapınar').waitFor();
  await p.getByRole('button',{name:'Bütün rotalar'}).click();await rotaKart(p,'Yeşilova merkez').waitFor();
  await p.getByRole('button',{name:/Rotasız üye/}).click();const d=p.locator('.sheet.show');
  for(const a of ['Fatma Şahin','Emine Doğan','Ali Öztürk','Hasan Erdoğan'])await d.getByText(a).waitFor();
  await d.getByRole('button',{name:/Kapat/}).first().click();await p.waitForTimeout(300)});
await t('Deneme: rota eklenir (Akşam, seçili günler); gün seçilmezse uyarır; rota sayfası açılır',async()=>{
  await p.getByRole('button',{name:'Rota ekle'}).click();const d=p.locator('.sheet.show');
  await d.getByRole('button',{name:'Rotayı ekle'}).click();await d.getByText('Rotaya bir ad verin.').waitFor();
  await d.getByLabel('Rota adı').fill('Akçaşehir akşam');await d.getByLabel('Süt toplayıcı').selectOption({label:'Cemal Uçar'});
  await d.getByRole('button',{name:'Akşam',exact:true}).click();await d.getByLabel('Ne sıklıkla').selectOption('gunler');
  for(const g of ['Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi','Pazar'])await d.getByRole('button',{name:g,exact:true}).click();
  await d.getByRole('button',{name:'Rotayı ekle'}).click();await d.getByText('En az bir gün seçin.').waitFor();
  await d.getByRole('button',{name:'Pazartesi',exact:true}).click();await d.getByRole('button',{name:'Çarşamba',exact:true}).click();
  await d.getByRole('button',{name:'Rotayı ekle'}).click();await p.getByText('Rota eklendi').waitFor();
  await p.getByRole('heading',{name:'Akçaşehir akşam'}).waitFor();await p.getByText('Cemal Uçar • Akşam • Pzt, Çar').waitFor();
  await kart(p,'Duraklar').getByText('Bu rotada durak yok.',{exact:false}).waitFor()});
await t('Deneme: köyün rotasız üyeleri tek dokunuşla eklenir; sırası oklarla değişir; durak çıkarılır',async()=>{
  await kart(p,'Duraklar').getByRole('button',{name:'Durak ekle'}).click();const d=p.locator('.sheet.show');
  await d.getByRole('group',{name:'Köyün rotasız üyelerini seç'}).getByRole('button',{name:/Akçaşehir/}).click();
  await d.getByRole('button',{name:'Ekle (4)'}).click();await p.getByText('4 durak eklendi').waitFor();
  const L=kart(p,'Duraklar').locator('.rota-duraklar li');await p.waitForTimeout(300);if(await L.count()!==4)throw new Error('durak '+await L.count());
  const ilk=await L.first().locator('.ad b').innerText();
  await kart(p,'Duraklar').getByRole('button',{name:ilk+' aşağı'}).click();await p.getByText('Sıra değişti').waitFor();await p.waitForTimeout(300);
  if(await L.nth(1).locator('.ad b').innerText()!==ilk)throw new Error('sıra değişmedi');
  await kart(p,'Duraklar').getByRole('button',{name:ilk+' rotadan çıkar'}).click();await p.getByText(ilk+' rotadan çıkarıldı').waitFor();await p.waitForTimeout(300);
  if(await L.count()!==3)throw new Error('çıkarılmadı')});
await t('Deneme: başka rotadaki üye taşınır (uyarılarla); eski rotadan düşer',async()=>{
  await kart(p,'Duraklar').getByRole('button',{name:'Durak ekle'}).click();const d=p.locator('.sheet.show');
  await d.getByLabel('Üye ara').fill('Ahmet');await d.locator('.koop-atama li',{hasText:'Ahmet Yılmaz'}).getByRole('checkbox').check();
  await d.getByText(/1 üye başka bir rotada/).waitFor();await d.getByText(/1 üyenin sütünü şu an başka toplayıcı topluyor/).waitFor();
  await d.getByRole('button',{name:'Ekle (1)'}).click();await p.getByText('1 durak eklendi').waitFor();
  await kart(p,'Duraklar').getByText('Ahmet Yılmaz').waitFor();
  await p.getByRole('button',{name:'Rotalar'}).first().click();await rotaKart(p,'Yeşilova merkez').getByText(/^3 durak/).waitFor()});
await t('Deneme: rota sayfasında harita (numaralı duraklar, planlı km), bugün kartı ve 14 günlük geçmiş',async()=>{
  await rotaKart(p,'Karapınar').click();await p.getByRole('heading',{name:'Karapınar'}).waitFor();
  await kart(p,'Bugün').getByText('Yolda',{exact:false}).waitFor();await kart(p,'Bugün').getByText(/Sıradaki durak: Osman Polat/).waitFor();
  await kart(p,'Harita').getByText(/Planlanan yol: ~\d+,\d km/).waitFor();await kart(p,'Harita').locator('.rota-durak-isaret').first().waitFor();
  if(await kart(p,'Harita').locator('.rota-durak-isaret').count()!==4)throw new Error('durak işareti');
  if(await kart(p,'Harita').locator('.rota-durak-isaret.alindi').count()!==3)throw new Error('alındı işareti');
  if(await kart(p,'Son 14 gün').locator('tbody tr').count()!==14)throw new Error('geçmiş satırı');
  if(S)await p.screenshot({path:S+'/rota-detay.png',fullPage:true})});
await t('Deneme: rota düzenlenir (ad) ve silinir; liste güncellenir',async()=>{
  await p.getByRole('button',{name:'Düzenle'}).click();const d=p.locator('.sheet.show');await d.getByLabel('Rota adı').fill('Karapınar sabah');
  await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText('Rota kaydedildi').waitFor();await p.getByRole('heading',{name:'Karapınar sabah'}).waitFor();
  await p.getByRole('button',{name:'Düzenle'}).click();await d.getByRole('button',{name:'Rotayı sil'}).click();await d.getByRole('button',{name:'Evet, sil'}).click();
  await p.getByText('Rota silindi').waitFor();await p.getByRole('heading',{name:'Rotalar'}).waitFor();if(await rotaKart(p,'Karapınar sabah').count())throw new Error('silinmedi');
  if(!/Rotasız üye\s*5/.test(await p.locator('.yonetim-kutular').innerText()))throw new Error('rotasız sayısı')});
if(er.length)console.log('HATA',er.join('|'));await c.close();}

// ---------- A2) Deneme: toplayıcı önizlemesi ----------
{const {c,p,er}=await demoAc();
await t('Deneme (önizleme): toplayıcı Özet\'te "Bugünkü rotalarım" – kendi 2 rotası, başkasınınki yok',async()=>{
  await koopGit(sekme(p),'Çalışanlar');await p.locator('main').getByText('Serkan Aksoy').first().click();
  await p.locator('.sheet.show').getByRole('button',{name:'Ekranını önizle'}).click();await p.getByRole('heading',{name:/^Merhaba/}).waitFor();
  if(await sekme(p).getByRole('link',{name:'Rotalar'}).count())throw new Error('toplayıcıda Rotalar sekmesi');
const K=kart(p,'Bugünkü rotalarım');await K.getByText('Yeşilova merkez').waitFor();await K.getByText('Yeşilova yayla').waitFor();
  if(await K.getByText('Karapınar').count())throw new Error('başkasının rotası');await K.getByText('İlk durak: Zeynep Aydın',{exact:false}).waitFor();
  // Sürüm 4.41: her rotanın kartında küçük harita, duraklar ve rota km'si (OSRM yoksa düz mesafe)
  await K.locator('.rota-mini-harita .leaflet-container').nth(1).waitFor();if(await K.locator('.rota-mini-harita').count()!==2)throw new Error('mini harita');
  await K.locator('li',{hasText:'Yeşilova merkez'}).locator('.rota-durak-isaret').nth(3).waitFor();await K.locator('li',{hasText:'Yeşilova merkez'}).getByText(/Rota: ~\d+,\d km \(düz mesafe\)/).waitFor();
  if(S)await p.screenshot({path:S+'/rota-toplayici.png',fullPage:true})});
await t('Deneme (önizleme): Toplamaya başla → Süt alımı rota sırasıyla, ilk durak "Sıradaki"; süt girilince sıradaki ilerler; Bitir',async()=>{
  const K=kart(p,'Bugünkü rotalarım');const li=K.locator('li',{hasText:'Yeşilova yayla'});await li.getByRole('button',{name:'Toplamaya başla'}).click();
  await p.getByText('Yeşilova yayla: toplama başladı').waitFor();await p.getByRole('heading',{name:'Süt alımı'}).waitFor();
  if(await p.getByLabel('Rota').inputValue()!=='r2')throw new Error('rota seçilmedi');
  const R=p.locator('.koop-tablo tbody tr');if(await R.count()!==2)throw new Error('satır '+await R.count());
  if(!/Zeynep Aydın/.test(await R.first().innerText())||!/Sıradaki/.test(await R.first().innerText()))throw new Error('ilk durak');
  await p.locator('.rota-sut-cubuk').getByText('Sıradaki durak:').waitFor();await p.locator('.rota-sut-cubuk').getByRole('button',{name:'Bitir'}).waitFor();
  await p.getByLabel('Zeynep Aydın süt (L)').fill('47');await p.getByRole('button',{name:'Kaydet (1)'}).click();await p.getByText(/süt alımı kaydedildi: 47/).waitFor();
  await p.waitForTimeout(300);if(!/Sıradaki/.test(await R.nth(1).innerText()))throw new Error('sıradaki ilerlemedi');
  await p.locator('.rota-sut-cubuk').getByText('1/2').waitFor();
  await p.locator('.rota-sut-cubuk').getByRole('button',{name:'Bitir'}).click();await p.getByText('Yeşilova yayla: toplama bitti').waitFor();
  await p.locator('.rota-sut-cubuk').getByRole('button',{name:'Toplamaya devam'}).waitFor();
  if(S)await p.screenshot({path:S+'/rota-sut.png',fullPage:true})});
await t('Deneme (önizleme): "Rotasız üyeler" ve "Bütün üyeler" seçimi; Özet\'te rota "Bitti" görünür',async()=>{
  await p.getByLabel('Rota').selectOption('-');await p.waitForTimeout(200);const n=await p.locator('.koop-tablo tbody tr').count();if(n!==0)throw new Error('rotasız '+n);
  await p.getByLabel('Rota').selectOption('');await p.waitForTimeout(200);if(await p.locator('.koop-tablo tbody tr').count()!==6)throw new Error('bütün');
  await sekme(p).getByRole('link',{name:'Özet'}).click();await kart(p,'Bugünkü rotalarım').locator('li',{hasText:'Yeşilova yayla'}).getByText(/Bitti \d\d:\d\d/).waitFor()});
if(er.length)console.log('HATA',er.join('|'));await c.close();}

// ---------- B) Sahte Supabase ----------
const UYELER=[{id:'u1',uye_no:'101',ad:'Ahmet Yılmaz',telefon:null,koy:'Yeşilova',aktif:true,farm_id:null,davet_kodu:'AAA-111',toplayici_id:'c1'},
  {id:'u2',uye_no:'102',ad:'Mehmet Kaya',telefon:null,koy:'Yeşilova',aktif:true,farm_id:null,davet_kodu:'AAA-112',toplayici_id:'c1'},
  {id:'u3',uye_no:'103',ad:'Ayşe Demir',telefon:null,koy:'Karapınar',aktif:true,farm_id:null,davet_kodu:'AAA-113',toplayici_id:null}];
const CALISANLAR=[{id:'c0',ad:'Ayşe Yönetici',telefon:null,rol:'yonetici',aktif:true,ana:true,kullanici_adi:null,eposta:'mudur@koop.test',son_giris:new Date().toISOString(),uye_sayisi:0,bugun_uye:0,bugun_kg:0,son_kayit:null,ben:true},
  {id:'c1',ad:'Serkan Aksoy',telefon:null,rol:'personel',aktif:true,ana:false,kullanici_adi:'serkan.aksoy',eposta:null,son_giris:null,uye_sayisi:2,bugun_uye:0,bugun_kg:0,son_kayit:null,ben:false}];
const YONETICI={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici',calisan_id:'c0',calisan_ad:'Ayşe Yönetici',ana:true};
const TOPLAYICI={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'personel',calisan_id:'c1',calisan_ad:'Serkan Aksoy',ana:false};
const kullanici=(bilgi)=>({id:'00000000-0000-4000-8000-0000000000e9',email:bilgi.rol==='personel'?'serkan.aksoy@personel.agrovia.invalid':'mudur@koop.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}});
const sayfa=async({bilgi,ek=true,uyeler=UYELER})=>{
  const c=await b.newContext({viewport:{width:1280,height:900}});
  const p=await c.newPage();p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));await karo(p);
  const kayit={kaydet:[],durak:[],sefer:[],sut:[],rotalar:{rotalar:[{id:'r1',ad:'Yeşilova sabah',calisan_id:'c1',vakit:'sabah',siklik:'her_gun',gunler:[1,2,3,4,5,6,7],baslangic:bugun,aktif:true,duraklar:['u2','u1']}],seferler:[]}};
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const m=r.request().method();const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});const yok=()=>js({code:'PGRST202',message:'Could not find the function'},404);
    if(u.pathname.startsWith('/auth/v1/user'))return js(kullanici(bilgi));
    if(u.pathname==='/rest/v1/rpc/kooperatif_bilgisi')return js(bilgi);
    if(u.pathname==='/rest/v1/kooperatif_uyeleri'){if(u.searchParams.get('select')?.includes('nokta_lat'))return ek?js([{id:'u1',nokta_lat:37.51,nokta_lng:34.04,nokta_onay:true},{id:'u2',nokta_lat:37.52,nokta_lng:34.06,nokta_onay:true}]):js({code:'42703',message:'column does not exist'},400);
      return js(tek?uyeler[0]:uyeler)}
    if(u.pathname==='/rest/v1/kooperatif_sut'){if(m!=='GET'){kayit.sut.push(r.request().postDataJSON());return js([],201)}return js(kayit.sut.flat().map((x)=>({uye_id:x.uye_id,tarih:x.tarih,kg:x.kg})))}
    if(u.pathname==='/rest/v1/rpc/koop_calisanlar')return js(CALISANLAR);
    if(u.pathname==='/rest/v1/rpc/koop_konum_ben')return js({mesai:{gunler:[1,2,3,4,5,6,7],bas:'06:00',bit:'18:00'},onay:null,mesaide:false,toplayici:bilgi.rol==='personel'});
    if(u.pathname==='/rest/v1/rpc/koop_rotalar'){if(!ek)return yok();return js(kayit.rotalar)}
    if(u.pathname==='/rest/v1/rpc/koop_rota_kaydet'){const g=r.request().postDataJSON();kayit.kaydet.push(g);
      kayit.rotalar.rotalar.push({id:'r9',ad:g.p_ad,calisan_id:g.p_calisan,vakit:g.p_vakit,siklik:g.p_siklik,gunler:g.p_gunler,baslangic:g.p_baslangic,aktif:g.p_aktif,duraklar:[]});return js('r9')}
    if(u.pathname==='/rest/v1/rpc/koop_rota_duraklar'){const g=r.request().postDataJSON();kayit.durak.push(g);const x=kayit.rotalar.rotalar.find((z)=>z.id===g.p_rota);if(x)x.duraklar=g.p_uyeler;return js(null)}
    if(u.pathname==='/rest/v1/rpc/koop_sefer'){const g=r.request().postDataJSON();kayit.sefer.push(g);const S2=kayit.rotalar.seferler;const v=S2.find((z)=>z.rota_id===g.p_rota&&z.tarih===bugun);
      if(v)v.bitis=g.p_basla?null:new Date().toISOString();else S2.push({rota_id:g.p_rota,calisan_id:'c1',tarih:bugun,basla:new Date().toISOString(),bitis:g.p_basla?null:new Date().toISOString()});return js(null)}
    if(u.pathname==='/rest/v1/farm_members')return js(tek?null:[]);
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk'); // 4.02: düzen seçilmiş
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')},kullanici(bilgi));
  return {p,c,er,kayit}};
const bitir=async(s)=>{if(s.er.length)console.log('HATA',s.er.join('|'));await s.c.close()};
const atla=async(p)=>{const x=p.getByRole('button',{name:'Şimdi değil'});try{await x.first().waitFor({timeout:4000});await x.first().click()}catch{}await p.waitForTimeout(300)};

let s=await sayfa({bilgi:YONETICI,ek:false});
await t('Sahte sunucu: 42. dosya yokken Rotalar\'da dosya notu çıkar; Süt alımı rota seçimi olmadan eskisi gibi',async()=>{const p=s.p;
  await p.goto('http://localhost:5299/kooperatif/rotalar');await atla(p);await p.getByText('20270110000001_kooperatif_rota.sql',{exact:false}).waitFor();
  await sekme(p).getByRole('link',{name:'Süt alımı'}).click();await p.getByLabel('Ahmet Yılmaz süt (L)').waitFor();if(await p.getByLabel('Rota').count())throw new Error('rota seçimi var')});
await bitir(s);

s=await sayfa({bilgi:YONETICI});
await t('Sahte sunucu: yönetici rotayı görür (toplama noktalarıyla planlı km); rota ekler ve durak listesi doğru gider',async()=>{const p=s.p;
  await p.goto('http://localhost:5299/kooperatif/rotalar');await atla(p);await rotaKart(p,'Yeşilova sabah').getByText(/2 durak • ~\d+,\d km planlı/).waitFor();
  await p.getByRole('button',{name:'Rota ekle'}).click();const d=p.locator('.sheet.show');await d.getByLabel('Rota adı').fill('Karapınar');
  await d.getByLabel('Süt toplayıcı').selectOption({label:'Serkan Aksoy'});await d.getByLabel('Ne sıklıkla').selectOption('iki_gunde');await d.getByRole('button',{name:'Rotayı ekle'}).click();
  await p.getByRole('heading',{name:'Karapınar'}).waitFor();const g=s.kayit.kaydet[0];
  if(!g||g.p_koop!=='k1'||g.p_id!==null||g.p_calisan!=='c1'||g.p_vakit!=='sabah'||g.p_siklik!=='iki_gunde'||g.p_baslangic!==bugun||g.p_aktif!==true||g.p_gunler.length!==7)throw new Error(JSON.stringify(g));
  await kart(p,'Duraklar').getByRole('button',{name:'Durak ekle'}).click();await d.locator('.koop-atama li',{hasText:'Ayşe Demir'}).getByRole('checkbox').check();
  await d.locator('.koop-atama li',{hasText:'Ahmet Yılmaz'}).getByRole('checkbox').check();await d.getByRole('button',{name:'Ekle (2)'}).click();await p.getByText('2 durak eklendi').waitFor();
  const x=s.kayit.durak[0];if(!x||x.p_rota!=='r9'||JSON.stringify(x.p_uyeler)!=='["u3","u1"]')throw new Error(JSON.stringify(x))});
await bitir(s);

s=await sayfa({bilgi:TOPLAYICI,uyeler:UYELER.slice(0,2)});
await t('Sahte sunucu: toplayıcı rotasını başlatır (koop_sefer), Süt alımı rota sırasıyla açılır, süt girer ve bitirir',async()=>{const p=s.p;
  await p.goto('http://localhost:5299/kooperatif');await atla(p);const K=kart(p,'Bugünkü rotalarım');await K.getByText('Yeşilova sabah').waitFor();await K.getByText('İlk durak: Mehmet Kaya',{exact:false}).waitFor();
  await K.getByRole('button',{name:'Toplamaya başla'}).click();await p.getByText('Yeşilova sabah: toplama başladı').waitFor();
  if(JSON.stringify(s.kayit.sefer[0])!==JSON.stringify({p_koop:'k1',p_rota:'r1',p_basla:true}))throw new Error(JSON.stringify(s.kayit.sefer));
  await p.getByRole('heading',{name:'Süt alımı'}).waitFor();const R=p.locator('.koop-tablo tbody tr');await R.first().filter({hasText:'Mehmet Kaya'}).waitFor();
  await p.getByLabel('Mehmet Kaya süt (L)').fill('180');await p.getByRole('button',{name:'Kaydet (1)'}).click();await p.getByText(/süt alımı kaydedildi/).waitFor();
  await p.locator('.rota-sut-cubuk').getByRole('button',{name:'Bitir'}).click();await p.getByText('Yeşilova sabah: toplama bitti').waitFor();
  if(JSON.stringify(s.kayit.sefer.at(-1))!==JSON.stringify({p_koop:'k1',p_rota:'r1',p_basla:false}))throw new Error(JSON.stringify(s.kayit.sefer))});
await bitir(s);

await b.close();console.log(`${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})();
