// Karar ekranları (Sürüm 5.24): süt maliyeti, az kazandıran inekler, önümüzdeki 3 ay, veterinere gönder. Örnek veri port 5199, personel denetimi port 5299.
// Kullanım: node tests/e2e/karar.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];const U='http://localhost:5199';
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const c=await b.newContext({viewport:{width:390,height:844},acceptDownloads:true});const p=await c.newPage();p.setDefaultTimeout(12000);const er=[];p.on('pageerror',e=>er.push(e.message));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;if(S)await p.screenshot({path:S+'/karar-hata'+fail+'.png'});console.log('✗',ad,e.message.split('\n')[0])}};
const ss=(n)=>S?p.screenshot({path:S+'/karar-'+n+'.png',fullPage:true}):null;
const tasma=async()=>{const x=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(x>1)throw new Error('yatay taşma '+x)};
await p.goto(U+'/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(1200);
await p.goto(U+'/');await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:2500}).catch(()=>{});
await t('Ana panelde litre maliyeti kartı ve ayrıntı sayfası',async()=>{
  const k=p.locator('.sm-kart');await k.getByText('Mal oluyor').waitFor();await k.scrollIntoViewIfNeeded();if(S)await k.screenshot({path:S+'/karar-kart.png'});
  await k.getByRole('button',{name:'Neye ne gidiyor?'}).click();await p.getByRole('heading',{name:'Süt maliyeti'}).waitFor();
  await p.locator('.sm-kalem li').first().getByText('Yem').waitFor();await tasma();await ss('maliyet');
  const T=(await p.locator('.sm-kalem b').allTextContents()).map(x=>+x.replace('₺','').replace(',','.')).reduce((a,b)=>a+b,0),m=+(await p.locator('.sm-uc dd').first().textContent()).replace('₺','').replace(',','.');
  if(Math.abs(T-m)>0.04)throw new Error(`kalemler ${T} toplam ${m}`)});
await t('Az kazandıran inekler nedenleriyle listelenir, hayvana gider',async()=>{
  await p.locator('a.ka-git').click();await p.getByRole('heading',{name:'Az kazandıran inekler'}).waitFor();await p.getByText('sürünün ortalaması').first().waitFor();await tasma();await ss('az');
  await p.locator('.ak-liste>li>a').first().click();await p.getByRole('button',{name:'Veterinere gönder'}).waitFor()});
await t('Veteriner özeti: şikâyet yazılır, PDF iner, para bilgisi yok',async()=>{
  await p.getByRole('button',{name:'Veterinere gönder'}).click();const d=p.locator('.sheet.show');await d.getByLabel(/Şikâyeti nedir/).fill('Topallıyor');
  await p.waitForTimeout(900);await ss('vet');
  const [i]=await Promise.all([p.waitForEvent('download',{timeout:30000}),d.getByRole('button',{name:'PDF indir'}).click({timeout:30000})]);
  if(!/^hayvan-ozeti-.*\.pdf$/.test(i.suggestedFilename()))throw new Error(i.suggestedFilename());if(S)await i.saveAs(S+'/karar-vet.pdf');
  const h=decodeURIComponent(await d.getByRole('link',{name:/WhatsApp/}).getAttribute('href'));if(!h.includes('Topallıyor')||h.includes('₺'))throw new Error(h.slice(0,80))});
await t('Önümüzdeki 3 ay: doğumlar, yaklaşık süt, bitecek yemler',async()=>{
  await p.goto(U+'/diger');await p.getByRole('button',{name:'Önümüzdeki 3 ay'}).click();await p.getByText('Doğum bekleniyor').first().waitFor();await p.getByText('3 ay sonra yaklaşık').waitFor();await p.getByText(/gün yeter/).first().waitFor();await tasma();await ss('ucay')});
await t('Telefonun paylaşma ekranı varsa PDF dokunuş anında dosya olarak paylaşılır',async()=>{await p.goto(U+'/az-kazandiran');
  await p.evaluate(()=>{navigator.canShare=()=>true;navigator.share=async(d)=>{window.__p={ad:d.files[0].name,boy:d.files[0].size,etkin:navigator.userActivation.isActive}}});
  await p.locator('.ak-liste>li>a').first().click();await p.getByRole('button',{name:'Veterinere gönder'}).click();await p.getByRole('button',{name:'PDF olarak gönder'}).click({timeout:30000});
  const x=await p.evaluate(()=>window.__p);if(!x||x.boy<5000||!x.etkin)throw new Error(JSON.stringify(x))});
await t('Personel: para sayfaları kapalı ve menüde yok, 3 ay sayfası açık (sahte sunucu, port 5299)',async()=>{const c2=await b.newContext({viewport:{width:390,height:844}}),q=await c2.newPage();q.setDefaultTimeout(12000);const V='http://localhost:5299';
  await q.route('http://sahte.supabase.test/**',(r)=>{const u=new URL(r.request().url()),tek=(r.request().headers()['accept']||'').includes('pgrst.object');const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js({id:'00000000-0000-4000-8000-0000000000a1',email:'p@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}});
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'personel',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js({code:'PGRST202',message:'yok'},404);return js(tek?null:[])});
  await q.addInitScript(()=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:{id:'00000000-0000-4000-8000-0000000000a1',email:'p@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}}}));localStorage.setItem('agrovia_rehber_goruldu','1')});
  await q.goto(V+'/diger');await q.getByRole('button',{name:'Önümüzdeki 3 ay'}).waitFor();if(await q.getByRole('button',{name:/Süt maliyeti|Az kazandıran/}).count())throw new Error('menüde görünüyor');
  for(const y of ['/maliyet','/az-kazandiran']){await q.goto(V+y);await q.waitForURL(V+'/')}
  await q.goto(V+'/onumuz');await q.getByText('3 ay içinde beklenen doğum').waitFor();await c2.close()});
await t('Bilgisayar genişliğinde taşma yok',async()=>{await p.setViewportSize({width:1280,height:900});for(const y of ['/maliyet','/az-kazandiran','/onumuz']){await p.goto(U+y);await p.locator('.page-title h1').waitFor();await p.waitForTimeout(400);await tasma();await ss('genis'+y.slice(1))}});
if(er.length){fail++;console.log('✗ sayfa hatası',er[0])}
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
