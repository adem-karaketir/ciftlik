/**
 * Kooperatif paneli › Aylık hesap (Sürüm 4.59'da Kooperatif.tsx'ten ayrıldı): üye başına aylık süt, fiyat ve tutar.
 */
import { useEffect, useMemo, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Calculator, Download, Printer, Check, Milk, ShieldAlert } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { ayAd, isoD, nf, parseTL, today } from '../lib/format';
import { Card, EmptyState, Note } from '../components/ui';
import { ayAnahtar, aydaDuzeltme, aylikHesap, fiyatEtkisi } from '../domain/kooperatif';
import { xlsxIndir } from '../lib/xlsx';
import { useKoop } from './koopBaglam';
import { FinansSekme } from './KoopFinans';

const tl = (n: number) => '₺' + nf(n, 2);
/** Aylık hesap (Sürüm 3.77): seçilen ayın üye başı süt toplamı, kg fiyatı ve tutarı; Excel'e indirilir, yazdırılır */
export function KoopHesap() {
  const { yonetici } = useKoop();
  // Süt toplayıcı fiyat ve tutarları göremez (Sürüm 3.91, Bölüm 43.5.10)
  return yonetici ? <KoopHesapIcerik /> : <Navigate to="/kooperatif" replace />;
}
function KoopHesapIcerik() {
  const { koop, uyeler, sut, demo, fiyat, fiyatYerel, fiyatKaydet, sutYukle, gecmis, devir } = useKoop();
  const { toast } = useApp();
  const T = today();
  const aylar = useMemo(() => Array.from({ length: 12 }, (_, i) => new Date(T.getFullYear(), T.getMonth() - i, 1)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [sp] = useSearchParams();
  const [ay, setAy] = useState(() => { const q = sp.get('ay'); return q && aylar.some((a) => ayAnahtar(a) === q) ? q : ayAnahtar(T.getDate() <= 5 ? aylar[1] : aylar[0]); });
  const ayT = aylar.find((a) => ayAnahtar(a) === ay) ?? aylar[0];
  const [yukleniyor, setYukleniyor] = useState(false);
  useEffect(() => { setYukleniyor(true); void sutYukle(isoD(ayT)).finally(() => setYukleniyor(false)); }, [ay]); // eslint-disable-line react-hooks/exhaustive-deps
  const [fGirdi, setFGirdi] = useState('');
  useEffect(() => { setFGirdi(fiyat[ay] ? String(fiyat[ay]).replace('.', ',') : ''); }, [ay, fiyat]);
  const h = useMemo(() => aylikHesap(uyeler, sut, ayT, fiyat[ay], devir), [uyeler, sut, ay, fiyat, devir]); // eslint-disable-line react-hooks/exhaustive-deps
  const fSayi = parseTL(fGirdi);
  const fDegisti = (fGirdi.trim() ? fSayi : null) !== (fiyat[ay] ?? null);
  // Sürüm 4.33 (R-03): kayıtlı fiyat değiştirilir veya silinirse önce etkisi gösterilir, onaylanınca kaydedilir
  const [onay, setOnay] = useState<{ yeni: number | null; e: ReturnType<typeof fiyatEtkisi> } | null>(null);
  useEffect(() => setOnay(null), [ay, fGirdi]);
  const kaydet = async (onayli = false) => {
    if (fGirdi.trim() && !(fSayi > 0 && fSayi < 10000)) return toast('Fiyatı doğru yazın (ör. 18,50).');
    const yeni = fGirdi.trim() ? Math.round(fSayi * 1000) / 1000 : null;
    if (!onayli && fiyat[ay] != null) {
      const e = fiyatEtkisi(uyeler, sut, ayT, fiyat[ay], yeni, devir);
      if (e.uyeSay > 0) { setOnay({ yeni, e }); return; }
    }
    setOnay(null);
    const e = await fiyatKaydet(ay, yeni);
    toast(e ?? (yeni != null ? `${ayAd(ayT)} süt fiyatı kaydedildi: ₺${nf(yeni, 2)} / L` : 'Fiyat silindi'));
  };
  const excel = () => {
    const dz = aydaDuzeltme(gecmis ?? [], ay);
    const dv = h.devirKg > 0;
    const satir = h.satirlar.map((x) => [x.uye.no, x.uye.ad, x.uye.koy ?? '', x.gun, ...(dv ? [x.devirKg || null] : []), x.kg, x.ort, fiyat[ay] ?? null, x.tutar, ...(gecmis ? [dz.get(x.uye.id) ?? 0] : [])]);
    satir.push(['', 'TOPLAM', '', h.gun, ...(dv ? [h.devirKg] : []), h.kg, null, fiyat[ay] ?? null, h.tutar, ...(gecmis ? [[...dz.values()].reduce((a, b) => a + b, 0)] : [])]);
    xlsxIndir(`kooperatif-sut-hesabi-${ay}`, 'Aylık hesap', ['Üye no', 'Ad soyad', 'Köy', 'Gün', ...(dv ? ['Açılıştan devreden (L)'] : []), 'Toplam (L)', 'Ortalama (L/gün)', 'Fiyat (₺/L)', 'Tutar (₺)', ...(gecmis ? ['Düzeltilen gün'] : [])], satir);
  };
  return (
    <>
      <FinansSekme />
      <div className="page-title koop-yazdirma"><h1 style={{ flex: 1 }}>Aylık hesap</h1>
        <button className="btn sm" onClick={excel} disabled={!h.satirlar.length}><Download aria-hidden />Excel'e indir</button>
        <button className="btn sm" onClick={() => window.print()} disabled={!h.satirlar.length}><Printer aria-hidden />Yazdır</button></div>
      <h2 className="koop-baski-baslik">{koop.ad} – {ayAd(ayT)} süt hesabı</h2>
      <div className="koop-sut-ust koop-yazdirma">
        <div className="field"><label htmlFor="k_ay">Ay</label>
          <select id="k_ay" className="inp" value={ay} onChange={(e) => setAy(e.target.value)}>
            {aylar.map((a) => <option key={ayAnahtar(a)} value={ayAnahtar(a)}>{ayAd(a)}</option>)}</select></div>
        <div className="field"><label htmlFor="k_fiyat">Süt fiyatı (₺ / L)</label>
          <div className="koop-fiyat"><input id="k_fiyat" className="inp num" inputMode="decimal" value={fGirdi} placeholder="ör. 18,50"
            onChange={(e) => setFGirdi(e.target.value.replace(/[^\d,.]/g, ''))} onKeyDown={(e) => { if (e.key === 'Enter' && fDegisti) void kaydet(); }} />
            <button className="btn primary" disabled={!fDegisti} onClick={() => void kaydet()}><Check aria-hidden />Kaydet</button></div></div>
      </div>
      {onay && <div className="koop-onay koop-yazdirma" role="alertdialog" aria-label="Fiyat değişikliği onayı">
        <b>{onay.yeni == null ? `${ayAd(ayT)} fiyatı silinsin mi?` : `${ayAd(ayT)} fiyatı ₺${nf(fiyat[ay], 2)} → ₺${nf(onay.yeni, 2)} olsun mu?`}</b>
        <p>Bu ay süt veren <b>{onay.e.uyeSay} üyenin</b> hesabı değişir. Ödenecek toplam: <b>{tl(onay.e.eskiToplam ?? 0)}</b> → <b>{onay.e.yeniToplam == null ? 'hesaplanmaz' : tl(onay.e.yeniToplam)}</b>
          {' '}(<span className={onay.e.fark < 0 ? 'eksi' : 'arti'}>{onay.e.fark > 0 ? '+' : ''}{tl(onay.e.fark)}</span>).</p>
        {onay.e.enBuyuk.length > 0 && <ul>{onay.e.enBuyuk.map((x) => <li key={x.uye.id}>{x.uye.no} {x.uye.ad}: {tl(x.eski ?? 0)} → {x.yeni == null ? '–' : tl(x.yeni)}</li>)}</ul>}
        <small className="muted">Üyelerin cari hesabındaki süt bedeli ve ödeme listesi de buna göre değişir.</small>
        <div className="koop-onay-dugme"><button className="btn" onClick={() => setOnay(null)}>Vazgeç</button>
          <button className="btn primary" onClick={() => void kaydet(true)}><Check aria-hidden />Evet, {onay.yeni == null ? 'sil' : 'değiştir'}</button></div>
      </div>}
      {fiyatYerel && !demo && <Note ton="warn" icon={ShieldAlert}>Fiyat şimdilik yalnız bu cihazda saklanıyor. Hesaba kaydedilmesi için Supabase'te 20261231000002_kooperatif_2.sql dosyasının çalıştırılması gerekir.</Note>}
      <div className="yonetim-kutular">
        <div className="stat"><span className="lbl"><Milk aria-hidden />Toplanan süt</span><span className="val num">{nf(h.kg, 1)} <small>L</small></span><span className="muted">{h.gun} gün • {h.uyeSay} üye</span></div>
        <div className="stat"><span className="lbl"><Calculator aria-hidden />Ödenecek toplam</span><span className="val num">{h.tutar == null ? '–' : tl(h.tutar)}</span><span className="muted">{fiyat[ay] ? `₺${nf(fiyat[ay], 2)} / L` : 'Fiyatı yazın, tutarlar hesaplansın'}</span></div>
      </div>
      {yukleniyor && !h.kg ? <p className="muted">Yükleniyor…</p> : !h.satirlar.length ? <EmptyState icon={Calculator} title="Bu ay kayıt yok" text="Seçilen ayda süt alımı girilmemiş." /> :
      <Card className="koop-cizelge">
        <table className="sut-gecmis koop-tablo koop-hesap">
          <thead><tr><th>No</th><th>Üye</th><th className="gizle-dar">Gün</th><th>Toplam (L)</th><th className="gizle-dar">Ort. (L/gün)</th><th>Tutar</th></tr></thead>
          <tbody>{h.satirlar.map((x) => (
            <tr key={x.uye.id} className={x.kg ? '' : 'bos'}>
              <td className="num">{x.uye.no}</td><td><b>{x.uye.ad}</b><small className="muted"> {x.uye.koy}</small></td>
              <td className="num gizle-dar">{x.gun || '–'}</td><td className="num">{x.kg ? nf(x.kg, 1) : '–'}{x.devirKg > 0 && <sup className="koop-devir-isaret" title={`${nf(x.devirKg, 1)} L açılıştan devreden`}>*</sup>}</td>
              <td className="num gizle-dar">{x.ort ? nf(x.ort, 1) : '–'}</td><td className="num"><b>{x.tutar == null ? '–' : tl(x.tutar)}</b></td>
            </tr>))}</tbody>
          <tfoot><tr><td></td><td><b>Toplam</b></td><td className="num gizle-dar">{h.gun}</td><td className="num"><b>{nf(h.kg, 1)}</b></td><td className="gizle-dar"></td><td className="num"><b>{h.tutar == null ? '–' : tl(h.tutar)}</b></td></tr></tfoot>
        </table>
      </Card>}
      {h.devirKg > 0 && <p className="muted koop-ipucu">* Toplama, Excel açılışında girilen ayın önceki günlerinin sütü dahildir ({nf(h.devirKg, 1)} L). Gün ve ortalama yalnız uygulamaya günlük girilen sütten hesaplanır.</p>}
      <p className="muted koop-ipucu koop-yazdirma">Liste o ay sütü olan bütün üyeleri ve sütü olmayan aktif üyeleri gösterir. Kesinti, yem veya avans düşülmemiştir; düşülmüş hali için Finans › Ödeme listesi'ne bakın.</p>
    </>
  );
}
