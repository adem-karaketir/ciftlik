/**
 * Raporlar (Bölüm 17; Sürüm 3.27): süt, hayvan envanteri, üreme, sağlık, kooperatif cari ve yem.
 * Tarih aralığı seçilir; her rapor Excel (.xlsx, Sürüm 3.34) ya da CSV (Türkçe Excel'in açacağı biçimde) olarak indirilebilir.
 */
import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChartColumn, FileSpreadsheet, FileText, Handshake, Heart, Info, Milk, PawPrint, Scale, ShieldCheck, TrendingDown, TrendingUp, Wheat } from 'lucide-react';
import { aralikta, ggListesi, ggOzet } from '../domain/gelirGider';
import { karlilikHesapla } from '../domain/karlilik';
import { useVeri } from '../data/VeriContext';
import { cariRaporu, envanterRaporu, hazirAralik, inekSutGeliri, inekSutRaporu, laktasyonGunu, saglikRaporu, sutRaporu, uremeRaporu, yemRaporu, type Aralik } from '../domain/rapor';
import { ayAd, fmtD, fmtDs, isoD, nf, tl, today } from '../lib/format';
import { fiyatTarihte } from '../domain/fiyat';
import { xlsxBaytIndir, xlsxKitap } from '../lib/xlsx';
import { BOLUMLER, type BolumAd, cariTablo, ggTablo, hayvanTablo, inekKapsamUyarisi, inekTablo, karlilikTablo, saglikTablo, sutTablo, tamRapor, tamRaporSayfalari, KOOP_TUR_AD, uremeTablo, yemTablo } from '../domain/raporTablo';
import { TarihAlani } from '../components/form';
import { Card, Note, Segmented } from '../components/ui';
import { SayfaBanner } from '../components/Foto';
import { XYChart } from '../components/charts/XYChart';
import type { KoopTur } from '../domain/types';
import { hayvanAdi } from '../domain/kupeOku';
import { Indir, Kpi } from '../components/RaporParca';
import { BesiRaporu } from './RaporBesi';
import { BuzagiRaporu } from './RaporBuzagi';
import { NakitRaporu } from './RaporNakit';
import { etiket, tabloIndir, type Bicim } from './raporOrtak';
import { aktifKisi } from '../lib/tercih';
import { RaporSorulari, SORU } from './RaporSorulari';

type Tur = 'tumu' | 'sut' | 'inek' | 'hayvan' | 'ureme' | 'buzagi' | 'besi' | 'saglik' | 'cari' | 'gelirgider' | 'nakit' | 'karlilik' | 'yem';
type Hazir = 'bu_ay' | 'gecen_ay' | 'son_3_ay' | 'bu_yil' | 'son_12_ay' | 'ozel';
const HAZIR_AD: Record<Hazir, string> = { bu_ay: 'Bu ay', gecen_ay: 'Geçen ay', son_3_ay: 'Son 3 ay', bu_yil: 'Bu yıl', son_12_ay: 'Son 12 ay', ozel: 'Tarih seç' };
const L1 = (n: number) => nf(n, Number.isInteger(n) ? 0 : 1);

/** Sürüm 5.28: /rapor önce soruları gösterir; rapor adresle açılır (?r=…, isteğe bağlı ?d=dönem) */
export function Rapor() {
  const { veri } = useVeri();
  const [sp] = useSearchParams();
  const finans = veri.isletme.rol !== 'personel';
  // Sürüm 5.29: soruyla gelince cevap hemen altta; adres değişince (soru → rapor) sayfa baştan başlar
  const adres = sp.get('r') ?? '';
  useEffect(() => { window.scrollTo(0, 0); }, [!adres]); // eslint-disable-line react-hooks/exhaustive-deps
  if (adres) return <RaporListesi />;
  const A = hazirAralik('son_3_ay', today());
  return <RaporSorulari finans={finans}><TamRaporKarti A={A} ad={`${isoD(A.bas)}_${isoD(A.bit)}`} finansYetki={finans} donem="son 3 ay" /></RaporSorulari>;
}

function RaporListesi() {
  const { veri } = useVeri();
  const T = today();
  const [sp, setSp] = useSearchParams();
  const finans = veri.isletme.rol !== 'personel';
  const turlar: Tur[] = ['tumu', 'sut', 'inek', 'hayvan', 'ureme', 'buzagi', ...(veri.isletme.ayar.besi ? (['besi'] as Tur[]) : []), 'saglik', ...(finans ? (['cari', 'gelirgider', 'nakit', 'karlilik'] as Tur[]) : []), 'yem'];
  const tur = (turlar.includes(sp.get('r') as Tur) ? sp.get('r') : 'sut') as Tur;
  const [hazir, setHazir] = useState<Hazir>(() => { const d = sp.get('d') as Hazir; return d in HAZIR_AD && d !== 'ozel' ? d : 'son_3_ay'; });
  const [ozel, setOzel] = useState<Aralik>(() => hazirAralik('bu_ay', T));
  const A: Aralik = hazir === 'ozel' ? ozel : hazirAralik(hazir, T);
  const ad = `${isoD(A.bas)}_${isoD(A.bit)}`;
  const aralikMetni = `${fmtD(A.bas)} – ${fmtD(A.bit)}`;

  const soru = sp.get('soru') ? SORU.find((x) => x.git.includes(`r=${tur}&`)) : undefined;
  const donemler = (
    <div className="chips sar" role="group" aria-label="Tarih aralığı">
      {(Object.keys(HAZIR_AD) as Hazir[]).map((h) => <button key={h} type="button" className="chip" aria-pressed={hazir === h} onClick={() => setHazir(h)}>{HAZIR_AD[h]}</button>)}
    </div>);
  const ozelTarih = hazir === 'ozel' && (
    <div className="grid2">
      <TarihAlani etiket="Başlangıç" deger={ozel.bas} onChange={(d) => setOzel((o) => ({ bas: d, bit: d > o.bit ? d : o.bit }))} />
      <TarihAlani etiket="Bitiş" deger={ozel.bit} onChange={(d) => setOzel((o) => ({ bas: d < o.bas ? d : o.bas, bit: d }))} />
    </div>);

  return (
    <>
      {soru ? <div className="rp-cevap">
        <Link className="rp-geri" to="/rapor"><ArrowLeft aria-hidden />Sorulara dön</Link>
        <h1>{soru.ad.replace('Geçen ay ne', hazir === 'gecen_ay' ? 'Geçen ay ne' : 'Ne')}</h1>
        {donemler}{ozelTarih}
        <small className="muted">{aralikMetni}</small>
      </div> : <>
      <SayfaBanner foto="finans" baslik="Raporlar" alt="Süt, hayvan, üreme, buzağı, besi, sağlık, cari, gelir-gider, nakit akışı, kârlılık ve yem raporları" />
      <Link className="rp-geri" to="/rapor"><ArrowLeft aria-hidden />Sorulara dön</Link>
      <Card title="Rapor ve tarih aralığı" icon={ChartColumn}>
        <div className="rp-sec">
          <Segmented label="Rapor" value={tur} onChange={(r) => setSp({ r }, { replace: true })}
            options={turlar.map((v) => ({ v, l: { tumu: 'Tümü', sut: 'Süt', inek: 'İnek başı', hayvan: 'Hayvan', ureme: 'Üreme', buzagi: 'Buzağı', besi: 'Besi', saglik: 'Sağlık', cari: 'Cari', gelirgider: 'Gelir-gider', nakit: 'Nakit akışı', karlilik: 'Kârlılık', yem: 'Yem' }[v] }))} />
          {donemler}
          {ozelTarih}
          <small className="muted">{aralikMetni}</small>
        </div>
      </Card>
      <TamRaporKarti A={A} ad={ad} finansYetki={finans} /></>}
      {(tur === 'sut' || tur === 'tumu') && <SutRaporu A={A} ad={ad} />}
      {(tur === 'inek' || tur === 'tumu') && <InekRaporu A={A} ad={ad} />}
      {(tur === 'hayvan' || tur === 'tumu') && <HayvanRaporu A={A} ad={ad} />}
      {(tur === 'ureme' || tur === 'tumu') && <UremeRaporu A={A} ad={ad} />}
      {(tur === 'buzagi' || tur === 'tumu') && <BuzagiRaporu A={A} ad={ad} />}
      {(tur === 'besi' || tur === 'tumu') && veri.isletme.ayar.besi && <BesiRaporu A={A} ad={ad} />}
      {(tur === 'saglik' || tur === 'tumu') && <SaglikRaporu A={A} ad={ad} />}
      {(tur === 'cari' || tur === 'tumu') && finans && <CariRaporu A={A} ad={ad} />}
      {(tur === 'gelirgider' || tur === 'tumu') && finans && <GelirGiderRaporu A={A} ad={ad} />}
      {(tur === 'nakit' || tur === 'tumu') && finans && <NakitRaporu A={A} ad={ad} />}
      {(tur === 'karlilik' || tur === 'tumu') && finans && <KarlilikRaporu A={A} ad={ad} />}
      {(tur === 'yem' || tur === 'tumu') && <YemRaporu A={A} ad={ad} />}
      {soru && <Link className="btn block rp-hepsi" to={`/rapor?r=${tur}`}><ChartColumn aria-hidden />Bütün raporlar, PDF ve Excel</Link>}
    </>
  );
}

function SutRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const r = useMemo(() => sutRaporu(veri.sut, veri.teslimatlar, A), [veri.sut, veri.teslimatlar, A]);
  const et = (d: Date) => (r.ayBazli ? ayAd(d) : fmtDs(d));
  const indir = (b: Bicim) => tabloIndir(b, sutTablo(veri, A, veri.isletme.rol !== 'personel'), ad);
  return (
    <Card title="Süt üretimi, kullanım ve teslimat" icon={Milk} right={<Indir onClick={indir} />}>
      <Kpi rows={[['Toplam üretim', `${L1(r.toplam.toplam)} L`], ['Günlük ortalama', r.toplam.gunlukOrt == null ? '—' : `${L1(r.toplam.gunlukOrt)} L`], ['Kayıtlı gün', String(r.toplam.gun)],
        ['Tanka / satışa', `${L1(r.toplam.satilan)} L`], ['Buzağıya', `${L1(r.toplam.buzagi)} L`], ['İlaçlı + dökülen', `${L1(r.toplam.ilacli + r.toplam.dokulen)} L`],
        ['Teslim (kabul)', `${nf(r.toplam.kabulKg)} L`], ...(veri.isletme.rol !== 'personel' ? [['Teslimat tutarı', tl(r.toplam.tutar, 0)] as [string, string]] : [])]} />
      {r.satirlar.some((s) => s.gun) && <XYChart etiket="Seçilen aralıkta süt üretimi" xEtiketleri={r.satirlar.map((s) => et(s.bas))} yBicim={(v) => nf(v) + ' L'} yukseklik={200} lejant
        seriler={[{ ad: 'Tanka / satışa', renk: '--s-sold', tip: 'sutun', veri: r.satirlar.map((s) => (s.gun ? s.satilan : null)) }, { ad: 'Buzağıya', renk: '--s-calf', tip: 'sutun', veri: r.satirlar.map((s) => (s.gun ? s.buzagi : null)) },
          { ad: 'Diğer (ev, dökülen, ilaçlı)', renk: '--s-other', tip: 'sutun', veri: r.satirlar.map((s) => (s.gun ? Math.max(0, Math.round((s.toplam - s.satilan - s.buzagi) * 10) / 10) : null)) }]} yigilmis
        ipucu={(i) => { const s = r.satirlar[i]; return <><b>{et(s.bas)}</b><br />{s.gun ? `Üretim ${L1(s.toplam)} L • satış ${L1(s.satilan)} L` : 'Kayıt yok'}</>; }} />}
      <div className="rp-tablo"><table className="sut-gecmis num">
        <thead><tr><th>{r.ayBazli ? 'Ay' : 'Tarih'}</th><th>Üretim</th><th>Satış</th><th>Buzağı</th><th>Teslim L</th></tr></thead>
        <tbody>{[...r.satirlar].reverse().map((s) => <tr key={s.anahtar}><td>{et(s.bas)}</td><td className={s.gun ? '' : 'eksik'}>{s.gun ? L1(s.toplam) : 'kayıt yok'}</td><td>{s.gun ? L1(s.satilan) : '—'}</td><td>{s.gun ? L1(s.buzagi) : '—'}</td><td>{s.kabulKg ? nf(s.kabulKg) : '—'}</td></tr>)}</tbody>
      </table></div>
      <small className="muted">Kaydı olmayan günler sıfır sayılmaz; "kayıt yok" yazılır ve ortalamaya katılmaz.</small>
    </Card>
  );
}

/** Hayvan başı süt (Sürüm 3.77): dönemde ölçülen süt, günlük ortalama ve önceki döneme göre değişim; en çoktan aza */
function InekRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const uyari = inekKapsamUyarisi(veri, A);
  const r = useMemo(() => inekSutRaporu(veri.inekSut, A), [veri.inekSut, A]);
  const H = useMemo(() => new Map(veri.hayvanlar.map((a) => [a.id, a])), [veri.hayvanlar]);
  const ad_ = (id: string) => { const a = H.get(id); return a ? etiket(a) : 'Silinmiş hayvan'; };
  const finans = veri.isletme.rol !== 'personel';
  const indir = (b: Bicim) => tabloIndir(b, inekTablo(veri, A, finans), ad);
  // Sürüm 4.35: inek başı tahmini süt geliri (yalnız sahip/yönetici) ve laktasyon günü
  const gelir = useMemo(() => (finans ? inekSutGeliri(veri.inekSut, A, (d) => fiyatTarihte(veri.fiyatlar.sut, d), veri.kgL) : null), [finans, veri.inekSut, A, veri.fiyatlar.sut, veri.kgL]);
  const ref = A.bit < today() ? A.bit : today();
  const surGelir = gelir ? r.satirlar.reduce((t, s) => t + (gelir.get(s.hayvanId)?.gunlukGelir ?? 0), 0) : 0;
  if (!r.satirlar.length) return (
    <Card title="Hayvan başı süt" icon={Milk}>
      <Note icon={Info}>{uyari || 'Bu aralıkta hayvan bazlı süt ölçümü yok. İnek başı rapor için sütü her inek için ayrı girin (Ayarlar → Gelişmiş ayarlar → Süt takibi: Hayvan bazlı).'}</Note>
    </Card>);
  const ilk10 = r.satirlar.slice(0, 10);
  return (
    <Card title="Hayvan başı süt" icon={Milk} right={<Indir onClick={indir} />}>
      {uyari && <Note icon={Info}>{uyari}</Note>}
      <Kpi rows={[['Ölçülen inek', String(r.inek)], ['Toplam ölçülen', `${L1(r.toplam)} L`], ['En çok veren', ad_(r.satirlar[0].hayvanId)], ['Sürü günlük ort.', `${L1(Math.round((r.satirlar.reduce((t, s) => t + s.ort, 0)) * 10) / 10)} L`], ...(gelir && surGelir > 0 ? [['Sürünün günlük süt geliri', tl(surGelir)] as [string, string]] : [])]} />
      <XYChart etiket="En çok süt veren 10 inek (günlük ortalama)" xEtiketleri={ilk10.map((s) => { const h = H.get(s.hayvanId); return h ? h.isim || h.kupe.slice(-4) : '?'; })} yBicim={(v) => nf(v) + ' L'} yukseklik={200} sifirdan
        seriler={[{ ad: 'Günlük ortalama', renk: '--s-total', tip: 'sutun', veri: ilk10.map((s) => s.ort) }]}
        ipucu={(i) => <><b>{ad_(ilk10[i].hayvanId)}</b><br />Günlük ort. {L1(ilk10[i].ort)} L • {ilk10[i].gun} gün</>} />
      <div className="rp-tablo"><table className="sut-gecmis num">
        <thead><tr><th>İnek</th><th>Gün</th>{!gelir && <th>Toplam</th>}<th>Ort./gün</th>{gelir && <th>₺/gün</th>}<th>Değişim</th></tr></thead>
        <tbody>{r.satirlar.map((s) => <tr key={s.hayvanId}><td style={{ textAlign: 'left' }}><Link to={`/hayvanlar/${s.hayvanId}`}>{H.get(s.hayvanId) ? hayvanAdi(H.get(s.hayvanId)!) : 'Silinmiş hayvan'}</Link>{(() => { const h = H.get(s.hayvanId); const lg = h ? laktasyonGunu(h, ref) : null; const alt = [h?.isim ? h.kupe : '', lg != null ? `doğumdan ${lg}. gün` : ''].filter(Boolean).join(' • ');
            return alt ? <small className="muted" style={{ display: 'block' }}>{alt}</small> : null; })()}</td><td>{s.gun}</td>{!gelir && <td>{L1(s.toplam)}</td>}<td><b>{L1(s.ort)}</b></td>
          {gelir && <td>{gelir.get(s.hayvanId)?.gunlukGelir != null ? nf(Math.round(gelir.get(s.hayvanId)!.gunlukGelir!)) : '—'}</td>}
          <td className={uyari || s.degisim == null ? 'muted' : s.degisim < -10 ? 'neg' : s.degisim > 0 ? 'pos' : ''}>{uyari || s.degisim == null ? '—' : `${s.degisim > 0 ? '+' : s.degisim < 0 ? '−' : ''}%${nf(Math.abs(s.degisim), 1)}`}</td></tr>)}</tbody>
      </table></div>
      <small className="muted">Değişim: aynı uzunluktaki bir önceki döneme göre günlük ortalama. %10'dan fazla düşüş kırmızıyla gösterilir; kızgınlık, hastalık veya kuruya ayırma dönemi olabilir.{gelir && ' ₺/gün: tanka giden süt × o günkü süt fiyatı (tahmini; ilaçlı süt sayılmaz).'}</small>
    </Card>
  );
}

function HayvanRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const T = today();
  const r = useMemo(() => envanterRaporu(veri.hayvanlar, A, T), [veri.hayvanlar, A, T]);
  const indir = (b: Bicim) => tabloIndir(b, hayvanTablo(veri, A, veri.isletme.rol !== 'personel', T), ad);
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
  const indir = (b: Bicim) => tabloIndir(b, uremeTablo(veri, A), ad);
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
      <small className="muted">Buzağı kayıpları, sütten kesme ve küpe eksikleri <Link to="/rapor?r=buzagi">Buzağı</Link> raporunda.</small>
    </Card>
    </>
  );
}

function SaglikRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const T = today();
  const r = useMemo(() => saglikRaporu(veri.hayvanlar, veri.asiTurleri, veri.asilar, A, T), [veri.hayvanlar, veri.asiTurleri, veri.asilar, A, T]);
  const indir = (b: Bicim) => tabloIndir(b, saglikTablo(veri, A, T), ad);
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
  const indir = (b: Bicim) => tabloIndir(b, cariTablo(veri, A), ad);
  return (
    <Card title="Kooperatif cari özeti" icon={Handshake} right={<Indir onClick={indir} />}>
      <Kpi rows={[['Devreden bakiye', tl(r.devreden, 0)], ['Dönemde alacak (+)', tl(r.alacak, 0)], ['Dönemde borç (−)', tl(r.borc, 0)], ['Dönem sonu bakiye', tl(r.kapanis, 0)]]} />
      <div className="rp-tablo"><table className="sut-gecmis num"><thead><tr><th>Hareket türü</th><th>Tutar</th></tr></thead>
        <tbody>{(Object.entries(r.turlar) as [KoopTur, number][]).map(([t, v]) => <tr key={t}><td>{KOOP_TUR_AD[t]}</td><td>{tl(v, 0)}</td></tr>)}</tbody></table></div>
      <small className="muted">Ayrıntılı ekstre ve mutabakat için <Link to="/finans">Finans</Link> sayfası. Artı: bakiyenizi artıran (süt alacağı), eksi: azaltan (yem, tahsilat, kesinti).</small>
    </Card>
  );
}

function YemRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const r = useMemo(() => yemRaporu(veri.yemHareket, veri.yemler, A), [veri.yemHareket, veri.yemler, A]);
  const indir = (b: Bicim) => tabloIndir(b, yemTablo(veri, A), ad);
  // Sürüm 5.28: "Yeme ne harcadım?" – gelir-gider ile aynı kalemler, ay ay (personel görmez)
  const para = useMemo(() => {
    if (veri.isletme.rol === 'personel') return null;
    const m = new Map<string, number>();
    for (const s of aralikta(ggListesi(veri), A.bas, A.bit)) if (s.tur === 'gider' && s.kategori === 'Yem') { const k = isoD(s.d).slice(0, 7); m.set(k, (m.get(k) ?? 0) + s.tutar); }
    return { toplam: [...m.values()].reduce((a, b) => a + b, 0), aylar: [...m].sort(([a], [b]) => (a < b ? 1 : -1)) };
  }, [veri, A]);
  return (
    <Card title="Yem alım, tüketim ve stok" icon={Wheat} right={<Indir onClick={indir} />}>
      {para && para.toplam > 0 && <Kpi rows={[['Alınan yemin tutarı', tl(para.toplam, 0)], ...(para.aylar.length > 1 ? para.aylar.map(([k, t]) => [ayAd(new Date(k + '-01T00:00:00')), tl(t, 0)] as [string, string]) : [])]} />}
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
  const indir = (b: Bicim) => tabloIndir(b, ggTablo(veri, A), ad);
  const yemGider = oz.giderK.find(([k]) => k === 'Yem')?.[1] ?? 0;
  return (
    <Card title="Gelir-gider" icon={Scale} right={<Indir onClick={indir} />}>
      <Kpi rows={[['Gelir', tl(oz.gelir, 0)], ['Gider', tl(oz.gider, 0)], [`Net ${oz.net >= 0 ? 'kâr' : 'zarar'}`, <span style={{ color: oz.net >= 0 ? 'var(--ok)' : 'var(--danger)' }}>{tl(oz.net, 0)}</span>],
        ['Litre başına bütün giderler', sutL > 0 ? tl(oz.gider / sutL, 2) : '—'], ['Litre başına yem (alım)', sutL > 0 ? tl(yemGider / sutL, 2) : '—']]} />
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
      <small className="muted">"Litre başına bütün giderler" çiftliğin her giderini, alınıp depoda duran yemi ve danaların yemini de süte böler. Sütün kendi maliyeti <Link to="/maliyet">Süt maliyeti</Link> sayfasındadır, bu yüzden daha düşük çıkar. Tahakkuk esasına göredir: süt geliri teslimat günü, yem gideri alım günü yazılır (tüketim ayrıca gider sayılmaz). Kooperatif cari bakiyesi kâr değildir. Elinize gerçekten geçen para <Link to="/rapor?r=nakit">Nakit akışı</Link> raporunda. Kayıt eklemek için <Link to="/finans?g=gg">Finans › Gelir-gider</Link>.</small>
    </Card>
  );
}

/** Hayvan başı kârlılık (Bölüm 11.5; Sürüm 3.33): en çok ve en az kazandıran 10 hayvan */
function KarlilikRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const K = useMemo(() => karlilikHesapla(veri, A.bas, A.bit), [veri, A]);
  const L = veri.hayvanlar.map((a) => ({ a, k: K.get(a.id)! })).filter((x) => x.k && (x.k.gun > 0 || x.k.kalemler.length)).sort((x, y) => y.k.net - x.k.net);
  const indir = (b: Bicim) => tabloIndir(b, karlilikTablo(veri, A), ad);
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
      <Note icon={Info}>Tahminidir. Süt geliri o gün sağmal olan ineklere (hayvan bazlı ölçüm varsa litre oranında) bölünür; yem maliyeti her gün için o gün geçerli olan grup rasyonu (hayvan bazlı yem açıksa ve hayvanın o gün özel rasyonu varsa onunki) × o günkü yem fiyatı (o güne kadarki son alım fiyatı). Rasyonu değiştirdiğinizde eski günler eski rasyonla hesaplanır. Uygulamada kaydın başladığı günden öncesi sayılmaz. Tohumlama, tedavi, alış, satış/kesim ve hayvana bağlı elle kayıtlar doğrudan yazılır. Hayvana bağlı olmayan genel giderler (işçilik, elektrik…) dağıtılmaz.</Note>
    </>
  );
}

/** Tam rapor (Sürüm 4.31): seçilen aralık için bütün raporlar tek PDF ya da tek Excel dosyasında; finans isteğe bağlı */
function TamRaporKarti({ A, ad, finansYetki, donem }: { A: Aralik; ad: string; finansYetki: boolean; /** aralık seçilmeyen sayfada dönemin adı */ donem?: string }) {
  const { veri } = useVeri();
  const secenek: BolumAd[] = BOLUMLER.filter((b) => (b !== 'Finans' || finansYetki) && (b !== 'Besi' || veri.isletme.ayar.besi));
  const [secili, setSecili] = useState<BolumAd[]>(secenek);
  const [mesgul, setMesgul] = useState(false);
  const [hata, setHata] = useState('');
  const hepsi = secenek.every((b) => secili.includes(b));
  const degis = (b: BolumAd) => setSecili((s) => (hepsi ? [b] : s.includes(b) ? s.filter((x) => x !== b) : secenek.filter((x) => x === b || s.includes(x))));
  const fin = finansYetki && secili.includes('Finans');
  const R = () => tamRapor(veri, A, fin, today(), new Date(), secili);
  const dosya = `agrovia_${hepsi ? 'tam_rapor' : 'rapor'}_${ad}`;
  const excel = () => xlsxBaytIndir(dosya, xlsxKitap(tamRaporSayfalari(R())));
  const pdf = async () => {
    setMesgul(true); setHata('');
    const kisi = aktifKisi();
    try {
      const { pdfUret, blobIndir } = await import('../lib/pdfRapor');
      const b = await pdfUret(R());
      if (aktifKisi() === kisi) blobIndir(dosya + '.pdf', b); // hazırlanırken hesap değiştiyse rapor yeni kişiye inmez (Sürüm 5.10)
    }
    catch { setHata('PDF hazırlanamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.'); }
    finally { setMesgul(false); }
  };
  return (
    <Card title="Tam rapor" icon={FileText}>
      <p className="muted" style={{ margin: '0 0 10px' }}>{donem ? `Kayıtlarınız (${donem})` : 'Seçilen tarih aralığı için istediğiniz bölümler'} tek PDF ya da tek Excel dosyasında. {donem ? 'Başka tarih için "Bütün raporlar"ı açın.' : 'Hayvanlarda bütün ayrıntılar bulunur.'}</p>
      <div className="chips sar" role="group" aria-label="Rapora girecek bölümler">
        <button type="button" className="chip" aria-pressed={hepsi} onClick={() => setSecili(secenek)}>Tümü</button>
        {secenek.map((b) => <button key={b} type="button" className="chip" aria-pressed={!hepsi && secili.includes(b)} onClick={() => degis(b)}>{b}</button>)}
      </div>
      {!hepsi && secili.length > 0 && <small className="muted">Seçili: {secili.join(', ')}</small>}
      <div className="rp-tam">
        <button className="btn primary" onClick={() => void pdf()} disabled={mesgul || !secili.length}><FileText aria-hidden />{mesgul ? 'PDF hazırlanıyor…' : 'PDF raporu al'}</button>
        <button className="btn" onClick={excel} disabled={!secili.length}><FileSpreadsheet aria-hidden />Excel raporu al</button>
      </div>
      {!secili.length && <small className="muted">En az bir bölüm seçin.</small>}
      {hata && <Note ton="warn" icon={Info}>{hata}</Note>}
    </Card>
  );
}
