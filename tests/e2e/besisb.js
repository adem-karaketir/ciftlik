// Besi ve tartım (Sürüm 3.57) sahte Supabase ile: weighings'e upsert, farm_settings.karkas_randiman, SQL eki yokken uyarı.
// Ayrı Vite gerekir: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299
// Kullanım: node tests/e2e/besisb.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const iso=(n)=>{const d=new Date();d.setDate(d.getDate()-n);return d.toISOString().slice(0,10)};
const hayvan={id:'h1',farm_id:'f1',kupe:'TR06 0001',isim:'Duman',cinsiyet:'E',dogum_tarihi:iso(500),irk:'Simental',yasam:'Aktif',saglik:'Sağlıklı',amac:'Besi',kupe_gecici:false,is_demo:false};
const sayfa=async(ekVar,besiKolon=true,yol='/besi')=>{const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const yazilan={tartim:null,url:null,ayar:null};
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');const m=r.request().method();
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/animals')return js([hayvan]);
    if(u.pathname==='/rest/v1/farm_settings'){if(m==='PATCH'){yazilan.ayar=r.request().postDataJSON();return js([{farm_id:'f1'}])}const x={farm_id:'f1',sut_takip:'tank',...(ekVar?{karkas_randiman:58}:{}),...(besiKolon?{besi_acik:true}:{})};return js(tek?x:[x])}
    if(u.pathname==='/rest/v1/weighings'){if(!ekVar)return js({code:'42P01',message:'relation "public.weighings" does not exist'},404);
      if(m==='POST'){yazilan.tartim=r.request().postDataJSON();yazilan.url=u.search;yazilan.prefer=r.request().headers()['prefer'];return js(null,201)}
      return js([{id:'w1',animal_id:'h1',tarih:iso(30),kg:'420.0',yontem:'tarti',notlar:null}])}
    if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1')},U);
  await p.goto('http://localhost:5299'+yol);await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:8000}).catch(()=>{});
  return {p,er,yazilan}};
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
let s=await sayfa(true);const d=s.p.getByRole('dialog');
await t('Tartım veritabanından okunur: Duman 420 kg',async()=>{await s.p.locator('.besi-satir',{hasText:'Duman'}).getByText('420 kg').waitFor()});
await t('Tartım weighings tablosuna (animal_id,tarih) çakışmasında güncelleyerek yazılır',async()=>{await s.p.getByRole('button',{name:'Tartım gir'}).click();await d.getByLabel('Canlı ağırlık').fill('455,5');
  await d.getByRole('button',{name:'Kaydet'}).click();await s.p.getByText(/tartım kaydedildi/).waitFor();const w=s.yazilan.tartim;const r=Array.isArray(w)?w[0]:w;
  if(!r||r.animal_id!=='h1'||r.kg!==455.5||r.yontem!=='tarti'||r.farm_id!=='f1')throw new Error(JSON.stringify(w));
  if(!/on_conflict=animal_id%2Ctarih|on_conflict=animal_id,tarih/.test(s.yazilan.url)||!/merge-duplicates/.test(s.yazilan.prefer||''))throw new Error(s.yazilan.url+' '+s.yazilan.prefer)});
await t('Karkas randımanı farm_settings\'e yazılır',async()=>{await s.p.getByRole('button',{name:'Randımanı değiştir'}).click();await d.getByLabel('Karkas randımanı').fill('60');
  await d.getByRole('button',{name:'Kaydet'}).click();await s.p.getByText('Karkas randımanı kaydedildi').waitFor();if(s.yazilan.ayar?.karkas_randiman!==60)throw new Error(JSON.stringify(s.yazilan.ayar))});
if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close();
s=await sayfa(false);
await t('SQL eki yokken: uyarı, Tartım gir kapalı, sayfa çalışır',async()=>{await s.p.getByText(/20261224000001_tartim\.sql/).waitFor();
  if(!(await s.p.getByRole('button',{name:'Tartım gir'}).isDisabled()))throw new Error('düğme açık');await s.p.locator('.besi-satir',{hasText:'Duman'}).getByText('Tartılmadı').waitFor();
  if(S)await s.p.screenshot({path:S+'/besi-ekyok.png'})});
if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close();
s=await sayfa(false,false,'/ayarlar?bolum=hepsi');
await t('besi_acik sütunu yokken: Ayarlar "SQL eki gerekli" der, Besi kapalı',async()=>{await s.p.getByText(/20261225000001_besi_ayar\.sql/).waitFor();
  if(await s.p.getByRole('switch',{name:'Besi takibi'}).getAttribute('aria-checked')!=='false')throw new Error('açık görünüyor')});
if(s.er.length)console.log('HATA',s.er.join('|'));
console.log(`${ok} geçti, ${fail} kaldı`);await b.close()})();
