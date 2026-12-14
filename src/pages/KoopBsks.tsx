/**
 * Sürüm 4.18: Kooperatif › Finans › BSKS icmal. Ayın üye süt listesi (İcmal-1 için) + işletme no ve inek sayısı;
 * inek başına günlük süt olağan dışıysa uyarı; iki sayfalı Excel (İcmal + Bilgi).
 */
import { useEffect, useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Check, CircleAlert, Download, FileSpreadsheet, TriangleAlert } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { ayAd, fmtD, isoD, nf, today } from '../lib/format';
import { Card, EmptyState, Note } from '../components/ui';
import { xlsxBaytIndir, xlsxKitap } from '../lib/xlsx';
import { aylikHesap, ayAnahtar } from '../domain/kooperatif';
import { aySayilanGun, BSKS_ALT, BSKS_UST, bsksSatirlari, isletmeNoNormal, type BsksBilgi } from '../domain/bsks';
import { BSKS_EK, bsksGetir, bsksKaydet } from '../data/koopBsks';
import { paraHata } from '../data/koopPara';
import { FinansSekme } from './KoopFinans';
import { useKoop } from './koopBaglam';

export function KoopBsks() {
  const { yonetici } = useKoop();
  return yonetici ? <BsksIcerik /> : <Navigate to="/kooperatif" replace />;
}

function BsksIcerik() {
  const { koop, uyeler, sut, demo, sutYukle, devir } = useKoop();
  const { toast } = useApp();
  const T = today();
  const aylar = useMemo(() => Array.from({ length: 12 }, (_, i) => new Date(T.getFullYear(), T.getMonth() - i, 1)), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [ay, setAy] = useState(() => ayAnahtar(T.getDate() <= 10 ? aylar[1] : aylar[0]));
  const ayT = aylar.find((a) => ayAnahtar(a) === ay) ?? aylar[0];
  const [bilgi, setBilgi] = useState<Map<string, BsksBilgi> | 'ek-yok' | null>(null);
  const [hata, setHata] = useState('');
  const [girdi, setGirdi] = useState<Record<string, { no: string; inek: string }>>({});
  const [bekle, setBekle] = useState(false);
  useEffect(() => { let iptal = false; bsksGetir(koop.id, demo).then((b) => { if (!iptal) setBilgi(b); }).catch((e) => { if (!iptal) setHata(paraHata(e)); }); return () => { iptal = true; }; }, [koop.id, demo]);
  useEffect(() => { void sutYukle(isoD(ayT)); }, [ay]); // eslint-disable-line react-hooks/exhaustive-deps

  const h = useMemo(() => aylikHesap(uyeler, sut, ayT, null, devir), [uyeler, sut, ay, devir]); // eslint-disable-line react-hooks/exhaustive-deps
  const gun = aySayilanGun(ayT, T);
  const harita = bilgi instanceof Map ? bilgi : new Map<string, BsksBilgi>();
  const L = useMemo(() => bsksSatirlari(h.satirlar, harita, gun), [h, bilgi, gun]); // eslint-disable-line react-hooks/exhaustive-deps
  const uyariSay = L.filter((x) => x.uyarilar.length).length;

  const deger = (id: string) => girdi[id] ?? { no: harita.get(id)?.isletmeNo ?? '', inek: harita.get(id)?.inekSayisi?.toString() ?? '' };
  const yaz = (id: string, k: 'no' | 'inek', v: string) => setGirdi((g) => ({ ...g, [id]: { ...deger(id), [k]: k === 'inek' ? v.replace(/\D/g, '').slice(0, 4) : v.toUpperCase().slice(0, 20) } }));
  const degisen = Object.keys(girdi).filter((id) => { const d = girdi[id], b = harita.get(id); return (d.no.trim() || undefined) !== b?.isletmeNo || (d.inek ? Number(d.inek) : undefined) !== b?.inekSayisi; });

  const kaydet = async () => {
    const satir: ({ uyeId: string } & BsksBilgi)[] = [];
    for (const id of degisen) {
      const d = girdi[id], u = uyeler.find((x) => x.id === id);
      const no = d.no.trim() ? isletmeNoNormal(d.no) : undefined;
      if (d.no.trim() && !no) return toast(`${u?.no ?? ''} ${u?.ad ?? ''}: işletme numarası TR ile başlayan rakamlar olmalı (ör. TR420000123456).`);
      satir.push({ uyeId: id, isletmeNo: no, inekSayisi: d.inek ? Number(d.inek) : undefined });
    }
    setBekle(true);
    try {
      await bsksKaydet(koop.id, demo, satir);
      const m = new Map(harita); for (const s of satir) m.set(s.uyeId, { isletmeNo: s.isletmeNo, inekSayisi: s.inekSayisi });
      setBilgi(m); setGirdi({}); toast(`${satir.length} üyenin bilgisi kaydedildi`);
    } catch (e) { toast(paraHata(e)); }
    finally { setBekle(false); }
  };

  const excel = () => {
    const icmal = L.map((x, i) => [i + 1, x.no, x.ad, '', x.isletmeNo ?? '', x.koy ?? '', x.inek ?? null, x.gun, x.kg, x.kgInekGun ?? null, x.uyarilar.join('; ')]);
    icmal.push(['', '', 'TOPLAM', '', '', '', L.reduce((a, x) => a + (x.inek ?? 0), 0), null, Math.round(L.reduce((a, x) => a + x.kg, 0) * 10) / 10, null, '']);
    const b = xlsxKitap([
      { ad: 'İcmal', basliklar: ['Sıra', 'Üye no', 'Üretici adı soyadı', 'TC kimlik no', 'İşletme no', 'Köy / mahalle', 'Sağmal inek', 'Teslim günü', 'Teslim edilen süt (kg)', 'İnek başına günlük (kg)', 'Kontrol notu'], satirlar: icmal, genislik: [6, 8, 26, 14, 18, 16, 10, 10, 16, 14, 40] },
      { ad: 'Bilgi', basliklar: ['Bilgi', 'Değer'], satirlar: [['Kooperatif', koop.ad], ['İl / ilçe', [koop.il, koop.ilce].filter(Boolean).join(' / ')], ['Dönem', ayAd(ayT)], ['Süt veren üye', L.length],
        ['Toplam süt (kg)', Math.round(L.reduce((a, x) => a + x.kg, 0) * 10) / 10], ['Hazırlanma', fmtD(T)],
        ['Not', 'TC kimlik no sütunu boştur; Agrovia TC kimlik numarası tutmaz. Resmî İcmal-1 formuna aktarmadan önce il/ilçe müdürlüğünün güncel şablonuyla karşılaştırın.']], dondur: false, genislik: [20, 80] },
    ]);
    xlsxBaytIndir(`bsks-icmal-${ay}`, b);
  };

  const ust = <><FinansSekme /><div className="page-title"><h1>BSKS icmal</h1></div></>;
  if (hata) return <>{ust}<Note ton="warn" icon={CircleAlert}>{hata}</Note></>;
  if (bilgi === null) return <>{ust}<p className="muted">Yükleniyor…</p></>;
  return (
    <>
      {ust}
      <p className="muted" style={{ marginTop: 0 }}>Ayın üye süt listesi (çiğ süt desteği İcmal-1 için). İşletme numarası ve sağmal inek sayısını bir kez yazın; her ay Excel'i indirip forma aktarın.</p>
      {bilgi === 'ek-yok' && <Note ton="warn" icon={CircleAlert}>{BSKS_EK} O zamana kadar liste ve Excel çalışır, ama yazdıklarınız kaydedilmez.</Note>}
      <div className="koop-sut-ust">
        <div className="field"><label htmlFor="bs_ay">Ay</label>
          <select id="bs_ay" className="inp" value={ay} onChange={(e) => { setAy(e.target.value); }}>
            {aylar.map((a) => <option key={ayAnahtar(a)} value={ayAnahtar(a)}>{ayAd(a)}</option>)}</select></div>
      </div>
      <div className="kq-dugmeler">
        <button className="btn primary sm" onClick={excel} disabled={!L.length}><Download aria-hidden />Excel'e indir</button>
        <button className="btn sm" onClick={kaydet} disabled={!degisen.length || bekle || bilgi === 'ek-yok'}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : degisen.length ? `Bilgileri kaydet (${degisen.length})` : 'Bilgileri kaydet'}</button>
      </div>
      {L.length > 0 && (uyariSay ? <Note ton="warn" icon={TriangleAlert}><b>{uyariSay} üyede kontrol gerekiyor.</b> İnek başına günlük süt {BSKS_ALT}–{BSKS_UST} kg dışındaysa veya işletme no / inek sayısı eksikse satırda yazar. Desteğe başvurmadan önce düzeltin.</Note>
        : <Note icon={Check}>Bütün üyelerin bilgisi tamam; inek başına süt olağan aralıkta.</Note>)}
      {!L.length ? <EmptyState icon={FileSpreadsheet} title="Bu ay süt yok" text="Seçilen ayda süt alımı girilmemiş." /> :
      <Card className="koop-cizelge">
        <table className="sut-gecmis koop-tablo koop-bsks">
          <thead><tr><th>No</th><th>Üye</th><th>İşletme no</th><th>İnek</th><th>Süt (kg)</th><th className="gizle-dar">kg/inek/gün</th></tr></thead>
          <tbody>{L.map((x) => { const d = deger(x.uyeId); return (
            <tr key={x.uyeId} className={x.uyarilar.length ? 'bs-uyari' : ''}>
              <td className="num">{x.no}</td>
              <td><b>{x.ad}</b>{x.uyarilar.map((u) => <small key={u} className="bs-not">{u}</small>)}</td>
              <td><input className="inp" aria-label={`${x.no} işletme no`} placeholder="TR…" value={d.no} onChange={(e) => yaz(x.uyeId, 'no', e.target.value)} /></td>
              <td><input className="inp num" inputMode="numeric" aria-label={`${x.no} inek sayısı`} value={d.inek} onChange={(e) => yaz(x.uyeId, 'inek', e.target.value)} /></td>
              <td className="num">{nf(x.kg, 1)}</td>
              <td className="num gizle-dar">{x.kgInekGun != null ? nf(x.kgInekGun, 1) : '–'}</td>
            </tr>); })}</tbody>
          <tfoot><tr><td></td><td><b>Toplam ({L.length} üye)</b></td><td></td><td className="num"><b>{L.reduce((a, x) => a + (x.inek ?? 0), 0)}</b></td><td className="num"><b>{nf(L.reduce((a, x) => a + x.kg, 0), 1)}</b></td><td className="gizle-dar"></td></tr></tfoot>
        </table>
      </Card>}
      <p className="muted koop-ipucu">kg/inek/gün = ayın sütü ÷ inek sayısı ÷ {gun} gün. Excel'de TC kimlik no sütunu boştur (Agrovia TC tutmaz). Resmî şablonun sütun sırası farklıysa il/ilçe müdürlüğünün örneğiyle karşılaştırın.</p>
    </>
  );
}
