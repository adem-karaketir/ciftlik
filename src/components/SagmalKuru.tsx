/**
 * Sürüm 4.25: Sağmal / Kuru ekranı. Bütün inekler tek listede; her inek için Sağmal veya Kuru seçilir.
 * Üstte kuruya çıkarılması gerekenler (gebe, doğuma 60 gün kalmış) ve bilgisi eksikler öneriyle seçili gelir.
 */
import { useMemo, useState } from 'react';
import { Check, CircleAlert, Info } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { Note } from './ui';
import { useVeri } from '../data/VeriContext';
import { useApp } from '../state/AppContext';
import { laktasyonListesi, SAGIM_GUN, type LaktGrup } from '../domain/laktasyon';
import { kupeKisa } from '../domain/kupeOku';
import { UREME_AYAR } from '../domain/hayvan';

const BASLIK: Record<LaktGrup, string> = { kuruyaCik: 'Kuruya çıkarılmalı', eksik: 'Sağmal mı kuru mu? (bilgi eksik)', diger: 'Diğer inekler' };

export function SagmalKuru({ kapat }: { kapat: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const L = useMemo(() => laktasyonListesi(veri.hayvanlar), [veri.hayvanlar]);
  const [secim, setSecim] = useState<Record<string, 'Sağmal' | 'Kuru'>>(() => Object.fromEntries(L.map((x) => [x.a.id, x.oneri])));
  const [k, setK] = useState(false);
  const [hata, setHata] = useState('');
  const degisen = L.filter((x) => secim[x.a.id] && secim[x.a.id] !== x.a.lakt);
  const kaydet = async () => {
    if (!degisen.length) { kapat(); return; }
    setK(true); setHata('');
    const e = await y.laktasyonToplu(degisen.map((x) => ({ id: x.a.id, lakt: secim[x.a.id] })));
    setK(false);
    if (e) { setHata(e); return; }
    toast(`${degisen.length} ineğin durumu kaydedildi`);
    kapat();
  };
  const gruplar = (['kuruyaCik', 'eksik', 'diger'] as LaktGrup[]).map((g) => ({ g, L: L.filter((x) => x.grup === g) })).filter((x) => x.L.length);
  const sagmalSay = L.filter((x) => secim[x.a.id] === 'Sağmal').length;
  return (
    <BottomSheet open title="Sağmal / Kuru" onClose={kapat}>
      <div className="stack">
        <Note icon={Info}>Her inek için <b>Sağmal</b> veya <b>Kuru</b> seçin. Öneriler hazır gelir: doğumuna {UREME_AYAR.kuruOnce} gün kalan gebe inek kuruya, son {SAGIM_GUN} günde doğuran inek sağmala. Kuruya çıkarılan inek için "Kuruya çıkarma" kaydı da yazılır.</Note>
        {!L.length && <p className="muted">Sürüde inek yok.</p>}
        {gruplar.map(({ g, L: G }) => <section key={g} aria-label={BASLIK[g]}>
          <h3 className={'lk-bas' + (g === 'kuruyaCik' ? ' uyari' : '')}>{g === 'diger' && gruplar.length === 1 ? 'İnekler' : BASLIK[g]} <span className="muted num">({G.length})</span></h3>
          <ul className="lk-liste">
            {G.map(({ a, neden }) => {
              const v = secim[a.id];
              return <li key={a.id} className="lk-satir">
                <img src={a.foto} alt="" loading="lazy" />
                <span className="lk-ad"><b className="num">{a.isim || kupeKisa(a.kupe)}</b><small className="muted">{a.isim ? kupeKisa(a.kupe) + ' • ' : ''}{neden}</small></span>
                <span className="lk-sec" role="group" aria-label={`${a.isim || kupeKisa(a.kupe)} durumu`}>
                  {(['Sağmal', 'Kuru'] as const).map((d) => <button key={d} type="button" aria-pressed={v === d} className={d === 'Kuru' ? 'kuru' : ''} onClick={() => setSecim((s) => ({ ...s, [a.id]: d }))}>{d}</button>)}
                </span>
              </li>;
            })}
          </ul>
        </section>)}
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <p className="muted" style={{ margin: 0 }}><b className="num">{sagmalSay}</b> sağmal, <b className="num">{L.length - sagmalSay}</b> kuru inek{degisen.length ? <> • <b className="num">{degisen.length}</b> değişiklik</> : null}</p>
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : degisen.length ? 'Kaydet' : 'Değişiklik yok, kapat'}</button>
      </div>
    </BottomSheet>
  );
}
