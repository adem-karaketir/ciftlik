// Stok sekmesi: alış ve gider kaydı {tarih, cid, ad, kg, tutar, not, zaman}. cid boşsa kayıt giderdir (yol, poşet).
{
const $=i=>document.getElementById(i),topla=(L,f)=>L.reduce((a,x)=>a+f(x),0);
let son,F=null,sil='';

// Bir çeşidin kilo maliyeti: ona ödenen toplam para / alınan toplam kilo
window.stokMaliyet=A=>{const M=new Map();for(const a of A)if(a.cid){const m=M.get(a.cid)||{kg:0,tl:0};m.kg+=a.kg;m.tl+=a.tutar;M.set(a.cid,m)}return new Map([...M].map(([i,m])=>[i,m.tl/m.kg]))};
// Maliyeti bilinmeyen ya da tutarı yazılmamış sipariş kâra katılmaz; kaç tane olduğu ayrıca söylenir
window.karHesap=(L,A,G)=>{const M=stokMaliyet(A),eksik=new Set();let satis=0,mal=0,disi=0;
 for(const o of L){const yok=o.kalem.filter(k=>!M.has(k.cid));if(yok.length||o.tutar==null){yok.forEach(k=>eksik.add(k.ad));disi++;continue}satis+=o.tutar;mal+=topla(o.kalem,k=>k.kg*M.get(k.cid))}
 const gider=topla(G,g=>g.tutar);return{satis,mal,gider,kar:satis-mal-gider,sayi:L.length-disi,disi,eksik:[...eksik]}};

function ciz(){const {S,U,A,y}=son,{esc,nf,gun}=y,tl=n=>nf(n)+' TL',M=stokMaliyet(A);
 const kg=(i,f)=>topla(S.filter(f),o=>topla(o.kalem.filter(k=>k.cid===i),k=>k.kg)),r3=n=>Math.round(n*1000)/1000;
 const C=[...new Map([...U.map(u=>[u.id,u]),...A.filter(a=>a.cid&&!U.some(u=>u.id===a.cid)).map(a=>[a.cid,{id:a.cid,ad:a.ad,fiyat:null}])]).values()];
 $('stl').innerHTML=C.map(u=>{const al=topla(A.filter(a=>a.cid===u.id),a=>a.kg),el=r3(al-kg(u.id,o=>o.teslim)),bek=r3(kg(u.id,o=>!o.teslim)),kal=r3(el-bek),m=M.get(u.id);
  const d=!al?['','Henüz alış girmedin.']:el<0?['kotu',`Aldığından ${nf(-el)} kg fazla teslim görünüyor. Eksik kalan alışı gir.`]:kal<0?['kotu',`Teslimat için ${nf(-kal)} kg daha alman gerekiyor.`]:['iyi',bek?`Teslimata yetiyor, sonra ${nf(kal)} kg kalıyor.`:'Bekleyen teslimat yok.'];
  return `<li class="o"><div class="h"><b>${esc(u.ad)}</b><b>${!al?'–':el<0?'Alış eksik':nf(el)+' kg elinde'}</b></div><p class="i">Alınan ${nf(al)} kg, teslim edilecek ${nf(bek)} kg${m==null?'':`<small>Kilosu sana ${tl(m)}${u.fiyat==null?'':`, satışı ${tl(u.fiyat)}, kilo başına ${u.fiyat>=m?'kâr':'zarar'} ${tl(Math.abs(u.fiyat-m))}`}</small>`}</p><p class="dr ${d[0]}">${d[1]}</p></li>`}).join('')||'<li class="empty">Önce Siparişler sekmesindeki “Çeşitler ve fiyatlar” kısmından çeşit ekle.</li>';
 $('all').innerHTML=A.map(a=>`<li class="o"><div class="h"><b>${esc(a.cid?nf(a.kg)+' kg '+a.ad:a.not||'Diğer gider')}</b><b>${tl(a.tutar)}</b></div><div class="row"><small>${esc([gun(a.tarih),a.cid&&'kilosu '+tl(a.tutar/a.kg),a.cid&&a.not].filter(Boolean).join(' · '))}</small><span class="sp">${sil===a.id?`<button class="main" data-a="evet" data-id="${esc(a.id)}">Evet, sil</button><button class="plain" data-a="vaz" data-id="${esc(a.id)}">Vazgeç</button>`:`<button class="plain" data-a="duz" data-id="${esc(a.id)}">Düzenle</button><button class="plain" data-a="sil" data-id="${esc(a.id)}">Sil</button>`}</span></div></li>`).join('')||'<li class="note">Henüz alış yok.</li>'}

const gider=()=>$('acid').value==='';
function kilo(){const {oku,nf}=son.y,k=oku($('akg').value),t=oku($('atutar').value,true);$('akl').hidden=gider();$('anl').firstChild.textContent=gider()?'Ne için?':'Not (isteğe bağlı)';$('abir').textContent=!gider()&&k>0&&t>=0?'Kilosu sana '+nf(t/k)+' TL':''}
function ac(a){const {U,A,y}=son;F=a||{};const e=a?.cid&&!U.some(u=>u.id===a.cid)?[{id:a.cid,ad:a.ad}]:[];
 $('acid').innerHTML=[...U,...e].map(u=>`<option value="${y.esc(u.id)}">${y.esc(u.ad)}</option>`).join('')+'<option value="">Diğer gider (yol, poşet…)</option>';
 $('acid').value=a?a.cid:(A.find(x=>x.cid&&U.some(u=>u.id===x.cid))?.cid??U[0]?.id??'');$('akg').value=a?.cid?y.yaz(a.kg):'';$('atutar').value=a?y.yaz(a.tutar):'';$('anot').value=a?.not||'';$('atar').value=a?a.tarih:y.bugun();
 $('afb').textContent=a?'Kaydı düzenle':'Alış ekle';$('aerr').hidden=true;$('aform').hidden=false;kilo();$('aform').scrollIntoView({block:'start'});$('acid').focus({preventScroll:true})}
const kapat=()=>{F=null;$('aform').hidden=true};
$('alisac').onclick=()=>ac();$('avaz').onclick=kapat;$('aform').oninput=kilo;
$('aform').onsubmit=async e=>{e.preventDefault();const {U,y}=son,f=F,er=(m,x)=>{$('aerr').textContent=m;$('aerr').hidden=false;x?.focus()},cid=$('acid').value;
 const kg=cid?y.oku($('akg').value):0,tutar=y.oku($('atutar').value,true),not=$('anot').value.trim();
 if(cid&&!(kg>0))return er('Kaç kilo aldığını rakamla yaz, örneğin 25.',$('akg'));if(tutar==null||Number.isNaN(tutar))return er('Toplam ne kadar ödediğini rakamla yaz, örneğin 5000.',$('atutar'));if(!cid&&!not)return er('Giderin ne için olduğunu yaz.',$('anot'));
 const v={cid,ad:cid?(U.find(u=>u.id===cid)?.ad??f.ad):'',kg,tutar,not,tarih:$('atar').value||y.bugun()},b=$('aform').querySelector('.main');b.disabled=true;
 try{if(f.id)await y.db.doc('alislar/'+f.id).update(v);else{f.yeniId??=y.db.collection('alislar').doc().id;await y.db.doc('alislar/'+f.yeniId).set({...v,zaman:Date.now()})}if(F===f)kapat();y.toast(f.id?'Kayıt güncellendi':cid?'Alış kaydedildi':'Gider kaydedildi')}catch(x){er(y.hata(x))}finally{b.disabled=false}};
$('all').onclick=e=>{const b=e.target.closest('button');if(!b)return;const {A,y}=son,a=A.find(x=>x.id===b.dataset.id);if(!a)return;const t=b.dataset.a;
 if(t==='duz')return ac(a);if(t==='evet'){sil='';const {id,...v}=a,d=y.db.doc('alislar/'+id);if(F?.id===id)kapat();return y.is(id,()=>d.delete(),'Kayıt silindi',()=>y.is(id,()=>d.set(v),'Geri alındı'))}
 sil=t==='sil'?a.id:'';ciz();[...$('all').querySelectorAll('button')].find(x=>x.dataset.id===a.id&&x.dataset.a===(t==='sil'?'vaz':'sil'))?.focus()};
window.stok=(S,U,A,y)=>{son={S,U,A,y};if(!$('stk').hidden)ciz()};
}
