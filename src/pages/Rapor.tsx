/**
 * Raporlar (Bölüm 17; Sürüm 3.27): süt, hayvan envanteri, üreme, sağlık, kooperatif cari ve yem.
 * Tarih aralığı seçilir; her rapor CSV olarak (Türkçe Excel'in açacağı biçimde) indirilebilir.
 */
import { useMemo, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChartColumn, Download, Handshake, Heart, Milk, PawPrint, ShieldCheck, Wheat } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { cariRaporu, envanterRaporu, hazirAralik, saglikRaporu, sutRaporu, uremeRaporu, yemRaporu, type Aralik } from '../domain/rapor';
import { kategori } from '../domain/hayvan';
import { ayAd, fmtD, fmtDs, isoD, nf, tl, today } from '../lib/format';
import { csvIndir } from '../lib/csv';
import { TarihAlani } from '../components/form';
import { Card, Note, Segmented } from '../components/ui';
import { SayfaBanner } from '../components/Foto';
import { XYChart } from '../components/charts/XYChart';
import type { Hayvan, KoopTur } from '../domain/types';

type Tur = 'sut' | 'hayvan' | 'ureme' | 'saglik' | 'cari' | 'yem';
type Hazir = 'bu_ay' | 'gecen_ay' | 'son_3_ay' | 'bu_yil' | 'son_12_ay' | 'ozel';
const HAZIR_AD: Record<Hazir, string> = { bu_ay: 'Bu ay', gecen_ay: 'Geçen ay', son_3_ay: 'Son 3 ay', bu_yil: 'Bu yıl', son_12_ay: 'Son 12 ay', ozel: 'Tarih seç' };
const TUR_AD: Record<KoopTur, string> = { acilis: 'Açılış', sut: 'Süt alacağı', yem: 'Yem borcu', tahsil: 'Tahsilat', odeme: 'Ödeme', kesinti: 'Kesinti', mahsup: 'Mahsup' };
const etiket = (a: Hayvan) => a.kupe + (a.isim ? ` • ${a.isim}` : '');
const L1 = (n: number) => nf(n, Number.isInteger(n) ? 0 : 1);

function Kpi({ rows }: { rows: [string, ReactNode][] }) {
  return <div className="rp-kpi">{rows.map(([a, b]) => <div key={a}><small>{a}</small><b className="num">{b}</b></div>)}</div>;
}
function Indir({ onClick }: { onClick: () => void }) {
  return <button className="btn sm" onClick={onClick}><Download aria-hidden />CSV indir</button>;
}

export function Rapor() {
  const { veri } = useVeri();
  const T = today();
  const [sp, setSp] = useSearchParams();
  const finans = veri.isletme.rol !== 'personel';
  const turlar: Tur[] = ['sut', 'hayvan', 'ureme', 'saglik', ...(finans ? (['cari'] as Tur[]) : []), 'yem'];
  const tur = (turlar.includes(sp.get('r') as Tur) ? sp.get('r') : 'sut') as Tur;
  const [hazir, setHazir] = useState<Hazir>('son_3_ay');
  const [ozel, setOzel] = useState<Aralik>(() => hazirAralik('bu_ay', T));
  const A: Aralik = hazir === 'ozel' ? ozel : hazirAralik(hazir, T);
  const ad = `${isoD(A.bas)}_${isoD(A.bit)}`;
  const aralikMetni = `${fmtD(A.bas)} – ${fmtD(A.bit)}`;

  return (
    <>
      <SayfaBanner foto="finans" baslik="Raporlar" alt="Süt, hayvan, üreme, sağlık, cari ve yem raporları" />
      <Card title="Rapor ve tarih aralığı" icon={ChartColumn}>
        <div className="rp-sec">
          <Segmented label="Rapor" value={tur} onChange={(r) => setSp(r === 'sut' ? {} : { r }, { replace: true })}
            options={turlar.map((v) => ({ v, l: { sut: 'Süt', hayvan: 'Hayvan', ureme: 'Üreme', saglik: 'Sağlık', cari: 'Cari', yem: 'Yem' }[v] }))} />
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
      {tur === 'hayvan' && <HayvanRaporu A={A} ad={ad} />}
      {tur === 'ureme' && <UremeRaporu A={A} ad={ad} />}
      {tur === 'saglik' && <SaglikRaporu A={A} ad={ad} />}
      {tur === 'cari' && finans && <CariRaporu A={A} ad={ad} />}
      {tur === 'yem' && <YemRaporu A={A} ad={ad} />}
    </>
  );
}

function SutRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const r = useMemo(() => sutRaporu(veri.sut, veri.teslimatlar, A), [veri.sut, veri.teslimatlar, A]);
  const et = (d: Date) => (r.ayBazli ? ayAd(d) : fmtDs(d));
  const indir = () => csvIndir(`agrovia_sut_${ad}`, [r.ayBazli ? 'Ay' : 'Tarih', 'Kayıtlı gün', 'Üretim (L)', 'Tanka/satışa (L)', 'Buzağıya (L)', 'Ev/harici (L)', 'Dökülen (L)', 'İlaçlı (L)', 'Teslim (kg)', 'Kabul (kg)', 'Tutar (TL)'],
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

function HayvanRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const T = today();
  const r = useMemo(() => envanterRaporu(veri.hayvanlar, A, T), [veri.hayvanlar, A, T]);
  const indir = () => csvIndir(`agrovia_hayvanlar_${ad}`, ['Küpe', 'İsim', 'Cinsiyet', 'Doğum tarihi', 'Irk', 'Kategori', 'Durum', 'Süt durumu', 'Çıkış tarihi', 'Çıkış nedeni'],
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
  const indir = () => csvIndir(`agrovia_ureme_${ad}`, ['Küpe', 'İsim', 'Olay', 'Tarih', 'Sonuç', 'Boğa', 'Not'],
    veri.hayvanlar.flatMap((a) => (a.olaylar ?? []).filter((o) => o.tarih >= A.bas && o.tarih <= A.bit).map((o) => [a.kupe, a.isim, o.olay.replace('_', ' '), o.tarih, o.sonuc ?? '', o.boga ?? '', o.notlar ?? ''])));
  return (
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
  );
}

function SaglikRaporu({ A, ad }: { A: Aralik; ad: string }) {
  const { veri } = useVeri();
  const T = today();
  const r = useMemo(() => saglikRaporu(veri.hayvanlar, veri.asiTurleri, veri.asilar, A, T), [veri.hayvanlar, veri.asiTurleri, veri.asilar, A, T]);
  const kupe = (id: string) => veri.hayvanlar.find((a) => a.id === id);
  const indir = () => csvIndir(`agrovia_saglik_${ad}`, ['Tür', 'Küpe', 'İsim', 'Ad', 'Tarih', 'Doz', 'Lot', 'Uygulayan', 'Sonraki / bekleme', 'Not'], [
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
  const indir = () => csvIndir(`agrovia_cari_${ad}`, ['Tarih', 'Tür', 'Açıklama', 'Tutar (TL)'], [['', 'Devreden', '', r.devreden], ...r.hareketler.map((h) => [h.d, TUR_AD[h.tur], h.ac, h.tutar] as (string | number | Date)[]), ['', 'Dönem sonu bakiye', '', r.kapanis]]);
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
  const indir = () => csvIndir(`agrovia_yem_${ad}`, ['Yem', 'Grup', 'Alım (kg)', 'Tüketim (kg)', 'Fire (kg)', 'İade (kg)', 'Şu anki stok (kg)'], r.map((x) => [x.y.ad, x.y.grup, x.alim, x.tuketim, x.fire, x.iade, x.stok]));
  return (
    <Card title="Yem alım, tüketim ve stok" icon={Wheat} right={<Indir onClick={indir} />}>
      {r.length ? <div className="rp-tablo"><table className="sut-gecmis num"><thead><tr><th>Yem</th><th>Alım</th><th>Tüketim</th><th>Fire</th><th>Stok</th></tr></thead>
        <tbody>{r.map((x) => <tr key={x.y.id}><td>{x.y.ad}</td><td>{nf(x.alim)}</td><td>{nf(x.tuketim)}</td><td>{nf(x.fire)}</td><td><b>{nf(x.stok)}</b></td></tr>)}</tbody></table></div>
        : <p className="muted" style={{ margin: 0 }}>Yem kaydı yok.</p>}
      <small className="muted">Miktarlar kg'dır. Tüketim, rasyondan günlük düşülen ve elle girilen tüketimdir; yalnız uygulamada kayıtlı hareketler sayılır.</small>
    </Card>
  );
}
