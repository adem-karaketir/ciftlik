/**
 * "Bugün yapılacaklar" panel kartı (Sürüm 3.71): bugünün sütü girilmediyse, bugünkü / geciken görevler ve
 * otomatik hatırlatmalar tek listede; acil olanlar önce. Her satır tek dokunuşla ilgili sayfaya götürür.
 */
import { kupeKisa } from '../domain/kupeOku';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Baby, CalendarCheck, Check, ChevronRight, CircleAlert, ClipboardCheck, ClipboardList, Flame, HeartPulse, Milk, Pill, Stethoscope, Syringe, Tag, Wheat, type LucideIcon } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { useHatirlatmalar } from '../pages/Gorevler';
import { benim, filtrele, gecikti, vadeMetni } from '../domain/gorev';
import type { HatirlatmaTur } from '../domain/hatirlatma';
import { addDays, diffDays, isoD, nf, today } from '../lib/format';
import { Card } from './ui';

const IKON: Record<HatirlatmaTur, LucideIcon> = {
  dogum: Baby, kuru: Milk, gebelik: ClipboardCheck, kizginlik: Flame, sorunlu: Stethoscope, sutten: Baby, bekleme: Pill,
  yem: Wheat, asi: Syringe, dogumSonrasi: HeartPulse, kupe: Tag,
};
type Ton = 'acil' | 'dikkat' | 'normal';
interface Satir { k: string; I: LucideIcon; ton: Ton; baslik: string; alt: string; git: () => void; sag?: ReactNode }

const gunMetni = (vade: Date, T: Date) => {
  const g = diffDays(T, vade);
  return g === 0 ? 'Bugün' : g > 0 ? `${g} gün sonra` : `${-g} gün geçti`;
};
const EN_COK = 5;

export function BugunKarti({ enCok = EN_COK }: { enCok?: number }) {
  const nav = useNavigate();
  const { veri } = useVeri();
  const H = useHatirlatmalar();
  const T = today();
  const L: Satir[] = [];

  if (!veri.sut[isoD(T)]) {
    const dun = veri.sut[isoD(addDays(T, -1))];
    L.push({ k: 'sut', I: Milk, ton: 'normal', baslik: 'Bugünün sütü girilmedi', alt: dun ? `Dün ${nf(dun.total)} L` : 'Sağımdan sonra girin',
      git: () => nav('/sut?ekle=1'), sag: <span className="btn sm primary bg-gir" aria-hidden>Gir</span> });
  }
  const gorevAcik = veri.isletme.ayar.gorev && veri.gorevEki;
  const G = gorevAcik ? filtrele(veri.gorevler.filter((g) => benim(g, veri.benId)), 'bugun') : [];
  G.sort((a, b) => Number(gecikti(b)) - Number(gecikti(a)) || Number(b.oncelik === 'acil') - Number(a.oncelik === 'acil'));
  for (const g of G) {
    const h = g.hayvanId ? veri.hayvanlar.find((a) => a.id === g.hayvanId) : undefined;
    L.push({ k: 'g:' + g.id, I: ClipboardList, ton: gecikti(g) || g.oncelik === 'acil' ? 'acil' : 'normal', baslik: g.baslik,
      alt: [g.oncelik === 'acil' ? 'Acil' : '', vadeMetni(g), h ? kupeKisa(h.kupe) + (h.isim ? ' ' + h.isim : '') : ''].filter(Boolean).join(' • '), git: () => nav('/gorevler') });
  }
  [...H].sort((a, b) => Number(b.oncelik === 'acil') - Number(a.oncelik === 'acil') || a.vade.getTime() - b.vade.getTime()).forEach((h) => {
    L.push({ k: 'h:' + h.anahtar, I: IKON[h.tur] ?? CalendarCheck, ton: h.oncelik === 'acil' ? 'acil' : h.tur === 'bekleme' || h.tur === 'yem' ? 'dikkat' : 'normal',
      baslik: h.baslik, alt: (h.oncelik === 'acil' ? 'Acil • ' : '') + gunMetni(h.vade, T), git: () => nav(h.hedef) });
  });
  // acil olanlar (süt satırı hariç) en üste
  const sutS = L.filter((x) => x.k === 'sut'), digerleri = L.filter((x) => x.k !== 'sut');
  const sirali = [...digerleri.filter((x) => x.ton === 'acil'), ...sutS, ...digerleri.filter((x) => x.ton !== 'acil')];
  const toplam = G.length + H.length;
  const acil = sirali.filter((x) => x.ton === 'acil').length;

  return (
    <Card title="Bugün" icon={CalendarCheck} className="bugun-kart"
      right={toplam > 0 ? <button className="linkbtn bg-tum" onClick={() => nav('/gorevler')}>Tümü ({toplam})</button> : undefined}>
      {acil > 0 && <p className="bg-ozet"><CircleAlert aria-hidden />{acil} acil iş var</p>}
      {sirali.length ? (
        <ul className="bg-liste">
          {sirali.slice(0, enCok).map((x) => (
            <li key={x.k}>
              <button className={`bg-satir ${x.ton}`} onClick={x.git}>
                <span className="bg-ik" aria-hidden><x.I /></span>
                <span className="bg-tx"><b>{x.baslik}</b><small>{x.alt}</small></span>
                {x.sag ?? <ChevronRight aria-hidden className="bg-ok" />}
              </button>
            </li>
          ))}
        </ul>
      ) : <p className="bg-bos"><Check aria-hidden />Bugün için bekleyen iş yok.</p>}
      {sirali.length > enCok && enCok >= EN_COK && <button className="linkbtn" onClick={() => nav('/gorevler')}>+{sirali.length - enCok} iş daha</button>}
    </Card>
  );
}
