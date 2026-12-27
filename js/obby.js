// Rintangan jalur lompat (obby pendakian) bergaya realistis menyatu dengan material batu, kayu, bambu, dan tali gunung
import * as T from 'three';
import {patch} from './gfx.js';
import {rng,noise,clamp,lerp} from './util.js';
import {Kit,pole,MATS} from './build.js';
import {batang,lilit,tali} from './jembatan.js';

const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
let OM=null;
function obbyMats(M_,A){
 if(OM)return OM;
 const LM=`{vec4 a=texture2D(tNoise,vWPos.xz*.42+vWPos.y*.3),b=texture2D(tNoise,vWPos.xz*2.1+vWPos.y*1.5);float m=smoothstep(.52,.78,a.r*.55+b.g*.45);diffuseColor.rgb*=.72+.46*b.r;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06,.085,.028),m*.45);}`;
 const mk=(o,k)=>patch(new T.MeshStandardMaterial(o),{key:'ob'+k,frag:{map_fragment:'#include <map_fragment>\n'+LM}});
 OM={
  papan:mk({map:M_.wood.map,bumpMap:M_.wood.bumpMap,bumpScale:2.4,color:0xa99982,roughness:.9},'pp'),
  gelap:mk({map:M_.wood.map,bumpMap:M_.wood.bumpMap,bumpScale:2.6,color:0x76634e,roughness:.93},'gl'),
  lapuk:mk({map:M_.wood.map,bumpMap:M_.wood.bumpMap,bumpScale:3.0,color:0x584434,roughness:.96},'lp'),
  batuAtas:MATS.andesit||A.rockMat,
  batuTumpuk:MATS.kali||A.rockMat,
  kulit:M_.bark,
  bambu:MATS.bambu||M_.wood,
  besi:M_.zinc,
  batu:A.rockMat,
  kain:MATS.kain
 };
 return OM;
}

// batu alam datar di atas (alami seperti bongkahan andesit gunung)
function batuDatar(r,rad,h,sd){
 const g=new T.CylinderGeometry(rad*.92,rad*1.12,h,11,4);
 const p=g.attributes.position,u=g.attributes.uv;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const a=Math.atan2(z,x),rr=Math.hypot(x,z);
  const top=y>h*.44;
  const f=1+.14*noise(Math.cos(a)*2.1+sd,y*1.3+Math.sin(a)*2.1)+.07*noise(Math.cos(a)*4.5+sd,y*2.8);
  const nx=x*f,nz=z*f;
  const ny=top?y+noise(x*2.4+sd,z*2.4)*.018:y;
  p.setXYZ(i,nx,ny,nz);
  u.setXY(i,u.getX(i)*Math.max(1.5,rad*3)+sd*.3,u.getY(i)*h*.9+sd*.2);
 }
 g.translate(0,-h/2,0);
 g.computeVertexNormals();
 return g;
}

// tunggul kayu alami dengan kulit pohon & serat bekas potong
function tunggulKayu(rad,h,sd){
 const g=new T.CylinderGeometry(rad*.92,rad*1.06,h,12,4);
 const p=g.attributes.position,u=g.attributes.uv;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const a=Math.atan2(z,x),t=(y+h/2)/h;
  const flare=t<.28?(1-t/.28)*.16:0;
  const f=1+flare+.09*noise(Math.cos(a)*2.8+sd,y*1.6+Math.sin(a)*2.8);
  p.setXYZ(i,x*f,y,z*f);
  u.setXY(i,u.getX(i)*Math.max(1.5,rad*4),u.getY(i)*h*.8);
 }
 g.translate(0,-h/2,0);
 g.computeVertexNormals();
 return g;
}

// papan kayu kasar dengan tepi sedikit tidak rata seperti jembatan pendakian
function papanKasar(w,t,d,sd,lapuk=false){
 const g=new T.BoxGeometry(w,t,d,Math.max(2,Math.ceil(w*4)),1,Math.max(2,Math.ceil(d*4)));
 const p=g.attributes.position,u=g.attributes.uv;
 for(let i=0;i<p.count;i++){
  let x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  const n1=noise(x*3.2+sd,z*3.2),n2=noise(x*9+sd,z*9);
  y+=n1*.010+(lapuk?n2*.014:0);
  if(Math.abs(x)>w*.48)x+=Math.sign(x)*n2*(lapuk?.028:.010);
  if(Math.abs(z)>d*.48)z+=Math.sign(z)*n1*(lapuk?.025:.010);
  p.setXYZ(i,x,y,z);
  u.setXY(i,u.getX(i)*Math.max(1,w*1.2)+sd*.23,u.getY(i)*Math.max(1,d*1.2)+sd*.41);
 }
 g.computeVertexNormals();
 return g;
}

// tambahkan kumpulan batu penyangga di dasar tiang/pilar supaya menancap alami ke tanah
function batuDasar(grp,A,r,baseDy,rad,count=4){
 for(let i=0;i<count;i++){
  const a=i/count*Math.PI*2+r()*.9;
  const rockG=A.rocks[(i+Math.floor(r()*4))%A.rocks.length].lo;
  const m=new T.Mesh(rockG,A.rockMat);
  const sc=.14+r()*.14;
  m.scale.set(sc*(1.05+r()*.3),sc*(.75+r()*.25),sc*(.95+r()*.3));
  m.position.set(Math.cos(a)*(rad*.82+r()*.14),baseDy+.02,Math.sin(a)*(rad*.82+r()*.14));
  m.rotation.set((r()-.5)*.4,r()*6.28,(r()-.5)*.4);
  m.castShadow=m.receiveShadow=true;
  grp.add(m);
 }
}

// patok bambu kecil dengan pita kain penanda jalur (menyatu dengan patok jalur asli game)
function patokPita(k,om,x,y,z,warna,sd){
 k.add(om.bambu,pole(.62,.020,sd,7),x,y-.08,z,.05,sd,0);
 if(om.kain){
  const t=new T.PlaneGeometry(.055,.26,1,5);
  k.add(om.kain,t,x+.035,y+.40,z,0,sd,.14,warna);
 }
}

export function buildObby({W,A,G,O,M_,zones,dir,at,board,post}){
 const M=W.M,tr=W.trail,r=rng(M.seed+515),om=obbyMats(M_,A);
 const mesh=(g,m,x=0,y=0,z=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o};
 const TYPES=[
  {id:'batu',label:'Batu Loncatan',tip:'Lompat antar batu & tunggul (Spasi)',bg:'#2a3d2e'},
  {id:'titian',label:'Titian Balok',tip:'Lompat lurus di balok kayu sempit',bg:'#3d2f22'},
  {id:'lift',label:'Pijakan Gantung',tip:'Tunggu dek kayu sejajar lalu lompat',bg:'#283c44'},
  {id:'geser',label:'Rakit Tali Geser',tip:'Ikuti papan kayu di lintasan tali',bg:'#353447'},
  {id:'rapuh',label:'Papan Lapuk',tip:'Jangan diam lama! Kayu cepat patah',bg:'#4c2a22'},
  {id:'tangga',label:'Undakan Batu',tip:'Lompat zigzag di tumpukan batu terjal',bg:'#3e3727'},
  {id:'kombo',label:'Lintasan Tali & Dek',tip:'Kombinasi rakit geser & dek gantung',bg:'#263c36'}
 ];
 const EKSTREM={id:'ekstrem',label:'Lintasan Puncak',tip:'Ujian akhir: titian, tali geser & kayu lapuk',bg:'#36252c'};
 const totalSegs=Math.max(1,W.pos.length-1);

 for(let si=0;si<totalSegs;si++){
  const pA=W.pos[si],pB=W.pos[si+1];
  const lv=si+1,diff=totalSegs>1?si/(totalSegs-1):1;
  const tp=si==totalSegs-1?EKSTREM:TYPES[si%TYPES.length];
  const nPlat=Math.min(9,5+Math.floor(diff*4+.25));
  const stepIdx=lerp(1.16,1.38,diff);
  const span=Math.ceil(nPlat*stepIdx)+4;
  const lo=Math.max(si==0&&O.ramai?48:14,pA.i+12),hi=Math.min(tr.length-span-6,pB.i-span-8);
  if(hi<=lo)continue;
  const mid=clamp(Math.round(lerp(pA.i,pB.i,.50)),lo,hi);
  let best=-1;
  for(const strict of[true,false]){
   const maxOff=Math.max(mid-lo,hi-mid);
   for(let off=0;off<=maxOff;off++){
    for(const sg of[1,-1]){
     const c=mid+off*sg;
     if(c<lo||c>hi)continue;
     const p=tr[c],p2=tr[Math.min(tr.length-1,c+span)];
     const posR=strict?15:9;
     if(W.pos.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<posR||Math.hypot(q.x-p2.x,q.z-p2.z)<posR))continue;
     if(O.ramai?.blok&&(O.ramai.blok(p.x,p.z)||O.ramai.blok(p2.x,p2.z)))continue;
     if(W.bridge&&(Math.hypot(W.bridge.x-p.x,W.bridge.z-p.z)<(strict?20:13)||Math.hypot(W.bridge.x-p2.x,W.bridge.z-p2.z)<(strict?20:13)))continue;
     if(strict&&(O.logs.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<11)||O.lows.some(q=>Math.hypot(q.x-p.x,q.z-p.z)<11)))continue;
     if(O.obbySegs.some(q=>Math.hypot(q.startX-p.x,q.startZ-p.z)<24))continue;
     if(strict){const u=dir(c),v=dir(Math.min(tr.length-1,c+Math.min(10,span)));if(u[0]*v[0]+u[1]*v[1]<.70)continue}
     best=c;break;
    }
    if(best>=0)break;
   }
   if(best>=0)break;
  }
  if(best<0)continue;

  const p0=tr[best],d0=dir(best),yaw=Math.atan2(d0[0],d0[1]);
  const nx=-d0[1],nz=d0[0];
  const stars=clamp(Math.round(1+diff*4),1,5),starStr='★'.repeat(stars)+'☆'.repeat(5-stars);
  const sgn=new T.Group(),bd=board([[`JALUR LOMPAT LV.${lv} - ${tp.label.toUpperCase()}`,1.05],[`Menuju ${pB.name}`,.84],[`${starStr}  ${tp.tip}`,.72]],1.34,.60,A,{bg:tp.bg,fg:'#eee7d6',ornamen:true,back:true});
  bd.position.set(0,1.32,.05);sgn.add(bd,mesh(post(1.78,.044),M_.bark,0,-.18,0));
  at(sgn,p0.x+nx*1.95,p0.z+nz*1.95,yaw+Math.PI-.28,-.02);

  const plats=[];
  const startX=p0.x-d0[0]*1.7,startZ=p0.z-d0[1]*1.7;
  const segId=O.obbySegs.length;
  let prevY=W.h(startX,startZ);

  for(let k=0;k<nPlat;k++){
   const ti=clamp(best+1+Math.round(k*stepIdx),4,tr.length-5);
   const tpPt=tr[ti],td=dir(ti),tnx=-td[1],tnz=td[0],pyaw=Math.atan2(td[0],td[1]);
   const isStart=k==0,isEnd=k==nPlat-1;
   let kind=tp.id;
   if(isStart||isEnd)kind='pad';
   else if(tp.id=='kombo')kind=k%2?'geser':'lift';
   else if(tp.id=='ekstrem')kind=['titian','geser','rapuh','lift'][k%4];

   const lat=isStart||isEnd?0:
    kind=='titian'?((k%2?1:-1)*(.22+diff*.18)):
    kind=='tangga'?((k%2?1:-1)*lerp(.52,.78,diff)):
    kind=='geser'?0:
    ((k%2?1:-1)*(.34+r()*(.20+diff*.22)));
   const px=tpPt.x+tnx*lat,pz=tpPt.z+tnz*lat;
   const baseH=W.h(px,pz);
   const extraLift=kind=='tangga'?(.46+(k%3)*.16):(.44+(k%2)*lerp(.12,.22,diff)+(isEnd?.10:0));
   let py=baseH+extraLift;
   if(k>0&&py-prevY>.52)py=prevY+.50;
   if(py<baseH+.36)py=baseH+.38;
   prevY=py;

   const grp=new T.Group();
   const colH=Math.max(.85,py-baseH+.55);
   const baseDy=baseH-py;
   const sd=si*31+k*7+M.seed;
   let shape='cyl',rad=lerp(.72,.54,diff),hw=.5,hd=.5,ampY=0,ampX=0,spd=0,fragile=false,holdDur=0,fragMat=null;

   if(isStart||isEnd){
    // landasan awal/akhir: bongkahan batu andesit datar + batu penyangga + patok pita kain
    rad=.78;
    grp.add(mesh(batuDatar(r,rad,colH,sd),om.batuAtas));
    batuDasar(grp,A,r,baseDy,rad,5);
    const kt=new Kit();
    patokPita(kt,om,rad*.72,0,0,isEnd?0x3a9a4a:0xff5a12,sd);
    grp.add(kt.out().obj);
   }else if(kind=='titian'){
    // titian balok kayu alami diikat tali pada tiang penyangga kayu
    shape='box';hw=lerp(.42,.31,diff);hd=lerp(1.06,.92,diff);
    const kt=new Kit();
    const nP=3,pw=(hw*2-.03)/nP;
    for(let j=0;j<nP;j++){
     const ox=-hw+pw*(j+.5)+.015;
     kt.add(j%2?om.gelap:om.papan,papanKasar(pw-.016,.065,hd*2,sd+j*3),ox,-.035,0);
    }
    for(const sz of[-hd*.66,hd*.66]){
     batang(kt,om.kulit,V(-hw-.05,-.11,sz),V(hw+.05,-.11,sz),.055,.050,sd+sz*5,{sg:8});
     for(const sx of[-hw*.65,hw*.65]){
      batang(kt,om.kulit,V(sx,baseDy-.35,sz),V(sx,-.06,sz),.062,.054,sd+sx*9+sz*3,{sg:8});
      lilit(kt,V(sx,-.11,sz),V(0,1,0),.072,3,sd+sx);
     }
    }
    // skur silang kayu di bawah balok
    batang(kt,om.gelap,V(-hw*.6,baseDy+.12,-hd*.66),V(hw*.6,-.18,hd*.66),.038,.034,sd+19,{sg:7});
    grp.add(kt.out().obj);
    batuDasar(grp,A,r,baseDy,Math.max(hw,hd)*.75,4);
    grp.rotation.y=pyaw;
   }else if(kind=='geser'){
    // rakit papan kayu yang meluncur di atas dua tali/rel kayu terpancang di kiri-kanan jalur
    shape='box';hw=lerp(.60,.46,diff);hd=lerp(.64,.50,diff);
    ampX=lerp(.70,1.22,diff);spd=lerp(1.25,2.15,diff);
    const kt=new Kit();
    const nP=4,pd=(hd*2-.04)/nP;
    for(let j=0;j<nP;j++){
     const oz=-hd+pd*(j+.5)+.02;
     kt.add(j%2?om.papan:om.gelap,papanKasar(hw*2,.06,pd-.015,sd+j*5),0,-.032,oz);
    }
    for(const sx of[-hw*.72,hw*.72]){
     batang(kt,om.kulit,V(sx,-.095,-hd*.95),V(sx,-.095,hd*.95),.048,.044,sd+sx*7,{sg:8});
     for(const sz of[-hd*.7,hd*.7])lilit(kt,V(sx,-.08,sz),V(1,0,0),.062,3,sd+sz);
    }
    grp.add(kt.out().obj);
    grp.rotation.y=pyaw;
    // tiang & tali rel statis terpancang di tanah kiri-kanan jalur (tidak ikut bergeser)
    const rail=new T.Group(),rk=new Kit(),spanX=ampX+hw+.58,cY_=Math.cos(pyaw),sY_=Math.sin(pyaw);
    for(const e of[-1,1]){
     const rx=px+e*spanX*cY_,rz=pz-e*spanX*sY_,rh=W.h(rx,rz)-py;
     batang(rk,om.kulit,V(e*spanX,Math.min(rh-.45,-.6),0),V(e*spanX,Math.max(.38,rh+.52),0),.072,.058,sd+e*11,{sg:9});
     for(const sz of[-hd*.65,hd*.65])lilit(rk,V(e*spanX,-.10,sz*.25),V(0,1,0),.076,3,sd+e);
    }
    for(const sz of[-hd*.62,hd*.62]){
     tali(rk,[V(-spanX,-.10,sz),V(0,-.13,sz),V(spanX,-.10,sz)],.016,14);
    }
    rail.add(rk.out().obj);
    rail.position.set(px,py,pz);rail.rotation.y=pyaw;
    G.add(rail);
   }else if(kind=='rapuh'){
    // papan kayu tua lapuk, retak & berlumut dengan pita merah peringatan kecil
    shape='box';hw=lerp(.62,.47,diff);hd=lerp(.62,.47,diff);
    fragile=true;holdDur=lerp(1.35,.85,diff);
    const nP=4,pd=(hd*2-.05)/nP;
    for(let j=0;j<nP;j++){
     const oz=-hd+pd*(j+.5)+.025;
     const plk=mesh(papanKasar(hw*2-(j==1?.08:0),.055,pd-.022,sd+j*9,true),om.lapuk,0,-.03,oz);
     plk.rotation.y=(r()-.5)*.05;
     grp.add(plk);
    }
    const kt=new Kit();
    for(const sx of[-hw*.62,hw*.62]){
     batang(kt,om.gelap,V(sx,-.08,-hd*.85),V(sx,-.08,hd*.85),.038,.032,sd+sx*4,{sg:7});
    }
    // pita merah kecil tanda kayu lapuk di sudut papan
    patokPita(kt,om,hw*.82,0,hd*.82,0xc42e22,sd+3);
    grp.add(kt.out().obj);
    // tiang penyangga tipis statis tertancap di tanah (tetap berdiri saat papan runtuh)
    const stG=new T.Group(),sk=new Kit();
    for(const sx of[-hw*.58,hw*.58])batang(sk,om.gelap,V(sx,baseDy-.35,0),V(sx,-.10,0),.042,.036,sd+sx*6,{sg:7});
    stG.add(sk.out().obj);
    batuDasar(stG,A,r,baseDy,hw*.85,3);
    stG.position.set(px,py,pz);stG.rotation.y=pyaw;
    G.add(stG);
    grp.rotation.y=pyaw;
   }else if(kind=='lift'){
    // dek kayu bundar/segi digantung pada dua tiang bambu/kayu pemandu + tali
    rad=lerp(.66,.52,diff);ampY=lerp(.18,.34,diff);spd=lerp(1.45,2.35,diff);
    const kt=new Kit();
    const nP=4,wDeck=rad*1.72,pd=wDeck/nP;
    for(let j=0;j<nP;j++){
     const oz=-wDeck/2+pd*(j+.5);
     const rowW=Math.sqrt(Math.max(.18,rad*rad-oz*oz))*1.92;
     kt.add(j%2?om.papan:om.gelap,papanKasar(rowW,.06,pd-.016,sd+j*4),0,-.032,oz);
    }
    for(const sx of[-rad*.58,rad*.58]){
     batang(kt,om.kulit,V(sx,-.09,-rad*.72),V(sx,-.09,rad*.72),.044,.040,sd+sx*5,{sg:8});
     lilit(kt,V(sx,-.05,0),V(0,1,0),.062,3,sd+sx);
    }
    grp.add(kt.out().obj);
    grp.rotation.y=pyaw;
    // dua tiang pemandu statis di kiri-kanan dek dengan palang bambu
    const gd=new T.Group(),gk=new Kit(),gx=rad+.14,cY_=Math.cos(pyaw),sY_=Math.sin(pyaw);
    for(const e of[-1,1]){
     const rx=px+e*gx*cY_,rz=pz-e*gx*sY_,rh=W.h(rx,rz)-py;
     batang(gk,om.kulit,V(e*gx,Math.min(rh-.45,-.6),0),V(e*gx,Math.max(ampY+.75,rh+.55),0),.055,.046,sd+e*9,{sg:8});
     lilit(gk,V(e*gx,ampY+.62,0),V(0,1,0),.058,3,sd+e);
    }
    batang(gk,om.bambu,V(-gx-.08,ampY+.66,0),V(gx+.08,ampY+.66,0),.034,.032,sd+17,{sg:7});
    gd.add(gk.out().obj);
    batuDasar(gd,A,r,baseDy,rad+.12,4);
    gd.position.set(px,py,pz);gd.rotation.y=pyaw;
    G.add(gd);
   }else if(kind=='tangga'){
    // undakan tumpukan batu kali + pelat batu andesit alami
    rad=lerp(.60,.48,diff);
    grp.add(mesh(batuDatar(r,rad,colH,sd),om.batuTumpuk));
    grp.add(mesh(batuDatar(r,rad*1.04,.13,sd+5),om.batuAtas,0,.01,0));
    batuDasar(grp,A,r,baseDy,rad,5);
   }else{
    // batu loncatan alami & tunggul kayu gunung bergantian
    rad=lerp(.76,.58,diff);
    if((k+si)%2==0){
     grp.add(mesh(batuDatar(r,rad,colH,sd),k%3==0?om.batuAtas:om.batu));
     batuDasar(grp,A,r,baseDy,rad,4);
    }else{
     grp.add(mesh(tunggulKayu(rad,colH,sd),om.kulit));
     const cap=mesh(new T.CylinderGeometry(rad*.86,rad*.90,.04,12),om.papan,0,-.015,0);
     grp.add(cap);
     batuDasar(grp,A,r,baseDy,rad*.95,4);
    }
   }

   grp.position.set(px,py,pz);
   G.add(grp);
   const cY=Math.cos(pyaw),sY=Math.sin(pyaw);
   const pl={seg:segId,idx:k,shape,x:px,z:pz,y:py,baseX:px,baseZ:pz,baseY:py,c:cY,s:sY,nx:tnx,nz:tnz,r:shape=='cyl'?rad+.15:Math.hypot(hw,hd)+.15,hw:hw+.10,hd:hd+.10,amp:ampY,ampX,spd,ph:k*1.35+si*.9,fragile,holdDur,fragMat,fState:0,fT:0,mesh:grp,isEnd};
   O.obby.push(pl);plats.push(pl);
   zones.push([px,pz,(shape=='cyl'?rad:Math.max(hw,hd))+.45]);
  }

  const endP=plats.at(-1);
  O.obbySegs.push({id:segId,lv,type:tp.id,label:tp.label,toName:pB.name,pts:40+lv*15,stam:10+lv*2,startX,startZ,startYaw:yaw,endX:endP.x,endZ:endP.z,plats,done:false,warnT:0});
 }
}
