/**
 * Doğum ekranı (Bölüm 15.8; Sürüm 3.30). Hayvan sayfasından, Üreme sayfasındaki "Doğum kaydet" düğmesinden
 * ve doğum hatırlatmasından açılır. Sonuçlar: doğum yaptı, ölü doğum, anne öldü, henüz doğmadı (1–3 gün ertele).
 */
import { useId, useState } from 'react';
import { Baby, CalendarClock, Check, CircleAlert, CircleX, HeartCrack, Info, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { UREME_AYAR, uremeBilgi } from '../domain/hayvan';
import { dogumKontrol, dogumOnerisi, ertelemeBitisi, ZORLUK, type DogumSonucu, type YavruGirdi, type Zorluk } from '../domain/dogum';
import { addDays, fmtD, today } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { Anahtar, KupeAlani, MetinAlani, SayiAlani, TarihAlani, sayi } from '../components/form';
import { kupeHaneHatasi, hayvanAdi, metinKupeKisa } from '../domain/kupeOku';
import { Note, Segmented } from '../components/ui';
import { IRKLAR } from './HayvanFormlar';
import type { Hayvan } from '../domain/types';

type Sonuc = DogumSonucu | 'ertele';
interface YavruForm { cins: 'D' | 'E'; irk: string; canli: boolean; kaydet: boolean; isim: string; kupe: string; kupeSerbest: boolean; agirlik: string }

export function DogumFormu({ a, kapat, tamam }: { a: Hayvan; kapat: () => void; tamam?: (yavruIds: string[]) => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const T = today();
  const u = uremeBilgi(a, T);
  const gb = u?.durum === 'Gebe' ? u : undefined;
  const gebe = !!gb;
  const ertelendi = ertelemeBitisi(a, T);
  const on = dogumOnerisi(a, veri.hayvanlar);
  const yeniYavru = (canli = true): YavruForm => ({ cins: 'D', irk: on.irk, canli, kaydet: true, isim: '', kupe: '', kupeSerbest: false, agirlik: '' });
  const [sonuc, setSonuc] = useState<Sonuc>('dogum');
  const [tarih, setTarih] = useState(T);
  const [zorluk, setZorluk] = useState<Zorluk>('kolay');
  const [yavrular, setYavrular] = useState<YavruForm[]>([yeniYavru()]);
  const [kurtarildi, setKurtarildi] = useState(false);
  const [neden, setNeden] = useState('Doğumda öldü');
  const [not, setNot] = useState('');
  const [hata, setHataYaz] = useState('');
  // Sürüm 4.48: aynı hata yeniden çıkınca da mesaj yeniden gösterilip ekran ona kaydırılsın (anahtar değişir)
  const [hataNo, setHataNo] = useState(0);
  const setHata = (m: string) => { setHataYaz(m); if (m) setHataNo((n) => n + 1); };
  const [k, setK] = useState(false);

  const sonucSec = (s: Sonuc) => {
    setSonuc(s); setHata('');
    if (s === 'olu') setYavrular((L) => L.map((v) => ({ ...v, canli: false })));
    if (s === 'dogum') setYavrular((L) => L.map((v) => ({ ...v, canli: true })));
  };
  const degis = (i: number, d: Partial<YavruForm>) => setYavrular((L) => L.map((v, j) => (j === i ? { ...v, ...d } : v)));
  const etkin = sonuc === 'anne_oldu' && !kurtarildi ? [] : yavrular;
  const girdi = () => ({
    sonuc: sonuc as DogumSonucu, tarih, zorluk: sonuc === 'anne_oldu' ? undefined : zorluk, not, anneNeden: neden,
    yavrular: etkin.map((v): YavruGirdi => ({ cins: v.cins, irk: v.irk, canli: sonuc === 'anne_oldu' ? true : v.canli, kaydet: v.canli || v.kaydet, isim: v.canli || v.kaydet ? v.isim : '', kupe: v.canli || v.kaydet ? v.kupe : '',
      agirlik: v.agirlik.trim() ? sayi(v.agirlik) : undefined })),
  });
  const canli = etkin.filter((v) => sonuc === 'anne_oldu' || v.canli).length, olu = etkin.length - canli;
  const kaydet = async () => {
    const g = girdi();
    // Sürüm 3.80: TR küpesi yazıldıysa 12 rakam olmalı (boş bırakılabilir; geçici numara verilir)
    const eksik = etkin.findIndex((v) => (v.canli || v.kaydet || sonuc === 'anne_oldu') && !v.kupeSerbest && v.kupe && kupeHaneHatasi(v.kupe));
    if (eksik >= 0) { setHata(`${eksik + 1}. yavru: ${kupeHaneHatasi(etkin[eksik].kupe)}`); return; }
    const e0 = dogumKontrol(a, g, veri.hayvanlar, T);
    if (e0) { setHata(e0); return; }
    setK(true);
    const r = await y.dogumKaydet(a.id, g);
    setK(false);
    if (r.hata) { setHata(r.hata); return; }
    toast(sonuc === 'anne_oldu' ? `${hayvanAdi(a)} arşive alındı (öldü)${canli ? `; ${canli} yavru kaydedildi` : ''}`
      : `Doğum kaydedildi${canli ? ` • ${canli} canlı yavru` : ''}${olu ? ` • ${olu} ölü` : ''}`);
    kapat();
    tamam?.(r.yavruIds);
  };
  const ertele = async (gun: 1 | 2 | 3) => {
    setK(true);
    const e = await y.dogumErtele(a.id, gun);
    setK(false);
    if (e) { setHata(e); return; }
    toast(`Doğum uyarısı ${gun} gün ertelendi (${fmtD(addDays(T, gun))})`);
    kapat();
  };

  const SECENEK: [Sonuc, string, typeof Baby][] = [['dogum', 'Doğum yaptı', Baby], ['olu', 'Ölü doğum', CircleX], ['anne_oldu', 'Anne öldü', HeartCrack], ...(gebe ? [['ertele', 'Henüz doğmadı', CalendarClock] as [Sonuc, string, typeof Baby]] : [])];

  return (
    <BottomSheet open title={`${hayvanAdi(a)} • Doğum`} onClose={kapat}>
      <div className="form">
        {gb && <p className="dg-bilgi">
          Beklenen doğum <b>{fmtD(gb.dogum)}</b> • {gb.kalan < 0 ? <b className="ur-kirmizi">{-gb.kalan} gün gecikti</b> : gb.kalan === 0 ? 'bugün' : `${gb.kalan} gün kaldı`}
          {on.baba.ad ? <> • Baba: <b>{metinKupeKisa(on.baba.ad)}</b></> : null}
          {ertelendi ? <> • <span className="muted">uyarı {fmtD(ertelendi)} tarihine ertelendi</span></> : null}
        </p>}
        <div className="dg-sonuc" role="radiogroup" aria-label="Doğum sonucu">
          {SECENEK.map(([s, l, I]) => <button key={s} type="button" role="radio" aria-checked={sonuc === s} className={`dg-sec${sonuc === s ? ' secili' : ''}${s === 'anne_oldu' || s === 'olu' ? ' kotu' : ''}`}
            onClick={() => sonucSec(s)}><I aria-hidden />{l}</button>)}
        </div>

        {sonuc === 'ertele' ? <>
          <Note icon={Info}>Hayvan gebe kalır; doğum uyarısı seçtiğiniz gün kadar susar, sonra yeniden çıkar. {gb && gb.kalan < 0 ? `Şu an ${-gb.kalan} gün gecikti; ` : ''}Gecikme üreme sayfasında kırmızı görünür.</Note>
          <div className="dg-ertele">
            {([1, 2, 3] as const).map((g) => <button key={g} className="btn big" disabled={k} onClick={() => ertele(g)}>{g} gün ertele<small>{fmtD(addDays(T, g))}</small></button>)}
          </div>
        </> : <>
          <TarihAlani etiket={sonuc === 'anne_oldu' ? 'Tarih' : 'Doğum tarihi'} deger={tarih} onChange={setTarih} />
          {sonuc !== 'anne_oldu' && <div className="field"><span className="lbl">Doğum nasıl geçti?</span>
            <Segmented big label="Doğum zorluğu" value={zorluk} onChange={setZorluk} options={(Object.keys(ZORLUK) as Zorluk[]).map((z) => ({ v: z, l: z === 'kolay' ? 'Kolay' : z === 'guc' ? 'Güç' : 'Müdahale' }))} /></div>}
          {sonuc === 'anne_oldu' && <>
            <Note ton="warn" icon={HeartCrack}>{hayvanAdi(a)} arşive "Öldü" olarak alınır; geçmiş kayıtları ve soy ağacındaki yeri korunur.</Note>
            <MetinAlani etiket="Ölüm nedeni" deger={neden} onChange={setNeden} />
            <Anahtar etiket="Yavru kurtarıldı" alt="Kurtarılan yavruları kaydetmek için açın" acik={kurtarildi} onChange={setKurtarildi} />
          </>}

          {etkin.map((v, i) => <YavruKarti key={i} i={i} v={v} sil={etkin.length > 1 ? () => setYavrular((L) => L.filter((_, j) => j !== i)) : undefined}
            degis={(d) => degis(i, d)} durumSor={sonuc !== 'anne_oldu'} />)}
          {(sonuc !== 'anne_oldu' || kurtarildi) && yavrular.length < 4 && <button type="button" className="btn block" onClick={() => setYavrular((L) => [...L, yeniYavru(sonuc !== 'olu')])}>
            <Plus aria-hidden />Yavru ekle {yavrular.length === 1 ? '(ikiz)' : yavrular.length === 2 ? '(üçüz)' : ''}</button>}

          <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onChange={setNot} cokSatir yerTutucu="Son attı, veteriner geldi…" />
          <Note icon={Info}>{sonuc === 'anne_oldu' ? (canli ? `${canli} yavru Buzağı olarak kaydedilir; anne bağlantısı kurulur.` : 'Yalnız annenin ölümü kaydedilir.')
            : <>Anne {a.lakt === 'Sağmal' ? 'sağmalda kalır' : '"Sağmal" olur'}, {UREME_AYAR.dinlenme} gün dinlenmeye geçer.{canli ? ` ${canli} canlı yavru Buzağı olarak eklenir` : ''}{olu ? `${canli ? ',' : ''} ${etkin.filter((x) => !x.canli && x.kaydet).length ? 'ölü yavru arşive "Öldü" olarak eklenir' : 'ölü yavru kayda eklenmez'}` : ''}{canli || olu ? '; anne ve baba bağlantısı kendiliğinden kurulur.' : ''}</>}</Note>
          {hata && <Note key={hataNo} ton="danger" icon={CircleAlert}>{hata}</Note>}
          <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : sonuc === 'anne_oldu' ? 'Kaydet' : 'Doğumu kaydet'}</button>
        </>}
        {sonuc === 'ertele' && hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
      </div>
    </BottomSheet>
  );
}

function YavruKarti({ i, v, degis, sil, durumSor }: { i: number; v: YavruForm; degis: (d: Partial<YavruForm>) => void; sil?: () => void; durumSor: boolean }) {
  const id = useId();
  const ayrinti = v.canli || v.kaydet || !durumSor;
  return (
    <fieldset className="dg-yavru">
      <legend>{i + 1}. yavru</legend>
      {sil && <button type="button" className="icon-btn dg-sil" aria-label={`${i + 1}. yavruyu kaldır`} onClick={sil}><Trash2 aria-hidden /></button>}
      <div className="field"><span className="lbl">Cinsiyet</span>
        <Segmented big label={`${i + 1}. yavru cinsiyeti`} value={v.cins} onChange={(c) => degis({ cins: c })} options={[{ v: 'D', l: 'Dişi' }, { v: 'E', l: 'Erkek' }]} /></div>
      {durumSor && <div className="field"><span className="lbl">Durum</span>
        <Segmented big label={`${i + 1}. yavru durumu`} value={v.canli ? 'canli' : 'olu'} onChange={(d) => degis({ canli: d === 'canli' })} options={[{ v: 'canli', l: 'Canlı' }, { v: 'olu', l: 'Ölü' }]} /></div>}
      {durumSor && !v.canli && <Anahtar etiket="Kayda ekle" alt='Arşivde "Öldü" olarak görünür; soy ağacında yer alır' acik={v.kaydet} onChange={(x) => degis({ kaydet: x })} />}
      {ayrinti && <>
        <div className="field"><label htmlFor={id + 'irk'}>Irk</label>
          <select id={id + 'irk'} className="inp" value={IRKLAR.includes(v.irk) ? v.irk : 'Melez'} onChange={(e) => degis({ irk: e.target.value })}>
            {IRKLAR.map((x) => <option key={x} value={x}>{x}</option>)}
          </select></div>
        <KupeAlani etiket="Küpe no (isteğe bağlı)" bosOlabilir deger={v.kupe} onChange={(x) => degis({ kupe: x })} serbest={v.kupeSerbest} serbestDegis={(x) => degis({ kupeSerbest: x })}
          ipucu={v.kupeSerbest ? 'Boş bırakılırsa geçici numara verilir.' : undefined} />
        <MetinAlani etiket="İsim (isteğe bağlı)" deger={v.isim} onChange={(x) => degis({ isim: x })} />
        <SayiAlani etiket="Doğum ağırlığı (isteğe bağlı)" birim="kg" deger={v.agirlik} onChange={(x) => degis({ agirlik: x })} yerTutucu="38" />
      </>}
    </fieldset>
  );
}
