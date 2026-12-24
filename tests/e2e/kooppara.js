// Kooperatif depo, yem satışı, üye carisi ve tank doluluğu (Sürüm 3.94).
//  A) Deneme modu (vite :5199): Depo stoğu, cariye yem satışı, satış iptali, sayım, kritik seviye; Finans: cari listesi, ekstre,
//     tahsilat ve iptali, toplu kesinti, ödeme listesi "Ödendi işaretle"; çiftçi "Tank doluluğumu kooperatif görsün" deyince özette görünür.
//  B) Sahte Supabase (vite :5299, VITE_SUPABASE_URL=http://sahte.supabase.test VITE_SUPABASE_ANON_KEY=sahte):
//     38. dosya yokken Depo/Finans dosya adını söyler; işlevler doğru bilgilerle çağrılır; toplayıcı depo ve finans istemez.
// Kullanım: node tests/e2e/kooppara.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];
const koopGit=async(n,ad)=>{const l=n.getByRole('link',{name:ad});if(!(await l.isVisible()))await n.getByRole('button',{name:'Diğer'}).click();await l.click()};
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);let ok=0,fail=0;
const t=async(ad,fn)=>{try{await fn();ok++;console.log('✓',ad)}catch(e){fail++;console.log('✗',ad,e.message.split('\n')[0])}};
const iso=(d)=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const bugun=iso(new Date());const gecenAy=iso(new Date(new Date().getFullYear(),new Date().getMonth()-1,1)).slice(0,7);
/** "−₺19.709,00" → -19709 */
const sayi=(s)=>Number(String(s).replace(/[^\d,−-]/g,'').replace('−','-').replace(',','.'));

// ---------- A) Deneme ----------
{const c=await b.newContext({viewport:{width:1280,height:900}});const er=[];
await c.addInitScript(()=>{try{if(!sessionStorage.getItem('t_bas')){sessionStorage.setItem('t_bas','1');localStorage.clear();
  localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')}}catch{}});
const p=await c.newPage();p.setDefaultTimeout(10000);p.on('pageerror',e=>er.push(e.message));await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
const sekme=p.getByRole('navigation',{name:'Kooperatif bölümleri'});
const stok=async(ad)=>sayi(await p.locator('.depo-liste li',{hasText:ad}).locator('.stok b').innerText());
const bakiye=async(ad)=>sayi(await p.locator('.koop-cari tbody tr',{hasText:ad}).locator('td.bakiye b').innerText());
const finans=async()=>{await sekme.getByRole('link',{name:'Finans'}).click();await p.getByRole('heading',{name:'Cari hesaplar'}).waitFor();await p.locator('.koop-cari tbody tr').first().waitFor()};
const depo=async()=>{await koopGit(sekme,'Depo');await p.getByRole('heading',{name:'Depo'}).waitFor();await p.locator('.depo-liste li').first().waitFor()};
await p.goto('http://localhost:5199/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.getByRole('heading',{name:'Özet'}).waitFor();

await t('Deneme: Özet – izin veren üyelerin tank doluluğu en dolu üstte; eski kayıt uyarısı; süt alımında küçük gösterge',async()=>{const k=p.locator('.koop-tank-kart');
  await k.getByText('1 tank dolmak üzere').waitFor();if(!/Mustafa Çelik/.test(await k.locator('.tank-liste li').first().innerText()))throw new Error('sıra: '+await k.locator('.tank-liste li').first().innerText());
  if(await k.getByRole('meter',{name:'Mustafa Çelik tank doluluğu'}).getAttribute('aria-valuenow')!=='91')throw new Error('yüzde');
  if(!/güncel olmayabilir/.test(await k.locator('li',{hasText:'Ali Öztürk'}).innerText()))throw new Error('eski uyarısı yok');
  if(await k.locator('li',{hasText:'Ahmet Yılmaz'}).count())throw new Error('izin vermeyen üye görünüyor');if(S)await k.screenshot({path:S+'/kooppara-tank.png'});
  await sekme.getByRole('link',{name:'Süt alımı'}).click();await p.locator('.koop-tablo tbody tr',{hasText:'Mustafa Çelik'}).locator('.tank-rozet').waitFor();
  if(await p.locator('.koop-tablo tbody tr',{hasText:'Ahmet Yılmaz'}).locator('.tank-rozet').count())throw new Error('Ahmet rozeti')});

let s0=0,b0=0,tutar=0;
await t('Deneme: cariye yem satışı stoğu düşürür ve üyenin bakiyesine yazılır',async()=>{await finans();b0=await bakiye('Ayşe Demir');await depo();s0=await stok('Süt yemi 19 protein');
  if(!(s0>0))throw new Error('stok '+s0);if(S)await p.screenshot({path:S+'/kooppara-depo.png'});
  await p.getByRole('button',{name:'Yem sat'}).first().click();const d=p.locator('.sheet.show');await d.getByLabel('Üye',{exact:true}).selectOption({label:'103 – Ayşe Demir (Karapınar)'});
  await d.getByLabel(/^Miktar/).fill('10');tutar=sayi(await d.locator('.koop-tutar b').innerText());if(tutar!==7850)throw new Error('tutar '+tutar);
  await d.getByRole('button',{name:'Satışı kaydet'}).click();await p.getByText(/Ayşe Demir: 10 torba Süt yemi 19 protein satıldı/).waitFor();await p.waitForTimeout(300);
  if(await stok('Süt yemi 19 protein')!==s0-10)throw new Error('stok '+await stok('Süt yemi 19 protein'));
  await finans();if(await bakiye('Ayşe Demir')!==Math.round((b0-tutar)*100)/100)throw new Error('bakiye '+b0+' → '+await bakiye('Ayşe Demir'))});

await t('Deneme: satış gerekçeyle iptal edilir; stok ve cari geri döner',async()=>{await depo();await p.getByRole('button',{name:'Satışlar'}).click();
  await p.locator('.depo-satislar button',{hasText:'Ayşe Demir'}).first().click();const d=p.locator('.sheet.show');await d.getByLabel('İptal gerekçesi').fill('Yanlış üye');
  await d.getByRole('button',{name:'Satışı iptal et'}).click();await p.getByText('Satış iptal edildi').waitFor();await p.waitForTimeout(300);
  await p.getByRole('button',{name:'Stok'}).click();if(await stok('Süt yemi 19 protein')!==s0)throw new Error('stok dönmedi');
  await finans();if(await bakiye('Ayşe Demir')!==b0)throw new Error('cari dönmedi')});

await t('Deneme: sayım farkı gösterilir, stok sayılan miktara iner; kritik seviye "Azaldı" yapar',async()=>{await depo();
  await p.getByRole('button',{name:'Süt yemi 19 protein stok ayrıntısı'}).click();const d=p.locator('.sheet.show');await d.getByRole('button',{name:'Sayım'}).click();
  const f=p.locator('.sheet.show',{has:p.getByLabel(/Sayılan miktar/)});await f.getByLabel(/Sayılan miktar/).fill(String(s0-3));await f.getByText(/fark −3 torba/).waitFor();
  await f.getByRole('button',{name:'Kaydet',exact:true}).click();await p.getByText(/sayımı kaydedildi/).waitFor();await p.waitForTimeout(400);
  const k=p.locator('.sheet.show',{has:p.locator('#d_kritik')});await k.getByLabel(/Kritik seviye/).fill(String(s0));await k.getByRole('button',{name:'Kaydet',exact:true}).click();await p.getByText(/Kritik seviye: /).waitFor();
  if(S)await k.screenshot({path:S+'/kooppara-kalem.png'});await p.keyboard.press('Escape');await p.waitForTimeout(300);
  if(await stok('Süt yemi 19 protein')!==s0-3)throw new Error('stok '+await stok('Süt yemi 19 protein'));
  if(!/Azaldı/.test(await p.locator('.depo-liste li',{hasText:'Süt yemi 19 protein'}).innerText()))throw new Error('Azaldı yok')});

await t('Deneme: Finans – borçlu süzgeci; ekstrede tahsilat bakiyeyi artırır, kayıt gerekçeyle iptal edilir',async()=>{await finans();
  await p.getByRole('button',{name:'Borçlu'}).click();const L=await p.locator('.koop-cari tbody tr').allInnerTexts();if(!L.length||L.some(x=>!/−₺/.test(x)))throw new Error('borçlu süzgeci: '+L.join(' / '));
  await p.getByRole('button',{name:'Hepsi'}).click();const b=await bakiye('Ayşe Demir');await p.locator('.koop-cari tbody tr',{hasText:'Ayşe Demir'}).click();
  const d=p.locator('.sheet.show');await d.getByText('Ayşe Demir – hesap').waitFor();await d.getByRole('button',{name:'Tahsilat al'}).click();
  const f=p.locator('.sheet.show');await f.getByLabel('Tutar').fill('500');await f.getByRole('button',{name:'Kaydet',exact:true}).click();await p.getByText(/Ayşe Demir: tahsilat kaydedildi \(₺500,00\)/).waitFor();
  await p.waitForTimeout(300);const e=p.locator('.sheet.show');if(sayi(await e.locator('.koop-bakiye b, .koop-bakiye .val').first().innerText())!==b+500)throw new Error('bakiye artmadı');
  const satir=e.locator('.koop-ekstre li',{hasText:'Tahsilat'}).first();await satir.getByRole('button',{name:'Kaydı iptal et'}).click();await satir.getByLabel('İptal gerekçesi').fill('Yanlış girildi');
  await satir.getByRole('button',{name:'İptal et'}).click();await p.getByText('Tahsilat kaydı iptal edildi').waitFor();await e.getByText(/İptal: Yanlış girildi/).waitFor();
  if(S)await e.screenshot({path:S+'/kooppara-ekstre.png'});await p.keyboard.press('Escape');await p.waitForTimeout(300);if(await bakiye('Ayşe Demir')!==b)throw new Error('iptal bakiyeyi geri almadı')});

await t('Deneme: bütün aktif üyelere kesinti tek seferde yazılır; devreden bakiye ikinci kez girilemez',async()=>{const b=await bakiye('Mehmet Kaya');
  await p.getByRole('button',{name:'Kayıt ekle'}).click();const f=p.locator('.sheet.show');await f.getByLabel('Kayıt türü').selectOption('kesinti');await f.getByLabel('Üye',{exact:true}).selectOption('*');
  await f.getByLabel('Üye başı tutar').fill('100');await f.getByLabel('Açıklama').fill('Süt analiz kesintisi');await f.getByRole('button',{name:'Kaydet',exact:true}).click();
  await p.getByText(/^1\d üyeye kesinti yazıldı/).waitFor();await p.waitForTimeout(300);if(await bakiye('Mehmet Kaya')!==b-100)throw new Error('kesinti yazılmadı');
  await p.locator('.koop-cari tbody tr',{hasText:'Ayşe Demir'}).click();await p.locator('.sheet.show').getByText('Ayşe Demir – hesap').waitFor();
  if(await p.locator('.sheet.show').getByRole('button',{name:'Devreden bakiye'}).count())throw new Error('ikinci devreden düğmesi');
  const [dl]=await Promise.all([p.waitForEvent('download'),p.locator('.sheet.show').getByRole('button',{name:'İndir'}).click()]);if(!/^cari-ekstre-103-\d{4}-\d\d-\d\d\.xlsx$/.test(dl.suggestedFilename()))throw new Error(dl.suggestedFilename());
  await p.keyboard.press('Escape');await p.waitForTimeout(300)});

await t('Deneme: Ödeme listesi – geçen ayın ödenecekleri; "Ödendi işaretle" cariye ödeme yazar, liste sıfırlanır; Excel',async()=>{
  await p.getByRole('navigation',{name:'Finans bölümleri'}).getByRole('link',{name:'Ödeme listesi'}).click();await p.getByRole('heading',{name:'Ödeme listesi'}).waitFor();
  if(await p.getByLabel('Ay',{exact:true}).inputValue()!==gecenAy)throw new Error('ay '+await p.getByLabel('Ay',{exact:true}).inputValue());const top=sayi(await p.locator('.koop-odeme tfoot td').last().innerText());if(!(top>0))throw new Error('toplam '+top);
  const [dl]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name:"Excel'e indir"}).click()]);if(dl.suggestedFilename()!==`kooperatif-odeme-listesi-${gecenAy}.xlsx`)throw new Error(dl.suggestedFilename());
  await p.getByRole('button',{name:'Ödendi işaretle'}).click();const o=p.locator('.sheet.show');if(!(await o.getByLabel('Açıklama').inputValue()).includes('süt ödemesi'))throw new Error('açıklama');
  await o.getByRole('button',{name:'Ödendi olarak kaydet'}).click();await p.getByText(/üyenin ödemesi kaydedildi/).waitFor();await p.waitForTimeout(400);
  if(sayi(await p.locator('.koop-odeme tfoot td').last().innerText())!==0)throw new Error('sıfırlanmadı');if(S)await p.screenshot({path:S+'/kooppara-odeme.png',fullPage:true})});

await t('Deneme: üye detayındaki "Cari hesabı ve ekstresi" Finans\'ta üyenin ekstresini açar',async()=>{await sekme.getByRole('link',{name:'Üyeler'}).click();
  await p.locator('.koop-uyeler button',{hasText:'Ahmet Yılmaz'}).click();await p.locator('.sheet.show').getByRole('button',{name:'Cari hesabı ve ekstresi'}).click();
  await p.waitForURL(/\/kooperatif\/finans\?uye=u1/);await p.locator('.sheet.show').getByText('Ahmet Yılmaz – hesap').waitFor();await p.keyboard.press('Escape')});

await t('Deneme (4.33): cari başlangıcı değişince önce bakiyelere etkisi gösterilir; Vazgeç değiştirmez',async()=>{await finans();
  const not=await p.locator('.note',{hasText:'tarihinde başlıyor'}).innerText();await p.getByRole('button',{name:'Başlangıcı değiştir'}).click();const d=p.locator('.sheet.show');
  const ilk=new Date();const buAy1=iso(new Date(ilk.getFullYear(),ilk.getMonth(),1));await d.getByLabel('Başlangıç tarihi').fill(buAy1);
  await d.getByRole('button',{name:'Devam'}).click();const o=d.getByRole('alertdialog',{name:'Başlangıç değişikliği onayı'});await o.waitFor();const ot=await o.innerText();
  if(!/olsun mu\?/.test(ot)||!/üyenin bakiyesi değişir|değişiklik olmaz/.test(ot))throw new Error('onay: '+ot);if(S)await d.screenshot({path:S+'/kooppara-baslangic-onay.png'});
  await o.getByRole('button',{name:'Vazgeç'}).click();await d.getByRole('button',{name:'Devam'}).waitFor();await p.keyboard.press('Escape');
  if(await p.locator('.note',{hasText:'tarihinde başlıyor'}).innerText()!==not)throw new Error('vazgeç değiştirdi')});
if(er.length)console.log('HATA',er.join('|'));await c.close();}

// ---------- A2) Deneme: çiftçi tarafı tank paylaşımı (aynı sekmede kooperatif paneline geçilir) ----------
{const p=await b.newPage({viewport:{width:390,height:844}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
const menu=async(ad)=>{await p.getByRole('link',{name:'Diğer'}).click();await p.locator('.menu button',{hasText:ad}).first().click()};
const git=async(u)=>{await p.evaluate(u=>{history.pushState({},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(400)};
await p.goto('http://localhost:5199/giris');await p.evaluate(()=>{localStorage.setItem('agrovia_tercih_koopRehber','kapali')});await p.getByText('Örnek verilerle incele').click();await p.waitForTimeout(600);
await t('Deneme: çiftçi "Tank doluluğumu kooperatif görsün" deyince kooperatif özetinde görünür, kapatınca kaybolur',async()=>{await menu('Ayarlar');await p.getByRole('button',{name:'Bütün ayarları göster'}).click();const k=p.locator('.card',{hasText:'Kooperatifim'});
  await k.getByLabel('Davet kodu').fill('k7m-4px');await k.getByRole('button',{name:'Kooperatife bağlan'}).click();await k.getByText('Bağlı').waitFor();
  const a=k.getByRole('switch',{name:/Tank doluluğumu kooperatif görsün/});if(await a.getAttribute('aria-checked')!=='false')throw new Error('başta açık');
  await a.click();await p.getByText('Kooperatif artık tank doluluğunuzu görüyor').waitFor();await k.getByText(/\(tank doluluğu dışında\)/).waitFor();if(S)await k.screenshot({path:S+'/kooppara-ciftci.png'});
  await git('/kooperatif');const kart=p.locator('.koop-tank-kart');await kart.locator('li',{hasText:'Ahmet Yılmaz'}).waitFor();
  await git('/ayarlar?bolum=hepsi');await p.locator('.card',{hasText:'Kooperatifim'}).getByRole('switch',{name:/Tank doluluğumu kooperatif görsün/}).click();await p.getByText('Tank doluluğunuz artık kooperatifle paylaşılmıyor').waitFor();
  await git('/kooperatif');await kart.waitFor();await p.waitForTimeout(300);if(await kart.locator('li',{hasText:'Ahmet Yılmaz'}).count())throw new Error('kapatınca hâlâ görünüyor')});
if(er.length)console.log('HATA',er.join('|'));await p.close();}

// ---------- B) Sahte Supabase ----------
const U={id:'00000000-0000-4000-8000-0000000000e2',email:'mudur@koop.test',aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{}};
const UYELER=[{id:'u1',uye_no:'101',ad:'Ahmet Yılmaz',telefon:null,koy:'Yeşilova',aktif:true,farm_id:'f1',davet_kodu:'AAA-111',toplayici_id:'c1'},
  {id:'u2',uye_no:'102',ad:'Mehmet Kaya',telefon:null,koy:'Yeşilova',aktif:true,farm_id:null,davet_kodu:'AAA-112',toplayici_id:'c1'},
  {id:'u3',uye_no:'103',ad:'Ayşe Demir',telefon:null,koy:'Karapınar',aktif:true,farm_id:'f3',davet_kodu:'AAA-113',toplayici_id:null}];
const EKSIK=['koop_depo_ozet','koop_finans','koop_uye_tanklari'];
const sayfa=async({bilgi,para=true,ctx=null,ortak=null})=>{const p=ctx?await ctx.newPage():await b.newPage({viewport:{width:1280,height:900}});p.setDefaultTimeout(10000);const er=[];p.on('pageerror',e=>er.push(e.message));
  const kayit=ortak||{rpc:{},cagri:[]};
  await p.route('https://api.open-meteo.com/**',r=>r.fulfill({status:503}));
  await p.route('http://sahte.supabase.test/**',async(r)=>{const u=new URL(r.request().url());const m=r.request().method();const tek=(r.request().headers()['accept']||'').includes('pgrst.object');
    const js=(x,s=200)=>r.fulfill({status:s,contentType:'application/json',body:JSON.stringify(x)});
    if(u.pathname.startsWith('/auth/v1/user'))return js(U);
    if(u.pathname==='/rest/v1/rpc/kooperatif_bilgisi')return js(bilgi);
    if(u.pathname==='/rest/v1/kooperatif_uyeleri'){const L=UYELER.filter(x=>bilgi.rol!=='personel'||x.toplayici_id==='c1');return js(tek?L[0]:L)}
    if(u.pathname==='/rest/v1/kooperatif_sut'){if(m!=='GET')return js([],201);return js([{uye_id:'u1',tarih:bugun,kg:42},{uye_id:'u1',tarih:gecenAy+'-10',kg:1000},{uye_id:'u2',tarih:gecenAy+'-11',kg:500}])}
    if(u.pathname==='/rest/v1/kooperatif_fiyatlari')return js([{ay:gecenAy+'-01',fiyat:19}]);
    if(u.pathname==='/rest/v1/kooperatif_yem_fiyatlari')return js([{id:'a1',kooperatif_id:'k1',ad:'Süt yemi',urun:'sut_yemi',birim:'torba',torba_kg:50,fiyat:780,onceki_fiyat:null,guncelleme:new Date().toISOString(),aktif:true,sira:1}]);
    if(u.pathname==='/rest/v1/rpc/koop_calisanlar')return js([]);
    if(u.pathname.startsWith('/rest/v1/rpc/')){const fn=u.pathname.slice(13);kayit.cagri.push(fn);let g=null;try{g=r.request().postDataJSON()}catch{}(kayit.rpc[fn]=kayit.rpc[fn]||[]).push(g);
      if(!para&&EKSIK.includes(fn))return js({code:'PGRST202',message:`Could not find the function public.${fn}(p_koop) in the schema cache`},404);
      if(fn==='koop_sut_toplama')return js('gunluk'); // 4.02: düzen seçilmiş
      if(fn==='koop_depo_ozet')return js([{yem_id:'a1',stok:40,kritik_stok:50,sayim_tarih:null,sayim_miktar:null,son_alis:bugun,son30_satis:30,hareket:5}]);
      if(fn==='koop_finans')return js({baslangic:gecenAy+'-01',baslangic_ayarli:true,cari:[{uye_id:'u1',tur:'yem',toplam:-780,adet:1,son:bugun}],sut:[{uye_id:'u1',ay:gecenAy,kg:1000},{uye_id:'u2',ay:gecenAy,kg:500}]});
      if(fn==='koop_uye_tanklari')return js(bilgi.rol==='personel'?[{uye_id:'u1',tank_l:450,kapasite_l:500,sayim_zamani:null,son_kayit:new Date().toISOString(),son_gun:bugun}]
        :[{uye_id:'u1',tank_l:450,kapasite_l:500,sayim_zamani:null,son_kayit:new Date().toISOString(),son_gun:bugun},{uye_id:'u3',tank_l:300,kapasite_l:1000,sayim_zamani:null,son_kayit:new Date().toISOString(),son_gun:bugun}]);
      if(fn==='koop_yem_sat')return js('s1');
      // Sürüm 5.2 (82. dosya): başka numarayla yazılmış aynı kayıt söylenir; yazılırsa cevap { durum, sonuc }
      const tekil=fn==='koop_cari_ekle_tekil';if(tekil){(kayit.rpc.koop_cari_ekle_tek=kayit.rpc.koop_cari_ekle_tek||[]).push(g);kayit.ozet=kayit.ozet||{}}
      if(tekil||fn==='koop_cari_ekle_tek'){kayit.islem=kayit.islem||{};if(kayit.ulasma){kayit.ulasma=false;return r.abort('connectionreset')}
        if((kayit.halef||{})[g.p_islem])return js({code:'22023',message:'Bu işlem numarası kapatılmış.'},400);const ilk=!kayit.islem[g.p_islem];
        const oz=JSON.stringify([g.p_koop,g.p_tur,g.p_tarih,g.p_aciklama,g.p_satirlar]);if(tekil&&ilk){const es=Object.keys(kayit.islem).find((i)=>kayit.ozet[i]===oz&&!g.p_bilinen.includes(i));if(es)return js({durum:'benzer',islem:es,zaman:new Date().toISOString()});kayit.ozet[g.p_islem]=oz}
        kayit.islem[g.p_islem]=(g.p_satirlar||[]).length;
        if(ilk&&kayit.cevapKaybi){kayit.cevapKaybi=false;return r.abort('connectionreset')}return js(tekil?{durum:'yazildi',sonuc:kayit.islem[g.p_islem]}:kayit.islem[g.p_islem])}
      if(fn==='koop_islem_sonuc'){const i=g.p_islem,n=(kayit.islem||{})[i];if(n)return js({islem:i,durum:'yazildi',sonuc:n});kayit.halef=kayit.halef||{};kayit.halef[i]=kayit.halef[i]||crypto.randomUUID();
        if(kayit.bosCevap){kayit.bosCevap=false;return js(null)}return js({islem:i,durum:'kapatildi',halef:kayit.halef[i]})}
      return js(null)}
    if(u.pathname==='/rest/v1/farm_members')return js(tek?null:[]);
    return js(tek?null:[])});
  await p.addInitScript((U)=>{localStorage.setItem('sb-sahte-auth-token',JSON.stringify({access_token:'x.y.z',refresh_token:'r',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+36000,user:U}));
    localStorage.setItem('agrovia_rehber_goruldu','1');localStorage.setItem('agrovia_tercih_koopRehber','kapali')},U);
  return {p,er,kayit}};
const git=async(p,yol)=>{await p.goto('http://localhost:5299'+yol);await p.getByRole('button',{name:'Şimdi değil'}).click({timeout:2500}).catch(()=>{})};
const bitir=async(s)=>{if(s.er.length)console.log('HATA',s.er.join('|'));await s.p.close()};
const sek=(s)=>s.p.getByRole('navigation',{name:'Kooperatif bölümleri'});
const YON={id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'yonetici',calisan_id:'c0',calisan_ad:'Ayşe Yönetici',ana:true};

let s=await sayfa({bilgi:YON,para:false});
await t('Sahte sunucu: 38. dosya yokken Depo ve Finans dosya adını söyler; özet ve süt alımı eskisi gibi',async()=>{const p=s.p;await git(p,'/kooperatif');
  await p.getByRole('heading',{name:'Özet'}).waitFor();for(let i=0;i<100&&!s.kayit.cagri.includes('koop_uye_tanklari');i++)await p.waitForTimeout(50);await p.locator('.koop-tank-kart').waitFor({state:'detached'});
  await koopGit(sek(s),'Depo');await p.getByText('20270106000001_kooperatif_para.sql').waitFor();
  await sek(s).getByRole('link',{name:'Finans'}).click();await p.getByText('20270106000001_kooperatif_para.sql').waitFor();
  await p.getByRole('button',{name:'Aylık hesaba git'}).click();await p.getByRole('heading',{name:'Aylık hesap'}).waitFor();
  await sek(s).getByRole('link',{name:'Süt alımı'}).click();await p.getByLabel('Ahmet Yılmaz süt (L)').waitFor();if(S)await p.screenshot({path:S+'/kooppara-ek-yok.png'})});
await bitir(s);

s=await sayfa({bilgi:YON});
await t('Sahte sunucu: yönetici – tank doluluğu, depo özeti; yem satışı ve tahsilat doğru bilgilerle gönderilir',async()=>{const p=s.p;await git(p,'/kooperatif');
  const k=p.locator('.koop-tank-kart');await k.getByText('1 tank dolmak üzere').waitFor();await k.locator('li',{hasText:'Ahmet Yılmaz'}).getByText('%90').waitFor();
  if(!s.kayit.rpc.koop_uye_tanklari||s.kayit.rpc.koop_uye_tanklari[0].p_koop!=='k1')throw new Error('tank isteği');
  await koopGit(sek(s),'Depo');const sat=p.locator('.depo-liste li',{hasText:'Süt yemi'});await sat.getByText('Azaldı').waitFor();if(sayi(await sat.locator('.stok b').innerText())!==40)throw new Error('stok');
  await p.getByRole('button',{name:'Yem sat'}).first().click();const d=p.locator('.sheet.show');await d.getByLabel('Üye',{exact:true}).selectOption({label:'101 – Ahmet Yılmaz (Yeşilova)'});
  await d.getByLabel(/^Miktar/).fill('3');await d.getByRole('button',{name:'Araçla götürüldü'}).click();await d.getByRole('button',{name:'Satışı kaydet'}).click();await p.getByText(/Ahmet Yılmaz: 3 torba Süt yemi satıldı/).waitFor();
  const g=s.kayit.rpc.koop_yem_sat[0];const bek={p_koop:'k1',p_uye:'u1',p_yem:'a1',p_miktar:3,p_birim_fiyat:780,p_tarih:bugun,p_odeme:'cari',p_teslim:'arac',p_aciklama:null};
  if(JSON.stringify(g)!==JSON.stringify(bek))throw new Error(JSON.stringify(g));
  await sek(s).getByRole('link',{name:'Finans'}).click();await p.getByRole('heading',{name:'Cari hesaplar'}).waitFor();
  const b=sayi(await p.locator('.koop-cari tbody tr',{hasText:'Ahmet Yılmaz'}).locator('td.bakiye b').innerText());if(b!==18220)throw new Error('bakiye '+b);
  await p.locator('.koop-cari tbody tr',{hasText:'Ahmet Yılmaz'}).click();await p.locator('.sheet.show').getByRole('button',{name:'Tahsilat al'}).click();
  const f=p.locator('.sheet.show');await f.getByLabel('Tutar').fill('250,5');await f.getByRole('button',{name:'Kaydet',exact:true}).click();await p.getByText(/tahsilat kaydedildi/).waitFor();
  const c=s.kayit.rpc.koop_cari_ekle_tek[0];if(!/^[0-9a-f-]{36}$/.test(c.p_islem)||c.p_koop!=='k1'||c.p_tur!=='tahsilat'||c.p_tarih!==bugun||JSON.stringify(c.p_satirlar)!==JSON.stringify([{uye_id:'u1',tutar:250.5}]))throw new Error(JSON.stringify(c))});
await t('Sürüm 4.93: ödeme yazılır ama cevap kaybolursa yeniden Kaydet önce sunucuya sorar; "Vazgeç" ikinci kez yazmaz ve izin sayılmaz (5.3), "Evet, yeni kayıt" yeni numarayla yazar',async()=>{const p=s.p;s.kayit.islem={};s.kayit.rpc.koop_cari_ekle_tek=[];const L=s.kayit.rpc.koop_cari_ekle_tek;
  const f=p.locator('.sheet.show'),soru=p.getByText(/önceki kaydınız sunucuya YAZILMIŞ: Tahsilat/);
  const ac=async()=>{await p.keyboard.press('Escape').catch(()=>{});await f.waitFor({state:'detached',timeout:3000}).catch(()=>{});if(!await f.getByRole('button',{name:'Tahsilat al'}).count())await p.locator('.koop-cari tbody tr',{hasText:'Ahmet Yılmaz'}).click();await f.getByRole('button',{name:'Tahsilat al'}).click();await f.getByLabel('Tutar').fill('99')};
  const kaydet=()=>f.getByRole('button',{name:'Kaydet',exact:true}).click(),bekleyen=()=>p.evaluate(()=>Object.entries(localStorage).filter(([k,v])=>k.startsWith('agrovia_islem_')&&!v.includes('"bitti"')).map(([k,v])=>k+v).join());
  await ac();s.kayit.cevapKaybi=true;await kaydet();await f.getByText(/kayıt yazılmış olabilir/).waitFor();if(S)await p.screenshot({path:S+'/kooppara-belirsiz.png'});
  const b=await bekleyen();if(!b.includes(L[0].p_islem)||/99|Ahmet/.test(b.replace(/[0-9a-f-]{36}|"zaman":\d+/g,'')))throw new Error('telefondaki iz: '+b);
  await kaydet();await soru.waitFor();if(S)await p.screenshot({path:S+'/kooppara-soru.png'});await p.getByRole('button',{name:'Vazgeç'}).last().click();await p.getByText(/Yeni kayıt yazılmadı/).waitFor();
  if(L.length!==1||Object.keys(s.kayit.islem).length!==1||await bekleyen())throw new Error('vazgeç: '+JSON.stringify(L)+await bekleyen());
  await ac();await kaydet();await soru.waitFor();if(L.length!==1)throw new Error('vazgeçten sonra sorulmadan gitti: '+JSON.stringify(L));
  s.kayit.cevapKaybi=true;await p.getByRole('button',{name:'Evet, yeni kayıt'}).click();await f.getByText(/kayıt yazılmış olabilir/).waitFor();await kaydet();await soru.waitFor();await p.getByRole('button',{name:'Evet, yeni kayıt'}).click();await p.getByText(/tahsilat kaydedildi/).last().waitFor();
  if(L.length!==3||new Set(L.map((x)=>x.p_islem)).size!==3||await bekleyen())throw new Error('yeni kayıt: '+JSON.stringify(L))});
await bitir(s);

for(const sirali of [false,true])await t((sirali?'Sürüm 4.97: birinci sekme yeniden gönderip bitirdikten sonra ikincide Kaydet: ikinci ödeme yazılmaz, sorulur':'Sürüm 4.97: sunucuya ulaşmamış ödeme iki sekmeden yeniden gönderilir: tek ödeme yazılır; boş cevapta hiçbir şey gönderilmez'),async()=>{const ctx=await b.newContext({viewport:{width:1280,height:900}});
  const A=await sayfa({bilgi:YON,ctx}),B=await sayfa({bilgi:YON,ctx,ortak:A.kayit}),K=A.kayit;K.islem={};
  const ac=async(p)=>{await git(p,'/kooperatif/finans');await p.locator('.koop-cari tbody tr',{hasText:'Ahmet Yılmaz'}).click();const f=p.locator('.sheet.show');await f.getByRole('button',{name:'Tahsilat al'}).click();await f.getByLabel('Tutar').fill('500');return f};
  const fa=await ac(A.p),fb=await ac(B.p),kaydet=(f)=>f.getByRole('button',{name:'Kaydet',exact:true}).click();
  K.ulasma=true;await kaydet(fa);await fa.getByText(/kayıt yazılmış olabilir/).waitFor();
  K.bosCevap=true;await kaydet(fa);await fa.getByText(/sonucu sunucudan öğrenilemedi/).waitFor();if(K.rpc.koop_cari_ekle_tek.length!==1)throw new Error('boş cevapta gönderildi');if(S)await A.p.screenshot({path:S+'/kooppara-dogrulanamadi.png'});
  if(sirali){await kaydet(fa);await A.p.getByText(/tahsilat kaydedildi/).first().waitFor();await kaydet(fb);await B.p.getByText(/sunucuya YAZILMIŞ/).waitFor()}else await Promise.all([kaydet(fa),kaydet(fb)]);const son=(p)=>p.getByText(/tahsilat kaydedildi|sunucuya YAZILMIŞ/).first().waitFor();await Promise.all([son(A.p),son(B.p)]);
  if(Object.keys(K.islem).length!==1)throw new Error('yazılan ödeme: '+JSON.stringify(K.islem));
  if(A.er.length+B.er.length)throw new Error(A.er.concat(B.er).join('|'));await ctx.close()});
await t('Sürüm 5.1: iki sekmede aynı ödeme İLK KEZ aynı anda kaydedilir: tek ödeme yazılır, öteki sekmede sorulur',async()=>{const ctx=await b.newContext({viewport:{width:1280,height:900}});
  const A=await sayfa({bilgi:YON,ctx}),B=await sayfa({bilgi:YON,ctx,ortak:A.kayit}),K=A.kayit;K.islem={};
  const ac=async(p)=>{await git(p,'/kooperatif/finans');await p.locator('.koop-cari tbody tr',{hasText:'Ahmet Yılmaz'}).click();const f=p.locator('.sheet.show');await f.getByRole('button',{name:'Tahsilat al'}).click();await f.getByLabel('Tutar').fill('500');return f.getByRole('button',{name:'Kaydet',exact:true})};
  const ka=await ac(A.p),kb=await ac(B.p);await Promise.all([ka.click(),kb.click()]);const say=async(m)=>(await Promise.all([A.p,B.p].map((p)=>p.getByText(m).count()))).filter(Boolean).length;
  for(let i=0;i<100&&(await say(/tahsilat kaydedildi/))+(await say(/sunucuya YAZILMIŞ/))<2;i++)await A.p.waitForTimeout(50);
  if(Object.keys(K.islem).length!==1||await say(/sunucuya YAZILMIŞ/)!==1)throw new Error('yazılan ödeme: '+JSON.stringify(K.islem));
  if(A.er.length+B.er.length)throw new Error(A.er.concat(B.er).join('|'));await ctx.close()});

s=await sayfa({bilgi:{id:'k1',ad:'Test Kooperatifi',il:'Konya',ilce:'Ereğli',rol:'personel',calisan_id:'c1',calisan_ad:'Serkan Aksoy',ana:false}});
await t('Sahte sunucu: toplayıcı depo ve finans istemez; atandığı üyelerin tankını görür; Depo adresi özete döner',async()=>{const p=s.p;await git(p,'/kooperatif');
  await p.getByRole('heading',{name:'Merhaba Serkan'}).waitFor();await p.locator('.koop-tank-kart li',{hasText:'Ahmet Yılmaz'}).waitFor();
  if(s.kayit.rpc.koop_depo_ozet||s.kayit.rpc.koop_finans)throw new Error('istenmemesi gereken: '+s.kayit.cagri.join(','));
  if(await sek(s).getByRole('link',{name:'Depo'}).count()||await sek(s).getByRole('link',{name:'Finans'}).count())throw new Error('sekme görünüyor');
  await git(p,'/kooperatif/finans');await p.getByRole('heading',{name:'Merhaba Serkan'}).waitFor();await git(p,'/kooperatif/depo');await p.getByRole('heading',{name:'Merhaba Serkan'}).waitFor();
  if(s.kayit.rpc.koop_depo_ozet||s.kayit.rpc.koop_finans)throw new Error('sonradan istendi')});
await bitir(s);

console.log(`\n${ok} geçti, ${fail} kaldı`);await b.close();process.exit(fail?1:0)})();
