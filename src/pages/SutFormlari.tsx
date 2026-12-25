/** Süt girişi formları: günün toplamı (tank) ve hayvan bazlı sağım (Sürüm 4.92'de Sut.tsx'ten ayrıldı) */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, CircleAlert, Copy, Info, ListOrdered, Milk, Syringe } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { sutOrtalama } from '../data/yaz';
import { beklemeAktif } from '../domain/hayvan';
import { gunHesapla, ilacliMi, sagimAdi, sagimOlcumleri, sagimOzeti, sagmallar, varsayilanSagim, type Sagim } from '../domain/inekSut';
import { cakismaMi, formTekMi, gunOnceki, olcumBirlestir, type SutOnceki } from '../domain/sutBirlestir';
import { kupeKisa, hayvanAdi } from '../domain/kupeOku';
import { addDays, fmtDs, isoD, L1, nf, r1, today } from '../lib/format';
import { SutGunSil } from '../components/SutGunSil';
import { LitreKutusu, TusTakimi } from '../components/SutTuslari';
import { BottomSheet } from '../components/BottomSheet';
import { Anahtar, MetinAlani, SayacSatiri, SayiAlani, TarihAlani, sayi, yaz } from '../components/form';
import { EmptyState, Note, Segmented } from '../components/ui';

/** Kayıttan sonra gösterilen miktar formdaki değil, gerçekten yazılmış olandır; başka telefonun kaydıyla birleştiyse söylenir */
const birlesti = (form: number, yazilan: number) => (Math.abs(form - yazilan) > 0.05 ? ' (başka telefondan girilenle birleşti)' : '');

const yaz0 = (n: number | null | undefined) => (n ? yaz(n) : '');

/** Kayıt hatası; başka telefonla çakışmada iki seçenek sunar (Sürüm 4.92) */
function KayitHatasi({ mesaj, kaydediliyor, goster, benimki }: { mesaj?: string; kaydediliyor: boolean; goster: () => void; benimki: () => void }) {
  // Kaydet düğmesi ekrana yapışıktır; uyarı uzun formda aşağıda kalıp görünmeyebilir
  const kutu = useRef<HTMLDivElement>(null);
  useEffect(() => { if (mesaj) kutu.current?.scrollIntoView({ block: 'center' }); }, [mesaj]);
  if (!mesaj) return null;
  if (!cakismaMi(mesaj)) return <div ref={kutu}><Note ton="danger" icon={CircleAlert}>{mesaj}</Note></div>;
  return (
    <div ref={kutu} className="kapasite-onay" role="alert">
      <Note ton="warn" icon={CircleAlert}>{mesaj}</Note>
      <div className="grid2">
        <button type="button" className="btn block" onClick={goster}>Kayıtlı olanı göster</button>
        <button type="button" className="btn block" onClick={benimki} disabled={kaydediliyor}>Benimkini yaz</button>
      </div>
    </div>
  );
}

/* ---------- Süt ekle / düzenle ---------- */
export function SutFormu({ tarih0, kapat, olcumNotu }: { tarih0: Date; kapat: () => void; olcumNotu?: { gun: string; hayvanaGec: () => void } }) {
  const { veri, yaz: y } = useVeri();
  const { toast, skin } = useApp();
  /** Kehribar (Sürüm 5.20): aynı alanlar yan yana büyük kutularda, tuşlar ekranda; hesap ve kayıt değişmez */
  const tuslu = skin === 'kehribar';
  const [tusAcik, setTusAcik] = useState(false);
  /** imleç Sabah kutusunda: Akşam boşsa sarı düğme önce oraya geçirir */
  const [sabahta, setSabahta] = useState(false);
  const buyuk = useRef<HTMLDivElement>(null);
  const [secenek, setSecenek] = useState(false);
  const kutu = useRef<HTMLInputElement | null>(null);
  const T = today();
  const [tarih, setTarih] = useState(tarih0);
  const kayit = veri.sut[isoD(tarih)];
  const sonKayit = useMemo(() => { for (let i = 1; i <= 7; i++) { const g = veri.sut[isoD(addDays(tarih, -i))]; if (g) return g; } return null; }, [veri.sut, tarih]);
  const ilk = () => ({
    tek: kayit ? formTekMi(kayit) : veri.isletme.ayar.sutTakip === 'hayvan' && veri.isletme.ayar.sagimSayisi === 1,
    sabah: yaz(kayit?.sabah), aksam: yaz(kayit?.aksam), toplam: yaz(kayit?.total),
    // Sürüm 4.15: 0 olan ayrım alanları boş gelir (önce 0'ı silmek gerekmesin); boş = 0
    buzagi: yaz0(kayit ? kayit.calf : sonKayit?.calf), harici: yaz0(kayit?.ext), dokulen: yaz0(kayit?.dokulen), ilacli: yaz0(kayit?.ilacli),
    onay: !!kayit?.ilacliOnay, not: kayit?.not ?? '',
  });
  const [f, setF] = useState(ilk);
  /** Sürüm 4.92: formun açılırken gösterdiği kayıt; yalnız bundan farklı alanlar yazılır (ekran bu arada yenilense de değişmez) */
  const basla = () => ({ onceki: gunOnceki(kayit), buzagiOneri: kayit || !sonKayit?.calf ? undefined : sonKayit.calf });
  const [bas, setBas] = useState(basla);
  // Tarih değişince o günün kaydı (varsa) forma gelir
  const tarihKey = isoD(tarih);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { setF(ilk()); setBas(basla()); setHatalar({}); setOnay([]); }, [tarihKey]);
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [kaydediliyor, setK] = useState(false);
  const set = (k: keyof typeof f) => (v: string | boolean) => setF({ ...f, [k]: v });

  // Miktarlar veritabanı gibi 0,1 L'ye yuvarlanıp toplanır: ekranda görünen, yazılanla aynıdır (Sürüm 4.97)
  const sabah = r1(sayi(f.sabah)), aksam = r1(sayi(f.aksam));
  const toplam = r1(f.tek ? sayi(f.toplam) : sabah + aksam);
  const ayr = { buzagi: r1(sayi(f.buzagi)), harici: r1(sayi(f.harici)), dokulen: r1(sayi(f.dokulen)), ilacli: r1(sayi(f.ilacli)) };
  const ayrToplam = ayr.buzagi + ayr.harici + ayr.dokulen + ayr.ilacli;
  const tanka = toplam - ayrToplam;
  const ort = sutOrtalama(veri.sut, tarih);
  const bekleyenler = veri.hayvanlar.filter((a) => a.yasam === 'Aktif' && beklemeAktif(a, tarih));
  const tuhaf = ort > 0 && toplam > 0 && (toplam > ort * 1.5 || toplam < ort * 0.5);
  // Sürüm 4.13: kayıttan sonra tank kapasiteyi aşacaksa bir kez onay istenir
  const tankSonra = Math.max(0, veri.tank.litre) + (Number.isFinite(tanka) ? tanka : 0) - (kayit?.sold ?? 0);
  const kapasiteAsar = veri.tank.kapasite > 0 && tankSonra > veri.tank.kapasite + 0.5;
  const dunK = veri.sut[isoD(addDays(tarih, -1))];
  /** Kullanıcının bu formda görüp "Benimkini yaz" dediği değişiklikler; sorulan: şu an ekranda sorulanlar */
  const [onay, setOnay] = useState<string[]>([]);
  const sorulan = useRef<string[]>([]);
  /** Kayıtlı bir sağım boşaltılırsa kayıt silinmez; kullanıcı uyarılır */
  const bosUyari = (onceki: number | null | undefined, v: string) => (onceki != null && onceki > 0 && v.trim() === '' ? 'Boş bırakılırsa bu sağım kaydedilmez.' : undefined);

  const kaydet = async (kapasiteOnay = false, benimki?: string[]) => {
    const h: Record<string, string> = {};
    const gecersiz = (v: number) => Number.isNaN(v) || v < 0;
    if (f.tek) { if (gecersiz(toplam) || toplam <= 0) h.toplam = 'Günün toplam sütünü girin.'; }
    else {
      if (gecersiz(sabah)) h.sabah = 'Geçerli bir sayı girin.';
      if (gecersiz(aksam)) h.aksam = 'Geçerli bir sayı girin.';
      if (!h.sabah && !h.aksam && toplam <= 0) h.sabah = 'Sabah veya akşam sütünü girin.';
    }
    (['buzagi', 'harici', 'dokulen', 'ilacli'] as const).forEach((k) => { if (gecersiz(ayr[k])) h[k] = 'Geçerli bir sayı girin.'; });
    if (!Object.keys(h).length && ayrToplam > toplam) h.buzagi = `Ayrılan süt toplamı (${nf(ayrToplam)} L) günün sütünden (${nf(toplam)} L) fazla olamaz.`;
    if (!Object.keys(h).length && bekleyenler.length && ayr.ilacli === 0 && !f.onay) h.onay = 'İlaçlı sütü girin ya da ayrı sağdığınızı onaylayın.';
    if (tarih > T) h.tarih = 'İleri bir tarihe süt girilemez.';
    // Sürüm 4.40: kapasite uyarısı ayrı "Yine de kaydet" düğmesiyle onaylanır (Kaydet'e ikinci kez basmak onay sayılmaz)
    if (!Object.keys(h).length && kapasiteAsar && !kapasiteOnay)
      h.kapasite = `Bu kayıtla tankta ${nf(tankSonra)} L süt görünecek; tank kapasiteniz ${nf(veri.tank.kapasite)} L. Teslimat girmeyi unutmuş olabilirsiniz.`;
    setHatalar(h);
    if (Object.keys(h).length) return;
    if (benimki) setOnay(benimki);
    let son: SutOnceki | null = null;
    setK(true);
    const hata = await y.sutKaydet({ tarih, sabah: f.tek ? null : sabah, aksam: f.tek ? null : aksam, toplam, ...ayr, tek: f.tek, ilacliOnay: f.onay, not: f.not, ...bas, onay: benimki ?? onay, sorulan: (L) => { sorulan.current = L; }, kaydedilen: (g) => { son = g; } });
    setK(false);
    if (hata) { setHatalar({ genel: hata }); return; }
    const s = son as SutOnceki | null, st = s ? s.toplam : toplam, sk = s ? s.toplam - s.buzagi - s.harici - s.dokulen - s.ilacli : tanka;
    toast(`${fmtDs(tarih)} sütü kaydedildi: ${L1(st)} L, tanka ${L1(sk)} L${birlesti(toplam, st) || birlesti(tanka, sk)}`);
    kapat();
  };

  const sekil = <Segmented big label="Giriş şekli" value={f.tek ? 'tek' : 'iki'} onChange={(v) => set('tek')(v === 'tek')} options={[{ v: 'iki', l: 'Sabah + akşam' }, { v: 'tek', l: 'Günlük toplam' }]} />;
  const ozet = (
    <div className="ozet num" aria-live="polite">
      <div><span>Toplam süt</span><b>{L1(toplam)} L</b></div>
      {/* Sürüm 4.40: süt girilmeden "−11 L" kırmızı görünmez */}
      <div><span>Tanka giden</span><b className={toplam > 0 && tanka < 0 ? 'neg' : ''}>{toplam > 0 ? `${L1(tanka)} L` : '—'}</b></div>
    </div>
  );
  const aksamaGec = tuslu && tusAcik && sabahta && !f.tek && sabah > 0 && f.aksam.trim() === '';
  const farkDun = dunK && !f.tek && sabah > 0 && aksam > 0 ? r1(toplam - dunK.total) : null;
  const uyariSatiri = toplam > 0 && tanka < 0 ? 'Ayrılan süt toplamdan fazla' : tuhaf && (f.tek || (sabah > 0 && aksam > 0)) ? 'Her günkünden çok farklı, bir bakın' : null;
  const tuslusu = (
    <div className="tk-toplam" aria-live="polite"><span>Tanka giden <b className="num">{toplam > 0 ? L1(Math.max(0, tanka)) : '0'} L</b></span>
      {uyariSatiri ? <small className="k">{uyariSatiri}</small> : farkDun != null && <small>{farkDun === 0 ? 'Dünle aynı' : `Dünden ${L1(Math.abs(farkDun))} L ${farkDun < 0 ? 'az' : 'fazla'}`}</small>}
      {!uyariSatiri && farkDun == null && dunK && dunK.sabah == null && !f.tek && <small>Dün {L1(dunK.total)} L</small>}</div>
  );
  const gunAdi = isoD(tarih) === isoD(T) ? 'Bugün' : isoD(tarih) === isoD(addDays(T, -1)) ? 'Dün' : fmtDs(tarih);
  const gunSec = (
    <div className="tk-gun"><button type="button" className="icon-btn" aria-label="Önceki gün" onClick={() => setTarih(addDays(tarih, -1))}><ChevronLeft aria-hidden /></button>
      <label><span>{gunAdi}</span><input type="date" aria-label="Tarih" value={isoD(tarih)} max={isoD(T)} onClick={(e) => { try { e.currentTarget.showPicker?.(); } catch { /* telefon kendisi açar */ } }}
        onChange={(e) => { if (e.target.value) setTarih(new Date(e.target.value + 'T00:00')); }} /></label>
      {tarih < T && <button type="button" className="icon-btn" aria-label="Sonraki gün" onClick={() => setTarih(addDays(tarih, 1))}><ChevronRight aria-hidden /></button>}</div>
  );
  const kaydetDugmesi = aksamaGec ? <button type="button" className="btn primary block" onMouseDown={(e) => e.preventDefault()} onClick={() => buyuk.current?.querySelectorAll<HTMLInputElement>('[data-litre]')[1]?.focus()}>Akşama geç</button>
    : <button className="btn primary block" onClick={() => { setTusAcik(false); kutu.current?.blur(); void kaydet(); }} disabled={kaydediliyor}><Check aria-hidden />{kaydediliyor ? 'Kaydediliyor…' : 'Kaydet'}</button>;
  return (
    <BottomSheet open title={tuslu ? (kayit ? 'Süt düzelt' : 'Süt yaz') : kayit ? 'Süt kaydını düzenle' : 'Süt ekle'} onClose={kapat} tam={tuslu} sag={tuslu && gunSec}>
      <div className={'form' + (tuslu ? ' tuslu' : '')} onFocusCapture={tuslu ? (e) => {
        const t = e.target; if (!(t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement)) return;
        const litre = t instanceof HTMLInputElement && 'litre' in t.dataset; if (litre) kutu.current = t; setTusAcik(litre); setSabahta(litre && t === buyuk.current?.querySelector('[data-litre]'));
      } : undefined}>
        {!tuslu ? <TarihAlani etiket="Tarih" deger={tarih} onChange={setTarih} hata={hatalar.tarih} ipucu={kayit ? 'Bu günün kaydı var; değişiklikleri kaydedince güncellenir.' : undefined} />
          : hatalar.tarih && <span className="err" role="alert"><CircleAlert aria-hidden />{hatalar.tarih}</span>}
        <SutGunSil key={tarihKey} tarih={tarih} bitti={kapat} />
        {olcumNotu && <Note icon={Info}>İnek inek ölçüm günü <b>{olcumNotu.gun}</b>. Bugün yalnız günün toplamını girmeniz yeterli.
          <button type="button" className="linkbtn" style={{ display: 'flex', marginTop: 6 }} onClick={olcumNotu.hayvanaGec}>Yine de inek inek gir</button></Note>}
        {veri.inekSut.some((k) => k.tarih === tarihKey && k.litre != null) && <Note ton="warn" icon={Info}>Bu günün hayvan bazlı ölçümleri var. Buradan girilen toplam günün toplamının yerine geçer; ineklerin ölçümleri silinmez.</Note>}
        {!tuslu && sekil}
        {tuslu ? <>
          <div ref={buyuk} className={'lk-buyuk' + (f.tek ? ' tek' : '')}>
            {f.tek
              ? <LitreKutusu etiket="Günün toplam sütü" deger={f.toplam} onChange={set('toplam')} hata={hatalar.toplam} otomatikOdak ipucu={dunK ? `Dün ${L1(dunK.total)} L` : undefined} uyari={bosUyari(kayit?.total, f.toplam)} />
              : <>
                <LitreKutusu etiket="Sabah" deger={f.sabah} onChange={set('sabah')} hata={hatalar.sabah} otomatikOdak ipucu={dunK?.sabah != null ? `Dün ${L1(dunK.sabah)} L` : undefined} uyari={bosUyari(kayit?.sabah, f.sabah)} />
                <LitreKutusu etiket="Akşam" deger={f.aksam} onChange={set('aksam')} hata={hatalar.aksam} ipucu={dunK?.aksam != null ? `Dün ${L1(dunK.aksam)} L` : undefined} uyari={bosUyari(kayit?.aksam, f.aksam)} />
              </>}
          </div>
          <div className="tk-ara"><span className="lbl-ara">Tanka gitmeyen süt</span><button type="button" className="linkbtn" aria-expanded={secenek} onClick={() => { setSecenek(!secenek); setTusAcik(false); }}>Diğer seçenekler</button></div>
          <div className="lk-kucuk">
            <LitreKutusu etiket="Buzağı" deger={f.buzagi} onChange={set('buzagi')} hata={hatalar.buzagi} />
            <LitreKutusu etiket="Ev" deger={f.harici} onChange={set('harici')} hata={hatalar.harici} />
            <LitreKutusu etiket="Dökülen" deger={f.dokulen} onChange={set('dokulen')} hata={hatalar.dokulen} />
            <LitreKutusu etiket="İlaçlı" deger={f.ilacli} onChange={set('ilacli')} hata={hatalar.ilacli} />
          </div>
          {bekleyenler.length > 0 && ayr.ilacli === 0 && <button type="button" role="checkbox" aria-checked={f.onay} className={'tk-ayir' + (hatalar.onay && !f.onay ? ' uyar' : '')} onMouseDown={(e) => e.preventDefault()} onClick={() => { setF({ ...f, onay: !f.onay }); setHatalar({}); }}>
            <span className="tk-kutu" aria-hidden><Check /></span><span>{bekleyenler.map((a) => hayvanAdi(a)).join(', ')} ilaçlı. Sütünü ayrı sağdım, tanka katmadım.</span></button>}
          {hatalar.onay && <span className="err" role="alert"><CircleAlert aria-hidden />{hatalar.onay}</span>}
          {(secenek || f.not) && <div className="tk-secenek">{sekil}<MetinAlani etiket="Not (isteğe bağlı)" deger={f.not} onChange={set('not')} cokSatir /></div>}
        </> : <>
        {/* Satır sayaçları (− / rakam / +) her görünümde (sahibin isteği, 15.12.2026); hesap ve kayıt yukarıdaki tek mantıktan */}
        <div className="v2-grup-kutu sayaclar">
          {f.tek
            ? <SayacSatiri etiket="Günün toplam sütü" deger={f.toplam} onChange={set('toplam')} hata={hatalar.toplam} otomatikOdak ipucu={dunK ? `Dün: ${L1(dunK.total)} L` : undefined} uyari={bosUyari(kayit?.total, f.toplam)} />
            : <>
              <SayacSatiri etiket="Sabah" deger={f.sabah} onChange={set('sabah')} hata={hatalar.sabah} otomatikOdak ipucu={dunK?.sabah != null ? `Dün: ${L1(dunK.sabah)} L` : undefined} uyari={bosUyari(kayit?.sabah, f.sabah)} />
              <SayacSatiri etiket="Akşam" deger={f.aksam} onChange={set('aksam')} hata={hatalar.aksam} ipucu={dunK?.aksam != null ? `Dün: ${L1(dunK.aksam)} L` : undefined} uyari={bosUyari(kayit?.aksam, f.aksam)} />
            </>}
        </div>
        <div className="lbl-ara">Tanka gitmeyen süt</div>
        <div className="v2-grup-kutu sayaclar">
          <SayacSatiri etiket="Buzağılara" deger={f.buzagi} onChange={set('buzagi')} hata={hatalar.buzagi} ipucu={dunK?.calf ? `Dün: ${L1(dunK.calf)} L` : undefined} />
          <SayacSatiri etiket="Ev / harici" deger={f.harici} onChange={set('harici')} hata={hatalar.harici} />
          <SayacSatiri etiket="Dökülen" deger={f.dokulen} onChange={set('dokulen')} hata={hatalar.dokulen} />
          <SayacSatiri etiket="İlaçlı süt" deger={f.ilacli} onChange={set('ilacli')} hata={hatalar.ilacli} ipucu="Tanka katılmaz" />
          </div>
        </>}
        {!tuslu && bekleyenler.length > 0 && <>
          <Note ton="warn" icon={Syringe}><b>Bekleme süresindeki inekler: </b>{bekleyenler.map((a) => hayvanAdi(a)).join(', ')}. Sütleri tanka katılmamalı.</Note>
          {ayr.ilacli === 0 && <Anahtar etiket="Bu ineklerin sütünü ayrı sağdım, yukarıdaki toplama katmadım" acik={f.onay} onChange={(v) => setF({ ...f, onay: v })} />}
          {hatalar.onay && <span className="err" role="alert"><CircleAlert aria-hidden />{hatalar.onay}</span>}
        </>}
        {!tuslu && ozet}
        {!tuslu && tuhaf && <Note ton="warn" icon={CircleAlert}>Bu miktar son 7 günün ortalamasından ({nf(ort)} L) çok farklı. Doğru girdiğinizden emin olun.</Note>}
        {!tuslu && <MetinAlani etiket="Not (isteğe bağlı)" deger={f.not} onChange={set('not')} cokSatir />}
        <KayitHatasi mesaj={hatalar.genel} kaydediliyor={kaydediliyor} goster={() => { setF(ilk()); setBas(basla()); setHatalar({}); setOnay([]); }} benimki={() => void kaydet(true, [...onay, ...sorulan.current])} />
        {hatalar.kapasite && <div className="kapasite-onay" role="alert">
          <Note ton="warn" icon={CircleAlert}>{hatalar.kapasite}</Note>
          <div className="grid2">
            <button type="button" className="btn block" onClick={() => setHatalar({})}>Vazgeç, düzelteyim</button>
            <button type="button" className="btn block" onClick={() => void kaydet(true)} disabled={kaydediliyor}>Yine de kaydet</button>
          </div>
        </div>}
        {tuslu ? <div className="tuslu-alt">{tuslusu}{tusAcik && <TusTakimi kutu={kutu} />}{kaydetDugmesi}</div> : kaydetDugmesi}
      </div>
    </BottomSheet>
  );
}

/* ---------- Hayvan bazlı sağım girişi (Bölüm 25.2) ---------- */
export function HayvanSutFormu({ tarih0, kapat, topluyaGec, siraAc }: { tarih0: Date; kapat: () => void; topluyaGec: (d: Date) => void; siraAc?: () => void }) {
  const { veri, yaz: y } = useVeri();
  const { toast } = useApp();
  const T = today();
  const [tarih, setTarih] = useState(tarih0);
  const tekSagim = veri.isletme.ayar.sagimSayisi === 1;
  const [sagim, setSagim] = useState<Sagim>(() => varsayilanSagim(veri.isletme.ayar.sagimSayisi));
  const tKey = isoD(tarih);
  const sira = veri.isletme.ayar.sagimSirasi;
  const inekler = useMemo(() => sagmallar(veri.hayvanlar, tarih, sira), [veri.hayvanlar, tarih, sira]);
  const mevcut = veri.sut[tKey];
  // Dünkü aynı sağım: alanın içinde gri öneri
  const dun = useMemo(() => sagimOlcumleri(veri.inekSut, addDays(tarih, -1), sagim), [veri.inekSut, tarih, sagim]);
  const ilk = (t: Date, sg: Sagim) => {
    const m = sagimOlcumleri(veri.inekSut, t, sg);
    const d: Record<string, string> = {};
    sagmallar(veri.hayvanlar, t, sira).forEach((a) => { d[a.id] = m.has(a.id) ? yaz(m.get(a.id)!) : ''; });
    return d;
  };
  const [deg, setDeg] = useState<Record<string, string>>(() => ilk(tarih0, sagim));
  /** Sürüm 4.92: formun açılırken gösterdiği değerler. Boş kalan kutu "sil" sayılmaz; yalnız değiştirilen ölçüm yazılır. */
  const isaretler = (t: Date, sg: Sagim) => { const m = new Map<string, boolean>(), g = isoD(t); veri.inekSut.forEach((x) => { if (x.tarih === g && x.sagim === sg && x.litre != null) m.set(x.hayvanId, x.ilacli); }); return m; };
  const [bas, setBas] = useState(() => ({ deg, ilacli: isaretler(tarih0, sagim), gun: gunOnceki(veri.sut[isoD(tarih0)]) }));
  const [onayL, setOnayL] = useState<string[]>([]);
  const sorulan = useRef<string[]>([]);
  const ayrIlk = (t: Date) => { const g = veri.sut[isoD(t)]; return { buzagi: yaz(g?.calf ?? null), harici: yaz(g?.ext ?? null), dokulen: yaz(g?.dokulen ?? null), onay: !!g?.ilacliOnay, not: g?.not ?? '' }; };
  const [ayr, setAyr] = useState(() => ayrIlk(tarih0));
  const [hatalar, setHatalar] = useState<Record<string, string>>({});
  const [k, setK] = useState(false);
  // Tarih veya sağım değişince o güne/sağıma ait kayıtlar aynı anda forma gelir (eski değer bir an bile görünmez)
  const sec = (t: Date, sg: Sagim) => {
    if (isoD(t) !== tKey) setAyr(ayrIlk(t));
    const d = ilk(t, sg);
    setTarih(t); setSagim(sg); setDeg(d); setHatalar({}); setOnayL([]);
    setBas((b) => ({ deg: d, ilacli: isaretler(t, sg), gun: isoD(t) !== tKey ? gunOnceki(veri.sut[isoD(t)]) : b.gun }));
  };
  const alanlar = useRef<(HTMLInputElement | null)[]>([]);

  const litre: Record<string, number | null> = {};
  inekler.forEach((a) => { const v = (deg[a.id] ?? '').trim(); litre[a.id] = v === '' ? null : r1(sayi(v, NaN)); });
  const oz = sagimOzeti(inekler, Object.fromEntries(Object.entries(litre).map(([i, v]) => [i, v != null && Number.isNaN(v) ? null : v])), tarih);
  const olcumler = inekler.map((a) => ({ hayvanId: a.id, litre: litre[a.id] != null && !Number.isNaN(litre[a.id]!) ? litre[a.id] : null, ilacli: ilacliMi(a, tarih), onceki: bas.deg[a.id] ? sayi(bas.deg[a.id]) : null, ilacliOnceki: bas.ilacli.get(a.id) ?? null }));
  const gt = gunHesapla(veri.inekSut, olcumBirlestir(veri.inekSut, tarih, sagim, olcumler, () => true).kayitlar, tarih, sagim, mevcut, true);
  const ay = { buzagi: r1(sayi(ayr.buzagi)), harici: r1(sayi(ayr.harici)), dokulen: r1(sayi(ayr.dokulen)) };
  const tankaGun = gt.toplam - ay.buzagi - ay.harici - ay.dokulen - gt.ilacli;
  const ilacliInekler = inekler.filter((a) => ilacliMi(a, tarih));
  const bosDun = inekler.filter((a) => !deg[a.id] && dun.has(a.id)).length;

  const ileri = (i: number) => { const n = alanlar.current[i + 1]; if (n) { n.focus(); n.select(); } else alanlar.current[i]?.blur(); };
  const kaydet = async (benimki?: string[]) => {
    const h: Record<string, string> = {};
    inekler.forEach((a) => { const v = litre[a.id]; if (v != null && (Number.isNaN(v) || v < 0)) h[a.id] = 'Geçerli bir sayı girin.'; else if (v != null && v > 60) h[a.id] = 'Bir sağımda 60 L\'den fazla olamaz; kontrol edin.'; });
    (['buzagi', 'harici', 'dokulen'] as const).forEach((x) => { if (Number.isNaN(ay[x]) || ay[x] < 0) h[x] = 'Geçerli bir sayı girin.'; });
    if (!Object.keys(h).length && oz.olculen === 0 && !veri.inekSut.some((r) => r.tarih === tKey && r.sagim === sagim)) h.genel = 'En az bir ineğin sütünü girin.';
    if (!Object.keys(h).length && ay.buzagi + ay.harici + ay.dokulen + gt.ilacli > gt.toplam) h.buzagi = `Ayrılan süt (${nf(ay.buzagi + ay.harici + ay.dokulen + gt.ilacli)} L) günün sütünden (${nf(gt.toplam)} L) fazla olamaz.`;
    if (!Object.keys(h).length && ilacliInekler.length && !ayr.onay) h.onay = 'İlaçlı ineklerin sütünü ayrı tuttuğunuzu onaylayın.';
    if (tarih > T) h.tarih = 'İleri bir tarihe süt girilemez.';
    setHatalar(h);
    if (Object.keys(h).length) return;
    if (benimki) setOnayL(benimki);
    let son: { olculen: number; toplam: number } | null = null;
    setK(true);
    const e = await y.inekSutKaydet({ tarih, sagim, olcumler, ...ay, ilacliOnay: ayr.onay, not: ayr.not, onceki: bas.gun, onay: benimki ?? onayL, sorulan: (L) => { sorulan.current = L; },
      kaydedilen: (_g, K = []) => { const m = sagimOlcumleri(K, tarih, sagim); son = { olculen: m.size, toplam: [...m.values()].reduce((a, x) => a + x, 0) }; } });
    setK(false);
    if (e) { setHatalar({ genel: e }); return; }
    const s = (son as { olculen: number; toplam: number } | null) ?? oz;
    toast(`${fmtDs(tarih)} ${sagimAdi(sagim)} sütü kaydedildi: ${s.olculen} inek, ${L1(s.toplam)} L${birlesti(oz.toplam, s.toplam)}`);
    kapat();
  };

  return (
    <BottomSheet open title="Süt ekle – hayvan bazlı" onClose={kapat}>
      <div className="form">
        <TarihAlani etiket="Tarih" deger={tarih} onChange={(t) => sec(t, sagim)} hata={hatalar.tarih} />
        <SutGunSil key={tKey} tarih={tarih} bitti={kapat} />
        {!tekSagim && <Segmented big label="Sağım" value={sagim} onChange={(v) => sec(tarih, v)} options={[{ v: 'sabah', l: 'Sabah' }, { v: 'aksam', l: 'Akşam' }]} />}
        {gt.toplu && <Note ton="warn" icon={Info}>{gt.toplu.ad} kayıtlı miktar <b>{L1(gt.toplu.kayitli)} L</b>. İneklerin ölçümü kaydedilirse yerine <b>{L1(gt.toplu.yeni ?? 0)} L</b> geçer; kaydederken size sorulur.</Note>}
        {gt.ilacliDusen && <Note ton="warn" icon={Syringe}>Bu gün için ayrılmış ilaçlı süt <b>{L1(gt.ilacliDusen.kayitli)} L</b>. İneklerin ölçümü kaydedilirse <b>{L1(gt.ilacliDusen.yeni ?? 0)} L</b> olur, kalanı tanka gider; kaydederken size sorulur.</Note>}
        {!inekler.length ? <EmptyState icon={Milk} title="Sağmal inek yok" text="Süt durumu Sağmal olan aktif inek bulunamadı. Günün toplamını girebilirsiniz." /> : <>
          <div className="row-between">
            <span className="lbl-ara" style={{ margin: 0 }}><ListOrdered aria-hidden />Sağmal inekler ({inekler.length}){siraAc && <button type="button" className="linkbtn" style={{ marginLeft: 8 }} onClick={siraAc}>Sırayı değiştir</button>}</span>
            {bosDun > 0 && <button className="linkbtn" onClick={() => setDeg((d) => { const n = { ...d }; inekler.forEach((a) => { if (!n[a.id] && dun.has(a.id)) n[a.id] = yaz(dun.get(a.id)!); }); return n; })}><Copy aria-hidden />Boşları dünküyle doldur ({bosDun})</button>}
          </div>
          <ul className="isut" aria-label="İneklerin sütü">
            {inekler.map((a, i) => {
              const ilac = ilacliMi(a, tarih);
              const id = 'isut-' + a.id;
              return (
                <li key={a.id} className={`isut-satir${ilac ? ' ilacli' : ''}${hatalar[a.id] ? ' hatali' : ''}`}>
                  <img src={a.foto} alt="" className="isut-foto" />
                  <label htmlFor={id} className="isut-ad"><b className="num">{kupeKisa(a.kupe)}</b><small>{a.isim || '—'}{ilac ? ' • İlaçlı, tanka katılmaz' : ''}</small>{hatalar[a.id] && <small className="err" role="alert">{hatalar[a.id]}</small>}</label>
                  <div className="inp-birim isut-inp">
                    <input id={id} ref={(el) => { alanlar.current[i] = el; }} className={`inp num ${hatalar[a.id] ? 'invalid' : ''}`} inputMode="decimal" enterKeyHint={i === inekler.length - 1 ? 'done' : 'next'} autoComplete="off"
                      value={deg[a.id] ?? ''} placeholder={dun.has(a.id) ? nf(dun.get(a.id)!, 1) : '—'} aria-label={`${a.kupe} ${a.isim} ${sagimAdi(sagim)} sütü, litre${dun.has(a.id) ? `, dün ${nf(dun.get(a.id)!, 1)}` : ''}`}
                      onChange={(e) => { const v = e.target.value.replace(/[^0-9.,]/g, ''); setDeg((d) => ({ ...d, [a.id]: v })); }}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); ileri(i); } }} />
                    <span className="birim">L</span>
                  </div>
                </li>
              );
            })}
          </ul>
          <span className="muted">Gri sayı dünkü {sagimAdi(sagim)} ölçümüdür. Boş bırakılan inek "ölçülmedi" sayılır; sıfır yazılmaz.</span>
        </>}
        <div className="ozet num" aria-live="polite">
          <div><span>Ölçülen</span><b>{oz.olculen}/{oz.sayi} inek</b></div>
          <div><span>{tekSagim ? 'Bugünkü sağım' : 'Bu sağım'}</span><b>{L1(oz.toplam)} L</b></div>
          {oz.ilacli > 0 && <div><span>İlaçlı (ayrı)</span><b className="neg">{L1(oz.ilacli)} L</b></div>}
          <div><span>Tanka eklenecek</span><b>{L1(oz.tanka)} L</b></div>
        </div>
        {ilacliInekler.length > 0 && <>
          <Note ton="warn" icon={Syringe}><b>Bekleme süresindeki inekler: </b>{ilacliInekler.map((a) => hayvanAdi(a)).join(', ')}. Ölçülen sütleri otomatik olarak "ilaçlı süt" sayılır, tanka katılmaz.</Note>
          <Anahtar etiket="Bu ineklerin sütünü ayrı tuttum" acik={ayr.onay} onChange={(v) => setAyr({ ...ayr, onay: v })} />
          {hatalar.onay && <span className="err" role="alert"><CircleAlert aria-hidden />{hatalar.onay}</span>}
        </>}
        <div className="lbl-ara">Tanka gitmeyen süt (günün tamamı için)</div>
        <div className="grid2">
          <SayiAlani etiket="Buzağılara" birim="L" deger={ayr.buzagi} onChange={(v) => setAyr({ ...ayr, buzagi: v })} hata={hatalar.buzagi} />
          <SayiAlani etiket="Ev / harici" birim="L" deger={ayr.harici} onChange={(v) => setAyr({ ...ayr, harici: v })} hata={hatalar.harici} />
          <SayiAlani etiket="Dökülen" birim="L" deger={ayr.dokulen} onChange={(v) => setAyr({ ...ayr, dokulen: v })} hata={hatalar.dokulen} />
        </div>
        <div className="ozet num">
          <div><span>Günün toplamı</span><b>{L1(gt.toplam)} L</b></div>
          {(!tekSagim || gt.sabah != null || gt.aksam != null) && <div><span>Sabah / akşam</span><b>{gt.sabah == null ? '—' : L1(gt.sabah)} / {gt.aksam == null ? '—' : L1(gt.aksam)}</b></div>}
          <div><span>Günün tanka gideni</span><b className={tankaGun < 0 ? 'neg' : ''}>{L1(tankaGun)} L</b></div>
        </div>
        <MetinAlani etiket="Not (isteğe bağlı)" deger={ayr.not} onChange={(v) => setAyr({ ...ayr, not: v })} cokSatir />
        <KayitHatasi mesaj={hatalar.genel} kaydediliyor={k} goster={() => { const d = ilk(tarih, sagim); setDeg(d); setAyr(ayrIlk(tarih)); setBas({ deg: d, ilacli: isaretler(tarih, sagim), gun: gunOnceki(mevcut) }); setHatalar({}); setOnayL([]); }} benimki={() => void kaydet([...onayL, ...sorulan.current])} />
        <button className="btn primary block" onClick={() => void kaydet()} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
        <button className="linkbtn" style={{ alignSelf: 'center' }} onClick={() => topluyaGec(tarih)}>Bunun yerine günün toplamını gir</button>
      </div>
    </BottomSheet>
  );
}
