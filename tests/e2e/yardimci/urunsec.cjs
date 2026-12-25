// Uygulama açılınca önce Agrovia ürünleri (/hub) görünür (22 Aralık 2026). Başka konuları deneyen testler ürün seçilmiş gibi başlar;
// ürün seçiminin kendisi hub.js'te denenir. Kullanım: const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);
// Sürüm 5.26: gerçek hesapta bir kez sorulan "Uygulama nasıl görünsün?" penceresi testte "Ayrıntılı" ile geçilir; sorunun kendisi basit.js'te denenir ({gorunumSor:true}).
module.exports=(b,{gorunumSor=false}={})=>{
  const sor=async(p)=>{if(!gorunumSor)await p.addLocatorHandler(p.locator('.gs-iki'),()=>p.locator('.gs-iki button').last().click());return p};
  const hazir=()=>{try{const K='agrovia_urun_secildi',sil=Storage.prototype.removeItem;sessionStorage.setItem(K,'1');
    Storage.prototype.removeItem=function(k){if(k!==K)sil.call(this,k)}}catch{/* boş sayfa */}};
  const ac=b.newContext.bind(b),sayfa=b.newPage.bind(b);
  b.newContext=async(o)=>{const c=await ac(o);await c.addInitScript(hazir);const y=c.newPage.bind(c);c.newPage=async()=>sor(await y());return c};
  b.newPage=async(o)=>{const p=await sayfa(o);await p.addInitScript(hazir);return sor(p)};
};
