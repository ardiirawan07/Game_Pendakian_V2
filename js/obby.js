// Obby pendakian bergaya Mount Pixi: jalur tinggi alami (batang tumbang miring, jembatan papan berpagar,
// tunggul raksasa bertingkat, tangga batu reruntuhan, rakit tali gantung) dengan Checkpoint Cincin Cahaya.
import * as T from 'three';
import {patch} from './gfx.js';
import {rng,noise,clamp,lerp} from './util.js';
import {Kit,pole,MATS} from './build.js';
import {batang,lilit,tali} from './jembatan.js';
import {SIZE,N,CELL} from './world.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
let OM=null,_curW=null;
function auraTex(hex1,hex2){
 const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');
 const gr=g.createLinearGradient(0,128,0,0);
 gr.addColorStop(0,hex1);gr.addColorStop(.28,hex2);gr.addColorStop(.72,'rgba(0,0,0,0)');gr.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=gr;g.fillRect(0,0,64,128);
 const t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;return t;
}
function vortexTex(hex1,hex2){
 const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');
 g.translate(64,64);
 const rg=g.createRadialGradient(0,0,10,0,0,62);
 rg.addColorStop(0,'rgba(255,255,255,0)');rg.addColorStop(.55,hex2);rg.addColorStop(.82,hex1);rg.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=rg;g.beginPath();g.arc(0,0,62,0,Math.PI*2);g.fill();
 g.strokeStyle=hex1;g.lineWidth=3.5;
 for(let a=0;a<3;a++){g.beginPath();for(let i=0;i<24;i++){const t=i/23,r=16+t*40,ang=a*2.094+t*2.4;i?g.lineTo(Math.cos(ang)*r,Math.sin(ang)*r):g.moveTo(Math.cos(ang)*r,Math.sin(ang)*r)}g.stroke()}
 return new T.CanvasTexture(c);
}
function obbyMats(M_,A){
 if(OM)return OM;
 const LM=`{vec4 a=texture2D(tNoise,vWPos.xz*.42+vWPos.y*.3),b=texture2D(tNoise,vWPos.xz*2.1+vWPos.y*1.5);float m=smoothstep(.50,.76,a.r*.55+b.g*.45);diffuseColor.rgb*=.74+.44*b.r;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.09,.028),m*.46);}`;
 const mk=(o,k)=>patch(new T.MeshStandardMaterial(o),{key:'ob'+k,frag:{map_fragment:'#include <map_fragment>\n'+LM}});
 OM={
  papan:mk({map:M_.wood.map,bumpMap:M_.wood.bumpMap,bumpScale:2.4,color:0xb29a7c,roughness:.88},'pp'),
  gelap:mk({map:M_.wood.map,bumpMap:M_.wood.bumpMap,bumpScale:2.6,color:0x776048,roughness:.92},'gl'),
  lapuk:mk({map:M_.wood.map,bumpMap:M_.wood.bumpMap,bumpScale:3.0,color:0x584232,roughness:.96},'lp'),
  batuAtas:MATS.andesit||A.rockMat,
  batuTumpuk:MATS.kali||A.rockMat,
  kulit:M_.bark,
  bambu:MATS.bambu||M_.wood,
  batu:A.rockMat,
  kain:MATS.kain,
  lampu:MATS.lampu,
  cpOff:new T.MeshBasicMaterial({color:0x52dcff,transparent:true,opacity:.92,blending:T.AdditiveBlending,depthWrite:false}),
  cpOn:new T.MeshBasicMaterial({color:0x4cffaa,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false}),
  cpAura:new T.MeshBasicMaterial({map:auraTex('rgba(80,225,255,0.58)','rgba(40,185,255,0.22)'),transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}),
  cpAuraOn:new T.MeshBasicMaterial({map:auraTex('rgba(76,255,170,0.62)','rgba(36,215,130,0.24)'),transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}),
  cpDisc:new T.MeshBasicMaterial({map:vortexTex('rgba(130,240,255,0.88)','rgba(45,190,255,0.34)'),transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}),
  cpDiscOn:new T.MeshBasicMaterial({map:vortexTex('rgba(130,255,190,0.92)','rgba(40,220,135,0.36)'),transparent:true,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false})
 };
 return OM;
}

// batu alam datar alami
function batuDatar(rad,h,sd){
 const g=new T.CylinderGeometry(rad*.92,rad*1.12,h,12,4);
 const p=g.attributes.position,u=g.attributes.uv;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x);
  const top=y>h*.44;
  const f=1+.13*noise(Math.cos(a)*2.1+sd,y*1.1+Math.sin(a)*2.1)+.06*noise(Math.cos(a)*4.4+sd,y*2.4);
  p.setXYZ(i,x*f,top?y+noise(x*2.2+sd,z*2.2)*.016:y,z*f);
  u.setXY(i,u.getX(i)*Math.max(1.5,rad*2.6)+sd*.3,u.getY(i)*h*.7+sd*.2);
 }
 g.translate(0,-h/2,0);g.computeVertexNormals();
 return g;
}

// tunggul pohon raksasa ala Mount Pixi (tebal, berakar, tinggi)
function tunggulRaksasa(rad,h,sd){
 const g=new T.CylinderGeometry(rad*.90,rad*1.18,h,14,5);
 const p=g.attributes.position,u=g.attributes.uv;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),t=(y+h/2)/h;
  const root=t<.32?(1-t/.32)*.26*(.6+.4*Math.cos(a*5+sd)):0;
  const f=1+root+.08*noise(Math.cos(a)*2.6+sd,y*1.3+Math.sin(a)*2.6);
  p.setXYZ(i,x*f,y,z*f);
  u.setXY(i,u.getX(i)*Math.max(2,rad*3.5),u.getY(i)*h*.75);
 }
 g.translate(0,-h/2,0);g.computeVertexNormals();
 return g;
}

// papan kayu kasar
function papanKasar(w,t,d,sd,lapuk=false){
 const g=new T.BoxGeometry(w,t,d,Math.max(2,Math.ceil(w*3)),1,Math.max(2,Math.ceil(d*3)));
 const p=g.attributes.position,u=g.attributes.uv;
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const n1=noise(x*3+sd,z*3),n2=noise(x*8.5+sd,z*8.5);
  y+=n1*.010+(lapuk?n2*.014:0);
  if(Math.abs(x)>w*.48)x+=Math.sign(x)*n2*(lapuk?.028:.010);
  if(Math.abs(z)>d*.48)z+=Math.sign(z)*n1*(lapuk?.024:.010);
  p.setXYZ(i,x,y,z);
  u.setXY(i,u.getX(i)*Math.max(1,w*1.1)+sd*.2,u.getY(i)*Math.max(1,d*1.1)+sd*.4);
 }
 g.computeVertexNormals();
 return g;
}

// batu penyangga di dasar pilar agar menyatu dengan tanah (ikuti tinggi tanah lokal tiap batu agar tidak melayang)
function batuDasar(grp,A,r,wx,wz,wy,yaw,rad,count=4){
 const cY=Math.cos(yaw),sY=Math.sin(yaw);
 for(let i=0;i<count;i++){
  const a=i/count*Math.PI*2+r()*.8,rr=rad*.82+r()*.16;
  const lx=Math.cos(a)*rr,lz=Math.sin(a)*rr;
  const gx=wx+lx*cY+lz*sY,gz=wz-lx*sY+lz*cY;
  const gh=_curW?_curW.h(gx,gz):wy-1;
  const m=new T.Mesh(A.rocks[(i+Math.floor(r()*4))%A.rocks.length].lo,A.rockMat);
  const sc=.18+r()*.16;
  m.scale.set(sc*(1.1+r()*.3),sc*(.75+r()*.25),sc*(1.0+r()*.3));
  m.position.set(lx,gh-wy-.04,lz);
  m.rotation.set((r()-.5)*.35,r()*6.28,(r()-.5)*.35);
  m.castShadow=m.receiveShadow=true;
  grp.add(m);
 }
}

// patok pita kecil penanda
function patokPita(k,om,x,y,z,warna,sd){
 k.add(om.bambu,pole(.62,.020,sd,7),x,y-.08,z,.05,sd,0);
 if(om.kain)k.add(om.kain,new T.PlaneGeometry(.055,.26,1,5),x+.035,y+.40,z,0,sd,.14,warna);
}

// Altar Checkpoint khas Mount Pixi: alas batu + gerbang pilar kiri-kanan + papan atas + cincin vortex cahaya halus
function buatCheckpoint({om,A,M_,r,board,post,x,y,z,yaw,baseH,cpNum,label,sub,isEnd,sd}){
 const grp=new T.Group();
 const baseDy=baseH-y,colH=Math.max(1.1,y-baseH+.75);
 const rad=1.22;
 // alas batu bundar bertingkat
 const m1=new T.Mesh(batuDatar(rad,colH,sd),om.batuTumpuk);m1.castShadow=m1.receiveShadow=true;grp.add(m1);
 const m2=new T.Mesh(batuDatar(rad*.86,.16,sd+7),om.batuAtas);m2.position.y=.02;m2.castShadow=m2.receiveShadow=true;grp.add(m2);
 batuDasar(grp,A,r,x,z,y,yaw,rad,6);

 // gerbang megah kiri-kanan (terbuka penuh di depan & belakang agar tidak menghalangi pendaki)
 const kt=new Kit(),gx=rad+.14,archH=2.48;
 for(const sx of[-gx,gx]){
  batang(kt,om.kulit,V(sx,Math.min(baseDy-.45,-.9),0),V(sx,archH+.12,0),.105,.085,sd+sx*9,{sg:9});
  // skur siku kayu di bagian atas gerbang
  batang(kt,om.gelap,V(sx,archH-.55,0),V(sx*.52,archH,0),.055,.048,sd+sx*17,{sg:7});
  lilit(kt,V(sx,archH-.04,0),V(0,1,0),.10,3,sd+sx);
  // lentera gantung hangat di sisi dalam pilar
  const lx=sx*.78,ly=archH-.44;
  kt.add(om.gelap,new T.BoxGeometry(.15,.20,.15),lx,ly,0);
  if(om.lampu)kt.add(om.lampu,new T.BoxGeometry(.09,.11,.09),lx,ly,0);
 }
 // palang atap gerbang + aksen palang bambu
 batang(kt,om.kulit,V(-gx-.22,archH,0),V(gx+.22,archH,0),.088,.082,sd+41,{sg:9});
 batang(kt,om.bambu,V(-gx-.12,archH+.14,0),V(gx+.12,archH+.14,0),.042,.040,sd+53,{sg:7});
 grp.add(kt.out().obj);

 // cincin cahaya vortex berputar + aura gradasi halus (khas Mount Pixi)
 const ringGrp=new T.Group();
 ringGrp.position.y=.12;
 const ring1=new T.Mesh(new T.TorusGeometry(.82,.038,10,32),om.cpOff);
 ring1.rotation.x=Math.PI/2;
 const ring2=new T.Mesh(new T.PlaneGeometry(1.72,1.72),om.cpDisc);
 ring2.rotation.x=-Math.PI/2;ring2.position.y=-.02;
 const aura=new T.Mesh(new T.CylinderGeometry(.82,.86,.95,28,1,true),om.cpAura);
 aura.position.y=.46;
 ringGrp.add(ring1,ring2,aura);
 grp.add(ringGrp);

 // papan CHECKPOINT terpasang rapi di atas palang gerbang menghadap pendaki yang datang
 const bd=board([[`CHECKPOINT ${cpNum}`,1.12],[label.toUpperCase(),.86],[sub,.68]],1.56,.62,A,{bg:isEnd?'#193c31':'#192b40',fg:'#f2f7ff',ornamen:true,back:true});
 bd.position.set(0,archH+.46,0);bd.rotation.y=Math.PI;
 grp.add(bd);

 grp.position.set(x,y,z);grp.rotation.y=yaw;
 return{grp,ringGrp,ring1,ring2,aura,rad};
}

// jarak minimum titik (x,z) ke bagian jalur LAIN di luar ruas obby [ti0-pad..ti1+pad]
function distJalurLain(tr,x,z,ti0,ti1,pad=10){
 let bd=1e9;
 const a=Math.max(0,ti0-pad),b=Math.min(tr.length-1,ti1+pad);
 for(let i=0;i<tr.length;i+=2){
  if(i>=a&&i<=b)continue;
  const d=(tr[i].x-x)**2+(tr[i].z-z)**2;
  if(d<bd)bd=d;
 }
 return Math.sqrt(bd);
}

// ukir jurang curam & dalam di bawah lintasan obby agar pemain WAJIB melompat melewati obby
// dengan pengaman keras agar tidak pernah memotong ruas jalur lain maupun area desa/ladang
function ukirJurang(W,O,pts,ti0,ti1,sd){
 const half=SIZE/2,H=W.H,nrm=W.nrm,mask=W.mask,TD=W.TD,tr=W.trail;
 const cum=[0];
 for(let k=1;k<pts.length;k++)cum.push(cum[k-1]+Math.hypot(pts[k].x-pts[k-1].x,pts[k].z-pts[k-1].z));
 const totalL=cum.at(-1)||1;
 let minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;
 for(const p of pts){if(p.x<minX)minX=p.x;if(p.x>maxX)maxX=p.x;if(p.z<minZ)minZ=p.z;if(p.z>maxZ)maxZ=p.z}
 const pad=16;
 const i0=clamp(((minX-pad+half)/CELL)|0,2,N-3),i1=clamp(((maxX+pad+half)/CELL)|0,2,N-3);
 const j0=clamp(((minZ-pad+half)/CELL)|0,2,N-3),j1=clamp(((maxZ+pad+half)/CELL)|0,2,N-3);
 const sm=(a,b,v)=>{const t=clamp((v-a)/(b-a),0,1);return t*t*(3-2*t)};

 // kumpulkan titik jalur lain di sekitar bounding box jurang supaya pengecekan super cepat
 // Lindungi tapak altar, tangga, dan jalur masuk/keluar dari tepi jurang yang dihaluskan B-spline.
 const otherPts=[],nearPts=[];
 for(const [p,arah] of [[pts[0],-1],[pts.at(-1),1]]){
  for(let d=0;d<=3.1;d+=1){
   nearPts.push({x:p.x+p.dx*d*arah,z:p.z+p.dz*d*arah});
  }
 }
 const exA=Math.max(0,ti0-12),exB=Math.min(tr.length-1,ti1+12);
 for(let i=0;i<tr.length;i++){
  if(i>=ti0&&i<=ti1)continue;
  const p=tr[i];
  if(p.x>=minX-28&&p.x<=maxX+28&&p.z>=minZ-28&&p.z<=maxZ+28)(i>=exA&&i<=exB?nearPts:otherPts).push(p);
 }

 for(let j=j0;j<=j1;j++){
  const z=(j+.5)*CELL-half;
  for(let i=i0;i<=i1;i++){
   const x=(i+.5)*CELL-half;
   let bd=1e9,bestS=0,rimY=0;
   for(let k=0;k<pts.length-1;k++){
    const a=pts[k],b=pts[k+1],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz||1;
    const u=clamp(((x-a.x)*dx+(z-a.z)*dz)/l2,0,1);
    const px=a.x+dx*u,pz=a.z+dz*u,d=Math.hypot(x-px,z-pz);
    if(d<bd){bd=d;bestS=lerp(cum[k],cum[k+1],u)/totalL;rimY=lerp(a.bh,b.bh,u)}
   }
   if(bd>14.8)continue;
   // tepi CP Awal (s<0.07) dan CP Akhir (s>0.93) tetap tanah kokoh; bagian tengah diukir jadi jurang dalam selebar koridor jalur
   const along=sm(.06,.15,bestS)*sm(.94,.85,bestS);
   if(along<=0)continue;
   const across=1-sm(10.8,14.6,bd);
   let f=along*across;
   if(f<=.001)continue;
   // jaga jangan sampai jurang memotong jalur lain atau desa/ladang (termasuk margin B-spline 3 m)
   if(O.ramai?.blok&&(O.ramai.blok(x,z)||O.ramai.blok(x+3,z)||O.ramai.blok(x-3,z)||O.ramai.blok(x,z+3)||O.ramai.blok(x,z-3)))continue;
   if(otherPts.length){
    let od=1e9;
    for(const op of otherPts){const d=(op.x-x)**2+(op.z-z)**2;if(d<od)od=d}
    f*=sm(5.5,11.0,Math.sqrt(od));
    if(f<=.001)continue;
   }
   let approachDist=Infinity;
   for(const p of nearPts)approachDist=Math.min(approachDist,Math.hypot(p.x-x,p.z-z));
   f*=sm(4.8,6.6,approachDist);
   if(f<=.001)continue;
   const q=j*N+i;
   const depth=8.0+noise(x*.14+sd,z*.14)*1.25;
   const floorY=Math.min(H[q],rimY)-depth;
   H[q]=lerp(H[q],floorY,f);
   if(f>.12){
    TD[q]=Math.max(TD[q],lerp(TD[q],12,f));
    mask[q*4+1]=Math.round(mask[q*4+1]*(1-clamp(f*1.4,0,1)));
   }
  }
 }
 // perbarui normal & bayangan celah (AO) agar dinding jurang tampak seperti tebing batu curam
 for(let j=Math.max(2,j0-1);j<=Math.min(N-3,j1+1);j++){
  for(let i=Math.max(2,i0-1);i<=Math.min(N-3,i1+1);i++){
   const q=j*N+i;
   const gx=(H[q+1]-H[q-1])/(2*CELL),gz=(H[q+N]-H[q-N])/(2*CELL),l=1/Math.hypot(gx,1,gz);
   nrm[q*4]=(-gx*l*.5+.5)*255;nrm[q*4+1]=l*255;nrm[q*4+2]=(-gz*l*.5+.5)*255;
   if(l<.82)nrm[q*4+3]=Math.min(nrm[q*4+3],Math.round(lerp(95,220,l)*1));
  }
 }
 // perbarui tinggi dasar (bh) tiap waypoint setelah jurang diukir agar tiang/tunggul menancap sampai dasar jurang!
 for(let k=1;k<pts.length-1;k++)pts[k].bh=W.h(pts[k].x,pts[k].z);
 return{pts:pts.map(p=>({x:p.x,z:p.z,rimY:Math.min(p.origBh,p.y-1.15)})),cum,totalL,ti0,ti1};
}

// pasang pagar penghalang di sisi kiri-kanan tepi jurang mengikuti kontur tanah (berhenti otomatis bila dekat jalur lain/ladang/lintasan obby)
function pagarTepiJurang({W,G,O,A,om,r,p,pts,ti0,ti1,sd}){
 const grp=new T.Group(),kt=new Kit();
 const cY=Math.cos(p.yaw),sY=Math.sin(p.yaw);
 const step=2.1;
 for(const side of[-1,1]){
  const xs=[side*1.95];
  for(let d=1.95+step;d<=11.5;d+=step){
   const wx=p.x+side*d*cY,wz=p.z-side*d*sY;
   if(O.ramai?.blok?.(wx,wz))break;
   if(distJalurLain(W.trail,wx,wz,ti0,ti1,9)<5.2)break;
   if(pts&&pts.some((q,ki)=>ki>0&&ki<pts.length-1&&Math.hypot(q.x-wx,q.z-wz)<3.6))break;
   const dh=Math.abs(W.h(wx,wz)-p.origBh);
   if(dh>5.5)break;
   xs.push(side*d);
  }
  if(xs.length<2)continue;
  for(let j=0;j<xs.length-1;j++){
   const lx0=xs[j],lx1=xs[j+1];
   const wx0=p.x+lx0*cY,wz0=p.z-lx0*sY,h0=W.h(wx0,wz0);
   const wx1=p.x+lx1*cY,wz1=p.z-lx1*sY,h1=W.h(wx1,wz1);
   const y0=h0-p.origBh,y1=h1-p.origBh;
   batang(kt,om.kulit,V(lx0,y0-.85,0),V(lx0,y0+1.10,0),.070,.056,sd+side*17+j*7,{sg:7});
   batang(kt,om.papan,V(lx0,y0+.85,0),V(lx1,y1+.85,0),.042,.038,sd+side*23+j*5,{sg:6});
   batang(kt,om.gelap,V(lx0,y0+.42,0),V(lx1,y1+.42,0),.038,.036,sd+side*31+j*5,{sg:6});
   if(j==xs.length-2)batang(kt,om.kulit,V(lx1,y1-.85,0),V(lx1,y1+1.10,0),.070,.056,sd+side*41,{sg:7});
   if(j%2==0&&om.kain)kt.add(om.kain,new T.PlaneGeometry(.055,.26,1,4),lx0,y0+.95,.05,0,sd+j,.15,0xd93822);
  }
  const xMin=Math.min(xs[0],xs.at(-1)),xMax=Math.max(xs[0],xs.at(-1)),mid=(xMin+xMax)/2,hw=(xMax-xMin)/2;
  const mx=p.x+mid*cY,mz=p.z-mid*sY;
  O.walls.push({x:mx,z:mz,c:cY,s:sY,hw,hd:.32,y0:p.origBh-.5,h:1.5,low:true});
 }
 grp.add(kt.out().obj);
 grp.position.set(p.x,p.origBh,p.z);grp.rotation.y=p.yaw;
 G.add(grp);
}

// hitung jarak datar dan arah antar 2 titik
const segInfo=(x0,z0,x1,z1)=>{
 const dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz)||1;
 return{mx:(x0+x1)/2,mz:(z0+z1)/2,len,yaw:Math.atan2(dx,dz),dx:dx/len,dz:dz/len};
};

// Lereng di samping titian pertama Prau tersambung ke jalur setelah jurang.
function pagarLereng(W,G,om,pts,sd){
 const p=pts[pts.length>>1],a=pts[0],b=pts.at(-1),d=segInfo(a.x,a.z,b.x,b.z);
 const fence={x:p.x,z:p.z,y:p.y,c:d.dz,s:d.dx,openHW:2.2,wallHW:34};
 const kt=new Kit();
 const point=(u)=>V(p.x+u*fence.c,0,p.z-u*fence.s);
 let prev=null;
 for(let u=8;u<=32;u+=2){
  const q=point(u);q.y=W.h(q.x,q.z);
  batang(kt,om.kulit,q.clone().add(V(0,-.65,0)),q.clone().add(V(0,1.30,0)),.075,.065,sd+u,{sg:7});
  if(prev)for(const h of[.49,1.05])batang(kt,om.papan,prev.clone().add(V(0,h,0)),q.clone().add(V(0,h,0)),.052,.043,sd+u+h,{sg:7});
  prev=q;
 }
 G.add(kt.out().obj);
 return fence;
}

// Pijakan batu untuk berhenti di antara lift vertikal dan rakit yang meluncur ke samping.
function buatPijakanAngin({W,G,om,pt,k,sd,seg}){
 const lift=k%3===2,geser=k%3===0&&k<9,moving=lift||geser;
 const radius=moving?1.06:1.07,amp=lift?.72:0,ampX=geser?1.24:0;
 const grp=new T.Group(),frame=new T.Group(),kit=new Kit(),rig=new Kit();
 const color=lift?0xe9a43e:geser?0x60c8b7:0xd47f54;
 const c=Math.cos(pt.yaw),s=Math.sin(pt.yaw),floor=pt.bh-pt.y;
 const top=new T.Mesh(new T.CylinderGeometry(radius,radius*.91,.20,12),moving?om.papan:om.batuAtas);
 top.position.y=-.10;top.castShadow=top.receiveShadow=true;grp.add(top);
 if(moving){
  const span=radius+ampX+.44,high=2.75+amp;
  for(const side of[-1,1]){
   const x=side*span,worldX=pt.x+c*x,worldZ=pt.z-s*x;
   const base=Math.min(-1,W.h(worldX,worldZ)-pt.y-.45);
   batang(rig,om.kulit,V(x,base,0),V(x,high+.22,0),.105,.078,sd+side,{sg:8});
   lilit(rig,V(x,high-.03,0),V(0,1,0),.12,4,sd+side);
   batang(rig,om.bambu,V(x,high-1,0),V(x-side*.55,high,0),.056,.046,sd+side+3,{sg:7});
   lilit(kit,V(side*.72,-.105,0),V(1,0,0),.11,3,sd+side);
  }
  batang(rig,om.kulit,V(-span-.12,high,0),V(span+.12,high,0),.082,.072,sd+10,{sg:8});
  if(lift){
   for(const x of[-1.10,1.10])tali(rig,[V(x,Math.min(floor-.25,-1.5),0),V(x,high,0)],.023,8);
  }else{
   for(const z of[-.55,.55])tali(rig,[V(-span,-.2,z),V(0,-.25,z),V(span,-.2,z)],.026,12);
  }
  for(const [i,x] of[-.6,-.2,.2,.6].entries()){
   rig.add(om.kain,new T.PlaneGeometry(.25,.29),x,high-.18,0,0,0,i%2?.14:-.14,color);
  }
 }else{
  const stem=new T.Mesh(new T.CylinderGeometry(.63,.87,-floor+.55,8),om.batuTumpuk);
  stem.position.y=(floor-.55)*.5;stem.castShadow=stem.receiveShadow=true;grp.add(stem);
  patokPita(kit,om,k%2?.76:-.76,0,-.20,color,sd+1);
 }
 grp.add(kit.out().obj);grp.position.set(pt.x,pt.y,pt.z);grp.rotation.y=pt.yaw;G.add(grp);
 if(moving){frame.add(rig.out().obj);frame.position.copy(grp.position);frame.rotation.y=pt.yaw;G.add(frame)}
 return {seg,idx:k,shape:'cyl',x:pt.x,z:pt.z,y:pt.y,baseX:pt.x,baseZ:pt.z,baseY:pt.y,nx:pt.nx,nz:pt.nz,
  r:radius*.98,amp,ampX,spd:lift?.94:.78,ph:k*1.23,fragile:false,fState:0,mesh:grp,isEnd:false};
}

export function buildObby({W,A,G,O,M_,zones,dir,at,board,post}){
 _curW=W;
 const M=W.M,tr=W.trail,r=rng(M.seed+717),om=obbyMats(M_,A);
 const mesh=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o};
 O.obbyCps=[];

 // 7 tema obby ala Mount Pixi yang bertingkat & makin seru tiap pos
 const THEMES=[
  {id:'batang',label:'Titian Batang Tumbang',tip:'Jalan & lompat antar batang pohon melayang',st:1},
  {id:'jembatan',label:'Jembatan Papan Runtuh',tip:'Lompati celah jembatan kayu tinggi berpagar',st:2},
  {id:'tunggul',label:'Tebing Tunggul Raksasa',tip:'Panjat & lompat di puncak tunggul pohon tinggi',st:2},
  {id:'reruntuhan',label:'Tangga Batu Reruntuhan',tip:'Naiki tangga batu kuno & lompati celah tebing',st:3},
  {id:'dahan',label:'Dahan Pohon & Dek Gantung',tip:'Ikuti dahan tinggi & dek kayu naik-turun',st:3},
  {id:'rakit',label:'Lintasan Tali & Papan Lapuk',tip:'Seberangi rakit tali geser & papan lapuk tinggi',st:4},
  {id:'kombo',label:'Tebing Langit Pixi',tip:'Kombinasi batang miring, tunggul & jembatan tinggi',st:4}
 ];
 const SUMMIT={id:'puncak',label:'Lintasan Puncak Pixi',tip:'Ujian terakhir menuju puncak!',st:5};
 const totalSegs=Math.max(1,W.pos.length-1);
 let cpCounter=1,lastThemeId='';

 // 2 obby berbeda di setiap ruas menuju pos (masing-masing punya tema & rintangan berbeda)
 for(let si=0;si<totalSegs;si++){
  const pA=W.pos[si],pB=W.pos[si+1];
  const lv=si+1,diff=totalSegs>1?si/(totalSegs-1):1;

  // pilih 2 tema berbeda untuk ruas ini (tidak pernah sama satu sama lain maupun dengan obby sebelumnya)
  const pickTheme=(idx,forbid)=>{
   let th=THEMES[idx%THEMES.length];
   if(forbid.includes(th.id))th=THEMES[(idx+1)%THEMES.length];
   if(forbid.includes(th.id))th=THEMES[(idx+2)%THEMES.length];
   return th;
  };
  const thA=pickTheme(si*2,[lastThemeId]);
  const thB=si==totalSegs-1?SUMMIT:pickTheme(si*2+1,[thA.id]);
  const segThemes=[thA,thB];
  let segStartLo=Math.max(si==0&&O.ramai?106:12,pA.i+10);
  const segEndHi=Math.min(tr.length-10,pB.i-10);
  // lewati area desa/ladang pada awal segmen agar pembagian jarak Obby 1 & Obby 2 merata di jalur hutan
  if(O.ramai?.blok){
   while(segStartLo<segEndHi-40){
    const qp=tr[segStartLo],qd=dir(segStartLo);
    if(!O.ramai.blok(qp.x,qp.z)&&!O.ramai.blok(qp.x-qd[1]*12,qp.z+qd[0]*12)&&!O.ramai.blok(qp.x+qd[1]*12,qp.z-qd[0]*12))break;
    segStartLo+=2;
   }
  }
  const availSpan=segEndHi-segStartLo;

  for(let sub=0;sub<2;sub++){
   const ord=si*2+sub;
   const jalurAngin=M.id==='prau'&&ord===3;
   const liftLereng=M.id==='prau'&&ord===4;
   const th=jalurAngin?{id:'angin',label:'Titian Bendera Angin',tip:'Ikuti lift kayu dan rakit geser',st:3}:segThemes[sub];
   // panjang lintasan megah & mengalir dengan jarak lompat yang nyaman TANPA sprint
   const isLong=th.id=='batang'||th.id=='jembatan';
   const compact=availSpan<75;
   const jembatanPrau=M.id==='prau'&&ord===1&&th.id==='jembatan';
   const tunggulPrau=M.id==='prau'&&ord===2&&th.id==='tunggul';
   const rakitPrau=M.id==='prau'&&ord===5&&th.id==='rakit';
   const obbyAtas=ord>=6;
   const langkahRata=jembatanPrau||tunggulPrau||jalurAngin||liftLereng||rakitPrau||obbyAtas;
   const nPieces=liftLereng?16:rakitPrau?12:obbyAtas?(availSpan<75?9:availSpan<95?10:12):langkahRata?8:compact?(isLong?5:6):(isLong?6:Math.min(8,6+Math.floor(diff*2)));
   const stepTi=liftLereng||rakitPrau?1.85:obbyAtas?(isLong?1.95:1.85):jembatanPrau?2.15:(isLong||tunggulPrau||jalurAngin)?1.90:1.30;
   const totalSteps=nPieces+2; // 0 = CP Awal, 1..nPieces = rintangan, nPieces+1 = CP Akhir
   const span=Math.ceil(totalSteps*stepTi)+2;
   const lo=segStartLo,hi=Math.min(tr.length-span-6,segEndHi-span);
   if(hi<=lo)continue;

   // bagi ruas menjadi 3 jeda seimbang: Pos A -> Obby 1 (~22%), Obby 1 -> Obby 2 (jauh & lega), Obby 2 -> Pos B (~22%)
   const prefLo=sub==0?lo:clamp(Math.round(lerp(lo,hi,.64)),lo,hi);
   const prefHi=sub==0?clamp(Math.round(lerp(lo,hi,liftLereng?.48:.36)),lo,hi):hi;
   // CP 9-10 membentang tinggi di punggung bukit sebelum Pos 3 agar semua lift lega di atas jurang.
   const mid=clamp(Math.round(lerp(lo,hi,liftLereng?.45:sub==0?.22:.78)),lo,hi);
   const minGapTi=Math.max(24,Math.floor((availSpan-span*2)*.34));
   const searchDirs=sub==0?[-1,1]:[1,-1];
   let best=-1;
   for(const pass of[0,1,2]){
    const strict=pass==0,usePref=pass<2;
    const rLo=usePref?prefLo:lo,rHi=usePref?prefHi:hi;
    const cMid=clamp(mid,rLo,rHi),maxOff=Math.max(cMid-rLo,rHi-cMid);
    for(let off=0;off<=maxOff;off++){
     for(const sg of searchDirs){
      const c=cMid+off*sg;
      if(c<rLo||c>rHi)continue;
      const cEnd=Math.min(tr.length-1,c+span);
      const p=tr[c],p2=tr[cEnd];
      const posR=strict?14:9.5;
      if(W.pos.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<posR||Math.hypot(q.x-p2.x,q.z-p2.z)<posR))continue;
      if(W.bridge&&(Math.hypot(W.bridge.x-p.x,W.bridge.z-p.z)<(strict?20:13)||Math.hypot(W.bridge.x-p2.x,W.bridge.z-p2.z)<(strict?20:13)))continue;
      if(strict&&(O.logs.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<10)||O.lows.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<10)))continue;
      // pastikan Obby 1 & Obby 2 selalu berjauhan (indeks jalur & jarak 2D)
      const sepTi=pass==2?Math.max(20,Math.floor(minGapTi*.65)):minGapTi;
      const sep2D=pass==2?28:38;
      if(O.obbySegs.some(q=>!(cEnd+sepTi<q.ti0||c-sepTi>q.ti1)||Math.hypot(q.startX-p.x,q.startZ-p.z)<sep2D||Math.hypot(q.endX-p.x,q.endZ-p.z)<sep2D||Math.hypot(q.startX-p2.x,q.startZ-p2.z)<sep2D))continue;
      // pastikan tidak menabrak desa/ladang maupun ruas jalur lain (switchback) di sekitarnya
      let bad=false;
      const minOther=strict?19:13.5;
      for(let s=0;s<=4;s++){
       const qi=clamp(Math.round(lerp(c,cEnd,s/4)),2,tr.length-3),qp=tr[qi],qd=dir(qi);
       if(O.ramai?.blok){
        if(O.ramai.blok(qp.x,qp.z)||O.ramai.blok(qp.x-qd[1]*10,qp.z+qd[0]*10)||O.ramai.blok(qp.x+qd[1]*10,qp.z-qd[0]*10)||O.ramai.blok(qp.x-qd[1]*16,qp.z+qd[0]*16)||O.ramai.blok(qp.x+qd[1]*16,qp.z-qd[0]*16)){bad=true;break}
       }
       if(distJalurLain(tr,qp.x,qp.z,c,cEnd,10)<minOther){bad=true;break}
      }
      if(bad)continue;
      if(strict){const u=dir(c),v=dir(Math.min(tr.length-1,c+Math.min(12,span)));if(u[0]*v[0]+u[1]*v[1]<.62)continue}
      best=c;break;
     }
     if(best>=0)break;
    }
    if(best>=0)break;
   }
   if(best<0)continue;
   lastThemeId=th.id;

   const segId=O.obbySegs.length;
   const plats=[];
   const addPl=(pl)=>{O.obby.push(pl);plats.push(pl);zones.push([pl.x,pl.z,(pl.shape=='cyl'?pl.r:Math.max(pl.hw,pl.hd))+.65]);return pl};

   // bangun daftar waypoint lintasan di sepanjang jalur gunung (mengikuti kontur + melayang tinggi di atas lereng!)
   const pts=[];
   let curH=0;
   for(let k=0;k<=totalSteps;k++){
    const ti=clamp(Math.round(best+k*stepTi),4,tr.length-5);
    const fi=langkahRata&&k>0&&k<totalSteps?best+k*(Math.round(totalSteps*stepTi)/totalSteps):ti;
    const a=tr[Math.floor(fi)],b=tr[Math.ceil(fi)];
    const tp={x:lerp(a.x,b.x,fi%1),z:lerp(a.z,b.z,fi%1)},td=dir(ti),tnx=-td[1],tnz=td[0],yaw=Math.atan2(td[0],td[1]);
    const f=k/totalSteps;
    // mulai di altar tinggi (+0.95m), lalu naik dramatis sampai +2.0m..+3.0m di atas lereng gunung
    const arc=Math.sin(f*Math.PI);
    const targetLift=liftLereng?1.55+.45*arc:.95+arc*lerp(1.35,2.05,diff);
    let lat=0;
    if(k>0&&k<totalSteps){
     if(th.id=='tunggul'||th.id=='kombo'||th.id=='puncak')lat=(k%2?1:-1)*lerp(.26,.38,diff);
     else if(th.id=='batang'||th.id=='dahan')lat=(k%2?1:-1)*.26;
     else if(th.id=='reruntuhan'||jalurAngin)lat=Math.sin(k*1.1)*(jalurAngin?.55:.24);
    }
    const x=tp.x+tnx*lat,z=tp.z+tnz*lat,bh=W.h(x,z);
    let y=bh+targetLift;
    if(k>0){
     // jaga lonjakan vertikal selalu nyaman dilompati tanpa sprint
     const maxStep=isLong?.68:liftLereng?.48:.40;
     if(y-curH>maxStep)y=curH+maxStep;
     if(y-curH<-.85)y=curH-.85;
     if(y<bh+.95)y=bh+.98;
    }
    curH=y;
    pts.push({ti,x,z,y,bh,origBh:bh,yaw,nx:tnx,nz:tnz,dx:td[0],dz:td[1]});
   }
   if((liftLereng||rakitPrau||obbyAtas)&&pts.length>2){
    // pastikan semua pijakan tetap tinggi di atas kontur asli & beda tinggi terdistribusi merata di semua langkah
    pts[0].y=pts[0].origBh+.95;
    pts[pts.length-1].y=pts[pts.length-1].origBh+.95;
    for(let k=1;k<pts.length-1;k++)pts[k].y=Math.max(pts[k].y,pts[k].origBh+1.45);
    const maxDy=Math.max(.68,Math.abs(pts[pts.length-1].y-pts[0].y)/(pts.length-1)+.06);
    for(let pass=0;pass<20;pass++){
     for(let k=1;k<pts.length-1;k++){
      const floor=pts[k].origBh+1.40;
      const hiY=Math.min(pts[k-1].y+maxDy,pts[k+1].y+maxDy);
      const loY=Math.max(pts[k-1].y-maxDy,pts[k+1].y-maxDy,floor);
      pts[k].y=loY<=hiY?clamp(pts[k].y,loY,hiY):loY;
     }
    }
   }
   if(pts.length>2){
    // pastikan altar CP awal & akhir tidak pernah terlalu rendah dibanding pijakan pertama/terakhir
    if(pts[1].y-pts[0].y>.45)pts[0].y=pts[1].y-.45;
    if(pts[pts.length-2].y-pts[pts.length-1].y>.45)pts[pts.length-1].y=pts[pts.length-2].y-.45;
   }

   const ti0=pts[0].ti,ti1=pts.at(-1).ti;
   // ukir jurang dalam di bawah lintasan obby (sebelum membuat tiang/tunggul agar menancap ke dasar jurang!)
   const jurang=ukirJurang(W,O,pts,ti0,ti1,ord*79+M.seed);
   // daftarkan zona bebas vegetasi/batu di sepanjang jurang agar pohon & batu tidak melayang di dinding tebing jurang
   for(let k=0;k<pts.length;k++){
    const p=pts[k];
    zones.push([p.x,p.z,k==0||k==pts.length-1?4.2:6.5]);
    if(k>0&&k<pts.length-1){
     zones.push([p.x+p.nx*5.5,p.z+p.nz*5.5,4.8],[p.x-p.nx*5.5,p.z-p.nz*5.5,4.8]);
    }
   }
   // pasang pagar pengaman & penghalang fisik di kiri-kanan tepi jurang awal dan akhir
   pagarTepiJurang({W,G,O,A,om,r,p:pts[0],pts,ti0,ti1,sd:ord*83+1});
   pagarTepiJurang({W,G,O,A,om,r,p:pts.at(-1),pts,ti0,ti1,sd:ord*83+9});

   // 1) CHECKPOINT AWAL (Altar Cincin Cahaya Mount Pixi)
   const pStart=pts[0];
   const cpStartNum=cpCounter++;
   const cpStart=buatCheckpoint({om,A,M_,r,board,post,x:pStart.x,y:pStart.y,z:pStart.z,yaw:pStart.yaw,baseH:pStart.bh,cpNum:cpStartNum,label:th.label,sub:th.tip,isEnd:false,sd:ord*41+M.seed});
   G.add(cpStart.grp);
   const cpStartObj={seg:segId,num:cpStartNum,x:pStart.x,y:pStart.y,z:pStart.z,yaw:pStart.yaw,r:cpStart.rad+.35,ringGrp:cpStart.ringGrp,ring1:cpStart.ring1,ring2:cpStart.ring2,aura:cpStart.aura,mOff:om.cpOff,mOn:om.cpOn,dOff:om.cpDisc,dOn:om.cpDiscOn,aOff:om.cpAura,aOn:om.cpAuraOn,active:false,isEnd:false};
   O.obbyCps.push(cpStartObj);
   addPl({seg:segId,idx:0,shape:'cyl',x:pStart.x,z:pStart.z,y:pStart.y,y0:pStart.y,y1:pStart.y,baseX:pStart.x,baseZ:pStart.z,baseY:pStart.y,c:Math.cos(pStart.yaw),s:Math.sin(pStart.yaw),nx:pStart.nx,nz:pStart.nz,r:cpStart.rad+.16,hw:1.2,hd:1.2,amp:0,ampX:0,spd:0,ph:0,fragile:false,holdDur:0,fState:0,fT:0,mesh:cpStart.grp,isStart:true,isEnd:false,cpObj:cpStartObj});

   // tambahkan tangga kayu kokoh berpagar pendek dari tanah jalur naik ke Altar CP Awal agar mulus dinaiki
   {
    const liftH=Math.max(.95,pStart.y-pStart.bh);
    const stairLen=Math.max(2.0,liftH*1.9);
    const rx=pStart.x-pStart.dx*(1.05+stairLen),rz=pStart.z-pStart.dz*(1.05+stairLen),ry0=W.h(rx,rz)+.04,ry1=pStart.y-.02;
    const info=segInfo(rx,rz,pStart.x-pStart.dx*1.05,pStart.z-pStart.dz*1.05);
    const rg=new T.Group(),kt=new Kit(),hd=info.len/2+.16,hw=.76,dy=ry1-ry0;
    const nSt=Math.max(6,Math.round(stairLen*3));
    for(let j=0;j<nSt;j++){
     const f=(j+.5)/nSt,lz=(f-.5)*hd*2,ly=lerp(ry0,ry1,f)-(ry0+ry1)/2;
     kt.add(j%2?om.papan:om.gelap,papanKasar(hw*2,.07,hd*2/nSt+.06,ord*17+j),0,ly-.03,lz);
    }
    for(const sx of[-hw*.85,hw*.85]){
     batang(kt,om.kulit,V(sx,-dy/2-.08,-hd),V(sx,dy/2-.08,hd),.06,.055,ord*19+sx,{sg:7});
     batang(kt,om.papan,V(sx,-dy/2+.65,-hd),V(sx,dy/2+.75,hd),.036,.034,ord*23+sx,{sg:6});
     batang(kt,om.kulit,V(sx,-dy/2-.85,-hd),V(sx,-dy/2+.70,-hd),.05,.045,ord*29+sx,{sg:6});
    }
    rg.add(kt.out().obj);rg.position.set(info.mx,(ry0+ry1)/2,info.mz);rg.rotation.y=info.yaw;
    G.add(rg);
    addPl({seg:segId,idx:0,shape:'box',ramp:true,x:info.mx,z:info.mz,y:(ry0+ry1)/2,y0:ry0,y1:ry1,baseX:info.mx,baseZ:info.mz,baseY:(ry0+ry1)/2,c:Math.cos(info.yaw),s:Math.sin(info.yaw),nx:-info.dz,nz:info.dx,r:Math.hypot(hw,hd)+.2,hw:hw+.14,hd:hd+.14,amp:0,ampX:0,spd:0,ph:0,fragile:false,holdDur:0,fState:0,fT:0,mesh:rg,isStart:true,isEnd:false});
   }

   // 2) BANGUN RINTANGAN UTAMA ALA MOUNT PIXI
   for(let k=1;k<totalSteps;k++){
    const pt=pts[k],prev=pts[k-1],next=pts[k+1];
    const sd=ord*53+k*11+M.seed;
    let kind=th.id;
    if(th.id=='kombo')kind=['batang','tunggul','jembatan','dahan'][k%4];
    else if(th.id=='puncak')kind=['batang','jembatan','tunggul','reruntuhan','rakit','dahan'][k%6];

    if(jalurAngin){
     addPl(buatPijakanAngin({W,G,om,pt,k,sd,seg:segId}));
    }else if(kind=='batang'){
     // BATANG POHON TUMBANG MIRING MELAYANG (celah lompat nyaman tanpa sprint: 0.60 - 0.85m)
     const info=segInfo(prev.x,prev.z,pt.x,pt.z);
     const gap=lerp(.60,.85,diff);
     const usable=Math.max(2.1,info.len-gap);
     const sx=pt.x-info.dx*(usable*.5),sz=pt.z-info.dz*(usable*.5);
     const ex=pt.x+info.dx*(usable*.5),ez=pt.z+info.dz*(usable*.5);
     const y0=lerp(prev.y,pt.y,.25),y1=pt.y;
     const mx=(sx+ex)/2,mz=(sz+ez)/2,my=(y0+y1)/2;
     const hd=usable/2,hw=lerp(.52,.42,diff);
     const grp=new T.Group(),kt=new Kit();
     // batang utama tebal berkulit kayu + sedikit cabang di sisi agar tampak seperti pohon asli
     const dy=y1-y0;
     batang(kt,om.kulit,V(0,-dy/2-.18,-hd),V(0,dy/2-.18,hd),hw*.88,hw*.76,sd,{sg:10});
     // permukaan atas agak rata (papan/kikisan kayu supaya enak dipijak)
     const nSeg=3,sl=hd*2/nSeg;
     for(let j=0;j<nSeg;j++){
      const f=(j+.5)/nSeg,lz=(f-.5)*hd*2,ly=lerp(-dy/2,dy/2,f);
      const pk=papanKasar(hw*1.45,.06,sl+.04,sd+j*7);
      pk.rotateX(-Math.atan2(dy,hd*2));
      kt.add(j%2?om.papan:om.gelap,pk,0,ly-.02,lz);
     }
     // cabang hiasan kecil di samping batang (khas Mount Pixi)
     if(k%2==0){
      const sgn=k%4==0?1:-1;
      batang(kt,om.kulit,V(0,-.15,0),V(sgn*.85,.35,.45),.09,.04,sd+23,{sg:7});
     }
     // dua tiang penopang V dari tanah menopang batang melayang
     for(const f of[-.65,.65]){
      const lz=f*hd,ly=f*(dy/2)-.18;
      const wx=mx+info.dx*lz,wz=mz+info.dz*lz,bh=W.h(wx,wz)-my;
      batang(kt,om.kulit,V(-.28,bh-.4,lz),V(0,ly,lz),.08,.06,sd+f*13,{sg:8});
      batang(kt,om.kulit,V(.28,bh-.4,lz),V(0,ly,lz),.08,.06,sd+f*19,{sg:8});
      lilit(kt,V(0,ly-.02,lz),V(0,0,1),hw*.85,3,sd+f);
     }
     grp.add(kt.out().obj);
     grp.position.set(mx,my,mz);grp.rotation.y=info.yaw;
     G.add(grp);
     addPl({seg:segId,idx:k,shape:'box',ramp:true,x:mx,z:mz,y:my,y0,y1,baseX:mx,baseZ:mz,baseY:my,c:Math.cos(info.yaw),s:Math.sin(info.yaw),nx:-info.dz,nz:info.dx,r:Math.hypot(hw,hd)+.2,hw:hw+.14,hd:hd+.12,amp:0,ampX:0,spd:0,ph:0,fragile:false,holdDur:0,fState:0,fT:0,mesh:grp,isEnd:false});

    }else if(kind=='jembatan'){
     // JEMBATAN PAPAN KAYU TINGGI BERPAGAR DENGAN CELAH LOMPAT NYAMAN TANPA SPRINT
     const info=jembatanPrau?segInfo(prev.x,prev.z,next.x,next.z):segInfo(prev.x,prev.z,pt.x,pt.z);
     const gap=jembatanPrau?1.02:lerp(.60,.86,diff);
     const prevDist=Math.hypot(pt.x-prev.x,pt.z-prev.z),nextDist=Math.hypot(next.x-pt.x,next.z-pt.z);
     const usable=jembatanPrau?Math.min(prevDist,nextDist)-gap:Math.max(2.1,info.len-gap);
     const y0=jembatanPrau?lerp(pt.y,prev.y,usable/(2*prevDist)):lerp(prev.y,pt.y,.3);
     const y1=jembatanPrau?lerp(pt.y,next.y,usable/(2*nextDist)):pt.y;
     const mx=pt.x,mz=pt.z,my=(y0+y1)/2,dy=y1-y0;
     const hw=lerp(.82,.68,diff),hd=usable/2;
     const grp=new T.Group(),kt=new Kit();
     const nP=Math.max(4,Math.round(hd*2/.36)),pd=(hd*2)/nP;
     for(let j=0;j<nP;j++){
      const f=(j+.5)/nP,lz=(f-.5)*hd*2,ly=lerp(-dy/2,dy/2,f);
      const pk=papanKasar(hw*2,.065,pd-.04,sd+j*5);
      pk.rotateX(-Math.atan2(dy,hd*2));
      kt.add(j%2?om.papan:om.gelap,pk,0,ly-.03,lz);
     }
     // balok induk bawah + tiang penyangga tinggi ke tanah + pagar kayu rustic
     for(const sx of[-hw*.82,hw*.82]){
      batang(kt,om.kulit,V(sx,-dy/2-.10,-hd),V(sx,dy/2-.10,hd),.06,.055,sd+sx*9,{sg:8});
      // pagar pegangan tangan setinggi 0.85m
      batang(kt,om.papan,V(sx,-dy/2+.82,-hd),V(sx,dy/2+.82,hd),.042,.038,sd+sx*17,{sg:7});
      for(const f of[-.75,.75]){
       const lz=f*hd,ly=f*(dy/2);
       const wx=mx+info.dx*lz+Math.cos(info.yaw)*sx,wz=mz+info.dz*lz-Math.sin(info.yaw)*sx,bh=W.h(wx,wz)-my;
       batang(kt,om.kulit,V(sx,Math.min(bh-.45,-.8),lz),V(sx,ly+.88,lz),.065,.052,sd+sx*5+f*11,{sg:8});
       lilit(kt,V(sx,ly-.08,lz),V(0,1,0),.075,3,sd+f);
      }
     }
     grp.add(kt.out().obj);
     grp.position.set(mx,my,mz);grp.rotation.y=info.yaw;
     G.add(grp);
     addPl({seg:segId,idx:k,shape:'box',ramp:true,x:mx,z:mz,y:my,y0,y1,baseX:mx,baseZ:mz,baseY:my,c:Math.cos(info.yaw),s:Math.sin(info.yaw),nx:-info.dz,nz:info.dx,r:Math.hypot(hw,hd)+.2,hw:hw+(jembatanPrau?0:.10),hd:hd+(jembatanPrau?0:.12),amp:0,ampX:0,spd:0,ph:0,fragile:false,holdDur:0,fState:0,fT:0,mesh:grp,isEnd:false});

    }else if(kind=='tunggul'){
     // TUNGGUL POHON RAKSASA BERTINGKAT (khas Mount Pixi!)
     const rad=lerp(1.02,.84,diff);
     const colH=Math.max(1.2,pt.y-pt.bh+.75);
     const grp=new T.Group();
     grp.add(mesh(tunggulRaksasa(rad,colH,sd),om.kulit));
     // penampang atas serat kayu datar
     grp.add(mesh(new T.CylinderGeometry(rad*.86,rad*.90,.06,14),om.papan,0,-.02,0));
     batuDasar(grp,A,r,pt.x,pt.z,pt.y,0,rad*1.05,5);
     grp.position.set(pt.x,pt.y,pt.z);
     G.add(grp);
     addPl({seg:segId,idx:k,shape:'cyl',x:pt.x,z:pt.z,y:pt.y,y0:pt.y,y1:pt.y,baseX:pt.x,baseZ:pt.z,baseY:pt.y,c:1,s:0,nx:pt.nx,nz:pt.nz,r:tunggulPrau?rad*.90:rad+.18,hw:rad,hd:rad,amp:0,ampX:0,spd:0,ph:0,fragile:false,holdDur:0,fState:0,fT:0,mesh:grp,isEnd:false});

    }else if(kind=='reruntuhan'){
     // TANGGA BATU RERUNTUHAN KUNO & TEBING BATU BERTINGKAT (khas Mount Pixi!)
     const info=segInfo(prev.x,prev.z,pt.x,pt.z);
     const hw=lerp(.98,.82,diff),hd=lerp(1.08,.90,diff);
     const colH=Math.max(1.2,pt.y-pt.bh+.8);
     const grp=new T.Group();
     // balok batu reruntuhan masif
     const mainB=mesh(papanKasar(hw*2,colH,hd*2,sd),k%2?om.batuAtas:om.batuTumpuk,0,-colH/2,0);
     grp.add(mainB);
     // dinding batu reruntuhan rendah di sisi luar sebagai penanda nuansa tebing kuno
     const sideX=(k%2?1:-1)*(hw+.24);
     const wall=mesh(papanKasar(.38,1.15,hd*1.7,sd+13),om.batuTumpuk,sideX,.45,0);
     grp.add(wall);
     if(k%2==1&&om.lampu){
      // obor/lentera kecil di atas dinding batu
      grp.add(mesh(new T.BoxGeometry(.16,.20,.16),om.gelap,sideX,1.12,0));
      grp.add(mesh(new T.BoxGeometry(.10,.10,.10),om.lampu,sideX,1.12,0));
     }
     batuDasar(grp,A,r,pt.x,pt.z,pt.y,info.yaw,Math.max(hw,hd),5);
     grp.position.set(pt.x,pt.y,pt.z);grp.rotation.y=info.yaw;
     G.add(grp);
     addPl({seg:segId,idx:k,shape:'box',x:pt.x,z:pt.z,y:pt.y,y0:pt.y,y1:pt.y,baseX:pt.x,baseZ:pt.z,baseY:pt.y,c:Math.cos(info.yaw),s:Math.sin(info.yaw),nx:-info.dz,nz:info.dx,r:Math.hypot(hw,hd)+.2,hw:hw+.14,hd:hd+.14,amp:0,ampX:0,spd:0,ph:0,fragile:false,holdDur:0,fState:0,fT:0,mesh:grp,isEnd:false});

    }else if(kind=='dahan'){
     // DEK KAYU GANTUNG NAIK-TURUN DI ANTARA TIANG BAMBU/KAYU TINGGI
     const rad=liftLereng?.96:lerp(.88,.76,diff);
     const ampY=liftLereng?.64:lerp(.24,.38,diff),spd=liftLereng?.94:lerp(1.2,1.75,diff);
     const grp=new T.Group(),kt=new Kit();
     if(liftLereng){
      const deck=new T.Mesh(new T.CylinderGeometry(rad,rad,.085,16),om.gelap);
      deck.position.y=-.099;deck.castShadow=deck.receiveShadow=true;grp.add(deck);
     }
     const nP=4,wD=rad*1.75,pd=wD/nP;
     for(let j=0;j<nP;j++){
      const oz=-wD/2+pd*(j+.5),rowW=Math.sqrt(Math.max(.2,rad*rad-oz*oz))*1.92;
      kt.add(j%2?om.papan:om.gelap,papanKasar(rowW,.07,pd-.02,sd+j*4),0,-.035,oz);
     }
     for(const sx of[-rad*.58,rad*.58]){
      batang(kt,om.kulit,V(sx,-.09,-rad*.72),V(sx,-.09,rad*.72),.048,.042,sd+sx*5,{sg:8});
      lilit(kt,V(sx,-.05,0),V(0,1,0),.068,3,sd+sx);
     }
     grp.position.set(pt.x,pt.y,pt.z);grp.rotation.y=pt.yaw;
     G.add(grp);
     // gerbang tiang pemandu tinggi menancap kuat di tanah
     const gd=new T.Group(),gk=new Kit(),gx=rad+.20,cY=Math.cos(pt.yaw),sY=Math.sin(pt.yaw);
     const beamY=ampY+2.25,deckTieY=-.085;
     const ropeKit=new Kit();
     for(const x of[-rad*.78,rad*.78]){
      batang(kt,om.kulit,V(x,-.105,-rad*.48),V(x,-.105,rad*.48),.045,.045,sd+x,{sg:7});
      lilit(kt,V(x,deckTieY,0),V(0,0,1),.054,3,sd+x);
      lilit(gk,V(x,beamY,0),V(1,0,0),.059,4,sd+x);
      tali(ropeKit,[V(x,0,0),V(x,1,0)],.028,6);
     }
     grp.add(kt.out().obj);
     const rope=ropeKit.out().obj;
     rope.position.y=deckTieY;
     rope.scale.y=beamY-deckTieY;
     gd.add(rope);
     for(const e of[-1,1]){
      const rx=pt.x+e*gx*cY,rz=pt.z-e*gx*sY,rh=W.h(rx,rz)-pt.y;
      batang(gk,om.kulit,V(e*gx,Math.min(rh-.45,-1.0),0),V(e*gx,Math.max(beamY+.12,rh+.65),0),.072,.056,sd+e*9,{sg:8});
      lilit(gk,V(e*gx,beamY,0),V(0,1,0),.075,3,sd+e);
     }
     batang(gk,om.bambu,V(-gx-.12,beamY,0),V(gx+.12,beamY,0),.042,.038,sd+17,{sg:7});
     gd.add(gk.out().obj);gd.position.set(pt.x,pt.y,pt.z);gd.rotation.y=pt.yaw;
     G.add(gd);
     addPl({seg:segId,idx:k,shape:'cyl',x:pt.x,z:pt.z,y:pt.y,y0:pt.y,y1:pt.y,baseX:pt.x,baseZ:pt.z,baseY:pt.y,c:cY,s:sY,nx:pt.nx,nz:pt.nz,r:liftLereng?rad*.94:rad+.18,hw:rad,hd:rad,amp:ampY,ampX:0,spd,ph:liftLereng?k*.56:k*1.4+ord*.8,rope,beamY,deckTieY,fragile:false,holdDur:0,fState:0,fT:0,mesh:grp,isEnd:false});

    }else{
     // RAKIT TALI GESER & PAPAN LAPUK TINGGI (kombinasi menantang, nyaman tanpa sprint)
     const isFrag=(k%2==0);
     const hw=lerp(.80,.66,diff),hd=lerp(.84,.72,diff);
     const grp=new T.Group();
     if(isFrag){
      const holdDur=lerp(1.50,1.05,diff),nP=4,pd=(hd*2-.05)/nP;
      for(let j=0;j<nP;j++){
       const oz=-hd+pd*(j+.5)+.025;
       const plk=mesh(papanKasar(hw*2-(j==1?.08:0),.06,pd-.022,sd+j*9,true),om.lapuk,0,-.03,oz);
       plk.rotation.y=(r()-.5)*.05;grp.add(plk);
      }
      const kt=new Kit();
      for(const sx of[-hw*.62,hw*.62])batang(kt,om.gelap,V(sx,-.08,-hd*.85),V(sx,-.08,hd*.85),.042,.036,sd+sx*4,{sg:7});
      patokPita(kt,om,hw*.80,0,hd*.80,0xc42e22,sd+3);
      grp.add(kt.out().obj);
      const stG=new T.Group(),sk=new Kit(),baseDy=pt.bh-pt.y;
      for(const sx of[-hw*.58,hw*.58])batang(sk,om.gelap,V(sx,Math.min(baseDy-.4,-1.0),0),V(sx,-.10,0),.052,.042,sd+sx*6,{sg:7});
      stG.add(sk.out().obj);batuDasar(stG,A,r,pt.x,pt.z,pt.y,pt.yaw,hw*.9,4);
      stG.position.set(pt.x,pt.y,pt.z);stG.rotation.y=pt.yaw;G.add(stG);
      grp.position.set(pt.x,pt.y,pt.z);grp.rotation.y=pt.yaw;G.add(grp);
      addPl({seg:segId,idx:k,shape:'box',x:pt.x,z:pt.z,y:pt.y,y0:pt.y,y1:pt.y,baseX:pt.x,baseZ:pt.z,baseY:pt.y,c:Math.cos(pt.yaw),s:Math.sin(pt.yaw),nx:pt.nx,nz:pt.nz,r:Math.hypot(hw,hd)+.18,hw:hw+.14,hd:hd+.14,amp:0,ampX:0,spd:0,ph:0,fragile:true,holdDur,fState:0,fT:0,mesh:grp,isEnd:false});
     }else{
      const ampX=lerp(.55,.88,diff),spd=lerp(1.05,1.65,diff),kt=new Kit();
      const nP=4,pd=(hd*2-.04)/nP;
      for(let j=0;j<nP;j++)kt.add(j%2?om.papan:om.gelap,papanKasar(hw*2,.065,pd-.016,sd+j*5),0,-.032,-hd+pd*(j+.5)+.02);
      for(const sx of[-hw*.72,hw*.72]){
       batang(kt,om.kulit,V(sx,-.095,-hd*.95),V(sx,-.095,hd*.95),.052,.046,sd+sx*7,{sg:8});
       for(const sz of[-hd*.7,hd*.7])lilit(kt,V(sx,-.08,sz),V(1,0,0),.068,3,sd+sz);
      }
      grp.add(kt.out().obj);grp.position.set(pt.x,pt.y,pt.z);grp.rotation.y=pt.yaw;G.add(grp);
      const rail=new T.Group(),rk=new Kit(),spanX=ampX+hw+.62,cY=Math.cos(pt.yaw),sY=Math.sin(pt.yaw);
      for(const e of[-1,1]){
       const rx=pt.x+e*spanX*cY,rz=pt.z-e*spanX*sY,rh=W.h(rx,rz)-pt.y;
       batang(rk,om.kulit,V(e*spanX,Math.min(rh-.45,-1.0),0),V(e*spanX,Math.max(.55,rh+.62),0),.08,.062,sd+e*11,{sg:9});
       for(const sz of[-hd*.65,hd*.65])lilit(rk,V(e*spanX,-.10,sz*.25),V(0,1,0),.08,3,sd+e);
      }
      for(const sz of[-hd*.62,hd*.62])tali(rk,[V(-spanX,-.10,sz),V(0,-.14,sz),V(spanX,-.10,sz)],.020,14);
      rail.add(rk.out().obj);rail.position.set(pt.x,pt.y,pt.z);rail.rotation.y=pt.yaw;G.add(rail);
      addPl({seg:segId,idx:k,shape:'box',x:pt.x,z:pt.z,y:pt.y,y0:pt.y,y1:pt.y,baseX:pt.x,baseZ:pt.z,baseY:pt.y,c:cY,s:sY,nx:pt.nx,nz:pt.nz,r:Math.hypot(hw,hd)+.18,hw:hw+.12,hd:hd+.12,amp:0,ampX,spd,ph:k*1.3+ord*.7,fragile:false,holdDur:0,fState:0,fT:0,mesh:grp,isEnd:false});
     }
    }
   }

   // 3) CHECKPOINT AKHIR (Finish Altar Cincin Cahaya)
   const pEnd=pts.at(-1);
   const cpEndNum=cpCounter++;
   const cpEnd=buatCheckpoint({om,A,M_,r,board,post,x:pEnd.x,y:pEnd.y,z:pEnd.z,yaw:pEnd.yaw,baseH:pEnd.bh,cpNum:cpEndNum,label:`Selesai ${th.label}`,sub:`Menuju ${pB.name}`,isEnd:true,sd:ord*67+9+M.seed});
   G.add(cpEnd.grp);
   const cpEndObj={seg:segId,num:cpEndNum,x:pEnd.x,y:pEnd.y,z:pEnd.z,yaw:pEnd.yaw,r:cpEnd.rad+.35,ringGrp:cpEnd.ringGrp,ring1:cpEnd.ring1,ring2:cpEnd.ring2,aura:cpEnd.aura,mOff:om.cpOff,mOn:om.cpOn,dOff:om.cpDisc,dOn:om.cpDiscOn,aOff:om.cpAura,aOn:om.cpAuraOn,active:false,isEnd:true};
   O.obbyCps.push(cpEndObj);
   addPl({seg:segId,idx:totalSteps,shape:'cyl',x:pEnd.x,z:pEnd.z,y:pEnd.y,y0:pEnd.y,y1:pEnd.y,baseX:pEnd.x,baseZ:pEnd.z,baseY:pEnd.y,c:Math.cos(pEnd.yaw),s:Math.sin(pEnd.yaw),nx:pEnd.nx,nz:pEnd.nz,r:cpEnd.rad+.16,hw:1.2,hd:1.2,amp:0,ampX:0,spd:0,ph:0,fragile:false,holdDur:0,fState:0,fT:0,mesh:cpEnd.grp,isEnd:true,cpObj:cpEndObj});

   // tangga turun mulus dari CP Akhir kembali ke tanah jalur
   {
    const liftH=Math.max(.95,pEnd.y-pEnd.bh);
    const stairLen=Math.max(2.0,liftH*1.9);
    const rx=pEnd.x+pEnd.dx*(1.05+stairLen),rz=pEnd.z+pEnd.dz*(1.05+stairLen),ry0=pEnd.y-.02,ry1=W.h(rx,rz)+.04;
    const info=segInfo(pEnd.x+pEnd.dx*1.05,pEnd.z+pEnd.dz*1.05,rx,rz);
    const rg=new T.Group(),kt=new Kit(),hd=info.len/2+.16,hw=.76,dy=ry1-ry0;
    const nSt=Math.max(6,Math.round(stairLen*3));
    for(let j=0;j<nSt;j++){
     const f=(j+.5)/nSt,lz=(f-.5)*hd*2,ly=lerp(ry0,ry1,f)-(ry0+ry1)/2;
     kt.add(j%2?om.papan:om.gelap,papanKasar(hw*2,.07,hd*2/nSt+.06,ord*29+j),0,ly-.03,lz);
    }
    for(const sx of[-hw*.85,hw*.85]){
     batang(kt,om.kulit,V(sx,-dy/2-.08,-hd),V(sx,dy/2-.08,hd),.06,.055,ord*31+sx,{sg:7});
     batang(kt,om.papan,V(sx,-dy/2+.75,-hd),V(sx,dy/2+.65,hd),.036,.034,ord*37+sx,{sg:6});
     batang(kt,om.kulit,V(sx,dy/2-.85,hd),V(sx,dy/2+.70,hd),.05,.045,ord*43+sx,{sg:6});
    }
    rg.add(kt.out().obj);rg.position.set(info.mx,(ry0+ry1)/2,info.mz);rg.rotation.y=info.yaw;
    G.add(rg);
    addPl({seg:segId,idx:totalSteps,shape:'box',ramp:true,x:info.mx,z:info.mz,y:(ry0+ry1)/2,y0:ry0,y1:ry1,baseX:info.mx,baseZ:info.mz,baseY:(ry0+ry1)/2,c:Math.cos(info.yaw),s:Math.sin(info.yaw),nx:-info.dz,nz:info.dx,r:Math.hypot(hw,hd)+.2,hw:hw+.14,hd:hd+.14,amp:0,ampX:0,spd:0,ph:0,fragile:false,holdDur:0,fState:0,fT:0,mesh:rg,isEnd:false});
   }

   const sideFence=M.id==='prau'&&ord===0?pagarLereng(W,G,om,pts,M.seed):null;
   // data gerbang invisible wall (hanya menutup sisi luar kiri-kanan pagar gerbang; celah tengah terbuka lega ±2.05m)
   const gateStart={x:pStart.x,z:pStart.z,y:pStart.y,c:Math.cos(pStart.yaw),s:Math.sin(pStart.yaw),openHW:2.05,wallHW:12};
   const gateEnd={x:pEnd.x,z:pEnd.z,y:pEnd.y,c:Math.cos(pEnd.yaw),s:Math.sin(pEnd.yaw),openHW:2.05,wallHW:12};
   O.obbySegs.push({id:segId,segPos:si,sub,lv,type:th.id,label:th.label,toName:pB.name,pts:55+lv*20,stam:12+lv*2,startX:pStart.x,startY:pStart.y,startZ:pStart.z,startYaw:pStart.yaw,endX:pEnd.x,endY:pEnd.y,endZ:pEnd.z,ti0,ti1,plats,steps:totalSteps-1,cpStart:cpStartObj,cpEnd:cpEndObj,jurang,gateStart,gateEnd,sideFence,done:false,warnT:0});
  }
 }
 // helper pengecekan area obby/jurang supaya undakan, patok, batang, sampah & NPC tidak melayang di jurang
 O.inObby=(x,z,pad=4)=>{
  for(const sg of O.obbySegs){
   const ps=sg.jurang?.pts;if(!ps)continue;
   for(let k=0;k<ps.length-1;k++){
    const a=ps[k],b=ps[k+1],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz||1;
    const u=clamp(((x-a.x)*dx+(z-a.z)*dz)/l2,0,1);
    if(Math.hypot(x-(a.x+dx*u),z-(a.z+dz*u))<12.5+pad)return true;
   }
  }
  return false;
 };
}
