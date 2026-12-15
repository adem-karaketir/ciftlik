import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { isoD, nf, parseTL, today } from '../lib/format';
import { IL_HANE, NO_HANE, kupeBirlestir, kupeGoster, kupeHaneHatasi, kupeNormal, kupeParca, kupeTam } from '../domain/kupeOku';

/** Etiket + ipucu + hata ile form alanı (Bölüm 4.5) */
export function Alan({ etiket, ipucu, hata, children, id }: { etiket: ReactNode; ipucu?: ReactNode; hata?: string; children: ReactNode; id?: string }) {
  return (
    <div className="field">
      <label htmlFor={id}>{etiket}</label>
      {children}
      {ipucu && !hata && <span className="hint">{ipucu}</span>}
      {hata && <span className="err" role="alert"><CircleAlert aria-hidden />{hata}</span>}
    </div>
  );
}

/** Ondalıklı sayı alanı: telefonda sayı klavyesi açar, virgül veya nokta kabul eder */
export function SayiAlani({ etiket, deger, onChange, birim, ipucu, hata, otomatikOdak, yerTutucu }: {
  etiket: ReactNode; deger: string; onChange: (v: string) => void; birim?: string; ipucu?: ReactNode; hata?: string; otomatikOdak?: boolean; yerTutucu?: string;
}) {
  const id = useId();
  return (
    <Alan etiket={etiket} ipucu={ipucu} hata={hata} id={id}>
      <div className="inp-birim">
        <input id={id} className={`inp num ${hata ? 'invalid' : ''}`} inputMode="decimal" autoComplete="off" value={deger} placeholder={yerTutucu ?? '0'}
          onChange={(e) => onChange(e.target.value.replace(/[^0-9.,]/g, ''))} data-autofocus={otomatikOdak || undefined} aria-invalid={!!hata} />
        {birim && <span className="birim">{birim}</span>}
      </div>
    </Alan>
  );
}

export function TarihAlani({ etiket, deger, onChange, ipucu, hata, min, max = today() }: { etiket: ReactNode; deger: Date; onChange: (d: Date) => void; ipucu?: ReactNode; hata?: string; min?: Date; max?: Date | null }) {
  const id = useId();
  return (
    <Alan etiket={etiket} ipucu={ipucu} hata={hata} id={id}>
      <input id={id} type="date" className={`inp ${hata ? 'invalid' : ''}`} value={isoD(deger)} min={min ? isoD(min) : undefined} max={max ? isoD(max) : undefined}
        onChange={(e) => { const v = e.target.value; if (!v) return; const [y, m, g] = v.split('-').map(Number); onChange(new Date(y, m - 1, g)); }} />
      {/* Sürüm 4.40: telefonun dili İngilizceyse kutu ay/gün/yıl gösterebilir; seçilen gün her zaman Türkçe yazılır */}
      <small className="tarih-yazi" aria-hidden>{deger.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' })}</small>
    </Alan>
  );
}

export function MetinAlani({ etiket, deger, onChange, ipucu, hata, yerTutucu, liste, cokSatir, otomatikOdak, buyukHarf, tur }: {
  etiket: ReactNode; deger: string; onChange: (v: string) => void; ipucu?: ReactNode; hata?: string; yerTutucu?: string; liste?: string[]; cokSatir?: boolean; otomatikOdak?: boolean;
  /** Yazılanı her zaman BÜYÜK HARF yapar (küpe no); telefonda klavye de büyük harfle açılır */
  buyukHarf?: boolean;
  /** "tel": telefonda rakam klavyesi açılır (Sürüm 4.33) */
  tur?: 'tel';
}) {
  const id = useId();
  return (
    <Alan etiket={etiket} ipucu={ipucu} hata={hata} id={id}>
      {cokSatir
        ? <textarea id={id} className="inp metin" rows={2} value={deger} placeholder={yerTutucu} onChange={(e) => onChange(e.target.value)} />
        : <input id={id} type={tur} inputMode={tur === 'tel' ? 'tel' : undefined} className={`inp ${hata ? 'invalid' : ''}`} value={deger} placeholder={yerTutucu} list={liste ? id + 'l' : undefined} autoComplete="off"
            onChange={(e) => onChange(buyukHarf ? kupeBuyuk(e.target.value) : e.target.value)} autoCapitalize={buyukHarf ? 'characters' : undefined}
            spellCheck={buyukHarf ? false : undefined} data-autofocus={otomatikOdak || undefined} aria-invalid={!!hata} />}
      {liste && <datalist id={id + 'l'}>{liste.map((x) => <option key={x} value={x} />)}</datalist>}
    </Alan>
  );
}

export function Anahtar({ etiket, acik, onChange, alt }: { etiket: ReactNode; acik: boolean; onChange: (v: boolean) => void; alt?: ReactNode }) {
  return (
    <label className="toggle"><span>{etiket}{alt && <small className="muted" style={{ display: 'block' }}>{alt}</small>}</span>
      <button type="button" className="switch" role="switch" aria-checked={acik} onClick={() => onChange(!acik)} /></label>
  );
}

/** "12,5" → 12.5; boş → 0 (bos=0) veya NaN */
export const sayi = (s: string, bosDeger = 0) => (s.trim() === '' ? bosDeger : parseTL(s));
/** Sayıyı form alanına yazılacak metne çevirir (12.5 → "12,5") */
export const yaz = (n: number | null | undefined, ondalik = 1) => (n == null || Number.isNaN(n) ? '' : nf(n, Number.isInteger(n) ? 0 : ondalik).replace(/\./g, ''));

/** Küpe numarası büyük harf: Latin harfler (i/ı → I, İ → I); resmi küpeler Latin alfabesiyle basılır */
export const kupeBuyuk = (s: string) => s.replace(/[ıi]/g, 'I').replace(/İ/g, 'I').toUpperCase();

/**
 * Küpe no alanı (Sürüm 3.80; 3.81). Küpenin üzerindeki gibi: sabit "TR" + il kodu (2 rakam) + küpedeki numara (en çok 10 rakam).
 * Baştaki sıfırları uygulama ekler (TR 50 / 773273 → TR500000773273). "Farklı numara" seçilince serbest yazılır
 * (ithal hayvan, eski tip küpe, geçici numara).
 */
export function KupeAlani({ etiket = 'Küpe no', deger, onChange, serbest, serbestDegis, hata, ipucu, otomatikOdak, bosOlabilir, serbestZorunlu }: {
  etiket?: ReactNode; deger: string; onChange: (v: string) => void; serbest: boolean; serbestDegis?: (v: boolean) => void; hata?: string; ipucu?: ReactNode; otomatikOdak?: boolean;
  /** Boş bırakılabilir (doğumda yavru küpesi) */
  bosOlabilir?: boolean;
  /** Serbest yazım dışarıdan zorunlu (geçici numara açıkken) – geri dönüş bağlantısı gösterilmez */
  serbestZorunlu?: boolean;
}) {
  const id = useId();
  const [p, setP] = useState(() => kupeParca(deger));
  const noRef = useRef<HTMLInputElement>(null);
  // Dışarıdan gelen değişiklik (fotoğraftan okuma, e-Devlet) kutulara yansır
  useEffect(() => { if (kupeBirlestir(p.il, p.no) !== deger) setP(kupeParca(deger)); }, [deger]); // eslint-disable-line react-hooks/exhaustive-deps
  const yaz = (il: string, no: string) => { setP({ il, no }); onChange(kupeBirlestir(il, no)); };
  // Tam numara (TR ile veya 12 rakam) yapıştırılırsa (ör. "TR50 0000773273") iki kutuya bölünür
  const tamMi = (v: string) => /^\s*T\s*R/i.test(v) || v.replace(/\D/g, '').length >= IL_HANE + NO_HANE;
  if (serbest) return (
    <Alan etiket={etiket} hata={hata} id={id} ipucu={<>{ipucu ?? 'Numarayı küpede yazdığı gibi girin.'}
      {serbestDegis && !serbestZorunlu && <> <button type="button" className="link-btn" onClick={() => { const n = kupeNormal(deger), v = /^TR\d/.test(n.replace(/\s/g, '').toUpperCase()) ? n : ''; setP(kupeParca(v)); onChange(v); serbestDegis(false); }}>Standart TR küpesi gir</button></>}</>}>
      <input id={id} className={`inp ${hata ? 'invalid' : ''}`} value={deger} autoComplete="off" autoCapitalize="characters" spellCheck={false}
        placeholder={bosOlabilir ? 'Boş bırakılabilir' : 'Örn. DE0123456789'} onChange={(e) => onChange(kupeBuyuk(e.target.value))} data-autofocus={otomatikOdak || undefined} aria-invalid={!!hata} />
    </Alan>
  );
  const tam = kupeTam(deger);
  const durum = !p.il && !p.no ? (bosOlabilir ? 'Boş bırakılırsa geçici numara verilir. ' : '') + "Küpede TR'nin yanındaki il kodunu ve altındaki numarayı yazın."
    : tam ? `Kaydedilecek numara: ${kupeGoster(deger)}` : kupeHaneHatasi(deger);
  return (
    <div className="field">
      <label htmlFor={id}>{etiket}</label>
      <div className="kupe-giris">
        <span className="onek" aria-hidden>TR</span>
        <input className={`inp num kupe-il ${hata ? 'invalid' : ''}`} inputMode="numeric" autoComplete="off" value={p.il} placeholder="50" aria-label="Küpe il kodu (2 rakam)"
          onChange={(e) => { const v = e.target.value; if (tamMi(v)) { const q = kupeParca(v); yaz(q.il, q.no); return; }
            const il = v.replace(/\D/g, '').slice(0, IL_HANE); yaz(il, p.no); if (il.length === IL_HANE && p.il.length < IL_HANE) noRef.current?.focus(); }}
          data-autofocus={otomatikOdak || undefined} aria-invalid={!!hata} aria-describedby={id + 's'} />
        <input ref={noRef} id={id} className={`inp num kupe-no ${hata ? 'invalid' : ''}`} inputMode="numeric" autoComplete="off" value={p.no} placeholder="773273"
          onChange={(e) => { const v = e.target.value; if (tamMi(v)) { const q = kupeParca(v); yaz(q.il, q.no); return; } yaz(p.il, v.replace(/\D/g, '').slice(0, NO_HANE)); }}
          aria-invalid={!!hata} aria-describedby={id + 's'} />
      </div>
      {hata ? <span className="err" role="alert"><CircleAlert aria-hidden />{hata}</span>
        : <span id={id + 's'} className={`hint kupe-sayac${tam ? ' tamam' : p.il || p.no ? ' eksik' : ''}`} aria-live="polite">{durum}{ipucu && <> {ipucu}</>}</span>}
      {serbestDegis && <button type="button" className="link-btn kupe-serbest" onClick={() => serbestDegis(true)}>TR ile başlamayan veya farklı numara (ithal, eski küpe)</button>}
    </div>
  );
}

/**
 * Satır sayacı (tasarım v2 – Sakin Çiftlik, Bölüm 5.3): gruplu liste içinde solda etiket ve ipucu ("Dün: 191 L"),
 * sağda 48×48 eksi, ortada büyük rakam, 48×48 artı. Rakam yazılabilir de (sayısal klavye).
 */
export function SayacSatiri({ etiket, deger, onChange, birim = 'L', ipucu, hata, uyari, otomatikOdak, adim = 1 }: {
  etiket: string; deger: string; onChange: (v: string) => void; birim?: string; ipucu?: ReactNode; hata?: string; uyari?: ReactNode; otomatikOdak?: boolean; adim?: number;
}) {
  const id = useId();
  const n = sayi(deger);
  const degis = (d: number) => { const v = Math.max(0, Math.round(((Number.isNaN(n) ? 0 : n) + d) * 10) / 10); onChange(v ? yaz(v) : ''); };
  return (
    <div className={'sayac' + (hata ? ' hatali' : '')}>
      <div className="sayac-ust">
        <span className="sayac-et"><label htmlFor={id}><b>{etiket}</b></label>{ipucu && <small id={id + 'i'}>{ipucu}</small>}</span>
        <div className="sayac-kontrol">
          <button type="button" className="sayac-d" aria-label={`${etiket}: ${adim} ${birim} azalt`} onClick={() => degis(-adim)} disabled={!n}>−</button>
          <span className="sayac-deger"><input id={id} className="num" inputMode="decimal" autoComplete="off" value={deger} placeholder="0" aria-invalid={!!hata} aria-describedby={ipucu ? id + 'i' : undefined}
            onChange={(e) => onChange(e.target.value.replace(/[^0-9.,]/g, ''))} data-autofocus={otomatikOdak || undefined} /><span aria-hidden>{birim}</span></span>
          <button type="button" className="sayac-d" aria-label={`${etiket}: ${adim} ${birim} artır`} onClick={() => degis(adim)}>+</button>
        </div>
      </div>
      {hata && <span className="err" role="alert"><CircleAlert aria-hidden />{hata}</span>}
      {!hata && uyari && <span className="sayac-uyari">{uyari}</span>}
    </div>
  );
}
