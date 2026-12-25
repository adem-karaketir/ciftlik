/** Çiftlik ve kooperatifin ortak hesap parçaları: çıkış, yazı boyutu ve renkler; kooperatif panelindeki "Hesabım" (Sürüm 5.11) */
import { useNavigate } from 'react-router-dom';
import { Check, ChevronRight, CircleHelp, LogOut, Tractor, Type } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { koopAtla } from '../data/koopKaynak';
import { baglantiDurumu } from '../lib/baglanti';
import { SKINS } from './temalar';
import { Anahtar } from './form';
import { useGenisEkran } from '../lib/genisEkran';
import { BottomSheet } from './BottomSheet';
import { onayla } from './Onay';
import { Segmented } from './ui';

/** Sürüm 4.94: ortak telefonda gönderilmemiş süt kaydı varken habersiz çıkılmasın (kayıt silinmez, aynı kişi girince gönderilir) */
export function useCikis() {
  const { cikisYap } = useApp();
  const nav = useNavigate();
  return async () => {
    const { bekleyen, sorunlu } = baglantiDurumu(), n = bekleyen + sorunlu;
    if (n > 0 && !(await onayla(`${n} süt kaydınız henüz gönderilmedi. Çıkarsanız bu telefonda saklı kalır, ama yalnız siz bu telefondan yeniden girince gönderilebilir. Mümkünse önce internete bağlanıp gönderilmesini bekleyin.`, 'Yine de çık', true))) return;
    koopAtla(false);
    cikisYap();
    nav('/giris', { replace: true });
  };
}

export function YaziAyari() {
  const { yazi, setYazi } = useApp();
  return (
    <div className="field">
      <span className="lbl" style={{ display: 'flex', gap: 6, alignItems: 'center' }}><Type aria-hidden />Yazı boyutu</span>
      <Segmented big label="Yazı boyutu" value={yazi} onChange={setYazi} options={[{ v: 'normal', l: 'Normal' }, { v: 'buyuk', l: 'Büyük' }, { v: 'cokbuyuk', l: 'Çok büyük' }]} />
    </div>
  );
}

export function RenkAyari({ basliksiz }: { basliksiz?: boolean }) {
  const { skin, setSkin } = useApp();
  const genis = useGenisEkran();
  const secili = skin === 'panorama' ? 'vadi' : skin;
  return (
    <>
      {!basliksiz && <span className="lbl" style={{ display: 'block', margin: '16px 0 8px' }}>Tema</span>}
      <div className="skins" role="group" aria-label="Tema seçimi">
        {SKINS.map((s) => (
          <button key={s.k} className="skin" aria-pressed={secili === s.k} onClick={() => setSkin(s.k)}>
            {secili === s.k && <span className="ok"><Check aria-hidden /></span>}
            <span className="pv" style={{ background: s.pv[0] }}><span className="bar1" style={{ background: s.pv[2] }} /><span className="row"><span style={{ background: s.pv[1] }} /><span style={{ background: s.pv[3] }} /></span></span>
            <b>{s.ad}</b><small>{s.d}</small>
          </button>
        ))}
      </div>
      {/* Sürüm 5.18: "Geniş" ayrı tema değil, bilgisayarda açılıp kapanan düzen */}
      {genis && secili === 'vadi' && <Anahtar etiket="Geniş ana panel" alt="Hava ortada, fiyatlar sağda sütun olur" acik={skin === 'panorama'} onChange={(v) => setSkin(v ? 'panorama' : 'vadi')} />}
    </>
  );
}

export function HesabimPaneli({ open, kapat, ad, alt, yardim, ciftlik }: { open: boolean; kapat: () => void; ad: string; alt: string; yardim: () => void; ciftlik?: () => void }) {
  const cikis = useCikis();
  const git = (f: () => void) => () => { kapat(); f(); };
  return (
    <BottomSheet open={open} title="Hesabım" onClose={kapat}>
      <div className="hesabim">
      <p className="hesabim-kim"><b>{ad}</b><small>{alt}</small></p>
      <nav className="menu ayar-menu" aria-label="Hesap işlemleri">
        {ciftlik && <button onClick={git(ciftlik)}><span className="mi"><Tractor aria-hidden /></span><span><span className="mt">Çiftlik uygulamasına geç</span><span className="ms2">Kendi hayvanlarınız ve sütünüz</span></span><ChevronRight aria-hidden /></button>}
        <button onClick={git(yardim)}><span className="mi"><CircleHelp aria-hidden /></span><span><span className="mt">Yardım ve sorun bildir</span><span className="ms2">Nasıl yapılır, bize yazın</span></span><ChevronRight aria-hidden /></button>
      </nav>
      <YaziAyari />
      <details className="yd-soru"><summary>Renkleri değiştir</summary><RenkAyari basliksiz /></details>
      <small className="muted">Bu seçimler yalnız sizin ekranınızı değiştirir.</small>
      <button className="btn block cikis-btn" onClick={git(() => void cikis())}><LogOut aria-hidden />Çıkış yap</button>
      </div>
    </BottomSheet>
  );
}
