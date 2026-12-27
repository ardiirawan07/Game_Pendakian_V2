// Pendaki: badan dari medan jarak (SDF) -> surface nets -> skinning, animasi prosedural dengan IK kaki
import * as T from 'three';
import {mergeGeometries} from '../lib/addons/utils/BufferGeometryUtils.js';
import {patch,BUMP,BAYANG} from './gfx.js';
import {noise,clamp,lerp,smooth,damp} from './util.js';
import {ORANG,muatOrang,bahanKepala,bahanRambut,bahanTangan} from './orang.js';
import {BAJU,BAJU_V,BAJU_F,bentukPonco,ponco_} from './baju.js';
const H=Math.hypot,mn=Math.min,mx=Math.max;
const su=(a,b,k)=>{const h=mx(k-Math.abs(a-b),0)/k;return mn(a,b)-h*h*k*.25},ss=(a,b,k)=>-su(-a,b,k);
const el=(x,y,z,cx,cy,cz,a,b,c)=>{x-=cx;y-=cy;z-=cz;const k0=H(x/a,y/b,z/c),k1=H(x/a/a,y/b/b,z/c/c);return k0<1e-4?-mn(a,b,c):k0*(k0-1)/k1};
const cap=(x,y,z,a,b,r1,r2)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],t=clamp((px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz));return H(px-bx*t,py-by*t,pz-bz*t)-lerp(r1,r2,t)};
const box=(x,y,z,cx,cy,cz,a,b,c,r)=>{const X=Math.abs(x-cx)-a+r,Y=Math.abs(y-cy)-b+r,Z=Math.abs(z-cz)-c+r;return H(mx(X,0),mx(Y,0),mx(Z,0))+mn(mx(X,Y,Z),0)-r};
const J={hip:[.095,.93,0],knee:[.105,.505,.012],ank:[.108,.09,-.02],sh:[.168,1.420,-.015],elb:[.262,1.165,-.03],wri:[.300,.925,.03]};
function nets(f,b,c){const nx=Math.ceil((b[3]-b[0])/c)+1,ny=Math.ceil((b[4]-b[1])/c)+1,nz=Math.ceil((b[5]-b[2])/c)+1,D=new Float32Array(nx*ny*nz);let q=0;for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)D[q++]=f(b[0]+i*c,b[1]+j*c,b[2]+k*c);
 const id=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[],sx=1,sy=nx,sz=nx*ny;for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const o=k*sz+j*sy+i;let m=0,X=0,Y=0,Z=0,n=0;const v=[D[o],D[o+1],D[o+sy],D[o+sy+1],D[o+sz],D[o+sz+1],D[o+sz+sy],D[o+sz+sy+1]];for(let e=0;e<8;e++)if(v[e]<0)m|=1<<e;if(m==0||m==255)continue;
  for(let a=0;a<8;a++)for(const d of[1,2,4]){const e=a|d;if(e==a||((m>>a&1)==(m>>e&1)))continue;const t=v[a]/(v[a]-v[e]);X+=(a&1)+(d==1?t:0);Y+=(a>>1&1)+(d==2?t:0);Z+=(a>>2&1)+(d==4?t:0);n++}
  id[o]=P.length/3;P.push(b[0]+(i+X/n)*c,b[1]+(j+Y/n)*c,b[2]+(k+Z/n)*c)}
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const o=k*sz+j*sy+i,a=D[o]<0;const qd=(s,u,v)=>{const w=D[o+s]<0;if(a==w)return;const p=[id[o-u-v],id[o-v],id[o],id[o-u]];if(p.includes(-1))return;a?I.push(p[0],p[1],p[2],p[0],p[2],p[3]):I.push(p[0],p[2],p[1],p[0],p[3],p[2])};qd(sx,sy,sz);qd(sy,sz,sx);qd(sz,sx,sy)}
 const N=new Float32Array(P.length),e=.0035;for(let i=0;i<P.length;i+=3){let x=P[i],y=P[i+1],z=P[i+2];for(let r=0;r<2;r++){const d=f(x,y,z),gx=f(x+e,y,z)-f(x-e,y,z),gy=f(x,y+e,z)-f(x,y-e,z),gz=f(x,y,z+e)-f(x,y,z-e),l=H(gx,gy,gz)||1;N[i]=gx/l;N[i+1]=gy/l;N[i+2]=gz/l;if(!r){const s=clamp(d,-c*.5,c*.5);x-=N[i]*s;y-=N[i+1]*s;z-=N[i+2]*s}}P[i]=x;P[i+1]=y;P[i+2]=z}
 return{P,N,I}}
const fold=(x,y,z,A,f)=>A*(noise(x*f*.7+z*f*.5,y*f*1.5+z*3)*.6+Math.pow(Math.abs(noise(x*f*.5+7,y*f*1.1-z*f*.6)),.7)*-.9+.35);
const S3=(f)=>(x,y,z)=>f(Math.abs(x),y,z,x);
const armFold=(y,x,z,c,w,A)=>A*Math.exp(-((y-c)**2)/(w*w))*Math.sin((y+noise(x*14,z*14)*.018)*170);
const SD={
 jacket:S3((x,y,z,X)=>{let d=el(x,y,z,0,1.29,-.005,.172,.230,.119);d=su(d,el(x,y,z,0,1.08,0,.163,.2,.120),.12);d=su(d,el(x,y,z,0,.930,-.003,.189,.16,.146),.08);d=su(d,cap(x,y,z,[.05,1.462,-.02],J.sh,.056,.066),.07);
  let a=su(cap(x,y,z,J.sh,J.elb,.056,.047),cap(x,y,z,J.elb,J.wri,.047,.038),.03);a-=.004*smooth(.03,0,Math.abs(y-.955));d=su(d,a,.045);d+=armFold(y,x,z,1.17,.075,.0045)*smooth(.2,.24,x)+armFold(y,x,z,.985,.04,.0028)*smooth(.22,.27,x)+armFold(y,x*.4,z,.99,.06,.0030)*smooth(.2,.16,x);d-=fold(X,y,z,.0070,8)*smooth(1.52,1.40,y)*smooth(.88,.94,y);
  d=su(d,el(x,y,z,0,1.475,-.085,.112,.062,.058),.035);const col=mx(Math.abs(H(x,(z+.004)*1.02)-.066)-.009,Math.abs(y-1.505)-.038);d=su(d,col,.03);d=mx(d,.862-y);const wr=[J.wri[0]-J.elb[0],J.wri[1]-J.elb[1],J.wri[2]-J.elb[2]],l=H(...wr);const t=((x-J.wri[0])*wr[0]+(y-J.wri[1])*wr[1]+(z-J.wri[2])*wr[2])/l;if(x>.2)d=mx(d,t-.004);d=mx(d,-(mx(H(x,z+.004)-.057,1.45-y)));return d}),
 pants:S3((x,y,z,X)=>{let d=el(x,y,z,0,.915,-.005,.156,.120,.114);d=su(d,el(x,y,z,.07,.875,-.050,.082,.085,.078),.05);let l=su(cap(x,y,z,J.hip,J.knee,.086,.064),cap(x,y,z,J.knee,[.108,.11,-.02],.067,.060),.05);l=su(l,cap(x,y,z,[.108,.38,-.045],[.108,.26,-.035],.05,.04),.05);d=su(d,l,.05);
  d-=box(x,y,z,.198,.70,-.005,.014,.085,.062,.012)<.02?smooth(.02,0,box(x,y,z,.198,.70,-.005,.014,.085,.062,.012))*.011:0;d+=armFold(y,X,z,.505,.07,.005)+armFold(y,X,z,.16,.07,.0055)+armFold(y,X,z,.86,.05,.003);d-=fold(X+3,y,z,.0075,8);d=mx(d,y-.965);/* kedua kaki terpisah di bawah selangkangan */d=mx(d,lerp(-.3,.013,smooth(.86,.835,y))-x);return mx(d,.105-y)}),
 boot:S3((x,y,z)=>{const cx=.110;let d=cap(x,y,z,[cx,.075,-.045],[cx,.052,.115],.050,.040);d=su(d,cap(x,y,z,[cx,.06,.10],[cx+.004,.045,.165],.045,.036),.04);d=su(d,cap(x,y,z,[cx,.08,-.03],[cx,.175,-.028],.052,.056),.05);d=mx(d,y-.185);d-=.0025*Math.sin(z*240)*smooth(.03,.05,z)*smooth(.13,.11,z)*smooth(.07,.10,y);let s=box(x,y,z,cx,.018,.045,.047,.018,.148,.016);s=mx(s,H((x-cx)/.056,(z-.045)/.162)*.05-.0505);s+=.004*smooth(.012,.0,y)*(Math.sin(z*190)>0?1:0);return su(mx(d,-y+.01),s,.008)}),
 beanie:S3((x,y,z,X)=>{let d=el(x,y,z,0,1.690,-.017,.0865,.098,.1045)-.0022*noise(x*22+3,y*26+z*22);d=su(d,el(x,y,z,0,1.765,-.040,.052,.026,.056),.03);const c=mx(Math.abs(el(x,y,z,0,1.690,-.017,.0900,.150,.1080))-.0052,Math.abs(y-1.696+z*.05)-.0215);d=mx(d,1.68-y);return su(d,c,.007)}),
 buff:S3((x,y,z)=>{const r=H(x,(z+.006)*1.02);let d=9;for(const[h,R,w]of[[1.488,.080,.017],[1.510,.077,.0165],[1.530,.073,.0135]]){const q=h+.007*Math.sin(Math.atan2(x,z)*2.+h*90)-.012*smooth(-.02,.08,z);d=su(d,H(r-R,(y-q)*.85)-w,.007)}return d-.0022*noise(x*34,y*40+z*30)}),
 pack:S3((x,y,z,X)=>{const w=.155+.012*smooth(1.0,1.35,y);let d=box(x,y,z,0,1.235,-.275,w,.305,.118,.065);d-=.012*smooth(.2,0,H(x*1.1,(y-1.2)*.55));d=ss(d,mx(Math.abs(y-1.525)-.003,-.0),.012);let l=box(x,y,z,0,1.590,-.272,.158,.052,.132,.045)-.006*smooth(.14,0,H(x,z+.27));d=su(d,l,.012);d=su(d,box(x,y,z,0,1.165,-.402,.112,.165,.034,.03),.016);d=su(d,box(x,y,z,.178,1.06,-.265,.028,.115,.075,.026),.014);
  const f=fold(X,y,z,.0075,8);d-=f;const g=mn(Math.abs(x-.082));d-=.0045*smooth(.0135,.0105,g)*smooth(-.19,-.21,z);d-=.0035*smooth(.010,.007,mn(Math.abs(y-1.40),Math.abs(y-1.05)))*smooth(.115,.13,x);d+=.004*smooth(.004,0,Math.abs(y-1.29))*smooth(-.39,-.41,z);return d}),
 straps:S3((x,y,z)=>{const p=[[.082,1.50,-.165],[.098,1.525,-.09],[.108,1.512,.0],[.106,1.45,.088],[.112,1.34,.134],[.135,1.20,.122],[.172,1.08,.05],[.17,1.0,-.10],[.14,.99,-.17]];let d=9;for(let i=0;i<8;i++)d=mn(d,cap(x,y,z,p[i],p[i+1],i<5?.0255:i<6?.017:.009,i<4?.0255:i<5?.02:.009));const e=mx(Math.abs(H(x/.196,(z+.002)/.148)-1)*.16-.011,Math.abs(y-.985)-.024-.012*smooth(.12,.18,x));d=mn(d,mx(e,-z-.12));d=mn(d,mx(Math.abs(z-.150+x*.13)-.005,mx(Math.abs(y-1.335)-.010,x-.115)));d=mn(d,box(x,y,z,0,1.335,.153,.018,.014,.007,.004),box(x,y,z,0,.985,.152,.026,.018,.009,.005));return d}),
 mat:(x,y,z)=>{const r=H(y-.885,z+.285),a=Math.atan2(y-.885,z+.285);let d=mx(r-.074-.0022*Math.sin(a+r*300)-.0015*Math.sin(x*120),Math.abs(x)-.232);d=mx(d,-(mx(.0025-Math.abs(((r*46+a/6.283)%1+1)%1-.5)*.02,.226-Math.abs(x))));const s=mx(Math.abs(r-.077)-.005,Math.abs(Math.abs(x)-.12)-.0125);return mn(d,s)}};
const BX={jacket:[-.38,.84,-.2,.38,1.57,.19],pants:[-.24,.09,-.19,.24,1.04,.17],boot:[-.19,-.02,-.13,.19,.2,.24],glove:[-.36,.76,-.04,.36,.98,.13],head:[-.11,1.44,-.13,.11,1.77,.13],beanie:[-.115,1.655,-.145,.115,1.81,.115],buff:[-.115,1.45,-.12,.115,1.57,.115],pack:[-.24,.88,-.47,.24,1.68,-.12],straps:[-.24,.93,-.21,.24,1.57,.18],mat:[-.25,.79,-.38,.25,.98,-.19]};
const CS={jacket:.0115,pants:.0115,boot:.009,glove:.0068,head:.0065,beanie:.0062,buff:.006,pack:.0105,straps:.0085,mat:.0085};
export const BONES=['pelvis','spine','chest','neck','head','uaL','faL','haL','uaR','faR','haR','thL','shL','ftL','thR','shR','ftR'];const B=Object.fromEntries(BONES.map((b,i)=>[b,i]));
export const REST={pelvis:[0,.95,0],spine:[0,1.06,0],chest:[0,1.24,-.01],neck:[0,1.48,-.015],head:[0,1.56,-.01]};
for(const[s,g]of[['L',1],['R',-1]]){const m=a=>[a[0]*g,a[1],a[2]];REST['ua'+s]=m(J.sh);REST['fa'+s]=m(J.elb);REST['ha'+s]=m(J.wri);REST['th'+s]=m(J.hip);REST['sh'+s]=m(J.knee);REST['ft'+s]=m(J.ank)}
const PAR={spine:'pelvis',chest:'spine',neck:'chest',head:'neck'};for(const s of'LR'){PAR['ua'+s]='chest';PAR['fa'+s]='ua'+s;PAR['ha'+s]='fa'+s;PAR['th'+s]='pelvis';PAR['sh'+s]='th'+s;PAR['ft'+s]='sh'+s}
function weights(k,x,y,z){const s=x>=0?'L':'R',a=Math.abs(x),w=[];const add=(b,v)=>v>.004&&w.push([B[b],v]);
 if(k=='head'||k=='beanie'){const h=k=='beanie'?1:smooth(1.50,1.58,y);add('head',h);add('neck',1-h)}else if(k=='buff'){const h=smooth(1.50,1.57,y);add('head',h);add('chest',1-h)}
 else if(k=='pack'||k=='mat')add('chest',1);else if(k=='straps'){const h=smooth(1.0,1.12,y);add('chest',h);add('spine',(1-h)*.5);add('pelvis',(1-h)*.5)}
 else if(k=='glove'){const h=smooth(J.wri[1]+.03,J.wri[1]-.015,y);add('ha'+s,h);add('fa'+s,1-h)}else if(k=='boot'){const h=smooth(.18,.11,y);add('ft'+s,h);add('sh'+s,1-h)}
 else if(k=='pants'){const L=smooth(.99,.86,y)*lerp(1,smooth(-.0,.06,a),smooth(.81,.90,y)),kn=smooth(.565,.445,y);add('pelvis',1-L);add('th'+s,L*(1-kn));add('sh'+s,L*kn)}
 else{const ax=J.elb[0]-J.sh[0],ay=J.elb[1]-J.sh[1],l=H(ax,ay),t=((a-J.sh[0])*ax+(y-J.sh[1])*ay)/l,side=((a-J.sh[0])*-ay+(y-J.sh[1])*ax)/l;let A=smooth(-.07,.05,t+side*.55)*smooth(-.105,-.045,side);/* di bawah ketiak: sisi dalam lengan ikut lengan, bukan badan */{const q=smooth(1.36,1.25,y),be=lerp(.188,.216,smooth(1.25,.93,y));A=lerp(A,smooth(be-.006,be+.016,a),q)}const e=smooth(J.elb[1]+.05,J.elb[1]-.05,y);const p=smooth(1.05,.93,y),c=smooth(1.10,1.24,y);add('ua'+s,A*(1-e));add('fa'+s,A*e);const o=1-A;if(A>.985){}else add('pelvis',o*p);add('chest',o*c);add('spine',o*mx(0,1-p-c))}
 w.sort((p,q)=>q[1]-p[1]);w.length=mn(4,w.length);const t=w.reduce((s,q)=>s+q[1],0);const o=[0,0,0,0,0,0,0,0];w.forEach((q,i)=>{o[i]=q[0];o[4+i]=q[1]/t});return o}
const C=h=>new T.Color(h);
export const PAL=[{a:0xc24a12,b:0x23272b,p:0x33383a,k:0x16305a,t:0xd98a1c,h:0x1a1c1f,s:0xa67c60,u:0x7d1f1a},{a:0x7f1d22,b:0x2a2422,p:0x4a4436,k:0x33402a,t:0xc9b13a,h:0x55211c,s:0x8c674e,u:0x24333f},{a:0x1d5c66,b:0x15282d,p:0x2b2e36,k:0x6b2f12,t:0xe0d6c0,h:0xb3892e,s:0xb08a6e,u:0x1d2a44},{a:0x59652a,b:0x22261a,p:0x3d3a35,k:0x20242a,t:0xb5471b,h:0x3b4348,s:0x967158,u:0x5a5d28}];
export function col(k,x,y,z,n,P){const a=Math.abs(x);if(k=='jacket'){let c=y>1.385&&a<.32||(a>.2&&y<.985)?P.b:P.a;return c}
 if(k=='pants')return a>.05&&y>.42&&y<.60&&z>.02?0x1d1f20:P.p;if(k=='boot')return y<.036?0x121110:(y<.062||z>.150)?0x2b2a29:Math.abs(a-.11)<.022&&z>.03&&z<.13?0x6b5a3c:0x5d4128;if(k=='glove')return a>.313?0x24272a:0x151617;if(k=='head'){if(y>1.585&&y<1.6&&z>.078&&a<.022)return 0x8a4f42;if(Math.abs(y-1.672-a*.05)<.0045&&a>.014&&a<.052&&z>.05)return 0x20140e;return P.s}if(k=='beanie')return P.h;if(k=='buff')return Math.sin(y*150+x*40)>.5?P.t:P.u;
 if(k=='pack'){if(Math.abs(a-.082)<.0125&&z<-.2)return 0x151515;if(a>.12&&(Math.abs(y-1.40)<.009||Math.abs(y-1.05)<.009))return 0x151515;if(y>1.535)return P.k;if(z<-.375&&y<1.34&&y>.99&&a<.12)return P.t;if(a>.165&&y<1.18)return 0x17191b;if(y<1.0)return 0x17191b;return P.k}
 if(k=='mat'){const r=H(y-.885,z+.285);return r>.0735&&Math.abs(a-.12)<.014?0x111111:0x4a5548}return 0x17181a}
// pilihan warna jaket (dipakai sendiri dan di room)
const OUT=[[0xc24a12,0x23272b,0x16305a,0xd98a1c],[0x1d5c66,0x15282d,0x6b2f12,0xe0d6c0],[0x7f1d22,0x2a2422,0x33402a,0xc9b13a],[0x59652a,0x22261a,0x20242a,0xb5471b],[0xc99a14,0x2a2a2c,0x1f3d36,0x8c2a20],[0x274b8c,0x1a1f2c,0x7a3a12,0xd8c48a],[0x6a3f78,0x241c2a,0x2b3a44,0xd98a1c],[0xb8b4a6,0x34383a,0x5a1f1c,0x2f5a62],[0xb54a63,0x2c2026,0x26324a,0xe0c27a],[0x1c1f22,0x3a3f42,0x9a3a10,0xd9d2c2]];
export const JACKETS=OUT.map(o=>o[0]);
export function outfit(i,fem){/* i = warna + 10 x model baju */const g=Math.min(BAJU.length-1,i/10|0);i%=10;const o=OUT[i]||OUT[0],b=PAL[(i+(fem?2:0))%4];return{g,j:ponco_[i],a:o[0],b:o[1],p:b.p,k:o[2],t:o[3],h:b.h,s:b.s,u:b.u}}
let CACHE=null;
const beri=(g,k)=>{const p=g.attributes.position,n=p.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let j=0;j<n;j++){const w=weights(k,p.getX(j),p.getY(j),p.getZ(j));si.set(w.slice(0,4),j*4);sw.set(w.slice(4),j*4)}g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));return g};
export async function bakeHiker(prog=()=>{}){if(CACHE)return CACHE;const o={};let i=0;await muatOrang(J.wri);for(const k of['pria','wanita']){beri(ORANG[k].kepala,'head');beri(ORANG[k].rambut,'head')}o.head=ORANG.pria.kepala;o.glove=beri(ORANG.tangan,'glove');for(const k in SD){const m=nets(SD[k],BX[k],CS[k]),n=m.P.length/3,si=new Uint16Array(n*4),sw=new Float32Array(n*4),uv=new Float32Array(n*2);for(let j=0;j<n;j++){const x=m.P[j*3],y=m.P[j*3+1],z=m.P[j*3+2],w=weights(k,x,y,z);si.set(w.slice(0,4),j*4);sw.set(w.slice(4),j*4);const cx=k=='jacket'&&Math.abs(x)>.2?Math.sign(x)*.24:k=='pants'&&y<.85?Math.sign(x)*.1:0;uv[j*2]=k=='pack'?(Math.abs(m.N[j*3])>.7?z:x):Math.atan2(x-cx,z)*.1;uv[j*2+1]=y}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(m.P,3));g.setAttribute('normal',new T.BufferAttribute(m.N,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));g.setIndex(m.I);o[k]=g;prog(++i/10);await new Promise(r=>setTimeout(r))}
 return CACHE=o}
export const KAINJN='normal=normalize(mix(nonPerturbedNormal,normal,gK_));{vec3 dx=dFdx(vBP),dy=dFdy(vBP);float h=lipat_(vBP);normal=bmp_(normal,vec2(lipat_(vBP+dx)-h,lipat_(vBP+dy)-h)*.42*gK_+vec2(dFdx(hK_),dFdy(hK_)));}\n';
let FAB=null;export function fabric(){if(FAB)return FAB;const S=128,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),d=g.createImageData(S,S),h=(x,y)=>{x&=127;y&=127;const a=Math.sin(x*Math.PI/2)*.5,b=Math.sin(y*Math.PI/2)*.5;return((x>>1)+(y>>1)&1?a:b)+((x%32<2||y%32<2)?1.1:0)+Math.sin(x*91.7+y*37.3)*.12};for(let y=0;y<S;y++)for(let x=0;x<S;x++){const i=(y*S+x)*4;d.data[i]=128+(h(x-1,y)-h(x+1,y))*42;d.data[i+1]=128+(h(x,y+1)-h(x,y-1))*42;d.data[i+2]=235;d.data[i+3]=255}g.putImageData(d,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(28,28);t.anisotropy=4;return FAB=t}
// kulit: rona tidak rata, pipi hangat, bayangan janggut tipis; kain: lipatan, tepi pudar, debu di kaki
// ritsleting, saku, dan jahitan jaket digambar per piksel supaya garisnya tajam
export const RAJUT=`{/* rajutan rusuk */vec3 p=vBP;float a=atan(p.z+.017,p.x)*14.,l=step(abs(p.y-1.696+p.z*.05),.0225),k=mix(1.,.5,l);float g=fract(a*k*1.6),v=fract(p.y*mix(210.,150.,l)+abs(g-.5)*1.5);float f=smoothstep(.75,.15,fwidth(a*1.6));rj_=mix(.55,(1.-abs(g*2.-1.))*.75+.35*sin(v*3.1416),f);diffuseColor.rgb*=mix(.92,.55+.62*rj_,f)*(.92+.16*texture2D(tNoise,p.xy*7.).g);}`;
export const KAINC='{float l_=lipat_(vBP)/.0115;vec4 n=texture2D(tNoise,vBP.xy*1.7+vBP.z);diffuseColor.rgb*=.80+.34*l_;diffuseColor.rgb*=.93+.14*n.g;float db=smoothstep(.42,.06,vBP.y+(n.r-.5)*.25)*.55;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.098,.066),db);}';
export const KAINJ=(g,j,a,b,s)=>`float roughnessFactor=.76;kain_(${g},${j},vBP,${a},${b},${s},diffuseColor.rgb,roughnessFactor);{vec3 q_=diffuseColor.rgb;${KAINC}diffuseColor.rgb=mix(q_,diffuseColor.rgb,gK_);}diffuseColor.rgb*=1.-.3*uWet;roughnessFactor=mix(roughnessFactor,.35,uWet*.8);`;
export const KAINN='{vec3 dx=dFdx(vBP),dy=dFdy(vBP);float h=lipat_(vBP);normal=bmp_(normal,vec2(lipat_(vBP+dx)-h,lipat_(vBP+dy)-h)*.42);}\n';
let flagT=null;export function flagTex(){if(flagT)return flagT;const c=document.createElement('canvas');c.width=96;c.height=64;const g=c.getContext('2d');g.fillStyle='#c4121c';g.fillRect(0,0,96,32);g.fillStyle='#efece4';g.fillRect(0,32,96,32);flagT=new T.CanvasTexture(c);flagT.colorSpace=T.SRGBColorSpace;return flagT}
const _v=new T.Vector3(),_a=new T.Vector3(),_b=new T.Vector3(),_q=new T.Quaternion(),DN=new T.Vector3(0,-1,0);
// bentuk yang disederhanakan: titik berdekatan digabung, bobot tulang mengikuti titik pertama
function ringkas(g,cell){const A=g.attributes,n=A.position.count,mp=new Map,id=new Uint32Array(n),src=[],S=[];for(let i=0;i<n;i++){const k=Math.round(A.position.getX(i)/cell)+','+Math.round(A.position.getY(i)/cell)+','+Math.round(A.position.getZ(i)/cell)+(A.normal.getZ(i)>0?'+':'-')+(A.aX?(A.aX.getW(i)>.5?'m':'')+(A.uv.getX(i)>.8?'r':''):'');let j=mp.get(k);if(j==null){j=src.length;mp.set(k,j);src.push(i);S.push([0,0,0,0,0,0,0])}id[i]=j;const q=S[j];q[0]+=A.position.getX(i);q[1]+=A.position.getY(i);q[2]+=A.position.getZ(i);q[3]+=A.normal.getX(i);q[4]+=A.normal.getY(i);q[5]+=A.normal.getZ(i);q[6]++}
 const o=new T.BufferGeometry(),m=src.length,P=new Float32Array(m*3),N=new Float32Array(m*3),I=[];S.forEach((q,j)=>{const l=H(q[3],q[4],q[5])||1;for(let a=0;a<3;a++){P[j*3+a]=q[a]/q[6];N[j*3+a]=q[3+a]/l}});for(const k in A){if(k=='position'||k=='normal'||k=='color')continue;const a=A[k],z=a.itemSize,d=new a.array.constructor(m*z);src.forEach((i,j)=>{for(let q=0;q<z;q++)d[j*z+q]=a.array[i*z+q]});o.setAttribute(k,new T.BufferAttribute(d,z,a.normalized))}o.setAttribute('position',new T.BufferAttribute(P,3));o.setAttribute('normal',new T.BufferAttribute(N,3));
 const ix=g.index,c=ix?ix.count:n,e=i=>id[ix?ix.getX(i):i];for(let i=0;i<c;i+=3){const a=e(i),b=e(i+1),d=e(i+2);if(a!=b&&b!=d&&a!=d)I.push(a,b,d)}o.setIndex(I);return o}
let RINGAN=null,BYG=null;const siapRingan=()=>{if(RINGAN)return;RINGAN={};RINGAN.headW=ringkas(ORANG.wanita.kepala,.0065);const L=[[],[],[ringkas(bentukPonco(REST,BONES),.045)]];for(const a of['uv','aD'])L[2][0].deleteAttribute(a);for(const k in CACHE){RINGAN[k]=ringkas(CACHE[k],{head:.0065,glove:.010}[k]||.024);const b=ringkas(CACHE[k],{head:.022,glove:.02}[k]||.042);if(k=='head'||k=='glove'){const p=b.attributes.position,q=b.attributes.normal,e=k=='head'?.010:.003;for(let i=0;i<p.count;i++)p.setXYZ(i,p.getX(i)-q.getX(i)*e,p.getY(i)-q.getY(i)*e,p.getZ(i)-q.getZ(i)*e)}for(const a of Object.keys(b.attributes))if(!/^(position|normal|skin)/.test(a))b.deleteAttribute(a);L[/pack|mat|straps/.test(k)?1:0].push(b)}
 /* bayangan: seluruh badan jadi satu bentuk, hanya digambar saat membuat bayangan */BYG=L.map(l=>{const g=mergeGeometries(l);g.setDrawRange(0,0);return g})};
const mByg=new T.MeshBasicMaterial();
export const KAIN=['uaL','faL','uaR','faR'];
export class Hiker{
 constructor(P=PAL[0],fem=false,rig=false){this.rig=rig;this.root=new T.Group();this.P=P;const bs=this.b={},list=BONES.map(n=>{const o=new T.Bone();o.name=n;bs[n]=o;return o});for(const n of BONES){const p=PAR[n],r=REST[n],q=p?REST[p]:[0,0,0];bs[n].position.set(r[0]-q[0],r[1]-q[1],r[2]-q[2]);if(p)bs[p].add(bs[n])}
  this.kn=KAIN.map(n=>{const o=new T.Bone(),r=REST[n];o.position.set(...r);this.root.add(o);return o});
  this.root.add(bs.pelvis);this.root.updateMatrixWorld(true);if(rig){/* hanya rangka; digambar oleh Crowd */this.gear=new T.Object3D();this.gear.position.set(.62,-.90,.10);this.poles=[new T.Object3D(),new T.Object3D()];this.root.add(this.gear,...this.poles);if(fem){this.root.scale.setScalar(.945);this.pony=new T.Object3D();this.pony.position.set(0,1.60-REST.head[1],-.135-REST.head[2]);bs.head.add(this.pony)}this.init();return}const sk=new T.Skeleton(list);const f=fabric();this.mats=[];siapRingan();this.byg=BYG.map(g=>{const o=new T.SkinnedMesh(g,mByg);o.castShadow=true;o.frustumCulled=false;o.bind(sk,new T.Matrix4());o.onBeforeShadow=()=>g.setDrawRange(0,Infinity);o.onAfterShadow=()=>g.setDrawRange(0,0);o.visible=false;o.pakai=true;BAYANG.add(o);this.root.add(o);return o});
  for(const k in CACHE){const warna=g=>{const p=g.attributes.position,n=g.attributes.normal,c=new Float32Array(p.count*3),cc=new T.Color();if(k=='head'||k=='glove'){cc.set(P.s);const m=(fem?ORANG.wanita:ORANG.pria).rata,t=[cc.r/m[0]*1.36,cc.g/m[1]*1.46,cc.b/m[2]*1.52];for(let i=0;i<p.count;i++)c.set(t,i*3);g.setAttribute('color',new T.BufferAttribute(c,3));return g}for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);cc.set(col(k,x,y,z,n.getY(i),P));const q=1+noise(x*30+y*9,y*30+z*25)*.09;c[i*3]=cc.r*q;c[i*3+1]=cc.g*q;c[i*3+2]=cc.b*q}g.setAttribute('color',new T.BufferAttribute(c,3));return g},g=warna((k=='head'&&fem?ORANG.wanita.kepala:CACHE[k]).clone());
   const O=fem?ORANG.wanita:ORANG.pria,m=k=='head'?bahanKepala(O,(this.rahang={value:new T.Vector3()}).value&&this.rahang.value):k=='glove'?bahanTangan(O,this.jari=new T.Vector2()):patch(new T.MeshStandardMaterial({vertexColors:true,roughness:k=='boot'?.66:k=='jacket'?.76:k=='pack'?.76:.88,normalMap:k=='boot'||k=='beanie'?null:f,normalScale:new T.Vector2(.4,.4)}),{key:'hk'+(k=='boot'?'b':k=='jacket'?'j':k=='beanie'?'r':'f'),rim:1,...(k=='jacket'?{uniforms:this.uB={uGy:{value:P.g||0},uMk:{value:0},uJk:{value:0},uA:{value:C(P.a)},uB:{value:C(P.b)},uS:{value:C(P.s)}},vnormal:'{vec3 P_=position;baju_(uGy,uMk,uJk,P_,objectNormal);}\n'}:{}),vpars:'varying vec3 vBP;'+(k=='jacket'?'uniform float uGy,uMk,uJk;'+BAJU_V:''),vert:k=='jacket'?'vBP=position;{vec3 N_=normal;baju_(uGy,uMk,uJk,transformed,N_);}':'vBP=position;',fpars:BUMP+'varying vec3 vBP;'+(k=='jacket'?'uniform float uGy,uJk;uniform vec3 uA,uB,uS;'+BAJU_F:''),frag:{roughnessmap_fragment:k=='jacket'?KAINJ('uGy','uJk','uA','uB','uS'):'float roughnessFactor=mix(roughness,.35,uWet*.8);diffuseColor.rgb*=1.-.3*uWet;\n'+(k=='boot'?'':k=='beanie'?'float rj_;'+RAJUT:KAINC),...(k=='boot'?{}:k=='jacket'?{normal_fragment_maps:'#include <normal_fragment_maps>\n'+KAINJN}:k=='beanie'?{normal_fragment_maps:'normal=bmp_(normal,vec2(dFdx(rj_),dFdy(rj_))*.0042);'}:{normal_fragment_maps:'#include <normal_fragment_maps>\n'+KAINN})}});this.mats.push(m);const s=new T.SkinnedMesh(g,m);s.receiveShadow=true;s.warna=()=>warna(RINGAN[k=='head'&&fem?'headW':k].clone());s.frustumCulled=false;s.bind(sk,new T.Matrix4());this.root.add(s);(this.parts??={})[k]=s;if(k=='pack'||k=='mat'){/* ransel yang diletakkan di samping saat istirahat */const o=new T.Mesh(g,m.clone());patch(o.material,{key:'hkg'});o.castShadow=o.receiveShadow=true;(this.gear??=new T.Group()).add(o)}}
  {const O=fem?ORANG.wanita:ORANG.pria,r=new T.SkinnedMesh(O.rambut,bahanRambut(O,this.rahang.value,this.uMk=this.uB.uMk));r.frustumCulled=false;r.receiveShadow=true;r.bind(sk,new T.Matrix4());this.root.add(r);this.hair=r;this.mats.push(r.material)}
  {/* jas hujan kelelawar */const u=this.uP={uPk:{value:new T.Vector4(0,0,0,Math.random()*9)},uJ:{value:C(P.j??0x1f4a8a)}},m=patch(new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.33}),{key:'ponco',rim:.8,sss:.25,uniforms:u,vpars:'attribute vec3 aD;varying vec3 vBP;varying vec2 vQ;uniform vec4 uPk;'+BAJU_V,vnormal:'{vec3 P_=position;ponco_(aD,uPk.y,uPk.x,uPk.z,uPk.w,uv,P_,objectNormal);}\n',vert:'vQ=uv;vBP=position;{vec3 N_=normal;ponco_(aD,uPk.y,uPk.x,uPk.z,uPk.w,uv,transformed,N_);}',fpars:BUMP+'varying vec3 vBP;varying vec2 vQ;uniform vec3 uJ;'+BAJU_F,frag:{roughnessmap_fragment:'float roughnessFactor=.33;mantel_(vQ,vBP,uJ,gl_FrontFacing,diffuseColor.rgb,roughnessFactor);',normal_fragment_maps:'normal=bmp_(normal,vec2(dFdx(hK_),dFdy(hK_)));'}});const o=this.ponco=new T.SkinnedMesh(bentukPonco(REST,BONES),m);o.frustumCulled=false;o.receiveShadow=true;o.visible=false;o.bind(new T.Skeleton(BONES.map((n,i)=>KAIN.includes(n)?this.kn[KAIN.indexOf(n)]:list[i])),new T.Matrix4());this.root.add(o);this.mats.push(m)}
  this.gear.visible=false;this.gear.position.set(.62,-.90,.10);this.root.add(this.gear);
  const add=(b,g,m,x,y,z)=>{const r=REST[b],o=new T.Mesh(g,m);o.position.set(x-r[0],y-r[1],z-r[2]);/* bagian kecil tidak perlu bayangan sendiri */g.boundingSphere||g.computeBoundingSphere();o.castShadow=g.boundingSphere.radius>.06;bs[b].add(o);return o};
  const fl=this.flag=add('chest',new T.PlaneGeometry(.085,.056),patch(new T.MeshStandardMaterial({map:flagTex(),roughness:.8,polygonOffset:true,polygonOffsetFactor:-4}),{key:'dec'}),0,1.255,-.452);fl.rotation.y=Math.PI;fl.rotation.x=0;
  if(fem)this.root.scale.setScalar(.945);
  // tongkat pendaki
  this.poles=[];const pm=patch(new T.MeshStandardMaterial({color:0x9aa0a4,metalness:.85,roughness:.32}),{key:'pole'}),dk=patch(new T.MeshStandardMaterial({color:0x161616,roughness:.7}),{key:'poleb'});for(let i=0;i<2;i++){const g=new T.Group(),J_=new Map([[pm,[]],[dk,[]]]),c=(r1,r2,l,y,m)=>J_.get(m).push(new T.CylinderGeometry(r1,r2,l,10).translate(0,y,0));c(.0085,.0075,.64,-.375,pm);c(.0065,.005,.42,-.88,pm);c(.0155,.0135,.15,-.02,dk);c(.0175,.0155,.025,.062,dk);c(.0105,.0105,.05,-.66,dk);c(.004,.028,.016,-1.02,dk);c(.0035,.0015,.05,-1.105,pm);for(const[m,L]of J_){const o=new T.Mesh(mergeGeometries(L),m);o.castShadow=m==pm;g.add(o)}this.root.add(g);this.poles.push(g)}
  this.lamp=new T.Mesh(new T.CylinderGeometry(.016,.018,.02,16),new T.MeshStandardMaterial({color:0x222222,emissive:0xfff0d0,emissiveIntensity:0}));this.lamp.rotation.x=Math.PI/2;{const r=REST.head;this.lamp.position.set(0-r[0],1.70-r[1],.100-r[2]);bs.head.add(this.lamp)}
  this.initJets();
  this.initIron();
  this.init()}
 initJets(){if(this.jets)return;const bs=this.b;
  // pendorong repulsor gaya Iron Man (shader plasma HDR, shock diamond, halo emitter, & cahaya dinamis)
  this.jets=[];
  this.jetU={uTime:{value:0},uPower:{value:0},uBoost:{value:0}};
  const jv='varying vec2 vUv;varying vec3 vN,vV;void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}';
  const jCoreM=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:this.jetU,vertexShader:jv,fragmentShader:'uniform float uTime,uPower,uBoost;varying vec3 vN,vV;void main(){float f=pow(max(dot(normalize(vN),normalize(vV)),0.),1.45);float fl=.88+.12*sin(uTime*58.+vN.x*9.);vec3 col=mix(vec3(.16,.88,2.6),vec3(2.8,3.8,5.2),pow(f,1.6));gl_FragColor=vec4(col*f*uPower*(1.+.45*uBoost)*fl,f*uPower);}'});
  const mkPlumeM=(outer)=>new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,uniforms:{...this.jetU,uOuter:{value:outer}},vertexShader:jv,fragmentShader:`uniform float uTime,uPower,uBoost,uOuter;varying vec2 vUv;varying vec3 vN,vV;void main(){float s=1.-vUv.y;float fres=pow(abs(dot(normalize(vN),normalize(vV))),mix(.85,1.6,uOuter));float a=vUv.x*6.2831853;float t1=sin(s*14.-uTime*36.+sin(a*3.+uTime*10.)*.75);float t2=sin(s*28.-uTime*56.-cos(a*5.-uTime*14.)*.6);float turb=.74+.16*t1+.10*t2;float sh=pow(.5+.5*sin(s*mix(20.,30.,uBoost)-uTime*44.),4.)*smoothstep(.02,.14,s)*smoothstep(.92,.22,s);float env=smoothstep(0.,.06,s)*pow(max(1.-s,0.),mix(1.3,1.95,uOuter));vec3 cCore=vec3(2.6,3.5,4.8),cMid=vec3(.22,1.35,3.2),cTail=vec3(.05,.38,1.85);vec3 col=mix(cCore,cMid,smoothstep(0.,.38,s));col=mix(col,cTail,smoothstep(.32,1.,s));col+=vec3(1.5,2.2,3.4)*sh*(.55+.65*uBoost)*(1.-uOuter*.55);float inten=fres*env*turb*uPower*mix(1.15,.62,uOuter)*(1.+.5*uBoost);gl_FragColor=vec4(col*inten,clamp(inten,0.,1.));}`});
  const jInM=mkPlumeM(0),jOutM=mkPlumeM(1);
  const mkJet=(bn,x,y,z,r1,r2,len,rx,rz)=>{const g=new T.Group(),core=new T.Mesh(new T.SphereGeometry(r1*1.7,12,10),jCoreM),inner=new T.Mesh(new T.CylinderGeometry(r1*.68,r2*.26,len*.78,14,1,true).translate(0,-len*.39,0),jInM),outer=new T.Mesh(new T.CylinderGeometry(r1*1.12,r2*1.48,len*1.28,16,1,true).translate(0,-len*.64,0),jOutM);g.add(core,inner,outer);g.position.set(x,y,z);g.rotation.set(rx,0,rz);g.visible=false;bs[bn].add(g);this.jets.push({g,core,inner,outer,baseLen:len})};
  mkJet('haL',-.012,-.075,.006,.016,.048,.32,-.18,0);
  mkJet('haR',.012,-.075,.006,.016,.048,.32,-.18,0);
  mkJet('ftL',0,-.085,.055,.026,.082,.54,0,0);
  mkJet('ftR',0,-.085,.055,.026,.082,.54,0,0)}
 // armor 3D Iron Man (merah metalik, emas titanium, gunmetal, Arc Reactor, helm + faceplate engsel, & flap sayap punggung)
 initIron(){if(this.im)return;const bs=this.b;
  const mRed=patch(new T.MeshStandardMaterial({color:0xa80d12,metalness:.86,roughness:.22}),{key:'imR',dry:true,rim:.75});
  const mGold=patch(new T.MeshStandardMaterial({color:0xe6b43c,metalness:.90,roughness:.19}),{key:'imG',dry:true,rim:.8});
  const mDark=patch(new T.MeshStandardMaterial({color:0x23272e,metalness:.74,roughness:.36}),{key:'imD',dry:true,rim:.4});
  const mGlow=new T.MeshStandardMaterial({color:0xd8faff,emissive:0x4ce8ff,emissiveIntensity:3.8,roughness:.08,metalness:.1});
  const mEye=new T.MeshStandardMaterial({color:0xe8fdff,emissive:0x68f0ff,emissiveIntensity:4.2,roughness:.05,metalness:.05});
  const parts=[],all=[];
  const reg=(bn,t0,t1,off)=>{const g=new T.Group();g.visible=false;bs[bn].add(g);const o={g,t0,t1,off:off||[0,0,0],bx:0,by:0,bz:0};parts.push(o);all.push(g);return o};
  const addM=(parent,geo,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>{const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(rx,ry,rz);m.scale.set(sx,sy,sz);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m};
  // 1) DADA & ARC REACTOR (chest: REST [0,1.24,-.01])
  const ch=reg('chest',0,.30,[0,.06,.12]);
  addM(ch.g,new T.BoxGeometry(.30,.24,.19),mRed,0,.10,.015,0,0,0,1.02,1,1);
  // pelat dada menyudut (V-taper superhero)
  for(const s of[-1,1]){
   addM(ch.g,new T.BoxGeometry(.145,.13,.065),mRed,s*.085,.135,.102,.12,s*-.24,s*-.08);
   addM(ch.g,new T.BoxGeometry(.095,.032,.075),mGold,s*.115,.225,.055,.15,s*-.18,s*-.28);
   addM(ch.g,new T.BoxGeometry(.065,.15,.14),mGold,s*.158,.055,.01,0,0,s*.12);
  }
  // punggung & tulang belakang mekanis
  addM(ch.g,new T.BoxGeometry(.25,.24,.09),mRed,0,.11,-.095,-.06,0,0);
  addM(ch.g,new T.BoxGeometry(.065,.23,.06),mGold,0,.10,-.132);
  // rumah & inti Arc Reactor bercahaya di tengah dada
  addM(ch.g,new T.CylinderGeometry(.056,.062,.024,18).rotateX(Math.PI/2),mDark,0,.13,.132);
  addM(ch.g,new T.TorusGeometry(.048,.0075,8,20),mGold,0,.13,.142);
  const arc=addM(ch.g,new T.CylinderGeometry(.040,.040,.016,18).rotateX(Math.PI/2),mGlow,0,.13,.144);
  // flap stabilisator udara di punggung (terbuka saat hover/boost)
  const flaps=[];
  for(const s of[-1,1]){
   const piv=new T.Group();piv.position.set(s*.095,.18,-.13);
   addM(piv,new T.BoxGeometry(.085,.16,.022),mRed,s*.025,-.065,-.012,0,s*-.18,s*.16);
   addM(piv,new T.BoxGeometry(.045,.11,.026),mGold,s*.025,-.065,-.014,0,s*-.18,s*.16);
   ch.g.add(piv);flaps.push({piv,s});
  }
  // 2) PERUT BERSEGMEN (spine: REST [0,1.06,0])
  const sp=reg('spine',.06,.34,[0,-.05,.09]);
  addM(sp.g,new T.CylinderGeometry(.138,.128,.19,14),mDark,0,.085,0,0,0,0,1.08,1,.82);
  for(let r=0;r<3;r++){
   addM(sp.g,new T.BoxGeometry(.21-r*.014,.044,.048),mRed,0,.145-r*.052,.102-r*.004);
   for(const s of[-1,1])addM(sp.g,new T.BoxGeometry(.058,.042,.12),mGold,s*(.122-r*.006),.145-r*.052,.015);
  }
  // 3) PINGGUL & SABUK ARMOR (pelvis: REST [0,.95,0])
  const pv=reg('pelvis',.12,.40,[0,-.08,0]);
  addM(pv.g,new T.BoxGeometry(.29,.12,.21),mRed,0,.01,0);
  addM(pv.g,new T.BoxGeometry(.12,.14,.18),mRed,0,-.045,.025);
  for(const s of[-1,1])addM(pv.g,new T.BoxGeometry(.048,.11,.15),mGold,s*.152,.005,0,0,0,s*.14);
  // 4) LEHER MEKANIS (neck: REST [0,1.48,-.015])
  const nk=reg('neck',.44,.70,[0,.05,0]);
  addM(nk.g,new T.CylinderGeometry(.058,.072,.10,12),mDark,0,.045,.005);
  addM(nk.g,new T.TorusGeometry(.068,.012,8,16).rotateX(Math.PI/2),mGold,0,.01,.005);
  // 5) HELM IRON MAN + FACEPLATE EMAS BERENGSEL + MATA BERCAHAYA (head: REST [0,1.56,-.01])
  const hd=reg('head',.48,.76,[0,.14,-.06]);
  addM(hd.g,new T.SphereGeometry(.104,18,16),mRed,0,.11,.01,0,0,0,.95,1.12,1.06);
  addM(hd.g,new T.BoxGeometry(.138,.095,.14),mRed,0,.05,.018);
  for(const s of[-1,1]){
   addM(hd.g,new T.CylinderGeometry(.032,.032,.024,14).rotateZ(Math.PI/2),mGold,s*.098,.105,.005);
   addM(hd.g,new T.BoxGeometry(.024,.065,.095),mRed,s*.086,.065,.038,0,s*.15,0);
  }
  // faceplate emas dengan engsel di dahi agar bisa menutup otomatis saat transformasi
  const fp=new T.Group();fp.position.set(0,.195,.088);
  addM(fp,new T.BoxGeometry(.124,.155,.046),mGold,0,-.082,.012,.06,0,0);
  addM(fp,new T.BoxGeometry(.096,.042,.052),mGold,0,-.155,.016,.14,0,0);
  // garis rahang & mulut
  addM(fp,new T.BoxGeometry(.056,.010,.054),mDark,0,-.148,.018);
  // celah mata bercahaya biru-putih khas Iron Man
  for(const s of[-1,1])addM(fp,new T.BoxGeometry(.036,.013,.014),mEye,s*.032,-.068,.036,0,s*-.12,s*-.14);
  hd.g.add(fp);
  // helper menyelaraskan armor sepanjang segmen tulang A -> B
  const mkLimb=(bnA,bnB,t0,t1,off,buildFn)=>{
   const o=reg(bnA,t0,t1,off),a=REST[bnA],b=REST[bnB];
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=H(dx,dy,dz)||.2;
   const seg=new T.Group();
   seg.quaternion.setFromUnitVectors(DN,new T.Vector3(dx,dy,dz).normalize());
   o.g.add(seg);buildFn(seg,L,bnA.endsWith('L')?1:-1);return o;
  };
  for(const[s,g]of[['L',1],['R',-1]]){
   // bahu + lengan atas (uaL/R -> faL/R)
   mkLimb('ua'+s,'fa'+s,.16,.46,[g*.14,.06,0],(seg,L,sg)=>{
    addM(seg,new T.SphereGeometry(.078,14,12),mRed,sg*.012,.015,0,0,0,0,1.12,.92,1.08);
    addM(seg,new T.TorusGeometry(.066,.009,8,16).rotateX(Math.PI/2),mGold,sg*.012,-.035,0);
    addM(seg,new T.CylinderGeometry(.058,.050,L*.78,12),mGold,0,-L*.48,0);
    addM(seg,new T.BoxGeometry(.032,L*.52,.076),mRed,sg*.048,-L*.44,0);
    addM(seg,new T.SphereGeometry(.048,10,10),mDark,0,-L*.94,0);
   });
   // lengan bawah / gauntlet (faL/R -> haL/R)
   mkLimb('fa'+s,'ha'+s,.30,.62,[g*.12,-.04,.06],(seg,L)=>{
    addM(seg,new T.CylinderGeometry(.052,.042,L*.88,12),mRed,0,-L*.46,0);
    addM(seg,new T.CylinderGeometry(.046,.046,.042,12),mGold,0,-L*.82,0);
   });
   // telapak tangan armor + emitter repulsor
   const ha=reg('ha'+s,.42,.72,[g*.08,-.06,.05]);
   addM(ha.g,new T.BoxGeometry(.062,.092,.048),mRed,0,-.045,.006);
   addM(ha.g,new T.BoxGeometry(.052,.038,.052),mGold,0,-.028,.012);
   addM(ha.g,new T.CylinderGeometry(.022,.022,.012,12),mGlow,g*-.012,-.082,.006);
   // paha (thL/R -> shL/R)
   mkLimb('th'+s,'sh'+s,.22,.54,[g*.10,0,.06],(seg,L,sg)=>{
    addM(seg,new T.CylinderGeometry(.092,.072,L*.88,14),mGold,0,-L*.46,0,0,0,0,1.0,1,1.06);
    addM(seg,new T.BoxGeometry(.042,L*.66,.115),mRed,sg*.074,-L*.42,.01);
    addM(seg,new T.SphereGeometry(.066,12,10),mDark,0,-L*.95,.01);
   });
   // betis & pelindung lutut (shL/R -> ftL/R)
   mkLimb('sh'+s,'ft'+s,.34,.66,[g*.08,-.05,.08],(seg,L)=>{
    addM(seg,new T.BoxGeometry(.096,.105,.062),mRed,0,-.03,.068,.16,0,0);
    addM(seg,new T.CylinderGeometry(.074,.058,L*.88,14),mRed,0,-L*.48,0,0,0,0,1.0,1,1.08);
    addM(seg,new T.BoxGeometry(.064,L*.52,.042),mGold,0,-L*.48,-.056);
   });
   // sepatu jet thruster Iron Man (ftL/R)
   const ft=reg('ft'+s,.44,.74,[0,-.10,.08]);
   addM(ft.g,new T.BoxGeometry(.108,.095,.235),mRed,0,-.042,.058);
   addM(ft.g,new T.BoxGeometry(.098,.052,.11),mGold,0,-.028,.125,.18,0,0);
   addM(ft.g,new T.CylinderGeometry(.034,.038,.018,14),mGlow,0,-.090,.055);
  }
  // cincin energi nanotech yang menyapu tubuh saat transformasi
  const ringM=new T.MeshBasicMaterial({color:0x4ceeff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  const ring=new T.Mesh(new T.TorusGeometry(.42,.024,10,32).rotateX(Math.PI/2),ringM);
  ring.visible=false;this.root.add(ring);
  const ring2M=new T.MeshBasicMaterial({color:0xffc84a,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  const ring2=new T.Mesh(new T.TorusGeometry(.36,.014,8,28).rotateX(Math.PI/2),ring2M);
  ring2.visible=false;this.root.add(ring2);
  this.im={parts,all,fp,flaps,arc,mGlow,mEye,ring,ring2,ringM,ring2M,hidBody:false,hidGear:false};
 }
 setIron(on,cepat){this.ironOn=!!on;if(cepat){this.iron=on?1:0;if(on&&!this.im)this.initIron();if(on&&!this.jets)this.initJets();this.updateIron(0)}}
 updateIron(dt){
  if(this.rig){if((this.fly||0)>.06&&!this.ironOn)this.ironOn=true;else if((this.fly||0)<.02&&this.ironOn)this.ironOn=false}
  const prev=this.iron||0,tgt=this.ironOn?1:0;
  if(tgt>0&&!this.im){this.initIron();if(!this.jets)this.initJets()}
  if(!this.im)return;
  if(prev!==tgt)this.iron=clamp(prev+(tgt>prev?dt/.88:-dt/.64));
  const p=this.iron,im=this.im,active=p>.002;
  if(!active){
   if(im.ring.visible)im.ring.visible=im.ring2.visible=false;
   for(let i=0;i<im.all.length;i++)im.all[i].visible=false;
   if(!this.rig&&(im.hidBody||im.hidGear)){
    im.hidBody=im.hidGear=false;
    for(const k in this.parts)this.parts[k].visible=true;
    if(this.hair)this.hair.visible=true;
    if(this.lamp)this.lamp.visible=true;
    this.tampil();
   }
   return;
  }
  for(let i=0;i<im.parts.length;i++){
   const o=im.parts[i],u=smooth(o.t0,o.t1,p);
   o.g.visible=u>.005;
   if(o.g.visible){
    const sc=lerp(.01,1,u),k=1-u;
    o.g.scale.setScalar(sc);
    o.g.position.set(o.off[0]*k,o.off[1]*k,o.off[2]*k);
   }
  }
  // faceplate helm menutup dengan engsel di akhir transformasi
  const fpU=smooth(.60,.88,p);
  im.fp.rotation.x=lerp(-1.18,0,fpU);
  // mata & Arc Reactor menyala terang saat helm terkunci dan saat boost
  const eyeU=smooth(.76,.98,p),fb=clamp(this.flyBoost||0),fm=clamp(this.flyMove||0);
  const pulse=.92+.08*Math.sin(this.t*14);
  im.mEye.emissiveIntensity=eyeU*(4.2+fb*2.4)*pulse;
  im.mGlow.emissiveIntensity=smooth(.02,.28,p)*(3.6+fb*2.6+fm*.8)*pulse;
  // flap sayap punggung terbuka sedikit saat transformasi/hover/boost
  const tr=Math.sin(p*Math.PI),flapOpen=.12+tr*.32+fb*.42+(1-fm)*(this.fly||0)*.14;
  for(const f of im.flaps){f.piv.rotation.y=f.s*-flapOpen;f.piv.rotation.x=flapOpen*.5}
  // cincin energi nanotech menyapu naik/turun selama transisi
  const inTr=p>.02&&p<.98;
  im.ring.visible=im.ring2.visible=inTr;
  if(inTr){
   const y=lerp(.08,1.78,p),s=.95+Math.sin(p*Math.PI)*.32;
   im.ring.position.y=y;im.ring.scale.set(s,1,s);im.ring.rotation.z=this.t*8;
   im.ringM.opacity=Math.sin(p*Math.PI)*.85;
   im.ring2.position.y=clamp(y-(this.ironOn?.14:-.14),.05,1.82);im.ring2.scale.set(s*.88,1,s*.88);im.ring2.rotation.z=-this.t*11;
   im.ring2M.opacity=Math.sin(p*Math.PI)*.65;
  }
  // sembunyikan perlengkapan & tubuh pendaki saat tertutup armor penuh
  if(!this.rig){
   const hg=p>.25,hb=p>.52;
   if(hg!==im.hidGear||hb!==im.hidBody){
    im.hidGear=hg;im.hidBody=hb;
    if(hb){
     for(const k in this.parts)this.parts[k].visible=false;
     if(this.hair)this.hair.visible=false;
     if(this.flag)this.flag.visible=false;
     if(this.ponco)this.ponco.visible=false;
     if(this.lamp)this.lamp.visible=false;
     for(const b of this.byg)b.pakai=false;
    }else{
     for(const k in this.parts)this.parts[k].visible=true;
     if(this.hair)this.hair.visible=true;
     if(this.lamp)this.lamp.visible=!hg;
     this.byg[0].pakai=true;
     this.tampil();
     if(hg){for(const k of['pack','mat','straps','beanie','buff'])if(this.parts[k])this.parts[k].visible=false;if(this.flag)this.flag.visible=false;if(this.ponco)this.ponco.visible=false}
    }
   }
  }
 }
 init(){this.ph=Math.random();this.spd=0;this.ngos=0;this.sit=0;this.yaw=0;this.air=0;this.lean=0;this.brace=0;this.roll=0;this.pos=this.root.position;this.t=Math.random()*9;this.L1=H(J.hip[0]-J.knee[0],J.hip[1]-J.knee[1],.012);this.L2=H(J.knee[1]-J.ank[1],.032);this.fy=[0,0];this.py=0;this.look=0;this.wave=0;this.stepCb=null;this.dip=0;this.jong=0;this.lie=0;this.tumble=0;this.duck=0;this.seat=0;this.packed=true;this.mk=0;this.mtl=false;this.jk=0;this.jkt=false;this.lg=0;this.np=0;this.fly=0;this.flyMove=0;this.flyVert=0;this.flyBoost=0;this.iron=0;this.ironOn=false}
 // pendaki lain yang agak jauh memakai bentuk ringan
 rinci(on){if(this.rc===on)return;this.rc=on;for(const k in this.parts){const s=this.parts[k];s.hi??=s.geometry;s.geometry=on?s.hi:s.lo??=s.warna()}}
 setPack(on){if(this.packed===on)return;this.packed=on;this.tampil()}
 // jas hujan menutupi ransel, jadi ransel di balik jas tidak perlu digambar
 tampil(){if(this.rig)return;if(this.iron>.52)return;const hg=this.iron>.25,on=this.packed&&!hg,m=this.mk>.62&&!hg,r=on&&!m;this.byg[1].pakai=r;this.byg[2].pakai=m&&on;for(const k of['pack','mat','straps'])this.parts[k].visible=r;this.flag.visible=r;this.gear.visible=!this.packed&&!this.noGear&&!hg;this.ponco.visible=this.mk>.01&&!hg}
 /* kain tidak ikut berdiri saat lengan terangkat: arahnya dibatasi sampai mendatar, lalu melorot dari lengan */
 kainLengan(){_kr.copy(this.root.quaternion).invert();for(let i=0;i<2;i++){const s=i?'R':'L',U_=this.kn[i*2],F_=this.kn[i*2+1];for(const[n,o,mak]of[['ua'+s,U_,-.25],['fa'+s,F_,-.18]]){this.b[n].getWorldQuaternion(o.quaternion).premultiply(_kr);const d=_kd.set(0,-1,0).applyQuaternion(o.quaternion);if(d.y>mak){let h=H(d.x,d.z);if(h<.15){d.z+=.15;h=H(d.x,d.z)}const k=Math.sqrt(1-mak*mak)/h;_ke.set(d.x*k,mak,d.z*k);_kd.set(0,-1,0).applyQuaternion(o.quaternion);o.quaternion.premultiply(_kq.setFromUnitVectors(_kd,_ke))}}
   this.root.worldToLocal(this.b['ua'+s].getWorldPosition(U_.position));const a=REST['ua'+s],b=REST['fa'+s];F_.position.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).applyQuaternion(U_.quaternion).add(U_.position);U_.updateMatrixWorld(true);F_.updateMatrixWorld(true)}}
 mantel(on,cepat){this.mtl=!!on;if(cepat){this.mk=on?1:0;this.np=this.packed?0:1;this.kain_()}}
 jaket(on,cepat){this.jkt=!!on;if(cepat){this.jk=on?1:0;if(!this.rig&&this.uB)this.uB.uJk.value=this.jk}}
 kain_(){if(!this.rig){this.uP.uPk.value.set(this.mk,this.np,this.lg,this.uP.uPk.value.w);this.uB.uMk.value=smooth(.45,.8,this.mk)}this.tampil()}
 update(dt,hf){if(this.mtl||this.mk>0){const a=this.mk;this.mk=clamp(a+(this.mtl?dt:-dt)/1.15);this.np=damp(this.np,this.packed?0:1,7,dt);this.lg=damp(this.lg,clamp(this.spd*.24+Math.abs(this.acc||0)*.03,0,1.4)*(1-this.sit),4,dt);this.kain_()}if(this.jkt||this.jk>0){this.jk=clamp(this.jk+(this.jkt?dt/1.35:-dt/1.20));if(!this.rig&&this.uB)this.uB.uJk.value=this.jk}const b=this.b,R=this.root,sc=R.scale.x,TP=Math.PI*2;this.t+=dt;/* begitu aksi selesai atau dibatalkan, lengan kembali perlahan dari pose terakhirnya */if(this.akL&&!this.aksi){this.lepas=1;(this.qL??=LENGAN.map(()=>new T.Quaternion())).forEach((q,i)=>q.copy(b[LENGAN[i]].quaternion))}this.akL=!!this.aksi;this.lepas=mx(0,(this.lepas||0)-dt/.38);const v=this.spd/sc;
  // percepatan dan laju belok dihaluskan: badan condong saat mulai, berhenti, dan menikung
  {const k=mx(dt,.004),dy=((this.yaw-(this.oy??this.yaw)+Math.PI)%TP+TP)%TP-Math.PI;this.oy=this.yaw;this.acc=damp(this.acc||0,clamp((v-(this.ov??v))/k,-9,9),5,dt);this.ov=v;this.tr=damp(this.tr||0,clamp(dy/k,-5,5),6,dt)}
  const run=smooth(2.9,4.5,v),stride=.72+.31*v+.36*run,st=lerp(lerp(.63,.57,smooth(.6,2.5,v)),.39,run),mv=smooth(.03,.75,v),old=this.ph;this.ph+=v/stride*dt;const sy=Math.sin(this.yaw),cy=Math.cos(this.yaw);R.rotation.y=this.yaw;const cs=o=>Math.cos((this.ph-o)*TP);
  const y0=this.pos.y,W=(x,z)=>(hf(this.pos.x+(x*cy+z*sy)*sc,this.pos.z+(-x*sy+z*cy)*sc)-y0)/sc;const ft=[],rl=[0,0],sit=this.sit,air=this.air,D=stride*st,off=-lerp(.05,.10,run)*smooth(.8,2.4,v),idl=(1-mv)*(1-sit)*(1-mn(1,air)),wt=Math.sin(this.t*.42)+.35*Math.sin(this.t*.97),ws=clamp(wt*1.6,-1,1)*idl*(1-this.brace);let low=0;
  for(let i=0;i<2;i++){const g=i?-1:1,p=((this.ph+i*.5)%1+1)%1;let z,l=0,pit=0;
   if(p<st){/* menapak: tumit dulu, telapak rata, lalu bertolak dari jari */const q=p/st;z=D*(.5-q);const hs=smooth(.16,0,q),to=smooth(lerp(.55,.42,run),1,q);pit=to*to*lerp(.78,.95,run)-hs*lerp(.34,.10,run)*smooth(.7,1.5,v);l=0;rl[i]=smooth(.45,1,q)}
   else{/* mengayun: kecepatan awal dan akhir menyambung dengan tapak */const q=(p-st)/(1-st),m=-D/st*(1-st)*.8,q2=q*q,q3=q2*q;z=(2*q3-3*q2+1)*-D/2+(q3-2*q2+q)*m+(3*q2-2*q3)*D/2+(q3-q2)*m;l=Math.sin(Math.PI*Math.pow(q,.82))*lerp(.055,.13,run)+Math.exp(-(((q-.34)/.22)**2))*lerp(.045,.20,run)*smooth(0,.12,q);pit=lerp(lerp(.78,.95,run)+Math.sin(mn(1,q*2.6)*Math.PI)*lerp(.16,.55,run),-lerp(.34,.10,run)*smooth(.7,1.5,v),smooth(.06,.92,q));rl[i]=1-smooth(0,.45,q)}
   z=(z+off)*mv;l*=mv;pit*=mv;let x=g*lerp(.115,lerp(.078,.052,run),mv);z=lerp(z+(1-mv)*(i?-.07:.05),(this.seat?.40:.53)+(i?.07:0),sit);x=lerp(x,g*(this.seat?.12:.17),sit);l=lerp(l,.02,sit)+air*(i?.22:.12);z+=air*(i?-.15:.2);x+=g*(this.brace*.09+this.jong*.07);z+=this.jong*(i?-.10:.14);z+=this.brace*(i?-.28:.24);const h=air>.3?0:W(x,z);const gh=this.fy[i]=damp(this.fy[i],h,24,dt);const sl=air>.3?0:clamp((W(x,z+.1)-W(x,z-.1))/.2,-.8,.8);ft.push([x,gh+l,z,pit-Math.atan(sl)*(1-smooth(.02,.1,l)*.5)]);low=mn(low,gh);const was=((old+i*.5)%1+1)%1;if(was>st&&p<=st&&mv>.4&&air<.1&&this.stepCb)this.stepCb(i,this.pos.x+(x*cy+z*sy),this.pos.z+(-x*sy+z*cy))}
  const up=clamp((this.fy[0]+this.fy[1])*.5,-.3,.35);this.py=damp(this.py,mx(low+.03,mn(up,low+.25))*(1-sit)+low*sit,14,dt);const br=Math.sin(this.t*1.7)*.006;
  const ngos=this.ngos*(1-sit)*(1-mn(1,air))*(1-this.brace)*(1-this.duck)*(1-this.jong);
  const bungkuk=ngos*lerp(1,.22,mv)*(1-(this.bal||0)),tarikNapas=Math.sin(this.t*9)*ngos;
  const mid=st*.5,al=clamp(this.acc*.030,-.16,.13)*(1-sit),bank=clamp(-this.tr*.030*mn(1,v/2.5),-.13,.13),lean=this.lean+run*.20+mv*.045+al+this.brace*.38+this.duck*.85+this.jong*.62,pel=b.pelvis,act=mv*(1-sit);
  // pinggul: pindah ke kaki tumpuan, turun di sisi yang mengayun, dan ikut maju bersama kaki depan
  const sw=cs(mid),px=sw*lerp(.026,.012,run)*act+ws*.030,pz=-lean*.10*(1-sit)-.05*sit,ry=-cs(0)*lerp(.13,.17,run)*act,rz=sw*lerp(.055,.045,run)*act+ws*.045;
  pel.rotation.set(lean*.40-sit*.12+bungkuk*.36,ry,rz+this.roll*.5+bank);const fl=run*act*(1-mn(1,air));
  /* duduk di tanah: panggul menapak pada tanah tepat di bawahnya, bukan pada tinggi kaki */{const d=sit>.01&&!this.seat?clamp(mx(W(0,-.12),W(0,.02)),-.25,.25):0;this.dd=sit>.01?damp(this.dd||0,d,12,dt):d}
  let py=lerp(.925-this.brace*.14-this.dip*.18-this.duck*.30-this.jong*.47-.045*fl+Math.cos((this.ph-(st+.5)/2)*2*TP)*.042*fl,this.seat?this.seat+.095:.125+this.dd,sit)+this.py*(1-sit);
  // panggul setinggi jangkauan kaki, sehingga badan naik turun seperti bandul saat melangkah
  const foot=ft.map(f=>{const pt=f[3];return[f[0],f[1]+J.ank[1]*Math.cos(pt)+mx(0,pt)*.13+mx(0,-pt)*.02,f[2]+J.ank[2]-Math.sin(mx(0,pt))*.02+mx(0,pt)*.045]}),RL=(this.L1+this.L2)*.988;
  if(sit<.4&&air<.3){let cap=9;for(let i=0;i<2;i++){const f=foot[i],dz=f[2]-pz,dx=f[0]-px-J.hip[0]*(i?-1:1);cap=mn(cap,f[1]+Math.sqrt(mx(.12,RL*RL-dz*dz-dx*dx))+.02+rl[i]*.16*run)}const k=.035,d=cap-py;/* minimum halus */py-=d>k?0:d<-k?-d:(k-d)*(k-d)/(4*k);py=mx(py,lerp(.50,.40,this.jong)+this.py)}
  this.pyS=damp(this.pyS??py,py,30,dt);pel.position.set(px,this.pyS,pz);
  const cr=cs(.03),tl=clamp(this.tr*.06,-.22,.22)*(1-sit);
  b.spine.rotation.set(lean*.42+sit*.26+br*1.5+bungkuk*.54+tarikNapas*.035,cr*lerp(.10,.14,run)*act+tl*.5,-rz*.55+this.roll*.4+bank*.4);b.chest.rotation.set(lean*.26+.04+sit*.1+br*2.5+bungkuk*.25+tarikNapas*.052+Math.cos((this.ph-mid*.6)*2*TP)*.018*act,cr*lerp(.12,.17,run)*act+tl*.5,-rz*.55+this.roll*.3);
  const tw=ry+cr*lerp(.22,.31,run)*act+tl;const jkAnim=this.jk>0&&this.jk<1?Math.sin(this.jk*Math.PI):0;b.neck.rotation.set(-lean*.48-.03-bungkuk*.19,this.look*.4-tw*.45,-(this.roll*.6+bank*.7));b.head.rotation.set(-lean*.36-sit*.12-this.duck*.1+jkAnim*.24+Math.sin(this.t*.43)*.03-Math.cos((this.ph-mid*.6)*2*TP)*.014*act,this.look*.6-tw*.45+Math.sin(this.t*.31)*.12*(1-mv)+tl*1.3,-(this.roll*.5+bank*.6)-ws*.02);if(this.aksi)this.aksi.badan(this,b);else if(this.peran)this.peran.badan(this,b);
  _q.copy(pel.quaternion).invert();for(let i=0;i<2;i++){const s=i?'R':'L',g=i?-1:1,pt=ft[i][3],h=_v.set(J.hip[0]*g,J.hip[1]-.95,0).applyQuaternion(pel.quaternion).add(pel.position),dx=foot[i][0]-h.x,dy=foot[i][1]-h.y,dz=foot[i][2]-h.z;const RM=(this.L1+this.L2)*.997,sf=.045;let D=mx(.25,H(dx,dy,dz));if(D>RM-sf)D=RM-sf*Math.exp(-(D-RM+sf)/sf);/* lutut tidak mengunci mendadak */const A=Math.acos(clamp((this.L1**2+D*D-this.L2**2)/(2*this.L1*D),-1,1)),K=Math.PI-Math.acos(clamp((this.L1**2+this.L2**2-D*D)/(2*this.L1*this.L2),-1,1));const th=-(Math.atan2(dz,-dy)+A),out=Math.atan2(dx,-dy||.01)*(1-sit*.4);
    b['th'+s].quaternion.copy(_q).multiply(_qt.setFromEuler(_et.set(th,g*.06+g*sit*.1,clamp(out,-.5,.5),'ZXY')));b['sh'+s].rotation.set(K,0,0);b['ft'+s].rotation.set(pt-th-K,0,-clamp(out,-.4,.4));
    if(sit>.002){/* duduk: lutut menghadap ke atas dan sedikit membuka, kaki tidak saling silang */const dl=1/(H(dx,dy,dz)||1),d=_sd.set(dx*dl,dy*dl,dz*dl),P=_sp.set(g*(this.seat?.10:.26),1,.30);P.addScaledVector(d,-P.dot(d)).normalize();const t=_st.copy(d).multiplyScalar(Math.cos(A)).addScaledVector(P,Math.sin(A)),Z=_sz.copy(P).addScaledVector(t,-P.dot(t)).normalize();_sy.copy(t).negate();_sx.crossVectors(_sy,Z);const Q=_sq.setFromRotationMatrix(_sm.makeBasis(_sx,_sy,Z));b['th'+s].quaternion.slerp(_qt.copy(_q).multiply(Q),sit);Q.multiply(_qt.setFromEuler(_et.set(K,0,0,'XYZ')));_qt.copy(Q).invert().multiply(Q.setFromEuler(_et.set(pt,g*.22,0,'YXZ')));b['ft'+s].quaternion.slerp(_qt,sit)}}
  // lengan berayun berlawanan dengan kaki; siku dan pergelangan menyusul sedikit
  const np=this.npS=damp(this.npS??(this.noPole||!this.packed?1:0),this.noPole||!this.packed?1:0,9,dt);for(let i=0;i<2;i++){const s=i?'R':'L',g=i?-1:1,sg=i?1:-1,fw=sg*cs(.03),el=sg*cs(.09),hw=sg*cs(.15);let ux=lerp(lerp(-.30,-.02,np),-.10,run)-(fw*lerp(lerp(.36,.42,np),.72,run)-.04)*mv,fx=lerp(lerp(-.98,lerp(-.22,-.42,mv),np),-1.52,run)-el*lerp(lerp(.24,.20,np),.34,run)*mv;ux+=Math.sin(this.t*.9+i*2)*.02*idl;ux=lerp(ux,-.42,sit);fx=lerp(fx,-.95,sit);let uz=g*lerp(.05-.02*mv,.10,run)*(1-sit)-rz*.4;if(air>.2){ux-=.5*air;uz+=g*.5*air}ux-=this.brace*.45+this.jong*.55;/* kedua tangan terangkat saat memakai atau melepas jas hujan */if(this.mk>0&&this.mk<1){const q=Math.sin(this.mk*Math.PI);ux=lerp(ux,-2.3,q);fx=lerp(fx,-.9,q);uz+=g*.25*q}/* animasi 3 tahap memakai/melepas jaket tebal: masukkan lengan -> rapatkan depan -> naikkan ritsleting */else if(this.jk>0&&this.jk<1){const q=this.jk,p1=Math.sin(clamp((q-i*.08)/.38)*Math.PI),p2=Math.sin(clamp((q-.36)/.34)*Math.PI),p3=clamp((q-.66)/.32),e3=Math.sin(p3*Math.PI);ux=lerp(ux,-.58,p1);fx=lerp(fx,-1.18,p1);uz+=g*.88*p1;ux=lerp(ux,-.94,p2);fx=lerp(fx,-1.44,p2);uz=lerp(uz,-g*.26,p2);if(i==1){ux=lerp(ux,lerp(-.76,-1.52,p3),e3);fx=lerp(fx,lerp(-1.26,-1.70,p3),e3);uz=lerp(uz,.34,e3)}else{ux=lerp(ux,-.68,e3);fx=lerp(fx,-1.22,e3);uz=lerp(uz,-.22,e3)}}ux=lerp(ux,-.69+tarikNapas*.03,bungkuk);fx=lerp(fx,-.30,bungkuk);uz=lerp(uz,g*.13,bungkuk);uz+=g*(this.bal||0)*1.0;fx+=(this.bal||0)*.6;if(i==0&&this.wave>0){ux=lerp(ux,-.25,this.wave);uz=lerp(uz,1.22,this.wave);fx=lerp(fx,-.25,this.wave)}
    b['ua'+s].rotation.set(ux,g*-(.08+.16*run*mx(0,fw)),uz);b['fa'+s].rotation.set(fx,g*-.18*run,i==0?this.wave*(1.45+Math.sin(this.t*8)*.22):0);b['ha'+s].rotation.set(.12-hw*.16*mv,0,0)}
  // rebahan telentang (lie) atau jatuh tersungkur (tumble)
  const L=mx(this.lie,this.tumble);if(L>.002){const F=this.tumble>this.lie,q=L*L*(3-2*L),E=(o,x,y,z)=>o.quaternion.slerp(_e.setFromEuler(_eu.set(x,y,z)),q);pel.position.lerp(_v.set(0,F?.125:.135,F?.1:-.05),q);if(F)pel.position.y+=Math.sin(L*Math.PI)*.10;E(pel,(F?1.52:-1.52)-(this.tilt||0),0,F?.12:0);E(b.spine,F?-.04:.03,0,0);E(b.chest,F?-.06:.05,0,0);E(b.neck,F?-.25:.16,0,0);E(b.head,F?-.3:.12,F?.6:Math.sin(this.t*.2)*.25,0);
   for(let i=0;i<2;i++){const s=i?'R':'L',g=i?-1:1;if(F){E(b['th'+s],i?-.35:.06,0,g*.13);E(b['sh'+s],i?.7:.15,0,0);E(b['ft'+s],.9,0,0);E(b['ua'+s],i?-2.5:-1.9,0,g*.75);E(b['fa'+s],-.7,0,0)}else{E(b['th'+s],i?-.92:-.02,0,g*.07);E(b['sh'+s],i?1.62:.06,0,0);E(b['ft'+s],i?-.65:.25,0,0);E(b['ua'+s],.10,g*-1.05,g*.16);E(b['fa'+s],-1.62+br*4,0,0)}E(b['ha'+s],0,0,0)}}
  // pose terbang gaya Iron Man: melayang tegak stabil dengan repulsor saat diam, menukik horizontal aerodinamis saat melaju
  this.updateIron(dt);
  const FL=clamp(this.fly||0),IR=clamp(this.iron||0),TR=Math.sin(IR*Math.PI);
  if(FL>.002||TR>.01){
   const q=FL*FL*(3-2*FL),fm=clamp(this.flyMove||0),fv=clamp(this.flyVert||0,-1,1),fb=clamp(this.flyBoost||0);
   const E=(o,x,y,z,w=q)=>o.quaternion.slerp(_e.setFromEuler(_eu.set(x,y,z)),w);
   if(FL>.002){
    const bob=Math.sin(this.t*2.6)*.042*(1-fm*.65),bank=clamp(-this.tr*.14*(.35+fm*.65),-.42,.42);
    pel.position.lerp(_v.set(0,lerp(1.02,1.12,fm)+bob,0),q);
    const pitch=lerp(.15-fv*.08,1.22+fb*.15-fv*.12,fm);
    E(pel,pitch,0,bank);
    E(b.spine,lerp(-.07,-.14,fm),0,bank*.25);
    E(b.chest,lerp(-.08,-.16,fm),0,bank*.2);
    E(b.neck,lerp(-.04,-.46-fb*.07,fm),this.look*.25,-bank*.35);
    E(b.head,lerp(-.02,-.46-fb*.07,fm),this.look*.45,-bank*.35);
    for(let i=0;i<2;i++){
     const s=i?'R':'L',g=i?-1:1;
     // hover: satu lutut sedikit menekuk khas Iron Man; melaju: kedua kaki lurus rapat ke belakang
     const thX=lerp(i?-.32:-.08,i?.04:-.02,fm),shX=lerp(i?.54:.14,i?.10:.06,fm);
     E(b['th'+s],thX,0,g*lerp(.065,.038,fm));
     E(b['sh'+s],shX,0,0);
     E(b['ft'+s],lerp(.58,.76,fm),0,0);
     // lengan sedikit terbuka ke belakang saat hover, lalu merapat aerodinamis ke belakang saat melaju
     E(b['ua'+s],lerp(.28,.46+fb*.10,fm),g*lerp(-.12,-.18,fm),g*lerp(.42,.20-fb*.05,fm));
     E(b['fa'+s],lerp(-.14,-.06,fm),0,0);
     E(b['ha'+s],lerp(-.52,-.42,fm),0,g*-.12);
    }
   }
   // animasi pose heroik saat transformasi armor Iron Man (dada membusung, lengan membuka, kepala sedikit mendongak)
   if(TR>.01){
    const tw=TR*(1-fm*.65);
    pel.position.y+=tw*.12;
    E(b.chest,-.18,0,0,tw*.65);
    E(b.head,-.16,0,0,tw*.55);
    for(let i=0;i<2;i++){
     const s=i?'R':'L',g=i?-1:1;
     E(b['ua'+s],.18,g*-.22,g*.82,tw*.75);
     E(b['fa'+s],-.32,0,0,tw*.65);
     E(b['ha'+s],-.68,0,g*-.18,tw*.75);
    }
   }
  }
  if(this.jets){
   const on=FL>.04,fm=clamp(this.flyMove||0),fb=clamp(this.flyBoost||0),fv=mx(0,this.flyVert||0);
   const pulse=.88+.08*Math.sin(this.t*46)+.04*Math.sin(this.t*79),pwr=FL*(.64+fm*.58+fb*.82+fv*.34)*pulse;
   if(this.jetU){this.jetU.uTime.value=this.t;this.jetU.uPower.value=on?clamp(FL*(.78+fm*.28+fb*.42+fv*.18),0,1.65):0;this.jetU.uBoost.value=fb}
   for(let i=0;i<this.jets.length;i++){
    const jt=this.jets[i];jt.g.visible=on;
    if(on){
     const k=i<2?pwr*.86:pwr*1.08,w=clamp(.92+fb*.28+.06*Math.sin(this.t*63+i*2),.75,1.45);
     jt.inner.scale.set(w*.96,clamp(k,.28,2.5),w*.96);
     jt.outer.scale.set(w,clamp(k*(1.05+fb*.25),.32,2.85),w);
     const cs=clamp(.85+fb*.35+.12*Math.sin(this.t*54+i),.6,1.6);
     jt.core.scale.setScalar(cs);
    }
   }
  }
  /* kedipan acak, dan jari yang mengendur saat tidak memegang tongkat */if(this.rahang){this.kd=(this.kd??2)-dt;if(this.kd<-.17)this.kd=Math.random()<.18?.12:1.6+Math.random()*3.6;const k=this.kd<0?Math.sin(clamp(-this.kd/.17)*Math.PI):0;this.rahang.value.z=mx(k,this.lie>.9?1:0,ngos*(.28+tarikNapas*.17));const j=this.jari,g=this.genggam||this.aksi?this.aksi.jari||[.35,.45]:[np*.8,np*.8];j.x=damp(j.x,g[0],10,dt);j.y=damp(j.y,g[1],10,dt)}
  R.updateMatrixWorld(true);const iv=_m.copy(R.matrixWorld).invert();if(!this.aksi&&!this.peran){if(sit>.02&&L<.5&&FL<.2)this.tumpu(iv,sit*(1-L*2));if(this.lepas>0&&FL<.2){const k=smooth(0,1,this.lepas);LENGAN.forEach((n,i)=>b[n].quaternion.slerp(this.qL[i],k));b.chest.updateMatrixWorld(true)}}if(this.aksi)this.aksi.lengan(this,iv);else if(this.peran)this.peran.lengan(this,iv);for(let i=0;i<2;i++){const s=i?'R':'L',g=i?-1:1,pl=this.poles[i];const rb=!this.packed&&!this.noGear&&!this.noPole&&!this.peran&&(this.sit>.3||this.lie>.3);if(rb){/* tongkat disandarkan pada ransel yang diletakkan */const q=this.gear.position;pl.visible=true;pl.position.set(q.x-.07+i*.13,q.y+.90+.95,q.z-.10);pl.quaternion.setFromUnitVectors(DN,_b.set(i*.05-.02,-.95,.58).normalize());continue}pl.visible=!(this.noPole||FL>.15||IR>.10||this.mk>.02&&this.mk<.98||this.jk>.02&&this.jk<.98||!this.packed||this.tumble>.25||this.aksi||i==0&&this.wave>.1);_a.set(g*-.016,-.098,.016).applyMatrix4(b['ha'+s].matrixWorld).applyMatrix4(iv);const o=ft[1-i];const lift=mx(0,o[1]-this.fy[1-i])*.7;_b.set(g*.33,this.fy[1-i]+lift+(sit>.5?0:0),lerp(o[2]*.9+.10,.25,sit)-run*.35);if(air>.2||run>.6)_b.set(_a.x+g*.12,_a.y-.8,_a.z-.7);_b.sub(_a);if(_b.length()<1.0&&run<.6&&sit<.5){/* tancapkan miring ke belakang */const need=Math.sqrt(mx(.01,1.13*1.13-_b.y*_b.y-_b.x*_b.x));_b.z=-need*.75}pl.position.copy(_a);pl.quaternion.setFromUnitVectors(DN,_b.normalize())}if(this.mk>0)this.kainLengan()}
 // duduk santai: kedua lengan bawah bertumpu di lutut
 tumpu(iv,w){const b=this.b;b.chest.matrixWorld.decompose(_sx,_qc,_sy);_qc.premultiply(_sq.setFromRotationMatrix(_sm.extractRotation(iv)));for(let i=0;i<2;i++){const s=i?'R':'L',g=i?-1:1,k=w*(i==0?1-clamp(this.wave):1)*(this.mk>0&&this.mk<1?1-Math.sin(this.mk*Math.PI):1)*(this.jk>0&&this.jk<1?1-Math.sin(this.jk*Math.PI):1);if(k<.01)continue;const ua=b['ua'+s],fa=b['fa'+s],u=REST['ua'+s],f=REST['fa'+s],h=REST['ha'+s];_sx.set(f[0]-u[0],f[1]-u[1],f[2]-u[2]);_sy.set(h[0]-f[0],h[1]-f[1],h[2]-f[2]);const l1=_sx.length(),l2=_sy.length();
   const o=_sp.setFromMatrixPosition(ua.matrixWorld).applyMatrix4(iv),p=_st.setFromMatrixPosition(b['sh'+s].matrixWorld).applyMatrix4(iv);p.x-=g*(this.seat?.0:.035);p.y+=this.seat?.085:.075;p.z+=this.seat?-.02:.075;p.sub(o);let d=mn(p.length(),(l1+l2)*.99);p.normalize();const c=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),e=_sz.set(g*.75,-1,-.15);e.addScaledVector(p,-e.dot(p)).normalize();const A=_sd.copy(p).multiplyScalar(c*l1).addScaledVector(e,Math.sqrt(1-c*c)*l1),B=p.multiplyScalar(d).sub(A).normalize();A.normalize();
   _qa.setFromUnitVectors(_sx.normalize().applyQuaternion(_qc),A).multiply(_qc);_qb.setFromUnitVectors(_sy.normalize().applyQuaternion(_qa),B).multiply(_qa);ua.quaternion.slerp(_sq.copy(_qc).invert().multiply(_qa),k);fa.quaternion.slerp(_sq.copy(_qa).invert().multiply(_qb),k);b['ha'+s].rotation.set(lerp(.12,.42,k),0,0);ua.updateMatrixWorld(true)}}
 headPos(o){return this.b.head.getWorldPosition(o)}
 jetNozzles(out){if(!this.jets)return 0;let n=0;for(let i=0;i<this.jets.length;i++){const g=this.jets[i].g;if(!g.visible)continue;const o=out[n]||(out[n]={p:new T.Vector3(),d:new T.Vector3(),hand:i<2});g.getWorldPosition(o.p);o.d.set(0,-1,0).transformDirection(g.matrixWorld).normalize();o.hand=i<2;n++}return n}
}
const LENGAN=['uaL','faL','haL','uaR','faR','haR'],_sd=new T.Vector3(),_sp=new T.Vector3(),_st=new T.Vector3(),_sx=new T.Vector3(),_sy=new T.Vector3(),_sz=new T.Vector3(),_sq=new T.Quaternion(),_qa=new T.Quaternion(),_qb=new T.Quaternion(),_qc=new T.Quaternion(),_sm=new T.Matrix4();const _kr=new T.Quaternion(),_kq=new T.Quaternion(),_kd=new T.Vector3(),_ke=new T.Vector3();const _m=new T.Matrix4(),_e=new T.Quaternion(),_eu=new T.Euler();const _qt=new T.Quaternion(),_et=new T.Euler();
