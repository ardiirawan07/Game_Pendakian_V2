// Tenda milik pendaki: kubah dengan pintu ritsleting, dan isi tenda (kasur, kantong tidur, lampu gantung, kompor, bekal)
import * as T from 'three';
import {U,COMMON,patch,BUMP} from './gfx.js';
import {mergeGeometries} from '../lib/addons/utils/BufferGeometryUtils.js';
import {clamp,lerp,smooth,noise} from './util.js';
import {N,CELL,SIZE,TN} from './world.js';
export const TD={A:1.55,B:1.32,H:1.62,lantai:.05,kasur:.085,pintu:[.50,1.18]};
const V=(x,y,z)=>new T.Vector3(x,y,z),dalam={value:new T.Color(.5,.45,.4)};
// bahan di dalam tenda: cahaya langit yang masuk disaring kain
const B={};const bh=(k,o,x={})=>B[k]??=patch(new T.MeshStandardMaterial(o),{key:'td'+(x.key||''),uniforms:{uDalam:dalam},fpars:'uniform vec3 uDalam;'+(x.fpars||''),frag:{lights_fragment_maps:'#include <lights_fragment_maps>\nirradiance*=uDalam;radiance*=uDalam;',...(x.frag||{})},dry:true});
const ms=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o};
const sudut=a=>Math.pow(Math.abs(Math.cos(a))**4+Math.abs(Math.sin(a))**4,-.25);
export const tinggi=(R,a)=>Math.pow(Math.max(0,1-Math.pow(R,2.5)),.5)*TD.H*(1-.05*(1-Math.abs(Math.sin(a*2))**3)*Math.sin(R*Math.PI));
function kubah(){const n=56,m=26,p=[],u=[],ix=[];for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,t=j/m,R=j>m-2?1:Math.sin(t*m/(m-2)*Math.PI/2),q=sudut(a)*R,h=j==m?-1:j>m-2?.0:tinggi(R,a);p.push(Math.cos(a)*q*TD.A,h,Math.sin(a)*q*TD.B);u.push(i/n*8,t*2)}for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i;ix.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g}
let KB=null,LT=null;
function bidang(){const n=56,p=[0,0,0],ix=[],u=[0,0];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,q=sudut(a)*.985;p.push(Math.cos(a)*q*TD.A,0,Math.sin(a)*q*TD.B);u.push(p.at(-3),p.at(-1));if(i)ix.push(0,i+1,i)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();return g}
export function tendaLuar(warna=0xc8591c){KB??=kubah();LT??=bidang();const G=new T.Group(),buka={value:0};
 const m=patch(new T.MeshStandardMaterial({color:warna,roughness:.55,side:T.DoubleSide,emissive:warna,emissiveIntensity:0}),{key:'tendaku',uniforms:{uBuka:buka,uDalam:dalam},vpars:'varying vec3 vOP;',vert:'vOP=position;',fpars:BUMP+'varying vec3 vOP;uniform float uBuka;uniform vec3 uDalam;',frag:{map_fragment:`{float px=vOP.x/${TD.pintu[0].toFixed(2)},py=vOP.y/${TD.pintu[1].toFixed(2)},d=px*px+py*py*py;bool pt=vOP.z>.3&&vOP.y>.045;if(pt&&d<1.&&px>1.-uBuka*2.02)discard;
  float a=atan(vOP.z/${TD.B.toFixed(2)},vOP.x/${TD.A.toFixed(2)}),s=abs(sin(a*2.));diffuseColor.rgb*=1.-.5*smoothstep(.985,.995,s);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.08,.09),smoothstep(.27,.24,vOP.y));if(pt){diffuseColor.rgb*=1.-.6*smoothstep(.055,.02,abs(d-1.));if(d<1.)diffuseColor.rgb*=.82;}
  vec2 q=vOP.xz+vOP.y*.6;diffuseColor.rgb*=(gl_FrontFacing?.76+.34*kusut_(q*1.4)/.017:.9+.12*kusut_(q*1.4)/.017)*rips_(q)*(.86+.22*texture2D(tNoise,vWPos.xz*.7).r);}`,normal_fragment_maps:'{vec2 q=(vOP.xz+vOP.y*.6)*1.4,a=dFdx(q),b=dFdy(q);float h=kusut_(q);normal=bmp_(normal,vec2(kusut_(q+a)-h,kusut_(q+b)-h)*(gl_FrontFacing?1.:.3));}',lights_fragment_maps:'#include <lights_fragment_maps>\nif(!gl_FrontFacing){irradiance*=uDalam*.8;radiance*=.1;}',lights_fragment_end:`#include <lights_fragment_end>
  /* kain tembus cahaya: bayangan melembut di sisi gelap dan di dalam, supaya tidak bergerigi */
  {vec3 L_=sunLights[0].direction,N_=gl_FrontFacing?normal:-normal;float nl=dot(N_,L_);vec3 bl=BRDF_Lambert(diffuseColor.rgb),sc=sunLights[0].color;
  if(gl_FrontFacing){totalEmissiveRadiance*=vOP.y<.26?.12:.75+.5*smoothstep(1.5,.3,vOP.y);float k=smoothstep(.02,.42,nl);vec3 g_=mix(sc*.75,gSunCol,k);reflectedLight.directDiffuse+=(g_-gSunCol)*saturate(nl)*bl;float b=saturate(dot(geometryViewDir,-L_));reflectedLight.directDiffuse+=diffuseColor.rgb*g_*.32*(.22+1.2*b*b*b)*vec3(1.,1.02,.7)*(vOP.y<.26?.25:1.);}
  else{reflectedLight.directDiffuse=max(vec3(0.),reflectedLight.directDiffuse-saturate(-nl)*gSunCol*bl);reflectedLight.directSpecular*=0.;reflectedLight.directDiffuse+=diffuseColor.rgb*sc*(.055+.13*smoothstep(-.4,1.,nl))*(vOP.y<.26?.2:1.);totalEmissiveRadiance*=.25;}}`}});
 const s=ms(KB,m);G.add(s);
 const pl=bh('pol',{color:0x22262a,roughness:.4,metalness:.5});for(const k of[-1,1]){const q=[];for(let i=0;i<=24;i++){const R=i/12-1,a=Math.PI/4,w=sudut(a);q.push(V(R*Math.cos(a)*w*TD.A,tinggi(Math.abs(R),a)+.014,k*R*Math.sin(a)*w*TD.B))}G.add(ms(new T.TubeGeometry(new T.CatmullRomCurve3(q),48,.0085,6),pl))}
 // pintu yang terbuka tergulung di sisi kiri
 {const q=[];for(let i=0;i<=10;i++){const y=.06+i/10*.9,x=-TD.pintu[0]*Math.sqrt(1-(y/TD.pintu[1])**3)-.015;let z=1.4;for(let k=0;k<60;k++){z=1.4-k*.02;const a=Math.atan2(z/TD.B,x/TD.A),R=Math.hypot(z/TD.B,x/TD.A)/sudut(a);if(R<1&&tinggi(R,a)>=y)break}q.push(V(x,y,z+.02))}const r=ms(new T.TubeGeometry(new T.CatmullRomCurve3(q),20,.038,8),patch(new T.MeshStandardMaterial({color:warna,roughness:.7}),{key:'w'}));G.add(r);G.userData.gulung=r}
 const tl=bh('tali',{color:0xb9b6a4,roughness:.9});for(const[a,b]of[[1,1],[1,-1],[-1,1],[-1,-1]]){const c=new T.Mesh(new T.TubeGeometry(new T.LineCurve3(V(a*1.2,.725,b*1.0),V(a*1.95,-.12,b*1.75)),1,.004,4),tl);G.add(c)}
 G.add(ms(LT,bh('lantai',{color:0x2b3236,roughness:.8},{key:'l',fpars:BUMP,frag:{map_fragment:'{float k=kusut_(vWPos.xz*1.3)/.017;diffuseColor.rgb*=(.7+.4*k)*rips_(vWPos.xz);}'}}),0,TD.lantai,0));
 G.userData.m=m;G.userData.buka=buka;return G}
const kotak=(w,h,d,r=.03)=>{const g=new T.BoxGeometry(w,h,d,10,4,10),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),X=clamp(x,-w/2+r,w/2-r),Y=clamp(y,-h/2+r,h/2-r),Z=clamp(z,-d/2+r,d/2-r),l=Math.hypot(x-X,y-Y,z-Z)||1;if(l>r)p.setXYZ(i,X+(x-X)/l*r,Y+(y-Y)/l*r,Z+(z-Z)/l*r)}g.computeVertexNormals();return g};
const putar=(q,n=20)=>new T.LatheGeometry(q.map(a=>new T.Vector2(...a)),n);
export function isiTenda(){const G=new T.Group(),L=TD.lantai,I={g:G,botol:[],nasi:[],roti:[]};
 const kain={key:'k',fpars:BUMP,frag:{map_fragment:'{float k=kusut_(vWPos.xz*2.+vWPos.y)/.017;diffuseColor.rgb*=.72+.42*k;}',normal_fragment_maps:'{vec2 q=vWPos.xz*2.+vWPos.y*1.3,a=dFdx(q),b=dFdy(q);float h=kusut_(q);normal=bmp_(normal,vec2(kusut_(q+a)-h,kusut_(q+b)-h));}'}};
 // kasur dan kantong tidur di sisi belakang
 G.add(ms(kotak(2.0,.05,.66,.024),bh('kasur',{color:0x5c6f3c,roughness:.85},kain),0,L+.026,-.52));
 {const g=new T.PlaneGeometry(1.75,.56,46,18),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),e=1-Math.abs(y/.28)**3,f=smooth(.875,.8,Math.abs(x));p.setXYZ(i,x,e*f*(.052+.016*Math.sin(x*28)+noise(x*4,y*7)*.012),y*(1-.18*smooth(0,.8,-x)))}g.computeVertexNormals();const m=bh('sb',{color:0x274b63,roughness:.72,side:T.DoubleSide},{...kain,key:'k'});G.add(ms(g,m,-.06,L+.052,-.52));G.add(ms(kotak(.30,.10,.42,.045),bh('btl',{color:0xc9b38a,roughness:.9},kain),.84,L+.10,-.52))}
 // lampu gantung
 {const l=new T.Group();l.position.set(-.12,1.24,.02);l.add(ms(putar([[0,.06],[.036,.055],[.04,.035],[.04,.03]]),bh('hitam',{color:0x17191b,roughness:.6})));const e=new T.MeshStandardMaterial({color:0xfff0d0,emissive:0xffb566,emissiveIntensity:0,roughness:.5});I.lampu=e;const b=ms(putar([[.033,.03],[.042,.0],[.040,-.045],[.028,-.06],[0,-.062]]),e);b.castShadow=false;l.add(b);const c=new T.Mesh(new T.CylinderGeometry(.002,.002,.32,4),B.hitam);c.position.y=.21;l.add(c);G.add(l);I.gantung=l}
 // kompor gas kecil dan panci
 {const k=new T.Group();k.position.set(-.66,L,.20);k.rotation.y=.35;k.add(ms(kotak(.34,.018,.30,.006),bh('papan',{color:0x8f6d45,roughness:.85}),0,.01,0));k.add(ms(putar([[0,.02],[.05,.02],[.054,.03],[.054,.07],[.03,.088],[.012,.09],[.012,.108]]),bh('gas',{color:0xb03a22,roughness:.35,metalness:.4})));const mt=bh('logam',{color:0xaeb4b6,roughness:.32,metalness:.85});k.add(ms(putar([[.012,.105],[.032,.112],[.034,.124],[0,.126]]),mt));for(let i=0;i<3;i++){const a=i*2.094,q=ms(new T.BoxGeometry(.07,.005,.006),mt,Math.cos(a)*.035,.138,-Math.sin(a)*.035);q.rotation.y=a;k.add(q)}
  const pc=new T.Group();pc.position.y=.142;pc.add(ms(putar([[0,0],[.07,0],[.076,.008],[.078,.088],[.081,.09],[.075,.088],[.073,.01],[0,.008]],28),bh('panci',{color:0x8f969a,roughness:.3,metalness:.85,side:T.DoubleSide})));const tk=ms(new T.TorusGeometry(.05,.004,6,16,Math.PI),mt,-.11,.06,0);tk.rotation.z=Math.PI/2;pc.add(tk);const air=ms(new T.CircleGeometry(.073,24).rotateX(-Math.PI/2),bh('air',{color:0x2a3a3c,roughness:.08}),0,.062,0);pc.add(air);I.airPanci=air;k.add(pc);
  const f=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{uTime:U.uTime,k:{value:0}},vertexShader:'varying vec2 u;uniform float uTime,k;void main(){u=uv;vec3 p=position;p.xz*=1.+.10*sin(uTime*23.+uv.x*31.)*uv.y;p.y*=k*(.9+.15*sin(uTime*17.+uv.x*50.));gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying vec2 u;uniform float k;void main(){float s=.55+.45*sin(u.x*75.4);gl_FragColor=vec4(mix(vec3(.10,.38,1.3),vec3(1.0,.5,.18),u.y*u.y*.6)*(1.-u.y)*s*2.2*k,1.);}'});const fl=new T.Mesh(new T.CylinderGeometry(.05,.026,.03,36,1,true).translate(0,.015,0),f);fl.position.y=.122;k.add(fl);I.api=f.uniforms.k;I.apiO=fl;
  // uap air mendidih
  const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const a=new Float32Array(9);for(let i=0;i<9;i++)a[i]=i/9;g.setAttribute('a',new T.InstancedBufferAttribute(a,1));g.instanceCount=9;const u=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...U,k:{value:0}},vertexShader:'attribute float a;uniform float uTime;varying vec2 u;varying float s,t;void main(){t=fract(a+uTime*.23);s=a*7.;vec4 q=modelViewMatrix*vec4(sin(a*40.+t*3.)*.035*(1.+t),t*.50,cos(a*31.+t*2.)*.03,1.);u=position.xy;q.xy+=position.xy*(.03+.10*t);gl_Position=projectionMatrix*q;}',fragmentShader:COMMON+'uniform sampler2D tAmb;uniform float k;varying vec2 u;varying float s,t;void main(){float n=texture2D(tNoise,u*.16+s).r;float a=smoothstep(1.,.1,length(u)+(.5-n)*.8)*smoothstep(0.,.15,t)*(1.-t)*.30*k;vec3 c=textureLod(tAmb,vec2(.3,.9),0.).rgb*.7+vec3(1.,.72,.42)*.10;gl_FragColor=vec4(c,a);}'});const uo=new T.Mesh(g,u);uo.frustumCulled=false;uo.position.y=.21;uo.renderOrder=8;k.add(uo);I.uap=u.uniforms.k;I.uapO=uo;
  const cg=ms(putar([[0,.002],[.030,.002],[.036,.07],[.038,.072],[.034,.07],[.028,.008],[0,.008]]),bh('cangkir',{color:0x2f6f62,roughness:.4,side:T.DoubleSide}),-.02,.0,.24);k.add(cg);G.add(k)}
 // bekal: jumlahnya mengikuti isi ransel
 {const bt=putar([[0,0],[.032,.002],[.036,.02],[.036,.12],[.032,.15],[.036,.165],[.034,.19],[.014,.215],[.014,.225]]),tp=putar([[.0165,.222],[.0165,.242],[0,.243]]),mb=bh('botol',{color:0x9fc7d4,roughness:.12,transparent:true,opacity:.62}),mt=bh('tutup',{color:0x1f62a8,roughness:.5});for(let i=0;i<8;i++){const o=new T.Group();o.add(ms(bt,mb),ms(tp,mt));o.position.set(-1.24+(i/4|0)*.10,L,-.12+(i%4)*.095);G.add(o);I.botol.push(o)}
  const ng=new T.ConeGeometry(.085,.095,4,3);{const p=ng.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setX(i,p.getX(i)*(1+noise(i,2)*.08));p.setY(i,Math.min(y,.03))}ng.computeVertexNormals()}const mn=bh('nasi',{color:0xa9793f,roughness:.8},kain);for(let i=0;i<6;i++){const o=ms(ng,mn,-1.12+(i%3)*.14,L+.048,.48+(i/3|0)*.13);o.rotation.y=i*.7+.6;G.add(o);I.nasi.push(o)}
  const rg=kotak(.10,.05,.07,.022),mr=bh('roti',{color:0xc08a3c,roughness:.45},kain);for(let i=0;i<6;i++){const o=ms(rg,mr,-.62+(i%2)*.12,L+.026+(i/4|0)*.05,.56+((i>>1)%2)*.10);o.rotation.y=i*.35;G.add(o);I.roti.push(o)}
  const p3=new T.Group();p3.add(ms(kotak(.18,.10,.13,.02),bh('p3k',{color:0xb8301f,roughness:.6})),ms(new T.BoxGeometry(.06,.012,.018),bh('putih',{color:0xf0ede4,roughness:.7}),0,.051,0),ms(new T.BoxGeometry(.018,.012,.06),B.putih,0,.051,0));p3.position.set(.98,L+.05,.42);p3.rotation.y=.9;G.add(p3);I.p3k=p3}
 return I}
export function cahayaDalam(c,siang,buka){/* siang: cahaya tersaring kain, malam: gelap */dalam.value.set(c).lerp(new T.Color(1,1,1),.55).multiplyScalar(lerp(.16,1.0+.25*buka,siang))}
// Perataan medan otomatis di bawah tenda pada tanah miring + pengembalian saat tenda dibongkar.
export function ratakanTanahTenda(W,t){if(!W?.H)return()=>{};
 const half=SIZE/2,c=Math.cos(t.yaw),s=Math.sin(t.yaw),A=TD.A*1.16,B_=TD.B*1.16;
 // cek apakah area sekitar tenda cukup miring atau ada gundukan di atas lantai tenda
 let lo=1e9,hi=-1e9;
 for(let k=0;k<12;k++){const a=k*.5236,lx=Math.cos(a)*A,lz=Math.sin(a)*B_,h_=W.h(t.x+lx*c+lz*s,t.z-lx*s+lz*c);lo=Math.min(lo,h_);hi=Math.max(hi,h_)}
 const miring=hi-lo>.06||hi>t.y-.02;
 const oldH=new Map,oldN=new Map,oldTR=new Map;
 const br=W.bridge;
 if(miring){
  const R=6.4,i0=Math.max(2,(t.x-R+half)/CELL|0),i1=Math.min(N-3,(t.x+R+half)/CELL|0),j0=Math.max(2,(t.z-R+half)/CELL|0),j1=Math.min(N-3,(t.z+R+half)/CELL|0);
  const tgt=t.y-.045;
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
   const q=j*N+i,wx=(i+.5)*CELL-half,wz=(j+.5)*CELL-half;
   if(br&&Math.hypot(wx-br.x,wz-br.z)<br.L+4.2)continue;
   const dx=wx-t.x,dz=wz-t.z,lx=dx*c-dz*s,lz=dx*s+dz*c;
   const rn=Math.pow((lx/A)**4+(lz/B_)**4,.25),dOut=Math.max(0,(rn-1)*1.45);
   if(dOut>5.2)continue;
   const h0=W.H[q];
   // sisi atas lereng (lebih tinggi dari tapak tenda) dipotong rata; sisi bawah dibiarkan miring agar ditopang undakan tanah
   if(h0<=tgt)continue;
   let w=1-smooth(2.1,5.2,dOut);
   if(dOut>.75&&W.TD)w*=smooth(.45,1.75,W.TD[q]);
   if(w<.005)continue;
   oldH.set(q,h0);
   W.H[q]=lerp(h0,tgt,w);
  }
  if(oldH.size){
   const K=new Set;
   for(const q of oldH.keys())for(const d of[0,1,-1,N,-N])K.add(q+d);
   for(const q of K){
    if(q<N||q>=N*(N-1))continue;
    oldN.set(q,[W.nrm[q*4],W.nrm[q*4+1],W.nrm[q*4+2]]);
    const gx=(W.H[q+1]-W.H[q-1])/(2*CELL),gz=(W.H[q+N]-W.H[q-N])/(2*CELL),l=1/Math.hypot(gx,1,gz);
    W.nrm[q*4]=(-gx*l*.5+.5)*255;W.nrm[q*4+1]=l*255;W.nrm[q*4+2]=(-gz*l*.5+.5)*255;
   }
   if(U.tH.value)U.tH.value.needsUpdate=true;
   if(U.tN.value)U.tN.value.needsUpdate=true;
  }
 }
 // tekstur tanah padat di bawah tapak & sekitar undakan
 if(W.TR){
  const ct=SIZE/TN,Rt=3.4,ti0=Math.max(0,(t.x-Rt+half)/ct|0),ti1=Math.min(TN-1,(t.x+Rt+half)/ct|0),tj0=Math.max(0,(t.z-Rt+half)/ct|0),tj1=Math.min(TN-1,(t.z+Rt+half)/ct|0);
  for(let j=tj0;j<=tj1;j++)for(let i=ti0;i<=ti1;i++){
   const wx=(i+.5)*ct-half,wz=(j+.5)*ct-half,dx=wx-t.x,dz=wz-t.z,lx=dx*c-dz*s,lz=dx*s+dz*c;
   const rn=Math.pow((lx/A)**4+(lz/B_)**4,.25),n_=noise(wx*.7+t.x,wz*.7+t.z)*.16;
   const w=smooth(1.75,1.02,rn+n_);
   if(w<.02)continue;
   const q=(j*TN+i)*2,v0=W.TR[q],nv=Math.max(v0,Math.round(lerp(v0,235,w)));
   if(nv!==v0){oldTR.set(q,v0);W.TR[q]=nv}
  }
  if(oldTR.size&&U.tTrail.value)U.tTrail.value.needsUpdate=true;
 }
 return()=>{
  if(oldH.size){for(const[q,v]of oldH)W.H[q]=v;for(const[q,n_]of oldN){W.nrm[q*4]=n_[0];W.nrm[q*4+1]=n_[1];W.nrm[q*4+2]=n_[2]}if(U.tH.value)U.tH.value.needsUpdate=true;if(U.tN.value)U.tN.value.needsUpdate=true}
  if(oldTR.size){for(const[q,v]of oldTR)W.TR[q]=v;if(U.tTrail.value)U.tTrail.value.needsUpdate=true}
 };
}
// Undakan tanah bertingkat di tanah miring: tapak tenda rata dan sisi lereng ditopang 2-5 tingkat undakan tanah sampai menyatu ke tanah.
let TNH=null,TNH_D=null;
export function alasTenda(t,h){
 const n=48,c=Math.cos(t.yaw),s=Math.sin(t.yaw);
 const W_=(x,z)=>h(t.x+x*c+z*s,t.z-x*s+z*c)-t.y;
 let lo=0;const R=[];
 for(let i=0;i<=n;i++){
  const a=i/n*Math.PI*2,q=sudut(a)*1.16,k=1+noise(Math.cos(a)*2.3+t.x,Math.sin(a)*2.3+t.z)*.045;
  const x=Math.cos(a)*q*TD.A*k,z=Math.sin(a)*q*TD.B*k;
  const g0=W_(x,z),g1=W_(x*1.22,z*1.22),g=Math.min(g0,g1);
  lo=Math.min(lo,g);
  R.push({a,x,z,q:q*k,g0,g});
 }
 R[n]={...R[0],a:Math.PI*2};
 if(lo>-.06)return null;
 const drop=-lo,steps=clamp(Math.round(drop/.24),2,5);
 TNH??=patch(new T.MeshStandardMaterial({color:0x5e4c39,roughness:.95}),{key:'alas_tnh',fpars:BUMP,frag:{map_fragment:'{vec4 a=texture2D(tNoise,vWPos.xz*.42),b=texture2D(tNoise,vWPos.xz*2.6),d=texture2D(tNoise,vWPos.xz*7.5);diffuseColor.rgb*=(.58+.56*a.r)*(.76+.46*b.g)*(.88+.24*d.b);}',normal_fragment_maps:'{vec2 q=vWPos.xz*2.3,a=dFdx(q),b=dFdy(q);float h=texture2D(tNoise,q).r*.034;normal=bmp_(normal,vec2(texture2D(tNoise,q+a).r*.034-h,texture2D(tNoise,q+b).r*.034-h));}'}});
 TNH_D??=patch(new T.MeshStandardMaterial({color:0x473828,roughness:.97}),{key:'alas_tbd',fpars:BUMP,frag:{map_fragment:'{vec4 a=texture2D(tNoise,vWPos.xz*.55+vWPos.y*.9),b=texture2D(tNoise,vec2(vWPos.x+vWPos.z,vWPos.y*2.4)*1.9);diffuseColor.rgb*=(.54+.58*a.r)*(.74+.48*b.g);}',normal_fragment_maps:'{vec2 q=vec2(vWPos.x+vWPos.z,vWPos.y*1.8)*2.5,a=dFdx(q),b=dFdy(q);float h=texture2D(tNoise,q).r*.048;normal=bmp_(normal,vec2(texture2D(tNoise,q+a).r*.048-h,texture2D(tNoise,q+b).r*.048-h));}'}});
 const G=new T.Group(),mk=(P,I,U_,m)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(U_,2));g.setIndex(I);g.computeVertexNormals();const o=ms(g,m);G.add(o)};
 // 1. Tapak tanah datar utama di bawah lantai tenda
 {const P=[0,-.015,0],U_=[0,0],I=[];R.forEach(({x,z},i)=>{P.push(x,-.015,z);U_.push(x,z);if(i<n)I.push(0,i+2,i+1)});mk(P,I,U_,TNH)}
 // 2. Bangun profil bertingkat (riser tebing tanah + tread pijakan tanah) per sudut keliling
 const prof=R.map(({a,x,z,q,g},i)=>{
  const dep=Math.max(0,-g),m_=.025+Math.min(.15,dep*.11);
  const rings=[[1,-.015]]; // [scale, y]
  let sc=1,yCur=-.015;
  for(let st=0;st<steps;st++){
   const f=(st+1)/steps,fPrev=st/steps;
   const scOut=sc+m_*(.32+f*.14),scTread=scOut+m_*(.75+.15*(1-f));
   const gEdge=W_(x*scTread,z*scTread);
   const yTarget=st==steps-1?Math.min(gEdge-.18,yCur-.08):lerp(-.015,Math.min(gEdge-.03,-.04),f);
   const jitter=noise(Math.cos(a)*4.1+st*2.7+t.x,Math.sin(a)*4.1+t.z);
   const yStep=Math.min(yCur-.02,yTarget+jitter*.012);
   // riser: turun curam dari (sc, yCur) ke (sR, yStep)
   const sR=Math.max(sc+.006,scOut+jitter*.006);
   rings.push([sR,yStep]);
   // tread: pijakan datar keluar dari (sR, yStep) ke (sT, yStep - 0.015) kecuali tingkat terakhir yang menancap tanah
   if(st<steps-1){
    const sT=Math.max(sR+.012,scTread+jitter*.008),yTread=yStep-.015;
    rings.push([sT,yTread]);
    sc=sT;yCur=yTread;
   }else{sc=sR;yCur=yStep}
  }
  return{x,z,q,rings};
 });
 prof[n]=prof[0];
 // 3. Mesh pijakan datar (tread) dan tebing tanah (riser) dipisah materialnya agar garis undakan tegas & alami
 const P_t=[],U_t=[],I_t=[],P_r=[],U_r=[],I_r=[];
 const segs=prof[0].rings.length-1;
 let accL=0;const Ls=[0];
 for(let i=1;i<=n;i++){accL+=Math.hypot(R[i].x-R[i-1].x,R[i].z-R[i-1].z);Ls.push(accL)}
 for(let sg=0;sg<segs;sg++){
  const isRiser=sg%2===0;
  const P=isRiser?P_r:P_t,U_=isRiser?U_r:U_t,I=isRiser?I_r:I_t;
  const base=P.length/3;
  for(let i=0;i<=n;i++){
   const pr=prof[i],[s0,y0]=pr.rings[sg],[s1,y1]=pr.rings[sg+1];
   P.push(pr.x*s0,y0,pr.z*s0,pr.x*s1,y1,pr.z*s1);
   if(isRiser)U_.push(Ls[i]/1.2,y0/1.2,Ls[i]/1.2,y1/1.2);
   else U_.push(pr.x*s0,pr.z*s0,pr.x*s1,pr.z*s1);
   if(i<n){const a=base+i*2,b=a+2;I.push(a,b,a+1,b,b+1,a+1)}
  }
 }
 if(I_r.length)mk(P_r,I_r,U_r,TNH_D);
 if(I_t.length)mk(P_t,I_t,U_t,TNH);
 // 4. Fungsi tinggi permukaan undakan untuk pijakan pemain (O(1) lookup)
 G.userData.tinggi=(wx,wz)=>{
  const dx=wx-t.x,dz=wz-t.z;if(dx*dx+dz*dz>22)return null;
  const lx=dx*c-dz*s,lz=dx*s+dz*c;
  const ang=(Math.atan2(lz/TD.B,lx/TD.A)+Math.PI*2)%(Math.PI*2);
  const idx=Math.round(ang/(Math.PI*2)*n)%n,pr=prof[idx];
  const rBase=Math.hypot(pr.x,pr.z)||1,rNow=Math.hypot(lx,lz),sc=rNow/rBase;
  const rg=pr.rings,scMax=rg[rg.length-1][0];
  if(sc>scMax)return null;
  if(sc<=1)return t.y-.015;
  for(let k=0;k<rg.length-1;k++){
   const[s0,y0]=rg[k],[s1,y1]=rg[k+1];
   if(sc<=s1){const f=clamp((sc-s0)/Math.max(1e-4,s1-s0));return t.y+lerp(y0,y1,f)}
  }
  return null;
 };
 G.position.set(t.x,t.y,t.z);G.rotation.y=t.yaw;return G}
