// Kooperatif çalışanları ve üye ataması (Sürüm 3.91).
//  A) Deneme modu (vite :5199): Çalışanlar sekmesi, çalışan ekleme, köy köy atama, toplayıcı önizlemesi, pasifleştirme, kaldırma, üye formunda toplayıcı.
//  B) Sahte Supabase (vite :5299): süt toplayıcının kısıtlı paneli, pasif çalışan ekranı, 37. dosya yokken eski davranış, yöneticinin RPC istekleri.
// Kullanım: node tests/e2e/koopcalisan.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
const koopGit=async(n,ad)=>{const l=n.getByRole('link',{name:ad});if(!(await l.isVisible()))await n.getByRole('button',{name:'Diğer'}).click();await l.click()};
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const iso=(d)=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')};
const bugun=iso(Date.now()),ikiGunOnce=iso(Date.now()-2*86400e3);

// ---------- A) Deneme ----------
{const c=await b.newContext({viewport:{width:1280,height:900}});const er=[];
await c.addInitScript(()=>{try{if(!sessionStorage.getItem('t_bas')){sessionStorage.setItem('t_bas','1');localStorage.setItem('agrovia_rehber_goruldu','1');
  ['agrovia_demo_koop_calisan','agrovia_demo_koop_atama','agrovia_demo_koop_sut','agrovia_demo_koop_yem'].forEach(k=>localStorage.removeItem(k))}}catch{}});
const p=await c.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
const go=async(u)=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(400)};
const sekme=p.getByRole('navigation',{name:'Kooperatif bölümleri'});
const kisi=(ad)=>p.locator('.koop-calisanlar button',{hasText:ad});
await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.getByRole('heading',{name:'Özet'}).waitFor();

await t('Deneme: Çalışanlar sekmesi; 3 çalışan, atanmamış üye uyarısı, toplayıcının üye ve bugünkü süt sayısı',async()=>{await koopGit(sekme,'Çalışanlar');
  await p.getByRole('heading',{name:'Çalışanlar'}).waitFor();if(await p.locator('.koop-calisanlar button').count()!==3)throw new Error('sayı '+await p.locator('.koop-calisanlar button').count());
  await p.getByText('4 üye hiçbir toplayıcıya atanmamış.').waitFor();await kisi('Deneme Yöneticisi (siz)').getByText('Ana yönetici').waitFor();
  const s=await kisi('Serkan Aksoy').innerText();if(!/6 üye • bugün 4 üye/.test(s)||!/serkan\.aksoy/.test(s)||!/henüz giriş yapmadı/.test(s))throw new Error(s);
  if(!/4 üye • bugün 3 üye/.test(await kisi('Cemal Uçar').innerText()))throw new Error(await kisi('Cemal Uçar').innerText());if(S)await p.screenshot({path:S+'/koopcalisan-liste.png'})});

await t('Deneme: çalışan ekle – kullanıcı adı addan önerilir, aynı ad reddedilir, giriş bilgileri gösterilir',async()=>{await p.getByRole('button',{name:'Çalışan ekle'}).click();
  const d=p.locator('.sheet.show');await d.getByRole('button',{name:'Ben açayım'}).click();await d.getByLabel('Adı soyadı').fill('Rıza Tekin');if(await d.getByLabel('Kullanıcı adı').inputValue()!=='riza.tekin')throw new Error('öneri '+await d.getByLabel('Kullanıcı adı').inputValue());
  await d.getByLabel('Kullanıcı adı').fill('serkan.aksoy');await d.getByRole('button',{name:'Hesabı aç'}).click();await d.getByText('Bu kullanıcı adı alınmış').waitFor();
  await d.getByLabel('Kullanıcı adı').fill('riza.tekin');await d.getByLabel('Telefon (isteğe bağlı)').fill('0535 111 22 33');if(S)await d.screenshot({path:S+'/koopcalisan-ekle.png'});
  await d.getByRole('button',{name:'Hesabı aç'}).click();await p.getByText('Hesap açıldı').waitFor();await p.locator('.sheet.show').getByText('riza.tekin').waitFor();
  await p.locator('.sheet.show').getByText('Çalışana elden veya mesajla iletin').waitFor();await p.locator('.sheet.show').getByRole('button',{name:'Tamam'}).click();await p.waitForTimeout(400);
  if(await p.locator('.koop-calisanlar button').count()!==4)throw new Error('eklenmedi');if(!/0 üye • bugün kayıt yok/.test(await kisi('Rıza Tekin').innerText()))throw new Error(await kisi('Rıza Tekin').innerText())});

await t('Deneme: köy adına dokununca o köyün bütün üyeleri seçilir; atama kaydedilir, uyarı kalkar',async()=>{await kisi('Rıza Tekin').click();const d=p.locator('.sheet.show');
  await d.getByRole('button',{name:'Üyelerini ata (0)'}).click();await d.getByText('Bu toplayıcının sütünü toplayacağı üyeleri seçin').waitFor();
  const k=d.locator('.koop-koy-cips button',{hasText:'Akçaşehir'});await k.click();if(await k.getAttribute('aria-pressed')!=='true')throw new Error('köy seçilmedi');
  if(await d.locator('.koop-atama input:checked').count()!==4)throw new Error('seçili '+await d.locator('.koop-atama input:checked').count());
  await d.locator('.koop-atama li',{hasText:'Elif Yıldız'}).locator('input').check();await d.getByText('Seçtiğiniz 1 üye şu an başka bir toplayıcıda').waitFor();
  const y=d.locator('.koop-koy-cips button',{hasText:'Yeşilova'});if(!/kismen/.test(await y.getAttribute('class')||''))throw new Error('kısmen işareti yok');
  if(!/şu an Serkan Aksoy topluyor/.test(await d.locator('.koop-atama li',{hasText:'Ahmet Yılmaz'}).innerText()))throw new Error('kimde yazmıyor');if(S)await d.screenshot({path:S+'/koopcalisan-atama.png'});
  await d.getByRole('button',{name:'Kaydet (5 üye)'}).click();await p.getByText('Rıza Tekin: 5 üye atandı').waitFor();await p.waitForTimeout(300);
  if(await p.getByText(/hiçbir toplayıcıya atanmamış/).count())throw new Error('uyarı duruyor');
  if(!/\b5 üye • bugün/.test(await kisi('Serkan Aksoy').innerText()))throw new Error('Serkan '+await kisi('Serkan Aksoy').innerText())});

await t('Deneme: toplayıcı önizlemesi – yalnız onun üyeleri, kaydedilen kilo kilitli, en eski tarih iki gün önce, fiyat/hesap/çalışan yok',async()=>{await kisi('Serkan Aksoy').click();
  await p.locator('.sheet.show').getByRole('button',{name:'Ekranını önizle'}).click();await p.getByRole('heading',{name:/^Merhaba/}).waitFor();await p.getByRole('navigation',{name:'Kooperatif bölümleri'}).getByRole('link',{name:'Süt alımı'}).click();await p.getByRole('heading',{name:'Süt alımı'}).waitFor();
  const o=p.locator('.koop-onizleme');await o.getByText(/Serkan Aksoy \(süt toplayıcı\)/).waitFor();if(!/5 üye/.test(await o.innerText()))throw new Error(await o.innerText());
  if(await sekme.getByRole('link',{name:'Finans'}).count()||await sekme.getByRole('link',{name:'Depo'}).count()||await sekme.getByRole('link',{name:'Çalışanlar'}).count())throw new Error('sekme görünüyor');await sekme.getByRole('link',{name:'Üyelerim'}).waitFor();
  const satir=p.locator('.koop-tablo tbody tr');if(await satir.count()!==5)throw new Error('satır '+await satir.count());
  if(await p.getByLabel('Elif Yıldız süt (L)').count())throw new Error('Elif görünüyor');
  if(!await p.getByLabel('Ahmet Yılmaz süt (L)').isDisabled())throw new Error('kilitli değil');if(await p.getByLabel('Zeynep Aydın süt (L)').isDisabled())throw new Error('Zeynep kilitli');
  if(await p.locator('.koop-kilit').count()!==4)throw new Error('kilit '+await p.locator('.koop-kilit').count());
  if(await p.getByLabel('Tarih').getAttribute('min')!==ikiGunOnce)throw new Error('min '+await p.getByLabel('Tarih').getAttribute('min'));
  await p.getByText('Kaydettiğiniz miktar kilitlenir').waitFor();await p.getByLabel('Zeynep Aydın süt (L)').fill('47');await p.getByRole('button',{name:'Kaydet (1)'}).click();
  await p.getByText(/süt alımı kaydedildi/).waitFor();if(!await p.getByLabel('Zeynep Aydın süt (L)').isDisabled())throw new Error('kaydedilen kilitlenmedi');if(S)await p.screenshot({path:S+'/koopcalisan-onizleme.png'});
  await sekme.getByRole('link',{name:'Özet'}).click();await p.getByRole('heading',{name:'Merhaba Serkan'}).waitFor();
  const y=p.locator('.card',{hasText:'Yem fiyatları'});await y.locator('.koop-yem-liste.salt').waitFor();if(await y.getByRole('button').count())throw new Error('yem düzenlenebilir');
  await sekme.getByRole('link',{name:'Üyelerim'}).click();await p.getByRole('heading',{name:'Üyelerim'}).waitFor();if(await p.getByRole('button',{name:'Üye ekle'}).count())throw new Error('üye ekle görünüyor');
  if(await p.locator('.koop-uyeler button').count()!==5)throw new Error('üye listesi '+await p.locator('.koop-uyeler button').count());
  await go('/kooperatif/hesap');await p.getByRole('heading',{name:'Merhaba Serkan'}).waitFor();
  await p.getByRole('button',{name:'Önizlemeden çık'}).click();await p.getByRole('heading',{name:'Çalışanlar'}).waitFor();await sekme.getByRole('link',{name:'Finans'}).waitFor();
  if(!/bugün 5 üye/.test(await kisi('Serkan Aksoy').innerText()))throw new Error('bugün sayısı '+await kisi('Serkan Aksoy').innerText())});

await t('Deneme: pasifleştirilen toplayıcının üyeleri atanmamış sayılır; yeniden etkinleştirilince atama geri gelir',async()=>{await kisi('Rıza Tekin').click();const d=p.locator('.sheet.show');
  await d.getByRole('button',{name:'Pasifleştir'}).click();await d.getByText('Atanan 5 üyenin sütünü bu sürede yöneticiler girer.').waitFor();await d.getByRole('button',{name:'Evet, pasifleştir'}).click();
  await p.getByText('Rıza Tekin pasifleştirildi').waitFor();await kisi('Rıza Tekin').getByText('Pasif').waitFor();await p.getByText('5 üye hiçbir toplayıcıya atanmamış.').waitFor();
  await kisi('Rıza Tekin').click();if(await d.getByRole('button',{name:/Üyelerini ata/}).count())throw new Error('pasife atama');await d.getByRole('button',{name:'Yeniden etkinleştir'}).click();
  await p.getByText('Rıza Tekin yeniden etkin').waitFor();await p.waitForTimeout(300);if(await p.getByText(/hiçbir toplayıcıya atanmamış/).count())throw new Error('uyarı duruyor')});

await t('Deneme: ana yönetici kendini pasifleştiremez, kaldıramaz',async()=>{await kisi('Deneme Yöneticisi').click();const d=p.locator('.sheet.show');
  await d.getByText('Ana yöneticinin görevi ve durumu değiştirilemez').waitFor();if(await d.getByRole('button',{name:/Pasifleştir|Kooperatiften kaldır|Şifresini sıfırla/}).count())throw new Error('düğme var');
  await p.keyboard.press('Escape');await p.waitForTimeout(300)});

await t('Deneme: üye formunda "Sütünü toplayan" seçilir; listede toplayıcı adı görünür',async()=>{await sekme.getByRole('link',{name:'Üyeler'}).click();await p.getByRole('heading',{name:'Üyeler'}).waitFor();
  const u=p.locator('.koop-uyeler button',{hasText:'Hasan Erdoğan'});if(!/Rıza Tekin/.test(await u.innerText()))throw new Error(await u.innerText());
  await u.click();await p.locator('.sheet.show').getByRole('button',{name:'Bilgilerini düzenle'}).click();const sel=p.locator('#k_uye_top');
  const L=await sel.locator('option').allInnerTexts();if(L[0]!=='Atanmamış (yalnız yöneticiler girer)'||!L.some(x=>/Cemal Uçar – Süt toplayıcı/.test(x)))throw new Error(L.join('|'));
  await sel.selectOption({label:'Cemal Uçar – Süt toplayıcı'});if(S)await p.locator('.sheet.show').screenshot({path:S+'/koopcalisan-uyeformu.png'});
  await p.locator('.sheet.show').getByRole('button',{name:'Kaydet'}).click();await p.getByText('Hasan Erdoğan güncellendi').waitFor();await p.waitForTimeout(300);
  if(!/Cemal Uçar/.test(await u.innerText()))throw new Error('değişmedi '+await u.innerText())});

await t('Deneme: Süt alımı\'nda yönetici toplayıcıya göre süzer',async()=>{await sekme.getByRole('link',{name:'Süt alımı'}).click();await p.getByRole('heading',{name:'Süt alımı'}).waitFor();
  const sel=p.locator('#k_top');await sel.selectOption({label:'Cemal Uçar'});if(await p.locator('.koop-tablo tbody tr').count()!==5)throw new Error('Cemal '+await p.locator('.koop-tablo tbody tr').count());
  await sel.selectOption({label:'Rıza Tekin'});if(await p.locator('.koop-tablo tbody tr').count()!==4)throw new Error('Rıza '+await p.locator('.koop-tablo tbody tr').count());
  await sel.selectOption({label:'Bütün üyeler'});if(await p.locator('.koop-tablo tbody tr').count()!==14)throw new Error('hepsi');if(await p.locator('.koop-kilit').count())throw new Error('yöneticide kilit var');
  if(await p.getByLabel('Tarih').getAttribute('min'))throw new Error('yöneticide min var')});

await t('Deneme: çalışan kooperatiften kaldırılır; üyeleri atanmamış kalır',async()=>{await koopGit(sekme,'Çalışanlar');await kisi('Rıza Tekin').click();const d=p.locator('.sheet.show');
  await d.getByRole('button',{name:'Kooperatiften kaldır'}).click();await d.getByText('Bu işlem geri alınamaz.').waitFor();await d.getByRole('button',{name:'Evet, kaldır'}).click();
  await p.getByText('Rıza Tekin kaldırıldı').waitFor();await p.waitForTimeout(300);if(await p.locator('.koop-calisanlar button').count()!==3)throw new Error('kaldırılmadı');
  await p.getByText('4 üye hiçbir toplayıcıya atanmamış.').waitFor()});
if(er.length)console.log('HATA',er.join('|'));await c.close();}

// ---------- B) Sahte Supabase ----------
const U={id:'00000000-0000-4000-8000-0000000000e1',email:'serkan.aksoy@personel.agrovia.invalid',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const UYELER=[{id:'u1',uye_no:'101',ad:'Ahmet Yılmaz',telefon:null,koy:'Yeşilova',aktif:true,farm_id:null,davet_kodu:'AAA-111',toplayici_id:'c1'},
  {id:'u2',uye_no:'102',ad:'Mehmet Kaya',telefon:null,koy:'Yeşilova',aktif:true,farm_id:'f9',davet_kodu:'AAA-112',toplayici_id:'c1'},
  {id:'u3',uye_no:'103',ad:'Ayşe Demir',telefon:null,koy:'Karapınar',aktif:true,farm_id:null,davet_kodu:'AAA-113',toplayici_id:null}];
const CALISANLAR=[{id:'c0',ad:'Ayşe Yönetici',telefon:null,rol:'yonetici',aktif:true,ana:true,kullanici_adi:null,eposta:'mudur@koop.test',son_giris:new Date().toISOString(),uye_sayisi:0,bugun_uye:0,bugun_kg:0,son_kayit:null,ben:true},
  {id:'c1',ad:'Serkan Aksoy',telefon:'0533 410 22 18',rol:'personel',aktif:true,ana:false,kullanici_adi:'serkan.aksoy',eposta:null,son_giris:null,uye_sayisi:2,bugun_uye:1,bugun_kg:42,son_kayit:null,ben:false}];
const sayfa=async({bilgi,calisanlar=CALISANLAR,uyeTop=true}={})=>{const p=await b.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const kayit={fiyat:0,uyeSelect:[],sut:[],ac:[],ata:[],calisanlar:0};
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const m=r.request().method();const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/rpc/kooperatif_bilgisi')return js(bilgi);
    if(u.pathname==='/rest/v1/kooperatif_uyeleri'){const sel=u.searchParams.get('select')||'';kayit.uyeSelect.push(sel);
      if(sel.includes('toplayici_id')&&!uyeTop)return js({code:'42703',message:'column kooperatif_uyeleri.toplayici_id does not exist'},400);
      const L=UYELER.map(x=>{const y={...x};if(!sel.includes('toplayici_id'))delete y.toplayici_id;return y}).filter(x=>bilgi.rol!=='personel'||x.toplayici_id==='c1');return js(tek?L[0]:L)}
    if(u.pathname==='/rest/v1/kooperatif_sut'){if(m!=='GET')return js([],201);return js(bilgi.rol==='personel'?[{uye_id:'u1',tarih:bugun,kg:42}]:[{uye_id:'u1',tarih:bugun,kg:42},{uye_id:'u3',tarih:bugun,kg:30}])}
    if(u.pathname==='/rest/v1/kooperatif_fiyatlari'){kayit.fiyat++;return js([])}
    if(u.pathname==='/rest/v1/kooperatif_yem_fiyatlari')return js([{id:'a1',kooperatif_id:'k1',ad:'Süt yemi',urun:'sut_yemi',birim:'torba',torba_kg:50,fiyat:780,onceki_fiyat:null,guncelleme:new Date().toISOString(),aktif:true,sira:1}]);
    if(u.pathname==='/rest/v1/rpc/koop_sut_kaydet'){kayit.sut.push(r.request().postDataJSON());return js(null)}
    if(u.pathname==='/rest/v1/rpc/koop_calisanlar'){kayit.calisanlar++;if(!calisanlar)return js({code:'PGRST202',message:'Could not find the function public.koop_calisanlar'},404);return js(calisanlar)}
    if(u.pathname==='/rest/v1/rpc/koop_calisan_ac'){const g=r.request().postDataJSON();kayit.ac.push(g);if(g.p_kullanici==='serkan.aksoy')return js({code:'P0001',message:'Bu kullanıcı adı alınmış. Başka bir ad deneyin.'},400);return js('c9')}
    if(u.pathname==='/rest/v1/rpc/koop_uye_ata'){kayit.ata.push(r.request().postDataJSON());return js(1)}
    if(u.pathname==='/rest/v1/farm_members')return js(tek?null:[]);
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk'); // 4.02: düzen seçilmiş
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')},U);
  return {p,er,kayit}};
const git=async(p,yol)=>{await p.goto('http://localhost:5299'+yol);await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:2500}).catch(()=>{})};
const bitir=async(s)=>{if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close()};
const sek=(s)=>s.p.getByRole('navigation',{name:'Kooperatif bölümleri'});

let s=await sayfa({bilgi:{id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'personel',calisan_id:'c1',calisan_ad:'Serkan Aksoy',ana:false}});
await t('Sahte sunucu: süt toplayıcı – kısıtlı sekmeler, fiyat istenmez, kaydedilen kilo kilitli, yeni kayıt gönderilir',async()=>{const p=s.p;await p.goto('http://localhost:5299/');
  await p.getByRole('heading',{name:'Merhaba Serkan'}).waitFor();await p.locator('.yonetim-sag').getByText('Süt toplayıcı').waitFor();await p.locator('.koop-ad').getByText('Serkan Aksoy').waitFor();
  if(await sek(s).getByRole('link',{name:'Finans'}).count()||await sek(s).getByRole('link',{name:'Depo'}).count()||await sek(s).getByRole('link',{name:'Çalışanlar'}).count())throw new Error('sekme görünüyor');
  await p.getByRole('button',{name:'Hesabım'}).click();const hs=p.getByRole('dialog',{name:'Hesabım'});await hs.getByText('Süt toplayıcı • Test Kooperatifi').waitFor();
  if(await p.getByRole('button',{name:'Çiftlik uygulamasına geç'}).count())throw new Error('traktör düğmesi');
  await hs.getByRole('button',{name:'Çok büyük'}).click();if(await p.evaluate(()=>document.documentElement.dataset.yazi)!=='cokbuyuk')throw new Error('yazı büyümedi');await hs.getByRole('button',{name:'Normal'}).click();await hs.getByRole('button',{name:'Kapat'}).click();
  if(s.kayit.fiyat||s.kayit.calisanlar)throw new Error('fiyat/çalışan istendi');
  if(!s.kayit.uyeSelect.some(x=>x.includes('toplayici_id')))throw new Error('toplayici_id istenmedi');
  await sek(s).getByRole('link',{name:'Süt alımı'}).click();if(!await p.getByLabel('Ahmet Yılmaz süt (L)').isDisabled())throw new Error('kilitli değil');
  if(await p.getByLabel('Ayşe Demir süt (L)').count())throw new Error('başkasının üyesi görünüyor');
  await p.getByLabel('Mehmet Kaya süt (L)').fill('55,5');await p.getByRole('button',{name:'Kaydet (1)'}).click();await p.getByText(/süt alımı kaydedildi/).waitFor();
  const g=s.kayit.sut[0];if(!g||g.p_koop!=='k1'||g.p_tarih!==bugun||g.p_satirlar[0].uye_id!=='u2'||g.p_satirlar[0].kg!==55.5)throw new Error(JSON.stringify(g));
  if(S)await p.screenshot({path:S+'/koopcalisan-toplayici.png'})});
await bitir(s);

s=await sayfa({bilgi:{kapali:true,ad:'Test Kooperatifi'}});
await t('Sahte sunucu: pasifleştirilen çalışan "Hesabınız kapatıldı" ekranını görür (çiftlik uygulaması açılmaz)',async()=>{await s.p.goto('http://localhost:5299/');
  await s.p.getByText('Hesabınız kapatıldı').waitFor();await s.p.getByText('Test Kooperatifi çalışan hesabınızı pasifleştirdi').waitFor();if(!/\/kooperatif/.test(s.p.url()))throw new Error(s.p.url());
  await s.p.goto('http://localhost:5299/hayvanlar');await s.p.getByText('Hesabınız kapatıldı').waitFor()});
await bitir(s);

s=await sayfa({bilgi:{id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici'},calisanlar:null,uyeTop:false});
await t('Sahte sunucu: 37. dosya yokken yönetici paneli eskisi gibi (Çalışanlar sekmesi ve toplayıcı alanı yok)',async()=>{const p=s.p;await git(p,'/');
  await p.getByRole('heading',{name:'Özet'}).waitFor();await sek(s).getByRole('link',{name:'Finans'}).waitFor();if(await sek(s).getByRole('link',{name:'Çalışanlar'}).count())throw new Error('Çalışanlar görünüyor');
  if(s.kayit.uyeSelect.some(x=>x.includes('toplayici_id')))throw new Error('toplayici_id istendi');if(s.kayit.calisanlar)throw new Error('çalışan listesi istendi');
  await sek(s).getByRole('link',{name:'Üyeler'}).click();await p.locator('.koop-uyeler button',{hasText:'Ayşe Demir'}).click();await p.locator('.sheet.show').getByRole('button',{name:'Bilgilerini düzenle'}).click();
  await p.locator('.sheet.show').getByLabel('Üye no').waitFor();if(await p.locator('#k_uye_top').count())throw new Error('toplayıcı alanı var');
  await git(p,'/kooperatif/calisanlar');await p.getByText('20270105000001_kooperatif_calisan.sql').waitFor()});
await bitir(s);

s=await sayfa({bilgi:{id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici',calisan_id:'c0',calisan_ad:'Ayşe Yönetici',ana:true}});
await t('Sahte sunucu: yönetici çalışan listesini görür, hesap açar (doğru istek), sunucu hatasını Türkçe gösterir, üye atar',async()=>{const p=s.p;await git(p,'/kooperatif/calisanlar');
  await p.getByRole('heading',{name:'Çalışanlar'}).waitFor();await p.locator('.koop-calisanlar button',{hasText:'Serkan Aksoy'}).waitFor();
  {const x=await p.locator('.koop-calisanlar button',{hasText:'Serkan Aksoy'}).innerText();if(!/2 üye • bugün 1 üye, 42 L/.test(x))throw new Error('satır '+x);}
  await p.getByText('1 üye hiçbir toplayıcıya atanmamış.').waitFor();
  await p.getByRole('button',{name:'Çalışan ekle'}).click();const d=p.locator('.sheet.show');await d.getByLabel('Adı soyadı').fill('Serkan Aksoy');await d.getByRole('button',{name:'Hesabı aç'}).click();
  await d.getByText('Bu kullanıcı adı alınmış. Başka bir ad deneyin.').waitFor();
  await d.getByLabel('Adı soyadı').fill('Gül Şen');await d.getByLabel('Kullanıcı adı').fill('gul.sen');await d.getByRole('button',{name:'Süt toplayıcı'}).click();await d.getByLabel('Geçici şifre').fill('deneme123');
  const once=s.kayit.calisanlar;await d.getByRole('button',{name:'Hesabı aç'}).click();await p.getByText('Hesap açıldı').waitFor();
  const g=s.kayit.ac[1];if(!g||g.p_koop!=='k1'||g.p_kullanici!=='gul.sen'||g.p_ad!=='Gül Şen'||g.p_rol!=='personel'||g.p_sifre!=='deneme123'||g.p_telefon!==null)throw new Error(JSON.stringify(g));
  if(s.kayit.calisanlar<=once)throw new Error('liste yenilenmedi');await p.locator('.sheet.show').getByRole('button',{name:'Tamam'}).click();await p.waitForTimeout(300);
  await p.locator('.koop-calisanlar button',{hasText:'Serkan Aksoy'}).click();await p.locator('.sheet.show').getByRole('button',{name:'Üyelerini ata (2)'}).click();
  const a=p.locator('.sheet.show');await a.locator('.koop-atama li',{hasText:'Ayşe Demir'}).locator('input').check();await a.getByRole('button',{name:'Kaydet (3 üye)'}).click();
  await p.getByText('Serkan Aksoy: 3 üye atandı').waitFor();const x=s.kayit.ata[0];if(!x||x.p_toplayici!=='c1'||x.p_uyeler.slice().sort().join()!=='u1,u2,u3')throw new Error(JSON.stringify(x))});
await bitir(s);

console.log(`${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
