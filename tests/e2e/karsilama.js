// Karşılama, amaç seçimi ve üretici davet kodu. Sütçü kodu sutcudavet.js'te, ürün seçimi hub.js'te denenir.
//  Sahte Supabase (vite :5299): ilk açılış, tek ürüne doğrudan giriş, kodun giriş sonrasına taşınması, bağlama hatası/başarısı, personel.
// Kullanım: node tests/e2e/karsilama.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();let ok=0,fail=0;
const t=async(ad,fn)=>{const s=await ac();try{await fn(s.p,s.k);if(s.k.er.length)throw new Error('sayfa hatası '+s.k.er.join('|'));ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}await s.c.close()};
const kontrol=(k,m)=>{if(!k)throw new Error(m)};const yol=(p)=>new URL(p.url()).pathname;const K='http://localhost:5299';
const U={id:'00000000-0000-4000-8000-0000000000e7',email:'uretici@test.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const ac=async()=>{const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'}),p=await c.newPage();p.setDefaultTimeout(10000);const k={er:[],bag:[],rol:'sahip',gecersiz:false};p.on('pageerror',e=>k.er.push(e.message));
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',r=>{const a=new URL(r.request().url()).pathname,tek=(r.request().headers().accept??'').includes('pgrst.object');
    if(a==='/auth/v1/token')return r.fulfill({json:{access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}});
    if(a==='/auth/v1/user')return r.fulfill({json:U});if(a.startsWith('/auth/'))return r.fulfill({json:{}});
    if(a==='/rest/v1/rpc/kooperatif_baglan'){k.bag.push(r.request().postDataJSON());return k.gecersiz?r.fulfill({json:{hata:'Bu kod geçerli değil. Kooperatifinizden yeni kod isteyin.'}}):r.fulfill({json:{kooperatif:'Test Kooperatifi',ad:'Test Kooperatifi'}})}
    if(a.includes('/rpc/'))return r.fulfill({json:null});
    if(a==='/rest/v1/farm_members'){const x={farm_id:'f1',user_id:U.id,rol:k.rol,farms:{id:'f1',ad:'Test Çiftliği',kurulum_tamam:true}};return r.fulfill({json:tek?x:[x]})}
    return r.fulfill({json:tek?null:[]})});
  return {c,p,k}};
const giris=async(p)=>{await p.getByLabel(/E-posta/).first().fill('uretici@test.test');await p.getByLabel('Şifre',{exact:true}).fill('sifrem123');await p.getByRole('button',{name:'Giriş yap',exact:true}).last().click()};
const kodYaz=async(p)=>{await p.goto(K+'/davet');await p.getByLabel('Davet kodu').fill('k7m4px');await p.getByRole('button',{name:'Devam et'}).click();await p.getByRole('heading',{name:'Kooperatife bağlanma'}).waitFor()};

await t('İlk açılışta karşılama görünür, sonra giriş ekranı; derin adres girişe gider',async(p)=>{await p.goto(K+'/');await p.waitForURL('**/hosgeldiniz');await p.getByRole('heading',{name:/hoş geldiniz/}).waitFor();if(S)await p.screenshot({path:S+'/karsilama-1.png'});
  await p.waitForTimeout(300);await p.goto(K+'/');await p.waitForURL('**/giris');await p.goto(K+'/sut');await p.waitForURL('**/giris')});
await t('Tek ürünü olan çiftçi girişten sonra doğrudan çiftliğine girer',async(p)=>{await p.goto(K+'/giris');await giris(p);await p.locator('.bottomnav').waitFor();await p.waitForTimeout(500);kontrol(yol(p)==='/',yol(p))});
await t('Amaç seçimi: her seçenek doğru ekrana gider; 360 px ve çok büyük yazıda taşmaz',async(p)=>{for(const [ad,y] of [[/^Çiftliğimi yönetmek/,'/kayit'],[/^Süt verdiğim/,'/davet'],[/^Kooperatif için süt/,'/davet'],[/^Davet kodum var/,'/davet']]){await p.goto(K+'/basla');await p.getByRole('main').getByRole('link',{name:ad}).click();await p.waitForURL('**'+y)}
  await p.setViewportSize({width:360,height:740});for(const y of ['/hosgeldiniz','/basla','/davet','/urun/milk','/urun/vet','/giris','/kayit'])for(const z of ['normal','cokbuyuk']){await p.goto(K+y);await p.getByRole('heading',{level:1}).first().waitFor();await p.evaluate(z=>document.documentElement.dataset.yazi=z,z);await p.waitForTimeout(100);kontrol(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'taşma '+y+z)}});
await t('Karşılama: seçim düğmeyi, açıklamayı ve fotoğrafı değiştirir; her düğme doğru ekrana gider',async(p)=>{const m=p.getByRole('main'),sec=(ad)=>p.getByRole('radio',{name:ad,exact:true});
  for(const [ad,d,y] of [['Çiftliğim var','Çiftliğimi kur','/kayit'],['Davet kodum var','Kodumu yaz','/davet'],['Bir çiftlikte çalışıyorum','Çalışan girişi','/giris']]){await p.goto(K+'/hosgeldiniz');await sec(ad).check();kontrol(await p.locator('.krs-ac:visible a, .krs-ac:visible button').count()===1,'görünen düğme '+ad);await m.getByRole('link',{name:d,exact:true}).click();await p.waitForURL('**'+y+'*')}
  for(const [d,y] of [['Kodumu yaz','/davet'],['Hesabım var, giriş yap','/giris?calisan=kooperatif']]){await p.goto(K+'/hosgeldiniz');await sec('Kooperatifte çalışıyorum').check();kontrol(await p.locator('.krs-ac:visible a').count()===2,'kooperatif çalışanı düğmeleri');if(S)await p.screenshot({path:S+'/karsilama-koopcalisan.png',fullPage:true});await m.getByRole('link',{name:d,exact:true}).click();await p.waitForURL(u=>u.pathname+u.search===y)}
  await p.getByText('Kooperatif yöneticinizin verdiği').waitFor();
  await p.goto(K+'/hosgeldiniz');kontrol(await sec('Çiftliğim var').isChecked(),'ilk seçim');kontrol((await p.locator('.krs-foto .yeni').getAttribute('src')).includes('hub-farm'),'ilk fotoğraf');await sec('Çiftliğim var').focus();await p.keyboard.press('ArrowDown');kontrol(await sec('Kooperatif yönetiyorum').isChecked(),'klavye');kontrol((await p.locator('.krs-foto .yeni').getAttribute('src')).includes('karsila-koop'),'fotoğraf');kontrol(!(await m.getByRole('link',{name:'Çiftliğimi kur'}).count()),'kapalı seçenek okunuyor');
  await m.getByRole('button',{name:'Örnek kooperatifi gez'}).waitFor();if(S)await p.screenshot({path:S+'/karsilama-koop.png',fullPage:true});
  await m.getByRole('button',{name:'Bütün Agrovia ürünleri'}).click();await m.getByRole('link',{name:/Agrovia Milk/}).click();await p.waitForURL('**/urun/milk');kontrol(!(await p.getByText('İnternet yokken').count()),'yanlış internetsiz sözü');await p.getByRole('button',{name:'Geri',exact:true}).click();await m.getByRole('link',{name:/Agrovia Vet/}).click();await p.waitForURL('**/urun/vet');await p.getByRole('link',{name:'Ürünlere dön'}).click();await m.getByRole('link',{name:/Agrovia Sense/}).waitFor()});
await t('Üretici kodu girişten sonra hazır gelir; kişi onaylamadan bağlanmaz; bağlanınca kod silinir',async(p,k)=>{await kodYaz(p);await p.getByRole('link',{name:'Hesabım var, giriş yap'}).click();await giris(p);await p.getByText('K7M-4PX').waitFor();
  const d=p.getByRole('button',{name:'Test Çiftliği çiftliğini bağla'});await d.waitFor();kontrol(!k.bag.length,'onaysız bağladı');if(S)await p.screenshot({path:S+'/karsilama-2.png'});await d.click();await p.getByRole('heading',{name:'Kooperatife bağlandınız'}).waitFor();
  kontrol(k.bag.length===1&&JSON.stringify(k.bag[0])==='{"p_kod":"K7M-4PX"}',JSON.stringify(k.bag));kontrol(!(await p.evaluate(()=>localStorage.getItem('agrovia_davet_kodu'))),'kod duruyor');
  await p.getByRole('button',{name:'Çiftliğime git'}).click();await p.locator('.bottomnav').waitFor();await p.waitForTimeout(400);kontrol(yol(p)==='/',yol(p))});
await t('Geçersiz kodda sunucunun nedeni yazar, başarı gösterilmez',async(p,k)=>{k.gecersiz=true;await kodYaz(p);await p.getByRole('link',{name:'Hesabım var, giriş yap'}).click();await giris(p);await p.getByRole('button',{name:'Test Çiftliği çiftliğini bağla'}).click();
  await p.getByRole('alert').getByText('Bu kod geçerli değil').waitFor();kontrol(!(await p.getByText('Kooperatife bağlandınız').count()),'başarı')});
await t('Çiftlik personeli çiftliği kooperatife bağlayamaz',async(p,k)=>{k.rol='personel';await kodYaz(p);await p.getByRole('link',{name:'Hesabım var, giriş yap'}).click();await giris(p);await p.getByText('Kooperatife bağlanmayı çiftlik sahibi yapar.').waitFor();kontrol(!(await p.getByRole('button',{name:/çiftliğini bağla/}).count()),'düğme')});
console.log(`${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
