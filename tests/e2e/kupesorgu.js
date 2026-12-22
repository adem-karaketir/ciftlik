// Hayvan ekle > e-Devlet'ten bilgileri getir (Sürüm 3.56): sahte Supabase + taklit /api/kupe ile otomatik sorgu.
// Ayrı Vite gerekir: VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299
// Kullanım: node tests/e2e/kupesorgu.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;if(S)await p.screenshot({path:S+'/kupesorgu-hata'+fail+'.png'});console.log('✗',ad,e.message.split('\n')[0])}};
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const eklenen={hayvan:null,asi:null};const sorgular=[];
await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');const m=r.request().method();
  const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
  if(u.pathname.startsWith('/auth/v1/user'))return js(U);
  if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
  if(u.pathname==='/rest/v1/animals'&&m==='POST'){eklenen.hayvan=r.request().postDataJSON();return js({id:'yeni1',...(Array.isArray(eklenen.hayvan)?eklenen.hayvan[0]:eklenen.hayvan)},201)}
  if(u.pathname==='/rest/v1/vaccine_types')return js(tek?null:[{id:'vt1',farm_id:'f1',ad:'Şap',tekrar_gun:180,hatirlatma_gun:14,kimlere:'hepsi',aktif:true},{id:'vt2',farm_id:'f1',ad:'Nodüler ekzantem (LSD)',tekrar_gun:365,hatirlatma_gun:14,kimlere:'hepsi',aktif:true},{id:'vt3',farm_id:'f1',ad:'Brusella',hatirlatma_gun:7,kimlere:'disi',aktif:true}]);
  if(u.pathname==='/rest/v1/vaccinations'&&m==='POST'){(eklenen.asi??=[]).push(r.request().postDataJSON());return js(null,201)}
  if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
  return js(tek?null:[])});
await p.route('**/api/kupe?**',async(r)=>{const u=new URL(r.request().url());sorgular.push({no:u.searchParams.get('no'),yetki:r.request().headers()['authorization']});
  const no=u.searchParams.get('no');if(no==='TR999999999999')return r.fulfill({status:404,contentType:'application/json',body:JSON.stringify({hata:"e-Devlet'te TR999999999999 numaralı büyükbaş hayvan bulunamadı. Numarayı kontrol edin."})});
  if(no==='TR111111111111')return r.fulfill({status:502,contentType:'application/json',body:JSON.stringify({hata:"e-Devlet'e şu an ulaşılamadı: zaman aşımı"})});
  r.fulfill({status:200,contentType:'application/json',body:JSON.stringify({kaynak:'e-Devlet',sorgulandi:'2026-12-06T13:00:00Z',hayvan:{kupe:no,dob:'2019-01-23',irk:'Simental',tur:'Sığır',cins:'D',durum:'Canlı',
    asilar:[{tarih:'2026-09-16',grup:'ŞAP'},{tarih:'2026-09-16',grup:'BRUCELLA'},{tarih:'2026-03-17',grup:'ŞAP'},{tarih:'2021-04-29',grup:'LSD'}]}})})});
await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
  localStorage.setItem('agrovia_rehber_goruldu','1')},U);
await p.goto('http://localhost:5299/hayvanlar');await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:15000}).catch(()=>{});
const d=p.locator('.sheet.show');
const ac=async()=>{await p.getByRole('button',{name:'Hayvan ekle'}).first().click({timeout:15000});await d.getByLabel('Küpe no').waitFor()};
await t('Küpe yazılmadan düğme kapalı; yazınca sorgu oturum anahtarıyla gider ve form dolar',async()=>{await ac();const btn=d.getByRole('button',{name:"e-Devlet'ten bilgileri getir"});
  if(!(await btn.isDisabled()))throw new Error('boşken açık');await d.getByLabel('Küpe no').fill('TR50 0000542986');await btn.click();
  await d.getByText("e-Devlet'ten alınan bilgiler yazıldı:").waitFor();const s=sorgular[0];if(s.no!=='TR500000542986'||s.yetki!=='Bearer x.y.z')throw new Error(JSON.stringify(s));
  if(await d.getByLabel('Doğum tarihi',{exact:true}).inputValue()!=='2019-01-23')throw new Error('doğum');if(await d.locator('#irk').inputValue()!=='Simental')throw new Error('ırk');
  await d.getByText("e-Devlet'teki aşıları da kaydet (4)").waitFor();if(await d.getByRole('group',{name:"e-Devlet'ten doldur"}).count())throw new Error('elle bölüm açık');
  if(S)await d.screenshot({path:S+'/kupesorgu-form.png'})});
await t('Kaydedince hayvan ve 4 aşı veritabanına yazılır (türlere bağlı)',async()=>{await d.getByRole('button',{name:'Kaydet',exact:true}).click();await p.getByText(/kaydedildi/).first().waitFor();
  const h=Array.isArray(eklenen.hayvan)?eklenen.hayvan[0]:eklenen.hayvan;if(!h||h.kupe!=='TR500000542986'||h.dogum_tarihi!=='2019-01-23'||h.irk!=='Simental')throw new Error(JSON.stringify(h));
  const A=(eklenen.asi||[]).flat();if(A.length!==4)throw new Error('aşı '+A.length);if(!A.some(x=>x.vaccine_type_id==='vt3'&&x.tarih==='2026-09-16'))throw new Error(JSON.stringify(A))});
await t('Kayıtsız küpe: açık uyarı, elle bölüm açılmaz',async()=>{await p.goto('http://localhost:5299/hayvanlar');await ac();await d.getByLabel('Küpe no').fill('TR999999999999');
  await d.getByRole('button',{name:"e-Devlet'ten bilgileri getir"}).click();await d.getByText(/numaralı büyükbaş hayvan bulunamadı/).waitFor();
  if(await d.getByRole('group',{name:"e-Devlet'ten doldur"}).count())throw new Error('elle bölüm açıldı')});
await t("e-Devlet'e ulaşılamazsa uyarı ve elle kopyala–yapıştır bölümü açılır",async()=>{await d.getByLabel('Küpe no').fill('TR111111111111');await d.getByRole('button',{name:"e-Devlet'ten bilgileri getir"}).click();
  await d.getByText(/şu an ulaşılamadı/).waitFor();await d.getByRole('group',{name:"e-Devlet'ten doldur"}).waitFor()});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
