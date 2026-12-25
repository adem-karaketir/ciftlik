/**
 * Sürüm 4.11: Kooperatifin Excel ile açılışı. Şablon indirilir, doldurulur, yüklenir; uygulama kaydetmeden önce
 * bütün satırları denetler. Kırmızı hata varken hiçbir şey kaydedilmez; sarı uyarılar tek tek onaylanır.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { CircleAlert, ClipboardPaste, Download, FileSpreadsheet, Info, ShieldAlert, TriangleAlert, Upload } from 'lucide-react';
import { useKoop } from '../pages/koopBaglam';
import { useApp } from '../state/AppContext';
import { Note } from './ui';
import { Anahtar } from './form';
import { nf, tl, today } from '../lib/format';
import { xlsxBaytIndir, xlsxKitap } from '../lib/xlsx';
import { DosyaHatasi, tabloOku, type OkunanSayfa } from '../lib/xlsxOku';
import { acilisCevapMetni, acilisDenetle, acilisSablonu, acilisVerisi, sutAraligi, type AcilisDurum, type AcilisSatir, type Bulgu } from '../domain/koopAcilis';
import type { FinansVeri } from '../domain/koopPara';
import { paraHata } from '../data/koopPara';
import { ACILIS_EK } from '../data/koopAcilis';

export function KoopAcilis({ kapat, yapistir }: { kapat: (mesaj?: string) => void; yapistir: () => void }) {
  const { koop, tumUyeler, yem, sut, devir, devirEki, para, paraEki, acilisYukle, paraYenile, demo } = useKoop();
  const { toast } = useApp();
  const T = useMemo(() => today(), []);
  const [finans, setFinans] = useState<FinansVeri | null | undefined>(paraEki ? undefined : null);
  useEffect(() => {
    if (!paraEki) { setFinans(null); return; }
    let iptal = false;
    para.finans().then((f) => { if (!iptal) setFinans(f); }).catch((e) => { if (!iptal) { setFinans(null); toast(paraHata(e)); } });
    return () => { iptal = true; };
  }, [para, paraEki]); // eslint-disable-line react-hooks/exhaustive-deps

  const durum: AcilisDurum = useMemo(() => ({
    bugun: T, uyeler: tumUyeler, yemler: yem ?? [], sut,
    devir: devirEki ? new Map(devir.filter((d) => d.kg > 0).map((d) => [d.uyeId, d.kg])) : null,
    acilis: new Map((finans?.cari ?? []).filter((c) => c.tur === 'acilis' && c.adet > 0).map((c) => [c.uyeId, c.toplam])),
    finans: finans ?? null,
  }), [T, tumUyeler, yem, sut, devir, devirEki, finans]);

  const [dosya, setDosya] = useState<{ ad: string; sayfalar: OkunanSayfa[] } | null>(null);
  const [okuHata, setOkuHata] = useState('');
  const [okunuyor, setOkunuyor] = useState(false);
  const [onay, setOnay] = useState<Set<string>>(new Set());
  const [guncelle, setGuncelle] = useState(false);
  const [bekle, setBekle] = useState(false);
  const [yukHata, setYukHata] = useState('');
  const girdi = useRef<HTMLInputElement>(null);

  const sonuc = useMemo(() => (dosya && finans !== undefined ? acilisDenetle(dosya.sayfalar, durum) : null), [dosya, durum, finans]);
  const onayGereken = sonuc ? sonuc.bulgular.filter((b) => b.onay) : [];
  const eksikOnay = onayGereken.filter((b) => !onay.has(b.kod)).length;
  const yazilacak = sonuc ? sonuc.ozet.yeni + sonuc.ozet.borclu + sonuc.ozet.alacakli + sonuc.ozet.sutUye + sonuc.ozet.yem + (guncelle ? sonuc.farklar.length : 0) : 0;

  const indir = () => {
    xlsxBaytIndir('kooperatif-acilis-sablonu', xlsxKitap(acilisSablonu(durum)));
    toast('Şablon indirildi. Doldurup buradan yükleyin.');
  };
  const sec = async (f?: File) => {
    if (girdi.current) girdi.current.value = '';
    if (!f) return;
    setDosya(null); setOkuHata(''); setYukHata(''); setOnay(new Set()); setGuncelle(false);
    if (f.size > 15 * 1024 * 1024) return setOkuHata('Dosya çok büyük (15 MB üstü). Şablondaki sayfaları kullanın, resim eklemeyin.');
    setOkunuyor(true);
    try { setDosya({ ad: f.name, sayfalar: await tabloOku(await f.arrayBuffer(), f.name) }); }
    catch (e) { setOkuHata(e instanceof DosyaHatasi ? e.message : 'Dosya okunamadı. Şablonu Excel\'de açıp "Excel Çalışma Kitabı (.xlsx)" olarak kaydedin ve yeniden deneyin.'); }
    finally { setOkunuyor(false); }
  };
  const yukle = async () => {
    if (!sonuc || sonuc.hataVar || eksikOnay || !devirEki) return;
    setBekle(true); setYukHata('');
    const r = await acilisYukle(acilisVerisi(sonuc, guncelle));
    setBekle(false);
    if (r.hata || !r.cevap) return setYukHata(r.hata ?? 'Yüklenemedi.');
    paraYenile();
    kapat(acilisCevapMetni(r.cevap) + (demo ? ' (deneme modu)' : ''));
  };

  const ara = sutAraligi(T);
  const o = sonuc?.ozet;
  const hatalar = sonuc?.bulgular.filter((b) => b.tur === 'hata') ?? [];
  const uyarilar = sonuc?.bulgular.filter((b) => b.tur === 'uyari') ?? [];
  const bilgiler = sonuc?.bulgular.filter((b) => b.tur === 'bilgi') ?? [];

  return (
    <div className="form koop-acilis">
      <p style={{ margin: 0 }}>Üyelerinizi, her üyenin <b>devreden hesabını</b> (borç / alacak){ara ? <> ve bu ayın <b>{ara}</b> arası sütünü (üye başına <b>toplam litre</b>)</> : ''} bir Excel dosyasıyla bir kerede yükleyin. Eski kayıtlar tek tek girilmez; her şey bugünden itibaren uygulamada devam eder.</p>
      <ol className="koop-acilis-adim">
        <li><b>Şablonu indirin.</b> Sistemdeki üyeleriniz hazır yazılıdır; yenileri alta ekleyin.
          <button className="btn sm" onClick={indir} style={{ marginTop: 6 }}><Download aria-hidden />Şablonu indir (.xlsx)</button></li>
        <li><b>Doldurun.</b> Üyeler <b>üye numarasıyla</b> tanınır; isim yalnız kontrol içindir. Aynı isimde iki üye olabilir, numaraları farklı olmalı.</li>
        <li><b>Yükleyin.</b> Uygulama önce kontrol eder; hata varken hiçbir şey kaydedilmez.
          <label className="btn sm primary" style={{ marginTop: 6 }}><Upload aria-hidden />{okunuyor ? 'Okunuyor…' : 'Dosya seç'}
            <input ref={girdi} type="file" hidden accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" onChange={(e) => void sec(e.target.files?.[0])} /></label></li>
      </ol>
      {!devirEki && <Note ton="warn" icon={Info}>{ACILIS_EK} Şablonu şimdiden indirip doldurabilirsiniz; dosya çalıştırılınca buradan yüklersiniz.</Note>}
      {!paraEki && !demo && <Note ton="warn" icon={Info}>Depo ve finans bölümü açılmadığı için yalnız üyeler yüklenebilir (bakiye ve süt sütunlarını boş bırakın).</Note>}
      {okuHata && <Note ton="danger" icon={ShieldAlert}>{okuHata}</Note>}
      {dosya && !sonuc && <p className="muted">Kontrol ediliyor…</p>}
      {sonuc && o && <>
        <div className="koop-acilis-dosya"><FileSpreadsheet aria-hidden /><b>{dosya!.ad}</b></div>
        {o.uye > 0 && <Note icon={FileSpreadsheet}>
          <b>{o.uye} üye</b> okundu: {o.yeni} yeni, {o.eslesen} kayıtlı.
          {(o.borclu > 0 || o.alacakli > 0) && <><br />Devreden hesap: {o.borclu > 0 && <>{o.borclu} üye borçlu ({tl(o.borc)})</>}{o.borclu > 0 && o.alacakli > 0 && ', '}{o.alacakli > 0 && <>{o.alacakli} üye alacaklı ({tl(o.alacak)})</>}</>}
          {o.sutUye > 0 && <><br />Ayın sütü ({ara}): {o.sutUye} üye, toplam {nf(o.sutKg, 1)} L</>}
          {o.yem > 0 && <><br />Depo sayımı: {o.yem} yem</>}
        </Note>}
        {hatalar.length > 0 && <div className="koop-acilis-grup hata" role="alert">
          <h3><CircleAlert aria-hidden />{hatalar.length} hata – düzeltmeden yüklenemez</h3>
          {hatalar.map((b) => <BulguKutusu key={b.kod} b={b} />)}
          <p className="muted" style={{ margin: 0 }}>Excel'de düzeltip dosyayı kaydedin, sonra "Dosya seç" ile yeniden yükleyin.</p>
        </div>}
        {!sonuc.hataVar && uyarilar.length > 0 && <div className="koop-acilis-grup uyari">
          <h3><TriangleAlert aria-hidden />Kontrol edin</h3>
          {uyarilar.map((b) => <BulguKutusu key={b.kod} b={b} onay={b.onay ? onay.has(b.kod) : undefined}
            onOnay={(v) => setOnay((s) => { const n = new Set(s); if (v) n.add(b.kod); else n.delete(b.kod); return n; })} />)}
        </div>}
        {!sonuc.hataVar && sonuc.farklar.length > 0 && <div className="koop-acilis-grup">
          <h3><Info aria-hidden />Sistemdekinden farklı bilgiler ({sonuc.farklar.length})</h3>
          <ul>{sonuc.farklar.slice(0, 12).map((f) => <li key={f.satir + f.alan}>Satır {f.satir}: {f.uye.no} – {f.uye.ad}: {f.alan} sistemde "{f.sistem || 'boş'}", dosyada "{f.dosya}"</li>)}
            {sonuc.farklar.length > 12 && <li>… ve {sonuc.farklar.length - 12} fark daha</li>}</ul>
          <Anahtar etiket="Telefon ve köyü dosyadakiyle güncelle" alt="Kapalıysa sistemdeki bilgiler değişmez." acik={guncelle} onChange={setGuncelle} />
        </div>}
        {!sonuc.hataVar && bilgiler.length > 0 && <details className="koop-acilis-grup bilgi">
          <summary><Info aria-hidden />Bilgi ({bilgiler.length})</summary>
          {bilgiler.map((b) => <BulguKutusu key={b.kod} b={b} />)}
        </details>}
        {!sonuc.hataVar && sonuc.satirlar.length > 0 && <YuklenecekListe satirlar={sonuc.satirlar} durum={durum} />}
        {yukHata && <Note ton="danger" icon={ShieldAlert}>{yukHata}</Note>}
        {!sonuc.hataVar && <button className="btn block primary" disabled={bekle || eksikOnay > 0 || yazilacak === 0 || !devirEki} onClick={yukle}>
          <Upload aria-hidden />{bekle ? 'Yükleniyor…' : yazilacak === 0 ? 'Yazılacak yeni bilgi yok' : eksikOnay ? `Önce ${eksikOnay} uyarıyı onaylayın` : 'Kontrol ettim, yükle'}</button>}
      </>}
      <p className="muted" style={{ margin: 0 }}>Sadece üye listesi mi ekleyeceksiniz? <button className="linkbtn" onClick={yapistir}><ClipboardPaste aria-hidden />Listeyi kopyalayıp yapıştırın</button></p>
      <p className="muted koop-ipucu" style={{ margin: 0 }}>{koop.ad} • Bakiye ve süt bu ayın 1'i tarihiyle yazılır. Aynı dosya ikinci kez yüklenirse üyeler, bakiyeler ve süt çoğalmaz.</p>
    </div>
  );
}

/** Sürüm 5.27: kaydetmeden önce kimin ne ile yazılacağı üye üye görünür */
function YuklenecekListe({ satirlar, durum }: { satirlar: AcilisSatir[]; durum: AcilisDurum }) {
  const sut = satirlar.some((x) => x.sutKg > 0);
  return (
    <div className="koop-acilis-grup koop-onizle">
      <h3><FileSpreadsheet aria-hidden />Kaydedilecek liste</h3>
      <div className="koop-onizle-kay" tabIndex={0} role="region" aria-label="Kaydedilecek liste">
        <table className="sut-gecmis koop-tablo">
          <thead><tr><th>No</th><th>Üye</th><th>Borç / alacak</th>{sut && <th>Süt</th>}</tr></thead>
          <tbody>{satirlar.map((x) => <tr key={x.satir}><td className="num">{x.no}</td><td><b>{x.ad}</b>{!x.uye && <small className="muted"> yeni</small>}</td>
            <td className="num">{x.bakiye && x.uye && durum.acilis.has(x.uye.id) ? <small className="muted">zaten kayıtlı</small> : x.bakiye ? <>{tl(Math.abs(x.bakiye))}<small className="muted"> {x.bakiye < 0 ? 'borçlu' : 'alacaklı'}</small></> : '–'}</td>{sut && <td className="num">{x.sutKg && x.uye && durum.devir?.has(x.uye.id) ? <small className="muted">zaten kayıtlı</small> : x.sutKg ? `${nf(x.sutKg, 1)} L` : '–'}</td>}</tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}

function BulguKutusu({ b, onay, onOnay }: { b: Bulgu; onay?: boolean; onOnay?: (v: boolean) => void }) {
  return (
    <div className="koop-bulgu">
      <b>{b.baslik}</b>
      {b.ayrinti.length > 0 && <ul>{b.ayrinti.map((a, i) => <li key={i}>{a}</li>)}</ul>}
      {onay !== undefined && onOnay && <label className="onay-kutu"><input type="checkbox" checked={onay} onChange={(e) => onOnay(e.target.checked)} /><span>Kontrol ettim, doğru</span></label>}
    </div>
  );
}
