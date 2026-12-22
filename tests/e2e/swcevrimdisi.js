// Service worker (Sürüm 4.09): derlenmiş sürüm internet tamamen kesikken de açılır, telefondaki kopyayı ve hiç açılmamış sayfanın fotoğrafını gösterir.
// Sahte Supabase ile derlenmiş sürüm gerekir:
//   VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte npx vite build --outDir /tmp/swdist
//   npx vite preview --port 5399 --outDir /tmp/swdist
// Kullanım: node tests/e2e/swcevrimdisi.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const U={id:'00000000-0000-4000-8000-0000000000a1',email:'sahip@ornek.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const c=await b.newContext({viewport:{width:390,height:844}});const p=await c.newPage();p.setDefaultTimeout(15000);const er=[];p.on('pageerror',e=>er.push(e.message));
const d={kapali:false};
await c.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
  if(d.kapali)return r.abort('internetdisconnected');
  const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
  if(u.pathname.startsWith('/auth/v1/user'))return js(U);
  if(u.pathname==='/rest/v1/farm_members'){const x={farm_id:'f1',rol:'sahip',farms:{ad:'Dere Çiftliği',kurulum_tamam:true}};return js(tek?x:[x])}
  if(u.pathname==='/rest/v1/farm_settings'){const x={farm_id:'f1',sut_takip:'tank'};return js(tek?x:[x])}
  if(u.pathname.startsWith('/rest/v1/rpc/'))return js(null);
  return js(tek?null:[])});
await c.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
  localStorage.setItem('agrovia_rehber_goruldu','1')},U);
await t('İlk açılışta service worker kurulur ve uygulama dosyalarını telefona alır',async()=>{await p.goto('http://localhost:5399/');await p.locator('.topbar').getByText('Dere Çiftliği').waitFor();
  await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForFunction(()=>!!navigator.serviceWorker.controller,null,{timeout:15000}).catch(async()=>{await p.reload();await p.waitForFunction(()=>!!navigator.serviceWorker.controller)});
  const n=await p.evaluate(async()=>{const ks=await caches.keys();let say=0;for(const k of ks)say+=(await (await caches.open(k)).keys()).length;return {ks,say}});if(n.say<10)throw new Error(JSON.stringify(n))});
await t('İnternet tamamen kesikken uygulama açılır (sayfa yenileme ve başka sayfa), telefondaki veri ve "Çevrimdışı" görünür',async()=>{d.kapali=true;await c.setOffline(true);
  await p.reload();await p.locator('.topbar').getByText('Dere Çiftliği').waitFor();await p.locator('.topbar .bag-etiket',{hasText:'Çevrimdışı'}).waitFor();
  await p.locator('.cevrimdisi-serit').waitFor();await p.goto('http://localhost:5399/sut');await p.getByRole('button',{name:'Süt ekle'}).first().waitFor();
  await p.waitForFunction(()=>{const L=[...document.querySelectorAll('img')].filter((i)=>i.src.includes('/foto/'));return L.length>0&&L.every((i)=>i.complete&&i.naturalWidth>0)},null,{timeout:8000}).catch(()=>{throw new Error('sayfa fotoğrafı yüklenmedi')});
  if(S)await p.screenshot({path:S+'/sw-cevrimdisi.png'})});
await t('İnternet gelince "Çevrimiçi" olur',async()=>{await c.setOffline(false);d.kapali=false;await p.locator('.topbar .bag-etiket',{hasText:/^Çevrimiçi$/}).waitFor({timeout:40000})});
await t('Sayfa hatası yok',async()=>{if(er.length)throw new Error(er.join(' | '))});
await b.close();console.log(`\n${ok} geçti, ${fail} kaldı`);process.exit(fail?1:0)})();
