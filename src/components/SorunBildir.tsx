/** "Sorun bildir" düğmesi, formu ve kişinin önceki bildirimleri (Sürüm 5.7). Sunucuda karşılığı yoksa hiçbir şey göstermez. */
import { useState } from 'react';
import { CircleCheck, MessageSquareWarning, Send } from 'lucide-react';
import { sorunGonder, useBildirimlerim } from '../data/sorun';
import { uuid } from '../data/tekSefer';
import { SORUN_DURUM_AD, SORUN_EN_AZ, SORUN_EN_COK, type SorunDurum, type SorunTur } from '../domain/sorun';
import { fmtD } from '../lib/format';
import { Badge, Segmented, type Ton } from './ui';
import { MetinAlani } from './form';

export const SORUN_TON: Record<SorunDurum, Ton> = { yeni: 'info', bakiliyor: 'warn', cozuldu: 'ok', kapandi: 'neutral' };

/** `acik`: bulunduğu pencere açık mı (kapalıyken sunucuya sorulmaz) */
export function SorunBildir({ acik = true }: { acik?: boolean }) {
  const [L, yenile] = useBildirimlerim(acik);
  const [form, setForm] = useState<string | null>(null); // bildirimin numarası: yeniden denemede aynı kalır
  const [tur, setTur] = useState<SorunTur>('sorun');
  const [metin, setMetin] = useState('');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const [bitti, setBitti] = useState(false);
  if (!L) return null;
  const gonder = async () => {
    if (bekle || !form) return;
    const n = metin.trim().length;
    if (n < SORUN_EN_AZ) return setHata('Ne olduğunu birkaç kelimeyle yazın.');
    if (n > SORUN_EN_COK) return setHata(`En çok ${SORUN_EN_COK} karakter yazabilirsiniz.`);
    setBekle(true); setHata('');
    const h = await sorunGonder(form, tur, metin);
    setBekle(false);
    if (h) return setHata(h);
    setForm(null); setMetin(''); setBitti(true); yenile();
  };
  return (
    <section className="sorun" aria-label="Sorun bildir">
      {form ? (
        <fieldset className="form" disabled={bekle}>
          <Segmented label="Bildirim türü" value={tur} onChange={setTur} options={[{ v: 'sorun', l: 'Sorun var' }, { v: 'oneri', l: 'Önerim var' }]} />
          <MetinAlani etiket={tur === 'sorun' ? 'Ne oldu?' : 'Öneriniz nedir?'} deger={metin} onChange={(v) => { setMetin(v); setHata(''); }} hata={hata} cokSatir otomatikOdak
            yerTutucu={tur === 'sorun' ? 'Ör. Süt kaydına basınca bekliyor' : 'Ör. Raporda haftalık toplam da olsun'}
            ipucu="Yanına bulunduğunuz sayfanın adı, uygulama sürümü ve telefon türü eklenir. Çiftlik kayıtlarınız eklenmez. Şifre yazmayın." />
          <div className="grid2"><button type="button" className="btn" onClick={() => setForm(null)}>Vazgeç</button>
            <button type="button" className="btn primary" onClick={() => void gonder()}><Send aria-hidden />{bekle ? 'Gönderiliyor…' : 'Gönder'}</button></div>
        </fieldset>
      ) : <>
        {bitti && <p className="sorun-tamam" role="status"><CircleCheck aria-hidden />Bildiriminiz ulaştı. Cevap aşağıda görünecek.</p>}
        <button type="button" className="btn block" onClick={() => { setForm(uuid()); setBitti(false); setHata(''); }}><MessageSquareWarning aria-hidden />Sorun bildir</button>
      </>}
      {L.length > 0 && <details className="yd-soru" open={bitti || L.some((x) => x.cevap)}><summary>Bildirdiklerim ({L.length})</summary>
        <ul className="sorun-liste">{L.map((x) => <li key={x.id}><div><Badge ton={SORUN_TON[x.durum]}>{SORUN_DURUM_AD[x.durum]}</Badge><small className="muted">{fmtD(x.olusturma)}</small></div>
          <p>{x.metin}</p>{x.cevap && <p className="sorun-cevap"><b>Agrovia:</b> {x.cevap}</p>}</li>)}</ul></details>}
    </section>
  );
}
