/**
 * Kooperatif paneli > Çalışanlar (Sürüm 3.91, Bölüm 43.5.10): yönetici süt toplayıcılarına ve diğer yöneticilere
 * kullanıcı adı + geçici şifreyle hesap açar, üyeleri toplayıcılara atar, toplayıcının ekranını önizler.
 * Süt toplayıcı yalnız kendisine atanan üyeleri görür; kaydettiği miktarı değiştiremez, fiyat ve tutarları göremez.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Aciklama } from '../components/Kisalt';
import { aramaEslesir } from '../domain/hayvan';
import { Navigate, useNavigate } from 'react-router-dom';
import { Check, CircleAlert, Eye, KeyRound, ListChecks, Phone, RefreshCw, Search, ShieldAlert, Trash2, UserCheck, UserPlus, Users, UserX } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { nf, neZaman } from '../lib/format';
import { geciciSifre, KADI, kadiOner, sifreUygun } from '../lib/hesapAdi';
import { calisanAdi, KOOP_ROL_ACIKLAMA, KOOP_ROL_AD, type KoopCalisan, type KoopRol, type KoopUye } from '../domain/kooperatif';
import { CALISAN_EK } from '../data/koopKaynak';
import { Badge, EmptyState, Note, Segmented } from '../components/ui';
import { Alan, MetinAlani } from '../components/form';
import { BottomSheet } from '../components/BottomSheet';
import { Avatar } from '../components/Avatar';
import { GirisBilgisi } from '../components/GirisBilgisi';
import { BekleyenDavetler, SutcuKodu } from '../components/SutcuDavetleri';
import { sutcuDavetleri, sutcuDavetVer, type SutcuDavet, type VerilenKod } from '../data/sutcuDavet';
import { useKoop } from './koopBaglam';
import { KoopKonumlar } from '../components/KoopKonumlar';
import { telefonKontrol } from '../domain/telefon';

type Bilgi = { ad: string; kadi: string; sifre: string; yeni: boolean };

export function KoopCalisanlar() {
  const { yonetici, calisanlar, calisanEki, demo, tumUyeler, onizle, koop, calisanYenile } = useKoop();
  const nav = useNavigate();
  const [ekle, setEkle] = useState(false);
  const [secId, setSecId] = useState<string | null>(null);
  const [ataId, setAtaId] = useState<string | null>(null);
  const [bilgi, setBilgi] = useState<Bilgi | null>(null);
  // Bekleyen sütçü davetleri; null: 80. dosya kurulu değil (kod seçeneği gösterilmez)
  const [davetler, setDavetler] = useState<SutcuDavet[] | null>(null);
  const [kod, setKod] = useState<VerilenKod | null>(null);
  const acik = yonetici && calisanEki;
  const davetYukle = useCallback(() => { if (acik) void sutcuDavetleri(koop.id, demo).then(setDavetler).catch(() => { /* eldeki liste kalır */ }); }, [acik, koop.id, demo]);
  // Sütçü hesabını kodla açınca listeye girsin: sayfa açılınca ve uygulamaya dönünce iki liste de tazelenir
  useEffect(() => {
    if (!acik) return;
    davetYukle();
    const don = () => { if (document.visibilityState === 'visible') { davetYukle(); calisanYenile(); } };
    document.addEventListener('visibilitychange', don);
    return () => document.removeEventListener('visibilitychange', don);
  }, [acik, davetYukle, calisanYenile]);
  useEffect(() => { if (acik) calisanYenile(); /* yalnız sayfa açılınca */ }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!yonetici) return <Navigate to="/kooperatif" replace />;
  const baslik = <div className="page-title"><h1 style={{ flex: 1 }}>Çalışanlar</h1>{calisanEki && calisanlar && <button className="btn sm primary" onClick={() => setEkle(true)}><UserPlus aria-hidden />Çalışan ekle</button>}</div>;
  if (!calisanEki) return <>{baslik}<Note ton="warn" icon={ShieldAlert}>{CALISAN_EK}</Note></>;
  if (!calisanlar) return <>{baslik}<p className="muted">Yükleniyor…</p></>;
  const sec = calisanlar.find((c) => c.id === secId) ?? null;
  const ata = calisanlar.find((c) => c.id === ataId) ?? null;
  const aktifUye = tumUyeler.filter((u) => u.aktif);
  const aktifToplayici = new Set(calisanlar.filter((c) => c.aktif).map((c) => c.id));
  const atanmamis = aktifUye.filter((u) => !u.toplayiciId || !aktifToplayici.has(u.toplayiciId));
  const toplayiciVar = calisanlar.some((c) => c.rol === 'personel');
  return (
    <>
      {baslik}
      <Note icon={Users}>Süt toplayıcılarınıza {davetler ? 'davet kodu verin' : 'hesap açın'} ve her birine üyelerini atayın. <Aciklama baslik="Toplayıcı neleri görür?">Toplayıcı kendi telefonundan <b>kullanıcı adı ve şifresiyle</b> girer; yalnız kendisine atanan üyelerin sütünü görür ve girer. Kaydettiği miktarı değiştiremez (düzeltmeyi yönetici yapar), süt fiyatını ve tutarları göremez.{demo && ' Deneme modunda açılan hesaplar giriş yapamaz; "Ekranını önizle" ile toplayıcının gördüğünü görebilirsiniz.'}</Aciklama></Note>
      {toplayiciVar && atanmamis.length > 0 && <Note ton="warn" icon={CircleAlert}><b>{atanmamis.length} üye hiçbir toplayıcıya atanmamış.</b> Bu üyelerin sütünü yalnız yöneticiler girebilir. Bir toplayıcıya dokunup "Üyelerini ata"yı kullanın.</Note>}
      {davetler && <BekleyenDavetler liste={davetler} koopId={koop.id} demo={demo} yenile={davetYukle} kodVerildi={setKod} />}
      <div className="menu koop-calisanlar">{calisanlar.map((c) => (
        <button key={c.id} onClick={() => setSecId(c.id)} className={c.aktif ? '' : 'pasif'}>
          <Avatar ad={calisanAdi(c)} boyut={40} />
          <span><span className="mt">{calisanAdi(c)}{c.ben ? ' (siz)' : ''}</span><br />
            <span className="ms2">{[KOOP_ROL_AD[c.rol], c.kullaniciAdi ?? c.eposta, c.telefon].filter(Boolean).join(' • ')}</span><br />
            <span className="ms2">{c.rol === 'personel' ? `${c.uyeSayisi} üye • bugün ${c.bugunUye ? `${c.bugunUye} üye, ${nf(c.bugunKg, Number.isInteger(c.bugunKg) ? 0 : 1)} L` : 'kayıt yok'}` : c.uyeSayisi ? `${c.uyeSayisi} üye atanmış` : 'Bütün üyeleri görür'}{c.sonGiris ? ` • son giriş ${neZaman(c.sonGiris)}` : c.kullaniciAdi ? ' • henüz giriş yapmadı' : ''}</span></span>
          {/* Görev ikinci satırda yazar; rozet yalnız ana yönetici, pasif ve yönetici için (telefonda yazıya yer kalsın) */}
          {(c.ana || !c.aktif || c.rol === 'yonetici') && <span className="koop-sag">{c.ana ? <Badge ton="earth">Ana yönetici</Badge> : !c.aktif ? <Badge ton="warn">Pasif</Badge> : <Badge ton="earth">{KOOP_ROL_AD.yonetici}</Badge>}</span>}
        </button>))}</div>
      {/* Sürüm 3.97: mesai saatleri ve toplayıcıların konum haritası */}
      <KoopKonumlar koopId={koop.id} demo={demo} />
      {!toplayiciVar && <EmptyState icon={UserPlus} title="Henüz süt toplayıcı yok" text="Sütü köylerden toplayan çalışanlarınız için hesap açın; her birine hangi üyelerin sütünü toplayacağını atayın." />}
      {ekle && <CalisanEkle kodVar={!!davetler} kapat={() => setEkle(false)} kodVerildi={(k) => { setEkle(false); setKod(k); davetYukle(); }} tamam={(b) => { setEkle(false); setBilgi(b); }} />}
      {sec && <CalisanYonet c={sec} kapat={() => setSecId(null)} sifreVerildi={(s) => setBilgi({ ad: calisanAdi(sec), kadi: sec.kullaniciAdi ?? '', sifre: s, yeni: false })}
        ata={() => { setAtaId(sec.id); setSecId(null); }} onizle={() => { onizle(sec); setSecId(null); nav('/kooperatif'); }} />}
      {ata && <UyeAtama c={ata} kapat={() => setAtaId(null)} />}
      {kod && <SutcuKodu k={kod} koopAd={koop.ad} demo={demo} kapat={() => setKod(null)} />}
      {bilgi && <GirisBilgisi b={bilgi} kime="Çalışana" kapat={() => setBilgi(null)} />}
    </>
  );
}

function CalisanEkle({ kapat, tamam, kodVar, kodVerildi }: { kapat: () => void; tamam: (b: Bilgi) => void; kodVar: boolean; kodVerildi: (k: VerilenKod) => void }) {
  const { calisanAc, demo, koop } = useKoop();
  const [yol, setYol] = useState<'kod' | 'hesap'>('kod');
  const [ad, setAd] = useState('');
  const [kadi, setKadi] = useState('');
  const [kadiElle, setKadiElle] = useState(false);
  const [tel, setTel] = useState('');
  const [rol, setRol] = useState<KoopRol>('personel');
  const [sifre, setSifre] = useState(geciciSifre);
  const [h, setH] = useState<{ alan: string; m: string } | null>(null);
  const [bekle, setBekle] = useState(false);
  const kodla = kodVar && rol === 'personel' && yol === 'kod'; // kod yalnız süt toplayıcıya verilir
  const kaydet = async () => {
    const a = ad.trim().replace(/\s+/g, ' ');
    if (a.length < 2) return setH({ alan: 'ad', m: 'Çalışanın adını soyadını yazın.' });
    if (!kodla && !KADI.test(kadi)) return setH({ alan: 'kadi', m: '3–30 karakter; küçük harf, rakam, nokta, alt çizgi. Harf veya rakamla başlamalı.' });
    const t = telefonKontrol(tel);
    if (!t.ok) return setH({ alan: 'tel', m: t.hata });
    if (kodla) {
      setBekle(true); const r = await sutcuDavetVer(koop.id, { ad: a, telefon: t.deger || undefined }, demo); setBekle(false);
      return 'hata' in r ? setH({ alan: 'genel', m: r.hata }) : kodVerildi(r);
    }
    if (!sifreUygun(sifre)) return setH({ alan: 'sifre', m: 'En az 8 karakter; harf ve rakam içermeli.' });
    setBekle(true);
    const e = await calisanAc({ ad: a, kadi, telefon: t.deger || undefined, rol, sifre });
    setBekle(false);
    if (e) return setH({ alan: /kullanıcı adı/i.test(e) ? 'kadi' : 'genel', m: e });
    tamam({ ad: a, kadi, sifre, yeni: true });
  };
  return (
    <BottomSheet open title="Çalışan ekle" onClose={kapat}>
      <div className="form">
        <MetinAlani etiket="Adı soyadı" deger={ad} otomatikOdak hata={h?.alan === 'ad' ? h.m : undefined}
          onChange={(v) => { setAd(v); setH(null); if (!kadiElle) setKadi(kadiOner(v)); }} yerTutucu="Ör. Serkan Aksoy" />
        <MetinAlani etiket="Telefon (isteğe bağlı)" deger={tel} onChange={(v) => { setTel(v); setH(null); }} hata={h?.alan === 'tel' ? h.m : undefined} yerTutucu="0532 111 22 33" tur="tel" />
        <Alan etiket="Görevi">
          <Segmented label="Görevi" value={rol} onChange={setRol} options={[{ v: 'personel', l: KOOP_ROL_AD.personel }, { v: 'yonetici', l: KOOP_ROL_AD.yonetici }]} />
        </Alan>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>{KOOP_ROL_ACIKLAMA[rol]}</p>
        {kodVar && rol === 'personel' && <Alan etiket="Hesap nasıl açılsın?">
          <Segmented label="Hesap nasıl açılsın?" value={yol} onChange={(v) => { setYol(v); setH(null); }} options={[{ v: 'kod', l: 'Davet koduyla' }, { v: 'hesap', l: 'Ben açayım' }]} />
        </Alan>}
        {kodla ? <p className="muted" style={{ margin: 0, fontSize: 14 }}>Size bir kod verilir. Sütçü kodu yazıp kullanıcı adını ve şifresini kendisi belirler.</p> : <>
        <MetinAlani etiket="Kullanıcı adı" deger={kadi} hata={h?.alan === 'kadi' ? h.m : undefined} yerTutucu="ör. serkan.aksoy"
          onChange={(v) => { setKadi(v.toLocaleLowerCase('tr-TR').replace(/\s/g, '')); setKadiElle(true); setH(null); }} ipucu="Çalışan girişte bunu yazar. Sonradan değiştirilmez." />
        <MetinAlani etiket="Geçici şifre" deger={sifre} onChange={(v) => { setSifre(v.trim()); setH(null); }} hata={h?.alan === 'sifre' ? h.m : undefined}
          ipucu="Çalışan ilk girişte kendi şifresini belirler." />
        <button type="button" className="linkbtn" style={{ alignSelf: 'flex-start', display: 'inline-flex', gap: 6, alignItems: 'center' }} onClick={() => setSifre(geciciSifre())}><RefreshCw aria-hidden />Yeni şifre üret</button>
        </>}
        {demo && !kodla && <Note icon={CircleAlert}>Deneme modunda hesap gerçekten açılmaz; çalışan listeye eklenir ve ataması yapılabilir.</Note>}
        {h?.alan === 'genel' && <Note ton="danger" icon={CircleAlert}>{h.m}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={bekle}>{kodla ? <><KeyRound aria-hidden />{bekle ? 'Hazırlanıyor…' : 'Davet kodu oluştur'}</> : <><UserPlus aria-hidden />{bekle ? 'Açılıyor…' : 'Hesabı aç'}</>}</button>
      </div>
    </BottomSheet>
  );
}

function CalisanYonet({ c, kapat, sifreVerildi, ata, onizle }: { c: KoopCalisan; kapat: () => void; sifreVerildi: (s: string) => void; ata: () => void; onizle: () => void }) {
  const { calisanGuncelle, calisanSifre, calisanSil, demo } = useKoop();
  const { toast } = useApp();
  const [ad, setAd] = useState(c.ad ?? '');
  const [tel, setTel] = useState(c.telefon ?? '');
  const [rol, setRol] = useState<KoopRol>(c.rol);
  const [h, setH] = useState('');
  const [bekle, setBekle] = useState(false);
  const [onay, setOnay] = useState<'pasif' | 'sil' | null>(null);
  const kilit = c.ana || c.ben;
  const degisti = ad.trim() !== (c.ad ?? '') || tel.trim() !== (c.telefon ?? '') || rol !== c.rol;
  const isle = async (fn: () => Promise<string | null>, mesaj: string, kapan = true) => {
    setBekle(true); setH('');
    const e = await fn();
    setBekle(false);
    if (e) { setH(e); return false; }
    toast(mesaj); if (kapan) kapat();
    return true;
  };
  const kaydet = () => {
    if (ad.trim() && ad.trim().length < 2) return setH('Adı en az 2 harf olmalı.');
    const t = telefonKontrol(tel);
    if (!t.ok) return setH(t.hata);
    void isle(() => calisanGuncelle(c.id, { ad: ad.trim() || undefined, telefon: t.deger || undefined, rol, aktif: c.aktif }), `${ad.trim() || calisanAdi(c)} güncellendi`);
  };
  return (
    <BottomSheet open title={calisanAdi(c)} onClose={kapat}>
      <div className="form">
        <div className="ozet">
          <div><span>Kullanıcı adı</span><b>{c.kullaniciAdi ?? (c.eposta ? 'e-postayla girer' : '—')}</b></div>
          <div><span>Görevi</span><b>{c.ana ? 'Ana yönetici' : KOOP_ROL_AD[c.rol]}</b></div>
          <div><span>Durum</span><b>{c.aktif ? 'Etkin' : 'Pasif'}</b></div>
          {c.rol === 'personel' && <div><span>Atanan üye</span><b>{c.uyeSayisi}</b></div>}
        </div>
        {c.eposta && <p className="muted" style={{ margin: 0, fontSize: 14 }}>E-posta: {c.eposta}</p>}
        {c.telefon && <a className="btn block" href={'tel:' + c.telefon.replace(/[^\d+]/g, '')}><Phone aria-hidden />Ara: {c.telefon}</a>}
        {c.aktif && c.rol === 'personel' && <>
          <button className="btn block primary" onClick={ata}><ListChecks aria-hidden />Üyelerini ata ({c.uyeSayisi})</button>
          <button className="btn block" onClick={onizle}><Eye aria-hidden />Ekranını önizle</button>
        </>}
        <MetinAlani etiket="Adı soyadı" deger={ad} onChange={(v) => { setAd(v); setH(''); }} />
        <MetinAlani etiket="Telefon" deger={tel} onChange={(v) => { setTel(v); setH(''); }} tur="tel" yerTutucu="0532 111 22 33" />
        {!kilit && <Alan etiket="Görevi"><Segmented label="Görevi" value={rol} onChange={setRol} options={[{ v: 'personel', l: KOOP_ROL_AD.personel }, { v: 'yonetici', l: KOOP_ROL_AD.yonetici }]} /></Alan>}
        {!kilit && rol !== c.rol && <p className="muted" style={{ margin: 0, fontSize: 14 }}>{KOOP_ROL_ACIKLAMA[rol]}</p>}
        {degisti && <button className="btn block primary" disabled={bekle} onClick={kaydet}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : 'Kaydet'}</button>}
        {kilit && <p className="muted" style={{ margin: 0, fontSize: 14 }}>{c.ana ? 'Ana yöneticinin görevi ve durumu değiştirilemez; e-postasını platform yönetimi değiştirir.' : 'Kendi görevinizi veya durumunuzu değiştiremezsiniz.'}</p>}
        {!c.ben && c.kullaniciAdi && c.aktif && (
          <button className="btn block" disabled={bekle} onClick={async () => { const s = geciciSifre(); if (await isle(() => calisanSifre(c.id, s), 'Yeni geçici şifre verildi', false)) sifreVerildi(s); }}>
            <KeyRound aria-hidden />Şifresini sıfırla (yeni geçici şifre)
          </button>)}
        {!kilit && (c.aktif ? (onay === 'pasif' ? <>
          <Note ton="warn" icon={CircleAlert}>Pasif çalışan giriş yapamaz ve hiçbir kaydı göremez. Girdiği kayıtlar ve ataması silinmez; istediğinizde yeniden etkinleştirebilirsiniz.{c.uyeSayisi ? ` Atanan ${c.uyeSayisi} üyenin sütünü bu sürede yöneticiler girer.` : ''}</Note>
          <button className="btn block danger" disabled={bekle} onClick={() => void isle(() => calisanGuncelle(c.id, { ad: c.ad, telefon: c.telefon, rol: c.rol, aktif: false }), `${calisanAdi(c)} pasifleştirildi`)}><UserX aria-hidden />Evet, pasifleştir</button>
        </> : <button className="btn block" onClick={() => setOnay('pasif')}><UserX aria-hidden />Pasifleştir</button>)
          : <button className="btn block primary" disabled={bekle} onClick={() => void isle(() => calisanGuncelle(c.id, { ad: c.ad, telefon: c.telefon, rol: c.rol, aktif: true }), `${calisanAdi(c)} yeniden etkin`)}><UserCheck aria-hidden />Yeniden etkinleştir</button>)}
        {!kilit && (onay === 'sil' ? <>
          <Note ton="danger" icon={CircleAlert}><b>{calisanAdi(c)}</b> kooperatiften kaldırılacak: giriş yapamaz{c.kullaniciAdi ? ', kullanıcı adıyla açılan hesabı kalıcı olarak kapanır' : ''}. Atandığı üyeler atamasız kalır. Girdiği süt kayıtları ve geçmişi silinmez. <b>Bu işlem geri alınamaz.</b> Geçici olarak durdurmak için "Pasifleştir"i kullanın.</Note>
          <button className="btn block danger" disabled={bekle} onClick={() => void isle(() => calisanSil(c.id), `${calisanAdi(c)} kaldırıldı`)}><Trash2 aria-hidden />{bekle ? 'Kaldırılıyor…' : 'Evet, kaldır'}</button>
          <button className="btn block" disabled={bekle} onClick={() => setOnay(null)}>Vazgeç</button>
        </> : <button className="btn block danger-outline" onClick={() => setOnay('sil')}><Trash2 aria-hidden />Kooperatiften kaldır</button>)}
        {demo && <p className="muted" style={{ margin: 0, fontSize: 14 }}>Deneme modu: değişiklikler yalnız bu tarayıcıda tutulur.</p>}
        {h && <Note ton="danger" icon={CircleAlert}>{h}</Note>}
      </div>
    </BottomSheet>
  );
}

/** Toplayıcıya üye ataması: köy köy seçilebilir; başka toplayıcıdaki üye seçilirse ona geçer */
function UyeAtama({ c, kapat }: { c: KoopCalisan; kapat: () => void }) {
  const { tumUyeler, calisanlar, uyeAta } = useKoop();
  const { toast } = useApp();
  const aktif = useMemo(() => tumUyeler.filter((u) => u.aktif), [tumUyeler]);
  const [secili, setSecili] = useState<Set<string>>(() => new Set(aktif.filter((u) => u.toplayiciId === c.id).map((u) => u.id)));
  const [ara, setAra] = useState('');
  const [bekle, setBekle] = useState(false);
  const [h, setH] = useState('');
  const kimde = (u: KoopUye) => (u.toplayiciId && u.toplayiciId !== c.id ? calisanlar?.find((x) => x.id === u.toplayiciId) : undefined);
  const koyler = useMemo(() => { const m = new Map<string, number>(); for (const u of aktif) m.set(u.koy || 'Köy yazılmamış', (m.get(u.koy || 'Köy yazılmamış') ?? 0) + 1); return [...m].sort((a, b) => a[0].localeCompare(b[0], 'tr')); }, [aktif]);
  const L = aktif.filter((u) => aramaEslesir(ara, u.ad, u.no, u.koy));
  const degis = (id: string) => setSecili((s) => { const y = new Set(s); if (y.has(id)) y.delete(id); else y.add(id); return y; });
  const koyDegis = (koy: string) => {
    const K = aktif.filter((u) => (u.koy || 'Köy yazılmamış') === koy).map((u) => u.id);
    const hepsi = K.every((id) => secili.has(id));
    setSecili((s) => { const y = new Set(s); K.forEach((id) => (hepsi ? y.delete(id) : y.add(id))); return y; });
  };
  const gecen = aktif.filter((u) => secili.has(u.id) && kimde(u)).length;
  const kaydet = async () => {
    setBekle(true); setH('');
    const e = await uyeAta(c.id, [...secili]);
    setBekle(false);
    if (e) return setH(e);
    toast(`${calisanAdi(c)}: ${secili.size} üye atandı`);
    kapat();
  };
  return (
    <BottomSheet open title={`${calisanAdi(c)} – üyeleri`} onClose={kapat}>
      <div className="form">
        <p className="muted" style={{ margin: 0 }}>Bu toplayıcının sütünü toplayacağı üyeleri seçin. Köy adına dokunarak o köyün bütün üyelerini birden seçebilirsiniz.</p>
        <div className="koop-koy-cips" role="group" aria-label="Köye göre seç">{koyler.map(([k, n]) => {
          const K = aktif.filter((u) => (u.koy || 'Köy yazılmamış') === k); const s = K.filter((u) => secili.has(u.id)).length;
          return <button key={k} type="button" aria-pressed={s === K.length} className={s && s < K.length ? 'kismen' : ''} onClick={() => koyDegis(k)}>{k} <small>{s}/{n}</small></button>; })}</div>
        <div className="koop-ara koop-ara-tam"><Search aria-hidden /><input className="inp" aria-label="Üye ara" value={ara} onChange={(e) => setAra(e.target.value)} placeholder="Ad, üye no veya köy" /></div>
        <ul className="koop-atama">{L.map((u) => { const b = kimde(u); return (
          <li key={u.id}><label>
            <input type="checkbox" checked={secili.has(u.id)} onChange={() => degis(u.id)} />
            <span className="koop-no">{u.no}</span>
            <span className="ad"><b>{u.ad}</b><small>{[u.koy, b ? `şu an ${calisanAdi(b)}${b.aktif ? '' : ' (pasif)'} topluyor` : u.toplayiciId === c.id ? 'bu toplayıcıda' : 'atanmamış'].filter(Boolean).join(' • ')}</small></span>
          </label></li>); })}</ul>
        {gecen > 0 && <Note ton="warn" icon={CircleAlert}>Seçtiğiniz {gecen} üye şu an başka bir toplayıcıda; kaydedince bu toplayıcıya geçer.</Note>}
        {h && <Note ton="danger" icon={CircleAlert}>{h}</Note>}
        <button className="btn primary block" disabled={bekle} onClick={kaydet}><Check aria-hidden />{bekle ? 'Kaydediliyor…' : `Kaydet (${secili.size} üye)`}</button>
      </div>
    </BottomSheet>
  );
}
