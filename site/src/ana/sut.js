import { efektOlcegi } from './olcek.js';
// Fotoğraftaki sütü akıtır. Dış kütüphane yok.
const ORT=`#version 300 es
precision highp float;out vec4 o;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
`;
// Akış: süt sütununun kenarları fotoğraftan ölçüldü; çizgiler yer çekimiyle hızlanarak iner
const AKIS=ORT+`uniform vec2 S;uniform vec4 R;uniform float Z;uniform sampler2D T;
float sol(float y){return (.5935*y-1.163)*y+1.0476;}
float sag(float y){return (-.0747*y-.3186)*y+.9435;}
void main(){vec2 v=gl_FragCoord.xy/S;v.y=1.-v.y;vec2 q=(v*S-R.xy)/R.zw;
 float y=q.y,L=sol(y),G=sag(y),w=G-L,b=smoothstep(.525,.60,y)*(1.-smoothstep(.800,.832,y));
 float s=sqrt(max(y-.36,.0))*3.1,t=(q.x-L)/w;vec2 p=q;
 if(b>0.){float e1=exp(-pow((q.x-L)/.013,2.)),e2=exp(-pow((q.x-G)/.017,2.));
  float k1=n(vec2(s*9.-Z*4.6,3.))-.5,k2=n(vec2(s*12.-Z*4.9,9.))-.5+.5*(n(vec2(s*30.-Z*9.,5.))-.5);
  p.x+=b*(e1*k1*.0085+e2*k2*.013);
  float i=smoothstep(0.,.12,t)*(1.-smoothstep(.84,1.,t));p.x+=b*i*(n(vec2(t*5.,s*6.-Z*3.4))-.5)*.006;}
 vec3 c=texture(T,p).rgb;
 if(b>0.){float i=smoothstep(.02,.2,t)*(1.-smoothstep(.78,.98,t));
  float a=n(vec2(t*7.+n(vec2(s*2.-Z*.8,1.))*1.2,s*4.5-Z*3.6)),d=n(vec2(t*15.,s*8.-Z*5.2));
  float a2=n(vec2(t*7.+n(vec2(s*2.-Z*.8,1.))*1.2+.35,s*4.5-Z*3.6));float r=(a-a2)*1.6+(d-.5)*.16;
  c*=1.+b*i*clamp(r,-.5,.3)*.34;float pr=smoothstep(.70,.90,n(vec2(t*9.+2.,s*5.-Z*3.6)))*smoothstep(.35,.55,t)*(1.-smoothstep(.62,.8,t));c+=vec3(1.,.97,.9)*pr*b*.15;}
 o=vec4(c,1);}`;
const kurP=(g,F)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,'#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}'],[g.FRAGMENT_SHADER,F]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS)){console.info(g.getShaderInfoLog(h));return null;}g.attachShader(p,h);}
  g.bindAttribLocation(p,0,'p');g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))return null;g.useProgram(p);g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);return k=>g.getUniformLocation(p,k);};
const boyut=(cv,o)=>{const w=innerWidth*o|0,h=cv.clientHeight*o|0;if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}};
export function akis(cv,img){const g=cv.getContext('webgl2',{alpha:false,antialias:false});if(!g)return null;const u=kurP(g,AKIS);if(!u)return null;const uS=u('S'),uR=u('R'),uZ=u('Z');let hz=false;
  const yukle=()=>{const m=innerWidth<=820&&g.getParameter(g.MAX_TEXTURE_SIZE)<4096;g.bindTexture(g.TEXTURE_2D,g.createTexture());g.texImage2D(g.TEXTURE_2D,0,g.RGB,g.RGB,g.UNSIGNED_BYTE,img);g.generateMipmap(g.TEXTURE_2D);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);hz=true;};
  img.decode().then(yukle).catch(()=>{});
  return (D,z,o)=>{if(!hz||g.isContextLost())return false;const k=efektOlcegi(innerWidth,cv.clientHeight,1.5)*o;boyut(cv,k);const s=cv.width/innerWidth;g.viewport(0,0,cv.width,cv.height);g.uniform2f(uS,cv.width,cv.height);g.uniform4f(uR,D[0]*s,D[1]*s,D[2]*s,D[3]*s);g.uniform1f(uZ,z);g.drawArrays(g.TRIANGLES,0,3);return true;};}
