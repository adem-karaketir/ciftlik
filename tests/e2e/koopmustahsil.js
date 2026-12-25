// Müstahsil dökümü (Sürüm 5.22; deneme modu vite :5199, sahte Supabase vite :5299): oran girişi, hesap, Bağ-Kur kesilmeyen üye, cariye işleme (iki kez işlenmez),
// ödeme listesi uyarısı ve ödenecek tutarın azalması, iptal sonrası yeniden işleme, Excel, telefon ve büyük yazı taşması.
// Kullanım: node tests/e2e/koopmustahsil.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const fs=require('fs');const S=process.argv[2];
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;const er=[];
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;if(S)await p.screenshot({path:S+'/koopmustahsil-hata'+fail+'.png'});console.log('✗',ad,e.message.split('\n')[0])}};
const esit=(a,b,ad)=>{if(Math.abs(a-b)>0.011)throw new Error(`${ad}: ${a} ≠ ${b}`)};
const sayi=(s)=>Number(String(s).replace(/[^\d,−-]/g,'').replace('−','-').replace(',','.'));
const c=await b.newContext({viewport:{width:1280,height:900},acceptDownloads:true});
await c.addInitScript(()=>{try{if(!sessionStorage.getItem('t_bas')){sessionStorage.setItem('t_bas','1');localStorage.clear();
  localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}}catch{}});
const p=await c.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
const alt=(ad)=>p.getByRole('navigation',{name:'Finans bölümleri'}).getByRole('link',{name:ad}).click();
const d=p.locator('.sheet.show'),kutu=async(ad)=>sayi(await p.locator('.stat',{hasText:ad}).locator('.val').innerText());
const satir=(ad)=>p.locator('.koop-mustahsil tbody tr',{hasText:ad});
const odeme=async(ad)=>{await alt('Ödeme listesi');const h=p.locator('.koop-odeme tbody tr',{hasText:ad}).locator('td.bakiye b');await h.waitFor();return sayi(await h.innerText())};
await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.getByRole('heading',{name:'Özet'}).waitFor();
let once,kes;
await t('Oran girilmeden kesinti hesaplanmaz, Agrovia oran önermez, işleme düğmesi yok',async()=>{
  await p.getByRole('navigation',{name:'Kooperatif bölümleri'}).getByRole('link',{name:'Finans'}).click();once=await odeme('Ahmet Yılmaz');
  if(await p.getByText(/müstahsil kesintisi .* işlenmedi/).count())throw new Error('oran yokken uyarı');
  await alt('Müstahsil dökümü');await p.getByText('Henüz girilmedi').waitFor();esit(await kutu('Toplam kesinti'),0,'kesinti');
  if(await p.getByRole('button',{name:/carilere işle/}).count())throw new Error('düğme var');
  await p.getByRole('button',{name:'Oranları gir'}).click();for(const a of['Stopaj','Bağ-Kur','Borsa payı'])if(await d.getByLabel(a).inputValue())throw new Error('oran önerdi')});
await t('Boş ve 20 üstü oran reddedilir; kaydedilince liste hesaplanır',async()=>{
  await d.getByLabel('Stopaj').fill('25');await d.getByRole('button',{name:'Kaydet'}).click();await d.getByText('0 ile 20 arasında yazın.').waitFor();if(await d.getByText('Oranı yazın; kesilmiyorsa 0 yazın.').count()!==2)throw new Error('boş uyarısı');
  await d.getByLabel('Stopaj').fill('1');await d.getByLabel('Bağ-Kur').fill('2,5');await d.getByLabel('Borsa payı').fill('0');await d.getByRole('button',{name:'Kaydet'}).click();
  await p.getByText('Stopaj %1, Bağ-Kur %2,5').waitFor();if(await p.locator('.koop-mustahsil th',{hasText:'Borsa'}).count())throw new Error('0 oranlı sütun');
  const br=await kutu('Brüt');esit(await kutu('Üyelere net'),br-await kutu('Toplam kesinti'),'net');const h=await satir('Ahmet Yılmaz').locator('td').allInnerTexts();
  const x=sayi(h[3]);esit(sayi(h[4]),Math.round(x)/100,'stopaj');esit(sayi(h[5]),Math.round(x*2.5)/100,'bağkur');if(S)await p.screenshot({path:S+'/koopmustahsil-liste.png'})});
await t('Üyeden Bağ-Kur kesilmesin: yalnız o üyenin kesintisi değişir',async()=>{
  const k=await kutu('Toplam kesinti');const bk=sayi((await satir('Mehmet Kaya').locator('td').allInnerTexts())[5]);await satir('Mehmet Kaya').getByRole('button').click();await d.getByText('Net',{exact:true}).waitFor();
  await d.getByRole('checkbox').click();await d.getByText('Kesilmiyor').waitFor();if(S)await p.screenshot({path:S+'/koopmustahsil-uye.png'});await p.keyboard.press('Escape');
  await satir('Mehmet Kaya').getByText('Yok').waitFor();esit(await kutu('Toplam kesinti'),k-bk,'toplam')});
await t('Ödeme listesi, işlenmemiş kesintiyi hatırlatır',async()=>{await alt('Ödeme listesi');await p.getByText(/müstahsil kesintisi \d+ üyede henüz carilere işlenmedi/).waitFor();await p.getByRole('link',{name:'Müstahsil dökümünü açın.'}).click();await satir('Ahmet Yılmaz').waitFor()});
await t('Excel iner',async()=>{const [i]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:"Excel'e indir"}).click()]);if(!/^mustahsil-dokumu-\d{4}-\d\d\.xlsx$/.test(i.suggestedFilename())||fs.statSync(await i.path()).size<1500)throw new Error(i.suggestedFilename())});
await t('Vazgeçince yazılmaz; onaylanınca bir kez işlenir, oran kilitlenir',async()=>{
  const dg=p.getByRole('button',{name:/Kesintileri carilere işle/});await dg.click();await p.getByRole('dialog').getByRole('button',{name:'Vazgeç'}).click();await dg.waitFor();
  kes=sayi((await satir('Ahmet Yılmaz').locator('td').allInnerTexts())[4])+sayi((await satir('Ahmet Yılmaz').locator('td').allInnerTexts())[5]);
  await dg.click();await p.getByRole('dialog').getByRole('button',{name:'Evet, işle'}).click();await p.getByText(/üyenin kesintisi cariye işlendi/).waitFor();
  if(!(await p.getByRole('button',{name:'Bu ayın kesintileri carilere işlendi'}).isDisabled())||!(await p.getByRole('button',{name:'Değiştir'}).isDisabled()))throw new Error('açık kaldı')});
await t('Ödenecek tutar kesinti kadar azalır, uyarı kalkar',async()=>{esit(await odeme('Ahmet Yılmaz'),once-kes,'ödenecek');await p.waitForTimeout(400);if(await p.getByText(/henüz carilere işlenmedi/).count())throw new Error('uyarı durdu')});
await t('Sayfa yenilenince işlenmiş kalır',async()=>{await alt('Müstahsil dökümü');await p.reload();await p.getByRole('button',{name:'Bu ayın kesintileri carilere işlendi'}).waitFor();if(await p.getByText(/listeden farklı/).count())throw new Error('farklı uyarısı')});
await t('Süt fiyatı sonradan değişince carideki fark gösterilir; fiyat dönünce kalkar',async()=>{
  const ay=await p.getByLabel('Ay').inputValue();const fiyat=async(v)=>{await alt('Aylık hesap');await p.getByLabel('Ay').selectOption(ay);await p.getByLabel('Süt fiyatı (₺ / L)').fill(v);await p.getByRole('button',{name:'Kaydet'}).click();await p.locator('.koop-onay .btn.primary').click();await p.getByText(/süt fiyatı kaydedildi/).last().waitFor();await alt('Müstahsil dökümü');await satir('Ahmet Yılmaz').waitFor()};
  await fiyat('20');await p.getByText(/üyenin carideki kesintisi bu listeden farklı/).waitFor();await satir('Ahmet Yılmaz').getByText(/^Caride/).waitFor();await fiyat('19');await p.waitForTimeout(300);if(await p.getByText(/listeden farklı/).count())throw new Error('kaldı')});
await t('Ekstreden iptal edilen üye yeniden işlenebilir, ötekiler yeniden yazılmaz',async()=>{
  await satir('Ahmet Yılmaz').getByRole('button').click();if(!(await d.getByRole('checkbox').isDisabled()))throw new Error('Bağ-Kur seçimi açık');await d.getByRole('link',{name:'Hesap ekstresini aç'}).click();
  const s=p.locator('li,tr',{hasText:'Müstahsil kesintisi –'}).last();await s.waitFor();if(S)await p.screenshot({path:S+'/koopmustahsil-ekstre.png'});await s.getByRole('button',{name:/iptal/i}).click();
  await s.getByLabel('İptal gerekçesi').fill('oran yanlış');await s.getByRole('button',{name:'İptal et',exact:true}).click();await p.getByText('İptal: oran yanlış').first().waitFor();
  await p.goto('http://localhost:5199/kooperatif/finans/mustahsil');await p.getByRole('button',{name:'Kesintileri carilere işle (1 üye)'}).waitFor()});
await t('Bitmemiş ay işlenemez; fiyatı olmayan ayda yönlendirir',async()=>{await p.getByLabel('Ay').selectOption({index:0});await p.getByText(/süt fiyatı girilmemiş/).waitFor()});
await t('Yazdırma: dikey A4 genişliğinde Net sütunu kağıda sığar',async()=>{await p.getByLabel('Ay').selectOption({index:1});await satir('Ahmet Yılmaz').waitFor();await p.setViewportSize({width:700,height:1000});await p.emulateMedia({media:'print'});
  const f=await p.evaluate(()=>document.querySelector('.koop-mustahsil').getBoundingClientRect().right-innerWidth);await p.emulateMedia({media:null});if(f>0)throw new Error('taşma '+f)});
for(const [w,buyuk] of [[428,0],[360,0],[360,1]])await t(`Telefon ${w}${buyuk?' ve çok büyük yazı':''}: sayfa yana taşmaz`,async()=>{
  await p.setViewportSize({width:w,height:845});await p.getByLabel('Ay').selectOption({index:1});await satir('Ahmet Yılmaz').waitFor();if(buyuk)await p.evaluate(()=>{document.documentElement.dataset.yazi='cokbuyuk'});
  await p.waitForTimeout(300);if(S)await p.screenshot({path:S+`/koopmustahsil-${w}${buyuk?'b':''}.png`,fullPage:true});
  const f=await p.evaluate(()=>{const e=document.querySelector('.koop-mustahsil'),k=e.closest('.card'),v=[...document.querySelectorAll('.mus-kutu .val,.koop-altnav a')].map(x=>x.scrollWidth-x.clientWidth);return[document.documentElement.scrollWidth-document.documentElement.clientWidth,e.getBoundingClientRect().right-k.getBoundingClientRect().right,Math.max(0,...v)]});if(f.some(x=>x>1))throw new Error('taşma '+f)});

// ---------- B) Sahte Supabase (vite :5299) ----------
const iso=(x)=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0'),N=new Date();
const ay=iso(new Date(N.getFullYear(),N.getMonth()-1,1)).slice(0,7),ayson=iso(new Date(N.getFullYear(),N.getMonth(),0));
const U={id:'00000000-0000-4000-8000-0000000000e2',email:'mudur@koop.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const uye=(id,no,ad)=>({id,uye_no:no,ad,telefon:null,koy:'Yeşilova',aktif:true,farm_id:null,davet_kodu:'AAA-'+no,toplayici_id:null});
const sahte=async(o)=>{const p=await b.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));const K={istek:[],yaz:[]};
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async r=>{const u=new URL(r.request().url()),m=r.request().method(),y=u.pathname,tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',headers:{'access-control-expose-headers':'content-range',...(Array.isArray(x)?{'content-range':(x.length?'0-'+(x.length-1):'*')+'/'+x.length}:{})},body:JSON.stringify(x)});K.istek.push(y);
    if(m==='OPTIONS')return r.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'}});
    if(y.startsWith('/auth/v1/user'))return js(U);
    if(y.endsWith('/rpc/kooperatif_bilgisi'))return js({id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:o.rol||'yonetici',calisan_id:'c0',calisan_ad:'Ayşe',ana:true});
    if(y==='/rest/v1/kooperatif_uyeleri')return js([uye('u1','101','Ahmet Yılmaz'),uye('u2','102','Mehmet Kaya')]);
    if(y==='/rest/v1/kooperatif_fiyatlari')return js([{ay:ay+'-01',fiyat:20}]);
    if(y.startsWith('/rest/v1/kooperatif_mustahsil')){if(o.ekYok)return js({code:'PGRST205',message:"Could not find the table 'public.kooperatif_mustahsil_oran' in the schema cache"},404);
      if(m!=='GET'){K.yaz.push([y.split('/').pop(),r.request().postDataJSON()]);return js(null,201)}return js(y.endsWith('_oran')?[{ay:ay+'-01',stopaj:1,bagkur:2,borsa:0.125}]:[{uye_id:'u2',ay:ay+'-01',bagkur_yok:true}])}
    if(y==='/rest/v1/kooperatif_cari'){if(o.cariHata)return js({code:'57014',message:'canceling statement due to statement timeout'},500);K.sorgu=(K.sorgu||[]).concat(u.searchParams.get('aciklama'));return js(u.searchParams.get('tur')==='eq.kesinti'&&K.islendi?[{id:'c1',uye_id:'u1',tutar:-625},{id:'c2',uye_id:'u2',tutar:-112.5}]:[])}
    if(y.endsWith('/rpc/koop_finans'))return js({baslangic:o.baslangic||ay+'-01',baslangic_ayarli:true,cari:[],sut:[{uye_id:'u1',ay,kg:1000},{uye_id:'u2',ay,kg:500}]});
    if(y.endsWith('/rpc/koop_cari_ekle_tekil')){K.gonder=r.request().postDataJSON();if(o.cift)return js({code:'23505',message:'duplicate key value violates unique constraint "kooperatif_cari_mustahsil_tek"'},409);K.islendi=true;return js({durum:'yazildi',sonuc:2})}
    if(y.endsWith('/rpc/koop_sut_toplama'))return js('gunluk');if(y.includes('/rpc/koop_uye_tanklari')||y.endsWith('/rpc/koop_calisanlar'))return js([]);
    return js(tek||y.includes('/rpc/')?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')},U);
  await p.goto('http://localhost:5299/kooperatif/finans/mustahsil');await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:1500}).catch(()=>{});return{p,K}};
const isle=async(p)=>{await p.getByRole('button',{name:'Kesintileri carilere işle (2 üye)'}).click();await p.getByRole('dialog').getByRole('button',{name:'Evet, işle'}).click()};
await t('Sahte sunucu: 88. dosya yokken dosya adını söyler; ödeme listesi eskisi gibi çalışır',async()=>{const{p}=await sahte({ekYok:1});await p.getByText(/20270228000001_mustahsil_dokumu\.sql/).waitFor();
  await p.getByRole('link',{name:'Ödeme listesi'}).click();await p.locator('.koop-odeme tbody tr').first().waitFor();if(await p.getByText(/henüz carilere işlenmedi/).count())throw new Error('uyarı');await p.close()});
await t('Sahte sunucu: kesinti ayın son günüyle, doğru açıklama ve tutarla tek istekte gider',async()=>{const{p,K}=await sahte({});await isle(p);await p.getByText(/2 üyenin kesintisi cariye işlendi/).waitFor();await p.getByRole('button',{name:'Bu ayın kesintileri carilere işlendi'}).waitFor();
  const g=K.gonder;if(g.p_tur!=='kesinti'||g.p_tarih!==ayson||!/^Müstahsil kesintisi – \S+ \d{4}$/.test(g.p_aciklama)||JSON.stringify(g.p_satirlar)!==JSON.stringify([{uye_id:'u1',tutar:625},{uye_id:'u2',tutar:112.5}]))throw new Error(JSON.stringify(g));
  if(!K.sorgu.includes('eq.'+g.p_aciklama))throw new Error('sorgu '+K.sorgu);await p.close()});
await t('Sahte sunucu: başkası aynı anda işlediyse açık uyarı verilir, yazıldı denmez',async()=>{const{p}=await sahte({cift:1});await isle(p);await p.getByText(/müstahsil kesintisi bazı üyelere zaten yazılmış/).waitFor();if(await p.getByText(/cariye işlendi \(/).count())throw new Error('yazıldı dedi');await p.close()});
await t('Sahte sunucu: cari okunamazsa döküm ve işleme düğmesi gösterilmez',async()=>{const{p}=await sahte({cariHata:1});await p.getByRole('button',{name:'Yeniden dene'}).waitFor();if(await p.getByRole('button',{name:/carilere işle/}).count())throw new Error('düğme');await p.close()});
await t('Sahte sunucu: cari ay ortasında başladıysa eksik süt uyarısı çıkar',async()=>{const{p}=await sahte({baslangic:ay+'-15'});await p.getByText(/yalnız o günden sonraki sütü listededir/).waitFor();await p.close()});
await t('Sahte sunucu: süt toplayıcı döküme ulaşamaz, oran istenmez',async()=>{const{p,K}=await sahte({rol:'personel'});await p.waitForTimeout(1200);if(/mustahsil/.test(p.url())||K.istek.some(x=>/mustahsil|koop_finans/.test(x)))throw new Error(p.url());await p.close()});
if(er.length){fail++;console.log('✗ sayfa hataları',er)}
console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
