// Hiç kaydı olmayan işletme (yeni kayıt / "Bütün kayıtlar" temizliği sonrası): her sayfa açılır, beyaz ekran yok (Sürüm 3.52).
// Bu dosya eski (Klasik) ana paneli sınar: görünüm Klasik başlatılır.
const KLASIK=()=>{try{if(!localStorage.getItem("agrovia_gorunum"))localStorage.setItem("agrovia_gorunum",JSON.stringify({gorunum:"klasik",mod:"acik",gunes:false,renk:"vadi"}))}catch(e){}};
// Ayrı Vite gerekir: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299
// Kullanım: node tests/e2e/bosisletme.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});await p.addInitScript(KLASIK);p.setDefaultTimeout(8000);
const er=[];p.on('pageerror',e=>er.push(e.message));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const D={konum:false,hayvan:false,sut:0,rol:'sahip'};const gunOnce=n=>{const d=new Date();d.setDate(d.getDate()-n);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10)};
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
  const js=(x)=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(x)});
  if(u.pathname.startsWith('/auth/v1/user'))return js(U);
  if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
  if(u.pathname==='/rest/v1/farm_members'){const m={farm_id:'f1',rol:D.rol,farms:{ad:'Boş Çiftlik',kurulum_tamam:true,...(D.konum?{il:'Konya'}:{})}};return js(tek?m:[m])}
  if(u.pathname==='/rest/v1/farm_settings'){const s={farm_id:'f1',sut_takip:'tank',yem_takip:'grup',tank_kapasite_l:1500,kg_l:1.03,sagim_sirasi:[]};return js(tek?s:[s])}
  if(u.pathname==='/rest/v1/v_tank'){const s={farm_id:'f1',tank_l:0,tank_sayim_zamani:new Date().toISOString(),tank_sayim_l:0};return js(tek?s:[s])}
  if(u.pathname==='/rest/v1/milk_days'&&D.sut)return js(D.sut===1?[{tarih:gunOnce(0),toplam_l:100,satisa_ayrilan_l:100,tek_giris:true}]:[{tarih:gunOnce(D.sut),toplam_l:100,satisa_ayrilan_l:100,tek_giris:true}]);
  if(u.pathname==='/rest/v1/animals'&&D.hayvan)return js([{id:'h1',farm_id:'f1',kupe:'TR340000000001',cinsiyet:'disi',dogum_tarihi:'2022-01-01',yasam_durumu:'aktif',irk:'Simental'}]);
  return js(tek?null:[])});
await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
  localStorage.setItem('agrovia_rehber','atlandi')},U);
const git=async(yol)=>{await p.goto('http://localhost:5299'+yol);await p.waitForTimeout(1200);await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:800}).catch(()=>{})};
await t('Ana panel boş işletmede açılır; fiyat yoksa "Süt fiyatını girin" düğmesi',async()=>{await git('/');await p.getByRole('button',{name:/Süt fiyatını girin/}).waitFor();
  if(S)await p.screenshot({path:S+'/bos-panel.png',fullPage:true});await p.getByRole('button',{name:/Süt fiyatını girin/}).click();await p.waitForURL(/fiyat/)});
await t('Yeni çiftlik kartı (Sürüm 5.28): dört adım, biten işaretli; adım doğru yeri açar; iki temada görünür; kaldırılınca geri gelmez',async()=>{const k=p.locator('.ilk-adim');await git('/');await k.getByText('4 kısa adım var, sırayla gidin').waitFor();
  if(await k.locator('li').count()!==4)throw new Error('adım sayısı');await k.getByRole('button',{name:'Önce örnek çiftliğe bak'}).waitFor();if(await p.evaluate(()=>document.documentElement.scrollWidth)>390)throw new Error('taşma');
  await k.getByRole('button',{name:/Hayvanlarınızı ekleyin/}).click();await p.waitForURL(/hayvanlar/);await p.getByRole('dialog').getByRole('button',{name:'Toplu kayıt'}).waitFor();
  await git('/');await k.getByRole('button',{name:/Bugünün sütünü yazın/}).click();await p.getByRole('dialog').waitFor();
  D.konum=true;D.hayvan=true;D.sut=1;await git('/');await k.getByText('4 adımın 3 tanesi bitti').waitFor();if(await k.locator('.bitti').count()!==3)throw new Error('işaret');if(S)await k.screenshot({path:S+'/bos-ilkadim.png'});
  const tema=async t=>{await git('/ayarlar?bolum=gorunum');await p.locator('.skins .skin',{hasText:t}).click();await p.waitForTimeout(300)};await tema('Kehribar');D.hayvan=false;D.sut=0;await git('/');await p.locator('.khp').waitFor();await k.getByText('4 adımın 1 tanesi bitti').waitFor();if(S)await p.screenshot({path:S+'/bos-kehribar.png'});await tema('Yayla');D.hayvan=true;
  D.sut=40;await git('/');await p.waitForTimeout(500);if(await k.count())throw new Error('eski çiftlikte kart çıktı');
  Object.assign(D,{konum:false,hayvan:false,sut:0});D.rol='personel';await git('/');await p.waitForTimeout(500);if(await k.count())throw new Error('personele çıktı');D.rol='sahip';
  await git('/');await k.getByRole('button',{name:'Bu kartı kaldır'}).click();await k.waitFor({state:'detached'});await git('/');await p.waitForTimeout(500);if(await k.count())throw new Error('kaldırılan kart döndü');await p.evaluate(()=>localStorage.removeItem('agrovia_ilkAdim_f1'))});
await t('İlk süt kaydından önceki günler "eksik" sayılmaz; aradaki boş gün sayılır',async()=>{await git('/sut');const kirmizi=p.locator('.glist .eksik');await p.locator('.glist .grow').first().waitFor();if(await kirmizi.count()!==1)throw new Error('boş çiftlikte '+await kirmizi.count());
  if(await p.getByText(/eksik gün\)/).count())throw new Error('eksik gün yazıyor');D.sut=3;await git('/sut');await p.locator('.glist .grow b',{hasText:'L'}).first().waitFor();const n=await kirmizi.count();if(n!==3)throw new Error('3 gün önce yazılmış: '+n);D.sut=0});
for(const yol of ['/sut','/hayvanlar','/finans','/yem','/fiyat','/gorevler','/islem-gecmisi','/rapor','/ureme','/soy','/saglik','/diger','/ayarlar?bolum=hepsi','/yardim','/bilgi'])
  await t('Boş işletmede açılır: '+yol,async()=>{const n=er.length;await git(yol);if(er.length>n)throw new Error(er.slice(n).join(' | '));
    if(await p.getByText('Bu sayfa açılamadı').count())throw new Error('hata ekranı');if((await p.evaluate(()=>document.body.innerText.trim().length))<40)throw new Error('boş ekran')});
await t('Hiç hayvan yokken "filtre" denmez; e-Devlet listesi ve tek hayvan düğmeleri formu doğru açar',async()=>{await git('/hayvanlar');await p.getByText('Henüz hayvan eklemediniz').waitFor();if(await p.getByText('Bu filtreye uyan').count())throw new Error('filtre yazısı');
  await p.getByRole('button',{name:'e-Devlet listesinden ekle'}).click();const d=p.getByRole('dialog');await d.waitFor();if(await d.getByRole('button',{name:'Toplu kayıt'}).getAttribute('aria-pressed')!=='true'&&await d.getByRole('button',{name:'Toplu kayıt'}).getAttribute('aria-selected')!=='true')throw new Error('toplu sekmesi seçili değil');await p.keyboard.press('Escape')});
await t('Boş işletmede formlar açılır (süt, hayvan, yem alımı, tohumlama, aşı, fiyat, görev)',async()=>{const n=er.length;
  for(const [yol,d] of [['/sut','Süt ekle'],['/hayvanlar','Hayvan ekle'],['/yem','Yem alımı'],['/ureme','Tohumlama gir'],['/saglik','Aşı kaydet'],['/fiyat','Fiyat gir'],['/gorevler','Görev ver']]){
    await git(yol);await p.getByRole('button',{name:d}).first().click();await p.getByRole('dialog').waitFor();await p.keyboard.press('Escape');await p.waitForTimeout(300)}
  if(er.length>n)throw new Error(er.slice(n).join(' | '))});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
