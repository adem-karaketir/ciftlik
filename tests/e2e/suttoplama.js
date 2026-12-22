// Süt toplama düzeni (Sürüm 4.02): günde bir / sabah ve akşam / iki günde bir.
//  A) Deneme modu (vite :5199): Süt alımı üstünde "Süt toplama: … • Değiştir"; sabah ve akşama geçince Sağım seçimi, sabah ve akşam ayrı
//     girilir, satırda diğer sağım ve altta günün toplamı yazar; günlüğe dönünce o gün kilitli ("Sabah … + akşam …"); iki günde birde
//     "Önceki toplama" sütunu. Toplayıcı önizlemesinde "Değiştir" yok.
//  B) Sahte Supabase (vite :5299): yönetici düzeni seçmemişse kurulumda sorulur, koop_sut_toplama_kaydet ve koop_sut_vardiya_kaydet
//     doğru parametrelerle gider; 45. dosya yoksa soru ve satır çıkmaz, eski günlük kayıt çalışır.
// Kullanım: node tests/e2e/suttoplama.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
const koopGit=async(n,ad)=>{const l=n.getByRole('link',{name:ad});if(!(await l.isVisible()))await n.getByRole('button',{name:'Diğer'}).click();await l.click()};
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0],(e.stack.match(/suttoplama\.c?js:(\d+)/)||[])[1]||'')}};
const iso=(d)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const bugun=iso(new Date());
const sekme=(p)=>p.getByRole('navigation',{name:'Kooperatif bölümleri'});
const yeni=async(w=390)=>{const c=await b.newContext({viewport:{width:w,height:844}});const er=[];
  await c.addInitScript(()=>{try{localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}catch{}});
  const p=await c.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));return {c,p,er}};
const demoAc=async()=>{const x=await yeni();await x.p.goto('http://localhost:5199/giris');await x.p.getByText('Kooperatif panelini incele (örnek)').click();await x.p.waitForTimeout(600);return x};
const sutAc=async(p)=>{await sekme(p).getByRole('link',{name:'Süt alımı'}).click();await p.getByRole('heading',{name:'Süt alımı'}).waitFor()};
const duzenSec=async(p,ad)=>{await p.locator('.koop-toplama-satir').getByRole('button',{name:'Değiştir'}).click();const d=p.locator('.sheet.show');
  await d.getByRole('radio',{name:new RegExp(ad)}).click();await d.getByRole('button',{name:'Kaydet'}).click();await p.locator('.sheet.show').waitFor({state:'detached'}).catch(()=>{});await p.waitForTimeout(300)};
const sagim=(p,ad)=>p.getByRole('radiogroup',{name:'Sağım'}).getByRole('radio',{name:ad}).or(p.getByRole('group',{name:'Sağım'}).getByRole('button',{name:ad})).first();

// ---------- A) Deneme ----------
{const {c,p,er}=await demoAc();
await t('Deneme: Süt alımı üstünde "Süt toplama: Günde bir kez • Değiştir"; Sağım seçimi yok',async()=>{
  await sutAc(p);await p.locator('.koop-toplama-satir',{hasText:'Süt toplama: Günde bir kez'}).waitFor();
  if(await p.getByText('Sağım',{exact:true}).count())throw new Error('sağım var');await p.getByRole('columnheader',{name:'Süt (L)'}).waitFor()});
await t('Deneme: "Sabah ve akşam"a geçilir – Sağım seçimi ve "Sabah (L)" / "Akşam (L)" sütunu',async()=>{
  await duzenSec(p,'Sabah ve akşam');await p.getByText('Süt toplama: sabah ve akşam').first().waitFor();
  await p.locator('.koop-toplama-satir',{hasText:'Sabah ve akşam'}).waitFor();await sagim(p,'Sabah').click();
  await p.getByRole('columnheader',{name:'Sabah (L)'}).waitFor();await p.locator('th',{hasText:'Dün sabah'}).waitFor({state:'attached'});
  if(S)await p.screenshot({path:S+'/suttoplama-sabah.png',fullPage:true})});
await t('Deneme: sabah 30, akşam 20 girilir – satırda diğer sağım, altta günün toplamı; karne (gün) 50 L',async()=>{
  const k=p.getByLabel('Elif Yıldız süt (L)');await k.fill('30');await p.getByRole('button',{name:'Kaydet (1)'}).click();
  await p.getByText(/sabah sütü kaydedildi/).waitFor();
  await sagim(p,'Akşam').click();await p.getByRole('columnheader',{name:'Akşam (L)'}).waitFor();
  const sat=p.locator('tr',{has:p.getByLabel('Elif Yıldız süt (L)')});await sat.getByText('Sabah: 30 L').waitFor();
  if(await k.inputValue()!=='')throw new Error('akşam dolu: '+await k.inputValue());
  await k.fill('20');await p.getByRole('button',{name:'Kaydet (1)'}).click();await p.getByText(/akşam sütü kaydedildi/).waitFor();
  await sagim(p,'Sabah').click();await sat.getByText('Akşam: 20 L').waitFor();if(await k.inputValue()!=='30')throw new Error('sabah '+await k.inputValue());
  await p.locator('.koop-alt').filter({hasText:/gün toplamı [\d.,]+ L/}).first().waitFor();
  if(S)await p.screenshot({path:S+'/suttoplama-aksam.png',fullPage:true})});
await t('Deneme: günde bire dönülünce o gün kilitli – "Sabah 30 L + akşam 20 L", kutuda 50',async()=>{
  await duzenSec(p,'Günde bir kez');const k=p.getByLabel('Elif Yıldız süt (L)');if(await k.inputValue()!=='50')throw new Error('toplam '+await k.inputValue());
  if(!(await k.isDisabled()))throw new Error('kilitli değil');await p.locator('tr',{has:k}).getByText('Sabah 30 L + akşam 20 L').waitFor()});
await t('Deneme: iki günde bir – "Önceki toplama" sütunu',async()=>{
  await duzenSec(p,'İki günde bir');await p.locator('th',{hasText:'Önceki toplama'}).waitFor({state:'attached'});await p.locator('.koop-toplama-satir',{hasText:'İki günde bir'}).waitFor()});
await t('Deneme (önizleme): toplayıcıda düzen yazar, "Değiştir" yok; sabah/akşamda Sağım seçer',async()=>{
  await duzenSec(p,'Sabah ve akşam');
  await koopGit(sekme(p),'Çalışanlar');await p.locator('main').getByText('Serkan Aksoy').first().click();
  await p.locator('.sheet.show').getByRole('button',{name:'Ekranını önizle'}).click();await p.getByRole('heading',{name:/^Merhaba/}).waitFor();await p.getByRole('navigation',{name:'Kooperatif bölümleri'}).getByRole('link',{name:'Süt alımı'}).click();await p.getByRole('heading',{name:'Süt alımı'}).waitFor();
  await p.locator('.koop-toplama-satir',{hasText:'Sabah ve akşam'}).waitFor();if(await p.locator('.koop-toplama-satir').getByRole('button',{name:'Değiştir'}).count())throw new Error('değiştir var');
  await sagim(p,'Akşam').click();await p.getByRole('columnheader',{name:'Akşam (L)'}).waitFor()});
if(er.length)console.log('HATA',er.join('|'));await c.close();}

// ---------- B) Sahte Supabase ----------
const UYELER=[{id:'u1',uye_no:'101',ad:'Ahmet Yılmaz',telefon:null,koy:'Yeşilova',aktif:true,farm_id:null,davet_kodu:'AAA-111',toplayici_id:'c1'},
  {id:'u2',uye_no:'102',ad:'Mehmet Kaya',telefon:null,koy:'Yeşilova',aktif:true,farm_id:null,davet_kodu:'AAA-112',toplayici_id:'c1'}];
const CALISANLAR=[{id:'c0',ad:'Ayşe Yönetici',telefon:null,rol:'yonetici',aktif:true,ana:true,kullanici_adi:null,eposta:'mudur@koop.test',son_giris:new Date().toISOString(),uye_sayisi:0,bugun_uye:0,bugun_kg:0,son_kayit:null,ben:true}];
const YONETICI={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici',calisan_id:'c0',calisan_ad:'Ayşe Yönetici',ana:true};
const kullanici={id:'00000000-0000-4000-8000-0000000000e9',email:'mudur@koop.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const sayfa=async({ek=true,secili=null}={})=>{
  const {c,p,er}=await yeni(1280);const kayit={toplama:[],vardiya:[],gunluk:[],secili};
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});const yok=(fn)=>js({code:'PGRST202',message:`Could not find the function public.${fn} in the schema cache`},404);
    const fn=u.pathname.replace('/rest/v1/rpc/','');
    if(u.pathname.startsWith('/auth/v1/user'))return js(kullanici);
    if(fn==='kooperatif_bilgisi')return js(YONETICI);
    if(u.pathname==='/rest/v1/kooperatif_uyeleri'){if(u.searchParams.get('select')?.includes('nokta_lat'))return js([]);return js(tek?UYELER[0]:UYELER)}
    if(u.pathname==='/rest/v1/kooperatif_sut_sagim'){if(!ek)return js({code:'42P01',message:'relation "public.kooperatif_sut_sagim" does not exist'},404);return js([])}
    if(fn==='koop_calisanlar')return js(CALISANLAR);
    if(fn==='koop_konum_ben')return js({mesai:{gunler:[1,2,3,4,5,6,7],bas:'06:00',bit:'18:00'},onay:null,mesaide:false,toplayici:false});
    if(fn==='koop_sut_toplama'){if(!ek)return yok(fn);return js(kayit.secili)}
    if(fn==='koop_sut_toplama_kaydet'){const d=r.request().postDataJSON();kayit.toplama.push(d);kayit.secili=d.p_toplama;return js(null)}
    if(fn==='koop_sut_vardiya_kaydet'){kayit.vardiya.push(r.request().postDataJSON());return js(null)}
    if(fn==='koop_sut_kaydet'){kayit.gunluk.push(r.request().postDataJSON());return js(null)}
    if(u.pathname==='/rest/v1/farm_members')return js(tek?null:[]);
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}))},kullanici);
  return {p,c,er,kayit}};
const bitir=async(s)=>{if(s.er.length)console.log('HATA',s.er.join('|'));await s.c.close()};
const atla=async(p)=>{const x=p.getByRole('button',{name:'Şimdi değil'});try{await x.first().waitFor({timeout:4000});await x.first().click()}catch{}await p.waitForTimeout(300)};

let s=await sayfa();
await t('Sahte sunucu: düzen seçilmemişse yöneticiye kurulumda sorulur; seçim koop_sut_toplama_kaydet ile gider',async()=>{const p=s.p;
  await p.goto('http://localhost:5299/kooperatif');const d=p.locator('.sheet.show',{hasText:'Kooperatif kurulumu: süt toplama'});await d.waitFor();
  if(S)await p.screenshot({path:S+'/suttoplama-kurulum.png'});
  await d.getByRole('radio',{name:/Sabah ve akşam/}).click();await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText('Süt toplama: sabah ve akşam').first().waitFor();
  if(JSON.stringify(s.kayit.toplama)!==JSON.stringify([{p_koop:'k1',p_toplama:'sabah_aksam'}]))throw new Error(JSON.stringify(s.kayit.toplama));await atla(p)});
await t('Sahte sunucu: akşam sütü koop_sut_vardiya_kaydet ile gider (tarih, sağım, satırlar)',async()=>{const p=s.p;
  await sutAc(p);await sagim(p,'Akşam').click();await p.getByLabel('Mehmet Kaya süt (L)').fill('92,5');await p.getByRole('button',{name:'Kaydet (1)'}).click();
  await p.getByText(/akşam sütü kaydedildi: 92,5 L/).waitFor();const v=s.kayit.vardiya[0];
  if(!v||v.p_koop!=='k1'||v.p_tarih!==bugun||v.p_vardiya!=='aksam'||JSON.stringify(v.p_satirlar)!==JSON.stringify([{uye_id:'u2',kg:92.5,gerekce:null}]))throw new Error(JSON.stringify(s.kayit.vardiya));
  if(s.kayit.gunluk.length)throw new Error('günlük de gitti')});
await bitir(s);

s=await sayfa({secili:'gunluk'});
await t('Sahte sunucu: düzen seçilmişse sorulmaz',async()=>{const p=s.p;await p.goto('http://localhost:5299/kooperatif');await atla(p);await p.waitForTimeout(600);
  if(await p.getByText('Kooperatif kurulumu: süt toplama').count())throw new Error('soruldu');await sutAc(p);await p.locator('.koop-toplama-satir',{hasText:'Günde bir kez'}).waitFor()});
await bitir(s);

s=await sayfa({ek:false});
await t('Sahte sunucu: 45. dosya yoksa soru ve "Süt toplama" satırı yok; günlük kayıt koop_sut_kaydet ile gider',async()=>{const p=s.p;
  await p.goto('http://localhost:5299/kooperatif');await atla(p);await p.waitForTimeout(600);if(await p.getByText('Kooperatif kurulumu: süt toplama').count())throw new Error('soruldu');
  await sutAc(p);if(await p.locator('.koop-toplama-satir').count())throw new Error('satır var');
  await p.getByLabel('Ahmet Yılmaz süt (L)').fill('150');await p.getByRole('button',{name:'Kaydet (1)'}).click();await p.getByText(/süt alımı kaydedildi/).waitFor();
  if(s.kayit.gunluk[0]?.p_tarih!==bugun)throw new Error(JSON.stringify(s.kayit.gunluk))});
await bitir(s);

console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
