// Yem teslimi (Sürüm 4.00): yönetici götürülecek yemi yazar ve çalışana atar, çalışan "Teslim ettim" der, çiftçi görür.
//  A) Deneme modu (vite :5199): Depo › Götürülecek (örnek gönderiler, atanmamış uyarısı), Yem gönder (götürecek kişi üyenin
//     toplayıcısı olur), kişiyi değiştir, Teslim edildi (bugün teslim edilenler; depo ve cari), iptal; Satışlar'da bekleyen yok.
//  A2) Toplayıcı önizlemesi: Özet'te "Götürülecek yem" (yalnız kendisininki, fiyatsız), Teslim ettim; Süt alımı satırında rozet.
//  A3) Çiftçi (deneme): Yem sayfasında "Kooperatiften gelen yem" – yolda ve teslim edilen; Stoğuma ekle formu doldurur, eklenen düşer.
//  B) Sahte Supabase (vite :5299): 43. dosya yokken Yem gönder dosya notunu yazar, çiftçide kart çıkmaz, toplayıcıda kart yok;
//     dosya varken yönetici gönderisi ve toplayıcı teslimi doğru parametrelerle gider.
// Kullanım: node tests/e2e/yemteslim.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
const koopGit=async(n,ad)=>{const l=n.getByRole('link',{name:ad});if(!(await l.isVisible()))await n.getByRole('button',{name:'Diğer'}).click();await l.click()};
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0],(e.stack.match(/yemteslim\.c?js:(\d+)/)||[])[1]||'')}};
const iso=(d)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const bugun=iso(new Date());
const kart=(p,ad)=>p.locator('.card',{has:p.locator('h2',{hasText:ad})}).first();
const sekme=(p)=>p.getByRole('navigation',{name:'Kooperatif bölümleri'});
const yeni=async(w=390)=>{const c=await b.newContext({viewport:{width:w,height:844}});const er=[];
  await c.addInitScript(()=>{try{localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}catch{}});
  const p=await c.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));return {c,p,er}};
const demoAc=async()=>{const x=await yeni();await x.p.goto('http://localhost:5199/giris');await x.p.getByText('Kooperatif panelini incele (örnek)').click();await x.p.waitForTimeout(600);return x};
const gotur=async(p)=>{await koopGit(sekme(p),'Depo');await p.getByRole('heading',{name:'Depo'}).waitFor();await p.getByRole('button',{name:/^Götürülecek/}).click();await p.waitForTimeout(300)};
const satir=(p,ad)=>p.locator('.gotur-liste li',{hasText:ad});
// Sürüm 4.01: teslim fotoğrafı – tarayıcıda çizilen örnek "ahır kapısı" görüntüsü (JPEG) dosyaya yazılır
const FOTO=require('path').join(require('os').tmpdir(),'agrovia-teslim-foto.jpg');
const fotoYap=async()=>{const c=await b.newContext();const p=await c.newPage();const d=await p.evaluate(()=>{const c=document.createElement('canvas');c.width=640;c.height=480;const x=c.getContext('2d');
  x.fillStyle='#b98a5e';x.fillRect(0,0,640,360);x.fillStyle='#6b4226';x.fillRect(230,120,180,240);x.fillStyle='#8f9a6a';x.fillRect(0,360,640,120);x.fillStyle='#efe6d2';
  for(const [a,y] of [[150,330],[260,330],[370,330],[205,280],[315,280]]){x.fillRect(a,y,100,56)}return c.toDataURL('image/jpeg',0.8)});
  require('fs').writeFileSync(FOTO,Buffer.from(d.split(',')[1],'base64'));await c.close()};
const fotoSec=async(d)=>{await d.locator('input[type=file]').setInputFiles(FOTO);await d.locator('img.teslim-foto').waitFor()};

// ---------- A) Deneme: yönetici ----------
{const {c,p,er}=await demoAc();
await t('Deneme: Depo › Götürülecek (4) – gün, köy ve götürecek kişi; atanmamış gönderi uyarısı',async()=>{
  await gotur(p);if(!/Götürülecek \(4\)/.test(await p.getByRole('button',{name:/^Götürülecek/}).innerText()))throw new Error('sayı');
  if(await p.locator('.gotur-liste li').count()!==4)throw new Error('satır');
  await satir(p,'Ahmet Yılmaz').getByText('Bugün').waitFor();await satir(p,'Ahmet Yılmaz').getByText('5 torba Süt yemi 19 protein • Yeşilova').waitFor();await satir(p,'Ahmet Yılmaz').getByText('Serkan').waitFor();
  await satir(p,'Mehmet Kaya').getByText('Yarın').waitFor();await satir(p,'Ayşe Demir').getByText('Cemal').waitFor();await satir(p,'Hatice Kurt').getByText('Kimse').waitFor();
  await p.getByText('1 gönderiye götürecek kişi seçilmedi.').waitFor();await p.getByRole('button',{name:'Yem gönder'}).first().waitFor();
  if(S)await p.screenshot({path:S+'/yemteslim-liste.png',fullPage:true})});
await t('Deneme: Yem gönder – götürecek kişi üyenin toplayıcısı gelir; kaydedince listeye eklenir (depo değişmez)',async()=>{
  await koopGit(sekme(p),'Depo');const stok0=await p.locator('.depo-liste li',{hasText:'Süt yemi 19 protein'}).locator('.stok b').innerText();
  await p.getByRole('button',{name:/^Götürülecek/}).click();await p.getByRole('button',{name:'Yem gönder'}).first().click();const d=p.locator('.sheet.show');
  await d.getByRole('button',{name:'Götürülecek olarak kaydet'}).click();await d.getByText('Üyeyi seçin.').waitFor();
  await d.getByLabel('Üye').selectOption({label:'104 – Mustafa Çelik (Yeşilova)'});await d.getByLabel('Yem',{exact:true}).selectOption({label:'Süt yemi 19 protein – ₺785,00 / torba'});
  if(await d.getByLabel('Kim götürecek').inputValue()!=='c1')throw new Error('toplayıcı gelmedi');
  await d.getByLabel('Kaç torba').fill('3');await d.getByText('₺2.355,00').waitFor();
  if(S)await p.screenshot({path:S+'/yemteslim-form.png'});
  await d.getByRole('button',{name:'Götürülecek olarak kaydet'}).click();await p.getByText('Mustafa Çelik: 3 torba Süt yemi 19 protein götürülecek (Serkan Aksoy)').waitFor();
  await satir(p,'Mustafa Çelik').waitFor();if(await p.locator('.gotur-liste li').count()!==5)throw new Error('eklenmedi');
  await p.getByRole('button',{name:'Stok'}).click();if(await p.locator('.depo-liste li',{hasText:'Süt yemi 19 protein'}).locator('.stok b').innerText()!==stok0)throw new Error('stok değişti')});
await t('Deneme: götürecek kişi değiştirilir (atanmamış uyarısı kalkar)',async()=>{
  await p.getByRole('button',{name:/^Götürülecek/}).click();await satir(p,'Hatice Kurt').click();const d=p.locator('.sheet.show');
  await d.getByLabel('Kim götürecek').selectOption({label:'Cemal Uçar'});await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText('Cemal Uçar götürecek').waitFor();
  await satir(p,'Hatice Kurt').getByText('Cemal').waitFor();if(await p.getByText('gönderiye götürecek kişi seçilmedi').count())throw new Error('uyarı kalmadı')});
await t('Deneme: Teslim edildi – listeden düşer, "Bugün teslim edilenler"de görünür; depodan düşer ve Satışlar\'a geçer',async()=>{
  await p.getByRole('button',{name:'Stok'}).click();const st=async()=>Number((await p.locator('.depo-liste li',{hasText:'Süt yemi 19 protein'}).locator('.stok b').innerText()).replace(/\./g,'').replace(',','.'));const s0=await st();
  await p.getByRole('button',{name:/^Götürülecek/}).click();await satir(p,'Ahmet Yılmaz').click();const d=p.locator('.sheet.show');await d.getByText('Ahır kapısına bırakılacak').waitFor();
  await d.getByRole('button',{name:'Teslim edildi'}).click();await p.getByText('Ahmet Yılmaz: 5 torba Süt yemi 19 protein teslim edildi').waitFor();
  if(await satir(p,'Ahmet Yılmaz').count())throw new Error('listede kaldı');  await p.locator('h3',{hasText:'Bugün teslim edilenler'}).waitFor();await p.locator('.depo-satislar li',{hasText:'Ahmet Yılmaz'}).getByText('Teslim').waitFor();
  await p.getByRole('button',{name:'Stok'}).click();if(await st()!==s0-5)throw new Error('stok '+s0+' → '+await st());
  await p.getByRole('button',{name:'Satışlar'}).click();await p.locator('.depo-satislar li',{hasText:'Ahmet Yılmaz'}).filter({hasText:'5 torba'}).first().waitFor();
  if(await p.locator('.depo-satislar li',{hasText:'Mustafa Çelik'}).filter({hasText:'3 torba'}).count())throw new Error('bekleyen Satışlar\'da')});
await t('Deneme: bekleyen gönderi gerekçeyle iptal edilir',async()=>{
  await p.getByRole('button',{name:/^Götürülecek/}).click();await satir(p,'Mustafa Çelik').click();const d=p.locator('.sheet.show');
  await d.getByRole('button',{name:'Gönderiyi iptal et'}).click();await d.getByRole('button',{name:'İptal et'}).click();await d.getByText('İptal gerekçesini yazın.').waitFor();
  await d.getByLabel('İptal gerekçesi').fill('Üye vazgeçti');await d.getByRole('button',{name:'İptal et'}).click();await p.getByText('Gönderi iptal edildi').waitFor();
  if(await satir(p,'Mustafa Çelik').count())throw new Error('iptal listede')});
if(er.length)console.log('HATA',er.join('|'));await c.close();}

// ---------- A2) Deneme: toplayıcı önizlemesi ----------
await fotoYap();
{const {c,p,er}=await demoAc();
await t('Deneme (önizleme): Özet\'te "Götürülecek yem" – yalnız kendisine atananlar, fiyat yok',async()=>{
  await koopGit(sekme(p),'Çalışanlar');await p.locator('main').getByText('Serkan Aksoy').first().click();
  await p.locator('.sheet.show').getByRole('button',{name:'Ekranını önizle'}).click();await p.getByRole('heading',{name:/^Merhaba/}).waitFor();await p.getByRole('navigation',{name:'Kooperatif bölümleri'}).getByRole('link',{name:'Süt alımı'}).click();await p.getByRole('heading',{name:'Süt alımı'}).waitFor();
  await sekme(p).getByRole('link',{name:'Özet'}).click();const K=kart(p,'Götürülecek yem');await K.locator('li',{hasText:'Ahmet Yılmaz'}).waitFor();await K.locator('li',{hasText:'Mehmet Kaya'}).waitFor();
  if(await K.getByText('Ayşe Demir').count()||await K.getByText('Hatice Kurt').count())throw new Error('başkasının teslimi');
  if(/₺/.test(await K.innerText()))throw new Error('fiyat görünüyor');await K.getByText('5 torba Süt yemi 19 protein (50 kg)').waitFor();
  if(S)await p.screenshot({path:S+'/yemteslim-toplayici.png',fullPage:true})});
await t('Deneme (önizleme): Teslim ettim → onay → karttan düşer, "Bugün teslim ettiğiniz" yazar',async()=>{
  const K=kart(p,'Götürülecek yem');await K.locator('li',{hasText:'Ahmet Yılmaz'}).getByRole('button',{name:'Teslim ettim'}).click();
  const d=p.locator('.sheet.show');await d.getByText('Teslim ettiniz mi?').waitFor();
  if(await d.getByRole('button',{name:'Evet, teslim ettim'}).count())throw new Error('fotoğrafsız teslim düğmesi');await d.getByText('Bıraktığınız yerin fotoğrafını çekin').waitFor();
  await fotoSec(d);if(S)await p.screenshot({path:S+'/yemteslim-foto.png'});await d.getByRole('button',{name:'Evet, teslim ettim'}).click();
  await p.getByText('Ahmet Yılmaz: 5 torba Süt yemi 19 protein teslim edildi').waitFor();await K.getByText(/Bugün teslim ettiğiniz: .*Ahmet Yılmaz \(5 torba\)/).waitFor();
  if(await K.locator('li',{hasText:'Ahmet Yılmaz'}).count())throw new Error('düşmedi')});
await t('Deneme (önizleme): Süt alımı satırında "2 torba yem" rozeti; dokununca teslim onayı; teslimde rozet kalkar',async()=>{
  await sekme(p).getByRole('link',{name:'Süt alımı'}).click();const r=p.getByRole('button',{name:'Mehmet Kaya: götürülecek yem'});await r.waitFor();
  if(!/2 torba yem/.test(await r.innerText()))throw new Error(await r.innerText());if(await p.getByRole('button',{name:'Ahmet Yılmaz: götürülecek yem'}).count())throw new Error('teslim edilen rozet');
  await r.click();await fotoSec(p.locator('.sheet.show'));await p.locator('.sheet.show').getByRole('button',{name:'Evet, teslim ettim'}).click();await p.getByText(/Mehmet Kaya: 2 torba Buzağı başlangıç yemi teslim edildi/).waitFor();
  await p.waitForTimeout(300);if(await r.count())throw new Error('rozet kalmadı')});
await t('Deneme: önizlemeden çıkınca yönetici teslimleri "Bugün teslim edilenler"de görür (teslim eden adıyla)',async()=>{
  await p.getByRole('button',{name:/Önizlemeden çık|Önizlemeyi kapat/}).first().click();await gotur(p);
  await p.locator('.depo-satislar li',{hasText:'Ahmet Yılmaz'}).getByText(/Serkan Aksoy/).waitFor();await p.locator('.depo-satislar li',{hasText:'Mehmet Kaya'}).filter({hasText:'2 torba'}).getByText(/Serkan Aksoy/).waitFor()});
await t('Deneme (4.01): yönetici satış ayrıntısında teslim yerinin fotoğrafını görür',async()=>{
  await p.locator('.depo-satislar li',{hasText:'Ahmet Yılmaz'}).filter({hasText:'Serkan Aksoy'}).first().click();const d=p.locator('.sheet.show');
  await d.getByText('Teslim yerinin fotoğrafı').waitFor();const im=d.locator('img.teslim-foto');await im.waitFor();
  if(!(await im.getAttribute('src')).startsWith('data:image/jpeg'))throw new Error('fotoğraf yok');if(S)await p.screenshot({path:S+'/yemteslim-foto-yonetici.png'})});
if(er.length)console.log('HATA',er.join('|'));await c.close();}

// ---------- A3) Deneme: çiftçi ----------
{const {c,p:f,er}=await yeni();
const go=async(p,u)=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(500)};
await f.goto('http://localhost:5199/giris');await f.getByText('Örnek verilerle incele').click();await f.waitForTimeout(600);
await t('Deneme (çiftçi): kooperatife bağlı değilken kart yok',async()=>{await go(f,'/yem');await f.getByRole('heading',{name:'Stok'}).first().waitFor();if(await f.locator('.koop-gelen-yem').count())throw new Error('kart var')});
await t('Deneme (çiftçi): bağlanınca "Kooperatiften gelen yem" – yolda (kim getirecek) ve teslim edilenler',async()=>{
  await go(f,'/ayarlar?bolum=hepsi');const k=f.locator('.card',{hasText:'Kooperatifim'});await k.getByLabel('Davet kodu').fill('k7m-4px');await k.getByRole('button',{name:'Kooperatife bağlan'}).click();await k.getByText('Bağlı').waitFor();
  await go(f,'/yem');const K=f.locator('.koop-gelen-yem');await K.getByText('5 torba Süt yemi 19 protein').first().waitFor();await K.getByText(/Yolda • bugün • Serkan Aksoy getirecek/).waitFor();
  if(await K.getByRole('button',{name:/teslimini stoğa ekle/}).count()<1)throw new Error('teslim edilen yok');
  if(S)await f.screenshot({path:S+'/yemteslim-ciftci.png',fullPage:true})});
await t('Deneme (çiftçi, 4.01): "Bırakıldığı yer" teslim fotoğrafını açar',async()=>{
  const K=f.locator('.koop-gelen-yem');await K.getByRole('button',{name:/teslim fotoğrafını aç/}).first().click();const d=f.locator('.sheet.show');
  await d.getByText('Yemin bırakıldığı yer').waitFor();await d.locator('img.teslim-foto').waitFor();if(S)await f.screenshot({path:S+'/yemteslim-foto-ciftci.png'});
  await d.getByRole('button',{name:/Kapat/}).first().click();await f.waitForTimeout(300)});
await t('Deneme (çiftçi): Stoğuma ekle – form teslimle dolar (yem, torba, fiyat, kooperatiften); kaydedince karttan düşer ve stok artar',async()=>{
  const K=f.locator('.koop-gelen-yem');const daha=K.getByRole('button',{name:/teslim daha/});if(await daha.count())await daha.click();
  const n0=await K.getByRole('button',{name:/teslimini stoğa ekle/}).count();
  const kg0=Number((await f.locator('.stok-liste .grow',{hasText:'Süt yemi 19 HP'}).locator('.stok-kg b').innerText()).replace(/[^\d,]/g,'').replace(',','.'));
  await K.getByRole('button',{name:/teslimini stoğa ekle/}).first().click();const d=f.locator('.sheet.show');await d.getByText('Kooperatif yemini stoğa ekle').waitFor();
  if(await d.locator('#alim-yem').inputValue()!=='1')throw new Error('yem eşlenmedi');const torba=await d.getByLabel('Torba sayısı').inputValue();if(!/^\d+$/.test(torba))throw new Error('torba '+torba);
  if(await d.getByLabel('Torba fiyatı').inputValue()!=='785')throw new Error('fiyat '+await d.getByLabel('Torba fiyatı').inputValue());
  await d.getByText('Kaydedince tutar kooperatif carinize',{exact:false}).waitFor();
  await d.getByRole('button',{name:'Alımı kaydet'}).click();await f.getByText(/stoğa eklendi/).waitFor();await f.waitForTimeout(400);
  if(await K.getByRole('button',{name:/teslimini stoğa ekle/}).count()!==n0-1)throw new Error('düşmedi');
  const kg1=Number((await f.locator('.stok-liste .grow',{hasText:'Süt yemi 19 HP'}).locator('.stok-kg b').innerText()).replace(/[^\d,]/g,'').replace(',','.'));
  if(Math.round(kg1-kg0)!==Number(torba)*50)throw new Error(kg0+' → '+kg1)});
if(er.length)console.log('HATA',er.join('|'));await c.close();}

// ---------- B) Sahte Supabase ----------
const UYELER=[{id:'u1',uye_no:'101',ad:'Ahmet Yılmaz',telefon:null,koy:'Yeşilova',aktif:true,farm_id:null,davet_kodu:'AAA-111',toplayici_id:'c1'},
  {id:'u2',uye_no:'102',ad:'Mehmet Kaya',telefon:null,koy:'Yeşilova',aktif:true,farm_id:null,davet_kodu:'AAA-112',toplayici_id:'c1'}];
const CALISANLAR=[{id:'c0',ad:'Ayşe Yönetici',telefon:null,rol:'yonetici',aktif:true,ana:true,kullanici_adi:null,eposta:'mudur@koop.test',son_giris:new Date().toISOString(),uye_sayisi:0,bugun_uye:0,bugun_kg:0,son_kayit:null,ben:true},
  {id:'c1',ad:'Serkan Aksoy',telefon:null,rol:'personel',aktif:true,ana:false,kullanici_adi:'serkan.aksoy',eposta:null,son_giris:null,uye_sayisi:2,bugun_uye:0,bugun_kg:0,son_kayit:null,ben:false}];
const YEMLER=[{id:'y1',kooperatif_id:'k1',ad:'Süt yemi',urun:'sut_yemi',birim:'torba',torba_kg:50,fiyat:785,onceki:null,guncelleme:new Date().toISOString(),guncelleyen:null,aktif:true,sira:1}];
const YONETICI={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici',calisan_id:'c0',calisan_ad:'Ayşe Yönetici',ana:true};
const TOPLAYICI={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'personel',calisan_id:'c1',calisan_ad:'Serkan Aksoy',ana:false};
const kullanici=(bilgi)=>({id:'00000000-0000-4000-8000-0000000000e9',email:bilgi.rol==='personel'?'serkan.aksoy@personel.agrovia.invalid':'mudur@koop.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}});
const sayfa=async({bilgi,ek=true,ek44=true})=>{
  const {c,p,er}=await yeni(1280);
  const kayit={gonder:[],teslim:[],yukle:[],gorev:[{id:'g1',uye_id:'u2',uye_ad:'Mehmet Kaya',uye_no:'102',koy:'Yeşilova',yem_ad:'Süt yemi',birim:'torba',torba_kg:50,miktar:4,tarih:bugun,durum:'bekliyor',teslim_zaman:null,aciklama:null}]};
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const m=r.request().method();const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});const yok=(fn)=>js({code:'PGRST202',message:`Could not find the function public.${fn} in the schema cache`},404);
    const fn=u.pathname.replace('/rest/v1/rpc/','');
    if(u.pathname.startsWith('/auth/v1/user'))return js(kullanici(bilgi));
    if(u.pathname.startsWith('/storage/v1/object/koop-teslim-foto/')){if(!ek||!ek44)return js({statusCode:'404',error:'Bucket not found',message:'Bucket not found'},400);kayit.yukle.push(u.pathname);return js({Key:u.pathname.slice(19),Id:'o1'})}
    if(fn==='kooperatif_bilgisi')return js(bilgi);
    if(u.pathname==='/rest/v1/kooperatif_uyeleri'){if(u.searchParams.get('select')?.includes('nokta_lat'))return js([]);return js(tek?UYELER[0]:UYELER)}
    if(u.pathname==='/rest/v1/kooperatif_yem_fiyatlari')return js(YEMLER);
    if(u.pathname==='/rest/v1/kooperatif_yem_satis')return js([]);
    if(fn==='koop_calisanlar')return js(CALISANLAR);
    if(fn==='koop_konum_ben')return js({mesai:{gunler:[1,2,3,4,5,6,7],bas:'06:00',bit:'18:00'},onay:null,mesaide:false,toplayici:bilgi.rol==='personel'});
    if(fn==='koop_depo_ozet')return js([{yem_id:'y1',stok:100,kritik_stok:null,sayim_tarih:null,sayim_miktar:null,son_alis:null,son30_satis:0,hareket:1}]);
    if(fn==='koop_finans')return js({baslangic:bugun,baslangic_ayarli:false,cari:[],sut:[]});
    if(fn==='koop_uye_tanklari')return js([]);
    if(fn==='koop_yem_gonder'){if(!ek)return yok(fn);kayit.gonder.push(r.request().postDataJSON());return js('g9')}
    if(fn==='koop_yem_gorevlerim'){if(!ek)return yok(fn);return js(kayit.gorev)}
    if(fn==='koop_yem_teslim'){kayit.teslim.push(r.request().postDataJSON());kayit.gorev[0].durum='teslim';kayit.gorev[0].teslim_zaman=new Date().toISOString();return js(null)}
    if(u.pathname==='/rest/v1/farm_members')return js(tek?null:[]);
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk'); // 4.02: düzen seçilmiş
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}))},kullanici(bilgi));
  return {p,c,er,kayit}};
const bitir=async(s)=>{if(s.er.length)console.log('HATA',s.er.join('|'));await s.c.close()};
const atla=async(p)=>{const x=p.getByRole('button',{name:'Şimdi değil'});try{await x.first().waitFor({timeout:4000});await x.first().click()}catch{}await p.waitForTimeout(300)};

let s=await sayfa({bilgi:YONETICI,ek:false});
await t('Sahte sunucu: 43. dosya yokken Götürülecek boş; Yem gönder dosya notunu yazar',async()=>{const p=s.p;
  await p.goto('http://localhost:5299/kooperatif/depo?g=gotur');await atla(p);await p.getByText('Götürülecek yem yok').waitFor();
  await p.getByRole('button',{name:'Yem gönder'}).first().click();const d=p.locator('.sheet.show');await d.getByLabel('Üye').selectOption('u1');await d.getByLabel('Kaç torba').fill('2');
  await d.getByRole('button',{name:'Götürülecek olarak kaydet'}).click();await d.getByText('20270111000001_kooperatif_yem_teslim.sql',{exact:false}).waitFor()});
await bitir(s);

s=await sayfa({bilgi:YONETICI});
await t('Sahte sunucu: yönetici gönderisi doğru parametrelerle gider (üyenin toplayıcısı, liste fiyatı, planlı gün)',async()=>{const p=s.p;
  await p.goto('http://localhost:5299/kooperatif/depo?g=gotur');await atla(p);await p.getByRole('button',{name:'Yem gönder'}).first().click();const d=p.locator('.sheet.show');
  await d.getByLabel('Üye').selectOption('u1');await d.getByLabel('Kaç torba').fill('6');await d.getByLabel('Not (isteğe bağlı)').fill('Kapıya');
  await d.getByRole('button',{name:'Götürülecek olarak kaydet'}).click();await p.getByText(/Ahmet Yılmaz: 6 torba Süt yemi götürülecek \(Serkan Aksoy\)/).waitFor();const g=s.kayit.gonder[0];
  if(!g||g.p_koop!=='k1'||g.p_uye!=='u1'||g.p_yem!=='y1'||g.p_miktar!==6||g.p_birim_fiyat!==785||g.p_tarih!==bugun||g.p_odeme!=='cari'||g.p_calisan!=='c1'||g.p_aciklama!=='Kapıya')throw new Error(JSON.stringify(g))});
await bitir(s);

s=await sayfa({bilgi:TOPLAYICI});
await t('Sahte sunucu: toplayıcı kendi teslimini görür ve "Teslim ettim" koop_yem_teslim ile gider',async()=>{const p=s.p;
  await p.goto('http://localhost:5299/kooperatif');await atla(p);const K=kart(p,'Götürülecek yem');await K.getByText('Mehmet Kaya').waitFor();await K.getByText('4 torba Süt yemi (50 kg)').waitFor();
  await K.getByRole('button',{name:'Teslim ettim'}).click();await fotoSec(p.locator('.sheet.show'));await p.locator('.sheet.show').getByRole('button',{name:'Evet, teslim ettim'}).click();
  await p.getByText('Mehmet Kaya: 4 torba Süt yemi teslim edildi').waitFor();const T=s.kayit.teslim[0];
  if(s.kayit.yukle.length!==1||!/^\/storage\/v1\/object\/koop-teslim-foto\/k1\/g1\/\d+\.jpg$/.test(s.kayit.yukle[0]))throw new Error(JSON.stringify(s.kayit.yukle));
  if(T?.p_id!=='g1'||!/^k1\/g1\/\d+\.jpg$/.test(T?.p_foto))throw new Error(JSON.stringify(s.kayit.teslim));
  await K.getByText('Bugün teslim ettiğiniz: Mehmet Kaya (4 torba)').waitFor()});
await bitir(s);

s=await sayfa({bilgi:TOPLAYICI,ek44:false});
await t('Sahte sunucu: 44. dosya yokken (fotoğraf alanı yok) teslim yine kaydedilir, fotoğrafsız',async()=>{const p=s.p;
  await p.goto('http://localhost:5299/kooperatif');await atla(p);const K=kart(p,'Götürülecek yem');await K.getByRole('button',{name:'Teslim ettim'}).click();
  await fotoSec(p.locator('.sheet.show'));await p.locator('.sheet.show').getByRole('button',{name:'Evet, teslim ettim'}).click();
  await p.getByText('Mehmet Kaya: 4 torba Süt yemi teslim edildi').waitFor();if(JSON.stringify(s.kayit.teslim[0])!==JSON.stringify({p_id:'g1'}))throw new Error(JSON.stringify(s.kayit.teslim))});
await bitir(s);

s=await sayfa({bilgi:TOPLAYICI,ek:false});
await t('Sahte sunucu: 43. dosya yokken toplayıcıda kart çıkmaz, hata yok',async()=>{const p=s.p;
  await p.goto('http://localhost:5299/kooperatif');await atla(p);await p.getByRole('heading',{name:/Merhaba/}).waitFor();await p.waitForTimeout(800);
  if(await kart(p,'Götürülecek yem').count())throw new Error('kart var')});
await bitir(s);

await b.close();console.log(`${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})();
