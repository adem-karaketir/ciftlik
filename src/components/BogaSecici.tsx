/**
 * Doğal aşımda boğa seçimi (Sürüm 3.47): işletmedeki tosunlar listeden seçilir;
 * dışarıdan gelen boğa için "Diğer" seçilip adı yazılır. Kayıtta "küpe • isim" metni saklanır, soy ağacı bunu tosuna bağlar.
 */
import { useMemo, useState } from 'react';
import { useVeri } from '../data/VeriContext';
import { kategori } from '../domain/hayvan';
import type { Hayvan } from '../domain/types';
import { MetinAlani } from './form';

export const bogaAd = (h: Pick<Hayvan, 'kupe' | 'isim'>) => h.kupe + (h.isim ? ' • ' + h.isim : '');
const DIGER = '__diger__';

export function BogaSecici({ deger, onChange, liste }: { deger: string; onChange: (v: string) => void; liste?: string[] }) {
  const { veri } = useVeri();
  const tosunlar = useMemo(() => veri.hayvanlar.filter((h) => h.cins === 'E' && h.yasam === 'Aktif' && kategori(h) === 'Tosun')
    .sort((x, z) => x.kupe.localeCompare(z.kupe, 'tr')), [veri.hayvanlar]);
  const secili = tosunlar.find((h) => bogaAd(h) === deger);
  const [diger, setDiger] = useState(!!deger && !secili);
  const v = secili ? bogaAd(secili) : diger || !tosunlar.length ? DIGER : '';
  return (
    <>
      <div className="field"><label htmlFor="boga">Boğa (isteğe bağlı)</label>
        <select id="boga" className="inp" value={v} onChange={(e) => {
          if (e.target.value === DIGER) { setDiger(true); onChange(''); } else { setDiger(false); onChange(e.target.value); }
        }}>
          <option value="">Seçin</option>
          {tosunlar.length > 0 && <optgroup label="İşletmedeki tosunlar">
            {tosunlar.map((h) => <option key={h.id} value={bogaAd(h)}>{bogaAd(h)}</option>)}
          </optgroup>}
          <option value={DIGER}>Diğer (dışarıdan gelen boğa)</option>
        </select>
        {!tosunlar.length && <span className="hint">İşletmede kayıtlı tosun yok; dışarıdan gelen boğanın adını yazın.</span>}
        {secili && <span className="hint">Bu tohumlamadan doğan buzağının babası soy ağacında bu tosuna bağlanır.</span>}
      </div>
      {v === DIGER && <MetinAlani etiket="Dışarıdan gelen boğanın adı / sahibi" deger={deger} onChange={onChange} liste={liste} yerTutucu="Komşunun boğası, Karabaş" />}
    </>
  );
}
