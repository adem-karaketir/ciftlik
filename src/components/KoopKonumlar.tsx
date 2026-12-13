/**
 * Sürüm 3.97: Çalışanlar sayfasında mesai saatleri ve toplayıcıların konum haritası (yalnız yönetici).
 * Konum yalnız mesai saatinde ve toplayıcı onay verdiyse alınır; harita seçilen günün güzergâhını gösterir,
 * bugün seçiliyken yeni nokta gelince kendiliğinden yenilenir.
 */
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Clock, MapPin, MapPinOff, Pencil, ShieldAlert } from 'lucide-react';
import { addDays, fmtD, isoD, nf, today } from '../lib/format';
import { KONUM_RENK, konumOzet, mesaiMetni, type KonumGunu } from '../domain/konum';
import { KONUM_EK, KONUM_OLAY, konumlarGetir } from '../data/koopKonum';
import { useCanli } from '../data/canli';
import { Badge, Card, Note } from './ui';
import { MesaiFormu } from './KoopMesai';

const KonumHaritasi = lazy(() => import('./KonumHaritasi'));
const saat = (d: Date) => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

export function KoopKonumlar({ koopId, demo, merkez }: { koopId: string; demo: boolean; merkez?: [number, number] }) {
  const [gun, setGun] = useState(() => today());
  const [v, setV] = useState<KonumGunu | null | undefined>(undefined);
  const [hata, setHata] = useState('');
  const [secili, setSecili] = useState<string | null>(null);
  const [mesaiAc, setMesaiAc] = useState(false);
  const bugun = isoD(gun) === isoD(today());

  const yukle = useCallback(() => {
    void konumlarGetir(koopId, gun, demo).then((x) => { setV(x); setHata(''); }).catch(() => setHata('Konumlar alınamadı. İnternet bağlantınızı kontrol edin.'));
  }, [koopId, gun, demo]);
  useEffect(() => { yukle(); }, [yukle]);
  useEffect(() => { window.addEventListener(KONUM_OLAY, yukle); return () => window.removeEventListener(KONUM_OLAY, yukle); }, [yukle]);
  // deneme modunda örnek güzergâh zamanla ilerler
  useEffect(() => { if (!demo || !bugun) return; const t = setInterval(yukle, 60_000); return () => clearInterval(t); }, [demo, bugun, yukle]);
  useCanli('koop-konum', [{ tablo: 'kooperatif_konum', filtre: `kooperatif_id=eq.${koopId}` }, { tablo: 'kooperatif_mesai', filtre: `kooperatif_id=eq.${koopId}` }], yukle, !demo && bugun && !!v, 1500);

  const renk = useMemo(() => {
    const ids = (v?.calisanlar ?? []).map((c) => c.id);
    return (id: string) => KONUM_RENK[Math.max(0, ids.indexOf(id)) % KONUM_RENK.length];
  }, [v?.calisanlar]);
  const noktalar = useMemo(() => (v?.noktalar ?? []).filter((n) => !secili || n.calisanId === secili), [v?.noktalar, secili]);

  if (v === undefined) return hata ? <Note ton="warn" icon={ShieldAlert}>{hata}</Note> : null;
  if (v === null) return <Note ton="warn" icon={ShieldAlert}>{KONUM_EK}</Note>;
  const calisanlar = v.calisanlar.filter((c) => c.aktif || v.noktalar.some((n) => n.calisanId === c.id));
  const enEski = addDays(today(), -89);
  return (
    <>
      <Card title="Mesai saatleri" icon={Clock} className="koop-mesai"
        right={<button className="linkbtn" onClick={() => setMesaiAc(true)}><Pencil aria-hidden />{v.mesai ? 'Düzenle' : 'Gir'}</button>}>
        {v.mesai
          ? <p style={{ margin: 0 }}><b className="num">{mesaiMetni(v.mesai)}</b> {v.mesaide ? <Badge ton="ok">Şu an mesai</Badge> : <Badge>Mesai dışı</Badge>}</p>
          : <p style={{ margin: 0 }}><b>Mesai saatleri girilmedi.</b> Girilene kadar toplayıcıların konumu alınmaz.</p>}
        <small className="muted">Toplayıcıların konumu yalnız bu saatlerde, toplayıcı onay verdiyse ve uygulaması açıkken alınır. Konumları yalnız yöneticiler görür; 90 gün sonra silinir.</small>
      </Card>
      {calisanlar.length > 0 && (
        <Card title="Konumlar" icon={MapPin} className="koop-konum"
          right={<div className="konum-gun">
            <button className="ikon-dug" aria-label="Önceki gün" disabled={isoD(gun) <= isoD(enEski)} onClick={() => setGun(addDays(gun, -1))}><ChevronLeft aria-hidden /></button>
            <span className="num">{bugun ? 'Bugün' : fmtD(gun)}</span>
            <button className="ikon-dug" aria-label="Sonraki gün" disabled={bugun} onClick={() => setGun(addDays(gun, 1))}><ChevronRight aria-hidden /></button>
          </div>}>
          <ul className="konum-liste" aria-label="Toplayıcılar">
            {calisanlar.map((c) => {
              const o = konumOzet(v.noktalar, c.id);
              return (
                <li key={c.id}>
                  <button aria-pressed={secili === c.id} onClick={() => setSecili(secili === c.id ? null : c.id)} disabled={!o.adet}>
                    <span className="konum-nokta" style={{ background: renk(c.id) }} aria-hidden />
                    <span><b>{c.ad}</b><br />
                      <small className="muted">{o.adet
                        ? `Son konum ${saat(o.son!.zaman)} • ${o.adet} nokta${o.kayit ? ` • ${o.kayit} süt kaydı` : ''}${o.km >= 0.1 ? ` • ~${nf(o.km, 1)} km` : ''}`
                        : !c.onay ? 'Konum onayı vermedi' : !c.aktif ? 'Pasif çalışan' : bugun ? 'Bugün konum yok' : 'Bu gün konum yok'}</small></span>
                    {!c.onay && <MapPinOff aria-hidden className="muted" />}
                  </button>
                </li>
              );
            })}
          </ul>
          {v.noktalar.length
            ? <Suspense fallback={<div className="konum-harita yukleniyor" aria-busy="true" />}>
                <KonumHaritasi noktalar={noktalar} calisanlar={calisanlar} renk={renk} merkez={merkez} />
              </Suspense>
            : <p className="muted konum-bos">{!v.mesai ? 'Mesai saatleri girilince toplayıcıların konumu burada görünür.' : bugun ? (v.mesaide ? 'Bugün henüz konum gelmedi. Toplayıcı uygulamayı açıp konum onayı verdiğinde burada görünür.' : 'Bugün konum yok. Konum yalnız mesai saatlerinde alınır.') : 'Bu gün için konum kaydı yok.'}</p>}
          {secili && <button className="linkbtn" onClick={() => setSecili(null)}>Bütün toplayıcıları göster</button>}
        </Card>
      )}
      {mesaiAc && <MesaiFormu mesai={v.mesai} koopId={koopId} demo={demo} kapat={() => setMesaiAc(false)} kaydedildi={() => { setMesaiAc(false); yukle(); }} />}
    </>
  );
}
