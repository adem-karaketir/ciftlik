/** Fotoğraf yerine kullanılan örnek inek çizimleri (SVG, dosya içinde; internet gerekmez). */
export type Desen = 'holstein' | 'simental' | 'jersey' | 'montofon' | 'kara' | 'melez';
const COATS: Record<Desen, { base: string; spot: string; bg: string; muz: string; pat: 'spots' | 'blaze' | 'plain' | 'ring'; horn: boolean }> = {
  holstein: { base: '#FAF8F2', spot: '#1E1E1E', bg: '#CFE3D2', muz: '#F0B4A6', pat: 'spots', horn: true },
  simental: { base: '#B4632C', spot: '#FFFBF2', bg: '#F4DDB6', muz: '#F3C6B3', pat: 'blaze', horn: true },
  jersey: { base: '#C38D57', spot: '#8C5B30', bg: '#D8E7F4', muz: '#33261C', pat: 'plain', horn: false },
  montofon: { base: '#8A7B6C', spot: '#D7CBBB', bg: '#E7E1EF', muz: '#2C2826', pat: 'ring', horn: true },
  kara: { base: '#2B2723', spot: '#3A342E', bg: '#F5E1C6', muz: '#4B403A', pat: 'plain', horn: true },
  melez: { base: '#7B4A29', spot: '#FFFBF2', bg: '#D5EADB', muz: '#F0B4A6', pat: 'spots', horn: false },
};
export const IRK_DESEN: Record<string, Desen> = { Holstein: 'holstein', Simental: 'simental', Jersey: 'jersey', 'Montofon (Esmer)': 'montofon', 'Yerli Kara': 'kara', Melez: 'melez', Diğer: 'melez' };

export function cowArt(k: Desen, v = 0, calf = false): string {
  const c = COATS[k];
  let seed = 11 + v * 97 + k.length * 13;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const head = 'M60 28 C81 28 89 42 88 60 C87 75 81 84 79 94 L41 94 C39 84 33 75 32 60 C31 42 39 28 60 28Z';
  let spots = '';
  if (c.pat === 'spots') for (let i = 0; i < 5; i++) {
    const x = 30 + rnd() * 60, y = 30 + rnd() * 50, rx = 7 + rnd() * 11, ry = 6 + rnd() * 9, r = rnd() * 60 - 30;
    spots += `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${c.spot}" transform="rotate(${r.toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;
  }
  if (c.pat === 'blaze') spots = `<path d="M60 26 C70 26 72 40 70 56 C69 70 74 84 76 96 L44 96 C46 84 51 70 50 56 C48 40 50 26 60 26Z" fill="${c.spot}"/>`;
  if (c.pat === 'ring') spots = `<ellipse cx="60" cy="88" rx="27" ry="20" fill="${c.spot}"/>`;
  const horn = c.horn && !calf ? `<path d="M44 36 C36 30 33 20 38 14 C40 22 46 28 52 31Z" fill="#EFE4CE" stroke="#BFAF92"/><path d="M76 36 C84 30 87 20 82 14 C80 22 74 28 68 31Z" fill="#EFE4CE" stroke="#BFAF92"/>` : '';
  const s = calf ? 0.86 : 1, ty = calf ? 10 : 0, tuft = c.pat === 'spots' ? c.spot : c.base;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><defs><clipPath id="h"><path d="${head}"/></clipPath></defs><rect width="120" height="120" fill="${c.bg}"/><circle cx="98" cy="20" r="9" fill="#FFF6D6" opacity=".9"/><path d="M0 100 Q30 90 60 96 T120 94 V120 H0Z" fill="#8DB874"/><path d="M0 108 Q40 100 80 106 T120 104 V120 H0Z" fill="#6E9E58"/><g transform="translate(${60 - 60 * s} ${ty + (1 - s) * 50}) scale(${s})">${horn}<ellipse cx="27" cy="52" rx="16" ry="8" transform="rotate(-22 27 52)" fill="${c.base}" stroke="rgba(0,0,0,.15)"/><ellipse cx="29" cy="52" rx="9" ry="4" transform="rotate(-22 29 52)" fill="#E59D90"/><ellipse cx="93" cy="52" rx="16" ry="8" transform="rotate(22 93 52)" fill="${c.base}" stroke="rgba(0,0,0,.15)"/><ellipse cx="91" cy="52" rx="9" ry="4" transform="rotate(22 91 52)" fill="#E59D90"/><path d="${head}" fill="${c.base}" stroke="rgba(0,0,0,.18)" stroke-width="1.2"/><g clip-path="url(#h)">${spots}</g><circle cx="54" cy="30" r="5" fill="${tuft}"/><circle cx="61" cy="28" r="5.5" fill="${tuft}"/><circle cx="67" cy="31" r="4.5" fill="${tuft}"/><circle cx="47" cy="61" r="5" fill="#1A1410"/><circle cx="73" cy="61" r="5" fill="#1A1410"/><circle cx="48.6" cy="59.4" r="1.6" fill="#fff"/><circle cx="74.6" cy="59.4" r="1.6" fill="#fff"/><ellipse cx="60" cy="92" rx="22" ry="14.5" fill="${c.muz}"/><ellipse cx="52" cy="93" rx="3.4" ry="2.4" fill="rgba(0,0,0,.45)"/><ellipse cx="68" cy="93" rx="3.4" ry="2.4" fill="rgba(0,0,0,.45)"/></g></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
