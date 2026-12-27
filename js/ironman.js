// Armor 3D mode terbang berbasis aset GLB CC0 (Grab3D Sci-Fi Soldier Rigged) dengan shader metalik candy-crimson/gold & retarget tulang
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

let ASSET_PROMISE=null;
export function preloadIron(){
 if(!ASSET_PROMISE){
  const loader=new GLTFLoader();
  ASSET_PROMISE=new Promise((resolve,reject)=>{
   loader.load(MODEL_URL,gltf=>resolve(gltf),undefined,err=>{
    console.warn('Gagal memuat armor GLB:',err);
    reject(err);
   });
  });
 }
 return ASSET_PROMISE;
}

// buat material PBR metalik clearcoat (merah candy-crimson + trim emas champagne + gunmetal + aksen cyan bercahaya + efek sapuan nanotech)
function upgradeArmorMaterial(srcMat,uIron){
 const m=new T.MeshPhysicalMaterial({
  map:srcMat?.map||null,
  normalMap:srcMat?.normalMap||null,
  normalScale:new T.Vector2(1.15,1.15),
  roughnessMap:srcMat?.roughnessMap||null,
  metalnessMap:srcMat?.metalnessMap||null,
  metalness:.68,
  roughness:.24,
  clearcoat:1.0,
  clearcoatRoughness:.09,
  reflectivity:1.0,
  envMapIntensity:1.8
 });
 return patch(m,{
  key:'imGlb45',
  dry:true,
  rim:.95,
  uniforms:uIron,
  vpars:'varying float vImY;',
  vert:'vImY=transformed.y;',
  fpars:'uniform float uIronCut,uIronGlow;varying float vImY;float imCyan_=0.,imSeam_=0.;',
  frag:{
   color_fragment:`#include <color_fragment>
   {
    // sapuan nanotech saat armor merakit/melepas dari kaki ke kepala
    if(uIronCut<1.95&&vImY>uIronCut)discard;
    imSeam_=uIronCut<1.95?smoothstep(.11,0.,abs(vImY-uIronCut)):0.;
    vec3 c_=diffuseColor.rgb;
    float mx_=max(c_.r,max(c_.g,c_.b)),mn_=min(c_.r,min(c_.g,c_.b));
    float lum_=dot(c_,vec3(.299,.587,.114));
    // deteksi bagian visor & garis energi biru-cyan pada tekstur asli
    imCyan_=smoothstep(.05,.20,min(c_.g,c_.b)-c_.r)*smoothstep(.15,.45,mx_);
    // deteksi rangka mekanis gelap (sendi, pinggang, ketiak)
    float dk_=smoothstep(.34,.14,lum_)*(1.-imCyan_);
    // trim abu-abu terang menjadi aksen emas titanium champagne
    float gd_=smoothstep(.26,.46,lum_)*(1.-smoothstep(.54,.72,lum_))*(1.-imCyan_)*(1.-dk_);
    // pelat armor putih utama menjadi merah candy-crimson metalik khas Iron Man
    float rd_=clamp(1.-imCyan_-dk_-gd_,0.,1.);
    vec3 colRed=vec3(.82,.045,.065)*(.72+.45*lum_);
    vec3 colGold=vec3(.95,.78,.42)*(.78+.38*lum_);
    vec3 colGun=vec3(.13,.15,.19)*(.65+1.1*lum_);
    vec3 colCyan=vec3(.32,.92,1.0);
    diffuseColor.rgb=colRed*rd_+colGold*gd_+colGun*dk_+colCyan*imCyan_;
   }`,
   roughnessmap_fragment:`#include <roughnessmap_fragment>
   roughnessFactor=mix(roughnessFactor*.65,.20,1.-imCyan_);`,
   emissivemap_fragment:`#include <emissivemap_fragment>
   totalEmissiveRadiance+=vec3(.28,.88,1.35)*imCyan_*uIronGlow*1.9;
   totalEmissiveRadiance+=mix(vec3(.22,.92,1.5),vec3(1.4,.95,.35),.35)*imSeam_*4.5;`
  }
 });
}

const _qH=new T.Quaternion(),_qP=new T.Quaternion(),_qDes=new T.Quaternion(),_qInv=new T.Quaternion();
const _mRootInv=new T.Matrix4(),_qRootInv=new T.Quaternion(),_vPos=new T.Vector3();

// pasang model armor GLB ke Hiker & siapkan pemetaan tulang retargeting
export function buildIronMan(hiker,REST){
 const wrap=new T.Group();
 wrap.visible=false;
 hiker.root.add(wrap);

 const uIron={uIronCut:{value:2.2},uIronGlow:{value:1.2}};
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
  uIron,mGlow,mEye,arc:null,
  ring,ring2,ringM,ring2M,
  hidBody:false,hidGear:false,
  restPelvis:REST.pelvis.slice(),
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
     if(i<2)jt.g.position.y-=.035;
     else jt.g.position.y-=.055;
    }
   }
  }
 };

 // muat aset GLB secara asinkron (dibagikan antar semua pemain/Hiker)
 preloadIron().then(gltf=>{
  const mdl=cloneSkinned(gltf.scene);
  mdl.scale.setScalar(.95);
  wrap.add(mdl);

  // upgrade material ke PBR clearcoat merah-emas-cyan
  mdl.traverse(o=>{
   if(o.isMesh){
    o.castShadow=true;
    o.receiveShadow=true;
    o.frustumCulled=false;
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
  }

  im.model=mdl;
  im.bones=byName;
  im.map=mapped;
  im.ready=true;
  if((hiker.iron||0)>.002){
   wrap.visible=true;
   im.syncPose(hiker);
  }
 }).catch(()=>{});

 return im;
}
