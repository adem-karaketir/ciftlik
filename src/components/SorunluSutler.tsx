/** Sürüm 4.92: sunucunun kabul etmediği ya da telefonda okunamayan süt kayıtları. Kullanıcı karar verene kadar telefonda kalır. */
import { useState } from 'react';
import { CircleAlert, Copy, RefreshCw, Trash2 } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { bekleyenSayisiniGuncelle, okunamayanlar, okunamayanSil, sorunluGonder, sorunlular, sorunluSil, tamamlanmayanSayisi, type Sorunlu } from '../data/bekleyen';
import { cakismaMi } from '../domain/sutBirlestir';
import { sagimAdi } from '../domain/inekSut';
import { hayvanAdi } from '../domain/kupeOku';
import { useBaglanti } from '../lib/baglanti';
import { fmtDs, sutYaz } from '../lib/format';
import { Card, Note } from './ui';
import { onayla } from './Onay';

const SILINEMEDI = 'Telefondan silinemedi; kayıt yerinde duruyor. Telefonda yer açıp yeniden deneyin.';

export function SorunluSutler({ gunAc }: { gunAc: (d: Date) => void }) {
  const { veri, bekleyenleriDene } = useVeri();
  const { toast } = useApp();
  const bag = useBaglanti(); // sayaç değişince yeniden çizilir
  const [bekle, setBekle] = useState(false);
  const kim = veri.benId ?? '', farm = veri.isletme.id;
  if (veri.kaynak !== 'supabase' || !kim || !(bag.sorunlu || (bag.sahipsiz && bag.bekleyen))) return null;
  const L = sorunlular(kim, farm), B = okunamayanlar(kim, farm), Y = tamamlanmayanSayisi(kim, farm);
  const yer = Y > 0 && <Note ton="warn" icon={CircleAlert}>Telefonda yer yok: gönderilmiş ya da silinmiş {Y} süt kaydının telefondaki kapanışı tamamlanamadı. Yeniden girmeyin; telefonda yer açıp deneyin.
    <button type="button" className="btn sm" style={{ display: 'flex', marginTop: 8 }} onClick={() => { bekleyenSayisiniGuncelle(kim, farm); toast(tamamlanmayanSayisi(kim, farm) ? 'Telefonda hâlâ yer yok.' : 'Tamamlandı'); }}><RefreshCw aria-hidden />Yeniden dene</button></Note>;
  // Sürüm 5.5: ortak kilit deposu açılamıyorsa kayıt telefonda sıkışmasın; başka pencere olmadığını yalnız kullanıcı bilebilir
  const zorla = async () => {
    if (!await onayla('Agrovia başka bir pencerede ya da sekmede açık mı? Açıksa önce kapatın: aynı kayıt iki kez gönderilebilir.', 'Başka pencere yok, gönder')) return;
    setBekle(true); await bekleyenleriDene(true); setBekle(false);
  };
  const kilitsiz = bag.sahipsiz && bag.bekleyen > 0 && <Note ton="warn" icon={CircleAlert}>Bekleyen {bag.bekleyen} süt kaydı gönderilemiyor: tarayıcı, aynı kaydın iki kez gitmesini önleyen kilidi vermiyor. Kayıt telefonda duruyor, yeniden girmeyin.
    <button type="button" className="btn sm" style={{ display: 'flex', marginTop: 8 }} disabled={bekle || !bag.cevrimici} onClick={() => void zorla()}><RefreshCw aria-hidden />Yine de gönder</button></Note>;
  if (!L.length && !B.length) return yer || kilitsiz ? <>{yer}{kilitsiz}</> : null;

  const ozet = (s: Sorunlu) => {
    if (s.tur === 'sut') return s.g.tek ? `Günün toplamı ${sutYaz(s.g.toplam)}` : `Sabah ${sutYaz(s.g.sabah ?? 0)}, akşam ${sutYaz(s.g.aksam ?? 0)}`;
    const o = s.g.olcumler.filter((x) => x.litre !== (x.onceki ?? null));
    return `${sagimAdi(s.g.sagim)} sağımı: ` + (o.map((x) => { const h = veri.hayvanlar.find((a) => a.id === x.hayvanId); return `${h ? hayvanAdi(h) : 'İnek'} ${x.litre == null ? 'silindi' : sutYaz(x.litre)}`; }).join(', ') || 'ölçüm değişikliği yok');
  };
  const gonder = async (s: Sorunlu) => {
    if (!sorunluGonder(kim, farm, s.id, cakismaMi(s.neden))) { toast('Telefona yazılamadı; kayıt yerinde duruyor.'); return; }
    setBekle(true);
    await bekleyenleriDene();
    setBekle(false);
  };
  const sil = async (s: Sorunlu) => {
    if (!await onayla(`${fmtDs(s.g.tarih)} kaydı (${ozet(s)}) telefondan silinsin mi? Telefondan silinen kayıt geri getirilemez.`, 'Evet, sil')) return;
    let r = await sorunluSil(kim, farm, s.id);
    if (r === 'sahipsiz' && await onayla('Tarayıcı kilidi vermedi: bu kayıt başka bir Agrovia penceresinde gönderiliyor olabilir. Başka açık pencere yoksa silin.', 'Başka pencere yok, sil')) r = await sorunluSil(kim, farm, s.id, true);
    if (r !== 'silindi') toast(r === 'silinemedi' ? SILINEMEDI : r === 'sahipsiz' ? 'Silinmedi: kaydın başka pencerede gönderilip gönderilmediği anlaşılamadı. Öteki Agrovia pencerelerini kapatıp uygulamayı yeniden açın.' : r === 'yok' ? 'Bu kayıt artık telefonda beklemiyor: başka pencerede gönderilmiş ya da silinmiş. O günün sütünü kontrol edin.' : 'Silinmedi: bu kayıt şu an başka pencerede gönderiliyor. Az sonra o günün sütünü kontrol edin.');
  };
  return (
    <>{yer}{kilitsiz}<Card title="Gönderilemeyen süt kayıtları" icon={CircleAlert}>
      <p className="muted" style={{ marginTop: 0 }}>Bu kayıtların sunucuya yazıldığı doğrulanamadı; siz karar verene kadar bu telefonda durur.</p>
      {L.map((s) => (
        <div key={s.id} className="sorunlu-kayit">
          <b>{fmtDs(s.g.tarih)}</b> <span className="num">{ozet(s)}</span>
          <Note ton="warn" icon={CircleAlert}>{s.neden}</Note>
          <div className="sorunlu-dugme">
            <button type="button" className="btn sm" disabled={bekle || !bag.cevrimici} onClick={() => void gonder(s)}><RefreshCw aria-hidden />{cakismaMi(s.neden) ? 'Benimkini yaz' : 'Yeniden gönder'}</button>
            <button type="button" className="btn sm" onClick={() => gunAc(s.g.tarih)}>Günü aç</button>
            <button type="button" className="btn sm" disabled={bekle} onClick={() => void sil(s)}><Trash2 aria-hidden />Sil</button>
          </div>
        </div>
      ))}
      {B.map((m) => (
        <div key={m} className="sorunlu-kayit">
          <b>Okunamayan kayıt</b>
          <Note ton="warn" icon={CircleAlert}>Telefonda bozulmuş bir süt kaydı ayrıldı; diğer kayıtlar etkilenmedi. Metni kopyalayıp desteğe gönderebilirsiniz.</Note>
          <div className="sorunlu-dugme">
            <button type="button" className="btn sm" onClick={() => { navigator.clipboard?.writeText(m).then(() => toast('Metin kopyalandı'), () => toast('Kopyalanamadı')); }}><Copy aria-hidden />Metni kopyala</button>
            <button type="button" className="btn sm" onClick={async () => { if (await onayla('Okunamayan kayıt telefondan silinsin mi? Geri getirilemez.', 'Evet, sil') && !okunamayanSil(kim, farm, m)) toast(SILINEMEDI); }}><Trash2 aria-hidden />Sil</button>
          </div>
        </div>
      ))}
    </Card></>
  );
}
