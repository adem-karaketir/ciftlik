import { useMemo, useState } from 'react';
import { onayla } from '../components/Onay';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Baby, ChevronRight, ClipboardList, Heart, History, LogOut, Milk, Network, Pencil, Plus, RotateCcw, Scale, Search, Share2, SearchX, Syringe, Trash2 } from 'lucide-react';
import { InekIkon } from '../components/InekIkon';
import { useState as useS } from 'react';
import { useApp } from '../state/AppContext';
import { FotoDugmesi, HayvanFormu, HayvanSilAlani, OLAY_AD } from './HayvanFormlar';
import { CikisFormu, TedaviFormu, UremeFormu } from './HayvanIslemFormlari';
import { useEffect as useE } from 'react';
import type { UremeOlayTuru } from '../domain/types';
import { useVeri } from '../data/VeriContext';
import { aramaEslesir, beklemeAktif, etBeklemeAktif, kategori, uremeBilgi } from '../domain/hayvan';
import { anneBul, babaBul, yavrular as soyYavrular, type SoyDugum } from '../domain/soy';
import { hayvanSutGecmisi, laktasyonOzeti } from '../domain/inekSut';
import { XYChart } from '../components/charts/XYChart';
import type { Veri } from '../data/kaynak';
import { addDays, fmtD, fmtDs, nf, today, yasStr } from '../lib/format';
import { inekOrtalama } from '../domain/hayvanAnaliz';
import { HayvanRozetleri } from '../components/HayvanRozetleri';
import { BottomSheet } from '../components/BottomSheet';
import { Card, EmptyState, KV, Segmented } from '../components/ui';
import { HayvanAnaliz } from '../components/HayvanAnaliz';
import { SutDususNotu } from '../components/SutDususNotu';
import { SayfaBanner } from '../components/Foto';
import { BuyutulebilirFoto } from '../components/TamEkranFoto';
import { HayvanAsilari } from './Saglik';
import { DogumFormu } from './DogumFormu';
import { GebelikCubuguAyrintili } from '../components/GebelikCubugu';
import { KarlilikKarti } from '../components/KarlilikKarti';
import { HayvanRasyonKarti } from '../components/HayvanRasyon';
import { TartimFormu, TartimKarti } from './Besi';
import type { Hayvan } from '../domain/types';
import { olayDetay } from '../domain/hayatCizgisi';
import { Acilir, HayvanHayati, KupeliBaslik } from '../components/HayvanHayati';
import { kupeKisa, hayvanAdi } from '../domain/kupeOku';
import { AsiDurumu } from '../components/AsiGetir';
import { EksikTamamla } from '../components/EksikTamamla';
import { VetGonder } from '../components/VetGonder';
import { eksikHayvanlar } from '../domain/tamamla';

const CIPLER = ['Tümü', 'Sağmal', 'Gebe', 'Boş', 'Tohumlandı', 'Dinlenmede', 'Sorunlu', 'Buzağı', 'İnek', 'Düve', 'Tosun', 'Dana'];

function filtre(L: Hayvan[], f: string) {
  switch (f) {
    case 'Sağmal': return L.filter((a) => a.lakt === 'Sağmal');
    case 'Gebe': case 'Boş': case 'Tohumlandı': case 'Dinlenmede': case 'Genç': return L.filter((a) => uremeBilgi(a)?.durum === f);
    case 'Sorunlu': return L.filter((a) => { const u = uremeBilgi(a); return u?.durum === 'Boş' && u.sorunlu; });
    case 'Buzağı': case 'İnek': case 'Düve': case 'Tosun': case 'Dana': return L.filter((a) => kategori(a) === f);
    default: return L;
  }
}

export function Hayvanlar() {
  const [sp, setSp] = useSearchParams();
  const f = sp.get('f') ?? 'Tümü';
  const [q, setQ] = useState('');
  const [arsiv, setArsiv] = useState<'aktif' | 'arsiv' | 'analiz'>(() => (sp.get('sekme') === 'analiz' ? 'analiz' : 'aktif'));
  const { veri } = useVeri();
  const tum = veri.hayvanlar;
  const nav = useNavigate();
  /** sıralama (Sürüm 3.77): küpe, isim, yaş (yaşlıdan gence) veya son 7 gün süt ortalaması (çoktan aza) */
  const [sira, setSira] = useState<'kupe' | 'isim' | 'yas' | 'sut'>(() => { try { return (sessionStorage.getItem('agrovia_hayvan_sira') as 'kupe') || 'kupe'; } catch { return 'kupe'; } });
  const siraYaz = (v: typeof sira) => { setSira(v); try { sessionStorage.setItem('agrovia_hayvan_sira', v); } catch { /* yok say */ } };
  const sutOrt = useMemo(() => inekOrtalama(veri.inekSut, today(), 7), [veri.inekSut]);
  const [ekle, setEkle] = useS<false | 'tek' | 'toplu'>(false);
  // Sürüm 5.23: toplu kayıttan sonra yazılmamış doğum ve gebelik bilgileri
  const [tamamla, setTamamla] = useS(false);
  const eksikSay = useMemo(() => eksikHayvanlar(tum).length, [tum]);
  // Hızlı menüdeki "Hayvan ekle" formu doğrudan açar
  useE(() => { const e = sp.get('ekle'); if (e === '1' || e === 'toplu') { setEkle(e === '1' ? 'tek' : 'toplu'); setSp({}, { replace: true }); } }, [sp, setSp]);
  const L = useMemo(() => {
    return filtre(tum.filter((a) => (arsiv === 'aktif') === (a.yasam === 'Aktif')), f)
      .filter((a) => aramaEslesir(q, a.kupe, kupeKisa(a.kupe), a.isim))
      .sort((a, b) => sira === 'isim' ? (a.isim || '\uffff').localeCompare(b.isim || '\uffff', 'tr') || a.kupe.localeCompare(b.kupe, 'tr')
        : sira === 'yas' ? a.dob.getTime() - b.dob.getTime()
        : sira === 'sut' ? (sutOrt.get(b.id) ?? -1) - (sutOrt.get(a.id) ?? -1) || a.kupe.localeCompare(b.kupe, 'tr')
        : a.kupe.localeCompare(b.kupe, 'tr'));
  }, [tum, f, q, arsiv, sira, sutOrt]);
  const aktifSay = tum.filter((a) => a.yasam === 'Aktif').length;
  return (
    <>
      <SayfaBanner foto="hayvanlar" baslik="Hayvanlar" alt="Sürünüzün kayıtları, üreme ve sağlık durumu"><button className="btn primary sm" onClick={() => setEkle('tek')}><InekIkon arti />Hayvan ekle</button></SayfaBanner>
      {ekle && <HayvanFormu ilkMod={ekle} kapat={() => setEkle(false)} tamam={(id) => nav('/hayvanlar/' + id)} />}
      {tamamla && <EksikTamamla kapat={() => setTamamla(false)} />}
      <AsiDurumu />
      {eksikSay > 0 && <div className="eksik-serit"><Heart aria-hidden /><span>{eksikSay} hayvanın doğum ve gebelik bilgisi eksik</span><button className="btn sm" onClick={() => setTamamla(true)}>Tamamla</button></div>}
      <Segmented big label="Aktif veya arşiv" value={arsiv} onChange={setArsiv} options={[{ v: 'aktif', l: `Aktif (${aktifSay})` }, { v: 'arsiv', l: `Arşiv (${tum.length - aktifSay})` }, { v: 'analiz', l: 'Analiz' }]} />
      {arsiv === 'analiz' ? <HayvanAnaliz filtrele={(x) => { setArsiv('aktif'); setQ(''); setSp({ f: x }); window.scrollTo({ top: 0 }); }} /> : <>
      <label className="search" htmlFor="hq"><Search aria-hidden /><input id="hq" type="search" placeholder="Küpe no veya isim ile ara" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" /></label>
      <div className="chips" role="group" aria-label="Hızlı filtre">
        {CIPLER.map((c) => <button key={c} className="chip" aria-pressed={f === c} onClick={() => setSp(c === 'Tümü' ? {} : { f: c })}>{c}</button>)}
      </div>
      <div className="row-between hy-sira"><span className="muted num">{L.length} hayvan</span>
        <label className="hy-sira-sec"><span className="muted">Sırala</span><select className="inp" aria-label="Sırala" value={sira} onChange={(e) => siraYaz(e.target.value as typeof sira)}>
          <option value="kupe">Küpe no</option><option value="isim">İsim</option><option value="yas">Yaş (büyükten)</option>{sutOrt.size > 0 && <option value="sut">Süt (7 gün ort.)</option>}</select></label></div>
      <div className="alist">
        {L.length ? L.map((a) => (
          <Link key={a.id} to={'/hayvanlar/' + a.id} className="arow" style={{ textDecoration: 'none', color: 'inherit' }}>
            <img src={a.foto} alt={a.isim + ' fotoğrafı'} loading="lazy" />
            <div style={{ minWidth: 0 }}>
              <div className="t1"><span className="kupe num">{kupeKisa(a.kupe)}</span><span className="name">{a.isim}</span></div>
              <div className="t2">{kategori(a)} • {a.cins === 'D' ? 'Dişi' : 'Erkek'} • {yasStr(a.dob)} • {a.irk}{sira === 'sut' && sutOrt.has(a.id) ? <> • <b className="num">{nf(sutOrt.get(a.id)!, 1)} L/gün</b></> : null}</div>
              <HayvanRozetleri a={a} />
            </div>
            <span className="chev"><ChevronRight aria-hidden /></span>
          </Link>
        )) : !tum.length ? <EmptyState icon={ClipboardList} title="Henüz hayvan eklemediniz" text="e-Devlet'teki hayvan listenizi bir kerede getirebilir ya da tek tek ekleyebilirsiniz."
          action={<div className="bos-iki"><button className="btn primary" onClick={() => setEkle('toplu')}>e-Devlet listesinden ekle</button><button className="btn" onClick={() => setEkle('tek')}>Tek hayvan ekle</button></div>} /> : <EmptyState icon={SearchX} title="Bu filtreye uyan hayvan yok" action={<button className="btn" onClick={() => { setQ(''); setSp({}); }}>Filtreyi temizle</button>} />}
      </div>
      </>}
    </>
  );
}

type Acik = null | 'kayit' | 'vet' | 'tartim' | 'duzenle' | 'sil' | 'ureme' | 'dogum' | 'tedavi' | 'cikis' | 'geri' | { buzagiDob: Date } | { olay: UremeOlayTuru };

export function HayvanDetay() {
  const { id } = useParams();
  const nav = useNavigate();
  const { toast, skin } = useApp();
  /** Kehribar (Sürüm 5.20): küpe fotoğrafın üstünde, işlemler "Kayıt ekle"de, geçmiş tek listede */
  const kehribar = skin === 'kehribar';
  const { veri, yaz: y } = useVeri();
  const [acik, setAcik] = useS<Acik>(null);
  const [fotoIs, setFotoIs] = useS(false);
  const [sp, setSp] = useSearchParams();
  // Hızlı menüden "Tohumlama" / "Doğum" ile gelindiyse üreme formu o olayla açılır
  useE(() => { const o = sp.get('islem') as UremeOlayTuru | null; if (o === 'dogum') { setAcik('dogum'); setSp({}, { replace: true }); } else if ((o as string) === 'tedavi') { setAcik('tedavi'); setSp({}, { replace: true }); } else if (o && (['tohumlama', 'kizginlik', 'gebelik_kontrol', 'kuruya_cikarma', 'yavru_atma', 'sutten_kesme', 'veteriner_muayene'] as string[]).includes(o)) { setAcik({ olay: o }); setSp({}, { replace: true }); } }, [sp, setSp]);
  const bul = (x?: string) => veri.hayvanlar.find((h) => h.id === x);
  const a = bul(id);
  if (!a) return <EmptyState icon={SearchX} title="Hayvan bulunamadı" action={<button className="btn" onClick={() => nav('/hayvanlar')}>Listeye dön</button>} />;
  const anne = anneBul(a, veri.hayvanlar), baba = babaBul(a, veri.hayvanlar);
  const ebeveyn = (d: SoyDugum) => d.tur === 'hayvan' ? <Link to={'/hayvanlar/' + d.a.id}>{d.a.isim ? d.a.isim + ' • ' : ''}{kupeKisa(d.a.kupe)}</Link>
    : d.tur === 'dis' ? <>{d.ad} <span className="muted">({d.kaynak === 'tohumlama' ? 'tohumlama kaydından' : 'işletme dışı'})</span></> : 'Bilinmiyor';
  const yavrular = soyYavrular(a.id, veri.hayvanlar);
  const u = uremeBilgi(a);
  const aktif = a.yasam === 'Aktif';
  // Örnek hayvanların çizimi yerine Kehribar'da gerçek fotoğrafın nasıl duracağı görünsün
  const foto = kehribar && a.isDemo && a.id === '1' && !a.fotoYolu ? '/foto/hub-farm.webp' : a.foto;
  const k = kategori(a);
  const uremeVar = a.cins === 'D' && (k === 'İnek' || k === 'Düve') || k === 'Buzağı' || k === 'Dana';
  const olaylar = [...(a.olaylar ?? [])].sort((x, z) => z.tarih.getTime() - x.tarih.getTime());
  const islemler = (
    <div className="islemler">
      {a.cins === 'D' && (k === 'İnek' || k === 'Düve') && (a.ureme?.d === 'gebe' || a.ureme?.d === 'tohum') && <button className="btn" onClick={() => setAcik('dogum')}><Baby aria-hidden />Doğum</button>}
      {uremeVar && <button className="btn" onClick={() => setAcik('ureme')}><Heart aria-hidden />{a.cins === 'D' && (k === 'İnek' || k === 'Düve') ? 'Üreme kaydı' : 'Sütten kesme'}</button>}
      <button className="btn" onClick={() => setAcik('tedavi')}><Syringe aria-hidden />Tedavi / ilaç</button>
      {veri.isletme.ayar.besi && <button className="btn" onClick={() => setAcik('tartim')}><Scale aria-hidden />Tartım</button>}
      <button className="btn" onClick={() => setAcik('duzenle')}><Pencil aria-hidden />Düzenle</button>
      <button className="btn" onClick={() => setAcik('vet')}><Share2 aria-hidden />Veterinere gönder</button>
      {/* Sürüm 4.50 (H18): sınırlı personel yalnız işletme sahibi izin verdiyse sürüden çıkarır */}
      {(veri.isletme.rol !== 'personel' || veri.isletme.ayar.personelCikis) && <button className="btn" onClick={() => setAcik('cikis')}><LogOut aria-hidden />Sürüden çıkar</button>}
    </div>
  );
  const geri = <button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button>;
  const duzelt = !aktif && <button className="icon-btn" aria-label="Düzenle" onClick={() => setAcik('duzenle')}><Pencil aria-hidden /></button>;
  return (
    <>
      {!kehribar && <div className="page-title">{geri}<h1 style={{ flex: 1 }}>{a.kupe + (a.isim ? ' • ' + a.isim : '')}</h1>{duzelt}</div>}
      <div className="hd-ust">
      <div className={'hero-photo hd-foto' + (a.fotoYolu ? ' gercek' : '')}><BuyutulebilirFoto sigdir={!kehribar} src={foto} alt={(hayvanAdi(a)) + ' fotoğrafı'} />
        {kehribar && <div className="kh-foto-ust">{geri}{duzelt}</div>}
        <div className="foto-dugmeler">
          <FotoDugmesi yalnizSimge sinif="btn sm foto-btn foto-simge" etiket={fotoIs ? 'Yükleniyor…' : a.fotoYolu ? 'Fotoğrafı değiştir' : 'Fotoğraf ekle'}
            sec={async (f) => { setFotoIs(true); const e = await y.fotoYukle(a.id, f); setFotoIs(false); toast(e ?? 'Fotoğraf kaydedildi'); }} />
          {a.fotoYolu && !fotoIs && <button className="btn sm foto-btn foto-simge" aria-label="Fotoğrafı kaldır" title="Fotoğrafı kaldır"
            onClick={async () => { if (!(await onayla('Fotoğraf kaldırılsın mı?', 'Evet, kaldır'))) return; const e = await y.fotoKaldir(a.id); toast(e ?? 'Fotoğraf kaldırıldı'); }}><Trash2 aria-hidden /></button>}
        </div>
      </div>
      <div className="hd-sag">
      <div className="hero-info">{kehribar ? <KupeliBaslik a={a} kategori={k} />
        : <><div className="row-between"><span className="k num">{a.kupe}</span><span className="badge b-neutral">{k} • {yasStr(a.dob)}</span></div><HayvanRozetleri a={a} hepsi /></>}
        {!kehribar && !a.cikis && a.ureme?.d === 'gebe' && <div className="hd-gebe" data-test="gebelik-cubugu"><GebelikCubuguAyrintili tohum={a.ureme.t} baba={a.ureme.baba} kuru={a.lakt === 'Kuru'} /></div>}</div>

      {aktif ? (
        kehribar ? <button className="btn primary block" onClick={() => setAcik('kayit')}><Plus aria-hidden />Kayıt ekle</button> : islemler
      ) : (
        <Card title="Arşivde" icon={LogOut}>
          <KV rows={[['Durum', a.yasam], ...(a.cikis ? [['Tarih', fmtD(a.cikis.tarih)] as [string, string]] : []), ...(a.cikis?.neden ? [['Neden', a.cikis.neden] as [string, string]] : []), ...(a.cikis?.not ? [['Not', a.cikis.not] as [string, string]] : [])]} />
          <button className="btn" style={{ marginTop: 12 }} onClick={() => setAcik('geri')}><RotateCcw aria-hidden />Arşivden geri al</button>
          {veri.isletme.rol !== 'personel' && <div className="hayvan-sil-bag"><span className="muted">Yanlışlıkla mı girildi?</span>
            <button type="button" className="linkbtn tehlike" onClick={() => setAcik('sil')}><Trash2 aria-hidden />Kalıcı olarak sil</button></div>}
        </Card>
      )}
      </div>
      </div>

      <div className="kolonlar">
      <div className="kolon">
      {kehribar && <HayvanHayati a={a} asilar={veri.asilar} />}
      {kehribar && !a.cikis && a.ureme?.d === 'gebe' && <Acilir ac ad="Gebelik takvimi"><div className="hd-gebe" data-test="gebelik-cubugu"><GebelikCubuguAyrintili tohum={a.ureme.t} baba={a.ureme.baba} kuru={a.lakt === 'Kuru'} /></div></Acilir>}
      <Acilir ac={kehribar} ad="Kimlik bilgileri"><Card title="Genel bilgiler">
        <KV rows={[
          ['Küpe no', <>{a.kupe}{a.kupeGecici ? <span className="muted"> (geçici)</span> : null}</>], ['İsim', a.isim || '—'], ['Kategori', <>{k} <span className="muted">(otomatik)</span></>],
          ['Cinsiyet', a.cins === 'D' ? 'Dişi' : 'Erkek'], ['Doğum tarihi', <>{fmtD(a.dob)}{a.dogumTahmini ? <span className="muted"> (tahmini)</span> : null}</>], ['Irk', a.irk],
          ['Anne', ebeveyn(anne)], ['Baba', ebeveyn(baba)],
          ...(a.giris ? [['Giriş', a.giris] as [string, string]] : []), ...(a.amac ? [['Amaç', a.amac] as [string, string]] : []),
          ...(a.lakt ? [['Süt durumu', a.lakt] as [string, string]] : []),
          ['Yaşam durumu', a.yasam], ...(u?.durum === 'Gebe' ? [['Tahmini doğum', fmtD(u.dogum)] as [string, string], ['Kuruya çıkarma', fmtD(u.kuru)] as [string, string]] : []),
          ...(a.notlar ? [['Not', a.notlar] as [string, string]] : []),
        ]} />
        <Link className="btn" style={{ marginTop: 12 }} to={'/soy?id=' + a.id}><Network aria-hidden />Soy ağacında göster</Link>
      </Card></Acilir>

      {yavrular.length > 0 && <Acilir ac={kehribar} ad="Yavruları" sag={yavrular.length}><Card title="Yavruları">
        <div className="glist">{yavrular.map((h) => <Link key={h.id} className="grow" to={'/hayvanlar/' + h.id}><span className="g1"><b>{kupeKisa(h.kupe)}</b><small>{h.isim}</small></span><span className="g2"><small>{kategori(h)} • {yasStr(h.dob)}</small></span><ChevronRight aria-hidden className="chev" /></Link>)}</div>
      </Card></Acilir>}

      {!kehribar && (uremeVar || olaylar.length > 0) && <Card title="Üreme geçmişi" icon={History}>
        {olaylar.length ? <div className="glist">{olaylar.map((o, i) => (
          <div key={o.id ?? i} className="grow statik"><span className="g1"><b>{OLAY_AD[o.olay]}</b><small className="num">{fmtD(o.tarih)}</small></span><span className="g2"><small>{olayDetay(o)}</small></span></div>
        ))}</div> : <p className="muted">{a.isDemo && a.ureme ? 'Örnek hayvan: üreme durumu özet olarak tutuluyor.' : 'Henüz üreme kaydı yok.'}</p>}
      </Card>}

      </div>
      <div className="kolon">
      {a.cins === 'D' && k === 'İnek' && <Acilir ac={kehribar} ad="Sütü"><HayvanSut a={a} veri={veri} /></Acilir>}

      {!kehribar && <Card title="Tedaviler" icon={Syringe}>
        {a.tedaviler?.length ? <div className="glist">{a.tedaviler.map((t) => (
          <div key={t.id} className="grow statik"><span className="g1"><b>{t.ilac}</b><small className="num">{fmtDs(t.baslangic)}{t.bitis && t.bitis > t.baslangic ? ' – ' + fmtDs(t.bitis) : ''}</small></span>
            <span className="g2"><small>{t.sutBitis ? `Süt: ${fmtDs(addDays(t.sutBitis, 1))}'den itibaren` : ''}{t.etBitis ? ` • Et: ${fmtDs(addDays(t.etBitis, 1))}` : ''}{t.notlar ? ' • ' + t.notlar : ''}</small></span></div>
        ))}</div> : <p className="muted">{a.bekleme ? `${a.bekleme.ilac}${beklemeAktif(a) ? ` • süt bekleme ${fmtD(a.bekleme.sut)} tarihine kadar` : ''}${etBeklemeAktif(a) ? ` • et bekleme ${fmtD(a.bekleme.et!)} tarihine kadar` : ''}` : 'Tedavi kaydı yok.'}</p>}
      </Card>}

      {a.yasam === 'Aktif' && <Acilir ac={kehribar} ad="Aşıları"><HayvanAsilari a={a} /></Acilir>}

      {veri.isletme.ayar.besi && <Acilir ac={kehribar} ad="Tartımları"><TartimKarti a={a} ekle={() => setAcik('tartim')} /></Acilir>}

      <Acilir ac={kehribar} ad="Rasyonu"><HayvanRasyonKarti a={a} /></Acilir>

      <Acilir ac={kehribar} ad="Maliyet ve kârlılık"><KarlilikKarti a={a} /></Acilir>

      </div>
      </div>

      {acik === 'sil' && <BottomSheet open title={`${hayvanAdi(a)} • Kalıcı olarak sil`} onClose={() => setAcik(null)}>
        <HayvanSilAlani a={a} vazgec={() => setAcik(null)} silindi={() => { setAcik(null); nav('/hayvanlar', { replace: true }); }} /></BottomSheet>}

      {acik === 'kayit' && <BottomSheet open title={`${hayvanAdi(a)} için kayıt`} onClose={() => setAcik(null)}>{islemler}</BottomSheet>}
      {acik === 'vet' && <VetGonder a={a} kapat={() => setAcik(null)} />}
      {acik === 'duzenle' && <HayvanFormu a={a} kapat={() => setAcik(null)} />}
      {(acik === 'ureme' || (acik && typeof acik === 'object' && 'olay' in acik)) && <UremeFormu a={a} olay0={acik && typeof acik === 'object' && 'olay' in acik ? acik.olay : undefined}
        kapat={() => setAcik(null)} buzagiEkle={(dob) => setAcik({ buzagiDob: dob })} dogumAc={() => setAcik('dogum')} />}
      {acik === 'dogum' && <DogumFormu a={a} kapat={() => setAcik(null)} />}
      {acik === 'tedavi' && <TedaviFormu a={a} kapat={() => setAcik(null)} />}
      {acik === 'tartim' && <TartimFormu ids={[a.id]} kapat={() => setAcik(null)} />}
      {acik === 'cikis' && <CikisFormu a={a} kapat={() => setAcik(null)} silAc={() => setAcik('sil')} />}
      {acik && typeof acik === 'object' && 'buzagiDob' in acik && <HayvanFormu on={{ anne: a.id, dob: acik.buzagiDob, irk: a.irk, giris: 'İşletmede doğdu', kupeGecici: true, kupe: 'GEÇİCİ-' + a.kupe.slice(-4).trim() + '-' + (yavrular.length + 1) }}
        kapat={() => setAcik(null)} tamam={(yid) => nav('/hayvanlar/' + yid)} />}
      {acik === 'geri' && <GeriAl onay={async () => { const e = await y.hayvanGeriAl(a.id); if (e) return e; toast(`${hayvanAdi(a)} tekrar aktif`); setAcik(null); return null; }} kapat={() => setAcik(null)} />}
    </>
  );
}

/** Hayvan kartında süt (Bölüm 25.2–25.3): hayvan bazlı ölçümler veya "ölçüm kapalı" açıklaması */
function HayvanSut({ a, veri }: { a: Hayvan; veri: Veri }) {
  const g = useMemo(() => hayvanSutGecmisi(veri.inekSut, a.id), [veri.inekSut, a.id]);
  const lak = useMemo(() => laktasyonOzeti(veri.inekSut, a.id, a.sonDogum), [veri.inekSut, a.id, a.sonDogum]);
  const egri = lak.haftalar.some((v) => v != null);
  // Ölçüme başlanmadan önceki haftalar grafikte gösterilmez (hafta numaraları doğumdan sayılmaya devam eder)
  const ilkH = Math.max(0, lak.haftalar.findIndex((v) => v != null)), hft = lak.haftalar.slice(ilkH);
  const acik = veri.isletme.ayar.sutTakip === 'hayvan';
  const L = (n: number | null) => (n == null ? '—' : nf(n, Number.isInteger(n) ? 0 : 1));
  if (!acik && !g.satirlar.length) return (
    <Card title="Süt" icon={Milk}><p className="muted" style={{ margin: 0 }}>Hayvan bazlı ölçüm kapalı; süt tank bazlı (toplu) tutuluyor. Her ineğin sütünü ayrı görmek için <Link to="/ayarlar?bolum=gelismis">Ayarlar &gt; Gelişmiş ayarlar</Link>'dan süt takip yöntemini "Hayvan bazlı" yapın.</p></Card>
  );
  return (
    <Card title="Süt" icon={Milk}>
      {!g.satirlar.length ? <p className="muted" style={{ margin: 0 }}>Bu ineğin henüz süt ölçümü yok. Süt ekranından "Süt ekle" ile sağım girildiğinde burada görünür.</p> : <>
        <SutDususNotu hayvanId={a.id} />
        <KV rows={[
          ['Günlük ortalama', g.ort == null ? '—' : `${L(g.ort)} L`],
          ['En yüksek gün', g.enY ? `${L(g.enY.toplam)} L • ${fmtDs(new Date(g.enY.tarih + 'T00:00'))}` : '—'],
          ['En düşük gün', g.enD ? `${L(g.enD.toplam)} L • ${fmtDs(new Date(g.enD.tarih + 'T00:00'))}` : '—'],
          ['Tam ölçülen gün', `${g.tamGun} (son 120 gün)`],
          ...(a.sonDogum ? [['Bu laktasyon', `${lak.gun}. gün • ölçülen ${L(lak.toplam)} L (${lak.olculenGun} gün)`] as [string, string]] : []),
          ['Son 7 gün / bu ay', `${L(lak.son7)} L / ${L(lak.buAy)} L`],
        ]} />
        {egri && <div style={{ marginTop: 12 }}>
          <span className="lbl">Laktasyon eğrisi <small className="muted">(haftalık günlük ortalama{lak.tepe ? ` • tepe ${lak.tepe.hafta}. hafta ${L(lak.tepe.ort)} L` : ''})</small></span>
          <XYChart etiket="Laktasyon eğrisi: doğumdan bu yana haftalık günlük ortalama süt" xEtiketleri={hft.map((_, i) => `${i + ilkH + 1}. hf`)} yBicim={(v) => nf(v) + ' L'} yukseklik={180}
            seriler={[{ ad: 'Günlük ortalama', renk: '--s-total', veri: hft }]} ipucu={(i) => <><b>{i + ilkH + 1}. hafta</b><br />{hft[i] == null ? 'ölçülmedi' : `${L(hft[i])} L/gün`}</>} />
          <small className="muted">Ölçülmeyen haftalar boş kalır; tahmin yapılmaz.</small>
        </div>}
        <table className="sut-gecmis num" style={{ marginTop: 10 }}>
          <thead><tr><th>Tarih</th><th>Sabah</th><th>Akşam</th><th>Toplam</th></tr></thead>
          <tbody>{g.satirlar.slice(0, 14).map((r) => (
            <tr key={r.tarih}><td>{fmtDs(new Date(r.tarih + 'T00:00'))}</td><td className={r.sabah == null ? 'eksik' : ''}>{r.sabah == null ? 'ölçülmedi' : L(r.sabah)}</td>
              <td className={r.aksam == null ? 'eksik' : ''}>{r.aksam == null ? 'ölçülmedi' : L(r.aksam)}</td><td><b>{L(r.toplam)}</b>{r.eksik ? '*' : ''}</td></tr>
          ))}</tbody>
        </table>
        {g.satirlar.slice(0, 14).some((r) => r.eksik) && <small className="muted">* Bir sağımı ölçülmemiş gün; ortalamaya katılmaz.</small>}
      </>}
    </Card>
  );
}

function GeriAl({ onay, kapat }: { onay: () => Promise<string | null>; kapat: () => void }) {
  const [hata, setHata] = useS('');
  return (
    <BottomSheet open title="Arşivden geri al" onClose={kapat}>
      <div className="form">
        <p>Hayvan tekrar aktif listeye döner; çıkış bilgisi silinir.</p>
        {hata && <p className="err">{hata}</p>}
        <div className="grid2"><button className="btn" onClick={kapat}>Vazgeç</button><button className="btn primary" onClick={async () => { const e = await onay(); if (e) setHata(e); }}><RotateCcw aria-hidden />Geri al</button></div>
      </div>
    </BottomSheet>
  );
}
