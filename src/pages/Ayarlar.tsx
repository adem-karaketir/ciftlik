import { KooperatifimKart } from '../components/Kooperatifim';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { SagimSirasiFormu } from '../components/SagimSirasi';
import { ArrowLeft, KeyRound, Phone, ArrowRight, ListOrdered, Camera, Check, ClipboardList, IdCard, Milk, LogOut, Palette, Pencil, ShieldCheck, SlidersHorizontal, HeartHandshake, RotateCcw, Type, UserRound, CircleAlert, Info, GraduationCap, Play, BookOpen, Scale } from 'lucide-react';
import { gorunenHesap, PERSONEL_EK, useApp, type Skin } from '../state/AppContext';
import { tercihYaz, useTercih } from '../lib/tercih';
import { rehberiBaslat } from '../components/Rehber';
import { BESI_AYAR_EK, OLCUM_AYAR_EK, PERSONEL_CIKIS_EK, PROFIL_EK } from '../data/yaz';
import { HAFTA_GUNLERI } from '../domain/inekSut';
import { useVeri } from '../data/VeriContext';
import { BottomSheet } from '../components/BottomSheet';
import { Badge, Card, KV, Note, Segmented } from '../components/ui';
import { telefonDuzelt, telefonGoster } from '../lib/telefon';
import { TankAyarFormu } from './Sut';
import { nf, parseTL } from '../lib/format';
import { supabase } from '../lib/supabase';
import { baglantiDurumu } from '../lib/baglanti';
import { onayla } from '../components/Onay';
import { koopAtla } from '../data/koopKaynak';
import { useKoopUyelik } from '../data/koopCiftci';
import { SifreGirdisi } from '../components/SifreAlani';
import { Anahtar, MetinAlani, SayiAlani } from '../components/form';
import { UREME_ARALIK, UREME_VARSAYILAN, type UremeAyar } from '../domain/hayvan';
import type { GorevFotoAyar } from '../data/kaynak';
import { AyarMenusu, useAyarBolum, type AyarBolum } from './AyarMenusu';
import { KullanicilarKarti } from './Kullanicilar';
import { AsistanAyar } from '../components/AsistanAyar';
import { BildirimKarti } from '../components/BildirimKarti';
import { Avatar } from '../components/Avatar';
import { FotoDugmesi } from './HayvanFormlar';
import { OrnekTemizleKarti } from '../components/OrnekTemizle';
import { ALICI_AD, IsletmeBilgiFormu, konumMetni, TEDARIK_AD, TIP_AD } from './Kurulum';
import { AbonelikOzetKarti } from './Abonelik';

const SKINS: { k: Skin; ad: string; d: string; pv: [string, string, string, string] }[] = [
  { k: 'sistem', ad: 'Sistem', d: 'Telefonun açık/koyu ayarını izler', pv: ['#F7F3EA', '#FFFFFF', '#2E6B3A', '#13120E'] },
  { k: 'klasik', ad: 'Klasik Çiftlik', d: 'Krem zemin, çiftlik yeşili', pv: ['#F7F3EA', '#FFFFFF', '#2E6B3A', '#7A5230'] },
  { k: 'gece', ad: 'Gece', d: 'Koyu, gözü yormaz; sabah/akşam sağımı', pv: ['#13120E', '#1D1B16', '#74C083', '#D6A97E'] },
  { k: 'gunes', ad: 'Güneş', d: 'En yüksek kontrast; güneş altında', pv: ['#FFFFFF', '#FFFFFF', '#145A1E', '#000000'] },
  { k: 'dogal', ad: 'Doğal', d: 'Toprak ve zeytin yeşili tonları', pv: ['#EFE8DA', '#FBF7EE', '#4E6B2E', '#8B5A2B'] },
  { k: 'vadi', ad: 'Yeşil Vadi', d: 'Koyu yeşil menü, fotoğraflı (varsayılan)', pv: ['#EEF4EC', '#FFFFFF', '#287836', '#123A22'] },
  { k: 'panorama', ad: 'Yeşil Vadi – Geniş', d: 'Bilgisayarda: hava sağ üstte, fiyatlar sağda sütun', pv: ['#EEF4EC', '#287836', '#FFFFFF', '#123A22'] },
  // Sürüm 5.9: Yeşil Vadi yerleşimi üstüne iki yeni tema (kısa, yumuşak hareketli)
  { k: 'cayir', ad: 'Çayır', d: 'Yeni: sade, yuvarlak hatlı, telefon ayarları gibi', pv: ['#F1F3F5', '#FFFFFF', '#006149', '#205B94'] },
  { k: 'harman', ad: 'Harman', d: 'Yeni: lacivert ve başak sarısı, düğmeler çok belirgin', pv: ['#F5EFDF', '#FFCF62', '#10283F', '#10283F'] },
  // Sürüm 4.38–4.39: yeni "Sakin" temalar – ekranların yerleşimi aynı, yalnız renk ve yazı sade
  { k: 'sakin', ad: 'Sakin Çiftlik', d: 'Bej zemin, beyaz kartlar, gölgesiz ve ferah', pv: ['#F2F0EA', '#FFFFFF', '#2E6B3A', '#1F1E1B'] },
  { k: 'sakin-gece', ad: 'Sakin Gece', d: 'Sakin temanın koyu hâli; gözü yormaz', pv: ['#141412', '#1E1E1B', '#6FBF7E', '#ECEAE3'] },
];
const MOD = {
  sut: { ad: 'Süt takip yöntemi', sec: { tank: ['Tank bazlı toplu takip (varsayılan)', 'Sabah/akşam veya günlük toplam süt girilir; hayvan başı verim tutulmaz.'], hayvan: ['Hayvan bazlı takip', 'Her sağmal inek için sabah ve akşam litre girilir; hayvan başı verim raporları açılır.'] },
    etki: { hayvan: ['Süt ekle ekranı sağmal ineklerin listesi olur.', 'Ölçülmeyen inek "ölçülmedi" sayılır, sıfır yazılmaz.', 'İlaçlı ineğin sütü tanktan otomatik ayrılır.', 'Önceki toplam kayıtlar hayvanlara dağıtılmaz.'], tank: ['Süt ekle ekranı toplam girişe döner.', 'Eski hayvan ölçümleri silinmez.', 'İlaçlı süt toplam olarak elle girilir.'] } },
  // Sürüm 4.49: hayvan bazlı yem gelişmiş bir seçenektir, varsayılan kapalı (grup bazlı); kurulum sihirbazında sorulmaz
  yem: { ad: 'Yem takip yöntemi', sec: { grup: ['Grup bazlı (varsayılan)', 'Sağmal, kuru, düve, tosun, dana, buzağı gruplarına kg/baş/gün rasyon. Çoğu işletme için yeterli.'], hayvan: ['Hayvan bazlı (gelişmiş)', 'Grup rasyonu sürer; istediğiniz hayvana hayvan sayfasından ayrı rasyon verilir. Hayvan başı yem maliyeti.'] },
    etki: { hayvan: ['Hayvanlar grubunun rasyonunu yemeye devam eder ("grup varsayılanı").', 'Hayvan sayfasında "Yem (rasyon)" kartı çıkar; istediğiniz hayvana özel rasyon verirsiniz.', 'Stok, özel rasyonlu hayvanda kendi rasyonundan, diğerlerinde grup rasyonundan düşer.', 'Geçmiş grup tüketimi geriye dağıtılmaz.'], grup: ['Tüketim grup rasyonu × hayvan sayısından hesaplanır.', 'Hayvana özel rasyonlar silinmez ama kullanılmaz; tekrar açınca geri gelir.'] } },
} as const;

export function Ayarlar() {
  const nav = useNavigate();
  const app = useApp();
  const gebGor = useTercih('gebelikGorunum', 'nokta', ['nokta', 'cizgi', 'donem', 'etiket'] as const);
  const rasGor = useTercih('rasyonGorunum', 'oto', ['oto', 'kutu', 'tablo'] as const);
  const { veri, yaz: w } = useVeri();
  const [sp, setSp] = useSearchParams();
  const sahip = veri.isletme.rol === 'sahip';
  const yonetici = veri.isletme.rol !== 'personel';
  const ayar = veri.isletme.ayar;
  const gizli: AyarBolum[] = [...(yonetici ? [] : ['kullanicilar' as const]), ...(veri.abonelik && yonetici ? [] : ['abonelik' as const])];
  const bolum = useAyarBolum(gizli), goster = bolum.goster;
  /** Gelişmiş ayarı işletme geneline kaydeder (tüm kullanıcılar için geçerli) */
  const ayarDegistir = async (p: Parameters<typeof w.ayarKaydet>[0], mesaj: string) => {
    if (!yonetici) { app.toast('Bu ayarı yalnız işletme sahibi veya yönetici değiştirebilir'); return false; }
    const e = await w.ayarKaydet(p);
    app.toast(e ?? mesaj);
    return !e;
  };
  // Sürüm 4.94: ortak telefonda gönderilmemiş süt kaydı varken habersiz çıkılmasın (kayıt silinmez, aynı kişi girince gönderilir)
  const cikis = async () => {
    const { bekleyen, sorunlu } = baglantiDurumu(), n = bekleyen + sorunlu;
    if (n > 0 && !(await onayla(`${n} süt kaydınız henüz gönderilmedi. Çıkarsanız bu telefonda saklı kalır, ama yalnız siz bu telefondan yeniden girince gönderilebilir. Mümkünse önce internete bağlanıp gönderilmesini bekleyin.`, 'Yine de çık', true))) return;
    koopAtla(false);
    app.cikisYap();
    nav('/giris', { replace: true });
  };
  const [adAcik, setAdAcik] = useState(false);
  const [siraAcik, setSiraAcik] = useState(false);
  // Ana paneldeki "Konum gir" bağlantısı işletme bilgileri formunu açar
  useEffect(() => {
    if (sp.get('isletme') === '1') { if (sahip) setAdAcik(true); setSp({}, { replace: true }); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);
  const [tankAcik, setTankAcik] = useState(false);
  const ku = useKoopUyelik(veri.isletme.id, veri.kaynak !== 'supabase');
  const koopAd = ku.durum === 'tamam' ? ku.uyelikler[0]?.kooperatif : undefined;
  const [onay, setOnay] = useState<{ alan: 'sut' | 'yem'; v: string } | null>(null);
  const mevcut = (alan: 'sut' | 'yem'): string => (alan === 'sut' ? ayar.sutTakip : ayar.yemTakip);

  return (
    <>
      <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => ((window.history.state as { idx?: number } | null)?.idx === 0 ? nav(bolum.menu ? '/diger' : '/ayarlar', { replace: true }) : nav(-1))}><ArrowLeft aria-hidden /></button><h1 style={{ flex: 1 }}>{bolum.baslik}</h1></div>

      {bolum.menu ? <AyarMenusu ac={bolum.ac} gizli={gizli} /> :
      <div className="kolonlar">
      <div className="kolon">
      {goster('isletme') && <Card title="Uygulama ve işletme" icon={IdCard} right={sahip && <button className="btn sm" onClick={() => setAdAcik(true)}><Pencil aria-hidden />Düzenle</button>}>
        <KV rows={[['Uygulama', <>{app.uygulamaAdi}<br /><span className="muted">{app.slogan}</span></>], ['İşletme adı', <>{app.isletmeAdi} {veri.kaynak === 'demo' && <Badge>örnek</Badge>}</>],
          ['Konum', veri.isletme.konum && konumMetni(veri.isletme.konum) ? <>{konumMetni(veri.isletme.konum)}{veri.isletme.konum.enlem == null && <><br /><span className="muted">Koordinat yok; hava durumu kapalı</span></>}</> : <span className="muted">Girilmedi</span>],
          ['İşletme tipi', veri.isletme.tipi ? TIP_AD[veri.isletme.tipi] : <span className="muted">Seçilmedi</span>],
          // Sürüm 4.40: Agrovia'da kooperatife bağlı işletmede alıcı boşsa "Seçilmedi" yerine kooperatif yazılır
          ['Süt alıcısı', veri.isletme.sutAlici ? ALICI_AD[veri.isletme.sutAlici] : koopAd ? <>{ALICI_AD.kooperatif}<br /><span className="muted">{koopAd}</span></> : <span className="muted">Seçilmedi</span>],
          ['Yem tedariki', veri.isletme.yemTedarik ? TEDARIK_AD[veri.isletme.yemTedarik] : <span className="muted">Seçilmedi</span>]]} />
      </Card>}
      {goster('hesap') && <HesapKarti />}
      {goster('abonelik') && veri.abonelik && yonetici && <AbonelikOzetKarti />}
      {goster('kullanicilar') && yonetici && <div id="ayar-kullanicilar" className="ayar-yer"><KullanicilarKarti /></div>}

      {goster('kooperatif') && <div id="ayar-kooperatif" className="ayar-yer"><KooperatifimKart /></div>}
      {goster('tank') && <Card title="Süt tankı" icon={Milk} right={veri.isletme.rol !== 'personel' && <button className="btn sm" onClick={() => setTankAcik(true)}><Pencil aria-hidden />Düzenle</button>}>
        <KV rows={[['Tank kapasitesi', nf(veri.tank.kapasite) + ' L']]} />
      </Card>}
      {tankAcik && <TankAyarFormu kapat={() => setTankAcik(false)} />}

      {goster('tank') && <UremeSureleriKarti yonetici={yonetici} />}

      </div>
      <div className="kolon">
      {goster('gorunum') && <Card title={bolum.baslik === 'Ayarlar' ? 'Yazı boyutu ve görünüm' : undefined} icon={Palette}>
        <div className="field">
          <span className="lbl" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Type aria-hidden />Yazı boyutu</span>
          <Segmented big label="Yazı boyutu" value={app.yazi} onChange={app.setYazi} options={[{ v: 'normal', l: 'Normal' }, { v: 'buyuk', l: 'Büyük' }, { v: 'cokbuyuk', l: 'Çok büyük' }]} />
        </div>
        <span className="lbl" style={{ display: 'block', margin: '16px 0 8px' }}>Renkler</span>
        <div className="skins" role="group" aria-label="Tema seçimi">
          {SKINS.map((s) => (
            <button key={s.k} className="skin" aria-pressed={app.skin === s.k} onClick={() => app.setSkin(s.k)}>
              {app.skin === s.k && <span className="ok"><Check aria-hidden /></span>}
              <span className="pv" style={{ background: s.pv[0] }}><span className="bar1" style={{ background: s.pv[2] }} /><span className="row"><span style={{ background: s.pv[1] }} /><span style={{ background: s.pv[3] }} /></span></span>
              <b>{s.ad}</b><small>{s.d}</small>
            </button>
          ))}
        </div>
        <div className="field" style={{ marginTop: 14 }}>
          <span className="lbl">Gebelik çubuğu (hayvan sayfası)</span>
          <Segmented label="Gebelik çubuğu görünümü" value={gebGor} onChange={(v) => void tercihYaz('gebelikGorunum', v)} options={[{ v: 'nokta', l: 'Noktalar' }, { v: 'cizgi', l: 'Çizgi' }, { v: 'donem', l: 'Dönemler' }, { v: 'etiket', l: 'Sıradaki işler' }]} />
        </div>
        <div className="field" style={{ marginTop: 14 }}>
          <span className="lbl">Rasyon (yem sayfası)</span>
          <Segmented label="Rasyon görünümü" value={rasGor} onChange={(v) => void tercihYaz('rasyonGorunum', v)} options={[{ v: 'oto', l: 'Otomatik' }, { v: 'kutu', l: 'Kutular' }, { v: 'tablo', l: 'Tablo' }]} />
        </div>
        <small className="muted">Tema, yazı boyutu, gebelik çubuğu ve rasyon görünümü size özeldir: her kullanıcı kendi seçer, diğerlerini etkilemez.{app.oturum && !app.oturum.demo ? ' Seçimleriniz hesabınıza kaydedilir; başka cihazda giriş yapınca da aynı görünür.' : ''}</small>
      </Card>}

      {goster('yardim') && <Card title="Yardım ve rehber" icon={GraduationCap}>
        <p style={{ marginTop: 0 }}>Başlangıç rehberi temel işleri adım adım, size yaptırarak anlatır. "Tüm adımlar" ile ihtiyacınız olan adıma atlayabilirsiniz.</p>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button className="btn primary" onClick={() => { void rehberiBaslat(); app.toast('Rehber başladı: ekranın altında'); }}><Play aria-hidden />Rehberi baştan başlat</button>
          <button className="btn" onClick={() => nav('/yardim')}><BookOpen aria-hidden />Yardım merkezi</button>
        </div>
      </Card>}

      {goster('bildirim') && <BildirimKarti />}

      {goster('gelismis') && <div id="ayar-gelismis" className="ayar-yer"><Card title="Gelişmiş ayarlar" icon={SlidersHorizontal}>
        {(['sut', 'yem'] as const).map((alan) => (
          <div className="field" key={alan} style={{ marginBottom: 14 }}>
            <span className="lbl">{MOD[alan].ad}</span>
            <div className="modes">
              {Object.entries(MOD[alan].sec).map(([v, [t, d]]) => (
                <button key={v} className="modecard" aria-pressed={mevcut(alan) === v} onClick={() => { if (!yonetici) return app.toast('Bu ayarı yalnız işletme sahibi veya yönetici değiştirebilir'); if (mevcut(alan) !== v) setOnay({ alan, v }); }}>
                  <span className="rd" /><span><b>{t}</b><small>{d}</small></span>
                </button>
              ))}
            </div>
            {alan === 'yem' && ayar.yemTakip === 'hayvan' && <p className="muted" style={{ margin: '6px 0 0', fontSize: 14 }}>Özel rasyonu olan hayvan: <b>{Object.keys(veri.hayvanRasyon ?? {}).filter((id) => veri.hayvanlar.some((h) => h.id === id && h.yasam === 'Aktif')).length}</b>. Hayvanın sayfasındaki "Yem (rasyon)" kartından verilir; listesi Yem sayfasındadır.</p>}
            {alan === 'sut' && ayar.sutTakip === 'hayvan' && yonetici && <button className="btn sm" style={{ marginTop: 8 }} onClick={() => setSiraAcik(true)}><ListOrdered aria-hidden />Sağım sırası</button>}
            {alan === 'sut' && ayar.sutTakip === 'hayvan' && <div className="ayar-alt">
              <span className="lbl">Günde kaç sağım</span>
              <Segmented label="Günde kaç sağım" value={String(ayar.sagimSayisi)} onChange={(v) => void ayarDegistir({ sagimSayisi: v === '1' ? 1 : 2 }, v === '1' ? 'Günde tek sağım seçildi' : 'Sabah ve akşam sağımı seçildi')}
                options={[{ v: '2', l: 'Sabah + akşam' }, { v: '1', l: 'Tek sağım' }]} />
              <label className="lbl" htmlFor="olcum-gunu" style={{ display: 'block', marginTop: 12 }}>İnek inek ölçüm</label>
              <select id="olcum-gunu" className="inp" value={ayar.olcumGunu == null ? '' : String(ayar.olcumGunu)}
                onChange={(e) => { const v = e.target.value === '' ? null : Number(e.target.value); void ayarDegistir({ olcumGunu: v }, v == null ? 'Her gün inek inek ölçüm seçildi' : `Ölçüm günü: ${HAFTA_GUNLERI[v]}`); }}>
                <option value="">Her gün</option>
                {[1, 2, 3, 4, 5, 6, 0].map((g) => <option key={g} value={g}>Haftada bir: {HAFTA_GUNLERI[g]}</option>)}
              </select>
              <p className="muted" style={{ margin: '6px 0 0', fontSize: 14 }}>{ayar.olcumGunu == null ? 'Her gün her ineğin sütü ayrı girilir.' : `Yalnız ${HAFTA_GUNLERI[ayar.olcumGunu]} günleri her inek ölçülür; diğer günler günün toplamı girilir. Raporlar ölçülen günlerin ortalamasını gösterir.`}</p>
              {!ayar.olcumEki && yonetici && veri.kaynak === 'supabase' && <Note ton="warn" icon={CircleAlert}>{OLCUM_AYAR_EK}</Note>}
            </div>}
            {alan === 'sut' && ayar.sutTakip === 'hayvan' && yonetici && !ayar.sagimEki && veri.kaynak === 'supabase' && <Note ton="warn" icon={CircleAlert}>Sağım sırasının kaydedilmesi için Supabase'te 20261216000001_sagim_sirasi.sql dosyası çalıştırılmalı.</Note>}
          </div>
        ))}
        <div className="field" style={{ marginBottom: 14 }}>
          <span className="lbl" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><ClipboardList aria-hidden />Görev atama</span>
          <Anahtar etiket="Personele iş verme" acik={ayar.gorev} onChange={(v) => void ayarDegistir({ gorev: v }, v ? 'Görev atama açıldı' : 'Görev atama kapatıldı')}
            alt={ayar.gorev ? 'Açık: "Görevler" sayfasından kişiye veya herkese iş verilir, yapıldı olarak işaretlenir.' : 'Kapalı: yalnız otomatik hatırlatmalar görünür. Açınca personele iş verebilirsiniz.'} />
          {ayar.gorev && <div className="ayar-alt">
            <span className="lbl" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Camera aria-hidden />İş bitince fotoğraf</span>
            <Segmented label="İş bitince fotoğraf" value={ayar.gorevFoto} onChange={(v: GorevFotoAyar) => void ayarDegistir({ gorevFoto: v },
              v === 'kapali' ? 'Görev fotoğrafı kapatıldı' : v === 'istege' ? 'İş bitince isteğe bağlı fotoğraf açıldı' : 'İş bitince fotoğraf zorunlu oldu')}
              options={[{ v: 'kapali', l: 'Kapalı' }, { v: 'istege', l: 'İsteğe bağlı' }, { v: 'zorunlu', l: 'Zorunlu' }]} />
            <p className="muted" style={{ margin: '6px 0 0', fontSize: 14 }}>{ayar.gorevFoto === 'zorunlu' ? 'Personel işi fotoğraf çekmeden "Yapıldı" diyemez.' : ayar.gorevFoto === 'istege' ? '"Yapıldı" derken isteyen fotoğraf ekler.' : 'İş bitince fotoğraf istenmez.'}</p>
          </div>}
          {!ayar.ek && sahip && veri.kaynak === 'supabase' && <Note ton="warn" icon={CircleAlert}>Görev ve fotoğraf ayarlarının kaydedilmesi için Supabase'te 20261213000001_gelismis_ayar.sql dosyası çalıştırılmalı.</Note>}
        </div>
        <div className="field" style={{ marginBottom: 14 }}>
          <span className="lbl" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Scale aria-hidden />Besi</span>
          <Anahtar etiket="Besi takibi" acik={ayar.besi} onChange={(v) => void ayarDegistir({ besi: v }, v ? 'Besi takibi açıldı' : 'Besi takibi kapatıldı')}
            alt={ayar.besi ? 'Açık: Diğer › Besi ekranı, hayvan sayfasında Tartım düğmesi ve kartı görünür.' : 'Kapalı: Besi ekranı ve tartım gizlidir. Açınca tartım, günlük kilo artışı ve tahmini değer takip edilir.'} />
          {!ayar.besiEki && yonetici && veri.kaynak === 'supabase' && <Note ton="warn" icon={CircleAlert}>{BESI_AYAR_EK}</Note>}
        </div>
        <div className="field" style={{ marginBottom: 14 }}>
          <span className="lbl" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><LogOut aria-hidden />Personel yetkisi</span>
          <Anahtar etiket="Personel hayvanı sürüden çıkarabilsin" acik={ayar.personelCikis} onChange={(v) => void ayarDegistir({ personelCikis: v }, v ? 'Personel hayvanı sürüden çıkarabilir' : 'Sürüden çıkarma yalnız sahip ve yöneticide')}
            alt={ayar.personelCikis ? 'Açık: sınırlı personel hayvanı satıldı, kesildi, öldü… diye sürüden çıkarabilir.' : 'Kapalı: satış, kesim ve ölüm kaydını yalnız işletme sahibi ve yönetici girer; personel "Sürüden çıkar" düğmesini görmez.'} />
          {!ayar.personelCikisEki && yonetici && veri.kaynak === 'supabase' && <Note ton="warn" icon={CircleAlert}>{PERSONEL_CIKIS_EK} Çalıştırılana kadar personel hayvanı sürüden çıkarabilir.</Note>}
        </div>
        <p className="muted" style={{ margin: 0 }}>Bu ayarlar işletmedeki herkes için geçerlidir. Değişiklik yalnız sonraki kayıtları etkiler; geçmiş kayıtlar dönüştürülmez. Kim, ne zaman değiştirdi: {sahip ? <Link to="/islem-gecmisi">İşlem geçmişi</Link> : 'İşlem geçmişi'}.</p>
      </Card>
      <AsistanAyar />
      <OrnekTemizleKarti /></div>}

      </div>
      </div>}

      {(bolum.menu || goster('hesap')) && <button className="btn block cikis-btn" onClick={() => void cikis()}><LogOut aria-hidden />Çıkış yap</button>}

      {adAcik && <IsletmeBilgiFormu kapat={() => setAdAcik(false)} />}
      {siraAcik && <SagimSirasiFormu kapat={() => setSiraAcik(false)} />}

      <BottomSheet open={!!onay} title={onay ? MOD[onay.alan].ad + ' değişikliği' : ''} onClose={() => setOnay(null)}>
        {onay && (() => {
          const M = MOD[onay.alan] as unknown as { sec: Record<string, [string, string]>; etki: Record<string, string[]> };
          return (
            <div className="form">
              <div className="calc" style={{ background: 'var(--surface-2)' }}><div><div className="muted">Şu an</div><b style={{ fontSize: 17 }}>{M.sec[mevcut(onay.alan)][0]}</b></div><ArrowRight aria-hidden /><div style={{ textAlign: 'right' }}><div className="muted">Yeni</div><b style={{ fontSize: 17 }}>{M.sec[onay.v][0]}</b></div></div>
              <div><b>Bugünden itibaren şunlar değişir:</b><ul style={{ margin: '6px 0 0', paddingLeft: 20 }}>{M.etki[onay.v].map((x) => <li key={x}>{x}</li>)}</ul></div>
              <Note icon={ShieldCheck}>Geçmiş kayıtlar silinmez ve dönüştürülmez. Değişiklik tarih ve kullanıcıyla kayda yazılır.</Note>
              <button className="btn block primary" onClick={async () => { if (await ayarDegistir(onay.alan === 'sut' ? { sutTakip: onay.v as 'tank' | 'hayvan' } : { yemTakip: onay.v as 'grup' | 'hayvan' }, M.sec[onay.v][0] + ' seçildi')) setOnay(null); }}><Check aria-hidden />Değişikliği onayla</button>
              <button className="btn block" onClick={() => setOnay(null)}>Vazgeç</button>
            </div>
          );
        })()}
      </BottomSheet>
    </>
  );
}

/** Üreme süreleri (Bölüm 15.1; Sürüm 3.31): hatırlatma ve üreme durumu hesapları bu sürelerle yapılır */
export const UREME_ALAN: { k: keyof UremeAyar; ad: string; birim: string; ipucu: string }[] = [
  { k: 'tohumYasAy', ad: 'İlk tohumlama yaşı', birim: 'ay', ipucu: 'Düve bu yaşa gelince "tohumlanabilir" sayılır.' },
  { k: 'dongu', ad: 'Kızgınlık döngüsü', birim: 'gün', ipucu: 'Bir sonraki kızgınlık beklenen gün sayısı.' },
  { k: 'kontrolGun', ad: 'Gebelik kontrolü', birim: 'gün', ipucu: 'Tohumlamadan kaç gün sonra kontrol hatırlatılır.' },
  { k: 'gebelik', ad: 'Gebelik süresi', birim: 'gün', ipucu: 'Tahmini doğum tarihi buna göre hesaplanır.' },
  { k: 'kuruOnce', ad: 'Kuruya çıkarma', birim: 'gün önce', ipucu: 'Doğumdan kaç gün önce kuruya çıkarılır.' },
  { k: 'dinlenme', ad: 'Doğum sonrası dinlenme', birim: 'gün', ipucu: 'Doğumdan sonra tohumlamaya kadar beklenen süre.' },
  { k: 'sutKesmeGun', ad: 'Buzağı sütten kesme', birim: 'gün', ipucu: 'Buzağı kaç günlükken sütten kesilir.' },
  { k: 'sorunluEsik', ad: 'Sorunlu sayılma', birim: 'tutmayan', ipucu: 'Üst üste bu kadar tohumlama tutmazsa "sorunlu – veterinere göster" uyarısı çıkar.' },
];

function UremeSureleriKarti({ yonetici }: { yonetici: boolean }) {
  const app = useApp();
  const { veri, yaz: w } = useVeri();
  const u = veri.isletme.ayar.ureme;
  const [acik, setAcik] = useState(false);
  const [f, setF] = useState<Record<string, string>>({});
  const [hata, setHata] = useState<Record<string, string>>({});
  const [kayit, setKayit] = useState(false);
  const farkli = UREME_ALAN.filter((a) => u[a.k] !== UREME_VARSAYILAN[a.k]).length;
  const ac = () => { setF(Object.fromEntries(UREME_ALAN.map((a) => [a.k, String(u[a.k])]))); setHata({}); setAcik(true); };
  const kaydet = async () => {
    const h: Record<string, string> = {};
    const yeni = { ...u };
    for (const a of UREME_ALAN) {
      const [min, max] = UREME_ARALIK[a.k];
      const v = parseTL(String(f[a.k] ?? ''));
      if (!String(f[a.k] ?? '').trim() || !Number.isInteger(v) || v < min || v > max) h[a.k] = `${min} ile ${max} arasında tam sayı girin.`;
      else yeni[a.k] = v;
    }
    setHata(h);
    if (Object.keys(h).length) return;
    setKayit(true);
    const e = await w.uremeAyarKaydet(yeni);
    setKayit(false);
    app.toast(e ?? 'Üreme süreleri kaydedildi; hatırlatmalar yeni sürelerle hesaplanıyor');
    if (!e) setAcik(false);
  };
  return (
    <Card title="Üreme süreleri" icon={HeartHandshake} right={yonetici && <button className="btn sm" onClick={ac}><Pencil aria-hidden />Düzenle</button>}>
      <KV rows={UREME_ALAN.map((a) => [a.ad, <>{nf(u[a.k])} {a.birim}{u[a.k] !== UREME_VARSAYILAN[a.k] && <span className="muted"> (önerilen {UREME_VARSAYILAN[a.k]})</span>}</>] as [string, React.ReactNode])} />
      <p className="muted" style={{ margin: '8px 0 0', fontSize: 14 }}>{farkli ? `${farkli} süre önerilen değerden farklı. ` : 'Önerilen süreler kullanılıyor. '}Üreme sayfası, hatırlatmalar ve doğum tahminleri bu sürelerle hesaplanır.</p>
      <BottomSheet open={acik} title="Üreme süreleri" onClose={() => setAcik(false)}>
        <div className="form">
          <Note icon={Info}>Değişiklik bütün hayvanların hatırlatmalarını ve tahmini tarihlerini yeniden hesaplar. Kayıtlı olaylar (tohumlama, doğum…) değişmez.</Note>
          {UREME_ALAN.map((a) => (
            <SayiAlani key={a.k} etiket={a.ad} birim={a.birim} deger={f[a.k] ?? ''} onChange={(v) => { setF((x) => ({ ...x, [a.k]: v })); setHata((x) => ({ ...x, [a.k]: '' })); }}
              ipucu={<>{a.ipucu} Önerilen: {UREME_VARSAYILAN[a.k]} ({UREME_ARALIK[a.k][0]}–{UREME_ARALIK[a.k][1]})</>} hata={hata[a.k] || undefined} />
          ))}
          <button className="btn block" onClick={() => { setF(Object.fromEntries(UREME_ALAN.map((a) => [a.k, String(UREME_VARSAYILAN[a.k])]))); setHata({}); }}><RotateCcw aria-hidden />Önerilen değerlere dön</button>
          <button className="btn block primary" disabled={kayit} onClick={() => void kaydet()}><Check aria-hidden />{kayit ? 'Kaydediliyor…' : 'Kaydet'}</button>
        </div>
      </BottomSheet>
    </Card>
  );
}

/** Sürüm 4.40: oturum açıkken yeni şifre belirleme (eski şifre Supabase oturumuyla doğrulanmış sayılır) */
function SifreDegistir({ kapat }: { kapat: () => void }) {
  const app = useApp();
  const [s1, setS1] = useState('');
  const [s2, setS2] = useState('');
  const [h, setH] = useState<Record<string, string>>({});
  const [bekle, setBekle] = useState(false);
  const kaydet = async () => {
    const y: Record<string, string> = {};
    if (s1.length < 8) y.s1 = 'Şifre en az 8 karakter olmalı.';
    else if (!/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(s1) || !/\d/.test(s1)) y.s1 = 'Şifrede en az bir harf ve bir rakam olmalı.';
    if (!y.s1 && s1 !== s2) y.s2 = 'İki şifre aynı değil.';
    setH(y); if (Object.keys(y).length) return;
    if (!supabase) { kapat(); return; }
    setBekle(true);
    const { error } = await supabase.auth.updateUser({ password: s1 });
    setBekle(false);
    if (error) { setH({ genel: /same|different/i.test(error.message) ? 'Yeni şifre eskisiyle aynı olamaz.' : /weak|short|length/i.test(error.message) ? 'Şifre çok zayıf. En az 8 karakter, harf ve rakam kullanın.' : 'Şifre kaydedilemedi: ' + error.message }); return; }
    app.toast('Şifreniz değişti. Bir sonraki girişte yeni şifrenizi kullanın.');
    kapat();
  };
  return (
    <BottomSheet open title="Şifremi değiştir" onClose={kapat}>
      <div className="form">
        <div className="field"><label htmlFor="sd_1">Yeni şifre</label><SifreGirdisi id="sd_1" autoComplete="new-password" value={s1} onChange={(e) => { setS1(e.target.value); setH({}); }} invalid={!!h.s1} />
          <span className="hint">En az 8 karakter; harf ve rakam içersin.</span>{h.s1 && <span className="err" role="alert">{h.s1}</span>}</div>
        <div className="field"><label htmlFor="sd_2">Yeni şifre (tekrar)</label><SifreGirdisi id="sd_2" autoComplete="new-password" value={s2} onChange={(e) => { setS2(e.target.value); setH({}); }} invalid={!!h.s2} />
          {h.s2 && <span className="err" role="alert">{h.s2}</span>}</div>
        {h.genel && <Note ton="danger" icon={CircleAlert}>{h.genel}</Note>}
        <button className="btn primary block" onClick={() => void kaydet()} disabled={bekle}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Şifreyi kaydet'}</button>
      </div>
    </BottomSheet>
  );
}

/** Hesap: e-posta (değişmez) ve girişte e-posta yerine kullanılabilecek kullanıcı adı */
const KADI = /^[a-z0-9][a-z0-9._]{2,29}$/;
function HesapKarti() {
  const app = useApp();
  const { veri, yaz: w } = useVeri();
  const ben = veri.uyeler.find((u) => u.id === veri.benId);
  const [fotoIs, setFotoIs] = useState(false);
  const fotoSec = async (f: File) => { setFotoIs(true); const e = await w.profilFotoYukle(f); setFotoIs(false); app.toast(e ?? 'Profil fotoğrafınız kaydedildi'); };
  const fotoKaldir = async () => { setFotoIs(true); const e = await w.profilFotoKaldir(); setFotoIs(false); app.toast(e ?? 'Profil fotoğrafı kaldırıldı'); };
  const [kadi, setKadi] = useState<string | null | undefined>(undefined); // undefined = yükleniyor, null = yok
  const [adAcik, setAdAcik] = useState(false);
  const [adV, setAdV] = useState('');
  const [adHata, setAdHata] = useState('');
  const [sifreAcik, setSifreAcik] = useState(false);
  // Sürüm 4.44: telefon hesabın kendi bilgisinde (Supabase kimlik kaydı) durur; başka kullanıcılara gösterilmez
  const [tel, setTel] = useState<string | undefined>(undefined);
  const [telAcik, setTelAcik] = useState(false);
  const [telV, setTelV] = useState('');
  const [telHata, setTelHata] = useState('');
  useEffect(() => {
    if (!supabase || veri.kaynak === 'demo') { setTel(''); return; }
    void supabase.auth.getUser().then(({ data }) => setTel(String(data.user?.user_metadata?.telefon ?? '')));
  }, [veri.kaynak]);
  const telKaydet = async () => {
    const d = telefonDuzelt(telV);
    if (d === null) { setTelHata('Numarayı 0 ile başlayan 11 hane olarak yazın (ör. 0532 123 45 67).'); return; }
    if (supabase && veri.kaynak !== 'demo') {
      setK(true); const { error } = await supabase.auth.updateUser({ data: { telefon: d || null } }); setK(false);
      if (error) { setTelHata('Kaydedilemedi: ' + error.message); return; }
    }
    setTel(d); setTelAcik(false); app.toast(d ? 'Telefon numaranız kaydedildi' : 'Telefon numaranız silindi');
  };
  const adKaydet = async () => {
    setK(true); const e = await w.adimiDegistir(adV); setK(false);
    if (e) { setAdHata(e); return; }
    setAdAcik(false); app.toast('Adınız kaydedildi');
  };
  const [acik, setAcik] = useState(false);
  const [v, setV] = useState('');
  const [hata, setHata] = useState('');
  const [k, setK] = useState(false);
  const yukle = async () => {
    if (!supabase || veri.kaynak === 'demo') { setKadi(null); return; }
    const { data: u } = await supabase.auth.getUser();
    const { data, error } = await supabase.from('user_profiles').select('kullanici_adi').eq('user_id', u.user?.id ?? '').maybeSingle();
    setKadi(error ? null : (data?.kullanici_adi ?? null));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { void yukle(); }, []);
  const kaydet = async () => {
    const x = v.trim().toLocaleLowerCase('tr-TR');
    if (!KADI.test(x)) { setHata('3–30 karakter; yalnız küçük İngilizce harf (ç, ğ, ı, ö, ş, ü olmadan), rakam, nokta ve alt çizgi. Harf veya rakamla başlamalı.'); return; }
    if (!supabase || veri.kaynak === 'demo') { setKadi(x); setAcik(false); app.toast('Kullanıcı adı kaydedildi (deneme modu)'); return; }
    setK(true);
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from('user_profiles').upsert({ user_id: u.user!.id, kullanici_adi: x, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    setK(false);
    if (error) {
      setHata(error.code === '23505' ? 'Bu kullanıcı adı başkası tarafından alınmış. Başka bir ad deneyin.'
        : /user_profiles|PGRST/.test(error.message + error.code) ? 'Kullanıcı adı özelliği için Supabase\'te SQL eki henüz çalıştırılmamış.'
        : 'Kaydedilemedi: ' + error.message);
      return;
    }
    setKadi(x); setAcik(false);
    app.toast(`Kullanıcı adınız "${x}" oldu. Girişte e-posta yerine bunu yazabilirsiniz.`);
  };
  return (
    <Card title="Hesap" icon={UserRound} right={kadi !== undefined && <button className="btn sm" onClick={() => { setV(kadi ?? ''); setHata(''); setAcik(true); }}><Pencil aria-hidden />{kadi ? 'Değiştir' : 'Kullanıcı adı al'}</button>}>
      <div className="profil-foto">
        <Avatar ad={ben?.ad ?? app.oturum?.eposta ?? ''} foto={ben?.foto} boyut={72} />
        <div style={{ minWidth: 0 }}>
          <b>{ben?.ad ?? 'Profil fotoğrafı'}</b>
          <div className="pf-dugmeler">
            <FotoDugmesi sinif="btn sm" etiket={fotoIs ? 'Yükleniyor…' : ben?.foto ? 'Fotoğrafı değiştir' : 'Profil fotoğrafı ekle'} sec={(f) => { if (!fotoIs) void fotoSec(f); }} />
            {ben?.foto && <button className="btn sm" disabled={fotoIs} onClick={() => void fotoKaldir()}>Kaldır</button>}
          </div>
          {!veri.profilEki && <span className="muted" style={{ fontSize: 14 }}>{PROFIL_EK}</span>}
        </div>
      </div>
      {/* Sürüm 4.40: kişi adını ve şifresini kendisi değiştirir */}
      <div className="pf-dugmeler" style={{ margin: '4px 0 10px' }}>
        <button className="btn sm" onClick={() => { setAdV(ben?.ad ?? ''); setAdHata(''); setAdAcik(true); }}><Pencil aria-hidden />Adımı değiştir</button>
        <button className="btn sm" disabled={tel === undefined} onClick={() => { setTelV(tel ? telefonGoster(tel) : ''); setTelHata(''); setTelAcik(true); }}><Phone aria-hidden />{tel ? 'Telefonumu değiştir' : 'Telefon ekle'}</button>
        {!app.oturum?.demo && <button className="btn sm" onClick={() => setSifreAcik(true)}><KeyRound aria-hidden />Şifremi değiştir</button>}
      </div>
      <KV rows={[
        [app.oturum?.eposta?.endsWith(PERSONEL_EK) ? 'Hesap' : 'E-posta', <>{gorunenHesap(app.oturum?.eposta)}<br /><span className="muted">{{ sahip: 'İşletme sahibi', yonetici: 'Yönetici', personel: 'Sınırlı personel' }[veri.isletme.rol]}</span></>],
        ['Telefon', tel === undefined ? '…' : tel ? <span className="num">{telefonGoster(tel)}</span> : <span className="muted">Eklenmedi</span>],
        ['Kullanıcı adı', kadi === undefined ? '…' : kadi ? <b>{kadi}</b> : <span className="muted">Yok (girişte yalnız e-posta)</span>],
        ['Yasal', <><Link to="/kvkk">Aydınlatma Metni</Link><br /><Link to="/kosullar">Kullanım Koşulları</Link></>],
      ]} />
      <BottomSheet open={adAcik} title="Adımı değiştir" onClose={() => setAdAcik(false)}>
        <div className="form">
          <MetinAlani etiket="Adınız soyadınız" deger={adV} onChange={(x) => { setAdV(x); setAdHata(''); }} hata={adHata} otomatikOdak ipucu="Görevlerde, işlem geçmişinde ve personel listesinde bu ad görünür." />
          <button className="btn primary block" onClick={() => void adKaydet()} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
        </div>
      </BottomSheet>
      <BottomSheet open={telAcik} title="Telefon numaram" onClose={() => setTelAcik(false)}>
        <div className="form">
          <div className="field"><label htmlFor="pf_tel">Cep telefonu</label>
            <input id="pf_tel" className="inp num" type="tel" inputMode="tel" autoComplete="tel" placeholder="0532 123 45 67" value={telV} data-autofocus
              aria-invalid={!!telHata} onChange={(e) => { setTelV(e.target.value); setTelHata(''); }} />
            <span className="hint">Hesabınızda saklanır, başka kullanıcılara gösterilmez. Silmek için kutuyu boşaltıp kaydedin.</span>
            {telHata && <span className="err" role="alert">{telHata}</span>}</div>
          <button className="btn primary block" onClick={() => void telKaydet()} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
        </div>
      </BottomSheet>
      {sifreAcik && <SifreDegistir kapat={() => setSifreAcik(false)} />}
      <BottomSheet open={acik} title="Kullanıcı adı belirle" onClose={() => setAcik(false)}>
        <div className="form">
          <MetinAlani etiket="Kullanıcı adı" deger={v} onChange={(x) => { setV(x.toLocaleLowerCase('tr-TR').replace(/\s/g, '')); setHata(''); }} hata={hata} otomatikOdak yerTutucu="ör. ciftlik.sahibi"
            ipucu="Girişte e-posta yerine bunu yazabilirsiniz. Şifre aynı kalır. Küçük harf, rakam, nokta, alt çizgi." />
          {hata && hata.startsWith('Kaydedilemedi') && <Note ton="danger" icon={CircleAlert}>{hata}</Note>}
          <button className="btn primary block" onClick={kaydet} disabled={k}><Check aria-hidden />{k ? 'Kaydediliyor…' : 'Kaydet'}</button>
        </div>
      </BottomSheet>
    </Card>
  );
}
