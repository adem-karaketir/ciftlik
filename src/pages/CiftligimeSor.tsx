/**
 * "Çiftliğime sor" (/sor) – DENEME, yalnız örnek modda açılır (App.tsx). Cevap telefonda, eldeki kayıtlardan hesaplanır;
 * soru hiçbir yere gönderilmez, dil modeli kullanılmaz, kayıt değiştirilmez. Anlaşılmayan soruya rakam verilmez.
 */
import { useRef, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ChevronRight, CircleAlert, CircleHelp, Send, ShieldCheck, Sparkles } from 'lucide-react';
import { useAsistanDurum } from '../data/asistan';
import { useVeri } from '../data/VeriContext';
import { useHatirlatmalar } from './Gorevler';
import { cevapla, type Cevap } from '../domain/cevap/cevap';
import { sorguOner } from '../domain/cevap/sorguOner';
import { ORNEK_SORULAR, sorguCikar, type Anlama } from '../domain/cevap/sorgu';

type Tur = { no: number; soru: string; cevap?: Cevap; ret?: string; secenek?: string[]; /** kayıtla ilgisi kurulamadı: genel bilgi sorusu olabilir */ genel?: boolean };
let sayac = 0;

function retYazi(a: Extract<Anlama, { tamam: false }>, oneri: boolean): string {
  const k = a.kelimeler.map((x) => `"${x}"`).join(', ');
  switch (a.neden) {
    case 'kelime': case 'konu': case 'gelecek': case 'uyusmaz': if (oneri) return `${a.neden === 'kelime' ? `${k} ${a.kelimeler.length > 1 ? 'sözlerini' : 'sözünü'} anlamadım.` : a.neden === 'gelecek' ? 'Gelecek için kayıt yok; yaklaşan tarihleri gösterebilirim.' : 'Tam anlayamadım.'} Şunlardan birini mi soruyorsunuz?`;
  }
  switch (a.neden) {
    case 'belirsiz': return 'Sorunuz birden çok anlama geliyor. Hangisini öğrenmek istiyorsunuz?';
    case 'kelime': return `Sorunuzdaki ${k} ${a.kelimeler.length > 1 ? 'sözlerini' : 'sözünü'} anlamadım. Yanlış rakam vermemek için cevap vermiyorum; başka türlü sorabilirsiniz.`;
    case 'hayvan': return 'Hangi hayvanı sorduğunuz belli olmadı. Tek bir hayvanın adını veya küpe numarasını yazın.';
    case 'yem': return 'Bu ad birden çok yeme uyuyor. Yemin tam adını yazın.';
    case 'gelecek': return `Gelecek için kayıt yok (${k}). Yalnız kayıtlardaki geçmiş ve bugünü hesaplayabilirim.`;
    case 'uyusmaz': return `Bu soruyu ${k || 'bu dönem'} için hesaplayamıyorum. Dönemi değiştirip yeniden sorun.`;
    default: return 'Bu soruyu anlamadım. Süt, hayvan sayısı, doğum, yem, gelir-gider veya kooperatif hesabı hakkında sorabilirsiniz.';
  }
}

function CevapKarti({ t, sor, ai }: { t: Tur; sor: (s: string) => void; ai: boolean }) {
  const nav = useNavigate(), c = t.cevap;
  if (!c) return <div className="ai-msj asistan"><div className="ai-kim"><CircleHelp aria-hidden />{t.secenek ? 'Netleştirelim' : 'Cevap veremedim'}</div><p>{t.ret}</p>{t.secenek && <div className="ai-oneri" role="group" aria-label="Seçenekler">{t.secenek.map((s) => <button key={s} onClick={() => sor(s)}>{s}</button>)}</div>}
    {ai && t.genel && <div className="ai-kaynak"><button onClick={() => nav('/asistan', { state: { soru: t.soru } })}><Sparkles aria-hidden />Genel bilgi için Agrovia AI'a taşı</button><p className="muted ai-kucuk">Yeni bir sohbet açılır. Orada gönder'e basarsanız yazdığınız metin internete gider; kayıtlarınız gitmez. Metne ad veya telefon yazmayın.</p></div>}</div>;
  return (
    <div className="ai-msj asistan sor-cevap">
      <div className="ai-kim"><Sparkles aria-hidden />Kayıtlarınızdan</div>
      <p className="sor-sonuc">{c.sonuc}</p>
      {c.satirlar.length > 0 && <ul className="sor-satirlar">{c.satirlar.map((s, i) => {
        const ic = <><span className="sor-ad">{s.ad}{s.not && <small>{s.not}</small>}</span><b>{s.deger}</b>{s.hedef && <ChevronRight aria-hidden />}
          {s.pay !== undefined && <i className={'sor-cubuk' + (s.pay < 0 ? ' eksi' : '')} aria-hidden><i style={{ width: `${Math.abs(s.pay) * 50}%` }} /></i>}</>;
        return <li key={i} className={s.alt ? 'alt' : undefined}>{s.hedef ? <button onClick={() => nav(s.hedef!)}>{ic}</button> : <div>{ic}</div>}</li>;
      })}</ul>}
      {!!c.olaylar?.length && <section className="sor-olay"><h3>Aynı günlerde kayda geçenler</h3><p className="muted ai-kucuk">Bunların süt değişimiyle bağlantısı doğrulanamadı; yalnız tarihleri aynı günlere denk geliyor.</p>
        <ul>{c.olaylar.map((o, i) => <li key={i}><span>{o.ad}</span><small>{o.deger}</small></li>)}</ul></section>}
      {c.eksik.length > 0 && <div className="sor-eksik"><CircleAlert aria-hidden /><div>{c.eksik.map((e) => <p key={e}>{e}</p>)}</div></div>}
      <details className="sor-nasil"><summary>Nasıl hesaplandı?</summary><p>{c.nasil}</p></details>
      <div className="ai-kaynak"><button onClick={() => nav(c.ekran.yol)}><ChevronRight aria-hidden />{c.ekran.ad} ekranını aç</button></div>
    </div>
  );
}

export function CiftligimeSor() {
  const nav = useNavigate(), { veri } = useVeri(), hatirlatmalar = useHatirlatmalar(), ai = useAsistanDurum({ id: veri.isletme.id });
  const [L, setL] = useState<Tur[]>([]), [soru, setSoru] = useState('');
  const son = useRef<HTMLDivElement>(null);
  const sor = (ham: string) => {
    const s = ham.trim(); if (s.length < 2) return;
    const a = sorguCikar(s, veri), oner = !a.tamam && !a.secenek && ['kelime', 'konu', 'gelecek', 'uyusmaz'].includes(a.neden) ? sorguOner(s, veri) : [];
    setL((x) => [...x, { no: ++sayac, soru: s, ...(a.tamam ? { cevap: cevapla(a.sorgu, { ...veri, hatirlatmalar }) } : { ret: retYazi(a, oner.length > 0), secenek: a.secenek ?? (oner.length ? oner : undefined), genel: a.neden === 'kelime' || a.neden === 'konu' }) }]); setSoru('');
    requestAnimationFrame(() => son.current?.scrollIntoView({ block: 'start', behavior: 'auto' }));
  };
  return (
    <div className="ai-sayfa">
      <div className="page-title"><button className="icon-btn" aria-label="Geri" onClick={() => nav(-1)}><ArrowLeft aria-hidden /></button><h1 style={{ flex: 1 }}>Çiftliğime sor</h1><span className="sor-deneme">Deneme</span></div>
      {!L.length && <div className="ai-karsila"><Sparkles aria-hidden /><h2>Çiftliğiniz hakkında ne bilmek istersiniz?</h2><p className="muted">Cevap kendi kayıtlarınızdan hesaplanır.</p></div>}
      <p className="sor-guven"><ShieldCheck aria-hidden />Sorunuz ve kayıtlarınız bu telefondan çıkmaz.</p>
      <div className="ai-liste" role="log" aria-label="Sorular ve cevaplar">{L.map((t, i) => <div key={t.no} className="sor-tur" ref={i === L.length - 1 ? son : undefined}><div className="ai-msj ben"><span className="sr-only">Siz: </span>{t.soru}</div><CevapKarti t={t} sor={sor} ai={!!ai?.gorunur} /></div>)}</div>
      <div className="ai-oneri" role="group" aria-label="Örnek sorular">{ORNEK_SORULAR.filter((o) => !L.some((t) => t.soru === o)).slice(0, L.length ? 3 : 8).map((o) => <button key={o} onClick={() => sor(o)}>{o}</button>)}</div>
      <form className="ai-yaz" onSubmit={(e: FormEvent) => { e.preventDefault(); sor(soru); }}>
        <div className="ai-kutu">
          <input className="inp" aria-label="Sorunuz" placeholder="Örnek: geçen ay kaç litre süt" value={soru} maxLength={200} onChange={(e) => setSoru(e.target.value)} enterKeyHint="send" />
          <button type="submit" className="btn primary ai-gonder" disabled={soru.trim().length < 2} aria-label="Sor"><Send aria-hidden /></button>
        </div>
      </form>
    </div>
  );
}
