// Süt toplayıcı davet kodu (80. veritabanı dosyası).
//  A) Deneme modu (vite :5199): yönetici kod verir, yeniler, iptal eder. B) Sahte Supabase (vite :5299): yöneticinin istekleri, dosya yokken eski ekran,
//     sütçünün giriş yapmadan hesabını açması, hatalar, başka hesap açıkken davranış, üretici kodunun değişmemesi.
// Kullanım: node tests/e2e/sutcudavet.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const kontrol=(k,m)=>{if(!k)throw new Error(m)};
const tasma=async(p)=>kontrol(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'yatay taşma');
const KOD=/^[ACDEFGHJKMNPRTUVWXY34679]{4}-[ACDEFGHJKMNPRTUVWXY34679]{4}$/;

{const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.addInitScript(()=>localStorage.setItem('agrovia_rehber_goruldu','1'));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.getByRole('heading',{name:'Özet'}).waitFor();
await p.evaluate(()=>{history.pushState({},'','/kooperatif/calisanlar');dispatchEvent(new PopStateEvent('popstate'))});await p.getByRole('heading',{name:'Çalışanlar'}).waitFor();
const d=p.locator('.sheet.show');let ilk='';
await t('Deneme: kod adla verilir; WhatsApp mesajında adres ve kod var; kod kapanınca ekranda kalmaz',async()=>{await p.getByRole('button',{name:'Çalışan ekle'}).click();
  kontrol(!(await d.getByLabel('Kullanıcı adı').count()),'kullanıcı adı soruluyor');await d.getByRole('button',{name:'Davet kodu oluştur'}).click();await d.getByText('Çalışanın adını soyadını yazın.').waitFor();
  await d.getByLabel('Adı soyadı').fill('Kemal Aydın');await d.getByLabel('Telefon (isteğe bağlı)').fill('0535 111 22 33');if(S)await p.screenshot({path:S+'/sutcu-1.png'});await d.getByRole('button',{name:'Davet kodu oluştur'}).click();
  await d.getByText('Davet kodu hazır').waitFor();ilk=await d.locator('.sutcu-kod').innerText();kontrol(KOD.test(ilk),ilk);
  const h=decodeURIComponent(await d.getByRole('link',{name:'WhatsApp ile gönder'}).getAttribute('href'));kontrol(h.startsWith('https://wa.me/905351112233?')&&h.includes(ilk)&&h.includes('/davet')&&h.includes('3 gün'),h);
  await p.waitForTimeout(300);await tasma(p);if(S)await p.screenshot({path:S+'/sutcu-2.png'});await d.getByRole('button',{name:'Tamam'}).click();await p.waitForTimeout(400);
  kontrol(!(await p.locator('body').innerText()).includes(ilk),'kod ekranda');await p.getByText('Hesabını henüz açmadı • 3 gün geçerli').waitFor();await tasma(p);if(S)await p.screenshot({path:S+'/sutcu-3.png'})});
await t('Deneme: yönetici görevi seçilince kod seçeneği kalkar; "Ben açayım" eski formu açar',async()=>{await p.getByRole('button',{name:'Çalışan ekle'}).click();
  await d.getByRole('button',{name:'Yönetici',exact:true}).click();kontrol(!(await d.getByRole('button',{name:'Davet koduyla'}).count()),'yöneticiye kod');await d.getByRole('button',{name:'Hesabı aç'}).waitFor();
  await d.getByRole('button',{name:'Süt toplayıcı'}).click();await d.getByRole('button',{name:'Ben açayım'}).click();await d.getByLabel('Geçici şifre').waitFor();await p.keyboard.press('Escape');await p.waitForTimeout(400)});
await t('Deneme: yeni kod eskisinin yerine geçer; iptal onay ister ve listeden siler',async()=>{await p.getByRole('button',{name:'Kemal Aydın: yeni kod'}).click();const y=await d.locator('.sutcu-kod').innerText();kontrol(KOD.test(y)&&y!==ilk,y);
  await d.getByRole('button',{name:'Tamam'}).click();await p.waitForTimeout(400);kontrol(await p.locator('.sutcu-davetler li').count()===1,'çoğaldı');
  await p.getByRole('button',{name:'Kemal Aydın: daveti iptal et'}).click();await p.getByRole('button',{name:'Evet, iptal et'}).click();await p.getByText('Kemal Aydın için verilen kod iptal edildi').waitFor();kontrol(!(await p.locator('.sutcu-davetler').count()),'duruyor')});
if(er.length){fail++;console.log('✗ sayfa hatası',er.join('|'))}await p.close()}

const kisi=(e)=>({id:'00000000-0000-4000-8000-0000000000e1',email:e,aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}});
const oturum=(e)=>({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:kisi(e)});
const sayfa=async({girisli=false,ek=true,bilgi=null,davetler=[]}={})=>{const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(10000);
  const k={er:[],rpc:[],giris:[],kopuk:false,d:davetler};p.on('pageerror',e=>k.er.push(e.message));
  if(girisli)await p.addInitScript((o)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify(o))},oturum('mudur@koop.test'));
  await p.addInitScript(()=>{localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')});
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async r=>{const u=new URL(r.request().url()),a=u.pathname;const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    if(a==='/auth/v1/token'){const g=r.request().postDataJSON();k.giris.push(g);k.koop={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'personel',calisan_id:'c5',calisan_ad:'Kemal Aydın',ana:false};return js(oturum(g.email))}
    if(a==='/auth/v1/user')return js(kisi('kemal.aydin@personel.agrovia.invalid'));if(a.startsWith('/auth/v1/'))return js({});
    if(!a.startsWith('/rest/v1/rpc/'))return js(tek?null:[]);
    const f=a.slice(13),g=r.request().postDataJSON()||{};k.rpc.push([f,g]);
    if(f==='kooperatif_bilgisi')return js(k.koop??bilgi);if(f==='kullanici_eposta')return js(g.p_sifre==='sifrem123'?g.p_kullanici+'@personel.agrovia.invalid':null);
    if(f==='koop_calisanlar')return js([{id:'c0',ad:'Ayşe Yönetici',rol:'yonetici',aktif:true,ana:true,eposta:'mudur@koop.test',ben:true}]);if(f==='koop_sut_toplama')return js('gunluk');
    if(/sutcu_davet/.test(f)){if(!ek)return js({code:'PGRST202',message:`Could not find the function public.${f}`},404);
      if(f==='koop_sutcu_davetleri')return js(k.d);if(f==='koop_sutcu_davet_ver'){k.d=[{id:'d1',ad:g.p_ad,telefon:g.p_telefon,bitis:new Date(Date.now()+3*864e5-6e4).toISOString(),gecerli:true}];return js({id:'d1',ad:g.p_ad,kod:'K7M4-PXRT',bitis:k.d[0].bitis})}
      if(f==='koop_sutcu_davet_iptal'){k.d=[];return js(null)}
      if(f==='sutcu_davet_bak')return js(g.p_kod==='K7M4-PXRT'?{kooperatif:'Test Kooperatifi',ad:'Kemal Aydın'}:{hata:'Bu kod geçerli değil. Yeni kod isteyin.'});
      if(k.kopuk)return r.abort();return js(g.p_kullanici==='alinmis'?{hata:'Bu kullanıcı adı alınmış. Başka bir ad deneyin.'}:{tamam:true,kullanici:g.p_kullanici})}
    return js(null)});
  return {p,k}};
const YON={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici',calisan_id:'c0',calisan_ad:'Ayşe Yönetici',ana:true};
const kapat=async({p,k},ad)=>{if(k.er.length){fail++;console.log('✗ sayfa hatası',ad,k.er.join('|'))}await p.close()};
const cagri=(k,f)=>k.rpc.filter(x=>x[0]===f).map(x=>x[1]);
const kodYaz=async(p,kod)=>{await p.goto('http://localhost:5299/davet');await p.getByLabel('Davet kodu').fill(kod);await p.getByRole('button',{name:'Devam et'}).click()};

let s=await sayfa({girisli:true,bilgi:YON});
await t('Sunucu: yönetici kod ister; istek kooperatif, ad ve telefon taşır; bekleyenlerde görünür, iptal edilir',async()=>{const p=s.p,d=p.locator('.sheet.show');await p.goto('http://localhost:5299/kooperatif/calisanlar');
  await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:2000}).catch(()=>{});await p.getByRole('button',{name:'Çalışan ekle'}).click();await d.getByLabel('Adı soyadı').fill('Kemal  Aydın');await d.getByRole('button',{name:'Davet kodu oluştur'}).click();
  await d.getByText('K7M4-PXRT').waitFor();const g=cagri(s.k,'koop_sutcu_davet_ver')[0];kontrol(JSON.stringify(g)===JSON.stringify({p_koop:'k1',p_ad:'Kemal Aydın',p_telefon:null,p_id:null}),JSON.stringify(g));
  await d.getByRole('button',{name:'Tamam'}).click();await p.waitForTimeout(300);await p.getByRole('button',{name:'Kemal Aydın: daveti iptal et'}).click();await p.getByRole('button',{name:'Evet, iptal et'}).click();
  await p.getByText('verilen kod iptal edildi').waitFor();kontrol(cagri(s.k,'koop_sutcu_davet_iptal')[0].p_id==='d1','iptal isteği')});
await kapat(s,'yönetici');

s=await sayfa({girisli:true,bilgi:YON,ek:false});
await t('Sunucu: 80. dosya yokken Çalışan ekle eskisi gibi; kod seçeneği hiç görünmez',async()=>{const p=s.p,d=p.locator('.sheet.show');await p.goto('http://localhost:5299/kooperatif/calisanlar');
  await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:2000}).catch(()=>{});await p.getByRole('button',{name:'Çalışan ekle'}).click();await d.getByLabel('Geçici şifre').waitFor();await d.getByRole('button',{name:'Hesabı aç'}).waitFor();
  kontrol(!(await d.getByText('Davet koduyla').count()),'kod seçeneği')});
await kapat(s,'eski');

s=await sayfa();
await t('Sütçü: yanlış kodda neden yazar; doğru kodda adı ve kooperatifi gelir; şifre denetimleri; alınmış ad; hesap açılıp panele girer',async()=>{const p=s.p;
  await kodYaz(p,'abc');await p.getByText('Kod 6 ya da 8 karakterdir').waitFor();await kodYaz(p,'AAAA3333');await p.getByText('Bu kod geçerli değil').waitFor();
  if(S)await p.screenshot({path:S+'/sutcu-4.png'});await p.getByLabel('Davet kodu').fill('k7m4 pxrt');await p.getByRole('button',{name:'Devam et'}).click();
  await p.getByRole('heading',{name:'Sütçü hesabınızı açın'}).waitFor();await p.getByText('Test Kooperatifi').waitFor();kontrol(await p.getByLabel('Kullanıcı adı').inputValue()==='kemal.aydin','ad önerisi');
  kontrol(!(await p.evaluate(()=>JSON.stringify({...localStorage,...sessionStorage}))).includes('PXRT'),'kod cihaza yazıldı');kontrol(!p.url().includes('PXRT'),'kod adreste');
  const ac=()=>p.getByRole('button',{name:'Hesabımı aç'}).click(),s1=p.getByLabel('Şifreniz',{exact:true}),s2=p.getByLabel('Şifreniz (tekrar)');
  await s1.fill('kisa');await ac();await p.getByText('En az 8 karakter olmalı').waitFor();await s1.fill('sifrem123');await s2.fill('sifrem124');await ac();await p.getByText('İki şifre aynı değil.').waitFor();
  await s2.fill('sifrem123');kontrol(!cagri(s.k,'sutcu_davet_kullan').length,'erken istek');await p.getByLabel('Kullanıcı adı').fill('alinmis');await ac();await p.getByText('Bu kullanıcı adı alınmış').waitFor();
  await tasma(p);if(S)await p.screenshot({path:S+'/sutcu-5.png',fullPage:true});await p.getByLabel('Kullanıcı adı').fill('kemal.aydin');await ac();
  await p.getByRole('heading',{name:'Merhaba Kemal'}).waitFor();kontrol(JSON.stringify(cagri(s.k,'sutcu_davet_kullan')[1])===JSON.stringify({p_kod:'K7M4-PXRT',p_kullanici:'kemal.aydin',p_sifre:'sifrem123'}),'istek');
  kontrol(s.k.giris.length===1&&s.k.giris[0].email==='kemal.aydin@personel.agrovia.invalid','giriş');if(S)await p.screenshot({path:S+'/sutcu-6.png'})});
await kapat(s,'sütçü');

s=await sayfa();
await t('Sütçü: cevap kaybolursa "açılmış olabilir" denir ve giriş ekranına yollanır',async()=>{const p=s.p;await kodYaz(p,'K7M4PXRT');await p.getByLabel('Şifreniz',{exact:true}).fill('sifrem123');await p.getByLabel('Şifreniz (tekrar)').fill('sifrem123');
  s.k.kopuk=true;await p.getByRole('button',{name:'Hesabımı aç'}).click();await p.getByText('hesabınız açılmış olabilir').waitFor();await p.getByRole('link',{name:'Giriş ekranına git'}).click();await p.waitForURL(/\/giris\?calisan=kooperatif/)});
await kapat(s,'kopuk');

s=await sayfa({ek:false});
await t('Sütçü: 80. dosya yokken anlaşılır açıklama',async()=>{await kodYaz(s.p,'K7M4PXRT');await s.p.getByText('Sütçü kodu henüz kullanıma açılmadı').waitFor()});
await t('Üretici kodu değişmedi: 6 karakter bağlanma ekranına gider, sütçü işlevi çağrılmaz',async()=>{await kodYaz(s.p,'k7m4px');await s.p.getByRole('heading',{name:'Kooperatife bağlanma'}).waitFor();await s.p.getByRole('link',{name:'Yeni hesap aç'}).waitFor();
  kontrol(cagri(s.k,'sutcu_davet_bak').length<=1&&!cagri(s.k,'sutcu_davet_kullan').length,'sütçü işlevi')});
await kapat(s,'eski sütçü');

s=await sayfa({girisli:true,bilgi:YON});
await t('Başka hesap açıkken: önce çıkış istenir, çıkınca aynı kodla sürer',async()=>{const p=s.p;await kodYaz(p,'K7M4PXRT');await p.getByRole('heading',{name:'Bu kod sütçü hesabı açar'}).waitFor();kontrol(!cagri(s.k,'sutcu_davet_bak').length,'kod girişliyken soruldu');
  await p.getByRole('button',{name:'Bu hesaptan çık'}).click();await p.getByRole('button',{name:'Devam et'}).click();await p.getByRole('heading',{name:'Sütçü hesabınızı açın'}).waitFor()});
await kapat(s,'çıkış');
console.log(`${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
