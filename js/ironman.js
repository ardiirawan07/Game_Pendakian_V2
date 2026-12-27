// Armor 3D mode terbang berbasis aset GLB CC0 (Grab3D Sci-Fi Soldier Rigged) dengan shader metalik candy-crimson/gold, retarget tulang, & animasi perakitan per-bagian
import * as T from 'three';
import {GLTFLoader} from '../lib/addons/loaders/GLTFLoader.js';
import {clone as cloneSkinned} from '../lib/addons/utils/SkeletonUtils.js';
import {patch} from './gfx.js';

const MODEL_URL='assets/models/iron_armor.glb';
const BONE_MAP=[
 ['Hips','pelvis'],
 ['Spine02','spine'],
 ['Spine01','spine'],
 ['Spine','chest'],
 ['neck','neck'],
 ['Head','head'],
 ['LeftArm','uaL'],
 ['LeftForeArm','faL'],
 ['LeftHand','haL'],
 ['RightArm','uaR'],
 ['RightForeArm','faR'],
 ['RightHand','haR'],
 ['LeftUpLeg','thL'],
 ['LeftLeg','shL'],
 ['LeftFoot','ftL'],
 ['RightUpLeg','thR'],
 ['RightLeg','shR'],
 ['RightFoot','ftR']
];

// 11 bagian armor yang terbang dan mengunci satu per satu ke tubuh karakter (sepatu -> paha -> pinggul -> dada -> bahu -> lengan/gauntlet -> helm)
const PARTS=[
 {id:0,bones:['LeftFoot','LeftToeBase','LeftLeg'],t0:0.00,t1:0.26,off:[1.65,-0.25,-1.10],rot:0.85},
 {id:1,bones:['RightFoot','RightToeBase','RightLeg'],t0:0.07,t1:0.33,off:[-1.65,-0.25,-1.10],rot:-0.85},
 {id:2,bones:['LeftUpLeg'],t0:0.16,t1:0.42,off:[1.85,0.18,0.55],rot:0.75},
 {id:3,bones:['RightUpLeg'],t0:0.22,t1:0.48,off:[-1.85,0.18,0.55],rot:-0.75},
 {id:4,bones:['Hips','Spine02'],t0:0.31,t1:0.56,off:[0.0,-0.20,-1.85],rot:0.55},
 {id:5,bones:['Spine01','Spine'],t0:0.39,t1:0.65,off:[0.0,0.55,1.95],rot:-0.48},
 {id:6,bones:['LeftShoulder','LeftArm'],t0:0.48,t1:0.73,off:[1.95,0.80,-0.45],rot:0.95},
 {id:7,bones:['RightShoulder','RightArm'],t0:0.54,t1:0.79,off:[-1.95,0.80,-0.45],rot:-0.95},
 {id:8,bones:['LeftForeArm','LeftHand'],t0:0.61,t1:0.86,off:[1.70,-0.15,1.45],rot:1.05},
 {id:9,bones:['RightForeArm','RightHand'],t0:0.67,t1:0.91,off:[-1.70,-0.15,1.45],rot:-1.05},
 {id:10,bones:['neck','Head','head_end','headfront'],t0:0.74,t1:0.98,off:[0.0,1.65,1.10],rot:-0.65}
];
const PART_COUNT=PARTS.length;
const BONE_TO_PART={};
for(const pt of PARTS)for(const bn of pt.bones)BONE_TO_PART[bn]=pt.id;

// pecah batas segitiga antar bagian armor & beri atribut aPart (0..10) agar setiap part bisa terbang terpisah tanpa sobek, lalu menyatu mulus 100% saat terpasang
function partitionArmorGeometry(mesh){
 const geo=mesh.geometry,sk=mesh.skeleton;
 if(!geo||!sk||geo.attributes.aPart)return;
 const si=geo.attributes.skinIndex,sw=geo.attributes.skinWeight,pos=geo.attributes.position;
 if(!si||!sw||!pos)return;
 const bonePart=sk.bones.map(b=>BONE_TO_PART[b.name]??5);
 const idx=geo.index,triCount=(idx?idx.count:pos.count)/3;
 const vMap=new Map(),newOrig=[],newPart=[],newIdx=[];
 const sum=Array.from({length:PART_COUNT},()=>[0,0,0,0]);
 const bucket=new Float32Array(PART_COUNT);

 const getComp=(a,i,k)=>k===0?a.getX(i):k===1?a.getY(i):k===2?a.getZ(i):a.getW(i);
 const bLen=sk.bones.length;

 for(let t=0;t<triCount;t++){
  const i0=idx?idx.getX(t*3):t*3;
  const i1=idx?idx.getX(t*3+1):t*3+1;
  const i2=idx?idx.getX(t*3+2):t*3+2;
  bucket.fill(0);
  for(const vi of[i0,i1,i2]){
   for(let k=0;k<4;k++){
    const w=getComp(sw,vi,k);
    const bi=getComp(si,vi,k);
    if(w>0&&bi<bLen)bucket[bonePart[bi]??5]+=w;
   }
  }
  let best=5,bw=-1;
  for(let p=0;p<PART_COUNT;p++)if(bucket[p]>bw){bw=bucket[p];best=p}
  for(const vi of[i0,i1,i2]){
   const key=vi*16+best;
   let ni=vMap.get(key);
   if(ni===undefined){
    ni=newOrig.length;
    vMap.set(key,ni);
    newOrig.push(vi);
    newPart.push(best);
    const s=sum[best];
    s[0]+=pos.getX(vi);s[1]+=pos.getY(vi);s[2]+=pos.getZ(vi);s[3]++;
   }
   newIdx.push(ni);
  }
 }

 const nGeo=new T.BufferGeometry(),m=newOrig.length;
 for(const name in geo.attributes){
  const attr=geo.attributes[name],isz=attr.itemSize;
  if(name==='skinIndex'){
   const arr=new Uint16Array(m*isz);
   for(let i=0;i<m;i++){
    const vi=newOrig[i],dst=i*isz;
    for(let k=0;k<isz;k++){
     const v=getComp(attr,vi,k),w=getComp(sw,vi,k);
     arr[dst+k]=(w>0&&v<bLen)?v:0;
    }
   }
   nGeo.setAttribute(name,new T.BufferAttribute(arr,isz,false));
  }else{
   const arr=new Float32Array(m*isz);
   for(let i=0;i<m;i++){
    const vi=newOrig[i],dst=i*isz;
    for(let k=0;k<isz;k++)arr[dst+k]=getComp(attr,vi,k);
   }
   nGeo.setAttribute(name,new T.BufferAttribute(arr,isz,false));
  }
 }
 nGeo.setAttribute('aPart',new T.Float32BufferAttribute(newPart,1));
 nGeo.setIndex(newIdx);
 nGeo.computeBoundingBox();
 nGeo.computeBoundingSphere();
 nGeo.userData.partPivots=sum.map(s=>s[3]>0?new T.Vector3(s[0]/s[3],s[1]/s[3],s[2]/s[3]):new T.Vector3(0,1,0));
 mesh.geometry=nGeo;
}

let ASSET_PROMISE=null;
export function preloadIron(){
 if(!ASSET_PROMISE){
  const loader=new GLTFLoader();
  ASSET_PROMISE=new Promise((resolve,reject)=>{
   loader.load(MODEL_URL,gltf=>{
    gltf.scene.traverse(o=>{if(o.isSkinnedMesh)partitionArmorGeometry(o)});
    resolve(gltf);
   },undefined,err=>{
    console.warn('Gagal memuat armor GLB:',err);
    reject(err);
   });
  });
 }
 return ASSET_PROMISE;
}

const ASSEMBLY_VERT=`
{
 int pid_=clamp(int(aPart+.5),0,${PART_COUNT-1});
 vec4 po_=uPartOff[pid_];
 vec4 pp_=uPartPiv[pid_];
 vPartFlash=uPartFlash[pid_];
 float sc_=pp_.w;
 vPartVis=sc_>.001?1.:0.;
 if(sc_<=.001){
  transformed=vec3(0.,-999.,0.);
 }else if(sc_<.999||abs(po_.w)>.0005||dot(po_.xyz,po_.xyz)>1e-7){
  vec3 rel_=(transformed-pp_.xyz)*sc_;
  float ang_=po_.w;
  if(abs(ang_)>.0005){
   vec3 ax_=normalize(vec3(.32,1.,.24));
   float cs_=cos(ang_),sn_=sin(ang_);
   rel_=rel_*cs_+cross(ax_,rel_)*sn_+ax_*dot(ax_,rel_)*(1.-cs_);
  }
  transformed=pp_.xyz+rel_+po_.xyz;
 }
}
`;

// buat material PBR satin-metalik alami yang menyatu dengan cahaya, cuaca, dan warna lingkungan gunung
function upgradeArmorMaterial(srcMat,uIron){
 const m=new T.MeshPhysicalMaterial({
  map:srcMat?.map||null,
  normalMap:srcMat?.normalMap||null,
  normalScale:new T.Vector2(1.05,1.05),
  roughnessMap:srcMat?.roughnessMap||null,
  metalnessMap:srcMat?.metalnessMap||null,
  metalness:.48,
  roughness:.42,
  clearcoat:.32,
  clearcoatRoughness:.28,
  reflectivity:.68,
  envMapIntensity:.90
 });
 patch(m,{
  key:'imGlb45n',
  dry:true,
  rim:.55,
  uniforms:uIron,
  vpars:`attribute float aPart;uniform vec4 uPartOff[${PART_COUNT}];uniform vec4 uPartPiv[${PART_COUNT}];uniform float uPartFlash[${PART_COUNT}];varying float vPartVis,vPartFlash;varying vec3 vImLoc;`,
  vert:'vImLoc=position;',
  fpars:'uniform float uIronGlow;varying float vPartVis,vPartFlash;varying vec3 vImLoc;float imCyan_=0.,imGr_=0.;',
  frag:{
   color_fragment:`#include <color_fragment>
   {
    if(vPartVis<.5)discard;
    vec3 c_=diffuseColor.rgb;
    float mx_=max(c_.r,max(c_.g,c_.b));
    float lum_=dot(c_,vec3(.299,.587,.114));
    // tekstur mikro halus agar permukaan logam terasa natural, bukan plastik licin
    vec4 n_=texture2D(tNoise,vImLoc.xy*6.5+vImLoc.z*4.2);
    imGr_=n_.g;
    float micro_=.93+.14*n_.g;
    // deteksi bagian visor & garis energi biru-cyan pada tekstur asli
    imCyan_=smoothstep(.05,.20,min(c_.g,c_.b)-c_.r)*smoothstep(.15,.45,mx_);
    // deteksi rangka mekanis gelap (sendi, pinggang, ketiak)
    float dk_=smoothstep(.34,.14,lum_)*(1.-imCyan_);
    // trim abu-abu terang menjadi aksen emas titanium hangat
    float gd_=smoothstep(.26,.46,lum_)*(1.-smoothstep(.54,.72,lum_))*(1.-imCyan_)*(1.-dk_);
    // pelat armor utama menjadi merah crimson satin alami yang selaras dengan warna gunung
    float rd_=clamp(1.-imCyan_-dk_-gd_,0.,1.);
    vec3 colRed=vec3(.58,.115,.095)*(.76+.36*lum_)*micro_;
    vec3 colGold=vec3(.76,.62,.38)*(.78+.34*lum_)*micro_;
    vec3 colGun=vec3(.19,.21,.24)*(.70+.85*lum_)*micro_;
    vec3 colCyan=vec3(.24,.68,.88);
    vec3 base_=colRed*rd_+colGold*gd_+colGun*dk_+colCyan*imCyan_;
    // selaraskan rona armor secara halus dengan cahaya matahari/langit sekitar & efek basah hujan
    vec3 envTint_=mix(vec3(.88,.93,1.0),clamp(uSunCol,vec3(.55),vec3(1.25)),.45);
    base_*=mix(vec3(1.),envTint_,.14);
    base_*=1.-.22*uWet;
    diffuseColor.rgb=base_;
   }`,
   roughnessmap_fragment:`#include <roughnessmap_fragment>
   {
    float r_=mix(clamp(roughnessFactor*.78+.14,.28,.62),.26,imCyan_);
    r_=clamp(r_+(imGr_-.5)*.10,.20,.72);
    roughnessFactor=mix(r_,.22,uWet*.75);
   }`,
   emissivemap_fragment:`#include <emissivemap_fragment>
   totalEmissiveRadiance+=vec3(.14,.62,.98)*imCyan_*uIronGlow*(.58+.35*uNight);
   totalEmissiveRadiance+=mix(vec3(.20,.88,1.45),vec3(1.35,.95,.35),.35)*vPartFlash*.48;`
  }
 });
 // sisipkan transformasi terbang per-bagian tepat setelah skinning_vertex agar mengikuti pose tubuh aktif
 const prevCompile=m.onBeforeCompile;
 m.onBeforeCompile=(s,r)=>{
  prevCompile(s,r);
  s.vertexShader=s.vertexShader.replace('#include <skinning_vertex>','#include <skinning_vertex>\n'+ASSEMBLY_VERT);
 };
 return m;
}

const _qH=new T.Quaternion(),_qP=new T.Quaternion(),_qDes=new T.Quaternion(),_qInv=new T.Quaternion();
const _mRootInv=new T.Matrix4(),_qRootInv=new T.Quaternion(),_vPos=new T.Vector3();

// pasang model armor GLB ke Hiker & siapkan pemetaan tulang retargeting
export function buildIronMan(hiker,REST){
 const wrap=new T.Group();
 wrap.visible=false;
 hiker.root.add(wrap);

 const partOff=Array.from({length:PART_COUNT},()=>new T.Vector4(0,0,0,0));
 const partPiv=Array.from({length:PART_COUNT},()=>new T.Vector4(0,1,0,0));
 const partFlash=new Float32Array(PART_COUNT);
 const uIron={
  uIronGlow:{value:1.2},
  uPartOff:{value:partOff},
  uPartPiv:{value:partPiv},
  uPartFlash:{value:partFlash}
 };
 const mGlow=new T.MeshStandardMaterial({color:0xe8fdff,emissive:0x58ebff,emissiveIntensity:3.8,roughness:.06,metalness:.1});
 const mEye=new T.MeshStandardMaterial({color:0xf4feff,emissive:0x8cf4ff,emissiveIntensity:4.6,roughness:.04,metalness:.05});

 // cincin energi nanotech saat transformasi
 const ringM=new T.MeshBasicMaterial({color:0x4ceeff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 const ring=new T.Mesh(new T.TorusGeometry(.42,.022,10,32).rotateX(Math.PI/2),ringM);
 ring.visible=false;hiker.root.add(ring);
 const ring2M=new T.MeshBasicMaterial({color:0xf2d282,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
 const ring2=new T.Mesh(new T.TorusGeometry(.36,.013,8,28).rotateX(Math.PI/2),ring2M);
 ring2.visible=false;hiker.root.add(ring2);

 const im={
  wrap,ready:false,model:null,bones:null,map:[],
  uIron,partOff,partPiv,partFlash,partPivots:null,
  mGlow,mEye,arc:null,arcG:null,
  ring,ring2,ringM,ring2M,
  hideMask:0,
  restPelvis:REST.pelvis.slice(),
  // hitung posisi terbang, rotasi, skala, & kilatan kunci untuk setiap bagian armor (0..10)
  setAssembly(p,ironOn){
   const done=p>=0.998;
   for(let i=0;i<PART_COUNT;i++){
    const pt=PARTS[i];
    const u=Math.max(0,Math.min(1,(p-pt.t0)/(pt.t1-pt.t0)));
    const pv=this.partPivots?.[i];
    if(pv){partPiv[i].x=pv.x;partPiv[i].y=pv.y;partPiv[i].z=pv.z}
    if(u<=0.001){
     partPiv[i].w=0;
     partOff[i].set(0,0,0,0);
     partFlash[i]=0;
    }else if(u>=0.999){
     partPiv[i].w=1;
     partOff[i].set(0,0,0,0);
     // kilatan energi biru-emas halus sesaat setelah part mengunci di tubuh (mati penuh saat 100%)
     const since=p-pt.t1;
     partFlash[i]=(!done&&ironOn&&since>=0&&since<0.12)?Math.pow(1-since/0.12,2):0;
    }else{
     const inv=1-u,kPos=inv*inv;
     const arcY=Math.sin(u*Math.PI)*0.18;
     partOff[i].set(pt.off[0]*kPos,pt.off[1]*kPos+arcY,pt.off[2]*kPos,pt.rot*inv*inv);
     partPiv[i].w=0.68+0.32*Math.min(1,u/0.25);
     partFlash[i]=Math.pow(u,4)*0.65;
    }
   }
   // Arc Reactor ikut muncul & menyala saat pelat dada (part 5) mengunci
   if(this.arcG){
    const pt5=PARTS[5];
    const u5=Math.max(0,Math.min(1,(p-pt5.t0)/(pt5.t1-pt5.t0)));
    this.arcG.visible=u5>0.55;
    if(this.arcG.visible){
     const s=Math.min(1,(u5-0.55)/0.45);
     this.arcG.scale.setScalar(0.25+0.75*s);
    }
   }
  },
  syncPose(hk){
   if(!this.ready||!this.wrap.visible)return;
   const p=hk.b.pelvis.position,rp=this.restPelvis;
   this.wrap.position.set(p.x-rp[0],p.y-rp[1],p.z-rp[2]);
   hk.root.updateMatrixWorld(true);
   _mRootInv.copy(hk.root.matrixWorld).invert();
   _qRootInv.setFromRotationMatrix(_mRootInv);
   const hWorld={};
   for(const{hb}of this.map){
    if(hWorld[hb])continue;
    const q=new T.Quaternion();
    hk.b[hb].getWorldQuaternion(q).premultiply(_qRootInv);
    hWorld[hb]=q;
   }
   this.wrap.updateMatrixWorld(true);
   for(const item of this.map){
    const qH=hWorld[item.hb];
    if(!qH)continue;
    _qDes.copy(qH);
    if(item.corr)_qDes.multiply(item.corr);
    _qDes.multiply(item.qW0);
    if(item.b.parent){
     item.b.parent.getWorldQuaternion(_qP).premultiply(_qRootInv);
     item.b.quaternion.copy(_qP).invert().multiply(_qDes);
    }else{
     item.b.quaternion.copy(_qDes);
    }
    item.b.updateMatrixWorld(true);
   }
   // selaraskan posisi 4 pendorong repulsor tepat di telapak tangan & sol sepatu armor GLB
   if(hk.jets&&this.jetBones){
    for(let i=0;i<4;i++){
     const jt=hk.jets[i],jb=this.jetBones[i];
     if(!jt||!jb)continue;
     jb.getWorldPosition(_vPos);
     jt.g.parent.worldToLocal(_vPos);
     jt.g.position.copy(_vPos);
     if(i<2)jt.g.position.y-=.072;
     else{jt.g.position.y-=.112;jt.g.position.z+=.028}
    }
   }
  }
 };

 // muat aset GLB secara asinkron (dibagikan antar semua pemain/Hiker)
 preloadIron().then(gltf=>{
  const mdl=cloneSkinned(gltf.scene);
  mdl.scale.setScalar(.95);
  wrap.add(mdl);

  // upgrade material ke PBR clearcoat merah-emas-cyan & ambil pusat pivot tiap part
  mdl.traverse(o=>{
   if(o.isMesh){
    o.castShadow=true;
    o.receiveShadow=true;
    o.frustumCulled=false;
    if(o.geometry?.userData?.partPivots)im.partPivots=o.geometry.userData.partPivots;
    if(Array.isArray(o.material))o.material=o.material.map(mt=>upgradeArmorMaterial(mt,uIron));
    else o.material=upgradeArmorMaterial(o.material,uIron);
   }
  });

  // simpan orientasi rest-pose semua tulang GLB dalam ruang lokal wrap
  wrap.updateMatrixWorld(true);
  const wInv=new T.Quaternion();
  wrap.getWorldQuaternion(wInv).invert();
  const byName={};
  mdl.traverse(o=>{if(o.isBone)byName[o.name]=o});
  const mapped=[];
  for(const[gb,hb]of BONE_MAP){
   const b=byName[gb];
   if(!b||!hiker.b[hb])continue;
   const qW0=new T.Quaternion();
   b.getWorldQuaternion(qW0).premultiply(wInv);
   // koreksi sudut lengan A-pose GLB yang lebih lebar agar menyatu dengan pose hover/terbang Hiker
   let corr=null;
   if(gb==='LeftArm')corr=new T.Quaternion().setFromEuler(new T.Euler(0,0,-.46));
   else if(gb==='RightArm')corr=new T.Quaternion().setFromEuler(new T.Euler(0,0,.46));
   mapped.push({b,hb,qW0,corr});
  }
  im.jetBones=[byName.LeftHand,byName.RightHand,byName.LeftFoot,byName.RightFoot];

  // pasang Arc Reactor bercahaya tepat di tengah dada (tulang Spine)
  if(byName.Spine){
   const arcG=new T.Group();
   arcG.position.set(0,-1.8,14.8);
   const bezel=new T.Mesh(new T.CylinderGeometry(3.5,3.9,1.5,6).rotateX(Math.PI/2),new T.MeshStandardMaterial({color:0x2b313c,metalness:.85,roughness:.25}));
   const ringC=new T.Mesh(new T.TorusGeometry(2.9,.45,8,6),new T.MeshStandardMaterial({color:0xd0dae4,metalness:.95,roughness:.15}));
   ringC.position.z=.8;
   const core=new T.Mesh(new T.CylinderGeometry(2.4,2.4,.9,18).rotateX(Math.PI/2),mGlow);
   core.position.z=.9;
   arcG.add(bezel,ringC,core);
   byName.Spine.add(arcG);
   im.arc=core;
   im.arcG=arcG;
  }

  im.model=mdl;
  im.bones=byName;
  im.map=mapped;
  im.ready=true;
  if((hiker.iron||0)>.002){
   wrap.visible=true;
   im.setAssembly(hiker.iron,hiker.ironOn);
   im.syncPose(hiker);
  }
 }).catch(()=>{});

 return im;
}
