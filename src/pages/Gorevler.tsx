import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BuyutulebilirFoto } from '../components/TamEkranFoto';
import { ArrowLeft, Ban, BellRing, Camera, Check, ChevronRight, CircleAlert, ClipboardList, Pencil, Plus, Repeat, RotateCcw, Send, Tag, UserRound, Users } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { asiHatirlatmalari } from '../domain/asi';
import { useVeri } from '../data/VeriContext';
import type { GorevGirdi } from '../data/yaz';
import type { Gorev, GorevTekrar } from '../domain/types';
import { benim, filtrele, gecikti, TEKRAR_AD, vadeMetni, type GorevFiltre } from '../domain/gorev';
import { gorevVerilmis, hatirlatmalar, type Hatirlatma } from '../domain/hatirlatma';
import { sutDususHatirlatmalari, sutDususPlani } from '../domain/sutDusus';
import { bildirimPlani } from '../domain/bildirimPlan';
import { haftalikEkle } from '../domain/haftalikOzet';
import { isletmePlaniYaz } from '../lib/bildirim';
import { yemHesap } from './yemOrtak';
import { addDays, today } from '../lib/format';
import { BottomSheet } from '../components/BottomSheet';
import { Alan, Anahtar, MetinAlani, TarihAlani } from '../components/form';
import { FotoDugmesi } from './HayvanFormlar';
import { Badge, Card, EmptyState, Note, Segmented } from '../components/ui';
import { onayla } from '../components/Onay';
import { basitIs, type BasitIslem } from '../domain/basit';
import { kupeKisa } from '../domain/kupeOku';

/** Görevler (iş atama) – Bölüm 14, Sürüm 3.15 */
const ONERI = ['Buzağıları besle', 'Ahırı temizle', 'Yem karıştır', 'Su teknelerini kontrol et', 'Sağım makinesini yıka', 'Altlık değiştir', 'Veterineri ara', 'Yem siparişi ver'];

function useGorevYardim() {
  const { veri } = useVeri();
  const ad = (id?: string) => (id ? veri.uyeler.find((u) => u.id === id)?.ad ?? 'Ayrılmış kullanıcı' : 'Herkes');
  const hayvan = (id?: string) => (id ? veri.hayvanlar.find((a) => a.id === id) : undefined);
  const yonetici = veri.isletme.rol !== 'personel';
  /** tamamlayabilir mi: kendisine/herkese verilmiş ya da yönetici */
  const yapabilir = (g: Gorev) => yonetici || benim(g, veri.benId);
  return { veri, ad, hayvan, yonetici, yapabilir };
}

/** Otomatik hatırlatmalar (Sürüm 3.16): role göre süzülür; görev olarak verilmiş olanlar ayrıca gösterilmez */
export function useHatirlatmalar() {
  const { veri } = useVeri();
  const yonetici = veri.isletme.rol !== 'personel';
  return useMemo(() => [...hatirlatmalar(veri.hayvanlar, veri.yemler, yemHesap(veri).gunluk), ...sutDususHatirlatmalari(veri.inekSut, veri.hayvanlar, veri.isletme.ayar), ...asiHatirlatmalari(veri.asiTurleri, veri.hayvanlar, veri.asilar)]
    .filter((h) => (yonetici || !h.yonetici) && !gorevVerilmis(h, veri.gorevler)), [veri, yonetici]);
}

/**
 * Sürüm 4.48 (dış test raporu 6, H8): zil, "Bugün" kartı ve "Tümü (n)" aynı sayıyı göstersin diye tek hesap:
 * bugünkü / geciken görevlerim + otomatik hatırlatmalar; acil = geciken veya acil görev + acil hatırlatma.
 */
export function useBugunSayi() {
  const { veri } = useVeri();
  const H = useHatirlatmalar();
  const gorevAcik = veri.isletme.ayar.gorev && veri.gorevEki;
  const G = gorevAcik ? filtrele(veri.gorevler.filter((g) => benim(g, veri.benId)), 'bugun') : [];
  return { G, H, toplam: G.length + H.length, acil: G.filter((g) => gecikti(g) || g.oncelik === 'acil').length + H.filter((h) => h.oncelik === 'acil').length };
}

/**
 * Telefona bildirim planı (Sürüm 4.37): bildirim bu cihazda açıksa önümüzdeki 14 günün hatırlatma özeti, ekrandakiyle
 * aynı kurallarla hesaplanıp sunucuya yazılır (veri değiştikçe, birkaç saniye bekleyerek).
 */
export function useBildirimPlani() {
  const { veri } = useVeri();
  const yonetici = veri.isletme.rol !== 'personel';
  useEffect(() => {
    if (veri.kaynak !== 'supabase') return;
    const t = setTimeout(() => {
      const gunluk = yemHesap(veri).gunluk;
      // Sürüm 4.52: işletmedeki herkesin planı (bildirimi açık üyeler için) bu telefondan yenilenir
      const plan = (yon: boolean) => bildirimPlani((d) => [...hatirlatmalar(veri.hayvanlar, veri.yemler, gunluk, d), ...sutDususPlani(veri.inekSut, veri.hayvanlar, veri.isletme.ayar, d), ...asiHatirlatmalari(veri.asiTurleri, veri.hayvanlar, veri.asilar, d)]
        .filter((h) => (yon || !h.yonetici) && !gorevVerilmis(h, veri.gorevler)), today());
      // Sürüm 5.24: pazartesi sabahı haftalık özet yalnız sahip ve yöneticiye
      const Y = haftalikEkle(plan(true), veri, today()), P = plan(false);
      void isletmePlaniYaz(veri.isletme.id, Y, P, yonetici ? Y : P);
    }, 3000);
    return () => clearTimeout(t);
  }, [veri, yonetici]);
}

/** Hatırlatmayı görev formuna taşır */
const hatirlatmaGorev = (h: Hatirlatma): Partial<GorevGirdi> => ({
  baslik: h.baslik, aciklama: h.aciklama, hayvanId: h.hayvanId, oncelik: h.oncelik,
  sonTarih: h.vade < today() ? today() : h.vade,
});

function Hatirlatmalar({ gorevVer }: { gorevVer?: (h: Hatirlatma) => void }) {
  const nav = useNavigate();
  const L = useHatirlatmalar();
  const { veri, yaz: w } = useVeri();
  const { toast } = useApp();
  const [bekle, setBekle] = useState('');
  // Sürüm 5.29: sonuç buradan da yazılır; işler Basit görünümdekiyle aynı (domain/basit.ts). "Gördüm" yalnız orada vardır
  const islemler = (h: Hatirlatma) => (h.hayvanId ? basitIs(h, veri.hayvanlar.find((a) => a.id === h.hayvanId)).islemler.filter((i) => i.tur !== 'gordum') : []);
  const yap = async (h: Hatirlatma, i: BasitIslem) => {
    const id = h.hayvanId!;
    if (i.tur === 'git') return nav(`/hayvanlar/${id}?islem=${i.islem}`);
    const a = veri.hayvanlar.find((x) => x.id === id), ad = a ? a.isim || kupeKisa(a.kupe) : 'Hayvan';
    if (i.tur !== 'ertele' && !(await onayla(`${ad}: ${i.ad.toLocaleLowerCase('tr-TR')}. Bugünün tarihiyle yazılır.`, 'Evet, yaz', true))) return;
    setBekle(h.anahtar);
    const e = i.tur === 'ertele' ? await w.dogumErtele(id, 1)
      : await w.uremeEkle(id, { tarih: today(), ...(i.tur === 'kuru' ? { olay: 'kuruya_cikarma' as const } : i.tur === 'sutten' ? { olay: 'sutten_kesme' as const } : { olay: 'gebelik_kontrol' as const, sonuc: i.tur as 'gebe' | 'gebe_degil' }) });
    setBekle('');
    toast(e ?? (i.tur === 'ertele' ? 'Yarın yeniden hatırlatılacak' : `${ad}: ${i.ad.toLocaleLowerCase('tr-TR')}, yazıldı`));
  };
  if (!L.length) return null;
  const acil = L.filter((h) => h.oncelik === 'acil').length;
  return (
    <Card title={`Otomatik hatırlatmalar (${L.length}${acil ? ` • ${acil} acil` : ''})`} icon={BellRing}>
      {/* Sürüm 4.40: zildeki kırmızı sayı = buradaki acil hatırlatma sayısı; üstteki "Bugün / Bu hafta" ise personele verilen işlerin sayısıdır */}
      <p className="muted" style={{ margin: '0 0 6px', fontSize: 14 }}>Kayıtlarınıza göre kendiliğinden çıkar; ilgili kayıt girilince kalkar.{acil ? ' Üstteki zilde görünen kırmızı sayı, buradaki acil hatırlatmaların sayısıdır.' : ''}</p>
      <ul className="gorev-liste">{L.map((h) => (
        <li key={h.anahtar} className={`gorev hatirlatma${h.oncelik === 'acil' ? ' gecikti' : ''}`}>
          <button className="gorev-govde" onClick={() => nav(h.hedef)}>
            <span className="gorev-baslik">{h.oncelik === 'acil' && <Badge ton="danger">Acil</Badge>}{h.baslik}</span>
            <span className="gorev-alt"><span>{h.aciklama}</span></span>
          </button>
          {(islemler(h).length > 0 || gorevVer) && <span className="hat-dug">{islemler(h).map((i, n) => <button key={i.ad} className={`btn sm${n ? '' : ' primary'}`} disabled={bekle === h.anahtar} onClick={() => void yap(h, i)} aria-label={`${h.baslik}: ${i.ad}`}>{i.ad}</button>)}
          {gorevVer && <button className="btn sm" onClick={() => gorevVer(h)} aria-label={`${h.baslik}: görev olarak ver`}><Send aria-hidden />Görev ver</button>}</span>}
          {!gorevVer && !islemler(h).length && <ChevronRight aria-hidden className="muted" />}
        </li>))}
      </ul>
    </Card>
  );
}

/** Tek görev satırı: soldaki büyük kutu "Yapıldı", satırın kendisi ayrıntıyı açar */
export function GorevSatiri({ g, ac, kisa }: { g: Gorev; ac: (g: Gorev) => void; kisa?: boolean }) {
  const { yaz: w } = useVeri();
  const app = useApp();
  const { veri, ad, hayvan, yapabilir } = useGorevYardim();
  const [bekle, setBekle] = useState(false);
  const h = hayvan(g.hayvanId);
  const gec = gecikti(g);
  const tamamla = async () => {
    // Fotoğraf zorunluysa iş ayrıntıda fotoğrafla tamamlanır
    if (veri.isletme.ayar.gorevFoto === 'zorunlu') { ac(g); return; }
    setBekle(true);
    const e = await w.gorevTamamla(g);
    setBekle(false);
    if (e) { app.toast(e); return; }
    app.toast(`"${g.baslik}" yapıldı`, () => { void w.gorevGeriAl(g); });
  };
  return (
    <li className={`gorev${g.durum !== 'bekliyor' ? ' bitti' : ''}${gec ? ' gecikti' : ''}`}>
      {g.durum === 'bekliyor' && yapabilir(g)
        ? <button className="gorev-kutu" aria-label={`${g.baslik}: yapıldı olarak işaretle`} onClick={tamamla} disabled={bekle}><Check aria-hidden /></button>
        : <span className={`gorev-kutu${g.durum === 'yapildi' ? ' dolu' : ''}`} aria-hidden>{g.durum === 'yapildi' ? <Check /> : g.durum === 'iptal' ? <Ban /> : null}</span>}
      <button className="gorev-govde" onClick={() => ac(g)}>
        <span className="gorev-baslik">{g.oncelik === 'acil' && g.durum === 'bekliyor' && <Badge ton="danger">Acil</Badge>}{g.baslik}</span>
        <span className="gorev-alt">
          <span>{g.atanan ? <UserRound aria-hidden /> : <Users aria-hidden />}{ad(g.atanan)}</span>
          {g.durum === 'bekliyor' && <span className={gec ? 'gec' : ''}>{vadeMetni(g)}</span>}
          {g.durum === 'yapildi' && <span>{ad(g.yapan)} • {g.yapildiZaman?.toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</span>}
          {g.durum === 'iptal' && <span>İptal edildi</span>}
          {g.yapildiFoto && g.durum === 'yapildi' && <span><Camera aria-hidden />Fotoğraf</span>}
          {!kisa && g.tekrar !== 'yok' && <span><Repeat aria-hidden />{TEKRAR_AD[g.tekrar]}</span>}
          {h && <span><Tag aria-hidden />{kupeKisa(h.kupe)}</span>}
        </span>
      </button>
    </li>
  );
}

export function Gorevler() {
  const nav = useNavigate();
  const { veri, yonetici } = useGorevYardim();
  const [f, setF] = useState<GorevFiltre>('bugun');
  const [kim, setKim] = useState<'benim' | 'herkes'>(yonetici ? 'herkes' : 'benim');
  const [form, setForm] = useState<Gorev | 'yeni' | null>(null);
  const [on, setOn] = useState<Partial<GorevGirdi> | undefined>();
  const [secili, setSecili] = useState<Gorev | null>(null);
  const kaynak = useMemo(() => (kim === 'benim' ? veri.gorevler.filter((g) => benim(g, veri.benId)) : veri.gorevler), [veri.gorevler, veri.benId, kim]);
  const L = filtrele(kaynak, f);
  const say = (x: GorevFiltre) => filtrele(kaynak, x).length;
  // Ayrıntı penceresi güncel görevi gösterir (tamamlanınca durum değişir)
  const acik = secili ? veri.gorevler.find((g) => g.id === secili.id) ?? secili : null;
  const hatSay = useHatirlatmalar().length;

  // Görev atama kapalıysa (Gelişmiş ayarlar) bu sayfa yalnız otomatik hatırlatmaları gösterir
  if (!veri.isletme.ayar.gorev) return (
    <>
      <div className="page-title">
        <button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button>
        <h1 style={{ flex: 1 }}>Hatırlatmalar</h1>
      </div>
      {yonetici && <Note icon={ClipboardList}>Görev atama kapalı. Personele iş vermek için <Link to="/ayarlar?bolum=gelismis">Ayarlar → Gelişmiş ayarlar</Link>'dan açabilirsiniz.</Note>}
      <Hatirlatmalar />
      {!hatSay && <Card><EmptyState icon={BellRing} title="Hatırlatma yok" text="Doğum, gebelik kontrolü, sütten kesme, yem siparişi gibi işlerin zamanı gelince burada görünür." /></Card>}
    </>
  );

  return (
    <>
      <div className="page-title">
        <button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button>
        <h1 style={{ flex: 1 }}>Görevler</h1>
        {yonetici && veri.gorevEki && <button className="btn primary sm" onClick={() => setForm('yeni')}><Plus aria-hidden />Görev ver</button>}
      </div>
      {!veri.gorevEki ? <><Note ton="warn" icon={CircleAlert}>Görev eki (SQL) henüz çalıştırılmamış. İşletme sahibi Supabase'te görev SQL dosyasını çalıştırmalı.</Note><Hatirlatmalar /></> : <>
        <div className="gorev-filtre">
          <Segmented label="Görev filtresi" value={f} onChange={setF} options={[
            { v: 'bugun', l: `Bugün (${say('bugun')})` }, { v: 'hafta', l: `Bu hafta (${say('hafta')})` },
            { v: 'geciken', l: `Geciken (${say('geciken')})` }, { v: 'tamamlanan', l: 'Tamamlanan' }]} />
          <Segmented label="Kimin görevleri" value={kim} onChange={setKim} options={[{ v: 'benim', l: 'Benim işlerim' }, { v: 'herkes', l: 'Tüm işler' }]} />
        </div>
        <Card title="Verilen işler" icon={ClipboardList}>
          {L.length ? <ul className="gorev-liste">{L.map((g) => <GorevSatiri key={g.id} g={g} ac={setSecili} />)}</ul>
            : <EmptyState icon={ClipboardList} title={f === 'tamamlanan' ? 'Tamamlanan iş yok' : f === 'geciken' ? 'Geciken iş yok' : 'Yapılacak iş yok'}
              text={yonetici && f !== 'tamamlanan' ? 'Personele iş vermek için "Görev ver"e dokunun.' : undefined} />}
        </Card>
        {f !== 'tamamlanan' && <Hatirlatmalar gorevVer={yonetici ? (h) => { setOn(hatirlatmaGorev(h)); setForm('yeni'); } : undefined} />}
      </>}
      {acik && <GorevDetay g={acik} kapat={() => setSecili(null)} duzenle={() => { setForm(acik); setSecili(null); }} />}
      {form && <GorevFormu g={form === 'yeni' ? undefined : form} on={on} kapat={() => { setForm(null); setOn(undefined); }} />}
    </>
  );
}

function GorevDetay({ g, kapat, duzenle }: { g: Gorev; kapat: () => void; duzenle: () => void }) {
  const { yaz: w } = useVeri();
  const app = useApp();
  const { veri, ad, hayvan, yonetici, yapabilir } = useGorevYardim();
  const [not, setNot] = useState('');
  const [foto, setFoto] = useState<File | null>(null);
  const fotoAyar = veri.isletme.ayar.gorevFoto;
  const [iptal, setIptal] = useState<string | null>(null);
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const h = hayvan(g.hayvanId);
  const isle = async (fn: () => Promise<string | null>, mesaj: string, kapatilsin = true) => {
    setBekle(true); setHata('');
    const e = await fn();
    setBekle(false);
    if (e) { setHata(e); return; }
    app.toast(mesaj);
    if (kapatilsin) kapat();
  };
  const gun = (d?: Date) => d?.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'short' });
  const geriAlabilir = g.durum === 'yapildi' && (yonetici || (g.yapan === veri.benId && g.yapildiZaman && g.yapildiZaman.toDateString() === new Date().toDateString()));
  return (
    <BottomSheet open title={g.baslik} onClose={kapat}>
      <div className="form">
        {g.aciklama && <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{g.aciklama}</p>}
        <div className="ozet">
          <div><span>Kime</span><b>{ad(g.atanan)}</b></div>
          <div><span>Başlangıç</span><b>{gun(g.baslangic)}</b></div>
          {g.sonTarih && <div><span>Son tarih</span><b className={gecikti(g) ? 'neg' : ''}>{gun(g.sonTarih)}{gecikti(g) && ` (${vadeMetni(g)})`}</b></div>}
          <div><span>Öncelik</span><b>{g.oncelik === 'acil' ? 'Acil' : 'Normal'}</b></div>
          {g.tekrar !== 'yok' && <div><span>Tekrar</span><b>{TEKRAR_AD[g.tekrar]}</b></div>}
          {h && <div><span>Hayvan</span><b><Link to={'/hayvanlar/' + h.id}>{kupeKisa(h.kupe)}{h.isim && ` – ${h.isim}`}</Link></b></div>}
          {g.olusturan && <div><span>Veren</span><b>{ad(g.olusturan)}</b></div>}
          {g.durum === 'yapildi' && <div><span>Yapan</span><b>{ad(g.yapan)} • {g.yapildiZaman?.toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</b></div>}
          {g.yapildiNot && <div><span>Not</span><b>{g.yapildiNot}</b></div>}
          {g.durum === 'iptal' && <div><span>Durum</span><b>İptal edildi{g.iptalGerekce && `: ${g.iptalGerekce}`}</b></div>}
        </div>
        {g.durum === 'yapildi' && g.yapildiFoto && <GorevFotosu g={g} />}
        {g.durum === 'bekliyor' && yapabilir(g) && iptal === null && <>
          <MetinAlani etiket="Not (isteğe bağlı)" deger={not} onChange={setNot} yerTutucu="Ör. 2 torba yem kullanıldı" />
          {fotoAyar !== 'kapali' && <div className="gorev-foto-sec">
            {foto ? <><FotoOnizleme dosya={foto} /><button className="btn sm" onClick={() => setFoto(null)}>Fotoğrafı kaldır</button></>
              : <FotoDugmesi sinif="btn block" etiket={fotoAyar === 'zorunlu' ? 'Fotoğraf çek (zorunlu)' : 'Fotoğraf ekle (isteğe bağlı)'} sec={setFoto} />}
          </div>}
          <button className="btn primary block" disabled={bekle || (fotoAyar === 'zorunlu' && !foto)} onClick={() => isle(() => w.gorevTamamla(g, not, foto ?? undefined), `"${g.baslik}" yapıldı`)}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Yapıldı'}</button>
          {fotoAyar === 'zorunlu' && !foto && <p className="muted" style={{ margin: 0, fontSize: 14 }}>Bu işletmede iş bitince fotoğraf eklemek zorunlu.</p>}
        </>}
        {g.durum === 'bekliyor' && !yapabilir(g) && <Note icon={UserRound}>Bu iş {ad(g.atanan)} kişisine verilmiş.</Note>}
        {geriAlabilir && <button className="btn block" disabled={bekle} onClick={() => isle(() => w.gorevGeriAl(g), 'Görev yeniden bekliyor')}><RotateCcw aria-hidden />Geri al (yapılmadı)</button>}
        {yonetici && g.durum === 'bekliyor' && (iptal === null ? (
          <div className="grid2">
            <button className="btn" onClick={duzenle}><Pencil aria-hidden />Düzenle</button>
            <button className="btn" onClick={() => setIptal('')}><Ban aria-hidden />İptal et</button>
          </div>
        ) : <>
          <MetinAlani etiket="İptal nedeni (isteğe bağlı)" deger={iptal} onChange={setIptal} otomatikOdak />
          {g.tekrar !== 'yok' && <Note icon={Repeat}>Bu tekrarlayan bir görev. Yalnız bu seferki iptal edilir; tekrarı durdurmak için "Düzenle"den tekrarı "Tekrar yok" yapın.</Note>}
          <button className="btn danger block" disabled={bekle} onClick={() => isle(() => w.gorevIptal(g, iptal), 'Görev iptal edildi')}><Ban aria-hidden />Evet, iptal et</button>
          <button className="btn block" onClick={() => setIptal(null)}>Vazgeç</button>
        </>)}
        {hata && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
      </div>
    </BottomSheet>
  );
}

/** Seçilen fotoğrafın önizlemesi */
function FotoOnizleme({ dosya }: { dosya: File }) {
  const [url, setUrl] = useState('');
  useEffect(() => { const u = URL.createObjectURL(dosya); setUrl(u); return () => URL.revokeObjectURL(u); }, [dosya]);
  return url ? <img className="gorev-foto" src={url} alt="Seçilen fotoğraf" /> : null;
}

/** Tamamlanan işin fotoğrafı (geçici imzalı adresle yüklenir); dokununca büyük açılır */
function GorevFotosu({ g }: { g: Gorev }) {
  const { yaz: w } = useVeri();
  const [url, setUrl] = useState<string | null | undefined>(undefined);
  useEffect(() => { let iptal = false; void w.gorevFotoAdres(g).then((u) => { if (!iptal) setUrl(u); }); return () => { iptal = true; }; }, [g, w]);
  if (url === undefined) return <p className="muted" aria-busy="true">Fotoğraf yükleniyor…</p>;
  if (!url) return <p className="muted">Fotoğraf açılamadı.</p>;
  return <BuyutulebilirFoto className="gorev-foto-buyut" imgClass="gorev-foto" src={url} alt={`${g.baslik} – iş bitince çekilen fotoğraf`} />;
}

/** on: yeni görevin önceden doldurulmuş alanları (ör. otomatik hatırlatmadan) */
export function GorevFormu({ g, kapat, hayvanId, on }: { g?: Gorev; kapat: () => void; hayvanId?: string; on?: Partial<GorevGirdi> }) {
  const { veri, yaz: w } = useVeri();
  const app = useApp();
  const [baslik, setBaslik] = useState(g?.baslik ?? on?.baslik ?? '');
  const [aciklama, setAciklama] = useState(g?.aciklama ?? on?.aciklama ?? '');
  const [atanan, setAtanan] = useState(g?.atanan ?? '');
  const [hayvan, setHayvan] = useState(g?.hayvanId ?? hayvanId ?? on?.hayvanId ?? '');
  const [baslangic, setBaslangic] = useState(g?.baslangic ?? today());
  const [sonVar, setSonVar] = useState(!!(g ? g.sonTarih : on?.sonTarih));
  const [sonTarih, setSonTarih] = useState(g?.sonTarih ?? on?.sonTarih ?? today());
  const [oncelik, setOncelik] = useState<'normal' | 'acil'>(g?.oncelik ?? on?.oncelik ?? 'normal');
  const [tekrar, setTekrar] = useState<GorevTekrar>(g?.tekrar ?? 'yok');
  const [hata, setHata] = useState<{ alan: string; m: string } | null>(null);
  const [bekle, setBekle] = useState(false);
  const hayvanlar = useMemo(() => veri.hayvanlar.filter((a) => a.yasam === 'Aktif').sort((a, b) => a.kupe.localeCompare(b.kupe, 'tr')), [veri.hayvanlar]);
  const kaydet = async () => {
    if (baslik.trim().length < 2) return setHata({ alan: 'baslik', m: 'Yapılacak işi yazın.' });
    if (sonVar && sonTarih < baslangic) return setHata({ alan: 'son', m: 'Son tarih başlangıçtan önce olamaz.' });
    const girdi: GorevGirdi = { baslik, aciklama, atanan: atanan || undefined, hayvanId: hayvan || undefined, baslangic, sonTarih: sonVar ? sonTarih : undefined, oncelik, tekrar };
    setBekle(true);
    const e = await w.gorevKaydet(girdi, g?.id);
    setBekle(false);
    if (e) return setHata({ alan: 'genel', m: e });
    app.toast(g ? 'Görev güncellendi' : atanan ? `Görev ${veri.uyeler.find((u) => u.id === atanan)?.ad ?? ''} kişisine verildi` : 'Görev herkese verildi');
    kapat();
  };
  return (
    <BottomSheet open title={g ? 'Görevi düzenle' : 'Görev ver'} onClose={kapat}>
      <div className="form">
        <MetinAlani etiket="Yapılacak iş" deger={baslik} onChange={(v) => { setBaslik(v); setHata(null); }} hata={hata?.alan === 'baslik' ? hata.m : undefined} otomatikOdak={!g} yerTutucu="Ör. Buzağıları besle" />
        {!g && !baslik && <div className="chips sar" aria-label="Hazır görevler">{ONERI.map((o) => <button key={o} type="button" className="chip" onClick={() => setBaslik(o)}>{o}</button>)}</div>}
        <MetinAlani etiket="Açıklama (isteğe bağlı)" deger={aciklama} onChange={setAciklama} cokSatir />
        <Alan etiket="Kime" id="g-kime">
          <select id="g-kime" className="inp" value={atanan} onChange={(e) => setAtanan(e.target.value)}>
            <option value="">Herkes (ilk yapan işaretler)</option>
            {veri.uyeler.map((u) => <option key={u.id} value={u.id}>{u.ad}{u.id === veri.benId ? ' (ben)' : ''}</option>)}
          </select>
        </Alan>
        <Alan etiket="Hayvan (isteğe bağlı)" id="g-hayvan">
          <select id="g-hayvan" className="inp" value={hayvan} onChange={(e) => setHayvan(e.target.value)}>
            <option value="">Belirli bir hayvan değil</option>
            {hayvanlar.map((a) => <option key={a.id} value={a.id}>{kupeKisa(a.kupe)}{a.isim ? ` – ${a.isim}` : ''}</option>)}
          </select>
        </Alan>
        <TarihAlani etiket="Başlangıç" deger={baslangic} onChange={setBaslangic} max={addDays(today(), 365)} />
        <Anahtar etiket="Son tarih olsun" acik={sonVar} onChange={setSonVar} alt={'Son tarihi geçen iş kırmızı "gecikti" olarak görünür.'} />
        {sonVar && <TarihAlani etiket="Son tarih" deger={sonTarih} onChange={(d) => { setSonTarih(d); setHata(null); }} min={baslangic} max={addDays(today(), 365)} hata={hata?.alan === 'son' ? hata.m : undefined} />}
        <Alan etiket="Öncelik"><Segmented label="Öncelik" value={oncelik} onChange={setOncelik} options={[{ v: 'normal', l: 'Normal' }, { v: 'acil', l: 'Acil' }]} /></Alan>
        <Alan etiket="Tekrar"><Segmented label="Tekrar" value={tekrar} onChange={setTekrar} options={(Object.keys(TEKRAR_AD) as GorevTekrar[]).map((v) => ({ v, l: v === 'yok' ? 'Bir kez' : TEKRAR_AD[v] }))} /></Alan>
        {tekrar !== 'yok' && <p className="muted" style={{ margin: 0, fontSize: 14 }}>İş yapıldı olarak işaretlenince bir sonraki otomatik oluşur.</p>}
        {hata?.alan === 'genel' && <Note ton="danger" icon={CircleAlert}>{hata.m}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={bekle}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : g ? 'Kaydet' : 'Görevi ver'}</button>
      </div>
    </BottomSheet>
  );
}

/** Ana panel: giriş yapan kişinin bugünkü işleri */
export function BugunkuIsler() {
  const nav = useNavigate();
  const { veri } = useVeri();
  const [secili, setSecili] = useState<Gorev | null>(null);
  const H = useHatirlatmalar();
  if (!veri.isletme.ayar.gorev) return H.length ? (
    <Card title="Hatırlatmalar" icon={BellRing}>
      <button className="linkbtn hat-link" style={{ marginTop: 0 }} onClick={() => nav('/gorevler')}><BellRing aria-hidden />{H.length} otomatik hatırlatma{H.some((h) => h.oncelik === 'acil') ? ' (acil var)' : ''}</button>
    </Card>) : null;
  if (!veri.gorevEki && !H.length) return null;
  const L = filtrele(veri.gorevler.filter((g) => benim(g, veri.benId)), 'bugun');
  const acik = secili ? veri.gorevler.find((g) => g.id === secili.id) ?? secili : null;
  const gec = L.filter((g) => gecikti(g)).length;
  return (
    <Card title="Bugünkü işlerim" icon={ClipboardList} right={<button className="btn sm" onClick={() => nav('/gorevler')}>Tümü</button>}>
      {L.length ? <>
        {gec > 0 && <p className="neg" style={{ margin: '0 0 6px', fontWeight: 700 }}>{gec} iş gecikti</p>}
        <ul className="gorev-liste">{L.slice(0, 4).map((g) => <GorevSatiri key={g.id} g={g} ac={setSecili} kisa />)}</ul>
        {L.length > 4 && <button className="linkbtn" onClick={() => nav('/gorevler')}>+{L.length - 4} iş daha</button>}
      </> : <span className="muted">Bugün için bekleyen işiniz yok.</span>}
      {H.length > 0 && <button className="linkbtn hat-link" onClick={() => nav('/gorevler')}><BellRing aria-hidden />{H.length} otomatik hatırlatma{H.some((h) => h.oncelik === 'acil') ? ' (acil var)' : ''}</button>}
      {acik && <GorevDetay g={acik} kapat={() => setSecili(null)} duzenle={() => { setSecili(null); nav('/gorevler'); }} />}
    </Card>
  );
}
