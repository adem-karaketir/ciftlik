// Örnek verileri temizle (Sürüm 3.52): sahte Supabase sunucusuyla Ayarlar ekranı. Ayrı Vite gerekir:
// VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite --port 5299
// Kullanım: node tests/e2e/temizle.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const cagrilar=[];let silindi=false;let rpcVar=true;
const SAY={ornek:{hayvan:25,sut_gunu:398,teslimat:187,cari:271,yem:6,yem_hareket:6,rasyon:6,ureme:40,tedavi:2,asi:0,gelir_gider:0,gorev:0,inek_sut:0,fiyat:37},hepsi:{hayvan:27,sut_gunu:400,teslimat:188,cari:275,yem:7,yem_hareket:9,rasyon:6,ureme:41,tedavi:2,asi:1,gelir_gider:3,gorev:2,inek_sut:0,fiyat:37}};
await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
  const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
  if(u.pathname.startsWith('/auth/v1/user'))return js(U);
  if(u.pathname==='/rest/v1/rpc/ornek_veri_temizle'){const g=r.request().postDataJSON();cagrilar.push(g);
    if(!rpcVar)return js({code:'PGRST202',message:'Could not find the function public.ornek_veri_temizle(p_farm, p_hepsi, p_uygula) in the schema cache'},404);
    if(g.p_uygula)silindi=true;return js(SAY[g.p_hepsi?'hepsi':'ornek'])}
  if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
  if(u.pathname==='/rest/v1/farm_members'){const m={farm_id:'f1',rol:'sahip',farms:{ad:'Test Çiftliği',kurulum_tamam:true}};return js(tek?m:[m])}
  if(u.pathname==='/rest/v1/animals'&&!silindi)return js(tek?null:[{id:'a1',farm_id:'f1',kupe:'TR34 0001',isim:'Örnek',cinsiyet:'D',dogum_tarihi:'2021-01-01',irk:'Holstein',yasam:'Aktif',saglik:'Sağlıklı',is_demo:true}]);
  return js(tek?null:[])});
await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
  localStorage.setItem('agrovia_rehber_goruldu','1')},U);
await p.goto('http://localhost:5299/ayarlar?bolum=hepsi');await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:15000}).catch(()=>{});
await t('Sahip Ayarlar\'da "Örnek verileri temizle" kartını ve örnek kayıt uyarısını görür',async()=>{const k=p.locator('.card',{hasText:'Örnek verileri temizle'});await k.waitFor({timeout:15000});await k.getByText('İşletmenizde örnek kayıtlar var.').waitFor()});
await t('Önizleme: yalnız örnek veriler sayılır, hiçbir şey silinmez',async()=>{await p.getByRole('button',{name:'Verileri temizle…'}).click();const d=p.getByRole('dialog');
  await d.getByText('Silinecek kayıtlar (978):').waitFor();await d.getByText('Günlük süt kaydı').waitFor();if(await d.getByText('Aşı kaydı').count())throw new Error('0 olan satır gösterildi');
  if(cagrilar.some((c)=>c.p_uygula)||cagrilar[0].p_hepsi!==false)throw new Error(JSON.stringify(cagrilar));if(S)await d.screenshot({path:S+'/temizle1.png'})});
await t('"Bütün kayıtlar" seçilince yeniden sayılır; işletme adı yazılmadan düğme kapalı (Sürüm 4.40)',async()=>{const d=p.getByRole('dialog');await d.getByRole('button',{name:'Bütün kayıtlar'}).click();
  await d.getByText('Silinecek kayıtlar (998):').waitFor();await d.getByText(/sizin girdikleriniz dahil/).waitFor();
  const btn=d.getByRole('button',{name:/kaydı kalıcı olarak sil/});if(!(await btn.isDisabled()))throw new Error('onaysız açık');
  await d.getByLabel('Onaylamak için "Test Çiftliği" yazın').fill('sil');if(!(await btn.isDisabled()))throw new Error('SİL ile açıldı');
  await d.getByLabel('Onaylamak için "Test Çiftliği" yazın').fill('test çiftliği');if(await btn.isDisabled())throw new Error('işletme adı yazınca açılmadı');if(S)await d.screenshot({path:S+'/temizle2.png'})});
await t('Silince işlem çalışır, veriler yeniden yüklenir, uyarı kalkar',async()=>{await p.getByRole('dialog').getByRole('button',{name:/kaydı kalıcı olarak sil/}).click();
  await p.getByText(/Bütün kayıtlar silindi \(998 kayıt\)/).waitFor();const son=cagrilar[cagrilar.length-1];if(!son.p_uygula||!son.p_hepsi||son.p_farm!=='f1')throw new Error(JSON.stringify(son));
  await p.getByRole('dialog').waitFor({state:'detached'});await p.locator('.card',{hasText:'Örnek verileri temizle'}).waitFor();
  await p.getByText('İşletmenizde örnek kayıtlar var.').waitFor({state:'detached'});if(S)await p.screenshot({path:S+'/temizle3.png'})});
await t('Veritabanı dosyası çalıştırılmadıysa ne yapılacağı söylenir',async()=>{rpcVar=false;await p.getByRole('button',{name:'Verileri temizle…'}).click();
  await p.getByRole('dialog').getByText(/20261223000001_ornek_temizle\.sql dosyası çalıştırılmalı/).waitFor();await p.keyboard.press('Escape')});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
