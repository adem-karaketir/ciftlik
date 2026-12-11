import { useCallback, useEffect, useState } from 'react';
import { Check, CircleAlert, Copy, KeyRound, RefreshCw, ShieldCheck, Trash2, UserCheck, UserPlus, UserX, Users } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useVeri } from '../data/VeriContext';
import { supabase } from '../lib/supabase';
import { durum } from '../lib/cevrimici';
import { BottomSheet } from '../components/BottomSheet';
import { Alan, MetinAlani } from '../components/form';
import { Badge, Card, Note, Segmented } from '../components/ui';
import { Avatar } from '../components/Avatar';

/** Ayarlar > Kullanıcılar: işletme sahibi personele kullanıcı adı + geçici şifreyle hesap açar (Bölüm 2.1, Sürüm 3.13) */
type Rol = 'sahip' | 'yonetici' | 'personel';
interface Kullanici { user_id: string; ad_soyad: string | null; rol: Rol; aktif: boolean; kullanici_adi: string | null; eposta: string | null; son_giris: string | null; ben: boolean; son_gorulme?: string | null; silindi?: boolean }
const ROL_AD: Record<Rol, string> = { sahip: 'İşletme sahibi', yonetici: 'Yönetici', personel: 'Sınırlı personel' };
const ROL_ACIKLAMA = { yonetici: 'Her şeyi görür ve girer; kullanıcı açamaz, sınırlı personeli işletmeden çıkarabilir.', personel: 'Süt, hayvan ve yem girer; kooperatif carisini ve finansı göremez.' };
const KADI = /^[a-z0-9][a-z0-9._]{2,29}$/;
const sifreUygun = (s: string) => s.length >= 8 && /[A-Za-zÇĞİÖŞÜçğıöşü]/.test(s) && /\d/.test(s);
/** Okunması kolay geçici şifre (karışan harfler yok): ör. "tarla-4827" */
export function geciciSifre() {
  const K = ['tarla', 'ahir', 'yonca', 'buzagi', 'saman', 'mera', 'koyun', 'inek', 'arpa', 'bugday', 'yayla', 'pinar'];
  const r = new Uint32Array(2); crypto.getRandomValues(r);
  return `${K[r[0] % K.length]}-${String(1000 + (r[1] % 9000))}`;
}
const kadiOner = (ad: string) => ad.toLocaleLowerCase('tr-TR').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ş/g, 's').replace(/ü/g, 'u')
  .trim().replace(/\s+/g, '.').replace(/[^a-z0-9._]/g, '').slice(0, 30);

function hata(e: { code?: string; message: string }) {
  if (/personel_sil/.test(e.message)) return 'Kullanıcı çıkarma eki (SQL) henüz çalıştırılmamış. Supabase\'te 20261228000001_kullanici_sil.sql dosyasını çalıştırın.';
  if (e.code === 'PGRST202' || /personel_(ac|listesi|sifre|rol|durum)/.test(e.message)) return 'Personel eki (SQL) henüz çalıştırılmamış. Supabase\'te personel SQL dosyasını çalıştırın.';
  if (e.code === 'P0001') return e.message;
  if (e.code === '42501') return 'Bu işlemi yalnız işletme sahibi yapabilir.';
  if (/fetch|network|Failed/i.test(e.message)) return 'İnternet bağlantısı yok gibi görünüyor.';
  return 'İşlem yapılamadı: ' + e.message;
}

/** Sahip her şeyi yönetir; yönetici listeyi görür ve yalnız sınırlı personeli işletmeden çıkarabilir (Sürüm 3.63) */
export function KullanicilarKarti() {
  const { veri } = useVeri();
  const farm = veri.isletme.id;
  const sahip = veri.isletme.rol === 'sahip';
  const demo = veri.kaynak === 'demo' || !supabase;
  const [liste, setListe] = useState<Kullanici[] | null>(null);
  const [yukHata, setYukHata] = useState('');
  const [ekle, setEkle] = useState(false);
  const [secili, setSecili] = useState<Kullanici | null>(null);
  const [bilgi, setBilgi] = useState<{ ad: string; kadi: string; sifre: string; yeni: boolean } | null>(null);

  const yukle = useCallback(async () => {
    if (demo) {
      setListe((l) => l ?? [
        { user_id: 'd1', ad_soyad: 'Siz (örnek)', rol: 'sahip', aktif: true, kullanici_adi: null, eposta: 'ornek@agrovia', son_giris: new Date().toISOString(), ben: true },
        { user_id: 'd2', ad_soyad: 'Mehmet Usta (örnek)', rol: 'personel', aktif: true, kullanici_adi: 'mehmet.usta', eposta: null, son_giris: null, ben: false, son_gorulme: new Date(Date.now() - 25 * 60000).toISOString() },
        { user_id: 'd3', ad_soyad: 'Hasan Çoban (örnek)', rol: 'personel', aktif: true, kullanici_adi: 'hasan.coban', eposta: null, son_giris: null, ben: false, son_gorulme: new Date().toISOString() },
      ]);
      return;
    }
    const { data, error } = await supabase!.rpc('personel_listesi', { p_farm: farm });
    if (error) { setYukHata(hata(error)); return; }
    setYukHata(''); setListe(((data ?? []) as Kullanici[]).filter((k) => !k.silindi));
  }, [demo, farm]);
  useEffect(() => { void yukle(); }, [yukle]);
  // Liste dakikada bir tazelenir (kim çevrimiçi)
  const [, setSaat] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => { if (document.visibilityState === 'visible') { setSaat((x) => x + 1); if (!demo) void yukle(); } }, 60_000);
    return () => window.clearInterval(t);
  }, [demo, yukle]);

  /** Sunucu işlemi; deneme modunda listeyi yerelde değiştirir */
  const calis = async (fn: string, arg: Record<string, unknown>, demoDegis?: (l: Kullanici[]) => Kullanici[]): Promise<string | null> => {
    if (demo) { if (demoDegis) setListe((l) => demoDegis(l ?? [])); return null; }
    const { error } = await supabase!.rpc(fn, { p_farm: farm, ...arg });
    if (error) return hata(error);
    await yukle();
    return null;
  };

  // Yönetici: liste eki çalıştırılmadıysa (yalnız sahip görür) kart hiç gösterilmez
  if (!sahip && yukHata) return null;
  return (
    <Card title="Kullanıcılar" icon={Users} right={sahip && <button className="btn sm primary" onClick={() => setEkle(true)}><UserPlus aria-hidden />Personel ekle</button>}>
      {demo && <Note icon={CircleAlert}>Deneme modunda eklenen kullanıcılar kaydedilmez ve giriş yapamaz.</Note>}
      {yukHata ? <Note ton="warn" icon={CircleAlert}>{yukHata}</Note>
        : !liste ? <span className="muted">Yükleniyor…</span>
        : (
          <ul className="kul-liste">
            {liste.map((k) => (
              <li key={k.user_id} className={k.aktif ? '' : 'pasif'}>
                <Avatar ad={k.ad_soyad || k.kullanici_adi || k.eposta || ''} foto={veri.uyeler.find((u) => (k.ben ? u.id === veri.benId : u.id === k.user_id))?.foto} boyut={40} />
                <div className="kul-bilgi">
                  <b className="kul-ad"><span className={`kul-nokta${durum(k).cevrimici ? ' acik' : ''}`} aria-hidden />{k.ad_soyad || k.kullanici_adi || k.eposta}{k.ben && ' (siz)'}</b>
                  <span className="muted">{k.kullanici_adi ? <>Kullanıcı adı: <b>{k.kullanici_adi}</b></> : k.eposta}</span>
                  <span className={durum(k).cevrimici ? 'kul-durum acik' : 'muted'}>{durum(k).metin}</span>
                </div>
                <div className="kul-sag">
                  <Badge ton={k.rol === 'sahip' ? 'ok' : k.rol === 'yonetici' ? 'info' : 'neutral'}>{ROL_AD[k.rol]}</Badge>
                  {!k.aktif && <Badge ton="danger">Pasif</Badge>}
                  {(sahip ? k.rol !== 'sahip' : k.rol === 'personel') && !k.ben && <button className="btn sm" onClick={() => setSecili(k)}>Yönet</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      {sahip && <p className="muted" style={{ margin: '8px 0 0', fontSize: 14 }}>Personel e-posta olmadan, verdiğiniz <b>kullanıcı adı</b> ve <b>geçici şifre</b>yle girer; ilk girişte kendi şifresini belirler.</p>}
      {!sahip && <p className="muted" style={{ margin: '8px 0 0', fontSize: 14 }}>Yönetici olarak sınırlı personeli işletmeden çıkarabilirsiniz. Hesap açma, şifre ve yetki işlemlerini işletme sahibi yapar.</p>}

      {ekle && <PersonelEkle kapat={() => setEkle(false)} calis={calis} tamam={(b) => { setEkle(false); setBilgi({ ...b, yeni: true }); }} />}
      {secili && <PersonelYonet k={secili} sahip={sahip} kapat={() => setSecili(null)} calis={calis} sifreVerildi={(sifre) => { setBilgi({ ad: secili.ad_soyad ?? '', kadi: secili.kullanici_adi ?? '', sifre, yeni: false }); setSecili(null); }} />}
      {bilgi && <GirisBilgisi b={bilgi} kapat={() => setBilgi(null)} />}
    </Card>
  );
}

type Calis = (fn: string, arg: Record<string, unknown>, demoDegis?: (l: Kullanici[]) => Kullanici[]) => Promise<string | null>;

function PersonelEkle({ kapat, calis, tamam }: { kapat: () => void; calis: Calis; tamam: (b: { ad: string; kadi: string; sifre: string }) => void }) {
  const [ad, setAd] = useState('');
  const [kadi, setKadi] = useState('');
  const [kadiElle, setKadiElle] = useState(false);
  const [rol, setRol] = useState<'personel' | 'yonetici'>('personel');
  const [sifre, setSifre] = useState(geciciSifre);
  const [h, setH] = useState<{ alan: string; m: string } | null>(null);
  const [bekle, setBekle] = useState(false);
  const kaydet = async () => {
    const a = ad.trim().replace(/\s+/g, ' ');
    if (a.length < 2) return setH({ alan: 'ad', m: 'Personelin adını soyadını yazın.' });
    if (!KADI.test(kadi)) return setH({ alan: 'kadi', m: '3–30 karakter; küçük harf, rakam, nokta, alt çizgi. Harf veya rakamla başlamalı.' });
    if (!sifreUygun(sifre)) return setH({ alan: 'sifre', m: 'En az 8 karakter; harf ve rakam içermeli.' });
    setBekle(true);
    const e = await calis('personel_ac', { p_kullanici: kadi, p_ad_soyad: a, p_rol: rol, p_sifre: sifre },
      (l) => [...l, { user_id: 'd' + Date.now(), ad_soyad: a, rol, aktif: true, kullanici_adi: kadi, eposta: null, son_giris: null, ben: false }]);
    setBekle(false);
    if (e) return setH({ alan: /kullanıcı adı/i.test(e) ? 'kadi' : 'genel', m: e });
    tamam({ ad: a, kadi, sifre });
  };
  return (
    <BottomSheet open title="Personel ekle" onClose={kapat}>
      <div className="form">
        <MetinAlani etiket="Adı soyadı" deger={ad} otomatikOdak hata={h?.alan === 'ad' ? h.m : undefined}
          onChange={(v) => { setAd(v); setH(null); if (!kadiElle) setKadi(kadiOner(v)); }} yerTutucu="Ör. Mehmet Yılmaz" />
        <MetinAlani etiket="Kullanıcı adı" deger={kadi} hata={h?.alan === 'kadi' ? h.m : undefined} yerTutucu="ör. mehmet.yilmaz"
          onChange={(v) => { setKadi(v.toLocaleLowerCase('tr-TR').replace(/\s/g, '')); setKadiElle(true); setH(null); }} ipucu="Personel girişte bunu yazar. Sonradan değiştirilmez." />
        <Alan etiket="Yetkisi">
          <Segmented label="Rol" value={rol} onChange={setRol} options={[{ v: 'personel', l: 'Sınırlı personel' }, { v: 'yonetici', l: 'Yönetici' }]} />
        </Alan>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>{ROL_ACIKLAMA[rol]}</p>
        <MetinAlani etiket="Geçici şifre" deger={sifre} onChange={(v) => { setSifre(v.trim()); setH(null); }} hata={h?.alan === 'sifre' ? h.m : undefined}
          ipucu="Personel ilk girişte kendi şifresini belirler." />
        <button type="button" className="linkbtn" style={{ alignSelf: 'flex-start', display: 'inline-flex', gap: 6, alignItems: 'center' }} onClick={() => setSifre(geciciSifre())}><RefreshCw aria-hidden />Yeni şifre üret</button>
        {h?.alan === 'genel' && <Note ton="danger" icon={CircleAlert}>{h.m}</Note>}
        <button className="btn primary block" onClick={kaydet} disabled={bekle}><UserPlus aria-hidden />{bekle ? 'Açılıyor…' : 'Hesabı aç'}</button>
      </div>
    </BottomSheet>
  );
}

function PersonelYonet({ k, sahip, kapat, calis, sifreVerildi }: { k: Kullanici; sahip: boolean; kapat: () => void; calis: Calis; sifreVerildi: (s: string) => void }) {
  const app = useApp();
  const [h, setH] = useState('');
  const [bekle, setBekle] = useState(false);
  const [pasifOnay, setPasifOnay] = useState(false);
  const [silOnay, setSilOnay] = useState(false);
  const ad = k.ad_soyad || k.kullanici_adi || 'Kullanıcı';
  const sil = async () => {
    setBekle(true); setH('');
    const e = await calis('personel_sil', { p_user: k.user_id }, (l) => l.filter((x) => x.user_id !== k.user_id));
    setBekle(false);
    if (e) { setH(e); return; }
    app.toast(`${ad} işletmeden çıkarıldı`);
    kapat();
  };
  const isle = async (fn: string, arg: Record<string, unknown>, degis: (x: Kullanici) => Kullanici, mesaj: string) => {
    setBekle(true); setH('');
    const e = await calis(fn, { p_user: k.user_id, ...arg }, (l) => l.map((x) => (x.user_id === k.user_id ? degis(x) : x)));
    setBekle(false);
    if (e) { setH(e); return false; }
    app.toast(mesaj);
    return true;
  };
  const yeniRol = k.rol === 'yonetici' ? 'personel' : 'yonetici';
  return (
    <BottomSheet open title={k.ad_soyad || k.kullanici_adi || 'Kullanıcı'} onClose={kapat}>
      <div className="form">
        <div className="ozet">
          <div><span>Kullanıcı adı</span><b>{k.kullanici_adi ?? '—'}</b></div>
          <div><span>Yetkisi</span><b>{ROL_AD[k.rol]}</b></div>
          <div><span>Durum</span><b>{k.aktif ? 'Etkin' : 'Pasif'}</b></div>
        </div>
        {sahip && k.kullanici_adi && !k.eposta && k.aktif && (
          <button className="btn block" disabled={bekle} onClick={async () => { const s = geciciSifre(); if (await isle('personel_sifre', { p_sifre: s }, (x) => x, 'Yeni geçici şifre verildi')) sifreVerildi(s); }}>
            <KeyRound aria-hidden />Şifresini sıfırla (yeni geçici şifre)
          </button>
        )}
        {sahip && k.aktif && <button className="btn block" disabled={bekle} onClick={async () => { if (await isle('personel_rol', { p_rol: yeniRol }, (x) => ({ ...x, rol: yeniRol }), `Yetki: ${ROL_AD[yeniRol]}`)) kapat(); }}>
          <ShieldCheck aria-hidden />{ROL_AD[yeniRol]} yap
        </button>}
        {sahip && (k.aktif ? (pasifOnay ? (
          <>
            <Note ton="warn" icon={CircleAlert}>Pasif kullanıcı giriş yapamaz ve hiçbir veriyi göremez. Girdiği kayıtlar silinmez. İstediğinizde yeniden etkinleştirebilirsiniz.</Note>
            <button className="btn block danger" disabled={bekle} onClick={async () => { if (await isle('personel_durum', { p_aktif: false }, (x) => ({ ...x, aktif: false }), 'Kullanıcı pasifleştirildi')) kapat(); }}><UserX aria-hidden />Evet, pasifleştir</button>
          </>
        ) : <button className="btn block" onClick={() => setPasifOnay(true)}><UserX aria-hidden />Pasifleştir</button>)
          : <button className="btn block primary" disabled={bekle} onClick={async () => { if (await isle('personel_durum', { p_aktif: true }, (x) => ({ ...x, aktif: true }), 'Kullanıcı yeniden etkin')) kapat(); }}><UserCheck aria-hidden />Yeniden etkinleştir</button>)}
        {silOnay ? (
          <>
            <Note ton="danger" icon={CircleAlert}><b>{ad}</b> işletmeden çıkarılacak: listeden kalkar, giriş yapamaz ve hiçbir veriyi göremez.{k.kullanici_adi && !k.eposta ? ' Kullanıcı adıyla açılan hesabı kalıcı olarak kapanır.' : ''} Girdiği kayıtlar silinmez, işlem geçmişinde adı görünür; ona verilmiş görevler herkese açılır. <b>Bu işlem geri alınamaz.</b>{sahip ? ' Geçici olarak durdurmak için "Pasifleştir"i kullanın.' : ''}</Note>
            <button className="btn block danger" disabled={bekle} onClick={sil}><Trash2 aria-hidden />{bekle ? 'Çıkarılıyor…' : 'Evet, işletmeden çıkar'}</button>
            <button className="btn block" disabled={bekle} onClick={() => setSilOnay(false)}>Vazgeç</button>
          </>
        ) : <button className="btn block danger-outline" onClick={() => { setSilOnay(true); setPasifOnay(false); }}><Trash2 aria-hidden />İşletmeden çıkar</button>}
        {h && <Note ton="danger" icon={CircleAlert}>{h}</Note>}
      </div>
    </BottomSheet>
  );
}

/** Açılan hesabın giriş bilgileri: şifre yalnız bu ekranda bir kez görünür */
function GirisBilgisi({ b, kapat }: { b: { ad: string; kadi: string; sifre: string; yeni: boolean }; kapat: () => void }) {
  const app = useApp();
  const metin = `${app.uygulamaAdi} giriş bilgileriniz\nAdres: ${window.location.origin}\nKullanıcı adı: ${b.kadi}\nGeçici şifre: ${b.sifre}\nİlk girişte kendi şifrenizi belirleyeceksiniz.`;
  const kopyala = async () => { try { await navigator.clipboard.writeText(metin); app.toast('Giriş bilgileri kopyalandı'); } catch { app.toast('Kopyalanamadı; bilgileri elle yazın'); } };
  return (
    <BottomSheet open title={b.yeni ? 'Hesap açıldı' : 'Yeni geçici şifre'} onClose={kapat}>
      <div className="form">
        <p style={{ margin: 0 }}><b>{b.ad}</b> için giriş bilgileri:</p>
        <div className="ozet num">
          <div><span>Adres</span><b>{window.location.host}</b></div>
          <div><span>Kullanıcı adı</span><b>{b.kadi}</b></div>
          <div><span>Geçici şifre</span><b>{b.sifre}</b></div>
        </div>
        <Note icon={CircleAlert}>Bu şifre yalnız şimdi görünür. Personele elden veya mesajla iletin; ilk girişte kendi şifresini belirleyecek.</Note>
        <button className="btn block" onClick={kopyala}><Copy aria-hidden />Bilgileri kopyala</button>
        <button className="btn block primary" onClick={kapat}><Check aria-hidden />Tamam</button>
      </div>
    </BottomSheet>
  );
}
