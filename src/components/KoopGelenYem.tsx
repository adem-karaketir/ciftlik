/**
 * Sürüm 4.00: çiftçinin Yem sayfasında "Kooperatiften gelen yem" kartı.
 * Yolda olan yem (kim getirecek) ve son 30 günde teslim edilip henüz stoğa eklenmemiş yem gösterilir.
 * "Stoğuma ekle" alım formunu teslimin bilgileriyle doldurur; eklenen teslim, alımın notundaki etiketten tanınır
 * ve karttan düşer. Gösterilecek bir şey yoksa kart görünmez.
 * Sürüm 4.01: teslim edilen yemde, götüren çalışanın çektiği "bırakılan yer" fotoğrafı açılır.
 */
import { useState } from 'react';
import { Camera, CircleAlert, PackageCheck, Plus, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useVeri } from '../data/VeriContext';
import { useKoopUyelik } from '../data/koopCiftci';
import { alimIlk, teslimEtiketi, teslimYemi, useCiftciTeslimleri, type AlimIlk } from '../data/koopYemTeslim';
import type { CiftciYemTeslim } from '../domain/koopPara';
import { addDays, isoD, nf, tl, today } from '../lib/format';
import { Card, Note } from './ui';
import { BottomSheet } from './BottomSheet';
import { TeslimFotosu } from './KoopYemGorev';

const mk = (n: number, b: string) => nf(n, Number.isInteger(n) ? 0 : 2) + ' ' + b;

function gunYazi(t: string) {
  if (t === isoD(today())) return 'bugün';
  if (t === isoD(addDays(today(), 1))) return 'yarın';
  return new Date(t + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });
}

export type { AlimIlk };

export function KoopGelenYem({ stogaEkle }: { stogaEkle?: (ilk: AlimIlk) => void }) {
  const { veri } = useVeri();
  const demo = veri.kaynak !== 'supabase';
  const u = useKoopUyelik(veri.isletme.id, demo);
  const bagli = u.durum === 'tamam' && u.uyelikler.length > 0;
  const d = useCiftciTeslimleri(veri.isletme.id, demo, bagli);
  const [hepsi, setHepsi] = useState(false);
  const [foto, setFoto] = useState<CiftciYemTeslim | null>(null);
  if (!bagli || d.durum !== 'tamam') return null;
  const eklenen = (t: CiftciYemTeslim) => veri.yemHareket.some((h) => !h.iptal && !h.tersId && (h.not ?? '').includes(teslimEtiketi(t.id)));
  const yolda = d.liste.filter((t) => t.durum === 'bekliyor');
  const gelen = d.liste.filter((t) => t.durum === 'teslim' && !eklenen(t));
  if (!yolda.length && !gelen.length) return null;
  return (
    <Card title="Kooperatiften gelen yem" icon={Truck} className="koop-gelen-yem">
      <ul className="gelen-liste">
        {yolda.map((t) => (
          <li key={t.id}><Truck aria-hidden className="ikon yolda" />
            <span className="ad"><b>{mk(t.miktar, t.birim)} {t.yemAd}</b>
              <small className="muted">Yolda • {gunYazi(t.tarih)}{t.getiren ? ` • ${t.getiren} getirecek` : ''} • {tl(t.tutar, 0)}{t.odeme === 'cari' ? ' cariye' : ' peşin'}</small></span>
          </li>))}
        {(hepsi ? gelen : gelen.slice(0, 2)).map((t) => { const y = teslimYemi(t, veri.yemler); return (
          <li key={t.id}><PackageCheck aria-hidden className="ikon geldi" />
            <span className="ad"><b>{mk(t.miktar, t.birim)} {t.yemAd}</b>
              <small className="muted">Teslim {gunYazi(t.tarih)}{t.getiren ? ` • ${t.getiren}` : ''} • {tl(t.tutar, 0)}{t.odeme === 'cari' ? ' cariye' : ' peşin'}</small>
              {t.teslimFoto && <button className="linkbtn gelen-foto" onClick={() => setFoto(t)} aria-label={`${t.yemAd} teslim fotoğrafını aç`}><Camera aria-hidden />Bırakıldığı yer</button>}</span>
            {stogaEkle && <button className="btn sm ekle" onClick={() => stogaEkle(alimIlk(t, y))} aria-label={`${t.yemAd} teslimini stoğa ekle`}><Plus aria-hidden />Stoğuma ekle</button>}
          </li>); })}
      </ul>
      {gelen.length > 2 && !hepsi && <button className="linkbtn" onClick={() => setHepsi(true)}>{gelen.length - 2} teslim daha</button>}
      {gelen.length > 0 && stogaEkle && <small className="muted gelen-not">"Stoğuma ekle" alım formunu bu teslimle doldurur; kaydedince stoğunuza girer ve buradan kalkar.</small>}
      <BottomSheet open={!!foto} title="Yemin bırakıldığı yer" onClose={() => setFoto(null)}>
        {foto?.teslimFoto && <div className="form">
          <TeslimFotosu yol={foto.teslimFoto} demo={demo} alt={`${foto.yemAd} – bırakıldığı yer`} />
          <small className="muted">{mk(foto.miktar, foto.birim)} {foto.yemAd} • {foto.getiren ?? foto.kooperatif}{foto.teslimZaman ? ` • ${new Date(foto.teslimZaman).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : ''}</small>
        </div>}
      </BottomSheet>
    </Card>
  );
}

/**
 * Sürüm 4.02 (simülasyon): kooperatif carisine yazılan ama çiftçinin karnesine (yem alımı) henüz eklenmemiş teslimler.
 * Karne çiftçinin kendi kayıtlarından hesaplandığı için bu yem eklenene kadar bakiye kooperatifinkinden farklı görünür.
 */
export function KoopYemKarneUyari() {
  const { veri } = useVeri();
  const demo = veri.kaynak !== 'supabase';
  const u = useKoopUyelik(veri.isletme.id, demo);
  const bagli = u.durum === 'tamam' && u.uyelikler.length > 0;
  const d = useCiftciTeslimleri(veri.isletme.id, demo, bagli);
  if (!bagli || d.durum !== 'tamam') return null;
  const L = d.liste.filter((t) => t.durum === 'teslim' && t.odeme === 'cari'
    && !veri.yemHareket.some((h) => !h.iptal && !h.tersId && (h.not ?? '').includes(teslimEtiketi(t.id))));
  if (!L.length) return null;
  return <Note ton="warn" icon={CircleAlert}><b>Kooperatifin cariye yazdığı {L.length} yem teslimi ({tl(L.reduce((a, t) => a + t.tutar, 0), 0)}) karnenizde yok;</b> bakiye kooperatifinkinden farklı görünür. <Link to="/yem">Yem › Stoğuma ekle</Link></Note>;
}
