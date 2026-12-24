// Sürüm 4.44 – DUET 5. rapordan kalanlar: /ornek adresi (tanıtım sitesindeki "Önce örnekle dene"), örnek şeridinde yenileme notu,
// Diğer'den açılan sayfalarda menüde Diğer seçili, profilde telefon, yüklenirken kabuklu iskelet.
// Sahte Supabase (port 5299) ve deneme modu (port 5199) gerekir. Kullanım: node tests/e2e/paket6.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const U={id:'00000000-0000-4000-8000-0000000000s1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{telefon:'05321234567'}};
const TOKEN=JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U});
const sayfa=async({w=390,gecikme=0,oturum=false}={})=>{const p=await b.newPage({viewport:{width:w,height:844},deviceScaleFactor:1});p.setDefaultTimeout(8000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const guncelle=[];
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    if(gecikme)await new Promise(c=>setTimeout(c,gecikme));
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)}).catch(()=>{});
    if(u.pathname.startsWith('/auth/v1/user')){if(r.request().method()==='PUT'){const g=JSON.parse(r.request().postData()||'{}');guncelle.push(g);return js({...U,user_metadata:g.data})}return js(U)}
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk');
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript(({tok})=>{localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali');
    if(tok)localStorage.setItem('sb-sahte-auth-token',tok)},{tok:oturum?TOKEN:null});
  return {p,er,guncelle}};

await t('/ornek: giriş ekranı görünmeden örnek çiftlik açılır, adres / olur; şeritte yenileme notu',async()=>{const {p,er}=await sayfa();
  await p.goto('http://localhost:5299/ornek');await p.locator('.ornek-serit').waitFor();
  if(new URL(p.url()).pathname!=='/')throw new Error('adres '+p.url());
  await p.locator('.ornek-serit').getByText(/sayfayı yenileyince eklediğiniz kayıtlar silinir/).waitFor();
  if(await p.evaluate(()=>sessionStorage.getItem('agrovia_ornek'))!=='1')throw new Error('bayrak yok');
  if(S)await p.screenshot({path:S+'/p6-ornek.png'});
  if(er.length)throw new Error(er.join('|'));await p.close()});

await t('/ornek/kooperatif: örnek kooperatif paneli açılır',async()=>{const {p,er}=await sayfa();
  await p.goto('http://localhost:5299/ornek/kooperatif');await p.locator('.ornek-serit').waitFor();
  if(new URL(p.url()).pathname!=='/kooperatif')throw new Error('adres '+p.url());
  await p.getByRole('navigation',{name:'Kooperatif bölümleri'}).waitFor();
  if(er.length)throw new Error(er.join('|'));await p.close()});

await t('/ornek deneme sürümünde (sunucusuz) de doğrudan açılır',async()=>{const {p,er}=await sayfa();
  await p.goto('http://localhost:5199/ornek');await p.getByRole('navigation',{name:'Ana gezinme'}).waitFor();
  if(new URL(p.url()).pathname!=='/')throw new Error('adres '+p.url());
  if(er.length)throw new Error(er.join('|'));await p.close()});

await t('Menü: Raporlar, Yem, Ayarlar açıkken Diğer seçili; ana sekmelerde Diğer seçili değil (telefon ve bilgisayar)',async()=>{
  for(const w of [390,1280]){const {p,er}=await sayfa({w});await p.goto('http://localhost:5199/ornek');const n=p.getByRole('navigation',{name:'Ana gezinme'});await n.waitFor();
    const secili=async()=>n.locator('[aria-current="page"]').allInnerTexts();
    const go=async u=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(300)};
    for(const [u,beklenen] of [['/rapor','Diğer'],['/yem','Diğer'],['/ayarlar?bolum=hepsi','Diğer'],['/','Ana Panel'],['/hayvanlar','Hayvanlar'],['/sut','Süt'],['/diger','Diğer']]){
      await go(u);const s=(await secili()).map(x=>x.trim());if(s.length!==1||s[0]!==beklenen)throw new Error(`${w} ${u}: ${JSON.stringify(s)}`)}
    const id=await p.evaluate(()=>{const a=[...document.querySelectorAll('a[href^="/hayvanlar/"]')][0];return a&&a.getAttribute('href')});
    if(id){await go(id);const s=(await secili()).map(x=>x.trim());if(s[0]!=='Hayvanlar')throw new Error('hayvan detay '+s)}
    if(S&&w===1280){await go('/rapor');await p.screenshot({path:S+'/p6-rapor-menu.png'})}
    if(er.length)throw new Error(er.join('|'));await p.close()}});

await t('Profilde telefon: kayıtlı numara okunur biçimde görünür; yanlış numara reddedilir; +90 ile yazılan kaydedilir',async()=>{const {p,er,guncelle}=await sayfa({oturum:true});
  await p.goto('http://localhost:5299/ayarlar?bolum=hepsi');const kart=p.locator('.card').filter({has:p.getByRole('heading',{name:'Hesap'})});
  await kart.getByText('0532 123 45 67').waitFor();
  await p.waitForTimeout(600);const hg=p.getByRole('button',{name:'Şimdi değil'});if(await hg.count()){await hg.click();await p.waitForTimeout(400)}
  await p.getByRole('button',{name:'Telefonumu değiştir'}).click();const d=p.locator('.sheet.show');await d.getByLabel('Cep telefonu').fill('12345');
  await d.getByRole('button',{name:'Kaydet'}).click();await d.getByText(/0 ile başlayan 11 hane/).waitFor();if(guncelle.length)throw new Error('yanlış numara gönderildi');
  await d.getByLabel('Cep telefonu').fill('+90 (544) 765 43 21');await d.getByRole('button',{name:'Kaydet'}).click();
  await p.getByText('Telefon numaranız kaydedildi').waitFor();await kart.getByText('0544 765 43 21').waitFor();
  if(guncelle.length!==1||guncelle[0].data.telefon!=='05447654321')throw new Error(JSON.stringify(guncelle));
  if(S)await kart.screenshot({path:S+'/p6-telefon.png'});
  if(er.length)throw new Error(er.join('|'));await p.close()});

await t('Deneme modunda telefon eklenir (sunucuya gitmez)',async()=>{const {p,er}=await sayfa();await p.goto('http://localhost:5199/ornek');await p.getByRole('navigation',{name:'Ana gezinme'}).waitFor();
  await p.evaluate(()=>{history.pushState({},'','/ayarlar?bolum=hepsi');dispatchEvent(new PopStateEvent('popstate'))});
  await p.getByRole('button',{name:'Telefon ekle'}).click();const d=p.locator('.sheet.show');await d.getByLabel('Cep telefonu').fill('05321112233');await d.getByRole('button',{name:'Kaydet'}).click();
  await p.getByText('0532 111 22 33').waitFor();if(er.length)throw new Error(er.join('|'));await p.close()});

await t('Yüklenirken ekran boş kalmaz: üst çubuk ve menü yerinde iskelet görünür',async()=>{const {p,er}=await sayfa({oturum:true,gecikme:1500});
  await p.goto('http://localhost:5299/sut');const k=p.locator('.iskelet-kabuk');await k.waitFor({timeout:3000});
  if(!(await k.locator('.topbar').isVisible())||!(await k.locator('.bottomnav').isVisible())||!(await k.locator('.isk-hero').isVisible()))throw new Error('kabuk eksik');
  if(S)await p.screenshot({path:S+'/p6-iskelet.png'});
  await p.getByRole('navigation',{name:'Ana gezinme'}).waitFor({timeout:15000});if(await k.count())throw new Error('iskelet kalmış');
  if(er.length)throw new Error(er.join('|'));await p.close()});

console.log(`${ok} geçti, ${fail} kaldı`);await b.close()})();
