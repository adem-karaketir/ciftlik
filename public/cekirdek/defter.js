{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const nf=n=>(+n||0).toLocaleString('tr-TR',{maximumFractionDigits:2}),tl=n=>nf(n)+' TL',r2=n=>Math.round((n+Number.EPSILON)*100)/100;
const bugun=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-')};
const gun=s=>/^\d{4}-/.test(s||'')?s.split('-').reverse().join('.'):''; // tarihi bilinmeyen eski kayıtta teslim 'evet' yazar
const kucuk=s=>String(s||'').toLocaleLowerCase('tr');
// "2,5" ve "2.5" iki buçuktur; para alanında "1.250" bin iki yüz ellidir. Boş: null, hatalı: NaN
const oku=(s,para)=>{s=String(s).replace(/\s|TL|₺/gi,'');if(!s)return null;
 if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');else if(para&&/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');
 return /^\d+(\.\d*)?$|^\.\d+$/.test(s)?r2(+s):NaN};
const yaz=n=>n==null?'':String(n).replace('.',',');
let db,S=[],U=[],A=[],I=null,suz='hepsi',sil='',odeSec='',hazir={s:0,u:0,a:0};
let F=null; // açık form: {id,ad,not,tarih,tutar,elle,kg:{çeşitId:metin},eski:[kalem]}
const SUZ=[['hepsi','Hepsi',()=>true],['acik','Bitmeyenler',o=>!o.teslim||!o.odeme],['teslim','Teslim edilecek',o=>!o.teslim],['para','Parası alınacak',o=>!o.odeme],['bitti','Bitenler',o=>o.teslim&&o.odeme]];
const hata=e=>e?.code==='quota_exceeded'?'Kayıt alanı doldu, kaydedilemedi.':e?.code==='invalid_argument'?'Kaydedilemedi. Bu deftere yalnız sahibi yazabilir.':'Kaydedilemedi. İnternetini kontrol edip yeniden dene.';
let tt;const toast=(m,geri)=>{const t=$('toast');t.hidden=false;t.firstElementChild.textContent=m;const b=t.lastElementChild;b.hidden=!geri;b.onclick=()=>{t.hidden=true;geri()};clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,8000)};
const mesgul=new Set();
const is=async(id,fn,m,geri)=>{if(mesgul.has(id))return;mesgul.add(id);try{await fn();toast(m,geri)}catch(e){toast(hata(e))}finally{mesgul.delete(id)}};

function ciz(){
 if(!hazir.s||!hazir.u||!hazir.a)return;
 $('durum').hidden=true;$('liste').hidden=false;$('yeni').disabled=$('cesit').disabled=false;$('excel').hidden=!S.length;
 const top=(f,g)=>r2(S.filter(f).reduce((a,o)=>a+g(o),0)),kg=o=>o.kalem.reduce((a,k)=>a+k.kg,0),tu=o=>o.tutar||0;
 $('d1').textContent=tl(top(o=>!o.odeme,tu));$('d2').textContent=nf(top(o=>!o.teslim,kg))+' kg';$('d6').textContent=nf(top(o=>o.teslim,kg))+' kg';$('d5').textContent=nf(top(o=>o.teslim&&o.odeme,kg))+' kg'; // teslim edilmiş ve parası alınmış
 $('d3').textContent=tl(top(o=>o.odeme==='nakit',tu));$('d4').textContent=tl(top(o=>o.odeme==='iban',tu));
 const y={esc,nf,kucuk,gun,oku,yaz,bugun,db,is,toast,hata};window.stok(S,U,A,y);window.istatistik(S,U,A,y);
 $('adlar').innerHTML=[...new Set(S.map(o=>o.ad))].sort((a,b)=>a.localeCompare(b,'tr')).map(a=>`<option value="${esc(a)}">`).join('');
 const act=document.activeElement?.dataset?.k;
 $('suz').innerHTML=SUZ.map(([k,a,f])=>`<button data-k="f-${k}" data-f="${k}" aria-pressed="${k===suz}">${a} (${S.filter(f).length})</button>`).join('');
 const q=kucuk($('ara').value.trim()),L=S.filter(SUZ.find(x=>x[0]===suz)[2]).filter(o=>kucuk(o.ad).includes(q));
 $('ul').innerHTML=L.map(o=>{const b=(a,t,c='')=>`<button class="${c}" data-a="${a}" data-id="${esc(o.id)}" data-k="${a}-${esc(o.id)}">${t}</button>`;
  return `<li class="o"><div class="h"><b>${esc(o.ad)}</b><b>${o.tutar==null?'Tutar yok':tl(o.tutar)}</b></div>
<p class="i">${o.kalem.map(k=>esc(nf(k.kg)+' kg '+k.ad)).join(', ')}<small>${esc([gun(o.tarih),o.not].filter(Boolean).join(' · '))}</small></p>
<div class="row">${b('teslim','Teslimat: '+(o.teslim?'Evet':'Hayır'),o.teslim?'ev':'ha')}
${o.odeme?b('odegeri','Tahsilat: Evet, '+(o.odeme==='iban'?'IBAN':'nakit'),'ev'):odeSec===o.id?b('nakit','Nakit','main sec')+b('iban','IBAN','main sec')+b('odevaz','Vazgeç','plain'):b('ode','Tahsilat: Hayır','ha')}
${o.odeme?'':b('iban-m','IBAN paylaş')}<span class="sp">${sil===o.id?b('silevet','Evet, sil','main')+b('silvaz','Vazgeç','plain'):b('duzenle','Düzenle','plain')+b('sil','Sil','plain')}</span></div></li>`}).join('')||
 `<li class="empty">${S.length?'<b>Bu listede sipariş yok</b>':'<b>Henüz sipariş yok</b>'+(U.length?'“Yeni sipariş” ile ilkini yaz.':'Önce “Çeşitler ve fiyatlar” kısmından sattığın çekirdekleri ekle.')}</li>`;
 if(act)[...document.querySelectorAll('[data-k]')].find(e=>e.dataset.k===act)?.focus({preventScroll:true});
}
$('suz').onclick=e=>{const b=e.target.closest('button');if(b){suz=b.dataset.f;ciz()}};$('ara').oninput=ciz;
$('ul').onclick=e=>{const b=e.target.closest('button');if(!b)return;const o=S.find(x=>x.id===b.dataset.id);if(!o)return;const d=db.doc('siparisler/'+o.id),a=b.dataset.a;
 const degis=(yeni,eski,m)=>is(o.id,()=>d.update(yeni),m,()=>is(o.id,()=>d.update(eski),'Geri alındı'));
 if(a==='iban-m')return ibanMesaj(o);
 if(a==='teslim')return degis({teslim:o.teslim?'':bugun()},{teslim:o.teslim||''},o.ad+(o.teslim?': teslim işareti kaldırıldı':': teslim edildi'));
 if(a==='nakit'||a==='iban'){odeSec='';return degis({odeme:a,odemeTarih:bugun()},{odeme:'',odemeTarih:''},o.ad+': '+(a==='iban'?'IBAN':'nakit')+' ödeme alındı')}
 if(a==='odegeri')return degis({odeme:'',odemeTarih:''},{odeme:o.odeme,odemeTarih:o.odemeTarih},o.ad+': ödeme işareti kaldırıldı');
 if(a==='silevet'){sil='';const {id,...v}=o;if(F?.id===id)kapat();return is(id,()=>d.delete(),o.ad+' siparişi silindi',()=>is(id,()=>d.set(v),'Geri alındı'))}
 if(a==='duzenle')return ac({id:o.id,ad:o.ad,not:o.not||'',tarih:o.tarih,tutar:yaz(o.tutar),elle:true,kg:Object.fromEntries(o.kalem.map(k=>[k.cid,yaz(k.kg)])),eski:o.kalem});
 if(a==='ode'){odeSec=o.id;sil=''}if(a==='odevaz')odeSec='';if(a==='sil'){sil=o.id;odeSec=''}if(a==='silvaz')sil='';ciz();
 const n={ode:'nakit',odevaz:'ode',sil:'silvaz',silvaz:'sil'}[a];[...document.querySelectorAll('[data-k]')].find(x=>x.dataset.k===n+'-'+o.id)?.focus()};

// Sekmeler
function sekme(){const h=location.hash,i=h==='#istatistik',t=h==='#stok';$('ista').hidden=!i;$('stk').hidden=!t;$('sip').hidden=i||t;for(const [k,a] of [['sk1',!i&&!t],['sk2',i],['sk3',t]])a?$(k).setAttribute('aria-current','page'):$(k).removeAttribute('aria-current');if(hazir.s&&hazir.u&&hazir.a)ciz()}
addEventListener('hashchange',sekme);sekme();
$('ig').addEventListener('click',e=>{const b=e.target.closest('[data-borc]');if(b){suz='para';$('ara').value=b.dataset.borc;location.hash='siparis'}});

// IBAN mesajı
async function kopyala(t){try{await navigator.clipboard.writeText(t);return true}catch{const x=document.createElement('textarea');x.value=t;x.style.cssText='position:fixed;opacity:0';document.body.append(x);x.select();let ok=false;try{ok=document.execCommand('copy')}catch{}x.remove();return ok}}
async function ibanMesaj(o){if(!I?.iban){$('cesit').onclick();$('iban').focus();return toast('Önce IBAN bilgini yaz')}
 const t=[I.iban,'İsim: '+I.ad,'',...o.kalem.map(k=>nf(k.kg)+' kg '+k.ad),...(o.tutar==null?[]:['Toplam: '+tl(o.tutar)]),'','Afiyet olsun'].join('\n');
 toast(await kopyala(t)?o.ad+' için mesaj kopyalandı. Sohbete yapıştır.':'Mesaj kopyalanamadı.')}
$('iform').onsubmit=async e=>{e.preventDefault();const er=m=>{$('ierr').textContent=m;$('ierr').hidden=!m},n=$('iban').value.replace(/\s/g,'').toUpperCase(),ad=$('ibanad').value.trim();
 const mod=/^TR\d{24}$/.test(n)&&[...(n.slice(4)+n.slice(0,4))].map(c=>parseInt(c,36)).join('').split('').reduce((a,c)=>(a*10+ +c)%97,0);
 if(mod!==1)return er('IBAN hatalı görünüyor. TR ile başlayan 26 haneyi kontrol et.');if(!ad)return er('Hesaptaki ismi yaz.');er('');
 await is('iban',()=>db.doc('ayarlar/iban').set({iban:n.replace(/(.{4})(?=.)/g,'$1 '),ad}),'IBAN kaydedildi')};

// Sipariş formu
const satirlar=()=>{const e=F.eski||[];return [...U.map(u=>{const k=e.find(k=>k.cid===u.id);return k?{...u,fiyat:k.fiyat}:u}),...e.filter(k=>!U.some(u=>u.id===k.cid)).map(k=>({id:k.cid,ad:k.ad,fiyat:k.fiyat}))]};
function kgCiz(){$('kgler').innerHTML=satirlar().map((u,i)=>`<div class="kg" data-c="${esc(u.id)}"><span>${esc(u.ad)}<small>${u.fiyat==null?'Fiyat yazılmadı':'Kilosu '+tl(u.fiyat)}</small></span><button type="button" data-d="-0.5" aria-label="${esc(u.ad)} azalt">−</button><input id="kg${i}" inputmode="decimal" autocomplete="off" placeholder="kg" aria-label="${esc(u.ad)} kilo" value="${esc(F.kg[u.id]||'')}"><button type="button" data-d="0.5" aria-label="${esc(u.ad)} artır">+</button></div>`).join('')||'<p class="note">Henüz çeşit eklemedin. “Çeşitler ve fiyatlar” kısmından ekle.</p>'}
function hesap(){if(F.elle)return;let t=0,var_=false;for(const u of satirlar()){const k=oku(F.kg[u.id]||'');if(k>0){if(u.fiyat==null){t=null;break}t+=k*u.fiyat;var_=true}}
 F.tutar=t==null||!var_?'':yaz(r2(t));$('tutar').value=F.tutar}
function ac(f,odak=true){F=f;$('urunler').hidden=true;$('form').hidden=false;$('fb').textContent=f.id?'Siparişi düzenle':'Yeni sipariş';$('kaydet').textContent=f.id?'Değişikliği kaydet':'Siparişi kaydet';
 for(const k of['ad','not','tarih','tutar'])$(k).value=f[k];$('ferr').hidden=true;kgCiz();if(odak){$('form').scrollIntoView({block:'start'});$('ad').focus({preventScroll:true})}}
function kapat(){F=null;$('form').hidden=true}
$('yeni').onclick=()=>U.length?ac({ad:'',not:'',tarih:bugun(),tutar:'',elle:false,kg:{}}):$('cesit').onclick();
$('vazgec').onclick=kapat;
for(const k of['ad','not','tarih'])$(k).oninput=()=>F[k]=$(k).value;
$('tutar').oninput=()=>{F.tutar=$('tutar').value;F.elle=F.tutar.trim()!==''};
const kgYaz=(c,v)=>{F.kg[c]=v;if(F.id)F.elle=false;hesap()};
$('kgler').oninput=e=>kgYaz(e.target.closest('.kg').dataset.c,e.target.value);
$('kgler').onclick=e=>{const b=e.target.closest('button');if(!b)return;const r=b.closest('.kg'),i=r.querySelector('input'),n=Math.max(0,r2((oku(i.value)||0)+ +b.dataset.d));i.value=n?yaz(n):'';kgYaz(r.dataset.c,i.value)};
$('form').onsubmit=async e=>{e.preventDefault();const f=F,er=(m,el)=>{$('ferr').textContent=m;$('ferr').hidden=false;el?.focus()};
 const ad=f.ad.trim().replace(/\s+/g,' ');if(!ad)return er('Müşteri adını yaz.',$('ad'));
 const kalem=[];for(const u of satirlar()){const k=oku(f.kg[u.id]||'');if(Number.isNaN(k))return er(u.ad+' için kiloyu rakamla yaz, örneğin 2,5.');if(k>0)kalem.push({cid:u.id,ad:u.ad,kg:k,fiyat:u.fiyat??null})}
 if(!kalem.length)return er('En az bir çeşidin kilosunu yaz.',$('kg0'));
 const tutar=oku(f.tutar,true);if(Number.isNaN(tutar))return er('Tutarı rakamla yaz, örneğin 450.',$('tutar'));
 const v={ad,kalem,tutar,not:f.not.trim(),tarih:f.tarih||(f.id?'':bugun())};$('kaydet').disabled=true;
 try{if(f.id)await db.doc('siparisler/'+f.id).update(v);else{f.yeniId??=db.collection('siparisler').doc().id;await db.doc('siparisler/'+f.yeniId).set({...v,teslim:'',odeme:'',odemeTarih:'',zaman:Date.now()})}
  if(F===f)kapat();toast(ad+(f.id?': sipariş güncellendi':': sipariş kaydedildi'))}catch(x){er(hata(x))}finally{$('kaydet').disabled=false}};

// Çeşitler
function uCiz(){const box=$('ulist');if(box.contains(document.activeElement)&&document.activeElement.tagName==='INPUT')return;
 box.innerHTML=U.map((u,i)=>`<div class="pr" data-c="${esc(u.id)}"><label>Çeşit<input id="ua${i}" data-n="ad" maxlength="50" value="${esc(u.ad)}"></label><label>Kilosu (TL)<input id="uf${i}" data-n="fiyat" inputmode="decimal" value="${esc(yaz(u.fiyat))}"></label><button type="button" data-sil>Kaldır</button></div>`).join('')}
$('cesit').onclick=()=>{kapat();$('urunler').hidden=false;$('iban').value=I?.iban||'';$('ibanad').value=I?.ad||'';uCiz();$('urunler').scrollIntoView({block:'start'});$('uad').focus({preventScroll:true})};
$('ukapat').onclick=()=>$('urunler').hidden=true;
const uer=m=>{$('uerr').textContent=m;$('uerr').hidden=!m};
$('uform').onsubmit=async e=>{e.preventDefault();const ad=$('uad').value.trim(),fiyat=oku($('ufiyat').value,true),b=e.submitter||$('uform').querySelector('button');if(!ad)return uer('Çeşidin adını yaz.');if(Number.isNaN(fiyat))return uer('Fiyatı rakamla yaz, örneğin 180.');
 if(U.some(u=>kucuk(u.ad)===kucuk(ad)))return uer('Bu çeşit zaten var.');uer('');b.disabled=true;
 try{await db.collection('cesitler').add({ad,fiyat,zaman:Date.now()});$('uad').value=$('ufiyat').value='';$('uad').focus()}catch(x){uer(hata(x))}finally{b.disabled=false}};
$('ulist').onchange=e=>{const id=e.target.closest('.pr').dataset.c,n=e.target.dataset.n,u=U.find(x=>x.id===id);if(!u)return;const v=n==='ad'?e.target.value.trim():oku(e.target.value,true);
 if(n==='ad'?!v:Number.isNaN(v)){uer(n==='ad'?'Çeşidin adı boş olamaz.':'Fiyatı rakamla yaz, örneğin 180.');e.target.value=n==='ad'?u.ad:yaz(u.fiyat);return}uer('');
 is(id+n,()=>db.doc('cesitler/'+id).update({[n]:v}),u.ad+' güncellendi')};
$('ulist').onclick=e=>{if(!e.target.closest('[data-sil]'))return;const u=U.find(x=>x.id===e.target.closest('.pr').dataset.c);if(!u)return;const {id,...v}=u,d=db.doc('cesitler/'+id);is(id,()=>d.delete(),u.ad+' kaldırıldı',()=>is(id,()=>d.set(v),'Geri alındı'))};

// Excel (CSV)
$('excel').onclick=async()=>{const h=x=>{x=String(x??'');if(/^[=+\-@\t\r]/.test(x))x="'"+x;return '"'+x.replace(/"/g,'""')+'"'};
 const L=[['İsim','Çeşit','Kilo','Tutar','Teslimat','Tahsilat','Ödeme','Sipariş tarihi','Teslim tarihi','Ödeme tarihi','Not'],...S.flatMap(o=>o.kalem.map((k,n)=>[o.ad,k.ad,yaz(k.kg),n?'':yaz(o.tutar),o.teslim?'Evet':'Hayır',o.odeme?'Evet':'Hayır',{nakit:'N',iban:'İ'}[o.odeme]||'',gun(o.tarih),gun(o.teslim),gun(o.odemeTarih),o.not]))];
 try{window.dosyaIndir({filename:'cekirdek-siparisleri-'+bugun()+'.csv',data:'\ufeff'+L.map(r=>r.map(h).join(';')).join('\r\n')})}catch{toast('Dosya indirilmedi.')}};

async function basla(){db=await window.defterVeri;
 const uyar=m=>{$('durum').hidden=false;$('durum').textContent=m};
 const t=setTimeout(()=>uyar('Kayıtlara henüz ulaşılamadı. İnternetini kontrol et; bağlanınca kendiliğinden gelir.'),10000);
 const dinle=(c,k,f)=>db.collection(c).onSnapshot(s=>{if(s.metadata.fromCache&&s.empty&&!hazir[k])return;hazir[k]=1;f(s.docs.map(x=>({...x.data(),id:x.id})));
   if(hazir.s&&hazir.u&&hazir.a){clearTimeout(t);ciz()}},
  e=>{clearTimeout(t);uyar(e.message);$('yeni').disabled=$('cesit').disabled=true});
 dinle('siparisler','s',a=>S=a.filter(o=>Array.isArray(o.kalem)).sort((x,y)=>String(y.tarih).localeCompare(String(x.tarih))||(y.zaman||0)-(x.zaman||0)));
 dinle('alislar','a',a=>A=a.sort((x,y)=>String(y.tarih).localeCompare(String(x.tarih))||(y.zaman||0)-(x.zaman||0)));
 db.collection('ayarlar').onSnapshot(s=>{I=s.docs.find(x=>x.id==='iban')?.data()||null},()=>{});
 dinle('cesitler','u',a=>{const o=JSON.stringify(U);U=a.sort((x,y)=>(x.zaman||0)-(y.zaman||0));if(o!==JSON.stringify(U)){uCiz();if(F&&!$('kgler').contains(document.activeElement)){kgCiz();hesap()}}});
}
basla();
}
