/**
 * Abonelik (Bölüm 2.3; Sürüm 3.59): mevcut paket, deneme/bitiş, kullanım, paketler, ödeme geçmişi.
 * Kartla ödeme (iyzico) Faz 2'de; şimdilik havale/EFT talebi e-postayla alınır, platform yöneticisi aboneliği açar.
 */
import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BadgeCheck, CalendarClock, ChevronRight, CircleAlert, Crown, History, Mail, PackageCheck, ShieldCheck, X } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { supabase } from '../lib/supabase';
import { VERI_SORUMLUSU } from '../lib/yasal';
import { fmtD, nf, tl } from '../lib/format';
import { Badge, Card, EmptyState, KV, Note } from '../components/ui';
import { abonelikUyarisi, DONEM_AD, DURUM_AD, kalanGun, onerilenPaket, saltOkunurKalan, UCRETSIZ_HAYVAN, type Abonelik as AbonelikT, type Paket } from '../domain/abonelik';
import type { Ton } from '../components/ui';

export const ABONELIK_EK = 'Abonelik bilgisi için Supabase\'de 20261226000001_abonelik.sql dosyasının çalıştırılması gerekiyor.';
const DURUM_TON: Record<AbonelikT['durum'], Ton> = { beta: 'ok', deneme: 'info', aktif: 'ok', ucretsiz: 'ok', gecikmede: 'warn', sona_erdi: 'danger' };
const KAPAT_ANAHTAR = 'agrovia.abonelikSeridiKapali';

/** Uygulamanın üstündeki abonelik şeridi (bilgi düzeyindekiler bu oturumda kapatılabilir; salt okunur uyarısı kapanmaz) */
export function AbonelikSeridi({ paketsiz }: { /** basit görünümde abonelik sayfası yoktur */ paketsiz?: boolean }) {
  const { veri } = useVeri();
  const nav = useNavigate();
  const u = abonelikUyarisi(veri.abonelik, veri.isletme.rol === 'sahip');
  const anahtar = u ? u.baslik : '';
  const [kapali, setKapali] = useState(() => { try { return sessionStorage.getItem(KAPAT_ANAHTAR); } catch { return null; } });
  if (!u || (u.ton !== 'danger' && kapali === anahtar)) return null;
  const sahip = veri.isletme.rol === 'sahip';
  return (
    <div className={`abone-serit ${u.ton}`} role={u.ton === 'danger' ? 'alert' : 'status'}>
      <CircleAlert aria-hidden />
      <div style={{ flex: 1, minWidth: 0 }}><b>{u.baslik}</b><span>{u.metin}</span></div>
      {sahip && !paketsiz && <button className="btn sm" onClick={() => nav('/abonelik')}>Paketler</button>}
      {u.ton !== 'danger' && <button className="icon-btn" aria-label="Uyarıyı kapat" onClick={() => { try { sessionStorage.setItem(KAPAT_ANAHTAR, anahtar); } catch { /* yok */ } setKapali(anahtar); }}><X aria-hidden /></button>}
    </div>
  );
}

/** Ayarlar'daki kısa özet */
export function AbonelikOzetKarti() {
  const { veri } = useVeri();
  const nav = useNavigate();
  const a = veri.abonelik;
  if (!a) return null;
  const kurucu = a.planKod === 'kurucu';
  const k = kalanGun(a);
  return (
    <Card title="Abonelik" icon={kurucu ? Crown : BadgeCheck} right={<button className="btn sm" onClick={() => nav('/abonelik')}>Ayrıntı<ChevronRight aria-hidden /></button>}>
      <KV rows={[['Paket', <>{a.planAd} <Badge ton={kurucu ? 'earth' : DURUM_TON[a.durum]}>{kurucu ? 'Süresiz' : DURUM_AD[a.durum]}</Badge></>],
        ...(!kurucu && a.bitis && a.durum !== 'beta' ? [[a.durum === 'deneme' ? 'Deneme bitişi' : 'Bitiş', <>{fmtD(a.bitis)}{k != null && k >= 0 && <span className="muted"> • {k === 0 ? 'bugün' : k + ' gün kaldı'}</span>}</>] as [string, ReactNode]] : []),
        ['Hayvan', a.hayvanLimit != null ? `${nf(a.hayvan)} / ${nf(a.hayvanLimit)}` : nf(a.hayvan)]]} />
    </Card>
  );
}

const fiyatMetni = (p: Paket) => (p.aylik === 0 ? 'Süresiz ücretsiz' : p.aylik != null ? `${tl(p.aylik, 0)} / ay` : p.kod === 'kurumsal' ? 'Teklif ile' : 'Fiyat yakında');

function Kullanim({ ad, n, limit }: { ad: string; n: number; limit?: number }) {
  if (limit == null) return <div className="abone-kul"><span>{ad}</span><b className="num">{nf(n)}</b><span className="muted">sınırsız</span></div>;
  const o = Math.min(100, Math.round((n / limit) * 100));
  return (
    <div className="abone-kul">
      <span>{ad}</span><b className="num">{nf(n)} / {nf(limit)}</b>
      <div className="meter" role="meter" aria-label={ad} aria-valuemin={0} aria-valuemax={limit} aria-valuenow={n}><span className={o >= 100 ? 'danger' : o >= 90 ? 'warn' : ''} style={{ width: o + '%' }} /></div>
    </div>
  );
}

interface Olay { zaman: Date; islem: string; planKod?: string; bitis?: Date; tutar?: number; notlar?: string }

export function Abonelik() {
  const nav = useNavigate();
  const { veri } = useVeri();
  const a = veri.abonelik;
  const sahip = veri.isletme.rol === 'sahip';
  const [olaylar, setOlaylar] = useState<Olay[] | null>(null);
  useEffect(() => {
    if (!sahip || veri.kaynak !== 'supabase' || !supabase || !a) { setOlaylar([]); return; }
    let iptal = false;
    void supabase.from('subscription_events').select('zaman, islem, plan_kod, bitis, tutar, notlar').eq('farm_id', veri.isletme.id).order('zaman', { ascending: false }).limit(50)
      .then(({ data, error }) => {
        if (iptal) return;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        setOlaylar(error ? [] : ((data ?? []) as any[]).map((o) => ({ zaman: new Date(o.zaman), islem: o.islem, planKod: o.plan_kod ?? undefined, bitis: o.bitis ? new Date(o.bitis) : undefined, tutar: o.tutar == null ? undefined : Number(o.tutar), notlar: o.notlar ?? undefined })));
      });
    return () => { iptal = true; };
  }, [sahip, veri.kaynak, veri.isletme.id, a]);

  const baslik = <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button><h1 style={{ flex: 1 }}>Abonelik</h1></div>;
  if (!a) return <>{baslik}<EmptyState icon={PackageCheck} title="Abonelik bilgisi yok" text={ABONELIK_EK} /></>;

  const k = kalanGun(a);
  const sk = saltOkunurKalan(a);
  const kurucu = a.planKod === 'kurucu';
  const satis = veri.paketler.filter((p) => p.satista).sort((x, y) => x.sira - y.sira);
  const oneri = onerilenPaket(veri.paketler, a.hayvan);
  const talep = (p?: Paket) => {
    const konu = `Abonelik talebi – ${veri.isletme.ad}${p ? ' – ' + p.ad : ''}`;
    const govde = `Merhaba,\n\n"${veri.isletme.ad}" işletmesi için ${p ? p.ad + ' paketine' : 'aboneliğe'} geçmek istiyorum.\nDönem: aylık / yıllık (birini bırakın)\nHayvan sayısı: ${a.hayvan}\n\nTeşekkürler.`;
    return `mailto:${VERI_SORUMLUSU.eposta}?subject=${encodeURIComponent(konu)}&body=${encodeURIComponent(govde)}`;
  };

  return (
    <>
      {baslik}
      <div className="kolonlar">
        <div className="kolon">
          <Card title="Paketiniz" icon={kurucu ? Crown : BadgeCheck} right={<Badge ton={kurucu ? 'earth' : DURUM_TON[a.durum]}>{kurucu ? 'Süresiz' : DURUM_AD[a.durum]}</Badge>}>
            <div className="abone-plan"><b>{a.planAd}</b>{a.donem && !kurucu && <span className="muted"> • {DONEM_AD[a.donem]}</span>}</div>
            <KV rows={[
              ...(kurucu ? [['Durum', 'Kurucu işletme: süresiz ücretsiz'] as [string, string]] : []),
              ...(a.durum === 'beta' ? [['Durum', 'Beta dönemi: ücretsiz, süre ve sınır yok'] as [string, string]] : []),
              ...(!kurucu && a.bitis && a.durum !== 'beta' ? [[a.durum === 'deneme' ? 'Deneme bitişi' : a.kayitDurum === 'iptal' ? 'Sona erme' : 'Yenileme tarihi',
                <>{fmtD(a.bitis)}{k != null && k >= 0 && <><br /><span className="muted">{k === 0 ? 'bugün' : k + ' gün kaldı'}</span></>}</>] as [string, ReactNode]] : []),
              ...(a.durum === 'gecikmede' ? [['Ek süre', `${sk === 0 ? 'Bugün' : sk + ' gün sonra'} ${a.hayvan <= UCRETSIZ_HAYVAN ? 'Ücretsiz pakete geçer' : 'salt okunur olur'}`] as [string, string]] : []),
            ]} />
            <Kullanim ad="Hayvan" n={a.hayvan} limit={a.hayvanLimit} />
            <Kullanim ad="Kullanıcı" n={a.kullanici} limit={a.kullaniciLimit} />
            <p className="muted" style={{ margin: '8px 0 0', fontSize: 14 }}>Hayvan sayısına yalnız aktif hayvanlar girer; satılan, ölen ve örnek hayvanlar sayılmaz.</p>
          </Card>
          {a.durum === 'sona_erdi' && <Note ton="danger" icon={ShieldCheck}>Hesabınız salt okunur. Kayıtlarınız <b>silinmez</b>; görebilir ve Raporlar'dan Excel'e aktarabilirsiniz. Abonelik açılınca kaldığınız yerden devam edersiniz.</Note>}
          {a.durum === 'beta' && <Note icon={CalendarClock}><b>Agrovia beta döneminde.</b> Bütün özellikler ücretsiz; süre ve hayvan sınırı yok. Beta bitince size <b>60 gün</b> ücretsiz deneme süresi başlar ve önceden haber verilir; kayıtlarınız hiçbir durumda silinmez.</Note>}
          {a.durum === 'deneme' && <Note icon={CalendarClock}>Deneme süresince tüm özellikler açıktır. Süre bitince kayıtlarınız silinmez; {UCRETSIZ_HAYVAN} hayvana kadar ücretsiz devam edersiniz, daha büyük sürüde paket seçersiniz.</Note>}
          {a.durum === 'ucretsiz' && <Note icon={ShieldCheck}>{UCRETSIZ_HAYVAN} hayvana kadar Agrovia süresiz ücretsizdir. {UCRETSIZ_HAYVAN + 1}. hayvanı eklemek için bir paket seçersiniz.</Note>}
          {sahip && olaylar && olaylar.length > 0 && (
            <Card title="Abonelik geçmişi" icon={History}>
              <ul className="abone-gecmis">
                {olaylar.map((o, i) => (
                  <li key={i}><b>{o.islem}</b>{o.tutar != null && <span className="num"> • {tl(o.tutar, 0)}</span>}
                    <span className="muted">{fmtD(o.zaman)}{o.bitis ? ` • bitiş ${fmtD(o.bitis)}` : ''}{o.notlar ? ` • ${o.notlar}` : ''}</span></li>
                ))}
              </ul>
            </Card>
          )}
        </div>
        <div className="kolon">
          {!kurucu && (
            <Card title="Paketler" icon={PackageCheck}>
              <p className="muted" style={{ marginTop: 0 }}>Tüm paketlerde bütün özellikler açıktır; fark hayvan ve kullanıcı sayısıdır. Yıllık ödemede 2 ay hediye.</p>
              <div className="paketler">
                {satis.map((p) => (
                  <div key={p.kod} className={`paket ${p.kod === a.planKod ? 'secili' : ''}`}>
                    <div className="paket-ust"><b>{p.ad}</b>{p.kod === a.planKod ? <Badge ton="ok">Paketiniz</Badge> : p.kod === oneri?.kod && a.planKod === 'deneme' ? <Badge ton="info">Size uygun</Badge> : null}</div>
                    <div className="paket-fiyat">{fiyatMetni(p)}{!!p.yillik && <span className="muted"> • yıllık {tl(p.yillik, 0)}</span>}</div>
                    <div className="muted">{p.aciklama}</div>
                    {p.hayvanLimit != null && a.hayvan > p.hayvanLimit && <div className="paket-not">Şu an {a.hayvan} hayvanınız var; bu pakete sığmaz.</div>}
                    {sahip && p.kod !== a.planKod && p.kod !== 'ucretsiz' && <a className="btn sm" href={talep(p)}><Mail aria-hidden />Bu pakete geç<ChevronRight aria-hidden /></a>}
                  </div>
                ))}
              </div>
              <Note icon={CircleAlert}>Kartla ödeme yakında eklenecek. Şimdilik "Bu pakete geç" düğmesi bize e-posta hazırlar; havale/EFT bilgisini size iletiriz, ödeme gelince aboneliğiniz açılır.</Note>
              {!sahip && <p className="muted">Paket değişikliğini işletme sahibi yapar.</p>}
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
