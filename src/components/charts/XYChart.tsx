import { useRef, useState, type ReactNode } from 'react';
import { useWidth } from './useWidth';

export interface Seri { ad: string; renk: string; veri: (number | null)[]; tip?: 'cizgi' | 'sutun'; gizli?: boolean; basamak?: boolean; kalinlik?: number }
interface Props {
  etiket: string; xEtiketleri: string[]; seriler: Seri[]; yBicim: (v: number) => string;
  ipucu: (i: number) => ReactNode; yigilmis?: boolean; sifirdan?: boolean; /** adet gibi tam sayı eksen (1, 2, 3…) */ tamSayi?: boolean; lejant?: boolean; yukseklik?: number;
}

function niceTicks(mn: number, mx: number, n: number) {
  if (mn === mx) mx = mn + 1;
  const raw = (mx - mn) / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), e = raw / mag;
  const st = (e >= 7.5 ? 10 : e >= 3.5 ? 5 : e >= 1.5 ? 2 : 1) * mag;
  const out: number[] = [];
  for (let v = Math.floor(mn / st) * st; v <= Math.ceil(mx / st) * st + st / 2; v += st) out.push(Math.round(v * 1e6) / 1e6);
  return out;
}

/** Kütüphanesiz SVG çizgi/sütun grafiği. Renkler tema belirteçlerinden gelir (var(--...)). */
export function XYChart({ etiket, xEtiketleri, seriler, yBicim, ipucu, yigilmis, sifirdan, tamSayi, lejant, yukseklik = 220 }: Props) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const [sec, setSec] = useState<number | null>(null);
  const sonDokunma = useRef(0);
  const H = yukseklik - (lejant ? 30 : 0);
  const n = xEtiketleri.length;
  const gor = seriler.filter((s) => !s.gizli);
  const sutunlar = gor.filter((s) => s.tip === 'sutun'), cizgiler = gor.filter((s) => s.tip !== 'sutun');
  const band = seriler.some((s) => s.tip === 'sutun');
  const vals: number[] = [];
  for (let i = 0; i < n; i++) {
    if (yigilmis) vals.push(sutunlar.reduce((a, s) => a + (s.veri[i] ?? 0), 0));
    else sutunlar.forEach((s) => { if (s.veri[i] != null) vals.push(s.veri[i]!); });
  }
  cizgiler.forEach((s) => s.veri.forEach((v) => { if (v != null) vals.push(v); }));
  let mn = vals.length ? Math.min(...vals) : 0, mx = vals.length ? Math.max(...vals) : 1;
  const hepsiPozitif = vals.every((v) => v >= 0);
  // Hiç veri yoksa veya hepsi 0 ise eksen 0–10 olur ("1 L, 1 L, 0 L" gibi tekrarlayan yuvarlanmış etiketler çıkmasın; Sürüm 3.52)
  if (!vals.length || (mn === 0 && mx <= 0)) { mn = 0; mx = 10; } // 4.02: hiç değer yokken de (simülasyonda yeni çiftlikte görüldü)
  if (band || sifirdan) mn = Math.min(0, mn);
  else { const p = (mx - mn) * 0.12 || Math.abs(mx) * 0.05 || 1; mn -= p; mx += p; if (hepsiPozitif && mn < 0) mn = 0; }
  const ticks = tamSayi ? (() => { const a = Math.floor(mn), adim = Math.max(1, Math.ceil((Math.ceil(mx) - a) / 4)), b = a + adim * Math.max(1, Math.ceil((Math.ceil(mx) - a) / adim)); const L: number[] = []; for (let v = a; v <= b; v += adim) L.push(v); return L; })() : niceTicks(mn, mx, 4), y0 = ticks[0], y1 = ticks[ticks.length - 1];
  const tl = ticks.map(yBicim);
  const padL = Math.min(70, Math.max(34, Math.max(...tl.map((s) => s.length)) * 6.4 + 10)), padR = 10, padT = 10, padB = 24;
  const pw = W - padL - padR, ph = H - padT - padB;
  const X = (i: number) => (band ? padL + ((i + 0.5) * pw) / n : padL + (n < 2 ? pw / 2 : (i * pw) / (n - 1)));
  const Y = (v: number) => padT + ph - ((v - y0) / (y1 - y0 || 1)) * ph;
  const her = Math.ceil(n / Math.max(2, Math.floor(pw / 48)));

  const goster = (clientX: number, rect: DOMRect) => {
    const px = ((clientX - rect.left) * W) / rect.width;
    const i = band ? Math.floor((px - padL) / (pw / n)) : Math.round((px - padL) / (pw / Math.max(1, n - 1)));
    setSec(Math.max(0, Math.min(n - 1, i)));
  };
  const slot = (pw / n) * 0.72, w = yigilmis ? slot : slot / Math.max(1, sutunlar.length);
  const solX = sec == null ? 0 : (X(sec) / W) * 100;

  return (
    <div className="cv" ref={ref} style={{ height: yukseklik }} onMouseLeave={() => { if (Date.now() - sonDokunma.current > 800) setSec(null); }}>
      <svg className="csvg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={etiket}
        onClick={(e) => goster(e.clientX, e.currentTarget.getBoundingClientRect())}
        onMouseMove={(e) => { if (Date.now() - sonDokunma.current > 800) goster(e.clientX, e.currentTarget.getBoundingClientRect()); }}
        onTouchStart={(e) => { sonDokunma.current = Date.now(); goster(e.touches[0].clientX, e.currentTarget.getBoundingClientRect()); }}>
        {ticks.map((t, k) => (
          <g key={k}><line className="cg" x1={padL} x2={W - padR} y1={Y(t)} y2={Y(t)} /><text className="ct" x={padL - 6} y={Y(t) + 4} textAnchor="end">{tl[k]}</text></g>
        ))}
        {xEtiketleri.map((l, i) => (i % her === 0 ? <text key={i} className="ct" x={X(i)} y={padT + ph + 16} textAnchor="middle">{l}</text> : null))}
        {Array.from({ length: n }).map((_, i) => {
          let acc = 0;
          return sutunlar.map((s, j) => {
            const v = s.veri[i];
            if (v == null) return null;
            let x: number, yt: number, yb: number;
            if (yigilmis) { yb = Y(acc); acc += v; yt = Y(acc); x = X(i) - slot / 2; }
            else { x = X(i) - slot / 2 + j * w; yt = Y(Math.max(v, 0)); yb = Y(Math.min(v, 0)); }
            return <rect key={i + '-' + j} x={x} y={yt} width={Math.max(1, w - (yigilmis ? 0 : 1.5))} height={Math.max(0, yb - yt)} rx={2} style={{ fill: `var(${s.renk})` }} />;
          });
        })}
        {cizgiler.map((s) => {
          let d = '', kalem = false;
          s.veri.forEach((v, i) => {
            if (v == null) { kalem = false; return; }
            const x = X(i).toFixed(1), y = Y(v).toFixed(1);
            if (!kalem) { d += `M${x} ${y}`; kalem = true; } else if (s.basamak) d += `H${x}V${y}`; else d += `L${x} ${y}`;
          });
          return (
            <g key={s.ad}>
              <path d={d} fill="none" style={{ stroke: `var(${s.renk})` }} strokeWidth={s.kalinlik ?? 2.5} strokeLinejoin="round" strokeLinecap="round" />
              {n <= 16 && s.veri.map((v, i) => (v == null ? null : <circle key={i} cx={X(i)} cy={Y(v)} r={3.5} style={{ fill: `var(${s.renk})` }} />))}
            </g>
          );
        })}
        {sec != null && <line className="ccur" x1={X(sec)} x2={X(sec)} y1={padT} y2={padT + ph} />}
      </svg>
      {lejant && <div className="clegend">{seriler.map((s) => <span key={s.ad}><i className="sw" style={{ background: `var(${s.renk})` }} />{s.ad}</span>)}</div>}
      {sec != null && <div className="ctip" style={{ left: solX > 55 ? 'auto' : `calc(${solX}% + 12px)`, right: solX > 55 ? `calc(${100 - solX}% + 12px)` : undefined }}>{ipucu(sec)}</div>}
    </div>
  );
}
