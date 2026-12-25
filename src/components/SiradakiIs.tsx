/**
 * Kehribar temasının "Bugün" kartı (Sürüm 5.20): sıradaki iş tek başına büyük yazılır, altında kalanlar durur.
 * Görev buradan tamamlanır ve geri alınır; hatırlatma kaydı girilince kendiliğinden kalktığı için ilgili sayfayı açar.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronRight } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { useApp } from '../state/AppContext';
import { useBugunSatirlari } from './BugunKarti';

const KALAN = 4;

export function SiradakiIs() {
  const nav = useNavigate();
  const { toast } = useApp();
  const { veri, yaz: w } = useVeri();
  const { sirali, toplam } = useBugunSatirlari();
  /** "Sonra" denilenler; yalnız bu ekranda sırayı değiştirir, iş silinmez veya ertelenmez */
  const [sonra, setSonra] = useState<string[]>([]);
  const [bekle, setBekle] = useState(false);
  const is = sirali.find((x) => !sonra.includes(x.k)) ?? sirali[0];
  const kalan = sirali.filter((x) => x !== is);

  if (!is) return (
    <section className="siradaki" aria-label="Bugün"><div className="si-is"><h2>Bugünün işleri bitti</h2><p>Yeni iş çıkınca burada görünür.</p></div></section>
  );
  // Fotoğraf zorunluysa iş, görev sayfasında fotoğrafla tamamlanır
  const g = veri.isletme.ayar.gorevFoto === 'zorunlu' ? undefined : is.gorev;
  const yaptim = async () => {
    if (!g) { is.git(); return; }
    setBekle(true);
    const e = await w.gorevTamamla(g);
    setBekle(false);
    toast(e ?? `"${g.baslik}" yapıldı`, e ? undefined : () => { void w.gorevGeriAl(g); });
  };
  const sonraya = () => {
    const y = [...sonra, is.k];
    setSonra(sirali.every((x) => y.includes(x.k)) ? [] : y);
  };
  return (
    <section className="siradaki" aria-label="Bugün">
      <div className="si-is" key={is.k}>
        <h2>{is.baslik}</h2>
        <p>{is.alt}</p>
        <div className="si-dug">
          <button className="btn primary" onClick={() => void yaptim()} disabled={bekle}>{g && <Check aria-hidden />}{g ? 'Yaptım' : is.k === 'sut' ? 'Sütü yaz' : is.gorev ? 'Görevi aç' : 'Kaydı aç'}</button>
          {kalan.length > 0 && <button className="btn si-sonra" onClick={sonraya}>Sonra</button>}
        </div>
      </div>
      {kalan.length > 0 && <div className="si-kalan">
        <div className="si-bas"><h3>Sonraki işler</h3>{toplam > 0 && <button className="linkbtn" onClick={() => nav('/gorevler')}>Tümü ({toplam})</button>}</div>
        <ul className="bg-liste">{kalan.slice(0, KALAN).map((x) => (
          <li key={x.k}><button className={`bg-satir ${x.ton}`} onClick={x.git}>
            <span className="bg-tx"><b>{x.baslik}</b><small>{x.alt}</small></span>
            {x.sag ?? <ChevronRight aria-hidden className="bg-ok" />}
          </button></li>))}
        </ul>
      </div>}
    </section>
  );
}
