/**
 * Besi ve tartım (Bölüm 16, 28; Sürüm 3.57): besideki hayvanlar, son ağırlık, günlük canlı ağırlık artışı (GCAA),
 * toplu tartım girişi, tahmini karkas değeri ve tahmini kâr. Yazılım besleme tavsiyesi vermez; yalnız kayıt ve hesap.
 */
import { kupeKisa } from '../domain/kupeOku';
import { useMemo, useState, type ReactNode } from 'react';
import { onayla } from '../components/Onay';
import { Link } from 'react-router-dom';
import { Check, ChevronRight, CircleAlert, Info, Pencil, Scale, Trash2, TrendingUp } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { TARTIM_EK } from '../data/yaz';
import { besideMi, besiOzet, oncekiTartim, suruOzet, tahminiDeger, tartimUyari, YONTEM_AD, type BesiOzet, type TartimYontem } from '../domain/besi';
import { karlilikHesapla } from '../domain/karlilik';
import { fiyatTarihte } from '../domain/fiyat';
import { kategori } from '../domain/hayvan';
import { fmtD, fmtDs, nf, tl, today, yasStr } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { MetinAlani, SayiAlani, TarihAlani, sayi, yaz as sayiYaz } from '../components/form';
import { Badge, Card, EmptyState, KV, Note, Segmented } from '../components/ui';
import { SayfaBanner } from '../components/Foto';
import type { Hayvan } from '../domain/types';

const etiket = (a: Hayvan) => kupeKisa(a.kupe) + (a.isim ? ` • ${a.isim}` : '');
const kgYaz = (n: number) => nf(n, Number.isInteger(n) ? 0 : 1) + ' kg';
const gcaaYaz = (n: number) => (n < 0 ? '−' : '') + nf(Math.abs(n), 2) + ' kg/gün';

/** Son artış rozeti: kilo kaybı uyarı, tartım eskiyse bilgi */
export function ArtisRozeti({ o }: { o: BesiOzet }) {
  const ar = o.sonArtis ?? o.tahminiArtis;
  return <>
    {ar && <Badge ton={ar.gcaa < 0 ? 'warn' : 'ok'} icon={TrendingUp}>{gcaaYaz(ar.gcaa)}{o.sonArtis ? '' : ' (tahmini)'}</Badge>}
    {o.gecenGun != null && o.gecenGun > 35 && <Badge ton="info">{o.gecenGun} gündür tartılmadı</Badge>}
  </>;
}

export function Besi() {
  const { veri } = useVeri();
  const T = today();
  const para = veri.isletme.rol !== 'personel';
  const yonetici = para;
  const [form, setForm] = useState<string[] | null>(null);
  const [randimanAc, setRandimanAc] = useState(false);
  const S = useMemo(() => suruOzet(veri.hayvanlar, veri.tartimlar, T), [veri.hayvanlar, veri.tartimlar]); // eslint-disable-line react-hooks/exhaustive-deps
  const fiyat = fiyatTarihte(veri.fiyatlar.dana, T);
  const R = veri.isletme.ayar.karkasRandiman;
  const kar = useMemo(() => (para ? karlilikHesapla(veri, new Date(1990, 0, 1), T) : null), [veri, para]); // eslint-disable-line react-hooks/exhaustive-deps
  const ekYok = veri.kaynak === 'supabase' && !veri.tartimEki;
  const toplamDeger = fiyat ? S.liste.reduce((t, x) => t + (x.o.son ? tahminiDeger(x.o.son.kg, R, fiyat) : 0), 0) : 0;
  const tartilmayan = S.liste.filter((x) => !x.o.son);
  if (!veri.isletme.ayar.besi) return (
    <>
      <div className="page-title"><h1>Besi</h1></div>
      <EmptyState icon={Scale} title="Besi takibi kapalı" text="Tartım ve günlük kilo artışı takibini kullanmak için Ayarlar › Gelişmiş ayarlar'dan &quot;Besi takibi&quot;ni açın. Kapalıyken girilmiş tartımlar silinmez."
        action={<Link className="btn primary" to="/ayarlar">Ayarlar'a git</Link>} />
    </>
  );

  return (
    <>
      <SayfaBanner foto="hayvanlar" baslik="Besi" alt="Tartım, günlük kilo artışı ve tahmini değer">
        <button className="btn primary sm" disabled={ekYok || !S.sayi} onClick={() => setForm(S.liste.map((x) => x.a.id))}><Scale aria-hidden />Tartım gir</button>
      </SayfaBanner>
      {ekYok && <Note ton="warn" icon={Info}>{TARTIM_EK}</Note>}

      <div className="kolonlar">
      <div className="kolon">
      <Card title="Besi özeti" icon={Scale}>
        <div className="besi-ozet">
          <div><span className="muted">Besideki hayvan</span><b className="num">{S.sayi}</b></div>
          <div><span className="muted">Ort. günlük artış</span><b className="num">{S.ortGcaa == null ? '—' : gcaaYaz(S.ortGcaa)}</b></div>
          <div><span className="muted">Toplam canlı ağırlık</span><b className="num">{S.toplamKg ? kgYaz(S.toplamKg) : '—'}</b></div>
          {para && <div><span className="muted">Tahmini değer</span><b className="num">{fiyat && toplamDeger ? tl(toplamDeger, 0) : '—'}</b></div>}
        </div>
        <small className="muted">Günlük artış (GCAA) yalnız iki kantar tartımı arasından hesaplanır; şerit metre ölçümü "tahmini" yazar.
          {S.tartilan < S.sayi ? ` ${S.sayi - S.tartilan} hayvan henüz tartılmadı.` : ''}</small>
        {para && <div className="besi-varsayim">
          <small className="muted">Tahmini değer = canlı ağırlık × karkas randımanı (<b>%{nf(R, Number.isInteger(R) ? 0 : 1)}</b>) × dana karkas fiyatı (<b>{fiyat ? tl(fiyat, 2) + '/kg' : 'girilmedi'}</b>). Tahmindir; gerçek satış fiyatı farklı olabilir.</small>
          <div className="row-between" style={{ gap: 8, flexWrap: 'wrap' }}>
            {yonetici && <button className="btn sm ghost" onClick={() => setRandimanAc(true)}><Pencil aria-hidden />Randımanı değiştir</button>}
            <Link className="btn sm ghost" to="/fiyat">Dana fiyatı<ChevronRight aria-hidden /></Link>
          </div>
        </div>}
      </Card>
      </div>

      <div className="kolon">
      <Card title="Besideki hayvanlar" icon={TrendingUp}>
        {!S.sayi ? <EmptyState icon={Scale} title="Besideki hayvan yok" text="Amacı &quot;Besi&quot; olan hayvanlar ile amacı girilmemiş 6 aydan büyük erkek danalar ve tosunlar burada listelenir. Hayvanın amacını hayvan sayfasında Düzenle'den seçebilirsiniz." />
          : <div className="besi-liste">{S.liste.map(({ a, o }) => {
            const deger = para && fiyat && o.son ? tahminiDeger(o.son.kg, R, fiyat) : undefined;
            const net = deger != null && kar ? deger + (kar.get(a.id)?.net ?? 0) : undefined;
            return (
              <Link key={a.id} to={'/hayvanlar/' + a.id} className="besi-satir">
                <span className="bs-ad"><b>{etiket(a)}</b><small className="muted">{kategori(a, T)} • {yasStr(a.dob)} • {a.irk}</small></span>
                <span className="bs-kg num">{o.son ? <><b>{kgYaz(o.son.kg)}</b><small className="muted">{o.son.yontem === 'serit' ? 'tahmini • ' : ''}{fmtDs(o.son.tarih)}</small></> : <small className="muted">Tartılmadı</small>}</span>
                <ChevronRight aria-hidden className="chev" />
                <span className="bs-alt"><ArtisRozeti o={o} />
                  {deger != null && <small className="num muted">Değer ~{tl(deger, 0)}{net != null ? ` • Kâr ~${net < 0 ? '−' : ''}${tl(Math.abs(net), 0)}` : ''}</small>}</span>
              </Link>
            );
          })}</div>}
        {para && S.sayi > 0 && <small className="muted">Kâr tahmini: tahmini değer − (alış fiyatı + yem, ilaç ve diğer masraflar; Maliyet ve kârlılık kartındaki yaşam boyu hesap). Genel giderler dağıtılmaz.</small>}
        {tartilmayan.length > 0 && S.liste.length > tartilmayan.length && <button className="btn block" style={{ marginTop: 10 }} disabled={ekYok} onClick={() => setForm(tartilmayan.map((x) => x.a.id))}><Scale aria-hidden />Tartılmayan {tartilmayan.length} hayvanı tart</button>}
      </Card>
      </div>
      </div>

      {form && <TartimFormu ids={form} kapat={() => setForm(null)} />}
      {randimanAc && <RandimanFormu kapat={() => setRandimanAc(false)} />}
    </>
  );
}

/** Bir veya birçok hayvanın tartımı. ids: formda listelenecek hayvanlar */
export function TartimFormu({ ids, kapat }: { ids: string[]; kapat: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const T = today();
  const H = ids.map((id) => veri.hayvanlar.find((a) => a.id === id)).filter((a): a is Hayvan => !!a);
  const [tarih, setTarih] = useState(T);
  const [yontem, setYontem] = useState<TartimYontem>('tarti');
  const [kg, setKg] = useState<Record<string, string>>({});
  const [not, setNot] = useState('');
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const girilen = H.filter((a) => (kg[a.id] ?? '').trim());

  const kaydet = async () => {
    if (!girilen.length) { setHata(H.length === 1 ? 'Ağırlığı girin.' : 'En az bir hayvanın ağırlığını girin.'); return; }
    setK(true);
    const e = await y.tartimKaydet({ tarih, yontem, notlar: not, olcumler: girilen.map((a) => ({ hayvanId: a.id, kg: sayi(kg[a.id]) })) });
    setK(false);
    if (e) { setHata(e); return; }
    toast(girilen.length === 1 ? `${girilen[0].isim || girilen[0].kupe}: tartım kaydedildi` : `${girilen.length} hayvanın tartımı kaydedildi`);
    kapat();
  };

  return (
    <BottomSheet open title={H.length === 1 ? `Tartım – ${etiket(H[0])}` : 'Tartım gir'} onClose={kapat}>
      <div className="form">
        <div className="grid2">
          <TarihAlani etiket="Tartım tarihi" deger={tarih} onChange={setTarih} />
          <div><span className="lbl">Ölçüm</span>
            <Segmented label="Ölçüm yöntemi" value={yontem} onChange={setYontem} options={[{ v: 'tarti', l: 'Kantar' }, { v: 'serit', l: 'Şerit metre' }]} /></div>
        </div>
        {yontem === 'serit' && <small className="muted">Şerit metre ölçümü tahmini ağırlıktır; günlük artış hesabına katılmaz, "tahmini" olarak gösterilir.</small>}
        <div className="tartim-liste">
          {H.map((a) => {
            const on = oncekiTartim(veri.tartimlar, a.id, tarih);
            const deger = kg[a.id] ?? '';
            const u = deger.trim() ? tartimUyari(sayi(deger), tarih, on) : null;
            return (
              <div key={a.id} className="tartim-satir">
                <SayiAlani etiket={H.length === 1 ? 'Canlı ağırlık' : etiket(a)} birim="kg" deger={deger} otomatikOdak={H.length === 1}
                  onChange={(v) => { setKg((s) => ({ ...s, [a.id]: v })); setHata(''); }} yerTutucu={on ? sayiYaz(on.kg) : '0'}
                  ipucu={on ? `Önceki: ${kgYaz(on.kg)} • ${fmtDs(on.tarih)}${on.yontem === 'serit' ? ' (tahmini)' : ''}` : 'İlk tartım (giriş ağırlığı)'} />
                {u && <small className="uyari-yazi"><CircleAlert aria-hidden />{u}</small>}
              </div>
            );
          })}
        </div>
        <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onChange={setNot} yerTutucu="Ör. sabah aç karnına" />
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : H.length === 1 ? 'Kaydet' : `Kaydet (${girilen.length} hayvan)`}</button>
        {H.length > 1 && <small className="muted">Boş bıraktığınız hayvanlar kaydedilmez. Aynı gün ikinci tartım öncekinin yerine geçer.</small>}
      </div>
    </BottomSheet>
  );
}

function RandimanFormu({ kapat }: { kapat: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const [v, setV] = useState(sayiYaz(veri.isletme.ayar.karkasRandiman));
  const [hata, setHata] = useState('');
  return (
    <BottomSheet open title="Karkas randımanı" onClose={kapat}>
      <div className="form">
        <SayiAlani etiket="Karkas randımanı" birim="%" deger={v} onChange={setV} hata={hata} otomatikOdak
          ipucu="Canlı ağırlığın ne kadarının karkas olduğu. Besi tosunlarında genelde %55–62; ırka ve besi süresine göre değişir." />
        <button className="btn primary block" onClick={async () => { const e = await y.karkasRandimanKaydet(sayi(v)); if (e) { setHata(e); return; } toast('Karkas randımanı kaydedildi'); kapat(); }}><Check aria-hidden />Kaydet</button>
      </div>
    </BottomSheet>
  );
}

/** Hayvan sayfasındaki "Tartım ve kilo artışı" kartı */
export function TartimKarti({ a, ekle }: { a: Hayvan; ekle?: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const T = today();
  const o = useMemo(() => besiOzet(veri.tartimlar, a.id, T), [veri.tartimlar, a.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const yonetici = veri.isletme.rol !== 'personel';
  const fiyat = fiyatTarihte(veri.fiyatlar.dana, T);
  const R = veri.isletme.ayar.karkasRandiman;
  if (!o.son && !besideMi(a, T)) return null;
  const L = [...o.tartimlar].reverse();
  const sil = async (id: string) => { if (!(await onayla('Bu tartım silinsin mi?'))) return; const e = await y.tartimSil(id); toast(e ?? 'Tartım silindi'); };
  return (
    <Card title="Tartım ve kilo artışı" icon={Scale} right={ekle && a.yasam === 'Aktif' ? <button className="btn sm" onClick={ekle}><Scale aria-hidden />Tartım ekle</button> : undefined}>
      {!o.son ? <p className="muted" style={{ margin: 0 }}>Henüz tartım yok. İlk tartım giriş ağırlığı olarak kaydedilir.</p> : <>
        <KV rows={[
          ['Güncel ağırlık', <>{kgYaz(o.son.kg)} <span className="muted">({fmtD(o.son.tarih)}{o.son.yontem === 'serit' ? ', şerit metre – tahmini' : ''})</span></>],
          ['Giriş ağırlığı', <>{kgYaz(o.ilk!.kg)} <span className="muted">({fmtD(o.ilk!.tarih)})</span></>],
          ...(o.sonArtis ? [['Son günlük artış', <>{gcaaYaz(o.sonArtis.gcaa)} <span className="muted">({o.sonArtis.gun} günde {o.sonArtis.kg >= 0 ? '+' : ''}{nf(o.sonArtis.kg, 1)} kg)</span></>] as [string, ReactNode]] : []),
          ...(o.genelArtis && o.genelArtis !== o.sonArtis ? [['Ortalama günlük artış', <>{gcaaYaz(o.genelArtis.gcaa)} <span className="muted">({fmtDs(o.genelArtis.bas.tarih)} – {fmtDs(o.genelArtis.son.tarih)})</span></>] as [string, ReactNode]] : []),
          ...(o.tahminiArtis ? [['Günlük artış', <>{gcaaYaz(o.tahminiArtis.gcaa)} <span className="muted">(tahmini: şerit metre ölçümü katıldı)</span></>] as [string, ReactNode]] : []),
          ...(!o.sonArtis && !o.tahminiArtis ? [['Günlük artış', <span className="muted">İkinci tartımdan sonra hesaplanır</span>] as [string, ReactNode]] : []),
          ...(yonetici && fiyat ? [['Tahmini karkas değeri', <>~{tl(tahminiDeger(o.son.kg, R, fiyat), 0)} <span className="muted">(%{nf(R, 1)} randıman × {tl(fiyat, 2)}/kg)</span></>] as [string, ReactNode]] : []),
        ]} />
        {o.tartimlar.length >= 2 && <div style={{ marginTop: 12 }}>
          <AgirlikGrafigi o={o} />
        </div>}
        <div className="glist" style={{ marginTop: 10 }}>{L.slice(0, 12).map((t) => (
          <div key={t.id} className="grow statik"><span className="g1"><b className="num">{kgYaz(t.kg)}</b><small className="num">{fmtD(t.tarih)}</small></span>
            <span className="g2"><small>{YONTEM_AD[t.yontem]}{t.notlar ? ' • ' + t.notlar : ''}</small></span>
            {yonetici && <button className="icon-btn" aria-label={`${fmtDs(t.tarih)} tartımını sil`} onClick={() => sil(t.id)}><Trash2 aria-hidden /></button>}</div>
        ))}</div>
      </>}
    </Card>
  );
}

function AgirlikGrafigi({ o }: { o: BesiOzet }) {
  const L = o.tartimlar;
  const w = 320, h = 140, p = 28;
  const t0 = L[0].tarih.getTime(), t1 = L[L.length - 1].tarih.getTime();
  const mn = Math.min(...L.map((t) => t.kg)), mx = Math.max(...L.map((t) => t.kg));
  const x = (d: Date) => p + ((d.getTime() - t0) / Math.max(1, t1 - t0)) * (w - p * 1.5);
  const yy = (kg: number) => h - 20 - ((kg - mn) / Math.max(1, mx - mn)) * (h - 40);
  const yol = L.map((t, i) => `${i ? 'L' : 'M'}${x(t.tarih).toFixed(1)},${yy(t.kg).toFixed(1)}`).join(' ');
  return (
    <figure className="agirlik-grafik" style={{ margin: 0 }}>
      <svg viewBox={`0 0 ${w} ${h}`} role="img" aria-label={`Ağırlık grafiği: ${kgYaz(L[0].kg)}'dan ${kgYaz(L[L.length - 1].kg)}'a`}>
        <path d={yol} fill="none" stroke="var(--s-total)" strokeWidth={2.5} strokeLinejoin="round" />
        {L.map((t) => <circle key={t.id} cx={x(t.tarih)} cy={yy(t.kg)} r={4} fill={t.yontem === 'serit' ? 'var(--surface)' : 'var(--s-total)'} stroke="var(--s-total)" strokeWidth={2}><title>{fmtDs(t.tarih)}: {kgYaz(t.kg)}{t.yontem === 'serit' ? ' (tahmini)' : ''}</title></circle>)}
        <text x={x(L[0].tarih)} y={h - 4} fontSize={11} fill="currentColor" opacity={0.7}>{fmtDs(L[0].tarih)}</text>
        <text x={x(L[L.length - 1].tarih)} y={h - 4} fontSize={11} fill="currentColor" opacity={0.7} textAnchor="end">{fmtDs(L[L.length - 1].tarih)}</text>
        <text x={x(L[L.length - 1].tarih)} y={Math.max(12, yy(L[L.length - 1].kg) - 8)} fontSize={12} fontWeight={700} fill="currentColor" textAnchor="end">{kgYaz(L[L.length - 1].kg)}</text>
      </svg>
      <figcaption className="muted" style={{ fontSize: 13 }}>Dolu nokta kantar, boş nokta şerit metre (tahmini).</figcaption>
    </figure>
  );
}
