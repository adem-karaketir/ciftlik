/** Deneme biterken ve süre dolunca: uygun paket, fiyatı ve "Abone olmak istiyorum" (Sürüm 5.32). Para çekilmez, istek bize haber verir. */
import { useCallback, useEffect, useState } from 'react';
import { CircleAlert, CircleCheck, Send } from 'lucide-react';
import { BottomSheet } from '../components/BottomSheet';
import { KV, Note, Segmented } from '../components/ui';
import { WhatsappDestek } from '../components/WhatsappDestek';
import { koopAboneIste, koopTeklifGetir } from '../data/koopTeklif';
import type { Donem } from '../domain/abonelik';
import type { koopSureUyarisi } from '../domain/koopOnay';
import { koopFiyatMetni, koopTeklifMetni, type KoopTeklif as Teklif } from '../domain/koopTeklif';
import { nf } from '../lib/format';
import { useApp } from '../state/AppContext';

const DESTEK_METNI = 'Merhaba, Agrovia kooperatif aboneliğim için yazıyorum.';

export function KoopTeklifSeridi({ koopId, uyari }: { koopId: string; uyari: NonNullable<ReturnType<typeof koopSureUyarisi>> }) {
  const { toast } = useApp();
  const [t, setT] = useState<Teklif>();
  const [ac, setAc] = useState(false);
  const yukle = useCallback(() => koopTeklifGetir(koopId).then(setT).catch(() => undefined), [koopId]);
  useEffect(() => { void yukle(); }, [yukle]);
  return (
    <>
      <section className={`abone-serit koop-hesap ${uyari.ton}`} aria-label="Kooperatif aboneliği">
        {t?.istekDonem ? <CircleCheck aria-hidden /> : <CircleAlert aria-hidden />}
        <div style={{ flex: 1, minWidth: 0 }}><b>{uyari.baslik}</b><span>{t ? koopTeklifMetni(t) : uyari.metin}</span>{t && <span>Kayıtlarınız silinmez.</span>}</div>
        {t && !t.istekDonem ? <button className="btn primary sm" onClick={() => setAc(true)}>Abone olmak istiyorum</button> : <WhatsappDestek ince metin={DESTEK_METNI} />}
      </section>
      <BottomSheet open={ac} title="Kooperatif aboneliği" onClose={() => setAc(false)}>
        {ac && t && <TeklifFormu koopId={koopId} t={t} bitti={() => { setAc(false); toast('İsteğiniz bize ulaştı.'); void yukle(); }} />}
      </BottomSheet>
    </>
  );
}

function TeklifFormu({ koopId, t, bitti }: { koopId: string; t: Teklif; bitti: () => void }) {
  const [donem, setDonem] = useState<Donem>('aylik');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const fiyatli = t.paket.aylik != null;
  const gonder = async () => {
    setBekle(true);
    const h = await koopAboneIste(koopId, donem);
    setBekle(false);
    if (h) return setHata(h);
    bitti();
  };
  return (
    <div className="form">
      <Segmented label="Ödeme" value={donem} onChange={setDonem} options={[{ v: 'aylik', l: 'Aylık' }, { v: 'yillik', l: 'Yıllık (2 ay hediye)' }]} />
      <KV rows={[['Günlük ortalama sütünüz', `${nf(t.litre)} L`], ['Size uygun paket', t.paket.ad], ['Fiyat', <b key="f">{koopFiyatMetni(t.paket, donem)}{fiyatli && ' (KDV dahil)'}</b>]]} />
      <p className="muted" style={{ margin: 0 }}>Ortalama, son 30 günde aldığınız sütten hesaplanır. Bütün özellikler açıktır, üyeleriniz ücret ödemez.</p>
      <Note icon={CircleCheck}>Şimdi ödeme alınmaz. İsteğiniz bize ulaşınca sizi arar, havale bilgisini veririz.</Note>
      {hata && <p className="err" role="alert">{hata}</p>}
      <button className="btn primary block" onClick={() => void gonder()} disabled={bekle}><Send aria-hidden />{bekle ? 'Gönderiliyor…' : 'İsteği gönder'}</button>
    </div>
  );
}
