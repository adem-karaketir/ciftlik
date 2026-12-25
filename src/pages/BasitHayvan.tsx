/** Basit görünüm: hayvan listesi ve hayvan sayfası (Sürüm 5.25). Hasta oldu, doğurdu, tohumlandı; hepsi uygulamanın kendi kayıtlarına yazılır */
import { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useVeri } from '../data/VeriContext';
import { useApp } from '../state/AppContext';
import { AraDugmesi, BasitBitti, BasitSoru, BasitUst, type Soru } from '../components/BasitParca';
import { DogumFormu } from './DogumFormu';
import { gunAy, hastaBaslik, hastaGorevi, hayvanCumleleri, kisaDurum } from '../domain/basit';
import { dogumKontrol, dogumOnerisi } from '../domain/dogum';
import { aramaEslesir, beklemeAktif, uremeBilgi } from '../domain/hayvan';
import { hayvanAdi, kupeKisa } from '../domain/kupeOku';
import type { Hayvan } from '../domain/types';
import { addDays, today } from '../lib/format';

const ARAMA_SINIR = 12;
export function BasitHayvanlar() {
  const { veri } = useVeri();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const hepsi = veri.hayvanlar.filter((a) => a.yasam === 'Aktif');
  const L = hepsi.filter((a) => aramaEslesir(q, a.kupe, kupeKisa(a.kupe), a.isim)).sort((a, b) => Number(!a.isim) - Number(!b.isim) || hayvanAdi(a).localeCompare(hayvanAdi(b), 'tr'));
  return <><BasitUst baslik="Hayvanlarım" />
    {!hepsi.length && <p className="bst-cumle">Daha hayvan yazılmamış. Hayvanlar ayrıntılı görünümden eklenir; çocuğunuz ya da kooperatifiniz bir kez ekleyebilir.</p>}
    {hepsi.length > ARAMA_SINIR && <div className="bst-form"><label>Hangisini arıyorsunuz?<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Adı veya küpe numarası" autoComplete="off" /></label></div>}
    {hepsi.length > 0 && !L.length && <p className="bst-cumle">Bu adda hayvan yok.</p>}
    <ul className="bst-liste">{L.map((a) => <li key={a.id}><button className="bst-hay" onClick={() => nav('/hayvanlar/' + a.id)}><img src={a.foto} alt="" loading="lazy" />
      <span><b>{hayvanAdi(a)}</b>{a.isim && <span className="bst-kupe">{kupeKisa(a.kupe)}</span>}<span className="bst-alt">{kisaDurum(a, !!hastaGorevi(a.id, veri.gorevler))}</span></span></button></li>)}</ul></>;
}

export function BasitHayvan() {
  const { id } = useParams();
  const [sp, setSp] = useSearchParams();
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const nav = useNavigate();
  const [soru, setSoru] = useState<Soru | null>(null);
  const [bekle, setBekle] = useState(false);
  const a = veri.hayvanlar.find((h) => h.id === id);
  if (!a) return <><BasitUst baslik="Hayvan bulunamadı" geri={() => nav('/hayvanlar')} /><p className="bst-cumle">Bu hayvan listenizde yok.</p></>;
  const ad = hayvanAdi(a), islem = sp.get('islem'), u = uremeBilgi(a), T = today();
  if (islem === 'dogum' && u && u.durum !== 'Genç') return <Dogurdu a={a} geri={() => setSp({}, { replace: true })} />;
  const hasta = hastaGorevi(a.id, veri.gorevler);
  const yaz = async (f: () => Promise<string | null>, tamam: string) => { setBekle(true); const e = await f(); setBekle(false); toast(e ?? tamam); };
  // Görev verme yetkisi yalnız sahip ve yöneticidedir (veritabanı kuralı); personel aramayla haber verir
  const hastaYazar = veri.isletme.rol !== 'personel' && veri.isletme.ayar.gorev && veri.gorevEki;
  const tohum = !!u && (u.durum === 'Boş' || u.durum === 'Dinlenmede' || (u.durum === 'Tohumlandı' && u.gun >= 15));
  const tohumSor = () => setSoru({ baslik: `${ad} bugün tohumlandı. Doğru mu?`, evet: 'Evet, yaz', yap: () => yaz(async () => { const e = await y.uremeEkle(a.id, { olay: 'tohumlama', tarih: T }); if (!e && islem) setSp({}, { replace: true }); return e; }, 'Tohumlandı diye yazıldı') });
  const hastaSor = () => setSoru({ baslik: `${ad} hasta oldu. Doğru mu?`, metin: 'Evet derseniz çiftlikteki herkesin bugünkü işlerine yazılır.', evet: 'Evet, yaz',
    yap: () => yaz(() => y.gorevKaydet({ baslik: hastaBaslik(ad), hayvanId: a.id, baslangic: T, sonTarih: T, oncelik: 'acil', tekrar: 'yok' }), 'Hasta diye yazıldı') });
  const aktif = a.yasam === 'Aktif';
  return <><BasitUst baslik={ad} geri={() => nav('/hayvanlar')} />
    <img className="bst-foto" src={a.foto} alt="" />
    <div className="bst-cumle">
      {hasta && <p className="bst-uyari">Hasta diye yazıldı. Veterineri arayın.</p>}
      {beklemeAktif(a) && <p className="bst-uyari">İlaç alıyor. Sütünü ayırın. Son gün {gunAy(a.bekleme!.sut)}.</p>}
      {aktif ? hayvanCumleleri(a).map((c) => <p key={c}>{c}</p>) : <p>Artık sürüde değil: {a.yasam}.</p>}
      {a.isim && <p className="bst-alt">{kupeKisa(a.kupe)}</p>}</div>
    {aktif && <div className="bst-dip">
      {hasta ? <><AraDugmesi ana kim={/vet|baytar/} ad="Veterineri ara" />
        <button className="bst-iki" disabled={bekle} onClick={() => setSoru({ baslik: `${ad} iyileşti. Doğru mu?`, evet: 'Evet, yaz', yap: () => yaz(() => y.gorevTamamla(hasta), 'İyileşti diye yazıldı') })}>İyileşti</button>
        {hastaYazar && <button className="bst-duz" disabled={bekle} onClick={() => void yaz(() => y.gorevIptal(hasta, 'Yanlış yazıldı'), 'Geri alındı')}>Yanlış yazdım, geri al</button>}</>
        : <>{(hastaYazar || tohum || (u && u.durum !== 'Genç')) && <p className="bst-alt">Bir şey mi oldu?</p>}
          {hastaYazar ? <button className="bst-iki" disabled={bekle} onClick={hastaSor}>Hasta oldu</button> : <AraDugmesi kim={/vet|baytar/} ad="Hastaysa ara" />}</>}
      {(u?.durum === 'Gebe' || u?.durum === 'Tohumlandı') && <button className="bst-iki" onClick={() => setSp({ islem: 'dogum' })}>Doğurdu</button>}
      {tohum && <button className="bst-iki" disabled={bekle} onClick={tohumSor}>Tohumlandı</button>}</div>}
    <BasitSoru soru={soru} kapat={() => setSoru(null)} /></>;
}

/** Tek canlı buzağı burada iki dokunuşla yazılır; ikiz, ölü doğum ve anne ölümü bütün soruları soran doğum formuyla */
function Dogurdu({ a, geri }: { a: Hayvan; geri: () => void }) {
  const { veri, yaz: y } = useVeri();
  const nav = useNavigate();
  const [dun, setDun] = useState(false);
  const [soru, setSoru] = useState<Soru | null>(null);
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const [form, setForm] = useState(false);
  const [bitti, setBitti] = useState(false);
  const ad = hayvanAdi(a), T = today();
  if (bitti) return <BasitBitti tamam={() => nav('/', { replace: true })}><p>{ad} doğurdu.</p><p className="bst-alt">Buzağı da Hayvanlarım listesine eklendi. Kulak küpesi takılınca numarası yazılacak.</p></BasitBitti>;
  const sec = (cins: 'D' | 'E') => {
    const g = { sonuc: 'dogum' as const, tarih: dun ? addDays(T, -1) : T, yavrular: [{ cins, irk: dogumOnerisi(a, veri.hayvanlar).irk, canli: true, kaydet: true, isim: '', kupe: '' }] };
    const e = dogumKontrol(a, g, veri.hayvanlar, T);
    if (e) { setHata(e); return; }
    setHata('');
    setSoru({ baslik: `${ad} ${dun ? 'dün' : 'bugün'} doğurdu, buzağı ${cins === 'D' ? 'dişi' : 'erkek'}. Doğru mu?`, evet: 'Evet, yaz', yap: async () => { setBekle(true); const r = await y.dogumKaydet(a.id, g); setBekle(false); if (r.hata) setHata(r.hata); else setBitti(true); } });
  };
  return <><BasitUst baslik={`${ad} doğurdu`} geri={geri} />
    <p className="bst-cumle">Ne zaman?</p>
    <div className="bst-ikili">{[false, true].map((d) => <button key={String(d)} className="bst-iki" aria-pressed={dun === d} onClick={() => setDun(d)}>{d ? 'Dün' : 'Bugün'}</button>)}</div>
    {hata && <p className="bst-uyari" role="alert">{hata}</p>}
    <p className="bst-cumle">Buzağı dişi mi, erkek mi?</p>
    <button className="bst-ana" disabled={bekle} onClick={() => sec('D')}>Dişi</button>
    <button className="bst-ana" disabled={bekle} onClick={() => sec('E')}>Erkek</button>
    <div className="bst-dip"><button className="bst-duz" onClick={() => setForm(true)}>İkiz oldu, buzağı öldü ya da başka bir durum var</button></div>
    <BasitSoru soru={soru} kapat={() => setSoru(null)} />
    {form && <DogumFormu a={a} kapat={() => setForm(false)} tamam={() => nav('/', { replace: true })} />}</>;
}
