// Giriş ve kayıtlar. Bütün kayıtlar Supabase'deki cekirdek_kayitlar tablosunda durur.
// Buradaki anahtar yayınlanabilir anahtardır; koruma tablodaki erişim kuralındadır (kurulum.sql).
{
const sb=supabase.createClient('https://irwjnsymjdtzafzoksfa.supabase.co','sb_publishable_QsMewF0gIH8VlBH1YBvCcw_9DmFOol8',{auth:{storageKey:'cekirdek-oturum'}});
const el=i=>document.getElementById(i),T='cekirdek_kayitlar';
let uid,girdi;
window.defterVeri=new Promise(r=>girdi=r);
const at=e=>{throw {code:e.code==='42501'?'invalid_argument':e.code,message:e.message}};
const kanallar={};

async function hepsiniOku(tur){let L=[];for(;;){const {data,error}=await sb.from(T).select('id,veri').eq('tur',tur).order('id').range(L.length,L.length+999);if(error)at(error);L=L.concat(data);if(data.length<1000)return L}}
function kanal(tur){return kanallar[tur]??={satir:null,no:0,dinleyen:null}}
const yolla=k=>k.dinleyen?.next({empty:!k.satir.length,metadata:{fromCache:false},docs:k.satir.map(x=>({id:x.id,data:()=>x.veri}))});
// Okuma sürerken yazma olduysa okunan eski listeyi kullanma
async function tazele(tur){const k=kanal(tur),no=k.no;try{const L=await hepsiniOku(tur);if(no!==k.no)return tazele(tur);
  if(JSON.stringify(L)!==JSON.stringify(k.satir)){k.satir=L;yolla(k)}}
 catch(e){if(['PGRST205','42P01'].includes(e.code))k.dinleyen?.error({message:"Kayıt tablosu henüz kurulmamış. kurulum dosyasını Supabase SQL Editor'de çalıştırıp sayfayı yenile."});else if(!k.satir)setTimeout(()=>tazele(tur),5000)}}
function yaz(tur,id,veri){const k=kanal(tur);k.no++;k.satir=(k.satir||[]).filter(x=>x.id!==id);if(veri)k.satir.push({id,veri});yolla(k)}

const belge=(tur,id)=>({id,
 async set(v){const {error}=await sb.from(T).upsert({user_id:uid,tur,id,veri:v},{onConflict:'user_id,tur,id'});if(error)at(error);yaz(tur,id,v)},
 async update(v){const o=await sb.from(T).select('veri').eq('tur',tur).eq('id',id).maybeSingle();if(o.error)at(o.error);if(!o.data)throw {code:'yok'};
  const veri={...o.data.veri,...v},{data,error}=await sb.from(T).update({veri}).eq('tur',tur).eq('id',id).select('id');if(error)at(error);if(!data.length)throw {code:'yok'};yaz(tur,id,veri)},
 async delete(){const {error}=await sb.from(T).delete().eq('tur',tur).eq('id',id);if(error)at(error);yaz(tur,id,null)}});
const db={doc:y=>belge(...y.split('/')),collection:tur=>({doc:id=>belge(tur,id||crypto.randomUUID()),add:v=>belge(tur,crypto.randomUUID()).set(v),
 onSnapshot(next,error){kanal(tur).dinleyen={next,error};tazele(tur)}})};
const hepsiniTazele=()=>{if(uid&&!document.hidden)for(const t in kanallar)tazele(t)};
document.addEventListener('visibilitychange',hepsiniTazele);addEventListener('online',hepsiniTazele);setInterval(hepsiniTazele,60000);

window.dosyaIndir=({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)};

function goster(oturum){const acik=!!oturum;el('giris').hidden=acik;for(const i of['ana','ozet','cik'])el(i).hidden=!acik;if(acik){uid=oturum.user.id;girdi(db)}}
el('giris').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button'),h=el('gerr');h.hidden=true;b.disabled=true;
 const {data,error}=await sb.auth.signInWithPassword({email:el('eposta').value.trim(),password:el('sifre').value});b.disabled=false;
 if(error){h.textContent=error.code==='invalid_credentials'?'E-posta ya da şifre yanlış.':error.status===429?'Çok fazla deneme oldu. Birkaç dakika sonra yeniden dene.':'Giriş yapılamadı. İnternetini kontrol edip yeniden dene.';h.hidden=false;return}
 el('sifre').value='';goster(data.session)};
el('cik').onclick=()=>sb.auth.signOut({scope:'local'});
sb.auth.onAuthStateChange(o=>{if(o==='SIGNED_OUT'&&uid)location.reload()});
sb.auth.getSession().then(({data})=>goster(data.session));
}
