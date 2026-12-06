/**
 * Başlangıç rehberi (Bölüm 4.12; Sürüm 3.44): ilk girişte bir kez önerilir; adım adım, örnek yaptırarak anlatır.
 * Önceki / Sonraki, "Tüm adımlar" ile atlama, en sonda "Tamamlandı". Ayarlar'dan tekrar başlatılır.
 * Durum kullanıcıya özel tercih 'rehber' içinde saklanır.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronUp, CircleCheck, GraduationCap, ListChecks, MousePointerClick, PartyPopper, Play, X } from 'lucide-react';
import { useVeri } from '../data/VeriContext';
import { useApp } from '../state/AppContext';
import { tercihYaz, useTercihHam, useTercihHazir } from '../lib/tercih';
import { rehberAdimlari, rehberOku, rehberYazim, say, type Sayim } from '../lib/yardim';
import { BottomSheet } from './BottomSheet';
import { Isaretci } from './Isaretci';

/** Ayarlar ve Yardım'dan rehberi baştan başlatır */
export const rehberiBaslat = () => tercihYaz('rehber', rehberYazim(0, []));

export function Rehber() {
  const { veri } = useVeri();
  const app = useApp();
  const nav = useNavigate();
  const d = rehberOku(useTercihHam('rehber'));
  const hazir = useTercihHazir();
  const L = rehberAdimlari(veri.isletme.rol);
  const [kucuk, setKucuk] = useState(false);
  const [liste, setListe] = useState(false);
  const [kapatSor, setKapatSor] = useState(false);
  const [gosteriyor, setGosteriyor] = useState(false);
  const bas = useRef<{ id: string; s: Sayim } | null>(null);

  const son = d.adim >= L.length; // "Tamamlandı" ekranı
  const A = son ? null : L[d.adim];
  // adım değişince o anki kayıt sayıları alınır: "yapıldı" bunlara göre anlaşılır
  if (A && bas.current?.id !== A.id) bas.current = { id: A.id, s: say(veri) };
  const yapildi = !!A && (d.yapilan.includes(A.id) || (!!A.kontrol && !!bas.current && A.kontrol(veri, bas.current.s)));
  const yeniYapildi = !!A && yapildi && !d.yapilan.includes(A.id);
  useEffect(() => {
    if (!A || !yeniYapildi) return;
    void tercihYaz('rehber', rehberYazim(d.adim, [...d.yapilan, A.id]));
    setKucuk(false);
    app.toast('Rehber: ' + (A.tamam ?? 'Adım tamamlandı.'));
  }, [yeniYapildi]); // eslint-disable-line react-hooks/exhaustive-deps

  // İlk girişte bir kez önerilir (gerçek hesapta; örnek verilerle incelemede Ayarlar/Yardım'dan başlatılır)
  if (d.durum === 'yok') {
    if (veri.kaynak !== 'supabase' || !hazir) return null;
    return (
      <BottomSheet open title="Hoş geldiniz!" onClose={() => { void tercihYaz('rehber', 'atlandi'); app.toast('Rehberi istediğiniz zaman Ayarlar > Yardım ve rehber\'den başlatabilirsiniz'); }}>
        <div className="form rh-hos">
          <div className="rh-ikon"><GraduationCap aria-hidden /></div>
          <p style={{ margin: 0 }}><b>Uygulamayı birlikte öğrenelim.</b> Başlangıç rehberi {L.length} kısa adımda en çok kullanılan işleri <b>size yaptırarak</b> gösterir: hayvan kaydı, süt girişi, üreme, aşı…</p>
          <p className="muted" style={{ margin: 0 }}>"Bana göster" dediğinizde basmanız gereken yer ekranda parlayarak işaretlenir. Yaklaşık 5–10 dakika sürer. İstediğiniz adımı atlayabilir, sonra devam edebilirsiniz.</p>
          <button className="btn block primary" onClick={() => void rehberiBaslat()}><Play aria-hidden />Rehberi başlat</button>
          <button className="btn block" onClick={() => { void tercihYaz('rehber', 'atlandi'); app.toast('Rehberi istediğiniz zaman Ayarlar > Yardım ve rehber\'den başlatabilirsiniz'); }}>Şimdi değil</button>
        </div>
      </BottomSheet>
    );
  }
  if (d.durum !== 'aktif') return null;

  const git = (i: number) => { setListe(false); setKucuk(false); void tercihYaz('rehber', rehberYazim(Math.max(0, Math.min(L.length, i)), d.yapilan)); };
  const bitir = () => { void tercihYaz('rehber', 'bitti'); app.toast('Rehber tamamlandı. Yardım her zaman ? simgesinde.'); };
  const yuzde = Math.round((Math.min(d.adim, L.length) / L.length) * 100);

  if (gosteriyor && A?.goster) {
    return <Isaretci key={A.id} isaretler={A.goster} baslik={A.baslik} kapat={() => { setGosteriyor(false); setKucuk(false); }}
      bitti={() => { setGosteriyor(false); setKucuk(false); }} />;
  }

  if (kucuk) {
    return (
      <button className="rh-hap" onClick={() => setKucuk(false)} aria-label={`Başlangıç rehberini aç: adım ${Math.min(d.adim + 1, L.length)} / ${L.length}`}>
        <GraduationCap aria-hidden /><span>Rehber {Math.min(d.adim + 1, L.length)}/{L.length}</span><ChevronUp aria-hidden />
      </button>
    );
  }

  return (
    <>
      <section className="rh" role="dialog" aria-label="Başlangıç rehberi" aria-modal="false">
        <div className="rh-bas">
          <GraduationCap aria-hidden />
          <b>Başlangıç rehberi</b>
          <span className="muted num">{son ? 'Bitti' : `${d.adim + 1} / ${L.length}`}</span>
          <button className="rh-dug" aria-label="Rehberi küçült" onClick={() => setKucuk(true)}><ChevronDown aria-hidden /></button>
          <button className="rh-dug" aria-label="Rehberi kapat" onClick={() => setKapatSor(true)}><X aria-hidden /></button>
        </div>
        <div className="rh-ilerleme" aria-hidden><span style={{ width: yuzde + '%' }} /></div>

        {liste ? (
          <ol className="rh-liste">
            {L.map((x, i) => (
              <li key={x.id}><button aria-current={i === d.adim} onClick={() => git(i)}>
                {d.yapilan.includes(x.id) ? <CircleCheck aria-hidden className="ok" /> : <span className="rh-no num">{i + 1}</span>}{x.baslik}
              </button></li>
            ))}
            <li><button aria-current={son} onClick={() => git(L.length)}><PartyPopper aria-hidden />Tamamlandı</button></li>
          </ol>
        ) : A ? (
          <div className="rh-govde">
            <h2>{A.baslik} {yapildi && <span className="rh-tamam"><Check aria-hidden />Yapıldı</span>}</h2>
            <p className="muted">{A.ozet}</p>
            <ol className="rh-adimlar">{A.adimlar.map((x) => <li key={x}>{x}</li>)}</ol>
            {A.goster && <button className={'btn block' + (yapildi ? '' : ' primary')} onClick={() => setGosteriyor(true)}><MousePointerClick aria-hidden />Bana göster: nereye basılır?</button>}
            {A.dene && <button className="btn block" onClick={() => { nav(A.dene!.to); setKucuk(true); }}><Play aria-hidden />{A.goster ? 'Kısayol: ' : 'Şimdi dene: '}{A.dene.etiket}</button>}
            {A.kontrol && !yapildi && <small className="muted">Kaydı yapınca bu adım kendiliğinden "Yapıldı" olur. İsterseniz denemeden "Sonraki" ile geçebilirsiniz.</small>}
          </div>
        ) : (
          <div className="rh-govde rh-son">
            <PartyPopper aria-hidden />
            <h2>Tamamlandı!</h2>
            <p>Temel işlerin hepsini gördünüz ({d.yapilan.length} adımı uygulamalı yaptınız). Takıldığınızda üstteki <b>?</b> simgesine basın; o sayfanın yardımı açılır.</p>
            <button className="btn block" onClick={() => { nav('/yardim'); }}>Yardım merkezine bak</button>
            <button className="btn block primary" onClick={bitir}><Check aria-hidden />Rehberi bitir</button>
          </div>
        )}

        <div className="rh-alt">
          <button className="btn sm" disabled={d.adim === 0 && !liste} onClick={() => (liste ? setListe(false) : git(d.adim - 1))}><ArrowLeft aria-hidden />{liste ? 'Geri' : 'Önceki'}</button>
          <button className="btn sm ghost" aria-pressed={liste} onClick={() => setListe(!liste)}><ListChecks aria-hidden />Tüm adımlar</button>
          {!son && !liste && <button className={'btn sm' + (yapildi || !A?.kontrol ? ' primary' : '')} onClick={() => git(d.adim + 1)}>{d.adim === L.length - 1 ? 'Bitir' : 'Sonraki'}<ArrowRight aria-hidden /></button>}
        </div>
      </section>

      <BottomSheet open={kapatSor} title="Rehberi kapatalım mı?" onClose={() => setKapatSor(false)}>
        <div className="form">
          <p style={{ margin: 0 }}>Rehber bir daha kendiliğinden açılmaz. İstediğiniz zaman <b>Ayarlar → Yardım ve rehber</b>'den baştan başlatabilir, "Tüm adımlar" ile istediğiniz adıma atlayabilirsiniz.</p>
          <button className="btn block primary" onClick={() => { setKapatSor(false); void tercihYaz('rehber', 'atlandi'); }}>Evet, kapat</button>
          <button className="btn block" onClick={() => { setKapatSor(false); setKucuk(true); }}>Hayır, küçült ve sonra devam edeyim</button>
        </div>
      </BottomSheet>
    </>
  );
}
