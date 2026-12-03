import { useMemo } from 'react';
import { havaAd, type Hava } from '../lib/hava';

export type SahneTur = ReturnType<typeof havaAd>['tur'];

/** Sabit tohumlu rastgele sayı (sahne her açılışta aynı görünsün) */
function rastgele(tohum: number) {
  let s = tohum;
  return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
}

const GOK: Record<SahneTur, [string, string, string]> = {
  gunes: ['#6FB6EA', '#CBE7F6', '#F6F0D6'],
  parcali: ['#7DB4DC', '#CFE3EF', '#F1EEDC'],
  bulut: ['#8E9DA9', '#C4CED5', '#E2E5E2'],
  sis: ['#BCC4C7', '#D9DEDF', '#E8EAE6'],
  yagmur: ['#5D6C79', '#8F9DA8', '#B8C1C4'],
  firtina: ['#2F3843', '#56616C', '#7D8586'],
  kar: ['#A9B8C6', '#D5DFE8', '#EEF2F5'],
};
const GECE: [string, string, string] = ['#0B1630', '#1D2F55', '#3B4A6B'];
const GECE_BULUT: [string, string, string] = ['#151C27', '#2A3240', '#3E4652'];

function Bulut({ x, y, s = 1, renk, op = 1 }: { x: number; y: number; s?: number; renk: string; op?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={renk} opacity={op}>
      <ellipse cx="0" cy="0" rx="46" ry="22" /><ellipse cx="34" cy="-12" rx="36" ry="28" /><ellipse cx="72" cy="2" rx="40" ry="20" /><ellipse cx="30" cy="10" rx="58" ry="16" />
    </g>
  );
}

function Inek({ x, y, s = 1, ters = false }: { x: number; y: number; s?: number; ters?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${ters ? -s : s} ${s})`}>
      <path d="M0 18C0 6 10 0 24 0H58c10 0 16 4 20-4l6-6 6 4-4 10c6 4 8 10 4 14-4 4-10 2-12 0l-2 12h-6l-2-8H22l-2 8h-6l-2-8C4 22 0 20 0 18Z" fill="#2B2B2B" />
      <path d="M16 4c6-2 10 4 6 8-4 4-10 0-6-8Zm28-2c8 0 10 8 4 12-6 2-10-6-4-12Z" fill="#fff" />
    </g>
  );
}

/** Hava durumuna göre değişen çiftlik manzarası (güneş, bulut, yağmur, kar, fırtına, sis; gece/gündüz) */
export function CiftlikSahne({ tur, gunduz }: { tur: SahneTur; gunduz: boolean }) {
  const acik = tur === 'gunes' || tur === 'parcali';
  const gok = gunduz ? GOK[tur] : acik ? GECE : GECE_BULUT;
  const kar = tur === 'kar';
  const islak = tur === 'yagmur' || tur === 'firtina';
  const bulutRenk = !gunduz ? '#56607A' : tur === 'firtina' ? '#3E4651' : islak ? '#7A8792' : tur === 'bulut' || tur === 'sis' ? '#E4E8EB' : '#FFFFFF';
  const bulutlar = tur === 'gunes' ? 2 : tur === 'parcali' ? 4 : 7;
  const tepe = kar
    ? ['#E4ECF2', '#D3DFE8', '#C6D4DF']
    : islak ? ['#7E9B74', '#5D8251', '#4A7340'] : tur === 'bulut' || tur === 'sis' ? ['#93B184', '#6E9A5C', '#558747'] : ['#9DC487', '#6FAE55', '#55A13F'];

  const { damla, tane, yildiz } = useMemo(() => {
    const r = rastgele(7);
    const damla = Array.from({ length: 90 }, () => ({ x: r() * 1100 - 50, y: r() * 500, l: 14 + r() * 14 }));
    const tane = Array.from({ length: 70 }, () => ({ x: r() * 1000, y: r() * 500, r: 1.6 + r() * 2.4 }));
    const yildiz = Array.from({ length: 40 }, () => ({ x: r() * 1000, y: 130 + r() * 120, r: .6 + r() * 1.2 }));
    return { damla, tane, yildiz };
  }, []);
  const bulutYer: [number, number, number][] = [[120, 190, .9], [700, 170, .8], [440, 225, .7], [880, 205, .9], [260, 160, .8], [560, 185, 1], [20, 235, .8]];

  return (
    <svg className={`sahne sahne-${tur}${gunduz ? '' : ' gece'}`} viewBox="0 130 1000 330" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <defs>
        <linearGradient id="sh-gok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={gok[0]} /><stop offset=".6" stopColor={gok[1]} /><stop offset="1" stopColor={gok[2]} /></linearGradient>
        <radialGradient id="sh-isik" cx="300" cy="215" r="230" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor={gunduz ? '#FFF4C2' : '#E8EEFF'} stopOpacity={gunduz ? .9 : .35} /><stop offset="1" stopColor={gunduz ? '#FFE9A0' : '#E8EEFF'} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1000" height="500" fill="url(#sh-gok)" />

      {/* güneş / ay / yıldızlar */}
      {acik && <rect width="1000" height="500" fill="url(#sh-isik)" />}
      {acik && gunduz && <circle cx="300" cy="215" r="34" fill="#FFF1A8" className="sh-gunes" />}
      {acik && !gunduz && <>
        {yildiz.map((y, i) => <circle key={i} cx={y.x} cy={y.y} r={y.r} fill="#fff" className="sh-yildiz" style={{ animationDelay: `${(i % 7) * .6}s` }} />)}
        <mask id="sh-hilal"><rect x="250" y="160" width="100" height="100" fill="#fff" /><circle cx="314" cy="200" r="27" fill="#000" /></mask>
        <circle cx="300" cy="208" r="28" fill="#F3F1E4" mask="url(#sh-hilal)" />
      </>}

      {/* bulutlar */}
      <g className="sh-bulutlar">
        {bulutYer.slice(0, bulutlar).map(([x, y, s], i) => <Bulut key={i} x={x} y={y} s={s * (islak ? 1.3 : 1)} renk={bulutRenk} op={tur === 'gunes' ? .85 : .95} />)}
      </g>
      {tur === 'firtina' && <path className="sh-simsek" d="M470 190l-26 62h22l-16 54 48-76h-24l20-40Z" fill="#FFF6B0" />}

      {/* tepeler */}
      <path d="M0 300C120 250 230 262 330 280S520 240 640 246s220 30 360 4V500H0Z" fill={tepe[0]} />
      <path d="M0 350C160 318 300 330 420 340s260-34 400-28 120 22 180 18V500H0Z" fill={tepe[1]} />
      {/* ağaçlar */}
      <g fill={kar ? '#5D7468' : '#3B6E2C'}>
        <rect x="132" y="316" width="6" height="22" fill="#5A4030" /><circle cx="135" cy="308" r="20" /><circle cx="152" cy="316" r="14" />
        <rect x="912" y="300" width="6" height="22" fill="#5A4030" /><circle cx="915" cy="294" r="18" />
        {kar && <><path d="M117 300c8-10 28-12 38-2" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" /><path d="M900 288c8-8 24-8 30 0" stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" /></>}
      </g>

      {/* ahır ve silolar */}
      <g transform="translate(600 262)">
        <rect x="102" y="-20" width="30" height="96" rx="5" fill="#C9CED3" /><path d="M102-20q15-22 30 0Z" fill={kar ? '#F4F7F9' : '#A9B0B6'} />
        <rect x="136" y="0" width="24" height="76" rx="5" fill="#D6DBDF" /><path d="M136 0q12-18 24 0Z" fill={kar ? '#F4F7F9' : '#B5BCC2'} />
        <path d="M0 26 50-8l50 34v50H0Z" fill="#A8322B" />
        <path d="M-7 28 50-14l57 42" fill="none" stroke={kar ? '#F4F7F9' : '#6E1E1A'} strokeWidth={kar ? 9 : 7} strokeLinejoin="round" />
        <rect x="35" y="40" width="30" height="36" fill="#7E231E" /><path d="M35 40l30 36m0-36L35 76" stroke="#F2E6D8" strokeWidth="3" />
        <rect x="12" y="32" width="14" height="11" fill={gunduz ? '#F2E6D8' : '#FFD66B'} />
        <rect x="74" y="32" width="14" height="11" fill={gunduz ? '#F2E6D8' : '#FFD66B'} />
      </g>

      {/* ön çayır, çit, inekler */}
      <path d="M0 400c220-28 440-16 640-8s260-20 360-16V500H0Z" fill={tepe[2]} />
      {islak && <g fill="#9FB3C1" opacity=".55"><ellipse cx="300" cy="440" rx="60" ry="7" /><ellipse cx="760" cy="455" rx="44" ry="6" /></g>}
      <g stroke="#7A5A36" strokeWidth="4" strokeLinecap="round">
        <path d="M20 424 340 410M20 440 340 426" /><path d="M40 446v-34m80 32v-34m80 32v-34m80 32v-34" />
        {kar && <path d="M20 421 340 407" stroke="#fff" strokeWidth="3" />}
      </g>
      {(acik || tur === 'bulut') && <>
        <Inek x={380} y={372} s={1.15} /><Inek x={520} y={386} s={.95} ters />
      </>}

      {/* gece karartma */}
      {!gunduz && <rect width="1000" height="500" fill="#0A1430" opacity=".35" />}
      {!gunduz && <g transform="translate(600 262)"><rect x="12" y="32" width="14" height="11" fill="#FFD66B" /><rect x="74" y="32" width="14" height="11" fill="#FFD66B" /></g>}

      {/* yağış ve sis */}
      {tur === 'sis' && <g className="sh-sis" fill="#fff"><rect x="-200" y="260" width="1400" height="40" rx="20" opacity=".55" /><rect x="-200" y="330" width="1400" height="50" rx="25" opacity=".5" /><rect x="-200" y="410" width="1400" height="40" rx="20" opacity=".45" /></g>}
      {islak && [0, -500].map((dy) => (
        <g key={dy} className="sh-yagmur" stroke={gunduz ? '#E6EEF5' : '#AFC0D6'} strokeWidth="2" strokeLinecap="round" opacity=".75">
          {damla.map((d, i) => <line key={i} x1={d.x} y1={d.y + dy} x2={d.x - 5} y2={d.y + dy + d.l} />)}
        </g>
      ))}
      {kar && [0, -500].map((dy) => (
        <g key={dy} className="sh-kar" fill="#fff">
          {tane.map((t, i) => <circle key={i} cx={t.x} cy={t.y + dy} r={t.r} />)}
        </g>
      ))}
      {tur === 'firtina' && <rect className="sh-flas" width="1000" height="500" fill="#fff" />}
    </svg>
  );
}

/** Sahne türü: hava varsa ondan, yoksa saate göre güneşli gündüz/gece */
export function sahneDurumu(h: Hava | null): { tur: SahneTur; gunduz: boolean } {
  if (h) return { tur: havaAd(h.kod).tur, gunduz: h.gunduz };
  const s = new Date().getHours();
  return { tur: 'gunes', gunduz: s >= 6 && s < 19 };
}
