// "Yeşil Vadi – Geniş" teması (bilgisayar ekranı): hava sağ üstte, güncel rakamlar en sağda dikey sütun. Kullanım: node tests/e2e/panorama.js <ekran-görüntüsü-klasörü>
// Bu dosya eski (Klasik) ana paneli sınar: görünüm Klasik başlatılır.
const KLASIK=()=>{try{if(!localStorage.getItem("agrovia_gorunum"))localStorage.setItem("agrovia_gorunum",JSON.stringify({gorunum:"klasik",mod:"acik",gunes:false,renk:"vadi"}))}catch(e){}};
const {chromium}=require('playwright');const S=process.argv[2];
(async()=>{const b=await chromium.launch();const c=await b.newContext({viewport:{width:1920,height:1000},deviceScaleFactor:1});await c.addInitScript(KLASIK);const p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(e.message));
const gun=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()+i);return d.toISOString().slice(0,10)});
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({json:{current:{temperature_2m:6.4,apparent_temperature:3.1,uv_index:2.2,precipitation:0,relative_humidity_2m:71,weather_code:2,wind_speed_10m:14,wind_direction_10m:40,surface_pressure:912,pressure_msl:1016,is_day:1},
  daily:{time:gun,weather_code:[2,61,3,0,0,71,1],temperature_2m_max:[8,7,5,9,10,2,6],temperature_2m_min:[-1,1,-3,0,2,-5,-2],precipitation_probability_max:[10,80,20,0,0,60,5],precipitation_sum:[0,6,0,0,0,3,0],uv_index_max:[2,1,2,3,3,1,2]}}}));
await p.route('**/api/ukon',r=>r.fulfill({status:503}));
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
await t('Varsayılan temada eski düzen sürer',async()=>{if(await p.locator('.pd-sag').count())throw new Error('sağ sütun var');await p.locator('.hava-kaynak').waitFor();if(/Open-Meteo|Pexels/.test(await p.locator('.hava-kaynak').innerText())||await p.locator('main').getByText(/Open-Meteo|Pexels/).count())throw new Error('kaynak yazısı kartta')});
await t('Ayarlardan "Yeşil Vadi – Geniş" seçilir',async()=>{await p.getByRole('link',{name:'Diğer'}).click();await p.locator('.menu button',{hasText:'Ayarlar'}).first().click();
  await p.locator(".gp-satir").click();await p.getByRole("radio",{name:/^Klasik/}).click();await p.getByRole("button",{name:"Yeşil Vadi – Geniş"}).click();await p.keyboard.press("Escape");
  if(await p.evaluate(()=>document.documentElement.dataset.duzen)!=='panorama')throw new Error('data-duzen yok');
  if(await p.evaluate(()=>document.documentElement.dataset.skin)!=='vadi')throw new Error('renkler vadi değil')});
await t('Hava sağ üstte, rakamlar en sağda dikey',async()=>{await p.getByRole('link',{name:'Ana Panel'}).click();await p.locator('.hava-p-derece',{hasText:'6°'}).waitFor();await p.waitForTimeout(600);
  const hero=await p.locator('.hero').boundingBox(),hava=await p.locator('.hava-p').boundingBox(),yan=await p.locator('.pd-sag').boundingBox();
  if(!(hava.x>hero.x+hero.width-5&&Math.abs(hava.y-hero.y)<10))throw new Error('hava sağ üstte değil '+JSON.stringify([hero,hava]));
  if(!(yan.x>hava.x+hava.width-5))throw new Error('rakamlar en sağda değil');
  const k=await p.locator('.pd-sag .tick').evaluateAll(e=>e.map(x=>x.getBoundingClientRect()));
  if(k.length<3||!k.every((r,i)=>i===0||(r.y>k[i-1].y&&Math.abs(r.x-k[0].x)<2)))throw new Error('dikey değil');
  if(await p.locator('.hava-kaynak').isVisible())throw new Error('kaynak satırı görünüyor');
  await p.screenshot({path:S+'/panorama.png'})});
await t('Telefon genişliğinde tek sütun, rakamlar eski yerinde',async()=>{await p.setViewportSize({width:390,height:844});await p.waitForTimeout(400);
  if(await p.locator('.pd').count())throw new Error('telefonda sütun');await p.locator('.rakamlar').waitFor();await p.screenshot({path:S+'/panorama-tel.png',fullPage:false})});
await t('Aydınlatma metninde veri kaynağı yazar',async()=>{await p.goto('http://localhost:5199/kvkk');await p.getByText(/Open-Meteo\.com \(CC BY 4\.0\)/).waitFor()});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
