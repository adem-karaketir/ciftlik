/**
 * Kooperatif paneli › Üyeler (Sürüm 4.59'da Kooperatif.tsx'ten ayrıldı): üye listesi, üye detayı, açılış devri, üye formu, Excel'den toplu ekleme.
 */
import { useMemo, useState } from 'react';
import { Aciklama } from '../components/Kisalt';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Building2, Landmark, MessageCircle, Check, ClipboardPaste, FileSpreadsheet, KeyRound, Link2, RefreshCw, Pencil, Plus, Search, ShieldAlert, Truck, UserPlus, Users } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { addDays, ayAd, fmtD, fmtDs, isoD, nf, parseTL, today } from '../lib/format';
import { Badge, EmptyState, Note } from '../components/ui';
import { Anahtar, MetinAlani } from '../components/form';
import { BottomSheet } from '../components/BottomSheet';
import { XYChart } from '../components/charts/XYChart';
import { ayAnahtar, davetDurumu, DAVET_GUN, duzeltilenler, gunAnahtar, uyeListesiAyristir, uyeToplam, type KoopCalisan, type KoopGecmis, type KoopItiraz, type KoopSut, type KoopUye, calisanAdi, KOOP_ROL_AD } from '../domain/kooperatif';
import { GecmisDugmesi, GecmisListesi } from '../components/KoopGecmis';
import { type UyeGirdi, useKoop } from './koopBaglam';
import type { UyeTank } from '../domain/koopPara';
import { TankRozeti } from '../components/KoopTank';
import { type KoopDevir } from '../data/koopAcilis';
import { KoopAcilis } from '../components/KoopAcilis';
import { telefonKontrol, telefonWa } from '../domain/telefon';

export function KoopUyeler() {
  const { uyeler, sut, uyeKaydet, demo, gecmis, itirazlar, yonetici, calisanlar, calisanEki, tanklar, paraEki, devir } = useKoop();
  const nav = useNavigate();
  const T = today();
  const [ara, setAra] = useState('');
  const [sec, setSec] = useState<KoopUye | null>(null);
  const [form, setForm] = useState<KoopUye | 'yeni' | null>(null);
  const [toplu, setToplu] = useState(false);
  // Sürüm 5.27: Özet ve Finans'taki düğmeler yükleme penceresini doğrudan açar (?yukle=1)
  const [sp, setSp] = useSearchParams();
  const acilis = yonetici && sp.get('yukle') === '1';
  const setAcilis = (v: boolean) => setSp(v ? { yukle: '1' } : {}, { replace: true });
  const [pasif, setPasif] = useState(false);
  const { toast } = useApp();
  const ay = useMemo(() => { const m = uyeToplam(sut, isoD(new Date(T.getFullYear(), T.getMonth(), 1)), isoD(T)); for (const d of devir) if (d.ay.startsWith(ayAnahtar(T))) m.set(d.uyeId, (m.get(d.uyeId) ?? 0) + d.kg); return m; }, [sut, devir]); // eslint-disable-line react-hooks/exhaustive-deps
  const L = uyeler.filter((u) => (pasif || u.aktif) && (!ara.trim() || (u.ad + ' ' + u.no + ' ' + (u.koy ?? '')).toLocaleLowerCase('tr-TR').includes(ara.trim().toLocaleLowerCase('tr-TR'))));
  const aktif = uyeler.filter((u) => u.aktif), bagli = aktif.filter((u) => u.bagli).length, pasifSay = uyeler.length - aktif.length;
  // Sürüm 3.91: yönetici üyenin toplayıcısını görür ve seçer
  const toplayiciAd = (u: KoopUye) => { const c = yonetici && u.toplayiciId ? calisanlar?.find((x) => x.id === u.toplayiciId) : undefined; return c ? calisanAdi(c) : undefined; };
  const secenek = yonetici && calisanEki && calisanlar ? calisanlar.filter((c) => c.aktif) : undefined;
  return (
    <>
      <div className="page-title"><h1 style={{ flex: 1 }}>{yonetici ? 'Üyeler' : 'Üyelerim'}</h1>
        {yonetici && <button className="btn sm" onClick={() => setAcilis(true)}><FileSpreadsheet aria-hidden />Üye ve bakiye yükle</button>}
        {yonetici && <button className="btn sm primary" onClick={() => setForm('yeni')}><UserPlus aria-hidden />Üye ekle</button>}</div>
      {!uyeler.length ? (yonetici ? <EmptyState icon={Users} title="Henüz üye yok" text="Hepsini bir kerede eklemek için hazır Excel dosyasını indirin; üyeleri, borç ve alacaklarını yazıp geri yükleyin. Kaydetmeden önce size gösterilir."
        action={<button className="btn primary" onClick={() => setAcilis(true)}><FileSpreadsheet aria-hidden />Excel'den üye ve bakiye yükle</button>} />
        : <EmptyState icon={Users} title="Size atanmış üye yok" text="Kooperatif yöneticiniz Çalışanlar bölümünden size üye atayınca burada görünür." />) : <>
        <Note icon={Link2}><b>{aktif.length} üye{bagli ? `, ${bagli} tanesi Agrovia'da bağlı` : ''}.</b> <Aciklama baslik="Üye nasıl bağlanır?">Her üyenin bir davet kodu var (üyeye dokununca görünür). Üye, kendi Agrovia'sında <b>Ayarlar → Kooperatifim</b>'e bu kodu yazınca bağlanır; girdiğiniz süt onun uygulamasında da görünür.{!yonetici && ' Kodu üyeye siz de verebilirsiniz.'}</Aciklama></Note>
        <div className="koop-ara koop-ara-tam"><Search aria-hidden /><input className="inp" aria-label="Üye ara" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Ad, üye no veya köy" /></div>
        {pasifSay > 0 && <Anahtar etiket={`Ayrılan üyeleri de göster (${pasifSay})`} acik={pasif} onChange={setPasif} />}
        <div className="menu koop-uyeler">{L.map((u) => (
          <button key={u.id} onClick={() => setSec(u)} className={u.aktif ? '' : 'pasif'}>
            <span className="koop-no">{u.no}</span>
            <span><span className="mt">{u.ad}</span><span className="ms2">{[u.koy, u.telefon].filter(Boolean).map((x) => <span key={x}>{x}</span>)}{toplayiciAd(u) && <span><Truck aria-hidden />Toplayıcı: {toplayiciAd(u)}</span>}</span></span>
            <span className="koop-sag"><b className="num">{nf(ay.get(u.id) ?? 0, 1)} L</b>{!u.aktif ? <Badge ton="warn">Ayrıldı</Badge> : u.bagli ? <Badge ton="ok" icon={Link2}>Bağlı</Badge> : null}</span>
          </button>))}</div>
        <p className="muted koop-ipucu">Süt: {ayAd(T)} toplamı.</p>
      </>}
      <BottomSheet open={!!sec} title={sec?.ad ?? ''} onClose={() => setSec(null)}>
        {sec && <UyeDetay u={uyeler.find((x) => x.id === sec.id) ?? sec} sut={sut} devir={devir.find((d) => d.uyeId === sec.id && d.ay.startsWith(ayAnahtar(T)))} gecmis={gecmis} itirazlar={itirazlar} toplayici={toplayiciAd(uyeler.find((x) => x.id === sec.id) ?? sec)}
          tank={tanklar.get(sec.id)} cari={yonetici && paraEki ? () => nav(`/kooperatif/finans?uye=${sec.id}`) : undefined}
          duzenle={yonetici ? () => { setForm(uyeler.find((x) => x.id === sec.id) ?? sec); setSec(null); } : undefined} />}
      </BottomSheet>
      <BottomSheet open={!!form} title={form === 'yeni' ? 'Üye ekle' : 'Üyeyi düzenle'} onClose={() => setForm(null)}>
        {form && <UyeFormu key={form === 'yeni' ? 'yeni' : form.id} u={form === 'yeni' ? null : form} sonNo={Math.max(100, ...uyeler.map((u) => Number(u.no) || 0))} toplayicilar={secenek}
          kaydet={async (g) => { const h = await uyeKaydet(g); if (h) return h; setForm(null); toast(g.id ? `${g.ad} güncellendi` : `${g.ad} eklendi`); return null; }} />}
      </BottomSheet>
      <BottomSheet open={acilis} title="Excel'den üye ve bakiye yükle" onClose={() => setAcilis(false)}>
        {acilis && <KoopAcilis kapat={(m) => { setAcilis(false); if (m) toast(m); }} yapistir={() => { setAcilis(false); setToplu(true); }} />}
      </BottomSheet>
      <BottomSheet open={toplu} title="Listeyi yapıştırarak ekle" onClose={() => setToplu(false)}>
        {toplu && <TopluEkle kapat={(m) => { setToplu(false); if (m) toast(m); }} demo={demo} />}
      </BottomSheet>
    </>
  );
}

function UyeDetay({ u, sut, gecmis, itirazlar, duzenle, toplayici, tank, cari, devir }: { u: KoopUye; sut: KoopSut[]; gecmis: KoopGecmis[] | null; itirazlar: KoopItiraz[] | null; duzenle?: () => void; toplayici?: string;
  tank?: UyeTank; cari?: () => void; devir?: KoopDevir }) {
  const T = today();
  const duz = useMemo(() => duzeltilenler((gecmis ?? []).filter((g) => g.uyeId === u.id)), [gecmis, u.id]);
  const [acik, setAcik] = useState<string | null>(null);
  const m = useMemo(() => new Map(sut.filter((s) => s.uyeId === u.id).map((s) => [s.tarih, s.kg])), [sut, u.id]);
  const son30 = Array.from({ length: 30 }, (_, i) => isoD(addDays(T, i - 29)));
  const ayBas = new Date(T.getFullYear(), T.getMonth(), 1), gAy = new Date(T.getFullYear(), T.getMonth() - 1, 1);
  const topla = (a: Date, b: Date) => { let t = 0, g = 0; for (let d = a; d <= b; d = addDays(d, 1)) { const k = m.get(isoD(d)); if (k) { t += k; g++; } } return { t, g }; };
  const bu = topla(ayBas, T), gecen = topla(gAy, addDays(ayBas, -1));
  const gun = Array.from({ length: 14 }, (_, i) => isoD(addDays(T, -i)));
  const { koop, davetYenile, yonetici } = useKoop();
  const { toast } = useApp();
  // Sürüm 4.33: kod 30 gün geçerlidir; süresi dolunca veya istenince yönetici yeniler
  const dd = davetDurumu(u.davetBitis);
  const [yeniliyor, setYeniliyor] = useState(false);
  const yenile = async () => { setYeniliyor(true); const h = await davetYenile(u.id); setYeniliyor(false); toast(h ?? `${u.ad} için yeni davet kodu oluşturuldu (${DAVET_GUN} gün geçerli).`); };
  // Sürüm 4.02 (simülasyon): davet kodu üyeye WhatsApp ile gönderilebilir
  const davetMetni = `Merhaba ${u.ad}, ${koop.ad} sütünüzü Agrovia'ya giriyor. Kendi telefonunuzdan görmek için ${window.location.origin} adresinde hesabınızla girip Ayarlar → Kooperatifim'e bu davet kodunu yazın: ${u.davetKodu}${dd.kalanGun != null ? ` (kod ${dd.kalanGun} gün geçerlidir)` : ''}`;
  return (
    <div className="form">
      <div className="koop-detay-ust"><Badge ton="earth">Üye {u.no}</Badge>{u.koy && <Badge>{u.koy}</Badge>}{u.telefon && <Badge>{u.telefon}</Badge>}{toplayici && <Badge>{toplayici}</Badge>}
        {!u.aktif ? <Badge ton="warn">Ayrıldı</Badge> : u.bagli ? <Badge ton="ok" icon={Link2}>Agrovia'da bağlı</Badge> : null}{tank && <TankRozeti t={tank} />}</div>
      {!u.bagli && !!u.davetKodu && (dd.doldu ? <Note ton="warn" icon={KeyRound}>Davet kodunun ({u.davetKodu}) süresi doldu; bu kodla bağlanılamaz. Yeni kod oluşturup üyeye verin.<br />
        <button className="linkbtn" disabled={yeniliyor} onClick={yenile}><RefreshCw aria-hidden />{yeniliyor ? 'Oluşturuluyor…' : 'Yeni kod oluştur'}</button></Note> :
      <Note icon={KeyRound}>Davet kodu: <b className="num koop-kod">{u.davetKodu}</b>{dd.kalanGun != null && <small className="muted"> • {dd.kalanGun} gün geçerli</small>}<br />Kodu üyeye verin: kendi Agrovia'sında Ayarlar → Kooperatifim'e yazınca bağlanır ve girdiğiniz süt onun uygulamasında görünür.<br />
        {telefonWa(u.telefon) ? <a className="linkbtn" href={`https://wa.me/${telefonWa(u.telefon)}?text=${encodeURIComponent(davetMetni)}`} target="_blank" rel="noreferrer"><MessageCircle aria-hidden />Kodu WhatsApp ile gönder</a>
          : <small className="muted">{u.telefon ? 'Telefon numarası hatalı; WhatsApp ile göndermek için üyeyi düzenleyip numarayı düzeltin.' : 'WhatsApp ile göndermek için üyeye telefon numarası ekleyin.'}</small>}
        {yonetici && <> <button className="linkbtn" disabled={yeniliyor} onClick={yenile}><RefreshCw aria-hidden />{yeniliyor ? 'Oluşturuluyor…' : 'Kodu yenile'}</button></>}</Note>)}
      <div className="ozet num koop-uye-ozet">
        <div><span>{ayAd(T)}</span><b>{nf(bu.t + (devir?.kg ?? 0), 1)} L</b><small className="muted">{bu.g} gün{bu.g ? ` • ort. ${nf(bu.t / bu.g, 1)} L` : ''}{devir ? ` • ${nf(devir.kg, 1)} L açılıştan` : ''}</small></div>
        <div><span>{ayAd(gAy)}</span><b>{nf(gecen.t, 1)} L</b><small className="muted">{gecen.g} gün{gecen.g ? ` • ort. ${nf(gecen.t / gecen.g, 1)} L` : ''}</small></div>
      </div>
      {devir && <DevirSatiri d={devir} />}
      {m.size > 0 && <XYChart etiket={`${u.ad} – son 30 gün süt`} xEtiketleri={son30.map((d) => fmtDs(new Date(d)))} yBicim={(v) => nf(v)} sifirdan yukseklik={150}
        seriler={[{ ad: 'Süt', renk: '--s-total', veri: son30.map((d) => m.get(d) ?? 0), tip: 'sutun' }]}
        ipucu={(i) => <><b>{fmtD(new Date(son30[i]))}</b><br />{m.has(son30[i]) ? nf(m.get(son30[i])!, 1) + ' L' : 'Kayıt yok'}</>} />}
      {m.size === 0 ? <p className="muted" style={{ margin: 0 }}>Bu üyenin henüz süt kaydı yok.</p> :
      <table className="sut-gecmis num"><thead><tr><th>Son 14 gün</th><th>Süt (L)</th></tr></thead>
        <tbody>{gun.map((g) => { const d = duz.get(gunAnahtar(u.id, g)); return [
          <tr key={g}><td>{fmtD(new Date(g))}</td><td className={m.has(g) ? '' : 'eksik'}><span className="koop-kg-hucre">{d && <GecmisDugmesi etiket={`${fmtD(new Date(g))} kaydının geçmişi`} onClick={() => setAcik(acik === g ? null : g)} />}{m.has(g) ? nf(m.get(g)!, 1) : '–'}</span></td></tr>,
          acik === g && d ? <tr key={g + 'g'} className="koop-gecmis-satir"><td colSpan={2}><GecmisListesi kooperatif gecmis={d} itirazlar={(itirazlar ?? []).filter((i) => i.uyeId === u.id && i.tarih === g)} /></td></tr> : null]; })}</tbody></table>}
      {cari && <button className="btn block" onClick={cari}><Landmark aria-hidden />Cari hesabı ve ekstresi</button>}
      {duzenle && <button className="btn block" onClick={duzenle}><Pencil aria-hidden />Bilgilerini düzenle</button>}
    </div>
  );
}

/** Sürüm 4.11: Excel açılışında girilen ayın önceki günlerinin sütü; yönetici düzeltebilir */
function DevirSatiri({ d }: { d: KoopDevir }) {
  const { yonetici, devirDegistir } = useKoop();
  const { toast } = useApp();
  const [ac, setAc] = useState(false);
  const [kg, setKg] = useState(String(d.kg).replace('.', ','));
  const [bekle, setBekle] = useState(false);
  const aralik = `1–${new Date(d.bitis + 'T00:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}`;
  const kaydet = async () => {
    const n = kg.trim() === '' ? 0 : parseTL(kg);
    if (!(n >= 0 && n < 100000)) return toast('Süt miktarını doğru yazın (silmek için 0).');
    setBekle(true); const e = await devirDegistir(d.uyeId, d.ay, Math.round(n * 10) / 10); setBekle(false);
    if (e) return toast(e);
    setAc(false); toast(n > 0 ? 'Açılış sütü düzeltildi' : 'Açılış sütü silindi');
  };
  return (
    <Note icon={FileSpreadsheet}><b>{aralik}: {nf(d.kg, 1)} L</b> (Excel açılışında toplam olarak girildi; günlük grafikte görünmez, aylık hesaba eklenir.)
      {yonetici && !ac && <><br /><button className="linkbtn" onClick={() => setAc(true)}><Pencil aria-hidden />Düzelt</button></>}
      {ac && <div className="koop-fiyat" style={{ marginTop: 8 }}><input className="inp num" aria-label="Açılış sütü (L)" inputMode="decimal" value={kg} onChange={(e) => setKg(e.target.value.replace(/[^\d,.]/g, ''))} />
        <button className="btn primary" disabled={bekle} onClick={kaydet}><Check aria-hidden />Kaydet</button></div>}
    </Note>
  );
}

function UyeFormu({ u, sonNo, kaydet, toplayicilar }: { u: KoopUye | null; sonNo: number; kaydet: (g: UyeGirdi) => Promise<string | null>; toplayicilar?: KoopCalisan[] }) {
  const [no, setNo] = useState(u?.no ?? String(sonNo + 1));
  const [top, setTop] = useState(u?.toplayiciId ?? '');
  const [ad, setAd] = useState(u?.ad ?? '');
  const [tel, setTel] = useState(u?.telefon ?? '');
  const [koy, setKoy] = useState(u?.koy ?? '');
  const [aktif, setAktif] = useState(u?.aktif ?? true);
  const [hata, setHata] = useState<{ no?: string; ad?: string; tel?: string; genel?: string }>({});
  const [bekle, setBekle] = useState(false);
  return (
    <form className="form" noValidate onSubmit={async (e) => {
      e.preventDefault();
      const t = telefonKontrol(tel);
      const h = { no: !no.trim() ? 'Üye no yazın.' : no.trim().length > 20 ? 'En çok 20 karakter.' : undefined, ad: ad.trim().length < 2 ? 'Ad soyad yazın.' : undefined, tel: t.ok ? undefined : t.hata };
      if (h.no || h.ad || h.tel) return setHata(h);
      setBekle(true); const r = await kaydet({ id: u?.id, no, ad, telefon: t.ok ? t.deger : tel, koy, aktif, toplayiciId: toplayicilar ? (top || null) : undefined }); setBekle(false);
      if (r) setHata(/üye no/i.test(r) ? { no: r } : { genel: r });
    }}>
      <MetinAlani etiket="Üye no" deger={no} onChange={(v) => { setNo(v); setHata({}); }} hata={hata.no} />
      <MetinAlani etiket="Ad soyad" deger={ad} onChange={(v) => { setAd(v); setHata({}); }} hata={hata.ad} otomatikOdak={!u} />
      <MetinAlani etiket="Telefon (isteğe bağlı)" deger={tel} onChange={(v) => { setTel(v); setHata({}); }} hata={hata.tel} yerTutucu="0532 111 22 33" tur="tel" />
      <MetinAlani etiket="Köy / mahalle (isteğe bağlı)" deger={koy} onChange={setKoy} />
      {toplayicilar && <div className="field"><label htmlFor="k_uye_top">Sütünü toplayan</label>
        <select id="k_uye_top" className="inp" value={top} onChange={(e) => setTop(e.target.value)}>
          <option value="">Atanmamış (yalnız yöneticiler girer)</option>
          {toplayicilar.map((c) => <option key={c.id} value={c.id}>{calisanAdi(c)} – {KOOP_ROL_AD[c.rol]}</option>)}
          {u?.toplayiciId && !toplayicilar.some((c) => c.id === u.toplayiciId) && <option value={u.toplayiciId}>Pasif çalışan</option>}
        </select></div>}
      {u && <Anahtar etiket="Üye aktif" alt="Kooperatiften ayrılan üyeyi kapatın; geçmiş kayıtları kalır, süt alımı listesinde görünmez." acik={aktif} onChange={setAktif} />}
      {hata.genel && <Note ton="danger" icon={ShieldAlert}>{hata.genel}</Note>}
      <button className="btn block primary" type="submit" disabled={bekle}>{u ? <Check aria-hidden /> : <Plus aria-hidden />}{bekle ? 'Kaydediliyor…' : u ? 'Kaydet' : 'Üyeyi ekle'}</button>
      {!u && <p className="muted" style={{ margin: 0 }}><Building2 aria-hidden style={{ width: 14, height: 14, verticalAlign: -2 }} /> Eklenince üyeye bir davet kodu verilir.</p>}
    </form>
  );
}

function TopluEkle({ kapat, demo }: { kapat: (mesaj?: string) => void; demo: boolean }) {
  const { uyeler, topluEkle } = useKoop();
  const [metin, setMetin] = useState('');
  const [bekle, setBekle] = useState(false);
  const [hata, setHata] = useState('');
  const r = useMemo(() => uyeListesiAyristir(metin), [metin]);
  const var_ = r.satirlar.filter((s) => uyeler.some((u) => u.no === s.no)).length;
  const dosya = async (f?: File) => { if (!f) return; setMetin(await f.text()); };
  return (
    <div className="form">
      <p style={{ margin: 0 }}>Excel'de üye listenizi seçip kopyalayın (Ctrl+C) ve aşağıya yapıştırın. Sütunlar: <b>Üye no, Ad soyad, Telefon, Köy</b>. İlk satır başlık olabilir; telefon ve köy boş kalabilir.</p>
      <div className="field"><label htmlFor="k_toplu"><ClipboardPaste aria-hidden style={{ width: 16, height: 16, verticalAlign: -3 }} /> Liste</label>
        <textarea id="k_toplu" className="inp koop-toplu" rows={7} value={metin} onChange={(e) => { setMetin(e.target.value); setHata(''); }} placeholder={'Üye no\tAd soyad\tTelefon\tKöy\n101\tAhmet Yılmaz\t0532 111 22 33\tYeşilova'} /></div>
      <label className="btn sm" style={{ alignSelf: 'flex-start' }}><FileSpreadsheet aria-hidden />CSV dosyası seç<input type="file" accept=".csv,.txt,text/csv,text/plain" hidden onChange={(e) => void dosya(e.target.files?.[0])} /></label>
      {metin.trim() && <Note ton={r.satirlar.length ? 'info' : 'warn'} icon={Users}>
        <b>{r.satirlar.length - var_} yeni üye eklenecek.</b>{var_ > 0 && ` ${var_} üye no zaten kayıtlı, atlanacak.`}{r.hatali.length > 0 && ` Okunamayan satırlar: ${r.hatali.slice(0, 8).join(', ')}${r.hatali.length > 8 ? '…' : ''} (üye no veya ad eksik).`}
        {r.satirlar.length > 0 && <><br /><span className="muted">İlk satır: {r.satirlar[0].no} – {r.satirlar[0].ad}{r.satirlar[0].koy ? ' – ' + r.satirlar[0].koy : ''}</span></>}</Note>}
      {hata && <Note ton="danger" icon={ShieldAlert}>{hata}</Note>}
      <button className="btn block primary" disabled={bekle || r.satirlar.length - var_ <= 0} onClick={async () => {
        setBekle(true); const s = await topluEkle(r.satirlar); setBekle(false);
        if (s.hata) return setHata(s.hata);
        kapat(`${s.eklenen} üye eklendi${demo ? ' (deneme modu)' : ''}`);
      }}><Plus aria-hidden />{bekle ? 'Ekleniyor…' : `Üyeleri ekle (${Math.max(0, r.satirlar.length - var_)})`}</button>
    </div>
  );
}
