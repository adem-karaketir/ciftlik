// Sürüm 5.2 ve 5.3 – aynı ÖDEME gerçek iki tarayıcı sekmesinden aynı anda gönderilir; defterdeki satır sayısı ve işaretli tutar denetlenir.
//  Dört durum: tarayıcı kilidi (Web Locks) var/yok × 82. veritabanı dosyası var/yok. Kilit de dosya da yoksa hiçbir şey gönderilmez, sorulur.
//  İki sekme ayrı pencere süreçlerinde çalışır, depo gerçek tarayıcı deposudur; sunucu taklittir (75, 78 ve 82. dosyanın kuralı).
//  Gerçek PostgreSQL ile: bash tests/e2e/yardimci/ikisekme_pg.sh (PG_GERCEK=1; para çağrıları taklide değil veritabanı işlevlerine gider).
//  5.3: ekrandan Vazgeç / Evet; bekleyen süt kaydı iki gerçek sekmede (depo ortak ve gerçekten dolu, sessionStorage her sekmenin kendisinin).
// Ayrı Vite gerekir: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299
// Kullanım: node tests/e2e/ikisekme.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2],N=Number(process.env.DENEME||12),PG=!!process.env.PG_GERCEK;
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const U={id:'00000000-0000-4000-8000-0000000000e2',email:'mudur@koop.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const YON={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici',calisan_id:'c0',calisan_ad:'Ayşe Yönetici',ana:true};
const KOOP=(i)=>'c5000000-0000-4000-8000-'+String(i).padStart(12,'0'),UYE=(k)=>k.replace('c5','c6');let sayac=0;
/** Taklit sunucu: her kooperatifin defteri, yazılan ve kapatılan işlem numaraları. d82: 82. dosya çalıştırılmış mı */
const sunucu=(d82)=>{const K={};const al=(k)=>K[k]=K[k]||{defter:[],islem:{},halef:{},giden:[]};
  const rpc=(fn,g)=>{const k=al(g.p_koop),i=g.p_islem;
    if(fn==='koop_islem_sonuc'){if(k.islem[i])return [{islem:i,durum:'yazildi',sonuc:k.islem[i]}];k.halef[i]=k.halef[i]||crypto.randomUUID();return [{islem:i,durum:'kapatildi',halef:k.halef[i]}]}
    if(fn==='koop_cari_ekle_tekil'){if(!d82)return [{code:'PGRST202',message:'Could not find the function public.koop_cari_ekle_tekil(p_koop) in the schema cache'},404];
      const o=JSON.stringify([g.p_tur,g.p_tarih,g.p_aciklama,g.p_satirlar]),b=k.islem[i]?null:k.giden.findLast((x)=>x.o===o&&x.i!==i&&!g.p_bilinen.includes(x.i));
      if(b)return [{durum:'benzer',islem:b.i,zaman:new Date(b.z).toISOString()}];const r=rpc('koop_cari_ekle_tek',g);if(r[1])return r;k.giden.push({i,o,z:Date.now()});return [{durum:'yazildi',sonuc:r[0]}]}
    if(k.halef[i])return [{code:'22023',message:'Bu işlem numarası başka bir kayıt için kullanılmış.'},400];
    if(!k.islem[i]){k.islem[i]=g.p_satirlar.length;k.defter.push(...g.p_satirlar.map((x)=>g.p_tur==='odeme'?-x.tutar:x.tutar))}return [k.islem[i]]};
  return {rpc:async(fn,g)=>PG&&(d82||fn!=='koop_cari_ekle_tekil')?pgCagir(fn,g):rpc(fn,g),defter:async(k)=>PG?JSON.parse(await psql(`select coalesce(json_agg(tutar),'[]') from public.kooperatif_cari where kooperatif_id='${k}'`)):al(k).defter}};
/** Gerçek PostgreSQL: her çağrı kendi bağlantısında, yönetici kimliğiyle, uygulamanın gönderdiği değerlerle çalışır */
const psql=(q)=>new Promise((c,h)=>{const s=require('child_process').spawn('psql',['-X','-q','-At','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose']);let o='',e='';s.stdout.on('data',(x)=>o+=x);s.stderr.on('data',(x)=>e+=x);s.on('close',(k)=>k?h(new Error(e)):c(o.trim()));s.stdin.end(q)});
const pgCagir=async(fn,g)=>{const T={p_koop:'uuid',p_tur:'text',p_tarih:'date',p_aciklama:'text',p_satirlar:'jsonb',p_islem:'uuid',p_bilinen:'uuid[]'};
  const deger=(k,x)=>x==null?'null':k==='p_bilinen'?`'{${x.join(',')}}'`:`$q$${typeof x==='object'?JSON.stringify(x):x}$q$`;
  try{const o=await psql(`begin;select set_config('request.jwt.claims','{"sub":"${U.id}","role":"authenticated","email":"${U.email}"}',true),set_config('request.jwt.claim.sub','${U.id}',true) \\gset\nset local role authenticated;\nselect to_jsonb(public.${fn}(${Object.entries(g).map(([k,x])=>`${k}=>${deger(k,x)}::${T[k]}`).join(',')}));commit;`);return [JSON.parse(o)]}
  catch(e){const m=/ERROR:\s+(\w{5}): (.*)/.exec(e.message);if(m?.[1]!=='22023'||!/işlem numarası/.test(m[2]))console.log('PG',fn,e.message.slice(0,300));return [{code:m?.[1]??'XX000',message:m?.[2]??e.message},400]}};
if(PG)await psql(`insert into auth.users(id,email,email_confirmed_at) values('${U.id}','${U.email}',now()) on conflict do nothing;insert into public.kooperatifler(id,ad) select ('c5000000-0000-4000-8000-'||lpad(g::text,12,'0'))::uuid,'Deneme Koop '||g from generate_series(0,${N*4+9}) g;insert into public.kooperatif_yetkilileri(kooperatif_id,eposta,rol) select id,'${U.email}','yonetici' from public.kooperatifler where ad like 'Deneme Koop %';insert into public.kooperatif_uyeleri(id,kooperatif_id,uye_no,ad) select replace(id::text,'c5000000','c6000000')::uuid,id,'101','Ahmet Yılmaz' from public.kooperatifler where ad like 'Deneme Koop %';`);
/** eksik: tarayıcıda bulunmayan özellikler */
const kur=async(eksik,d82=true,koop=KOOP(0))=>{const c=await b.newContext({viewport:{width:1280,height:900}}),d=sunucu(d82),er=[];
  await c.route('https://api.open-meteo.com/**',(r)=>r.fulfill({status:503}));
  await c.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url()),tek=(r.request().headers()['accept']||'').includes('pgrst.object');const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)}).catch(()=>{});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);const fn=u.pathname.split('/rpc/')[1];
    if(fn==='kooperatif_bilgisi')return js({...YON,id:koop});if(fn==='koop_sut_toplama')return js('gunluk');if(fn==='koop_calisanlar')return js([]);
    if(fn==='koop_finans')return js({baslangic:'2026-01-01',baslangic_ayarli:true,cari:[{uye_id:UYE(koop),tur:'yem',toplam:-780,adet:1,son:'2026-01-02'},{uye_id:UYE(koop),tur:'acilis',toplam:50000,adet:1,son:'2026-01-01'}],sut:[]});
    if(/^koop_(cari_ekle_tek|cari_ekle_tekil|islem_sonuc)$/.test(fn||''))return js(...await d.rpc(fn,r.request().postDataJSON()));
    if(fn)return js(null);if(u.pathname==='/rest/v1/kooperatif_uyeleri')return js([{id:UYE(koop),uye_no:'101',ad:'Ahmet Yılmaz',telefon:null,koy:'Yeşilova',aktif:true,farm_id:'f1',davet_kodu:'AAA-111',toplayici_id:'c1'}]);
    return js(tek?null:[])});
  await c.addInitScript(({U,eksik})=>{if(eksik.includes('locks'))Object.defineProperty(Navigator.prototype,'locks',{get:()=>undefined,configurable:true});
    localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')},{U,eksik});
  const ac=async(yol)=>{const p=await c.newPage();p.setDefaultTimeout(12000);p.on('pageerror',(e)=>er.push(e.message));await p.goto('http://localhost:5299'+yol);return p};
  return {c,d,ac,er}};
/** Uygulamanın kendi kaydetme işlevi; iki sekmede aynı hedef milisaniyede başlar */
const ode=(p,koop,an)=>p.evaluate(async({koop,an,uyeId})=>{const {supabaseParaKaynak}=await import('/src/data/koopPara.ts'),g=new Date(),bugun=[g.getFullYear(),g.getMonth()+1,g.getDate()].map((x)=>String(x).padStart(2,'0')).join('-');while(Date.now()<an);
  try{return {yazildi:await supabaseParaKaynak(koop,'yonetici').cariEkle('odeme',bugun,'Kasım',[{uyeId,tutar:500}])}}catch(e){return {soru:!!e.onayla,mesaj:e.message}}},{koop,an,uyeId:UYE(koop)});
/** beklenen: "1 satır, -500 TL" ise bir sekme yazar, ötekine söylenir; "0 satır, 0 TL" ise ikisine de sorulur */
const dene=async(s,A,B,beklenen)=>{const sonuc={};for(let i=0;i<N;i++){const k=KOOP(++sayac),an=Date.now()+120,r=await Promise.all([ode(A,k,an),ode(B,k,an)]),L=await s.d.defter(k);
    const a=`${L.length} satır, ${L.reduce((n,y)=>n+Number(y),0)} TL`;sonuc[a]=(sonuc[a]||0)+1;
    if(a===beklenen&&(r.filter((y)=>y.yazildi===1).length!==L.length||r.filter((y)=>y.soru||/gönderilmedi/.test(y.mesaj||'')).length!==2-L.length))throw new Error('öteki sekmeye söylenmedi: '+JSON.stringify(r))}
  console.log('   ',N,'deneme:',JSON.stringify(sonuc));if(sonuc[beklenen]!==N)throw new Error(JSON.stringify(sonuc))};

for(const [ad,eksik,d82,beklenen] of [['Web Locks açık, 82. dosya var',[],true,'1 satır, -500 TL'],['Web Locks açık, 82. dosya yok',[],false,'1 satır, -500 TL'],
  ['[hata tekrarı] Web Locks kapalı, 82. dosya var',['locks'],true,'1 satır, -500 TL'],['[hata tekrarı] Web Locks kapalı, 82. dosya yok',['locks'],false,'0 satır, 0 TL']]){const s=await kur(eksik,d82),A=await s.ac('/giris'),B=await s.ac('/giris');
  await t(`${ad}: iki sekme aynı ödemeyi aynı anda gönderir → defterde ${beklenen}`,async()=>{await dene(s,A,B,beklenen);if(s.er.length)throw new Error(s.er.join('|'))});
  await s.c.close()}

await t('[hata tekrarı] Ekrandan, Web Locks kapalı: iki sekmede "Ödeme yap" → Kaydet; tek ödeme yazılır, öteki sekmede sorulur; bilerek ikinci ödeme yazılır',async()=>{const k=KOOP(++sayac),s=await kur(['locks'],true,k);
  const ac=async()=>{const p=await s.ac('/kooperatif/finans');await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:2500}).catch(()=>{});await p.locator('.koop-cari tbody tr',{hasText:'Ahmet Yılmaz'}).click().catch(async(e)=>{if(S)await p.screenshot({path:S+'/ikisekme-hata.png'});throw e});const f=p.locator('.sheet.show');await f.getByRole('button',{name:'Ödeme yap'}).click();await f.getByLabel('Tutar').fill('500');return {p,k:f.getByRole('button',{name:'Kaydet',exact:true})}};
  const A=await ac(),B=await ac();const an=Date.now()+300;await Promise.all([A.k,B.k].map((k)=>k.evaluate((e,an)=>{while(Date.now()<an);e.click()},an)));const hangi=async(m)=>{for(const x of [A,B])if(await x.p.getByText(m).count())return x;return null};
  let sor=null;for(let i=0;i<120&&!(sor=await hangi(/sunucuya YAZILMIŞ/));i++)await A.p.waitForTimeout(50);let L=await s.d.defter(k);if(L.map(Number).join()!=='-500'||!sor)throw new Error('defter '+JSON.stringify(L)+', soru '+!!sor);
  if(S)await sor.p.screenshot({path:S+'/ikisekme-soru.png'});await sor.p.getByRole('button',{name:'Evet, yeni kayıt'}).click();for(let i=0;i<120&&(L=await s.d.defter(k)).length<2;i++)await A.p.waitForTimeout(50);
  if(L.map(Number).join()!=='-500,-500')throw new Error('bilerek ikinci ödeme: '+JSON.stringify(L));if(s.er.length)throw new Error(s.er.join('|'));await s.c.close()});
/** Defter kısa süre izlenir: sorulmadan giden bir kayıt varsa yakalanır */
for(const [ad,eksik,d82] of [['82. dosya var, Web Locks kapalı',['locks'],true],['82. dosya var, Web Locks açık',[],true],['82. dosya yok, Web Locks kapalı',['locks'],false]])
await t(`[hata tekrarı] Ekrandan (${ad}): soru → Vazgeç → aynı Kaydet yeniden sorar, defter değişmez; Evet → yalnız bir ek ödeme; sonraki Kaydet yine sorar`,async()=>{const k=KOOP(++sayac),s=await kur(eksik,d82,k),p=await s.ac('/kooperatif/finans');
  const L=async(bekle,neden)=>{await p.waitForTimeout(500);const x=(await s.d.defter(k)).map(Number).join();if(x!==bekle)throw new Error(`${neden}: defter "${x}", beklenen "${bekle}"`)};let ilk='';
  if(d82){ilk='-500';const q=await s.ac('/giris'),r=await ode(q,k,0);if(r.yazildi!==1)throw new Error(JSON.stringify(r));await q.close()} // öteki sekme yazdı ve kapandı
  await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:2500}).catch(()=>{});const f=p.locator('.sheet.show'),soru=p.getByRole('button',{name:'Evet, yeni kayıt'});
  const kaydet=async()=>{await p.keyboard.press('Escape').catch(()=>{});await f.waitFor({state:'detached',timeout:3000}).catch(()=>{});if(!await f.getByRole('button',{name:'Ödeme yap'}).count())await p.locator('.koop-cari tbody tr',{hasText:'Ahmet Yılmaz'}).click();
    await f.getByRole('button',{name:'Ödeme yap'}).click();await f.getByLabel('Tutar').fill('500');await f.locator('input:not([type=date]):not([inputmode])').last().fill('Kasım').catch(()=>{});await f.getByRole('button',{name:'Kaydet',exact:true}).click();await soru.waitFor()};
  for(let i=1;i<=3;i++){await kaydet();await L(ilk,`${i}. soru`);await p.getByRole('button',{name:'Vazgeç'}).last().click();await soru.waitFor({state:'detached'});await L(ilk,`${i}. Vazgeç`)}
  await kaydet();await soru.click();const son=ilk?ilk+',-500':'-500';for(let i=0;i<60&&(await s.d.defter(k)).length<son.split(',').length;i++)await p.waitForTimeout(50);await L(son,'Evet');
  await kaydet();await L(son,'Evetten sonraki Kaydet');if(s.er.length)throw new Error(s.er.join('|'));await s.c.close()});
/** Bekleyen süt kaydı: eski listede A var, 1. sekme onu okumuş ama kopyasını henüz yazmamış. dolu: depoda yalnız A'nın kendi anahtarına küçük işaret sığacak yer var */
if(!PG)for(const sira of ['1. sekme önce yenilenir','2. sekme önce yenilenir'])await t(`[hata tekrarı] Bekleyen süt, iki gerçek sekme, dolu telefon: 2. sekmede silinen kayıt, 1. sekmenin geç kopyasıyla geri gelmez ve gönderilmez (${sira})`,async()=>{const s=await kur([]),A=await s.ac('/giris'),B=await s.ac('/giris');let giden=0;
  s.c.on('request',(r)=>{if(/rpc\/inek_sut|cow_milk_records|milk_days/.test(r.url())&&r.method()==='POST')giden++});const K='agrovia_bekleyen_k_f';
  const X=(p,is,g)=>p.evaluate(async({is,g})=>{const M=await import('/src/data/bekleyen.ts'),{demoVeri}=await import('/src/data/kaynak.ts');const K='agrovia_bekleyen_k_f';
    const kayit={tur:'inekSut',g:{tarih:new Date().toISOString(),sagim:'sabah',olcumler:[{hayvanId:'h',litre:5,ilacli:false,onceki:null,ilacliOnceki:false}],buzagi:0,harici:0,dokulen:0,ilacliOnay:false,onceki:null},id:'A',zaman:1};
    if(is==='kur'){localStorage.setItem(K,JSON.stringify([kayit]));let ad='dolgu',boy=1<<22;localStorage.setItem(ad,'');let v='';while(boy>=1){try{localStorage.setItem(ad,v+'x'.repeat(boy));v+='x'.repeat(boy)}catch{boy=boy>>1}}
      localStorage.setItem(ad,v.slice(0,v.length-(K.length+2+7)));sessionStorage.setItem('kimim','1');return v.length}
    if(is==='gecKopya'){localStorage.setItem(K+'#A',JSON.stringify(kayit));return}
    if(is==='yer'){localStorage.removeItem('dolgu');return}
    if(is==='sil')return M.sorunluSil('k','f','A');
    if(is==='say')return M.bekleyenler('k','f').length+M.sorunlular('k','f').length;
    let getir=0;const r=await M.bekleyenleriGonder('k','f',async()=>{getir++;const v=demoVeri('D');v.isletme.id='f';v.benId='k';v.kaynak='supabase';v.sut={};v.inekSut=[];return v});return {getir,gonderilen:r?.gonderilen??0}},{is,g});
  const dolu=await X(A,'kur');if(dolu<4e6)throw new Error('depo dolmadı: '+dolu);await B.waitForTimeout(300);if(await B.evaluate(()=>sessionStorage.getItem('kimim')))throw new Error('sessionStorage ortak');
  const sildi=await X(B,'sil');await A.waitForTimeout(300);await X(A,'yer');await X(A,'gecKopya');await A.waitForTimeout(300);
  const bak=async(p,ne)=>{const n=await X(p,'say'),r=await X(p,'gonder');if(n||r.getir||r.gonderilen||giden)throw new Error(`${ne}: silme ${sildi}, görünen ${n}, ${JSON.stringify(r)}, sunucuya giden ${giden}`)};
  await bak(A,'yenilenmeyen 1. sekme');await X(A,'gecKopya');await bak(B,'yenilenmeyen 2. sekme');for(const p of sira[0]==='1'?[A,B]:[B,A]){await X(A,'gecKopya');await p.reload();await bak(p,'yenilenen sekme')}
  if(sildi!=='silindi')throw new Error('silinemedi: '+sildi);await bak(await s.ac('/giris'),'yeni sekme');await s.c.close()});
/** 5.4: kayıt başına atomik sahiplik; Web Locks ve (o yokken) IndexedDB yedeğiyle, gerçekten dolu depoda. Yazma isteği 400 ms bekletilir */
if(!PG)for(const [ad,eksik] of [['Web Locks',[]],['Web Locks yok, IndexedDB',['locks']]]){
  const hazirla=async(yeni)=>{const s=await kur(eksik),A=await s.ac('/giris'),B=await s.ac('/giris'),d={giden:0};
    await s.c.route(/rest\/v1\/cow_milk_records/,(r)=>r.fulfill({status:200,contentType:'application/json',headers:{'content-range':'*/0','access-control-allow-origin':'*','access-control-expose-headers':'content-range'},body:'[]'}).catch(()=>{}));
    await s.c.route(/sahte\.supabase\.test\/rest\/v1\/rpc\/inek_sut/,async(r)=>{d.giden++;await new Promise((c)=>setTimeout(c,400));await r.fulfill({status:200,contentType:'application/json',body:'1'}).catch(()=>{})});
    await A.evaluate((yeni)=>{const K='agrovia_bekleyen_k_f',kayit={tur:'inekSut',g:{tarih:new Date().toISOString(),sagim:'sabah',olcumler:[{hayvanId:'h',litre:5,ilacli:false,onceki:null,ilacliOnceki:false}],buzagi:0,harici:0,dokulen:0,ilacliOnay:false,onceki:null},id:'A',zaman:1};
      localStorage.setItem(K,yeni?'[]':JSON.stringify([kayit]));localStorage.setItem(K+'#A',JSON.stringify(kayit));let v='',boy=1<<22;while(yeni&&boy>=1){try{localStorage.setItem('dolgu',v+'x'.repeat(boy));v+='x'.repeat(boy)}catch{boy>>=1}}},yeni);await B.waitForTimeout(300);
    const gonder=(p,an)=>p.evaluate(async(an)=>{const M=await import('/src/data/bekleyen.ts'),{demoVeri}=await import('/src/data/kaynak.ts');while(Date.now()<an);const r=await M.bekleyenleriGonder('k','f',async()=>{const v=demoVeri('D');v.isletme.id='f';v.benId='k';v.kaynak='supabase';v.sut={};v.inekSut=[];return v});return r?.gonderilen??0},an);
    const sil=(p,an)=>p.evaluate(async(an)=>{const M=await import('/src/data/bekleyen.ts');while(Date.now()<an);return M.sorunluSil('k','f','A')},an),say=(p)=>p.evaluate(async()=>(await import('/src/data/bekleyen.ts')).bekleyenler('k','f').length);
    await Promise.all([say(A),say(B)]);return {s,A,B,d,gonder,sil,say}};
  await t(`[hata tekrarı] ${ad}: dolu telefonda yeni kaydı iki sekme aynı anda gönderir → tek istek`,async()=>{for(let i=0;i<3;i++){const h=await hazirla(true),an=Date.now()+300,r=await Promise.all([h.gonder(h.A,an),h.gonder(h.B,an)]);if(h.d.giden!==1||r[0]+r[1]!==1||await h.say(h.B))throw new Error(`istek ${h.d.giden}, başarı ${r}`);await h.s.c.close()}});
  await t(`[hata tekrarı] ${ad}: silme ile gönderim aynı ana denk gelir → "silindi" denmişse istek 0, istek gittiyse "silindi" denmez`,async()=>{const L=[];for(const fark of [-40,-10,0,10,40,250]){const h=await hazirla(false),an=Date.now()+300,[g,r]=await Promise.all([h.gonder(h.A,an),h.sil(h.B,an+fark)]);await h.gonder(h.A,0);L.push(`${fark}:${r}/${h.d.giden}`);
    if((r==='silindi')!==(h.d.giden===0)||h.d.giden>1||await h.say(h.B))throw new Error(L.join(' ')+` gönderilen ${g}`);await h.s.c.close()}console.log('   ',L.join('  '))});
  // 5.5: B sekmesinde yalnız kilit isteği reddedilir ya da hiç yoktur; iki sekme farklı yola girer
  if(ad==='Web Locks')for(const boz of ['reddediliyor','yok']){
    const bozB=(h)=>h.B.evaluate((boz)=>{const L=navigator.locks;Object.defineProperty(navigator,'locks',{configurable:true,get:()=>boz==='yok'?undefined:{request:(n,...x)=>n.startsWith('agrovia_bekleyen')?Promise.reject(new DOMException('izin yok','SecurityError')):L.request(n,...x)}})},boz);
    await t(`[hata tekrarı] A sekmesinde kilit var, B sekmesinde ${boz}: istek yoldayken B siler → "silindi" denmez; aynı anda gönderirler → tek istek`,async()=>{const L=[];
      for(const yon of ['AB','BA']){const h=await hazirla(false);await bozB(h);const an=Date.now()+300,[g,r]=await Promise.all([h.gonder(h[yon[0]],an),h.sil(h[yon[1]],an+250)]);L.push(`${yon}:${r}/${h.d.giden}`);if(g!==1||r!=='gonderiliyor'||h.d.giden!==1)throw new Error(L.join(' '));await h.s.c.close()}
      for(let i=0;i<3;i++){const h=await hazirla(true);await bozB(h);const an=Date.now()+300,r=await Promise.all([h.gonder(h.A,an),h.gonder(h.B,an)]);L.push(`istek ${h.d.giden}`);if(h.d.giden!==1||r[0]+r[1]!==1||await h.say(h.B))throw new Error(L.join(' '));await h.s.c.close()}console.log('   ',L.join('  '))});
  }
}
await b.close();console.log(`\n${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})().catch((e)=>{console.log('✗',e.message);process.exit(1)});
