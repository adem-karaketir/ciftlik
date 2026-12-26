// Telefonun geri tuşu ve geri kaydırma açık formu sormadan kapatmaz (Sürüm 5.30).
// Deneme modu (vite :5199). Kullanım: node tests/e2e/geritusu.js <ekran-görüntüsü-klasörü>
const {chromium}=require('playwright');const S=process.argv[2];let ok=0,bad=0;
(async()=>{const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);const U='http://localhost:5199';
const t=async(ad,f)=>{const c=await b.newContext({viewport:{width:428,height:845},isMobile:true,hasTouch:true});const p=await c.newPage();p.setDefaultTimeout(8000);const h=[];p.on('pageerror',e=>h.push(e.message));
  try{await f(p);if(h.length)throw new Error('sayfa hatası '+h[0]);ok++;console.log('✓',ad)}catch(e){bad++;console.log('✗',ad,e.message.split('\n')[0]);if(S)await p.screenshot({path:S+'/geritusu-hata.png'}).catch(()=>{})}await c.close()};
const say=(x,m)=>{if(!x)throw new Error(m)};
const yol=p=>new URL(p.url()).pathname+new URL(p.url()).search;
// Gerçek geri tuşu gibi: sayfanın yüklenmesi beklenmez
const geri=async p=>{await p.evaluate(()=>{history.back()});await p.waitForTimeout(600)};
const cift=async p=>{await p.goto(U+'/giris');await p.getByRole('button',{name:/Örnek verilerle|Deneme/}).first().click().catch(()=>{});await p.locator('.bugun-kart').waitFor()};
const koop=async p=>{await p.goto(U+'/giris');await p.getByText('Kooperatif panelini incele (örnek)').click();await p.locator('.koop-bekleyen .bg-satir').nth(3).waitFor()};
const git=async(p,u)=>{await p.evaluate(u=>{history.pushState({idx:(history.state?.idx??0)+1,key:'t'+Math.random()},'',u);dispatchEvent(new PopStateEvent('popstate'))},u);await p.waitForTimeout(400)};
const onay=p=>p.getByRole('dialog',{name:'Emin misiniz?'});const sut=p=>p.getByRole('dialog',{name:'Süt ekle'});
const sutAc=async p=>{await p.locator('main').getByRole('button',{name:'Süt ekle'}).first().click();await sut(p).waitFor();await p.waitForTimeout(150)};
await t('yazılmış formda geri: sorulur; soruda geri forma döndürür; yazılan durur; "Kapat, silinsin" kapatır',async p=>{await cift(p);await git(p,'/sut');await sutAc(p);
  const k=sut(p).getByLabel('Sabah',{exact:true});await k.fill('140');await geri(p);await onay(p).getByText(/kaydedilmedi/).waitFor();if(S)await p.screenshot({path:S+'/geritusu-soru.png'});
  await geri(p);await onay(p).waitFor({state:'detached'});say(await k.inputValue()==='140'&&yol(p)==='/sut','yazılan durmalı '+yol(p));
  await geri(p);await onay(p).getByRole('button',{name:'Forma dön'}).click();say(await k.inputValue()==='140','forma dön');
  await geri(p);await onay(p).getByRole('button',{name:'Kapat, silinsin'}).click();await sut(p).waitFor({state:'detached'});say(yol(p)==='/sut','sayfada kalmalı '+yol(p));
  await geri(p);say(yol(p)==='/','tek basışta önceki sayfa '+yol(p));say(await p.locator('.bugun-kart').isVisible(),'ana sayfa görünmeli')});
await t('hızlı üç geri basış yazılmış formu atlayamaz; ana sayfaya düşmez, bir kez sorulur',async p=>{await cift(p);await git(p,'/hayvanlar');await git(p,'/sut');await sutAc(p);const k=sut(p).getByLabel('Sabah',{exact:true});await k.fill('140');
  await p.evaluate(()=>{history.back();setTimeout(()=>history.back(),1);setTimeout(()=>history.back(),4)});await p.waitForTimeout(1200);say(yol(p)==='/sut'&&await onay(p).count()===1,yol(p));await onay(p).getByRole('button',{name:'Forma dön'}).click();say(await k.inputValue()==='140','yazılan durmalı');
  await p.evaluate(()=>history.go(-2));await p.waitForTimeout(500);await onay(p).getByRole('button',{name:'Kapat, silinsin'}).click();await sut(p).waitFor({state:'detached'});await geri(p);say(yol(p)==='/hayvanlar',yol(p))});
await t('boş formda geri: sorulmadan kapanır, sayfada kalır; kaydedilen formdan sonra geri önceki sayfaya gider',async p=>{await cift(p);await git(p,'/sut');await sutAc(p);await geri(p);await sut(p).waitFor({state:'detached'});say(!await onay(p).isVisible()&&yol(p)==='/sut',yol(p));
  await sutAc(p);await sut(p).getByLabel('Sabah',{exact:true}).fill('140');await sut(p).getByText('Bu ineklerin sütünü ayrı sağdım').click();await sut(p).getByRole('button',{name:/Kaydet/}).last().click();await p.waitForTimeout(600);if(await onay(p).isVisible()){await onay(p).locator('.grid2 .btn').last().click()}
  await sut(p).waitFor({state:'detached'});await geri(p);say(yol(p)==='/',yol(p))});
await t('?ekle=1 ile açılan hayvan formu: geri kapatır, bir daha açılmaz',async p=>{await cift(p);await git(p,'/hayvanlar?ekle=1');const D=p.getByRole('dialog').first();await D.waitFor();await p.waitForTimeout(200);say(yol(p)==='/hayvanlar',yol(p));
  await geri(p);await D.waitFor({state:'detached'});say(yol(p)==='/hayvanlar',yol(p));await geri(p);say(yol(p)==='/'&&!await D.isVisible(),yol(p))});
await t('formdan başka sayfaya geçiş bozulmaz: alt menü, geri, geri',async p=>{await cift(p);await git(p,'/sut');await sutAc(p);await sut(p).getByLabel('Kapat').click();await p.locator('nav a[href="/hayvanlar"]:visible').first().click();await p.waitForTimeout(300);say(yol(p)==='/hayvanlar',yol(p));
  await geri(p);say(yol(p)==='/sut',yol(p));await geri(p);say(yol(p)==='/',yol(p))});
await t('kooperatif: üye hesabı üstündeki ödeme formunda geri sorar, sonra hesap kapanır; kapanan hesap geri basınca açılmaz',async p=>{await koop(p);await git(p,'/kooperatif/finans');await git(p,'/kooperatif/finans?uye=u1');const H=p.getByRole('dialog',{name:/– hesap/}),D=p.getByRole('dialog',{name:'Üyeye ödeme'});
  await H.getByRole('button',{name:'Ödeme yap'}).click();const i=D.getByLabel('Tutar');await i.fill('1234');await geri(p);await onay(p).getByRole('button',{name:'Kapat, silinsin'}).click();await D.waitFor({state:'detached'});say(await H.isVisible(),'hesap açık kalmalı');
  await geri(p);await H.waitFor({state:'detached'});say(yol(p)==='/kooperatif/finans',yol(p));await geri(p);say(!await H.isVisible()&&yol(p)==='/kooperatif/finans','hesap yeniden açılmamalı '+yol(p));await geri(p);say(yol(p)==='/kooperatif',yol(p))});
console.log(`${ok} geçti, ${bad} kaldı`);await b.close();process.exit(bad?1:0)})();
