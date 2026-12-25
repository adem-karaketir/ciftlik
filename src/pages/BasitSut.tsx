/**
 * Basit görünüm: süt yazma (Sürüm 5.25). Her ekranda tek soru: sabah → akşam → (ilaçlı inek varsa) ayrı sağıldı mı → doğru mu.
 * Kayıt ve çakışma kuralları süt formuyla aynıdır (yazSut, sutBirlestir). Buzağıya ayrılan süt, formdaki gibi son kayıttan önerilir.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Phone } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { sutOrtalama } from '../data/yaz';
import { beklemeAktif } from '../domain/hayvan';
import { hayvanAdi } from '../domain/kupeOku';
import { sutTuhaf } from '../domain/basit';
import { cakismaMi, formTekMi, gunOnceki, type SutOnceki } from '../domain/sutBirlestir';
import { addDays, isoD, L1, r1, today } from '../lib/format';
import { sayi, yaz } from '../components/form';
import { BasitBitti, BasitUst } from '../components/BasitParca';

type Adim = 'sabah' | 'aksam' | 'tek' | 'ilac' | 'kontrol' | 'bitti';
interface Form { gun: Date; tek: boolean; sabah: string; aksam: string; toplam: string; onay: boolean; onceki: SutOnceki | null; buzagi: number; oneri?: number }
const TUS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'sil'];
const litre = (n: number) => `${L1(n)} litre`;

function Tuslar({ deger, set, hata }: { deger: string; set: (v: string) => void; hata: string }) {
  const bas = (t: string) => {
    if (t === 'sil') return set(deger.slice(0, -1));
    if (t === ',') return deger && !deger.includes(',') ? set(deger + ',') : undefined;
    if (/,\d$/.test(deger) || deger.replace(',', '').length >= 5) return;
    set(deger === '0' ? t : deger + t);
  };
  const son = useRef(bas); son.current = bas;
  // Bilgisayarda klavyeyle de yazılır
  useEffect(() => {
    const k = (e: KeyboardEvent) => { const t = e.key === 'Backspace' ? 'sil' : e.key === '.' ? ',' : e.key; if (!e.ctrlKey && !e.metaKey && !e.altKey && TUS.includes(t)) { e.preventDefault(); son.current(t); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  return <>
    <div className="bst-sayi" role="status"><b className={deger ? '' : 'bos'}>{deger || '0'}</b>litre</div>
    {hata && <p className="bst-uyari" role="alert">{hata}</p>}
    <div className="bst-tus" role="group" aria-label="Rakamlar">{TUS.map((t) => <button key={t} type="button" className={t === 'sil' ? 'sil' : ''} aria-label={t === ',' ? 'virgül' : undefined} onClick={() => bas(t)}>{t === 'sil' ? 'Sil' : t}</button>)}</div>
  </>;
}

export default function BasitSut() {
  const { veri, yaz: y } = useVeri();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const T = today(), dunG = addDays(T, -1);
  const kayitVar = (g: Date) => veri.sut[isoD(g)];
  const formYap = (gun: Date): Form => {
    const k = kayitVar(gun);
    let son; for (let i = 1; i <= 7 && !son; i++) son = kayitVar(addDays(gun, -i));
    return { gun, tek: k ? formTekMi(k) : veri.isletme.ayar.sutTakip === 'hayvan' && veri.isletme.ayar.sagimSayisi === 1,
      sabah: k?.sabah ? yaz(k.sabah) : '', aksam: k?.aksam ? yaz(k.aksam) : '', toplam: k ? yaz(k.total) : '', onay: !!k?.ilacliOnay,
      onceki: gunOnceki(k), buzagi: k ? k.calf : son?.calf ?? 0, oneri: k || !son?.calf ? undefined : son.calf };
  };
  const [f, setF] = useState<Form | null>(() => (kayitVar(T) ? null : formYap(T)));
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const [yazilan, setYazilan] = useState<{ t: number; sabah: boolean; gun: Date } | null>(null);
  const sorulan = useRef<string[]>([]);

  const git = (a: Adim | '', yerine = false) => { setHata(''); nav('/sut' + (a ? '?adim=' + a : ''), { replace: yerine }); };
  const basla = (gun: Date, a?: Adim) => { const y0 = formYap(gun); setF(y0); setYazilan(null); git(a ?? (y0.tek ? 'tek' : 'sabah')); };

  const istenen = (sp.get('adim') ?? '') as Adim | '';
  if (istenen === 'bitti' && yazilan) {
    const d = kayitVar(addDays(yazilan.gun, -1)), once = d ? (yazilan.sabah ? d.sabah : d.total) : null;
    const fark = once ? r1(yazilan.t - once) : null, bugunMu = isoD(yazilan.gun) === isoD(T);
    return <BasitBitti tamam={() => nav('/', { replace: true })}><p>{bugunMu ? 'Bugün' : 'Dün'} {litre(yazilan.t)} süt.</p>
      {fark != null && <p className="bst-alt">{fark === 0 ? 'Bir gün öncesiyle aynı.' : `Bir gün önceye göre ${litre(Math.abs(fark))} ${fark > 0 ? 'fazla' : 'az'}.`}</p>}</BasitBitti>;
  }
  if (!f) {
    const k = kayitVar(T);
    if (!k) return <BasitUst baslik="Süt yaz" />;
    const tek = formTekMi(k);
    return <><BasitUst baslik="Bugünün sütü" />
      <div>{!tek && <><Satir ad="Sabah" d={k.sabah ? litre(k.sabah) : 'Yazılmadı'} /><Satir ad="Akşam" d={k.aksam ? litre(k.aksam) : 'Yazılmadı'} /></>}<Satir top ad="Toplam" d={litre(k.total)} /></div>
      <div className="bst-dip">
        {!tek && !k.aksam && <button className="bst-ana" onClick={() => basla(T, 'aksam')}>Akşam sütünü yaz</button>}
        {!tek && !k.sabah && <button className="bst-ana" onClick={() => basla(T, 'sabah')}>Sabah sütünü yaz</button>}
        <button className="bst-iki" onClick={() => basla(T)}>Yanlış yazmışım, düzelt</button></div></>;
  }

  const bugunMu = isoD(f.gun) === isoD(T);
  const sabah = r1(sayi(f.sabah)) || 0, aksam = r1(sayi(f.aksam)) || 0, toplam = f.tek ? r1(sayi(f.toplam)) || 0 : r1(sabah + aksam);
  const o = f.onceki, buzagi = o ? o.buzagi : r1(Math.min(f.buzagi, toplam));
  const ayr = { buzagi, harici: o?.harici ?? 0, dokulen: o?.dokulen ?? 0, ilacli: o?.ilacli ?? 0 };
  const tanka = r1(toplam - ayr.buzagi - ayr.harici - ayr.dokulen - ayr.ilacli);
  const ilacliL = veri.hayvanlar.filter((a) => a.yasam === 'Aktif' && beklemeAktif(a, f.gun));
  const ilacSor = ilacliL.length > 0 && ayr.ilacli === 0;
  // Adresten ya da geri tuşuyla veri olmadan ileri bir ekrana gelinirse baştan başlanır
  const ilk: Adim = f.tek ? 'tek' : 'sabah';
  const adim: Adim = !istenen || istenen === 'bitti' || ((istenen === 'kontrol' || istenen === 'ilac') && toplam <= 0) ? ilk : istenen;
  const geri = () => (adim === ilk ? nav('/') : nav(-1));
  const on = bugunMu ? '' : 'Dün ';
  const sonra = () => git(ilacSor ? 'ilac' : 'kontrol');

  if (adim === 'sabah' || adim === 'aksam' || adim === 'tek') {
    const alan = adim === 'tek' ? 'toplam' : adim;
    const devam = () => {
      // Kayıtlı bir sağım boşaltılamaz: sıfır yazılırsa da kayıt silinmez, sorulur
      if (!(r1(sayi(f[alan])) > 0)) { setHata('Önce kaç litre olduğunu yazın.'); return; }
      if (adim === 'sabah') git('aksam'); else sonra();
    };
    const dunYok = bugunMu && adim === ilk && !o && !kayitVar(dunG) && !!kayitVar(addDays(T, -2));
    const aksamBos = adim === 'aksam' && !f.aksam && sabah > 0, sabahBos = adim === 'sabah' && !f.sabah;
    return <><BasitUst key={adim} baslik={adim === 'tek' ? `${on || 'Bugün '}kaç litre süt oldu?` : `${on}${adim === 'sabah' ? (on ? 'sabah' : 'Sabah') : on ? 'akşam' : 'Akşam'} kaç litre?`} geri={geri} />
      <Tuslar deger={f[alan]} set={(v) => { setF({ ...f, [alan]: v }); setHata(''); }} hata={hata} />
      <div className="bst-dip"><button className="bst-ana" onClick={devam}>Devam</button>
        {aksamBos && <button className="bst-iki" onClick={sonra}>Akşam daha sağılmadı</button>}
        {sabahBos && (o?.aksam || new Date().getHours() >= 15) && <button className="bst-iki" onClick={() => git('aksam')}>Yalnız akşamı yazacağım</button>}
        {dunYok && <button className="bst-duz" onClick={() => basla(dunG)}>Dünün sütü yazılmamış, onu yaz</button>}</div></>;
  }
  if (adim === 'ilac') {
    const L = ilacliL.map((a) => hayvanAdi(a)).join(', ');
    return <><BasitUst baslik="Sütünü ayrı sağdınız mı?" geri={geri} />
      <p className="bst-cumle"><b>{L}</b> ilaç alıyor. {ilacliL.length > 1 ? 'Sütleri' : 'Sütü'} tanka dökülmez.</p>
      {hata && <p className="bst-uyari" role="alert">{hata}</p>}
      <div className="bst-dip"><button className="bst-ana" onClick={() => { setF({ ...f, onay: true }); git('kontrol'); }}>Evet, ayrı sağdım</button>
        {hata ? <button className="bst-iki" onClick={() => nav('/yardim')}><Phone aria-hidden />Yardım iste</button>
          : <button className="bst-iki" onClick={() => { setF({ ...f, onay: false }); setHata('Tanka karıştıysa o sütü vermeyin. Önce kooperatifinize ve veterinerinize haber verin. Süt daha yazılmadı.'); }}>Hayır, karıştı</button>}</div></>;
  }

  const dun = kayitVar(addDays(f.gun, -1)), yalnizSabah = !f.tek && !aksam;
  const kiyas = dun ? (yalnizSabah ? dun.sabah ?? 0 : dun.total) : yalnizSabah ? 0 : sutOrtalama(veri.sut, f.gun);
  const tankSonra = Math.max(0, veri.tank.litre) + tanka - (kayitVar(f.gun)?.sold ?? 0);
  const kaydet = async (onay?: string[]) => {
    if (bekle) return;
    let son: SutOnceki | null = null;
    setBekle(true); setHata('');
    const e = await y.sutKaydet({ tarih: f.gun, sabah: f.tek ? null : sabah, aksam: f.tek ? null : aksam, toplam, ...ayr, tek: f.tek, ilacliOnay: f.onay, not: o?.not ?? '',
      onceki: o, buzagiOneri: f.oneri, onay: onay ?? [], sorulan: (L) => { sorulan.current = L; }, kaydedilen: (g) => { son = g; } });
    setBekle(false);
    if (e) { setHata(e); return; }
    const s = son as SutOnceki | null;
    setYazilan({ t: s?.toplam ?? toplam, sabah: s ? !s.tek && !s.aksam && !!s.sabah : yalnizSabah, gun: f.gun });
    setF(null); git('bitti', true);
  };
  const cakisma = cakismaMi(hata);
  return <><BasitUst baslik="Doğru mu?" geri={geri} />
    <div>{!bugunMu && <p className="bst-alt">Dünün sütü</p>}
      {!f.tek && <><Satir ad="Sabah" d={sabah ? litre(sabah) : 'Yazılmadı'} /><Satir ad="Akşam" d={aksam ? litre(aksam) : 'Yazılmadı'} /></>}
      {toplam - tanka > 0.05 && <Satir ad="Tanka gitmeyen" d={litre(r1(toplam - tanka))} />}<Satir top ad="Toplam" d={litre(toplam)} /></div>
    {!cakisma && sutTuhaf(toplam, kiyas) && <p className="bst-uyari" role="alert">{dun ? `Bir gün önce ${yalnizSabah ? 'sabah ' : ''}${litre(kiyas)} yazılmış.` : `Her gün yaklaşık ${litre(kiyas)} oluyor.`} Bir daha bakın.</p>}
    {!cakisma && veri.tank.kapasite > 0 && tankSonra > veri.tank.kapasite + 0.5 && <p className="bst-uyari">Tankınız {litre(veri.tank.kapasite)} alıyor. Bununla {litre(tankSonra)} görünecek; verdiğiniz süt yazılmamış olabilir.</p>}
    {!cakisma && veri.inekSut.some((k) => k.tarih === isoD(f.gun) && k.litre != null) && <p className="bst-uyari">Bugün inekler tek tek de ölçülmüş. Yazdığınız toplam, onların toplamının yerine geçer.</p>}
    {hata && <p className="bst-uyari" role="alert">{hata}</p>}
    <div className="bst-dip">{cakisma ? <>
      <button className="bst-ana" onClick={() => { setF(null); git('', true); }}>Yazılı olan kalsın</button>
      <button className="bst-iki" disabled={bekle} onClick={() => void kaydet(sorulan.current)}>Benimkini yaz</button></>
      : <><button className="bst-ana" disabled={bekle} onClick={() => void kaydet()}>{bekle ? 'Yazılıyor…' : 'Evet, kaydet'}</button>
        <button className="bst-iki" disabled={bekle} onClick={() => git(ilk)}>Hayır, düzelt</button></>}</div></>;
}

const Satir = ({ ad, d, top }: { ad: string; d: string; top?: boolean }) => <div className={'bst-satir' + (top ? ' top' : '')}><span>{ad}</span><b>{d}</b></div>;
