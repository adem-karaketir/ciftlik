/**
 * Doğal aşımda boğa seçimi (Sürüm 3.47; Sürüm 4.24'te fotoğraflı kartlar): işletmedeki tosunlar fotoğrafı, kısa küpesi,
 * ismi ve yaşıyla kart olarak görünür, dokunarak seçilir; dışarıdan gelen boğa için "Dışarıdan boğa" seçilip adı yazılır.
 * Kayıtta "küpe • isim" metni (tam küpe) saklanır, soy ağacı bunu tosuna bağlar; ekranda küpe kısa gösterilir.
 */
import { useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { kategori } from '../domain/hayvan';
import { kupeKisa } from '../domain/kupeOku';
import { yasStr } from '../lib/format';
import type { Hayvan } from '../domain/types';
import { MetinAlani } from './form';

export const bogaAd = (h: Pick<Hayvan, 'kupe' | 'isim'>) => h.kupe + (h.isim ? ' • ' + h.isim : '');

export function BogaSecici({ deger, onChange, liste }: { deger: string; onChange: (v: string) => void; liste?: string[] }) {
  const { veri } = useVeri();
  const tosunlar = useMemo(() => veri.hayvanlar.filter((h) => h.cins === 'E' && h.yasam === 'Aktif' && kategori(h) === 'Tosun')
    .sort((x, z) => x.dob.getTime() - z.dob.getTime()), [veri.hayvanlar]);
  const secili = tosunlar.find((h) => bogaAd(h) === deger);
  const [diger, setDiger] = useState(!!deger && !secili);
  const disari = diger || !tosunlar.length;
  return (
    <>
      <div className="field"><span className="lbl">Boğa (isteğe bağlı)</span>
        {tosunlar.length > 0 && <div className="boga-kartlar" role="radiogroup" aria-label="Boğa seçin">
          {tosunlar.map((h) => {
            const s = secili?.id === h.id;
            return <button type="button" key={h.id} role="radio" aria-checked={s} className={'boga-kart' + (s ? ' secili' : '')}
              onClick={() => { setDiger(false); onChange(s ? '' : bogaAd(h)); }}>
              <span className="boga-foto"><img src={h.foto} alt="" loading="lazy" />{s && <span className="boga-tik"><Check aria-hidden /></span>}</span>
              <b className="num">{kupeKisa(h.kupe)}</b>
              <small>{[h.isim, yasStr(h.dob)].filter(Boolean).join(' • ')}</small>
            </button>;
          })}
          <button type="button" role="radio" aria-checked={diger} className={'boga-kart boga-dis' + (diger ? ' secili' : '')}
            onClick={() => { setDiger(!diger); onChange(''); }}>
            <span className="boga-foto"><Plus aria-hidden /></span><b>Dışarıdan boğa</b><small>Komşunun, kiralık</small>
          </button>
        </div>}
        {!tosunlar.length && <span className="hint">İşletmede kayıtlı tosun yok; dışarıdan gelen boğanın adını yazın.</span>}
        {secili && <span className="hint">Bu tohumlamadan doğan buzağının babası soy ağacında bu tosuna bağlanır.</span>}
      </div>
      {disari && <MetinAlani etiket="Dışarıdan gelen boğanın adı / sahibi" deger={deger} onChange={onChange} liste={liste} yerTutucu="Komşunun boğası, Karabaş" />}
    </>
  );
}
