/**
 * Sürüm 5.9: süt soğutma tankı. Tank, süt ve akış fotoğraf kalitesinde görsellerdir (public/foto/tank); burada yalnız canlandırılır:
 * süt akar, seviye yükselir, yüzey dalgalanıp durulur. Yalnız seviye değişirken çalışır, sonra durur (pil harcamaz).
 */
const KOSE = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
/** Ölçüler özgün görselin pikselidir: görünen alan 20..1510 x 40..956, cam 200..1336 x 345..687; süt görselinde ön kenar 548 */
const BOYA = `precision highp float;
uniform sampler2D tank,sut,akisR;
uniform vec2 boy;uniform float zaman,seviye,akis,uc,son,calkanti,uyari;
const float IX=448.;
float yk(vec2 p){vec2 q=abs(p-vec2(768.,516.))-vec2(567.,170.)+44.;return length(max(q,0.))+min(max(q.x,q.y),0.)-44.;}
vec4 ust(vec4 a,vec4 b){return a+b*(1.-a.a);}
vec4 doku(sampler2D t,vec2 u){return texture2D(t,clamp(u,.002,.998));}
void main(){
  vec2 f=vec2(gl_FragCoord.x,boy.y-gl_FragCoord.y)/boy;
  vec2 P=vec2(20.,40.)+f*vec2(1490.,916.);
  vec4 c=doku(tank,f);float d=yk(P);float ic=smoothstep(1.2,-1.2,d);
  if(ic>0.&&seviye>=0.){
    float y0=mix(688.,352.,seviye);
    float bant=43.*clamp((y0-292.)/256.,.12,1.2);
    float kenar=1.-pow(abs(P.x-768.)/568.,6.);
    // Yüzey dalgası: öne vuran çalkantı; arka kenar daha az oynar
    float dal=(sin(P.x*.0105+zaman*3.4)*.55+sin(P.x*.023-zaman*4.6)*.3+sin(P.x*.047+zaman*6.7)*.15)*calkanti;
    float on=y0+dal*9.*min(1.,(690.-y0)/40.);
    float yv=(P.y-on)/bant;                       // -1 arka kenar, 0 ön kenar
    float ys=yv<0.?548.+yv*43.:548.+(P.y-on)*137./max(687.-on,1.);
    // Akışın düştüğü yerden yayılan halkalar (elips içinde)
    vec2 r=vec2(P.x-IX,(P.y-(on-bant*.62))*9.*40./(bant*9.));
    float m=length(r*vec2(1.,1.9));
    float halka=sin(m*.15-zaman*15.)*exp(-m*.0085)*akis;
    float yuz=smoothstep(.06,-.1,yv);
    ys+=halka*2.2*yuz;
    vec4 s=doku(sut,vec2((P.x-196.)/1144.,(min(ys,684.)-340.)/350.));
    float isik=halka*.075*yuz+cos(P.x*.0105+zaman*3.4)*calkanti*.045*yuz+cos(P.x*.03+zaman*3.+yv*4.)*calkanti*.03*yuz;
    s.rgb=clamp(s.rgb*(1.+isik),0.,s.a);
    s.rgb+=s.a*.05*smoothstep(2.5,0.,abs(P.y-on-1.));
    s.rgb*=mix(.72,1.,smoothstep(0.,-13.,d));
    // Dökülen süt: üstten iner, sıçrar, kesilince kuyruğu düşer
    if(akis>.002||uc<1.){
      float iy=on-bant*.62,tepe=346.,ak=clamp((P.y-tepe)/(iy-tepe),0.,1.);
      if(P.y<iy+4.&&iy>tepe+6.){
        float ince=mix(1.,1.+.18*sin(P.y*.045-zaman*22.),ak);
        vec2 u=vec2((P.x-IX+sin(P.y*.021-zaman*9.)*2.2*ak)*ince+48.,6.+ak*136.);
        vec4 a=doku(akisR,u/vec2(100.,184.));
        a*=step(abs(P.x-IX),26.)*smoothstep(uc+.02,uc-.02,ak)*smoothstep(son-.03,son+.03,ak);
        a.rgb*=1.+.05*sin(P.y*.09-zaman*30.);
        s=ust(clamp(a,0.,1.),s);
      }
      float k=.8+.28*sin(zaman*17.)+.16*sin(zaman*29.);
      vec2 v=vec2((P.x-IX)*(1.04+.06*sin(zaman*13.))+48.,178.+(P.y-iy-2.)/k);
      if(v.y>143.&&v.y<183.&&v.x>1.&&v.x<99.){vec4 a=doku(akisR,v/vec2(100.,184.))*akis;s=ust(a,s);}
    }
    // Camın üst ve yan yansıması sütün önünde kalır
    vec3 yans=max(c.rgb-.62,0.)*smoothstep(-3.,-8.,d)*smoothstep(-44.,-30.,d)*.7;
    vec4 o=ust(s,c);o.rgb=min(o.rgb+yans*s.a,vec3(o.a));c=mix(c,o,ic);
  }
  float cer=smoothstep(.5,3.,d)*smoothstep(22.,19.5,d)*uyari;
  c.rgb=mix(c.rgb,c.rgb*vec3(1.35,.3,.25),cer*.85);
  gl_FragColor=c;}`;

export interface TankSahne { git: (yuzde: number, hareketli: boolean, uyari: boolean) => void; kapat: () => void }

const gorsel = (ad: string) => new Promise<HTMLImageElement>((tamam, hata) => {
  const g = new Image();
  g.onload = () => tamam(g); g.onerror = () => hata(new Error('görsel gelmedi'));
  g.src = `/foto/tank/${ad}.webp`;
});

/** WebGL yoksa ya da görseller gelmezse `olmadi` çağrılır; bileşen düz çubuk gösterir */
export function tankSahnesi(tuval: HTMLCanvasElement, olmadi: () => void): TankSahne | null {
  const gl = tuval.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' });
  const prog = gl?.createProgram();
  if (!gl || !prog) return null;
  for (const [tur, kod] of [[gl.VERTEX_SHADER, KOSE], [gl.FRAGMENT_SHADER, BOYA]] as const) {
    const s = gl.createShader(tur);
    if (!s) return null;
    gl.shaderSource(s, kod); gl.compileShader(s); gl.attachShader(prog, s);
  }
  gl.bindAttribLocation(prog, 0, 'p');
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const yer = (ad: string) => gl.getUniformLocation(prog, ad);
  const Y = { boy: yer('boy'), zaman: yer('zaman'), seviye: yer('seviye'), akis: yer('akis'), uc: yer('uc'), son: yer('son'), calkanti: yer('calkanti'), uyari: yer('uyari') };

  let simdi = 0, bas = 0, hedef = 0, uyari = false, t0 = 0, kare = 0, bitti = false, hazir = false, bekleyen = false;
  const cam = Math.min(window.devicePixelRatio || 1, 2.5);
  /** akis: halka ve sıçrama gücü; uc/son: dökülen sütün ucu ve kuyruğu (0 üst, 1 yüzey) */
  const ciz = (zaman = 0, akis = 0, uc = 1, son = 1.1, calkanti = 0) => {
    const w = Math.max(1, Math.round(tuval.clientWidth * cam)), h = Math.max(1, Math.round(tuval.clientHeight * cam));
    if (tuval.width !== w || tuval.height !== h) { tuval.width = w; tuval.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform2f(Y.boy, w, h); gl.uniform1f(Y.zaman, zaman); gl.uniform1f(Y.seviye, simdi > 0 ? simdi / 100 : -1);
    gl.uniform1f(Y.akis, akis); gl.uniform1f(Y.uc, uc); gl.uniform1f(Y.son, son); gl.uniform1f(Y.calkanti, calkanti); gl.uniform1f(Y.uyari, uyari ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const dur = () => { simdi = hedef; kare = 0; ciz(); };
  const ILK = 0.35, DOL = 3, KUYRUK = 0.4, DURUL = 2.8;
  const ara = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  const don = (an: number) => {
    if (bitti) return;
    if (!t0) t0 = an;
    const z = (an - t0) / 1000, dolar = hedef > bas, bas2 = dolar ? ILK : 0, bit = bas2 + DOL;
    if (z >= bit + DURUL) { dur(); return; }
    simdi = bas + (hedef - bas) * ara(bas2, bit, z);
    const sonra = Math.max(0, z - bit);
    const calkanti = ara(bas2, bas2 + 0.8, z) * Math.exp(-sonra * 1.3) * (1 - ara(DURUL * 0.6, DURUL, sonra));
    if (dolar) ciz(z, ara(ILK - 0.05, ILK + 0.2, z) * (1 - ara(bit - 0.1, bit + 0.5, z)), Math.min(1.1, (z / ILK) ** 2 * 1.1), 1.15 * Math.max(0, (z - bit + KUYRUK) / KUYRUK) ** 2 - 0.05, calkanti);
    else ciz(z, 0, 1, 1.1, calkanti * 0.7);
    kare = requestAnimationFrame(don);
  };
  const basla = (hareketli: boolean) => {
    if (kare) cancelAnimationFrame(kare);
    kare = 0; t0 = 0; bas = simdi;
    if (!hareketli || hedef === bas) dur(); else kare = requestAnimationFrame(don);
  };
  const yenile = () => { if (hazir && !kare && !bitti && !document.hidden) ciz(); };
  document.addEventListener('visibilitychange', yenile);
  window.addEventListener('resize', yenile);
  Promise.all(['tank', 'sut', 'akis'].map(gorsel)).then((g) => {
    if (bitti) return;
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    g.forEach((x, i) => {
      gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, x);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.uniform1i(yer(['tank', 'sut', 'akisR'][i]), i);
    });
    hazir = true; tuval.dataset.hazir = '1';
    basla(bekleyen);
  }).catch(() => { if (!bitti) olmadi(); });
  return {
    git(y, hareketli, u) { uyari = u; hedef = Math.max(0, Math.min(100, y)); bekleyen = hareketli; if (hazir) basla(hareketli); },
    kapat() { bitti = true; if (kare) cancelAnimationFrame(kare); document.removeEventListener('visibilitychange', yenile); window.removeEventListener('resize', yenile); },
  };
}
