// Çiftçinin kooperatife davet koduyla bağlanması ve kooperatifin girdiği sütün karneye aktarılması (Sürüm 3.77).
//  A) Deneme modu (vite :5199)  B) Sahte Supabase (vite :5299, VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte)
// Kullanım: node tests/e2e/koopbag.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const iso=(d)=>new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10);
const gun=(n)=>{const d=new Date();d.setDate(d.getDate()-n);return iso(d)};

// ---------- A) Deneme ----------
{const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
const menu=async(ad)=>{await p.getByRole('link',{name:'Diğer'}).click();await p.locator('.menu button',{hasText:ad}).first().click()};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);
await t('Deneme: Ayarlar > Kooperatifim – hatalı kod uyarı verir, doğru kodla bağlanılır',async()=>{await menu('Ayarlar');await p.getByRole('button',{name:'Bütün ayarları göster'}).click();const k=p.locator('.card',{hasText:'Kooperatifim'});
  await k.getByLabel('Davet kodu').fill('k7m 4p');if(!(await k.getByRole('button',{name:'Kooperatife bağlan'}).isDisabled()))throw new Error('kısa kod etkin');
  await k.getByLabel('Davet kodu').fill('k7m-4px');await k.getByRole('button',{name:'Kooperatife bağlan'}).click();await k.getByText('Bağlı').waitFor();await k.getByText(/Üye no 101/).waitFor();
  if(S)await k.screenshot({path:S+'/koopbag-ayar.png'})});
await t('Deneme (3.88 bağlı süt): kooperatifin girdiği süt karneye kendiliğinden yazılır, "Kooperatif ölçümü" etiketli ve silinemez',async()=>{await p.getByRole('link',{name:'Süt'}).first().click();
  const k=p.locator('.card',{hasText:'Kooperatifin kaydettiği süt'});await k.waitFor();await k.locator('tbody tr').first().waitFor();
  await k.getByText('Kooperatifin kaydettiği bütün günler karnenizde var.').waitFor({timeout:20000});await k.getByText(/karnenize kendiliğinden yazılır/).waitFor();
  const ts=p.locator('.card',{hasText:'Teslimatlar'}).first();const sat=ts.locator('.grow',{hasText:'Kooperatif ölçümü'}).first();await sat.waitFor();
  if(await sat.locator('button').count())throw new Error('silme düğmesi var');
  const gunler=await ts.locator('.grow',{hasText:'Kooperatif ölçümü'}).locator('.g1 small.num').allInnerTexts();if(new Set(gunler).size!==gunler.length)throw new Error('aynı gün iki kez: '+gunler.join(','));if(S)await p.screenshot({path:S+'/koopbag-sut.png',fullPage:true})});
await t('Sürüm 4.40: kooperatife bağlı çiftçide "Teslim et" kapalı; teslimi kooperatif kaydeder',async()=>{const b=p.getByRole('button',{name:'Teslim et',exact:true});
  if(!(await b.isDisabled()))throw new Error('Teslim et açık');await p.getByText(/sütünüzü kooperatifin toplayıcısı teslim alınca kaydeder/).waitFor()});
await t('Deneme (3.88): ilaç beklemesindeki inek için "ayrı tutulan süt" bildirimi kooperatif paneline düşer',async()=>{const k=p.locator('.card',{hasText:'Ayrı tutulan süt'});await k.getByText(/ilaç beklemesinde/).waitFor();
  await k.getByRole('button',{name:/ayrı tutulan süt var" bilgisi gönder/}).click();await k.getByText(/bugün "ayrı tutulan süt var" bilgisi gönderildi/).waitFor();if(S)await k.screenshot({path:S+'/koopbag-ayri.png'});
  await p.evaluate(()=>{history.pushState({},'','/kooperatif');dispatchEvent(new PopStateEvent('popstate'))});await p.getByText(/üye "ayrı tutulan süt var" bildirdi/).waitFor();
  await p.evaluate(()=>{history.pushState({},'','/kooperatif/sut');dispatchEvent(new PopStateEvent('popstate'))});await p.locator('.koop-ayri').first().waitFor();
  await p.evaluate(()=>{history.pushState({},'','/sut');dispatchEvent(new PopStateEvent('popstate'))});const k2=p.locator('.card',{hasText:'Ayrı tutulan süt'});
  await k2.getByRole('button',{name:'Bildirimi geri al'}).click();await k2.getByRole('button',{name:/bilgisi gönder/}).waitFor()});
await t('Deneme (3.88): Ayarlar\'da anahtar kapatılınca eksik günler yine elle aktarılır',async()=>{await menu('Ayarlar');await p.getByRole('button',{name:'Bütün ayarları göster'}).click();const k=p.locator('.card',{hasText:'Kooperatifim'});
  const a=k.locator('label.toggle',{hasText:'karneme kendiliğinden yazılsın'}).locator('button');if(await a.getAttribute('aria-checked')!=='true')throw new Error('açık değil');
  await a.click();await p.getByText('artık karnenize kendiliğinden yazılmayacak').waitFor();if(await a.getAttribute('aria-checked')!=='false')throw new Error('kapanmadı');
  if(S)await k.screenshot({path:S+'/koopbag-anahtar.png'})});
await t('Deneme: bağlantı kaldırılır, Süt sayfasındaki kart kaybolur',async()=>{await menu('Ayarlar');await p.getByRole('button',{name:'Bütün ayarları göster'}).click();const k=p.locator('.card',{hasText:'Kooperatifim'});
  await k.getByRole('button',{name:'Kaldır'}).click();await p.getByRole('button',{name:'Evet, kaldır'}).click();await k.getByLabel('Davet kodu').waitFor();
  await p.getByRole('link',{name:'Süt'}).first().click();await p.getByText('Teslimatlar').first().waitFor();if(await p.getByText('Kooperatifin kaydettiği süt').count())throw new Error('kart duruyor')});
if(er.length)console.log('HATA',er.join('|'));await p.close();}

// ---------- B) Sahte Supabase ----------
const U={id:'00000000-0000-4000-8000-0000000000d1',email:'ciftci@test.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const sayfa=async({ek=true,rol='sahip',bagli=false,bagliSut}={})=>{const p=await b.newPage({viewport:{width:1280,height:860}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const kayit={baglan:[],teslim:[]};let bag=bagli;
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const m=r.request().method();const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    const yok=()=>js({code:'PGRST202',message:'Could not find the function'},404);
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/rpc/kooperatif_bilgisi')return js(null);
    if(u.pathname==='/rest/v1/rpc/ciftci_kooperatiflerim')return ek?js(bag?[{uye_id:'u1',kooperatif:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',uye_no:'101',ad:'Ahmet',...(bagliSut!==undefined?{bagli_sut:bagliSut}:{})}]:[]):yok();
    if(u.pathname==='/rest/v1/rpc/kooperatif_baglan'){const d=r.request().postDataJSON();kayit.baglan.push(d);if(d.p_kod!=='K7M-4PX')return js({hata:'Bu davet kodu bulunamadı. Kodu kooperatifinizden kontrol edin.'});bag=true;return js({kooperatif:'Test Kooperatifi',uye_no:'101',ad:'Ahmet'})}
    if(u.pathname==='/rest/v1/rpc/ciftci_kooperatif_sut')return js(bagliSut?[{uye_id:'u1',tarih:gun(1),kg:200,fiyat:null}]:[{uye_id:'u1',tarih:gun(2),kg:300,fiyat:19.25},{uye_id:'u1',tarih:gun(1),kg:310.5,fiyat:19.25}]);
    if(u.pathname==='/rest/v1/milk_deliveries'){if(m==='POST'){const d=r.request().postDataJSON();kayit.teslim.push(d);return js(tek?{id:'t'+kayit.teslim.length,...d}:[{id:'t'+kayit.teslim.length,...d}],201)}return js([])}
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol,farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk'); // 4.02: düzen seçilmiş
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1')},U);
  return {p,er,kayit}};
const git=async(s,yol)=>{await s.p.goto('http://localhost:5299'+yol);await s.p.getByRole('button',{name:'Şimdi değil'}).click({timeout:3000}).catch(()=>{})};
const bitir=async(s)=>{if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close()};

let s=await sayfa();
await t('Sahte sunucu: yanlış kodda sunucunun mesajı görünür, doğru kod düzeltilmiş biçimde gönderilir',async()=>{await git(s,'/ayarlar?bolum=hepsi');const k=s.p.locator('.card',{hasText:'Kooperatifim'});
  await k.getByLabel('Davet kodu').fill('AAA-AAA');await k.getByRole('button',{name:'Kooperatife bağlan'}).click();await k.getByText('Bu davet kodu bulunamadı').waitFor();
  await k.getByLabel('Davet kodu').fill('k7m4px');await k.getByRole('button',{name:'Kooperatife bağlan'}).click();await k.getByText(/Test Kooperatifi/).waitFor();
  if(s.kayit.baglan[1]?.p_kod!=='K7M-4PX')throw new Error(JSON.stringify(s.kayit.baglan))});
await t('Sahte sunucu: kooperatif sütü kooperatif fiyatıyla teslimat olarak gönderilir',async()=>{await git(s,'/sut');const k=s.p.locator('.card',{hasText:'Kooperatifin kaydettiği süt'});
  await k.getByRole('button',{name:'Eksik 2 günü karneye aktar'}).click();await s.p.getByRole('button',{name:'2 günü aktar'}).click();await s.p.getByText('2 günlük kooperatif sütü karneye aktarıldı').waitFor();
  const d=s.kayit.teslim;if(d.length!==2||d[0].tarih!==gun(2)||d[0].teslim_kg!==300||d[0].kabul_kg!==300||d[0].birim_fiyat!==19.25||d[1].teslim_kg!==310.5)throw new Error(JSON.stringify(d))});
await bitir(s);

s=await sayfa({rol:'personel',bagli:false});
await t('Sahte sunucu: personel bağlanamaz (kod kutusu yok)',async()=>{await git(s,'/ayarlar?bolum=hepsi');const k=s.p.locator('.card',{hasText:'Kooperatifim'});await k.getByText('Kooperatife bağlanmayı çiftlik sahibi yapar.').waitFor();
  if(await k.getByLabel('Davet kodu').count())throw new Error('kutu var')});
await bitir(s);

s=await sayfa({ek:false});
await t('Sahte sunucu: SQL eki yokken "yakında" yazar, Süt sayfası normal',async()=>{await git(s,'/ayarlar?bolum=hepsi');await s.p.locator('.card',{hasText:'Kooperatifim'}).getByText(/yakında açılacak/).waitFor();
  await git(s,'/sut');await s.p.getByText('Teslimatlar').first().waitFor();if(await s.p.getByText('Kooperatifin kaydettiği süt').count())throw new Error('kart var')});
await bitir(s);

s=await sayfa({bagli:true,bagliSut:true});
await t('Sahte sunucu (3.89): bağlı süt modunda fiyat yoksa "süt fiyatı olmadığı için yazılamadı" uyarısı ve Fiyat listesi bağlantısı',async()=>{await git(s,'/sut');const k=s.p.locator('.card',{hasText:'Kooperatifin kaydettiği süt'});
  await k.getByText('1 gün süt fiyatı olmadığı için karnenize yazılamadı.').waitFor();await k.getByRole('link',{name:'Fiyat listesine'}).waitFor();if(S)await k.screenshot({path:S+'/koopbag-fiyatsiz.png'})});
await bitir(s);
console.log(`${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
