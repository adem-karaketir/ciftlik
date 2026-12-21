/**
 * Sürüm 4.58: süt toplamada kalite (gelişmiş ayar). Yönetici açar ve sıcaklık sınırını belirler; açıkken Süt alımı'nda
 * her üye satırında "Kalite" düğmesi çıkar: sıcaklık, alkol testi, numune no. Alkol pozitif veya sıcak süt kırmızı işaretlenir
 * ve yöneticinin Özet'inde uyarı çıkar; süt yine kaydedilir.
 */
import { useState } from 'react';
import { Check, FlaskConical, Thermometer, TriangleAlert } from 'lucide-react';
import { fmtD, isoD, nf, today } from '../lib/format';
import { Note, Segmented } from './ui';
import { Anahtar, MetinAlani, SayiAlani, sayi as sayiOku, yaz as yazSayi } from './form';
import { BottomSheet } from './BottomSheet';
import { kaliteAnahtar, kaliteOzet, kaliteSorun, kaliteUyarilari, sinirYaz, VARDIYA_KISA, type Alkol, type KaliteAyar, type KaliteVardiya, type ToplamaKalite } from '../domain/toplamaKalite';

/** Yönetici: gelişmiş ayar formu */
export function KaliteAyarFormu({ ayar, kaydet, kapat }: { ayar: KaliteAyar; kaydet: (a: KaliteAyar) => Promise<string | null>; kapat: () => void }) {
  const [acik, setAcik] = useState(ayar.acik);
  const [sinir, setSinir] = useState(yazSayi(ayar.sinir));
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const n = sayiOku(sinir, NaN);
  const gecersiz = !(n >= 1 && n <= 20);
  const git = async () => {
    setBekle(true); const h = await kaydet({ acik, sinir: n }); setBekle(false);
    if (h) setHata(h); else kapat();
  };
  return (
    <BottomSheet open title="Gelişmiş ayar: toplamada kalite" onClose={kapat}>
      <div className="form" data-test="kalite-ayar">
        <p className="muted" style={{ margin: 0 }}>Açarsanız Süt alımı'nda her üyenin satırında <b>Kalite</b> düğmesi çıkar: sütün sıcaklığı, alkol testi ve numune numarası girilir. Alkol testi pozitif veya sıcaklık sınırın üstündeyse süt yine kaydedilir; kayıt kırmızı işaretlenir ve Özet'te size uyarı çıkar. Agrovia kullanan üye kendi sonucunu görür.</p>
        <Anahtar etiket="Toplamada kalite kaydı" acik={acik} onChange={setAcik} alt={acik ? 'Açık' : 'Kapalı (varsayılan)'} />
        <SayiAlani etiket="Sıcaklık sınırı" birim="°C" deger={sinir} onChange={setSinir} hata={gecersiz ? '1 ile 20 °C arasında olmalı.' : undefined} ipucu="Bunun üstündeki süt uyarı verir. Soğutulmuş çiğ süt için genelde 8 °C (tanka hemen konan süt 4–6 °C)." />
        {hata && <Note ton="danger" icon={TriangleAlert}>{hata}</Note>}
        <button className="btn primary block" disabled={bekle || gecersiz} onClick={() => void git()}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/** Satırdaki düğme: kayıt yoksa "Kalite", varsa özeti; sorunluysa kırmızı */
export function KaliteRozeti({ k, sinir, ad, onClick }: { k?: ToplamaKalite; sinir: number; ad: string; onClick: () => void }) {
  const s = kaliteSorun(k, sinir);
  const sorun = s.alkol || s.sicak;
  return (
    <button type="button" className={'kalite-rozet' + (sorun ? ' sorun' : k ? ' var' : '')} onClick={onClick} aria-label={`${ad}: toplamada kalite${k ? ' – ' + kaliteOzet(k) : ''}`} data-test="kalite-rozet">
      {sorun ? <TriangleAlert aria-hidden /> : <Thermometer aria-hidden />}
      {k ? kaliteOzet(k) : 'Kalite'}
    </button>
  );
}

/** Bir üyenin o günkü (o sağımdaki) kalite girişi */
export function KaliteGirisFormu({ uye, tarih, vardiya, k, sinir, kaydet, kapat }: {
  uye: { id: string; ad: string }; tarih: string; vardiya: KaliteVardiya; k?: ToplamaKalite; sinir: number;
  kaydet: (k: ToplamaKalite) => Promise<string | null>; kapat: () => void;
}) {
  const [sic, setSic] = useState(k?.sicaklik != null ? yazSayi(k.sicaklik) : '');
  const [alkol, setAlkol] = useState<'' | Alkol>(k?.alkol ?? '');
  const [numune, setNumune] = useState(k?.numune ?? '');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const n = sayiOku(sic, NaN);
  const sicHata = sic.trim() !== '' && !(n >= -5 && n <= 45) ? '-5 ile 45 °C arasında olmalı.' : undefined;
  const taslak: ToplamaKalite = { uyeId: uye.id, tarih, vardiya, sicaklik: sic.trim() === '' ? undefined : n, alkol: alkol || undefined, numune: numune.trim() || undefined };
  const s = kaliteSorun(taslak, sinir);
  const bos = taslak.sicaklik == null && !taslak.alkol && !taslak.numune;
  const git = async () => {
    setBekle(true); const h = await kaydet(taslak); setBekle(false);
    if (h) setHata(h); else kapat();
  };
  return (
    <BottomSheet open title={`${uye.ad} – kalite`} onClose={kapat}>
      <div className="form" data-test="kalite-giris">
        <p className="muted" style={{ margin: 0 }}>{fmtD(new Date(tarih + 'T00:00:00'))}{VARDIYA_KISA[vardiya] ? ` • ${VARDIYA_KISA[vardiya]} sütü` : ''}. Hepsi isteğe bağlı; girdiğiniz kadarı kaydedilir.</p>
        <SayiAlani etiket="Sütün sıcaklığı" birim="°C" deger={sic} onChange={setSic} hata={sicHata} ipucu={`Sınır ${sinirYaz(sinir)} °C`} otomatikOdak />
        <div className="field"><span className="lbl">Alkol testi</span>
          <Segmented label="Alkol testi" value={alkol || 'yok'} onChange={(x) => setAlkol(x === 'yok' ? '' : x)} options={[{ v: 'yok', l: 'Yapılmadı' }, { v: 'negatif', l: 'Negatif (temiz)' }, { v: 'pozitif', l: 'Pozitif' }]} />
        </div>
        <MetinAlani etiket="Numune no" deger={numune} onChange={(x) => setNumune(x.slice(0, 30))} yerTutucu="Ör. N-101" />
        {(s.alkol || s.sicak) && <Note ton="danger" icon={TriangleAlert} >{s.alkol ? 'Alkol testi pozitif: süt asitlenmiş olabilir.' : ''}{s.alkol && s.sicak ? ' ' : ''}{s.sicak ? `Süt sınırdan sıcak (${nf(n, 1)} °C > ${sinirYaz(sinir)} °C).` : ''} Süt yine kaydedilir; kayıt kırmızı işaretlenir ve yöneticiye uyarı çıkar.</Note>}
        {hata && <Note ton="danger" icon={TriangleAlert}>{hata}</Note>}
        <button className="btn primary block" disabled={bekle || !!sicHata || (bos && !k)} onClick={() => void git()}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : bos && k ? 'Kaydı sil' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/** Yönetici Özet'i: son 3 günde alkolü pozitif veya sıcak süt */
export function KaliteUyariKarti({ kayit, sinir, adi, git }: { kayit: ToplamaKalite[]; sinir: number; adi: (uyeId: string) => string; git: (k: ToplamaKalite) => void }) {
  const L = kaliteUyarilari(kayit, sinir, isoD(today()));
  if (!L.length) return null;
  return (
    <Note ton="danger" icon={FlaskConical}>
      <b>Toplamada kalite uyarısı (son 3 gün): {L.length} kayıt.</b>
      <ul className="kalite-uyari-liste" data-test="kalite-uyari">{L.slice(0, 8).map((x) => (
        <li key={kaliteAnahtar(x.uyeId, x.tarih, x.vardiya)}><button type="button" className="linkbtn" onClick={() => git(x)}>{adi(x.uyeId)}</button>
          {' – '}{fmtD(new Date(x.tarih + 'T00:00:00'))}{VARDIYA_KISA[x.vardiya] ? ` ${VARDIYA_KISA[x.vardiya]}` : ''}: {[x.alkolSorun ? 'alkol testi pozitif' : '', x.sicakSorun ? `${nf(x.sicaklik!, 1)} °C (sınır ${sinirYaz(sinir)} °C)` : ''].filter(Boolean).join(', ')}{x.numune ? ` • numune ${x.numune}` : ''}</li>))}
      </ul>
      {L.length > 8 && <small className="muted">ve {L.length - 8} kayıt daha</small>}
    </Note>
  );
}
