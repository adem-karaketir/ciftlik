/** Yönetim panelinin iki adımlı girişi (Sürüm 5.8): kod ekranı, telefon eşleştirme penceresi ve Ayarlar kartı. */
import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { CircleAlert, Copy, LogIn, LogOut, Plus, ShieldCheck, Smartphone, Trash2 } from 'lucide-react';
import { BottomSheet } from '../components/BottomSheet';
import { onayla } from '../components/Onay';
import { Badge, Card, Note } from '../components/ui';
import { cihazKaldir, cihazlar, eslestirBasla, eslestirOnayla, ikiAdimHatasi, kodGir, type Cihaz, type Eslesme } from '../data/ikiAdim';
import { fmtD } from '../lib/format';
import { useApp } from '../state/AppContext';

const hataYaz = (e: unknown) => ikiAdimHatasi((e ?? {}) as Parameters<typeof ikiAdimHatasi>[0]);
const DUSER = 'Kodu girince, bu hesabın kod girilmemiş diğer telefon ve bilgisayarlardaki oturumu kapanır; oralarda yeniden giriş yapılır. Kayıtlar silinmez.';

/** 6 haneli kod kutusu ve düğmesi; `gonder` hata fırlatırsa kutunun altında yazar */
function KodFormu({ dugme, gonder }: { dugme: string; gonder: (kod: string) => Promise<void> }) {
  const id = useId();
  const [kod, setKod] = useState('');
  const [hata, setHata] = useState('');
  const [bekle, setBekle] = useState(false);
  const yolla = async (e: FormEvent) => {
    e.preventDefault();
    if (bekle) return;
    if (kod.length !== 6) return setHata('Telefondaki 6 rakamı yazın.');
    setBekle(true); setHata('');
    try { await gonder(kod); } catch (x) { setHata(hataYaz(x)); setKod(''); setBekle(false); }
  };
  return (
    <form className="form" onSubmit={(e) => void yolla(e)} noValidate>
      <div className="field"><label htmlFor={id}>6 haneli kod</label>
        <input id={id} className={`inp iki-adim-kod ${hata ? 'invalid' : ''}`} inputMode="numeric" autoComplete="one-time-code" maxLength={7} value={kod} aria-invalid={!!hata} aria-describedby={hata ? id + 'h' : undefined}
          onChange={(e) => { setKod(e.target.value.replace(/\D/g, '').slice(0, 6)); setHata(''); }} />
        {hata && <p className="err" id={id + 'h'} role="alert">{hata}</p>}</div>
      <button className="btn primary block" disabled={bekle}><LogIn aria-hidden />{bekle ? 'Kontrol ediliyor…' : dugme}</button>
    </form>
  );
}

/** Şifreden sonraki ikinci adım: kod girilmeden panel açılmaz */
export function KodEkrani({ tamam, cikis }: { tamam: () => void; cikis: () => void }) {
  return (
    <main className="login giris-sahne"><div className="login-card">
      <h1 className="yonetim-giris-baslik"><ShieldCheck aria-hidden />Telefonunuzdaki kod</h1>
      <p className="muted">Eşleştirdiğiniz telefonda <b>Agrovia Yönetim</b> satırındaki kodu yazın. iPhone'da Parolalar › Kodlar bölümündedir.</p>
      <KodFormu dugme="Panele gir" gonder={async (k) => { await kodGir(k); tamam(); }} />
      <details className="yd-soru" style={{ marginTop: 14 }}><summary>Telefonum yanımda değil</summary>
        <p style={{ margin: '10px 14px' }}>Eşleştirdiğiniz ikinci cihaz varsa onun kodu da olur. Hiçbiri yoksa eşleştirme yalnız Supabase hesabınızdan kaldırılabilir; çiftlik uygulamanız kodsuz çalışmaya devam eder.</p></details>
      <button className="btn block" style={{ marginTop: 10 }} onClick={cikis}><LogOut aria-hidden />Çıkış yap</button>
    </div></main>
  );
}

function Eslestir({ x, bitti }: { x: Eslesme; bitti: () => void }) {
  const { toast } = useApp();
  const telefon = /iPhone|iPad|Android/.test(navigator.userAgent);
  const kopyala = () => void navigator.clipboard.writeText(x.anahtar).then(() => toast('Kopyalandı'), () => toast('Kopyalanamadı; elle yazın'));
  return (
    <div className="form">
      {telefon && <a className="btn primary block" href={x.baglanti}><Smartphone aria-hidden />Bu telefona ekle</a>}
      <ol className="yd-adimlar" style={{ margin: 0, paddingLeft: 22 }}>
        <li>{telefon ? 'Yukarıdaki düğmeye basın ya da başka telefonla kareyi okutun.' : 'Telefonunuzun kamerasını açıp bu kareyi okutun.'}</li>
        <li>iPhone kendi <b>Parolalar</b> uygulamasına ekler. Android'de Google Authenticator gerekir.</li>
        <li>Telefonda çıkan 6 rakamı aşağıya yazın.</li>
      </ol>
      <img className="iki-adim-kare" src={x.qr} alt="Telefonla okutulacak kare kod" width={200} height={200} />
      <details className="yd-soru"><summary>Kare okunmuyor</summary><div style={{ padding: '10px 14px' }}><p className="muted" style={{ marginTop: 0 }}>Bu anahtarı uygulamaya elle ekleyin. Kimseye göndermeyin.</p>
        <code style={{ overflowWrap: 'anywhere' }}>{x.anahtar}</code><button type="button" className="btn sm" style={{ marginTop: 8 }} onClick={kopyala}><Copy aria-hidden />Kopyala</button></div></details>
      <p className="muted" style={{ margin: 0 }}>{DUSER}</p>
      <KodFormu dugme="Eşleştir" gonder={async (k) => { await eslestirOnayla(x.id, k); bitti(); }} />
    </div>
  );
}

/** Yönetim › Ayarlar kartı */
export function IkiAdimKarti({ degisti }: { degisti: () => void }) {
  const { toast } = useApp();
  const [L, setL] = useState<Cihaz[] | null>(null);
  const [hata, setHata] = useState('');
  const [es, setEs] = useState<Eslesme | null>(null);
  const [bekle, setBekle] = useState(false);
  const yukle = useCallback(async () => { try { setL(await cihazlar()); } catch (e) { setHata(hataYaz(e)); } }, []);
  useEffect(() => { void yukle(); }, [yukle]);
  const yap = async (is: () => Promise<void>) => { setBekle(true); setHata(''); try { await is(); } catch (e) { setHata(hataYaz(e)); } finally { setBekle(false); } };
  const kaldir = async (c: Cihaz) => {
    const son = L?.length === 1;
    if (!(await onayla(son ? `${c.ad} kaldırılsın mı? Başka cihaz kalmadığı için panel yalnız şifreyle açılır.` : `${c.ad} kaldırılsın mı? O cihazın kodları artık geçmez.`, 'Evet, kaldır', true))) return;
    await yap(async () => { await cihazKaldir(c.id); await yukle(); degisti(); toast('Cihaz kaldırıldı'); });
  };
  const acik = !!L?.length;
  return (
    <Card title="İki adımlı giriş" icon={ShieldCheck} right={L && <Badge ton={acik ? 'ok' : 'warn'}>{acik ? 'Açık' : 'Kapalı'}</Badge>}>
      <div className="form">
        <p className="muted" style={{ margin: 0 }}>{acik ? 'Panel, şifreden sonra telefonunuzdaki kodu da ister. Çiftlik uygulaması kod istemez.' : 'Şifreniz başkasının eline geçse bile panel açılmasın. Telefonunuzu bir kez eşleştirirsiniz; ücretsizdir.'}</p>
        {L?.map((c) => <div key={c.id} className="iki-adim-cihaz"><Smartphone aria-hidden /><div style={{ flex: 1 }}><b>{c.ad}</b><div className="muted">{fmtD(c.tarih)} tarihinde eklendi</div></div>
          <button className="icon-btn" aria-label={`${c.ad} kaldır`} disabled={bekle} onClick={() => void kaldir(c)}><Trash2 aria-hidden /></button></div>)}
        {L?.length === 1 && <Note icon={Smartphone}>Telefonunuz kaybolursa panele giremezsiniz. İkinci bir cihaz daha eşleştirin.</Note>}
        {hata && <Note ton="warn" icon={CircleAlert}>{hata}</Note>}
        <button className={'btn block' + (acik ? '' : ' primary')} disabled={bekle || !L} onClick={() => void yap(async () => setEs(await eslestirBasla()))}><Plus aria-hidden />{acik ? 'Cihaz ekle' : 'Telefonumu eşleştir'}</button>
      </div>
      <BottomSheet open={!!es} title="Telefonu eşleştir" onClose={() => setEs(null)}>
        {es && <Eslestir key={es.id} x={es} bitti={() => { setEs(null); toast('İki adımlı giriş açıldı'); void yukle(); degisti(); }} />}
      </BottomSheet>
    </Card>
  );
}
