/**
 * Sürüm 4.26: e-Devlet'ten toplu kayıt için resimli "Nasıl yaparım?" (işletme sahibinin gönderdiği ekran görüntüleriyle).
 * Kaydırılabilir 5 adım; her adımda tek satır yazı ve görsel; basılacak yer turuncu çerçeveli.
 */
import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, FileUp, Share, Printer } from 'lucide-react';

type Adim = { baslik: string; yazi: React.ReactNode; gorsel: React.ReactNode };

const Telefon = ({ children }: { children: React.ReactNode }) => <div className="er-tel">{children}</div>;

const ADIMLAR: Adim[] = [
  { baslik: 'Siteyi açın', yazi: <><b>e-Devlet'te aç</b>'a basın. Sayfa <b>Safari veya Chrome'da</b> açılmalı; e-Devlet uygulamasında Yazdır yok.</>,
    gorsel: <Telefon><div className="er-url">🔒 turkiye.gov.tr</div><span className="er-btn"><ExternalLink aria-hidden />e-Devlet'te aç</span><small>Uygulamada açılırsa: <b>Bağlantıyı kopyala</b> › tarayıcıya yapıştır</small></Telefon> },
  { baslik: 'Giriş yapın', yazi: <><b>Kimliğimi Şimdi Doğrula</b>'ya basıp e-Devlet şifrenizle girin.</>,
    gorsel: <img src="/rehber/edevlet-giris.webp" alt="e-Devlet sayfasında Kimliğimi Şimdi Doğrula düğmesi" loading="lazy" /> },
  { baslik: "Yazdır'a basın", yazi: <>Hayvan listeniz açılınca sağ üstteki <b>Yazdır</b>'a basın.</>,
    gorsel: <img src="/rehber/edevlet-yazdir.webp" alt="Hayvan listesinin üstünde Yazdır düğmesi" loading="lazy" /> },
  { baslik: 'PDF olarak kaydedin', yazi: <><b>iPhone:</b> üstteki <Share aria-label="Paylaş" className="er-ic" /> › <b>Dosyalara Kaydet</b>. <b>Android:</b> yazıcı yerine <b>PDF olarak kaydet</b>.</>,
    gorsel: <Telefon><div className="er-yazdir"><Printer aria-hidden /><span>Yazıcı</span><b className="er-cerceve">PDF olarak kaydet</b></div>
      <div className="er-paylas"><span>Paylaş</span><b className="er-cerceve">Dosyalara Kaydet</b></div></Telefon> },
  { baslik: 'Belgeyi seçin', yazi: <>Agrovia'ya dönüp <b>Belgeyi seç (PDF)</b>'e basın, listeyi kontrol edip <b>Ekle</b> deyin.</>,
    gorsel: <Telefon><span className="er-btn birincil er-cerceve"><FileUp aria-hidden />Belgeyi seç (PDF)</span><div className="er-satir">☑ TR50 589416 • Dişi</div><div className="er-satir">☑ TR50 773272 • Erkek</div><span className="er-btn birincil">2 hayvanı ekle</span></Telefon> },
];

export function EdevletRehber() {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const git = (n: number) => { const k = Math.max(0, Math.min(ADIMLAR.length - 1, n)); setI(k); ref.current?.children[k]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' }); };
  return (
    <div className="er" role="region" aria-label="Nasıl yaparım">
      <div className="er-kay" ref={ref} onScroll={(e) => { const el = e.currentTarget; const n = Math.round(el.scrollLeft / el.clientWidth); if (n !== i) setI(n); }}>
        {ADIMLAR.map((a, n) => <section key={n} className="er-kart" aria-label={`Adım ${n + 1}: ${a.baslik}`}>
          <div className="er-bas"><span className="er-no">{n + 1}</span><b>{a.baslik}</b></div>
          <p>{a.yazi}</p>
          <div className="er-gorsel">{a.gorsel}</div>
        </section>)}
      </div>
      <div className="er-alt">
        <button type="button" className="icon-btn" aria-label="Önceki adım" disabled={i === 0} onClick={() => git(i - 1)}><ChevronLeft aria-hidden /></button>
        <span className="er-nokta" aria-label={`Adım ${i + 1} / ${ADIMLAR.length}`}>{ADIMLAR.map((_, n) => <button type="button" key={n} aria-label={`${n + 1}. adım`} aria-current={n === i} onClick={() => git(n)} />)}</span>
        <button type="button" className="icon-btn" aria-label="Sonraki adım" disabled={i === ADIMLAR.length - 1} onClick={() => git(i + 1)}><ChevronRight aria-hidden /></button>
      </div>
    </div>
  );
}
