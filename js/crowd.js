// Pendaki lain di room: satu geometri gabungan, tulang di tekstur, 3 tingkat detail = 3 draw call untuk 40 orang
import * as T from 'three';
import {patch,depthMat,BUMP} from './gfx.js';
import {Hiker,BONES,REST,PAL,bakeHiker,col,fabric,outfit,KAINC,KAINN} from './hiker.js';
import {noise,clamp,damp,lerp} from './util.js';
export const MAXP=40;const NB=24,PX=NB*3,TW=PX+9,[PKC,PKS,PKP,PONY,PL,PR,GEAR]=[17,18,19,20,21,22,23];
const SL='abpkthsu',SENT=Object.fromEntries([...SL].map((k,i)=>[k,-1-i]));
const bi=Object.fromEntries(BONES.map((b,i)=>[b,i]));
class Buf{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.m=[];this.si=[];this.sw=[];this.i=[]}
 get count(){return this.p.length/3}
 add(g,c,m,sk,M){const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,o=this.count,v=new T.Vector3(),nm=M&&new T.Matrix3().getNormalMatrix(M);for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i);if(M)v.applyMatrix4(M);const q=[v.x,v.y,v.z];this.p.push(...q);v.fromBufferAttribute(N,i);if(M)v.applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);this.u.push(U?U.getX(i):0,U?U.getY(i):0);this.c.push(...c(i,q,v));this.m.push(...m);const s=sk(i);this.si.push(...s[0]);this.sw.push(...s[1])}
  if(g.index)for(const i of g.index.array)this.i.push(o+i);else for(let i=0;i<P.count;i++)this.i.push(o+i)}
 // sederhanakan dengan menggabungkan titik yang berdekatan
 cluster(from,cell){const o=new Buf,mp=new Map,id=[],w=[];for(let i=0;i<from.count;i++){const a=i*3,b=i*4,k=[0,1,2].map(q=>Math.round(from.p[a+q]/cell)).join()+'|'+from.si[b]+(from.n[a+2]>0?'+':'-')+(from.part[i]);let j=mp.get(k);if(j==null){j=o.count;mp.set(k,j);w.push(0);o.p.push(0,0,0);o.n.push(0,0,0);o.u.push(from.u[i*2],from.u[i*2+1]);o.c.push(...from.c.slice(b,b+4));o.m.push(...from.m.slice(a,a+3));o.si.push(...from.si.slice(b,b+4));o.sw.push(...from.sw.slice(b,b+4))}w[j]++;for(let q=0;q<3;q++){o.p[j*3+q]+=from.p[a+q];o.n[j*3+q]+=from.n[a+q]}id.push(j)}
  for(let j=0;j<w.length;j++){const l=Math.hypot(o.n[j*3],o.n[j*3+1],o.n[j*3+2])||1;for(let q=0;q<3;q++){o.p[j*3+q]/=w[j];o.n[j*3+q]/=l}}for(let t=0;t<from.i.length;t+=3){const a=id[from.i[t]],b=id[from.i[t+1]],c=id[from.i[t+2]];if(a!=b&&b!=c&&a!=c)o.i.push(a,b,c)}return o}
 geo(n){const g=new T.InstancedBufferGeometry(),A=(k,a,s,C=Float32Array)=>g.setAttribute(k,new T.BufferAttribute(new C(a),s));A('position',this.p,3);A('normal',this.n,3);A('uv',this.u,2);A('aC',this.c,4);A('aM',this.m,3);A('sI',this.si,4);A('sW',this.sw,4);g.setIndex(this.i);const a=new T.InstancedBufferAttribute(new Float32Array(n),1);a.setUsage(T.DynamicDrawUsage);g.setAttribute('aI',a);g.instanceCount=0;return g}}
async function build(){const C=await bakeHiker(),cc=new T.Color(),hex=(h,q=1)=>{cc.set(h);return[cc.r*q,cc.g*q,cc.b*q,0]};
 const body=new Buf;body.part=[];let pi=0;const gear=k=>k=='pack'||k=='mat';
 for(const k in C){const g=C[k],si=g.attributes.skinIndex,sw=g.attributes.skinWeight,ro=k=='head'?.52:k=='boot'?.62:k=='jacket'?.6:k=='pack'?.68:.86,mp=k=='straps'||gear(k)?{[bi.chest]:PKC,[bi.spine]:PKS,[bi.pelvis]:PKP}:{};
  const c=(i,q,v)=>{const h=col(k,q[0],q[1],q[2],v.y,SENT),z=1+noise(q[0]*30+q[1]*9,q[1]*30+q[2]*25)*.09;return h<0?[z,z,z,-h]:hex(h,z)},m=[ro,k=='head'||k=='boot'?0:1,0];
  const n0=body.count;body.add(g,c,m,i=>[[0,1,2,3].map(a=>{const b=si.getComponent(i,a);return mp[b]??b}),[0,1,2,3].map(a=>sw.getComponent(i,a))]);for(let i=n0;i<body.count;i++)body.part.push(pi);pi++;
  // salinan ransel yang diletakkan di tanah saat istirahat
  if(gear(k)){const n1=body.count;body.add(g,c,m,()=>[[GEAR,0,0,0],[1,0,0,0]]);for(let i=n1;i<body.count;i++)body.part.push(pi);pi++}}
 const R=(b,g,h,m,x,y,z)=>[b,g.translate(x,y,z),h,m],small=(l)=>{const S=l?[8,5]:[16,10],o=[];
  if(l<2){for(const s of[-1,1])o.push(R(bi.head,new T.SphereGeometry(.0245,...S).scale(1.05,.80,.34).rotateY(s*.3),0x0a0a0c,[.1,0,0],s*.030,1.647,.090));o.push(R(bi.head,new T.TorusGeometry(.081,.0026,l?3:5,l?8:20,Math.PI).rotateX(Math.PI/2),0x0a0a0c,[.1,0,0],0,1.655,.004));
   for(const s of[0,1])o.push(R(bi.chest==null?0:PKC,new T.PlaneGeometry(.085,.028).rotateY(Math.PI),s?0xefece4:0xc4121c,[.8,0,0],0,1.269-s*.028,-.4535))}
  o.push(R(bi.head,new T.CylinderGeometry(.017,.019,.022,l?6:14).rotateX(Math.PI/2),0x222222,[.4,0,1],0,1.70,.101));
  {const g=new T.SphereGeometry(.05,l?7:14,l?6:18),p=g.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/.05,w=1+.09*Math.sin(Math.atan2(p.getZ(i),p.getX(i))*13)*(l?0:1);p.setXYZ(i,p.getX(i)*w*(.55+.35*(y+1)*.5),y*.12,p.getZ(i)*w*.62-.02*(1-y))}g.computeVertexNormals();o.push([PONY,g,0x14100d,[.55,0,0]])}
  for(const b of[PL,PR]){const c=(r1,r2,h,y,x,m)=>o.push([b,new T.CylinderGeometry(r1,r2,h,l>1?3:l?5:9,1,l>0).translate(0,y,0),x,m]);if(l){c(l>1?.012:.0095,l>1?.010:.007,1.02,-.6,0x9aa0a4,[.4,0,0]);c(.0165,.0145,.17,-.01,0x161616,[.7,0,0])}else{c(.0085,.0075,.64,-.375,0x9aa0a4,[.32,0,0]);c(.0065,.005,.42,-.88,0x9aa0a4,[.32,0,0]);c(.0155,.0135,.15,-.02,0x161616,[.7,0,0]);c(.0175,.0155,.025,.062,0x161616,[.7,0,0]);c(.004,.028,.016,-1.02,0x161616,[.7,0,0]);c(.0035,.0015,.05,-1.105,0x9aa0a4,[.32,0,0])}}
  return o};
 const out=[];for(let l=0;l<3;l++){const b=new Buf().cluster(body,[.0125,.024,.052][l]);for(const[bn,g,h,m]of small(l))b.add(g,()=>hex(h),m,()=>[[bn,0,0,0],[1,0,0,0]]);out.push(b)}
 return out}
const VP=/*glsl*/`uniform sampler2D tBn;attribute float aI;attribute vec4 aC,sI,sW;attribute vec3 aM;varying vec3 vC,vM;
 mat4 bn(float b){int y=int(aI+.5),x=int(b+.5)*3;return transpose(mat4(texelFetch(tBn,ivec2(x,y),0),texelFetch(tBn,ivec2(x+1,y),0),texelFetch(tBn,ivec2(x+2,y),0),vec4(0.,0.,0.,1.)));}
`,PRE=/*glsl*/`mat4 SK=bn(sI.x)*sW.x;if(sW.y>0.)SK+=bn(sI.y)*sW.y;if(sW.z>0.)SK+=bn(sI.z)*sW.z;if(sW.w>0.)SK+=bn(sI.w)*sW.w;
 {int y=int(aI+.5);vC=aC.rgb;if(aC.a>.5)vC*=texelFetch(tBn,ivec2(${PX-1}+int(aC.a+.5),y),0).rgb;vM=aM;vM.z*=texelFetch(tBn,ivec2(${PX+8},y),0).r;}
`,VT='transformed=(SK*vec4(transformed,1.)).xyz;\n';
const _m=new T.Matrix4(),_i=new T.Matrix4(),_c=new T.Color(),_p=new T.Vector3(),PI2=Math.PI*2,wrap=a=>((a+Math.PI)%PI2+PI2)%PI2-Math.PI;
export const F={sit:1,lie:2,spot:4,air:8,brace:16,duck:32,tumble:64,wave:128,drink:256,lamp:512,bal:1024};
export class Crowd{
 static async make(scene,low){const c=new Crowd;c.cap=low?[1,8]:[4,16];c.P=new Map;c.data=new Float32Array(TW*MAXP*4);const t=c.tex=new T.DataTexture(c.data,TW,MAXP,T.RGBAFormat,T.FloatType);t.needsUpdate=true;const u={tBn:{value:t}},o={key:'crowd',uniforms:u,vpars:VP+'varying vec3 vBP;',vpre:PRE,vnormal:'objectNormal=mat3(SK)*objectNormal;\n',vert:'vBP=position;'+VT,fpars:BUMP+'varying vec3 vC,vM,vBP;\n',frag:{color_fragment:'diffuseColor.rgb*=vC;',roughnessmap_fragment:'float roughnessFactor=mix(vM.x,.35,uWet*.8);diffuseColor.rgb*=1.-.3*uWet;if(vM.y>.05)'+KAINC,emissivemap_fragment:'totalEmissiveRadiance+=vec3(1.,.87,.62)*vM.z;',normal_fragment_maps:T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;','mapN.xy *= normalScale*vM.y;')+'\nif(vM.y>.05)'+KAINN}};
  const m=patch(new T.MeshStandardMaterial({roughness:.8,normalMap:fabric(),normalScale:new T.Vector2(.4,.4)}),o),dm=depthMat(null,o);c.group=new T.Group;c.lod=(await build()).map(b=>{const g=b.geo(MAXP),q=new T.Mesh(g,m);q.customDepthMaterial=dm;q.castShadow=q.receiveShadow=true;q.frustumCulled=false;q.tris=b.i.length/3;c.group.add(q);return q});
  // cahaya senter teman terlihat dari jauh saat gelap
  const lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(new Float32Array(MAXP*3),3).setUsage(T.DynamicDrawUsage));lg.setDrawRange(0,0);c.lamps=new T.Points(lg,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{k:{value:1}},vertexShader:'void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=clamp(260./-p.z,3.5,64.);}',fragmentShader:'uniform float k;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.82,.52)*k*(pow(max(1.-d,0.),3.)*.35+smoothstep(.22,.0,d)),1.);}'}));c.lamps.frustumCulled=false;c.group.add(c.lamps);scene.add(c.group);c.fr=0;return c}
 add(q){let p=this.P.get(q.id);if(p&&p.sex==q.sex&&p.col==q.col){p.name=q.name;return p}const old=p;const h=new Hiker(PAL[0],!!q.sex,true);p={id:q.id,name:q.name,sex:q.sex,col:q.col,h,buf:old?.buf||[],f:old?.f||0,on:old?.on||false,vis:false,d:1e9,say:old?.say,mute:old?.mute};if(old)h.pos.copy(old.h.pos);const O=outfit(q.col,q.sex),y=(q.id-1)*TW*4;[...SL].forEach((k,i)=>{_c.set(O[k]);this.data.set([_c.r,_c.g,_c.b,1],y+(PX+i)*4)});this.P.set(q.id,p);return p}
 del(id){this.P.delete(id)}clear(){this.P.clear();for(const l of this.lod)l.geometry.instanceCount=0;this.lamps.geometry.setDrawRange(0,0)}
 push(id,t,s){const p=this.P.get(id);if(!p)return;p.on=true;s.t=t;const b=p.buf;if(b.length&&t<=b.at(-1).t)return;if(b.length&&Math.hypot(s.x-b.at(-1).x,s.z-b.at(-1).z)>25)b.length=0;b.push(s);if(b.length>12)b.shift()}
 occupied(x,z){for(const p of this.P.values())if(p.on&&p.f&3&&Math.hypot(p.h.pos.x-x,p.h.pos.z-z)<.45)return true;return false}
 update(dt,now,cam,ground,night){this.fr++;const L=[],cx=cam.position.x,cz=cam.position.z,e=cam.matrixWorld.elements,fx=-e[8],fz=-e[10],fl=Math.hypot(fx,fz)||1;let nl=0;const lp=this.lamps.geometry.attributes.position;
  for(const p of this.P.values()){if(!p.on||!p.buf.length)continue;const h=p.h,b=p.buf,rt=now-190;while(b.length>2&&b[1].t<=rt)b.shift();const a=b[0],n=b[1]||a;let x,z,y,yaw,sp;if(b.length>1&&rt>=a.t){const k=clamp((rt-a.t)/Math.max(1,n.t-a.t));x=lerp(a.x,n.x,k);y=lerp(a.y,n.y,k);z=lerp(a.z,n.z,k);yaw=a.yaw+wrap(n.yaw-a.yaw)*k;sp=lerp(a.sp,n.sp,k)}else{x=a.x;y=a.y;z=a.z;yaw=a.yaw;sp=a.sp}
   const s=rt>=n.t?n:a,f=p.f=s.f;const jump=!p.init||Math.hypot(x-h.pos.x,z-h.pos.z)>12;p.init=true;const kx=jump?1:1-Math.exp(-14*dt);h.pos.x+=(x-h.pos.x)*kx;h.pos.z+=(z-h.pos.z)*kx;if(!(f&(F.spot|F.air|F.tumble))){const g=ground(h.pos.x,h.pos.z);if(Math.abs(g-y)<.9)y=g}h.pos.y=jump?y:damp(h.pos.y,y,20,dt);h.yaw+=wrap(yaw-h.yaw)*kx;
   // kaki berhenti bila tidak ada kabar baru
   h.spd=damp(h.spd,rt-n.t>450&&b.length<3&&!(p.far)?0:sp,8,dt);const dx=h.pos.x-cx,dz=h.pos.z-cz,d=p.d=Math.hypot(dx,dz);p.far=d>140;const back=(dx*fx+dz*fz)/fl<-3;const D=(k,v,r)=>h[k]=damp(h[k]||0,v,r,dt);D('sit',f&F.sit?1:0,5);D('lie',f&F.lie?1:0,4);D('air',f&F.air?1:0,12);D('brace',f&F.brace?1:0,7);D('duck',f&F.duck?1:0,9);D('tumble',f&F.tumble?1:0,7);D('wave',f&F.wave?1:0,6);D('drink',f&F.drink?1:0,6);D('bal',f&F.bal?1:0,5);h.seat=s.seat;h.tilt=s.tilt;const off=f&F.lie||f&F.sit&&f&F.spot;h.packed=!off;
   if(f&F.lamp&&night>.05&&d<900&&!(f&F.tumble)){lp.setXYZ(nl++,h.pos.x+Math.sin(h.yaw)*.17,h.pos.y+(h.sit>.5?.95:h.lie>.5?.3:1.62),h.pos.z+Math.cos(h.yaw)*.17)}
   p.vis=d<260&&!(back&&d>22);if(!p.vis)continue;L.push(p);
   // yang jauh cukup diperbarui sesekali
   const ev=d<30?1:d<70?2:4;p.acc=(p.acc||0)+dt;if(p.row&&(this.fr+p.id)%ev&&!jump)continue;if(off){const lie=f&F.lie,sp_=f&F.spot,lx=lie?(sp_?.25:.75):.52,lz=lie?(sp_?1.5:-.3):.2,c=Math.cos(h.yaw),q=Math.sin(h.yaw);h.gear.position.set(lx,ground(h.pos.x+lx*c+lz*q,h.pos.z-lx*q+lz*c)-h.pos.y-.90,lz)}
   h.update(p.acc,ground);p.acc=0;this.write(p,off,f&F.lamp?1.2+night*8:0)}
  L.sort((a,b)=>a.d-b.d);const n=[0,0,0];L.forEach((p,i)=>{const l=i<this.cap[0]&&p.d<11?0:i<this.cap[1]&&p.d<34?1:2;p.lod=l;this.lod[l].geometry.attributes.aI.array[n[l]++]=p.id-1});this.lod.forEach((q,l)=>{const g=q.geometry;g.instanceCount=n[l];q.visible=n[l]>0;g.attributes.aI.needsUpdate=true});if(L.length)this.tex.needsUpdate=true;lp.needsUpdate=nl>0;this.lamps.geometry.setDrawRange(0,nl);this.lamps.visible=nl>0;this.lamps.material.uniforms.k.value=night*2.2;this.near=L}
 write(p,off,lamp){const o=(p.id-1)*TW*4,D=this.data,h=p.h;p.row=true;const put=(k,m)=>{const e=m.elements,q=o+k*12;for(let r=0;r<3;r++)for(let c=0;c<4;c++)D[q+r*4+c]=e[c*4+r]},zero=k=>D.fill(0,o+k*12,o+k*12+12);
  BONES.forEach((b,i)=>{const r=REST[b];_m.multiplyMatrices(h.b[b].matrixWorld,_i.makeTranslation(-r[0],-r[1],-r[2]));put(i,_m);const e=b=='chest'?PKC:b=='spine'?PKS:b=='pelvis'?PKP:0;if(e)off?zero(e):put(e,_m)});
  h.pony?put(PONY,h.pony.matrixWorld):zero(PONY);h.poles.forEach((q,i)=>q.visible?put(PL+i,(q.updateMatrix(),_m.multiplyMatrices(h.root.matrixWorld,q.matrix))):zero(PL+i));if(off){h.gear.updateMatrix();put(GEAR,_m.multiplyMatrices(h.root.matrixWorld,h.gear.matrix))}else zero(GEAR);D[o+(PX+8)*4]=lamp}
}
