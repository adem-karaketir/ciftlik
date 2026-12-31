import { efektOlcegi } from './olcek.js';
// Telefon çekimi: bütün sahneler tek bir tuvale, ekran kartında çizilir. Her karede tek geçiş; sayfa yerleşimi hiç hesaplanmaz.
const ORT = `#version 300 es
precision highp float;out vec4 o;uniform vec2 S;uniform float O,Z,tx,yt;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float ss(float a,float b,float x){return smoothstep(a,b,x);}
vec2 X;
vec3 bit(vec3 c){return c+(h(X*7.13+fract(Z))-.5)/160.;}
float ust(){return 1.-.45*(1.-ss(0.,110.,X.y));}
float toz(float g){if(g<=.01)return 0.;float r=0.;for(float k=0.;k<2.;k++){float b=78.+58.*k;vec2 p=(X+vec2(Z*(5.+4.*k),-Z*(7.+3.*k))+k*37.)/b,i=floor(p),f=fract(p)-.5;float a=h(i+k*9.);vec2 c=vec2(h(i+3.)-.5,h(i+7.)-.5)*.7;float R=(.7+1.9*a*a)*(1.+.4*k);r+=ss(R*2.,0.,length(f-c)*b)*step(.45,h(i+11.))*(.35+.45*sin(Z*(.6+a)+a*30.));}return max(r,0.)*g;}
`;
const YUZ = `uniform sampler2D tY;uniform vec4 F;
vec3 yuz(){vec2 q=(X-F.xy)/F.zw;vec3 c=texture(tY,q).rgb,z=vec3(.047,.078,.063);c*=ust();c=mix(c,z,ss(.80,.985,q.y));return mix(c,z,tx*ss(yt-.12,yt+.02,X.y/S.y)*.96);}
`;
const SUT = `uniform sampler2D tS;uniform vec4 M;
float sol(float y){return (.5935*y-1.163)*y+1.0476;}
float sag(float y){return (-.0747*y-.3186)*y+.9435;}
vec3 sut(){vec2 q=(X-M.xy)/M.zw,p=q;float y=q.y,b=ss(.525,.60,y)*(1.-ss(.800,.832,y)),t=0.,s=0.;
 if(b>0.){float L=sol(y),G=sag(y);t=(q.x-L)/(G-L);s=sqrt(max(y-.36,0.))*3.1;
  if(t>-.3&&t<1.3){float e1=exp(-pow((q.x-L)/.013,2.)),e2=exp(-pow((q.x-G)/.017,2.));p.x+=b*(e1*(n(vec2(s*9.-Z*4.6,3.))-.5)*.0085+e2*(n(vec2(s*12.-Z*4.9,9.))-.5)*.014);}else b=0.;}
 vec3 c=texture(tS,p).rgb;
 if(b>0.){float i=ss(.02,.2,t)*(1.-ss(.78,.98,t)),w=n(vec2(s*2.-Z*.8,1.))*1.2,a=n(vec2(t*7.+w,s*4.5-Z*3.6)),a2=n(vec2(t*7.+w+.35,s*4.5-Z*3.6));c*=1.+b*i*clamp((a-a2)*1.6,-.5,.3)*.34;}
 vec3 z=vec3(.043,.055,.055);c*=ust();c=mix(c,z,ss(.80,.99,q.y));return mix(c,z,tx*ss(yt-.13,yt+.02,X.y/S.y)*.96);}
`;
const BUZ = `uniform sampler2D tB;uniform vec4 C;uniform float par,bt,bf,yb;
vec3 buz(){vec2 q=(X-C.xy)/C.zw;vec3 c=texture(tB,q).rgb*par,z=vec3(.059,.051,.031);c*=ust();c=mix(c,z,ss(.70,.985,q.y)*bf);return mix(c,z,bt*ss(yb-.13,yb+.02,X.y/S.y)*.96);}
`;
// 1. şafak: ineğin gölgesi pencereye dönüşür
const G1 = ORT + YUZ + `uniform sampler2D tA,tM;uniform vec4 R,K;uniform float ic,huz;
void main(){X=vec2(gl_FragCoord.x,S.y*O-gl_FragCoord.y)/O;vec2 q=(X-R.xy)/R.zw;vec3 kr=vec3(.992,.961,.894);vec3 c=mix(kr,texture(tA,vec2(q.x/.8,q.y)).rgb,ss(.04,.5,q.y));
 vec2 g=X-(R.xy+vec2(.02,.43)*R.zw);float a=atan(g.y,g.x),l=length(g)/S.y;float r=n(vec2(a*9.+Z*.05,Z*.07))*.6+n(vec2(a*21.-Z*.06,3.))*.4;c+=vec3(1.,.80,.50)*ss(.42,.9,r)*exp(-l*1.7)*.42*huz;
 float m=texture(tM,(X-K.xy)/K.zw).a;float e=ss(.35,.65,m)*ic;
 if(e>.001){c=mix(c,yuz(),e);c+=vec3(1.,.74,.38)*m*(1.-m)*4.*ic*.55;}
 o=vec4(bit(c),1.);}`;
// 2. ahır duvarı: her tahta kendi ekseninde döner
const G2 = ORT + YUZ + SUT + `uniform sampler2D tT;uniform vec4 D;uniform float gn,sec,tz,Fo;uniform int N;uniform vec4 L[12],T[12];
void main(){X=vec2(gl_FragCoord.x,S.y*O-gl_FragCoord.y)/O;vec3 c=sec<.5?yuz():sut();
 if(gn>0.){float d=length((X/S-vec2(.6,.42))*vec2(.9,1.));vec3 g=mix(vec3(1.,.965,.87),vec3(1.,.86,.62),ss(0.,.38,d));g=mix(g,vec3(.93,.68,.36),ss(.3,.8,d));c=mix(c,g,gn);}
 float en=1e9,al=0.;vec3 w=vec3(0.);vec2 v=X-S*.5;
 for(int i=0;i<N;i++){vec4 t=T[i];if(t.w<=0.)continue;float cx=D.x+L[i].w*D.z;float pay=t.x-v.x*t.y/Fo;if(abs(pay)<.004)continue;float s=(X.x-cx)/pay,k=1.+s*t.y/Fo;if(k<=0.||k>en)continue;
  float y=(S.y*.5+v.y*k-D.y)/D.w;if(y<0.||y>1.)continue;float u=L[i].w+s/D.z;float l=mix(L[i].x,L[i].y,y),r=l+L[i].z;float kn=min(u-l,r-u)*D.z*abs(pay)*O;if(kn<-.5)continue;
  vec4 z=texture(tT,vec2((u-.30)/.53,y));float a=z.a*clamp(kn+.5,0.,1.)*t.w;if(a<.02)continue;vec3 b=z.rgb*t.z;if(al<=0.||a>.5){w=mix(w,b,al>0.?a:1.);al=max(al,a);if(a>.5)en=k;}}
 c=mix(c,w,al);
 if(gn>0.){float b=fract((X.x*.974+X.y*.225)/S.x*2.6+Z*.01);c+=vec3(1.,.74,.42)*ss(0.,.28,b)*(1.-ss(.28,.6,b))*.16*gn*ss(.1,.6,X.y/S.y);}
 c+=vec3(1.,.88,.66)*toz(tz);o=vec4(bit(c),1.);}`;
// 3. karanlık ahıra ışık çizgileri girer, buzağıları bulur
const G3 = ORT + SUT + BUZ + `uniform float sn,q,tz;
void main(){X=vec2(gl_FragCoord.x,S.y*O-gl_FragCoord.y)/O;vec3 c=vec3(.055,.046,.03);
 if(q>0.){float g=q*q*(3.-2.*q),T=S.x*.44,x=fract((X.x*.978+X.y*.208)/T-(q-1.)*1.5),en=.06+.44*g,yu=.09+.10*g,m=1.-ss(en,en+yu,abs(x-.5)),al=ss(0.,.14,q),k=ss(.55,1.,q);float is=max(m*al,k);vec3 b=buz();c=mix(c,b,max(is,.10*al));c+=vec3(1.,.66,.30)*m*(1.-k)*al*.07;}
 if(sn>0.)c=mix(c,sut(),sn);
 c+=vec3(1.,.88,.66)*toz(tz);o=vec4(bit(c),1.);}`;
// 4. yol açılır, tarlalar iki yana yayılır; sonra manzara telefonun ekranı çıkar
const G4 = ORT + BUZ + `uniform sampler2D tH;uniform vec4 H,E;uniform float q,g6,bo;
vec3 hv(){vec2 u=(X-H.xy)/H.zw;vec3 c=texture(tH,vec2((u.x-.28)/.72,u.y)).rgb,z=vec3(.039,.102,.078);c*=mix(1.,ust(),bo);c=mix(c,z,ba*ss(.68,.985,u.y));return mix(c,z,tx*ss(yt-.14,yt+.01,X.y/S.y)*.95);}
float kut(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){X=vec2(gl_FragCoord.x,S.y*O-gl_FragCoord.y)/O;vec3 c;
 if(q>=1.)c=hv();else{c=buz();vec2 d=X-(H.xy+vec2(.818,.205)*H.zw);float a=atan(d.y,d.x)-2.43;a=mod(a+3.14159265,6.2831853)-3.14159265;const float da=6.2831853/34.;float i=floor(a/da+.5),f=abs(i)/17.,g=clamp((q*1.5-f)/.5,0.,1.);g=g*g*(3.-2.*g);float l=abs(a-i*da),k=(g*da*.51-l)*length(d);
  c*=1.-.45*(1.-ss(0.,26.,-k))*step(.001,g)*step(k,0.);if(g>0.)c=mix(c,hv(),clamp(k*O+.5,0.,1.));}
 if(g6>=0.){vec2 m=E.xy+E.zw*.5;float s=E.z/bo_;float d=kut(X-m,E.zw*.5,30.*s),t=kut(X-m,E.zw*.5+8.*s,38.*s);float ek=clamp(.5-d*O,0.,1.),gv=clamp(.5-t*O,0.,1.);
  vec3 z=vec3(.957,.961,.937);float gl=exp(-max(kut(X-m-vec2(0.,30.*s),E.zw*.5-14.*s,40.*s),0.)/(26.*s));z*=1.-.30*gl;vec3 b=mix(vec3(.024,.031,.027),vec3(.36,.39,.37)+.18*sin((X.x+X.y)/S.x*5.),ss(-4.*s,-3.*s,t));c=mix(mix(z,b,gv),c,ek);}
 o=vec4(bit(c),1.);}`.replace('uniform float q,g6,bo;', 'uniform float q,g6,bo,bo_,ba;');
const VS = '#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}';
const CZ = [[0, 0], [.150, .1405], [.1995, .1875], [.2495, .242], [.3065, .2995], [.3655, .359], [.437, .431], [.516, .506], [.609, .606], [.691, .688], [.8025, .7965], [.920, .9115], [1, 1]];
const sinir = (v) => Math.min(1, Math.max(0, v)), ara = (p, a, b) => sinir((p - a) / (b - a)), yum = (t) => t * t * (3 - 2 * t), kar = (a, b, t) => a + (b - a) * t;

export function tek(cv, bitti, yalniz = 9) {
  const g = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: matchMedia('(prefers-reduced-motion:reduce)').matches }); if (!g) return null;
  const buf = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, buf); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const RES = { tA: 'm_safak', tY: 'm_yuz', tM: 'maske', tT: 'm_ahir', tS: 'm_dokum', tB: 'm_buzagi', tH: 'm_hava' }, YER = Object.keys(RES);
  const pr = (F) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, F]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); g.attachShader(p, h); } g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); return { p, l: {} }; };
  const PR = [G1, G2, G3, G4].map(pr); if (PR.some(({ p }) => !g.getProgramParameter(p, g.LINK_STATUS))) { console.info(PR.map(({ p }) => g.getProgramInfoLog(p) + g.getAttachedShaders(p).map(s => g.getShaderInfoLog(s))).join('\n')); return null; }
  const W1 = new Uint8Array([12, 20, 16, 255]);
  YER.forEach((k, i) => { g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, k === 'tM' || k === 'tT' ? new Uint8Array(4) : W1); });
  let cur = null; const kul = (n) => { cur = PR[n]; g.useProgram(cur.p); if (!cur.h) { cur.h = 1; YER.forEach((k, i) => { const l = g.getUniformLocation(cur.p, k); if (l) g.uniform1i(l, i); }); } };
  const u = (k, ...v) => { let l = cur.l[k]; if (l === undefined) l = cur.l[k] = g.getUniformLocation(cur.p, k); if (l) g['uniform' + v.length + 'f'](l, ...v); }, uv = (k, a) => { const l = cur.l[k] ??= g.getUniformLocation(cur.p, k + '[0]'); if (l) g.uniform4fv(l, a); };
  // fotoğraflar ayrı iş parçacığında çözülür, sırayla yüklenir; kaydırma takılmaz
  const var_ = new Set(); let hazir = 0, olu = false; cv.addEventListener('webglcontextlost', () => { olu = true; bitti(); });
  const yukle = async (k) => { const b = await (await fetch(`/ana/img/${RES[k]}.webp`)).blob(); let im; try { im = await createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { im = await createImageBitmap(b); }
    await new Promise(requestAnimationFrame); if (olu) return; g.activeTexture(g.TEXTURE0 + YER.indexOf(k)); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); var_.add(k); const w = k === 'tY' || k === 'tB' ? g.MIRRORED_REPEAT : g.CLAMP_TO_EDGE; g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, w); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, w); im.close?.(); hazir++; api.yeni?.(); };
  const ilk = yukle('tA'); ilk.then(async () => { await Promise.all([yukle('tY'), yukle('tM')]); if (yalniz > 2) for (const k of ['tT', 'tS', 'tB', 'tH']) await yukle(k); }).catch(() => { olu = true; bitti(); });
  let W = 0, B = 0, O = 1, kal = 2, D = {}, TR = null, LL = null, Y = [.6, .58, .42, .38]; const TT = new Float32Array(48);
  const boy = () => { O = efektOlcegi(W, B, kal); cv.width = Math.round(W * O); cv.height = Math.round(B * O); g.viewport(0, 0, cv.width, cv.height); };
  const alt = (r) => sinir((B - r[1] - r[3]) / (B * .06) + .5); // fotoğrafın altı ekranda görünüyorsa yumuşat
  const api = {
    get hazir() { return hazir; }, D,
    // yüklenmemiş fotoğrafın geçişi başlamaz; hazır olunca kaldığı yerden oynar
    sinirP() { const v = k => var_.has(k); return !v('tY') || !v('tM') ? .15 : !v('tT') || !v('tS') ? 2.3 : !v('tB') ? 4.6 : !v('tH') ? 6.2 : 9; },
    yerles(w, b, tr, ys) { Y = ys.map(v => v / b); const y = w !== W || b !== B; W = w; B = b; TR = tr;
      let q = Math.max(W / 1.5, B * .66); D.saf = [Math.min(0, W * .5 - q * 1.5 * .345), B - q, q * 1.5, q];
      q = Math.max(W * 1.22, B * .5); D.yuz = [W * .5 - q * .54, -q * 1.5 * .19, q, q * 1.5];
      q = Math.max(W * 1.02, Math.min(Math.max(W * 1.35, B * .72), Y[1] * B / .54)); D.sut = [Math.max(-.28 * q, W - q), Math.min(0, Y[1] * B - .84 * q), q, q];
      q = Math.max(W * 1.2, B * .5); D.buz = [W * .5 - q * .5, -q * 1.226 * .07, q, q * 1.226];
      q = Math.max(393, W * 1.02 / 1.7805, Math.min(Math.max(B * .58, W * 1.45 / 1.7805), (ys[3] - 126) / .27)); D.hava = [Math.max(W - q * 1.7805, W * .5 - q * 1.7805 * .645), Math.min(0, 110 - .275 * q), q * 1.7805, q]; // çiftlik işaretleri üst menüyle başlık arasında kalsın
      const e = Math.max(W, B * 1.503) * 1.03; D.tah = [W * .5 - e * .565, (B - e / 1.503) / 2, e, e / 1.503]; D.F = Math.max(1000, W * 2.2);
      LL = []; for (let i = 0; i < 12; i++) { const a = CZ[i], c = CZ[i + 1], l = Math.min(a[0], a[1]), r = Math.max(c[0], c[1]), o = (l + r) / 2, x = D.tah[0] + o * e, y0 = (r - l) * e; if (x + y0 < -40 || x - y0 > W + 40 || a[0] < .299 && a[0] < .24 || o > .85) continue; LL.push({ v: [a[0], a[1], Math.min(c[0] - a[0], c[1] - a[1]) + .0004, o], d: Math.atan((x - W / 2) / D.F), u: x / W }); }
      if (y) boy(); },
    yavas() { if (kal <= 1.25) return; kal = Math.max(1.25, kal * .8); boy(); },
    // fotoğraf dikdörtgenini (u,v) noktası çevresinde büyütür
    bas(p, z, x) { if (olu) return null; const olc = (k, s, a, b) => { const [l, t, w, h] = D[k]; return [l + a * w * (1 - s), t + b * h * (1 - s), w * s, h * s]; }; const ort = (n, t) => { kul(n); u('S', W, B); u('O', O); u('Z', z % 1000); u('tx', t); };
      let HR = null, FR = null; const fr = () => FR = olc('yuz', 1 + ara(p, 1.4, 2.8) * .05, .54, .55);
      if (p < 1.36) { const R = olc('saf', 1.035 + yum(ara(p, .2, 1.4)) * .12, .3, .8), a = ara(p, .66, 1.3), s = Math.exp(a * a * Math.log(15)), w0 = .4615 * R[2], h0 = .4579 * R[3], cx = R[0] + .325 * R[2], cy = R[1] + .775 * R[3], g0 = yum(a), X = kar(cx, W / 2, g0), Y = kar(cy, B * .5, g0);
        ort(0, ara(p, 1.1, 1.36)); u('yt', Y[0]); u('R', ...R); u('K', X - (cx - R[0] - .1 * R[2]) * s, Y - (cy - R[1] - .5421 * R[3]) * s, w0 * s, h0 * s); u('ic', yum(ara(p, .36, .66))); u('huz', 1 - ara(p, .7, 1.2)); fr();
        const w1 = w0 * .78, w = kar(w1, FR[2], yum(ara(p, .7, 1.36))), k = yum(ara(p, .74, 1.36)), fx = FR[0] + .54 * FR[2], fy = FR[1] + .57 * FR[3]; u('F', kar(cx, fx, k) - .54 * w, kar(cy, fy, k) - .57 * w * 1.5, w, w * 1.5); }
      else if (p < 4.6) { const q = ara(p, 2.34, 2.84), r = ara(p, 2.94, 3.5), se = p > 2.89; ort(1, se ? ara(p, 3.32, 3.6) : 1 - ara(p, 2.3, 2.5)); u('yt', Y[se ? 1 : 0]); fr(); u('F', ...FR); u('M', ...olc('sut', kar(1.36, 1, yum(ara(p, 2.9, 3.75))), .6, .7)); u('sec', se ? 1 : 0); u('gn', yum(Math.min(ara(p, 2.46, 2.78), 1 - ara(p, 2.98, 3.24)))); u('tz', Math.min(ara(p, 2.5, 2.8), 1 - ara(p, 3.2, 3.8))); u('D', ...D.tah); u('Fo', D.F);
        const cz = q > 0 && r < 1; g.uniform1i(cur.l.N ??= g.getUniformLocation(cur.p, 'N'), cz ? LL.length : 0); if (cz) { if (cur.w !== W || cur.b !== B) { cur.w = W; cur.b = B; uv('L', new Float32Array(LL.flatMap(l => l.v))); }
          LL.forEach((l, i) => { const k = yum(sinir(q * 1.6 - sinir(l.u) * .6)), m = yum(sinir(r * 1.6 - Math.min(1, Math.abs(l.u - .55) * 1.8) * .6)); let a, f; if (m > 0) { a = m * (Math.PI / 2 - l.d); f = sinir((1 - m) * 16); } else { a = -(1 - k) * (Math.PI / 2 + l.d); f = sinir(k * 16); } TT.set([Math.cos(a), Math.sin(a), 1 - Math.min(.62, Math.abs(a) * .45), f], i * 4); }); uv('T', TT); } }
      else if (p < 6.24) { ort(2, 1 - ara(p, 4.6, 4.75)); u('yt', Y[1]); u('M', ...olc('sut', 1, .6, .7)); u('sn', 1 - yum(ara(p, 4.62, 4.94))); u('q', ara(p, 4.8, 5.5)); u('tz', Math.min(ara(p, 4.7, 5), 1 - ara(p, 5.4, 5.9)) * .8); this.b(p, x); }
      else { const gc = ara(p, 7.68, 7.95), H0 = olc('hava', kar(Math.max(1.4, B * 1.03 / D.hava[3]), 1.03, yum(ara(p, 6.3, 7.1))), .645, .1), S1 = Math.max(W / TR.w, B / TR.h) * 1.05, g6 = yum(ara(p, 7.95, 8.55)), s = Math.exp(Math.log(S1) * (1 - g6)), e = (s - 1) / (S1 - 1), E = [0, 0, TR.w * s, TR.h * s]; E[0] = kar(TR.x, W / 2, e) - E[2] / 2; E[1] = kar(TR.y, B / 2, e) - E[3] / 2;
        const hh = E[3] * 1.002, H1 = [E[0] + E[2] / 2 - hh * 1.7805 * .645, E[1], hh * 1.7805, hh], y = yum(gc); HR = H0.map((v, i) => kar(v, H1[i], y)); ort(3, ara(p, 6.7, 7) * (1 - ara(p, 7.6, 7.85))); u('H', ...HR); u('E', ...E); u('bo_', TR.w); u('q', ara(p, 6.24, 6.95)); u('bo', 1 - y); u('ba', p > 7.94 ? 0 : alt(HR)); u('yt', Y[3]); u('g6', p > 7.95 ? g6 : -1); this.b(p, x); }
      g.drawArrays(g.TRIANGLES, 0, 3); return { HR, FR }; },
    b(p, gn) { const [l, t, w, h] = D.buz, s = kar(Math.max(1.12, (B - t) * 1.03 / h), 1, yum(ara(p, 4.95, 5.75))) + (1 - gn) * .05 + ara(p, 6.1, 6.7) * .1, v0 = .02, r = [l + .48 * w * (1 - s), t + v0 * h * (1 - s), w * s, h * s]; u('C', ...r); u('bf', alt(r)); u('yb', Y[2]); u('par', .62 + gn * .44); u('bt', ara(p, 5.3, 5.6) * (1 - ara(p, 6.2, 6.35))); },
  };
  return api;
}
