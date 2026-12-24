/**
 * Yardım merkezi (Bölüm 4.12; Sürüm 3.44): arama, konulara göre "nasıl yapılır", sözlük, başlangıç rehberi, iletişim.
 * YardimPaneli: üst çubuktaki ? simgesiyle açılan, o sayfanın yardımı.
 */
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, ChevronDown, ChevronRight, CircleHelp, GraduationCap, Library, Mail, Play, Search, ShieldCheck, Sparkles } from 'lucide-react';
import { Card, Note } from '../components/ui';
import { BottomSheet } from '../components/BottomSheet';
import { rehberiBaslat } from '../components/Rehber';
import { useVeri } from '../data/VeriContext';
import { useAsistanDurum } from '../data/asistan';
import { useTercihHam } from '../lib/tercih';
import { sayfaBilgileri } from '../lib/bilgi';
import { rehberOku, SOZLUK, YARDIM, yardimKonusu, type YardimKonu } from '../lib/yardim';
import { VERI_SORUMLUSU } from '../lib/yasal';
import { WhatsappDestek } from '../components/WhatsappDestek';
import { SorunBildir } from '../components/SorunBildir';

const kucuk = (s: string) => s.toLocaleLowerCase('tr-TR');

/** Bir konunun soruları: açılır-kapanır */
function KonuSorulari({ k, acik0 }: { k: YardimKonu; acik0?: boolean }) {
  return (
    <div className="yd-sorular">
      {k.nasil.map((n, i) => (
        <details key={n.soru} className="yd-soru" open={acik0 && i === 0}>
          <summary>{n.soru}</summary>
          <ol>{n.adimlar.map((a) => <li key={a}>{a}</li>)}</ol>
        </details>
      ))}
    </div>
  );
}

export function YardimPaneli({ open, kapat, yol }: { open: boolean; kapat: () => void; yol: string }) {
  const nav = useNavigate();
  const k = yardimKonusu(yol);
  const B = sayfaBilgileri(yol).slice(0, 4);
  return (
    <BottomSheet open={open} title={k ? `Yardım: ${k.baslik}` : 'Yardım'} onClose={kapat}>
      <div className="form">
        {k ? <><p className="muted" style={{ margin: 0 }}>{k.ozet}</p><KonuSorulari k={k} acik0 /></> : <p style={{ margin: 0 }}>Bu sayfa için kısa yardım yok. Tüm konular ve sözlük yardım merkezinde.</p>}
        {B.length > 0 && <div className="yd-bilgi"><b><Library aria-hidden />Bilgi bankasından</b>
          {B.map((m) => <button key={m.id} className="linkbtn" onClick={() => { kapat(); nav('/bilgi/' + m.id); }}>{m.baslik}</button>)}</div>}
        <WhatsappDestek metin={`Merhaba, Agrovia'da ${k ? k.baslik : 'bir konuda'} için yardım istiyorum.`} />
        <SorunBildir acik={open} />
        <button className="btn block" onClick={() => { kapat(); nav('/yardim'); }}><BookOpen aria-hidden />Yardım merkezi ve sözlük</button>
        <button className="btn block" onClick={() => { kapat(); nav('/bilgi'); }}><Library aria-hidden />Bilgi bankası</button>
        <button className="btn block" onClick={() => { kapat(); void rehberiBaslat(); }}><GraduationCap aria-hidden />Başlangıç rehberini başlat</button>
      </div>
    </BottomSheet>
  );
}

export function Yardim() {
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const { veri: { isletme } } = useVeri();
  const ai = useAsistanDurum({ id: isletme.id });
  // /yardim?konu=sut: o konunun kartı açılır (Agrovia AI kaynak düğmeleri)
  const konu = useSearchParams()[0].get('konu');
  useEffect(() => { if (konu) document.getElementById('konu-' + konu)?.scrollIntoView({ block: 'start' }); }, [konu]);
  const r = rehberOku(useTercihHam('rehber'));
  const a = kucuk(q.trim());
  const konular = useMemo(() => (a ? YARDIM.map((k) => ({ ...k, nasil: k.nasil.filter((n) => kucuk(k.baslik + ' ' + n.soru + ' ' + n.adimlar.join(' ')).includes(a)) })).filter((k) => k.nasil.length) : YARDIM), [a]);
  const sozluk = useMemo(() => SOZLUK.filter(([t, d]) => !a || kucuk(t + ' ' + d).includes(a)), [a]);

  return (
    <>
      <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button><h1 style={{ flex: 1 }}>Yardım ve rehber</h1></div>

      <label className="search" htmlFor="yq"><Search aria-hidden /><input id="yq" type="search" aria-label="Yardımda ara" placeholder="Ne yapmak istiyorsunuz? (ör. tohumlama, ilaçlı süt)" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" /></label>

      {!a && <>
      <Card title="Başlangıç rehberi" icon={GraduationCap}>
        <p style={{ marginTop: 0 }}>Uygulamanın temel işlerini (hayvan kaydı, süt, yem, üreme, aşı…) adım adım, <b>size yaptırarak</b> anlatır. İstediğiniz adıma atlayabilirsiniz.</p>
        <p className="muted" style={{ marginTop: 0 }}>{r.durum === 'bitti' ? 'Rehberi tamamladınız.' : r.durum === 'aktif' ? 'Rehber açık (ekranın altında); kaldığınız yerden devam edebilirsiniz.' : r.durum === 'atlandi' ? 'Rehberi daha önce kapattınız.' : 'Rehberi henüz başlatmadınız.'}</p>
        <button className="btn primary" onClick={() => void rehberiBaslat()}><Play aria-hidden />{r.durum === 'aktif' ? 'Baştan başlat' : 'Rehberi başlat'}</button>
      </Card>

      {ai?.gorunur && <Card title="Agrovia AI" icon={Sparkles}>
        <p style={{ marginTop: 0 }}>Sorunuzu kendi sözlerinizle yazın; bilgi bankasından, orada yoksa genel hayvancılık bilgisinden cevap verir.</p>
        <button className="btn" onClick={() => nav('/asistan')}><Sparkles aria-hidden />Soru sor</button>
      </Card>}

      <Card title="Bilgi bankası" icon={Library}>
        <p style={{ marginTop: 0 }}>Kızgınlık, doğum, ağız sütü, buzağı ishali, mastitis, ilaç bekleme süresi, sağım, rasyon, silaj… İşletmede sık gereken pratik bilgiler.</p>
        <button className="btn" onClick={() => nav('/bilgi')}><Library aria-hidden />Bilgi bankasını aç</button>
      </Card>

      </>}

      {konular.map((k) => (
        <div key={k.id} id={'konu-' + k.id} className="yd-konu"><details className="card yd-kart" key={k.id + (a ? 'a' : '')} open={!!a || konu === k.id}>
          <summary><CircleHelp aria-hidden /><div><h2>{k.baslik}</h2><span className="muted">{k.ozet}</span></div><ChevronDown aria-hidden className="chev" /></summary>
          <KonuSorulari k={k} acik0={!!a || konu === k.id} />
          <button className="btn sm" onClick={() => nav(k.yol)}>Sayfaya git<ChevronRight aria-hidden /></button>
        </details></div>
      ))}

      <div id="konu-sozluk" className="yd-konu"><Card title="Sözlük" icon={BookOpen}>
        {sozluk.length ? <dl className="yd-sozluk">{sozluk.map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{d}</dd></div>)}</dl> : <p className="muted">Sözlükte "{q}" yok.</p>}
      </Card></div>

      {a && !konular.length && !sozluk.length && <Note icon={Search}>"{q}" için sonuç bulunamadı. Daha kısa bir kelime deneyin (ör. "süt", "aşı").</Note>}

      <Card title="Destek ve güvenlik" icon={ShieldCheck}>
        <ul className="yd-liste">
          <li>Şifrenizi kimseye söylemeyin; Agrovia sizden asla şifre istemez.</li>
          <li>Personel kendi kullanıcı adıyla girer; para ve kooperatif ekranlarını görmez.</li>
          <li>Kayıtlar silinmez, iptal edilir; kim ne yaptı İşlem geçmişi'nde görünür.</li>
          <li>Bağlantı koparsa sayfayı yenileyin; kaydedip kaydedilmediğinden emin değilseniz ilgili listede kontrol edin.</li>
        </ul>
        <WhatsappDestek />
        <SorunBildir />
        <p style={{ marginBottom: 0 }}><Mail aria-hidden style={{ width: 18, verticalAlign: -3 }} /> Sorunuz için: <a href={'mailto:' + VERI_SORUMLUSU.eposta}>{VERI_SORUMLUSU.eposta}</a> • <a href="/kvkk">KVKK aydınlatma metni</a> • <a href="/kosullar">Kullanım koşulları</a></p>
      </Card>
    </>
  );
}
