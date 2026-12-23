/** Çalışanlar sayfası: süt toplayıcıya davet kodu (80. veritabanı dosyası). Kod yalnız verildiği anda görünür; sonra yalnız yenilenir. */
import { useState } from 'react';
import { Check, CircleAlert, Copy, KeyRound, MessageCircle, RefreshCw, X } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { davetDurumu, SUTCU_DAVET_GUN } from '../domain/kooperatif';
import { telefonWa } from '../domain/telefon';
import { sutcuDavetIptal, sutcuDavetVer, type SutcuDavet, type VerilenKod } from '../data/sutcuDavet';
import { BottomSheet } from './BottomSheet';
import { Card, Note } from './ui';

export function SutcuKodu({ k, koopAd, demo, kapat }: { k: VerilenKod; koopAd: string; demo: boolean; kapat: () => void }) {
  const { toast } = useApp();
  const adres = `${window.location.origin}/davet`;
  const metin = `Merhaba ${k.ad}, ${koopAd} için süt toplama hesabınızı açın.\n1) ${adres} adresine girin.\n2) Davet kodunuzu yazın: ${k.kod}\n3) Şifrenizi belirleyin.\nKod ${SUTCU_DAVET_GUN} gün geçerlidir ve bir kez kullanılır. Kimseyle paylaşmayın.`;
  const kopyala = async () => { try { await navigator.clipboard.writeText(metin); toast('Davet mesajı kopyalandı'); } catch { toast('Kopyalanamadı; kodu elle yazın'); } };
  const wa = telefonWa(k.telefon);
  return (
    <BottomSheet open title="Davet kodu hazır" onClose={kapat}>
      <div className="form">
        <p style={{ margin: 0 }}><b>{k.ad}</b> için davet kodu:</p>
        <p className="num koop-kod sutcu-kod">{k.kod}</p>
        <Note icon={CircleAlert}>Kod yalnız şimdi görünür; {SUTCU_DAVET_GUN} gün geçerlidir ve bir kez kullanılır. Kodu bilen kişi sütçü hesabı açabilir; yalnız {k.ad} ile paylaşın.</Note>
        {demo && <Note icon={KeyRound}>Deneme modunda kod gerçek hesap açmaz.</Note>}
        <a className="btn block primary" href={`https://wa.me/${wa ?? ''}?text=${encodeURIComponent(metin)}`} target="_blank" rel="noreferrer"><MessageCircle aria-hidden />WhatsApp ile gönder</a>
        <button className="btn block" onClick={kopyala}><Copy aria-hidden />Mesajı kopyala</button>
        <button className="btn block" onClick={kapat}><Check aria-hidden />Tamam</button>
      </div>
    </BottomSheet>
  );
}

/** Kodu verilmiş ama hesabını henüz açmamış sütçüler */
export function BekleyenDavetler({ liste, koopId, demo, yenile, kodVerildi }: { liste: SutcuDavet[]; koopId: string; demo: boolean; yenile: () => void; kodVerildi: (k: VerilenKod) => void }) {
  const { toast } = useApp();
  const [isle, setIsle] = useState('');
  const [onay, setOnay] = useState('');
  if (!liste.length) return null;
  const yeniKod = async (d: SutcuDavet) => {
    setIsle(d.id); const r = await sutcuDavetVer(koopId, d, demo); setIsle('');
    if ('hata' in r) toast(r.hata); else kodVerildi(r);
    yenile();
  };
  const iptal = async (d: SutcuDavet) => {
    setIsle(d.id); const h = await sutcuDavetIptal(koopId, d.id, demo); setIsle(''); setOnay('');
    toast(h ?? `${d.ad} için verilen kod iptal edildi`); yenile();
  };
  return (
    <Card title="Bekleyen davetler" icon={KeyRound}>
      <ul className="sutcu-davetler">{liste.map((d) => (
        <li key={d.id}>
          <span><b>{d.ad}</b><small className="muted">{d.gecerli ? `Hesabını henüz açmadı • ${davetDurumu(d.bitis).kalanGun} gün geçerli` : 'Kodun süresi doldu; yeni kod verin'}</small></span>
          {onay === d.id ? <span className="dug"><button className="btn sm danger" disabled={!!isle} onClick={() => void iptal(d)}>Evet, iptal et</button><button className="btn sm" onClick={() => setOnay('')}>Vazgeç</button></span>
            : <span className="dug"><button className="btn sm" disabled={!!isle} onClick={() => void yeniKod(d)} aria-label={`${d.ad}: yeni kod`}><RefreshCw aria-hidden />Yeni kod</button>
              <button className="btn sm" disabled={!!isle} onClick={() => setOnay(d.id)} aria-label={`${d.ad}: daveti iptal et`}><X aria-hidden />İptal et</button></span>}
        </li>))}</ul>
    </Card>
  );
}
