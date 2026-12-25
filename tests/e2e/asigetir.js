// Toplu kayıttan sonra aşıların e-Devlet'ten arka planda gelmesi (Sürüm 5.23): sahte Supabase + taklit /api/kupe.
// Ayrı Vite gerekir: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299
// Kullanım: node tests/e2e/asigetir.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(15000);const er=[];p.on('pageerror',e=>er.push(e.message));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;if(S)await p.screenshot({path:S+'/asigetir-hata'+fail+'.png'});console.log('✗',ad,e.message.split('\n')[0])}};
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const H=[],A=[],O=[],sorgular=[],yama=[];let engel=true;
await p.route('http://sahte.supabase.test/**',async(r)=>{const q=r.request(),u=new URL(q.url()),tek=(q.headers()['accept']||'').includes('pgrst.object'),m=q.method();
  const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
  if(u.pathname.startsWith('/auth/v1/user'))return js(U);
  if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',user_id:U.id,rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
  const tablo={'/rest/v1/animals':H,'/rest/v1/vaccinations':A,'/rest/v1/breeding_events':O}[u.pathname];
  if(tablo&&m==='POST'){const L=[q.postDataJSON()].flat().map((x,i)=>({id:u.pathname.slice(9,11)+(tablo.length+i+1),yasam:'Aktif',saglik:'Sağlıklı',is_demo:false,...x}));tablo.push(...L);return js(L,201)}
  if(u.pathname==='/rest/v1/animals'&&m==='PATCH'){const id=u.searchParams.get('id').replace('eq.',''),h=H.find(x=>x.id===id);Object.assign(h,q.postDataJSON());yama.push(q.postDataJSON());return js([{id}])}
  if(tablo)return js(tablo);
  if(u.pathname==='/rest/v1/vaccine_types')return js([{id:'vt1',farm_id:'f1',ad:'Şap',tekrar_gun:180,hatirlatma_gun:14,kimlere:'hepsi',aktif:true}]);
  if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
  return js(tek?null:[])});
await p.route('**/api/kupe?**',async(r)=>{const no=new URL(r.request().url()).searchParams.get('no');sorgular.push(no);while(engel)await new Promise(f=>setTimeout(f,100));
  if(no.endsWith('02'))return r.fulfill({status:404,contentType:'application/json',body:JSON.stringify({hata:'bulunamadı'})});
  r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({kaynak:'e-Devlet',hayvan:{kupe:no,cins:'D',durum:'Canlı',asilar:[{tarih:'2026-09-16',grup:'ŞAP'},{tarih:'2026-03-17',grup:'ŞAP'},{tarih:'2021-04-29',grup:'LSD'}]}})})});
await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));localStorage.setItem('agrovia_rehber_goruldu','1')},U);
const d=p.locator('.sheet.show');
await p.goto('http://localhost:5299/hayvanlar');await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:3000}).catch(()=>{});
await t('Liste yüklenince hayvanlar hemen kaydolur; aşı sorulmadan arka planda başlar',async()=>{
  await p.getByRole('button',{name:'Hayvan ekle'}).first().click();await d.getByRole('button',{name:'Toplu kayıt'}).click();
  await d.getByLabel('e-Devlet hayvan listesi').fill('TR 06 0099887701\t01.03.2020\tSimental\tDişi\nTR 06 0099887702\t01.05.2020\tSimental\tErkek');
  await d.getByRole('button',{name:'2 hayvanı ekle'}).click();await d.getByText("Aşılar e-Devlet'ten geliyor").waitFor();
  if(H.length!==2)throw new Error('kayıt '+H.length);await d.getByText('2 hayvan eklendi').waitFor();await d.getByText(/^1 inek için|1 inek için/).waitFor();
  await d.getByText('0 / 2').waitFor();if(S)await p.screenshot({path:S+'/asigetir-sor.png'})});
await t('Sorgu sürerken uygulama kullanılır: gebelik bilgisi yazılıp kaydedilir',async()=>{
  await d.getByRole('button',{name:'1 hayvanı tamamla'}).click();await d.getByLabel('İsmi').fill('Papatya');await d.getByRole('button',{name:'Gebe',exact:true}).click();
  await d.getByRole('button',{name:'Kaydet ve bitir'}).click();await d.getByText(/Kaç aylık olduğunu seçin/).waitFor();
  await d.getByRole('button',{name:'4 aylık'}).click();await d.getByRole('button',{name:'Sağmal',exact:true}).click();await d.getByRole('button',{name:'Kaydet ve bitir'}).click();
  await p.getByText('Bilgiler kaydedildi').waitFor();
  if(O.map(x=>x.olay+':'+x.sonuc).join()!=='tohumlama:null,gebelik_kontrol:gebe')throw new Error(JSON.stringify(O));if(yama.at(-1).isim!=='Papatya'||yama.at(-1).laktasyon!=='Sağmal')throw new Error(JSON.stringify(yama));
  if(A.length)throw new Error('aşı erken');await p.getByText("Aşılar e-Devlet'ten geliyor").waitFor()});
await t('Cevap gelince aşı kendiliğinden yazılır; sayfa yenilenince kaldığı yerden sürer',async()=>{engel=false;
  await p.getByText('1 / 2').waitFor();if(A.length!==3||A.filter(x=>x.vaccine_type_id==='vt1').length!==2)throw new Error(JSON.stringify(A));
  if(S)await p.screenshot({path:S+'/asigetir-ilerleme.png'});
  await p.reload();await p.getByText("3 aşı kaydı e-Devlet'ten eklendi").waitFor({timeout:20000});await p.getByText(/bulunamayan/).waitFor();
  if(sorgular.length!==2||A.length!==3)throw new Error('sorgu '+sorgular);
  if(S)await p.screenshot({path:S+'/asigetir-bitti.png'});
  await p.getByRole('button',{name:'Aşı bilgisini kapat'}).click();await p.waitForTimeout(200);if(await p.getByText(/aşı kaydı e-Devlet/).count())throw new Error('kapanmadı')});
await t('Hepsi erkekse eksik bilgi sorulmaz, pencere kapanır; aşıları yine gelir',async()=>{await p.getByRole('button',{name:'Hayvan ekle'}).first().click();await d.getByRole('button',{name:'Toplu kayıt'}).click();
  await d.getByLabel('e-Devlet hayvan listesi').fill('TR 06 0099887703\t01.03.2024\tSimental\tErkek');await d.getByRole('button',{name:'1 hayvanı ekle'}).click();
  await p.getByText('1 hayvan sürüye eklendi').waitFor();await p.waitForTimeout(500);if(await d.count())throw new Error('pencere açık');await p.getByText("3 aşı kaydı e-Devlet'ten eklendi").waitFor()});
if(er.length){fail++;console.log('✗ sayfa hataları',er)}
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
