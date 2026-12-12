import { Check, CircleAlert, Copy } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { BottomSheet } from './BottomSheet';
import { Note } from './ui';

/** Açılan hesabın giriş bilgileri: şifre yalnız bu ekranda bir kez görünür (çiftlik personeli ve kooperatif çalışanı) */
export function GirisBilgisi({ b, kapat, kime = 'Personele' }: { b: { ad: string; kadi: string; sifre: string; yeni: boolean }; kapat: () => void; kime?: string }) {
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
        <Note icon={CircleAlert}>Bu şifre yalnız şimdi görünür. {kime} elden veya mesajla iletin; ilk girişte kendi şifresini belirleyecek.</Note>
        <button className="btn block" onClick={kopyala}><Copy aria-hidden />Bilgileri kopyala</button>
        <button className="btn block primary" onClick={kapat}><Check aria-hidden />Tamam</button>
      </div>
    </BottomSheet>
  );
}
