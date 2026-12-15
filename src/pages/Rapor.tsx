/**
 * Raporlar (Bölüm 17; Sürüm 3.27): süt, hayvan envanteri, üreme, sağlık, kooperatif cari ve yem.
 * Tarih aralığı seçilir; her rapor Excel (.xlsx, Sürüm 3.34) ya da CSV (Türkçe Excel'in açacağı biçimde) olarak indirilebilir.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChartColumn, Download, FileSpreadsheet, Handshake, Heart, Info, Milk, PawPrint, Scale, ShieldCheck, TrendingDown, TrendingUp, Wheat } from 'lucide-react';
import { aralikta, ggListesi, ggOzet } from '../domain/gelirGider';
import { karlilikHesapla } from '../domain/karlilik';
import { useVeri } from '../data/VeriContext';
import { buzagiKayip, cariRaporu, envanterRaporu, hazirAralik, inekSutRaporu, saglikRaporu, sutRaporu, uremeRaporu, yemRaporu, type Aralik } from '../domain/rapor';
import { kategori } from '../domain/hayvan';
import { ayAd, fmtD, fmtDs, isoD, nf, tl, today } from '../lib/format';
import { csvIndir, type Hucre } from '../lib/csv';
import { xlsxIndir } from '../lib/xlsx';
import { TarihAlani } from '../components/form';
import { Card, Note, Segmented } from '../components/ui';
import { SayfaBanner } from '../components/Foto';
import { XYChart } from '../components/charts/XYChart';
import type { Hayvan, KoopTur } from '../domain/types';
import { hayvanAdi, kupeKisa } from '../domain/kupeOku';

type Tur = 'sut' | 'inek' | 'hayvan' | 'ureme' | 'saglik' | 'cari' | 'gelirgider' | 'karlilik' | 'yem';
type Hazir = 'bu_ay' | 'gecen_ay' | 'son_3_ay' | 'bu_yil' | 'son_12_ay' | 'ozel';
const HAZIR_AD: Record<Hazir, string> = { bu_ay: 'Bu ay', gecen_ay: 'Geçen ay', son_3_ay: 'Son 3 ay', bu_yil: 'Bu yıl', son_12_ay: 'Son 12 ay', ozel: 'Tarih seç' };
const TUR_AD: Record<KoopTur, string> = { acilis: 'Açılış', sut: 'Süt alacağı', yem: 'Yem borcu', tahsil: 'Tahsilat', odeme: 'Ödeme', kesinti: 'Kesinti', mahsup: 'Mahsup' };
const etiket = (a: Hayvan) => kupeKisa(a.kupe) + (a.isim ? ` • ${a.isim}` : '');
const L1 = (n: number) => nf(n, Number.isInteger(n) ? 0 : 1);

function Kpi({ rows }: { rows: [string, ReactNode][] }) {
  return <div className="rp-kpi">{rows.map(([a, b]) => <div key={a}><small>{a}</small><b className="num">{b}</b></div>)}</div>;
}
type Bicim = 'csv' | 'xlsx';
const SAYFA: Record<string, string> = { sut: 'Süt', inek: 'İnek başı süt', hayvanlar: 'Hayvanlar', ureme: 'Üreme', saglik: 'Sağlık', cari: 'Kooperatif cari', gelir: 'Gelir-gider', karlilik: 'Kârlılık', yem: 'Yem' };
/** Raporu CSV ya da Excel (.xlsx) olarak indirir (Sürüm 3.34) */
function disaAktar(b: Bicim, dosya: string, basliklar: string[], satirlar: Hucre[][]) {
  if (b === 'csv') return csvIndir(dosya, basliklar, satirlar);
  xlsxIndir(dosya, SAYFA[dosya.split('_')[1]] ?? 'Rapor', basliklar, satirlar);
}
function Indir({ onClick }: { onClick: (b: Bicim) => void }) {
  return <span className="rp-indir"><button className="btn sm" onClick={() => onClick('xlsx')}><FileSpreadsheet aria-hidden />Excel indir</button><button className="btn sm" onClick={() => onClick('csv')}><Download aria-hidden />CSV</button></span>;
}

export function Rapor() {
  const { veri } = useVeri();
  const T = today();
  const [sp, setSp] = useSearchParams();
  const finans = veri.isletme.rol !== 'personel';
  const turlar: Tur[] = ['sut', 'inek', 'hayvan', 'ureme', 'saglik', ...(finans ? (['cari', 'gelirgider', 'karlilik'] as Tur[]) : []), 'yem'];
  const tur = (turlar.includes(sp.get('r') as Tur) ? sp.get('r') : 'sut') as Tur;
  const [hazir, setHazir] = useState<Hazir>('son_3_ay');
  const [ozel, setOzel] = useState<Aralik>(() => hazirAralik('bu_ay', T));
  const A: Aralik = hazir === 'ozel' ? ozel : hazirAralik(hazir, T);
  const ad = `${isoD(A.bas)}_${isoD(A.bit)}`;
  const aralikMetni = `${fmtD(A.bas)} – ${fmtD(A.bit)}`;

  return (
    <>
      <SayfaBanner foto="finans" baslik="Raporlar" alt="Süt, hayvan, üreme, sağlık, cari, gelir-gider, kârlılık ve yem raporları" />
      <Card title="Rapor ve tarih aralığı" icon={ChartColumn}>
        <div className="rp-sec">
          <Segmented label="Rapor" value={tur} onChange={(r) => setSp(r === 'sut' ? {} : { r }, { replace: true })}
            options={turlar.map((v) => ({ v, l: { sut: 'Süt', inek: 'İnek başı', hayvan: 'Hayvan', ureme: 'Üreme', saglik: 'Sağlık', cari: 'Cari', gelirgider: 'Gelir-gider', karlilik: 'Kârlılık', yem: 'Yem' }[v] }))} />
          <div className="chips sar" role="group" aria-label="Tarih aralığı">
            {(Object.keys(HAZIR_AD) as Hazir[]).map((h) => <button key={h} type="button" className="chip" aria-pressed={hazir === h} onClick={() => setHazir(h)}>{HAZIR_AD[h]}</button>)}
          </div>
          {hazir === 'ozel' && <div className="grid2">
            <TarihAlani etiket="Başlangıç" deger={ozel.bas} onChange={(d) => setOzel((o) => ({ bas: d, bit: d > o.bit ? d : o.bit }))} />
            <TarihAlani etiket="Bitiş" deger={ozel.bit} onChange={(d) => setOzel((o) => ({ bas: d < o.bas ? d : o.bas, bit: d }))} />
          </div>}
          <small className="muted">{aralikMetni}</small>
        </div>
      </Card>
      {tur === 'sut' && <SutRaporu A={A} ad={ad} />}
      {tur === 'inek' && <InekRaporu A={A} ad={ad} />}
      {tur === 'hayvan' && <HayvanRaporu A={A} ad={ad} />}
      {tur === 'ureme' && <UremeRaporu A={A} ad={ad} />}
      {tur === 'saglik' && <SaglikRaporu A={A} ad={ad} />}
      {tur === 'cari' && finans && <CariRaporu A={A} ad={ad} />}
      {tur === 'gelirgider' && finans && <GelirGiderRaporu A={A} ad={ad} />}
      {tur === 'karlilik' && finans && <KarlilikRaporu A={A} ad={ad} />}
      {tur === 'yem' && <YemRaporu A={A} ad={ad} />}
    </>
  );
}

function SutRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const r = useMemo(() => sutRaporu(veri.sut, veri.teslimatlar, A), [veri.sut, veri.teslimatlar, A]);
  const et = (d: Date) => (r.ayBazli ? ayAd(d) : fmtDs(d));
  const indir = (b: Bicim) => disaAktar(b, `agrovia_sut_${ad}`, [r.ayBazli ? 'Ay' : 'Tarih', 'Kayıtlı gün', 'Üretim (L)', 'Tanka/satışa (L)', 'Buzağıya (L)', 'Ev/harici (L)', 'Dökülen (L)', 'İlaçlı (L)', 'Teslim (kg)', 'Kabul (kg)', 'Tutar (TL)'],
    r.satirlar.map((s) => [r.ayBazli ? ayAd(s.bas) : s.bas, s.gun, s.gun ? s.toplam : null, s.gun ? s.satilan : null, s.gun ? s.buzagi : null, s.gun ? s.harici : null, s.gun ? s.dokulen : null, s.gun ? s.ilacli : null, s.teslimKg || null, s.kabulKg || null, s.tutar || null]));
  return (
    <Card title="Süt üretimi, kullanım ve teslimat" icon={Milk} right={<Indir onClick={indir} />}>
      <Kpi rows={[['Toplam üretim', `${L1(r.toplam.toplam)} L`], ['Günlük ortalama', r.toplam.gunlukOrt == null ? '—' : `${L1(r.toplam.gunlukOrt)} L`], ['Kayıtlı gün', String(r.toplam.gun)],
        ['Tanka / satışa', `${L1(r.toplam.satilan)} L`], ['Buzağıya', `${L1(r.toplam.buzagi)} L`], ['İlaçlı + dökülen', `${L1(r.toplam.ilacli + r.toplam.dokulen)} L`],
        ['Teslim (kabul)', `${nf(r.toplam.kabulKg)} kg`], ...(veri.isletme.rol !== 'personel' ? [['Teslimat tutarı', tl(r.toplam.tutar, 0)] as [string, string]] : [])]} />
      {r.satirlar.some((s) => s.gun) && <XYChart etiket="Seçilen aralıkta süt üretimi" xEtiketleri={r.satirlar.map((s) => et(s.bas))} yBicim={(v) => nf(v) + ' L'} yukseklik={200} lejant
        seriler={[{ ad: 'Tanka / satışa', renk: '--s-sold', tip: 'sutun', veri: r.satirlar.map((s) => (s.gun ? s.satilan : null)) }, { ad: 'Buzağıya', renk: '--s-calf', tip: 'sutun', veri: r.satirlar.map((s) => (s.gun ? s.buzagi : null)) },
          { ad: 'Diğer (ev, dökülen, ilaçlı)', renk: '--s-other', tip: 'sutun', veri: r.satirlar.map((s) => (s.gun ? Math.max(0, Math.round((s.toplam - s.satilan - s.buzagi) * 10) / 10) : null)) }]} yigilmis
        ipucu={(i) => { const s = r.satirlar[i]; return <><b>{et(s.bas)}</b><br />{s.gun ? `Üretim ${L1(s.toplam)} L • satış ${L1(s.satilan)} L` : 'Kayıt yok'}</>; }} />}
      <div className="rp-tablo"><table className="sut-gecmis num">
        <thead><tr><th>{r.ayBazli ? 'Ay' : 'Tarih'}</th><th>Üretim</th><th>Satış</th><th>Buzağı</th><th>Teslim kg</th></tr></thead>
        <tbody>{[...r.satirlar].reverse().map((s) => <tr key={s.anahtar}><td>{et(s.bas)}</td><td className={s.gun ? '' : 'eksik'}>{s.gun ? L1(s.toplam) : 'kayıt yok'}</td><td>{s.gun ? L1(s.satilan) : '—'}</td><td>{s.gun ? L1(s.buzagi) : '—'}</td><td>{s.kabulKg ? nf(s.kabulKg) : '—'}</td></tr>)}</tbody>
      </table></div>
      <small className="muted">Kaydı olmayan günler sıfır sayılmaz; "kayıt yok" yazılır ve ortalamaya katılmaz.</small>
    </Card>
  );
}

/** Hayvan başı süt (Sürüm 3.77): dönemde ölçülen süt, günlük ortalama ve önceki döneme göre değişim; en çoktan aza */
function InekRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const r = useMemo(() => inekSutRaporu(veri.inekSut, A), [veri.inekSut, A]);
  const H = useMemo(() => new Map(veri.hayvanlar.map((a) => [a.id, a])), [veri.hayvanlar]);
  const ad_ = (id: string) => { const a = H.get(id); return a ? etiket(a) : 'Silinmiş hayvan'; };
  const indir = (b: Bicim) => disaAktar(b, `agrovia_inek_${ad}`, ['Küpe / isim', 'Ölçülen gün', 'Toplam (L)', 'Günlük ortalama (L)', 'En yüksek gün (L)', 'İlaçlı (L)', 'Önceki dönem ort. (L)', 'Değişim (%)'],
    r.satirlar.map((s) => [ad_(s.hayvanId), s.gun, s.toplam, s.ort, s.enYuksek, s.ilacli || null, s.oncekiOrt, s.degisim]));
  if (!r.satirlar.length) return (
    <Card title="Hayvan başı süt" icon={Milk}>
      <Note icon={Info}>Bu aralıkta hayvan bazlı süt ölçümü yok. İnek başı rapor için sütü her inek için ayrı girin (Ayarlar → Gelişmiş ayarlar → Süt takibi: Hayvan bazlı).</Note>
    </Card>);
  const ilk10 = r.satirlar.slice(0, 10);
  return (
    <Card title="Hayvan başı süt" icon={Milk} right={<Indir onClick={indir} />}>
      <Kpi rows={[['Ölçülen inek', String(r.inek)], ['Toplam ölçülen', `${L1(r.toplam)} L`], ['En çok veren', ad_(r.satirlar[0].hayvanId)], ['Sürü günlük ort.', `${L1(Math.round((r.satirlar.reduce((t, s) => t + s.ort, 0)) * 10) / 10)} L`]]} />
      <XYChart etiket="En çok süt veren 10 inek (günlük ortalama)" xEtiketleri={ilk10.map((s) => { const h = H.get(s.hayvanId); return h ? h.isim || h.kupe.slice(-4) : '?'; })} yBicim={(v) => nf(v) + ' L'} yukseklik={200} sifirdan
        seriler={[{ ad: 'Günlük ortalama', renk: '--s-total', tip: 'sutun', veri: ilk10.map((s) => s.ort) }]}
        ipucu={(i) => <><b>{ad_(ilk10[i].hayvanId)}</b><br />Günlük ort. {L1(ilk10[i].ort)} L • {ilk10[i].gun} gün</>} />
      <div className="rp-tablo"><table className="sut-gecmis num">
        <thead><tr><th>İnek</th><th>Gün</th><th>Toplam</th><th>Ort./gün</th><th>Değişim</th></tr></thead>
        <tbody>{r.satirlar.map((s) => <tr key={s.hayvanId}><td style={{ textAlign: 'left' }}><Link to={`/hayvanlar/${s.hayvanId}`}>{H.get(s.hayvanId) ? hayvanAdi(H.get(s.hayvanId)!) : 'Silinmiş hayvan'}</Link>{H.get(s.hayvanId)?.isim && <small className="muted" style={{ display: 'block' }}>{H.get(s.hayvanId)!.kupe}</small>}</td><td>{s.gun}</td><td>{L1(s.toplam)}</td><td><b>{L1(s.ort)}</b></td>
          <td className={s.degisim == null ? 'muted' : s.degisim < -10 ? 'neg' : s.degisim > 0 ? 'pos' : ''}>{s.degisim == null ? '—' : `${s.degisim > 0 ? '+' : s.degisim < 0 ? '−' : ''}%${nf(Math.abs(s.degisim), 1)}`}</td></tr>)}</tbody>
      </table></div>
      <small className="muted">Değişim: aynı uzunluktaki bir önceki döneme göre günlük ortalama. %10'dan fazla düşüş kırmızıyla gösterilir; kızgınlık, hastalık veya kuruya ayırma dönemi olabilir.</small>
    </Card>
  );
}

function HayvanRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const T = today();
  const r = useMemo(() => envanterRaporu(veri.hayvanlar, A, T), [veri.hayvanlar, A, T]);
  const indir = (b: Bicim) => disaAktar(b, `agrovia_hayvanlar_${ad}`, ['Küpe', 'İsim', 'Cinsiyet', 'Doğum tarihi', 'Irk', 'Kategori', 'Durum', 'Süt durumu', 'Çıkış tarihi', 'Çıkış nedeni'],
    veri.hayvanlar.map((a) => [a.kupe, a.isim, a.cins === 'D' ? 'Dişi' : 'Erkek', a.dob, a.irk, kategori(a, T), a.yasam, a.lakt ?? '', a.cikis?.tarih, a.cikis?.neden ?? '']));
  return (
    <Card title="Hayvan envanteri ve çıkışlar" icon={PawPrint} right={<Indir onClick={indir} />}>
      <Kpi rows={[['Aktif hayvan', String(r.aktif)], ['Sağmal / kuru inek', `${r.sagmal} / ${r.kuru}`], ['Dönemde doğan', String(r.dogumlar.length)], ['Satılan', String(r.satildi)], ['Kesilen', String(r.kesildi)], ['Ölen', String(r.oldu)]]} />
      <div className="rp-tablo"><table className="sut-gecmis num"><thead><tr><th>Kategori</th><th>Dişi</th><th>Erkek</th><th>Toplam</th></tr></thead>
        <tbody>{r.kategoriler.map((k) => <tr key={k.k}><td>{k.k}</td><td>{k.dis}</td><td>{k.erk}</td><td><b>{k.dis + k.erk}</b></td></tr>)}</tbody></table></div>
      <span className="lbl" style={{ marginTop: 12, display: 'block' }}>Dönemdeki çıkışlar</span>
      {r.cikislar.length ? <div className="glist">{r.cikislar.map((a) => (
        <Link key={a.id} to={'/hayvanlar/' + a.id} className="grow"><span className="g1"><b>{etiket(a)}</b><small>{fmtD(a.cikis!.tarih)}</small></span><span className="g2"><small>{a.yasam}{a.cikis?.neden ? ' • ' + a.cikis.neden : ''}</small></span></Link>
      ))}</div> : <p className="muted" style={{ margin: 0 }}>Bu aralıkta çıkış yok.</p>}
      <small className="muted">CSV dosyasında tüm hayvanlar (arşivdekiler dahil) bulunur.</small>
    </Card>
  );
}

function UremeRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const T = today();
  const r = useMemo(() => uremeRaporu(veri.hayvanlar, A, T), [veri.hayvanlar, A, T]);
  const indir = (b: Bicim) => disaAktar(b, `agrovia_ureme_${ad}`, ['Küpe', 'İsim', 'Olay', 'Tarih', 'Sonuç', 'Boğa', 'Not'],
    veri.hayvanlar.flatMap((a) => (a.olaylar ?? []).filter((o) => o.tarih >= A.bas && o.tarih <= A.bit).map((o) => [a.kupe, a.isim, o.olay.replace('_', ' '), o.tarih, o.sonuc ?? '', o.boga ?? '', o.notlar ?? ''])));
  return (
    <>
    <Card title="Üreme raporu" icon={Heart} right={<Indir onClick={indir} />}>
      <Kpi rows={[['Kızgınlık kaydı', String(r.kizginlik)], ['Tohumlama', `${r.tohumlama} (${r.tohumlananHayvan} hayvan)`], ['Gebelik oranı', r.gebelikOrani == null ? '—' : `%${r.gebelikOrani}`],
        ['Doğum / yavru atma', `${r.dogum} / ${r.yavruAtma}`], ['Şu an gebe / boş', `${r.gebeSayisi} / ${r.bosSayisi}`], ['Gebelik başına tohumlama', r.ortTohumlama == null ? '—' : nf(r.ortTohumlama, 1)], ['Ortalama boş gün', r.ortBosGun == null ? '—' : String(r.ortBosGun)], ['Sorunlu', String(r.sorunlu.length)]]} />
      {!r.gecmisVar && <Note icon={Heart}>Örnek hayvanların geçmiş olay kaydı yok; dönem sayıları yeni girilen kayıtlardan oluşur. Şu anki durum sayıları özetten hesaplanır.</Note>}
      <small className="muted">Gebelik oranı: dönemdeki gebelik kontrollerinde "gebe" çıkanların oranı.</small>
      <span className="lbl" style={{ marginTop: 12, display: 'block' }}>Önümüzdeki 30 günde beklenen doğumlar</span>
      {r.yaklasan.length ? <div className="glist">{r.yaklasan.map(({ a, u }) => (
        <Link key={a.id} to={'/hayvanlar/' + a.id} className="grow"><span className="g1"><b>{etiket(a)}</b><small>{fmtD(u.dogum)}</small></span><span className="g2"><small>{u.kalan < 0 ? `${-u.kalan} gün gecikti` : `${u.kalan} gün kaldı`}</small></span></Link>
      ))}</div> : <p className="muted" style={{ margin: 0 }}>Beklenen doğum yok.</p>}
    </Card>
    <BuzagiKayipKart A={A} />
    </>
  );
}

/** Buzağı kayıpları (Sürüm 3.77): dönemde doğan buzağılardan 6 aylık olmadan ölenler */
function BuzagiKayipKart({ A }: { A: Aralik }) {
  const { veri } = useVeri();
  const r = useMemo(() => buzagiKayip(veri.hayvanlar, A), [veri.hayvanlar, A]);
  return (
    <Card title="Buzağı kayıpları" icon={Heart}>
      <Kpi rows={[['Dönemde doğan', String(r.dogan)], ['6 ayda ölen', String(r.olen)], ['Kayıp oranı', r.oran == null ? '—' : `%${nf(r.oran, 1)}`],
        ['İlk 24 saat', String(r.ilkGun)], ['2–30 gün', String(r.ilkAy)], ['31–180 gün', String(r.sonra)]]} />
      {r.oran != null && r.oran > 10 && <Note ton="warn" icon={Info}>Kayıp oranı %10'un üzerinde. İlk 24 saatteki kayıplar doğum güçlüğü ve ağız sütüne, ilk ay kayıpları ishal ve zatürreye işaret edebilir; veterinerinizle görüşün.</Note>}
      {r.olenler.length > 0 ? <div className="glist">{r.olenler.map(({ a, gun }) => (
        <Link key={a.id} to={'/hayvanlar/' + a.id} className="grow"><span className="g1"><b>{etiket(a)}</b><small>Doğum {fmtD(a.dob)}</small></span>
          <span className="g2"><small>{gun <= 1 ? 'İlk 24 saatte' : `${gun}. günde`}{a.cikis?.neden ? ` • ${a.cikis.neden}` : ''}</small></span></Link>))}</div>
        : <p className="muted" style={{ margin: 0 }}>{r.dogan ? 'Bu dönemde doğan buzağılardan kayıp yok.' : 'Bu dönemde doğum yok.'}</p>}
      <small className="muted">İşletmede doğan buzağılar sayılır (satın alınanlar hariç). Satılan veya kesilen buzağı kayıp sayılmaz. Ölüm nedeni hayvanın çıkış kaydından gelir.</small>
    </Card>
  );
}

function SaglikRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const T = today();
  const r = useMemo(() => saglikRaporu(veri.hayvanlar, veri.asiTurleri, veri.asilar, A, T), [veri.hayvanlar, veri.asiTurleri, veri.asilar, A, T]);
  const kupe = (id: string) => veri.hayvanlar.find((a) => a.id === id);
  const indir = (b: Bicim) => disaAktar(b, `agrovia_saglik_${ad}`, ['Tür', 'Küpe', 'İsim', 'Ad', 'Tarih', 'Doz', 'Lot', 'Uygulayan', 'Sonraki / bekleme', 'Not'], [
    ...veri.asilar.filter((x) => x.tarih >= A.bas && x.tarih <= A.bit).map((x) => ['Aşı', kupe(x.hayvanId)?.kupe ?? '', kupe(x.hayvanId)?.isim ?? '', x.ad, x.tarih, x.doz ?? '', x.lot ?? '', x.uygulayan ?? '', x.sonraki, x.notlar ?? '']),
    ...r.tedaviler.map(({ a, t }) => ['Tedavi', a.kupe, a.isim, t.ilac, t.baslangic, '', '', '', t.sutBitis, t.notlar ?? '']),
  ]);
  return (
    <Card title="Sağlık: aşılar, eksikler, tedaviler" icon={ShieldCheck} right={<Indir onClick={indir} />}>
      <Kpi rows={[['Yapılan aşı', String(r.asiToplam)], ['Tedavi', String(r.tedaviler.length)], ['Aşısı geciken (tür×hayvan)', String(r.eksik.reduce((a, x) => a + x.gecikti.length, 0))]]} />
      {r.eksik.length > 0 && <div className="rp-tablo"><table className="sut-gecmis num"><thead><tr><th>Aşı</th><th>Uygun</th><th>Gecikti</th><th>Hiç yapılmadı</th></tr></thead>
        <tbody>{r.eksik.map((x) => <tr key={x.t.id}><td>{x.t.ad}</td><td>{x.uygun}</td><td className={x.gecikti.length ? 'eksik' : ''}>{x.gecikti.length}</td><td>{x.yok.length}</td></tr>)}</tbody></table></div>}
      {r.asiSayilari.length > 0 && <><span className="lbl" style={{ marginTop: 12, display: 'block' }}>Dönemde yapılan aşılar</span>
        <div className="glist">{r.asiSayilari.map((x) => <div key={x.ad} className="grow statik"><span className="g1"><b>{x.ad}</b></span><span className="g2"><small>{x.n} hayvan</small></span></div>)}</div></>}
      <span className="lbl" style={{ marginTop: 12, display: 'block' }}>Dönemdeki tedaviler</span>
      {r.tedaviler.length ? <div className="glist">{r.tedaviler.slice(0, 50).map(({ a, t }) => (
        <Link key={t.id} to={'/hayvanlar/' + a.id} className="grow"><span className="g1"><b>{t.ilac}</b><small>{fmtDs(t.baslangic)}</small></span><span className="g2"><small>{etiket(a)}</small></span></Link>
      ))}</div> : <p className="muted" style={{ margin: 0 }}>Bu aralıkta tedavi kaydı yok.</p>}
    </Card>
  );
}

function CariRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const r = useMemo(() => cariRaporu(veri.koop, A), [veri.koop, A]);
  const indir = (b: Bicim) => disaAktar(b, `agrovia_cari_${ad}`, ['Tarih', 'Tür', 'Açıklama', 'Tutar (TL)'], [['', 'Devreden', '', r.devreden], ...r.hareketler.map((h) => [h.d, TUR_AD[h.tur], h.ac, h.tutar] as (string | number | Date)[]), ['', 'Dönem sonu bakiye', '', r.kapanis]]);
  return (
    <Card title="Kooperatif cari özeti" icon={Handshake} right={<Indir onClick={indir} />}>
      <Kpi rows={[['Devreden bakiye', tl(r.devreden, 0)], ['Dönemde alacak (+)', tl(r.alacak, 0)], ['Dönemde borç (−)', tl(r.borc, 0)], ['Dönem sonu bakiye', tl(r.kapanis, 0)]]} />
      <div className="rp-tablo"><table className="sut-gecmis num"><thead><tr><th>Hareket türü</th><th>Tutar</th></tr></thead>
        <tbody>{(Object.entries(r.turlar) as [KoopTur, number][]).map(([t, v]) => <tr key={t}><td>{TUR_AD[t]}</td><td>{tl(v, 0)}</td></tr>)}</tbody></table></div>
      <small className="muted">Ayrıntılı ekstre ve mutabakat için <Link to="/finans">Finans</Link> sayfası. Artı: bakiyenizi artıran (süt alacağı), eksi: azaltan (yem, tahsilat, kesinti).</small>
    </Card>
  );
}

function YemRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const r = useMemo(() => yemRaporu(veri.yemHareket, veri.yemler, A), [veri.yemHareket, veri.yemler, A]);
  const indir = (b: Bicim) => disaAktar(b, `agrovia_yem_${ad}`, ['Yem', 'Grup', 'Alım (kg)', 'Tüketim (kg)', 'Fire (kg)', 'İade (kg)', 'Şu anki stok (kg)'], r.map((x) => [x.y.ad, x.y.grup, x.alim, x.tuketim, x.fire, x.iade, x.stok]));
  return (
    <Card title="Yem alım, tüketim ve stok" icon={Wheat} right={<Indir onClick={indir} />}>
      {r.length ? <div className="rp-tablo"><table className="sut-gecmis num"><thead><tr><th>Yem</th><th>Alım</th><th>Tüketim</th><th>Fire</th><th>Stok</th></tr></thead>
        <tbody>{r.map((x) => <tr key={x.y.id}><td>{x.y.ad}</td><td>{nf(x.alim)}</td><td>{nf(x.tuketim)}</td><td>{nf(x.fire)}</td><td><b>{nf(x.stok)}</b></td></tr>)}</tbody></table></div>
        : <p className="muted" style={{ margin: 0 }}>Yem kaydı yok.</p>}
      <small className="muted">Miktarlar kg'dır. Tüketim, rasyondan günlük düşülen ve elle girilen tüketimdir; yalnız uygulamada kayıtlı hareketler sayılır.</small>
    </Card>
  );
}

/** Gelir-gider raporu (Bölüm 11.4; Sürüm 3.33): aylık gelir/gider/net, kategoriler, tüm kalemler CSV'de */
function GelirGiderRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const L = useMemo(() => aralikta(ggListesi(veri), A.bas, A.bit), [veri, A]);
  const oz = ggOzet(L);
  const aylar: Date[] = [];
  for (let m = new Date(A.bas.getFullYear(), A.bas.getMonth(), 1); m <= A.bit; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) aylar.push(m);
  const ay = aylar.map((m) => ({ m, o: ggOzet(L.filter((s) => s.d.getFullYear() === m.getFullYear() && s.d.getMonth() === m.getMonth())) }));
  const sutL = Object.entries(veri.sut).filter(([k, g]) => g && k >= isoD(A.bas) && k <= isoD(A.bit)).reduce((t, [, g]) => t + (g?.total ?? 0), 0);
  const indir = (b: Bicim) => disaAktar(b, `agrovia_gelir_gider_${ad}`, ['Tarih', 'Tür', 'Kategori', 'Açıklama', 'Hayvan', 'Alıcı / tedarikçi', 'Kaynak', 'Tutar (TL)'],
    L.map((s) => { const h = s.hayvanId ? veri.hayvanlar.find((a) => a.id === s.hayvanId) : undefined;
      return [s.d, s.tur === 'gelir' ? 'Gelir' : 'Gider', s.kategori, s.ac, h ? etiket(h) : '', s.tedarikci ?? '', s.otomatik ? 'Otomatik' : 'Elle', s.tur === 'gelir' ? s.tutar : -s.tutar]; }));
  const yemGider = oz.giderK.find(([k]) => k === 'Yem')?.[1] ?? 0;
  return (
    <Card title="Gelir-gider" icon={Scale} right={<Indir onClick={indir} />}>
      <Kpi rows={[['Gelir', tl(oz.gelir, 0)], ['Gider', tl(oz.gider, 0)], [`Net ${oz.net >= 0 ? 'kâr' : 'zarar'}`, <span style={{ color: oz.net >= 0 ? 'var(--ok)' : 'var(--danger)' }}>{tl(oz.net, 0)}</span>],
        ['Litre süt başına gider', sutL > 0 ? tl(oz.gider / sutL, 2) : '—'], ['Litre başına yem (alım)', sutL > 0 ? tl(yemGider / sutL, 2) : '—']]} />
      {ay.length > 1 && <>
        <XYChart etiket="Aylık gelir, gider ve net" xEtiketleri={ay.map((x) => x.m.toLocaleDateString('tr-TR', { month: 'short' }))} yBicim={(v) => (Math.abs(v) < 0.5 ? '0' : (v < 0 ? '−' : '') + '₺' + nf(Math.abs(v) / 1000) + ' bin')}
          seriler={[{ ad: 'Gelir', renk: '--s-total', veri: ay.map((x) => x.o.gelir), tip: 'sutun' }, { ad: 'Gider', renk: '--s-calf', veri: ay.map((x) => -x.o.gider), tip: 'sutun' }, { ad: 'Net', renk: '--s-sold', veri: ay.map((x) => x.o.net), kalinlik: 3 }]}
          ipucu={(i) => <><b>{ayAd(ay[i].m)}</b><br />Gelir: {tl(ay[i].o.gelir, 0)}<br />Gider: {tl(ay[i].o.gider, 0)}<br />Net: {tl(ay[i].o.net, 0)}</>} />
        <div className="rp-tablo"><table className="sut-gecmis num"><thead><tr><th>Ay</th><th>Gelir</th><th>Gider</th><th>Net</th></tr></thead>
          <tbody>{[...ay].reverse().map((x) => <tr key={isoD(x.m)}><td>{ayAd(x.m)}</td><td>{nf(x.o.gelir)}</td><td>{nf(x.o.gider)}</td><td><b style={{ color: x.o.net >= 0 ? 'var(--ok)' : 'var(--danger)' }}>{nf(x.o.net)}</b></td></tr>)}</tbody></table></div>
      </>}
      <div className="rp-tablo"><table className="sut-gecmis num"><thead><tr><th>Kategori</th><th>Tür</th><th>Tutar</th><th>Pay</th></tr></thead>
        <tbody>
          {oz.gelirK.map(([k, v]) => <tr key={'g' + k}><td>{k}</td><td>Gelir</td><td>{nf(v)}</td><td>%{nf(oz.gelir ? (v / oz.gelir) * 100 : 0, 0)}</td></tr>)}
          {oz.giderK.map(([k, v]) => <tr key={'c' + k}><td>{k}</td><td>Gider</td><td>{nf(v)}</td><td>%{nf(oz.gider ? (v / oz.gider) * 100 : 0, 0)}</td></tr>)}
        </tbody></table></div>
      <small className="muted">Tahakkuk esasına göredir: süt geliri teslimat günü, yem gideri alım günü yazılır (tüketim ayrıca gider sayılmaz). Kooperatif cari bakiyesi kâr değildir. Kayıt eklemek için <Link to="/finans?g=gg">Finans › Gelir-gider</Link>.</small>
    </Card>
  );
}

/** Hayvan başı kârlılık (Bölüm 11.5; Sürüm 3.33): en çok ve en az kazandıran 10 hayvan */
function KarlilikRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const K = useMemo(() => karlilikHesapla(veri, A.bas, A.bit), [veri, A]);
  const L = veri.hayvanlar.map((a) => ({ a, k: K.get(a.id)! })).filter((x) => x.k && (x.k.gun > 0 || x.k.kalemler.length)).sort((x, y) => y.k.net - x.k.net);
  const top = (x: typeof L[number]) => x.k.kalemler;
  const kalem = (x: typeof L[number], ad: string) => top(x).filter((k) => k.ad === ad).reduce((t, k) => t + k.tutar, 0);
  const indir = (b: Bicim) => disaAktar(b, `agrovia_karlilik_${ad}`, ['Küpe', 'İsim', 'Kategori', 'Durum', 'Gün', 'Süt geliri (TL)', 'Yem maliyeti (TL)', 'Diğer doğrudan (TL)', 'Gelir (TL)', 'Gider (TL)', 'Net (TL)'],
    L.map((x) => { const sut = kalem(x, 'Süt geliri'), yem = kalem(x, 'Yem maliyeti');
      return [x.a.kupe, x.a.isim, kategori(x.a), x.a.yasam, x.k.gun, sut, yem, x.k.net - sut - yem, x.k.gelir, x.k.gider, x.k.net]; }));
  const satir = (x: typeof L[number]) => <tr key={x.a.id}><td><Link to={`/hayvanlar/${x.a.id}`}>{etiket(x.a)}</Link></td><td>{nf(x.k.gelir)}</td><td>{nf(x.k.gider)}</td><td><b style={{ color: x.k.net >= 0 ? 'var(--ok)' : 'var(--danger)' }}>{nf(x.k.net)}</b></td></tr>;
  const bas = <thead><tr><th>Hayvan</th><th>Gelir</th><th>Gider</th><th>Net</th></tr></thead>;
  const toplam = L.reduce((t, x) => t + x.k.net, 0);
  return (
    <>
      <Card title="En çok kazandıran 10 hayvan" icon={TrendingUp} right={<Indir onClick={indir} />}>
        <Kpi rows={[['Hesaplanan hayvan', String(L.length)], ['Hayvanların toplam neti', tl(toplam, 0)]]} />
        {L.length ? <div className="rp-tablo"><table className="sut-gecmis num">{bas}<tbody>{L.slice(0, 10).map(satir)}</tbody></table></div> : <p className="muted" style={{ margin: 0 }}>Bu aralıkta hesaplanacak kayıt yok.</p>}
      </Card>
      {L.length > 10 && <Card title="En az kazandıran 10 hayvan" icon={TrendingDown}>
        <div className="rp-tablo"><table className="sut-gecmis num">{bas}<tbody>{L.slice(-10).reverse().map(satir)}</tbody></table></div>
      </Card>}
      <Note icon={Info}>Tahminidir. Süt geliri o gün sağmal olan ineklere (hayvan bazlı ölçüm varsa litre oranında) bölünür; yem maliyeti grubun güncel rasyonu × son alım fiyatı × gün. Uygulamada kaydın başladığı günden öncesi sayılmaz. Tohumlama, tedavi, alış, satış/kesim ve hayvana bağlı elle kayıtlar doğrudan yazılır. Hayvana bağlı olmayan genel giderler (işçilik, elektrik…) dağıtılmaz.</Note>
    </>
  );
}
