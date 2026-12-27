// Inti grafis: uniform bersama, GLSL bersama, langit, awan, pascaproses
import * as T from 'three';
import {view,rng,fbm,clamp,smooth,lerp} from './util.js';
import {SIZE,N,FN,FSIZE} from './world.js';
export const U={uFx:{value:new T.Vector4(1,1,1,1)},tH:{value:null},tFH:{value:null},tN:{value:null},tMask:{value:null},tTrail:{value:null},tPtk:{value:null},tPlz:{value:null},uPlz:{value:new T.Vector4(0,0,0,0)},uPlzR:{value:new T.Vector2(1,0)},tSun:{value:null},tNoise:{value:null},t3D:{value:null},
 uSun:{value:new T.Vector3(0,1,0)},uSunCol:{value:new T.Color()},uTime:{value:0},uWind:{value:new T.Vector3(1,.35,.5)},uCam:{value:new T.Vector3()},uCloudSh:{value:.55},uWet:{value:0},uPlayer:{value:new T.Vector3()},
 tSky:{value:null},tAmb:{value:null},uGrass:{value:new T.Color()},uDry:{value:.4},uDark:{value:0},uNight:{value:0},
 /* cuaca & benturan */uRain:{value:0},uPud:{value:0},uDrift:{value:new T.Vector2()},uRoof:{value:new T.Vector4()},uRoofS:{value:new T.Vector2()},uHit:{value:new T.Vector4(0,0,-99,0)},uStepW:{value:[0,1,2,3].map(()=>new T.Vector3(0,0,-99))},uTen:{value:[0,1,2,3].map(()=>new T.Vector3(0,0,-1))},uJit:{value:0}};
export const COMMON=/*glsl*/`
uniform sampler2D tH,tFH,tN,tMask,tTrail,tSun,tNoise;uniform vec3 uSun,uWind,uCam,uPlayer,uSunCol,uGrass;uniform vec4 uFx;uniform float uTime,uCloudSh,uWet,uDry,uDark,uNight,uRain,uPud;uniform vec2 uDrift,uRoofS;uniform vec4 uRoof,uHit;uniform vec3 uStepW[4];uniform vec3 uTen[4];
const float WS=${SIZE.toFixed(1)},WN=${N.toFixed(1)},FS=${FSIZE.toFixed(1)};
vec2 nuv(vec2 p){return p/WS+.5;}
float cub(sampler2D t,vec2 uv,float n){vec2 c=uv*n-.5,f=fract(c);c-=f;vec2 f2=f*f,f3=f2*f;
 vec2 w0=(1.-3.*f+3.*f2-f3)/6.,w1=(4.-6.*f2+3.*f3)/6.,w3=f3/6.,w2=1.-w0-w1-w3,s0=w0+w1,s1=w2+w3,a=c-.5+w1/s0+0.,b=c+1.5+w3/s1;a=(a+0.)/n;b=b/n;
 return mix(mix(textureLod(t,b,0.).r,textureLod(t,vec2(a.x,b.y),0.).r,s0.x),mix(textureLod(t,vec2(b.x,a.y),0.).r,textureLod(t,a,0.).r,s0.x),s0.y);}
float nearW(vec2 p){vec2 a=abs(p);return smoothstep(1520.,1400.,max(a.x,a.y));}
float ht(vec2 p){float w=nearW(p),r=0.;if(w<1.)r=cub(tFH,p/FS+.5,${FN.toFixed(1)})*(1.-w);if(w>0.)r+=cub(tH,nuv(p),WN)*w;return r;}
float trD(vec2 p){return (1.-textureLod(tTrail,nuv(p),0.).r)*6.;}
// kedalaman genangan (>0 = berair) dan area di bawah atap terdekat
float pud(vec2 p){if(uPud<.01)return -1.;float g=textureLod(tTrail,nuv(p),0.).g;if(g<.02)return -1.;return (g-.5)*2.4-(1.-uPud)*1.1+(textureLod(tNoise,p*.23,0.).r-.5)*.55+(textureLod(tNoise,p*.9,0.).g-.5)*.16;}
bool roofIn(vec2 p,float e){if(uRoofS.x<.1)return false;vec2 d=p-uRoof.xz;float c=cos(uRoof.w),s=sin(uRoof.w);return abs(d.x*c-d.y*s)<uRoofS.x+e&&abs(d.x*s+d.y*c)<uRoofS.y+e;}
float cloudShadow(vec2 p){float n=textureLod(tNoise,p*.00042+uTime*.0011*uWind.xy,0.).r;return 1.-uCloudSh*smoothstep(.5,.72,n);}
float terSun(vec3 p){float w=nearW(p.xz);return mix(1.,textureLod(tSun,nuv(p.xz),0.).r,w);}
float worldSun(vec3 p){return terSun(p)*cloudShadow(p.xz-uSun.xz/max(uSun.y,.15)*900.);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
`;
// bayangan matahari lembut: penumbra melebar mengikuti jarak penghalang (dalam meter, sama di kedua kaskade)
{const c=T.ShaderChunk;let s=c.shadowmap_pars_fragment;const i=s.indexOf('float cascadeShadow = getShadow('),j=s.indexOf(');\n',s.indexOf('* shadowWorldPosition',i)-1)+2;if(i<0)console.warn('chunk shadow');
 s=s.slice(0,i)+'float cascadeShadow = mix(1.,sunSoft(shadowMap,sunShadowMatrix[cascadeOffset+i],vSunShadowWorldPosition.xyz,gn_,i==0?SUN_N:SUN_N/2),sunLightShadow.shadowIntensity);'+s.slice(j);
 s=s.replace('float viewDepth = vSunShadowWorldPosition.w;','float viewDepth = vSunShadowWorldPosition.w;vec3 gn_=normalize(cross(dFdx(vSunShadowWorldPosition.xyz),dFdy(vSunShadowWorldPosition.xyz))+vec3(0.,1e-9,0.));');
 s=s.replace('float getSunShadow(',/*glsl*/`
#ifdef DAUN
#define SUN_N SUN_LEAF
#else
#define SUN_N SUN_TAPS
#endif
uniform float uJit;
float sunSoft(sampler2DShadow m,mat4 M,vec3 P,vec3 N,int taps){vec3 X=vec3(M[0].x,M[1].x,M[2].x),Y=vec3(M[0].y,M[1].y,M[2].y),Z=vec3(M[0].z,M[1].z,M[2].z);float ux=length(X),uy=length(Y),uz=length(Z);
   vec3 n=vec3(dot(N,X)/ux,dot(N,Y)/uy,dot(N,Z)/uz);float tx=1./(ux*float(textureSize(m,0).x));if(n.z>0.){N=-N;n=-n;}vec2 g=-n.xy/min(n.z,-.12);g*=min(1.,2.2/max(length(g),1e-3));
   vec3 c=(M*vec4(P+N*(tx*.9+.008),1.)).xyz;if(c.x<=0.||c.x>=1.||c.y<=0.||c.y>=1.||c.z>=1.)return 1.;float b=(.010+tx*.8)*uz,ph=interleavedGradientNoise(gl_FragCoord.xy)*PI2+uJit,fr=0.;vec2 U_=vec2(ux,uy);
   /* daun dan rumput: penumbra tetap, tanpa mencari penghalang */
   #ifdef DAUN
   fr=2.6;
   #else
   if(tx>.07)fr=2.4;else for(int k=0;k<4;k++){vec2 o=vogelDiskSample(k,4,ph)*.45;fr+=texture(m,vec3(c.xy+o*U_,c.z+dot(o,g)*uz-b-1.6*uz));}
   #endif
   float r=mix(max(.040,tx*1.35),.30,1.-fr*.25),s=0.;for(int k=0;k<taps;k++){vec2 o=vogelDiskSample((k*7)%taps,taps,ph)*r;s+=texture(m,vec3(c.xy+o*U_,c.z+dot(o,g)*uz-b));/* terang atau teduh penuh: cukup enam sampel */if(k==5&&(s<.01||s>5.99))return s/6.;}return s/float(taps);}
  float getSunShadow(`);c.shadowmap_pars_fragment=s}
{const c=T.ShaderChunk;let s=c.lights_fragment_begin;const a='getSunLightInfo( sunLight, directLight );';if(!s.includes(a))console.warn('chunk sun');
 s=s.replace(a,a+'\n#ifdef WORLD_LIT\ndirectLight.color*=worldSun(vWPos);\n#endif\n');
 const i=s.indexOf('getSunShadow('),j=s.indexOf('RE_Direct( directLight',i);s=s.slice(0,j)+'\n#ifdef WORLD_LIT\ngSunCol=directLight.color;\n#endif\n'+s.slice(j);c.lights_fragment_begin=s;
 c.lights_fragment_maps+='\n#ifdef WORLD_LIT\n{float ao=worldAmb(vWPos);/* cahaya pantul dari tanah mengisi sisi bawah dan belakang benda */irradiance+=uSunCol*max(uSun.y,0.)*vec3(.17,.145,.105)*(.5-.5*dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz));irradiance*=ao;radiance*=ao;}\n#endif\n'}
const NODOUBLE=T.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;','');
export function patch(mat,o={}){mat.defines={...(mat.defines||{}),WORLD_LIT:''};if(o.daun)mat.defines.DAUN='';
 mat.onBeforeCompile=s=>{Object.assign(s.uniforms,U,o.uniforms||{});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWPos;\n'+COMMON+(o.vpars||''))
   .replace('#include <beginnormal_vertex>',(o.vpre||'')+'\n#include <beginnormal_vertex>\n'+(o.vnormal||''))
   .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(o.vert||''))
   .replace('#include <project_vertex>',`#include <project_vertex>\n{vec4 w_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw_=instanceMatrix*w_;\n#endif\nvWPos=(modelMatrix*w_).xyz;}`);
  let f=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWPos;vec3 gSunCol=vec3(0.);\n'+COMMON+(o.fpars||'')+
   `\nfloat worldAmb(vec3 p){${o.noAmb?'return 1.;':'float w=nearW(p.xz);vec4 m=textureLod(tMask,nuv(p.xz),0.);return mix(1.,mix(1.,.34,m.g)*mix(textureLod(tN,nuv(p.xz),0.).a,1.,.25),w);'}}\n`);
  if(o.soft)f=f.replace('#include <normal_fragment_begin>',NODOUBLE);
  // permukaan basah: lebih gelap dan mengilap, terutama yang menghadap ke atas
  if(!o.frag?.roughnessmap_fragment&&!o.dry)f=f.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n{float w_=uWet;if(roofIn(vWPos.xz,-.2)&&vWPos.y<uRoof.y+.1)w_*=.12;diffuseColor.rgb*=1.-.30*w_;roughnessFactor=mix(roughnessFactor,min(roughnessFactor,.30),w_*.8);}`);
  for(const k in (o.frag||{}))f=f.replace(`#include <${k}>`,o.frag[k]);
  // peta kekasaran prosedural: dari terang-gelap tekstur dan noise
  if(!o.dry&&!o.frag?.roughnessmap_fragment)f=f.replace('#include <lights_physical_fragment>','{float l_=dot(diffuseColor.rgb,vec3(.3,.6,.1));roughnessFactor=clamp(roughnessFactor*mix(1.,mix(1.12,.80,smoothstep(.02,.45,l_))*(.90+.2*textureLod(tNoise,vWPos.xz*.9+vWPos.y*.7,0.).g),uFx.w),.05,1.);}\n#include <lights_physical_fragment>');
  // cahaya tepi Fresnel, dan cahaya yang menembus kulit
  if(o.rim)f=f.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {float f_=pow(1.-saturate(dot(normal,geometryViewDir)),3.5),b_=saturate(dot(geometryViewDir,-sunLights[0].direction)*.5+.5);reflectedLight.directDiffuse+=(gSunCol*(.10+.42*b_)*.32+irradiance*.10)*f_*uFx.y*(${o.rim.toFixed(2)})*(diffuseColor.rgb*.7+.12);
   ${o.sss?'float n_=dot(normal,sunLights[0].direction),w_=saturate((n_+.45)/1.45)-saturate(n_);reflectedLight.directDiffuse+=diffuseColor.rgb*sunLights[0].color*vec3(.20,.085,.05)*w_*'+o.sss.toFixed(2)+'*uFx.y;':''}}`);
  if(o.trans)f=f.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   {float b=saturate(dot(geometryViewDir,-sunLights[0].direction));reflectedLight.directDiffuse+=diffuseColor.rgb*gSunCol*(${o.trans.toFixed(2)})*(.22+1.5*b*b*b)*vec3(1.0,1.05,.62);}`);
  s.fragmentShader=f;if(o.debug)console.log(f)};
 mat.customProgramCacheKey=()=>o.key||'w';return mat}
// tonjolan halus dari fungsi tinggi (meter): dh = selisih tinggi ke piksel sebelah
export const BUMP=`vec3 bmp_(vec3 n,vec2 dh){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),a=cross(sy,n),b=cross(n,sx);float d=dot(sx,a);return normalize(abs(d)*n-sign(d)*(dh.x*a+dh.y*b));}
 float rdg_(float x){return 1.-abs(2.*x-1.);}
 /* lipatan pakaian (p = posisi pada badan, meter) */
 float lipat_(vec3 p){vec2 q=vec2(p.x+p.z*.9,p.y);vec2 w=texture2D(tNoise,q*1.4).rg-.5;float a=rdg_(texture2D(tNoise,vec2(q.x*1.1+q.y*.6,q.y*2.7-q.x*.8)+w*.30).r),b=rdg_(texture2D(tNoise,vec2(q.x*2.6-q.y*1.1,q.y*3.6)+w*.5+.37).g);return a*a*a*.0075+b*b*b*.0040;}
 /* kain tegang yang kusut (tenda, terpal) */
 float kusut_(vec2 q){vec2 w=texture2D(tNoise,q*.35).rg-.5;float a=rdg_(texture2D(tNoise,q*vec2(.55,.22)+w*.35).r),b=rdg_(texture2D(tNoise,q*vec2(.7,1.3)-w*.4+.3).g);return a*a*a*a*.012+b*b*b*.005;}
 float rips_(vec2 q){vec2 g=abs(fract(q*42.)-.5),f=fwidth(q*42.);float k=smoothstep(.9,.25,max(f.x,f.y));return 1.-.16*k*max(smoothstep(.40,.47,g.x),smoothstep(.40,.47,g.y));}
`;
export function depthMat(map,o,at=.4){const d=new T.MeshDepthMaterial({map,alphaTest:map?at:0,side:T.DoubleSide});d.onBeforeCompile=s=>{Object.assign(s.uniforms,U,o.uniforms||{});s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+COMMON+(o.vpars||'')).replace('#include <begin_vertex>',(o.vpre||'')+'\n#include <begin_vertex>\n'+(o.vert||''))};d.customProgramCacheKey=()=>(o.key||'')+'d';return d}

// ---------- tekstur noise ----------
export async function makeNoise(){
 const S=256,d=new Uint8Array(S*S*4),r=rng(5);
 const lat=(n)=>{const a=new Float32Array(n*n);for(let i=0;i<a.length;i++)a[i]=r();return(x,y)=>{x*=n;y*=n;const X=Math.floor(x),Y=Math.floor(y);let u=x-X,v=y-Y;u=u*u*(3-2*u);v=v*v*(3-2*v);const g=(i,j)=>a[((j%n+n)%n)*n+((i%n+n)%n)];return lerp(lerp(g(X,Y),g(X+1,Y),u),lerp(g(X,Y+1),g(X+1,Y+1),u),v)}};
 for(let c=0;c<4;c++){const o=[4,8,16,32,64].map(k=>lat(k*(c>1?2:1)));for(let j=0;j<S;j++)for(let i=0;i<S;i++){let s=0,a=1,n=0;for(const f of o){s+=a*f(i/S,j/S);n+=a;a*=.52}d[(j*S+i)*4+c]=clamp((s/n-.5)*1.7+.5)*255}}
 const t=new T.DataTexture(d,S,S);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;U.tNoise.value=t;
 // 3D perlin-worley yang bisa diulang
 const V=64,v=new Uint8Array(V*V*V*2);const wor=n=>{const p=new Float32Array(n*n*n*3);for(let i=0;i<p.length;i++)p[i]=r();return(x,y,z)=>{x*=n;y*=n;z*=n;const X=x|0,Y=y|0,Z=z|0;let b=9;for(let k=-1;k<2;k++)for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const q=(((Z+k+n)%n)*n*n+((Y+j+n)%n)*n+(X+i+n)%n)*3,dx=X+i+p[q]-x,dy=Y+j+p[q+1]-y,dz=Z+k+p[q+2]-z,e=dx*dx+dy*dy+dz*dz;if(e<b)b=e}return 1-Math.min(1,Math.sqrt(b))}};
 const vn=n=>{const a=new Float32Array(n*n*n);for(let i=0;i<a.length;i++)a[i]=r();return(x,y,z)=>{x*=n;y*=n;z*=n;const X=x|0,Y=y|0,Z=z|0;let u=x-X,w=y-Y,q=z-Z;u=u*u*(3-2*u);w=w*w*(3-2*w);q=q*q*(3-2*q);const g=(i,j,k)=>a[(k%n)*n*n+(j%n)*n+i%n];return lerp(lerp(lerp(g(X,Y,Z),g(X+1,Y,Z),u),lerp(g(X,Y+1,Z),g(X+1,Y+1,Z),u),w),lerp(lerp(g(X,Y,Z+1),g(X+1,Y,Z+1),u),lerp(g(X,Y+1,Z+1),g(X+1,Y+1,Z+1),u),w),q)}};
 const w1=wor(4),w2=wor(8),w3=wor(16),p1=vn(4),p2=vn(8),p3=vn(16);let q=0;
 for(let k=0;k<V;k++){for(let j=0;j<V;j++)for(let i=0;i<V;i++){const x=i/V,y=j/V,z=k/V,W=w1(x,y,z)*.6+w2(x,y,z)*.3+w3(x,y,z)*.1,P=p1(x,y,z)*.55+p2(x,y,z)*.3+p3(x,y,z)*.15;v[q++]=clamp(P*.55+W*.75-.12)*255;v[q++]=clamp(w2(x,y,z)*.55+w3(x,y,z)*.45)*255}if(k%8==0)await new Promise(r=>setTimeout(r))}
 const t3=new T.Data3DTexture(v,V,V,V);t3.format=T.RGFormat;t3.wrapS=t3.wrapT=t3.wrapR=T.RepeatWrapping;t3.magFilter=t3.minFilter=T.LinearFilter;t3.unpackAlignment=1;t3.needsUpdate=true;U.t3D.value=t3}

const QUAD=new T.PlaneGeometry(2,2),FV='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
const qs=new T.Scene(),qc=new T.OrthographicCamera(-1,1,1,-1,0,1),qm=new T.Mesh(QUAD);qm.frustumCulled=false;qs.add(qm);
// benda khusus bayangan hanya dinyalakan selama peta bayangan dibuat, jadi tidak membebani gambar utama
export const BAYANG=new Set;
export function pasangBayang(r){const m=r.shadowMap,f=m.render;m.render=function(l,s,c){for(const o of BAYANG)o.visible=o.pakai!==false;try{return f.call(m,l,s,c)}finally{for(const o of BAYANG)o.visible=false}}}
export function pass(r,m,rt){qm.material=m;r.setRenderTarget(rt);r.render(qs,qc)}
export const FS=(frag,u={},x={})=>new T.ShaderMaterial({vertexShader:FV,fragmentShader:'precision highp sampler3D;precision highp sampler2DShadow;varying vec2 vUv;\n'+frag,uniforms:u,depthTest:false,depthWrite:false,blending:T.NoBlending,...x});
const FXD={value:null};
// partikel digambar setelah penghalus; kedalaman dunia dibaca dari tekstur
export function partikel(gfx,o){const m=o.material;if(!m.userData.fx){m.userData.fx=1;m.uniforms.tDz=FXD;m.depthTest=false;m.fragmentShader='uniform highp sampler2D tDz;\n'+m.fragmentShader.replace(/void main\(\)\s*\{/,'void main(){if(gl_FragCoord.z>texelFetch(tDz,ivec2(gl_FragCoord.xy),0).r)discard;')}gfx.fxs.add(o)}
const RT=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,...o});

// ---------- atmosfer ----------
const ATM=/*glsl*/`
const float RE=6371e3,RA=6451e3;const vec3 BR=vec3(5.8,13.5,33.1)*1e-6,BO=vec3(.65,1.88,.085)*1e-6;const float BM=5e-6;
float sph(vec3 o,vec3 d,float r){float b=dot(o,d),c=dot(o,o)-r*r,h=b*b-c;return h<0.?-1.:-b+sqrt(h);}
vec3 dens(float h){return vec3(exp(-h/8000.),exp(-h/1300.),max(0.,1.-abs(h-25000.)/15000.));}
vec3 atmo(vec3 d,vec3 s,float alt){vec3 o=vec3(0.,RE+alt,0.);d.y=max(d.y,.0005);float L=sph(o,d,RA);vec3 od=vec3(0.),R=vec3(0.),M=vec3(0.);float mu=dot(d,s),pt=0.;
 for(int i=0;i<18;i++){float f=(float(i)+1.)/18.,t1=L*f*f,st=t1-pt;vec3 p=o+d*(pt+st*.5);pt=t1;float h=length(p)-RE;vec3 de=dens(h)*st;od+=de;
  float b=dot(p,s),cc=dot(p,p)-RE*RE;float shade=1.;if(b<0.){float q=length(p-s*b);shade=smoothstep(RE-9000.,RE+3000.,q);}
  float l=sph(p,s,RA)/6.;vec3 ol=vec3(0.);for(int j=0;j<6;j++)ol+=dens(max(0.,length(p+s*l*(float(j)+.5))-RE))*l;
  vec3 tau=BR*(od.x+ol.x)+BM*1.1*(od.y+ol.y)+BO*(od.z+ol.z);vec3 a=exp(-tau)*shade;R+=a*de.x;M+=a*de.y;}
 float g=.78,pr=.0597*(1.+mu*mu),pm=.1194*((1.-g*g)*(1.+mu*mu))/((2.+g*g)*pow(1.+g*g-2.*g*mu,1.5));
 return 21.*(R*BR*pr+M*BM*pm)+21.*R*BR*.012;}
`;
export function sunTransmittance(y){const s=Math.max(-.12,y),z=Math.acos(clamp(s,-1,1))*180/Math.PI,am=1/(Math.max(s,0)+.15*Math.pow(Math.max(93.885-z,1.2),-1.253));const f=smooth(-.045,.05,y);
 return[Math.exp(-(.0464+.0072+.013)*am*.9)*f,Math.exp(-(.108+.0072+.0376)*am*.9)*f,Math.exp(-(.2648+.0072+.0017)*am*.9)*f]}
const SKYUV=`vec2 skyUV(vec3 d){return vec2(atan(d.z,d.x)/6.2831853+.5,sqrt(clamp(asin(clamp(d.y,-1.,1.))/1.5707963,0.,1.)));}`;
export const Q={level:'high'};
export class Gfx{
 constructor(canvas,quality){this.q=quality;const shLv=quality.mobile&&quality.level=='high'?'medium':quality.level;T.ShaderChunk.shadowmap_pars_fragment=T.ShaderChunk.shadowmap_pars_fragment.replaceAll('SUN_TAPS',{low:'6',medium:'8',high:'12',ultra:'20'}[shLv]||'12').replaceAll('SUN_LEAF',{low:'3',medium:'4',high:'4',ultra:'10'}[shLv]||'4');const r=this.r=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',stencil:false,preserveDrawingBuffer:false});pasangBayang(r);
  r.outputColorSpace=T.LinearSRGBColorSpace;r.toneMapping=T.NoToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.autoClear=true;r.info.autoReset=false;
  this.scene=new T.Scene();this.scene.environmentIntensity=.92;this.cam=new T.PerspectiveCamera(58,1,.2,30000);this.fxs=new T.Scene();this.exposure=1;this.sea=1;this.fog=1;this.scale=1;
  const ssz=quality.sunBake||(quality.level=='low'?512:1024);this.sunShadowRT=new T.WebGLRenderTarget(ssz,ssz,{depthBuffer:false,type:T.HalfFloatType});this.sunNew=new T.WebGLRenderTarget(ssz,ssz,{depthBuffer:false});this.mFade=FS('uniform sampler2D tC;uniform float k;void main(){gl_FragColor=vec4(textureLod(tC,vUv,0.).rgb,k);}',{tC:{value:this.sunNew.texture},k:{value:1}},{blending:T.NormalBlending,transparent:true});U.tSun.value=this.sunShadowRT.texture;
  const sw=quality.sky;this.skyA=RT(sw,sw/3|0,{wrapS:T.RepeatWrapping});this.skyB=RT(sw,sw/3|0,{wrapS:T.RepeatWrapping});this.amb=RT(64,24,{wrapS:T.RepeatWrapping});
  U.tSky.value=this.skyA.texture;U.tAmb.value=this.amb.texture;this.skyMix={value:1};this.tile=0;
  this.mSky=FS(ATM+SKYUV+/*glsl*/`uniform vec3 uS,uM;uniform float uT,uCov,uNight,uClouds,uAlt;uniform sampler3D t3D;uniform sampler2D tNoise;
   float cd(vec3 p,bool det){float h=(p.y-2400.)/2100.;if(h<0.||h>1.)return 0.;vec2 w=p.xz+uT*vec2(14.,6.);float c=texture(tNoise,w*.000021).r;c=smoothstep(1.-uCov,1.32-uCov*.6,c+.12);if(c<=.01)return 0.;
    float n=texture(t3D,vec3(w.x,p.y*1.3,w.y)*.00016).r;float pr=smoothstep(0.,.12,h)*smoothstep(1.,.25,h);float d=n*pr*1.25-(1.-c*.75);if(d<=0.)return 0.;if(det)d-=texture(t3D,vec3(w.x,p.y,w.y)*.0011).g*.16*(1.-d);return max(d,0.)*2.4;}
   float hg(float m,float g){return .0796*(1.-g*g)/pow(1.+g*g-2.*g*m,1.5);}
   void main(){float el=vUv.y*vUv.y*1.5707963,az=(vUv.x-.5)*6.2831853;vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el));
    vec3 col=atmo(d,uS,uAlt);col+=uNight*(vec3(.006,.011,.024)*(1.-.5*d.y)+atmo(d,uM,uAlt)*.0035);
    col*=mix(vec3(1.),vec3(1.10,.95,.98),smoothstep(.34,.02,uS.y)*smoothstep(-.3,-.05,uS.y)*exp(-max(d.y,0.)*4.));
    if(uClouds>.5){
     float dy=max(d.y,.012);vec3 zen=atmo(vec3(0.,1.,0.),uS,uAlt)+uNight*vec3(.004,.007,.015);vec3 hor=atmo(normalize(vec3(uS.x,.12,uS.z)),uS,uAlt);
     float sy=uS.y;vec3 st=vec3(exp(-vec3(.066,.152,.274)*.85/(max(sy,0.)+.035)))*smoothstep(-.09,.02,sy)*21.+uNight*vec3(.05,.07,.11)*step(sy,-.05);vec3 L=sy>-.09?uS:uM;
     // cirrus
     vec2 cp=d.xz/dy*8000.+uT*20.;float ci=texture(tNoise,cp*vec2(.000012,.00004)+texture(tNoise,cp*.00001).gb*.25).g*texture(tNoise,cp*.000009).b;ci=smoothstep(.22,.62,ci)*.5*smoothstep(.015,.2,d.y);
     col=mix(col,(st*.055+zen*.7+hor*.3)*(.7+2.*hg(dot(d,L),.6)),ci);
     float t0=2400./dy,t1=min(4500./dy,t0+15000.);if(t0<70000.){float T_=1.;vec3 S=vec3(0.);float n=80.,ds=(t1-t0)/n,mu=dot(d,L),j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));float ph=mix(hg(mu,.75),hg(mu,-.15),.45)*1.6;
      for(float i=0.;i<n;i++){vec3 p=d*(t0+ds*(i+j*.7));float de=cd(p,true);if(de>.001){float o=0.,ls=110.;vec3 q=p;for(int k=0;k<5;k++){q+=L*ls;o+=cd(q,k<2)*ls;ls*=1.7;}
        float b=exp(-o*.0055)*.8+exp(-o*.0011)*.2;float pw=1.-exp(-de*9.);float hh=(p.y-2400.)/2100.;vec3 li=st*b*ph*mix(.6,1.,pw)*1.12+(zen*1.5+hor*.25)*(.35+.65*hh);float a=exp(-de*ds*.0042);S+=T_*(1.-a)*li;T_*=a;if(T_<.02)break;}}
      float fd=exp(-t0*.000056);col=mix(col,S+col*T_,fd);}
    }
    gl_FragColor=vec4(max(col,0.),1.);}`,{uS:{value:new T.Vector3()},uM:{value:new T.Vector3()},uT:{value:0},uCov:{value:.45},uNight:U.uNight,uClouds:{value:1},uAlt:{value:2000},t3D:U.t3D,tNoise:U.tNoise});
  this.mSunBake=FS(COMMON+/*glsl*/`void main(){vec2 p=(vUv-.5)*WS;float h=ht(p)+.8,s=1.;vec3 L=normalize(vec3(uSun.x,max(uSun.y,.02),uSun.z));float t=6.;for(int i=0;i<90;i++){vec3 q=vec3(p.x,h,p.y)+L*t;float g;vec2 a=abs(q.xz);if(max(a.x,a.y)<1500.)g=textureLod(tH,nuv(q.xz),0.).r;else g=textureLod(tFH,q.xz/FS+.5,0.).r;float d=q.y-g;s=min(s,d*26./t+.35);if(s<0.||q.y>1500.)break;t+=max(4.,min(d*.8,60.))+t*.012;if(t>7000.)break;}gl_FragColor=vec4(smoothstep(0.,1.,clamp(s,0.,1.)));}`,U);
  this.skyDome=new T.Mesh(new T.SphereGeometry(10,48,32),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{tSky:U.tSky,uGr:{value:new T.Color(.1,.1,.05)}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:SKYUV+'uniform sampler2D tSky;uniform vec3 uGr;varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=textureLod(tSky,skyUV(n),0.).rgb;c=min(c,vec3(12.));c=mix(uGr,c,smoothstep(-.12,.02,n.y));gl_FragColor=vec4(c,1.);}'}));
  this.envScene=new T.Scene();this.envScene.add(this.skyDome);this.pm=new T.PMREMGenerator(r);
  this.buildPost();this.resize()}
 buildPost(){const u=this.pu={tC:{value:null},tD:{value:null},tAO:{value:null},tV:{value:null},tB:{value:null},iP:{value:new T.Matrix4()},iV:{value:new T.Matrix4()},P:{value:new T.Matrix4()},res:{value:new T.Vector2()},uNF:{value:new T.Vector2(.2,30000)},
   uCloud:{value:new T.Vector4()},uFog:{value:new T.Vector4()},uShM:{value:[new T.Matrix4(),new T.Matrix4()]},uShC:{value:[new T.Vector4(),new T.Vector4()]},tShadow:{value:null},tExp:{value:null},uBloom:{value:.038},uMoon:{value:new T.Vector3()},uFade:{value:0},uFrame:{value:0},uSat:{value:1.0},uLamp:{value:new T.Vector4()},uDead:{value:0},tL:{value:null},uWB:{value:new T.Vector3(1,1,1)},uGS:{value:new T.Vector3()},uGH:{value:new T.Vector3(1,1,1)},uGC:{value:1.3},tPrev:{value:null},uSkyMix:this.skyMix,uDof:{value:new T.Vector4(24,900,0,.01)},uDofS:{value:1},uFlare:{value:new T.Vector4()}};
  const all={...U,...u};
  const DEP=/*glsl*/`uniform sampler2D tC,tD,tAO,tV,tB,tSky,tAmb,tPrev;uniform mat4 iP,iV,P;uniform vec2 res,uNF;uniform vec4 uCloud,uFog,uLamp;uniform float uBloom,uFade,uFrame,uSat,uDead,uSkyMix;uniform sampler2D tExp;\n#define uExp texelFetch(tExp,ivec2(0),0).r\nuniform vec3 uMoon;
   vec3 vpos(vec2 uv,float d){vec4 p=iP*vec4(vec3(uv,d)*2.-1.,1.);return p.xyz/p.w;}float dz_(vec2 u){return textureLod(tD,u+.25/res,0.).r;}float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}`+SKYUV;
  this.mAO=FS(DEP+/*glsl*/`uniform vec3 uSun;uniform vec4 uFx;void main(){float d=dz_(vUv);if(d>=.99999){gl_FragColor=vec4(1.);return;}vec3 p=vpos(vUv,d);vec2 e=1./res;
    // bayangan kontak: telusur pendek ke arah matahari agar benda kecil menapak
    float cs=1.;if(p.z>-55.){vec3 L=transpose(mat3(iV))*uSun;float len=clamp(-p.z*.055,.14,1.3),j=ign(gl_FragCoord.xy);for(int i=0;i<8;i++){vec3 q=p+L*len*(float(i)+.35+j*.65)/8.;vec4 c=P*vec4(q,1.);vec2 u=c.xy/c.w*.5+.5;if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break;float df=vpos(u,min(dz_(u),.9999999)).z-q.z;if(df>.012-p.z*.0022&&df<len*.7+.05){cs=float(i)/9.;break;}}cs=mix(cs,1.,smoothstep(-35.,-55.,p.z));}
    vec3 r=vpos(vUv+vec2(e.x,0.),dz_(vUv+vec2(e.x,0.)))-p,l=p-vpos(vUv-vec2(e.x,0.),dz_(vUv-vec2(e.x,0.))),t=vpos(vUv+vec2(0.,e.y),dz_(vUv+vec2(0.,e.y)))-p,b=p-vpos(vUv-vec2(0.,e.y),dz_(vUv-vec2(0.,e.y)));
    vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));float R0=clamp(-p.z*.07,.45,5.),pr0=R0*P[1][1]*.5/-p.z*1.;float a=0.,a2=0.,ph=0.;{vec2 q=mod(floor(gl_FragCoord.xy),4.);ph=mod(q.x*5.+q.y*2.+mod(q.x*q.y,2.)*7.,16.)/16.*6.283;}
    for(int i=0;i<14;i++){bool nr_=i>=9;float R=nr_?R0*.22:R0,pr=nr_?max(pr0*.22,3.):pr0;float f=nr_?(float(i-9)+.5)/5.:(float(i)+.5)/9.,an=float(i)*2.39996+ph;vec2 o=vec2(cos(an),sin(an))*sqrt(f)*pr*vec2(res.y/res.x,1.);vec2 q=vUv+o;vec3 s=vpos(q,dz_(q))-p;float L=dot(s,s);float o_=max(0.,dot(s,n)-.02*R+p.z*.0004)/(L+(nr_?.004:.02))*smoothstep(R*R*2.,0.,L);if(nr_)a2+=o_*R;else a+=o_*R;}
    gl_FragColor=vec4(clamp(1.-a*.44*uFx.x,0.,1.)*clamp(1.-a2*.31*uFx.x*smoothstep(-45.,-20.,p.z),.35,1.),cs,1.,1.);}`,all);
  this.mBlur=FS(DEP+`void main(){float d=dz_(vUv),z=vpos(vUv,d).z,w=0.;vec2 s=vec2(0.);for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){vec2 q=vUv+vec2(i,j)*2./res;float zz=vpos(q,dz_(q)).z,k=exp(-abs(zz-z)/(.12-z*.035));s+=textureLod(tAO,q,0.).rg*k;w+=k;}gl_FragColor=vec4(s/max(w,1e-4),1.,1.);}`,all);
  this.mVol=FS('#define VOLSTEPS '+this.q.vol+'\n#define FOGS '+({low:7,medium:9,high:this.q.mobile?9:12,ultra:this.q.mobile?12:18}[this.q.level]||12)+'\n'+COMMON+DEP+/*glsl*/`uniform sampler3D t3D;uniform sampler2DShadow tShadow;uniform mat4 uShM[2];uniform vec4 uShC[2];
   float shd(vec3 p,float z){int c=z<uShC[0].y?0:1;if(z>uShC[1].y)return 1.;vec4 q=uShM[c]*vec4(p,1.);q.xyz/=q.w;return texture(tShadow,vec3(q.xy,q.z-.0006));}
   float hg(float m,float g){return .0796*(1.-g*g)/pow(1.+g*g-2.*g*m,1.5);}
   // samudra awan: uCloud = dasar, puncak, kerapatan, waktu
   float sea(vec3 p,bool det){float h=(p.y-uCloud.x)/(uCloud.y-uCloud.x);if(h<0.||h>1.)return 0.;vec2 w=p.xz+uCloud.w*vec2(3.2,1.4);float b=textureLod(tNoise,w*.00016,0.).r,c=textureLod(tNoise,w*.00068+.3,0.).g;float top=.22+.62*smoothstep(.2,.85,b*.62+c*.38);
     float d=smoothstep(top,top-.32,h)*smoothstep(0.,.18,h);d*=smoothstep(.18,.42,b+.18);if(d<=0.)return 0.;float n=textureLod(t3D,vec3(w.x,p.y*1.6-uCloud.w*2.,w.y)*.0034,0.).r;d-=(1.-n)*.75*(1.-d*.45);if(det)d-=(1.-textureLod(t3D,vec3(w.x,p.y,w.y)*.016,0.).g)*.13;return clamp(d*1.7,0.,1.)*uCloud.z;}
   void main(){float dp=dz_(vUv);vec3 vp=vpos(vUv,min(dp,.9999999));vec3 rd=normalize((iV*vec4(vp,0.)).xyz),ro=uCam;float dist=dp>=.999999?60000.:length(vp);float zc=-vp.z/length(vp);
    float mu=dot(rd,uSun),j=ign(gl_FragCoord.xy+5.588*mod(uFrame,8.));vec3 S=vec3(0.);float T_=1.;
    vec3 amb=textureLod(tAmb,vec2(skyUV(rd).x,.55),0.).rgb;vec3 up=textureLod(tAmb,vec2(.3,.95),0.).rgb;vec3 fogC=textureLod(tAmb,vec2(skyUV(rd).x,clamp(skyUV(rd).y,.16,.5)),0.).rgb;
    // kabut dekat + berkas cahaya
    float nd=min(dist,90.),st=nd/float(FOGS);float ph=hg(mu,.72)*.75+.05;
    for(int i=0;i<FOGS;i++){float t=st*(float(i)+j);vec3 p=ro+rd*t;float de=uFog.x*exp(-max(0.,p.y-uFog.y)*uFog.z)*(.55+.9*textureLod(t3D,p*.011+vec3(uTime*.012,0.,uTime*.006),0.).r);
     float fr=textureLod(tMask,nuv(p.xz),0.).g*nearW(p.xz);de*=1.+fr*1.6;float s=shd(p,t*zc)*terSun(p);
     vec3 li=uSunCol*s*ph*1.7+amb*.42*mix(1.,.55,fr);vec3 lp=p-uLamp.xyz;li+=uLamp.w*vec3(1.,.86,.62)*.06/(1.+dot(lp,lp)*.5);
     float a=exp(-de*st);S+=T_*(1.-a)*li;T_*=a;}
    // perspektif udara (Rayleigh + Mie, menipis dengan ketinggian)
    if(dist>90.){float L=min(dist,45000.)-90.,y0=ro.y+rd.y*90.;float hr=1400.,k=rd.y/hr;float in_=abs(k)<1e-6?L:(1.-exp(-clamp(k*L,-6.,20.)))/k;in_*=exp(-(y0-uFog.w)/hr);
     float hf=uFog.x*.9,kk=rd.y*uFog.z;float i2=abs(kk)<1e-6?L:(1.-exp(-clamp(kk*L,-5.,20.)))/kk;i2*=exp(-max(0.,y0-uFog.y)*uFog.z);
     vec3 od=vec3(5.5,11.,22.)*1e-6*max(in_,0.)*2.1+vec3(1.05e-5)*max(in_,0.)+hf*max(i2,0.)*.10;vec3 tr=exp(-od);
     vec3 ins=fogC*.92+uSunCol*hg(mu,.8)*.12*terSun(ro);if(dp<.999999){S+=T_*(1.-tr)*ins;T_*=dot(tr,vec3(.35,.45,.2));}}
    // samudra awan
    if(uCloud.z>.001){float a=(uCloud.x-ro.y)/rd.y,b=(uCloud.y-ro.y)/rd.y;float t0=max(min(a,b),0.),t1=min(max(a,b),min(dist,22000.));bool ins=ro.y>uCloud.x&&ro.y<uCloud.y;
     if(t1>t0){float n=float(VOLSTEPS),Lg=t1-t0;float ct=1.;vec3 cs=vec3(0.);float pt=0.,wd=0.,ws=0.;float ph2=mix(hg(mu,.7),hg(mu,-.2),.5)*1.9+.03;
      for(int i=0;i<VOLSTEPS;i++){float f=(float(i)+j)/n;float t=t0+Lg*(ins||Lg>2500.?f*f:f),sl=t-pt-(i==0?t0:0.);pt=t;vec3 p=ro+rd*t;float de=sea(p,t<2500.);if(ins)de*=mix(.05,1.,smoothstep(15.,240.,t));if(de>.002){float o=0.;for(int k=1;k<4;k++)o+=sea(p+uSun*float(k*k)*13.,false)*float(k)*15.;
        float hh=(p.y-uCloud.x)/(uCloud.y-uCloud.x);float be=exp(-o*.05)*.75+exp(-o*.012)*.25;vec3 li=uSunCol*be*ph2*2.4*mix(terSun(p),1.,.15)+(up*1.6+amb*.5)*(.3+.75*hh);if(ins)li=mix(li,vec3(dot(li,vec3(.3,.6,.1)))*vec3(.97,1.,1.05),.7);float al=exp(-de*max(sl,1.)*.035);cs+=ct*(1.-al)*li;ws+=ct*(1.-al);wd+=ct*(1.-al)*t;ct*=al;if(ct<.015)break;}}
      float ad=ws>0.?wd/ws:0.;float fa=exp(-max(ad-300.,0.)*.00009);cs=mix(fogC*(1.-ct),cs,fa);float far=smoothstep(22000.,9000.,t0);ct=mix(1.,ct,far);cs*=far;
      // awan di depan kabut udara
      float fw=clamp(1.-ad/max(dist,1.),0.,1.);S=S*mix(1.,ct,fw)+cs*T_*0.+cs*mix(T_,1.,fw);T_*=ct;}}
    gl_FragColor=vec4(S,T_);}`,{...all,t3D:U.t3D});
  this.mComp=FS(COMMON+DEP+/*glsl*/`
   // riak tetes hujan dan langkah kaki di genangan
   vec2 rip(vec2 p){vec2 s=vec2(0.);for(int k=0;k<3;k++){vec2 q=p*(k==0?3.1:k==1?4.7:6.3)+float(k)*7.31,c=floor(q);float h=h12(c+float(k)*3.1);if(h>uRain*1.15)continue;float t=uTime*(1.1+h*.5)+h*9.,ft=fract(t);vec2 o=h22(c+floor(t)*1.7)*.44+.28,d=fract(q)-o;float r=length(d),w=r-ft*.42;s+=d/(r+.01)*sin(w*48.)*exp(-w*w*620.)*(1.-ft)*smoothstep(.5,.34,max(abs(d.x+o.x-.5),abs(d.y+o.y-.5)));}
    for(int k=0;k<4;k++){float t=uTime-uStepW[k].z;if(t>1.6||t<0.)continue;vec2 d=p-uStepW[k].xy;float r=length(d),w=r-t*.75;s+=d/(r+.01)*sin(w*30.)*exp(-w*w*70.)*(1.-t/1.6)*1.3;}return s;}
   vec3 puddle(vec3 fg,vec3 vp,vec3 rd){vec3 wp=(iV*vec4(vp,1.)).xyz;float f=pud(wp.xz);if(f<=0.||abs(wp.y-ht(wp.xz))>.04-vp.z*.003)return fg;float a=smoothstep(0.,.10,f);
    vec2 n2=rip(wp.xz)*.30*exp(vp.z*.05)+(textureLod(tNoise,wp.xz*.35+uDrift*.05,0.).rg-.5)*.05*uWind.z*exp(vp.z*.08);vec3 n=normalize(vec3(n2.x,1.,n2.y)),R=reflect(rd,n);R.y=abs(R.y)+.01;R=normalize(R);vec3 rv=transpose(mat3(iV))*R;
    vec3 rc=textureLod(tSky,skyUV(R),0.).rgb;if(uSkyMix<1.)rc=mix(textureLod(tPrev,skyUV(R),0.).rgb,rc,uSkyMix);rc=min(rc,vec3(8.));float fr=textureLod(tMask,nuv(wp.xz),0.).g;rc*=mix(1.,.30,fr);
    float t=.12*(1.+ign(gl_FragCoord.xy)*.18),pt=0.;for(int i=0;i<26;i++){vec3 q=vp+rv*t;if(q.z>-.15)break;vec4 c=P*vec4(q,1.);vec2 uv=c.xy/c.w*.5+.5;if(uv.x<0.||uv.x>1.||uv.y>1.||uv.y<0.)break;float zz=vpos(uv,min(dz_(uv),.9999999)).z,df=zz-q.z;if(df>0.){if(df<.25+(t-pt)*1.6){float lo=pt,hi=t;for(int j=0;j<5;j++){float m=(lo+hi)*.5;vec3 b=vp+rv*m;vec4 e=P*vec4(b,1.);vec2 v=e.xy/e.w*.5+.5;if(vpos(v,min(dz_(v),.9999999)).z>b.z){hi=m;uv=v;}else lo=m;}vec4 k=textureLod(tC,uv,0.);float ed=smoothstep(0.,.08,min(uv.x,1.-uv.x))*smoothstep(0.,.05,1.-uv.y);rc=mix(rc,k.rgb+rc*(1.-clamp(k.a,0.,1.)),ed);break;}}pt=t;t*=1.24;}
    float F=.035+.965*pow(1.-max(0.,dot(-rd,n)),5.);F=mix(F,1.,.17);float sh=worldSun(wp);vec3 H=normalize(uSun-rd);float sp=pow(max(dot(n,H),0.),700.)*sh*(1.-fr*.8);vec3 mud=fg*mix(.72,.42,smoothstep(0.,.5,f))+vec3(.030,.024,.016)*(uSunCol*sh*.2+textureLod(tAmb,vec2(.3,.9),0.).rgb)*smoothstep(.05,.6,f);
    return mix(fg,mud*(1.-F)+rc*F+uSunCol*sp*3.,a);}
   vec3 stars(vec3 d){vec3 c=vec3(0.);for(int k=0;k<2;k++){vec3 q=d*(k==0?170.:310.);vec3 i=floor(q),f=fract(q)-.5;float r=h12(i.xy+i.z*37.7);if(r>.985){float m=(r-.985)/.015;c+=smoothstep(.34,.0,length(f))*m*m*mix(vec3(.7,.8,1.2),vec3(1.2,.95,.7),h12(i.yz))*(.8+.3*sin(uTime*3.+r*900.));}}
    vec3 gx=normalize(vec3(.5,.55,-.6));float b=1.-abs(dot(d,gx));float n=textureLod(tNoise,d.xz*.55+d.y*.3,0.).r*textureLod(tNoise,d.zy*1.3,0.).g;c+=vec3(.05,.055,.085)*pow(b,7.)*(.3+2.6*n);return c;}
   void main(){vec4 c=textureLod(tC,vUv,0.);float d=dz_(vUv);vec3 vp=vpos(vUv,min(d,.9999999));vec3 rd=normalize((iV*vec4(vp,0.)).xyz);
    // tepi daun dan rumput memadu dengan langit, bukan dengan hitam
    bool sk=d>=.999999;float cv=sk?c.a:sqrt(clamp(c.a,0.,1.));vec3 fg=c.rgb;if(!sk&&cv<.985){vec2 e=1./res;/* hanya di tepi yang bersebelahan dengan langit */if(max(max(dz_(vUv+vec2(e.x,0.)),dz_(vUv-vec2(e.x,0.))),max(dz_(vUv+vec2(0.,e.y)),dz_(vUv-vec2(0.,e.y))))<.999999)cv=1.;}if(cv<.985){vec3 s=textureLod(tSky,skyUV(rd),0.).rgb;if(uSkyMix<1.)s=mix(textureLod(tPrev,skyUV(rd),0.).rgb,s,uSkyMix);s*=mix(1.22,1.,uNight);float cl=clamp(dot(s,vec3(.33))*14.,0.,1.);
      if(rd.y>-.02){float m=dot(rd,uSun);vec3 sc=uNight>.9?vec3(0.):uSunCol*21.;float lum=dot(s,vec3(.3,.6,.1));s+=sc*smoothstep(.99997,.999985,m)*exp(-max(0.,lum-1.2)*3.)+(1.-step(.9,uNight))*uSunCol*(.55*pow(max(m,0.),2600.)+.055*pow(max(m,0.),160.));s+=uNight*stars(rd)*(1.-cl)*smoothstep(0.,.25,rd.y)*.55;
       float mm=dot(rd,uMoon);vec3 mt=cross(uMoon,vec3(0.,1.,0.));vec2 mp=vec2(dot(rd,normalize(mt)),dot(rd,normalize(cross(mt,uMoon))))*95.;s+=uNight*smoothstep(1.,.93,length(mp))*step(.5,mm)*vec3(.75,.78,.8)*(.55+.6*textureLod(tNoise,mp*.09+.4,0.).r)+uNight*vec3(.05,.06,.08)*pow(max(mm,0.),900.);}
      c.rgb=s;}
    if(!sk){vec2 ao=textureLod(tAO,vUv,0.).rg;fg*=pow(vec3(ao.r),vec3(.95,1.,1.04))*mix(mix(vec3(.50,.54,.62),vec3(1.),uNight*.6),vec3(1.),ao.g);}if(!sk&&uPud>.02&&vp.z>-48.)fg=puddle(fg,vp,rd);c.rgb=cv<.985?fg+c.rgb*(1.-cv):fg;
    float z=vp.z;vec4 v=vec4(0.);float w=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 q=vUv+vec2(i,j)*2./res;float zz=vpos(q,min(dz_(q),.9999999)).z;float k=exp(-abs(zz-z)/(1.+abs(z)*.06))*(i==0&&j==0?2.:1.)+1e-4;v+=textureLod(tV,q,0.)*k;w+=k;}v/=w;
    c.rgb=c.rgb*v.a+v.rgb;gl_FragColor=vec4(min(max(c.rgb,0.),vec3(200.)),1.);}`,all);
  // penghalus antar-frame: tiap frame digeser kurang dari satu piksel lalu digabung dengan frame sebelumnya,
  // sehingga helai rumput dan daun yang lebih tipis dari satu piksel tidak berkedip
  this.mTAA=FS(COMMON+DEP+/*glsl*/`uniform sampler2D tHis;uniform mat4 uRe,uP0;uniform vec3 uMv,uPl;uniform vec3 uJk;
   vec3 en(vec3 c){c/=1.+max(c.r,max(c.g,c.b))*uExp;return vec3(dot(c,vec3(.25,.5,.25)),c.r-c.b,-.5*c.r+c.g-.5*c.b);}
   vec3 de(vec3 y){float t=y.x-y.z*.5;vec3 c=vec3(t+y.y*.5,y.x+y.z*.5,t-y.y*.5);c=max(c,0.);return c/max(1.-max(c.r,max(c.g,c.b))*uExp,.004);}
   vec3 his(vec2 uv){vec2 p=uv*res,c=floor(p-.5)+.5,f=p-c,w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,m=(c+w2/w)/res,a=(c-1.)/res,b=(c+2.)/res;
    vec4 s=vec4(textureLod(tHis,m,0.).rgb,1.)*w.x*w.y+vec4(textureLod(tHis,vec2(m.x,a.y),0.).rgb,1.)*w.x*w0.y+vec4(textureLod(tHis,vec2(a.x,m.y),0.).rgb,1.)*w0.x*w.y+vec4(textureLod(tHis,vec2(b.x,m.y),0.).rgb,1.)*w3.x*w.y+vec4(textureLod(tHis,vec2(m.x,b.y),0.).rgb,1.)*w.x*w3.y;return max(s.rgb/s.a,0.);}
   void main(){vec2 px=1./res;float d=dz_(vUv);vec2 o=vec2(0.);for(int k=0;k<4;k++){vec2 q=vec2(k<2?-1.:1.,(k&1)==0?-1.:1.)*px;float e=dz_(vUv+q);if(e<d){d=e;o=q;}}
    vec3 vp=vpos(vUv+o,min(d,.9999999)),pv=vp;/* pendaki bergerak sendiri: ikuti gerak tubuhnya */if(-vp.z<14.){vec3 q=(iV*vec4(vp,1.)).xyz-uPl;if(dot(q.xz,q.xz)<.36&&q.y>.10&&q.y<2.2&&q.y+uPl.y>ht(q.xz+uPl.xz)+.09)pv-=uMv;}
    vec4 a=uP0*vec4(vp,1.),b=uRe*vec4(pv,1.);vec2 mv=(a.xy/a.w-b.xy/b.w)*.5,h=vUv-mv;
    vec3 m1=vec3(0.),m2=vec3(0.),cu=vec3(0.);float wt=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 q=vec2(i,j);vec3 c=en(textureLod(tC,vUv+q*px,0.).rgb);m1+=c;m2+=c*c;vec2 g=q+uJk.xy;float w=exp(-2.0*dot(g,g));cu+=c*w;wt+=w;}cu/=wt;
    if(uJk.z>.5||b.w<=0.||h.x<0.||h.x>1.||h.y<0.||h.y>1.){gl_FragColor=vec4(de(cu),1.);return;}
    m1/=9.;vec3 sd=sqrt(max(m2/9.-m1*m1,0.));float sp=length(mv*res);vec3 H=en(his(h)),e=sd*mix(1.5,1.1,smoothstep(1.,14.,sp))+1e-4,v=H-m1,r=abs(v/e);float k=max(r.x,max(r.y,r.z));if(k>1.)H=m1+v/k;
    gl_FragColor=vec4(de(mix(H,cu,mix(.075,.15,smoothstep(2.,26.,sp)))),1.);}`,{...all,tHis:{value:null},uRe:{value:new T.Matrix4()},uP0:{value:new T.Matrix4()},uMv:{value:new T.Vector3()},uPl:{value:new T.Vector3()},uJk:{value:new T.Vector3()}});
  this.mCopy=FS('uniform sampler2D tC;void main(){gl_FragColor=textureLod(tC,vUv,0.);}',{tC:{value:null}});
  // lensa: kedalaman bidang (bokeh)
  this.mLens=FS('#define TAPS '+({low:6,medium:9,high:12,ultra:22}[this.q.level]||12)+'\n'+DEP+/*glsl*/`uniform vec4 uDof;uniform float uDofS;
   float coc(float z,bool sky){float f=clamp(log(max(z,1.)/uDof.x)/log(uDof.y/uDof.x),0.,1.);f=f*f*(3.-2.*f);if(sky)f*=uDofS;float n=clamp((uDof.w-z)/uDof.w,0.,1.);return max(f,n*1.3)*uDof.z;}
   void main(){vec4 c0=textureLod(tC,vUv,0.);float d=dz_(vUv);float z=-vpos(vUv,min(d,.9999999)).z,R=coc(z,d>=.999999);if(R<.6){gl_FragColor=c0;return;}
    float ph=ign(gl_FragCoord.xy)*6.2831853;vec3 s=min(c0.rgb,vec3(24.));float W=1.;
    for(int i=0;i<TAPS;i++){float a=float(i)*2.39996+ph,rr=sqrt((float(i)+.5)/float(TAPS))*R;vec2 u=clamp(vUv+vec2(cos(a),sin(a))*rr/res,vec2(.0005),vec2(.9995));float dd=dz_(u),zz=-vpos(u,min(dd,.9999999)).z;
     /* benda tajam di depan tidak merembes ke latar yang kabur */float k=zz>z*.93-.12?1.:smoothstep(rr*.6-.5,rr*.6+1.,coc(zz,dd>=.999999));vec3 c=min(textureLod(tC,u,0.).rgb,vec3(24.));k*=1.+min(dot(c,vec3(.3,.6,.1))*.12,1.);s+=c*k;W+=k;}
    gl_FragColor=vec4(s/W,1.);}`,all);
  /* blur dihitung di setengah resolusi, lalu dicampur ke gambar tajam menurut besar blur tiap piksel */
  this.uHalf={value:null};this.mLensC=FS(DEP+/*glsl*/`uniform vec4 uDof;uniform float uDofS;uniform sampler2D tHalf;
   float coc(float z,bool sky){float f=clamp(log(max(z,1.)/uDof.x)/log(uDof.y/uDof.x),0.,1.);f=f*f*(3.-2.*f);if(sky)f*=uDofS;float n=clamp((uDof.w-z)/uDof.w,0.,1.);return max(f,n*1.3)*uDof.z;}
   void main(){vec4 c0=textureLod(tC,vUv,0.);float d=dz_(vUv);float z=-vpos(vUv,min(d,.9999999)).z,R=coc(z,d>=.999999);gl_FragColor=R<.6?c0:vec4(mix(c0.rgb,textureLod(tHalf,vUv,0.).rgb,smoothstep(.6,1.9,R)),1.);}`,{...all,tHalf:this.uHalf});
  /* eksposur otomatis dihitung di GPU (1x1 piksel). Membacanya ke CPU menahan frame sampai GPU selesai */
  this.e0=RT(1,1);this.e1=RT(1,1);this.exp={key:.118,k:1};this.mExp=FS(`uniform sampler2D tC,tP;uniform float key,k;void main(){float s=0.,w=0.;for(int j=0;j<12;j++)for(int i=0;i<16;i++){vec2 u=(vec2(i,j)+.5)/vec2(16.,12.);float l=dot(textureLod(tC,u,0.).rgb,vec3(.25,.65,.1)),q=1.3-u.y;s+=log(min(l,30.)+1e-4)*q;w+=q;}float t=clamp(key/exp(s/w),.035,7.),p=texelFetch(tP,ivec2(0),0).r;if(!(p>1e-4&&p<100.))p=t;gl_FragColor=vec4(p*pow(t/p,k),0.,0.,1.);}`,{tC:{value:null},tP:{value:null},key:{value:.1},k:{value:1}});
  this.mDown=FS(`uniform sampler2D tC;uniform vec2 px;uniform float first;void main(){vec3 s=vec3(0.);float w=0.;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec3 c=min(texture2D(tC,vUv+vec2(i,j)*px*1.4).rgb,vec3(60.));float k=(2.-abs(float(i)))*(2.-abs(float(j)));if(first>.5)k/=1.+max(c.r,max(c.g,c.b))*.5;s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}`,{tC:{value:null},px:{value:new T.Vector2()},first:{value:0}});
  this.mUp=FS(`uniform sampler2D tC;uniform vec2 px;void main(){vec3 s=vec3(0.);for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)s+=texture2D(tC,vUv+vec2(i,j)*px).rgb*(2.-abs(float(i)))*(2.-abs(float(j)));gl_FragColor=vec4(s/16.*.82,1.);}`,{tC:{value:null},px:{value:new T.Vector2()}},{blending:T.AdditiveBlending,transparent:true});
  this.mTone=FS(DEP+/*glsl*/`
   // ACES filmic (pendekatan RRT+ODT Stephen Hill)
   vec3 aces(vec3 c){const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c=I*c;c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081);c=clamp(O*c,0.,1.);return mix(c*12.92,1.055*pow(max(c,1e-5),vec3(1./2.4))-.055,step(.0031308,c));}
   uniform sampler2D tL;uniform vec3 uWB,uGS,uGH;uniform float uGC;
   uniform vec4 uFlare;
   vec3 fl(vec2 u){u=clamp(u,0.,1.);return max(textureLod(tL,u,0.).rgb-1.6/uExp,0.)*smoothstep(.5,.25,max(abs(u.x-.5),abs(u.y-.5)));}
   void main(){vec3 c=textureLod(tC,vUv,0.).rgb,b=textureLod(tB,vUv,0.).rgb;const vec3 LW=vec3(.2126,.7152,.0722);
    if(uFlare.x>0.){vec2 e=(vUv-.5)*dot(vUv-.5,vUv-.5)*.0042*uFlare.x;c.r=textureLod(tC,vUv+e,0.).r;c.b=textureLod(tC,vUv-e,0.).b;}
    c=mix(c,b,uBloom);
    if(uFlare.y>0.){vec3 s=vec3(0.);for(int i=-3;i<=3;i++){float x=(float(i)+(ign(gl_FragCoord.xy)-.5))*.10;s+=fl(vUv+vec2(x,0.))*exp(-abs(x)*7.);}vec2 g=.5-vUv;s=s*vec3(.55,.75,1.25)*.017;s+=(fl(.5+g*.55)*vec3(1.1,.6,.25)+fl(.5+g*1.5)*vec3(.3,.7,.6)+fl(.5-g*.35)*vec3(.5,.45,1.))*.012;c+=min(s,vec3(.55/uExp))*uFlare.y;}
    // halasi: cahaya kuat merembes hangat seperti di film
    c=(c+max(b*.25-1.4/uExp,0.)*vec3(.075,.026,.008))*uExp*uWB;
    // bayangan & highlight: eksposur lokal, langit ditahan dan area gelap diangkat tanpa meratakan kontras
    float la=log2(max(dot(textureLod(tL,vUv,0.).rgb*.42,LW)*uExp,1e-4)/.16),lo=log2(max(dot(c,LW),1e-4)/.16),ev=mix(la,lo,.45);c*=exp2(clamp(-ev*(ev>0.?.25:.24),-1.3,.85));
    vec2 q=vUv-.5;float vg=dot(q*vec2(1.,.9),q*vec2(1.,.9));c*=1.-smoothstep(.06,.52,vg)*.62;
    c+=.0045*vec3(.8,.95,1.25)*exp(-dot(c,LW)*9.);/* isi bayangan: gelap tapi tidak hitam mati */c=aces(c*1.22);
    // kurva S: kaki dan bahu halus di sekitar nada tengah
    float gc=1.+(uGC-1.)*.10;/* ACES sudah punya kontras sendiri */vec3 lw=.40*pow(c/.40,vec3(gc)),hi=1.-.60*pow(max((1.-c)/.60,0.),vec3(gc));c=mix(lw,hi,step(.40,c));
    float l=dot(c,LW),sa=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
    // vibrance; hijau digeser ke zaitun supaya jaket dan cahaya hangat menonjol
    c=l+(c-l)*(1.+.20*(1.-smoothstep(.08,.5,sa))-.10*smoothstep(.45,.9,sa))*uSat;float gd=clamp((c.g-c.b)*3.,0.,1.)*smoothstep(1.16,1.0,c.r/(c.g+.001));c=mix(c,l*vec3(1.045,.995,.62),gd*.62);
    // split toning
    float sw=pow(1.-l,3.)*smoothstep(-.02,.10,l),hw=smoothstep(.30,.95,l);c+=uGS*sw;c*=mix(vec3(1.),uGH,hw);c=clamp(c,0.,1.)*.982+vec3(.008,.010,.014);
    float g=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(g)*vec3(.9,.95,1.05),uDead*.7);c*=1.-uDead*dot(q,q)*1.6;c*=1.-uFade;gl_FragColor=vec4(c,dot(c,vec3(.299,.587,.114)));}`,all);
  this.mFXAA=FS(/*glsl*/`uniform sampler2D tC;uniform vec2 px;uniform float uFrame;
   void main(){vec4 m=textureLod(tC,vUv,0.);float n=textureLod(tC,vUv+vec2(0.,px.y),0.).a,s=textureLod(tC,vUv-vec2(0.,px.y),0.).a,e=textureLod(tC,vUv+vec2(px.x,0.),0.).a,w=textureLod(tC,vUv-vec2(px.x,0.),0.).a;float mx=max(m.a,max(max(n,s),max(e,w))),mn=min(m.a,min(min(n,s),min(e,w)));vec3 c=m.rgb;
    {vec3 a=(textureLod(tC,vUv+vec2(0.,px.y),0.).rgb+textureLod(tC,vUv-vec2(0.,px.y),0.).rgb+textureLod(tC,vUv+vec2(px.x,0.),0.).rgb+textureLod(tC,vUv-vec2(px.x,0.),0.).rgb)*.25;c+=clamp((c-a)*.95,-.08,.08);}
    float g=fract(sin(dot(gl_FragCoord.xy+mod(uFrame,61.)*7.1,vec2(12.9898,78.233)))*43758.5453)-.5;c+=g*.009;gl_FragColor=vec4(c,1.);}`,{tC:{value:null},px:{value:new T.Vector2()},uFrame:u.uFrame});
 }
 resize(){const w=view.w,h=view.h,dpr=Math.min(devicePixelRatio||1,this.q.dpr,Math.sqrt(this.q.px/(w*h)))*this.scale;this.r.setPixelRatio(1);const W=Math.max(320,Math.round(w*dpr)),H=Math.max(240,Math.round(h*dpr));if(this.W&&this.H&&(this.W==W&&this.H==H||(this.q.mobile&&Math.abs(this.W-W)<8&&Math.abs(this.H-H)<8)))return;this.W=W;this.H=H;this.r.setSize(W,H,false);this.cam.aspect=w/h;this.cam.updateProjectionMatrix();
  for(const k of ['rs','ra','rb','rv','rc','rl','rd','rh','h0','h1'])this[k]?.dispose();this.rd=this.rh=null;this.bl?.forEach(b=>b.dispose());
  const dt=new T.DepthTexture(W,H,T.FloatType);this.rs=RT(W,H,{depthBuffer:true,depthTexture:dt,samples:this.q.msaa});const hw=W>>1,hh=H>>1;this.ra=new T.WebGLRenderTarget(hw,hh,{depthBuffer:false});this.rb=this.ra.clone();this.rv=RT(hw,hh);this.rc=RT(W,H);this.h0=RT(W,H);this.h1=RT(W,H);this.noHis=true;this.rl=new T.WebGLRenderTarget(W,H,{depthBuffer:false});
  this.bl=[];for(let i=1;i<=6;i++)this.bl.push(RT(Math.max(2,W>>i),Math.max(2,H>>i)));this.pu.res.value.set(W,H)}
 // bayangan gunung berganti dengan peralihan halus, bukan melompat
bakeSun(now){const r=this.r;pass(r,this.mSunBake,this.sunNew);this.sunK=now||!this.sunK0?1:.03;this.sunK0=1;this.sunN=180;this.fadeSun()}
fadeSun(){if(!(this.sunN>0))return;const r=this.r,ac=r.autoClear;this.sunN=this.sunK==1?0:this.sunN-1;this.mFade.uniforms.k.value=this.sunN==0?1:this.sunK;r.autoClear=false;pass(r,this.mFade,this.sunShadowRT);r.autoClear=ac;r.setRenderTarget(null)}
 // langit dirender per petak agar beban tersebar antar frame
 skyStep(tiles=24,force=false){if(force)this.tile=0;const r=this.r,m=this.mSky.uniforms;if(this.tile==0){m.uS.value.copy(this.sunReal);m.uM.value.copy(this.pu.uMoon.value);m.uT.value=U.uTime.value;m.uAlt.value=2000}
  const dst=this.skyB,w=dst.width,h=dst.height;const n=force?tiles:1;m.uClouds.value=1;
  for(let k=0;k<n;k++){const i=this.tile++;dst.scissorTest=true;dst.scissor.set(Math.floor(i*w/tiles),0,Math.ceil(w/tiles)+1,h);const ac=r.autoClear;r.autoClear=false;pass(r,this.mSky,dst);r.autoClear=ac;
   if(this.tile>=tiles){this.tile=0;dst.scissorTest=false;[this.skyA,this.skyB]=[this.skyB,this.skyA];U.tSky.value=this.skyA.texture;this.pu.tPrev.value=this.skyB.texture;m.uClouds.value=0;pass(r,this.mSky,this.amb);this.envDirty=true;this.newSky=true;break}}
  r.setRenderTarget(null)}
 updateEnv(){if(!this.envDirty)return;this.envDirty=false;const old=this.env;this.env=this.pm.fromScene(this.envScene,0,.1,100,{size:128});this.scene.environment=this.env.texture;old?.dispose()}
 // fx: off, soft, cine; foc = jarak kamera ke pendaki, foto = bokeh kuat
lens(foc,foto){const u=this.pu,f=this.fx=this.fx||'cine',k=f=='off'?0:f=='soft'?.55:1,H=this.H,D=u.uDof.value;if(foto)D.set(foc*1.25+.8,foc*9+30,k*H*.0085,foc*.5);else D.set(26,1100,k*H*.0042,.01);u.uDofS.value=1-.9*U.uNight.value;u.uFlare.value.set(k,k*(1-U.uNight.value*.6),0,0)}
// refleksi planar danau: pemandangan dicerminkan pada bidang air, resolusi kecil, tiap dua frame
reflect(water,sun,veg,ter,props){for(const o of props.children)if(o.userData.far!=null)o.visible=!o.userData.far&&!o.userData.gone;if(!water||!this.q.refl)return;const m=water.material.uniforms,c=this.cam,Y=water.position.y,R=water.geometry.parameters.radius;const near=Math.hypot(c.position.x-water.position.x,c.position.z-water.position.z)<R+420&&c.position.y>Y+.05;
 if(!near||!sun.shadow.map){m.uReflK.value=0;return}m.uReflK.value=1;if((this._rn=(this._rn||0)+1)%(this.q.level=='low'?3:2)&&this.rfl)return;const w=Math.max(64,Math.round(this.W*this.q.refl)),h=Math.max(64,Math.round(this.H*this.q.refl));if(!this.rfl||this.rfl.width!=w||this.rfl.height!=h){this.rfl?.dispose();this.rfl=RT(w,h,{depthBuffer:true});this.rcam||=new T.PerspectiveCamera();m.tRefl.value=this.rfl.texture}
 const k=this.rcam;c.updateMatrixWorld();const p=new T.Vector3().setFromMatrixPosition(c.matrixWorld),f=new T.Vector3(0,0,-1).transformDirection(c.matrixWorld),u=new T.Vector3(0,1,0).transformDirection(c.matrixWorld);k.position.set(p.x,2*Y-p.y,p.z);k.up.set(u.x,-u.y,u.z);k.up.negate();k.lookAt(p.x+f.x,2*Y-(p.y+f.y),p.z+f.z);k.near=c.near;k.far=c.far;k.projectionMatrix.copy(c.projectionMatrix);k.updateMatrixWorld();k.matrixWorldInverse.copy(k.matrixWorld).invert();
 m.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(k.projectionMatrix).multiply(k.matrixWorldInverse);
 /* bidang potong miring agar dasar danau tidak ikut */const pl=new T.Plane(new T.Vector3(0,1,0),-(Y-.15)).applyMatrix4(k.matrixWorldInverse),cp=new T.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),e=k.projectionMatrix.elements,q=new T.Vector4((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp.multiplyScalar(2/cp.dot(q));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;k.projectionMatrixInverse.copy(k.projectionMatrix).invert();
 const r=this.r,hid=[water,...veg.grass,...veg.sets.flatMap(s=>s.im.flat())].filter(o=>o.visible);hid.forEach(o=>o.visible=false);const nu=sun.shadow.needsUpdate;sun.shadow.needsUpdate=false;r.setRenderTarget(this.rfl);r.setClearColor(0,0);r.render(this.scene,k);sun.shadow.needsUpdate=nu;hid.forEach(o=>o.visible=true)}
render(sun){const r=this.r,c=this.cam,u=this.pu;r.info.reset();u.uFrame.value++;c.updateMatrixWorld();U.uCam.value.copy(c.position);
  /* kaskade jauh digambar ulang bergantian; kaskade dekat (pendaki dan kakinya) setiap frame */
  const ss=sun.shadow,sf=this._sf||={n:0,p:new T.Vector3(1e9,0,0),d:new T.Vector3(),v:new T.Vector3()};c.getWorldDirection(sf.v);const full=!ss.map||sf.n++>=2||sf.p.distanceTo(c.position)>.9||sf.v.dot(sf.d)<.9985;ss.partial=!full;if(full){sf.n=0;sf.p.copy(c.position);sf.d.copy(sf.v)}
  const oc=this._oc||=r.clear;r.clear=full?oc:(...a)=>{if(r.getRenderTarget()===ss.map){r.state.setScissorTest(true);r.state.scissor(this._sv||=new T.Vector4(0,0,ss.mapSize.x,ss.mapSize.y));oc.call(r,...a);r.state.setScissorTest(false)}else oc.call(r,...a)};
  /* geser kamera kurang dari satu piksel (urutan Halton) */
  const t=this._t||={P:new T.Matrix4(),I:new T.Matrix4(),V:new T.Matrix4(),P1:new T.Matrix4(),p:new T.Vector3(1e9,0,0),f:new T.Vector3(),pl:new T.Vector3(),n:0};t.P.copy(c.projectionMatrix);t.I.copy(c.projectionMatrixInverse);const hl=(i,b)=>{let f=1,s=0;while(i>0){f/=b;s+=f*(i%b);i=i/b|0}return s-.5},ji=t.n++%8+1,jx=hl(ji,2),jy=hl(ji,3);U.uJit.value=ji*2.399;
  c.projectionMatrix.elements[8]+=2*jx/this.W;c.projectionMatrix.elements[9]+=2*jy/this.H;c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  r.setRenderTarget(this.rs);r.setClearColor(0,0);r.render(this.scene,c);r.clear=oc;
  u.tC.value=this.rs.texture;u.tD.value=this.rs.depthTexture;u.iP.value.copy(c.projectionMatrixInverse);u.P.value.copy(c.projectionMatrix);u.iV.value.copy(c.matrixWorld);
  const sh=sun.shadow;if(sh.map){u.tShadow.value=sh.map.depthTexture||sh.map.texture;for(let i=0;i<2;i++){u.uShM.value[i].copy(sh._matrices[i]);u.uShC.value[i].copy(sh._cascadeData[i])}}
  pass(r,this.mAO,this.ra);u.tAO.value=this.ra.texture;pass(r,this.mBlur,this.rb);u.tAO.value=this.rb.texture;pass(r,this.mVol,this.rv);u.tV.value=this.rv.texture;pass(r,this.mComp,this.rc);
  {const m=this.mTAA.uniforms,cut=this.noHis||t.p.distanceTo(c.position)>2.5||t.f.dot(sf.v)<.8;m.uP0.value.copy(t.P);m.uRe.value.multiplyMatrices(t.P1,t.V).multiply(c.matrixWorld);m.uJk.value.set(jx,jy,cut?1:0);const pl=U.uPlayer.value;m.uPl.value.copy(pl);m.uMv.value.copy(pl).sub(t.pl);if(m.uMv.value.length()>1)m.uMv.value.set(0,0,0);m.uMv.value.transformDirection(c.matrixWorldInverse).multiplyScalar(pl.distanceTo(t.pl)>1?0:pl.distanceTo(t.pl));
   m.tHis.value=this.h0.texture;u.tC.value=this.rc.texture;pass(r,this.mTAA,this.h1);[this.h0,this.h1]=[this.h1,this.h0];this.noHis=false;t.p.copy(c.position);t.f.copy(sf.v);t.pl.copy(pl);t.P1.copy(t.P);t.V.copy(c.matrixWorldInverse)}
  /* hujan, percikan, dan daun gugur digambar sesudahnya supaya tetap tajam */
  c.projectionMatrix.copy(t.P);c.projectionMatrixInverse.copy(t.I);let hd=this.h0;if(this.fxs.children.some(o=>o.visible)){this.mCopy.uniforms.tC.value=hd.texture;pass(r,this.mCopy,this.rc);hd=this.rc;FXD.value=this.rs.depthTexture;const ac=r.autoClear;r.autoClear=false;r.setRenderTarget(hd);r.render(this.fxs,c);r.autoClear=ac}
  if(u.uDof.value.z>.6){if(!this.rh)this.rh=RT(this.W>>1,this.H>>1);if(!this.rd)this.rd=RT(this.W,this.H);u.tC.value=hd.texture;pass(r,this.mLens,this.rh);this.uHalf.value=this.rh.texture;pass(r,this.mLensC,this.rd);hd=this.rd}
  let src=hd;for(let i=0;i<this.bl.length;i++){const m=this.mDown.uniforms;m.tC.value=src.texture;m.px.value.set(1/src.width,1/src.height);m.first.value=i==0?1:0;pass(r,this.mDown,this.bl[i]);src=this.bl[i]}
  r.autoClear=false;for(let i=this.bl.length-1;i>0;i--){const m=this.mUp.uniforms;m.tC.value=this.bl[i].texture;m.px.value.set(1/this.bl[i].width,1/this.bl[i].height);pass(r,this.mUp,this.bl[i-1])}r.autoClear=true;
  {const m=this.mExp.uniforms;m.tC.value=this.bl[5].texture;m.tP.value=this.e0.texture;m.key.value=this.exp.key;m.k.value=this.exp.k;pass(r,this.mExp,this.e1);[this.e0,this.e1]=[this.e1,this.e0];u.tExp.value=this.e0.texture}
  u.tC.value=hd.texture;u.tB.value=this.bl[0].texture;u.tL.value=this.bl[3].texture;pass(r,this.mTone,this.rl);const f=this.mFXAA.uniforms;f.tC.value=this.rl.texture;f.px.value.set(1/this.W,1/this.H);pass(r,this.mFXAA,null)}
}
