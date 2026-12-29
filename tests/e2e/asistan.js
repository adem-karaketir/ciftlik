// Agrovia AI – çiftlikteki ve kooperatif panelindeki (Sürüm 4.76) sohbet ekranı. Sunucu işlevinin GERÇEK kodu (supabase/functions/asistan/isle.ts) taklit yapay zekâ ve taklit
// Supabase ile bu testin içinde çalışır; dışarı bağlanılmaz. Sahte Supabase (port 5299) ve deneme modu (port 5199) gerekir.
// Kullanım: node tests/e2e/asistan.js <ekran-görüntüsü-klasörü>   (dosya depo dışına kopyalandıysa AGROVIA_KOK=<depo>)
const {chromium}=require('playwright');const S=process.argv[2];const path=require('path'),http=require('http'),fs=require('fs'),os=require('os');
const KOK=process.env.AGROVIA_KOK||path.join(__dirname,'../..');
(async()=>{
const tmp=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'asistan-')),'k.cjs');
require(path.join(KOK,'node_modules/esbuild')).buildSync({stdin:{contents:"export {isle} from './isle.ts';export {taklit,SaglayiciHatasi} from './saglayici.ts';",resolveDir:path.join(KOK,'supabase/functions/asistan'),loader:'ts'},bundle:true,format:'cjs',platform:'node',outfile:tmp});
const {isle,taklit,SaglayiciHatasi}=require(tmp);fs.rmSync(path.dirname(tmp),{recursive:true});
const bilgi=JSON.parse(fs.readFileSync(path.join(KOK,'supabase/functions/asistan/bilgi.json'),'utf8'));
const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;// PARCA=1/2 veya 2/2: testlerin yarısı (aynı anda iki süreçte çalıştırmak için)
const [pn,pt]=(process.env.PARCA||'1/1').split('/').map(Number);let sira=0;const t=async(ad,fn)=>{if(sira++%pt!==pn-1)return;try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n').slice(0,3).join(' '))}};
const F='10000000-0000-4000-8000-000000000001',K='20000000-0000-4000-8000-000000000001';
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};const SERVIS={gun_istek:3,gun_parca:9000,dk_istek:1,dk_parca:3000,belirsiz:0,bekle_son:null,gozlem:null};
const TOKEN=JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+360000,user:U});
const say=(k,n,ne)=>{if(k!==n)throw new Error(`${ne}: ${JSON.stringify(k)} ≠ ${JSON.stringify(n)}`)};
const DURUM={gorunur:true,isletme_kapali:false,sebep:null,kalan:10,sinir:10};
// Her sayfanın kendi sunucusu: gerçek akış (parça parça) için küçük bir http sunucusu
const sayfa=async({w=390,h=844,durum=DURUM,saglayici=taklit(5),rol='sahip',onay=true,tema,yazi,yonetici=false,koop}={})=>{
  const s={kalan:durum&&durum.kalan,sonuc:[],istek:[],baslat:[],giden:[],sec:[],durum,saglayici,kapat:[],ayar:[],izin:null};
  const getir=async(u,i)=>{const r=x=>new Response(JSON.stringify(x));
    if(u.endsWith('/auth/v1/user'))return r(U);
    if(u.endsWith('ai_sunucu_baslat')){const x=JSON.parse(i.body);if(x.p_kim.sub!==U.id||i.headers.Authorization!=='Bearer S')throw new Error('kimlik');s.baslat.push(x.p_koop?'koop':'farm');if(s.izin)return r(s.izin);if(s.kalan<=0)return r({izin:false,sebep:'kota_kisi',kalan:0});return r({izin:true,id:'k',kalan:--s.kalan,...(koop?{rol:koop}:{})})}
    if(u.endsWith('ai_sunucu_bitir')){const x=JSON.parse(i.body).p_sonuc;s.sonuc.push(x);if(['hata','hazir','bulunamadi'].includes(x))s.kalan++;return r({kapandi:true,kalan:s.kalan,dolu:s.kalan<=0?(s.dolu||'kota_kisi'):null})}
    return r(s.ayir||{izin:true,saglayici:'taklit',model:'m'})};
  const sunucu=http.createServer(async(q,c)=>{const L=[];for await(const x of q)L.push(x);const g=Buffer.concat(L);if(q.method==='POST')s.istek.push(JSON.parse(g.toString()));
    const y=await isle(new Request('http://f/',{method:q.method,headers:q.headers,body:q.method==='POST'?g:undefined}),{url:'http://sb',anon:'A',servis:'S',bilgi,saglayici:()=>({...s.saglayici,sor:x=>{s.giden.push(x.mesajlar);return s.saglayici.sor(x)}}),getir});
    c.writeHead(y.status,Object.fromEntries(y.headers));const o=y.body.getReader();let bitti=false;c.on('close',()=>{if(!bitti)o.cancel().catch(()=>{})});
    for(;;){const {done,value}=await o.read();if(done)break;c.write(value)}bitti=true;c.end()});
  await new Promise(r=>sunucu.listen(0,r));const port=sunucu.address().port;
  const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:S?2:1});p.setDefaultTimeout(8000);const er=[];p.on('pageerror',e=>er.push(e.message));
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.route('**/api/ukon',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async r=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,st=200)=>r.fulfill({status:st,contentType:'application/json',body:JSON.stringify(x)}).catch(()=>{});const g=()=>JSON.parse(r.request().postData()||'{}');
    if(u.pathname==='/functions/v1/asistan')return r.continue({url:`http://localhost:${port}/`});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:F,rol,farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(koop&&u.pathname==='/rest/v1/rpc/kooperatif_bilgisi')return js({id:K,ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:koop,calisan_id:'20000000-0000-4000-8000-000000000009',calisan_ad:'Ali Er',ana:koop==='yonetici'});
    if(u.pathname==='/rest/v1/rpc/koop_sut_toplama')return js('gunluk');
    if(u.pathname==='/rest/v1/rpc/ai_koop_kapat'){s.kapat.push(g());s.durum={...s.durum,gorunur:!g().p_kapali,isletme_kapali:g().p_kapali};return js(true)}
    if(u.pathname==='/rest/v1/rpc/ai_koop_sec'||u.pathname==='/rest/v1/rpc/ai_isletme_sec'){s.sec.push(g());return js(true)}
    if(u.pathname===(koop?'/rest/v1/rpc/ai_koop_durum':'/rest/v1/rpc/ai_durum'))return s.durum?js({...s.durum,kalan:s.kalan,sebep:s.durum.sebep||(s.kalan<=0?(s.dolu||'kota_kisi'):null)}):js({code:'PGRST202',message:'Could not find the function'},404);
    if(u.pathname==='/rest/v1/rpc/ai_isletme_kapat'){s.kapat.push(g());s.durum={...s.durum,gorunur:!g().p_kapali,isletme_kapali:g().p_kapali};return js(true)}
    if(u.pathname==='/rest/v1/rpc/platform_yonetici_durum')return r.fulfill({status:404,contentType:'application/json',body:'{"code":"PGRST202","message":"yok"}'}); // 87. dosya öncesi
    if(u.pathname==='/rest/v1/rpc/platform_yonetici_mi')return js(yonetici);
    if(u.pathname==='/rest/v1/rpc/destek_bilgisi')return js({whatsapp:'905321234567',beta:true});
    if(/\/rpc\/ai_(yonetim_ozet|ayarla|servis_ayarla|onayla)$/.test(u.pathname)){s.ozet=(s.ozet||0)+(u.pathname.endsWith('ozet')?1:0);if(u.pathname.endsWith('/ai_ayarla'))s.ayar.push(g());if(u.pathname.endsWith('servis_ayarla'))s.servis=g();if(u.pathname.endsWith('onayla'))s.onay={...s.onay,[g().p_tur]:g().p_onay};const a=s.ayar[s.ayar.length-1];
      return js({ayar:{durum:a?a.p_durum:'kapali',saglayici:a?a.p_saglayici:'groq',model:'openai/gpt-oss-120b',kisi_sinir:a?a.p_kisi:10,isletme_sinir:25,genel_sinir:45,...(s.eski?{}:{servis_dk_istek:s.servis?s.servis.p_dk_istek:8,servis_gun_istek:90,servis_dk_parca:7000,servis_gun_parca:180000,zdr_onay:s.onay?.zdr?'2026-12-22T10:00:00Z':null,sinir_onay:s.onay?.sinir?'2026-12-22T10:00:00Z':null})},...(s.eski?{}:{servis:SERVIS}),bugun:{soru:3,hak:2,hata:1},hafta:{soru:12,tamam:8,hata:1,bulunamadi:2,denetim:1,kisi:2,parca:31000,ort_ms:2400},isletmeler:[{id:F,ad:'Test Çiftliği',secili:false,kapali:false}],...(s.eski?{}:{kooperatifler:[{id:K,ad:'Test Kooperatifi',secili:false,kapali:false}]})})}
    if(u.pathname==='/rest/v1/user_preferences'){const x={gorunum:{rehber:'atlandi',koopRehber:'atlandi',...(yazi?{yazi}:{}),...(tema?{skin:tema}:{})}};return js(tek?x:[x])}
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript(({tok,onay,tema,yazi,kim})=>{localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali');localStorage.setItem('sb-sahte-auth-token',tok);
    if(onay)localStorage.setItem('agrovia_ai_bilgi','1');localStorage.setItem('agrovia_tercih_'+kim,JSON.stringify({rehber:'atlandi',koopRehber:'atlandi',...(yazi?{yazi}:{}),...(tema?{skin:tema}:{})}))},{tok:TOKEN,onay,tema,yazi,kim:U.id});
  const kutu=p.getByLabel('Sorunuz');
  const sor=async x=>{await kutu.fill(x);await p.getByRole('button',{name:'Gönder'}).click()};
  const kapat=async()=>{if(er.length)throw new Error(er.join('|'));await p.close();sunucu.closeAllConnections();sunucu.close()};
  return {p,s,kutu,sor,kapat}};
const sonCevap=p=>p.locator('.ai-msj.asistan').last();

await t('AI kapalı veya 72. dosya yok: Diğer, Yardım ve Ayarlar\'da görünmez; /asistan "kapalı" der; uygulama çalışır',async()=>{
  for(const durum of [null,{...DURUM,gorunur:false,sebep:'kapali'}]){const {p,kapat}=await sayfa({durum});
    await p.goto('http://localhost:5299/diger');await p.getByRole('button',{name:'Bilgi bankası'}).waitFor();await p.waitForTimeout(400);say(await p.getByText('Agrovia AI').count(),0,'diğer');
    await p.goto('http://localhost:5299/yardim');await p.getByRole('heading',{name:'Sözlük'}).waitFor();await p.waitForTimeout(400);say(await p.getByText('Agrovia AI').count(),0,'yardım');
    await p.goto('http://localhost:5299/ayarlar?bolum=hepsi');await p.getByRole('heading',{name:'Gelişmiş ayarlar'}).waitFor();await p.waitForTimeout(400);say(await p.getByText('Agrovia AI').count(),0,'ayarlar');
    await p.goto('http://localhost:5299/asistan');await p.getByText('Agrovia AI kapalı').waitFor();
    await p.goto('http://localhost:5299/sut');await p.getByRole('button',{name:'Hızlı işlem ekle'}).click();await p.getByRole('button',{name:'Fiyat gir'}).waitFor();await p.waitForTimeout(400);say(await p.locator('.quick button').count(),7,'hızlı menü');await kapat()}});

await t('Hızlı menü: "AI\'ye sor" sekizinci düğmedir ve sohbeti açar',async()=>{const {p,kutu,kapat}=await sayfa();
  await p.goto('http://localhost:5299/sut');await p.getByRole('button',{name:'Hızlı işlem ekle'}).click();const d=p.locator('.quick').getByRole('button',{name:"AI'ye sor"});await d.waitFor();say(await p.locator('.quick button').count(),8,'düğme');
  await d.click();await kutu.waitFor();say(new URL(p.url()).pathname,'/asistan');say(await p.locator('.sheet').count(),0,'menü kapandı');await kapat()});

await t('İlk açılış: bilgilendirme onaylanmadan soru sorulmaz; sonra 6 öneri; bir daha sorulmaz',async()=>{const {p,s,kutu,kapat}=await sayfa({onay:false});
  await p.goto('http://localhost:5299/diger');await p.getByRole('button',{name:'Agrovia AI'}).click();await p.getByText(/Groq yapay zekâ hizmeti ile yürütülür/).waitFor();say(await kutu.count(),0,'kutu');
  if(S)await p.screenshot({path:S+'/ai-1-bilgilendirme.png'});
  await p.getByRole('button',{name:'Anladım, başla'}).click();await kutu.waitFor();say(await p.getByRole('group',{name:'Önerilen sorular'}).getByRole('button').count(),6,'öneri');say(await p.getByRole('group',{name:'Kayıtlarınızla ilgili sorular'}).getByRole('button').count(),4,'kayıt önerisi');await p.getByText('Bugün 10 soru hakkınız var.').waitFor();
  if(S)await p.screenshot({path:S+'/ai-2-ilk.png'});
  await p.reload();await kutu.waitFor();say(s.istek.length,0,'istek');await kapat()});

await t('Soru-cevap: parça parça gelir, kaynak düğmesi yazıyı açar, geri dönünce sohbet durur; yeni sohbet siler; yenileyince kalmaz',async()=>{const {p,s,sor,kapat}=await sayfa();
  await p.goto('http://localhost:5299/asistan');await p.getByRole('button',{name:'Buzağı ne zaman sütten kesilir?'}).click();
  const m=sonCevap(p);await m.getByRole('status').waitFor();await m.getByText('Deneme cevabı').waitFor();await m.locator('.ai-kaynak button').first().waitFor();
  await p.getByText('Bugün 9 soru hakkınız var.').waitFor();say(s.sonuc.join(),'tamam','sonuç');say(s.istek[0].farm,F,'işletme');
  await m.getByText(/Yanlış olabilir/).waitFor();if(!(await p.locator('.ai-oneri button').count()))throw new Error('ilgili öneri yok');
  if(S){await p.waitForTimeout(300);await p.screenshot({path:S+'/ai-3-cevap.png'})}
  await sor('peki neden?');await p.locator('.ai-msj.asistan').nth(1).locator('.ai-kaynak').waitFor();say(JSON.stringify(s.istek[1].gecmis),JSON.stringify([{kim:'ben',metin:'Buzağı ne zaman sütten kesilir?'}]),'geçmiş yalnız kullanıcının sorusu');
  await m.locator('.ai-kaynak button').first().click();await p.waitForURL('**/bilgi/**');await p.goBack();say(await p.locator('.ai-msj.ben').count(),2,'geri dönünce');
  const depo=await p.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}));if(/sütten kesilir|Deneme cevabı/.test(depo))throw new Error('sohbet cihaza yazılmış');
  await p.getByRole('button',{name:'Yeni sohbet'}).click();say(await p.locator('.ai-msj').count(),0,'yeni');
  await sor('Mastitis nasıl önlenir?');await sonCevap(p).locator('.ai-kaynak').waitFor();await p.reload();await p.getByLabel('Sorunuz').waitFor();say(await p.locator('.ai-msj').count(),0,'yenileme');await kapat()});

await t('Yardım kaynağı: /yardim?konu=… o konunun kartını açık gösterir',async()=>{const {p,sor,kapat}=await sayfa();await p.goto('http://localhost:5299/asistan');await sor('Günlük sütü nasıl girerim?');
  await sonCevap(p).locator('.ai-kaynak button',{hasText:'Günlük sütü nasıl girerim'}).click();await p.waitForURL('**/yardim?konu=sut');const k=p.locator('#konu-sut');await k.locator('.yd-soru[open]').waitFor();
  await p.waitForTimeout(300);const y=(await k.boundingBox()).y;if(y<0||y>300)throw new Error('konu ekranda değil '+y);await kapat()});

await t('Durdur: cevap kesilir, sunucuya "iptal" yazılır, yeniden sorulabilir',async()=>{const {p,s,sor,kapat}=await sayfa({saglayici:taklit(150)});await p.goto('http://localhost:5299/asistan');await sor('Temiz sağım nasıl yapılır?');
  await sonCevap(p).getByText('Deneme cevabı').waitFor();await p.getByRole('button',{name:'Durdur'}).click();await p.getByText('Cevap durduruldu.').waitFor();
  for(let i=0;i<30&&!s.sonuc.length;i++)await p.waitForTimeout(100);say(s.sonuc.join(),'iptal','sonuç');
  // 4.86: yem sorusunun cevabı denetlenmeden ekrana yazılmaz; beklerken de durdurulabilir
  await sor('İyi silaj nasıl anlaşılır?');await sonCevap(p).locator('.ai-yaziyor').waitFor();for(let i=0;i<30&&s.giden.length<2;i++)await p.waitForTimeout(100);if(/Deneme cevabı/.test(await sonCevap(p).innerText()))throw new Error('denetlenmeden yazıldı');await p.getByRole('button',{name:'Durdur'}).click();
  for(let i=0;i<30&&s.sonuc.length<2;i++)await p.waitForTimeout(100);say(s.sonuc.join(),'iptal,iptal','sonuç');s.saglayici=taklit(2);await sor('Mastitis nasıl önlenir?');await sonCevap(p).locator('.ai-kaynak').waitFor();await kapat()});

await t('Yapay zekâ hatası: açık mesaj, hak düşmez, Yeniden dene çalışır',async()=>{const {p,s,sor,kapat}=await sayfa({saglayici:{ad:'h',model:'h',async *sor(){throw new SaglayiciHatasi('sinir')}}});await p.goto('http://localhost:5299/asistan');await sor('Mastitis nasıl önlenir?');
  await p.getByText(/servisi şu an yoğun/).waitFor();await p.getByText('Bugün 10 soru hakkınız var.').waitFor();if(S)await p.screenshot({path:S+'/ai-4-hata.png'});
  s.saglayici=taklit(2);await p.getByRole('button',{name:'Yeniden dene'}).click();await sonCevap(p).locator('.ai-kaynak').waitFor();say(await p.locator('.ai-msj.ben').count(),1,'soru tekrarı');await kapat()});

await t('Kota: son haktan sonra ne zaman yenileneceği yazar; soru yapay zekâya gitmez, kayıt soruları sürer',async()=>{const {p,s,sor,kapat}=await sayfa({durum:{...DURUM,kalan:1}});await p.goto('http://localhost:5299/asistan');await sor('Mastitis nasıl önlenir?');
  await p.getByText(/soru hakkınız bitti. Gece yarısı yenilenir/).waitFor();say(await p.getByRole('group',{name:'Önerilen sorular'}).count(),0,'öneri');if(S)await p.screenshot({path:S+'/ai-5-kota.png'});const n=s.istek.length;await sor('Buzağı kaç aylıkken sütten kesilir?');await sonCevap(p).getByText(/kayıtlarınızdan cevaplayamadım/).waitFor();say(s.istek.length,n,'sunucuya gitti');await sor('Kaç hayvanım var?');await sonCevap(p).getByText(/Kayıtlarınızdan hesaplandı/).waitFor();say(s.istek.length,n,'kayıt sorusu gitti');await kapat()});

await t('Kota: aylık hak görünür; bitince ayın 1\'inde yenileneceği yazar; kooperatifte kutu kapanır',async()=>{const {p,s,sor,kapat}=await sayfa({durum:{...DURUM,ay_hak:20,ay_kalan:3}});await p.goto('http://localhost:5299/asistan');await p.getByText('Bugün 10 soru hakkınız var, bu ay 3 / 20.').waitFor();if(S)await p.screenshot({path:S+'/ai-kayit-6-aylik.png'});
  s.kalan=1;s.dolu='kota_ay';s.durum={...s.durum,ay_kalan:0};await sor('Mastitis nasıl önlenir?');await p.getByText(/bu ayki soru hakkı bitti. Ayın 1'inde yenilenir/).waitFor();if(await p.getByLabel('Sorunuz').isDisabled())throw new Error('kayıt sorusu da kapandı');await sor('Kaç hayvanım var?');await sonCevap(p).getByText(/Kayıtlarınızdan hesaplandı/).waitFor();if(S)await p.screenshot({path:S+'/ai-kayit-7-aylik-doldu.png'});await kapat();
  const e=await sayfa();await e.p.goto('http://localhost:5299/asistan');await e.p.getByLabel('Sorunuz').waitFor();e.s.izin={izin:false,sebep:'kota_ay',kalan:0};await e.sor('Mastitis nasıl önlenir?');await sonCevap(e.p).getByText(/bu ayki soru hakkı bitti/).waitFor();await e.kapat();
  const k=await sayfa({koop:'yonetici',durum:{...DURUM,sebep:'kota_ay',kalan:0,ay_hak:300,ay_kalan:0}});await k.p.goto('http://localhost:5299/kooperatif/asistan');await k.p.getByText(/Kooperatifinizin bu ayki soru hakkı bitti/).waitFor();if(!await k.kutu.isDisabled())throw new Error('kooperatif kutusu açık');await k.kapat()});

await t('Kota: işletmenin hakkı dolduysa doğru sebep yazar; Türkiye\'de gece yarısı kendiliğinden açılır',async()=>{const {p,s,sor,kapat}=await sayfa({durum:{...DURUM,kalan:1}});s.dolu='kota_isletme';await p.clock.install({time:new Date('2026-12-22T20:50:00Z')});await p.goto('http://localhost:5299/asistan');await p.getByLabel('Sorunuz').waitFor();
  s.saglayici={ad:'g',model:'g',async *sor(){yield {metin:'[G] Olur, sorun değil.'}}};await sor('Mastitis nasıl önlenir?');await p.getByText(/İşletmenizin bugünkü soru hakkı bitti/).waitFor();
  s.kalan=10;s.dolu=null;await p.clock.fastForward(11*60000);await p.getByText('Bugün 10 soru hakkınız var.').waitFor();say(await p.getByText(/soru hakkı bitti/).count(),0,'uyarı kaldı');await kapat()});

await t('Servis kotası dolu: açık mesaj, hak düşmez; servise istek gitmez',async()=>{const {p,s,sor,kapat}=await sayfa();s.ayir={izin:false,sebep:'servis_gun'};await p.goto('http://localhost:5299/asistan');await sor('Mastitis nasıl önlenir?');
  await p.getByText(/servisinin günlük sınırı doldu/).waitFor();await p.getByText('Bugün 10 soru hakkınız var.').waitFor();say(s.giden.length,0,'servis isteği');say(await p.getByRole('button',{name:'Yeniden dene'}).count(),0,'yeniden dene');await kapat()});

await t('Kaynak alıntısı görünür; kişisel bilgi silinince söylenir; teşhis sorusu veterinere yönlendirir',async()=>{const {p,s,sor,kapat}=await sayfa();await p.goto('http://localhost:5299/asistan');await sor('Ben Ahmet Yılmaz, 0532 123 45 67. Buzağı ne zaman sütten kesilir?');
  const m=sonCevap(p);await m.locator('q.ai-alinti').first().waitFor();await m.getByText(/kişisel bilgi .* silindi/).waitFor();if(/Ahmet|Yılmaz|0532/.test(JSON.stringify(s.giden)))throw new Error('kişisel bilgi gitti');const a=(await m.locator('q.ai-alinti').first().innerText()).replace(/ …$/,'');if(!JSON.stringify(bilgi).includes(a))throw new Error('alıntı yazıda yok: '+a);
  if(S){await p.waitForTimeout(300);await p.screenshot({path:S+'/ai-11-alinti.png'})}
  await sor('ineğimin nesi var?');await sonCevap(p).getByText(/Hayvana bakmadan hastalık adı söyleyemem/).waitFor();say(s.giden.length,1,'servis isteği');await p.getByText('Bugün 9 soru hakkınız var.').waitFor();await kapat()});

await t('Yönetim: Groq iki onay olmadan başkalarına açılmaz; servis sınırı kaydedilir; 74. dosya yoksa söyler',async()=>{const {p,s,kapat}=await sayfa({yonetici:true});await p.goto('http://localhost:5499/yapay-zeka');const k=p.locator('.card').filter({has:p.getByRole('heading',{name:/^Agrovia AI/})});
  await k.getByRole('button',{name:/Herkes/}).click();await p.getByText(/iki onay işaretlenmeli/).waitFor();say(s.ayar.length,0,'ayar');
  for(const ad of [/Zero Data Retention açık/,/Ücretsiz plan sınırlarına baktım/]){const a=k.getByRole('switch',{name:ad});await a.click();await p.waitForFunction(x=>[...document.querySelectorAll('[role=switch]')].find(e=>e.closest('label')?.textContent.includes(x))?.getAttribute('aria-checked')==='true',String(ad).slice(1,-1))}
  await k.getByLabel('Dakikada en çok çağrı').fill('5');await k.getByRole('button',{name:'Servis sınırlarını kaydet'}).click();await p.getByText('Servis sınırları kaydedildi').waitFor();say(s.servis.p_dk_istek,5,'sınır');if(S)await k.screenshot({path:S+'/ai-12-servis.png'});
  await k.getByRole('button',{name:/Herkes/}).click();await p.getByText('Agrovia AI: Herkes').waitFor();say(s.ayar[0].p_durum,'acik','durum');await kapat();
  const e=await sayfa({yonetici:true});e.s.eski=true;await e.p.goto('http://localhost:5499/yapay-zeka');await e.p.getByText(/74\. dosya/).waitFor();await e.kapat()});

await t('İlaç/doz sorusu ve yardım yazısı olmayan konu: sabit cevap, hak düşmez, WhatsApp\'a yönlendirir',async()=>{const {p,s,sor,kapat}=await sayfa();await p.goto('http://localhost:5299/asistan');await sor('Mastitise kaç cc antibiyotik vurayım?');
  await sonCevap(p).getByText(/veterinerinizi arayın/).waitFor();await sonCevap(p).locator('.ai-kaynak').waitFor();if(S){await p.waitForTimeout(300);await p.screenshot({path:S+'/ai-6-ilac.png'})}
  s.saglayici={ad:'y',model:'y',async *sor(){yield {metin:'[Y]'}}};await sor('uygulamadan fatura yazdırma nerede');await sonCevap(p).getByText(/yardım yazılarında bu konu yok/).waitFor();await sonCevap(p).getByText("WhatsApp'tan yazın").waitFor();await p.getByText('Bugün 10 soru hakkınız var.').waitFor();say(s.sonuc.join(),'hazir,bulunamadi','sonuç');await kapat()});

await t('Genel bilgi: bilgi bankasında olmayan soruya cevap verir, kaynaksız olduğu yazar, hak düşer',async()=>{const {p,s,sor,kapat}=await sayfa({saglayici:{ad:'g',model:'g',async *sor(){for(const m of ['[G',']',' Manda sütü yağlıdır ve kaymağı boldur. ','Bakımı inekten farklıdır; serinlemek için suya ihtiyaç duyar.'])yield {metin:m}}}});await p.goto('http://localhost:5299/asistan');await sor('Manda beslemek inekten farklı mı?');
  const m=sonCevap(p);await m.getByText('Genel bilgidir, Agrovia kaynağı yok.').waitFor();say(await m.locator('.ai-kaynak').count(),0,'kaynak');if(/\[G/.test(await m.innerText()))throw new Error('işaret görünüyor');await p.getByText('Bugün 9 soru hakkınız var.').waitFor();say(s.sonuc.join(),'tamam','sonuç');if(S){await p.waitForTimeout(300);await p.screenshot({path:S+'/ai-10-genel.png'})}await kapat()});

await t('Zararlı kod: cevaptaki HTML ve bağlantı çalışmaz',async()=>{const {p,sor,kapat}=await sayfa({saglayici:{ad:'k',model:'k',async *sor(){yield {metin:'Temizlik önemli. <img src=x onerror="window.__k=1"> <script>window.__k=1</script> [şuraya](https://kotu.test). Bitti.'}}}});await p.goto('http://localhost:5299/asistan');await sor('Mastitis nasıl önlenir?');
  const m=sonCevap(p);await m.getByText('Genel bilgidir, Agrovia kaynağı yok.').waitFor();say(await m.locator('img,script,a').count(),0,'öğe');say(await p.evaluate(()=>window.__k),undefined,'kod');if(/kotu\.test/.test(await m.innerText()))throw new Error('bağlantı görünüyor');await kapat()});

await t('İnternet yokken: uyarı yazar, kayıt soruları çalışır, öteki soru gönderilmez; gelince uyarı kalkar',async()=>{const {p,s,sor,kutu,kapat}=await sayfa();await p.goto('http://localhost:5299/asistan');await kutu.waitFor();await p.evaluate(()=>window.dispatchEvent(new Event('offline')));
  await p.getByText(/bağlantı gelince sorabilirsiniz/).waitFor();await sor('Kaç hayvanım var?');await sonCevap(p).getByText(/Kayıtlarınızdan hesaplandı/).waitFor();await sor('Mastitis nasıl önlenir?');await sonCevap(p).getByText(/kayıtlarınızdan cevaplayamadım/).waitFor();say(s.istek.length,0,'istek');await p.evaluate(()=>window.dispatchEvent(new Event('online')));await p.waitForFunction(()=>!document.querySelector('.ai-engel'));await kapat()});

await t('Ayarlar: sahip kapatır, menüden kalkar, yeniden açar; personel değiştiremez',async()=>{const {p,s,kapat}=await sayfa();await p.goto('http://localhost:5299/ayarlar?bolum=hepsi');const a=p.getByRole('switch',{name:/Agrovia AI kullanılsın/});await a.click();
  await p.getByText('Agrovia AI bu işletmede kapatıldı').waitFor();say(s.kapat[0].p_kapali,true,'kapat');await p.getByText('Kapalı: işletmedeki hiç kimse göremez.').waitFor();await a.click();await p.getByText('Agrovia AI açıldı').waitFor();await kapat();
  const y=await sayfa({rol:'personel'});await y.p.goto('http://localhost:5299/ayarlar?bolum=hepsi');await y.p.getByRole('switch',{name:/Agrovia AI kullanılsın/}).click();await y.p.getByText('Bu ayarı yalnız işletme sahibi değiştirebilir').waitFor();say(y.s.kapat.length,0,'personel');await y.kapat()});

await t('Yönetim kartı: kapalı başlar, "Yalnız ben" ve sınır kaydedilir',async()=>{const {p,s,kapat}=await sayfa({yonetici:true});await p.goto('http://localhost:5499/yapay-zeka');const k=p.locator('.card').filter({has:p.getByRole('heading',{name:/^Agrovia AI/})});
  await k.getByRole('button',{name:/Kapalı/}).waitFor();await k.getByRole('button',{name:/Yalnız ben/}).click();await p.getByText('Agrovia AI: Yalnız ben').waitFor();say(s.ayar[0].p_durum,'yalniz_yonetici','durum');
  await k.getByLabel('Kişi başı günlük soru').fill('5');await k.getByRole('button',{name:'Sınırları kaydet'}).click();await p.getByText('Agrovia AI ayarı kaydedildi').waitFor();say(s.ayar[1].p_kisi,5,'sınır');
  if(S)await k.screenshot({path:S+'/ai-7-yonetim.png'});await kapat()});

const PANEL='http://localhost:5299/kooperatif',bolum=p=>p.getByRole('navigation',{name:'Kooperatif bölümleri'});
await t('Kooperatif: kapalıysa veya 73. dosya yoksa menüde ve yardımda görünmez; panel çalışır',async()=>{
  for(const durum of [null,{...DURUM,gorunur:false,sebep:'kapali'}]){const {p,kapat}=await sayfa({koop:'yonetici',durum});await p.goto(PANEL);await p.getByRole('heading',{name:'Özet'}).waitFor();await p.waitForTimeout(500);
    await bolum(p).getByRole('button',{name:'Diğer'}).click();await bolum(p).getByRole('link',{name:'Çalışanlar'}).waitFor();say(await p.getByText('Agrovia AI').count(),0,'menü');await p.keyboard.press('Escape');
    await p.getByRole('button',{name:'Kooperatif paneli yardımı'}).click();await p.getByText('Günlük süt nasıl girilir?').waitFor();say(await p.getByText("Agrovia AI'ya sor").count(),0,'yardım');await kapat()}});

await t('Kooperatif yöneticisi: Diğer > Agrovia AI; soru kooperatif adına gider; kaynak yardım penceresini o soruda açar; sohbet durur',async()=>{const {p,s,kutu,kapat}=await sayfa({koop:'yonetici'});await p.goto(PANEL);
  const d=bolum(p).getByRole('button',{name:'Diğer'});await d.click();await bolum(p).getByRole('link',{name:'Agrovia AI'}).click();await kutu.waitFor();say(await p.locator('.ai-oneri button').count(),6,'öneri');if(!/active/.test(await d.getAttribute('class')))throw new Error('Diğer seçili değil');
  if(S)await p.screenshot({path:S+'/ai-k1-ilk.png'});
  await p.getByRole('button',{name:'Üyeye avans nasıl girilir?'}).click();const k=sonCevap(p).locator('.ai-kaynak button').first();await k.waitFor();
  say(JSON.stringify([s.istek[0].koop,s.istek[0].farm]),JSON.stringify([K,null]),'yer');say(s.baslat.join(),'koop','sayaç');if(!/kooperatif yöneticisidir/.test(s.giden[0][0].metin))throw new Error('talimat');
  if(S){await p.waitForTimeout(300);await p.screenshot({path:S+'/ai-k2-cevap.png'})}
  const ad=(await k.innerText()).trim();await k.click();const y=p.locator('.sheet.show');await y.locator('[aria-expanded="true"]').waitFor();if(!ad.includes((await y.locator('[aria-expanded="true"]').innerText()).trim()))throw new Error('başka soru açıldı: '+ad);
  await p.waitForTimeout(700);const b1=await y.locator('[aria-expanded="true"]').boundingBox();if(b1.y<0||b1.y>800)throw new Error('soru ekranda değil '+b1.y);if(S)await p.screenshot({path:S+'/ai-k3-yardim.png'});
  await p.keyboard.press('Escape');await p.waitForURL(PANEL+'/asistan');say(await p.locator('.ai-msj.ben').count(),1,'sohbet');await kapat()});

await t('Kooperatif: bilgi bankası kaynağı panelin içinde açılır, çiftlik uygulamasına düğme yok; geri dönünce sohbet durur',async()=>{const {p,sor,kapat}=await sayfa({koop:'yonetici'});await p.goto(PANEL+'/asistan');await sor('Somatik hücre nedir?');
  await sonCevap(p).locator('.ai-kaynak button').first().click();await p.waitForURL('**/kooperatif/bilgi/sut-kalite');await p.getByRole('heading',{level:1}).waitFor();await bolum(p).waitFor();
  say(await p.getByText(/Tüm yazılar|Uygulamada aç/).count(),0,'çiftlik düğmesi');if(S)await p.screenshot({path:S+'/ai-k4-bilgi.png'});await p.goBack();say(await p.locator('.ai-msj.ben').count(),1,'sohbet');await kapat()});

await t('Süt toplayıcı: 4 düğme, kendi işinin önerileri; yönetici işi yapay zekâya gitmez, hazır cevap alır; talimat toplayıcıya göre; aç/kapat ayarını görmez',async()=>{const {p,s,kutu,sor,kapat}=await sayfa({koop:'personel',w:360,h:740});await p.goto(PANEL);const a=bolum(p).getByRole('link',{name:'Agrovia AI'});await a.waitFor();
  say(await bolum(p).getByRole('link').count(),4,'düğme');await a.click();await kutu.waitFor();await p.getByRole('button',{name:'Günlük süt nasıl girilir?'}).waitFor();say(await p.getByRole('switch').count(),0,'ayar');if(S)await p.screenshot({path:S+'/ai-k5-toplayici.png'});
  await sor('Üyeye avans nasıl girilir?');await sonCevap(p).filter({hasText:'kooperatif yöneticiniz yapar'}).waitFor();say(s.giden.length,0,'yönetici işi yapay zekâya gitti');if(S)await p.screenshot({path:S+'/ai-k6-yonetici-isi.png'});
  await sor('Günlük süt nasıl girilir?');await sonCevap(p).locator('.ai-kaynak').waitFor();if(!/süt toplayıcıdır/.test(s.giden[0][0].metin)||/yalnız yönetici/.test(s.giden[0][1].metin))throw new Error('talimat veya yönetici yazısı');await kapat()});

await t('Kooperatif yöneticisi kapatır ve yeniden açar; kapalıyken yalnız yöneticinin menüsünde kalır',async()=>{const {p,s,kutu,kapat}=await sayfa({koop:'yonetici'});await p.goto(PANEL+'/asistan');const a=p.getByRole('switch',{name:/Agrovia AI kullanılsın/});await a.click();
  await p.getByText('Agrovia AI bu kooperatifte kapatıldı').waitFor();say(s.kapat[0].p_koop+s.kapat[0].p_kapali,K+'true','kapat');await p.getByText('Agrovia AI kapalı').waitFor();say(await kutu.count(),0,'kutu');if(S)await p.screenshot({path:S+'/ai-k6-kapali.png'});
  await bolum(p).getByRole('button',{name:'Diğer'}).click();await bolum(p).getByRole('link',{name:'Agrovia AI'}).waitFor();await p.keyboard.press('Escape');await a.click();await kutu.waitFor();await kapat();
  const y=await sayfa({koop:'personel',durum:{...DURUM,gorunur:false,isletme_kapali:true,sebep:'isletme_kapali'}});await y.p.goto(PANEL);await y.p.getByRole('heading',{name:/^Merhaba|Özet/}).first().waitFor();await y.p.waitForTimeout(500);say(await bolum(y.p).getByRole('link').count(),3,'toplayıcı');await y.kapat()});

await t('Yönetim: "Seçili işletmeler"de kooperatif açılır; 73. dosya yoksa söyler',async()=>{for(const eski of [false,true]){const {p,s,kapat}=await sayfa({yonetici:true});s.eski=eski;s.onay={zdr:true,sinir:true};await p.goto('http://localhost:5499/yapay-zeka');const k=p.locator('.card').filter({has:p.getByRole('heading',{name:/^Agrovia AI/})});
  await k.getByRole('button',{name:/Seçili işletmeler/}).click();if(eski){await k.getByText(/73\. dosya/).waitFor();await kapat();continue}
  const a=k.getByRole('group',{name:'Kooperatifler'}).getByRole('switch',{name:/Test Kooperatifi/});await a.click();await p.waitForFunction(()=>document.querySelector('[aria-label="Kooperatifler"] [role=switch]')?.getAttribute('aria-checked')==='true');
  say(JSON.stringify(s.sec),JSON.stringify([{p_koop:K,p_secili:true}]),'seç');if(S)await k.screenshot({path:S+'/ai-k7-yonetim.png'});await kapat()}});

await t('Kooperatif görünümü: dar telefon, tablet, gece ve bilgisayarda taşma yok; yazı kutusu menünün üstünde',async()=>{
  for(const [ad,o] of [['dar',{w:320,h:568}],['tablet',{w:800,h:1000}],['gece',{tema:'gece'}],['bilgisayar',{w:1280,h:800}]]){const {p,sor,kapat}=await sayfa({...o,koop:'yonetici'});await p.goto(PANEL+'/asistan');await sor('Süt kalitesi nasıl artar?');await sonCevap(p).locator('.ai-kaynak').waitFor();await p.waitForTimeout(500);
    const r=await p.evaluate(()=>{const y=document.querySelector('.ai-yaz').getBoundingClientRect(),n=document.querySelector('.yonetim-sekme').getBoundingClientRect(),k=[...document.querySelectorAll('.ai-kaynak button')].pop().getBoundingClientRect();return {kayar:document.documentElement.scrollHeight>innerHeight+200,tasma:document.documentElement.scrollWidth-innerWidth,alt:y.bottom,ust:y.top,nav:n.top>innerHeight/2?n.top:innerHeight,kaynak:k.bottom,h:innerHeight}});
    if(S)await p.screenshot({path:S+`/ai-k8-${ad}.png`});if(r.tasma>0||r.alt>r.nav+1||(r.kayar&&r.nav-r.alt>40)||r.kaynak>r.ust+1)throw new Error(ad+' '+JSON.stringify(r));await kapat()}});

await t('Kota ekranları kendiliğinden yenilenir; yazılan alan silinmez',async()=>{
  const {p,s,kapat}=await sayfa({yonetici:true});await p.clock.install();await p.goto('http://localhost:5499/yapay-zeka');const k=p.locator('.card').filter({has:p.getByRole('heading',{name:/^Agrovia AI/})});
  await k.getByText(/Son güncelleme: \d\d:\d\d/).waitFor();const kutu=k.getByLabel('Dakikada en çok çağrı');await kutu.fill('6');const n=s.ozet;await p.clock.runFor(31000);for(let i=0;i<40&&s.ozet<=n;i++)await new Promise(r=>setTimeout(r,50));if(s.ozet<=n)throw new Error('yenilenmedi');
  say(await kutu.inputValue(),'6','yazılan alan');const m=s.ozet;await k.getByRole('button',{name:'Yenile'}).click();for(let i=0;i<40&&s.ozet<=m;i++)await new Promise(r=>setTimeout(r,50));if(s.ozet<=m)throw new Error('düğme yenilemedi');if(S)await k.screenshot({path:S+'/ai-13-yenile.png'});await kapat();
  const c=await sayfa();await c.p.clock.install();await c.p.goto('http://localhost:5299/asistan');await c.p.getByText('Bugün 10 soru hakkınız var.').waitFor();c.s.kalan=4;await c.p.clock.runFor(302000);await c.p.getByText('Bugün 4 soru hakkınız var.').waitFor();await c.kapat()});

await t('Çağrıdan hemen önce yetki alınmışsa cevap gelmez, servise istek gitmez',async()=>{const {p,s,sor,kapat}=await sayfa();await p.goto('http://localhost:5299/asistan');await sor('silaj nasıl saklanır');await sonCevap(p).locator('.ai-kaynak').waitFor();const n=s.giden.length;s.ayir={izin:false,sebep:'kapali'};await sor('mastitis nasıl önlenir');
  await p.getByRole('alert').or(p.locator('.ai-msj.hata')).or(p.getByText(/kapalı|kapatıldı|açık değil/)).first().waitFor();say(s.giden.length,n,'servis isteği');await kapat()});

await t('Örnek mod: sunucusuz çalışır, "örnek" olduğunu yazar',async()=>{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:S?2:1});p.setDefaultTimeout(8000);const er=[];p.on('pageerror',e=>er.push(e.message));const dis=[];p.on('request',r=>{if(/groq|functions\/v1/.test(r.url()))dis.push(r.url())});
  await p.addInitScript(()=>localStorage.setItem('agrovia_rehber_goruldu','1'));await p.goto('http://localhost:5199/ornek');await p.getByRole('navigation',{name:'Ana gezinme'}).waitFor();await p.getByRole('link',{name:'Diğer'}).click();await p.getByRole('button',{name:'Agrovia AI'}).click();
  await p.getByText(/Örnek mod: cevaplar doğrudan bilgi bankasından/).waitFor();await p.getByRole('button',{name:'İyi silaj nasıl anlaşılır?'}).click();await sonCevap(p).locator('.ai-kaynak').waitFor();say(dis.length,0,'dış istek');
  if(S){await p.waitForTimeout(300);await p.screenshot({path:S+'/ai-8-ornek.png'})}if(er.length)throw new Error(er.join('|'));await p.close()});

await t('Kayıt sorusu: telefonda cevaplanır; sunucuya gitmez, hak düşmez, sonraki soruyla da gönderilmez; tanınmayan soru sunucuya gider',async()=>{const {p,s,sor,kapat}=await sayfa();await p.goto('http://localhost:5299/asistan');
  await sor('Bu ay kaç litre süt sattım?');await sonCevap(p).getByText('Bu ay için yazılmış süt kaydı yok.').waitFor();await sonCevap(p).getByText(/Yapay zekâya gönderilmedi/).waitFor();say(s.istek.length,0,'istek');say(s.kalan,10,'hak');
  await sor('Temiz sağım nasıl yapılır?');await sonCevap(p).locator('.ai-kaynak').waitFor();say(s.istek.length,1,'istek');say(s.istek[0].gecmis.length,0,'geçmişte kayıt sorusu');await kapat()});
await t('Kayıt sorusu: personel para bilgisini göremez, para sorusu önerilmez',async()=>{const {p,s,sor,kapat}=await sayfa({rol:'personel'});await p.goto('http://localhost:5299/asistan');await p.getByRole('button',{name:'Kaç hayvanım var?'}).or(p.getByRole('button',{name:'Hangi ineklerim gebe?'})).first().waitFor();say(await p.getByRole('button',{name:'Geçen ay ne kazandım?'}).count(),0,'para önerisi');
  await sor('Geçen ay ne kazandım?');await sonCevap(p).getByText(/yalnız işletme sahibi ve yönetici/).waitFor();say(s.istek.length,0,'istek');await kapat()});
await t('Kayıt sorusu (örnek veriler): cevap, ilgili ekran, "peki geçen ay?" devamı ve hayvan adı; ekran düğmesi açılır',async()=>{for(const [ad,w,h] of [['telefon',390,844],['bilgisayar',1280,900]]){const p=await b.newPage({viewport:{width:w,height:h},deviceScaleFactor:S?2:1});p.setDefaultTimeout(8000);const er=[];p.on('pageerror',e=>er.push(e.message));
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));await p.addInitScript(()=>localStorage.setItem('agrovia_rehber_goruldu','1'));await p.goto('http://localhost:5199/ornek');await p.getByRole('navigation',{name:'Ana gezinme'}).waitFor();await p.getByRole('link',{name:'Diğer'}).click();await p.getByRole('button',{name:'Agrovia AI'}).click();
  const kutu=p.getByLabel('Sorunuz'),sor=async x=>{await kutu.fill(x);await p.getByRole('button',{name:'Gönder'}).click();await sonCevap(p).getByText(/Kayıtlarınızdan hesaplandı/).waitFor();await p.waitForTimeout(250)};
  await p.getByRole('button',{name:'Geçen ay ne kazandım?'}).waitFor();if(S)await p.screenshot({path:S+`/ai-kayit-1-${ad}.png`});
  await p.getByRole('button',{name:'Bu ay kaç litre süt sattım?'}).click();await sonCevap(p).getByText(/Kayıtlarınızdan hesaplandı/).waitFor();await sor('peki geçen ay?');await sonCevap(p).getByText(/^Geçen ay teslim/).waitFor();if(S)await p.screenshot({path:S+`/ai-kayit-2-${ad}.png`});
  await sor('Sarıkız ne zaman doğuracak');if(S)await p.screenshot({path:S+`/ai-kayit-3-${ad}.png`});await sor('Yemim kaç gün yeter?');if(S)await p.screenshot({path:S+`/ai-kayit-4-${ad}.png`});await sor('Geçen ay ne kazandım?');if(S)await p.screenshot({path:S+`/ai-kayit-5-${ad}.png`});
  if(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('taşma '+ad);await p.getByRole('button',{name:'Yem ekranı'}).click();await p.waitForURL('**/yem');if(er.length)throw new Error(er.join('|'));await p.close()}});

await t('Görünüm: dar telefon, çok büyük yazı, gece ve bilgisayarda taşma yok; kutu ekranda ve menünün üstünde',async()=>{
  for(const [ad,o] of [['dar',{w:320,h:568}],['buyuk',{yazi:'cokbuyuk'}],['gece',{tema:'gece'}],['bilgisayar',{w:1280,h:800}]]){const {p,sor,kapat}=await sayfa(o);await p.goto('http://localhost:5299/asistan');await sor('Buzağı ishal olunca ne yapmalıyım?');await sonCevap(p).locator('.ai-kaynak').waitFor();await p.waitForTimeout(300);
    const r=await p.evaluate(()=>{const q=s=>document.querySelector(s).getBoundingClientRect(),y=q('.ai-yaz'),n=q('.bottomnav'),k=[...document.querySelectorAll('.ai-kaynak button')].pop().getBoundingClientRect();return {tasma:document.documentElement.scrollWidth-innerWidth,alt:y.bottom,ust:y.top,nav:n.top>100?n.top:innerHeight,sag:y.right,g:innerWidth,sonKaynak:k.top}});
    if(S)await p.screenshot({path:S+`/ai-9-${ad}.png`});
    if(r.tasma>0||r.alt>r.nav+1||r.sag>r.g+1||r.ust<0||r.sonKaynak>r.ust)throw new Error(ad+' '+JSON.stringify(r));await kapat()}});

await b.close();console.log(`${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})();
