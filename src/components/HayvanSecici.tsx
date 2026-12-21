/**
 * Çoklu hayvan seçimi (toplu aşı, toplu tohumlama): kategoriye göre hızlı seçim, arama, işaretli liste.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { Search } from 'lucide-react';
import { aramaEslesir, kategori } from '../domain/hayvan';
import type { Hayvan, Kategori } from '../domain/types';
import { kupeKisa } from '../domain/kupeOku';

export interface SeciciHizli { ad: string; ids: string[] }

export function HayvanSecici({ hayvanlar, secili, onChange, ek, hizli = [], etiket = 'Hayvanlar' }: {
  hayvanlar: Hayvan[]; secili: string[]; onChange: (ids: string[]) => void;
  /** satırın sağında gösterilecek bilgi (ör. aşı durumu) */
  ek?: (a: Hayvan) => ReactNode;
  /** "Zamanı gelenler" gibi hazır seçimler */
  hizli?: SeciciHizli[];
  etiket?: string;
}) {
  const [ara, setAra] = useState('');
  const [kat, setKat] = useState<Kategori | 'Tümü'>('Tümü');
  const kats = useMemo(() => ['Tümü', ...(['İnek', 'Düve', 'Tosun', 'Dana', 'Buzağı'] as Kategori[]).filter((k) => hayvanlar.some((a) => kategori(a) === k))] as (Kategori | 'Tümü')[], [hayvanlar]);
  // Sürüm 4.48 (dış test raporu 6, H12): form açılırken seçili gelen hayvanlar (ör. hayvan kartından açılan aşı) listenin üstünde durur.
  // Yalnız açılıştaki seçim öne alınır; işaretledikçe satırlar yer değiştirmez.
  const [ilkSecili] = useState(() => new Set(secili));
  const gorunen = hayvanlar.filter((a) => (kat === 'Tümü' || kategori(a) === kat) && aramaEslesir(ara, a.kupe, kupeKisa(a.kupe), a.isim))
    .sort((x, z) => Number(ilkSecili.has(z.id)) - Number(ilkSecili.has(x.id)));
  const S = new Set(secili);
  const hepsiSecili = gorunen.length > 0 && gorunen.every((a) => S.has(a.id));
  const degistir = (id: string) => onChange(S.has(id) ? secili.filter((x) => x !== id) : [...secili, id]);
  const topluSec = () => onChange(hepsiSecili ? secili.filter((x) => !gorunen.some((a) => a.id === x)) : [...new Set([...secili, ...gorunen.map((a) => a.id)])]);

  return (
    <div className="hsec">
      <div className="row-between"><span className="lbl">{etiket}</span><b className="num" aria-live="polite">{secili.length} hayvan seçili</b></div>
      {hizli.length > 0 && <div className="hsec-hizli">
        {hizli.map((h) => <button key={h.ad} type="button" className="btn sm" onClick={() => onChange(h.ids)} disabled={!h.ids.length}>{h.ad} ({h.ids.length})</button>)}
        <button type="button" className="btn sm ghost" onClick={() => onChange([])} disabled={!secili.length}>Seçimi temizle</button>
      </div>}
      <div className="hsec-kat" role="group" aria-label="Kategori">
        {kats.map((k) => <button key={k} type="button" aria-pressed={kat === k} onClick={() => setKat(k)}>{k}</button>)}
      </div>
      <div className="hsec-ara"><Search aria-hidden /><input className="inp" type="search" placeholder="Küpe no veya isim" value={ara} onChange={(e) => setAra(e.target.value)} aria-label="Hayvan ara" /></div>
      <label className="hsec-satir hsec-hepsi"><input type="checkbox" checked={hepsiSecili} onChange={topluSec} disabled={!gorunen.length} /><span>Listedekilerin hepsi ({gorunen.length})</span></label>
      <ul className="hsec-liste">
        {gorunen.map((a) => (
          <li key={a.id}>
            <label className="hsec-satir">
              <input type="checkbox" checked={S.has(a.id)} onChange={() => degistir(a.id)} />
              <img src={a.foto} alt="" />
              <span className="hsec-ad"><b className="num">{kupeKisa(a.kupe)}</b><small>{a.isim || '—'} • {kategori(a)}</small></span>
              {ek && <span className="hsec-ek">{ek(a)}</span>}
            </label>
          </li>
        ))}
        {!gorunen.length && <li className="muted" style={{ padding: 10 }}>Bu süzgece uyan hayvan yok.</li>}
      </ul>
    </div>
  );
}
