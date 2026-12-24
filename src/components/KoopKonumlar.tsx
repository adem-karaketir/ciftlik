/**
 * Sürüm 3.97: Çalışanlar sayfasında mesai saatleri ve toplayıcıların konum haritası (yalnız yönetici).
 * Konum yalnız mesai saatinde ve toplayıcı onay verdiyse alınır; harita seçilen günün güzergâhını gösterir,
 * bugün seçiliyken yeni nokta gelince kendiliğinden yenilenir.
 * Sürüm 3.98: üyelerin toplama noktaları (öneriyi onayla/kaldır), uzak kayıtlar ve uzak kayıt sınırı.
 */
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Aciklama } from './Kisalt';
import { Check, ChevronLeft, ChevronRight, Clock, House, MapPin, MapPinOff, Pencil, ShieldAlert, TriangleAlert, X } from 'lucide-react';
import { addDays, fmtD, isoD, nf, today } from '../lib/format';
import { KONUM_RENK, konumOzet, mesafeMetni, mesaiMetni, UZAK_SECENEK, VARSAYILAN_UZAK_M, type KonumGunu, type KonumNokta, type UyeNoktasi } from '../domain/konum';
import { KONUM_EK, KONUM_OLAY, konumlarGetir, NOKTA_EK, uyeNoktaKaydet, uzakSinirKaydet } from '../data/koopKonum';
import { useApp } from '../state/AppContext';
import { useCanli } from '../data/canli';
import { Badge, Card, Note } from './ui';
import { MesaiFormu } from './KoopMesai';

const KonumHaritasi = lazy(() => import('./KonumHaritasi'));
const saat = (d: Date) => d.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });

export function KoopKonumlar({ koopId, demo, merkez }: { koopId: string; demo: boolean; merkez?: [number, number] }) {
  const [gun, setGun] = useState(() => today());
  const { toast } = useApp();
  const [v, setV] = useState<(KonumGunu & { noktaEk?: boolean }) | null | undefined>(undefined);
  const [isle, setIsle] = useState('');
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
  // haritada: seçili toplayıcının üyeleri (atanmış ya da o gün sütünü kaydettiği)
  const uyeler = useMemo(() => (v?.uyeler ?? []).filter((u) => !secili || u.toplayiciId === secili || noktalar.some((n) => n.uyeId === u.id)), [v?.uyeler, secili, noktalar]);

  const noktaDegistir = async (u: { id: string; ad: string }, p: { lat: number; lng: number } | null, mesaj: string) => {
    setIsle(u.id);
    try { await uyeNoktaKaydet(koopId, u.id, p, demo); toast(mesaj); yukle(); }
    catch (e) { toast((e as { message?: string })?.message || 'Kaydedilemedi. İnternet bağlantınızı kontrol edin.'); }
    setIsle('');
  };
  const sinirDegistir = async (metre: number) => {
    try { await uzakSinirKaydet(koopId, metre, demo); toast(`Uzak kayıt sınırı ${mesafeMetni(metre)} yapıldı`); yukle(); }
    catch (e) { toast((e as { message?: string })?.message || 'Kaydedilemedi. İnternet bağlantınızı kontrol edin.'); }
  };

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
        <Aciklama baslik="Konum ne zaman görünür?">Toplayıcıların konumu yalnız bu saatlerde, toplayıcı onay verdiyse ve uygulaması açıkken alınır. Konumları yalnız yöneticiler görür; 90 gün sonra silinir.</Aciklama>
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
                        : !c.onay ? 'Konum onayı vermedi' : !c.aktif ? 'Pasif çalışan' : bugun ? 'Bugün konum yok' : 'Bu gün konum yok'}</small>
                      {o.uzak > 0 && <><br /><small className="konum-uzak-yazi"><TriangleAlert aria-hidden />{o.uzak} uzak kayıt</small></>}</span>
                    {!c.onay && <MapPinOff aria-hidden className="muted" />}
                  </button>
                </li>
              );
            })}
          </ul>
          {v.noktalar.length
            ? <Suspense fallback={<div className="konum-harita yukleniyor" aria-busy="true" />}>
                <KonumHaritasi noktalar={noktalar} calisanlar={calisanlar} renk={renk} merkez={merkez} uyeler={uyeler} />
              </Suspense>
            : <p className="muted konum-bos">{!v.mesai ? 'Mesai saatleri girilince toplayıcıların konumu burada görünür.' : bugun ? (v.mesaide ? 'Bugün henüz konum gelmedi. Toplayıcı uygulamayı açıp konum onayı verdiğinde burada görünür.' : 'Bugün konum yok. Konum yalnız mesai saatlerinde alınır.') : 'Bu gün için konum kaydı yok.'}</p>}
          {secili && <button className="linkbtn" onClick={() => setSecili(null)}>Bütün toplayıcıları göster</button>}
          <ToplamaNoktalari v={v} calisanlar={calisanlar} isle={isle} bugun={bugun} noktaDegistir={noktaDegistir} sinirDegistir={sinirDegistir} />
        </Card>
      )}
      {mesaiAc && <MesaiFormu mesai={v.mesai} koopId={koopId} demo={demo} kapat={() => setMesaiAc(false)} kaydedildi={() => { setMesaiAc(false); yukle(); }} />}
    </>
  );
}

/** 3.98: onay bekleyen toplama noktaları, günün uzak kayıtları ve uzak kayıt sınırı */
function ToplamaNoktalari({ v, calisanlar, isle, bugun, noktaDegistir, sinirDegistir }: {
  v: KonumGunu & { noktaEk?: boolean }; calisanlar: { id: string; ad: string }[]; isle: string; bugun: boolean;
  noktaDegistir: (u: { id: string; ad: string }, p: { lat: number; lng: number } | null, mesaj: string) => Promise<void>;
  sinirDegistir: (metre: number) => Promise<void>;
}) {
  if (v.noktaEk) return <div className="konum-noktalar"><Note icon={House}>{NOKTA_EK}</Note></div>;
  const bekleyen = v.uyeler.filter((u) => !u.onay);
  const onayli = v.uyeler.length - bekleyen.length;
  const uzaklar = v.noktalar.filter((n) => n.uzak);
  const sinir = v.mesai?.uzakM ?? VARSAYILAN_UZAK_M;
  const ad = new Map(calisanlar.map((c) => [c.id, c.ad]));
  const uye = new Map(v.uyeler.map((u) => [u.id, u]));
  const secenek = UZAK_SECENEK.includes(sinir) ? UZAK_SECENEK : [...UZAK_SECENEK, sinir].sort((a, b) => a - b);
  const uyeAdi = (n: KonumNokta) => n.uye ?? uye.get(n.uyeId ?? '')?.ad ?? 'Üye';
  return (
    <div className="konum-noktalar">
      <h3><House aria-hidden />Toplama noktaları</h3>
      {uzaklar.length > 0 && (
        <section aria-label="Uzak kayıtlar">
          <p className="konum-uzak-yazi"><TriangleAlert aria-hidden /><b>{bugun ? 'Bugün' : 'Bu gün'} {uzaklar.length} süt kaydı üyenin toplama noktasından uzakta yapıldı.</b></p>
          <ul className="konum-oneri">
            {uzaklar.map((n, i) => (
              <li key={i}>
                <span><b>{uyeAdi(n)}</b><br />
                  <small className="muted">{saat(n.zaman)} • {ad.get(n.calisanId) ?? 'Toplayıcı'} • noktaya {mesafeMetni(n.mesafeM ?? 0)}</small></span>
                {n.uyeId && <button className="btn sm" disabled={!!isle} onClick={() => void noktaDegistir({ id: n.uyeId!, ad: uyeAdi(n) }, { lat: n.lat, lng: n.lng }, 'Toplama noktası bu kaydın yerine taşındı')}>Noktayı buraya taşı</button>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {bekleyen.length > 0 && (
        <section aria-label="Onay bekleyen toplama noktaları">
          <p style={{ margin: '0 0 6px' }}><b>Onay bekleyen {bekleyen.length} toplama noktası</b><br />
            <small className="muted">Üyenin sütü ilk kez kaydedildiği yer öneri olarak gelir. Doğruysa onaylayın; yanlışsa kaldırın, sonraki süt kaydı yeniden önerir.</small></p>
          <ul className="konum-oneri">
            {bekleyen.map((u: UyeNoktasi) => (
              <li key={u.id}>
                <span><b>{u.ad}</b><br /><small className="muted">{u.zaman ? `${fmtD(u.zaman)} ${saat(u.zaman)} süt kaydının yeri` : 'İlk süt kaydının yeri'}</small></span>
                <span className="konum-oneri-dug">
                  <button className="btn sm primary" disabled={!!isle} aria-label={`${u.ad} toplama noktasını onayla`} onClick={() => void noktaDegistir(u, { lat: u.lat, lng: u.lng }, 'Toplama noktası onaylandı')}><Check aria-hidden />Onayla</button>
                  <button className="btn sm" disabled={!!isle} aria-label={`${u.ad} önerisini kaldır`} onClick={() => void noktaDegistir(u, null, 'Öneri kaldırıldı')}><X aria-hidden />Kaldır</button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="muted" style={{ margin: '4px 0' }}>
        {onayli ? `${onayli} üyenin toplama noktası onaylı.` : 'Henüz onaylı toplama noktası yok.'} Süt kaydı onaylı noktaya sınırdan uzaksa "uzak kayıt" diye işaretlenir; kaydı engellemez.
      </p>
      <label className="konum-sinir">Uzak kayıt sınırı
        <select className="inp" value={sinir} disabled={!v.mesai} onChange={(e) => void sinirDegistir(Number(e.target.value))}>
          {secenek.map((m) => <option key={m} value={m}>{mesafeMetni(m)}</option>)}
        </select>
      </label>
    </div>
  );
}
