/** Sürüm 5.21: süt toplayıcının internetsiz kayıtları – üstteki şerit ve kabul edilmeyen kayıtlar kartı */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CircleAlert, RefreshCw, Trash2, WifiOff } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { useBaglanti } from '../lib/baglanti';
import { fmtD, fmtDs, isoD, sutYaz } from '../lib/format';
import { kayitliMiktar, kayitNo, type KoopBekleyen, type SunucuSutu } from '../data/koopBekleyen';
import { VARDIYA_AD } from '../data/koopSagim';
import type { KoopKuyruk } from '../pages/koopInternetsiz';
import { Card, Note } from './ui';
import { onayla } from './Onay';

const gun = (t: string) => new Date(t + 'T00:00:00');
const neZaman = (x: KoopBekleyen) => fmtD(gun(x.tarih)) + (x.v ? ' ' + VARDIYA_AD[x.v].toLocaleLowerCase('tr-TR') : '');

/** Her sayfanın üstünde: internet yoksa ne çalışır; gönderilemeyen kayıt varsa nereye bakılır */
export function KoopInternetSeridi({ kuyruk, sutSayfasi }: { kuyruk: KoopKuyruk; sutSayfasi: boolean }) {
  const bag = useBaglanti();
  const bekleyen = kuyruk.liste.filter((x) => !x.neden).length, sorunlu = kuyruk.liste.length - bekleyen;
  const z = kuyruk.kopyaZamani ? new Date(kuyruk.kopyaZamani) : null;
  const saat = z && (isoD(z) === isoD(new Date()) ? 'bugün ' : fmtDs(z) + ' ') + z.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  return <>
    {!bag.cevrimici && <div className="cevrimdisi-serit" role="status"><WifiOff aria-hidden />
      <span><b>İnternet yok.</b> Sütü yazıp kaydedebilirsiniz: telefonda saklanır, internet gelince kendiliğinden gönderilir{bekleyen ? ` (${bekleyen} kayıt bekliyor)` : ''}. {saat ? `Üye listesinin alındığı zaman: ${saat}. ` : ''}Diğer işler için internet gerekir.</span></div>}
    {bag.cevrimici && bekleyen > 0 && !bag.gonderiliyor && <div className="cevrimdisi-serit" role="status"><RefreshCw aria-hidden /><span><b>{bekleyen} süt kaydı telefonda bekliyor.</b> Kendiliğinden gönderilecek; yeniden girmeyin.</span></div>}
    {sorunlu > 0 && !sutSayfasi && <Link to="/kooperatif/sut" className="cevrimdisi-serit"><CircleAlert aria-hidden /><span><b>{sorunlu} süt kaydı gönderilemedi.</b> Bakmak için dokunun.</span></Link>}
  </>;
}

export function KoopGonderilemeyenler({ kuyruk, sunucu }: { kuyruk: KoopKuyruk; sunucu: SunucuSutu }) {
  const { toast } = useApp();
  const bag = useBaglanti();
  const [bekle, setBekle] = useState(false);
  const L = kuyruk.liste.filter((x) => x.neden);
  if (!L.length) return null;
  const sil = async (x: KoopBekleyen) => {
    if (!await onayla(`${x.ad || 'Üye'}, ${neZaman(x)}${x.tur === 'yok' ? ' "süt yok" işareti' : x.bozuk ? '' : `: ${sutYaz(x.kg)}`}. Bu kayıt telefondan silinsin mi? Sunucudaki kayıt değişmez. Silinen geri gelmez.`, 'Evet, sil')) return;
    setBekle(true); const h = await kuyruk.sil(x); setBekle(false);
    if (h) toast(h);
  };
  const yeniden = async (x: KoopBekleyen) => { setBekle(true); await kuyruk.yeniden(x); setBekle(false); };
  return (
    <Card title="Gönderilemeyen kayıtlar" icon={CircleAlert} className="koop-gonderilemeyen">
      <p className="muted" style={{ marginTop: 0 }}>Bu kayıtlar kooperatife ulaşmadı. Siz karar verene kadar bu telefonda durur.</p>
      {L.map((x) => { const k = x.tur === 'sut' ? kayitliMiktar(sunucu, x) : undefined; return (
        <div key={kayitNo(x)} className="sorunlu-kayit">
          <b>{x.ad || 'Üye'}</b> <span className="muted">{neZaman(x)}</span>
          <div className="num">{x.tur === 'yok' ? 'Süt yok işareti' : x.bozuk ? 'Miktar okunamadı' : <>Sizin yazdığınız: <b>{sutYaz(x.kg)}</b></>}{k != null && <> • Kayıtlı olan: <b>{sutYaz(k)}</b></>}</div>
          <Note ton="warn" icon={CircleAlert}>{x.neden}</Note>
          <div className="sorunlu-dugme">
            {!x.bozuk && <button type="button" className="btn sm" disabled={bekle || !bag.cevrimici} onClick={() => void yeniden(x)}><RefreshCw aria-hidden />Yeniden gönder</button>}
            <button type="button" className="btn sm" disabled={bekle} onClick={() => void sil(x)}><Trash2 aria-hidden />Telefondan sil</button>
          </div>
        </div>); })}
    </Card>
  );
}

/** Hesabı kapatılan toplayıcı: telefonda kalan sayıları yöneticisine okuyabilsin */
export function KapaliHesapKayitlari({ L }: { L: KoopBekleyen[] }) {
  if (!L.length) return null;
  return <Note ton="warn" icon={CircleAlert}><b>Telefonda gönderilmemiş {L.length} süt kaydı duruyor.</b> Yöneticinize bildirin, o girer:
    <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>{L.map((x) => <li key={kayitNo(x)}>{x.ad || 'Üye'}, {neZaman(x)}: {x.tur === 'yok' ? 'süt yok' : x.bozuk ? 'okunamadı' : sutYaz(x.kg)}</li>)}</ul></Note>;
}
