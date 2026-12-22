// Uygulama açılınca önce Agrovia ürünleri (/hub) görünür (22 Aralık 2026). Başka konuları deneyen testler ürün seçilmiş gibi başlar;
// ürün seçiminin kendisi hub.js'te denenir. Kullanım: const b=await chromium.launch();require('./yardimci/urunsec.cjs')(b);
module.exports=(b)=>{
  const hazir=()=>{try{const K='agrovia_urun_secildi',sil=Storage.prototype.removeItem;sessionStorage.setItem(K,'1');
    Storage.prototype.removeItem=function(k){if(k!==K)sil.call(this,k)}}catch{/* boş sayfa */}};
  const ac=b.newContext.bind(b),sayfa=b.newPage.bind(b);
  b.newContext=async(o)=>{const c=await ac(o);await c.addInitScript(hazir);return c};
  b.newPage=async(o)=>{const p=await sayfa(o);await p.addInitScript(hazir);return p};
};
