/**
 * Sürüm 5.9: üstü açık silindir süt kazanı. Kazan, süt ve akış fotoğraf kalitesinde görsellerdir (public/foto/tank); burada canlandırılır:
 * süt dökülür, seviye yükselir, yüzey durulur; sonra birkaç saniyede bir hafifçe çalkalanır. Ekranda görünmüyorken hiç çalışmaz (pil harcamaz).
 */
const KOSE = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
/**
 * Ölçüler özgün görselin pikselidir: görünen alan 8..1016 x 100..1440; kazanın içi x 172..852. Süt görselinde yüzey elipsi (512, 749),
 * yarıçapları 340 ve 67; dibin ön kavisi 1267 + 85.
 */
const BOYA = `precision highp float;
uniform sampler2D tank,sut,akisR;
uniform vec2 boy;uniform float zaman,seviye,akis,uc,son,calkanti,uyari;
vec4 ust(vec4 a,vec4 b){return a+b*(1.-a.a);}
vec4 doku(sampler2D t,vec2 u){return texture2D(t,clamp(u,.002,.998));}
void main(){
  vec2 f=vec2(gl_FragCoord.x,boy.y-gl_FragCoord.y)/boy;
  vec2 P=vec2(8.,100.)+f*vec2(1008.,1340.);
  float px=1340./boy.y,x=P.x-512.,k2=clamp(1.-x*x/(340.*340.),0.,1.),k=sqrt(k2);
  vec4 c=doku(tank,f);
  float yc=mix(1262.,446.,max(seviye,0.)),ry=67.+(yc-749.)*.03;
  // Cam, sütle ayırt edilsin diye çok hafif serin tonludur
  float camda=smoothstep(341.,341.-px,abs(x))*smoothstep(338.+66.*k,342.+66.*k,P.y)*smoothstep(1215.,1130.,P.y);
  c=ust(c,vec4(.36,.47,.52,1.)*.13*camda);
  if(seviye>=0.){
    // Çalkantı: yüzey bir yandan öbür yana yatar, üstünde küçük dalgalar gezer
    float sal=(x/340.*sin(zaman*4.2)*.75+sin(x*.016+zaman*6.)*.18+sin(x*.031-zaman*8.)*.1)*calkanti*22.*smoothstep(0.,.08,seviye);
    float y=P.y-yc-sal,on=ry*k,alt=1267.+85.*k-yc-sal;
    float ic=smoothstep(340.5,340.5-px*1.4,abs(x))*smoothstep(-on-px*.7,-on+px*.7,y)*smoothstep(alt+px*.7,alt-px*.7,y);
    if(ic>0.){
      vec2 q=vec2(x/340.,y/ry);float m=length(q),yuz=smoothstep(on+px,on-px,y);
      float h=sin(m*24.-zaman*13.)*exp(-m*1.7)*(akis+calkanti*.32);
      float ys=y<on?749.+(y+h*3.)*67./ry:mix(749.+67.*k+7.,1267.+85.*k-6.,clamp((y-on)/max(alt-on,1.),0.,1.));
      vec4 s=vec4(doku(sut,vec2((P.x-165.)/695.,(ys-675.)/685.)).rgb,1.);
      s.rgb*=mix(1.,.965,yuz);                                    // üst yüz gövdeden bir ton koyu: derinlik
      s.rgb*=1.+h*.11*yuz+cos(x*.014+zaman*4.2)*calkanti*.05*yuz;
      s.rgb*=mix(1.,.8+.2*pow(k,.55),1.-yuz);                      // silindir hacmi
      s.rgb*=1.-.1*smoothstep(.45,1.,(y-on)/max(alt-on,1.))*(1.-yuz);
      s.rgb*=vec3(1.035,1.035,1.03);s.rgb+=.09*smoothstep(px*1.6+3.,0.,abs(y-on))*k;
      c=ust(vec4(clamp(s.rgb,0.,1.),1.)*ic,c);
    }
  }
  // Yukarıdan dökülen süt: ön halkanın arkasından geçer, düştüğü yerde sıçrar
  if(akis>.002||uc<1.){
    float iy=yc+2.,ak=clamp((P.y-100.)/(iy-100.),0.,1.),halka=smoothstep(341.,345.,P.y)*smoothstep(410.,406.,P.y);
    if(P.y<iy+6.){
      vec2 u=vec2((x+sin(P.y*.012-zaman*9.)*3.*ak)/(2.9-.7*ak)*(1.+.15*sin(P.y*.03-zaman*22.)*ak)+48.,8.+ak*134.);
      vec4 a=doku(akisR,u/vec2(100.,184.));a*=step(abs(x),66.)*smoothstep(uc+.02,uc-.02,ak)*smoothstep(son-.03,son+.03,ak)*(1.-halka)*smoothstep(100.,135.,P.y);
      a.rgb*=vec3(.94,.935,.915)*(1.-.2*clamp(x*x/1100.,0.,1.));c=ust(clamp(a,0.,1.),c);
    }
    float g=1.7+.5*sin(zaman*17.)+.25*sin(zaman*29.);vec2 v=vec2(x/(1.9+.1*sin(zaman*13.))+48.,178.+(P.y-iy-4.)/g);
    if(v.y>143.&&v.y<183.&&v.x>1.&&v.x<99.){vec4 a=doku(akisR,v/vec2(100.,184.))*akis;a.rgb*=.95;c=ust(a,c);}
  }
  // Taşma uyarısı: çelik halkalar kızarır
  float cel=uyari*step(abs(x),365.)*max(smoothstep(338.+64.*k,346.+64.*k,P.y+62.)*smoothstep(412.,404.,P.y-66.*(k-1.)),smoothstep(1275.+82.*k,1283.+82.*k,P.y));
  c.rgb=mix(c.rgb,c.rgb*vec3(1.4,.32,.26),cel*.8*c.a);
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
  const ara = (a: number, b: number, x: number) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
  let sayac = 0, gorunur = true, hareket = false;
  /** Durgun hâl; canlandırma açıksa 5 saniye sonra kısa bir çalkantı başlar */
  const dur = () => { simdi = hedef; kare = 0; ciz(); sirala(); };
  const sirala = () => { window.clearTimeout(sayac); if (hareket && gorunur && !bitti && simdi > 0) sayac = window.setTimeout(() => { if (!kare && !document.hidden) { t0 = 0; kare = requestAnimationFrame(oyna); } }, 5000); };
  const oyna = (an: number) => {
    if (bitti) return;
    if (!t0) t0 = an;
    const z = (an - t0) / 1000;
    if (z >= 4) { dur(); return; }
    ciz(z, 0, 1, 1.1, 0.75 * ara(0, 0.9, z) * (1 - ara(1.2, 4, z)));
    kare = requestAnimationFrame(oyna);
  };
  const ILK = 0.35, DOL = 3, KUYRUK = 0.4, DURUL = 2.8;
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
    hareket = hareketli; window.clearTimeout(sayac);
    if (kare) cancelAnimationFrame(kare);
    kare = 0; t0 = 0; bas = simdi;
    if (!hareketli || !gorunur || hedef === bas) dur(); else kare = requestAnimationFrame(don);
  };
  const yenile = () => { if (hazir && !kare && !bitti && !document.hidden) dur(); };
  const goz = 'IntersectionObserver' in window ? new IntersectionObserver((L) => { 
    gorunur = L[L.length - 1].isIntersecting;
    if (!hazir) return;
    if (gorunur) { if (!kare) dur(); return; }
    window.clearTimeout(sayac);
    if (kare) { cancelAnimationFrame(kare); kare = 0; }
    simdi = hedef;
  }) : null;
  goz?.observe(tuval);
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
    kapat() { bitti = true; goz?.disconnect(); window.clearTimeout(sayac); if (kare) cancelAnimationFrame(kare); document.removeEventListener('visibilitychange', yenile); window.removeEventListener('resize', yenile); },
  };
}
