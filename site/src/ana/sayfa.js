import { efektOlcegi } from './olcek.js';
/* Ana sayfa (Bölüm 42, Sürüm 5.15). Geniş ekranda bölümler arası geçişler, dar ekranda açılış ve bölüm girişleri. Sayfa bu dosya olmadan da okunur. */
import { akis } from './sut.js';
import { ahir } from './ahir.js';
import { tek } from './tek.js';
import { hava } from './hava.js';
// örnek ay: her gün [sabah, akşam] litre
const AY = Array.from({ length: 30 }, (_, i) => [Math.round(252 + 15 * Math.sin(i * .9) + 9 * Math.sin(i * 2.3) + i * .5), Math.round(222 + 13 * Math.sin(i * .8 + 1) + 8 * Math.sin(i * 2.9) + i * .4)]);
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], kok = document.documentElement;
const sakinM = matchMedia('(prefers-reduced-motion:reduce)');
const sinir = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ara = (p, a, b) => sinir((p - a) / (b - a)), kar = (a, b, t) => a + (b - a) * t, yum = (t) => t * t * (3 - 2 * t);
const say = (n) => n.toLocaleString('tr-TR'), tar = (d, g) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', ...(g && { weekday: 'long' }) });
const durum = { gun: 139, ay: -1, rol: 0 };
// Stil dosyasıyla aynı sınırlar. Yalnızca yerleşim değişir.
const darEkran = matchMedia('(max-width:820px), (max-aspect-ratio:9/10)');
const mobil = () => darEkran.matches;
let iste = () => {};

/* süt: kaydırınca ay kendiliğinden dolar, çubukla istenen güne gidilir */
const BIR = AY.reduce((d, [a, b]) => [...d, d[d.length - 1] + a + b], [0]), gs = $('#gunsec'); let elle = false;
const sutYaz = (g) => { if (durum.ay === g) return; durum.ay = g; gs.value = g; gs.style.setProperty('--p', (g - 1) / .29 + '%'); $('#s-top').textContent = say(BIR[g]) + ' L'; $('#s-alt').textContent = (g === 1 ? '1 Aralık' : `1–${g} Aralık`) + `, 40 litrelik ${Math.ceil(BIR[g] / 40)} güğüm`; $('#s-gun').textContent = `${g} Aralık: sabah ${AY[g - 1][0]}, akşam ${AY[g - 1][1]} litre`; };
gs.addEventListener('input', () => { elle = true; sutYaz(+gs.value); iste(); }); sutYaz(30);

/* gebelik */
const GUN = [40, 223, 283], tr = $('#tarih'), gb = $('#gebe');
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const ekle = (g) => { const [y, a, d] = tr.value.split('-').map(Number); return new Date(y, a - 1, d + g); };
{ const d = new Date(); d.setDate(d.getDate() - 139); tr.value = iso(d); }
const gebeYaz = () => { const v = +gb.value; durum.gun = v; gb.style.setProperty('--p', v / 2.83 + '%'); $('#gb-yaz').textContent = `${v}. günü` + (tr.value ? `, ${tar(ekle(v))}` : ''); $$('.dur li').forEach((l, i) => { l.classList.toggle('gecti', v >= GUN[i]); if (tr.value) l.querySelector('time').textContent = tar(ekle(GUN[i]), i === 2); }); iste(); };
gb.addEventListener('input', gebeYaz); tr.addEventListener('change', gebeYaz); gebeYaz();

/* kooperatif: yollar havadan çekilmiş fotoğraftaki gerçek yolu izler (2200 x 1236) */
const YOL = [[1757, 672, 'M1735 690 L1660 672 L1530 658 L1382 642 Q1345 640 1322 662 L960 975 L812 1090', 1], [1303, 480, 'M1335 505 Q1420 520 1470 486 L1536 478 L1322 662 L960 975 L812 1090', 0], [1075, 340, 'M1105 352 L1500 366 L1640 370 L1536 478 L1322 662 L960 975 L812 1090', 2]];
const NS = 'http://www.w3.org/2000/svg';
YOL.forEach(([, , d]) => { const g = document.createElementNS(NS, 'g'); for (const c of ['iz', 'ak']) { const y = document.createElementNS(NS, 'path'); y.setAttribute('d', d); y.setAttribute('class', c); g.append(y); } $('#yollar').append(g); });
const IG = [...YOL.map(y => [y[0], y[1], y[3]]), [798, 1078, -1]].map(([x, y, n]) => { const e = document.createElement('div'); e.innerHTML = '<span></span>'; $('#igne').append(e); return { x, y, n, e }; });
const igneYaz = () => { const r = durum.rol; IG.forEach(({ n, e }, i) => { const k = n < 0 ? null : ROL[0][1][n]; e.firstChild.textContent = k ? `${k[0]}: ${k[1] + k[2]} L` + (r === 1 || mobil() ? '' : `, ${say((k[1] + k[2]) * 20)} ₺`) : 'Süt toplayıcı'; const kis = r === 2 && n !== 1; e.classList.toggle('kis', kis && n >= 0); if (n >= 0) $('#yollar').children[i].classList.toggle('kis', kis); }); };
const ROL = [['Bütün çiftçilerin sütünü, hesabını ve ödemesini izler.', [['Örnek 1', 86, 74], ['Örnek 2', 214, 198], ['Örnek 3', 120, 105]]], ['Kapı kapı sütü alır, litreyi yazar. Fiyatı ve parayı görmez.', [['Örnek 1', 86, 74], ['Örnek 2', 214, 198], ['Örnek 3', 120, 105]]], ['Yalnız kendi verdiği sütü ve kendi hesabını görür.', [['Örnek 2', 214, 198]]]];
const rolYaz = (i) => { durum.rol = i; $$('.rol button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#rol-p').textContent = ROL[i][0]; $('.koop table').classList.toggle('yokpara', i === 1); $$('.koop .pr').forEach(e => e.setAttribute('aria-hidden', i === 1)); const tb = $('#rol-t'); tb.replaceChildren(...[0, 1, 2].map(k => { const s = ROL[i][1][k], r = document.createElement('tr'); (s ? [s[0], s[1] + ' L', s[2] + ' L', i === 1 ? '' : say((s[1] + s[2]) * 20) + ' ₺'] : ['\u00a0', '', '', '']).forEach((t, n) => { const c = document.createElement('td'); c.textContent = t; if (n === 3) c.className = 'pr'; r.append(c); }); return r; })); igneYaz(); iste(); };
// telefonda sekmeye basınca güzergâh çiftlikten toplayıcıya yeniden çizilir
const yolCiz = () => { if (sakinM.matches || !kok.classList.contains('sade')) return; let n = 0; [...$('#yollar').children].forEach((g) => { if (g.classList.contains('kis')) return; const y = g.firstChild, L = y.getTotalLength(), o = { duration: 900, delay: n++ * 160, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'backwards' }; y.animate([{ strokeDasharray: `0 ${L}`, opacity: 1 }, { strokeDasharray: `${L} 0`, opacity: 1 }], o); g.lastChild.animate([{ opacity: 0 }, { opacity: 0, offset: .8 }, { opacity: 1 }], o); }); };
new IntersectionObserver((e) => $('#harita').classList.toggle('akar', e[0].isIntersecting), { threshold: .2 }).observe($('#harita'));
$$('.rol button').forEach((b, i) => b.addEventListener('click', () => { rolYaz(i); $('#harita').dataset.rol = i; yolCiz(); })); rolYaz(0);

/* telefon: yeni ekran tarama çizgisinin altından çıkar */
const ek = $('#ek'), AD = { panel: 'Bugün', sut: 'Süt', ureme: 'Üreme', yem: 'Yem', gorev: 'Görevler', finans: 'Finans' };
let sonEk = 0;
$$('.sec button').forEach(b => b.addEventListener('click', async () => {
  if (b.getAttribute('aria-pressed') === 'true') return; $$('.sec button').forEach(x => x.setAttribute('aria-pressed', x === b));
  const no = ++sonEk, im = new Image(780, 1688); im.src = `/ana/img/${b.dataset.i}.webp`; im.alt = `Agrovia uygulamasının ${AD[b.dataset.i]} ekranı, örnek çiftlik`; try { await im.decode(); } catch { } if (no !== sonEk) return;
  const eski = [...ek.children].filter(e => e.id !== 'ha'); ek.append(im);
  if (sakinM.matches) { eski.forEach(e => e.remove()); return; }
  const c = document.createElement('i'); c.className = 'cizgi'; ek.append(c); const o = { duration: 620, easing: 'cubic-bezier(.65,0,.35,1)' };
  c.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${ek.clientHeight}px)` }], o).onfinish = () => c.remove();
  im.animate([{ clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0)' }], o).onfinish = () => eski.forEach(e => e.remove());
}));

/* karne */
new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { $('#karne').classList.add('gor'); o.disconnect(); } }, { threshold: .35 }).observe($('#sel'));

/* telefondaki bölüm fotoğrafları ekrana yaklaşınca yüklenir */
{ const o = new IntersectionObserver((e) => e.forEach(({ target: g, isIntersecting: i }) => { if (i) { g.src = g.dataset.src; o.unobserve(g); } }), { rootMargin: '600px 0px' }); $$('.yakin').forEach((g) => o.observe(g)); }

/* internet */
let kayit = 0; const net = $('#net');
const netYaz = (m) => { $('#net-p').textContent = m; };
net.addEventListener('click', () => { const a = net.getAttribute('aria-checked') !== 'true'; net.setAttribute('aria-checked', a); net.lastElementChild.textContent = a ? 'İnternet var' : 'İnternet yok'; if (a && kayit === 1) { netYaz('Bağlantı geldi, gönderiliyor…'); kayit = 2; setTimeout(() => netYaz('231 litre gönderildi. Günün toplamı 479 litre.'), 900); } else if (!a && kayit === 2) { kayit = 0; netYaz('Deneyin: önce kaydedin, sonra interneti açın.'); } });
$('#kay').addEventListener('click', () => { if (net.getAttribute('aria-checked') === 'true') { kayit = 2; netYaz('231 litre gönderildi. Günün toplamı 479 litre.'); } else { kayit = 1; netYaz('Telefona kaydedildi, bağlantı bekleniyor. Şimdi interneti açın.'); } });

/* ücret */
const su = $('#suru'), suYaz = () => { const v = +su.value; su.style.setProperty('--p', (v - 1) / 3.49 + '%'); $('#su-no').textContent = v; const k = v <= 20 ? 0 : v <= 50 ? 1 : v <= 150 ? 2 : v <= 300 ? 3 : 4; $$('#pak li').forEach((l, i) => l.classList.toggle('sen', i === k)); };
su.addEventListener('input', suYaz); suYaz();

/* menü */
const ac = $('#ac'), mn = $('#menu'), menu = (a) => { ac.setAttribute('aria-expanded', a); mn.classList.toggle('acik', a); ust(); };
ac.addEventListener('click', () => menu(ac.getAttribute('aria-expanded') !== 'true')); mn.addEventListener('click', (e) => e.target.closest('a') && menu(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && mn.classList.contains('acik')) { menu(false); ac.focus(); } });
const hd = $('#ust'), RENK = [$('header .marka'), $('#ac'), ...$$('header nav a')]; let P = 0, PG = 0;
const ust = () => { const ic = $('#sahne').getBoundingClientRect().bottom > innerHeight * .5, acik = mn.classList.contains('acik'), m = mobil();
  RENK.forEach(e => { const r = e.getBoundingClientRect(), x = (r.left + r.width / 2) / innerWidth; const a = ic && !acik && (PG < 1.2 ? !m && x > .4 : PG < 7.8); e.classList.toggle('ak', !!a); e.classList.toggle('ko', !a); }); hd.classList.toggle('dolgu', !ic || acik); };
addEventListener('scroll', () => { if (!kok.classList.contains('gl') || scrollY > innerHeight * .5) ust(); }, { passive: true });

/* çekim: her sahne kaydırmayla ilerleyen tek bir kamera hareketi */
{
  // telefonda tek tuvalli hafif çekim, geniş ekranda katmanlı çekim; hangisi gerekiyorsa yalnız o yüklenir
  let AK = null, AH = null, H = null, kur = false, G = null, gl = false, glYok = false, U = innerHeight, ustY = 0; const mc = $('#ms').getContext('2d');
  const masa = () => { if (kur) return; kur = true; $$('#tuval img[data-src]').forEach(i => { i.src = i.dataset.src; }); AK = akis($('#kz'), $('#k-sut>img')); AH = ahir($('#tahta'), $('#ms')); H = hava($('#hv')); };
  const sah = $('#sahne'), ak = $('#ak'), tel = $('#tel'), uyg = $('.uyg'), ha = $('#ha'), ilk = $('.ilk'), PN = $$('.p');
  const KT = Object.fromEntries(['saf', 'yuz', 'sut', 'buz', 'hava'].map(k => [k, { e: $('#k-' + k), i: $(`#k-${k}>img`) }]));
  let W = 0, B = 0, mob = false, kisa = false, olcek = 1, D = {}, TR = null;
  // Dar görünümde kontroller normal sayfa akışında kalır.
  const DZ = ['sut', 'gebelik', 'koop', 'uyg'].map(k => $('.' + k)), CP = ['sut', 'gebelik', 'kooperatif', 'uygulama'].map(k => $('#' + k)), duz = $('#duz'); let sade = null;
  // Yalnız ekrana giren öğeleri canlandır. Gözlem gecikse bile içerik görünür.
  const giris = new IntersectionObserver(kayitlar => {
    for (const { target, isIntersecting } of kayitlar) {
      target.classList.toggle('bolum-gorunur', isIntersecting);
    }
  });
  for (const bolum of DZ) {
    bolum.querySelectorAll(':scope > .m, :scope > .foto, :scope > .harita, :scope > .tel')
      .forEach(e => giris.observe(e));
  }
  const duzen = (a) => { if (a === sade) return; sade = a; kok.classList.toggle('sade', a); if (a) { if (ilk.isConnected) ilk.style.opacity = 1; if (DZ[0].parentNode !== duz) { duz.append(...DZ); DZ.forEach((e, i) => e.prepend(CP[i])); } $('#harita').append($('#yol'), $('#igne')); $('#yol').setAttribute('viewBox', '616 0 1584 1236'); IG.forEach(({ x, y, e }) => { e.style.left = (x - 616) / 15.84 + '%'; e.style.top = y / 12.36 + '%'; e.firstChild.style.marginLeft = ''; }); } else { $('#tuval').append(...DZ); sah.prepend(...CP); $('#k-hava').append($('#yol'), $('#igne')); $('#yol').setAttribute('viewBox', '0 0 2200 1236'); IG.forEach(({ e }) => { e.style.left = e.style.top = ''; }); } igneYaz(); };
  new IntersectionObserver((e, o) => { if (!sade || !e[0].isIntersecting) return; o.disconnect(); if (sakinMi() || elle) return; const t1 = performance.now(), f = (z) => { if (elle) return; const q = sinir((z - t1) / 1100); sutYaz(Math.max(1, Math.round(30 * (1 - (1 - q) ** 3)))); if (q < 1) requestAnimationFrame(f); }; requestAnimationFrame(f); }, { threshold: .8 }).observe($('.sut .top'));
  // fotoğrafların durağan yeri: [sol, üst, en, boy]
  const yerles = () => {
    W = $('#tuval').clientWidth; mob = mobil(); duzen(mob); B = $('#tuval').clientHeight; U = mob ? $('.hero').offsetHeight : $('#gebelik').offsetTop / 5.75; ustY = sah.offsetTop; kok.classList.toggle('alcak', U <= 720 && W <= 820 && mob); if (mob && !G && !glYok) { G = tek($('#tk'), () => { glYok = true; gl = false; kok.classList.remove('gl'); yerles(); iste(); }, 1); if (G) G.yeni = () => { $('#tk').classList.add('hz'); iste(); }; else glYok = true; } gl = mob && !!G && !glYok; kok.classList.toggle('gl', gl); if (!gl) masa(); else { const o = efektOlcegi(W, B, 2), c = $('#ms'); c.width = W * o; c.height = B * o; c.style.visibility = 'hidden'; }  kisa = B < 720; const kap = (o, x, y) => { const w = Math.max(W, B * o), h = w / o; return [(W - w) * x, (B - h) * y, w, h]; };
    if (mob) { let h = B * .66, w = h * 1.5; if (w < W) { w = W; h = w / 1.5; } D.saf = [Math.min(0, W * .5 - w * .345), B - h, w, h]; w = Math.max(W * 1.08, B * (kisa ? .43 : .52)); D.yuz = [Math.max(W * .5 - w * .55, W * 1.012 - w), -w * 1.5 * .2, w, w * 1.5]; w = Math.max(W, B * .42); { const q = Math.max(W * 1.3, B * .62); D.sut = [W * .5 - q * .6, -q * .13, q, q]; } D.buz = [(W - w) / 2, -w * .04, w, w * 1.226]; h = B * .56; w = h * 1.781; if (w < W * 1.45) { w = W * 1.45; h = w / 1.781; } D.hava = [W * .5 - w * .645, 0, w, h]; }
    else { D.saf = kap(1.5, .5, 1); let h = B * 1.45, w = h / 1.5; if (w < W * .5) { w = W * .5; h = w * 1.5; } D.yuz = [W - w, B * .52 - h * .6, w, h]; w = Math.max(W * .54, B / 1.226); { const q = Math.max(W, B * 1.25); D.sut = [W - q, B * (.985) - q * .84, q, q]; } D.buz = [0, (B - w * 1.226) * .35, w, w * 1.226]; D.hava = kap(1.781, 0, .6); }
    for (const k of ['saf', 'yuz', 'sut', 'buz', 'hava']) { KT[k].i.style.width = D[k][2] + 'px'; KT[k].i.style.height = D[k][3] + 'px'; }
    if (AH) AH.yerles(W, B, mob); const y = $('#yol'); y.style.width = D.hava[2] + 'px'; y.style.height = D.hava[3] + 'px'; tel.style.transform = 'none'; const r = ek.getBoundingClientRect(), c = $('#tuval').getBoundingClientRect(), t = tel.getBoundingClientRect(); TR = { x: r.left + r.width / 2, y: r.top - c.top + r.height / 2, w: r.width, h: r.height, tx: t.left + t.width / 2, ty: t.top - c.top + t.height / 2 }; koY = 0; sIg = ''; sEt = ''; if (gl) G.yerles(W, B, TR, ['.hayvan', '.sut', '.gebelik', '.koop'].map(k => $(k + ' h2').getBoundingClientRect().top - c.top));
  };
  // (u,v) noktası sabit kalacak ve ekranın (x,y) noktasına kayacak şekilde büyütme
  const cek = (k, s, u, v, m = 0, x = W / 2, y = B / 2) => { const [l, t, w, h] = D[k], px = l + u * w, py = t + v * h, gx = kar(px, x, m), gy = kar(py, y, m), a = gx - u * w * s, b = gy - v * h * s; KT[k].i.style.transform = `translate3d(${a.toFixed(2)}px,${b.toFixed(2)}px,0) scale(${s.toFixed(4)})`; return [a, b, w * s, h * s]; };
  const goster = (k, o) => { const e = KT[k].e; e.style.visibility = o > .003 ? 'visible' : 'hidden'; e.style.opacity = o; };
  // telefonda parmak yalnız geçişi başlatır: geçiş kendi süresinde oynar, hızlı savuruşta atlanmaz, yarıda kalmaz
  const GC = [[.15, 1.42], [2.3, 3.75], [4.6, 5.75], [6.24, 7.2], [7.55, 8.7]]; let yer = 0, hiz = 0, sonH = 0, durma = 0, dok = false, yon = 1, uc = 0;
  let sonS = -1; const sakinMi = () => sakinM.matches;
  const nerede = (h) => GC.filter(([a, b]) => h > (a + b) / 2).length;
  const ilerle = (h, dt, z) => {
    if (yon > 0 ? h > uc : h < uc) uc = h; else if (Math.abs(h - uc) > .05) { yon = -yon; uc = h; }
    while (yon > 0 && yer < GC.length && h > GC[yer][0] + (GC[yer][1] - GC[yer][0]) * .2) yer++;
    while (yon < 0 && yer > 0 && h < GC[yer - 1][1] - (GC[yer - 1][1] - GC[yer - 1][0]) * .2) yer--;
    if (Math.abs(h - sonH) > .0005 || dok) durma = z; sonH = h; const a = yer ? GC[yer - 1][1] : 0, b = yer < GC.length ? GC[yer][0] : 9;
    let q = sinir(h, a, b); if (z - durma < 180) q = sinir(h, a - (yer ? .08 : 0), b + (yer < GC.length ? .08 : 0));
    if (gl) q = Math.min(q, Math.max(P, G.sinirP())); const f = q - P, kac = GC.filter(([c, d]) => f > 0 ? P < d - .3 && q >= d : P > c + .3 && q <= c).length, ic = GC.some(([c, d]) => P > c - .02 && P < d + .02);
    const en = (ic ? 1.05 : 2.6) * (1 + .6 * Math.max(0, kac - 1)), v = Math.sign(f) * Math.min(en, Math.abs(f) * 7 + .02); hiz += (v - hiz) * (1 - Math.exp(-dt * 14)); const ad = hiz * dt; if (Math.abs(f) < .002 || Math.abs(ad) >= Math.abs(f) && ad * f > 0) { hiz = 0; return q; } return P + ad;
  };
  for (const [o, d] of [['touchstart', 1], ['touchend', 0], ['touchcancel', 0]]) addEventListener(o, () => { dok = !!d; iste(); }, { passive: true });
  // Hareketi Azalt açıkken: yakınlaşma yok, eski fotoğraf yenisinin üstünde yavaşça erir
  const erit = (p) => { const YM = { duration: 700, easing: 'cubic-bezier(.45,0,.55,1)' }; if (!gl) { $('#tuval').animate([{ opacity: .15 }, { opacity: 1 }], YM); return; }
    const e = $('#gec'), k = $('#tk'); e.width = k.width; e.height = k.height; const x = e.getContext('2d'); if (sonS > 8.66) { x.fillStyle = '#f5f5ef'; x.fillRect(0, 0, e.width, e.height); } else x.drawImage(k, 0, 0); e.animate([{ opacity: 1 }, { opacity: 0 }], YM);
    PN.forEach(n => { if (p >= +n.dataset.a && p < +n.dataset.b) n.firstElementChild.animate([{ opacity: 0 }, { opacity: 1 }], { ...YM, delay: 150, fill: 'backwards' }); }); };
  const hedef = () => sade ? 1.75 * sinir((scrollY - ustY) / (U * .75)) : sinir((scrollY - ustY) / U, 0, 9), tepe = (p, a, b, c, d) => yum(ara(p, a, b)) * (1 - yum(ara(p, c, d)));
  let raf = 0, son = 0, t0 = performance.now(), gor = true, hx = 0, hy = 0, fx = 0, fy = 0, gunY = 139, yav = 0, sy = 0;
  addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { hx = e.clientX / innerWidth - .5; hy = e.clientY / innerHeight - .5; } }, { passive: true });
  const SN = 34, YA = 2.43; // önce yol açılır, sonra tarla sıraları iki yana yayılır
  const sira = (HR, q) => { const e = KT.hava.e; if (q >= 1) { e.style.clipPath = 'none'; return; } if (q <= 0) { e.style.clipPath = 'inset(100%)'; return; } const ox = HR[0] + .818 * HR[2], oy = HR[1] + .205 * HR[3], U = (W + B) * 2, da = Math.PI * 2 / SN; let d = '';
    for (let i = 0; i < SN; i++) { const f = Math.min(i, SN - i) / (SN / 2), g = yum(sinir((q * 1.5 - f) / .5)); if (g <= 0) continue; const a = YA + i * da, w = da * g * .505, u = z => `${(ox + Math.cos(z) * U).toFixed(1)} ${(oy + Math.sin(z) * U).toFixed(1)}`; d += `M${ox.toFixed(1)} ${oy.toFixed(1)}L${u(a - w)}L${u(a + w)}Z`; }
    e.style.clipPath = d ? `path("${d}")` : 'inset(100%)'; };
  const at = (e, x, y) => { e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
  // telefon: resim ekran kartında, burada yalnız yazılar ve işaretler
  const P2 = YOL.map(y => new Path2D(y[2])); let koY = 0, sTon = '', sYol = false, sEt = '', sIg = '';
  const telefon = (p, t, dt, ham, sakin) => {
    if (!sade) { if (!elle) sutYaz(Math.round(kar(1, 30, ara(p, 3.2, 4.1)))); if (p < 3 || p > 5) elle = false; } gunY += (durum.gun - gunY) * (1 - Math.exp(-dt * 5));
    const r = G.bas(p, sakin ? 2 : t, gunY / 283); if (!r) return;
    PN.forEach(e => e.classList.toggle('acik', p >= +e.dataset.a && p < +e.dataset.b));
    if (r.FR && p > 1.2 && p < 2.4) { const [l, u, w, h] = r.FR, k = `${l.toFixed(1)},${u.toFixed(1)}`; if (k !== sEt) { sEt = k; [['#et1', .232, .468], ['#et2', .545, .855]].forEach(([e, a, b]) => at($(e), l + a * w + 32, u + b * h - $(e).offsetHeight / 2)); $('#et2').style.visibility = $('#et2').getBoundingClientRect().bottom > $('.hayvan h2').getBoundingClientRect().top - 6 ? 'hidden' : ''; } }
    const yo = r.HR ? ara(p, 6.95, 7.2) * (1 - ara(p, 7.55, 7.7)) : 0, ms = $('#ms'); $('#igne').style.opacity = yo;
    if (yo > 0) { if (!koY) koY = $('.koop h2').getBoundingClientRect().top - $('#tuval').getBoundingClientRect().top - 6; const H = r.HR, o = ms.width / W, k = H[2] / 2200, ke = H.map(v => v.toFixed(1)).join(); if (ke !== sIg) { sIg = ke; IG.forEach(({ x, y, e }) => { const X = H[0] + x * k, g = e.firstChild.offsetWidth / 2 + 8; const Yy = H[1] + y * k; e.style.visibility = Yy < 100 || Yy > koY - 4 ? 'hidden' : ''; at(e, X, Yy); e.firstChild.style.marginLeft = (sinir(X, g, W - g) - X).toFixed(1) + 'px'; }); }
      mc.setTransform(1, 0, 0, 1, 0, 0); mc.clearRect(0, 0, ms.width, ms.height); mc.save(); mc.beginPath(); mc.rect(0, 0, ms.width, koY * o); mc.clip(); mc.setTransform(o * k, 0, 0, o * k, o * H[0], o * H[1]); mc.lineCap = mc.lineJoin = 'round'; P2.forEach((d, i) => { mc.globalAlpha = yo * (durum.rol === 2 && YOL[i][3] !== 1 ? .1 : 1); mc.setLineDash([]); mc.lineWidth = 6; mc.strokeStyle = 'rgba(255,253,242,.5)'; mc.stroke(d); mc.setLineDash([34, 170]); mc.lineDashOffset = -(t * 120 + i * 70); mc.lineWidth = 18; mc.strokeStyle = 'rgba(255,226,160,.28)'; mc.stroke(d); mc.lineWidth = 9; mc.strokeStyle = '#fff'; mc.stroke(d); }); mc.restore(); }
    if (yo > 0 !== sYol) { sYol = yo > 0; ms.style.visibility = sYol ? 'visible' : 'hidden'; }
    const te = ara(p, 8.46, 8.64); tel.classList.toggle('var', te > 0); uyg.classList.toggle('var', te > 0); tel.style.opacity = te; $('#tk').style.visibility = p > 8.66 ? 'hidden' : 'visible'; $('#tuval').style.background = p > 7.9 ? 'var(--sut)' : ''; if (ilk.isConnected) ilk.style.opacity = 1;
    const to = `${p > 1.2 && p < 7.8}`; if (to !== sTon) { sTon = to; ust(); }
    if (ham > 4 && ham < 120) { yav += ham; if (++sy === 45) { if (yav / 45 > 24) G.yavas(); yav = sy = 0; } }
    if (gor && !document.hidden && !sakin && (p < 8.7 || hiz || Math.abs(hedef() - P) > .001 || Math.abs(durum.gun - gunY) > .3)) iste();
  };
  function kare(z) {
    raf = 0; const ham = z - son, dt = Math.min(.05, ham / 1000 || .016); son = z; const sakin = sakinMi(), h = hedef(), tut = mob && !sakin && !(window.__agrovia && __agrovia.serbest);
    // Masaüstünde düşük kare hızında geçen süreyi hesaba kat. Dokunmatik
    // geçişin hız hesabı ise küçük zaman adımları gerektiriyor.
    P = sakin ? h : tut ? ilerle(h, dt, z) : P + (h - P) * (1 - Math.exp(-Math.min(.5, ham / 1000) * 6.5)); if (!tut && Math.abs(h - P) < .0004) P = h;
    const p = sakin ? (P < .7 ? 0 : P < 2.7 ? 1.75 : P < 4.8 ? 4.1 : P < 6.4 ? 5.75 : P < 8 ? 7.25 : 9) : P, t = sakin ? 2 : (z - t0) / 1000; PG = p; if (sakin && sonS >= 0 && p !== sonS) erit(p); sonS = sakin ? p : -1;
    fx += (hx - fx) * (1 - Math.exp(-dt * 3)); fy += (hy - fy) * (1 - Math.exp(-dt * 3)); if (sakin) fx = fy = 0;
    if (gl) { telefon(p, t, dt, ham, sakin); return; }
    // 1. şafak → ineğin silüeti pencereye dönüşür, içinden kendi yüzü çıkar
    const g1 = yum(ara(p, .2, 1.4)); const R = cek('saf', 1.035 + g1 * .1, .3, .8); if (!g1 && !sakin) KT.saf.i.style.transform += ` translate(${(-fx * 10).toFixed(2)}px,${(-fy * 6).toFixed(2)}px)`;
    goster('saf', p < 1.4 ? 1 : 0); KT.saf.e.lastElementChild.style.opacity = 1 - ara(p, .95, 1.3);
    // 2. göz göze
    const ic = yum(ara(p, .42, .72)), ac = mob ? ara(p, .7, 1.24) : ara(p, .74, 1.36), yr = 1 - yum(mob ? ara(p, .98, 1.42) : ara(p, .7, 1.4)), ye = KT.yuz.e, cx = R[0] + .335 * R[2], cy = R[1] + (mob ? .75 : .79) * R[3];
    const o2 = Math.min(1, R[2] * (mob ? .36 : .56) / D.yuz[2]); cek('yuz', kar(1, o2, yr) + ara(p, 1.4, 2.8) * .05, mob ? .54 : .5, .57, yr, cx, cy); if (!yr && !sakin) KT.yuz.i.style.transform += ` translate(${(-fx * 12).toFixed(2)}px,${(-fy * 8).toFixed(2)}px)`;
    KT.yuz.i.style.setProperty('--m', yr.toFixed(3)); KT.yuz.i.style.setProperty('--n', Math.min(1, yr * 5).toFixed(3)); goster('yuz', p > .42 && p < 2.9 ? ic : 0); ye.firstElementChild.style.opacity = 1 - yr;
    const pen = p < (mob ? 1.26 : 1.38); ye.classList.toggle('pen', pen);
    if (pen) { const s = Math.exp(ac * ac * Math.log(mob ? 14 : 11)), w = R[2] * .4615 * s, h = w * .6617, mx = R[0] + .1 * R[2], my = R[1] + .5421 * R[3], fx0 = mx + (cx - mx) * 1, x = cx - (fx0 - mx) * s, y = my + (R[3] * .25) - R[3] * .25 * s; const mp = `${x.toFixed(1)}px ${y.toFixed(1)}px`, ms = `${w.toFixed(1)}px ${h.toFixed(1)}px`; ye.style.maskPosition = ye.style.webkitMaskPosition = mp; ye.style.maskSize = ye.style.webkitMaskSize = ms; }
    // 3. ahır: tahtalar kapanır, arkadan güneş vurur, sonra tek tek dönüp sütü açar
    goster('sut', p > 2.89 ? 1 - yum(ara(p, 4.64, 4.98)) : 0); if (!sade) { if (!elle) sutYaz(Math.round(kar(1, 30, ara(p, 3.2, 4.1)))); if (p < 3 || p > 5) elle = false; }
    if (p > 2.8 && p < 5.1) { const SR = cek('sut', kar(1.07, 1, yum(ara(p, 2.9, 3.7))) + ara(p, 4.5, 5) * .03, .58, .75); if (AK) kok.classList.toggle('akiyor', !!AK(SR, sakin ? 1 : t, olcek)); }
    const gn1 = sakin ? 0 : Math.min(ara(p, 2.46, 2.78), 1 - ara(p, 2.98, 3.24)); AH.ciz(sakin ? 0 : ara(p, 2.34, 2.84), ara(p, 2.94, 3.5), yum(gn1), fx); AH.toz(sakin ? 0 : Math.max(tepe(p, 2.5, 2.8, 3.1, 3.7), tepe(p, 4.75, 5.0, 5.3, 5.9) * .8), t);
    $('#tuval').classList.toggle('koyu', p > 2.3 && p < 7.9);
    // 4. buzağılar: gün ilerledikçe ahır aydınlanır
    gunY += (durum.gun - gunY) * (1 - Math.exp(-dt * 5)); const gn = gunY / 283; cek('buz', kar(1.14, 1.02, yum(ara(p, 5.0, 5.9))) + (1 - gn) * .05 + ara(p, 6.1, 6.6) * .12, .5, .4); KT.buz.i.style.filter = `brightness(${(.62 + gn * .44).toFixed(3)})`; goster('buz', p > 4.6 && p < 7.02 ? 1 : 0); { const q = sakin ? 1 : ara(p, 4.84, 5.6), e = KT.buz.i, a = yum(q); if (q >= 1) e.parentNode.style.maskImage = e.parentNode.style.webkitMaskImage = 'none'; else { const T = mob ? 34 : 17, w = T * (.10 + .52 * a), s = T * (.10 + .16 * a), k = (.03 + .97 * ara(q, .62, 1)).toFixed(3), o = (q - 1) * T * 1.6, al = ara(q, 0, .12), D = [[0, al], [w, al], [w + s, Math.min(al, k)], [T - s, Math.min(al, k)], [T, al]]; e.parentNode.style.maskImage = e.parentNode.style.webkitMaskImage = `repeating-linear-gradient(102deg,${D.map(([x, y]) => `rgb(0 0 0/${(+y).toFixed(3)}) ${(x + o).toFixed(2)}vw`).join(',')})`; } }
    // 5. ufuktan bize doğru tarla sıraları açılır
    const g5 = yum(ara(p, 6.25, 7.05)); const HR = cek('hava', kar(1.35, 1.03, g5), .62, .45); goster('hava', p > 6.26 && p < 7.96 ? 1 : 0); sira(HR, sakin ? 1 : ara(p, 6.26, 7.0)); KT.hava.e.children[1].style.opacity = 1 - ara(p, 7.7, 7.94) * 1; const yo = ara(p, 6.95, 7.2) * (1 - ara(p, 7.68, 7.85));
    if (p > 6.2 && p < 8) { $('#yol').style.transform = KT.hava.i.style.transform; $('#yol').style.opacity = yo; $('#igne').style.opacity = yo; $$('#yol .ak').forEach((e, i) => { e.style.strokeDashoffset = -(t * 120 + i * 70); }); IG.forEach(({ x, y, e }) => at(e, HR[0] + x / 2200 * HR[2], HR[1] + y / 1236 * HR[3])); }
    // 6. kamera geri çekilir: manzara elinizdeki telefonun ekranıymış
    const te = p > 7.95, g6 = yum(ara(p, 7.95, 8.62)); tel.classList.toggle('var', te); uyg.classList.toggle('var', te);
    if (te) { const S = Math.max(W / TR.w, B / TR.h) * 1.03, s = Math.exp(kar(Math.log(S), 0, g6)), e = (s - 1) / (S - 1 || 1); tel.style.transform = `translate(${((W / 2 - TR.x) * e).toFixed(2)}px,${((B / 2 - TR.y) * e).toFixed(2)}px) scale(${s.toFixed(4)})`;
      const [l, u, w] = HR, y0 = [(l - W / 2) / S + TR.w / 2, (u - B / 2) / S + TR.h / 2, w / S], w1 = TR.h * 1.781, q = 1 - e; ha.style.width = '100px'; ha.style.transform = `translate(${kar(y0[0], TR.w / 2 - w1 * .6, q).toFixed(2)}px,${kar(y0[1], 0, q).toFixed(2)}px) scale(${(kar(y0[2], w1, q) / 100).toFixed(4)})`; } 
    ha.style.visibility = p < 8.8 ? 'inherit' : 'hidden'; if (ilk.isConnected) ilk.style.opacity = mob ? 1 : ara(p, 8.42, 8.68);
    // sis ve ışık
    const huz = 1 - ara(p, .7, 1.3);
    if (H) H([R[0] / W, R[1] / B, R[2] / W, R[3] / B], sakin ? 0 : huz, 0, 0, t); ak.style.opacity = 0;
    PN.forEach(e => e.classList.toggle('acik', p >= +e.dataset.a && p < +e.dataset.b));
    if (p > 1.2 && p < 2.4) { const r = KT.yuz.i.getBoundingClientRect(), c = $('#tuval').getBoundingClientRect(); [['#et1', .232, .468], ['#et2', .545, .855]].forEach(([k, u, v]) => at($(k), r.left - c.left + u * r.width + (mob ? 32 : 58), r.top - c.top + v * r.height - $(k).offsetHeight / 2)); $('#et2').style.visibility = mob && $('#et2').getBoundingClientRect().bottom > $('.hayvan h2').getBoundingClientRect().top ? 'hidden' : ''; }
    // yavaş cihazda süt akışının çözünürlüğü kademeli iner
    if (p > 2.4 && p < 5.5 && ham > 4 && ham < 250) { yav += ham; if (++sy === 40) { if (yav / 40 > 27 && olcek > .5) { olcek *= .78; } yav = sy = 0; } }
    ust(); if (gor && !document.hidden && !sakin && (p < 8.9 || Math.abs(h - P) > .001)) iste();
  }
  iste = () => { if (!raf && gor) raf = requestAnimationFrame(kare); };
  new IntersectionObserver(e => { gor = e[0].isIntersecting; if (gor) iste(); }).observe(sah);
  addEventListener('scroll', () => iste(), { passive: true }); addEventListener('resize', () => {
    // Adres çubuğu oynarken gereksiz çizim yapma. Yalnız boy değişince de
    // düzen veya sahne yüksekliği değişmiş olabilir.
    if (innerWidth !== W || !mob || mobil() !== mob || B !== $('#tuval').clientHeight) {
      const eski = mob;
      yerles();
      if (eski !== mob) {
        P = hedef(); yer = nerede(P); uc = sonH = P; hiz = 0; yon = 1;
      }
    }
    iste();
  });
  document.addEventListener('visibilitychange', () => iste()); if (sakinM.addEventListener) sakinM.addEventListener('change', () => iste()); else sakinM.addListener(() => iste());
  yerles(); P = hedef(); yer = nerede(P); uc = P; iste();
  document.fonts.ready.then(() => { yerles(); if (!mob) P = hedef(); window.__agrovia = { P: () => P, gl: () => gl }; iste(); });
}
