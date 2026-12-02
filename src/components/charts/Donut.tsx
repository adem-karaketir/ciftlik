/** Halka (pasta) grafik; dilime dokununca onSec çağrılır (Bölüm 7.5) */
export function Donut({ dilimler, etiket, onSec }: { dilimler: { deger: number; renk: string; ad: string }[]; etiket: string; onSec: (i: number) => void }) {
  const tot = dilimler.reduce((a, x) => a + x.deger, 0);
  const c = 75, R = 72, r = 46;
  let a = -Math.PI / 2;
  const canli = dilimler.map((x, i) => ({ ...x, i })).filter((x) => x.deger > 0);
  const p = (rad: number, t: number) => `${(c + rad * Math.cos(t)).toFixed(2)} ${(c + rad * Math.sin(t)).toFixed(2)}`;
  return (
    <div className="cv">
      <svg viewBox="0 0 150 150" width="100%" height="100%" className="csvg" role="img" aria-label={etiket}>
        {canli.length === 1 ? (
          <circle cx={75} cy={75} r={(R + r) / 2} fill="none" strokeWidth={R - r} style={{ stroke: `var(${canli[0].renk})` }} className="cseg" onClick={() => onSec(canli[0].i)} />
        ) : canli.map((x) => {
          const ang = (x.deger / tot) * Math.PI * 2, a2 = a + ang, lg = ang > Math.PI ? 1 : 0;
          const d = `M${p(R, a)}A${R} ${R} 0 ${lg} 1 ${p(R, a2)}L${p(r, a2)}A${r} ${r} 0 ${lg} 0 ${p(r, a)}Z`;
          a = a2;
          return <path key={x.i} className="cseg" d={d} style={{ fill: `var(${x.renk})`, stroke: 'var(--surface)' }} strokeWidth={2} onClick={() => onSec(x.i)}><title>{`${x.ad}: ${x.deger}`}</title></path>;
        })}
      </svg>
    </div>
  );
}
