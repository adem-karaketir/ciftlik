// Hiç kaydı olmayan işletme (yeni kayıt / "Bütün kayıtlar" temizliği sonrası): her sayfa açılır, beyaz ekran yok (Sürüm 3.52).
// Bu dosya eski (Klasik) ana paneli sınar: görünüm Klasik başlatılır.
const KLASIK=()=>{try{if(!localStorage.getItem("agrovia_gorunum"))localStorage.setItem("agrovia_gorunum",JSON.stringify({gorunum:"klasik",mod:"acik",gunes:false,renk:"vadi"}))}catch(e){}};
// Ayrı Vite gerekir: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299
// Kullanım: node tests/e2e/bosisletme.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});await p.addInitScript(KLASIK);p.setDefaultTimeout(8000);
const er=[];p.on('pageerror',e=>er.push(e.message));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
  const js=(x)=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(x)});
  if(u.pathname.startsWith('/auth/v1/user'))return js(U);
  if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
  if(u.pathname==='/rest/v1/farm_members'){const m={farm_id:'f1',rol:'sahip',farms:{ad:'Boş Çiftlik',kurulum_tamam:true}};return js(tek?m:[m])}
  if(u.pathname==='/rest/v1/farm_settings'){const s={farm_id:'f1',sut_takip:'tank',yem_takip:'grup',tank_kapasite_l:1500,kg_l:1.03,sagim_sirasi:[]};return js(tek?s:[s])}
  if(u.pathname==='/rest/v1/v_tank'){const s={farm_id:'f1',tank_l:0,tank_sayim_zamani:new Date().toISOString(),tank_sayim_l:0};return js(tek?s:[s])}
  return js(tek?null:[])});
await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
  localStorage.setItem('agrovia_rehber','atlandi')},U);
const git=async(yol)=>{await p.goto('http://localhost:5299'+yol);await p.waitForTimeout(1200);await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:800}).catch(()=>{})};
await t('Ana panel boş işletmede açılır; fiyat yoksa "Süt fiyatını girin" düğmesi',async()=>{await git('/');await p.getByRole('button',{name:/Süt fiyatını girin/}).waitFor();
  if(S)await p.screenshot({path:S+'/bos-panel.png',fullPage:true});await p.getByRole('button',{name:/Süt fiyatını girin/}).click();await p.waitForURL(/fiyat/)});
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
