const {chromium}=require('playwright');const S=process.argv[2];
// Bu dosya eski (Klasik) ana paneli sınar: görünüm Klasik başlatılır.
const KLASIK=()=>{try{if(!localStorage.getItem("agrovia_gorunum"))localStorage.setItem("agrovia_gorunum",JSON.stringify({gorunum:"klasik",mod:"acik",gunes:false,renk:"vadi"}))}catch(e){}};
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const p=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:1});await p.addInitScript(KLASIK);const er=[];p.on('pageerror',e=>er.push(e.message));
const gun=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()+i);return d.toISOString().slice(0,10)});
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({json:{current:{temperature_2m:6.4,apparent_temperature:3.1,uv_index:2.2,precipitation:0,relative_humidity_2m:71,weather_code:2,wind_speed_10m:14,wind_direction_10m:40,surface_pressure:912,pressure_msl:1016,is_day:1},
  daily:{time:gun,weather_code:[2,61,3,0,0,71,1],temperature_2m_max:[8,7,5,9,10,2,6],temperature_2m_min:[-1,1,-3,0,2,-5,-2],precipitation_probability_max:[10,80,20,0,0,60,5],precipitation_sum:[0,6,0,0,0,3,0],uv_index_max:[2,1,2,3,3,1,2]}}}));
await p.route('https://geocoding-api.open-meteo.com/**',r=>{const u=new URL(r.request().url());const n=u.searchParams.get('name');
  const db={'Yenice':[{name:'Yenice',latitude:39.7,longitude:32.3,admin1:'Ankara',admin2:'Polatlı',feature_code:'PPL'},{name:'Yenice',latitude:41.2,longitude:32.3,admin1:'Karabük',admin2:'Yenice'}],
   'Polatlı':[{name:'Polatlı',latitude:39.58,longitude:32.14,admin1:'Ankara',feature_code:'PPLA2',population:90000}],'Ankara':[{name:'Ankara',latitude:39.92,longitude:32.85,admin1:'Ankara',feature_code:'PPLC'}]};
  r.fulfill({json:{results:db[n]||[]}})});
let ok=0,fail=0;const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
await p.goto('http://localhost:5199/giris');await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(800);
await t('Hava kartı',async()=>{await p.locator('.hava-p-derece',{hasText:'6°'}).waitFor();await p.getByText(/Yarın yağış bekleniyor/).waitFor();await p.getByText(/don bekleniyor/).waitFor()});
await t('Hissedilen, UV, yağış uyarısı',async()=>{const k=p.locator('.hava-p');await k.getByText('3°C').waitFor();await k.getByText('Düşük').waitFor();await k.getByText(/Yarın %80 olasılıkla yağış bekleniyor/).waitFor()});
await t('Havaya göre fotoğraf yüklendi',async()=>{const f=p.locator('img.hava-p-foto');await p.waitForFunction(()=>{const i=document.querySelector('img.hava-p-foto');return i&&i.complete&&i.naturalWidth>0});const src=await f.getAttribute('src');if(!src.includes('hava-parcali'))throw new Error('yanlış foto '+src)});
await t('Sayfa fotoğrafları kırık değil',async()=>{for(const [l,f] of [['Hayvanlar','hayvanlar'],['Süt','sut'],['Finans','finans']]){await p.getByRole('link',{name:l,exact:true}).click();await p.waitForFunction((f)=>{const i=document.querySelector('img.banner-foto');return i&&i.src.includes(f)&&i.complete&&i.naturalWidth>0},f);if(await p.evaluate(()=>window.scrollY)!==0)throw new Error('üste kaydırılmadı')}await p.getByRole('link',{name:'Ana Panel'}).click()});
await p.locator('.hava-p').screenshot({path:S+'/h-kart.png'});
await t('Kurulum sihirbazı',async()=>{await p.goto('http://localhost:5199/kurulum');await p.getByLabel('İşletmenizin adı').fill('Karaketir Çiftliği');await p.getByRole('button',{name:'İleri'}).click();
  await p.getByLabel('İl',{exact:true}).selectOption('Ankara');await p.getByLabel('İlçe',{exact:true}).fill('Polatlı');await p.getByLabel('Köy / mahalle (isteğe bağlı)').fill('Yenice köyü');await p.getByRole('button',{name:'Konumu bul'}).click();
  await p.getByText('Bulundu: Yenice, Polatlı, Ankara').waitFor();await p.screenshot({path:S+'/k2.png'});await p.getByRole('button',{name:'İleri'}).click();
  await p.getByRole('button',{name:'Süt ve besi'}).click();await p.getByRole('button',{name:'İleri'}).click();
  await p.getByLabel('Süt tankı kapasitesi').fill('20');await p.getByRole('button',{name:'İleri'}).click();await p.getByText(/50 ile 100.000 litre/).waitFor();
  await p.getByLabel('Süt tankı kapasitesi').fill('2000');await p.getByRole('button',{name:'Kooperatif / birlik'}).click();await p.getByLabel(/Şu anki süt fiyatı/).fill('18,5');await p.screenshot({path:S+'/k3.png'});await p.getByRole('button',{name:'İleri'}).click();
  await p.getByRole('button',{name:'Yem bayisinden'}).click();await p.getByRole('button',{name:'İleri'}).click();
  await p.getByRole('heading',{name:'Kooperatif hesabı'}).waitFor();await p.getByLabel('Tutar').fill('5000');await p.getByRole('button',{name:'İleri'}).click();
  const oz=p.locator('.ozet');await oz.getByText('2.000 L').waitFor();await oz.getByText('Süt ve besi').waitFor();await oz.getByText(/5\.000,00 TL alacak/).waitFor();await p.screenshot({path:S+'/k3b.png'});
  await p.getByRole('button',{name:'Bitir'}).click();await p.getByRole('heading',{name:'İşletmeniz hazır'}).waitFor();await p.getByRole('button',{name:'Ana sayfaya git'}).click();await p.waitForURL(u=>u.pathname==='/');await p.getByText('Karaketir Çiftliği').first().waitFor()});
await t('İlçe merkezine düşüş',async()=>{await p.getByRole('link',{name:'Diğer'}).click();await p.locator('nav.menu').getByRole('button',{name:/^Ayarlar/}).click();await p.getByRole('button',{name:'Bütün ayarları göster'}).click();await p.getByText('Yenice köyü, Polatlı, Ankara').waitFor();await p.getByText('Süt ve besi').waitFor();await p.getByText('Yem bayisinden').waitFor();await p.locator('.card',{hasText:'Uygulama ve işletme'}).getByRole('button',{name:'Düzenle'}).click();
  await p.getByLabel('Köy / mahalle (isteğe bağlı)').fill('Olmayan');await p.getByRole('button',{name:'Konumu bul'}).click();await p.getByText(/ilçe merkezi kullanılacak/).waitFor();await p.screenshot({path:S+'/k4.png'})});
console.log(`${ok} geçti, ${fail} kaldı`,er.length?'HATA '+er.join('|'):'');await b.close()})();
