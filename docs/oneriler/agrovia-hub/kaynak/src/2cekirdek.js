const F=/*FOTO*/{},IK=/*IKON*/{};
const ic=(n,s)=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"${s?` style="${s}"`:''}>${IK[n]||''}</svg>`;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const say=n=>Number(n).toLocaleString('tr-TR');
const $=(q,k=document)=>k.querySelector(q);
/* ---- Kalıcı durum: yalnız tercihler ve gönderilmemiş kayıtlar; şifre veya oturum anahtarı YOK ---- */
const ANAHTAR='agrovia_hub_onizleme_1';
const tercihBas=()=>({ac:'son',son:null,urunSon:{},goruldu:false});
let D={hesap:'adem',tema:'sistem',buyuk:false,duzen:'d2',t:{},kuyruk:[]};
try{D={...D,...JSON.parse(localStorage.getItem(ANAHTAR)||'{}')}}catch{}
if(!HESAP[D.hesap])D.hesap='adem';
const yaz=()=>{try{localStorage.setItem(ANAHTAR,JSON.stringify(D))}catch{}};
let sunucu=sunucuBas(),sim={cevrim:false,yavas:false,iptal:{},bitti:{},ek:{}},gunluk=[];
const T=(h=D.hesap)=>D.t[h]??(D.t[h]=tercihBas());
const H=()=>HESAP[D.hesap];
const kaydet=m=>{gunluk.unshift(m);gunluk.length=Math.min(gunluk.length,14)};
/* ---- Yetki: her açılışta yeniden sorulur, kartın görünmesi yetki sayılmaz ---- */
const uyelik=()=>{const u={...H().uye,...(sim.ek[D.hesap]||{})};for(const k in sim.iptal)if(k.startsWith(D.hesap+'|'))delete u[k.split('|')[1]];return u};
const rol=w=>uyelik()[w];
const alanlar=p=>Object.keys(uyelik()).filter(w=>ALAN[w].p===(p==='sense'?'farm':p));
const erisim=p=>{if(sim.bitti[D.hesap+'|'+p])return'abonelik';const e=H().erisim[p];if((e==='aktif'||e==='deneme')&&!alanlar(p).length)return'yetki';if(p==='farm'&&e==='yetki'&&alanlar(p).length)return'aktif';return e};
const girer=p=>p==='sense'||['aktif','deneme','beta'].includes(erisim(p));
const menu=(p,w)=>U(p).menu.filter(m=>{const k=m[3],r=rol(w),a=ALAN[w];return!k||(k==='sut'?a?.tur==='sut':k==='besi'?a?.tur==='besi':k==='kooperatif'?!!a?.koop:k==='para'?r==='sahip'||r==='yonetici':k==='yon'?r==='yonetici':true)});
/* ---- Yol: #/ürün/alan/sayfa/kayıt ---- */
const coz=h=>{const [p='hub',w='',s='',k='']=(h||'').replace(/^#\/?/,'').split('/').map(x=>{try{return decodeURIComponent(x)}catch{return''}});return{p:p||'hub',w,s,k}};
const yol=(p,w='',s='',k='')=>'#/'+[p,w,s,k].join('/').replace(/\/+$/,'');
let R=coz(location.hash),kapsam=0,kirli=false,kat=null,katAcan=null,katItti=false,yuk=null,sihir=null,sohbet=[],aiAcik=false;
const kapsamAd=r=>`${D.hesap}|${r.p}|${r.w}`;
const it=(u,degis)=>{try{history[degis?'replaceState':'pushState'](null,'',u)}catch{}};
/** İstenen yolu güncel yetkiye göre doğrular; yetki yoksa Ana Merkez veya durum ekranı */
function dogrula(r){
 if(['hub','hesap'].includes(r.p))return r;
 const u=U(r.p);if(!u)return coz('hub');
 if(!girer(r.p)){if(r.w&&r.w!=='durum'){tost('Bu alana erişimin yok. Ana Merkez açıldı.');kaydet('Erişim reddedildi: '+(ALAN[r.w]?'eski çalışma alanı':'bilinmeyen alan'));return coz('hub')}return{p:r.p,w:'durum',s:'',k:''}}
 if(r.p==='sense'){if(r.w&&r.w!=='-'&&!rol(r.w)){tost('Bu işletmeye erişimin yok.');kaydet('Erişim reddedildi: başka hesabın işletmesi');return coz('hub')}if(!r.w)return{...r,w:sonAlan('sense')||'-'};return r}
 if(r.w==='sec')return r;
 if(r.w==='durum')return{p:r.p,w:sonAlan(r.p)||'sec',s:'',k:''};
 if(!r.w){const w=sonAlan(r.p);return w?{...r,w}:{p:r.p,w:'sec',s:'',k:''}}
 if(!rol(r.w)||ALAN[r.w]?.p!==r.p){tost('Bu alana erişimin yok. Ana Merkez açıldı.');kaydet('Erişim reddedildi: bu hesabın üyesi olmadığı alan');return coz('hub')}
 if(r.s&&!menu(r.p,r.w).some(m=>m[0]===r.s)){tost('Bu bölüm senin rolüne açık değil.');return{...r,s:'',k:''}}
 return r}
/** Son geçerli çalışma alanı; tek alan varsa o; yoksa seçim ekranı */
function sonAlan(p){const l=alanlar(p),s=T().urunSon[p];if(l.includes(s))return s;if(l.length===1)return l[0];if(p==='sense')return l.find(w=>sunucu.cihaz[w]?.length)||l[0]||'';return''}
/** Tek geçiş kapısı: kaydedilmemiş form varsa sorar */
function gec(fn){if(!kirli)return fn();ac('dlg',()=>`<h2>Kaydedilmemiş bilgi var</h2><p class="mut" style="margin-top:.4rem">Yazdığın bilgi henüz kaydedilmedi. Çıkarsan silinir.</p><div class="dug"><button class="b" data-a="kapat">Forma dön</button><button class="b ikinci" data-a="yinede">Kaydetmeden çık</button></div>`,'Kaydedilmemiş bilgi var');bekleyenGecis=fn}
let bekleyenGecis=null;
function git(u,degis){gec(()=>uygula(coz(u),katItti||degis))}
function uygula(r,degis,gecmisten){
 kirli=false;katKapatDom();r=dogrula(r);const y=yol(r.p,r.w,r.s,r.k);
 if(gecmisten||degis)it(y,true);else if(y!==location.hash)it(y);
 katItti=false;const eski=kapsamAd(R);R=r;
 if(kapsamAd(R)!==eski){kapsam++;sihir=null;if(sohbet.length)kaydet('Agrovia AI konuşması kapatıldı (yeni kapsam)');sohbet=[];kaydet(`Ekran verisi temizlendi › ${kapsamYazi()}`)}
 if(U(R.p)&&R.w&&!['durum','sec'].includes(R.w)){const t=T();t.son={p:R.p,w:R.w};if(R.w!=='-')t.urunSon[R.p]=R.w}
 T().goruldu=true;yaz();yukle();window.scrollTo(0,0)}
const kapsamYazi=()=>R.p==='hub'?`${H().ad} · Ana Merkez`:R.p==='hesap'?`${H().ad} · Hesap`:`${H().ad} · ${U(R.p).displayName}${ALAN[R.w]?' · '+ALAN[R.w].ad:''}`;
/** Veri isteği benzetimi: cevap geldiğinde kapsam değişmişse sonuç yazılmaz */
let sonAnahtar='';
function yukle(){const a=kapsamAd(R);if(a===sonAnahtar||!ALAN[R.w]){sonAnahtar=a;yuk=null;return ciz()}
 sonAnahtar=a;const no=kapsam;const ad=ALAN[R.w].ad;yuk=no;ciz();
 setTimeout(()=>{if(no!==kapsam){kaydet(`Geç gelen cevap atıldı: ${ad}`);if(sim.yavas)tost(`${ad} cevabı geç geldi ve yok sayıldı.`);katYenile();return}yuk=null;ciz()},sim.yavas?3500:220)}
/* ---- Katmanlar: panel, telefonda alttan menü, pencere ---- */
function ac(tur,ici,ad){const yeni=!kat;if(yeni)katAcan=document.activeElement;kat={tur,ici,ad};katCiz();if(yeni){try{history.pushState({kat:1},'',location.hash||'#/hub');katItti=true}catch{katItti=false}}
 const o=$('#kat .pan [autofocus]')||$('#kat .pan');o?.focus({preventScroll:true})}
function katCiz(){$('#kat').innerHTML=`<div class="perde" data-a="kapat"></div><section class="pan ${kat.tur}" role="dialog" aria-modal="true" aria-label="${esc(kat.ad)}" tabindex="-1">${kat.tur==='dlg'?'':'<div class="tut" aria-hidden="true"></div>'}${kat.ici()}</section>`;$('#uyg').inert=true}
const katYenile=()=>{if(kat){const s=$('#kat .pan').scrollTop;katCiz();$('#kat .pan').scrollTop=s}};
function katKapatDom(){if(!kat)return;kat=null;aiAcik=false;bekleyenGecis=null;$('#kat').innerHTML='';$('#uyg').inert=false;if(katAcan?.isConnected)katAcan.focus({preventScroll:true})}
function kapat(){if(!kat)return;const i=katItti;katItti=false;katKapatDom();if(i)try{history.back()}catch{}}
addEventListener('popstate',()=>{if(kat){katItti=false;katKapatDom();return}
 const r=coz(location.hash);if(yol(r.p,r.w,r.s,r.k)===yol(R.p,R.w,R.s,R.k))return;
 if(kirli){it(yol(R.p,R.w,R.s,R.k));gec(()=>uygula(r,true));return}uygula(r,true,true)});
addEventListener('beforeunload',e=>{if(kirli)e.preventDefault()});
addEventListener('keydown',e=>{if(!kat)return;if(e.key==='Escape'){e.preventDefault();return kapat()}
 if(e.key==='Tab'){const l=[...$('#kat .pan').querySelectorAll('button:not(:disabled),input,select,a,summary')];if(!l.length)return;const i=l.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();l.at(-1).focus()}else if(!e.shiftKey&&i===l.length-1){e.preventDefault();l[0].focus()}}});
/* telefonda aşağı çekerek kapatma */
let sur=null;addEventListener('pointerdown',e=>{if(e.target.closest('.tut')){sur=e.clientY;try{e.target.setPointerCapture(e.pointerId)}catch{}}});
addEventListener('pointermove',e=>{if(sur!==null&&kat)$('#kat .pan').style.transform=`translateY(${Math.max(0,e.clientY-sur)}px)`});
addEventListener('pointerup',e=>{if(sur===null)return;const d=e.clientY-sur;sur=null;if(!kat)return;if(d>70)kapat();else $('#kat .pan').style.transform=''});
addEventListener('pointercancel',()=>{sur=null;if(kat)$('#kat .pan').style.transform=''});
let tz;function tost(m){const t=$('#tost');t.innerHTML=`<div class="tost">${esc(m)}</div>`;clearTimeout(tz);tz=setTimeout(()=>t.innerHTML='',4200)}
/* ---- Çevrimdışı kuyruk: her kayıt kendi hesabını, alanını ve tek seferlik kimliğini taşır ---- */
let kno=Date.now();const kimlik=()=>'k'+(kno++).toString(36);
function gonder(k){if(k.tur==='teslim'){if(sunucu.teslim.some(t=>t.id===k.id))return false;sunucu.teslim.push({...k.veri,id:k.id})}else if(k.tur==='sut'){const l=sunucu.sutKayit??=new Set();if(l.has(k.id))return false;l.add(k.id);sunucu.sut[k.alan][13]=k.veri.litre}return true}
function kaydiYaz(tur,alan,veri){const k={id:kimlik(),tur,alan,hesap:D.hesap,veri};kirli=false;
 if(sim.cevrim){D.kuyruk.push(k);yaz();tost('İnternet yok. Kayıt telefonda bekliyor.');kaydet(`Kuyruğa alındı: ${H().ad} · ${ALAN[alan].ad}`)}else{gonder(k);son=k;tost('Kaydedildi.')}return k}
let son=null;
function baglan(){sim.cevrim=false;const b=D.kuyruk;D.kuyruk=[];let n=0;for(const k of b){if(gonder(k)){n++;son=k}kaydet(`Gönderildi: ${HESAP[k.hesap]?.ad} · ${ALAN[k.alan]?.ad}`)}yaz();tost(n?`İnternet geldi. ${n} bekleyen kayıt kendi işletmesine gönderildi.`:'İnternet geldi. Bekleyen kayıt yok.')}
const bekleyen=w=>D.kuyruk.filter(k=>k.hesap===D.hesap&&k.alan===w);
/* ---- Açılış ---- */
function baslat(){const t=T();kirli=false;katKapatDom();katItti=false;
 if(!t.goruldu)return uygula(coz('hub'),true);
 if(t.ac==='son'&&t.son){const {p,w}=t.son;if(girer(p)&&(rol(w)||p==='sense'))return uygula({p,w,s:'',k:''},true);tost('Son açtığın alana artık erişimin yok. Ana Merkez açıldı.');kaydet('Açılış: eski alanın yetkisi yok, Ana Merkez');return uygula(coz('hub'),true)}
 if(U(t.ac)){if(girer(t.ac))return uygula(coz(t.ac),true);tost(`${U(t.ac).displayName} şu an açılamıyor. Ana Merkez açıldı.`)}
 uygula(coz('hub'),true)}
