// Agrovia ürünleri (Hub) seçim ekranı: Farm mevcut çiftliği, Coop mevcut kooperatif panelini, Milk sütçünün (süt toplayıcı) ekranını açar;
//  Vet ve Sense "Yakında" konsept sayfasıdır; yetki kart görünümünden gelmez.
//  A) Deneme modu (vite :5199)  B) Sahte Supabase (vite :5299, VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte)
// Kullanım: node tests/e2e/hub.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const esit=(a,c)=>{if(a!==c)throw new Error(`${a} ≠ ${c}`)};
const yol=(p)=>new URL(p.url()).pathname;
const menu=(p)=>p.getByRole('navigation',{name:'Agrovia ürünleri arasında geçiş'});
const ac=async(p)=>{await p.getByRole('button',{name:'Agrovia ürünleri'}).click();await menu(p).waitFor()};
const urunler=async(p)=>{await ac(p);await menu(p).getByRole('button',{name:'Agrovia ana sayfa'}).click();await p.locator('.hub-kartlar').first().waitFor()};

{const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const p=await c.newPage();p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();
await t('Deneme: girişten sonra önce ürün seçimi görünür; ürüne girince yenilemede yeniden sorulmaz, yeni açılışta sorulur',async()=>{await p.locator('.hub-kartlar').first().waitFor();esit(yol(p),'/hub');
  await p.getByRole('button',{name:'Agrovia Farm'}).click();await p.locator('.bottomnav').waitFor();esit(yol(p),'/');await p.reload();await p.locator('.bottomnav').waitFor();await p.waitForTimeout(400);esit(yol(p),'/');
  const yeni=()=>p.evaluate(()=>sessionStorage.removeItem('agrovia_urun_secildi'));
  await yeni();await p.goto('http://localhost:5199/');await p.locator('.hub-kartlar').first().waitFor();esit(yol(p),'/hub');
  await yeni();await p.goto('http://localhost:5199/sut');await p.locator('.bottomnav').waitFor();esit(yol(p),'/sut');await p.goto('http://localhost:5199/');await p.locator('.bottomnav').waitFor();esit(yol(p),'/')});
await t('Deneme: üstteki amblemden ürün değiştirilir: Farm → Coop → Milk → Coop → Farm → ana sayfa; menü sığar, Escape kapatır',async()=>{
  for(const [w,z] of [[360,'normal'],[360,'cokbuyuk'],[390,'normal'],[1440,'normal']]){await p.setViewportSize({width:w,height:800});await p.evaluate(z=>document.documentElement.dataset.yazi=z,z);await ac(p);await p.waitForTimeout(150);
    const k=await menu(p).boundingBox();if(k.x<0||k.x+k.width>w||await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw new Error('taşma '+w+z);if(S)await p.screenshot({path:`${S}/menu-farm-${w}-${z}.png`});
    await p.keyboard.press('Escape');esit(await menu(p).count(),0)}
  await p.evaluate(()=>{delete document.documentElement.dataset.yazi});await p.setViewportSize({width:390,height:844});
  await ac(p);await menu(p).getByRole('button',{name:'Agrovia Farm Şu an buradasınız'}).waitFor();esit(await menu(p).getByRole('button').count(),4);
  await menu(p).getByRole('button',{name:'Agrovia Coop'}).click();await p.locator('.yonetim.koop').waitFor();esit(yol(p),'/kooperatif');await p.waitForTimeout(500);await p.evaluate(()=>document.querySelectorAll('.sheet.show,.scrim.show').length);
  await p.evaluate(()=>document.querySelector('.marka-dugme').click());await menu(p).getByRole('button',{name:'Agrovia Milk'}).evaluate(e=>e.click());await p.locator('.koop-onizleme').waitFor();
  await p.evaluate(()=>document.querySelector('.marka-dugme').click());await menu(p).getByRole('button',{name:'Agrovia Milk Şu an buradasınız'}).waitFor();if(S)await p.screenshot({path:S+'/menu-milk.png'});
  await menu(p).getByRole('button',{name:'Agrovia Coop'}).evaluate(e=>e.click());await p.waitForTimeout(400);esit(await p.locator('.koop-onizleme').count(),0);
  await p.evaluate(()=>document.querySelector('.marka-dugme').click());await menu(p).getByRole('button',{name:'Agrovia Farm'}).evaluate(e=>e.click());await p.locator('.bottomnav').waitFor();esit(yol(p),'/')});
await t('Deneme: ilk sayfada adı yazılı "Ürün değiştir" düğmesi görünür ve geçiş yapar; öbür sayfalarda yoktur',async()=>{
  const d=()=>p.getByRole('button',{name:/Ürün değiştir/});
  for(const [w,z] of [[360,'normal'],[360,'cokbuyuk'],[1440,'normal'],[390,'normal']]){await p.setViewportSize({width:w,height:844});await p.evaluate(z=>document.documentElement.dataset.yazi=z,z);await d().waitFor();await d().click();await menu(p).waitFor();
    const k=await menu(p).boundingBox();if(k.x<0||k.x+k.width>w||await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw new Error('taşma '+w+z);if(S)await p.screenshot({path:`${S}/serit-${w}-${z}.png`});await p.keyboard.press('Escape')}
  await p.evaluate(()=>{delete document.documentElement.dataset.yazi});await p.evaluate(()=>scrollTo(0,0));
  await d().click();await menu(p).getByRole('button',{name:'Agrovia Coop'}).click();await p.locator('.yonetim.koop').waitFor();await p.getByRole('button',{name:'Agrovia Coop Ürün değiştir'}).waitFor();if(S)await p.screenshot({path:S+'/serit-koop.png'});
  await d().evaluate(e=>e.click());await menu(p).getByRole('button',{name:'Agrovia Farm'}).evaluate(e=>e.click());await p.locator('.bottomnav').waitFor();
  await p.locator('.bottomnav').getByText('Süt',{exact:true}).click();await p.waitForTimeout(500);esit(await d().count(),0);await p.locator('.bottomnav').getByText('Ana Panel').click();await d().waitFor()});
await t('Deneme: amblemden ürün seçimine dönülür',async()=>{await urunler(p);await p.getByRole('heading',{name:'Hoş geldiniz'}).waitFor();
  esit(yol(p),'/hub');esit(await p.locator('.hub-kartlar:not(.hub-davet) .hub-kart').count(),5);esit(await p.locator('.hub-kart').filter({hasText:'Yakında'}).count(),2)});
await t('Deneme: Vet ve Sense konsept sayfasını açar: Yakında, örnek ekran uyarısı, taşma yok; geri ürünlere döner',async()=>{
  for(const [x,y] of [['Vet','/hub/vet'],['Sense','/hub/sense']]){await p.getByRole('button',{name:'Agrovia '+x}).click();await p.getByRole('heading',{level:1,name:'Agrovia '+x}).waitFor();esit(yol(p),y);
    await p.getByText('Yakında',{exact:true}).waitFor();await p.getByText('Örnek ekran – gerçek kayıt değildir').waitFor();await p.getByText('Bu ürün henüz hazır değil;').waitFor();
    esit(await p.locator('.konsept button').count(),1);
    for(const [w,h] of [[360,740],[1440,900]])for(const z of ['normal','cokbuyuk']){await p.setViewportSize({width:w,height:h});await p.evaluate(z=>document.documentElement.dataset.yazi=z,z);await p.waitForTimeout(150);
      if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw new Error('taşma '+x+w+z);if(S)await p.screenshot({path:`${S}/konsept-${x}-${w}-${z}.png`,fullPage:true})}
    await p.evaluate(()=>{delete document.documentElement.dataset.yazi});await p.setViewportSize({width:390,height:844});
    await p.getByRole('button',{name:'Agrovia ürünleri'}).click();await p.locator('.hub-kartlar').first().waitFor()}
  await p.goto('http://localhost:5199/hub/olmayan');await p.locator('.hub-kartlar').first().waitFor();esit(yol(p),'/hub')});
await t('360–1440 px ve çok büyük yazı: taşma yok, fotoğraflar yüklü',async()=>{
  for(const [w,h] of [[360,740],[390,844],[820,1180],[1440,900]])for(const y of ['normal','cokbuyuk']){await p.setViewportSize({width:w,height:h});await p.evaluate(y=>document.documentElement.dataset.yazi=y,y);await p.waitForTimeout(150);
    if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw new Error('taşma '+w+' '+y);
    const tasan=await p.evaluate(()=>[...document.querySelectorAll('.hub-kartlar:not(.hub-davet) .hub-kart')].filter(k=>{const r=k.getBoundingClientRect(),d=k.querySelector('.hub-durum')?.getBoundingClientRect(),i=k.querySelector('.hub-ad').getBoundingClientRect(),z=k.querySelector('.hub-yazi').getBoundingClientRect();
      return z.top<r.top-1||[...k.querySelectorAll('.hub-yazi *')].some(e=>e.getBoundingClientRect().right>r.right+1)||(d&&d.bottom>i.top&&d.top<i.bottom&&d.left<i.right&&d.right>i.left)}).map(k=>k.className));
    if(tasan.length)throw new Error(w+' '+y+' '+tasan);if(S)await p.screenshot({path:`${S}/hub-${w}-${y}.png`})}
  await p.evaluate(()=>{delete document.documentElement.dataset.yazi});await p.setViewportSize({width:390,height:844});
  if(await p.evaluate(()=>[...document.querySelectorAll('.hub-kart img')].some(i=>!i.naturalWidth)))throw new Error('fotoğraf yok')});
await t('Deneme: Farm mevcut çiftliği açar; süt ve besi hayvanları aynı çiftliktedir',async()=>{await p.getByRole('button',{name:'Agrovia Farm'}).click();await p.locator('.bottomnav').waitFor();esit(yol(p),'/');
  await p.getByRole('link',{name:'Hayvanlar'}).first().click();await p.getByText('Paşa').first().waitFor();await p.getByText('Sarıkız').first().waitFor()});
await t('Deneme: Diğer menüsünden de açılır; Coop kooperatif panelini, oradaki amblem yine ürün seçimini açar',async()=>{await p.getByRole('link',{name:'Diğer'}).click();await p.locator('.menu button',{hasText:'Agrovia ürünleri'}).click();
  await p.getByRole('button',{name:'Agrovia Coop'}).click();await p.locator('.yonetim.koop').waitFor();esit(yol(p),'/kooperatif');await p.waitForTimeout(500);
  await p.evaluate(()=>document.querySelector('.marka-dugme').click());await menu(p).getByRole('button',{name:'Agrovia ana sayfa'}).evaluate(e=>e.click());await p.locator('.hub').waitFor();esit(yol(p),'/hub')});
await t('Deneme: Milk sütçünün ekranını açar: yalnız kendi üyeleri, yönetici bölümleri yok; başka sütçü seçilebilir',async()=>{await p.getByRole('button',{name:'Agrovia Milk'}).click();
  const o=p.locator('.koop-onizleme');await o.waitFor();esit(yol(p),'/kooperatif');esit(new URL(p.url()).search,'');
  for(const x of ['Finans','Çalışanlar','Depo'])esit(await p.locator('.yonetim-sekme').getByRole('link',{name:x}).count(),0);
  const sec=o.locator('select');if(await sec.count()){const once=await o.locator('b').first().evaluate(e=>e.parentElement.textContent);const v=await sec.locator('option').evaluateAll(l=>l.map(x=>x.value));await sec.selectOption(v[1]);esit(await sec.inputValue(),v[1]);if(once===await o.locator('b').first().evaluate(e=>e.parentElement.textContent))throw new Error('sütçü değişmedi')}
  if(S)await p.screenshot({path:S+'/milk-390.png'});
  await p.locator('.yonetim-sekme').getByRole('link',{name:'Süt alımı'}).click();await p.getByRole('heading',{name:'Süt alımı'}).waitFor();
  await p.evaluate(()=>document.querySelector('.marka-dugme').click());await menu(p).getByRole('button',{name:'Agrovia Coop'}).evaluate(e=>e.click());await p.locator('.yonetim.koop').waitFor();await p.waitForTimeout(400);esit(await o.count(),0);
  await p.evaluate(()=>document.querySelector('.marka-dugme').click());await menu(p).getByRole('button',{name:'Agrovia ana sayfa'}).evaluate(e=>e.click());await p.locator('.hub').waitFor()});
await t('Deneme: tarayıcı geri tuşu bir önceki ekrana döner',async()=>{await p.goBack();await p.locator('.yonetim.koop').waitFor()});
if(er.length){fail++;console.log('✗ sayfa hatası',er.join(' | '))}await c.close()}

const U={id:'00000000-0000-4000-8000-0000000000e3',email:'biri@koop.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const sayfa=async(koop,ciftlik)=>{const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();p.setDefaultTimeout(10000);
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',r=>{const u=r.request().url();
    if(u.includes('/rpc/kooperatif_bilgisi'))return r.fulfill({json:koop});
    if(u.includes('/auth/v1/user'))return r.fulfill({json:U});
    if(u.includes('/rpc/'))return r.fulfill({json:null});
    if(ciftlik&&u.includes('/rest/v1/farm_members')){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return r.fulfill({json:(r.request().headers().accept??'').includes('pgrst.object')?x:[x]})}
    return r.fulfill({json:(r.request().headers().accept??'').includes('pgrst.object')?null:[]})});
  await p.addInitScript((U)=>localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U})),U);
  await p.goto('http://localhost:5299/hub');await p.locator('.hub-kart').first().waitFor();return p};
const YON={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici',calisan_id:'c0',calisan_ad:'Ayşe Yönetici',ana:true};
await t('Sahte sunucu: çiftçiye Coop ve Milk kapalıdır, nedeni yazar',async()=>{const p=await sayfa(null);await p.locator('.hub-kart.coop',{hasText:'Kooperatif hesabı gerekli'}).waitFor();esit(await p.getByRole('button',{name:'Agrovia Coop'}).count(),0);
  await p.locator('.hub-kart.milk',{hasText:'Kooperatif hesabı gerekli'}).waitFor();esit(await p.getByRole('button',{name:'Agrovia Milk'}).count(),0);
  await p.getByRole('button',{name:'Agrovia Farm'}).click();await p.waitForTimeout(800);esit(yol(p),'/');await p.close()});
// Sürüm 4.99: tek ürünü olan hesapta düğme gizleniyordu; geçiş yalnız amblemdeydi ve anlaşılmıyordu
await t('Sahte sunucu: yalnız çiftliği olan hesapta da "Ürün değiştir" görünür; dokununca ürün seçimi açılır',async()=>{const p=await sayfa(null,true);
  await p.addLocatorHandler(p.getByRole('dialog').last(), async d=>{await d.getByRole('button',{name:'Kapat',exact:true}).first().click()},{noWaitAfter:true,times:4});
  await p.getByRole('button',{name:'Agrovia Farm'}).click();
  const d=p.getByRole('button',{name:'Agrovia Farm Ürün değiştir'});await d.waitFor();esit(await d.getAttribute('aria-expanded'),null);if(S)await p.screenshot({path:S+'/serit-tek.png'});
  await d.click();await p.locator('.hub-kart.coop',{hasText:'Kooperatif hesabı gerekli'}).waitFor();esit(yol(p),'/hub');esit(await menu(p).count(),0);await p.close()});
await t('Sahte sunucu: kooperatif yöneticisi Farm seçince çiftlikte kalır, Coop seçince panele döner',async()=>{const p=await sayfa(YON);await p.getByRole('button',{name:'Agrovia Farm'}).click();await p.waitForTimeout(1200);esit(yol(p),'/');
  await p.goto('http://localhost:5299/hub');await p.getByRole('button',{name:'Agrovia Coop'}).click();await p.waitForTimeout(800);esit(yol(p),'/kooperatif');
  await p.goto('http://localhost:5299/');await p.waitForURL('**/kooperatif');
  // İlk açılışta kurulum veya rehber menüyü örtüyorsa kullanıcı gibi kapat.
  await p.addLocatorHandler(p.getByRole('dialog').last(), async d=>{await d.getByRole('button',{name:'Kapat',exact:true}).first().click()},{noWaitAfter:true,times:4});
  await p.locator('.marka-dugme').first().click();await menu(p).getByRole('button',{name:'Agrovia Farm'}).click();await p.waitForURL('http://localhost:5299/');await p.waitForTimeout(800);esit(yol(p),'/');await p.close();
  const y=await sayfa(YON);await y.goto('http://localhost:5299/');await y.waitForURL('**/hub');await y.close()});
await t('Sahte sunucu: sütçü çiftliğe ve yönetime geçemez, Milk kendi ekranını açar; amblem menüsünde yalnız Milk ve ana sayfa var',async()=>{const p=await sayfa({...YON,rol:'personel',ana:false});await p.locator('.hub-kart.farm',{hasText:'Çiftlik hesabı gerekli'}).waitFor();esit(await p.getByRole('button',{name:'Agrovia Farm'}).count(),0);
  await p.locator('.hub-kart.coop',{hasText:'Yönetici hesabı gerekli'}).waitFor();esit(await p.getByRole('button',{name:'Agrovia Coop'}).count(),0);
  await p.getByRole('button',{name:'Agrovia Milk'}).click();await p.locator('.yonetim.koop').waitFor();await p.waitForTimeout(500);esit(new URL(p.url()).search,'');esit(await p.locator('.koop-onizleme').count(),0);await p.getByRole('button',{name:'Agrovia Milk Ürün değiştir'}).waitFor();await ac(p);esit(await menu(p).getByRole('button').count(),2);await p.keyboard.press('Escape');await p.close()});
await t('Sahte sunucu: sütçüsü olmayan kooperatifte Milk, yöneticiye Süt alımını açar',async()=>{const p=await sayfa(YON);await p.getByRole('button',{name:'Agrovia Milk'}).click();await p.waitForURL('**/kooperatif/sut');await p.getByRole('heading',{name:'Süt alımı'}).waitFor();esit(await p.locator('.koop-onizleme').count(),0);await p.close()});
await t('Sahte sunucu: giriş yapmamış kişi giriş ekranına gider',async()=>{const c=await b.newContext();const p=await c.newPage();await p.goto('http://localhost:5299/hub');await p.waitForURL('**/giris',{timeout:10000});await c.close()});
console.log(`${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
