/** Yönetim panelinin kapısı: oturum, yönetici yetkisi ve iki adımlı giriş geçilmeden içerik çizilmez. Uygulamadaki panel ve ayrı yönetim sitesi ortak kullanır. */
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Navigate, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, RefreshCw, ShieldAlert } from 'lucide-react';
import { ToastHost } from '../components/Toast';
import { EmptyState, Note } from '../components/ui';
import { yoneticiDurumu, type YoneticiDurum } from '../data/ikiAdim';
import { PAKETLER_BASLANGIC, paketCevir, type Paket } from '../domain/abonelik';
import { supabase } from '../lib/supabase';
import { useApp } from '../state/AppContext';
import { KodEkrani } from './YonetimIkiAdim';

export interface Baglam { paketler: Paket[]; durum: YoneticiDurum; durumSor: () => Promise<void> }

export function YonetimKapi({ giris, ayar, uygulamayaGit, children }: { giris: string; ayar: string; uygulamayaGit: () => void; children: (x: { baglam: Baglam; cikis: () => void; uyari: ReactNode }) => ReactNode }) {
  const { oturum, oturumHazir, sifreGerekli, cikisYap } = useApp();
  const nav = useNavigate();
  const [durum, setDurum] = useState<'bekle' | YoneticiDurum>('bekle');
  const [paketler, setPaketler] = useState<Paket[]>(PAKETLER_BASLANGIC);
  const sor = useCallback(async () => { setDurum(await yoneticiDurumu().catch(() => 'hata' as const)); }, []);
  useEffect(() => {
    if (!oturum || oturum.demo || !supabase) return;
    const sb = supabase;
    void sor();
    void sb.from('plans').select('*').order('sira').then(({ data, error }) => { if (!error && data?.length) setPaketler(data.map(paketCevir)); });
  }, [oturum, sor]);

  if (!oturumHazir) return <div className="iskelet" aria-busy="true"><div className="isk isk-hero" /></div>;
  if (sifreGerekli) return <Navigate to="/sifre-belirle" replace />;
  if (!oturum) return <Navigate to={giris} replace />;
  const cikis = () => { cikisYap(); nav(giris, { replace: true }); };

  const engel = oturum.demo || !supabase ? { b: 'Deneme modunda yönetim paneli yok', t: 'Yönetim paneli yalnız gerçek sunucuya bağlı sitede çalışır.' }
    : durum === 'hayir' ? { b: 'Bu hesabın yönetim yetkisi yok', t: 'Yönetim paneli yalnız uygulamanın sahibine açıktır. Çiftliğinizi yönetmek için uygulamaya geçin.' }
    : durum === 'ek-yok' ? { b: 'Yönetim henüz kurulmadı', t: 'Supabase SQL Editor\'de önce 20261226000001_abonelik.sql dosyasını, sonra platform_kurucu_ayarla komutunu çalıştırın.' }
    : durum === 'hata' ? { b: 'Bağlantı kurulamadı', t: 'Yönetim yetkiniz şu an sorulamadı. İnternetinizi kontrol edip yeniden deneyin.' }
    : null;
  if (engel) return (
    <main className="login giris-sahne"><div className="login-card">
      <EmptyState icon={ShieldAlert} title={engel.b} text={engel.t} />
      <div className="form">{durum === 'hata' && <button className="btn block primary" onClick={() => { setDurum('bekle'); void sor(); }}><RefreshCw aria-hidden />Yeniden dene</button>}
        <button className={'btn block' + (durum === 'hata' ? '' : ' primary')} onClick={uygulamayaGit}>Uygulamaya git</button>
        <button className="btn block" onClick={cikis}><LogOut aria-hidden />Çıkış yap</button></div>
    </div></main>
  );
  if (durum === 'bekle') return <div className="iskelet" aria-busy="true"><div className="isk isk-hero" /></div>;

  // Sürüm 5.8: telefon eşleştirilmişse kod girilmeden panel açılmaz (kilit veritabanında; bu yalnız ekranı)
  if (durum === 'kod') return <><KodEkrani tamam={() => void sor()} cikis={cikis} /><ToastHost /></>;

  const uyari = durum === 'kur' && <Note ton="warn" icon={ShieldAlert}>Panel şu an yalnız şifreyle açılıyor. <NavLink to={ayar}>Ayarlar'dan telefonunuzu eşleştirin</NavLink>; şifreniz başkasının eline geçse bile panel açılmaz.</Note>;
  return <>{children({ baglam: { paketler, durum, durumSor: sor }, cikis, uyari })}</>;
}
