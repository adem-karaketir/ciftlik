// Sürüm 5.2 – aynı ÖDEME gerçek iki tarayıcı sekmesinden aynı anda gönderilir; defterdeki satır sayısı ve işaretli tutar denetlenir.
//  Dört durum: tarayıcı kilidi (Web Locks) var/yok × 82. veritabanı dosyası var/yok. Kilit de dosya da yoksa hiçbir şey gönderilmez, sorulur.
//  İki sekme ayrı pencere süreçlerinde çalışır, depo gerçek tarayıcı deposudur; sunucu taklittir (75, 78 ve 82. dosyanın kuralı).
//  Gerçek PostgreSQL ile: bash tests/e2e/yardimci/ikisekme_pg.sh (PG_GERCEK=1; para çağrıları taklide değil veritabanı işlevlerine gider).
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
    if(fn==='koop_finans')return js({baslangic:'2026-01-01',baslangic_ayarli:true,cari:[{uye_id:UYE(koop),tur:'yem',toplam:-780,adet:1,son:'2026-01-02'}],sut:[]});
    if(/^koop_(cari_ekle_tek|cari_ekle_tekil|islem_sonuc)$/.test(fn||''))return js(...await d.rpc(fn,r.request().postDataJSON()));
    if(fn)return js(null);if(u.pathname==='/rest/v1/kooperatif_uyeleri')return js([{id:UYE(koop),uye_no:'101',ad:'Ahmet Yılmaz',telefon:null,koy:'Yeşilova',aktif:true,farm_id:'f1',davet_kodu:'AAA-111',toplayici_id:'c1'}]);
    return js(tek?null:[])});
  await c.addInitScript(({U,eksik})=>{if(eksik.includes('locks'))Object.defineProperty(Navigator.prototype,'locks',{get:()=>undefined,configurable:true});
    localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')},{U,eksik});
  const ac=async(yol)=>{const p=await c.newPage();p.setDefaultTimeout(12000);p.on('pageerror',(e)=>er.push(e.message));await p.goto('http://localhost:5299'+yol);return p};
  return {c,d,ac,er}};
/** Uygulamanın kendi kaydetme işlevi; iki sekmede aynı hedef milisaniyede başlar */
const ode=(p,koop,an)=>p.evaluate(async({koop,an,uyeId})=>{const {supabaseParaKaynak}=await import('/src/data/koopPara.ts');while(Date.now()<an);
  try{return {yazildi:await supabaseParaKaynak(koop,'yonetici').cariEkle('odeme','2026-12-23','Kasım',[{uyeId,tutar:500}])}}catch(e){return {soru:!!e.gordu,mesaj:e.message}}},{koop,an,uyeId:UYE(koop)});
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
await b.close();console.log(`\n${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})().catch((e)=>{console.log('✗',e.message);process.exit(1)});
