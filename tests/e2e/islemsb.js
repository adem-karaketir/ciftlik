// Sürüm 4.30 (rapor 4, H-01 / H-03 / K-01) sahte Supabase ile:
//  hayvan bazlı süt inek_sut_kaydet_surumlu (75. dosya) ile (günün toplamı veritabanında), doğum dogum_kaydet ile (tek işlem);
//  54. dosya yokken (PGRST202) eski yoldan yazılır; animals/breeding_events/treatments/price_entries/vaccine_types sayfalı okunur.
// Ayrı Vite gerekir: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299
// Kullanım: node tests/e2e/islemsb.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const iso=(n)=>{const d=new Date();d.setDate(d.getDate()-n);return d.toISOString().slice(0,10)};
const H=[{id:'c1',farm_id:'f1',kupe:'TR060000000001',isim:'Sarı',cinsiyet:'D',dogum_tarihi:iso(1800),irk:'Holstein',yasam:'Aktif',saglik:'Sağlıklı',laktasyon:'Sağmal',kupe_gecici:false,is_demo:false},
  {id:'c2',farm_id:'f1',kupe:'TR060000000002',isim:'Kara',cinsiyet:'D',dogum_tarihi:iso(1900),irk:'Simental',yasam:'Aktif',saglik:'Sağlıklı',laktasyon:'Kuru',kupe_gecici:false,is_demo:false}];
const O=[{id:'o1',animal_id:'c1',olay:'dogum',tarih:iso(100),sonuc:null},{id:'o2',animal_id:'c2',olay:'dogum',tarih:iso(700),sonuc:null},
  {id:'o3',animal_id:'c2',olay:'tohumlama',tarih:iso(278),sonuc:null,boga:'Boğa X',yontem:'suni'},{id:'o4',animal_id:'c2',olay:'gebelik_kontrol',tarih:iso(230),sonuc:'gebe'}];
const sayfa=async(fonkVar,yol)=>{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const y={rpc:{},post:{},range:{}};
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');const m=r.request().method();
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',headers:{'access-control-allow-origin':'*','access-control-expose-headers':'Content-Range',...(m==='GET'&&Array.isArray(x)?{'content-range':`${x.length?'0-'+(x.length-1):'*'}/${x.length}`}:{})},body:JSON.stringify(x)});const ad=u.pathname.split('/').pop();
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(m==='GET'&&['animals','breeding_events','treatments','price_entries','vaccine_types'].includes(ad))y.range[ad]=(u.searchParams.get('offset')||'')+'/'+(u.searchParams.get('limit')||'')+' '+u.searchParams.get('order');
    if(ad==='farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(ad==='farm_settings'){const x={farm_id:'f1',sut_takip:'hayvan'};return js(tek?x:[x])}
    if(ad==='animals'&&m==='GET')return js(H);
    if(ad==='breeding_events'&&m==='GET')return js(O);
    if(u.pathname.startsWith('/rest/v1/rpc/')){
      if(ad==='inek_sut_kaydet_surumlu'||ad==='inek_sut_kaydet'||ad==='dogum_kaydet'){y.rpc[ad]=r.request().postDataJSON();
        if(!fonkVar)return js({code:'PGRST202',message:'Could not find the function public.'+ad},404);
        return js(ad==='dogum_kaydet'?['yeni1']:{toplam:12});}
      return js(null)}
    if(m==='POST'){y.post[ad]=r.request().postDataJSON();return js(tek?{id:'yeni2'}:[{id:'yeni2'}],201)}
    if(m==='PATCH'){y.post[ad+'_patch']=r.request().postDataJSON();return js([{id:'x'}])}
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1')},U);
  await p.goto('http://localhost:5299'+yol);await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:8000}).catch(()=>{});
  return {p,er,y}};
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const sutGir=async(p)=>{const d=p.getByRole('dialog');await p.getByRole('button',{name:'Süt ekle'}).first().click();await d.getByRole('heading',{name:'Süt ekle – hayvan bazlı'}).waitFor();
  await d.getByRole('radio',{name:'Sabah'}).or(d.getByRole('button',{name:'Sabah',exact:true})).first().click();
  await d.locator('.isut-satir',{hasText:'Sarı'}).locator('input').first().fill('12,5');await d.getByRole('button',{name:'Kaydet'}).click();await p.getByText(/sabah sütü kaydedildi/).waitFor()};
const dogumGir=async(p)=>{const d=p.getByRole('dialog');await p.getByRole('button',{name:'Doğum',exact:true}).click();await d.waitFor();
  await d.getByRole('button',{name:'Doğumu kaydet'}).click();await p.getByText(/Doğum kaydedildi/).waitFor()};

let s=await sayfa(true,'/sut');
await t('Listeler sayfalı okunur (offset/limit + sıralama): animals, breeding_events, treatments, price_entries, vaccine_types',async()=>{await s.p.getByRole('button',{name:'Süt ekle'}).first().waitFor();
  for(const a of ['animals','breeding_events','treatments','price_entries','vaccine_types']){const v=s.y.range[a]||'';if(!/^0\/1000 /.test(v)||!/id/.test(v))throw new Error(a+': '+v)}});
await t('Hayvan bazlı süt: inek_sut_kaydet_surumlu çağrılır (okunan sürümle; yalnız değişen inek; toplam telefonda yazılmaz), milk_days\'e ayrıca yazılmaz',async()=>{await sutGir(s.p);const r=s.y.rpc.inek_sut_kaydet_surumlu;
  if(!r||r.p_surum!==0||s.y.rpc.inek_sut_kaydet||r.p_farm!=='f1'||r.p_sagim!=='sabah'||r.p_olcumler.length!==1||r.p_olcumler[0].animal_id!=='c1'||r.p_olcumler[0].litre!==12.5||r.p_buzagi!==0)throw new Error(JSON.stringify(r));
  if(s.y.post.milk_days||s.y.post.cow_milk_records)throw new Error('eski yoldan da yazdı')});
await s.p.goto('http://localhost:5299/hayvanlar/c2');
await t('Doğum: dogum_kaydet tek çağrıda (olay + yavru + anne); animals/breeding_events\'e ayrıca yazılmaz',async()=>{await dogumGir(s.p);const r=s.y.rpc.dogum_kaydet;
  if(!r||r.p_anne!=='c2'||r.p_olay!==true||r.p_anne_oldu!==false||!Array.isArray(r.p_yavrular)||r.p_yavrular.length!==1||r.p_yavrular[0].anne_id!=='c2'||!r.p_yavrular[0].kupe)throw new Error(JSON.stringify(r));
  if(s.y.post.breeding_events||s.y.post.animals)throw new Error('eski yoldan da yazdı')});
if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close();

s=await sayfa(false,'/sut');
await t('54. ve 75. dosya yokken süt eski yoldan: cow_milk_records + milk_days (toplam 12,5)',async()=>{await sutGir(s.p);
  const k=s.y.post.cow_milk_records;const g=s.y.post.milk_days;if(!k||!g)throw new Error(JSON.stringify(s.y.post));if((Array.isArray(g)?g[0]:g).toplam_l!==12.5)throw new Error(JSON.stringify(g))});
await s.p.goto('http://localhost:5299/hayvanlar/c2');
await t('54. dosya yokken doğum eski yoldan: breeding_events + animals + anne Sağmal',async()=>{await dogumGir(s.p);
  if(!s.y.post.breeding_events||!s.y.post.animals||s.y.post.animals_patch?.laktasyon!=='Sağmal')throw new Error(JSON.stringify(s.y.post))});
if(s.er.length)console.log('HATA',s.er.join('|'));
console.log(`${ok} geçti, ${fail} kaldı`);await b.close()})();
