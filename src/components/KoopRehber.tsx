/**
 * Kooperatif paneli başlangıç rehberi ve yardımı (Sürüm 3.76). Çiftlik rehberiyle (Rehber.tsx) aynı görünüm:
 * adım adım anlatır, "Bana göster" ile basılacak yeri işaretler, üye/süt kaydı yapılınca adım kendiliğinden "Yapıldı" olur.
 * Durum hesaba özel tercih 'koopRehber' içinde saklanır. Gerçek hesapta ilk girişte bir kez önerilir; deneme modunda ? düğmesinden başlar.
 */
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, ChevronDown, ChevronUp, CircleCheck, GraduationCap, ListChecks, MousePointerClick, PartyPopper, Play, RotateCcw, Sparkles, X } from 'lucide-react';
import { useApp } from '../state/AppContext';
import { tercihYaz, useTercihHam, useTercihHazir } from '../lib/tercih';
import { rehberOku, rehberYazim } from '../lib/yardim';
import { KOOP_REHBER as L, KOOP_YARDIM, type KoopSayim } from '../lib/koopYardim';
import { BottomSheet } from './BottomSheet';
import { Isaretci } from './Isaretci';
import { WhatsappDestek } from './WhatsappDestek';
import { SorunBildir } from './SorunBildir';

export const koopRehberiBaslat = () => tercihYaz('koopRehber', rehberYazim(0, []));

export function KoopRehber({ sayim, demo }: { sayim: KoopSayim; demo: boolean }) {
  const app = useApp();
  const d = rehberOku(useTercihHam('koopRehber'));
  const hazir = useTercihHazir();
  const [kucuk, setKucuk] = useState(false);
  const [liste, setListe] = useState(false);
  const [kapatSor, setKapatSor] = useState(false);
  const [gosteriyor, setGosteriyor] = useState(false);
  const bas = useRef<{ id: string; s: KoopSayim } | null>(null);

  const son = d.adim >= L.length;
  const A = son ? null : L[d.adim];
  if (A && bas.current?.id !== A.id) bas.current = { id: A.id, s: sayim };
  const yapildi = !!A && (d.yapilan.includes(A.id) || (!!A.kontrol && !!bas.current && A.kontrol(sayim, bas.current.s)));
  const yeniYapildi = !!A && yapildi && !d.yapilan.includes(A.id);
  useEffect(() => {
    if (!A || !yeniYapildi) return;
    void tercihYaz('koopRehber', rehberYazim(d.adim, [...d.yapilan, A.id]));
    setKucuk(false);
    setGosteriyor(false); // iş yapıldı: işaretçi kapanır, rehber "Yapıldı" ile görünür
    app.toast('Rehber: ' + (A.tamam ?? 'Adım tamamlandı.'));
  }, [yeniYapildi]); // eslint-disable-line react-hooks/exhaustive-deps

  const atla = () => { void tercihYaz('koopRehber', 'atlandi'); app.toast('Rehberi istediğiniz zaman sağ üstteki ? düğmesinden başlatabilirsiniz'); };
  if (d.durum === 'yok') {
    if (demo || !hazir) return null;
    return (
      <BottomSheet open title="Kooperatif paneline hoş geldiniz!" onClose={atla}>
        <div className="form rh-hos">
          <div className="rh-ikon"><GraduationCap aria-hidden /></div>
          <p style={{ margin: 0 }}><b>Paneli birlikte öğrenelim.</b> Rehber {L.length} kısa adımda üye eklemeyi, Excel listesini aktarmayı, günlük süt alımını ve özeti <b>size yaptırarak</b> gösterir.</p>
          <p className="muted" style={{ margin: 0 }}>"Bana göster" dediğinizde basmanız gereken yer ekranda parlayarak işaretlenir. Yaklaşık 5 dakika sürer.</p>
          <button className="btn block primary" onClick={() => void koopRehberiBaslat()}><Play aria-hidden />Rehberi başlat</button>
          <button className="btn block" onClick={atla}>Şimdi değil</button>
        </div>
      </BottomSheet>
    );
  }
  if (d.durum !== 'aktif') return null;

  const git = (i: number) => { setListe(false); setKucuk(false); void tercihYaz('koopRehber', rehberYazim(Math.max(0, Math.min(L.length, i)), d.yapilan)); };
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
            {A.kontrol && !yapildi && <small className="muted">Kaydı yapınca bu adım kendiliğinden "Yapıldı" olur. İsterseniz "Sonraki" ile geçebilirsiniz.</small>}
          </div>
        ) : (
          <div className="rh-govde rh-son">
            <PartyPopper aria-hidden />
            <h2>Tamamlandı!</h2>
            <p>Panelin temel işlerini gördünüz. Takıldığınızda sağ üstteki <b>?</b> düğmesine basın.</p>
            <button className="btn block primary" onClick={() => { void tercihYaz('koopRehber', 'bitti'); app.toast('Rehber tamamlandı. Yardım her zaman ? düğmesinde.'); }}><Check aria-hidden />Rehberi bitir</button>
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
          <p style={{ margin: 0 }}>Rehber bir daha kendiliğinden açılmaz. İstediğiniz zaman sağ üstteki <b>?</b> düğmesinden baştan başlatabilirsiniz.</p>
          <button className="btn block primary" onClick={() => { setKapatSor(false); void tercihYaz('koopRehber', 'atlandi'); }}>Evet, kapat</button>
          <button className="btn block" onClick={() => { setKapatSor(false); setKucuk(true); }}>Hayır, küçült ve sonra devam edeyim</button>
        </div>
      </BottomSheet>
    </>
  );
}

/** Sağ üstteki ? düğmesinin açtığı yardım: sık sorulanlar ve rehberi baştan başlatma. `soru`: açık gelecek sorunun kimliği (adresteki ?yardim=…); `ai`: Agrovia AI'yı açar (kapalıysa verilmez) */
export function KoopYardim({ open, kapat, soru, ai }: { open: boolean; kapat: () => void; soru?: string | null; ai?: () => void }) {
  const [acik, setAcik] = useState<string | null>(null);
  const satir = useRef<HTMLLIElement>(null);
  useEffect(() => { if (open && soru) setAcik(soru); }, [open, soru]);
  // Pencere açılış hareketini bitirince ilgili soruya kayar
  useEffect(() => { if (!open || !soru || acik !== soru) return; const z = setTimeout(() => satir.current?.scrollIntoView({ block: 'nearest' }), 350); return () => clearTimeout(z); }, [open, soru, acik]);
  return (
    <BottomSheet open={open} title="Kooperatif paneli nasıl kullanılır?" onClose={kapat}>
      <div className="form">
        {ai && <button className="btn block primary" onClick={ai}><Sparkles aria-hidden />Agrovia AI'ya sor</button>}
        <button className={'btn block' + (ai ? '' : ' primary')} onClick={() => { kapat(); void koopRehberiBaslat(); }}><RotateCcw aria-hidden />Başlangıç rehberini baştan başlat</button>
        <WhatsappDestek metin="Merhaba, Agrovia kooperatif paneli hakkında yardım istiyorum." />
        <SorunBildir acik={open} />
        <ul className="koop-sss">
          {KOOP_YARDIM.map((x) => (
            <li key={x.id} ref={x.id === soru ? satir : undefined}>
              <button aria-expanded={acik === x.id} onClick={() => setAcik(acik === x.id ? null : x.id)}>{x.soru}{acik === x.id ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}</button>
              {acik === x.id && <ol>{x.adimlar.map((a) => <li key={a}>{a}</li>)}</ol>}
            </li>
          ))}
        </ul>
      </div>
    </BottomSheet>
  );
}
