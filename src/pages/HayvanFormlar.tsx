import { OLAY_AD } from '../domain/hayatCizgisi';
import { Camera, Check, CircleAlert, Landmark, Trash2 } from 'lucide-react';
import { useEffect, useId, useState } from 'react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { isimAnahtar, kategori, kupeAnahtar } from '../domain/hayvan';
import { addDays, diffDays, fmtD, nf, today } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { Anahtar, KupeAlani, MetinAlani, SayiAlani, TarihAlani, sayi } from '../components/form';
import { Note, Segmented } from '../components/ui';
import type { HayvanGirdi } from '../data/yaz';
import { soyKontrol, tohumlamaBabasi } from '../domain/soy';
import { IRKLAR_LISTE } from '../domain/irk';
import { EdevletDoldur } from '../components/EdevletDoldur';
import { EksikTamamla } from '../components/EksikTamamla';
import { EdevletSuruIcerik } from '../components/EdevletSuru';
import { KupeFotoDugmesi } from '../components/KupeFoto';
import { kupeSorgula } from '../lib/kupeSorgu';
import { kupeGecerli, kupeHaneHatasi, kupeNormal, kupeTam, kupeKisa } from '../domain/kupeOku';
import { asiAdi, asiTuruBul, type EdevletHayvan } from '../domain/edevlet';
import type { Hayvan } from '../domain/types';

/** Seçim kutusunda "işletme dışı, adını yaz" değeri */
const DIS = '__dis';

export const IRKLAR = IRKLAR_LISTE;
export { OLAY_AD };

/* ---------- Hayvan ekle / düzenle ---------- */
export function HayvanFormu({ a, on, ilkMod = 'tek', kapat, tamam }: { /** yeni kayıtta açılacak sekme (5.27) */ ilkMod?: 'tek' | 'toplu'; a?: Hayvan; on?: Partial<HayvanGirdi>; kapat: () => void; tamam?: (id: string) => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const T = today();
  const [mod, setMod] = useState<'tek' | 'toplu'>(ilkMod);
  /** Toplu kayıttan sonra: eklenen hayvanlar (Sürüm 5.23) */
  const [eklenen, setEklenen] = useState<string[] | null>(null);
  const [f, setF] = useState(() => ({
    kupe: a?.kupe ?? on?.kupe ?? '', kupeGecici: a?.kupeGecici ?? on?.kupeGecici ?? false, isim: a?.isim ?? on?.isim ?? '',
    cins: a?.cins ?? on?.cins ?? ('D' as 'D' | 'E'), dob: a?.dob ?? on?.dob ?? T, dogumTahmini: a?.dogumTahmini ?? false,
    irk: a?.irk ?? on?.irk ?? '', giris: a?.giris ?? on?.giris ?? ('İşletmede doğdu' as HayvanGirdi['giris']),
    anne: a?.anne ?? on?.anne ?? (a?.anneMetin ? DIS : ''), anneMetin: a?.anneMetin ?? '',
    baba: a?.baba ?? on?.baba ?? (a?.babaMetin ?? on?.babaMetin ? DIS : ''), babaMetin: a?.babaMetin ?? on?.babaMetin ?? '', amac: a?.amac ?? on?.amac ?? '', lakt: a?.lakt ?? '', notlar: a?.notlar ?? '', gerekce: '',
    alisFiyati: a?.alisFiyati ? String(a.alisFiyati) : '', alisTarihi: a?.alisTarihi ?? T,
  }));
  // Sürüm 3.80: küpe "TR" + 12 rakam girilir; ithal/eski tip veya geçici numarada serbest yazılır (kayıtlı eski biçimli küpeler serbest açılır)
  const [kupeSerbest, setKupeSerbest] = useState(() => { const k = a?.kupe ?? on?.kupe ?? ''; return !!k && !kupeTam(k); });
  const serbestEtkin = kupeSerbest || f.kupeGecici;
  const trYap = (k: string) => { const n = kupeNormal(k); return /^TR\d/.test(n.replace(/\s/g, '').toUpperCase()) ? n : ''; };
  // Sürüm 3.50: daha önce doğurmuş (sağmal/kuru) inek eklenirken son doğum tarihi doğum kaydı olarak yazılır; yoksa "Düve" sayılır ve boş gün bilinmez
  const [sonDogumVar, setSonDogumVar] = useState(false);
  const [sonDogum, setSonDogum] = useState<Date>(() => addDays(T, -90));
  // Sürüm 3.54: e-Devlet küpe sorgusundan yapıştırılan bilgiler (3.84'ten beri düzenlemede de)
  const [edAcik, setEdAcik] = useState(false);
  const [ed, setEd] = useState<EdevletHayvan | null>(null);
  const [edAsi, setEdAsi] = useState(true);
  const [irkAnahtar, setIrkAnahtar] = useState(0);
  // Sürüm 3.56: e-Devlet sorgusu sunucudan otomatik (kopyala–yapıştır gerekmez)
  const [sorgu, setSorgu] = useState<{ durum: 'yok' | 'sorguluyor' | 'hata'; hata?: string }>({ durum: 'yok' });
  const edevlettenGetir = async (no: string) => {
    setSorgu({ durum: 'sorguluyor' });
    const r = await kupeSorgula(no);
    if (r.hayvan) { edUygula(r.hayvan); setSorgu({ durum: 'yok' }); setEdAcik(false); return; }
    setSorgu({ durum: 'hata', hata: r.hata });
    if (r.elle) setEdAcik(true);
  };
  const edUygula = (r: EdevletHayvan) => {
    setEd(r);
    if (r.kupe) setKupeSerbest(!kupeTam(r.kupe));
    setF((p) => {
      const cins = r.cins ?? p.cins;
      return { ...p, kupe: r.kupe ? r.kupe.replace(/\s/g, '').toUpperCase() : p.kupe, kupeGecici: r.kupe ? false : p.kupeGecici, dob: r.dob ?? p.dob, dogumTahmini: r.dob ? false : p.dogumTahmini,
        irk: r.irk ?? p.irk, cins, lakt: cins === 'E' ? '' : p.lakt, amac: cins !== p.cins ? '' : p.amac };
    });
    setIrkAnahtar((n) => n + 1);
  };
  // Sürüm 3.84: düzenlemede de sorgulanabilir; hayvanda aynı gün aynı aşı zaten kayıtlıysa tekrar yazılmaz
  const edYeniAsilar = (ed?.asilar ?? []).filter((x) => { const tur = asiTuruBul(x.grup, veri.asiTurleri), ad = tur?.ad ?? asiAdi(x.grup);
    return !a || !veri.asilar.some((v) => v.hayvanId === a.id && v.tarih.toDateString() === x.tarih.toDateString() && (v.ad === ad || (!!tur && v.turId === tur.id))); });
  const [dosya, setDosya] = useState<File | null>(null);
  const [onizleme, setOnizleme] = useState('');
  useEffect(() => { if (!dosya) return; const u = URL.createObjectURL(dosya); setOnizleme(u); return () => URL.revokeObjectURL(u); }, [dosya]);
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [k, setK] = useState(false);
  const set = <K extends keyof typeof f>(key: K) => (v: (typeof f)[K]) => setF({ ...f, [key]: v });
  const yasAy = diffDays(f.dob, T) / 30.44;
  const kat = kategori({ dob: f.dob, cins: f.cins, sonDogum: a?.sonDogum ?? (f.lakt ? f.dob : undefined) }, T);
  // Sürüm 4.40: anne, yavru doğduğunda en az 20 aylık olmalı (düveler ve gençler listede çıkmaz; seçili anne her zaman kalır)
  const anneler = veri.hayvanlar.filter((h) => h.cins === 'D' && h.id !== a?.id && (diffDays(h.dob, f.dob) >= 600 || h.id === f.anne)).sort((x, z) => x.kupe.localeCompare(z.kupe, 'tr'));
  const babalar = veri.hayvanlar.filter((h) => h.cins === 'E' && h.id !== a?.id && diffDays(h.dob, f.dob) > 300).sort((x, z) => x.kupe.localeCompare(z.kupe, 'tr'));
  const kupeDegisti = a && f.kupe.trim() !== a.kupe;
  const anneH = f.anne && f.anne !== DIS ? veri.hayvanlar.find((h) => h.id === f.anne) : undefined;
  const tohumBaba = anneH ? tohumlamaBabasi(anneH, f.dob) : undefined;
  // Aynı küpe (tüm kayıtlarda, arşiv dahil) ve aynı isim (aktif hayvanlarda) engellenir; yazarken uyarı çıkar
  const etiket = (h: Hayvan) => `${kupeKisa(h.kupe)}${h.isim ? ' • ' + h.isim : ''}${h.yasam !== 'Aktif' ? ' (arşivde)' : ''}`;
  const ayniKupe = f.kupe.trim() ? veri.hayvanlar.find((h) => h.id !== a?.id && kupeAnahtar(h.kupe) === kupeAnahtar(f.kupe)) : undefined;
  const ayniIsim = f.isim.trim() ? veri.hayvanlar.find((h) => h.id !== a?.id && h.yasam === 'Aktif' && h.isim && isimAnahtar(h.isim) === isimAnahtar(f.isim)) : undefined;
  const kupeUyari = ayniKupe ? `Bu küpe numarası zaten kayıtlı: ${etiket(ayniKupe)}` : undefined;
  const isimUyari = ayniIsim ? `Bu isimde bir hayvan zaten var: ${etiket(ayniIsim)}. Farklı bir isim verin.` : undefined;

  const kaydet = async () => {
    const h: Record<string, string> = {};
    if (!f.kupe.trim()) h.kupe = 'Küpe numarasını girin. Küpe yoksa "Geçici numara" seçip bir numara verin.';
    else if (f.kupe.trim().length > 40) h.kupe = 'Küpe numarası çok uzun.';
    else if (!serbestEtkin && (!a || kupeDegisti) && !kupeTam(f.kupe)) h.kupe = kupeHaneHatasi(f.kupe) ?? '';
    else if (kupeUyari) h.kupe = kupeUyari;
    if (isimUyari) h.isim = isimUyari;
    const anneId = f.anne && f.anne !== DIS ? f.anne : undefined, babaId = f.baba && f.baba !== DIS ? f.baba : undefined;
    const soy = soyKontrol(veri.hayvanlar, { id: a?.id, cins: f.cins, dob: f.dob, anne: anneId, baba: babaId });
    if (soy) h.soy = soy;
    const alis = f.giris === 'Satın alındı' && f.alisFiyati.trim() ? sayi(f.alisFiyati) : undefined;
    if (alis !== undefined && (Number.isNaN(alis) || alis <= 0)) h.alis = 'Alış fiyatını TL olarak girin.';
    else if (alis !== undefined && f.alisTarihi > T) h.alis = 'Alış tarihi ileri bir gün olamaz.';
    const sonDogumYaz = !a && f.cins === 'D' && !!f.lakt && sonDogumVar;
    if (sonDogumYaz && (sonDogum > T || diffDays(f.dob, sonDogum) < 600)) h.sonDogum = sonDogum > T ? 'Son doğum tarihi ileri bir gün olamaz.' : 'Son doğum, hayvanın en az 20 aylık olduğu bir tarih olmalı.';
    if (f.dob > T) h.dob = 'Doğum tarihi ileri bir gün olamaz.';
    // Sürüm 4.40: satın alınan hayvanda doğum tarihi bugün kalırsa "bugün doğmuş buzağı" sayılıyordu
    else if (!a && f.giris === 'Satın alındı' && diffDays(f.dob, T) < 1) h.dob = 'Satın alınan hayvanın doğum tarihini girin. Tam bilmiyorsanız yaklaşık bir tarih seçip "Doğum tarihi tahmini"ni açın.';
    else if (diffDays(f.dob, T) > 25 * 365) h.dob = 'Doğum tarihi çok eski görünüyor; kontrol edin.';
    setHatalar(h);
    // Sürüm 3.80: hata varsa ilk hatalı alana gidilir (form uzun; Kaydet altta kalıyor)
    if (Object.keys(h).length) { setTimeout(() => { const e = document.querySelector<HTMLElement>('.sheet.show [aria-invalid="true"], .sheet.show .err'); e?.scrollIntoView({ block: 'center' }); if (e instanceof HTMLInputElement) e.focus({ preventScroll: true }); }, 0); return; }
    setK(true);
    const r = await y.hayvanKaydet({
      kupe: f.kupe, kupeGecici: f.kupeGecici, isim: f.isim, cins: f.cins, dob: f.dob, dogumTahmini: f.dogumTahmini, irk: f.irk, giris: f.giris,
      anne: anneId, baba: babaId, anneMetin: f.anne === DIS ? f.anneMetin : undefined, babaMetin: f.baba === DIS ? f.babaMetin : undefined, amac: (f.amac || undefined) as HayvanGirdi['amac'], lakt: (f.cins === 'D' && f.lakt ? f.lakt : undefined) as HayvanGirdi['lakt'],
      notlar: f.notlar, kupeGerekce: f.gerekce,
      alisFiyati: f.giris === 'Satın alındı' && f.alisFiyati.trim() ? sayi(f.alisFiyati) : undefined, alisTarihi: f.alisTarihi,
    }, a?.id);
    setK(false);
    if (r.hata) { setK(false); setHatalar({ genel: r.hata }); return; }
    let fotoHata: string | null = null;
    if (dosya && r.id) { setK(true); fotoHata = await y.fotoYukle(r.id, dosya); setK(false); }
    if (r.id && !a && f.cins === 'D' && f.lakt && sonDogumVar) {
      setK(true);
      const e1 = await y.uremeEkle(r.id, { olay: 'dogum', tarih: sonDogum, notlar: 'Hayvan eklenirken girilen son doğum' });
      const e2 = !e1 && f.lakt === 'Kuru' ? await y.uremeEkle(r.id, { olay: 'kuruya_cikarma', tarih: T, notlar: 'Hayvan eklenirken kuru olarak girildi' }) : null;
      setK(false);
      if (e1 || e2) fotoHata = 'son doğum kaydedilemedi (' + (e1 ?? e2) + '). Hayvanın sayfasından "Üreme kaydı" ile girebilirsiniz';
    }
    // e-Devlet'teki aşılar hayvanın aşı geçmişine yazılır (işletmenin aşı listesindeki türe bağlanarak)
    if (r.id && ed && edAsi && edYeniAsilar.length) {
      setK(true);
      let asiHata: string | null = null;
      for (const x of edYeniAsilar) {
        const tur = asiTuruBul(x.grup, veri.asiTurleri);
        asiHata = await y.asiKaydet({ turId: tur?.id, ad: tur?.ad ?? asiAdi(x.grup), tarih: x.tarih, hayvanIds: [r.id], notlar: 'e-Devlet kaydından' });
        if (asiHata) break;
      }
      setK(false);
      if (asiHata && !fotoHata) fotoHata = 'aşılar kaydedilemedi (' + asiHata + ')';
    }
    toast(fotoHata ? `Hayvan kaydedildi ama ${fotoHata.startsWith('son doğum') || fotoHata.startsWith('aşılar') ? fotoHata : 'fotoğraf yüklenemedi: ' + fotoHata}` : a ? 'Hayvan bilgileri güncellendi' : `${f.kupe.trim()} kaydedildi`);
    kapat();
    if (r.id) tamam?.(r.id);
  };

  const modSec = !a && !on && <Segmented big label="Kayıt şekli" value={mod} onChange={setMod} options={[{ v: 'tek', l: 'Tek hayvan' }, { v: 'toplu', l: 'Toplu kayıt' }]} />;
  if (eklenen) return <EksikTamamla eklenen={eklenen} kapat={kapat} />;
  if (modSec && mod === 'toplu') return (
    <BottomSheet open title="Hayvan ekle" onClose={kapat}>
      {modSec}
      <EdevletSuruIcerik bitti={(ids) => { if (ids.length) setEklenen(ids); else kapat(); }} />
    </BottomSheet>
  );

  return (
    <BottomSheet open title={a ? 'Hayvanı düzenle' : 'Hayvan ekle'} onClose={kapat}>
      {modSec}
      <div className="form">
        <KupeAlani deger={f.kupe} serbest={serbestEtkin} serbestZorunlu={f.kupeGecici} serbestDegis={setKupeSerbest}
          onChange={(v) => { setF({ ...f, kupe: v, kupeGecici: a?.kupeGecici && v.trim() && v.trim() !== a.kupe ? false : f.kupeGecici }); if (hatalar.kupe) setHatalar((h) => { const c = { ...h }; delete c.kupe; return c; }); }} hata={kupeUyari ?? hatalar.kupe} otomatikOdak={!a}
          ipucu={f.kupeGecici ? 'Geçici numara: istediğiniz gibi yazın (ör. G-12).' : undefined} />
        <KupeFotoDugmesi okundu={(okunan) => { const kupe = kupeNormal(okunan); setF((p) => ({ ...p, kupe, kupeGecici: false })); setKupeSerbest(false); if (kupeTam(kupe)) edevlettenGetir(kupe); }} />
        <button type="button" className="btn block" disabled={sorgu.durum === 'sorguluyor' || !kupeGecerli(f.kupe)} onClick={() => edevlettenGetir(f.kupe)}>
          <Landmark aria-hidden />{sorgu.durum === 'sorguluyor' ? "e-Devlet'ten sorgulanıyor…" : "e-Devlet'ten bilgileri getir"}</button>
        {sorgu.durum === 'hata' && sorgu.hata && <Note ton="warn" icon={CircleAlert}>{sorgu.hata}</Note>}
        {!edAcik && <button type="button" className="btn ghost sm" onClick={() => setEdAcik(true)}>e-Devlet'ten elle kopyala–yapıştır</button>}
        {edAcik && <EdevletDoldur kupe={f.kupe} uygula={(r) => { edUygula(r); setEdAcik(false); }} kapat={() => setEdAcik(false)} />}
        {ed && <Note icon={Check}>
          <b>e-Devlet'ten alınan bilgiler yazıldı:</b> {[ed.kupe, ed.dob && 'doğum ' + fmtD(ed.dob), ed.irk, ed.cins && (ed.cins === 'D' ? 'Dişi' : 'Erkek')].filter(Boolean).join(' • ')}. Lütfen kontrol edin.
        </Note>}
        {ed?.durum && !/^canl/i.test(ed.durum) && <Note ton="warn" icon={CircleAlert}>e-Devlet'te bu hayvanın durumu: <b>{ed.durum}</b>. Küpe numarasını kontrol edin.</Note>}
        {ed?.tur && !/s[ıi][gğ][ıi]r/i.test(ed.tur) && <Note ton="warn" icon={CircleAlert}>e-Devlet'te türü: <b>{ed.tur}</b>. Agrovia şimdilik yalnız sığırları takip eder.</Note>}
        {ed && edYeniAsilar.length > 0 && <div>
          <Anahtar etiket={`e-Devlet'teki aşıları da kaydet (${edYeniAsilar.length})`} alt="Hayvanın aşı geçmişine yazılır; sıradaki aşı zamanı buna göre hesaplanır." acik={edAsi} onChange={setEdAsi} />
          {edAsi && <ul className="edevlet-asi">{edYeniAsilar.map((x, i) => <li key={i}><span>{asiTuruBul(x.grup, veri.asiTurleri)?.ad ?? asiAdi(x.grup)}</span><span className="num">{fmtD(x.tarih)}</span></li>)}</ul>}
        </div>}
        <Anahtar etiket="Geçici numara (küpe henüz takılmadı)" acik={f.kupeGecici} onChange={(v) => setF({ ...f, kupeGecici: v, kupe: !v && !kupeSerbest ? trYap(f.kupe) : f.kupe })} />
        {kupeDegisti && <MetinAlani etiket="Küpe değişikliğinin nedeni" deger={f.gerekce} onChange={set('gerekce')} yerTutucu={a?.kupeGecici ? 'Kalıcı küpe takıldı' : 'Küpe düştü, yenisi takıldı'} ipucu="Eski numara küpe geçmişinde saklanır." />}
        <MetinAlani etiket="İsim (isteğe bağlı)" deger={f.isim} onChange={set('isim')} hata={isimUyari} yerTutucu="Sarıkız" />
        <div className="field"><span className="lbl">Cinsiyet</span>
          <Segmented big label="Cinsiyet" value={f.cins} onChange={(v) => setF({ ...f, cins: v, lakt: v === 'E' ? '' : f.lakt, amac: '' })} options={[{ v: 'D', l: 'Dişi' }, { v: 'E', l: 'Erkek' }]} />
        </div>
        <TarihAlani etiket="Doğum tarihi" deger={f.dob} onChange={set('dob')} hata={hatalar.dob} ipucu={`Kategori otomatik: ${kat}`} />
        <Anahtar etiket="Doğum tarihi tahmini" alt="Satın alınan hayvanda tam tarih bilinmiyorsa" acik={f.dogumTahmini} onChange={set('dogumTahmini')} />
        <IrkAlani key={irkAnahtar} deger={f.irk} onChange={set('irk')} />
        <div className="field"><span className="lbl">Nereden geldi?</span>
          <Segmented big label="Giriş" value={f.giris} onChange={set('giris')} options={[{ v: 'İşletmede doğdu', l: 'İşletmede doğdu' }, { v: 'Satın alındı', l: 'Satın alındı' }]} />
        </div>
        {f.giris === 'Satın alındı' && veri.isletme.rol !== 'personel' && <div className="grid2">
          <SayiAlani etiket="Alış fiyatı (isteğe bağlı)" birim="₺" deger={f.alisFiyati} onChange={set('alisFiyati')} hata={hatalar.alis} yerTutucu="45000" ipucu="Gelir-gidere gider olarak yazılır." />
          <TarihAlani etiket="Alış tarihi" deger={f.alisTarihi} onChange={set('alisTarihi')} min={f.dob} />
        </div>}
        <div className="field"><label htmlFor="anne">Anne (isteğe bağlı)</label>
          <select id="anne" className="inp" value={f.anne} onChange={(e) => set('anne')(e.target.value)}>
            <option value="">Bilinmiyor</option>
            <option value={DIS}>İşletme dışı (adını yazacağım)</option>
            {anneler.map((h) => <option key={h.id} value={h.id}>{kupeKisa(h.kupe)}{h.isim ? ' • ' + h.isim : ''}{h.yasam !== 'Aktif' ? ' (arşiv)' : ''}</option>)}
          </select>
        </div>
        {f.anne === DIS && <MetinAlani etiket="Annenin adı / küpe no" deger={f.anneMetin} onChange={set('anneMetin')} yerTutucu="Satıcının ineği, TR06 1234" />}
        <div className="field"><label htmlFor="baba">Baba (isteğe bağlı)</label>
          <select id="baba" className="inp" value={f.baba} onChange={(e) => set('baba')(e.target.value)}>
            <option value="">{tohumBaba ? `Tohumlama kaydından: ${tohumBaba}` : 'Bilinmiyor'}</option>
            <option value={DIS}>İşletme dışı / sperma adı (yazacağım)</option>
            {babalar.map((h) => <option key={h.id} value={h.id}>{kupeKisa(h.kupe)}{h.isim ? ' • ' + h.isim : ''}{h.yasam !== 'Aktif' ? ' (arşiv)' : ''}</option>)}
          </select>
          {!f.baba && tohumBaba && <span className="hint">Annenin tohumlama kaydındaki boğa adı kullanılır.</span>}
        </div>
        {f.baba === DIS && <MetinAlani etiket="Babanın adı / sperma kodu" deger={f.babaMetin} onChange={set('babaMetin')} yerTutucu="Mogul (7HO2211)" />}
        {hatalar.soy && <Note ton="warn" icon={CircleAlert}>{hatalar.soy}</Note>}
        <div className="field"><span className="lbl">Amaç</span>
          <Segmented label="Amaç" value={f.amac || '—'} onChange={(v) => set('amac')(v === '—' ? '' : v)}
            options={(f.cins === 'D' ? ['—', 'Süt', 'Damızlık'] : ['—', 'Besi', 'Damızlık']).map((v) => ({ v, l: v === '—' ? 'Belirtilmedi' : v }))} />
        </div>
        {f.cins === 'D' && yasAy >= 18 && <div className="field"><span className="lbl">Süt durumu</span>
          <Segmented label="Laktasyon" value={f.lakt || '—'} onChange={(v) => set('lakt')(v === '—' ? '' : v)} options={[{ v: '—', l: 'Doğurmadı' }, { v: 'Sağmal', l: 'Sağmal' }, { v: 'Kuru', l: 'Kuru' }]} />
          <span className="hint">İnekte doğum kaydı girildiğinde otomatik "Sağmal" olur.</span>
        </div>}
        {!a && f.cins === 'D' && f.lakt && <>
          <Anahtar etiket="Son doğum tarihini gireyim" alt="Laktasyon günü, boş gün ve tohumlama zamanı buna göre hesaplanır; girilmezse doğum kaydı olmadığı için düve gibi sayılabilir" acik={sonDogumVar} onChange={setSonDogumVar} />
          {sonDogumVar && <TarihAlani etiket="Son doğum tarihi (yaklaşık)" deger={sonDogum} onChange={setSonDogum} hata={hatalar.sonDogum} min={addDays(f.dob, 600)} />}
        </>}
        {!a && <div className="field"><span className="lbl">Fotoğraf (isteğe bağlı)</span>
          <div className="foto-sec">
            {onizleme ? <img src={onizleme} alt="Seçilen fotoğraf" /> : <span className="foto-bos" aria-hidden><Camera /></span>}
            <FotoDugmesi etiket={dosya ? 'Değiştir' : 'Fotoğraf çek / seç'} sec={setDosya} />
          </div>
          <span className="hint">Sonradan hayvanın sayfasından da ekleyebilir ya da değiştirebilirsiniz.</span>
        </div>}
        <MetinAlani etiket="Not (isteğe bağlı)" deger={f.notlar} onChange={set('notlar')} cokSatir />
        {hatalar.genel && <Note ton="danger" icon={CircleAlert}>{hatalar.genel}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/* ---------- Üreme olayı ---------- */
export const tedaviOzet = (t: { sutBitis?: Date }) => (t.sutBitis && t.sutBitis >= today() ? `süt bekleme ${nf(diffDays(today(), t.sutBitis))} gün` : '');

/** Irk: açılır liste; listede yoksa "Diğer" seçilip elle yazılır (bazı telefon tarayıcıları öneri listesini göstermiyor) */
function IrkAlani({ deger, onChange }: { deger: string; onChange: (v: string) => void }) {
  const [diger, setDiger] = useState(() => !!deger && !IRKLAR.includes(deger));
  return (
    <div className="field"><label htmlFor="irk">Irk</label>
      <select id="irk" className="inp" value={diger ? '__diger' : deger} onChange={(e) => {
        const v = e.target.value;
        if (v === '__diger') { setDiger(true); onChange(''); } else { setDiger(false); onChange(v); }
      }}>
        <option value="">Seçin (boş bırakılırsa Melez)</option>
        {IRKLAR.map((x) => <option key={x} value={x}>{x}</option>)}
        <option value="__diger">Diğer (kendim yazacağım)</option>
      </select>
      {diger && <input className="inp" aria-label="Irk adı" placeholder="Irk adını yazın" value={deger} onChange={(e) => onChange(e.target.value)} autoFocus />}
    </div>
  );
}

/** Kamera / galeri seçimi. Telefonda "Fotoğraf çek" veya "Galeriden seç" seçeneklerini sistem sunar. */
export function FotoDugmesi({ etiket, sec, sinif = 'btn', yalnizSimge, kamera }: { etiket: string; sec: (f: File) => void; sinif?: string; yalnizSimge?: boolean; kamera?: boolean }) {
  const id = useId();
  return (
    <label htmlFor={id} className={sinif} role="button" tabIndex={0} title={yalnizSimge ? etiket : undefined} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') (document.getElementById(id) as HTMLInputElement)?.click(); }}>
      <Camera aria-hidden />{yalnizSimge ? <span className="sr-only">{etiket}</span> : etiket}
      <input id={id} type="file" accept="image/*" capture={kamera ? 'environment' : undefined} className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) sec(f); e.target.value = ''; }} />
    </label>
  );
}

/**
 * Sürüm 3.84–3.86: yanlış veya iki kez girilmiş hayvanı kalıcı silme; işletme sahibi ve yönetici görür; silmeden önce kutuya "SİL" yazılır.
 * Sürüm 4.44: sayfanın altında açıkta durmaz; "Sürüden çıkar" penceresinin altından (arşivdeki hayvanda Arşivde kartından)
 * açılan pencerede gösterilir (vazgec verilir, alan baştan açıktır).
 */
export function HayvanSilAlani({ a, silindi, vazgec }: { a: Hayvan; silindi: () => void; vazgec?: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const [acik, setAcik] = useState(!!vazgec);
  const [yazi, setYazi] = useState('');
  const [is, setIs] = useState(false);
  const [hata, setHata] = useState('');
  const yavru = veri.hayvanlar.filter((h) => h.anne === a.id).length;
  const onay = yazi.trim().toLocaleUpperCase('tr') === 'SİL' || yazi.trim().toUpperCase() === 'SIL';
  if (!acik) return <button type="button" className="btn danger-outline block hayvan-sil-ac" onClick={() => setAcik(true)}><Trash2 aria-hidden />Kalıcı olarak sil</button>;
  return (
    <div className={'hayvan-sil' + (vazgec ? '' : ' card')} role="group" aria-label="Kalıcı olarak sil" ref={(e) => { if (!vazgec) e?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }}>
      <Note ton="danger" icon={CircleAlert}>
        <b>{a.kupe}{a.isim ? ' • ' + a.isim : ''}</b> ve ona ait süt, üreme, tedavi, aşı ve tartım kayıtları <b>kalıcı olarak silinir</b>, geri alınamaz.
        {yavru > 0 && <> Bu hayvan {yavru} hayvanın annesi olarak kayıtlı; önce onların anne bilgisini değiştirin.</>}
      </Note>
      <div className="field"><label htmlFor="sil-onay">Onaylamak için kutuya <b>SİL</b> yazın</label>
        <input id="sil-onay" className="inp" value={yazi} onChange={(e) => setYazi(e.target.value)} autoComplete="off" autoCapitalize="characters" placeholder="SİL" disabled={yavru > 0} /></div>
      {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
      <div className="grid2">
        <button type="button" className="btn" onClick={() => { if (vazgec) { vazgec(); return; } setAcik(false); setYazi(''); setHata(''); }} disabled={is}>Vazgeç</button>
        <button type="button" className="btn danger" disabled={is || yavru > 0 || !onay} onClick={async () => {
          setIs(true); const e = await y.hayvanSil(a.id); setIs(false);
          if (e) { setHata(e); return; }
          toast(`${a.kupe} kalıcı olarak silindi`); silindi();
        }}><Trash2 aria-hidden />{is ? 'Siliniyor…' : 'Sil'}</button>
      </div>
    </div>
  );
}
