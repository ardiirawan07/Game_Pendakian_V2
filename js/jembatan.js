// Jembatan kayu pendakian: tiga batang utama menumpu di kedua tebing, kuda-kuda penyangga berdiri di dasar parit,
// lantai papan, pegangan kayu di satu sisi dan tali di sisi lain. Semua kaki dihitung dari tinggi tanah, jadi tidak ada yang menggantung.
import * as T from 'three';
import {patch,BUMP} from './gfx.js';
import {rng,noise,lerp,clamp} from './util.js';
import {Kit,box,cyl,MATS as X} from './build.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI=Math.PI;
export const LJ=7.5;// setengah panjang lantai
// tinggi lantai terhadap b.y; sedikit melendut di tengah
export const lantai=s=>.055-.075*Math.max(0,1-(s/LJ)**2);
let MT=null;function bahan(){if(MT)return MT;/* lumut di sisi atas, basah gelap di bawah, serat memutih karena cuaca */
 const LM=`{vec3 n_=normalize(cross(dFdx(vWPos),dFdy(vWPos)));if(dot(n_,cameraPosition-vWPos)<0.)n_=-n_;vec4 a=texture2D(tNoise,vWPos.xz*.42+vWPos.y*.3),b=texture2D(tNoise,vWPos.xz*2.3+vWPos.y*1.7);float l=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(l)*vec3(1.10,1.04,.95),.35*a.b)*(.62+.62*b.r);float m=smoothstep(.52,.78,a.r*.55+b.g*.45+n_.y*.10);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.040,.058,.014),vec3(.105,.130,.030),b.b),m*KM);}`;
 const mk=(o,k,km)=>patch(new T.MeshStandardMaterial(o),{key:'jb'+k,frag:{map_fragment:'#include <map_fragment>\n'+LM.replace('KM',km)}});
 const w=X.wood,b=X.bark;
 MT={papan:mk({map:w.map,bumpMap:w.bumpMap,bumpScale:2.6,color:0xa89a86,roughness:.9},'p','.38'),
  gelap:mk({map:w.map,bumpMap:w.bumpMap,bumpScale:2.6,color:0x7d6a55,roughness:.92},'g','.5'),
  kulit:mk({map:b.map,normalMap:b.normalMap,color:0xb0a08c,roughness:.95},'k','.6'),
  /* penampang gergajian: lingkar tahun dan retak menjari */
  ujung:patch(new T.MeshStandardMaterial({roughness:.9}),{key:'jbu',vpars:'varying vec2 vUj;',vert:'vUj=uv*2.-1.;',fpars:'varying vec2 vUj;',frag:{map_fragment:'{float a=atan(vUj.y,vUj.x),n=texture2D(tNoise,vUj*.35+vWPos.xz*.1).r,r=length(vUj)*(1.+.10*(n-.5));float c=.5+.5*sin(r*46.+n*5.);vec3 k=mix(vec3(.27,.185,.105),vec3(.40,.295,.180),c)*(.75+.4*n);k*=1.-.45*smoothstep(.75,.9,r);k=mix(k,vec3(.075,.052,.036),smoothstep(.88,.93,r));float t=abs(fract(a*.955+n*.35)-.5);k*=1.-.75*smoothstep(.035,.0,t*r)*step(.12,r)*step(r,.85);diffuseColor.rgb=mix(k,k*vec3(.45,.50,.36),smoothstep(.5,.75,texture2D(tNoise,vWPos.xz*1.3+vWPos.y).g)*.6);}'}}),
  tali:patch(new T.MeshStandardMaterial({color:0x9a8358,roughness:.95}),{key:'jbt',fpars:BUMP+'float hT_=0.;',frag:{map_fragment:'#include <map_fragment>\n{float u=dot(vWPos,vec3(1.,1.,1.));hT_=sin(u*330.);diffuseColor.rgb*=(.72+.28*hT_)*(.7+.6*texture2D(tNoise,vWPos.xz*3.).r);}'}})};return MT}
// batang alami dari P ke Q: meruncing, sedikit bengkok, dengan bonggol cabang
export function batang(k,m,P,Q,r0,r1,sd,o={}){const d=V().subVectors(Q,P),l=d.length(),n=Math.max(3,Math.ceil(l/(o.st||.45))),sg=o.sg||11,g=new T.CylinderGeometry(1,1,1,sg,n,true),p=g.attributes.position,u=g.attributes.uv,bk=o.bk??.012,q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.clone().normalize());
 for(let i=0;i<p.count;i++){const t=p.getY(i)+.5,a=Math.atan2(p.getZ(i),p.getX(i)),kn=.10*noise(Math.cos(a)*1.6+sd,t*l*1.1+Math.sin(a)*1.6)+.05*noise(Math.cos(a)*4+sd,t*l*3+Math.sin(a)*4),r=lerp(r0,r1,t)*(1+kn),f=Math.sin(t*PI),v=V(Math.cos(a)*r+noise(t*l*.5+sd,2)*bk*l*f,(t-.5)*l,Math.sin(a)*r+noise(t*l*.5+sd,7)*bk*l*f);if(o.lentur)v.applyQuaternion(q);else v.applyQuaternion(q);v.add(P).addScaledVector(d,.5);if(o.lentur)v.y+=o.lentur(v);p.setXYZ(i,v.x,v.y,v.z);u.setXY(i,u.getX(i)*Math.max(1,Math.round(r0*8)),t*l*.9+sd)}
 g.computeVertexNormals();/* sambungan sisi: samakan normal supaya tidak ada garis */{const N=g.attributes.normal;for(let j=0;j<=n;j++){const a=j*(sg+1),b=a+sg,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),h=Math.hypot(x,y,z)||1;N.setXYZ(a,x/h,y/h,z/h);N.setXYZ(b,x/h,y/h,z/h)}}k.add(m,g);
 if(o.ujung!==0){const dn=d.clone().normalize();for(const[c,e,r]of[[P,-1,r0],[Q,1,r1]]){const h=new T.CircleGeometry(r*1.03,sg+3);h.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,0,1),dn.clone().multiplyScalar(e)));const y=o.lentur?o.lentur(c):0;h.translate(c.x+dn.x*e*.004,c.y+y+dn.y*e*.004,c.z+dn.z*e*.004);k.add(bahan().ujung,h)}}}
// lilitan tali di sekeliling sumbu
export function lilit(k,p,ax,r,n=4,sd=0){const q=new T.Quaternion().setFromUnitVectors(V(0,0,1),ax.clone().normalize());for(let i=0;i<n;i++){const g=new T.TorusGeometry(r+.004*(i%2),.0088,4,11);g.rotateX(.10*Math.sin(i*2+sd));g.translate(0,0,(i-(n-1)/2)*.0165);g.applyQuaternion(q);g.translate(p.x,p.y,p.z);k.add(bahan().tali,g)}}
export const tali=(k,P,r=.011,n=26)=>k.add(bahan().tali,new T.TubeGeometry(new T.CatmullRomCurve3(P),n,r,4));
export function jembatan(W,A,papanNama){const b=W.bridge,m=bahan(),k=new Kit(),r=rng(W.M.seed+311),h=(a,s)=>W.h(b.x+b.uz*a+b.ux*s,b.z-b.ux*a+b.uz*s)-b.y,L=LJ;
 // ---- batang utama: ujungnya tertanam di tanah tebing
 const Rb=[.165,.185,.160],Xb=[-.34,.01,.35],lt=v=>lantai(v.z)-.055;for(let i=0;i<3;i++){const e=i%2?1:-1,R=Rb[i],y=-.012-R,l=L+.35+.25*r();batang(k,m.kulit,V(Xb[i]-.02*e,y,-l*e),V(Xb[i]+.02*e,y,l*e),R*1.06,R*.90,i*5.3+2,{lentur:lt,st:.75,sg:12,bk:.0035});/* bekas cabang */for(let j=0;j<4;j++){const s=(r()*2-1)*(L-2),a=(i-1)*1.2+(r()-.5),P=V(Xb[i]+Math.sin(a)*R*.8,y+lt({z:s})-Math.abs(Math.cos(a))*R*.5,s);if(i!=1)batang(k,m.kulit,P,P.clone().add(V((i-1)*.10,-.03,.05*(r()-.5))),.042,.030,j+i*9,{sg:7})}}
 // ---- landasan: susunan batu kali dan balok melintang di tiap tebing
 for(const e of[-1,1]){for(const[s,w,rr]of[[L-.15,1.75,.12],[L-1.0,1.9,.13]]){const y=-.012-.37-rr*.55;batang(k,m.kulit,V(-w/2,y,e*s),V(w/2,y,e*s+.04),rr,rr*.9,s*3+e,{sg:10})}
  /* batu penahan di bawah ujung */for(let i=0;i<13;i++){const s=L-1.35-(i%3)*.34-r()*.12,a=-1.15+(i/12)*2.3+(r()-.5)*.12,g=bongkah(r),z=.20+r()*.13;batu(k,A,g,a,Math.min(h(a,e*s)+z*.25,-.50),e*s,z,r)}
  /* undakan masuk ke lantai */const y0=h(0,e*(L+.42));batang(k,m.kulit,V(-.72,y0-.02,e*(L+.30)),V(.70,y0-.02,e*(L+.34)),.085,.078,e*7+3,{sg:9});for(const a of[-.62,.60])batang(k,m.gelap,V(a,y0-.35,e*(L+.42)),V(a,y0+.10,e*(L+.42)),.026,.024,a*9,{sg:7})}
 // ---- kuda-kuda penyangga dari dasar parit
 const SP=[-2.35,2.35];for(const s of SP){const yc=lt({z:s})-.012-.36-.105,kk=[];batang(k,m.kulit,V(-.98,yc,s-.02),V(.96,yc,s+.03),.108,.098,s*3+1,{sg:11});for(const e of[-1,1]){const xb=e*.98,yb=h(xb,s)-.45,P=V(xb,yb,s+.03*e),Q=V(e*.60,yc+.16,s+.015);batang(k,m.kulit,P,Q,.100,.082,s+e*4,{sg:10});kk.push([P,Q]);lilit(k,V(e*.62,yc,s),V(1,0,0),.128,5,e);lilit(k,V(e*.625,yc-.02,s),V(e*.38,-1.4,0),.112,4,e+1);
   for(let i=0;i<6;i++){const a=i*1.05+s,z=.13+r()*.13,g=bongkah(r),x=xb+Math.cos(a)*.27,q=s+Math.sin(a)*.27;batu(k,A,g,x,h(x,q)+z*.18,q,z,r)}}
  /* silang */const at=(j,t)=>kk[j][0].clone().lerp(kk[j][1],t),T0=.30,T1=.86;for(const f of[-1,1]){const P=at(f<0?0:1,T0),Q=at(f<0?1:0,T1);P.z+=f*.105;Q.z+=f*.105;const d=Q.clone().sub(P).normalize();P.addScaledVector(d,-.16);Q.addScaledVector(d,.16);batang(k,m.gelap,P,Q,.052,.046,s+f*6,{sg:8});for(const c of[P.clone().addScaledVector(d,.16),Q.clone().addScaledVector(d,-.16)])lilit(k,c,V(0,1,0),.118,3,f)}
  /* skur miring ke arah tebing */for(const e of[-1,1]){const g=Math.sign(s),z1=s+g*1.55;batang(k,m.gelap,at(e<0?0:1,.62).add(V(0,0,g*.05)),V(e*.44,lt({z:z1})-.30,z1),.050,.044,s*2+e,{sg:8})}}
 // ---- lantai papan: lebar, panjang, dan kemiringan tiap papan berbeda
 {let s=-L,i=0;const paku=X.dark;while(s<L-.05){const w=.135+r()*.075,g=.010+r()*.018,l=1.10+r()*.16,c=s+w/2,rusak=i>8&&i%23==11,y=lantai(c)-.024+(r()-.5)*.007,ox=(r()-.5)*.07,ll=rusak?l*.62:l,ex=rusak?(r()<.5?-1:1)*l*.19:0,t=.040+r()*.012,p=papan(ll,w,t,i*1.7,rusak);p.rotateY((r()-.5)*.055);p.rotateZ((r()-.5)*.018);p.rotateX((r()-.5)*.035);p.translate(ox+ex,y,c);k.add(i%5==2?m.gelap:m.papan,p);
   for(const a of[-.34,.35]){if(rusak&&Math.sign(a)!=Math.sign(ex))continue;const q=new T.CylinderGeometry(.0085,.0085,.008,6);q.translate(a+(r()-.5)*.03,y+t/2+.004,c+(r()-.5)*.03);k.add(paku,q)}s+=w+g;i++}
  /* balok tepi pengunci papan */for(const e of[-1,1])for(let j=0;j<3;j++){const s0=-L+.25+j*(2*L-.5)/3,s1=s0+(2*L-.5)/3+.12;batang(k,m.kulit,V(e*.515,.055,s0),V(e*.515,.050,s1),.044,.037,j*3+e*5,{sg:8,lentur:lt})}}
 // ---- pegangan
 const SS=[-L+.15,-4.9,-2.35,0,2.35,4.9,L-.15],puncak={};for(const e of[-1,1])for(const[i,s]of SS.entries()){const x=e*.665,y0=Math.abs(s)>5.5?h(x,s)-.55:lt({z:s})-.50,t=1.02+.05*r(),hx=x+e*(.03+.03*r());batang(k,m.kulit,V(x,y0,s),V(hx,t+lt({z:s}),s+(r()-.5)*.05),.050,.040,i*2.1+e*3,{sg:9});puncak[e+','+i]=V(hx,t+lt({z:s})-.09,s);lilit(k,V(x*.985,-.13+lt({z:s}),s),V(0,1,0),.062,4,i);
   if(Math.abs(s)<5.5){/* balok pengikat tiang ke batang utama */if(e>0)batang(k,m.gelap,V(-.80,-.40+lt({z:s}),s+.075),V(.80,-.40+lt({z:s}),s+.075),.044,.040,i+30,{sg:8})}}
 /* sisi kanan: batang kayu bersambung, ditopang tali tengah */for(let i=0;i<6;i++){const a=puncak['1,'+i].clone(),c=puncak['1,'+(i+1)].clone(),d=c.clone().sub(a).normalize();a.addScaledVector(d,-.16);c.addScaledVector(d,.16);a.x-=.055;c.x-=.055;a.y+=i%2?.035:-.02;c.y+=i%2?.035:-.02;batang(k,m.papan,a,c,.036,.031,i*4+60,{sg:9,bk:.007})}
 for(let i=0;i<7;i++){const p=puncak['1,'+i];lilit(k,V(p.x-.028,p.y+.005,p.z),V(.25,.3,1),.068,5,i)}
 /* sisi kiri: dua tali kendur dengan simpul di tiap tiang */for(const dy of[0,-.42]){const P=[];for(let i=0;i<7;i++){const p=puncak['-1,'+i];P.push(V(p.x+.045,p.y+dy,p.z));if(i<6){const q=puncak['-1,'+(i+1)],l=.10+.05*r();P.push(V((p.x+q.x)/2+.045,(p.y+q.y)/2+dy-l,(p.z+q.z)/2))}lilit(k,V(p.x,p.y+dy,p.z),V(0,1,0),.052,3,i)}tali(k,P,.0125,60)}
 {const P=[];for(let i=0;i<7;i++){const p=puncak['1,'+i];P.push(V(p.x-.045,p.y-.45,p.z));if(i<6){const q=puncak['1,'+(i+1)];P.push(V((p.x+q.x)/2-.045,(p.y+q.y)/2-.45-.09,(p.z+q.z)/2))}lilit(k,V(p.x,p.y-.45,p.z),V(0,1,0),.052,3,i)}tali(k,P,.0125,60)}
 /* tali jangkar dari tiang ujung ke patok di tanah */for(const e of[-1,1])for(const f of[-1,1]){const p=puncak[e+','+(f<0?0:6)],s=f*(L+1.25),x=e*1.05,y=h(x,s);batang(k,m.gelap,V(x+e*.06,y-.35,s+f*.05),V(x-e*.02,y+.20,s-f*.04),.030,.026,e*3+f,{sg:7});tali(k,[p.clone(),p.clone().lerp(V(x,y+.13,s),.5).add(V(0,-.03,0)),V(x,y+.13,s)],.010,10);lilit(k,V(x,y+.13,s),V(0,1,0),.034,3,e)}
 k.out();const g=k.obj;/* paku dan lilitan tali terlalu kecil untuk membuat bayangan */for(const o of g.children)if(o.material==X.dark)o.castShadow=false;g.position.set(b.x,b.y,b.z);g.rotation.y=Math.atan2(b.ux,b.uz);
 for(const f of[-1,1]){const s=f*(L+1.75),x=-f*1.25,o=papanNama();o.position.set(x,h(x,s),s);o.rotation.y=(f<0?PI:0)+f*-.18*-1;g.add(o)}
 return g}
// papan dengan tepi aus; yang rusak ujungnya patah bergerigi
function papan(l,w,t,sd,rusak){const n=6,g=new T.BoxGeometry(l,t,w,n,1,2),p=g.attributes.position,u=g.attributes.uv,N=g.attributes.normal;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(rusak&&Math.abs(x)>l/2-.01)x+=Math.sign(x)*.09*noise(z*38+sd,y*9);const e=Math.abs(z)>w/2-.005;z+=noise(x*2.6+sd,Math.sign(z)*3)*.010;y+=noise(x*1.6+sd,z*4)*.006-(e&&y>0?.006:0);p.setXYZ(i,x,y,z);const a=Math.abs(N.getX(i))>.5;u.setXY(i,(a?z:x)*.5+sd*.37,(Math.abs(N.getY(i))>.5?z:y)*1.1+sd*.61)}g.computeVertexNormals();return g}
// batu kecil: bola kasar 100-an segitiga, cukup untuk ukuran segini
function bongkah(r){const g=new T.SphereGeometry(1,9,7),p=g.attributes.position,u=g.attributes.uv,a=r()*90;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),f=1+.42*noise(x*1.5+a,z*1.5+y)+.16*noise(x*3.7+a,y*3.7+z);p.setXYZ(i,x*f,y*f*.78,z*f*.9);u.setXY(i,u.getX(i)*1.2+a,u.getY(i)*.6)}g.computeVertexNormals();return g}
function batu(k,A,g,x,y,z,s,r){g.computeBoundingBox();const c=g.boundingBox.getCenter(V()),d=g.boundingBox.getSize(V());g.translate(-c.x,-c.y,-c.z);const q=s*2/Math.max(d.x,d.y,d.z);g.scale(q*1.1,q*.85,q);g.rotateY(r()*6.3);g.rotateX((r()-.5)*.5);g.translate(x,y,z);k.add(A.rockMat,g)}
