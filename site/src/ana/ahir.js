import { efektOlcegi } from './olcek.js';
// Ahır duvarı: gerçek fotoğraftaki tahtalar aralık çizgilerinden ayrılır, her biri kendi ekseninde döner. Aralıklar saydamdır, arkadan güneş vurur.
const CIZGI = [[0, 0], [.150, .1405], [.1995, .1875], [.2495, .242], [.3065, .2995], [.3655, .359], [.437, .431], [.516, .506], [.609, .606], [.691, .688], [.8025, .7965], [.920, .9115], [1, 1]];
const sinir = (v) => Math.min(1, Math.max(0, v)), yum = (t) => t * t * (3 - 2 * t), DR = 180 / Math.PI;
export function ahir(kap, toz) {
  const L = CIZGI.slice(0, -1).map((c, i) => { const s = CIZGI[i + 1], l = Math.min(c[0], c[1]), r = Math.max(s[0], s[1]), w = r - l, y = (v) => ((v - l) / w * 100).toFixed(2) + '%', e = document.createElement('div'); e.innerHTML = '<i></i>'; e.style.clipPath = `polygon(${y(c[0])} 0,${y(s[0] + .0006)} 0,${y(s[1] + .0006)} 100%,${y(c[1])} 100%)`; kap.append(e); return { e, g: e.firstChild, l, w, o: l + w / 2 }; });
  const duvar = document.getElementById('gun'), isin = document.getElementById('isin'), c = toz.getContext('2d'); let W = 0, B = 0, en = 0, sol = 0, F = 1500;
  const N = Array.from({ length: 46 }, (_, i) => { const r = (k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); }; return { x: r(1), y: r(2), r: .7 + 2.1 * r(3) ** 2, h: .4 + r(4), f: r(5) * 6.28, a: .25 + .6 * r(6) }; });
  return {
    yerles(w, b, mob) { W = w; B = b; en = Math.max(W, B * 1.503) * 1.03; const boy = en / 1.503; sol = mob ? W / 2 - en * .565 : (W - en) / 2; F = Math.max(1100, W * 1.05); kap.style.perspective = F + 'px';
      for (const t of L) { t.e.style.cssText += `;left:${(sol + t.l * en).toFixed(1)}px;width:${(t.w * en).toFixed(1)}px;top:${((B - boy) / 2).toFixed(1)}px;height:${boy.toFixed(1)}px;background-size:${en.toFixed(1)}px ${boy.toFixed(1)}px;background-position:${(-t.l * en).toFixed(1)}px 0`; t.d = Math.atan((sol + t.o * en - W / 2) / F) * DR; t.u = (sol + t.o * en) / W; }
      const o = efektOlcegi(W, B, 1.5); toz.width = W * o; toz.height = B * o; c.setTransform(o, 0, 0, o, 0, 0); },
    // q: kapanma, r: açılma, g: arkadaki güneş (hepsi 0-1)
    ciz(q, r, g, fx) { const var_ = q > 0 && r < 1; kap.style.visibility = var_ ? 'visible' : 'hidden'; duvar.style.visibility = g > .002 ? 'visible' : 'hidden'; duvar.style.opacity = g; isin.style.visibility = g > .002 ? 'visible' : 'hidden'; isin.style.opacity = g * .85; isin.style.transform = `translate3d(${(fx * -30 + (r - q) * 60).toFixed(1)}px,0,0)`; if (!var_) return;
      for (const t of L) { const k = yum(sinir((q * 1.75 - sinir(t.u) * .75))), n = yum(sinir(r * 1.75 - Math.min(1, Math.abs(t.u - .62) * 1.5) * .75)); let a, o; if (n > 0) { a = n * (90 - t.d); o = sinir((1 - n) * 14); } else { a = -(1 - k) * (90 + t.d); o = sinir(k * 14); } t.e.style.visibility = o > 0 ? 'inherit' : 'hidden'; t.e.style.opacity = o; t.e.style.transform = `rotateY(${a.toFixed(2)}deg)`; t.g.style.opacity = Math.min(.62, Math.abs(a) / 90 * .7).toFixed(3); } },
    toz(g, z) { toz.style.visibility = g > .01 ? 'visible' : 'hidden'; if (g <= .01) return; c.clearRect(0, 0, W, B); for (const p of N) { const x = ((p.x + z * .006 * p.h + .012 * Math.sin(z * .5 * p.h + p.f)) % 1) * W, y = ((p.y - z * .009 * p.h + 40) % 1) * B, a = g * p.a * (.55 + .45 * Math.sin(z * .8 * p.h + p.f)); const G = c.createRadialGradient(x, y, 0, x, y, p.r * 2.2); G.addColorStop(0, `rgba(255,232,186,${a.toFixed(3)})`); G.addColorStop(1, 'rgba(255,214,150,0)'); c.fillStyle = G; c.fillRect(x - 7, y - 7, 14, 14); } },
  };
}
