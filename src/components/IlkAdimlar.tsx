/**
 * "Çiftliğinizi kuralım" (Sürüm 5.28): yeni açılmış çiftliğin ana panelinde sıradaki işi söyleyen kart.
 * Biten adım işaretlenir, hepsi bitince kart kalkar. Örnek çiftlikte ve personelde görünmez; istenirse kaldırılır (bu cihazda).
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronRight, Eye, Handshake, House, Milk, type LucideIcon } from 'lucide-react';
import { useKoopUyelik } from '../data/koopCiftci';
import { useVeri } from '../data/VeriContext';
import { ilkAdimlar, type IlkAdimKod } from '../domain/ilkAdim';
import { store } from '../lib/storage';
import { InekIkon } from './InekIkon';
import { useOrnekAc } from './useOrnekAc';

const ADIM: Record<IlkAdimKod, { I: LucideIcon | typeof InekIkon; ad: string; alt: string; git: string }> = {
  bilgi: { I: House, ad: 'İşletme adı ve konum', alt: 'Hava durumu konumunuza göre gelir', git: '/ayarlar?bolum=isletme' },
  hayvan: { I: InekIkon, ad: 'Hayvanlarınızı ekleyin', alt: 'e-Devlet listesinden bir kerede', git: '/hayvanlar?ekle=toplu' },
  sut: { I: Milk, ad: 'Bugünün sütünü yazın', alt: 'Sabah ve akşam', git: '/sut?ekle=1' },
  koop: { I: Handshake, ad: 'Kooperatifinize bağlanın', alt: 'Davet koduyla, isterseniz', git: '/ayarlar?bolum=kooperatif' },
};

export function IlkAdimlar() {
  const { veri } = useVeri();
  if (veri.kaynak !== 'supabase' || veri.isletme.rol === 'personel') return null;
  return <Kart key={veri.isletme.id} />;
}

function Kart() {
  const nav = useNavigate();
  const { veri } = useVeri();
  const { ac, hata } = useOrnekAc();
  const i = veri.isletme, anahtar = 'ilkAdim_' + i.id;
  const [kaldirildi, setKaldirildi] = useState(() => store.get(anahtar, false));
  const u = useKoopUyelik(i.id, false);
  if (kaldirildi || u.durum === 'bekle') return null;
  // Bağlantıyı yalnız çiftlik sahibi yapar; sütünü ve yemini kooperatif dışından alan çiftliğe sorulmaz
  const koopsuz = i.sutAlici != null && i.sutAlici !== 'kooperatif' && i.yemTedarik !== 'kooperatif';
  const bagli = u.durum === 'tamam' && u.uyelikler.length > 0;
  const L = ilkAdimlar({ ad: i.ad, konumVar: !!(i.konum?.il || i.konum?.enlem != null), hayvan: veri.hayvanlar.length, sut: veri.sut, teslimat: veri.teslimatlar.length,
    besi: i.tipi === 'besi', koop: bagli ? true : i.rol !== 'sahip' || koopsuz || u.durum !== 'tamam' ? null : false });
  if (!L) return null;
  const biten = L.filter((x) => x.bitti).length, sira = L.find((x) => !x.bitti)?.kod;
  return (
    <section className="ilk-adim" aria-labelledby="ilk-adim-b">
      <h2 id="ilk-adim-b">Çiftliğinizi kuralım</h2>
      <p>{biten ? `${L.length} adımın ${biten} tanesi bitti` : `${L.length} kısa adım var, sırayla gidin`}</p>
      <div className="ilk-cubuk" aria-hidden><i style={{ width: `${(biten / L.length) * 100}%` }} /></div>
      <ol className="bg-liste">{L.map(({ kod, bitti }) => { const a = ADIM[kod]; return (
        <li key={kod}><button className={'bg-satir' + (bitti ? ' bitti' : '')} onClick={() => nav(a.git)}>
          <span className="bg-ik" aria-hidden>{bitti ? <Check /> : <a.I />}</span>
          <span className="bg-tx"><b>{a.ad}</b><small>{bitti ? 'Tamam' : a.alt}</small></span>
          {bitti ? null : kod === sira ? <span className="btn sm primary" aria-hidden>Başla</span> : <ChevronRight aria-hidden className="bg-ok" />}
        </button></li>); })}</ol>
      <div className="ilk-alt">
        {L.some((x) => x.kod !== 'koop' && x.kod !== 'bilgi' && !x.bitti) && <button className="btn" onClick={() => ac('/')}><Eye aria-hidden />Önce örnek çiftliğe bak</button>}
        <button className="linkbtn" onClick={() => { store.set(anahtar, true); setKaldirildi(true); }}>Bu kartı kaldır</button>
      </div>
      {hata && <p role="alert">{hata}</p>}
    </section>
  );
}
