// Güneş huzmesi, ineğin nefesi ve sis: fotoğrafın üstüne düşük çözünürlükte çizilir
const F=`#version 300 es
precision highp float;uniform vec2 S;uniform vec4 R;uniform vec4 K;uniform float Z;out vec4 o;
// R: fotoğrafın ekrandaki yeri (sol, üst, en, boy; 0-1) · K: huzme, sis, sis rengi, en/boy
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float b(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+17.1;a*=.5;}return s;}
void main(){vec2 v=gl_FragCoord.xy/S;v.y=1.-v.y;vec2 q=(v-R.xy)/R.zw;vec3 c=vec3(0);float al=0.;
 if(K.x>.002){vec2 d=(q-vec2(.055,.47))*vec2(1.5,1.);float r=length(d),a=atan(d.y,d.x);
  float g=n(vec2(a*7.+Z*.05,Z*.07))*.6+n(vec2(a*19.-Z*.08,3.))*.4;g=smoothstep(.38,.86,g)*exp(-r*1.5)*smoothstep(.03,.2,r);
  float m=b(vec2(q.x*3.2-Z*.035,q.y*7.+Z*.01));m=smoothstep(.42,.85,m)*smoothstep(.40,.53,q.y)*smoothstep(.80,.58,q.y)*.42;
  float f=fract(Z*.24);vec2 k=q-vec2(.552+f*.085,.722-f*.012+sin(f*3.)*.004);k.x*=1.5;float w=.012+f*.055;
  float e=exp(-dot(k,k)/(w*w))*smoothstep(0.,.12,f)*pow(1.-f,1.6)*(.35+1.1*b(q*34.-vec2(Z*.5,0)))*.62;
  al=clamp(g*.62+m+e,0.,1.)*K.x;c=mix(vec3(1.,.83,.52),vec3(1.,.95,.85),clamp(m*1.5+e,0.,1.))*al;}
 if(K.y>.002){vec2 p=vec2(v.x*K.w,v.y)*1.7;float x=b(p+vec2(Z*.05+b(p*1.3+Z*.03)*1.2,-K.y*.9));
  float s=smoothstep(1.02-K.y*1.25,1.42-K.y*1.25,x+.12);vec3 t=mix(vec3(1.,.90,.72),vec3(.93,.945,.92),K.z);t*=.90+.16*x;s=max(s,smoothstep(.86,1.,K.y));c=mix(c,t,s);al=mix(al,1.,s);}
 o=vec4(min(c,vec3(al)),al);}`;
export function hava(cv){
  const g=cv.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false});if(!g)return null;
  const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,'#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0,1);}'],[g.FRAGMENT_SHADER,F]]){const h=g.createShader(t);g.shaderSource(h,s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS)){console.info(g.getShaderInfoLog(h));return null;}g.attachShader(p,h);}
  g.bindAttribLocation(p,0,'p');g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS))return null;g.useProgram(p);
  g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),g.STATIC_DRAW);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
  const u=k=>g.getUniformLocation(p,k),uS=u('S'),uR=u('R'),uK=u('K'),uZ=u('Z');let dolu=true;
  return (R,huz,sis,renk,z)=>{const e=Math.min(560,innerWidth*.5)|0,b=(e*innerHeight/innerWidth)|0;if(cv.width!==e||cv.height!==b){cv.width=e;cv.height=b;}
    if(huz<.003&&sis<.003){if(dolu){g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT);dolu=false;}return;}dolu=true;
    g.viewport(0,0,e,b);g.uniform2f(uS,e,b);g.uniform4fv(uR,R);g.uniform4f(uK,huz,sis,renk,e/b);g.uniform1f(uZ,z);g.drawArrays(g.TRIANGLES,0,3);};
}
