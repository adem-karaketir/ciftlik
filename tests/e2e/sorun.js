// "Sorun bildir" ve kendiliğinden hata kaydı (Sürüm 5.7, 86. dosya). Sahte Supabase: 5299 (geliştirme) ve 5399 (üretim derlemesi; hata kaydı yalnız orada çalışır).
// Kullanım: node tests/e2e/sorun.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'ciftci@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const an=new Date().toISOString();
const sayfa=async({port=5299,yol='/sut',ek=true,yonetici=false,gen=390,patlat=false}={})=>{const p=await b.newPage({viewport:{width:gen,height:844},deviceScaleFactor:1});p.setDefaultTimeout(8000);
  const y={bildirim:[],istek:[],hata:[],cevap:null,dusur:false,er:[]};p.on('pageerror',e=>y.er.push(e.message));
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url()),tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});const f=u.pathname.split('/rpc/')[1];
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(!ek&&/^(sorun|hata_bildir|platform_(sorun|hata))/.test(f||''))return js({code:'PGRST202',message:'Could not find the function public.'+f},404);
    if(f==='sorunlarim')return js(y.bildirim);
    if(f==='sorun_bildir'){const g=r.request().postDataJSON();y.istek.push(g);const eski=y.bildirim.find(x=>x.id===g.p_id);if(eski)eski.metin=g.p_metin;else y.bildirim.unshift({id:g.p_id,tur:g.p_tur,metin:g.p_metin,durum:'yeni',cevap:null,cevap_zamani:null,olusturma:an});if(y.dusur){y.dusur=false;return r.abort()}return js(null)}
    if(f==='hata_bildir'){y.hata.push(r.request().postDataJSON());return js(null)}
    if(f==='platform_yonetici_durum')return js({code:'PGRST202',message:'yok'},404); // 87. dosya öncesi
    if(f==='platform_yonetici_mi')return js(yonetici);
    if(f==='platform_sorunlar')return js([{id:'s1',tur:'sorun',metin:'Süt kaydına basınca bekliyor',sayfa:'/sut',surum:'abc1234',cihaz:'Android',durum:y.cevap?y.cevap.p_durum:'yeni',cevap:y.cevap?.p_cevap??null,olusturma:an,kisi:'Ayşe Örnek',isletme:'Örnek Çiftliği',toplam:1}]);
    if(f==='platform_hatalar')return js([{ad:'TypeError',mesaj:"Cannot read properties of undefined (reading 'ad')",yer:'index-Ab1.js:1:2',sayfa:'/hayvanlar/:id',surum:'abc1234',adet:7,cihazlar:'Android, iPhone',son:an}]);
    if(f==='platform_sorun_guncelle'){y.cevap=r.request().postDataJSON();return js(null)}
    if(f==='koop_sut_toplama')return js('gunluk');if(f)return js(null);return js(tek?null:[])});
  await p.addInitScript(([U])=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));localStorage.setItem('agrovia_rehber_goruldu','1')},[U]);
  await p.goto(require('./yardimci/adres.cjs')(yol,port));await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:2000}).catch(()=>{});return {p,y}};
const yardimAc=async(p)=>{await p.getByRole('button',{name:/yardım/i}).first().click();await p.locator('.sheet.show').waitFor()};
const hataYok=(y)=>{if(y.er.length)throw new Error(y.er.join('|'))};

await Promise.all([
t('Yardım penceresinden bildirim gider; yanında yalnız sayfa, sürüm ve cihaz türü vardır',async()=>{const {p,y}=await sayfa();await yardimAc(p);const f=p.locator('.sheet.show');await f.getByRole('button',{name:'Sorun bildir'}).click();
  await f.getByRole('button',{name:'Gönder'}).click();await f.getByText('birkaç kelimeyle').waitFor();if(y.istek.length)throw new Error('boş gitti');
  await f.getByLabel('Ne oldu?').fill('Süt kaydına basınca bekliyor');if(S)await p.screenshot({path:S+'/sorun-form.png'});await f.getByRole('button',{name:'Gönder'}).click();await f.getByText('Bildiriminiz ulaştı').waitFor();await f.getByText('Süt kaydına basınca bekliyor').waitFor();
  const g=y.istek[0];if(Object.keys(g).sort().join()!=='p_cihaz,p_id,p_metin,p_sayfa,p_surum,p_tur'||g.p_sayfa!=='/sut'||g.p_tur!=='sorun')throw new Error(JSON.stringify(g));
  if(S)await p.screenshot({path:S+'/sorun-gitti.png'});if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('yatay taşma');hataYok(y);await p.close()}),
t('Cevap kaybolursa yazı durur; yeniden Gönder aynı numarayla gider, ikinci bildirim açılmaz',async()=>{const {p,y}=await sayfa();await yardimAc(p);const f=p.locator('.sheet.show');await f.getByRole('button',{name:'Sorun bildir'}).click();await f.getByLabel('Ne oldu?').fill('Bağlantı koptu denemesi');
  y.dusur=true;await f.getByRole('button',{name:'Gönder'}).click();await f.locator('.err').waitFor();if(await f.getByLabel('Ne oldu?').inputValue()!=='Bağlantı koptu denemesi')throw new Error('yazı silindi');
  await f.getByRole('button',{name:'Gönder'}).click();await f.getByText('Bildiriminiz ulaştı').waitFor();if(new Set(y.istek.map(x=>x.p_id)).size!==1||y.bildirim.length!==1)throw new Error('numara değişti');hataYok(y);await p.close()}),
t('86. dosya yoksa düğme görünmez; yardım eskisi gibi',async()=>{const {p,y}=await sayfa({ek:false});await yardimAc(p);await p.waitForTimeout(600);if(await p.getByRole('button',{name:'Sorun bildir'}).count())throw new Error('çalışmayan düğme');await p.goto('http://localhost:5299/yardim');await p.getByText('Destek ve güvenlik').waitFor();await p.waitForTimeout(400);if(await p.getByRole('button',{name:'Sorun bildir'}).count())throw new Error('yardım sayfasında düğme');hataYok(y);await p.close()}),
t('Örnek modunda düğme görünmez',async()=>{const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(8000);await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);await p.goto('http://localhost:5199/yardim');await p.getByText('Destek ve güvenlik').waitFor();if(await p.getByRole('button',{name:'Sorun bildir'}).count())throw new Error('düğme var');await p.close()}),
t('Yönetim › Sorunlar: liste, cevap ve durum; hatalar sayısıyla görünür',async()=>{const {p,y}=await sayfa({yol:'/yonetim/sorunlar',yonetici:true});await p.getByText('Örnek Çiftliği').waitFor();await p.getByText('7 kez').waitFor();if(S)await p.screenshot({path:S+'/sorun-yonetim.png',fullPage:true});
  await p.getByText('Süt kaydına basınca bekliyor').click();const f=p.locator('.sheet.show');await f.getByText('Çözüldü').click();await f.getByLabel(/Cevabınız/).fill('Düzeltildi');if(S)await p.screenshot({path:S+'/sorun-cevap.png'});await f.getByRole('button',{name:'Kaydet'}).click();await p.getByText('Biten (1)').waitFor();
  if(y.cevap.p_durum!=='cozuldu'||y.cevap.p_cevap!=='Düzeltildi')throw new Error(JSON.stringify(y.cevap));if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('yatay taşma');hataYok(y);await p.close()}),
t('Yönetim: 86. dosya yoksa açıkça söylenir',async()=>{const {p,y}=await sayfa({yol:'/yonetim/sorunlar',yonetici:true,ek:false});await p.getByText('henüz kurulmadı').waitFor();hataYok(y);await p.close()}),
t('Üretim derlemesi: hata bir kez kaydedilir, kişisel metin gitmez, internet hatası gitmez',async()=>{const {p,y}=await sayfa({port:5399});await p.waitForTimeout(500);
  await p.evaluate(()=>{for(let i=0;i<3;i++)setTimeout(()=>{null.ad},0);setTimeout(()=>{throw new Error('Ayşe Yılmaz 5000 TL')},0);Promise.reject(new TypeError('Failed to fetch'))});await p.waitForTimeout(900);
  if(y.hata.length!==2)throw new Error('kayıt '+JSON.stringify(y.hata));if(/Ayşe|5000/.test(JSON.stringify(y.hata)))throw new Error('kişisel metin gitti');if(y.hata.some(x=>x.p_sayfa!=='/sut'))throw new Error('sayfa');await p.close()}),
]);
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
