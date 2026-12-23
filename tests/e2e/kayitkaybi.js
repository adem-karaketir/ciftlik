// Sürüm 4.92–5.2 – süt kaydı kaybolmaz: çevrimdışıyken başka telefon aynı günü yazarsa birleşir; çakışırsa kayıt telefonda kalır ve
// "Benimkini yaz" ile yazılır; formda çakışma sorusu; bozuk kayıt sağlamları engellemez. Sahte Supabase (sürümlü milk_days) ile.
// Ayrı Vite gerekir: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299
// Kullanım: node tests/e2e/kayitkaybi.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,gun,fn)=>{try{await kur(gun);await fn();if(er.length)throw new Error('sayfa hatası: '+er.join(' | '));ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}finally{await c?.close()}};
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const d=new Date(),bugun=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const BOS={sabah_l:null,aksam_l:null,toplam_l:0,buzagi_l:0,harici_l:0,ilacli_l:0,dokulen_l:0,tek_giris:false,ilacli_ayri_onay:false,notlar:null};
// Sürüm 5.2: her senaryo KENDİ tarayıcı ortamında (ayrı depo, ayrı sunucu kaydı) başlar; biri ötekinin kaydını ya da kilidini göremez.
let c,p,s,kart,y,er;
const baskaTelefon=(x)=>{y.gun={...(y.gun||{...BOS,tarih:bugun,version:0}),...x,version:(y.gun?y.gun.version:0)+1}};
const kur=async(gun)=>{y={kapali:false,gun:null,ret:null};er=[];const y0=y,er0=er;if(gun)baskaTelefon(gun);
c=await b.newContext({viewport:{width:390,height:844}});p=await c.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>er0.push(e.message));s=p.locator('.sheet.show');kart=p.locator('.card',{hasText:'Gönderilemeyen süt kayıtları'});
await c.route('http://sahte.supabase.test/**',async(r)=>{const y=y0;const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');const m=r.request().method();
  if(y.kapali)return r.abort('internetdisconnected');const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
  if(u.pathname.startsWith('/auth/v1/user'))return js(U);
  if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Dere Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
  if(u.pathname==='/rest/v1/farm_settings'){const x={farm_id:'f1',sut_takip:'tank'};return js(tek?x:[x])}
  if(u.pathname==='/rest/v1/milk_days'){
    if(m==='GET'){const L=y.gun?[{...y.gun,satisa_ayrilan_l:y.gun.toplam_l-y.gun.buzagi_l}]:[];return js(tek?L[0]??null:L)}
    if(y.ret)return js(y.ret,400);const g=r.request().postDataJSON();
    if(m==='POST'){if(y.gun)return js({code:'23505',message:'duplicate key'},409);baskaTelefon(g);return js(null,201)}
    if(u.searchParams.get('version')!=='eq.'+y.gun.version)return js([]);baskaTelefon(g);return js([{id:'g'}])}
  if(u.pathname==='/rest/v1/cow_milk_records'&&m==='GET')return r.fulfill({status:200,contentType:'application/json',headers:{'content-range':'*/0','access-control-allow-origin':'*','access-control-expose-headers':'content-range'},body:'[]'}); // gerçek sunucu gibi kesin sayı (5.1)
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
  return js(tek?null:[])});
await c.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));localStorage.setItem('agrovia_rehber_goruldu','1')},U);
await p.goto('http://localhost:5299/sut');await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:3000}).catch(()=>{});await p.getByRole('button',{name:/Süt ekle/}).first().waitFor()};
const gir=async(sabah,aksam)=>{await p.getByRole('button',{name:/Süt ekle/}).first().click();await s.waitFor();if(sabah!=null)await s.getByLabel('Sabah',{exact:true}).fill(sabah);if(aksam!=null)await s.getByLabel('Akşam',{exact:true}).fill(aksam);await s.getByRole('button',{name:'Kaydet'}).click()};
const kopuk=async()=>{y.kapali=true;await p.evaluate(()=>window.dispatchEvent(new Event('offline')))},gel=async()=>{y.kapali=false;await p.evaluate(()=>window.dispatchEvent(new Event('online')))};
const olana=async(f)=>{for(let i=0;i<200&&!f();i++)await p.waitForTimeout(100);await p.waitForTimeout(300)};
/** Telefonda bekleyen kayıtların anahtarları (biten kayıtların işareti sayılmaz) */
const bekleyen=()=>p.evaluate(()=>Object.keys(localStorage).filter((k)=>/^agrovia_bekleyen_.*#/.test(k)&&localStorage.getItem(k)!=='"bitti"'&&!Object.keys(localStorage).some((x)=>/^agrovia_b[^e]/.test(x)&&x.endsWith(k.slice(k.indexOf('#')))&&localStorage.getItem(x)==='1')));
const bitsin=async(L)=>{for(let i=0;i<150;i++){const k=await bekleyen();if(!L.some((x)=>k.includes(x)))return;await p.waitForTimeout(200)}throw new Error('kayıt telefonda kaldı: '+L.join())};
const T180={sabah_l:100,aksam_l:80,toplam_l:180,buzagi_l:5};

await t('Çevrimdışı sabah girildi, bu arada başka telefon akşamı ve buzağıyı yazdı: ikisi de kalır',null,async()=>{await kopuk();await gir('100');await p.getByText(/kayıt telefonda saklandı/).waitFor();
  baskaTelefon({aksam_l:80,toplam_l:80,buzagi_l:5,notlar:'B notu'});await gel();await p.getByText(/bekleyen süt kaydı gönderildi/).waitFor({timeout:40000});
  const g=y.gun;if(g.sabah_l!==100||g.aksam_l!==80||g.toplam_l!==180||g.buzagi_l!==5||g.notlar!=='B notu')throw new Error(JSON.stringify(g))});
await t('Aynı alan iki yerde değişti: üzerine yazılmaz, kayıt telefonda nedeniyle kalır, başka sayfada şerit görünür; "Benimkini yaz" yalnız çakışan alanı yazar',T180,async()=>{await kopuk();await gir('110');await p.getByText(/kayıt telefonda saklandı/).waitFor();
  baskaTelefon({sabah_l:105,toplam_l:185});await gel();await kart.getByText(/Sabah: sizinki 110 L, kayıtlı olan 105 L/).waitFor({timeout:40000});if(y.gun.sabah_l!==105)throw new Error('ezdi');
  if(S)await kart.screenshot({path:S+'/kayitkaybi-kart.png'});
  await p.evaluate(()=>{history.pushState({},'','/');dispatchEvent(new PopStateEvent('popstate'))});const se=p.locator('a.cevrimdisi-serit',{hasText:'1 süt kaydı gönderilemedi'});await se.waitFor();if(S)await p.screenshot({path:S+'/kayitkaybi-serit.png'});await se.click();await kart.waitFor();
  await kart.getByRole('button',{name:'Benimkini yaz'}).click();await kart.waitFor({state:'detached'});await olana(()=>y.gun.sabah_l===110);
  const g=y.gun;if(g.sabah_l!==110||g.aksam_l!==80||g.toplam_l!==190||g.buzagi_l!==5)throw new Error(JSON.stringify(g))});
await t('Formda çakışma: kaydedilmez, "Kayıtlı olanı göster" / "Benimkini yaz" sorulur',{sabah_l:110,aksam_l:80,toplam_l:190,buzagi_l:5},async()=>{baskaTelefon({aksam_l:90,toplam_l:200});await gir(null,'70');
  await s.getByText(/Akşam: sizinki 70 L, kayıtlı olan 90 L/).waitFor();if(y.gun.aksam_l!==90)throw new Error('ezdi');const k=await s.getByRole('button',{name:'Benimkini yaz'}).boundingBox();const kd=await s.getByRole('button',{name:'Kaydet',exact:true}).boundingBox();if(k.y+k.height>kd.y+1)throw new Error('uyarı ekranda görünmüyor');if(S)await p.screenshot({path:S+'/kayitkaybi-form.png'});
  await s.getByRole('button',{name:'Kayıtlı olanı göster'}).click();if(await s.getByLabel('Akşam',{exact:true}).inputValue()!=='90')throw new Error('kayıtlı olan gösterilmedi');
  baskaTelefon({aksam_l:95,toplam_l:205});await s.getByLabel('Akşam',{exact:true}).fill('70');await s.getByRole('button',{name:'Kaydet',exact:true}).click();await s.getByText(/kayıtlı olan 95 L/).waitFor();
  // Sürüm 4.93: uyarı ekrandayken üçüncü bir değişiklik olursa görülmeyen değer ezilmez, yeniden sorulur
  baskaTelefon({aksam_l:97,toplam_l:207});await s.getByRole('button',{name:'Benimkini yaz'}).click();await s.getByText(/kayıtlı olan 97 L/).waitFor();if(y.gun.aksam_l!==97)throw new Error('görülmeyen değer ezildi');
  await s.getByRole('button',{name:'Benimkini yaz'}).click();await s.waitFor({state:'detached'});if(y.gun.aksam_l!==70||y.gun.sabah_l!==110)throw new Error(JSON.stringify(y.gun))});
await t('Sunucu reddederse kayıt silinmez; sorun geçince "Yeniden gönder" yazar',T180,async()=>{await kopuk();await gir('111');await p.getByText(/kayıt telefonda saklandı/).waitFor();y.ret={code:'P0001',message:'Deneme reddi.'};await gel();
  await kart.getByText('Deneme reddi.').waitFor({timeout:40000});y.ret=null;await kart.getByRole('button',{name:'Yeniden gönder'}).click();await kart.waitFor({state:'detached'});await olana(()=>y.gun.sabah_l===111);if(y.gun.sabah_l!==111)throw new Error(JSON.stringify(y.gun))});
await t('Bozuk kayıt ayrılır, sağlam bekleyen kayıt gönderilir; onayla silinir',T180,async()=>{await kopuk();await gir('112');await p.getByText(/kayıt telefonda saklandı/).waitFor();const L=await bekleyen();if(L.length!==1)throw new Error('telefonda '+L.length);
  await p.evaluate(()=>{const k=Object.keys(localStorage).find((x)=>/^agrovia_bekleyen_.*#/.test(x)).split('#')[0];localStorage.setItem(k,JSON.stringify([{id:'x',tur:'eski'}]))});await gel();
  await bitsin(L);if(y.gun.sabah_l!==112)throw new Error(JSON.stringify(y.gun));await kart.getByText('Okunamayan kayıt').waitFor();
  await kart.getByRole('button',{name:'Sil'}).click();await p.getByRole('button',{name:'Evet, sil'}).click();await kart.waitFor({state:'detached'})});
await t('Yalnız akşamı kayıtlı gün: form sabah/akşam açılır, not değişince akşam kaydı silinmez',{aksam_l:40,toplam_l:40},async()=>{await p.getByRole('button',{name:/Süt ekle/}).first().click();await s.waitFor();
  if(await s.getByLabel('Akşam',{exact:true}).inputValue()!=='40')throw new Error('akşam kutusu dolu gelmedi');await s.getByLabel(/^Not/).fill('yeni not');await s.getByRole('button',{name:'Kaydet',exact:true}).click();await s.waitFor({state:'detached'});
  const g=y.gun;if(g.aksam_l!==40||g.toplam_l!==40||g.tek_giris||g.notlar!=='yeni not')throw new Error(JSON.stringify(g))});
// Sürüm 4.97: aynı telefonda iki sekme (aynı depo). Tam aynı anda araya girme src/data/kayitKaybi3.test.ts'te adım adım denenir.
await t('İki sekme çevrimdışıyken birer kayıt ekler: ikisi de telefonda kalır, internet gelince ikisi de yazılır',null,async()=>{
  const q=await c.newPage();q.setDefaultTimeout(12000);q.on('pageerror',e=>er.push(e.message));await q.goto('http://localhost:5299/sut');await q.getByRole('button',{name:/Süt ekle/}).first().waitFor();await q.waitForTimeout(500);
  await kopuk();await q.evaluate(()=>window.dispatchEvent(new Event('offline')));const sq=q.locator('.sheet.show');
  await p.getByRole('button',{name:/Süt ekle/}).first().click();await s.getByLabel('Sabah',{exact:true}).fill('60');await q.getByRole('button',{name:/Süt ekle/}).first().click();await sq.getByLabel('Akşam',{exact:true}).fill('50');
  await Promise.all([s.getByRole('button',{name:'Kaydet'}).click(),sq.getByRole('button',{name:'Kaydet'}).click()]);await p.getByText(/kayıt telefonda saklandı/).waitFor();await q.getByText(/kayıt telefonda saklandı/).waitFor();
  const L=await bekleyen();if(L.length!==2)throw new Error('telefonda '+L.length);
  await gel();await q.evaluate(()=>window.dispatchEvent(new Event('online')));await olana(()=>y.gun&&y.gun.sabah_l===60&&y.gun.aksam_l===50);if(!y.gun||y.gun.sabah_l!==60||y.gun.aksam_l!==50||y.gun.toplam_l!==110)throw new Error(JSON.stringify(y.gun));
  await bitsin(L);await q.close()});
// Form açılırken ilk kutuya konan gecikmeli imleç, kişinin dokunduğu kutudan imleci almaz (telefon yavaşken rakam yanlış kutuya gidiyordu)
await t('Form açılır açılmaz Akşam kutusuna dokunulursa imleç orada kalır; dokunulmazsa Sabah kutusuna gelir',null,async()=>{
  const odak=()=>p.evaluate(()=>[...document.querySelectorAll('.sheet.show input')].indexOf(document.activeElement)),ac=()=>p.getByRole('button',{name:/Süt ekle/}).first().click();
  await ac();await s.waitFor();await p.waitForTimeout(250);const sabah=await odak();await p.keyboard.press('Escape');await s.waitFor({state:'detached'});
  await p.evaluate(()=>{const g=new MutationObserver(()=>{const L=document.querySelectorAll('.sheet.show input');if(L.length){g.disconnect();[...document.querySelectorAll('.sheet.show label')].find((x)=>x.textContent==='Akşam')?.click();window.__aksam=[...L].indexOf(document.activeElement)}});g.observe(document.body,{childList:true,subtree:true})});
  await ac();await s.waitFor();await p.waitForTimeout(250);const once=await p.evaluate(()=>window.__aksam),simdi=await odak();if(sabah<0||once<0||once===sabah||simdi!==once)throw new Error(`sabah ${sabah}, dokunulan ${once}, kalan ${simdi}`)});
await b.close();console.log(`\n${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})();
