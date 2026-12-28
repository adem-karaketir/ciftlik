/**
 * Kooperatifin kendi hesabını açması ve onay isteği (Sürüm 5.31). Hesap hemen açılır; süt, yem, cari, depo ve çalışan işlemleri
 * vergi numarası yazılıp Agrovia onayladıktan sonra açılır. Kilit veritabanındadır, burada yalnız anlatılır.
 */
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Building2, Check, CircleAlert, Clock, RefreshCw, Send } from 'lucide-react';
import { BottomSheet } from '../components/BottomSheet';
import { MetinAlani } from '../components/form';
import { Note } from '../components/ui';
import { WhatsappDestek } from '../components/WhatsappDestek';
import { koopBilgisiYenile } from '../data/koopKaynak';
import { KOOP_KAYIT_KAPALI, koopHesapDurumu, koopOlustur, koopOnayaGonder } from '../data/koopOnay';
import { koopSureUyarisi, vergiNoHatasi, type KoopOnayBilgi } from '../domain/koopOnay';
import { useApp } from '../state/AppContext';

const DESTEK_METNI = 'Merhaba, Agrovia kooperatif hesabım için yazıyorum.';

/** Yeni hesapta "Kooperatifimi yönetmek" seçilince: ad ve yer yazılır, panel hemen açılır */
export function KoopKur({ adSoyad, geri }: { adSoyad: string; geri: () => void }) {
  const { oturum, toast } = useApp();
  const nav = useNavigate();
  const [ad, setAd] = useState('');
  const [il, setIl] = useState('');
  const [ilce, setIlce] = useState('');
  const [yetkili, setYetkili] = useState(adSoyad);
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  useEffect(() => { if (adSoyad) setYetkili((y) => y || adSoyad); }, [adSoyad]);
  const yaz = (f: (v: string) => void) => (v: string) => { f(v); setHata(''); };
  const kur = async () => {
    if (ad.trim().length < 3) return setHata('Kooperatifin adını yazın.');
    if (il.trim().length < 2 || ilce.trim().length < 2) return setHata('İl ve ilçeyi yazın.');
    if (yetkili.trim().length < 3) return setHata('Adınızı ve soyadınızı yazın.');
    setBekle(true);
    const h = await koopOlustur({ ad, il, ilce, yetkili });
    if (!h && oturum?.id) await koopBilgisiYenile(oturum.id);
    setBekle(false);
    if (h) return setHata(h);
    toast('Kooperatif hesabınız açıldı.');
    nav('/kooperatif', { replace: true });
  };
  return (
    <>
      <h1 className="kurulum-baslik" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><Building2 aria-hidden />Kooperatifinizi kurun</h1>
      <p className="muted" style={{ margin: 0 }}>Paneliniz hemen açılır. Süt alımına başlamadan önce vergi numaranızı isteriz.</p>
      <MetinAlani etiket="Kooperatifin adı" deger={ad} onChange={yaz(setAd)} otomatikOdak yerTutucu="Örn. Yeşilova Tarımsal Kalkınma Kooperatifi" />
      <MetinAlani etiket="İl" deger={il} onChange={yaz(setIl)} />
      <MetinAlani etiket="İlçe" deger={ilce} onChange={yaz(setIlce)} />
      <MetinAlani etiket="Adınız soyadınız" deger={yetkili} onChange={yaz(setYetkili)} />
      {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
      {hata === KOOP_KAYIT_KAPALI && <WhatsappDestek metin={DESTEK_METNI} />}
      <button className="btn primary block" onClick={() => void kur()} disabled={bekle}><Check aria-hidden />{bekle ? 'Açılıyor…' : 'Kooperatif panelini aç'}</button>
      <button className="btn block" onClick={geri}><ArrowLeft aria-hidden />Çiftlik kuracağım</button>
    </>
  );
}

/** Panelin üstündeki onay ve süre şeridi. Onaylı ve süresi uzak kooperatifte hiçbir şey göstermez. */
export function KoopHesapSeridi({ koopId, yonetici }: { koopId: string; yonetici: boolean }) {
  const { toast } = useApp();
  const [d, setD] = useState<Awaited<ReturnType<typeof koopHesapDurumu>>>({});
  const [form, setForm] = useState(false);
  const [bakiyor, setBakiyor] = useState(false);
  const yukle = useCallback(() => koopHesapDurumu(koopId).then((x) => { setD(x); return x; }).catch(() => null), [koopId]);
  const onay = d.onay?.onay;
  useEffect(() => { void yukle(); }, [yukle]);
  // Onay beklerken uygulamaya geri dönülünce sonuç kendiliğinden sorulur
  useEffect(() => {
    if (onay !== 'bekliyor') return;
    const f = () => { if (document.visibilityState === 'visible') void yukle(); };
    document.addEventListener('visibilitychange', f);
    return () => document.removeEventListener('visibilitychange', f);
  }, [onay, yukle]);
  const bak = async () => {
    setBakiyor(true); const x = await yukle(); setBakiyor(false);
    toast(!x ? 'Sorulamadı. İnternetinizi kontrol edin.' : x.onay?.onay === 'onayli' ? 'Kooperatifiniz onaylandı. Süt alımına başlayabilirsiniz.' : x.onay?.onay === 'bekliyor' ? 'Henüz sonuçlanmadı.' : 'Sonuç geldi.');
  };
  const sure = yonetici ? koopSureUyarisi(d.sure) : null;
  return (
    <>
      {d.onay && onay !== 'onayli' && (
        <section className={`abone-serit koop-hesap ${onay === 'reddedildi' ? 'danger' : onay === 'bekliyor' ? 'info' : 'warn'}`} aria-label="Hesap onayı">
          {onay === 'bekliyor' ? <Clock aria-hidden /> : <CircleAlert aria-hidden />}
          <div style={{ flex: 1, minWidth: 0 }}>
            <b>{onay === 'bekliyor' ? 'Onayınız bekleniyor' : onay === 'reddedildi' ? 'Onay için düzeltme gerekiyor' : 'Başlamadan önce hesabınızı onaylatın'}</b>
            <span>{onay === 'bekliyor' ? 'Vergi numaranızı kontrol ediyoruz. Bu arada paneli gezebilir, üyelerinizi ve fiyatlarınızı girebilirsiniz.'
              : onay === 'reddedildi' ? d.onay.cevap ?? 'Bilgilerinizi düzeltip yeniden gönderin.'
              : 'Üyelerinizi ve fiyatlarınızı şimdiden girebilirsiniz. Süt alımı, yem, ödeme, depo ve çalışan hesapları onaydan sonra açılır.'}</span>
          </div>
          {d.onay.ana && (onay === 'bekliyor' ? <button className="btn sm" onClick={() => void bak()} disabled={bakiyor}><RefreshCw aria-hidden />{bakiyor ? 'Bakılıyor…' : 'Sonuca bak'}</button>
            : <button className="btn primary sm" onClick={() => setForm(true)}>{onay === 'reddedildi' ? 'Düzelt' : 'Onaya gönder'}</button>)}
        </section>)}
      {sure && <div className={`abone-serit ${sure.ton}`} role={sure.ton === 'danger' ? 'alert' : 'status'}><CircleAlert aria-hidden /><div style={{ flex: 1, minWidth: 0 }}><b>{sure.baslik}</b><span>{sure.metin}</span></div>
        <WhatsappDestek ince metin={DESTEK_METNI} /></div>}
      <BottomSheet open={form} title="Hesabınızı onaylatın" onClose={() => setForm(false)}>
        {form && d.onay && <OnayFormu koopId={koopId} o={d.onay} bitti={() => { setForm(false); toast('Gönderildi. Kontrol edip onaylayacağız.'); void yukle(); }} />}
      </BottomSheet>
    </>
  );
}

function OnayFormu({ koopId, o, bitti }: { koopId: string; o: KoopOnayBilgi; bitti: () => void }) {
  const [no, setNo] = useState(o.vergiNo ?? '');
  const [ad, setAd] = useState(o.yetkiliAd ?? '');
  const [tel, setTel] = useState(o.telefon ?? '');
  const [h, setH] = useState<{ no?: string; ad?: string; tel?: string; genel?: string }>({});
  const [bekle, setBekle] = useState(false);
  const gonder = async () => {
    const r = tel.replace(/\D/g, '').replace(/^90(?=\d{10}$)/, '');
    const y = { no: vergiNoHatasi(no), ad: ad.trim().length < 3 ? 'Adınızı ve soyadınızı yazın.' : undefined, tel: /^0?[1-9]\d{9}$/.test(r) ? undefined : 'Telefonunuzu 0 ile başlayarak yazın.' };
    setH(y);
    if (y.no || y.ad || y.tel) return;
    setBekle(true);
    const e = await koopOnayaGonder(koopId, no.replace(/\s/g, ''), ad.trim(), tel);
    setBekle(false);
    if (e) return setH({ genel: e });
    bitti();
  };
  return (
    <div className="form">
      <p className="muted" style={{ margin: 0 }}>Hesabın gerçekten kooperatife ait olduğunu bu numarayla kontrol ederiz.</p>
      <MetinAlani etiket="Kooperatifin vergi numarası" deger={no} onChange={(v) => { setNo(v); setH({}); }} tur="tel" ipucu="10 hane. Vergi levhasında yazar." hata={h.no} otomatikOdak />
      <MetinAlani etiket="Adınız soyadınız" deger={ad} onChange={(v) => { setAd(v); setH({}); }} hata={h.ad} />
      <MetinAlani etiket="Telefonunuz" deger={tel} onChange={(v) => { setTel(v); setH({}); }} tur="tel" ipucu="Sorumuz olursa sizi ararız." hata={h.tel} />
      {h.genel && <p className="err" role="alert">{h.genel}</p>}
      <button className="btn primary block" onClick={() => void gonder()} disabled={bekle}><Send aria-hidden />{bekle ? 'Gönderiliyor…' : 'Onaya gönder'}</button>
    </div>
  );
}
