/** Hesap aç: önce kimin için olduğu seçilir. Şifreyi her zaman kişinin kendisi belirler; yönetici şifre vermez ve görmez. */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Building2, CircleAlert, ChevronRight, Tractor } from 'lucide-react';
import { MetinAlani } from '../components/form';
import { Card, Note } from '../components/ui';
import { ciftlikDavetMetni } from '../domain/yonetimDurum';
import { uygulamaAdresi } from '../lib/adres';
import { DavetMesaji } from '../pages/YonetimDavet';

export function HesapAc() {
  const [ciftlik, setCiftlik] = useState(false);
  const [ad, setAd] = useState('');
  return (
    <>
      {ciftlik ? <button className="linkbtn ym-geri" onClick={() => setCiftlik(false)}><ArrowLeft aria-hidden />Geri</button> : <Link to="/hesaplar" className="linkbtn ym-geri"><ArrowLeft aria-hidden />Hesaplar</Link>}
      <div className="page-title"><h1>{ciftlik ? 'Çiftlik için hesap' : 'Kime hesap açılacak?'}</h1></div>
      <Note ton="warn" icon={CircleAlert}><b>E-posta servisi henüz kurulmadı.</b> Yeni kişiye onay e-postası gitmeyebilir. Servis kurulmadan dışarıdan birini davet etmeyin.</Note>
      {!ciftlik ? (
        <div className="ym-secim">
          <button className="card" onClick={() => setCiftlik(true)}><Tractor aria-hidden /><span><b>Çiftlik</b><small>Çiftlik sahibine hazır mesaj gönderirsiniz, hesabını kendi açar.</small></span><ChevronRight aria-hidden /></button>
          <Link className="card" to="/hesaplar/kooperatifler?yeni=1"><Building2 aria-hidden /><span><b>Kooperatif</b><small>Kooperatifi ve yöneticisinin e-postasını siz yazarsınız.</small></span><ChevronRight aria-hidden /></Link>
          <p className="muted">Çiftlik personelini çiftlik sahibi, süt toplayıcıyı kooperatif yöneticisi kendi uygulamasından ekler.</p>
        </div>
      ) : (
        <Card title="Davet mesajı" icon={Tractor}>
          <div className="form"><MetinAlani etiket="Çiftlik sahibinin adı (isteğe bağlı)" deger={ad} onChange={setAd} yerTutucu="Örn. Ali Bey" />
            <DavetMesaji metin={ciftlikDavetMetni(ad, uygulamaAdresi())} aciklama="Mesajı çiftlik sahibine gönderin. Şifresini kendisi belirler; siz görmezsiniz." /></div>
        </Card>)}
    </>
  );
}
