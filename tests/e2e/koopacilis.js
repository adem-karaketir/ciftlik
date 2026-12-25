// Kooperatifin Excel ile açılışı (Sürüm 4.11).
//  A) Deneme modu (vite :5199): şablon indirilir (3 sayfa, üyeler hazır yazılı); hatalı dosyada kırmızı hatalar ve yükleme yok;
//     adaş uyarısı onaylanmadan yüklenmez; yeni üyeler ve depo sayımı yazılır; aynı dosya ikinci kez yeni bir şey yazmaz;
//     hesabı önceden başlamış kooperatife devreden bakiye yüklenmez (hiçbir şey değişmez).
//  B) Sahte Supabase (vite :5299, VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte):
//     47. dosya yokken dosya adını söyler; bakiye ve ayın sütü doğru bilgiyle koop_acilis_yukle'ye gider; ayın sütü aylık hesaba
//     ve üye kartına eklenir, yönetici düzeltebilir.
// Kullanım: node tests/e2e/koopacilis.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
const koopGit=async(n,ad)=>{const l=n.getByRole('link',{name:ad});if(!(await l.isVisible()))await n.getByRole('button',{name:'Diğer'}).click();await l.click()};
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const iso=(d)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const N=new Date();const bugun=iso(N);const ayBas=iso(new Date(N.getFullYear(),N.getMonth(),1));const dun=iso(new Date(N.getFullYear(),N.getMonth(),N.getDate()-1));
const ayBirMi=N.getDate()===1;
/** Sayfaları tarayıcıda uygulamanın kendi .xlsx yazıcısıyla dosyaya çevirir */
const xlsx=async(p,sayfalar)=>Buffer.from(await p.evaluate(async(L)=>Array.from((await import('/src/lib/xlsx.ts')).xlsxKitap(L)),sayfalar));
const UB=['Üye no','Ad soyad','Telefon','Köy','Borcu (TL)','Alacağı (TL)','Bu ayın sütü (L)'];
const yukle=async(p,ad,sayfalar)=>{await p.locator('.koop-acilis input[type=file]').setInputFiles({name:ad,mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:await xlsx(p,sayfalar)});
  await p.locator('.koop-acilis-dosya',{hasText:ad}).waitFor()};
const ac=async(p)=>{await p.getByRole('button',{name:'Üye ve bakiye yükle'}).click();await p.locator('.sheet.show .koop-acilis').waitFor()};
const kapat=async(p)=>{await p.locator('.sheet.show').getByRole('button',{name:'Kapat'}).click();await p.locator('.sheet.show').waitFor({state:'detached'}).catch(()=>{});await p.waitForTimeout(300)};

// ---------- A) Deneme ----------
{const c=await b.newContext({viewport:{width:1280,height:900},acceptDownloads:true});const er=[];
await c.addInitScript(()=>{try{if(!sessionStorage.getItem('t_bas')){sessionStorage.setItem('t_bas','1');localStorage.clear();
  localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}}catch{}});
const p=await c.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
const sekme=p.getByRole('navigation',{name:'Kooperatif bölümleri'});
await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.getByRole('heading',{name:'Özet'}).waitFor();
await sekme.getByRole('link',{name:'Üyeler'}).click();await p.getByRole('heading',{name:'Üyeler'}).waitFor();

await t('Finans\'taki bağlantı yükleme penceresini doğrudan açar; kapatınca adres temizlenir',async()=>{await koopGit(sekme,'Finans');await p.getByRole('link',{name:/Eski borç ve alacakları/}).click();await p.locator('.sheet.show .koop-acilis').waitFor();await p.keyboard.press('Escape');await p.locator('.koop-acilis').waitFor({state:'detached'});if(p.url().includes('yukle'))throw new Error(p.url())});
await t('Deneme: şablon indirilir – 3 sayfa, sistemdeki üyeler hazır yazılı, yem listesi',async()=>{await ac(p);
  const [d]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:/Şablonu indir/}).click()]);
  if(d.suggestedFilename()!=='kooperatif-acilis-sablonu.xlsx')throw new Error(d.suggestedFilename());
  const bayt=[...require('fs').readFileSync(await d.path())];
  const s=await p.evaluate(async(B)=>(await import('/src/lib/xlsxOku.ts')).tabloOku(new Uint8Array(B),'a.xlsx'),bayt);
  if(s.map(x=>x.ad).join('|')!=='Nasıl doldurulur|Üyeler|Depodaki yem')throw new Error(s.map(x=>x.ad).join('|'));
  const u=s[1].satirlar;if(u[0].slice(0,7).join('|')!==UB.join('|'))throw new Error('başlık '+u[0].join('|'));
  if(String(u[1][0])!=='101'||u[1][1]!=='Ahmet Yılmaz'||u.length!==15)throw new Error('üyeler '+JSON.stringify(u[1])+' '+u.length);
  if(!s[2].satirlar.some(r=>r[0]==='Besi yemi'))throw new Error('yem');
  if(!/devreden hesab/.test(s[0].satirlar.map(r=>r[0]).join(' ')))throw new Error('açıklama')});

await t('Deneme: hatalı dosya – her hata satır numarasıyla, yükle düğmesi yok',async()=>{
  await yukle(p,'hatali.xlsx',[{ad:'Üyeler',basliklar:UB,satirlar:[['101','Veli Can'],['150','Ali Bir',null,null,'abc'],['151','Ali İki',null,null,100,50],
    ['152','Ali Üç',null,null,'-50'],['152','Ali Dört'],[null,'Numarasız'],['153','Süt Eksi',null,null,null,null,-5]]}]);
  const h=p.locator('.koop-acilis-grup.hata');await h.waitFor();
  for(const x of ['Üye no sistemde başka isimle kayıtlı','Tutar okunamadı','Hem borç hem alacak yazılmış','Tutara eksi işareti konmuş','Aynı üye no birden çok kişide','Üye no boş olan satırlar'])
    await h.getByText(x,{exact:true}).waitFor();
  if(!ayBirMi)await h.getByText('Süt miktarı eksi',{exact:true}).waitFor();
  await h.getByText(/Satır 2.*101/).first().waitFor();await h.getByText(/Ahmet Yılmaz/).first().waitFor();
  if(await p.locator('.sheet.show').getByRole('button',{name:/yükle$|onaylayın|bilgi yok/}).count())throw new Error('yükle düğmesi görünüyor');if(S)await p.locator('.sheet.show').screenshot({path:S+'/koopacilis-hata.png'})});

await t('Deneme: adaş uyarısı onaylanmadan yüklenmez; yeni üyeler ve depo sayımı yazılır',async()=>{
  await yukle(p,'acilis.xlsx',[{ad:'Üyeler',basliklar:UB,satirlar:[['101','AHMET YILMAZ'],['201','Ahmet Yılmaz',null,'Akçaşehir'],['202','Yeni Üye',5321234567,'Yenice']]},
    {ad:'Depodaki yem',basliklar:['Yem','Birim','Depodaki miktar'],satirlar:[['Besi yemi','torba',25],['Arpa ezmesi','kg',null]]}]);
  await p.getByText(/3 üye\s*okundu: 2 yeni, 1 kayıtlı/).waitFor();await p.getByText('Depo sayımı: 1 yem').waitFor();
  const u=p.locator('.koop-acilis-grup.uyari');await u.getByText('Aynı isimde birden çok üye (adaşlar)').waitFor();await u.getByText(/101 \(Yeşilova\), 201 \(Akçaşehir\)/).waitFor();
  const d=p.getByRole('button',{name:'Önce 1 uyarıyı onaylayın'});if(!(await d.isDisabled()))throw new Error('onaysız açık');
  if(S)await p.locator('.sheet.show').screenshot({path:S+'/koopacilis-uyari.png'});
  await u.getByLabel('Kontrol ettim, doğru').check();await p.getByRole('button',{name:'Kontrol ettim, yükle'}).click();
  await p.getByText(/Yüklendi: 2 yeni üye, 1 yem sayımı/).waitFor();
  await p.locator('.koop-uyeler button',{hasText:'Yeni Üye'}).getByText('0532 123 45 67').waitFor();await p.locator('.koop-uyeler button',{hasText:'201'}).getByText('Akçaşehir').waitFor();
  await koopGit(sekme,'Depo');const s=p.locator('.depo-liste li',{hasText:'Besi yemi'});await s.waitFor();
  if(!/^25\b/.test((await s.locator('.stok b').innerText()).trim()))throw new Error('stok '+await s.locator('.stok b').innerText());
  await sekme.getByRole('link',{name:'Üyeler'}).click();await p.getByRole('heading',{name:'Üyeler'}).waitFor()});

await t('Deneme: aynı üyeler ikinci kez yüklenince çoğalmaz',async()=>{const n=await p.locator('.koop-uyeler button').count();await ac(p);
  await yukle(p,'tekrar.xlsx',[{ad:'Üyeler',basliklar:UB,satirlar:[['201','Ahmet Yılmaz',null,'Akçaşehir'],['202','Yeni Üye',5321234567,'Yenice']]}]);
  await p.getByText(/2 üye\s*okundu: 0 yeni, 2 kayıtlı/).waitFor();await p.getByRole('button',{name:'Yazılacak yeni bilgi yok'}).waitFor();
  await kapat(p);if(await p.locator('.koop-uyeler button').count()!==n)throw new Error('sayı değişti')});

await t('Deneme: hesabı önceden başlamış kooperatife devreden bakiye yüklenmez, hiçbir şey değişmez',async()=>{const n=await p.locator('.koop-uyeler button').count();await ac(p);
  await yukle(p,'bakiye.xlsx',[{ad:'Üyeler',basliklar:UB,satirlar:[['301','Yeni Biri',null,null,1500]]}]);
  await p.getByText(/Devreden hesap: 1 üye borçlu \(₺1\.500,00\)/).waitFor();
  const u=p.locator('.koop-acilis-grup.uyari');await u.getByText('Uygulamada geçmiş aylara ait süt kaydı var').waitFor();await u.getByLabel('Kontrol ettim, doğru').check();
  await p.getByRole('button',{name:'Kontrol ettim, yükle'}).click();
  await p.locator('.sheet.show').getByText(/Kooperatifin hesabı .* tarihinde başlamış/).waitFor();
  await kapat(p);if(await p.locator('.koop-uyeler button',{hasText:'Yeni Biri'}).count()||await p.locator('.koop-uyeler button').count()!==n)throw new Error('üye eklendi')});

await t('Deneme: eski "listeyi yapıştır" yolu da açılır',async()=>{await ac(p);await p.getByRole('button',{name:'Listeyi kopyalayıp yapıştırın'}).click();await p.locator('#k_toplu').waitFor();await kapat(p)});
if(er.length){fail++;console.log('✗ sayfa hatası',er.join(' | '))}
await c.close()}

// ---------- B) Sahte Supabase ----------
const U={id:'00000000-0000-4000-8000-0000000000e2',email:'mudur@koop.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const UYELER=[{id:'u1',uye_no:'101',ad:'Ahmet Yılmaz',telefon:null,koy:'Yeşilova',aktif:true,farm_id:null,davet_kodu:'AAA-111',toplayici_id:null},
  {id:'u2',uye_no:'102',ad:'Mehmet Kaya',telefon:null,koy:'Yeşilova',aktif:true,farm_id:null,davet_kodu:'AAA-112',toplayici_id:null}];
const YON={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici',calisan_id:'c0',calisan_ad:'Ayşe Yönetici',ana:true};
const sayfa=async({ek=true}={})=>{const p=await b.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const kayit={rpc:{},devir:[]};
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const m=r.request().method();const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/rpc/kooperatif_bilgisi')return js(YON);
    if(u.pathname==='/rest/v1/kooperatif_uyeleri')return js(tek?UYELER[0]:UYELER);
    if(u.pathname==='/rest/v1/kooperatif_sut'){if(m!=='GET')return js([],201);return js([{uye_id:'u1',tarih:bugun,kg:42}])}
    if(u.pathname==='/rest/v1/kooperatif_fiyatlari')return js([{ay:ayBas,fiyat:20}]);
    if(u.pathname==='/rest/v1/kooperatif_sut_devir'){if(!ek)return js({code:'PGRST205',message:"Could not find the table 'public.kooperatif_sut_devir' in the schema cache"},404);return js(kayit.devir)}
    if(u.pathname==='/rest/v1/rpc/koop_calisanlar')return js([]);
    if(u.pathname.startsWith('/rest/v1/rpc/')){const fn=u.pathname.slice(13);let g=null;try{g=r.request().postDataJSON()}catch{}(kayit.rpc[fn]=kayit.rpc[fn]||[]).push(g);
      if(fn==='koop_sut_toplama')return js('gunluk');
      if(fn==='koop_depo_ozet')return js([]);
      if(fn==='koop_finans')return js({baslangic:ayBas,baslangic_ayarli:false,cari:[],sut:[]});
      if(fn==='koop_uye_tanklari')return js([]);
      if(fn==='koop_acilis_yukle'){if(!ek)return js({code:'PGRST202',message:'Could not find the function public.koop_acilis_yukle(p_koop, p_veri) in the schema cache'},404);
        kayit.devir=[{uye_id:'u2',ay:ayBas,bitis:dun,kg:1300}];return js({yeni_uye:1,guncellenen:0,bakiye:3,bakiye_atlanan:0,sut:1,sut_atlanan:0,yem:0,baslangic:ayBas})}
      if(fn==='koop_sut_devir_degistir'){kayit.devir=[{uye_id:'u2',ay:ayBas,bitis:dun,kg:g.p_kg}];return js(null)}
      return js(null)}
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')},U);
  return {p,er,kayit}};
const git=async(p,yol)=>{await p.goto('http://localhost:5299'+yol);await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:2500}).catch(()=>{})};
const bitir=async(s)=>{if(s.er.length){fail++;console.log('✗ sayfa hatası',s.er.join(' | '))}await s.p.close()};
const DOSYA=[{ad:'Üyeler',basliklar:UB,satirlar:[['101','Ahmet Yılmaz',null,null,2500],['102','Mehmet Kaya',null,null,null,800,ayBirMi?null:1300],['104','Yeni Kişi',null,null,'1.250,50']]}];

let s=await sayfa({ek:false});
await t('Sahte sunucu: 47. dosya yokken dosya adı söylenir, yükleme kapalı; şablon yine indirilebilir',async()=>{const p=s.p;await git(p,'/kooperatif/uyeler');
  await p.getByRole('heading',{name:'Üyeler'}).waitFor();await ac(p);await p.locator('.sheet.show').getByText(/20270115000001_kooperatif_acilis\.sql/).waitFor();
  await p.getByRole('button',{name:/Şablonu indir/}).waitFor();await yukle(p,'a.xlsx',DOSYA);
  if(!(await p.getByRole('button',{name:'Kontrol ettim, yükle'}).isDisabled()))throw new Error('yükle açık');if(s.kayit.rpc.koop_acilis_yukle)throw new Error('istek gitti')});
await bitir(s);

s=await sayfa();
await t('Sahte sunucu: bakiye ve ayın sütü doğru bilgiyle tek istekte gider',async()=>{const p=s.p;await git(p,'/kooperatif/uyeler');await p.getByRole('heading',{name:'Üyeler'}).waitFor();
  await ac(p);await yukle(p,'acilis.xlsx',DOSYA);
  await p.getByText(/3 üye\s*okundu: 1 yeni, 2 kayıtlı/).waitFor();await p.getByText(/2 üye borçlu \(₺3\.750,50\)/).waitFor();await p.getByText(/1 üye alacaklı \(₺800,00\)/).waitFor();
  if(!ayBirMi)await p.getByText(/Ayın sütü \(1–.*\): 1 üye, toplam 1\.300(,0)? L/).waitFor();
  if(S)await p.locator('.sheet.show').screenshot({path:S+'/koopacilis-ozet.png'});
  const l=await p.locator('.koop-onizle tbody').innerText();if(!/borçlu/.test(l)||!/alacaklı/.test(l)||!/yeni/.test(l))throw new Error('onay listesi: '+l);if(S)await p.locator('.sheet.show').screenshot({path:S+'/koopacilis-liste.png'});
  await p.getByRole('button',{name:'Kontrol ettim, yükle'}).click();await p.getByText(/Yüklendi: 1 yeni üye, 3 devreden bakiye/).waitFor();
  const g=s.kayit.rpc.koop_acilis_yukle[0];
  const bek={p_koop:'k1',p_veri:{sut_bitis:ayBirMi?null:dun,guncelle:false,uyeler:[{no:'101',ad:'Ahmet Yılmaz',telefon:null,koy:null,bakiye:-2500,sut_kg:null},
    {no:'102',ad:'Mehmet Kaya',telefon:null,koy:null,bakiye:800,sut_kg:ayBirMi?null:1300},{no:'104',ad:'Yeni Kişi',telefon:null,koy:null,bakiye:-1250.5,sut_kg:null}],yem:[]}};
  if(JSON.stringify(g)!==JSON.stringify(bek))throw new Error(JSON.stringify(g))});

if(!ayBirMi)await t('Sahte sunucu: ayın sütü aylık hesaba ve üye kartına eklenir; yönetici düzeltir',async()=>{const p=s.p;
  await git(p,'/kooperatif/hesap?ay='+ayBas.slice(0,7));await p.getByRole('heading',{name:'Aylık hesap'}).waitFor();
  const r=p.locator('.koop-hesap tbody tr',{hasText:'Mehmet Kaya'});await r.locator('.koop-devir-isaret').waitFor();
  if(!/1\.300/.test(await r.innerText())||!/₺26\.000/.test(await r.innerText()))throw new Error(await r.innerText());
  await p.getByText(/açılışında girilen ayın önceki günlerinin sütü dahildir \(1\.300(,0)? L\)/).waitFor();
  if(!/1\.342/.test(await p.locator('.koop-hesap tfoot').innerText()))throw new Error('toplam '+await p.locator('.koop-hesap tfoot').innerText());
  await git(p,'/kooperatif/uyeler');await p.locator('.koop-uyeler button',{hasText:'Mehmet Kaya'}).getByText(/1\.300(,0)? L/).waitFor();
  await p.locator('.koop-uyeler button',{hasText:'Mehmet Kaya'}).click();const d=p.locator('.sheet.show');await d.getByText(/1–.*: 1\.300(,0)? L/).waitFor();
  if(S)await d.screenshot({path:S+'/koopacilis-uye.png'});
  await d.getByRole('button',{name:'Düzelt'}).click();await d.getByLabel('Açılış sütü (L)').fill('1250,5');await d.getByRole('button',{name:'Kaydet'}).click();
  await p.getByText('Açılış sütü düzeltildi').waitFor();const g=s.kayit.rpc.koop_sut_devir_degistir[0];
  if(JSON.stringify(g)!==JSON.stringify({p_koop:'k1',p_uye:'u2',p_ay:ayBas,p_kg:1250.5}))throw new Error(JSON.stringify(g));
  await d.getByText(/1\.250,5 L/).first().waitFor()});
await bitir(s);

await b.close();console.log(`\n${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})();
