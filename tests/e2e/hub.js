// Agrovia ürünleri (Hub) seçim ekranı: Farm mevcut çiftliği, Coop mevcut kooperatif panelini açar; yetki kart görünümünden gelmez.
//  A) Deneme modu (vite :5199)  B) Sahte Supabase (vite :5299, VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte)
// Kullanım: node tests/e2e/hub.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const esit=(a,c)=>{if(a!==c)throw new Error(`${a} ≠ ${c}`)};
const yol=(p)=>new URL(p.url()).pathname;

{const c=await b.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'});const p=await c.newPage();p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.locator('.bottomnav').waitFor();
await t('Deneme: girişte çiftlik doğrudan açılır, amblem ürün seçimini açar',async()=>{esit(yol(p),'/');await p.getByRole('button',{name:'Agrovia ürünleri'}).click();await p.getByRole('heading',{name:'Agrovia ürünleri'}).waitFor();
  esit(yol(p),'/hub');esit(await p.locator('.hub-kart').count(),5);esit(await p.locator('.hub-kart').filter({hasText:'Yakında'}).count(),3)});
await t('Deneme: açılmamış ürünler düğme değildir',async()=>{for(const x of ['Milk','Vet','Sense'])esit(await p.getByRole('button',{name:'Agrovia '+x}).count(),0)});
await t('360–1440 px ve çok büyük yazı: taşma yok, fotoğraflar yüklü',async()=>{
  for(const [w,h] of [[360,740],[390,844],[820,1180],[1440,900]])for(const y of ['normal','cokbuyuk']){await p.setViewportSize({width:w,height:h});await p.evaluate(y=>document.documentElement.dataset.yazi=y,y);await p.waitForTimeout(150);
    if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1))throw new Error('taşma '+w+' '+y);
    const tasan=await p.evaluate(()=>[...document.querySelectorAll('.hub-kart')].filter(k=>{const r=k.getBoundingClientRect(),d=k.querySelector('.hub-durum')?.getBoundingClientRect(),i=k.querySelector('.hub-ad').getBoundingClientRect(),z=k.querySelector('.hub-yazi').getBoundingClientRect();
      return z.top<r.top-1||[...k.querySelectorAll('.hub-yazi *')].some(e=>e.getBoundingClientRect().right>r.right+1)||(d&&d.bottom>i.top&&d.left<i.right&&d.right>i.left&&i.left+i.width>0&&!k.classList.contains('sense'))}).map(k=>k.className));
    if(tasan.length)throw new Error(w+' '+y+' '+tasan);if(S)await p.screenshot({path:`${S}/hub-${w}-${y}.png`})}
  await p.evaluate(()=>{delete document.documentElement.dataset.yazi});await p.setViewportSize({width:390,height:844});
  if(await p.evaluate(()=>[...document.querySelectorAll('.hub-kart img')].some(i=>!i.naturalWidth)))throw new Error('fotoğraf yok')});
await t('Deneme: Farm mevcut çiftliği açar; süt ve besi hayvanları aynı çiftliktedir',async()=>{await p.getByRole('button',{name:'Agrovia Farm'}).click();await p.locator('.bottomnav').waitFor();esit(yol(p),'/');
  await p.getByRole('link',{name:'Hayvanlar'}).first().click();await p.getByText('Paşa').first().waitFor();await p.getByText('Sarıkız').first().waitFor()});
await t('Deneme: Diğer menüsünden de açılır; Coop kooperatif panelini, oradaki amblem yine ürün seçimini açar',async()=>{await p.getByRole('link',{name:'Diğer'}).click();await p.locator('.menu button',{hasText:'Agrovia ürünleri'}).click();
  await p.getByRole('button',{name:'Agrovia Coop'}).click();await p.locator('.yonetim.koop').waitFor();esit(yol(p),'/kooperatif');await p.waitForTimeout(500);
  await p.evaluate(()=>document.querySelector('.marka-dugme').click());await p.locator('.hub').waitFor();esit(yol(p),'/hub')});
await t('Deneme: tarayıcı geri tuşu bir önceki ekrana döner',async()=>{await p.goBack();await p.locator('.yonetim.koop').waitFor()});
if(er.length){fail++;console.log('✗ sayfa hatası',er.join(' | '))}await c.close()}

const U={id:'00000000-0000-4000-8000-0000000000e3',email:'biri@koop.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const sayfa=async(koop)=>{const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();p.setDefaultTimeout(10000);
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',r=>{const u=r.request().url();
    if(u.includes('/rpc/kooperatif_bilgisi'))return r.fulfill({json:koop});
    if(u.includes('/auth/v1/user'))return r.fulfill({json:U});
    if(u.includes('/rpc/'))return r.fulfill({json:null});
    return r.fulfill({json:(r.request().headers().accept??'').includes('pgrst.object')?null:[]})});
  await p.addInitScript((U)=>localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U})),U);
  await p.goto('http://localhost:5299/hub');await p.locator('.hub-kart').first().waitFor();return p};
const YON={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici',calisan_id:'c0',calisan_ad:'Ayşe Yönetici',ana:true};
await t('Sahte sunucu: çiftçiye Coop kapalıdır, nedeni yazar',async()=>{const p=await sayfa(null);await p.locator('.hub-kart.coop',{hasText:'Kooperatif hesabı gerekli'}).waitFor();esit(await p.getByRole('button',{name:'Agrovia Coop'}).count(),0);
  await p.getByRole('button',{name:'Agrovia Farm'}).click();await p.waitForTimeout(800);esit(yol(p),'/');await p.close()});
await t('Sahte sunucu: kooperatif yöneticisi Farm seçince çiftlikte kalır, Coop seçince panele döner',async()=>{const p=await sayfa(YON);await p.getByRole('button',{name:'Agrovia Farm'}).click();await p.waitForTimeout(1200);esit(yol(p),'/');
  await p.goto('http://localhost:5299/hub');await p.getByRole('button',{name:'Agrovia Coop'}).click();await p.waitForTimeout(800);esit(yol(p),'/kooperatif');
  await p.goto('http://localhost:5299/');await p.waitForURL('**/kooperatif');await p.close()});
await t('Sahte sunucu: süt toplayıcı çiftliğe geçemez; panelinde ürün seçimi düğmesi yok',async()=>{const p=await sayfa({...YON,rol:'personel',ana:false});await p.locator('.hub-kart.farm',{hasText:'Çiftlik hesabı gerekli'}).waitFor();esit(await p.getByRole('button',{name:'Agrovia Farm'}).count(),0);
  await p.getByRole('button',{name:'Agrovia Coop'}).click();await p.locator('.yonetim.koop').waitFor();esit(await p.locator('.marka-dugme').count(),0);await p.close()});
await t('Sahte sunucu: giriş yapmamış kişi giriş ekranına gider',async()=>{const c=await b.newContext();const p=await c.newPage();await p.goto('http://localhost:5299/hub');await p.waitForURL('**/giris',{timeout:10000});await c.close()});
console.log(`${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
