// Kooperatif paneli (Sürüm 3.75). İki bölüm:
//  A) Deneme modu (vite :5199): "Kooperatif panelini incele (örnek)", süt alımı, üye ekleme, Excel'den yapıştırma.
//  B) Sahte Supabase (vite :5299, VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte):
//     kooperatife tanımlı hesap girişte panele yönlenir, çiftçi yönlenmez, kayıtlar doğru gönderilir, yönetimde Kooperatifler.
// Kullanım: node tests/e2e/kooperatif.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};

// ---------- A) Deneme modu ----------
{const p=await b.newPage({viewport:{width:1280,height:860}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.goto('http://localhost:5199/giris');
await t('Deneme: giriş ekranından kooperatif paneli açılır; özet kutuları ve grafik',async()=>{await p.getByText('Kooperatif panelini incele (örnek)').click();
  await p.getByRole('heading',{name:'Özet'}).waitFor();await p.getByText('Bu ay toplanan').waitFor();await p.getByText('en çok süt veren').waitFor();
  if(!(await p.locator('.koop svg').count()))throw new Error('grafik yok');if(S)await p.screenshot({path:S+'/koop-ozet.png'})});
await t('Deneme: süt alımı – kilo girilir, toplam değişir, kaydedilir; boşaltılan kayıt silinir',async()=>{await p.getByRole('link',{name:'Süt alımı'}).click();
  const k=p.getByLabel('Elif Yıldız süt (L)');await k.fill('41,5');await p.getByRole('button',{name:'Kaydet (1)'}).waitFor();
  await p.getByRole('button',{name:'Kaydet (1)'}).click();await p.getByText(/süt alımı kaydedildi/).waitFor();await p.getByRole('button',{name:'Kaydedildi'}).waitFor();
  if(await k.inputValue()!=='41,5')throw new Error('değer kayboldu: '+await k.inputValue());
  await k.fill('');await p.getByRole('button',{name:'Kaydet (1)'}).click();await p.getByRole('dialog').getByRole('button',{name:'Evet, sil ve kaydet'}).click();await p.getByRole('button',{name:'Kaydedildi'}).waitFor();if(await k.inputValue()!=='')throw new Error('silinmedi')});
await t('Deneme: üye ekle; aynı üye no ikinci kez eklenemez; düzenle',async()=>{await p.getByRole('link',{name:'Üyeler'}).click();await p.getByRole('button',{name:'Üye ekle'}).click();
  await p.getByLabel('Ad soyad').fill('Deneme Üye');await p.getByRole('button',{name:'Üyeyi ekle'}).click();await p.getByText('Deneme Üye eklendi').waitFor();
  await p.getByRole('button',{name:'Üye ekle'}).click();await p.getByLabel('Üye no').fill('101');await p.getByLabel('Ad soyad').fill('Çift Kayıt');await p.getByRole('button',{name:'Üyeyi ekle'}).click();
  await p.getByText('Bu üye no zaten kayıtlı').waitFor();await p.keyboard.press('Escape');await p.getByRole('button',{name:'Kapat, silinsin'}).click();
  await p.locator('.koop-uyeler button',{hasText:'Deneme Üye'}).click();await p.locator('.koop-kod').waitFor();
  // Sürüm 4.33: davet kodu yenilenir (yeni kod, 30 gün geçerli)
  const k0=await p.locator('.koop-kod').innerText();await p.getByRole('button',{name:'Kodu yenile'}).click();await p.getByText(/yeni davet kodu oluşturuldu \(30 gün geçerli\)/).waitFor();
  const k1=await p.locator('.koop-kod').innerText();if(k1===k0||!/^[A-Z0-9]{3}-[A-Z0-9]{3}$/.test(k1))throw new Error(k0+' → '+k1);await p.getByText('30 gün geçerli',{exact:false}).first().waitFor();
  await p.getByRole('button',{name:'Bilgilerini düzenle'}).click();
  // Sürüm 4.33: telefon doğrulanır ve tek biçimde kaydedilir
  const tel=p.getByLabel(/^Telefon/);await tel.fill('12ab');await p.getByRole('button',{name:'Kaydet'}).click();await p.locator('.sheet.show').getByText('Telefonda yalnız rakam olmalı',{exact:false}).waitFor();
  await tel.fill('+90 532 111 2233');
  await p.getByLabel('Köy / mahalle (isteğe bağlı)').fill('Yenice');await p.getByRole('button',{name:'Kaydet'}).click();await p.getByText('Deneme Üye güncellendi').waitFor();
  await p.locator('.koop-uyeler button',{hasText:'Deneme Üye'}).getByText('Yenice').waitFor();
  await p.locator('.koop-uyeler button',{hasText:'Deneme Üye'}).click();await p.locator('.sheet.show').getByText('0532 111 22 33').first().waitFor();await p.keyboard.press('Escape')});
await t('Deneme: Excel\'den yapıştırma – yeni üyeler eklenir, kayıtlı no atlanır, hatalı satır bildirilir',async()=>{await p.getByRole('button',{name:'Üye ve bakiye yükle'}).click();await p.getByRole('button',{name:'Listeyi kopyalayıp yapıştırın'}).click();
  await p.locator('#k_toplu').fill('Üye No\tAd Soyad\tKöy\n301\tYapıştır Bir\tKöy A\n302\tYapıştır İki\t\n101\tVar Olan\t\n\tEksik\t');
  await p.getByText('2 yeni üye eklenecek.').waitFor();await p.getByText(/1 üye no zaten kayıtlı/).waitFor();await p.getByText(/Okunamayan satırlar: 5/).waitFor();
  await p.getByRole('button',{name:'Üyeleri ekle (2)'}).click();await p.getByText('2 üye eklendi').waitFor();await p.locator('.koop-uyeler button',{hasText:'Yapıştır İki'}).waitFor();
  if(S)await p.screenshot({path:S+'/koop-uyeler.png'})});
await t('Deneme: "Yalnız sütü girilmeyenler" süzgeci; üye detayında aylık özet ve grafik',async()=>{await p.getByRole('link',{name:'Süt alımı'}).click();
  const n=await p.locator('.koop-tablo tbody tr').count();await p.getByRole('switch',{name:/Yalnız sütü girilmeyenleri göster/}).click();const m=await p.locator('.koop-tablo tbody tr').count();
  if(!(m>0&&m<n))throw new Error(n+' → '+m);await p.getByRole('switch',{name:/Yalnız sütü girilmeyenleri göster/}).click();
  await p.getByRole('link',{name:'Üyeler'}).click();await p.locator('.koop-uyeler button',{hasText:'Ahmet Yılmaz'}).click();await p.locator('.koop-uye-ozet').waitFor();
  if(!(await p.locator('.sheet svg, [role=dialog] svg').count()))throw new Error('grafik yok');if(S)await p.screenshot({path:S+'/koop-uye-detay.png'});await p.keyboard.press('Escape')});
await t('Deneme: Finans › Aylık hesap – fiyat silinir ve yazılır, tutarlar hesaplanır, Excel indirilir',async()=>{await p.getByRole('link',{name:'Finans'}).click();
  await p.getByRole('navigation',{name:'Finans bölümleri'}).getByRole('link',{name:'Aylık hesap'}).click();
  await p.getByRole('heading',{name:'Aylık hesap'}).waitFor();const ay=p.getByLabel('Ay');const secenek=await ay.locator('option').nth(1).getAttribute('value');await ay.selectOption(secenek);
  // örnek kooperatifte geçen ayın fiyatı (₺19) girili gelir: önce silinir
  // Sürüm 4.33: kayıtlı fiyat değişince önce etkisi gösterilir; Vazgeç fiyatı değiştirmez, Evet ile kaydedilir
  await p.getByLabel('Süt fiyatı (₺ / L)').fill('21');await p.getByRole('button',{name:'Kaydet',exact:true}).click();
  const o=p.getByRole('alertdialog',{name:'Fiyat değişikliği onayı'});await o.waitFor();const ot=await o.innerText();
  if(!/₺19,00 → ₺21,00/.test(ot)||!/üyenin hesabı değişir/.test(ot)||!/\+₺/.test(ot))throw new Error('onay: '+ot);if(S)await o.screenshot({path:S+'/koop-fiyat-onay.png'});
  await o.getByRole('button',{name:'Vazgeç'}).click();await o.waitFor({state:'detached'});if(!/₺19,00/.test(await p.locator('.yonetim-kutular').innerText()))throw new Error('vazgeç fiyatı değiştirdi');
  await p.getByLabel('Süt fiyatı (₺ / L)').fill('');await p.getByRole('button',{name:'Kaydet',exact:true}).click();
  await o.getByText(/fiyatı silinsin mi/).waitFor();await o.getByRole('button',{name:'Evet, sil'}).click();await p.getByText('Fiyat silindi').waitFor();
  await p.getByText('Fiyatı yazın, tutarlar hesaplansın').waitFor();await p.getByLabel('Süt fiyatı (₺ / L)').fill('20');await p.getByRole('button',{name:'Kaydet',exact:true}).click();
  await p.getByText(/süt fiyatı kaydedildi: ₺20,00/).waitFor();const top=await p.locator('.koop-hesap tfoot td').nth(3).innerText();const tut=await p.locator('.koop-hesap tfoot td').nth(5).innerText();
  const kg=Number(top.replace(/\./g,'').replace(',','.'));const tl=Number(tut.replace(/[₺.]/g,'').replace(',','.'));if(!(kg>1000)||Math.abs(kg*20-tl)>0.05)throw new Error(top+' / '+tut);
  const [d]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:"Excel'e indir"}).click()]);if(!/^kooperatif-sut-hesabi-\d{4}-\d\d\.xlsx$/.test(d.suggestedFilename()))throw new Error(d.suggestedFilename());
  if(S)await p.screenshot({path:S+'/koop-hesap.png'});
  await p.reload();await p.getByRole('heading',{name:'Aylık hesap'}).waitFor({timeout:3000}).catch(()=>{});});
await t('Deneme: ? düğmesi yardımı açar; rehber baştan başlar, "Bana göster" işaretler, üye eklenince adım Yapıldı olur',async()=>{
  await p.getByRole('button',{name:'Kooperatif paneli yardımı'}).click();await p.getByRole('button',{name:'Günlük süt nasıl girilir?'}).click();await p.getByText(/Enter alttaki üyeye geçer/).waitFor();
  await p.getByRole('button',{name:'Başlangıç rehberini baştan başlat'}).click();const r=p.getByRole('dialog',{name:'Başlangıç rehberi'});await r.getByText('1 / 7').waitFor();
  await r.getByRole('button',{name:'Sonraki'}).click();await r.getByRole('heading',{name:/İlk üyenizi ekleyin/}).waitFor();
  await r.getByRole('button',{name:/Bana göster/}).click();await p.waitForURL(/kooperatif\/uyeler/);await p.getByText('"Üye ekle"ye basın.').waitFor();
  if(S)await p.screenshot({path:S+'/koop-rehber-goster.png'});
  await p.getByRole('button',{name:'Üye ekle',exact:true}).click();await p.getByLabel('Ad soyad').fill('Rehber Üye');await p.getByRole('button',{name:'Üyeyi ekle'}).click();
  await p.getByText('Rehber Üye eklendi').waitFor();
  await p.getByRole('dialog',{name:'Başlangıç rehberi'}).getByText('Yapıldı').waitFor();if(S)await p.screenshot({path:S+'/koop-rehber.png'});
  await p.getByRole('button',{name:'Rehberi kapat'}).click();await p.getByRole('button',{name:'Evet, kapat'}).click();await p.getByRole('dialog',{name:'Başlangıç rehberi'}).waitFor({state:'detached'})});
if(er.length)console.log('HATA',er.join('|'));await p.close();}

// ---------- B) Sahte Supabase ----------
const U={id:'00000000-0000-4000-8000-0000000000c1',email:'mudur@koop.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const KOOP={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici'};
const bugun=new Date();const iso=(d)=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const dun=new Date(bugun);dun.setDate(dun.getDate()-1);
const sayfa=async({koop,yol='/',platform=false,koopTablo=true})=>{const p=await b.newPage({viewport:{width:1280,height:860}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const kayit={upsert:[],sil:[],uye:[],rpc:[]};
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const m=r.request().method();const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/rpc/kooperatif_bilgisi')return koopTablo?js(koop):js({code:'PGRST202',message:'Could not find the function public.kooperatif_bilgisi'},404);
    if(u.pathname==='/rest/v1/kooperatif_uyeleri'){
      if(m==='POST'||m==='PATCH'){const d=r.request().postDataJSON();kayit.uye.push({m,d});const x=Array.isArray(d)?d.map((y,i)=>({id:'n'+i,...y})):{id:'n1',farm_id:null,davet_kodu:'ABC-DEF',aktif:true,...d};return js(tek&&!Array.isArray(x)?x:[].concat(x),201)}
      return js([{id:'u1',uye_no:'101',ad:'Ahmet Yılmaz',telefon:null,koy:'Yeşilova',aktif:true,farm_id:null,davet_kodu:'K7M-4PX'},{id:'u2',uye_no:'102',ad:'Mehmet Kaya',telefon:null,koy:null,aktif:true,farm_id:null,davet_kodu:'P3R-9TW'}])}
    if(u.pathname==='/rest/v1/kooperatif_sut'){
      if(m==='POST'){kayit.upsert.push({q:u.search,d:r.request().postDataJSON()});return js([],201)}
      if(m==='DELETE'){kayit.sil.push(u.search);return js([],200)}
      return js([{uye_id:'u1',tarih:iso(dun),kg:300},{uye_id:'u2',tarih:iso(dun),kg:180},{uye_id:'u1',tarih:iso(bugun),kg:290}])}
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    // 3.79 öncesi veritabanı: gerekçeli kaydetme yok, eski yolla (upsert/delete) yazılır
    if(u.pathname==='/rest/v1/rpc/koop_sut_kaydet')return js({code:'PGRST202',message:'Could not find the function public.koop_sut_kaydet'},404);
    if(u.pathname==='/rest/v1/rpc/platform_yonetici_durum')return r.fulfill({status:404,contentType:'application/json',body:'{"code":"PGRST202","message":"yok"}'}); // 87. dosya öncesi
    if(u.pathname==='/rest/v1/rpc/platform_yonetici_mi')return js(platform);
    if(u.pathname==='/rest/v1/rpc/platform_kooperatifler')return js([{id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',aktif:true,olusturma:new Date().toISOString(),yonetici_eposta:'mudur@koop.test',giris_yapti:false,uye:2,bagli:0,son_alim:null}]);
    if(u.pathname==='/rest/v1/rpc/platform_kooperatif_kaydet'){kayit.rpc.push(r.request().postDataJSON());return js('k2')}
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk'); // 4.02: düzen seçilmiş
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1')},U);
  await p.goto(require('./yardimci/adres.cjs')(yol));await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:3000}).catch(()=>{});
  return {p,er,kayit}};
const bitir=async(s)=>{if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close()};

let s=await sayfa({koop:KOOP});
await t('Sahte sunucu: kooperatif hesabı girişte doğrudan kooperatif paneline yönlenir',async()=>{await s.p.waitForURL(/\/kooperatif$/);await s.p.getByText('Test Kooperatifi').first().waitFor();
  await s.p.locator('.koop-bekleyen .bg-satir',{hasText:'1 üyenin sütü girilmedi'}).getByText('Bugün 2 üyeden 1 tanesi girildi').waitFor()});
await t('Sahte sunucu: süt alımı kaydı upsert ile gönderilir; boşaltılan kayıt silinir',async()=>{await s.p.getByRole('link',{name:'Süt alımı'}).click();
  await s.p.getByLabel('Mehmet Kaya süt (L)').fill('185,5');await s.p.getByLabel('Ahmet Yılmaz süt (L)').fill('');await s.p.getByRole('button',{name:'Kaydet (2)'}).click();await s.p.getByRole('dialog').getByRole('button',{name:'Evet, sil ve kaydet'}).click();
  await s.p.getByText(/süt alımı kaydedildi/).waitFor();
  const up=s.kayit.upsert[0];if(!up||!/on_conflict=uye_id%2Ctarih|on_conflict=uye_id,tarih/.test(up.q))throw new Error('upsert yok '+JSON.stringify(up));
  if(JSON.stringify(up.d)!==JSON.stringify([{kooperatif_id:'k1',uye_id:'u2',tarih:iso(bugun),kg:185.5}]))throw new Error(JSON.stringify(up.d));
  if(!s.kayit.sil.length||!/uye_id=in.*u1/.test(decodeURIComponent(s.kayit.sil[0])))throw new Error('silme yok '+s.kayit.sil)});
await t('Sahte sunucu: yeni üye kooperatif kimliğiyle eklenir',async()=>{await s.p.getByRole('link',{name:'Üyeler'}).click();await s.p.getByRole('button',{name:'Üye ekle'}).click();
  await s.p.getByLabel('Ad soyad').fill('Yeni Üye');await s.p.getByRole('button',{name:'Üyeyi ekle'}).click();await s.p.getByText('Yeni Üye eklendi').waitFor();
  const d=s.kayit.uye[0]?.d;if(!d||d.kooperatif_id!=='k1'||d.uye_no!=='103'||d.ad!=='Yeni Üye')throw new Error(JSON.stringify(s.kayit.uye))});
await t('Sahte sunucu: "Çiftlik uygulamasına geç" ile çiftlik açılır, Diğer\'den panele dönülür',async()=>{await s.p.getByRole('button',{name:'Hesabım'}).click();await s.p.getByRole('button',{name:'Çiftlik uygulamasına geç'}).click();
  await s.p.getByText('Test Çiftliği').first().waitFor();await s.p.getByRole('button',{name:'Şimdi değil'}).click({timeout:3000}).catch(()=>{});await s.p.goto('http://localhost:5299/diger');await s.p.getByRole('button',{name:'Şimdi değil'}).click({timeout:3000}).catch(()=>{});await s.p.getByRole('button',{name:/Kooperatif paneli/}).click();await s.p.waitForURL(/\/kooperatif$/)});
await bitir(s);

s=await sayfa({koop:null});
await t('Sahte sunucu: kooperatife tanımlı olmayan çiftçi normal panele girer; /kooperatif adresi onu geri gönderir',async()=>{await s.p.getByText('Test Çiftliği').first().waitFor();
  if(/kooperatif/.test(s.p.url()))throw new Error(s.p.url());await s.p.goto('http://localhost:5299/kooperatif');await s.p.waitForURL((u)=>!/kooperatif/.test(u.pathname));
  await s.p.goto('http://localhost:5299/diger');await s.p.getByRole('button',{name:/^Ayarlar/}).first().waitFor();if(await s.p.getByRole('button',{name:/Kooperatif paneli/}).count())throw new Error('menüde kooperatif var')});
await bitir(s);

s=await sayfa({koop:null,koopTablo:false});
await t('Sahte sunucu: kooperatif SQL eki yokken uygulama normal açılır',async()=>{await s.p.getByText('Test Çiftliği').first().waitFor()});
await bitir(s);

s=await sayfa({koop:null,platform:true,yol:'/yonetim/kooperatifler'});
await t('Yönetim > Kooperatifler: liste görünür, yeni kooperatif e-postasıyla eklenir',async()=>{await s.p.getByText('Yönetici henüz girmedi').waitFor();await s.p.getByText(/Yönetici: mudur@koop.test/).waitFor();
  await s.p.getByRole('button',{name:'Kooperatif ekle'}).click();await s.p.getByLabel('Kooperatifin adı').fill('Yeni Koop');await s.p.getByLabel('Yöneticinin e-postası').fill('hatali');
  await s.p.getByRole('button',{name:'Kooperatifi ekle'}).click();await s.p.getByText('Yöneticinin geçerli e-posta adresini yazın.').waitFor();
  await s.p.getByLabel('Yöneticinin e-postası').fill('Yeni@Koop.test');await s.p.getByLabel('İl',{exact:true}).fill('Sivas');await s.p.getByRole('button',{name:'Kooperatifi ekle'}).click();
  await s.p.getByText(/Kooperatif eklendi/).waitFor();const r=s.kayit.rpc[0];if(!r||r.p_ad!=='Yeni Koop'||r.p_eposta!=='Yeni@Koop.test'||r.p_il!=='Sivas'||r.p_id!==null)throw new Error(JSON.stringify(r));
  if(S)await s.p.screenshot({path:S+'/koop-yonetim.png'})});
await t('Yönetim > Kooperatifler: Davet mesajı adres ve e-postayla hazırlanır; WhatsApp bağlantısı ve Kopyala',async()=>{await s.p.getByRole('button',{name:'Davet mesajı'}).first().click();
  const d=s.p.getByRole('dialog');const m=await d.getByLabel('Davet mesajı').inputValue();
  if(!m.includes('mudur@koop.test')||!m.includes('https://app.agrovia.com.tr')||!/Hesap oluşturun/.test(m)||!/Test Kooperatifi için/.test(m))throw new Error(m);
  const h=await d.getByRole('link',{name:'WhatsApp ile gönder'}).getAttribute('href');if(!h.startsWith('https://wa.me/?text=')||decodeURIComponent(h.slice(20))!==m)throw new Error(h);
  await d.getByRole('button',{name:'Kopyala'}).click();await s.p.getByText(/Davet mesajı kopyalandı|Kopyalanamadı/).waitFor();
  if(S)await s.p.screenshot({path:S+'/koop-davet.png'})});
await bitir(s);

console.log(`${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
