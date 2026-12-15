/**
 * Sürüm 4.16: e-Devlet hayvan listesinden sürüyü tek seferde yükleme (Bölüm 7.2).
 * Agrovia e-Devlet'e kendisi bağlanmaz ve şifre istemez: kullanıcı listeyi kendi telefonunda açar,
 * belgeyi (PDF) indirip buraya yükler ya da tabloyu kopyalayıp yapıştırır. "Nasıl yaparım?" adımları ekranda durur.
 */
import { useMemo, useState } from 'react';
import { CircleAlert, ClipboardPaste, ExternalLink, FileUp, HelpCircle, Copy, Landmark } from 'lucide-react';
import { BottomSheet } from './BottomSheet';
import { Note } from './ui';
import { EDEVLET_LISTE_URL, edevletListeOku, listeAnahtar, type ListeHayvan } from '../domain/edevletListe';
import { kupeGoster } from '../domain/kupeOku';
import { fmtD } from '../lib/format';
import { useVeri } from '../data/VeriContext';
import { useApp } from '../state/AppContext';

export function EdevletSuru({ kapat }: { kapat: () => void }) {
  return <BottomSheet open title="e-Devlet'ten sürü yükle" onClose={kapat}><EdevletSuruIcerik bitti={kapat} /></BottomSheet>;
}

/** Sürüm 4.22: aynı içerik "Hayvan ekle › Toplu kayıt" sekmesinde de kullanılır. */
export function EdevletSuruIcerik({ bitti }: { bitti: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const [metin, setMetin] = useState('');
  const [liste, setListe] = useState<ListeHayvan[] | null>(null);
  const [secim, setSecim] = useState<Set<string>>(new Set());
  const [hata, setHata] = useState('');
  const [okunuyor, setOkunuyor] = useState(false);
  const [kaydediliyor, setKaydediliyor] = useState(false);
  const [nasil, setNasil] = useState(true);

  const kayitli = useMemo(() => new Set(veri.hayvanlar.map((a) => listeAnahtar(a.kupe))), [veri.hayvanlar]);
  const eksik = (h: ListeHayvan) => !h.dob || !h.cins;

  const isle = (s: string) => {
    setMetin(s);
    if (!s.trim()) { setListe(null); setHata(''); return; }
    const L = edevletListeOku(s);
    if (!L.length) { setListe(null); setHata('Bu yazıda küpe numarası bulunamadı. e-Devlet\'teki listeyi "Tümünü seç" ve "Kopyala" ile yeniden alın ya da belgeyi (PDF) yükleyin.'); return; }
    setHata('');
    setListe(L);
    setSecim(new Set(L.filter((h) => !kayitli.has(listeAnahtar(h.kupe)) && !eksik(h)).map((h) => h.kupe)));
    setNasil(false);
  };

  const yapistir = async () => {
    try { isle(await navigator.clipboard.readText()); }
    catch { setHata('Pano okunamadı. Aşağıdaki kutuya parmağınızı basılı tutup "Yapıştır" deyin.'); }
  };

  const pdfSec = async (f: File | undefined) => {
    if (!f) return;
    setOkunuyor(true); setHata('');
    try {
      const { pdfYazi } = await import('../lib/pdfYazi');
      const s = await pdfYazi(f);
      if (!s.trim()) setHata('Belgede yazı bulunamadı (fotoğraf gibi taranmış olabilir). e-Devlet\'teki tabloyu kopyalayıp yapıştırmayı deneyin.');
      else isle(s);
    } catch { setHata('Belge okunamadı. e-Devlet\'ten indirdiğiniz PDF belgesini seçtiğinizden emin olun.'); }
    finally { setOkunuyor(false); }
  };

  // Sayfa e-Devlet uygulamasında açılırsa bağlantı kopyalanıp tarayıcıya yapıştırılır (uygulamada Yazdır yok)
  const paylas = async () => {
    try {
      await navigator.clipboard.writeText(EDEVLET_LISTE_URL); toast('Bağlantı kopyalandı; tarayıcının adres çubuğuna yapıştırın');
    } catch {
      if (navigator.share) { try { await navigator.share({ title: 'e-Devlet hayvan listesi', url: EDEVLET_LISTE_URL }); } catch { /* vazgeçti */ } }
    }
  };

  const degis = (k: string) => setSecim((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });

  const ekle = async () => {
    if (!liste) return;
    const L = liste.filter((h) => secim.has(h.kupe) && !eksik(h));
    if (!L.length) return;
    setKaydediliyor(true);
    const r = await y.hayvanTopluEkle(L.map((h) => ({ kupe: h.kupe, dob: h.dob!, cins: h.cins!, irk: h.irk, anneKupe: h.anneKupe })));
    setKaydediliyor(false);
    if (r.hata) { setHata('Kaydedilemedi: ' + r.hata); return; }
    toast(`${r.eklenen} hayvan sürüye eklendi`);
    bitti();
  };

  const yeniSay = liste?.filter((h) => !kayitli.has(listeAnahtar(h.kupe))).length ?? 0;
  const eksikSay = liste?.filter((h) => !kayitli.has(listeAnahtar(h.kupe)) && eksik(h)).length ?? 0;

  return (
    <>
      <div className="edevlet-kutu" role="group" aria-label="e-Devlet'ten sürü yükle">
        <div className="edevlet-bas"><Landmark aria-hidden /><b>Bütün hayvanlarınızı tek seferde ekleyin</b>
          <button type="button" className="btn ghost sm" aria-expanded={nasil} onClick={() => setNasil(!nasil)}><HelpCircle aria-hidden />Nasıl yaparım?</button></div>
        {nasil && <Note ton="warn" icon={CircleAlert}><b>e-Devlet uygulamasından değil, web sitesinden yapın.</b> Telefondaki e-Devlet uygulamasında <b>Yazdır</b> düğmesi yoktur. Sayfa e-Devlet uygulamasında açılırsa <b>Bağlantıyı kopyala</b>'ya basın, Safari veya Chrome'un adres çubuğuna yapıştırıp oradan giriş yapın.</Note>}
        {nasil && <ol className="edevlet-adim" aria-label="Nasıl yaparım">
          <li>Aşağıdaki <b>e-Devlet'te aç</b> düğmesine basın; "Üzerime Kayıtlı Büyükbaş Hayvan Listelerini Sorgulama" sayfası <b>tarayıcıda</b> (Safari, Chrome) açılır.</li>
          <li><b>Kimliğimi Şimdi Doğrula</b>'ya basıp e-Devlet şifrenizle (ya da internet bankacılığı, mobil imza ile) giriş yapın.</li>
          <li>"Üzerinize Kayıtlı Büyükbaş Hayvanlar" listesi açılınca sağ üstteki <b>Yazdır</b> düğmesine basın.</li>
          <li>Yazdırma ekranında <b>PDF olarak kaydet</b>'i seçin. iPhone'da: üstteki <b>Paylaş</b> simgesi › <b>Dosyalara Kaydet</b>. Android'de: yazıcı yerine <b>PDF olarak kaydet</b> › indir simgesi.</li>
          <li>Agrovia'ya dönüp <b>Belgeyi seç (PDF)</b>'e basın ve kaydettiğiniz belgeyi seçin.</li>
          <li>Çıkan listeyi kontrol edin, eklemek istemediklerinizin işaretini kaldırıp <b>Ekle</b>'ye basın.</li>
          <li className="muted">Başka yol: listede parmağınızı basılı tutup <b>Tümünü seç</b> › <b>Kopyala</b> deyin, buraya dönüp <b>Yapıştır</b>'a basın.</li>
        </ol>}
        <div className="row" style={{ gap: 8 }}>
          <button type="button" className="btn" style={{ flex: 1 }} onClick={() => window.open(EDEVLET_LISTE_URL, '_blank', 'noopener')}><ExternalLink aria-hidden />e-Devlet'te aç</button>
          <button type="button" className="btn" style={{ flex: 1 }} onClick={paylas}><Copy aria-hidden />Bağlantıyı kopyala</button>
        </div>
        <div className="row" style={{ gap: 8 }}>
          <label className="btn primary" style={{ flex: 1 }}><FileUp aria-hidden />{okunuyor ? 'Okunuyor…' : 'Belgeyi seç (PDF)'}
            <input type="file" accept="application/pdf,.pdf" hidden aria-label="e-Devlet belgesi (PDF)" disabled={okunuyor}
              onChange={(e) => { void pdfSec(e.target.files?.[0]); e.target.value = ''; }} /></label>
          <button type="button" className="btn primary" style={{ flex: 1 }} onClick={yapistir}><ClipboardPaste aria-hidden />Yapıştır</button>
        </div>
        <textarea className="inp" rows={3} aria-label="e-Devlet hayvan listesi" placeholder="Ya da kopyaladığınız listeyi bu kutuya yapıştırın" value={metin} onChange={(e) => isle(e.target.value)} />
        {hata && <Note ton="warn" icon={CircleAlert}>{hata}</Note>}
        <p className="muted" style={{ margin: 0, fontSize: '.85em' }}>Agrovia e-Devlet'e kendisi bağlanmaz ve e-Devlet şifrenizi istemez; sorgu sizin telefonunuzda yapılır.</p>
      </div>

      {liste && <div className="stack" style={{ marginTop: 12 }}>
        <p style={{ margin: 0 }}><b className="num">{liste.length}</b> hayvan bulundu{yeniSay < liste.length ? <>, <b className="num">{liste.length - yeniSay}</b> tanesi zaten kayıtlı</> : null}.</p>
        {eksikSay > 0 && <Note ton="warn" icon={CircleAlert}>{eksikSay} hayvanın doğum tarihi veya cinsiyeti okunamadı; bunları "Hayvan ekle" ile tek tek ekleyebilirsiniz.</Note>}
        <ul className="edevlet-liste" aria-label="Bulunan hayvanlar">
          {liste.map((h) => {
            const var_ = kayitli.has(listeAnahtar(h.kupe)), eks = eksik(h);
            return <li key={h.kupe}><label className={var_ || eks ? 'pasif' : ''}>
              <input type="checkbox" checked={!var_ && !eks && secim.has(h.kupe)} disabled={var_ || eks} onChange={() => degis(h.kupe)} />
              <span><b className="num">{kupeGoster(h.kupe)}</b>
                <small className="muted">{[h.cins === 'D' ? 'Dişi' : h.cins === 'E' ? 'Erkek' : null, h.irk ?? 'Melez', h.dob ? fmtD(h.dob) : null, h.anneKupe ? 'Anne ' + kupeGoster(h.anneKupe) : null].filter(Boolean).join(' • ')}
                  {var_ ? ' • Zaten kayıtlı' : eks ? ' • Bilgi eksik' : ''}</small></span></label></li>;
          })}
        </ul>
        <button type="button" className="btn primary block" disabled={!secim.size || kaydediliyor} onClick={ekle}>
          {kaydediliyor ? 'Ekleniyor…' : `${secim.size} hayvanı ekle`}</button>
      </div>}
    </>
  );
}
