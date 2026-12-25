// Süt toplayıcının internetsiz çalışması (Sürüm 5.21): kayıt önce telefona yazılır, internet gelince gönderilir; kabul edilmeyen kaybolmaz.
// Sahte Supabase ile çalışan sunucu gerekir (5299). Kullanım: node tests/e2e/koopinternetsiz.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];const B=process.env.ADRES||'http://localhost:5299';
const iso=(n)=>{const d=new Date();d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const bugun=iso(0),dun=iso(-1);
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n').slice(0,3).join(' | '))}};
const esit=(a,c,ad='')=>{if(JSON.stringify(a)!==JSON.stringify(c))throw new Error(`${ad} beklenen ${JSON.stringify(c)}, gelen ${JSON.stringify(a)}`)};
const UID='00000000-0000-4000-8000-0000000000c1';
const kur=async({duzen='gunluk',genislik=428,uid=UID}={})=>{
  const U={id:uid,email:'serkan@calisan.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
  const c=await b.newContext({viewport:{width:genislik,height:845}});
  const d={kapali:false,yarida:false,duzen,rol:true,uyeler:['u1','u2','u3','u4'],reddet:[],sut:[{uye_id:'u1',tarih:dun,kg:30}],sagim:[],yok:[],istek:[],bilgi:{id:'k1',ad:'Karapınar Kooperatifi',il:'Konya',ilce:'Karapınar',rol:'personel',calisan_id:'c1',calisan_ad:'Serkan Aksoy',ana:false}};
  const AD={u1:'Mehmet Kaya',u2:'Fatma Şahin',u3:'Ayşe Demir',u4:'Hüseyin Çelik'};
  await c.route('https://**',r=>r.abort());
  await c.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url()),y=u.pathname;const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    if(d.kapali||(d.listesiz&&y==='/rest/v1/kooperatif_uyeleri'))return r.abort('internetdisconnected');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    const ret=(m)=>js({code:'42501',message:m},403);
    if(y.startsWith('/auth/v1/user'))return js(U);
    if(y==='/rest/v1/rpc/kooperatif_bilgisi')return js(d.bilgi);
    if(y==='/rest/v1/kooperatif_uyeleri'){if((u.searchParams.get('select')||'').includes('nokta_lat'))return js([]);const L=d.uyeler.map((id,i)=>({id,uye_no:String(101+i),ad:AD[id],telefon:'0532 000 00 0'+i,koy:'Karapınar',aktif:true,farm_id:null,davet_kodu:'GIZLI-'+i,toplayici_id:'c1'}));return js(tek?L[0]:L)}
    if(y==='/rest/v1/kooperatif_sut')return js(d.sut);
    if(y==='/rest/v1/kooperatif_sut_sagim')return js(d.sagim);
    if(y==='/rest/v1/kooperatif_sut_yok')return js(d.yok);
    if(y==='/rest/v1/rpc/koop_sut_toplama')return js(d.duzen);
    if(y==='/rest/v1/rpc/koop_sut_kaydet'||y==='/rest/v1/rpc/koop_sut_vardiya_kaydet'){const g=r.request().postDataJSON(),v=g.p_vardiya;d.istek.push(g);
      const L=v?d.sagim:d.sut,bul=(x)=>L.find(s=>s.uye_id===x.uye_id&&s.tarih===g.p_tarih&&(!v||s.vardiya===v));
      for(const x of g.p_satirlar){if(d.reddet.includes(x.uye_id)||!d.uyeler.includes(x.uye_id))return ret('Bu üye size atanmamış. Yöneticinize sorun.');const e=bul(x);if(e&&e.kg!==x.kg)return ret('Kaydedilmiş süt miktarını yalnız kooperatif yöneticisi düzeltebilir.')}
      for(const x of g.p_satirlar)if(!bul(x)){L.push({uye_id:x.uye_id,tarih:g.p_tarih,kg:x.kg,...(v?{vardiya:v}:{})});if(v){const s=d.sut.find(z=>z.uye_id===x.uye_id&&z.tarih===g.p_tarih);if(s)s.kg+=x.kg;else d.sut.push({uye_id:x.uye_id,tarih:g.p_tarih,kg:x.kg})}}
      if(d.yarida){d.yarida=false;d.kapali=true;return r.abort('internetdisconnected')}
      return js(null)}
    if(y==='/rest/v1/rpc/koop_sut_yok'){const g=r.request().postDataJSON();if(g.p_var)d.yok.push({uye_id:g.p_uye,tarih:g.p_tarih,vardiya:g.p_vardiya});return js(null)}
    if(y==='/rest/v1/rpc/koop_rotalar')return js({rotalar:[{id:'r1',ad:'Karapınar hattı',calisan_id:'c1',vakit:'gun',siklik:'her_gun',gunler:[1,2,3,4,5,6,7],baslangic:iso(-10),aktif:true,duraklar:['u1','u2','u3','u4']}],seferler:[]});
    if(y.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await c.addInitScript((U)=>{if(sessionStorage.getItem('t_cikti'))return;const o=JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U});
    localStorage.setItem('sb-sahte-auth-token',o);localStorage.setItem('agrovia_kalici','1');localStorage.setItem('agrovia_kalici_secim','1');localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')},U);
  const er=[];const ac=async(yol='/kooperatif/sut')=>{const p=await c.newPage();p.setDefaultTimeout(12000);p.on('pageerror',e=>er.push(e.message));await p.goto(B+yol);return p};
  const kes=async(k)=>{d.kapali=k;await c.setOffline(k)};
  return {c,d,ac,kes,er}};
const kutu=(p,ad)=>p.getByLabel(`${ad} süt (L)`);
const kaydet=(p)=>p.getByRole('button',{name:/^Kaydet \(/}).click();
const depo=(p,on)=>p.evaluate((on)=>Object.entries(localStorage).filter(([k])=>k.startsWith(on)),on);
const bekleyen=(p)=>depo(p,'agrovia_koopbekleyen_');
const bosal=(p)=>p.waitForFunction(()=>!Object.keys(localStorage).some(k=>k.startsWith('agrovia_koopbekleyen_')),null,{timeout:40000});
/** Vite geliştirme sunucusunda sayfa dosyaları internet ister: yalnız Supabase kesilerek yeniden açılır */
const kapaliAc=async(o,p)=>{o.d.kapali=true;await o.c.setOffline(false);await p.reload()};

// Dört bağımsız bölüm (ayrı telefonlar) aynı anda çalışır
await Promise.all([(async()=>{const o=await kur();let p;
await t('İnternet varken Kaydet eskisi gibi çalışır, telefonda bekleyen kalmaz',async()=>{p=await o.ac();await kutu(p,'Mehmet Kaya').fill('31,5');await kaydet(p);await p.getByText(/süt alımı kaydedildi: 31,5 L/).waitFor();
  esit(o.d.istek.map(x=>x.p_satirlar.map(y=>[y.uye_id,y.kg])),[[['u1',31.5]]]);esit(await bekleyen(p),[])});
await t('Yazılan ama kaydedilmeyen sayı uygulama kapanıp açılınca kutuda durur',async()=>{await kutu(p,'Fatma Şahin').fill('18');await p.reload();await kutu(p,'Fatma Şahin').waitFor();await p.waitForFunction(()=>document.querySelector('[aria-label="Fatma Şahin süt (L)"]').value==='18')});
await t('İnternet yokken kaydedilir: "Telefonda saklandı" der, "kaydedildi" demez; satırda bekliyor yazar',async()=>{await o.kes(true);await p.locator('.cevrimdisi-serit').waitFor();await kaydet(p);
  await p.getByText(/Telefonda saklandı: 1 üye/).waitFor();if(await p.getByText(/süt alımı kaydedildi/).count())throw new Error('kaydedildi dedi');
  await p.locator('.koop-telefonda',{hasText:'Telefonda bekliyor'}).waitFor();esit((await bekleyen(p)).length,1);
  const r=await p.locator('.cevrimdisi-serit').first().innerText();if(!/1 kayıt bekliyor/.test(r))throw new Error(r)});
await t('İnternetsiz "Süt yok" da telefonda saklanır ve geri alınabilir',async()=>{await p.locator('#k_rota').selectOption('r1');const s=p.locator('tr',{hasText:'Ayşe Demir'});const dg=s.getByRole('button',{name:'Süt yok',exact:true});
await dg.click();await s.getByRole('button',{name:/işaretini kaldır/}).waitFor();esit((await bekleyen(p)).length,2);if(S)await p.screenshot({path:S+'/koop-sutyok.png'});await s.getByRole('button',{name:/işaretini kaldır/}).click();await p.waitForFunction(()=>Object.keys(localStorage).filter(k=>k.startsWith('agrovia_koopbekleyen_')).length===1)});
if(S)await p.screenshot({path:S+'/koop-internetsiz.png',fullPage:false});
await t('Bekleyen kayıt gönderilmeden düzeltilebilir; tek kayıt kalır',async()=>{await kutu(p,'Fatma Şahin').fill('19');await kaydet(p);await p.waitForFunction(()=>Object.entries(localStorage).some(([k,v])=>k.startsWith('agrovia_koopbekleyen_')&&JSON.parse(v).kg===19));esit((await bekleyen(p)).length,1)});
await t('İnternet yokken uygulama yeniden açılınca üye listesi, sütler ve bekleyen kayıt görünür',async()=>{await kapaliAc(o,p);await kutu(p,'Hüseyin Çelik').waitFor();
  await p.waitForFunction(()=>document.querySelector('[aria-label="Fatma Şahin süt (L)"]').value==='19'&&document.querySelector('[aria-label="Mehmet Kaya süt (L)"]').value==='31,5');
  await p.locator('.koop-telefonda').waitFor();const r=await p.locator('.cevrimdisi-serit').first().innerText();if(!/Üye listesi/.test(r))throw new Error(r)});
await t('İnternetsiz Özet açılır, bekleyen süt sayılır',async()=>{await p.goto(B+'/kooperatif');await p.locator('.cevrimdisi-serit').waitFor();const ay=Math.round(50.5+(dun.slice(0,7)===bugun.slice(0,7)?30:0));await p.locator('.stat',{hasText:'Bu ay toplanan'}).getByText(new RegExp('^'+ay)).waitFor();if(S)await p.screenshot({path:S+'/koop-internetsiz-ozet.png'});
  await p.getByRole('button',{name:/^Toplamaya/}).click();await p.waitForURL(/kooperatif\/sut/);await kutu(p,'Ayşe Demir').waitFor()});
await t('Telefondaki kopyada üyenin telefon numarası ve davet kodu yoktur',async()=>{const m=await p.evaluate(async()=>{let hepsi='';for(const x of await indexedDB.databases()){const db=await new Promise((c)=>{const r=indexedDB.open(x.name);r.onsuccess=()=>c(r.result)});for(const n of db.objectStoreNames)hepsi+=JSON.stringify(await new Promise((c)=>{const r=db.transaction(n).objectStore(n).getAll();r.onsuccess=()=>c(r.result)}));db.close()}return hepsi});
  if(!m.includes('Mehmet Kaya'))throw new Error('kopya yok');if(/GIZLI|0532/.test(m))throw new Error('gizli bilgi kopyada')});
await t('İnternet gelince kendiliğinden gönderilir, doğru gün ve miktarla bir kez',async()=>{o.d.istek.length=0;await p.goto(B+'/kooperatif/sut');await kutu(p,'Fatma Şahin').waitFor();await o.c.setOffline(true);await p.waitForTimeout(200);await o.kes(false);await bosal(p);
  esit(o.d.istek.map(x=>[x.p_tarih,x.p_satirlar.map(y=>[y.uye_id,y.kg])]),[[bugun,[['u2',19]]]]);await p.locator('.koop-telefonda').waitFor({state:'detached'});await p.locator('.cevrimdisi-serit').waitFor({state:'detached'});
  await p.waitForFunction(()=>document.querySelector('[aria-label="Fatma Şahin süt (L)"]').disabled);await p.waitForTimeout(700);if(!await kutu(p,'Fatma Şahin').isDisabled())throw new Error('kilit açıldı');await p.getByText('Telefonda bekleyen 1 kayıt gönderildi').waitFor()});
await t('Sayfada hata yok',async()=>esit(o.er,[]));await o.c.close()})(),

(async()=>{let p;const o=await kur();
await t('Cevap yolda kaybolursa kayıt bekler, sonra gönderilir; sunucuda iki kez yazılmaz',async()=>{p=await o.ac();await kutu(p,'Mehmet Kaya').fill('20');o.d.yarida=true;await kaydet(p);await p.getByText(/Telefonda saklandı/).waitFor();esit((await bekleyen(p)).length,1);
  await o.c.setOffline(true);await p.waitForTimeout(200);await o.kes(false);await bosal(p);esit(o.d.sut.filter(x=>x.tarih===bugun),[{uye_id:'u1',tarih:bugun,kg:20}])});
await t('Bu arada yönetici farklı miktar girdiyse kaybolmaz: iki miktar da gösterilir, öteki üyeler yazılır',async()=>{await o.kes(true);await kutu(p,'Fatma Şahin').fill('10');await kutu(p,'Ayşe Demir').fill('11');await kaydet(p);await p.getByText(/Telefonda saklandı: 2 üye/).waitFor();
  o.d.sut.push({uye_id:'u2',tarih:bugun,kg:12});await o.kes(false);const k=p.locator('.koop-gonderilemeyen');await k.waitFor({timeout:40000});await p.getByText(/1 kayıt gönderilemedi/).waitFor();await k.getByText('Fatma Şahin').waitFor();await k.getByText('Kayıtlı olan').waitFor({timeout:15000});const m=await k.innerText();if(!/10 L/.test(m)||!/12 L/.test(m))throw new Error(m);
  esit(o.d.sut.filter(x=>x.uye_id==='u3'&&x.tarih===bugun).map(x=>x.kg),[11]);esit(o.d.sut.filter(x=>x.uye_id==='u2').map(x=>x.kg),[12]);if(S){await p.evaluate(()=>window.scrollTo(0,0));await p.waitForTimeout(3500);await p.screenshot({path:S+'/koop-gonderilemeyen.png'})}});
await t('Başka sayfada da haber verilir; "Telefondan sil" onay ister ve sunucuyu değiştirmez',async()=>{await p.goto(B+'/kooperatif');await p.getByText(/1 süt kaydı gönderilemedi/).click();const k=p.locator('.koop-gonderilemeyen');await k.getByRole('button',{name:'Telefondan sil'}).click();await p.getByRole('button',{name:'Evet, sil'}).click();await bosal(p);await k.waitFor({state:'detached'});esit(o.d.sut.filter(x=>x.uye_id==='u2').map(x=>x.kg),[12])});
await t('Üye başka toplayıcıya verildiyse kayıt nedeniyle durur',async()=>{await o.kes(true);await kutu(p,'Hüseyin Çelik').fill('9');await kaydet(p);await p.getByText(/Telefonda saklandı: 1 üye/).waitFor();o.d.uyeler=['u1','u2','u3'];await o.kes(false);const k=p.locator('.koop-gonderilemeyen');await k.waitFor({timeout:40000});await k.getByText('Hüseyin Çelik').waitFor();await k.getByText(/size atanmamış/).waitFor()});
await t('Hesap kapatılırsa sayılar yöneticiye okunabilsin diye gösterilir',async()=>{o.d.bilgi={kapali:true,ad:'Karapınar Kooperatifi'};await p.reload();const m=p.getByText(/gönderilmemiş 1 süt kaydı/);await m.waitFor();await p.getByText(/Hüseyin Çelik.*9 L/).waitFor()});
await t('Sayfada hata yok (2)',async()=>esit(o.er,[]));await o.c.close()})(),

(async()=>{let p;const o=await kur({duzen:'sabah_aksam',genislik:360});
await t('Sabah/akşam düzeninde sağımıyla saklanır; düzen değişirse yanlış yere yazılmaz',async()=>{p=await o.ac();await kutu(p,'Mehmet Kaya').waitFor();await p.waitForTimeout(400);await o.kes(true);await kutu(p,'Mehmet Kaya').fill('14');await kaydet(p);await p.getByText(/Telefonda saklandı/).waitFor();const k=(await bekleyen(p))[0][0];if(!/\|(sabah|aksam)\|u1$/.test(k))throw new Error(k);
  await o.kes(false);await bosal(p);esit(o.d.sagim.map(x=>[x.uye_id,x.kg]),[['u1',14]]);
  await o.kes(true);await kutu(p,'Fatma Şahin').fill('7');await kaydet(p);await p.getByText(/Telefonda saklandı/).last().waitFor();o.d.duzen='gunluk';o.d.istek.length=0;await o.kes(false);await p.getByText(/toplama düzeni bu kayıttan sonra değişti/).waitFor({timeout:40000});esit(o.d.istek,[])});
await t('Gönderilen süt, internet hemen yeniden kesilip uygulama açılınca listede durur (boş görünüp yeniden girilmez)',async()=>{const x=await kur();const q=await x.ac();await kutu(q,'Mehmet Kaya').fill('14');await kaydet(q);await q.getByText(/süt alımı kaydedildi: 14/).waitFor();await kapaliAc(x,q);await q.locator('.cevrimdisi-serit').waitFor();await q.waitForFunction(()=>{const e=document.querySelector('[aria-label="Mehmet Kaya süt (L)"]');return e&&e.value==='14'&&e.disabled});esit(x.er,[]);await x.c.close()});
await t('Telefonda yer yoksa "kaydedildi" demez, sayı kutuda kalır',async()=>{await p.reload();await kutu(p,'Ayşe Demir').waitFor();await o.kes(true);await p.evaluate(()=>{const e=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k.startsWith('agrovia_koopbekleyen_'))throw new DOMException('dolu','QuotaExceededError');return e.call(this,k,v)}});
  await kutu(p,'Ayşe Demir').fill('6');await kaydet(p);await p.getByText(/Telefonda yer yok/).waitFor();if(await p.getByText(/süt alımı kaydedildi|Telefonda saklandı/).count())throw new Error('kaydedildi dedi');esit(await kutu(p,'Ayşe Demir').inputValue(),'6')});
await t('360 genişlikte yana taşma yok',async()=>{const f=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);if(f>0)throw new Error('taşma '+f);if(S)await p.screenshot({path:S+'/koop-internetsiz-360.png'})});
await o.c.close()})(),

(async()=>{let p;const o=await kur();
await t('Listesi hiç inmemiş telefonda "üye yok" değil, "bir kez internet gerekir" der',async()=>{o.d.listesiz=true;p=await o.ac();await p.getByText('Üye listeniz bu telefonda yok').waitFor()});
await t('İki pencere açıkken kayıt bir kez gönderilir',async()=>{o.d.listesiz=false;await o.kes(false);await p.goto(B+'/kooperatif/sut');await kutu(p,'Mehmet Kaya').waitFor();const p2=await o.ac();await kutu(p2,'Mehmet Kaya').waitFor();o.d.istek.length=0;await o.kes(true);await kutu(p,'Mehmet Kaya').fill('21');await kaydet(p);await p.getByText(/Telefonda saklandı/).waitFor();await o.kes(false);await bosal(p);await p.waitForTimeout(500);esit(o.d.istek.length,1);await p2.close()});
await t('Çıkışta gönderilmemiş kayıt için uyarır, "vazgeç" denirse oturum sürer; giriş ekranı kaydın durduğunu söyler, ad göstermez',async()=>{await o.kes(true);await kutu(p,'Fatma Şahin').fill('8');await kaydet(p);await p.getByText(/Telefonda saklandı/).waitFor();
  await p.getByRole('button',{name:/Hesab/}).first().click();await p.getByRole('button',{name:'Çıkış yap'}).click();await p.getByText(/1 süt kaydınız henüz gönderilmedi/).waitFor();await p.getByRole('button',{name:'Vazgeç'}).last().click();await kutu(p,'Fatma Şahin').waitFor({state:'attached'});esit((await bekleyen(p)).length,1);
  const g=await o.c.newPage();await o.c.setOffline(false);await g.addInitScript(()=>{sessionStorage.setItem('t_cikti','1');localStorage.removeItem('sb-sahte-auth-token')});await g.goto(B+'/giris');await g.getByText(/gönderilmemiş 1 süt kaydı duruyor/).waitFor();if(await g.getByText('Fatma').count())throw new Error('ad göründü');if(S)await g.screenshot({path:S+'/koop-giris-not.png'});await g.close()});
await t('Sayfada hata yok (3)',async()=>esit(o.er,[]));await o.c.close()})()]);
await b.close();console.log(`${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})();
