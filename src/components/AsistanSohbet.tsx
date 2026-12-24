/**
 * Agrovia AI sohbeti: çiftlik uygulamasında (/asistan) ve kooperatif panelinde (/kooperatif/asistan) aynı ekran.
 * Uygulama kullanımı ve hayvancılık soruları; işletmenin kayıtlarını görmez, kayıt yapmaz.
 * Sohbet hiçbir yere yazılmaz: yalnız bellekte durur (kaynak yazıya gidip dönünce kaybolmasın), sayfa kapanınca veya "Yeni sohbet" ile silinir.
 */
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, MessageSquarePlus, Send, ShieldCheck, Sparkles, Square, WifiOff } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { asistanDurumYenile, asistanSor, useAsistanDurum, type Yer } from '../data/asistan';
import { AsistanMesaj, type Mesaj } from './AsistanMesaj';
import { Card, EmptyState, Note } from './ui';
import { AI_AD, AI_GIZLILIK, AI_UYARI, ILK_ONERILER, ilgiliOneriler, KOOP_ILK, SORU_EN_COK } from '../lib/asistanMetin';
import { useBaglanti } from '../lib/baglanti';
import { demoMode } from '../lib/supabase';
import type { Soran } from '../../supabase/functions/asistan/kapsam.ts';

const BILGI_ANAHTAR = 'agrovia_ai_bilgi';
let sohbet: { kime: string; L: Mesaj[] } = { kime: '', L: [] };
let sayac = 0;
/** Bu hatalarda yeniden denemek işe yaramaz */
const TEKRARSIZ = new Set(['giris', 'uye_degil', 'kapali', 'isletme_kapali', 'abonelik', 'kota_kisi', 'kota_isletme', 'kota_genel', 'servis_gun', 'servis_buyuk', 'uzun', 'bos', 'istek']);
const KOTA: Record<string, string> = {
  kota_kisi: 'Bugünkü soru hakkınız bitti. Gece yarısı yenilenir.',
  kota_isletme: 'İşletmenizin bugünkü soru hakkı bitti. Gece yarısı yenilenir.',
  kota_genel: 'Agrovia AI bugün çok yoğun, günlük sınır doldu. Yarın yeniden deneyin.',
  abonelik: 'Aboneliğinizin süresi bittiği için soru sorulamaz.',
};

/** Çiftlik ve kooperatif panelinde farklı yazılan yerler */
const YAZI = {
  ciftlik: { kayit: 'Agrovia AI çiftliğinizin kayıtlarını görmez', karsila: 'Hayvan bakımı, süt, yem veya uygulamanın kullanımı hakkında sorun.',
    kapali: 'Bu işletmede kapatılmış. İşletme sahibi Ayarlar › Agrovia AI bölümünden açabilir.', yardim: 'Yardım ve Bilgi bankası sayfalarına bakabilirsiniz.' },
  koop: { kayit: 'Agrovia AI kooperatifinizin kayıtlarını (üye, süt, para) görmez', karsila: 'Panelin kullanımı, süt toplama, süt kalitesi, yem veya hayvan bakımı hakkında sorun.',
    kapali: 'Bu kooperatifte kapatılmış. Kooperatif yöneticisi açabilir.', yardim: 'sağ üstteki ? düğmesine bakabilirsiniz.' },
};
const KOOP_KOTA = 'Kooperatifinizin bugünkü soru hakkı bitti. Gece yarısı yenilenir.';

/** `ac`: kaynak yazıyı açar • `alt`: sohbet boşken veya AI kapalıyken altta görünen bölüm (kooperatifte aç/kapat ayarı) */
interface SohbetProps { yer: Yer; soran: Soran; ac: (adres: string) => void; alt?: ReactNode }
/** Kişi, işletme veya rol değişince sohbet baştan kurulur: önceki yerin sorusu ve süren cevabı taşınmaz (Sürüm 5.10) */
export function AsistanSohbet(p: SohbetProps) {
  const { oturum } = useApp();
  const kime = `${oturum?.id ?? ''}/${p.yer.koop ? 'k' : ''}${p.yer.id}/${p.soran}`;
  return <Sohbet key={kime} kime={kime} {...p} />;
}

function Sohbet({ yer, soran, ac, alt, kime }: SohbetProps & { kime: string }) {
  const nav = useNavigate();
  const Y = YAZI[yer.koop ? 'koop' : 'ciftlik'];
  const kota = (kod: string): string | undefined => (yer.koop && kod === 'kota_isletme' ? KOOP_KOTA : KOTA[kod]);
  const d = useAsistanDurum(yer);
  const { cevrimici } = useBaglanti();
  // 'Çiftliğime sor' ekranından taşınan soru yalnız kutuya yazılır; göndermeye kişi karar verir. Yeni sohbetle başlar: eski sorular da birlikte gitmesin.
  // Soru okununca tarayıcı geçmişinden silinir: geri dönünce veya sayfa yenilenince silinmiş soru kutuya geri gelmez, sohbet de korunur.
  const konum = useLocation(), ham0 = (konum.state as { soru?: unknown } | null)?.soru;
  const [tasinan] = useState(() => (typeof ham0 === 'string' ? ham0.slice(0, 200) : ''));
  useEffect(() => { if (ham0 !== undefined) nav(konum.pathname + konum.search, { replace: true, state: null }); }, [ham0, konum.pathname, konum.search, nav]);
  const [L, setL] = useState<Mesaj[]>(() => (sohbet.kime === kime && !tasinan ? sohbet.L : []));
  const [soru, setSoru] = useState(tasinan);
  const [onay, setOnay] = useState(() => { try { return demoMode || localStorage.getItem(BILGI_ANAHTAR) === '1'; } catch { return demoMode; } });
  const durdur = useRef<AbortController | null>(null);
  const son = useRef<HTMLDivElement>(null);
  const kutu = useRef<HTMLTextAreaElement>(null);
  const izle = useRef(false);
  const yaziyor = L[L.length - 1]?.durum === 'yaziyor';

  useEffect(() => { sohbet = { kime, L }; }, [kime, L]);
  // Ekran kapanınca süren cevap kesilir; bellekte "yazılıyor" diye kalmaz
  useEffect(() => () => {
    durdur.current?.abort();
    sohbet = { ...sohbet, L: sohbet.L.map((m) => (m.durum === 'yaziyor' ? { ...m, durum: 'durdu' as const } : m)) };
  }, []);
  // Yeni metin geldikçe aşağı kayar; kullanıcı yukarı çıkarsa yerinde kalır, yeniden en alta inince izlemeye devam eder
  useEffect(() => {
    let y = window.scrollY;
    const kaydi = () => {
      if (window.scrollY < y - 4) izle.current = false;
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 160) izle.current = true;
      y = window.scrollY;
    };
    window.addEventListener('scroll', kaydi, { passive: true });
    return () => window.removeEventListener('scroll', kaydi);
  }, []);
  useEffect(() => { if (L.length && izle.current) son.current?.scrollIntoView({ block: 'end' }); }, [L]);

  const sor = async (ham: string, onceki: Mesaj[] = L) => {
    const metin = ham.trim();
    if (metin.length < 2 || durdur.current) return;
    const c = new AbortController();
    durdur.current = c;
    const gecmis = onceki.filter((m) => m.kim === 'ben').map((m) => m.metin);
    const no = ++sayac;
    const yaz = (f: (m: Mesaj) => Mesaj) => setL((x) => x.map((m) => (m.no === no ? f(m) : m)));
    setL([...onceki, { no: ++sayac, kim: 'ben', metin }, { no, kim: 'asistan', metin: '', durum: 'yaziyor' }]);
    setSoru('');
    izle.current = true;
    try {
      for await (const o of asistanSor(yer, soran, metin, gecmis, c.signal)) {
        if (c.signal.aborted) break;
        if (o.t === 'parca') yaz((m) => ({ ...m, metin: m.metin + o.m }));
        else if (o.t === 'degistir') yaz((m) => ({ ...m, metin: o.m }));
        else if (o.t === 'bitti') yaz((m) => ({ ...m, durum: 'bitti', kaynaklar: o.kaynaklar, tur: o.tur, silinen: o.silinen }));
        else yaz((m) => ({ ...m, durum: 'hata', hata: o.mesaj, tekrar: !TEKRARSIZ.has(o.kod) }));
      }
    } finally {
      if (c.signal.aborted) yaz((m) => (m.durum === 'yaziyor' ? { ...m, durum: 'durdu' } : m));
      if (durdur.current === c) durdur.current = null;
      // Durdurulan veya kopan soruda da kalan hak sunucudan güncellenir
      if (!demoMode) asistanDurumYenile(yer);
    }
  };
  const yeni = () => { durdur.current?.abort(); durdur.current = null; setL([]); setSoru(''); kutu.current?.focus(); };
  const onayla = () => { try { localStorage.setItem(BILGI_ANAHTAR, '1'); } catch { /* yok say */ } setOnay(true); };
  const yenidenDene = () => { const i = L.length - 2; if (i >= 0 && L[i].kim === 'ben') void sor(L[i].metin, L.slice(0, i)); };
  const gonder = (e: FormEvent) => { e.preventDefault(); void sor(soru); };

  const baslik = <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button><h1 style={{ flex: 1 }}>{AI_AD}</h1>
    {L.length > 0 && <button className="btn sm" onClick={yeni}><MessageSquarePlus aria-hidden />Yeni sohbet</button>}</div>;

  if (d === undefined && !L.length) return <>{baslik}<p className="muted" role="status">Yükleniyor…</p></>;
  if (d === null && !L.length) return <>{baslik}<EmptyState icon={WifiOff} title="İnternet yok" text="Agrovia AI internetle çalışır. Bağlantı gelince sayfayı yeniden açın." /></>;
  if (d && !d.gorunur) return <>{baslik}<EmptyState icon={Sparkles} title="Agrovia AI kapalı" text={d.isletmeKapali ? Y.kapali : 'Şu an kullanıma açık değil. Sorularınız için ' + Y.yardim} />{alt}</>;
  if (!onay) return <>{baslik}
    <Card title="Başlamadan önce" icon={ShieldCheck}>
      <ul className="yd-liste">
        <li>{AI_GIZLILIK}</li>
        <li>{Y.kayit} ve hiçbir kaydı değiştirmez. Önce bilgi bankası ve yardım yazılarına bakar; orada yoksa genel hayvancılık bilgisiyle cevap verir ve bunu belirtir.</li>
        <li>Teşhis koymaz, ilaç, doz ve ev ilacı söylemez. {AI_UYARI}</li>
        <li>Soru ve cevaplarınız Agrovia'da saklanmaz.</li>
      </ul>
      <button className="btn primary block" style={{ marginTop: 12 }} onClick={onayla}>Anladım, başla</button>
    </Card></>;

  const engel = d?.sebep ? kota(d.sebep) ?? null : null;
  const hak = d?.kalan ?? null;
  const sonMesaj = L[L.length - 1];
  const oneri = !L.length ? (soran === 'ciftlik' ? ILK_ONERILER : KOOP_ILK[soran]) : sonMesaj.durum === 'bitti' ? ilgiliOneriler(sonMesaj.kaynaklar?.[0]?.adres, L.filter((m) => m.kim === 'ben').map((m) => m.metin), soran) : [];
  const kapali = !!engel || !cevrimici;
  return (
    <div className="ai-sayfa">
      {baslik}
      {demoMode && <Note icon={Sparkles}>Örnek mod: cevaplar doğrudan bilgi bankasından gelir, yapay zekâya bağlanılmaz.</Note>}
      {!L.length && <div className="ai-karsila"><Sparkles aria-hidden /><h2>Ne öğrenmek istiyorsunuz?</h2><p className="muted">{Y.karsila}</p></div>}
      <div className="ai-liste" role="log" aria-label="Sohbet" aria-busy={yaziyor}>
        {L.map((m, i) => <AsistanMesaj key={m.no} m={m} ac={ac} yenidenDene={m.tekrar && i === L.length - 1 && !kapali ? yenidenDene : undefined} />)}
      </div>
      {oneri.length > 0 && !kapali && <div className="ai-oneri" role="group" aria-label="Önerilen sorular">{oneri.map((s) => <button key={s} onClick={() => void sor(s)}>{s}</button>)}</div>}
      {!L.length && alt}
      <div ref={son} className="ai-son" />
      <form className="ai-yaz" onSubmit={gonder}>
        {!cevrimici ? <p className="ai-engel" role="status"><WifiOff aria-hidden />İnternet yok; bağlantı gelince sorabilirsiniz.</p> : engel && <p className="ai-engel" role="status">{engel}</p>}
        <div className="ai-kutu">
          <textarea ref={kutu} rows={1} className="inp" aria-label="Sorunuz" placeholder="Sorunuzu yazın" value={soru} maxLength={SORU_EN_COK} disabled={kapali}
            onChange={(e) => setSoru(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); if (!yaziyor) void sor(soru); } }} />
          {yaziyor ? <button type="button" className="btn ai-gonder" onClick={() => durdur.current?.abort()} aria-label="Durdur"><Square aria-hidden /></button>
            : <button type="submit" className="btn primary ai-gonder" disabled={kapali || soru.trim().length < 2} aria-label="Gönder"><Send aria-hidden /></button>}
        </div>
        <small className="muted">{soru.length > SORU_EN_COK - 100 ? `${soru.length} / ${SORU_EN_COK} harf` : <>{!demoMode && hak !== null && !engel && <b>Bugün {hak} soru hakkınız var. </b>}Ad, telefon, adres, küpe numarası yazmayın.</>}</small>
      </form>
    </div>
  );
}
