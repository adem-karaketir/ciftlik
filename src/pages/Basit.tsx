/** Basit görünümün ana sayfası, "Bugün ne var?", "Param", "Kimi arayalım?" ve "Nasıl görünsün?" ekranları (Sürüm 5.25) */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Phone, Trash2 } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { useApp } from '../state/AppContext';
import { useBugunSayi } from './Gorevler';
import { FotoDugmesi } from './HayvanFormlar';
import { AraDugmesi, BasitSoru, BasitUst, useModDegistir, type Soru } from '../components/BasitParca';
import { useCikis } from '../components/Hesabim';
import { WhatsappDestek } from '../components/WhatsappDestek';
import { basitIs, gunAy, paraSatirlari, telDuzelt, type BasitIslem } from '../domain/basit';
import { beklemeAktif } from '../domain/hayvan';
import { hayvanAdi } from '../domain/kupeOku';
import { koopAy } from '../domain/koop';
import type { Gorev } from '../domain/types';
import { EN_COK_YAKIN, useGorulen, useYakinlar } from '../lib/basitYerel';
import { isoD, L1, nf, today } from '../lib/format';

interface Is { k: string; foto?: string; ad?: string; cumle: string; islemler: BasitIslem[]; hayvanId?: string; gorev?: Gorev }

/** Bugünün işleri; "Bugün" kartıyla aynı kaynak. İlaçlı inek, süre bitene kadar her gün hatırlatılır */
function useBasitIsler(): { L: Is[]; gor: (k: string) => void } {
  const { veri } = useVeri();
  const { G, H } = useBugunSayi();
  const [gorulen, gor] = useGorulen();
  const bul = (id?: string) => (id ? veri.hayvanlar.find((a) => a.id === id) : undefined);
  const L: Is[] = [
    ...veri.hayvanlar.filter((a) => a.yasam === 'Aktif' && beklemeAktif(a)).map((a): Is => ({ k: 'ilac:' + a.id, foto: a.foto, ad: hayvanAdi(a), hayvanId: a.id,
      cumle: `İlaç alıyor. Sütünü ayrı sağın, tanka dökmeyin. Son gün ${gunAy(a.bekleme!.sut)}.`, islemler: [{ ad: 'Ayırdım', tur: 'gordum' }] })),
    ...G.map((g): Is => { const a = bul(g.hayvanId); return { k: 'g:' + g.id, foto: a?.foto, ad: a && !g.baslik.includes(hayvanAdi(a)) ? hayvanAdi(a) : undefined, cumle: g.baslik + (g.aciklama ? `. ${g.aciklama}` : ''), islemler: [], hayvanId: g.hayvanId, gorev: g }; }),
    ...H.filter((h) => h.tur !== 'bekleme').map((h): Is => { const a = bul(h.hayvanId); return { k: 'h:' + h.anahtar, foto: a?.foto, ad: a ? hayvanAdi(a) : undefined, hayvanId: h.hayvanId, ...basitIs(h, a) }; }),
  ];
  return { L: L.filter((x) => !gorulen.includes(x.k)), gor };
}

export function BasitAna() {
  const { veri } = useVeri();
  const nav = useNavigate();
  const { L } = useBasitIsler();
  const T = today(), sut = veri.sut[isoD(T)], saat = new Date().getHours();
  const ad = veri.kaynak === 'supabase' ? veri.uyeler.find((u) => u.id === veri.benId)?.ad.trim().split(/\s+/)[0] : '';
  const selam = saat < 11 ? 'Günaydın' : saat < 18 ? 'Kolay gelsin' : 'İyi akşamlar';
  const n = veri.hayvanlar.filter((a) => a.yasam === 'Aktif').length;
  const kart = (yol: string, foto: string, baslik: string, alt: string, uyar?: boolean) => (
    <button className="bst-kart" onClick={() => nav(yol)}><img src={`/foto/basit-${foto}.webp`} alt="" /><span><b>{baslik}</b>{uyar ? <mark>{alt}</mark> : <small>{alt}</small>}</span></button>);
  return <>
    <div><p className="bst-alt">{T.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}</p><h1>{selam}{ad ? `, ${ad}` : ''}</h1></div>
    <div className="bst-dort">
      {kart('/sut', 'sut', 'Süt yaz', sut ? `Bugün ${L1(sut.total)} litre yazıldı${!sut.tek && sut.sabah && !sut.aksam ? '. Akşam kaldı' : ''}` : 'Bugün yazılmadı', !sut)}
      {kart('/gorevler', 'bugun', 'Bugün ne var?', L.length ? `${L.length} iş var` : 'Bugün iş yok', L.length > 0)}
      {kart('/hayvanlar', 'hayvan', 'Hayvanlarım', n ? `${n} hayvan` : 'Daha hayvan yok')}
      {veri.isletme.rol !== 'personel' && kart('/finans', 'para', 'Param', 'Kooperatif hesabınız')}
    </div>
    <div className="bst-dip"><button className="bst-iki" onClick={() => nav('/yardim')}><Phone aria-hidden />Yardım iste</button>
      <button className="bst-duz" onClick={() => nav('/ayarlar')}>Görünümü değiştir</button></div>
  </>;
}

const ILK = 10;
export function BasitBugun() {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const nav = useNavigate();
  const { L, gor } = useBasitIsler();
  const [hepsi, setHepsi] = useState(false);
  const [bekle, setBekle] = useState('');
  const [soru, setSoru] = useState<Soru | null>(null);
  const [biten, setBiten] = useState<Gorev | null>(null);
  const calis = async (k: string, f: () => Promise<string | null>, tamam: string, sonra?: () => void) => { setBekle(k); const e = await f(); setBekle(''); toast(e ?? tamam); if (!e) sonra?.(); };
  const bitir = (g: Gorev, foto?: File) => calis('g:' + g.id, () => y.gorevTamamla(g, undefined, foto), 'Yapıldı diye yazıldı', () => setBiten(g));
  const yap = (x: Is, i: BasitIslem) => {
    if (i.tur === 'gordum') return gor(x.k);
    if (!x.hayvanId) return;
    const id = x.hayvanId;
    if (i.tur === 'git') return nav(`/hayvanlar/${id}?islem=${i.islem}`);
    if (i.tur === 'ertele') return void calis(x.k, () => y.dogumErtele(id, 1), 'Yarın yeniden hatırlatılacak');
    const o = i.tur === 'kuru' ? { olay: 'kuruya_cikarma' as const } : i.tur === 'sutten' ? { olay: 'sutten_kesme' as const } : { olay: 'gebelik_kontrol' as const, sonuc: i.tur };
    setSoru({ baslik: `${x.ad}: ${i.ad.toLocaleLowerCase('tr-TR')}. Doğru mu?`, metin: 'Evet derseniz bugünün tarihiyle yazılır.', evet: 'Evet, yaz', yap: () => calis(x.k, () => y.uremeEkle(id, { ...o, tarih: today() }), 'Yazıldı') });
  };
  return <><BasitUst baslik="Bugün ne var?" />
    {biten && <div className="bst-geri-al" role="status"><span>{biten.baslik}: yapıldı</span><button className="bst-iki" onClick={() => void calis('', () => y.gorevGeriAl(biten), 'Geri alındı', () => setBiten(null))}>Geri al</button></div>}
    {!L.length && <p className="bst-cumle">Bugün için iş kalmadı. Elinize sağlık.</p>}
    <ul className="bst-liste">{L.slice(0, hepsi ? undefined : ILK).map((x) => <li key={x.k} className="bst-is">
      {x.foto && <img src={x.foto} alt="" loading="lazy" />}
      <p>{x.ad && <b>{x.ad}</b>}{x.cumle}</p>
      {x.gorev ? (veri.isletme.ayar.gorevFoto === 'zorunlu' ? <FotoDugmesi kamera sinif="bst-ana" etiket="Fotoğrafını çek ve bitir" sec={(f) => void bitir(x.gorev!, f)} />
        : <button className="bst-ana" disabled={bekle === x.k} onClick={() => void bitir(x.gorev!)}><Check aria-hidden />Yaptım</button>)
        : x.islemler.map((i, n) => <button key={i.ad} className={n ? 'bst-iki' : 'bst-ana'} disabled={bekle === x.k} onClick={() => yap(x, i)}>{i.ad}</button>)}
    </li>)}</ul>
    {!hepsi && L.length > ILK && <button className="bst-iki" onClick={() => setHepsi(true)}>{L.length - ILK} iş daha göster</button>}
    <BasitSoru soru={soru} kapat={() => setSoru(null)} /></>;
}

const lira = (t: number) => { const s = nf(Math.abs(t), Number.isInteger(t) ? 0 : 2); return `${t < 0 ? '− ' : ''}${s} lira`; };
export function BasitParam() {
  const { veri } = useVeri();
  const k = koopAy(veri.koop, today()), L = paraSatirlari(k), borc = k.son < -0.005;
  if (!veri.koop.length) return <><BasitUst baslik="Param" /><p className="bst-cumle">Kooperatif hesabı daha yazılmamış. Süt verdikçe ve yem aldıkça burada görünür.</p><div className="bst-dip"><AraDugmesi kim={/koop/} ad="Kooperatifi ara" /></div></>;
  return <><BasitUst baslik="Param" />
    <div className="bst-para"><span>{borc ? 'Kooperatife borcunuz' : Math.abs(k.son) < 0.005 ? 'Hesabınız denk' : 'Kooperatiften alacağınız'}</span><b>{nf(Math.floor(Math.abs(k.son)))} lira</b></div>
    <div><p className="bst-alt">Bu ayın hesabı</p>{k.sutKg > 0 && <div className="bst-satir"><span>Verdiğiniz süt</span><b>{L1(k.sutKg)} litre</b></div>}
      {L.map((x) => <div className="bst-satir" key={x.ad}><span>{x.ad}</span><b>{lira(x.tutar)}</b></div>)}
      <div className="bst-satir son"><b>{borc ? 'Kalan borç' : 'Kalan'}</b><b>{lira(borc ? -k.son : k.son)}</b></div></div>
    <div className="bst-dip"><AraDugmesi kim={/koop/} ad="Kooperatifi ara" /></div></>;
}

export function BasitYardim() {
  const [L, set] = useYakinlar();
  const [form, setForm] = useState(L.length === 0);
  const [ad, setAd] = useState(''), [tel, setTel] = useState(''), [hata, setHata] = useState('');
  const ekle = () => {
    const t = telDuzelt(tel);
    if (ad.trim().length < 2) return setHata('Kim olduğunu yazın. Örneğin: Oğlum Mehmet.');
    if (!t) return setHata('Telefon numarasını yazın. Örneğin: 0532 123 45 67.');
    set([...L, { ad: ad.trim().slice(0, 40), tel: t }]); setAd(''); setTel(''); setHata(''); setForm(false);
  };
  return <><BasitUst baslik={form ? 'Kimi ekleyelim?' : 'Kimi arayalım?'} geri={form && L.length ? () => setForm(false) : undefined} />
    {!form ? <><div className="bst-liste">{L.map((x) => <a key={x.ad + x.tel} className="bst-ana bst-kisi" href={'tel:' + x.tel}><Phone aria-hidden />{x.ad}</a>)}</div>
      <WhatsappDestek ince />
      <div className="bst-dip"><button className="bst-duz" onClick={() => setForm(true)}>Kişi ekle ya da çıkar</button></div></>
      : <>
        <p className="bst-alt">Başınız sıkışınca arayacağınız kişileri yazın: oğlunuz, kızınız, veteriner, kooperatif. Bir kez yazmak yeter. Numaralar yalnız bu telefonda durur.</p>
        {L.length > 0 && <ul className="bst-liste">{L.map((x, i) => <li key={x.ad + x.tel} className="bst-geri-al"><span>{x.ad}</span><button className="bst-iki" aria-label={`${x.ad}: listeden çıkar`} onClick={() => set(L.filter((_, j) => j !== i))}><Trash2 aria-hidden />Çıkar</button></li>)}</ul>}
        {L.length < EN_COK_YAKIN ? <form className="bst-form" onSubmit={(e) => { e.preventDefault(); ekle(); }}>
          <label>Kim?<input value={ad} maxLength={40} onChange={(e) => { setAd(e.target.value); setHata(''); }} placeholder="Oğlum Mehmet" autoComplete="off" /></label>
          <label>Telefonu<input value={tel} type="tel" inputMode="tel" onChange={(e) => { setTel(e.target.value); setHata(''); }} placeholder="0532 123 45 67" autoComplete="off" /></label>
          {hata && <p className="bst-uyari" role="alert">{hata}</p>}
          <button className="bst-ana" type="submit">Kaydet</button></form> : <p className="bst-cumle">En çok {EN_COK_YAKIN} kişi yazılır.</p>}
        <WhatsappDestek ince /></>}</>;
}

export function BasitGorunum() {
  const degistir = useModDegistir(), nav = useNavigate(), cikis = useCikis();
  return <><BasitUst baslik="Nasıl görünsün?" />
    <button className="bst-sec" aria-pressed="true" onClick={() => nav('/')}><span className="bst-mini" aria-hidden><i /><i /><i /><i /></span><span><b>Basit</b>Büyük düğmeler, büyük yazı</span></button>
    <button className="bst-sec" aria-pressed="false" onClick={() => degistir(false)}><span className="bst-mini cok" aria-hidden>{Array.from({ length: 11 }, (_, i) => <i key={i} />)}</span><span><b>Ayrıntılı</b>Grafikler, raporlar, bütün ayarlar</span></button>
    <p className="bst-alt">Kayıtlarınız iki görünümde de aynıdır. İstediğiniz zaman değiştirirsiniz.</p>
    <div className="bst-dip"><button className="bst-duz" onClick={() => void cikis()}>Hesaptan çık</button></div></>;
}
