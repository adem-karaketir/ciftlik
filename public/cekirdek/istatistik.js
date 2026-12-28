// İstatistik sekmesi. Kayıtları defter.js verir; burada yalnız hesap ve çizim vardır, hiçbir şey kaydedilmez.
{
const $=i=>document.getElementById(i),AR=[['hepsi','Tümü'],['ay','Bu ay'],['hafta','Son 7 gün']];
let aralik='hepsi',son;
const iso=d=>[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
const once=n=>{const d=new Date();return iso(new Date(d.getFullYear(),d.getMonth(),d.getDate()-n))};
const topla=(L,f)=>L.reduce((a,x)=>a+f(x),0);

// Halka: parçalar arası 2 birim boşluk; değerler yanda yazıldığı için renk tek başına anlam taşımaz
function halka(ad,P,birim,{esc,nf}){const T=topla(P,p=>p.v),R=70,C=2*Math.PI*R,D=P.filter(p=>p.v>0);let x=0;
 // Yüzdeler toplamda tam 100 etsin: kalan puanlar küsuratı en büyük olanlara verilir
 const Y=new Map(P.map(p=>[p,T?Math.floor(p.v/T*100):0]));if(T)[...P].sort((a,b)=>b.v/T*100%1-a.v/T*100%1).slice(0,100-topla(P,p=>Y.get(p))).forEach(p=>Y.set(p,Y.get(p)+1));
 return `<div class="hk"><svg viewBox="0 0 200 200" role="img" aria-label="${esc(ad+': '+P.map(p=>p.ad+' '+nf(p.v)+' '+birim+', yüzde '+Y.get(p)).join('; '))}"><g transform="rotate(-90 100 100)">${D.map(p=>{const u=p.v/T*C,b=D.length>1?Math.min(2,u/2):0,s=`<circle class="dl" data-t="${esc(p.ad)}" data-v="${esc(nf(p.v)+' '+birim)}" cx="100" cy="100" r="${R}" fill="none" stroke="var(${p.r})" stroke-width="40" stroke-dasharray="${u-b} ${C-u+b}" stroke-dashoffset="${-x}"/>`;x+=u;return s}).join('')}</g>
<text class="o1" x="100" y="99" text-anchor="middle" data-b="${esc(nf(T))}">${esc(nf(T))}</text><text class="o2" x="100" y="118" text-anchor="middle" data-b="${esc(birim+' toplam')}">${esc(birim)} toplam</text></svg>
<ul>${P.map(p=>`<li><i style="background:var(${p.r})"></i><span>${esc(p.ad)}</span><b>${esc(nf(p.v))} ${birim}</b><em>%${Y.get(p)}</em></li>`).join('')}</ul></div>`}
const cubuk=(L,yaz,esc)=>{const m=Math.max(...L.map(x=>x.v),1e-9);return `<ol class="cb">${L.map(x=>`<li><span>${esc(x.ad)}</span><b>${esc(yaz(x))}</b><u><s style="width:${Math.max(1,x.v/m*100)}%"></s></u></li>`).join('')}</ol>`};

function ciz(){const {S,U,A,y}=son,{esc,nf,kucuk}=y,tl=n=>nf(n)+' TL',kg=o=>topla(o.kalem,k=>k.kg);
 $('iar').innerHTML=AR.map(([k,a])=>`<button data-r="${k}" aria-pressed="${k===aralik}">${a}</button>`).join('');
 const bas=aralik==='ay'?iso(new Date()).slice(0,8)+'01':aralik==='hafta'?once(6):'',bugun=iso(new Date());
 const L=S.filter(o=>!bas||o.tarih>=bas&&o.tarih<=bugun);
 if(!L.length){$('ig').innerHTML=`<p class="empty"><b>${S.length?'Bu dönemde sipariş yok':'Henüz sipariş yok'}</b></p>`;return}
 // Renk çeşide bağlıdır; dönem değişince değişmez
 const sira=[...new Map([...U.map(u=>[u.id,u.ad]),...S.flatMap(o=>o.kalem.map(k=>[k.cid,k.ad])).filter(([i])=>!U.some(u=>u.id===i))])];
 const cesit=sira.slice(0,sira.length>8?7:8).map(([i,ad],n)=>({ad,r:'--c'+(n+1),v:topla(L,o=>topla(o.kalem.filter(k=>k.cid===i),k=>k.kg))})).filter(p=>p.v||U.some(u=>u.ad===p.ad));
 if(sira.length>8){const kalan=new Set(sira.slice(7).map(x=>x[0]));cesit.push({ad:'Diğer',r:'--c8',v:topla(L,o=>topla(o.kalem.filter(k=>kalan.has(k.cid)),k=>k.kg))})}
 const tut=t=>topla(L.filter(o=>(o.odeme||'')===t),o=>o.tutar||0),ciro=topla(L,o=>o.tutar||0);
 const M=new Map();for(const o of L){const k=kucuk(o.ad),m=M.get(k)||{ad:o.ad,v:0,tl:0,borc:0};m.v+=kg(o);m.tl+=o.tutar||0;if(!o.odeme)m.borc+=o.tutar||0;M.set(k,m)}
 const kisi=[...M.values()],cok=[...kisi].sort((a,b)=>b.v-a.v||b.tl-a.tl).slice(0,5),borc=kisi.filter(m=>m.borc>0).sort((a,b)=>b.borc-a.borc);
 const K=window.karHesap(L,A,A.filter(a=>!a.cid&&(!bas||a.tarih>=bas&&a.tarih<=bugun)));
 const kar=`<section><h2>Ne kadar kazandın?</h2>${K.sayi?`<p class="kr">${tl(K.kar)}</p><dl class="uc"><div><dt>Satış</dt><dd>${tl(K.satis)}</dd></div><div><dt>Malın maliyeti</dt><dd>${tl(K.mal)}</dd></div><div><dt>Diğer gider</dt><dd>${tl(K.gider)}</dd></div></dl><p class="note">Parasını henüz almadığın siparişler de sayılır.</p>`:''}${K.disi?`<p class="note">${K.disi} sipariş kâra katılmadı${K.eksik.length?': '+esc(K.eksik.join(', '))+' için alış girilmemiş':': tutarı yazılmamış'}. <a href="#stok">Stok sekmesinden alış gir</a></p>`:''}</section>`;
 const gunler=Array.from({length:aralik==='hafta'?7:14},(_,i,n)=>once((aralik==='hafta'?6:13)-i)).filter(g=>!bas||g>=bas).map(g=>({g,v:topla(L.filter(o=>o.tarih===g),kg)}));
 const gm=Math.max(...gunler.map(g=>g.v)),dolu=gunler.filter(g=>g.v).length,kisa=g=>+g.slice(8)+'.'+g.slice(5,7);
 $('ig').innerHTML=`<dl class="uc"><div><dt>Toplam satış</dt><dd>${tl(ciro)}</dd></div><div><dt>Sipariş</dt><dd>${nf(L.length)}</dd></div><div><dt>Sipariş başına</dt><dd>${nf(Math.round(ciro/L.length))} TL</dd></div></dl>
${kar}<div class="iki"><section><h2>Hangi çekirdek ne kadar satıldı?</h2>${halka('Çeşitlere göre satış',cesit,'kg',y)}</section>
<section><h2>Paranın ne kadarı geldi?</h2>${halka('Ödeme durumu',[{ad:'Nakit',r:'--p1',v:tut('nakit')},{ad:'IBAN',r:'--p2',v:tut('iban')},{ad:'Alınmadı',r:'--p3',v:tut('')}],'TL',y)}</section>
<section><h2>En çok alanlar</h2>${cubuk(cok,x=>nf(x.v)+' kg',esc)}</section>
<section><h2>Kimden alacağın var?</h2>${borc.length?`<ul class="bc">${borc.map(m=>`<li><button data-borc="${esc(m.ad)}"><span>${esc(m.ad)}</span><b>${tl(m.borc)}</b></button></li>`).join('')}</ul><p class="note">İsme basınca siparişi açılır.</p>`:'<p class="note">Kimsede alacağın yok.</p>'}</section></div>
<section><h2>${aralik==='hafta'?'Son 7 günün':'Son 14 günün'} satışı (kg)</h2>${dolu>1?`<div class="gn">${gunler.map(g=>`<div title="${kisa(g.g)}: ${nf(g.v)} kg"><b>${g.v?nf(g.v):''}</b><s style="height:${g.v?Math.max(2,g.v/gm*130):0}px"></s><span>${kisa(g.g)}</span></div>`).join('')}</div>`:'<p class="note">En az iki ayrı günde satış olunca günlük grafik burada görünür.</p>'}</section>`}

const goster=e=>{const c=e.target.closest?.('.dl'),svg=e.currentTarget.querySelector?.('svg')&&e.target.closest?.('svg');
 document.querySelectorAll('#ig svg').forEach(s=>{const a=s===svg?c:null;s.querySelector('.o1').textContent=a?a.dataset.v:s.querySelector('.o1').dataset.b;s.querySelector('.o2').textContent=a?a.dataset.t:s.querySelector('.o2').dataset.b;s.querySelectorAll('.dl').forEach(d=>d.style.opacity=a&&d!==a?.35:1)})};
$('ig').addEventListener('pointerover',goster);$('ig').addEventListener('pointerdown',goster);$('ig').addEventListener('pointerleave',goster);
$('iar').onclick=e=>{const b=e.target.closest('button');if(b){aralik=b.dataset.r;ciz();$('iar').querySelector('[aria-pressed=true]').focus()}};
window.istatistik=(S,U,A,y)=>{son={S,U,A,y};if(!$('ista').hidden)ciz()};
}
