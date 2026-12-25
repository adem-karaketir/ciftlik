// Kooperatif süt kaydı geçmişi, düzeltme gerekçesi ve itiraz (Sürüm 3.79).
//  A) Deneme modu (vite :5199): kooperatif paneli ve çiftçi tarafı (aynı sekmede ortak örnek durum)
//  B) Sahte Supabase (vite :5299, VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte)
// Kullanım: node tests/e2e/koopgecmis.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const {execSync}=require('child_process');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const iso=(d)=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const gun=(n)=>{const d=new Date();d.setDate(d.getDate()-n);return iso(d)};
const trTarih=(n)=>{const d=new Date();d.setDate(d.getDate()-n);return d.toLocaleDateString('tr-TR',{day:'numeric',month:'long',year:'numeric'})};

// ---------- A1) Deneme: kooperatif paneli ----------
{const p=await b.newPage({viewport:{width:1280,height:860},acceptDownloads:true});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.getByRole('heading',{name:'Özet'}).waitFor();
await t('Deneme koop: Özet\'te açık itiraz kartı görünür',async()=>{await p.locator('.koop-bekleyen .bg-satir',{hasText:'1 itiraz'}).click();const k=p.locator('.koop-itiraz-kart');await k.getByText('Açık itirazlar (1)').waitFor();
  await k.getByText('Mustafa Çelik').waitFor();await k.getByText(/Miktar yanlış: O gün 110 L verdim/).waitFor();if(S)await p.screenshot({path:S+'/koopgecmis-itiraz-kart.png'})});
await t('Deneme koop: düzeltilmiş kaydın yanında ↺ simgesi; geçmişte kim, ne zaman, gerekçe görünür',async()=>{await p.getByRole('link',{name:'Süt alımı'}).click();
  await p.getByLabel('Tarih').fill(gun(3));await p.getByLabel('Ahmet Yılmaz kaydının geçmişi').click();const d=p.getByRole('dialog');
  await d.getByText('İlk kayıt').waitFor();await d.getByText('Düzeltildi').waitFor();await d.getByText('Gerekçe: Tartı hatası').waitFor();await d.getByText(/mudur@yesilova\.coop/).waitFor();
  if(await p.getByLabel('Mehmet Kaya kaydının geçmişi').count())throw new Error('düzeltilmemiş kayıtta simge var');
  if(S)await p.screenshot({path:S+'/koopgecmis-koop-gecmis.png'});await p.keyboard.press('Escape')});
await t('Deneme koop: bağlı üyenin kaydı değişince gerekçe sorulur; seçmeden kaydedilemez; kaydedince simge çıkar',async()=>{await p.getByLabel('Tarih').fill(gun(0));
  const k=p.getByLabel('Ahmet Yılmaz süt (L)');const once=await k.inputValue();await k.fill('299');await p.getByRole('button',{name:'Kaydet (1)'}).click();
  const d=p.getByRole('dialog',{name:'Düzeltme gerekçesi'});await d.getByText(/Ahmet Yılmaz/).waitFor();await d.getByText(new RegExp(once.replace(',','\\,')+' L → 299 L')).waitFor();
  if(!(await d.getByRole('button',{name:'Gerekçeyle kaydet'}).isDisabled()))throw new Error('gerekçesiz etkin');
  if(S)await p.screenshot({path:S+'/koopgecmis-gerekce.png'});
  await d.getByRole('radio',{name:'Diğer'}).click();await d.getByLabel('Gerekçeyi yazın').fill('Üye fişi getirdi');await d.getByRole('button',{name:'Gerekçeyle kaydet'}).click();
  await p.getByText(/süt alımı kaydedildi/).waitFor();await p.getByLabel('Ahmet Yılmaz kaydının geçmişi').click();
  await p.getByRole('dialog').getByText('Gerekçe: Üye fişi getirdi').waitFor();await p.keyboard.press('Escape')});
await t('Deneme koop: bağlı olmayan üyede gerekçe sorulmaz',async()=>{await p.getByLabel('Ayşe Demir süt (L)').fill('150');await p.getByRole('button',{name:'Kaydet (1)'}).click();
  await p.getByText(/süt alımı kaydedildi/).last().waitFor();if(await p.getByRole('dialog',{name:'Düzeltme gerekçesi'}).isVisible().catch(()=>false))throw new Error('gerekçe soruldu')});
await t('Deneme koop: "Kaydı düzelt" o günü ve üyeyi açar; düzeltince itiraz kapanır',async()=>{await p.getByRole('link',{name:'Özet'}).click();
  await p.locator('.koop-bekleyen .bg-satir',{hasText:'1 itiraz'}).click();await p.locator('.koop-itiraz-kart').getByRole('button',{name:'Kaydı düzelt'}).click();await p.waitForURL(/kooperatif\/sut\?tarih=/);
  if(await p.getByLabel('Tarih').inputValue()!==gun(5))throw new Error('tarih '+await p.getByLabel('Tarih').inputValue());
  if(await p.locator('.koop-tablo tbody tr').count()!==1)throw new Error('üye süzülmedi');
  await p.getByLabel('Mustafa Çelik süt (L)').fill('110');await p.getByRole('button',{name:'Kaydet (1)'}).click();
  // Sürüm 4.48: itiraz eden Mustafa bağlı üye; düzeltmede gerekçe sorulur, düzeltme geçmişe yazılır ve itiraz kapanır
  const gd=p.getByRole('dialog',{name:'Düzeltme gerekçesi'});await gd.getByText(/Mustafa Çelik/).waitFor();
  await gd.getByRole('radio',{name:'Diğer'}).click();await gd.getByLabel('Gerekçeyi yazın').fill('Üye itiraz etti, fiş doğru');await gd.getByRole('button',{name:'Gerekçeyle kaydet'}).click();
  await p.getByText(/süt alımı kaydedildi/).waitFor();await p.getByLabel('Mustafa Çelik kaydının geçmişi').click();await p.getByRole('dialog').getByText('İtiraz: Miktar yanlış').waitFor();await p.keyboard.press('Escape');
  await p.getByRole('link',{name:'Özet'}).click();await p.getByText('Bu ay toplanan').waitFor();if(await p.locator('.koop-bekleyen .bg-satir',{hasText:'itiraz'}).count())throw new Error('itiraz satırı duruyor')});
await t('Deneme koop: üye detayında düzeltilen gün açılınca geçmiş görünür',async()=>{await p.getByRole('link',{name:'Üyeler'}).click();await p.locator('.koop-uyeler button',{hasText:'Ahmet Yılmaz'}).click();
  const d=p.getByRole('dialog');await d.getByLabel(new RegExp(trTarih(3)+' kaydının geçmişi')).click();await d.getByText('Gerekçe: Tartı hatası').waitFor();
  if(S)await p.screenshot({path:S+'/koopgecmis-uye-detay.png'});await p.keyboard.press('Escape')});
await t('Deneme koop: Aylık hesap Excel\'inde "Düzeltilen gün" sütunu var',async()=>{await p.getByRole('link',{name:'Finans'}).click();await p.getByRole('navigation',{name:'Finans bölümleri'}).getByRole('link',{name:'Aylık hesap'}).click();await p.getByLabel('Ay').selectOption({index:0});
  const [dl]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:"Excel'e indir"}).click()]);const yol='/tmp/claude-0/koopgecmis.xlsx';await dl.saveAs(yol);
  const x=execSync(`unzip -p ${yol}`).toString();if(!x.includes('Düzeltilen gün'))throw new Error('sütun yok')});
if(er.length)console.log('HATA',er.join('|'));await p.close();}

// ---------- A2) Deneme: "Kayıt doğru" ve çiftçi tarafı aynı sekmede ----------
{const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
const menu=async(ad)=>{await p.getByRole('link',{name:'Diğer'}).click();await p.locator('.menu button',{hasText:ad}).first().click()};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);
await t('Deneme çiftçi: bağlanınca Süt sayfasında "kooperatif kaydınızı düzeltti" uyarısı ve turuncu noktalı simge',async()=>{await menu('Ayarlar');await p.getByRole('button',{name:'Bütün ayarları göster'}).click();const k=p.locator('.card',{hasText:'Kooperatifim'});
  await k.getByLabel('Davet kodu').fill('K7M-4PX');await k.getByRole('button',{name:'Kooperatife bağlan'}).click();await k.getByText('Bağlı').waitFor();
  await p.getByRole('link',{name:'Süt'}).first().click();const c=p.locator('.card',{hasText:'Kooperatifin kaydettiği süt'});await c.getByText('Kooperatif 1 kaydınızı düzeltti.').waitFor();
  await c.getByRole('button',{name:/kaydının geçmişi \(yeni düzeltme\)/}).waitFor();if(S)await c.screenshot({path:S+'/koopgecmis-ciftci-kart.png'})});
await t('Deneme çiftçi: simgeye dokununca geçmiş açılır (çalışan e-postası yok); görülünce uyarı kalkar',async()=>{const c=p.locator('.card',{hasText:'Kooperatifin kaydettiği süt'});
  await c.getByRole('button',{name:/kaydının geçmişi \(yeni düzeltme\)/}).click();const d=p.getByRole('dialog');await d.getByText('Düzeltildi').waitFor();await d.getByText('Gerekçe: Tartı hatası').waitFor();
  if(await d.getByText(/@/).count())throw new Error('e-posta göründü');if(S)await p.screenshot({path:S+'/koopgecmis-ciftci-gecmis.png'});
  await p.keyboard.press('Escape');await c.getByText('Kooperatif 1 kaydınızı düzeltti.').waitFor({state:'detached'});
  if(await c.getByRole('button',{name:/\(yeni düzeltme\)/}).count())throw new Error('nokta duruyor')});
await t('Deneme çiftçi: bir güne itiraz edilir; aynı güne ikinci itiraz düğmesi çıkmaz',async()=>{const c=p.locator('.card',{hasText:'Kooperatifin kaydettiği süt'});
  await c.getByRole('button',{name:/kaydının ayrıntısı/}).first().click();const d=p.getByRole('dialog');await d.getByText('Bu kayıt girildiğinden beri değiştirilmedi.').waitFor();
  await d.getByRole('button',{name:'İtiraz et'}).click();if(!(await d.getByRole('button',{name:'İtirazı gönder'}).isDisabled()))throw new Error('sebepsiz etkin');
  await d.getByRole('radio',{name:'Miktar yanlış'}).click();await d.getByLabel(/Açıklama/).fill('O gün 330 kg verdim');if(S)await p.screenshot({path:S+'/koopgecmis-itiraz-form.png'});
  await d.getByRole('button',{name:'İtirazı gönder'}).click();await p.getByText('İtirazınız kooperatife gönderildi').waitFor();await d.getByText('İtirazınız kooperatife iletildi, cevap bekleniyor.').waitFor();
  if(await d.getByRole('button',{name:'İtiraz et'}).count())throw new Error('ikinci itiraz düğmesi');await p.keyboard.press('Escape');
  await c.locator('.koop-itiraz-rozet').first().waitFor()});
await t('Deneme: çiftçinin itirazı kooperatif paneline düşer; "Kayıt doğru" cevabı çiftçide görünür',async()=>{await menu('Ayarlar');await p.getByRole('button',{name:'Bütün ayarları göster'}).click();await p.getByRole('button',{name:'Çıkış yap'}).click();
  await p.getByText('Kooperatif panelini incele (örnek)').click();await p.locator('.koop-bekleyen .bg-satir',{hasText:'2 itiraz'}).click();const k=p.locator('.koop-itiraz-kart');await k.getByText('Açık itirazlar (2)').waitFor();
  const li=k.locator('li',{hasText:'O gün 330 kg verdim'});await li.getByText('Ahmet Yılmaz').waitFor();await li.getByRole('button',{name:'Kayıt doğru'}).click();
  await p.getByLabel('Üyeye not (isteğe bağlı)').fill('Tartı fişi kontrol edildi');await p.getByRole('button',{name:'Cevabı gönder'}).click();await p.getByText('İtiraz cevaplandı: kayıt doğru').waitFor();
  await k.getByText('Açık itirazlar (1)').waitFor();
  await p.getByRole('button',{name:'Hesabım'}).click();await p.getByRole('button',{name:'Çıkış yap'}).click();await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);
  await p.getByRole('link',{name:'Süt'}).first().click();const c=p.locator('.card',{hasText:'Kooperatifin kaydettiği süt'});
  await c.getByRole('button',{name:/kaydının ayrıntısı/}).first().click();const d=p.getByRole('dialog');await d.getByText('Kooperatif cevabı: Kayıt doğru').waitFor();await d.getByText('Tartı fişi kontrol edildi').waitFor();
  await d.getByText('Kooperatif: kayıt doğru').waitFor();if(S)await p.screenshot({path:S+'/koopgecmis-ciftci-cevap.png'})});
if(er.length)console.log('HATA',er.join('|'));await p.close();}

// ---------- B) Sahte Supabase ----------
const KOOP={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici'};
const koopSayfa=async({ek=true}={})=>{const U={id:'00000000-0000-4000-8000-0000000000c1',email:'mudur@koop.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
  const p=await b.newPage({viewport:{width:1280,height:860}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));const kayit={rpc:[],cevap:[],upsert:[]};
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const m=r.request().method();const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});const yok=()=>js({code:'PGRST205',message:'Could not find the table in the schema cache'},404);
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/rpc/kooperatif_bilgisi')return js(KOOP);
    if(u.pathname==='/rest/v1/kooperatif_uyeleri')return js([{id:'u1',uye_no:'101',ad:'Ahmet Yılmaz',telefon:null,koy:'Yeşilova',aktif:true,farm_id:'f9',davet_kodu:'K7M-4PX'},{id:'u2',uye_no:'102',ad:'Mehmet Kaya',telefon:null,koy:null,aktif:true,farm_id:null,davet_kodu:'P3R-9TW'}]);
    if(u.pathname==='/rest/v1/kooperatif_sut'){if(m==='POST'){kayit.upsert.push(r.request().postDataJSON());return js([],201)}return js([{uye_id:'u1',tarih:gun(0),kg:290},{uye_id:'u2',tarih:gun(0),kg:180},{uye_id:'u1',tarih:gun(1),kg:300}])}
    if(u.pathname==='/rest/v1/kooperatif_sut_gecmis')return ek?js([{uye_id:'u1',tarih:gun(1),islem:'ekle',eski_kg:null,yeni_kg:310,gerekce:null,zaman:gun(1)+'T08:00:00Z',yapan_eposta:'toplama@koop.test'},
      {uye_id:'u1',tarih:gun(1),islem:'duzelt',eski_kg:310,yeni_kg:300,gerekce:'Tartı hatası',zaman:gun(0)+'T07:00:00Z',yapan_eposta:'mudur@koop.test'}]):yok();
    if(u.pathname==='/rest/v1/kooperatif_itirazlar')return ek?js([{id:'i1',uye_id:'u1',tarih:gun(0),sebep:'bana_ait_degil',aciklama:null,durum:'acik',cevap:null,olusturma:gun(0)+'T10:00:00Z',sonuc_zaman:null}]):yok();
    if(u.pathname==='/rest/v1/rpc/koop_sut_kaydet'){if(!ek)return js({code:'PGRST202',message:'Could not find the function'},404);kayit.rpc.push(r.request().postDataJSON());return js(1)}
    if(u.pathname==='/rest/v1/rpc/koop_itiraz_cevapla'){kayit.cevap.push(r.request().postDataJSON());return js(null)}
    if(u.pathname==='/rest/v1/kooperatif_fiyatlari')return js([]);
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk'); // 4.02: düzen seçilmiş
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')},U);
  await p.goto('http://localhost:5299/kooperatif');await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:3000}).catch(()=>{});
  return {p,er,kayit}};
const bitir=async(s)=>{if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close()};

let s=await koopSayfa();
await t('Sahte koop: bağlı üyenin düzeltmesi gerekçeyle koop_sut_kaydet\'e gider; bağlı olmayanda gerekçe yok',async()=>{await s.p.getByRole('link',{name:'Süt alımı'}).click();
  await s.p.getByLabel('Ahmet Yılmaz süt (L)').fill('');await s.p.getByLabel('Mehmet Kaya süt (L)').fill('181');await s.p.getByRole('button',{name:'Kaydet (2)'}).click();await s.p.getByRole('dialog').getByRole('button',{name:'Evet, sil ve kaydet'}).click();
  const d=s.p.getByRole('dialog',{name:'Düzeltme gerekçesi'});await d.getByText(/290 L → silinecek/).waitFor();if(await d.getByText('Mehmet Kaya').count())throw new Error('bağlı olmayan listede');
  await d.getByRole('radio',{name:'Yanlış üyeye yazılmış'}).click();await d.getByRole('button',{name:'Gerekçeyle kaydet'}).click();await s.p.getByText(/süt alımı kaydedildi/).waitFor();
  const r=s.kayit.rpc[0];const sat=[...r.p_satirlar].sort((a,b)=>a.uye_id.localeCompare(b.uye_id));
  if(r.p_koop!=='k1'||r.p_tarih!==gun(0)||JSON.stringify(sat)!==JSON.stringify([{uye_id:'u1',kg:null,gerekce:'Yanlış üyeye yazılmış'},{uye_id:'u2',kg:181,gerekce:'Yanlış üyeye yazılmış'}]))throw new Error(JSON.stringify(r));
  if(s.kayit.upsert.length)throw new Error('eski yol da çağrıldı')});
await t('Sahte koop: sunucudaki geçmiş simgeyle görünür; itiraz "Kayıt doğru" ile cevaplanır',async()=>{await s.p.getByLabel('Tarih').fill(gun(1));await s.p.getByLabel('Ahmet Yılmaz kaydının geçmişi').click();
  await s.p.getByRole('dialog').getByText(/toplama@koop\.test/).waitFor();await s.p.keyboard.press('Escape');
  await s.p.getByRole('link',{name:'Özet'}).click();await s.p.locator('.koop-bekleyen .bg-satir',{hasText:'1 itiraz'}).click();const k=s.p.locator('.koop-itiraz-kart');await k.getByText('Bu kayıt bana ait değil').waitFor();
  await k.getByRole('button',{name:'Kayıt doğru'}).click();await s.p.getByLabel('Üyeye not (isteğe bağlı)').fill('Fiş sizde');await s.p.getByRole('button',{name:'Cevabı gönder'}).click();
  await s.p.getByText('İtiraz cevaplandı: kayıt doğru').waitFor();if(JSON.stringify(s.kayit.cevap[0])!==JSON.stringify({p_id:'i1',p_cevap:'Fiş sizde'}))throw new Error(JSON.stringify(s.kayit.cevap))});
await bitir(s);
s=await koopSayfa({ek:false});
await t('Sahte koop: SQL eki yokken gerekçe sorulmaz, eski yolla kaydedilir, itiraz kartı yok',async()=>{await s.p.getByText('Bu ay toplanan').waitFor();if(await s.p.locator('.koop-bekleyen .bg-satir',{hasText:'itiraz'}).count())throw new Error('itiraz satırı var');
  await s.p.getByRole('link',{name:'Süt alımı'}).click();await s.p.getByLabel('Ahmet Yılmaz süt (L)').fill('280');await s.p.getByRole('button',{name:'Kaydet (1)'}).click();
  await s.p.getByText(/süt alımı kaydedildi/).waitFor();if(JSON.stringify(s.kayit.upsert[0])!==JSON.stringify([{kooperatif_id:'k1',uye_id:'u1',tarih:gun(0),kg:280}]))throw new Error(JSON.stringify(s.kayit.upsert))});
await bitir(s);

const ciftciSayfa=async({rol='sahip',ek=true}={})=>{const U={id:'00000000-0000-4000-8000-0000000000d1',email:'ciftci@test.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
  const p=await b.newPage({viewport:{width:1280,height:860}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));const kayit={itiraz:[]};
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});const yok=()=>js({code:'PGRST202',message:'Could not find the function'},404);
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/rpc/kooperatif_bilgisi')return js(null);
    if(u.pathname==='/rest/v1/rpc/ciftci_kooperatiflerim')return js([{uye_id:'u1',kooperatif:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',uye_no:'101',ad:'Ahmet'}]);
    if(u.pathname==='/rest/v1/rpc/ciftci_kooperatif_sut')return js([{uye_id:'u1',tarih:gun(2),kg:300,fiyat:19.25},{uye_id:'u1',tarih:gun(1),kg:310.5,fiyat:19.25}]);
    if(u.pathname==='/rest/v1/rpc/ciftci_kooperatif_sut_gecmis')return ek?js([{uye_id:'u1',tarih:gun(2),islem:'duzelt',eski_kg:320,yeni_kg:300,gerekce:'Tartı hatası',zaman:gun(1)+'T09:00:00Z'},
      {uye_id:'u1',tarih:gun(3),islem:'sil',eski_kg:150,yeni_kg:null,gerekce:'Yanlış üyeye yazılmış',zaman:gun(1)+'T09:05:00Z'}]):yok();
    if(u.pathname==='/rest/v1/rpc/ciftci_itirazlarim')return ek?js([]):yok();
    if(u.pathname==='/rest/v1/rpc/ciftci_itiraz_et'){kayit.itiraz.push(r.request().postDataJSON());return js('i9')}
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol,farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk'); // 4.02: düzen seçilmiş
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1')},U);
  await p.goto('http://localhost:5299/sut');await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:3000}).catch(()=>{});
  return {p,er,kayit}};
s=await ciftciSayfa();
await t('Sahte çiftçi: düzeltilen ve silinen günler işaretlenir; silinen gün üstü çizili',async()=>{const c=s.p.locator('.card',{hasText:'Kooperatifin kaydettiği süt'});await c.getByText('Kooperatif 2 kaydınızı düzeltti.').waitFor();
  await c.locator('tr.silindi s',{hasText:'150'}).waitFor();if(await c.getByRole('button',{name:/\(yeni düzeltme\)/}).count()!==2)throw new Error('simge sayısı');
  if(S)await c.screenshot({path:S+'/koopgecmis-sahte-ciftci.png'})});
await t('Sahte çiftçi: itiraz doğru parametrelerle gönderilir',async()=>{const c=s.p.locator('.card',{hasText:'Kooperatifin kaydettiği süt'});
  await c.getByRole('button',{name:/kaydının ayrıntısı/}).first().click();const d=s.p.getByRole('dialog');await d.getByRole('button',{name:'İtiraz et'}).click();
  await d.getByRole('radio',{name:'Diğer'}).click();await d.getByRole('button',{name:'İtirazı gönder'}).click();await d.getByText('Lütfen kısaca açıklayın.').waitFor();
  await d.getByLabel('Açıklama').fill('Sabah sütü eksik yazılmış');await d.getByRole('button',{name:'İtirazı gönder'}).click();await s.p.getByText('İtirazınız kooperatife gönderildi').waitFor();
  const x=s.kayit.itiraz[0];if(JSON.stringify(x)!==JSON.stringify({p_farm:'f1',p_uye:'u1',p_tarih:gun(1),p_sebep:'diger',p_aciklama:'Sabah sütü eksik yazılmış'}))throw new Error(JSON.stringify(x))});
await bitir(s);
s=await ciftciSayfa({rol:'personel'});
await t('Sahte çiftçi: personel geçmişi görür, itiraz düğmesi yok',async()=>{const c=s.p.locator('.card',{hasText:'Kooperatifin kaydettiği süt'});
  await c.getByRole('button',{name:/kaydının ayrıntısı/}).first().click();const d=s.p.getByRole('dialog');await d.getByText('İtirazı çiftlik sahibi veya yöneticisi yapabilir.').waitFor();
  if(await d.getByRole('button',{name:'İtiraz et'}).count())throw new Error('düğme var')});
await bitir(s);
s=await ciftciSayfa({ek:false});
await t('Sahte çiftçi: SQL eki yokken kart eskisi gibi çalışır (simge/itiraz yok)',async()=>{const c=s.p.locator('.card',{hasText:'Kooperatifin kaydettiği süt'});await c.locator('tbody tr').first().waitFor();
  if(await c.getByRole('button',{name:/kaydının geçmişi/}).count())throw new Error('simge var');
  await c.getByRole('button',{name:/kaydının ayrıntısı/}).first().click();if(await s.p.getByRole('dialog').getByRole('button',{name:'İtiraz et'}).count())throw new Error('itiraz düğmesi var')});
await bitir(s);

console.log(`${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
