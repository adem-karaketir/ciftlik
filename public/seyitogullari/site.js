(()=>{
const $=(s,k=document)=>k.querySelector(s),$$=(s,k=document)=>[...k.querySelectorAll(s)];
const az=matchMedia('(prefers-reduced-motion:reduce)').matches,G=window.GORSEL||(x=>x);
const sinir=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),yum=(a,b,x)=>{x=sinir((x-a)/(b-a));return x*x*(3-2*x)},tr=n=>n.toLocaleString('tr-TR');

/* Açılış: gün doğumundan çiftçinin ellerine */
const acl=$('.acilis'),av=$('.acilis video'),giris=$('.giris'),el=$('.eller'),elm=$('.eller img'),ely=$('.eller>div');let istek=0;
function acilisCiz(h){const r=acl.getBoundingClientRect();if(r.bottom<0)return;const p=sinir(-r.top/(r.height-h)),g=yum(.12,.72,p),y=yum(.6,.78,p);
  av.style.transform=`translateX(${-g*8}%) scale(${1.02+p*.1})`;giris.style.opacity=1-yum(.08,.34,p);giris.style.visibility=p>.34?'hidden':'';
  el.style.clipPath=`inset(0 0 0 ${(1-g)*100}%)`;elm.style.transform=`translateX(${(1-g)*12}%) scale(${1.16-.1*p})`;ely.style.opacity=y;ely.style.transform=`translateY(${(1-y)*24}px)`}
function ciz(){istek=0;const h=innerHeight;if(!az)acilisCiz(h);
  if(!az){depoCiz(h);yolCiz(h)}
  $('#ust').classList.toggle('dolu',scrollY>40);$('#ust').classList.toggle('koyu',[acl,depo,yol].some(e=>{const x=e.getBoundingClientRect();return x.top<34&&x.bottom>34}))}
function iste(){if(!istek)istek=requestAnimationFrame(ciz)}
/* Depo: kaya manzarasında kemerli kapı açılır, içeride ışık gezer */
const depo=$('.depo'),ic=$('.ic'),man=$('.manzara'),dis=$('.dis'),dyz=$('.depo-yazi');let isik=false;
function depoCiz(h){const r=depo.getBoundingClientRect();if(r.top>h||r.bottom<0)return;const p=sinir(-r.top/(r.height-h)),w=innerWidth;
  const a=yum(.12,.66,p),b=a*a*.75+a*.25;man.style.transform=`scale(${1.02+b*.9})`;dis.style.opacity=1-yum(.2,.42,p);
  const kw=Math.min(w*.16,h*.2),en=kw+(w-kw)*b,by=h*.34+(h-h*.34)*b,alt=h*.1*(1-b),ac=yum(.06,.14,p);
  const yan=(w-en)/2,ust2=h-alt-by*ac,k=(1-yum(.8,1,b))*en/2;
  ic.style.clipPath=p<.06?'inset(100% 50% 0 50%)':`inset(${ust2}px ${yan}px ${alt}px ${yan}px round ${k}px ${k}px 0 0)`;
  const y=yum(.62,.76,p);dyz.style.opacity=y;dyz.style.transform=`translateY(${(1-y)*24}px)`;
  if(!isik){ic.style.setProperty('--x',50+Math.sin(p*7)*22*yum(.6,.75,p)+'%');ic.style.setProperty('--y',(p<.6?100-46*yum(0,.6,p)-8:46)+'%')}}
if(matchMedia('(hover:hover) and (pointer:fine)').matches)ic.addEventListener('pointermove',e=>{isik=true;ic.style.setProperty('--x',e.clientX+'px');ic.style.setProperty('--y',e.clientY-ic.getBoundingClientRect().top+'px')});

/* Tarladan kamyona: her fotoğraf öncekinin üstüne alttan açılır */
const yol=$('.yol'),asama=$$('.yol article').map(a=>[a,$('img,video',a),$('div',a)]);
function yolCiz(h){const r=yol.getBoundingClientRect();if(r.top>h||r.bottom<0)return;const t=sinir(-r.top/(r.height-h))*(asama.length-1)*1.06;
  asama.forEach(([a,m,d],i)=>{const g=i?yum(i-.62,i,t):1,c=yum(i+.38,i+1,t);a.style.visibility=g===0||c===1&&i<asama.length-1?'hidden':'visible';
    a.style.clipPath=i?`inset(${(1-g)*100}% 0 0 0)`:'none';m.style.transform=`translateY(${(1-g)*14-c*7}%) scale(${1.16-.08*sinir(t-i+1,0,2)/2})`;d.style.transform=`translateY(${(1-g)*50}%)`})}
addEventListener('scroll',iste,{passive:true});addEventListener('resize',()=>{iste();plan()});iste();

/* Tohum hesabı: yumru sayısı = alan / (sıra arası × sıra üzeri) */
const pl=$('#plan'),pc=pl.getContext('2d'),yum2=[];let sonuc={};
for(let i=0;i<10;i++){const m=new Image;m.onload=()=>plan();m.src=G('gorsel/y'+i+'.webp');yum2.push(m)}
const rast=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)};
let toprak=null;
function zemin(W,H){const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');x.fillStyle='#3a261c';x.fillRect(0,0,W,H);
  for(let i=0;i<W*H/46;i++){const a=rast(i,1),b=rast(i,2),s=rast(i,3),r=.5+s*s*s*W/190;x.fillStyle=rast(i,4)>.5?`rgba(118,82,60,${.12+s*.22})`:`rgba(18,9,6,${.15+s*.28})`;x.beginPath();x.ellipse(a*W,b*H,r,r*.75,s*6,0,7);x.fill()}return c}
function plan(){const w=pl.clientWidth;if(!w)return;const dpr=Math.min(devicePixelRatio||1,2),W=Math.round(w*dpr),H=Math.round(W*pl.clientHeight/w);
  if(pl.width!==W||pl.height!==H||!toprak){pl.width=W;pl.height=H;toprak=zemin(W,H)}
  const boy=w<500?1.8:2.7,o=W/boy,sa=+$('#sira').value/100*o,su=+$('#uzeri').value/100*o,g=+$('#gram').value;
  $('#parca').textContent=`${tr(boy)} × ${tr(Math.round(boy*H/W*10)/10)} metrelik`;
  pc.drawImage(toprak,0,0);const n=Math.max(1,Math.floor(H/sa)),y0=(H-(n-1)*sa)/2;
  /* sırtların arası gölge */
  for(let i=-1;i<=n;i++){const y=y0+(i+.5)*sa,a=pc.createLinearGradient(0,y-sa*.42,0,y+sa*.42);a.addColorStop(0,'rgba(10,4,2,0)');a.addColorStop(.45,'rgba(10,4,2,.62)');a.addColorStop(.55,'rgba(10,4,2,.62)');a.addColorStop(1,'rgba(10,4,2,0)');pc.fillStyle=a;pc.fillRect(0,y-sa*.42,W,sa*.84)}
  /* yumru çapı ağırlıktan: yoğunluk 1,08 g/cm³ */
  const cap=2*Math.cbrt(3*g/(4*Math.PI*1.08))/100*o,b=cap*2.1,m=Math.floor((W-su*.5)/su)+1,x0=(W-(m-1)*su)/2;
  for(let i=0;i<n;i++)for(let j=0;j<m;j++){const im=yum2[(i*7+j*3)%10];if(!im.naturalWidth)continue;const x=x0+j*su,y=y0+i*sa;
    pc.fillStyle='rgba(8,3,2,.5)';pc.beginPath();pc.ellipse(x+cap*.14,y+cap*.2,cap*.66,cap*.56,0,0,7);pc.fill();pc.drawImage(im,x-b/2,y-b/2,b,b)}
  /* ölçü çizgileri */
  const f=Math.round(15*dpr);pc.font=`600 ${f}px Mona,sans-serif`;pc.strokeStyle=pc.fillStyle='#fff';pc.lineWidth=2*dpr;pc.textBaseline='middle';
  const et=(t,x,y)=>{const e=pc.measureText(t).width+14*dpr;pc.fillStyle='#fff';pc.beginPath();pc.roundRect(x-e/2,y-f*.85,e,f*1.7,f*.85);pc.fill();pc.fillStyle='#0f1a14';pc.textAlign='center';pc.fillText(t,x,y+dpr)};
  const lx=(m>2?1:0),xa=x0+lx*su,yk=y0+cap*1.05+6*dpr;pc.beginPath();pc.moveTo(xa,yk);pc.lineTo(xa+su,yk);pc.stroke();et($('#uzeri').value+' cm',xa+su/2,yk+f*1.35);
  if(n>1){const xd=x0+(m-1.5)*su;pc.beginPath();pc.moveTo(xd,y0);pc.lineTo(xd,y0+sa);pc.stroke();et($('#sira').value+' cm',xd,y0+sa/2)}}
function hesapla(){const v=k=>+$('#'+k).value,a=v('alan'),n=a*1000/(v('sira')/100*v('uzeri')/100),kg=n*v('gram')/1000;
  $('#o-alan').textContent=a+' dönüm';$('#o-sira').textContent=v('sira')+' cm';$('#o-uzeri').textContent=v('uzeri')+' cm';$('#o-gram').textContent=v('gram')+' g';
  $$('#olcu input').forEach(e=>e.style.setProperty('--d',(e.value-e.min)/(e.max-e.min)*100+'%'));
  sonuc={kg:Math.round(kg/10)*10,a};$('#kilo').textContent=tr(sonuc.kg)+' kg';$('#adet').textContent=`${a} dönüme yaklaşık ${tr(Math.round(n/100)*100)} yumru. Dönüm başına ${tr(Math.round(kg/a))} kg.`;plan()}
$('#olcu').addEventListener('input',hesapla);hesapla();document.fonts&&document.fonts.ready.then(plan);
$('#hesap-iste').onclick=()=>{form.urun.value='tohumluk patates';form.miktar.value=sonuc.kg;form.birim.value='kg';yaz();git()};

/* Patatesler */
const U=[['tohum','Tohumluk','tohumluk patates','Kendi tarlamızda yetiştirdiğimiz patates tohumu. Çuvalda gelir.',82],
['yemek','Yemeklik','yemeklik patates','Nişastası bol, tencereye de fırına da uygun. File çuvalda.',88],
['kizart','Kızartmalık','kızartmalık patates','Kendi tesisimizde tartılıp file pakete girer.',100],
['kirmizi','Kırmızı','kırmızı kızartmalık patates','Kırmızı kabuklu kızartmalık patates, file pakette.',86],
['baby','Baby','baby patates','Küçük boy patates. 2024’ten beri paketliyoruz.',62],
['endustri','Endüstriyel','endüstriyel patates','Patates işleyen markalara hammadde. Miktarı ve teslim zamanını birlikte planlarız.',100]];
const form=$("#form"),hata=$("#hata");
const raf=$('.raf');let secili=0;
U.forEach(([k,a],i)=>{const d=document.createElement('button');d.type='button';d.innerHTML='<img alt="" loading="lazy"><span class="isim"></span>';$('img',d).src=G('gorsel/u-'+k+'.webp');$('.isim',d).textContent=a;d.onclick=()=>{sec(i);if(raf.scrollWidth>raf.clientWidth+4)d.scrollIntoView({inline:'center',block:'nearest',behavior:az?'auto':'smooth'})};if(k==='kizart'){const v=document.createElement('video');v.muted=v.loop=v.playsInline=true;v.preload='none';v.dataset.src='video/kizart.mp4';v.setAttribute('aria-hidden','true');v.addEventListener('playing',()=>v.classList.add('oynar'));$('img',d).after(v)}raf.append(d);form0(U[i])});
function form0(u){const o=document.createElement('option');o.value=u[2];o.textContent=u[1];$('#urun').append(o)}
function sec(i){secili=i;$$('button',raf).forEach((b,j)=>b.setAttribute('aria-pressed',j===i));$('#urun-metin').textContent=U[i][3]}sec(0);
/* telefonda ortadaki patates seçilir */
let zr;raf.addEventListener('scroll',()=>{clearTimeout(zr);zr=setTimeout(()=>{if(raf.scrollWidth<=raf.clientWidth+4)return;const o=raf.scrollLeft+raf.clientWidth/2,e=$$('button',raf);let b=0;e.forEach((x,j)=>{const u=x=>Math.abs(x.offsetLeft-raf.offsetLeft+x.offsetWidth/2-o);if(u(x)<u(e[b]))b=j});if(b!==secili)sec(b)},90)},{passive:true});
const git=()=>{$('#teklif').scrollIntoView({behavior:az?'auto':'smooth'});form.miktar.focus({preventScroll:true})};
$('#urun-iste').onclick=()=>{form.urun.value=U[secili][2];form.miktar.value='';yaz();git()};

/* Teklif */

const metin=()=>{const m=parseFloat(form.miktar.value),il=form.il.value.trim();return `Merhaba, ${m>0?tr(m)+' '+form.birim.value+' ':''}${form.urun.value} almak istiyorum.${il?' Teslim yeri: '+il+'.':''} Fiyat ve teslim tarihi için bilgi verir misiniz?`};
function yaz(){$('#mesaj').textContent=metin();$('#gonder').href='https://wa.me/905327740550?text='+encodeURIComponent(metin());hata.textContent='';form.miktar.removeAttribute('aria-invalid')}
form.addEventListener('input',yaz);form.addEventListener('submit',e=>{e.preventDefault();$('#gonder').click()});yaz();
$('#gonder').addEventListener('click',e=>{const v=form.miktar;if(v.validity.badInput||(v.value!==''&&!(+v.value>0))){e.preventDefault();hata.textContent='Miktarı sıfırdan büyük bir sayı olarak yazın ya da boş bırakın.';v.setAttribute('aria-invalid','true');v.focus()}});

/* Videolar: yaklaşınca yüklenir, yalnız ekrandayken oynar */
const vid=$$('video'),dur=$('#dur'),gorunur=new Set;let durdu=false;
/* Telefon otomatik oynatmayı kapattıysa (pil tasarrufu gibi) ya da video açılamazsa
   yerine hareketli görsel gelir; o hiçbir izin istemez. Video oynarsa görsel kalkar. */
function yedek(v){if(v.yedek||v.currentTime>0&&!v.paused)return;const m=new Image,y=v.dataset.src.replace(/^video\/(.*)\.mp4$/,'gorsel/h-$1.webp');
  m.className='yedek';m.alt='';const es=()=>{m.style.transform=v.style.transform;if(az&&!v.closest('.raf')){m.style.top=v.offsetTop+'px';m.style.height=v.offsetHeight+'px'}};es();
  v.yedek=m;m.izle=new MutationObserver(es);m.izle.observe(v,{attributes:true,attributeFilter:['style']});m.onerror=()=>m.remove();m.src=y;v.after(m)}
function dene(v){if(!v.kur){v.kur=1;v.addEventListener('playing',()=>{if(v.yedek){v.yedek.izle.disconnect();v.yedek.remove();v.yedek=null}});v.addEventListener('error',()=>yedek(v))}
  const s=v.play();if(s)s.catch(e=>{if(e.name!=='AbortError')yedek(v)});
  clearTimeout(v.bekle);v.bekle=setTimeout(()=>{if(gorunur.has(v)&&!durdu&&!v.currentTime)yedek(v)},5000)}
/* ilk dokunuş videoya izin verir */
for(const t of ['touchend','click'])addEventListener(t,()=>oynat(),{passive:true});
function oynat(){vid.forEach(v=>{const p=v.closest('.raf button'),a=v.closest('.yol article');
  if(v.yedek)v.yedek.hidden=durdu;
  const ac=!durdu&&gorunur.has(v)&&(!p||p.getAttribute('aria-pressed')==='true')&&(!a||a.style.visibility!=='hidden');
  if(ac&&v.paused){if(!v.src)v.src=v.dataset.src;dene(v)}else if(!ac&&!v.paused)v.pause()})}
{const o=new IntersectionObserver(e=>{e.forEach(x=>x.isIntersecting?gorunur.add(x.target):gorunur.delete(x.target));oynat()},{rootMargin:'30% 0px'});vid.forEach(v=>o.observe(v));
  let z=0;addEventListener('scroll',()=>{if(!z)z=setTimeout(()=>{z=0;oynat()},120)},{passive:true});
  raf.addEventListener('click',()=>setTimeout(oynat));raf.addEventListener('scroll',()=>setTimeout(oynat,150),{passive:true})}
dur.onclick=()=>{durdu=!durdu;dur.textContent=durdu?'Oynat':'Durdur';dur.setAttribute('aria-label',durdu?'Videoyu oynat':'Videoyu durdur');oynat()};
})();
