import {Map3D} from './map.js';
import {AK,Aksi,Barang,Lempar,teguk,setPlatGunung} from './makan.js';
import * as T from 'three';
import {SunLight} from '../lib/addons/lights/SunLight.js';
import {MOUNTAINS} from './mountains.js';
import {buildWorld} from './world.js';
import {Gfx,partikel,U,makeNoise,sunTransmittance,BAYANG} from './gfx.js';
import {loadLayers,setWorldTextures,Terrain,makeWater} from './terrain.js';
import {developerEnabled,developerTitle,isDeveloper,renderDeveloperAccount,restoreDeveloperSession} from './developer.js';
import {DevConsole} from './devconsole.js';
import {DevBuilder} from './builder.js';
import {loadVeg,Veg} from './veg.js';
import {bakeHiker,Hiker,JACKETS,outfit} from './hiker.js';
import {BAJU} from './baju.js';
import {Room} from './room.js';
import {SUPA,MAX as MAKS,peekRoom} from './netsupa.js';
import {buildProps,buatApiUnggun} from './props.js';
import {F} from './crowd.js';
import {Warga} from './warga.js';
import {lantai,LJ} from './jembatan.js';
import {Sound} from './audio.js';
import {maju,sampaiPagi} from './waktu.js';
import {tendaLuar,isiTenda,alasTenda,ratakanTanahTenda,cahayaDalam,tinggi,TD} from './tenda.js';
import {Nature} from './nature.js';
import {muatSatwa,Satwa} from './satwa.js';
import {MATS} from './build.js';
import {view,clamp,lerp,smooth,damp,noise,tick} from './util.js';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],qs=new URLSearchParams(location.search);
const store={get(k,d){try{return JSON.parse(localStorage.getItem('jp.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('jp.'+k,JSON.stringify(v))}catch{}}};
const QL={ // px = batas piksel render; fx = kuat AO, cahaya tepi, kaustik, peta kekasaran; refl = resolusi refleksi planar
 low:{level:'low',dpr:.85,px:5.2e5,msaa:0,sky:1536,vol:12,shadow:1024,shDist:55,treeDist:38,grass:.35,plants:.6,tex:512,grid:16,fx:[.7,.6,.6,.6],refl:.2},
 medium:{level:'medium',dpr:1,px:9e5,msaa:2,sky:2048,vol:18,shadow:1536,shDist:75,treeDist:46,grass:.62,plants:.8,tex:1024,grid:24,fx:[.85,.8,.8,.8],refl:.28},
 high:{level:'high',dpr:1,px:1.15e6,msaa:2,sky:2560,vol:24,shadow:2048,shDist:95,treeDist:54,grass:.9,plants:1,tex:1024,grid:32,fx:[1,1,1,1],refl:.4},
 ultra:{level:'ultra',dpr:2,px:3.4e6,msaa:4,sky:4096,vol:44,shadow:4096,shDist:140,treeDist:90,grass:1.4,plants:1.15,tex:1024,grid:32,fx:[1.15,1.2,1.2,1.1],refl:.6}};
const coarse=matchMedia('(pointer:coarse)').matches,isIOS=/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),mobile=coarse||isIOS;
// Di HP, default memakai visual setara PC (Tinggi) dengan resolusi tajam namun tetap hemat VRAM & ringan (tanpa MSAA berat, TAA+FXAA aktif)
const opt=store.get('opt',{q:'high',vol:1,sens:1});if(qs.get('q'))opt.q=qs.get('q');if(!QL[opt.q])opt.q='high';
function resolveQuality(lv){
 const base=QL[lv]||QL.high;
 if(!mobile)return base;
 if(lv=='low')return{...base,mobile:true,ios:isIOS,dpr:isIOS?1.15:1.25,px:isIOS?6.2e5:7.5e5,msaa:0,sky:1280,vol:12,shadow:1024,shDist:65,treeDist:42,grass:.5,plants:.72,tex:512,grid:20,fx:[.9,.85,.85,.85],refl:.24,sunBake:512};
 if(lv=='medium')return{...base,mobile:true,ios:isIOS,dpr:isIOS?1.35:1.5,px:isIOS?8.0e5:1.05e6,msaa:0,sky:1536,vol:15,shadow:isIOS?1024:1280,shDist:75,treeDist:46,grass:.68,plants:.85,tex:512,grid:24,fx:[.95,.95,.95,.95],refl:.28,sunBake:512};
 if(lv=='high')return{...base,mobile:true,ios:isIOS,dpr:isIOS?1.5:1.65,px:isIOS?9.5e5:1.25e6,msaa:0,sky:isIOS?1536:2048,vol:isIOS?16:20,shadow:isIOS?1024:1536,shDist:85,treeDist:50,grass:isIOS?.75:.85,plants:.9,tex:512,grid:24,fx:[1,1,1,1],refl:.32,sunBake:512};
 return{...base,mobile:true,ios:isIOS,dpr:isIOS?1.75:2,px:isIOS?1.25e6:1.7e6,msaa:0,sky:2048,vol:24,shadow:isIOS?1536:2048,shDist:100,treeDist:56,grass:.95,plants:1,tex:isIOS?512:1024,grid:28,fx:[1.1,1.1,1.1,1.05],refl:.4,sunBake:512};
}
const Qx=resolveQuality(opt.q);
document.body.classList.toggle('lite',Qx.level=='low');
const ldUI={el:$('#load'),f:$('.ld .f'),fg:$('.ld .fg'),bar:$('.ld-bar i'),pct:$('#lp'),lt:$('#lt'),lm:$('#lm'),hk:$('#ld-hiker'),t:0,v:0,px:0,py:0,cx:0,cy:0,len:0,raf:0,moved:0,
 draw(){const p=clamp(this.v,0,1);this.el.style.setProperty('--p',p.toFixed(4));this.el.style.setProperty('--px',this.cx.toFixed(4));this.el.style.setProperty('--py',this.cy.toFixed(4));
  const off=String(1-p);if(this.f)this.f.style.strokeDashoffset=off;if(this.fg)this.fg.style.strokeDashoffset=off;if(this.bar)this.bar.style.transform=`scaleX(${p})`;
  if(this.pct)this.pct.textContent=String(Math.round(p*100));this.el.classList.toggle('arrived',p>=.995);
  if(this.f&&this.hk){const L=this.len||(this.len=this.f.getTotalLength?.()||600),d=p*L,pt=this.f.getPointAtLength(d),pt2=this.f.getPointAtLength(Math.min(L,d+3));
   const ang=clamp(Math.atan2(pt2.y-pt.y,pt2.x-pt.x)*180/Math.PI,-18,14);this.hk.setAttribute('transform',`translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) rotate(${ang.toFixed(1)})`)}},
 step(now){this.raf=0;if(this.el.classList.contains('off'))return;
  this.v+=(this.t-this.v)*.18;if(Math.abs(this.t-this.v)<.002)this.v=this.t;
  const tx=this.moved?this.px:Math.sin(now*.0006)*.38,ty=this.moved?this.py:Math.cos(now*.00045)*.22;
  this.cx+=(tx-this.cx)*.08;this.cy+=(ty-this.cy)*.08;this.draw();
  this.raf=requestAnimationFrame(n=>this.step(n))},
 start(){if(!this.raf&&!this.el.classList.contains('off'))this.raf=requestAnimationFrame(n=>this.step(n))},
 hide(){this.t=this.v=1;this.draw();this.el.classList.add('off');if(this.raf){cancelAnimationFrame(this.raf);this.raf=0}}};
addEventListener('pointermove',e=>{if(ldUI.el.classList.contains('off'))return;ldUI.moved=1;ldUI.px=clamp((e.clientX/Math.max(1,innerWidth))*2-1,-1,1);ldUI.py=clamp((e.clientY/Math.max(1,innerHeight))*2-1,-1,1)},{passive:true});
const setLoad=(f,t)=>{f=clamp(f,0,1);if(f<ldUI.t-.25)ldUI.v=f;ldUI.t=f;if(t&&ldUI.lt)ldUI.lt.textContent=t;ldUI.draw();ldUI.start()};
ldUI.draw();ldUI.start();
let gfx,sun,layers,A,W,ter,veg,props,nat,satwa,water,me,snd=new Sound(),mt=MOUNTAINS.find(m=>m.id==(qs.get('m')||store.get('save')?.m||store.get('last','prau')))||MOUNTAINS[0];
const S={mode:'menu',time:6.05,t:0};let cid=store.get('cid');if(!cid)store.set('cid',cid=Array.from(crypto.getRandomValues(new Uint32Array(3)),v=>v.toString(36)).join(''));const cam={yaw:0,pitch:.12,dist:4.2,d:4.2,fov:58,pos:new T.Vector3()};
const _v=new T.Vector3(),_n=[0,1,0],keys=new Set();
const room=new Room({S,cam,keys,opt,store,snd,coarse,cid,gfx:()=>gfx,me:()=>me,W:()=>W,night:()=>U.uNight.value,ground:(x,z)=>ground(x,z),toast:(...a)=>toast(...a),open:k=>open(k),susul:p=>susul(p),devRadar:()=>devConsole.active&&devConsole.radar,coop:(from,name,kind)=>terimaCoop(from,name,kind),build:(from,d)=>devBuilder.applyData(d,false),onPeerJoin:()=>{if(isDeveloper()&&(devBuilder.items.length||Object.keys(devBuilder.edits).length))devBuilder.broadcastNow()},zz:(n,of)=>{if(S.mode!='play')return;if(S.tidur)toast('Menunggu yang lain tidur',`${n} dari ${of} pendaki sudah tidur`,4);else if(n)toast(`${n} dari ${of} pendaki sudah tidur`,'Tidur di tenda bersama-sama untuk melompat ke pagi',4)},pagi:h=>{if(S.mode!='play')return;S.time=room.time();if(S.dt&&S.tidur)malamLewat(h,true)},who:()=>({name:store.get('name',''),sex:conf.sex,col:(conf.col??0)+10*(conf.baju??0)})});
const fmt=n=>Math.round(n).toLocaleString('id-ID'),hhmm=t=>{t=((t%24)+24)%24;const m=Math.floor(t*60);return String(m/60|0).padStart(2,'0')+'.'+String(m%60).padStart(2,'0')};
function devNearestPos(x,z){if(!W?.pos?.length)return'-';let best=W.pos[0],bd=1e9;for(const q of W.pos){const d=Math.hypot(q.x-x,q.z-z);if(d<bd){bd=d;best=q}}return best.name}
function setDevFly(on,silent=false){const was=Boolean(S.devFly),want=Boolean(on)&&isDeveloper()&&S.mode=='play';if(want&&S.rest)stand();if(want&&S.carry&&S.carry.mode=='rider')lepasGendong(true,true);if(want&&(S.dt||S.cine)){S.busy=false;luar()}S.devFly=want;if(me)me.setIron(want);if(!want&&me&&W){vy=0;air=me.pos.y>ground(me.pos.x,me.pos.z)+.25;S.inv=S.t+3;const nr=W.near(me.pos.x,me.pos.z,S.hint);S.hint=nr.i;aturSisiObby(S.hint)}else if(want){vy=0;air=true;S.onObby=-1;S.obbyPl=null;S.slide=S.slip=S.stum=0}if(want&&!was){snd.start();if(!silent)snd.repulsorOn()}else if(!want&&was){snd.fly(false);if(!silent)snd.repulsorOff()}if(!silent&&S.mode=='play')toast(want?(S.carry?.mode=='carrier'?`Terbang sambil menggendong ${S.carry.name}`:'Mode terbang Iron Man aktif'):'Mode terbang mati',want?'Spasi naik · C turun · Shift cepat':'',2.4);devConsole.updateBadges()}
function devTeleport(x,y,z,label,yaw){if(!isDeveloper()||S.mode!='play'||!W||!me)return;if(S.carry&&S.carry.mode=='rider')lepasGendong(true,true);batal();if(S.dt||S.cine){S.busy=false;luar()}if(S.rest)stand();const tx=clamp(x,-1450,1450),tz=clamp(z,-1450,1450),gy=ground(tx,tz),ty=y==null?gy+.08:Math.max(gy+.05,y);me.pos.set(tx,ty,tz);if(yaw!=null)me.yaw=cam.yaw=yaw;const nr=W.near(tx,tz);S.hint=nr.i;aturSisiObby(S.hint);S.safe={i:clamp(S.hint,2,W.trail.length-3),d:1};S.onObby=-1;S.obbyPl=null;for(const sg of props.obbySegs||[])sg.pijakan=null;vy=0;air=S.devFly||ty>gy+.25;me.spd=0;S.down=null;S.slide=S.slip=S.stum=0;S.inv=S.t+3;S.g.skip=true;cam.init=true;veg.last.x=1e9;save();toast('Teleport: '+label,`${fmt(W.mdpl(me.pos.y))} mdpl`,2.6,'place')}
const devBuilder=new DevBuilder({
 inPlay:()=>S.mode=='play',
 isFly:()=>Boolean(S.devFly),
 mountainId:()=>mt?.id||'prau',
 player:()=>me,
 camera:()=>gfx?.cam,
 ground:(x,z)=>ground(x,z),
 obbyList:()=>props?.obby||[],
 toast:(...a)=>toast(...a),
 broadcast:d=>{if(room.in&&room.on)room.net.json({t:'build',d})},
 onToggle:on=>{if(on&&document.pointerLockElement)document.exitPointerLock();devConsole.updateBadges()}
});
const devConsole=new DevConsole({
 inPlay:()=>S.mode=='play',
 inRoom:()=>Boolean(room.in&&room.on),
 mountainName:()=>mt?.name||'-',
 isFly:()=>Boolean(S.devFly),
 setFly:(on,silent)=>setDevFly(on,silent),
 flySpeed:()=>S.devFlySpd||16,
 setFlySpeed:v=>(S.devFlySpd=clamp(Math.round(v),4,80)),
 onOpen:()=>{keys.clear();if(document.pointerLockElement)document.exitPointerLock()},
 positions:()=>W.pos.map(q=>({idx:q.idx,i:q.i,name:q.name,type:q.type,x:q.x,z:q.z,mdpl:W.mdpl(q.y),dist:Math.hypot(q.x-me.pos.x,q.z-me.pos.z),cmd:q.type=='base'?'basecamp':q.type=='top'?'puncak':(q.name.match(/^Pos \d+/i)?.[0]||q.name)})),
 checkpoints:()=>(props?.obbyCps||[]).map(cp=>{const sg=props.obbySegs?.[cp.seg];return{num:cp.num,seg:cp.seg,isEnd:Boolean(cp.isEnd),active:Boolean(cp.active),label:sg?.label||'Obby',toName:sg?.toName||'',x:cp.x,y:cp.y,z:cp.z,yaw:cp.yaw,mdpl:W.mdpl(cp.y),dist:Math.hypot(cp.x-me.pos.x,cp.z-me.pos.z)}}).sort((a,b)=>a.num-b.num),
 players:()=>!room.in||!room.crowd?[]:[...room.crowd.P.values()].map(p=>({id:p.id,name:p.name,on:Boolean(p.on),init:Boolean(p.init),x:p.h.pos.x,y:p.h.pos.y,z:p.h.pos.z,mdpl:W.mdpl(p.h.pos.y),dist:Math.hypot(p.h.pos.x-me.pos.x,p.h.pos.z-me.pos.z),nearest:devNearestPos(p.h.pos.x,p.h.pos.z)})).sort((a,b)=>a.dist-b.dist),
 where:()=>({name:store.get('name','')||'Kamu',x:me.pos.x,y:me.pos.y,z:me.pos.z,mdpl:W.mdpl(me.pos.y),nearest:devNearestPos(me.pos.x,me.pos.z)}),
 tpPos:q=>{const ti=q.type=='base'?2:clamp(q.i??W.near(q.x,q.z).i,2,W.trail.length-3),nx=W.trail[Math.min(ti+4,W.trail.length-1)],tx=q.type=='base'?W.trail[2].x:q.x,tz=q.type=='base'?W.trail[2].z:q.z;devTeleport(tx,null,tz,q.name,Math.atan2(nx.x-tx,nx.z-tz))},
 tpCp:cp=>{devTeleport(cp.x,cp.y+.08,cp.z,`Checkpoint ${cp.num}`,cp.yaw);const segs=props?.obbySegs||[];const sg=segs[cp.seg];if(sg){for(const s of segs){s.diAkhir=s.id<sg.id?true:s.id>sg.id?false:Boolean(cp.isEnd);s.pijakan=null}sg.pijakan=cp.isEnd?sg.steps+1:0;S.safe={i:clamp(cp.isEnd?sg.ti1+2:sg.ti0-2,2,W.trail.length-3),d:cp.isEnd?1:-1}}},
 tpPlayer:p=>{const x=p.x-1.2,z=p.z-1.2;devTeleport(x,S.devFly?p.y:null,z,p.name,Math.atan2(p.x-x,p.z-z))},
 tpCoord:(x,y,z,label)=>devTeleport(x,y,z,label||'Koordinat'),
 carryPlayer:p=>mulaiGendong(p,true),
 dropCarry:()=>lepasGendong(true,false),
 isCarrying:()=>Boolean(S.carry?.mode=='carrier'),
 carryName:()=>S.carry?.name||'',
 tiePlayer:p=>mulaiIkat(p),
 untiePlayer:()=>lepasIkat(true,false),
 isTying:()=>Boolean(S.tether?.mode=='puller'),
 tieName:()=>S.tether?.name||'',
 toggleBuilder:on=>on==null?devBuilder.toggle():devBuilder.setOpen(on),
 isBuilderOpen:()=>Boolean(devBuilder.open),
 builderAdd:type=>devBuilder.addObject(type)
});

// ---------- memuat ----------
async function boot(){
 const rq=(qs.get('room')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);
 if(rq)try{const mid=SUPA?await peekRoom(rq):(await fetch('/api/room/'+rq).then(q=>q.ok?q.json():null))?.m;if(mid)mt=MOUNTAINS.find(m=>m.id==mid)||mt}catch{}
 try{gfx=new Gfx($('#c'),Qx);U.uFx.value.set(...Qx.fx);gfx.fx=opt.fx||(mobile||Qx.level=='low'?'off':'cine');$('#c').addEventListener('webglcontextlost',e=>{e.preventDefault();$('#load').classList.remove('off');$('#lt').textContent='Memori grafis perangkat penuh. Ketuk Muat ulang untuk mencoba lagi. ';const b=document.createElement('button');b.textContent='Muat ulang';b.className='gh';b.style.cssText='display:block;margin-top:12px';b.onclick=()=>location.reload();$('#lt').append(b)})}catch(e){console.error(e);$('#lt').textContent='Browser ini belum mendukung WebGL 2. Perbarui browser atau aktifkan akselerasi perangkat keras.';return}
 document.fonts.load('800 20px Archivo');
 sun=new SunLight(0xffffff,1);sun.castShadow=true;sun.shadow.mapSize.set(Qx.shadow,Qx.shadow);sun.shadow.camera.far=Qx.shDist;sun.shadow.bias=-.0004;sun.shadow.normalBias=.035;sun.shadow.radius=Math.round(Qx.shadow*.010);gfx.scene.add(sun);
 S.spot=new T.SpotLight(0xffe3b8,0,48,.78,1,1.5);S.spot.castShadow=false;gfx.scene.add(S.spot,S.spot.target);S.tl=new T.PointLight(0xffb060,0,14,1.8);gfx.scene.add(S.tl);
 setLoad(.03,'Meniup awan');await makeNoise();
 setLoad(.10,'Membuka tekstur tanah dan batu');layers=await loadLayers(gfx.r,p=>setLoad(.10+p*.15),Qx.tex);
 setLoad(.25,'Menumbuhkan hutan');{const b=muatSatwa();A=await loadVeg(gfx,p=>setLoad(.25+p*.22));A.satwa=await b}
 setLoad(.47,'Mengemas perlengkapan pendaki');await bakeHiker(p=>setLoad(.47+p*.1));
 await loadWorld(mt,.57);S.time=+(qs.get('t')||6.2);menuScene();buildUI();restoreDeveloperSession().then(()=>{room.syncDeveloperTitle();devConsole.syncAuth();devBuilder.syncAuth()});await warm();setLoad(1,'Siap mendaki');await new Promise(r=>setTimeout(r,220));ldUI.hide();$('#menu').hidden=false;requestAnimationFrame(loop);if(rq){room.g.code=rq;open('room')}}
async function loadWorld(m,base=0){const k=1-base;mt=m;setPlatGunung(m);if(ldUI.lm)ldUI.lm.textContent=`Gunung ${m.name} · ${fmt(m.summit)} mdpl`;setLoad(base,`Membentuk Gunung ${m.name}`);await tick();
 for(const o of BAYANG)if(!o.tetap)BAYANG.delete(o);if(props){gfx.scene.remove(ter.mesh,veg.group,props.group,nat.group);nat.dispose();if(water)gfx.scene.remove(water);veg.dispose();ter.geo.dispose();ter.mesh.material.dispose();water=null}
 W=await buildWorld(m,p=>setLoad(base+p*k*.8));props=buildProps(W,A,null,gfx);gfx.scene.add(props.group);if(warga){gfx.scene.remove(warga.group);BAYANG.delete(warga.byg);warga.tex.dispose();warga=null}if(wPuncak){gfx.scene.remove(wPuncak.group);BAYANG.delete(wPuncak.byg);wPuncak.tex.dispose();wPuncak=null}if(wKemah){gfx.scene.remove(wKemah.group);BAYANG.delete(wKemah.byg);wKemah.tex.dispose();wKemah=null}if(props.kemah?.org.length)wKemah=await Warga.buat(gfx.scene,props.kemah,Qx.level=='low',{kata:(t,n)=>toast(n||t,n?t:'',2.8)});if(props.puncak)wPuncak=await Warga.buat(gfx.scene,props.puncak,Qx.level=='low',{kata:(t,n)=>toast(n||t,n?t:'',2.8)});if(props.ramai)warga=await Warga.buat(gfx.scene,props.ramai,Qx.level=='low',{kata:(t,n)=>toast(n||t,n?t:'',2.8)});await tick();setWorldTextures(W);ter=new Terrain(W,layers,Qx.grid);gfx.scene.add(ter.mesh);nat=new Nature(W,A,Qx.level);nat.onKnock=(p,v)=>{const d=me?Math.hypot(p.x-me.pos.x,p.z-me.pos.z):99;if(d<40)snd.rock(v*(1-d/40))};gfx.scene.add(nat.group);gfx.fxs.children.forEach(o=>{o.geometry.dispose();o.material.dispose()});gfx.fxs.clear();for(const o of[props.rain,...props.mata.map(q=>q.dr),...nat.group.children.filter(o=>o.material?.isShaderMaterial)])partikel(gfx,o);repFx=buatRepulsorFX();partikel(gfx,repFx.o);setLoad(base+k*.84,'Menanam rumput dan edelweis');await tick();
 veg=new Veg(gfx,W,A);S.lite=S.byg2=false;S.luas=0;gfx.scene.add(veg.group);if(satwa){gfx.scene.remove(satwa.group);satwa.dispose()}satwa=new Satwa(W,A.satwa,veg,props,Qx.level);gfx.scene.add(satwa.group);if(m.lake){water=makeWater({...m.lake},Qx.level);gfx.scene.add(water)}devBuilder.attachScene(gfx.scene);tetherFx=buatTaliTether(gfx.scene);
 setLoad(base+k*.95,'Menunggu cahaya');await tick();if(me)gfx.scene.remove(me.root);me=null}
let warga=null,wPuncak=null,wKemah=null,repFx=null,tetherFx=null;
function buatTaliTether(scene){
 if(tetherFx?.grp)tetherFx.grp.removeFromParent();
 const grp=new T.Group();grp.visible=false;
 const segs=[];
 const geo=new T.CylinderGeometry(.026,.026,1,6);
 const mat=new T.MeshStandardMaterial({color:0x38f2d8,emissive:0x0ea5e9,emissiveIntensity:0.9,roughness:0.35,metalness:0.25});
 for(let i=0;i<14;i++){const m=new T.Mesh(geo,mat);grp.add(m);segs.push(m)}
 scene.add(grp);
 return{grp,segs,a:new T.Vector3(),b:new T.Vector3(),p0:new T.Vector3(),p1:new T.Vector3(),mid:new T.Vector3(),up:new T.Vector3(0,1,0),dir:new T.Vector3()};
}
function updateTaliTether(){
 if(!tetherFx||!me)return;
 const t=S.tether;
 const cp=t&&room.in?room.crowd?.P.get(t.id):null;
 if(!t||!cp||!cp.on||S.mode!='play'){tetherFx.grp.visible=false;return}
 tetherFx.grp.visible=true;
 tetherFx.a.set(me.pos.x,me.pos.y+1.05,me.pos.z);
 tetherFx.b.set(cp.h.pos.x,cp.h.pos.y+1.05,cp.h.pos.z);
 const dist=tetherFx.a.distanceTo(tetherFx.b);
 const sag=clamp((t.len-dist)*0.22,0.06,0.85);
 const N=tetherFx.segs.length;
 for(let i=0;i<N;i++){
  const u0=i/N,u1=(i+1)/N;
  tetherFx.p0.lerpVectors(tetherFx.a,tetherFx.b,u0);
  tetherFx.p0.y-=Math.sin(u0*Math.PI)*sag;
  tetherFx.p1.lerpVectors(tetherFx.a,tetherFx.b,u1);
  tetherFx.p1.y-=Math.sin(u1*Math.PI)*sag;
  const seg=tetherFx.segs[i];
  tetherFx.mid.addVectors(tetherFx.p0,tetherFx.p1).multiplyScalar(0.5);
  tetherFx.dir.subVectors(tetherFx.p1,tetherFx.p0);
  const len=tetherFx.dir.length();
  seg.position.copy(tetherFx.mid);
  seg.scale.set(1,Math.max(0.01,len),1);
  if(len>1e-4)seg.quaternion.setFromUnitVectors(tetherFx.up,tetherFx.dir.normalize());
 }
}
function buatRepulsorFX(){
 const N=180,pos=new Float32Array(N*3),age=new Float32Array(N),sz=new Float32Array(N),vel=new Float32Array(N*3),life=new Float32Array(N);
 age.fill(2);
 const g=new T.BufferGeometry();
 const aP=new T.BufferAttribute(pos,3).setUsage(T.DynamicDrawUsage),aA=new T.BufferAttribute(age,1).setUsage(T.DynamicDrawUsage),aS=new T.BufferAttribute(sz,1).setUsage(T.DynamicDrawUsage);
 g.setAttribute('position',aP);g.setAttribute('aAge',aA);g.setAttribute('aSz',aS);
 const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uPr:{value:Math.min(2,devicePixelRatio||1)}},
  vertexShader:'uniform float uPr;attribute float aAge,aSz;varying float vAge;void main(){vAge=aAge;if(aAge>=1.){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=0.;return;}vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;float s=aSz*(.75+aAge*.95);gl_PointSize=clamp(s*250.*uPr/max(-mv.z,.4),2.,64.);}',
  fragmentShader:'varying float vAge;void main(){if(vAge>=1.)discard;float d=length(gl_PointCoord-.5)*2.;if(d>1.)discard;float core=smoothstep(.52,0.,d),halo=pow(max(1.-d,0.),2.4);vec3 c0=vec3(1.85,2.55,3.5),c1=vec3(.16,.95,2.55),c2=vec3(.04,.26,1.25);vec3 col=mix(c0,c1,smoothstep(0.,.34,vAge));col=mix(col,c2,smoothstep(.32,1.,vAge));float al=(halo*.62+core*.75)*(1.-vAge)*(1.-vAge*.75);gl_FragColor=vec4(col*al,clamp(al,0.,.92));}'});
 const o=new T.Points(g,m);o.frustumCulled=false;o.visible=false;
 return{o,pos,age,sz,vel,life,aP,aA,aS,N,cur:0,acc:0,nz:[],dustT:0};
}
function updateRepulsorFX(dt){
 if(!repFx||!me)return;
 const R=repFx,ir=me.iron||0,inTr=S.mode=='play'&&!S.paused&&ir>.03&&ir<.97,on=S.mode=='play'&&!S.paused&&(me.fly||0)>.05;
 let alive=false;
 for(let i=0;i<R.N;i++){
  if(R.age[i]>=1)continue;
  R.age[i]+=dt/R.life[i];
  if(R.age[i]>=1){R.age[i]=2;continue}
  alive=true;
  const k=i*3,drag=Math.exp(-3.2*dt);
  R.vel[k]*=drag;R.vel[k+1]*=drag;R.vel[k+2]*=drag;
  R.pos[k]+=R.vel[k]*dt;R.pos[k+1]+=R.vel[k+1]*dt;R.pos[k+2]+=R.vel[k+2]*dt;
 }
 if(inTr){
  // percikan energi nanotech saat armor Iron Man sedang merakit/melepas
  R.trAcc=(R.trAcc||0)+dt*95;
  const ringY=me.pos.y+lerp(.12,1.72,ir);
  while(R.trAcc>=1){
   R.trAcc-=1;
   const i=R.cur++%R.N,k=i*3,ang=Math.random()*Math.PI*2,rad=.28+Math.random()*.22;
   R.pos[k]=me.pos.x+Math.cos(ang)*rad;
   R.pos[k+1]=ringY+(Math.random()-.5)*.18;
   R.pos[k+2]=me.pos.z+Math.sin(ang)*rad;
   R.vel[k]=Math.cos(ang)*(1.1+Math.random()*1.4);
   R.vel[k+1]=(me.ironOn?1.1:-.9)+Math.random()*.8;
   R.vel[k+2]=Math.sin(ang)*(1.1+Math.random()*1.4);
   R.life[i]=.18+Math.random()*.22;
   R.age[i]=0;
   R.sz[i]=.11+Math.random()*.09;
   alive=true;
  }
 }
 if(on){
  const nn=me.jetNozzles(R.nz),fm=me.flyMove||0,fb=me.flyBoost||0;
  const rate=72+fm*85+fb*135;
  R.acc+=dt*rate;
  while(R.acc>=1&&nn>0){
   R.acc-=1;
   const nz=R.nz[R.cur%nn],i=R.cur++%R.N,k=i*3;
   const sp=(nz.hand?3.4:4.9)*(1+fm*.75+fb*1.35);
   const spread=nz.hand?.42:.64;
   R.pos[k]=nz.p.x+(Math.random()-.5)*.04;
   R.pos[k+1]=nz.p.y+(Math.random()-.5)*.04;
   R.pos[k+2]=nz.p.z+(Math.random()-.5)*.04;
   R.vel[k]=nz.d.x*sp+(Math.random()-.5)*spread;
   R.vel[k+1]=nz.d.y*sp+(Math.random()-.5)*spread;
   R.vel[k+2]=nz.d.z*sp+(Math.random()-.5)*spread;
   R.life[i]=.18+Math.random()*(.20+fb*.18);
   R.age[i]=0;
   R.sz[i]=(nz.hand?.16:.24)*(1+fb*.45)*(.72+Math.random()*.58);
   alive=true;
  }
  // hembusan debu/kabut tanah saat melayang rendah di atas permukaan
  R.dustT-=dt;
  if(R.dustT<=0){
   const gy=ground(me.pos.x,me.pos.z),h=me.pos.y-gy;
   if(h<.15+4.6){
    R.dustT=.09;
    const k=clamp(1-h/4.8);
    nat.burst(U.uWet.value>.4?0:2,me.pos.x+(Math.random()-.5)*.7,gy+.08,me.pos.z+(Math.random()-.5)*.7,Math.max(1,Math.round(3*k)),1.6*k,.45*k,.4);
   }else R.dustT=.2;
  }
 }
 R.o.visible=alive;
 if(alive){R.aP.needsUpdate=true;R.aA.needsUpdate=true;R.aS.needsUpdate=true}
}
function mkHiker(f){if(me){gfx.scene.remove(me.root);me.byg.forEach(o=>BAYANG.delete(o))}me=new Hiker(outfit((conf.col??(f?1:0))+10*(conf.baju??0),!!f),!!f);gfx.scene.add(me.root);me.stepCb=(i,x,z)=>{const k=surf(x,z),run=me.spd>3.4,y=ground(x,z);if(S.mode=='play'&&k!='wood'&&W.pudAt(x,z)>0){nat.step(x,z);nat.burst(0,x,y+.02,z,run?22:11,run?1.9:1.0,run?2.3:1.5);snd.splash(run);return}snd.step(k,run);if(S.mode!='play')return;if(U.uWet.value>.4){if(run)nat.burst(0,x,y+.02,z,5,.8,1.2);if(k!='wood')snd.noise(1300,.08,.07,'bandpass')}else if(run&&(k=='sand'||k=='gravel'))nat.burst(2,x,y+.05,z,2,.7,.4);if(run&&W.m(x,z,1)>.35&&Math.random()<.5)nat.burst(1,x,y+.05,z,1,1,1.4)};return me}
// jarak: kendaraan yang jauh memakai bentuk sederhana, dan suara tiap lapak terdengar bila dekat
// jarak pandang dan suara di puncak: makin dekat puncak, semak dan rumput digambar lebih jauh, sudut kamera sedikit melebar
function suasanaPuncak(dt){const R=props.puncak,d=Math.hypot(R.c[0]-cam.pos.x,R.c[1]-cam.pos.z),v=d<170;if(R.G.visible!==v)R.G.visible=v;if(R.asap)R.asap.visible=d<60;const k=smooth(230,120,d)>.5?1:0;if(k!==S.luas){S.luas=k;jarakTumbuhan()}S.lebar=damp(S.lebar||0,S.mode=='play'&&!S.photo?smooth(34,12,Math.hypot(R.c[0]-me.pos.x,R.c[1]-me.pos.z)):0,1.2,dt);if(S.t>(R.t1||0)){R.t1=S.t+.5;const o=wPuncak.O.find(q=>q.act=='gitar'),e=o&&S.mode=='play'?Math.hypot(o.x-me.pos.x,o.z-me.pos.z):99;if(e<17)snd.petik(R.nd=(R.nd||0)+1,smooth(17,3,e))}}
// camp dan pos: pusat keramaian pindah ke tempat terdekat, sisanya tidak digambar
function suasanaKemah(){const R=props.kemah;let b=null,bd=1e9;const nt=.55*smooth(.08,-.05,U.uSun.value.y);for(const q of R.tempat){const d=Math.hypot(q.c[0]-cam.pos.x,q.c[1]-cam.pos.z);q.g.visible=d<150;if(q.asap)q.asap.visible=d<70;if(q.bahan)q.bahan.emissiveIntensity=nt;if(d<bd){bd=d;b=q}}if(props.puncak?.bahan)props.puncak.bahan.emissiveIntensity=nt;if(!b)return;R.c[0]=b.c[0];R.c[1]=b.c[1];if(S.t>(R.t1||0)){R.t1=S.t+.5;if(bd<70&&S.mode=='play'){let e=99;for(const q of wKemah.O)if(q.act=='gitar')e=Math.min(e,Math.hypot(q.x-me.pos.x,q.z-me.pos.z));if(e<17)snd.petik(R.nd=(R.nd||0)+1,smooth(17,3,e))}}}
function jarakTumbuhan(){for(const q of veg.sets){q.d0??=q.dist;q.dist=q.d0*(S.lite?.7:1)*(S.luas?(Qx.level=='low'?1.25:1.6):1);q.n=Math.ceil(q.dist/q.cell)}veg.last.x=1e9}
function keramaian(){const R=props.ramai,K=R.kend,d=Math.hypot(R.pusat[0]-cam.pos.x,R.pusat[1]-cam.pos.z);for(const q of R.kends||=[{K,p:R.pusat,jd:34}]){const e=Math.hypot(q.p[0]-cam.pos.x,q.p[1]-cam.pos.z);q.K.obj.visible=e<q.jd;q.K.jauh.visible=e>=q.jd&&e<q.jd+140;q.K.byg.pakai=e<Qx.shDist*.8+8;}if(R.tanam)for(const o of R.tanam){const e=Math.hypot(o.pusat[0]-cam.pos.x,o.pusat[1]-cam.pos.z)-o.pusat[2];o.visible=e<(Qx.level=='low'?32:46);o.geometry=o.bentuk[1]&&e>(Qx.level=='low'?2:7)?o.bentuk[1]:o.bentuk[0]}if(R.rinci)for(const o of R.rinci)o.visible=Math.hypot(o.pusat[0]-cam.pos.x,o.pusat[1]-cam.pos.z)-o.pusat[2]<(Qx.level=='low'?30:62);R.asap.visible=d<90;/* kampung tidak digambar dari jalur yang jauh, dan bayangannya hanya bila dekat */for(const k of R.kel){const q=k.pusat??=(()=>{const b=new T.Box3().setFromObject(k.obj),c=b.getCenter(new T.Vector3());return[c.x,c.z,b.getSize(new T.Vector3()).length()/2]})(),e=Math.hypot(q[0]-cam.pos.x,q[1]-cam.pos.z)-q[2];k.obj.visible=e<(k.satu?420:240);const sh=e<Qx.shDist*.6;if(k.sh!==sh){k.sh=sh;for(const o of k.satu?[k.obj]:k.obj.children){o.userData.cs??=o.castShadow;o.castShadow=sh&&o.userData.cs}}}if(S.mode!='play'||S.dt)return;const p=me.pos,o=warga.O,D=k=>{const q=o.find(q=>q.peran==k);return q?Math.hypot(q.x-p.x,q.z-p.z):99};
 if(S.t>(R.t1||0)){R.t1=S.t+.5;const g=D('gitar');if(g<17&&warga.aktif(S.time%24)==1)snd.petik(R.nd=(R.nd||0)+1,smooth(17,3,g));const b=D('kipas');if(b<9)snd.noise(3800+Math.random()*2200,.42,.030*smooth(9,1.5,b),'bandpass')}
 if(S.t>(R.t2||0)){R.t2=S.t+6.5;const b=D('bakso');if(b<20)snd.mangkuk(smooth(20,3,b))}}
async function warm(){applySun(true);if(mobile||Qx.level=='low'){frame(.016);await tick();return}for(let i=0;i<2;i++){frame(.016);await tick()}await siapkanBarang()}
// Barang di tangan, jas hujan, ransel di tanah, sampah, dan tenda digambar sekali di balik layar muat. Tanpa ini kartu grafis baru
// menyiapkannya saat pertama dipakai, dan permainan tersendat sesaat.
let pns=null;async function siapkanBarang(){const c=gfx.cam;if(!brg){brg=new Barang;brg.g.traverse(o=>o.updateMatrix())}if(!pns){pns=new T.Group();const o=tendaLuar(JACKETS[0]),t=isiTenda(),l=new Lempar(pns,W,ground);for(const k of['botol','kertas','plastik'])l.buat(k);o.add(t.g);pns.add(o,alasTenda({x:0,z:0,y:2,yaw:0},()=>0))}
 const G=[pns,brg.g],ubah=[],p=c.position.clone().add(c.getWorldDirection(new T.Vector3()).multiplyScalar(4));for(const g of G){gfx.scene.add(g);g.traverse(o=>{ubah.push([o,o.visible,o.frustumCulled]);o.visible=true;o.frustumCulled=false})}pns.position.copy(p);brg.g.matrix.makeTranslation(p.x,p.y,p.z);brg.g.updateMatrixWorld(true);
 /* begitu juga benda dunia yang belum pernah terlihat (hujan, satwa, isi pos): satu wakil untuk tiap bahan */const gambar=gfx.render,pr=gfx.r.properties,ada=new Set;gfx.render=function(...a){const L=[];for(const akar of[gfx.scene,gfx.fxs])akar.traverse(o=>{const m=o.material;if(!m||!o.geometry||Array.isArray(m))return;if(pr.get(m).currentProgram||ada.has(m))return;ada.add(m);for(let q=o;q&&q!=akar;q=q.parent)L.push([q,q.visible,q.frustumCulled]),q.visible=true;o.frustumCulled=false});try{return gambar.apply(this,a)}finally{for(let i=L.length-1;i>=0;i--){const[o,v,f]=L[i];o.visible=v;o.frustumCulled=f}}};
 try{for(const pk of[true,false]){me.setPack(pk);me.mtl=true;me.mk=.6;for(let i=0;i<2;i++){frame(.016);await tick()}}}finally{delete gfx.render;me.mantel(false,true);me.setPack(true);for(const[o,v,f]of ubah){o.visible=v;o.frustumCulled=f}pns.removeFromParent();brg.g.visible=false}}
const surf=(x,z)=>onBridge(x,z)||platY(x,z)!=null?'wood':props.ramai?.keras(x,z)?'rock':W.m(x,z,2)>.5?'sand':W.m(x,z,0)>.6?'gravel':W.normal(x,z,_n)[1]<.75?'rock':'grass';
function onBridge(x,z){const b=W.bridge;if(!b)return false;const dx=x-b.x,dz=z-b.z,u=dx*b.ux+dz*b.uz,v=-dx*b.uz+dz*b.ux;return Math.abs(u)<b.L+.3&&Math.abs(v)<b.w}
// lantai bangunan
function platY(x,z){let y=null;for(const b of props.plats){const dx=x-b.x,dz=z-b.z;if(dx*dx+dz*dz>36)continue;if(Math.abs(dx*b.c-dz*b.s)<b.hw&&Math.abs(dx*b.s+dz*b.c)<b.hd)y=y==null?b.y:Math.max(y,b.y)}return y}
// lantai jembatan lebih panjang daripada bagian yang butuh keseimbangan, supaya ujungnya menyambung ke tebing
const lantaiJ=(x,z)=>{const b=W.bridge;if(!b)return null;const dx=x-b.x,dz=z-b.z,u=dx*b.ux+dz*b.uz,v=-dx*b.uz+dz*b.ux;return Math.abs(u)<LJ+.05&&Math.abs(v)<b.w+.08?b.y+lantai(u):null};
const alasY=(x,z)=>{let y=null;if(S.tn?.al?.userData.tinggi){const q=S.tn.al.userData.tinggi(x,z);if(q!=null)y=q}if(S.tL)for(const t of S.tL){const q=t.al?.userData.tinggi?.(x,z);if(q!=null)y=y==null?q:Math.max(y,q)}return y};
const obbyIn=(o,x,z,pad=0)=>{if(o.fState==2)return false;const dx=x-o.x,dz=z-o.z;if(o.shape=='box'){const u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c;return Math.abs(u)<o.hw+pad&&Math.abs(v)<o.hd+pad}return dx*dx+dz*dz<(o.r+pad)**2};
const obbyPlY=(o,x,z)=>{if(!o.ramp)return o.y;const dx=x-o.x,dz=z-o.z,v=dx*o.s+dz*o.c;return lerp(o.y0,o.y1,clamp((v+o.hd)/(2*o.hd||1),0,1))};
// Tumpuan kaki mengikuti permukaan yang menopang badan, termasuk saat satu kaki melewati tepi.
const tapakHiker=(x,z)=>{
 if(air&&S.onObby>=0)return me.pos.y;
 const o=S.tapakanObby;
 return o&&obbyIn(o,me.pos.x,me.pos.z)?obbyPlY(o,x,z):ground(x,z);
};
const obbyY=(x,z)=>{const isMe=me&&Math.abs(x-me.pos.x)<.35&&Math.abs(z-me.pos.z)<.35;let y=null;if(props?.obby?.length){for(const o of props.obby){if(!obbyIn(o,x,z))continue;const py=obbyPlY(o,x,z);if(isMe&&me.pos.y<py-.62)continue;y=y==null?py:Math.max(y,py)}}const bHit=devBuilder.surfaceAt(x,z,isMe?me.pos.y:null);if(bHit)y=y==null?bHit.y:Math.max(y,bHit.y);return y};
function diJurang(x,z,y,trailI=-1){if(!props?.obbySegs?.length)return null;for(const sg of props.obbySegs){const jr=sg.jurang;if(!jr)continue;if(trailI>=0&&jr.ti0!=null&&(trailI<jr.ti0-6||trailI>jr.ti1+6)){const tp=W.trail[trailI];if(tp&&Math.hypot(x-tp.x,z-tp.z)<6.5)continue}const ps=jr.pts;let bd=1e9,bs=0,rimY=0;for(let k=0;k<ps.length-1;k++){const a=ps[k],b=ps[k+1],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz||1,u=clamp(((x-a.x)*dx+(z-a.z)*dz)/l2,0,1),d=Math.hypot(x-(a.x+dx*u),z-(a.z+dz*u));if(d<bd){bd=d;bs=lerp(jr.cum[k],jr.cum[k+1],u)/jr.totalL;rimY=lerp(a.rimY,b.rimY,u)}}if(bs>.07&&bs<.93&&bd<13.5&&y<rimY-1.65)return sg}return null}
function aktifkanCp(sg,cp){
 if(!cp||cp.active)return;
 cp.active=true;cp.ring1.material=cp.mOn;cp.ring2.material=cp.dOn;cp.aura.material=cp.aOn;
 nat.burst(2,cp.x,cp.y+.45,cp.z,14,1.6,1.2,.4);
 if(!cp.isEnd){snd.ui();toast(`Checkpoint ${cp.num} — ${sg.label}`,'Titik simpan obby aktif. Lewati jurang lewat pijakan!',3.4,'place')}
 else if(!sg.done){
  const g=S.g;sg.done=true;S.onObby=-1;(g.obbyDone=g.obbyDone||[]).push(sg.id);g.obby=(g.obby||0)+1;g.obbyPts=(g.obbyPts||0)+sg.pts;g.stam=clamp(g.stam+sg.stam,0,100);
  snd.win();toast(`Checkpoint ${cp.num} — ${sg.label} selesai!`,`Bonus +${sg.pts} poin & +${sg.stam} tenaga`,3.8,'place');save();
 }
}
// Sisi jurang berubah hanya setelah pemain menyentuh pijakan berurutan dan altar di seberang.
function aturSisiObby(i,sisi=[]){
 for(const sg of props.obbySegs){
  // Posisi simpanan lama bisa berada di luar lintasan CP 9-10 Prau yang digeser.
  const sisiPerluDisesuaikan=mt.id==='prau'&&sg.cpStart.num===9&&(i<sg.ti0-1||i>sg.ti1+1);
  sg.diAkhir=sisiPerluDisesuaikan?i>sg.ti1+1:sisi?.[sg.id]??(i>sg.ti1+1);
  sg.pijakan=null;
 }
}

function pijakObby(sg,o){
 if(o.cpObj){
  const cp=o.cpObj;
  if(cp.isEnd!==sg.diAkhir){
   if(sg.pijakan!==(sg.diAkhir?1:sg.steps))return false;
   sg.diAkhir=cp.isEnd;
   sg.pijakan=o.idx;
   S.safe={i:clamp(cp.isEnd?sg.ti1+2:sg.ti0-2,2,W.trail.length-3),d:cp.isEnd?1:-1};
   if(cp.isEnd&&!cp.active)aktifkanCp(sg,cp);
   else{
    if(!cp.active)aktifkanCp(sg,cp);
    save();
   }
  }else{
   sg.pijakan=o.idx;
   if(!cp.isEnd&&!cp.active)aktifkanCp(sg,cp);
  }
  return true;
 }
 if(sg.pijakan===null||o.idx<1||o.idx>sg.steps)return false;
 if(o.idx!==sg.pijakan+(sg.diAkhir?-1:1))return false;
 sg.pijakan=o.idx;
 return true;
}

function sisiObbyCocok(i){
 return !props.obbySegs.some(sg=>sg.diAkhir?i<sg.ti0-1:i>sg.ti1+1);
}

function tahanPintasObby(p,trailI,ox,oz){
 const nextI=W.near(p.x,p.z,trailI).i;
 const blocked=props.obbySegs.find(sg=>sg.diAkhir
  ?trailI>=sg.ti0-1&&nextI<sg.ti0-1
  :trailI<=sg.ti1+1&&nextI>sg.ti1+1);
 if(!blocked)return '';
 p.x=ox;p.z=oz;
 return `Seberangi jurang lewat pijakan ${blocked.label}`;
}

// invisible wall anti-skip obby: hanya menutup sisi luar pagar gerbang & tepi luar jurang; tidak pernah memotong lintasan/pijakan obby
function dindingObby(p,trailI,ox,oz){
 if(!props?.obbySegs?.length)return;
 let blockedMsg='';
 for(const sg of props.obbySegs){
  if(trailI<sg.ti0-10||trailI>sg.ti1+10)continue;

  // hitung jarak pemain ke sumbu lintasan obby (jr.pts) lebih dulu
  const jr=sg.jurang;
  let bd=1e9,obd=1e9,bs=0,px=p.x,pz=p.z;
  if(jr){
   const ps=jr.pts;
   for(let k=0;k<ps.length-1;k++){
    const a=ps[k],b=ps[k+1],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz||1;
    const u=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/l2,0,1);
    const qx=a.x+dx*u,qz=a.z+dz*u,d=Math.hypot(p.x-qx,p.z-qz);
    if(d<bd){bd=d;bs=lerp(jr.cum[k],jr.cum[k+1],u)/jr.totalL;px=qx;pz=qz}
    const ou=clamp(((ox-a.x)*dx+(oz-a.z)*dz)/l2,0,1);
    const od=Math.hypot(ox-(a.x+dx*ou),oz-(a.z+dz*ou));
    if(od<obd)obd=od;
   }
  }
  const onThisObby=(S.obbyPl&&S.obbyPl.seg==sg.id)||S.onObby==sg.id;
  // jika pemain sedang berada di dalam koridor lintasan obby (termasuk saat jalur berbelok), gerbang samping tidak boleh memblokir
  const inCourse=onThisObby||(bd<3.2&&bs>.02&&bs<.98);
  // 1) Invisible wall tinggi hanya di luar bukaan gerbang (sisi pagar kiri-kanan) dan hanya bila di luar lintasan obby
  if(!inCourse){
   for(const gt of[sg.gateStart,sg.gateEnd]){
    if(!gt)continue;
    const dx=p.x-gt.x,dz=p.z-gt.z,u=dx*gt.c-dz*gt.s,v=dx*gt.s+dz*gt.c;
    const odx=ox-gt.x,odz=oz-gt.z,ov=odx*gt.s+odz*gt.c;
    if(Math.abs(u)>=gt.openHW&&Math.abs(u)<=gt.wallHW&&(Math.abs(v)<.48||(ov*v<=0&&Math.abs(ov)<1.8))){
     const side=ov<0?-1:1,nv=side*.52;
     p.x=gt.x+u*gt.c+nv*gt.s;p.z=gt.z-u*gt.s+nv*gt.c;
     blockedMsg='Lewati gerbang Checkpoint & pijakan obby';
    }
   }
  }
  // 2) Invisible wall koridor samping jurang (lega ±4.8m untuk semua rintangan/rakit geser; tidak menarik pemain dari luar ke jurang)
  if(jr){
   if(trailI<jr.ti0-6||trailI>jr.ti1+6){const tp=W.trail[trailI];if(tp&&Math.hypot(p.x-tp.x,p.z-tp.z)<6.5)continue}
   const corrW=4.8;
   if(bs>.08&&bs<.92&&bd>corrW&&bd<16.5){
    if(obd<=corrW+.15){p.x=px+(p.x-px)/bd*corrW;p.z=pz+(p.z-pz)/bd*corrW}
    else{p.x=ox;p.z=oz}
    blockedMsg='Tidak bisa memutar melewati jurang obby';
   }
  }
 }
 // Pagar lereng CP 1 tetap berlaku sesudah obby selesai.
 const fenced=props.obbySegs[0];
 const fence=fenced.sideFence;
 if(fence){
  const ax=ox-fence.x,az=oz-fence.z,bx=p.x-fence.x,bz=p.z-fence.z;
  const oldV=ax*fence.s+az*fence.c,newV=bx*fence.s+bz*fence.c;
  if((oldV>=0)!==(newV>=0)){
   const u=lerp(ax*fence.c-az*fence.s,bx*fence.c-bz*fence.s,oldV/(oldV-newV));
   if(u>=fence.openHW&&u<=fence.wallHW){
    p.x=ox;p.z=oz;
    blockedMsg='Seberangi jurang lewat titian batang';
   }
  }
 }
 blockedMsg=tahanPintasObby(p,trailI,ox,oz)||blockedMsg;
 if(blockedMsg&&(!S.obW||S.t-S.obW>3.2)){S.obW=S.t;toast(blockedMsg,'',2.2,'warn')}
}
function balikCheckpoint(sg,alasan){
 S.onObby=-1;S.obbyPl=null;sg.pijakan=null;
 for(const o of sg.plats)if(o.fragile){
  o.fState=0;o.fT=0;o.mesh.userData.gone=false;o.mesh.visible=true;
  o.mesh.rotation.x=o.mesh.rotation.z=0;o.mesh.position.set(o.x,o.y,o.z);
 }
 const cp=sg.diAkhir?sg.cpEnd:sg.cpStart;
 me.pos.set(cp.x,cp.y+.06,cp.z);me.yaw=cp.yaw+(sg.diAkhir?Math.PI:0);
 S.hint=sg.diAkhir?sg.ti1:sg.ti0;
 me.spd=0;vy=0;air=false;S.coy=0;S.slide=0;S.g.stam=Math.max(0,S.g.stam-3);
 snd.thud();toast(alasan||`Jatuh ke jurang ${sg.label}!`,`Kembali ke Checkpoint ${cp.num}`,2.6,'warn');
}
const ground=(x,z)=>{let h=W.h(x,z);if(props?.ramai?.gulud)h+=props.ramai.gulud(x,z);{const j=lantaiJ(x,z);if(j!=null)return Math.max(h,j)}const ob=obbyY(x,z);if(ob!=null)h=Math.max(h,ob);const a=alasY(x,z);if(a!=null)h=Math.max(h,a);const q=platY(x,z);return q==null?h:Math.max(h,q)};
const inRoof=(x,z,e=0)=>props.roofs.find(b=>{const dx=x-b.x,dz=z-b.z;return Math.abs(dx*b.c-dz*b.s)<b.hw+e&&Math.abs(dx*b.s+dz*b.c)<b.hd+e});

// ---------- dinding tak terlihat ----------
// Pendaki tetap di jalur (13 m dari garis tengah). Area pos, camp, dan puncak terbuka, begitu juga lorong ke tempat duduk, mata air, dan warung.
const LEBAR=13;let zona=[];
function buatZona(){zona=[];const add=(x,z,r,X=x,Z=z)=>zona.push({x,z,r,dx:X-x,dz:Z-z,l:(X-x)**2+(Z-z)**2||1}),ke=(x,z,r)=>{const n=W.near(x,z),t=W.trail[n.i];if(n.dist<34)add(x,z,r,t.x,t.z)};
 for(const p of W.pos)add(p.x,p.z,{base:7,pos:5,camp:15,top:9}[p.type]||5);for(const b of props.plats)ke(b.x,b.z,Math.max(b.hw,b.hd)+1.5);
 for(const i of props.inter){if(i.type=='base'||i.type=='top'||i.type=='camp')continue;ke(i.x,i.z,2);if(i.spot)ke(i.spot.ex,i.spot.ez,1.6)}for(const f of props.fires)ke(f.x,f.z,4);if(props.gate)ke(...props.gate,3);for(const q of props.ramai?.area||[])ke(...q);for(const q of props.ramai?.koridor||[])add(...q);if(S.tn){ke(S.tn.px,S.tn.pz,1.7);ke(S.tn.x,S.tn.z,2.4)}}
function dinding(p,h){const tr=W.trail;let bx=0,bz=0,bd=1e9;for(let i=Math.max(0,h-8),e=Math.min(tr.length-2,h+8);i<=e;i++){const a=tr[i],b=tr[i+1],dx=b.x-a.x,dz=b.z-a.z,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz||1)),x=a.x+dx*t,z=a.z+dz*t,d=(p.x-x)**2+(p.z-z)**2;if(d<bd){bd=d;bx=x;bz=z}}
 bd=Math.sqrt(bd);let o=bd-LEBAR,R=LEBAR,D=bd;if(o<=0)return 0;for(const q of zona){const t=clamp(((p.x-q.x)*q.dx+(p.z-q.z)*q.dz)/q.l),x=q.x+q.dx*t,z=q.z+q.dz*t,d=Math.hypot(p.x-x,p.z-z);if(d<=q.r)return 0;if(d-q.r<o){o=d-q.r;R=q.r;D=d;bx=x;bz=z}}
 p.x=bx+(p.x-bx)/D*R;p.z=bz+(p.z-bz)/D*R;return o}

// ---------- matahari & cuaca ----------
const BASAH=5;let lastSun=new T.Vector3();
function applySun(force){const t=S.time%24,a=(t-5.72)/12.05*Math.PI;const s=new T.Vector3(Math.cos(a),Math.sin(a)*.92,.24+.34*Math.max(0,Math.sin(a))).normalize();gfx.sunReal=s;const ma=a+Math.PI*.93;const mo=new T.Vector3(Math.cos(ma)*.8,Math.max(.12,Math.sin(ma)*.85),-.42).normalize();gfx.pu.uMoon.value.copy(mo);
 const night=smooth(.02,-.16,s.y);U.uNight.value=night;const tr=sunTransmittance(s.y);const useM=s.y<-.075;const d=useM?mo:s;const wx=S.wx||{c:0,r:0,f:0};const dim=1-wx.c*.93;
 const I=useM?.10*night*dim:21*dim;const c=useM?[.75,.88,1.1]:(l=>[lerp(tr[0],l*1.18,.34),lerp(tr[1],l,.34),lerp(tr[2],l*.62,.34)])(tr[0]*.35+tr[1]*.55+tr[2]*.1);U.uSunCol.value.setRGB(c[0]*I,c[1]*I,c[2]*I);const v=d.clone();if(!useM&&v.y<.015)v.y=.015;v.normalize();U.uSun.value.copy(v);sun.position.copy(v);sun.color.setRGB(c[0]*I/21,c[1]*I/21,c[2]*I/21);sun.intensity=21;
 if(force||lastSun.distanceTo(v)>.011){lastSun.copy(v);gfx.bakeSun(force)}else gfx.fadeSun()
 const mor=Math.exp(-(((t-6.2)/2.6)**2)),eve=Math.exp(-(((t-17.8)/2)**2)),nt=night;const u=gfx.pu;const sea=clamp(.55+.45*mor+.25*eve+wx.f*.3,0,1);const g=W.cloudY+Math.sin(t*.7)*9;u.uCloud.value.set(g-52,g+58+wx.f*30,sea,U.uTime.value);
 gfx.mSky.uniforms.uCov.value=clamp(.26+.07*Math.sin(t*.9+2)+wx.c*.52-.02*mor,.1,.95);u.uFog.value.set(.0005+.0016*mor+.0008*eve+wx.f*.024+Math.max(0,wx.f-.5)*.048+wx.r*.008,W.y0+12,.0085,W.y0);U.uCloudSh.value=.5+wx.c*.3;u.uSat.value=1-wx.c*.24;
 // arah warna mengikuti waktu: siang, matahari rendah, malam, mendung
 {const low=Math.exp(-(((s.y-.08)/.17)**2))*(1-nt),oc=clamp(wx.c),mx=(D,L,N,O)=>{let v=lerp(D,L,low);v=lerp(v,O,oc*.85);return lerp(v,N,nt)};
 u.uWB.value.set(mx(1.01,.985,.95,1.0),mx(1,1.012,1,1),mx(.97,1.03,1.06,1.0));u.uGS.value.set(mx(-.018,-.018,-.016,-.012),mx(.006,.006,.006,.004),mx(.020,.022,.030,.016));u.uGH.value.set(mx(1.05,1.09,1.02,1.0),mx(1.0,.995,1.0,1.0),mx(.91,.82,.97,.99));u.uGC.value=mx(1.36,1.42,1.30,1.42)}
 MATS.lampu.emissiveIntensity=lerp(.15,5,smooth(.2,-.02,s.y));for(const w of props.wins)w.emissiveIntensity=lerp(.04,1.1,smooth(.2,-.02,s.y));for(const q of props.tents)q.userData.m.emissiveIntensity=.22*smooth(.08,-.05,s.y)}
function weather(dt){const w=S.wx||(S.wx={c:0,r:0,f:0});const wt=room.on&&S.mode=='play'?room.sec():S.t,d=wt*.0042+mt.seed;const n=S.mode=='play'?noise(d,3.3):-.5,al=me?clamp((me.pos.y-W.y0)/(W.y1-W.y0)):0;const sev=S.fw!=null?S.fw:n+mt.diff*.05;w.c=damp(w.c,smooth(.15,.55,sev),.25,dt);w.r=damp(w.r,smooth(.40,.7,sev),.2,dt);if(S.fogEv>0)S.fogEv=Math.max(0,S.fogEv-dt*.03);const fogTarget=clamp(smooth(.02,.5,sev)*(.45+.55*al)+(S.fog||0)+(S.fogEv||0)+(U.uNight.value*.18*al),0,1);w.f=damp(w.f,fogTarget,.22,dt);
 if(S.mode=='play'&&S.g&&!S.dt&&!S.paused&&w.f>.62&&!S.g.lamp&&(!S.fgW||S.t-S.fgW>48)){S.fgW=S.t;toast('Kabut tebal turun',coarse?'Nyalakan Senter dan ikuti patok oranye':'Tekan L untuk headlamp dan ikuti patok penunjuk',4,'warn')}
 const gu=smooth(.25,.7,noise(wt*.055,9.1))*smooth(.55,.9,al);S.gust=damp(S.gust||0,S.mode=='play'?gu:0,1.4,dt);S.brz=damp(S.brz||0,smooth(.1,.6,noise(wt*.085,5.5)),1.1,dt);const wd=.35+wt*.004,wz=.30+al*.32+S.gust*1.1+w.r*.35+S.brz*.45;U.uWind.value.set(Math.cos(wd),Math.sin(wd),wz);U.uDrift.value.x+=Math.cos(wd)*wz*dt;U.uDrift.value.y+=Math.sin(wd)*wz*dt;
 U.uRain.value=w.r>.03?w.r:0;if(S.mode=='play'&&S.g&&bag.mantel&&!S.dt&&!S.paused){/* ajakan memakai dan melepas jas hujan, sekali tiap hujan */if(w.r>.22&&S.hjT!=1&&!S.busy){S.hjT=1;if(!S.g.mantel)toast('Hujan turun',coarse?'Ketuk Jas hujan untuk memakainya':'Tekan J untuk memakai jas hujan',4)}else if(w.r<.04&&S.hjT==1){S.hjT=0;if(S.g.mantel)toast('Hujan reda',coarse?'Jas hujan bisa dilepas':'Tekan J untuk melepas jas hujan',3.5)}}/* setelah hujan reda, tanah, tumbuhan, dan genangan mengering selama 5 jam permainan */if(w.r>.12){U.uWet.value=damp(U.uWet.value,1,.30,dt);U.uPud.value=damp(U.uPud.value,Math.max(U.uPud.value,.55+.45*w.r),.10,dt);S.hj={t:S.time,w:U.uWet.value,p:U.uPud.value}}else{const j=S.hj,a=j?Math.max(0,S.time-j.t)/BASAH:1;if(a>=1)S.hj=null;const k=a>.02&&Math.abs(U.uWet.value-(j?.w||0))>.3?6:1.2;U.uWet.value=damp(U.uWet.value,j?j.w*(1-smooth(.4,1,a)):0,k,dt);U.uPud.value=damp(U.uPud.value,j?j.p*(1-smooth(.12,.92,a)):0,k,dt);/* dahan masih menetes */if(j&&a<.6&&me&&S.mode=='play'&&!S.dt&&(S.tts=(S.tts||0)-dt)<0){S.tts=.25+a*1.2;const q=Math.random()*6.283,r=1.5+Math.random()*7,x=me.pos.x+Math.cos(q)*r,z=me.pos.z+Math.sin(q)*r;if(W.m(x,z,1)>.35)nat.burst(0,x,W.h(x,z)+2.6+Math.random()*1.5,z,3,.25,.1,.5)}}U.uHit.value.w*=Math.exp(-1.9*dt);
 {const c=S.mode=='play'&&me?me.pos:cam.pos;let b=null,bd=30;for(const o of props.roofs){const d=Math.hypot(o.x-c.x,o.z-c.z);if(d<bd){bd=d;b=o}}if(b){U.uRoof.value.set(b.x,b.y,b.z,b.yaw);U.uRoofS.value.set(b.hw,b.hd)}else U.uRoofS.value.set(0,0);S.roof=me&&inRoof(me.pos.x,me.pos.z,-.15)}
 nat.spl.material.uniforms.uBody.value=S.mode=='play'&&!S.rest&&!S.down&&!S.roof?1:0;nat.update(dt,S);const fl=(U.uNight.value>.15||S.time%24<6.6||S.time%24>17.2)&&w.r<.45?1:0;for(const f of props.fires){const k=f.m.uniforms.k;k.value=damp(k.value,w.r<.45?Math.max(fl,f.nyala||0):0,.8,dt);f.o.visible=k.value>.02}props.rain.visible=w.r>.03;props.rain.material.uniforms.k.value=w.r}

// ---------- menu ----------
function menuScene(){if(ak){ak.stop();S.isi=null}if(S.tn){const q=S.g?.tenda;lepasTenda();if(S.g)S.g.tenda=q}padamkanApi(true);S.dt=S.tidur=false;S.devFly=false;S.cine=null;S.hj=null;document.body.classList.remove('tenda','cine');$('#tn').hidden=true;if(S.rid||room.on)room.leave();S.rid=null;S.mode='menu';devConsole.setOpen(false);devConsole.syncAuth();document.body.className='menu';mkHiker(store.get('sex',0));me.sit=0;const top=W.pos.at(-1),b=mt.look,L=Math.hypot(...b);S.mv={x:top.x+b[0]/L*3.2,z:top.z+b[1]/L*3.2,dx:b[0]/L,dz:b[1]/L};if(mt.id=='semeru'){const p=W.pos.find(p=>p.name=='Ranu Kumbolo');let i=p.i-14;const q=W.trail[i],dx=mt.lake.x-q.x,dz=mt.lake.z-q.z,l=Math.hypot(dx,dz);S.mv={x:q.x+dx/l*7,z:q.z+dz/l*7,dx:dx/l*.8-.1,dz:dz/l*.8-.6}}
 me.pos.set(S.mv.x,W.h(S.mv.x,S.mv.z),S.mv.z);me.yaw=Math.atan2(S.mv.dx,S.mv.dz);veg.last.x=1e9;$('#menu').hidden=false;$('#hud').hidden=true;$('#s1').hidden=false;$('#s2').hidden=true;$('#resume').hidden=!store.get('save')}
const ITEMS=[['air','Air 600 ml',.6,4,8],['nasi','Nasi bungkus',.4,2,6],['roti','Roti & cokelat',.15,2,6],['jaket','Jaket tebal',.8,1,1],['mantel','Jas hujan kelelawar',.35,1,1],['lampu','Headlamp',.2,1,1],['p3k','P3K',.35,1,1],['tenda','Tenda, kompor & alas tidur',3.4,0,1]];
let bag=Object.fromEntries(ITEMS.map(i=>[i[0],i[3]])),conf={mode:'tektok',time:5.75,sex:store.get('sex',0),col:store.get('col',store.get('sex',0)?1:0),baju:store.get('baju',0)};const weight=()=>3.2+ITEMS.reduce((s,i)=>s+bag[i[0]]*i[2],0)+(bag.kosong||0)*.03+(bag.sampah||0)*.02;
function buildUI(){const box=$('#mts');for(const m of MOUNTAINS){const b=document.createElement('button');b.className='mt'+(m==mt?' on':'');b.setAttribute('role','radio');b.innerHTML=`<b>${m.name}</b><span>${fmt(m.summit)} mdpl</span>`;b.onclick=()=>{snd.start();snd.ui();sel=m;$$('.mt').forEach(x=>{x.classList.toggle('on',x==b);x.setAttribute('aria-checked',x==b)});desc()};b.setAttribute('aria-checked',m==mt);box.append(b)}let sel=mt;const desc=()=>$('#mdesc').innerHTML=`<span><b>${sel.level}</b><b>${String(sel.km).replace('.',',')} km pulang pergi</b><b>${sel.place}</b></span><i>${sel.desc}</i>`;desc();
 const pack=()=>{snd.start();snd.ui();$('#ft').hidden=room.on;if(sel.km>20&&conf.mode!='camp'){seg('mode','camp')}$('#ptitle').innerHTML=`${sel.name} <small>via ${sel.route}</small>`;$('#s1').hidden=true;$('#s2').hidden=false;S.lihat=1;room.count();items()};$('#toPack').onclick=pack;$('#together').onclick=()=>{snd.start();snd.ui();open('room')};room.g.sel=()=>sel;room.g.pack=id=>{sel=MOUNTAINS.find(m=>m.id==id);$$('.mt').forEach((x,i)=>{x.classList.toggle('on',MOUNTAINS[i]==sel);x.setAttribute('aria-checked',MOUNTAINS[i]==sel)});desc();pack()};room.g.gone=()=>{if(!$('#s2').hidden){$('#ft').hidden=false;items();open('room')}};$('#bk').onclick=()=>{room.leave();$('#s1').hidden=false;$('#s2').hidden=true};
 const seg=(id,v)=>{$$(`#${id} button`).forEach(b=>b.classList.toggle('on',b.dataset.v==v));if(id=='mode'){conf.mode=v;bag.tenda=v=='camp'?1:0;$('#mhelp').textContent=v=='camp'?'Bermalam di tenda. Tenda wajib dibawa dan bisa didirikan di pos.':'Naik turun tanpa bermalam. Ransel lebih ringan.'}else if(id=='time')conf.time=+v;else{if(id=='sex'){conf.sex=+v;store.set('sex',+v)}else if(id=='baju'){conf.baju=+v;store.set('baju',+v)}else{conf.col=+v;store.set('col',+v)}const y=me.yaw,p=me.pos.clone();mkHiker(conf.sex);me.pos.copy(p);me.yaw=y}items()};$('#baju').innerHTML=BAJU.map((n,i)=>`<button data-v="${i}">${n}</button>`).join('');for(const id of['mode','time','sex','baju'])$$(`#${id} button`).forEach(b=>b.onclick=()=>{snd.ui();seg(id,b.dataset.v)});
 function items(){const o=$('#items');o.innerHTML='';for(const[k,n,w,,mx]of ITEMS){const d=document.createElement('div');d.className='it';d.innerHTML=`<span>${n}<small>${w.toLocaleString('id-ID')} kg</small></span>`;const r=document.createElement('div');if(mx==1){const b=document.createElement('button');b.className='tg'+(bag[k]?' on':'');b.textContent=bag[k]?'Dibawa':'Bawa';b.setAttribute('aria-pressed',!!bag[k]);b.onclick=()=>{bag[k]^=1;snd.ui();items()};r.append(b)}else{const mk=(t,f,l)=>{const b=document.createElement('button');b.textContent=t;b.setAttribute('aria-label',l+' '+n);b.onclick=()=>{f();snd.ui();items()};return b};const c=document.createElement('b');c.textContent=bag[k];r.append(mk('−',()=>bag[k]=Math.max(0,bag[k]-1),'Kurangi'),c,mk('+',()=>bag[k]=Math.min(mx,bag[k]+1),'Tambah'))}d.append(r);o.append(d)}const w=weight();$('#wt').classList.toggle('bad',w>14);$('#wt i').style.width=Math.min(100,w/14*100)+'%';$('#wt span').textContent=`${w.toFixed(1).replace('.',',')} / 14 kg`;const no=w>14||(conf.mode=='camp'&&!bag.tenda);$('#start').disabled=no;$('#start').textContent=w>14?'Ransel terlalu berat':no?'Tenda belum dibawa':room.on?'Masuk ke jalur':'Mulai mendaki'}
 $('#col').innerHTML=JACKETS.map((c,i)=>`<button data-v="${i}" style="--j:#${c.toString(16).padStart(6,'0')}" aria-label="Warna ${i+1}"></button>`).join('');$$('#col button').forEach(b=>b.onclick=()=>{snd.ui();seg('col',b.dataset.v)});$$('#col button').forEach(b=>b.classList.toggle('on',b.dataset.v==conf.col));$$('#baju button').forEach(b=>b.classList.toggle('on',b.dataset.v==(conf.baju??0)));seg('sex',conf.sex);seg('mode','tektok');let going=false;const go=async(sv)=>{if(going)return;going=true;try{snd.start();if(sv){sel=MOUNTAINS.find(m=>m.id==sv.m);bag=sv.bag;bag.mantel??=1;conf=sv.conf}else store.set('name',$('#nm').value.trim());$('#veil').classList.add('on');await new Promise(r=>setTimeout(r,650));$('#menu').hidden=true;const rm=room.on;if(rm){const q=store.get('rsave');if(q&&q.rid==room.rid){sv=q;bag=q.bag;bag.mantel??=1}}if(sel!=mt){S.mode='load';$('#load').classList.remove('off');setLoad(0,`Menuju Gunung ${sel.name}`);await loadWorld(sel);store.set('last',sel.id)}if(rm&&room.on)await room.prepare();begin(sv);if(room.on)room.enter();await warm();if(!$('#load').classList.contains('off')){setLoad(1,'Siap mendaki');await new Promise(r=>setTimeout(r,180));ldUI.hide()}$('#veil').classList.remove('on')}finally{going=false}};
 $('#nm').value=store.get('name','');$('[data-open="developer"]').hidden=!developerEnabled;$('#start').onclick=()=>go();$('#resume').onclick=()=>go(store.get('save'));$$('[data-open]').forEach(b=>b.onclick=()=>open(b.dataset.open));
 const IC={stam:'M13 3 6 13.5h5L10 21l8-11h-5.5z',air:'M12 3.5c3.4 4 5.5 6.9 5.5 9.9a5.5 5.5 0 0 1-11 0c0-3 2.1-5.9 5.5-9.9z',eng:'M4 11.5h16a8 8 0 0 1-5 7.2V20H9v-1.3a8 8 0 0 1-5-7.2zM9.5 8.5c0-1.6 1.4-1.6 1.4-3.6M13.6 8.5c0-1.6 1.4-1.6 1.4-3.6',hot:'M12 3c.6 3.2 5 5.2 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4.2.3 1.2 1 1.9 1.7 2 .3-2.6-.2-5 1.3-7.8z',hp:'M12 20S4 15.2 4 9.4A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 8 1.8C20 15.2 12 20 12 20z'};
 $('#stats').innerHTML=[['stam','Tenaga','#fff'],['air','Air','#fff','KeyQ'],['eng','Kenyang','#fff','KeyF'],['hot','Hangat','#fff'],['hp','Kondisi','#fff']].map(([k,n,c,q])=>`<div class="st" id="s-${k}" style="--c:${c}"${q?` data-k="${q}"`:''} aria-label="${n}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle class="v" cx="24" cy="24" r="21" pathLength="100" transform="rotate(-90 24 24)"/><path transform="translate(12 12)" d="${IC[k]}"/></svg><span>${n}</span></div>`).join('');
 $('#keys').innerHTML=[['W A S D','Jalan'],['Shift','Lari'],['Spasi','Lompat'],['C','Merunduk'],['R','Duduk'],['T','Rebahan'],['Q','Minum'],['F','Makan'],['K','Jaket tebal'],['U','Api unggun'],['J','Jas hujan'],['L','Senter'],['P','Foto'],['I','Ransel'],['M','Peta besar'],['N','Suara'],['Enter','Chat',1],['G','Melambai',1],['V','Bicara dekat',1],['B','Bicara lewat HT',1]].map(([k,n,r])=>r?`<kbd class="rk">${k}</kbd><span class="rk">${n}</span>`:`<kbd>${k}</kbd><span>${n}</span>`).join('');
 if(coarse){$('#hud').append($('#mo'));$('#hr').append($('#prof'))}$('#more').onclick=()=>open('pause');$('#map').onclick=()=>{$('#map').blur();petaBesar(true)};$('#mxc').onclick=$('#mxl').onclick=()=>petaBesar(false);petaMasukan();devConsole.mount();devBuilder.mount()}
function open(k){petaBesar(false);ransel(false);const d=$('#dlg'),c=$('#dc');if(document.pointerLockElement)document.exitPointerLock();
 if(k=='help')c.innerHTML=`<h2>Cara bermain</h2><ul><li>Capai puncak, ambil foto, lalu turun dan lapor di basecamp.</li><li>Berjalan, lari, dan tanjakan menguras tenaga. Tenaga hanya pulih perlahan saat duduk (R), rebahan (T), atau tidur. Bangku, balai, dan warung ada di basecamp dan pos.</li><li>Saat hujan, pakai jas hujan kelelawar (J) supaya tidak cepat kedinginan.</li><li>Minum (Q) dan makan (F) sebelum habis. Isi ulang botol kosongmu di mata air.</li><li>Setelah makan atau minum, pilih: bawa sampahnya (E) atau buang di tempat (X). Sampah yang ditinggal mengurangi nilai.</li><li>Lompati batang tumbang (Spasi), merunduk di bawah batang rendah (tahan C), dan jaga keseimbangan di jembatan (A / D).</li><li>Berhenti saat ada batu longsor, dan jangan lari di turunan yang basah.</li><li>Saat angin kencang di punggungan, tahan posisi dengan C.</li><li>Jika terjatuh, kamu bangkit di titik aman terakhir di jalur.</li><li>Tekan I untuk membuka ransel: minum, makan, dan menyalakan senter.</li><li>Peta 3D di kiri bawah menunjukkan posisimu (tanda KAMU). Tekan M atau klik peta untuk membesarkan dan memutarnya.</li><li>Kamu hanya bisa berjalan di jalur dan di area pos, camp, serta puncak.</li><li>Main bareng: buat room lalu bagikan kodenya, sampai ${SUPA?MAKS:40} orang. Enter untuk chat, tahan V untuk bicara ke orang di sekitar, tahan B untuk bicara lewat HT ke satu room, G untuk melambai.</li><li>Bawa tenda, lalu dirikan di mana saja: berdiri diam sebentar atau buka ransel, lalu pilih Dirikan. Di tanah miring, tanah di bawah tenda otomatis diratakan dengan undakan tanah. Di dalamnya ada lampu, kompor untuk memasak air, dan persediaanmu. Tidur di malam hari untuk melompat ke pagi. Bongkar tenda (X) untuk membawanya lagi.</li><li>Malam berjalan lebih lambat daripada siang. Di room, malam dilompati kalau semua pendaki tidur.</li><li>Setelah hujan, jalur dan tumbuhan tetap basah sampai 5 jam.</li><li>Pungut sampah di jalur untuk menambah nilai.</li><li>Ada rusa, monyet, ayam hutan, gagak, dan satwa lain di sepanjang jalur. Berjalanlah pelan, karena mereka kabur kalau didekati atau kamu berlari.</li><li>Kalau kondisi habis, tim SAR akan menjemputmu.</li></ul><p>Jalur dan jarak disesuaikan untuk permainan. Jangan dipakai sebagai peta pendakian sungguhan.</p><p>Model satwa dan sebagian tanaman (CC BY 4.0, diubah): aeonfitzgerald, TdoubleU8, kabage, Alexei Ostapenko, Asim3d, FourthGreen, Erina eka syaharani, Kianga, 7SkyArtist, gooseg489, Rigsters, DJMiddi. Tanaman dan batuan lain: Poly Haven dan MakeHuman (CC0). Denah basecamp Prau: © kontributor OpenStreetMap (ODbL). Rincian di assets/KREDIT.md.</p>`;
 if(k=='opt'){c.innerHTML=`<h2>Pengaturan</h2><label>Kualitas grafis (memuat ulang permainan)</label><div class="seg" id="oq">${[['low','Rendah'],['medium','Sedang'],['high','Tinggi'],['ultra','Ultra']].map(([v,n])=>`<button data-v="${v}" class="${opt.q==v?'on':''}">${n}</button>`).join('')}</div><label>Efek kamera (blur jarak jauh, kilau lensa)</label><div class="seg" id="of">${[['off','Mati'],['soft','Halus'],['cine','Sinematik']].map(([v,n])=>`<button data-v="${v}" class="${gfx.fx==v?'on':''}">${n}</button>`).join('')}</div><label>Suara</label><div class="seg" id="os"><button class="${snd.on?'on':''}">Nyala</button><button class="${snd.on?'':'on'}">Mati</button></div><label>Mikrofon di room</label><div class="seg" id="om"><button data-v="ptt" class="${opt.mic=='open'?'':'on'}">Tekan untuk bicara</button><button data-v="open" class="${opt.mic=='open'?'on':''}">Selalu terbuka</button></div><label>Suara teman</label><div class="seg" id="ov">${[[0,'Mati'],[.5,'Pelan'],[1,'Normal'],[1.8,'Keras']].map(([v,n])=>`<button data-v="${v}" class="${(opt.vv??1)==v?'on':''}">${n}</button>`).join('')}</div>`;c.querySelectorAll('#om button').forEach(b=>b.onclick=()=>{opt.mic=b.dataset.v;store.set('opt',opt);room.v.open=opt.mic=='open';if(room.v.open&&room.in)room.arm();open('opt')});c.querySelectorAll('#ov button').forEach(b=>b.onclick=()=>{opt.vv=+b.dataset.v;store.set('opt',opt);room.v.setVol(opt.vv);open('opt')});c.querySelectorAll('#oq button').forEach(b=>b.onclick=()=>{if(b.dataset.v==opt.q)return;opt.q=b.dataset.v;store.set('opt',opt);if(S.mode=='play'||S.paused)save();location.href=location.pathname+(room.on?'?room='+room.net.code:'')});c.querySelectorAll('#of button').forEach(b=>b.onclick=()=>{gfx.fx=opt.fx=b.dataset.v;store.set('opt',opt);open('opt')});c.querySelectorAll('#os button').forEach((b,i)=>b.onclick=()=>{if(snd.on==!!i)snd.toggle();open('opt')})}
 if(k=='rec'){const r=store.get('rec',{});c.innerHTML='<h2>Catatan pendakian</h2>'+(Object.keys(r).length?'<div class="kv">'+MOUNTAINS.filter(m=>r[m.id]).map(m=>`<span>Gunung ${m.name}</span><b>${fmt(r[m.id].score)} poin, ${r[m.id].dur}</b>`).join('')+'</div>':'<p>Belum ada pendakian yang selesai. Capai puncak dan lapor kembali di basecamp untuk mencatatkannya.</p>')}
 if(k=='room'||k=='peers')room.dlg(k,c);
 if(k=='developer'){
  const pane=document.createElement('section');
  c.replaceChildren(pane);
  renderDeveloperAccount(pane,store.get('name',''),()=>{room.syncDeveloperTitle();devConsole.syncAuth();devBuilder.syncAuth()});
 }
 if(k=='pause'){c.innerHTML='<h2></h2>';c.firstChild.textContent=room.in?'Menu':'Jeda'}
 d.className=k;const r=document.createElement('div');r.className='row';const bt=(t,f,cl='gh')=>{const b=document.createElement('button');b.className=cl;b.textContent=t;b.onclick=f;r.append(b)};
 if(k=='pause'){bt('Lanjutkan',()=>d.close(),'go');if(S.g?.top)bt('Fast travel ke basecamp',()=>{d.close();turunCepat()});if(room.in&&room.on)bt(`Pendaki di room (${room.n})`,()=>open('peers'));bt('Kembali ke titik aman',()=>{d.close();respawn()});bt('Pengaturan',()=>open('opt'));if(developerEnabled&&isDeveloper()){bt('Developer Console',()=>{d.close();devConsole.setOpen(true)});bt('Akun developer',()=>open('developer'))}bt('Cara bermain',()=>open('help'));bt(room.in?'Keluar dari room':'Ke menu utama',()=>{save();d.close();menuScene()})}else bt(S.mode=='play'?'Kembali':'Tutup',()=>S.mode=='play'?open('pause'):d.close(),'go');c.append(r);S.paused=S.mode=='play';if(!d.open)d.showModal();d.onclose=()=>{S.paused=false;keys.clear()}}

// ---------- permainan ----------
let vy=0,air=false,noteT=0;
function toast(t,s='',d=3.6,k=''){const e=$('#toast');e.className=k;e.textContent=t;if(s){const m=document.createElement('small');m.textContent=s;e.append(m)}e.classList.add('on');noteT=d}
function begin(sv){lepasGendong(true,true);lepasIkat(true,true);lepasTenda();padamkanApi(true);S.dt=S.tidur=false;S.devFly=false;S.cine=null;document.body.classList.remove('tenda','cine');$('#tn').hidden=true;S.mode='play';devConsole.setOpen(false);devBuilder.setOpen(false);devConsole.syncAuth();devBuilder.syncAuth();document.body.className='play';mkHiker(conf.sex);const st=W.trail[2],n=W.trail[8];S.g=sv?sv.g:{stam:100,air:100,eng:100,hot:100,hp:100,start:conf.time,el:0,top:false,photo:0,trash:0,far:0,reached:[0],slept:false,lamp:false,jaket:false,falls:0,obby:0,helped:0,coop:0,events:0,name:store.get('name','')};if(!sv)bag.kosong=bag.sampah=0;else{bag.kosong??=Math.max(0,3-bag.air);bag.sampah??=0}siapAksi();S.rid=room.on?room.rid:null;S.time=room.on?room.time():sv?sv.time:conf.time;const g=S.g;g.name=store.get('name','');g.jaket??=false;g.obby??=0;g.obbyPts??=0;g.obbyDone??=[];g.helped??=0;g.coop??=0;g.events??=0;S.evT=35+Math.random()*25;S.fogEv=0;S.onObby=-1;S.obbyPl=null;S.coy=0;if(props.obbySegs)for(const sg of props.obbySegs){sg.done=g.obbyDone.includes(sg.id);for(const cp of[sg.cpStart,sg.cpEnd])if(cp){cp.active=sg.done;cp.ring1.material=cp.active?cp.mOn:cp.mOff;cp.ring2.material=cp.active?cp.dOn:cp.dOff;cp.aura.material=cp.active?cp.aOn:cp.aOff}for(const o of sg.plats){o.fState=0;o.fT=0;o.mesh.userData.gone=false;o.mesh.visible=true;o.mesh.rotation.x=o.mesh.rotation.z=0}}let p=sv?sv.p:[st.x,st.z];if(room.on&&!sv){/* berderet di titik awal agar tidak bertumpuk */const k=room.net.id-1,a=W.trail[2+k%9],b=W.trail[4+k%9],l=Math.hypot(b.x-a.x,b.z-a.z)||1,o=((k*2)%5-2)*.5;p=[a.x-(b.z-a.z)/l*o,a.z+(b.x-a.x)/l*o]}me.pos.set(p[0],ground(...p),p[1]);me.yaw=sv?sv.yaw:Math.atan2(n.x-st.x,n.z-st.z);cam.yaw=me.yaw;cam.pitch=.10;cam.dist=4.2;cam.init=true;S.hint=W.near(p[0],p[1]).i;aturSisiObby(S.hint,sv?.sisiObby);vy=0;air=false;S.rest=false;S.wx=null;S.t=sv?sv.st:0;S.hj=sv?.hj||(room.on?hujanRoom():null);U.uWet.value=U.uPud.value=0;S.stum=0;S.down=null;S.slide=S.slip=S.brT=S.brAmt=0;const kamp=props.obbySegs.find(sg=>S.hint>=sg.ti0-1&&S.hint<=sg.ti1+1);S.safe={i:clamp(kamp?(kamp.diAkhir?kamp.ti1+2:kamp.ti0-2):S.hint,2,W.trail.length-3),d:1};S.bal=0;S.balV=0;S.wasB=false;S.gone=(g.got||[]);props.trash.forEach((o,i)=>{const h=S.gone.includes(i);o.userData.gone=h;o.visible=!h});
 $('#hud').hidden=false;$('#menu').hidden=true;veg.last.x=1e9;S.warn=S.dgT=S.dk=S.gw=S.sv=0;S.gust=0;for(const l of props.logs)l.hit=0;for(const n of props.npc)if(n.walk)n.walk.said=-99;if(!sv&&conf.time<5&&bag.lampu)g.lamp=true;if(g.mantel)me.mantel(true,true);if(g.jaket)me.jaket(true,true);S.hjT=0;if(!sv)toast(W.pos[0].name,`${g.name?g.name+', ':''}puncak menunggu di ${fmt(mt.summit)} mdpl`,5,'place');peta=new Map3D(W,props.inter.filter(i=>i.type=='spring'));buatZona();if(g.tenda){const d=g.tenda;bag.tenda=0;const t=pasangTenda({...d,y:datar(d.x,d.z,1.7)[1]+.02},true);if(Math.hypot(me.pos.x-t.x,me.pos.z-t.z)<2){me.pos.set(t.px,ground(t.px,t.pz),t.pz);me.yaw=t.yaw;cam.yaw=t.yaw+1.9}}else kirimTenda();petaBesar(false);ransel(false)}
// di room, cuaca ditentukan jam room: telusuri kapan hujan terakhir
function hujanRoom(){const s=room.sec();for(let q=0;q<1100;q+=12){if(q>s)break;const v=noise((s-q)*.0042+mt.seed,3.3)+mt.diff*.05;if(smooth(.4,.7,v)>.12){const h=maju(room.net.time0,s-q-room.net.s0);return room.time()-h<BASAH?{t:h,w:1,p:.75}:null}}return null}
const wipe=()=>store.set(S.rid?'rsave':'save',null);
function save(){if(!S.g||S.g.over)return;store.set(S.rid?'rsave':'save',{rid:S.rid||undefined,m:mt.id,bag:ak?.k==AK.pegang||ak?.k&&ak.k<=3?{...bag,...(ak.smp=='botol'?{kosong:bag.kosong+1}:{sampah:bag.sampah+1})}:bag,conf,g:S.g,time:S.time,p:[me.pos.x,me.pos.z],yaw:me.yaw,st:S.t,hj:S.hj,sisiObby:props.obbySegs.map(sg=>sg.diAkhir)})}
// ---------- makan, minum, dan sampah sendiri ----------
// ak = gerak tangan pendaki, brg = benda di tangan, lem = sampah yang dilempar; S.ef = tambahan kondisi per suap atau teguk
let ak=null,brg=null,lem=null;const NS={botol:'Botol kosong',kertas:'Bungkus nasi',plastik:'Bungkus roti'};
const lantaiSampah=(x,z)=>{for(const m of props.mata)if(Math.hypot(m.x-x,m.z-z)<.5)return m.yl-.03;return ground(x,z)};
function siapAksi(){if(room.crowd)room.crowd.lempar=lemparTeman;if(!brg){brg=new Barang;brg.g.traverse(o=>{o.updateMatrix()})}brg.sembunyi();gfx.scene.add(brg.g);ak=new Aksi(me,brg);S.isi=null;S.ef=null;S.skK=0;S.skA=false;if(lem)for(const o of lem.semua||[])o.removeFromParent();props.inter=props.inter.filter(i=>i.type!='smpku');lem=new Lempar(gfx.scene,W,lantaiSampah);lem.semua=[];for(const q of S.g.litter||=[])tandai(lem.taruh(q.k,q.p,q.q),q)}
// lemparan teman di room hanya terlihat, tidak ikut tersimpan
function lemparTeman(A,h){if(!lem||S.mode!='play')return;const v=3.2,o=lem.lepas(A.smp,A.tanganK(new T.Vector3()),new T.Vector3(Math.sin(h.yaw)*v,2.5,Math.cos(h.yaw)*v));lem.semua.push(o);(lem.tm||=[]).push(o);if(lem.tm.length>16)lem.tm.shift().removeFromParent()}
function tandai(o,q){lem.semua.push(o);props.inter.push({x:q.p[0],z:q.p[2],r:1.6,type:'smpku',o,q})}
const statRendah=v=>v<25;
const sibuk=()=>!!ak?.k&&ak.k!=AK.pegang&&ak.k!=AK.plat;
function mulai(k,o={},ef=null){if(!ak||sibuk()||S.down||S.busy||S.cine||S.photo||S.tidur||air)return false;if(ak.k==AK.pegang)simpan(true);if(S.rest?.kind=='lie'){if(S.rest.spot&&!S.dt)stand();else S.rest.kind='sit'}ak.mulai(k,o);S.ef=ef;S.skA=true;return true}
function batal(){if(!ak?.k)return;const k=ak.k;if(k==AK.pegang||k<=3)simpanDi(ak.smp);S.isi&&(S.isi.m.pot=null);S.isi=null;ak.stop()}
function simpanDi(k){k=='botol'?bag.kosong=(bag.kosong||0)+1:bag.sampah=(bag.sampah||0)+1}
function simpan(diam){const k=ak.smp;simpanDi(k);if(diam)return ak.stop();ak.mulai(AK.simpan);toast(NS[k]+' dibawa',k=='botol'?'Bisa diisi lagi di mata air':'Masuk kantong sampah di ransel',2)}
function buang(){if(ak?.k!=AK.pegang)return;ak.mulai(AK.buang)}
function kejadian(e,q){const g=S.g,k=ak.k,E=S.ef;const mulut=()=>me.b.head.localToWorld(_v.set(0,.03,.13));
 if(e=='ambil')snd.rustle(.35);else if(e=='putar')snd.tutup();else if(e=='kertas')snd.kresek(.55,1700);else if(e=='plastik'||e=='remas')snd.kresek(1,e=='remas'&&ak.smp=='kertas'?1900:4200);else if(e=='lega')snd.lega();
 else if(e=='siram'){if(k==AK.isi)snd.isiBotol(1.4);else snd.splash()}
 else if(e=='teguk'||e=='seruput'||e=='suap'||e=='gigit'){if(e=='teguk')snd.teguk();else if(e=='seruput')snd.seruput();else snd.kunyah(e=='suap'?.68:.05,ak.k==AK.gorengan);if(E){const n=teguk(k);for(const j in E)g[j]=Math.min(100,g[j]+E[j]/n)}if(e=='teguk'&&q>2||k==AK.tangan&&e=='seruput'){const m=mulut();for(let i=0;i<(k==AK.tangan?9:3);i++)nat.pt.emit(4,m.x,m.y-.03,m.z,(Math.random()-.5)*.3+Math.sin(me.yaw)*.2,-.1,(Math.random()-.5)*.3+Math.cos(me.yaw)*.2)}if(e=='gigit'||e=='suap'){const d=e=='suap'?700:60;setTimeout(()=>{if(S.mode!='play')return;const m=mulut();for(let i=0;i<(e=='suap'?3:5);i++)nat.pt.emit(3,m.x,m.y-.02,m.z,(Math.random()-.5)*.35+Math.sin(me.yaw)*.15,Math.random()*.25,(Math.random()-.5)*.35+Math.cos(me.yaw)*.15)},d)}}
 else if(e=='lepas'){const p=ak.tanganK(_v),f=[Math.sin(me.yaw),Math.cos(me.yaw)],v=2.9+Math.random()*.7,k=ak.smp;snd.noise(900,.22,.10,'bandpass');lem.lepas(k,p,new T.Vector3(f[0]*v+f[0]*me.spd,2.5,f[1]*v+f[1]*me.spd),o=>{const q={k,p:o.position.toArray().map(a=>+a.toFixed(3)),q:o.quaternion.toArray().map(a=>+a.toFixed(3))};g.litter.push(q);tandai(o,q);save()});const n=props.npc.find(n=>n.root.visible&&!n.keeper&&Math.hypot(n.pos.x-me.pos.x,n.pos.z-me.pos.z)<13);if(n)setTimeout(()=>toast('Kak, sampahnya jangan ditinggal di gunung, ya','Pendaki lain menegurmu',3.4,'warn'),900);else toast(NS[k]+' dibuang','Poinmu berkurang. Masih bisa dipungut lagi.',3,'warn')}
 else if(e=='simpan')snd.rustle(.5);
 else if(e=='selesai'){if(q<=3){if(S.dt){simpanDi(ak.smp);toast(NS[ak.smp]+' dibawa','Masuk kantong sampah di ransel',2)}else{ak.mulai(AK.pegang);S.smT=22;snd.ui()}save()}
  else if(q==AK.teh&&S.gor){S.gor=false;mulai(AK.gorengan,{},{eng:28})}
  else if(q==AK.isi){bag.air++;bag.kosong--;S.isi.n++;lanjutIsi()}else if(q==AK.tangan)lanjutIsi()}}
function lanjutIsi(){const q=S.isi;if(!q)return;q.m.pot=null;if(bag.kosong>0&&bag.air<8&&weight()+.57<=14)return void ak.mulai(AK.isi);S.isi=null;S.g.air=100;toast(q.n?'Botol terisi':'Minum sepuasnya',`${bag.air} botol berisi di ransel`,2.4);save()}
// di mata air: melangkah ke sisi kolam, berjongkok, lalu menampung aliran
function isiFrame(dt,moving){const q=S.isi;me.jong=damp(me.jong,q?1:0,q?4.5:6,dt);if(!q)return;if(moving||!ak.k){batal();return}const p=me.pos,s=q.s,d=((s.yaw-me.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;p.x=damp(p.x,s.x,6,dt);p.z=damp(p.z,s.z,6,dt);me.yaw+=d*(1-Math.exp(-6*dt));const b=ak.k==AK.isi,t=b?q.m.titik(.44):q.m.titik(.36),u=ak.t;ak.air=t.p;q.m.pot=(b?u>.98&&u<2.5:u>.55&&u<1.12||u>2.15&&u<2.72)?t:null}

const act={drink(){if(sibuk())return;if(!bag.air)return toast('Air habis',bag.kosong?`Isi ${bag.kosong} botol kosongmu di mata air`:'Cari mata air di jalur');if(S.g.air>96)return;if(mulai(AK.minum,{smp:'botol'},{air:38}))bag.air--},eat(q){if(sibuk())return;const k=q&&bag[q]?q:bag.nasi?'nasi':bag.roti?'roti':null;if(!k)return toast('Makanan habis','Hemat tenaga dan segera turun');if(S.g.eng>96)return;if(mulai(AK[k],{smp:k=='nasi'?'kertas':'plastik'},{eng:k=='nasi'?45:20,hot:6}))bag[k]--},rest(){S.rest?stand():startRest('sit',spotNear('sit'))},lie(){S.rest?.kind=='lie'?stand():startRest('lie',spotNear('lie'))},mantel(){const g=S.g;if(S.dt||S.down||S.busy||sibuk())return;if(!bag.mantel)return toast('Jas hujan tidak dibawa','Berteduh dulu di pos',2.2);if(S.rest?.kind=='lie')return toast('Bangun dulu','Jas hujan dipakai sambil duduk atau berdiri',2);g.mantel=!g.mantel;me.mantel(g.mantel);snd.rustle(1.3);setTimeout(()=>snd.rustle(.9),420);toast(g.mantel?'Jas hujan dipakai':'Jas hujan dilipat',g.mantel?'Badan dan ransel tetap kering':'Disimpan di ransel',1.8);S.tasH='';isiRansel()},
 jaket(){const g=S.g;if(S.down||S.busy||sibuk())return;if(!bag.jaket)return toast('Jaket tebal tidak dibawa','Dekati api unggun atau tenda agar hangat',2.6);if(S.rest?.kind=='lie')return toast('Bangun dulu','Jaket tebal dipakai sambil duduk atau berdiri',2);g.jaket=!g.jaket;me.jaket(g.jaket);snd.rustle(1.25);setTimeout(()=>snd.zip(g.jaket?.85:.65),g.jaket?820:180);toast(g.jaket?'Jaket tebal dipakai':'Jaket tebal dilepas',g.jaket?'Melindungi dari angin malam dan hipotermia':'Disimpan kembali ke ransel',2.2);S.tasH='';isiRansel()},
 api(){if(S.dt||S.down||S.busy||sibuk())return;if(S.api)return padamkanApi();buatApi()},
 lamp(){S.g.lamp=!S.g.lamp;snd.ui();if(S.g.lamp&&!bag.lampu)toast('Senter HP menyala','Cahayanya lemah. Headlamp tidak dibawa.',2.5)}};
// ---------- api unggun portabel & co-op ----------
const aL=new Map;
function kirimApi(){if(room.on){const a=S.api;room.net.json({t:'api',d:a&&{x:a.x,z:a.z}});S.apiW=room.net.ws}}
function buatApi(){if(onBridge(me.pos.x,me.pos.z))return toast('Tidak bisa buat api di jembatan','',2.2);if((S.wx?.r||0)>.55&&!S.roof)return toast('Hujan terlalu deras','Berteduh di tenda atau tunggu hujan mereda',2.6,'warn');const x=me.pos.x+Math.sin(me.yaw)*1.55,z=me.pos.z+Math.cos(me.yaw)*1.55,y=W.h(x,z);if(mt.lake&&Math.hypot(x-mt.lake.x,z-mt.lake.z)<mt.lake.r*1.7&&y<mt.lake.y+.35)return toast('Terlalu dekat air','',2);padamkanApi(true);const f=buatApiUnggun(props.group,A,x,y,z);props.fires.push(f);S.api=f;snd.rustle(.9);snd.noise(2400,.25,.12,'bandpass');kirimApi();toast('Api unggun menyala','Menghangatkan satu regu. Tekan E di dekat api untuk seduh minuman hangat.',3.6);S.tasH='';isiRansel()}
function padamkanApi(diam){const f=S.api;if(!f)return;S.api=null;f.o.removeFromParent();f.grp?.removeFromParent();const i=props.fires.indexOf(f);if(i>=0)props.fires.splice(i,1);kirimApi();if(!diam){snd.splash();toast('Api unggun dipadamkan','Bara sudah aman ditinggalkan',2.2);S.tasH='';isiRansel()}}
function seduhApi(){if(sibuk()||S.down||S.busy||S.dt)return;if(!bag.air)return toast('Air habis','Isi botol dulu di mata air',2.4);bag.air--;if(mulai(AK.teh,{},{hot:45,air:25,stam:15})){toast('Menyeduh minuman hangat','Menghangatkan badan di dekat api unggun',2.6);S.tasH='';isiRansel()}}
function terimaCoop(from,name,kind){if(S.mode!='play'||!S.g)return;const g=S.g;if(kind=='gendong'||kind=='dev_gendong'){if(S.dt||S.cine||S.busy||S.photo){room.on&&room.net.json({t:'coop',to:from,kind:'lepas'});return}if(S.carry)lepasGendong(true,true);if(S.tether)lepasIkat(true,true);if(S.rest)stand();if(S.down){S.down=null;me.tumble=0;$('#veil').classList.remove('on')}S.stum=S.slide=S.slip=0;air=false;vy=0;S.carry={mode:'rider',id:from,name,dev:kind=='dev_gendong'};me.noGear=true;me.noPole=true;me.setPack(false);me.seat=.48;snd.rustle(.6);return toast(kind=='dev_gendong'?`Digendong Developer ${name}`:`Digendong ${name}`,coarse?'Ketuk Turun atau Lompat untuk turun':'Tenaga & hangat pulih perlahan. Tekan Spasi atau Z untuk turun',4)}
 if(kind=='ikat'){if(S.dt||S.cine||S.busy||S.photo){room.on&&room.net.json({t:'coop',to:from,kind:'lepas_ikat'});return}if(S.carry)lepasGendong(true,true);if(S.rest)stand();if(S.down){S.down=null;me.tumble=0;$('#veil').classList.remove('on')}S.tether={mode:'tied',id:from,name,len:3.0};snd.rustle(.7);return toast(`Diikat oleh ${name}`,'Kamu ditarik mengikuti developer',3.6)}
 if(kind=='lepas_ikat'){if(S.tether&&S.tether.id==from)lepasIkat(false,false);return}
 if(kind=='lepas'||kind=='keluar'){if(S.carry&&S.carry.id==from)lepasGendong(false,false);if(kind=='keluar'&&S.tether&&S.tether.id==from)lepasIkat(false,false);return}
 if(kind=='tolong'){if(S.down){S.down=null;me.tumble=0;$('#veil').classList.remove('on')}S.stum=S.slide=S.slip=0;g.stam=clamp(g.stam+35,0,100);g.hot=clamp(g.hot+20,0,100);g.hp=clamp(g.hp+15,0,100);snd.win();toast(`${name} menolongmu!`,'Tenaga, hangat, dan kondisimu pulih',3.8)}
 else if(kind=='air'){bag.air=Math.min(8,(bag.air||0)+1);g.air=clamp(g.air+15,0,100);snd.ui();toast(`${name} memberimu 1 botol air`,'Masuk ranselmu',3.2);S.tasH='';isiRansel()}
 else if(kind=='nasi'||kind=='roti'){bag[kind]=Math.min(6,(bag[kind]||0)+1);snd.ui();toast(`${name} memberimu ${kind=='nasi'?'nasi bungkus':'roti & cokelat'}`,'Masuk ranselmu',3.2);S.tasH='';isiRansel()}}
function lepasGendong(kirim=true,diam=false){const c=S.carry;if(!c)return;S.carry=null;if(me){me.noGear=false;me.noPole=false;if(!S.rest)me.setPack(true);me.seat=0;me.sit=0;if(c.mode=='rider'){const x=me.pos.x-Math.sin(me.yaw)*.55,z=me.pos.z-Math.cos(me.yaw)*.55,gy=ground(x,z);me.pos.set(x,Math.max(gy,me.pos.y),z);air=me.pos.y>gy+.25;vy=0;S.inv=S.t+5}}if(kirim&&room.on)room.net.json({t:'coop',to:c.id,kind:'lepas'});devConsole.updateBadges();if(!diam){snd.rustle(.4);toast(c.mode=='carrier'?`Menurunkan ${c.name}`:`Turun dari gendongan ${c.name}`,'',2.2)}}
function mulaiGendong(peer,forceDev=false){if(S.carry&&!forceDev)return lepasGendong(true,false);if(S.carry&&forceDev)lepasGendong(true,true);if(!room.in)return toast('Fitur gendong untuk main bareng','Gabung atau buat room untuk menggendong teman',2.8);if(S.down||S.dt||S.cine||S.busy)return;const dev=isDeveloper();if(!dev&&S.g.stam<12)return toast('Tenaga terlalu tipis','Istirahat dulu sebelum menggendong teman',2.6,'warn');const p=peer||room.crowd?.near?.find(q=>q.on&&Math.hypot(q.h.pos.x-me.pos.x,q.h.pos.z-me.pos.z)<(dev?6.5:3.4));if(!p)return toast('Tidak ada teman di dekatmu','Dekati teman satu room lalu tekan Z untuk menggendong',2.8);if(S.tether?.id==p.id)lepasIkat(true,true);if(S.rest)stand();S.carry={mode:'carrier',id:p.id,name:p.name,dev};me.noGear=true;me.noPole=true;me.setPack(false);room.net.json({t:'coop',to:p.id,kind:dev?'dev_gendong':'gendong'});if(S.t-(S.carPtsT||-99)>15){S.carPtsT=S.t;S.g.coop=(S.g.coop||0)+1}snd.rustle(.7);devConsole.updateBadges();toast(`Menggendong ${p.name}`,dev?'Bisa langsung aktifkan mode terbang! Tekan Z/X untuk menurunkan':(coarse?'Ketuk Turunkan untuk melepas':'Tekan Z atau X untuk menurunkan (+35 poin co-op)'),3.6)}
function lepasIkat(kirim=true,diam=false){const t=S.tether;if(!t)return;S.tether=null;if(t.mode=='tied'){S.inv=S.t+4;vy=0}if(kirim&&room.on)room.net.json({t:'coop',to:t.id,kind:'lepas_ikat'});devConsole.updateBadges();if(!diam){snd.rustle(.4);toast(t.mode=='puller'?`Melepas ikatan ${t.name}`:`Ikatan dari ${t.name} dilepas`,'',2.2)}}
function mulaiIkat(peer){if(!isDeveloper())return;if(!room.in)return toast('Fitur ikat butuh room main bareng','',2.6);if(S.tether){if(!peer||S.tether.id==peer.id)return lepasIkat(true,false);lepasIkat(true,true)}const p=peer||room.crowd?.near?.find(q=>q.on&&Math.hypot(q.h.pos.x-me.pos.x,q.h.pos.z-me.pos.z)<14);if(!p)return toast('Pilih pemain di Dev Console atau dekati pemain','',2.6);if(S.carry?.id==p.id)lepasGendong(true,true);S.tether={mode:'puller',id:p.id,name:p.name,len:3.0};room.net.json({t:'coop',to:p.id,kind:'ikat'});snd.rustle(.7);devConsole.updateBadges();toast(`Mengikat ${p.name}`,'Pemain akan tertarik mengikutimu saat berjalan maupun terbang',3.4)}
function kirimCoop(p,kind){if(!room.in||!p)return;if(kind=='tolong'){room.net.json({t:'coop',to:p.id,kind:'tolong'});me.waveT=1.6;S.g.coop=(S.g.coop||0)+1;S.g.stam=clamp(S.g.stam+8,0,100);snd.win();return toast(`Menolong ${p.name}`,'Kerja sama tim! +35 poin',3)}
 if(kind=='air'){if(!bag.air)return toast('Air di ranselmu habis','',2.2);bag.air--;room.net.json({t:'coop',to:p.id,kind:'air'});S.g.coop=(S.g.coop||0)+1;snd.rustle(.5);S.tasH='';isiRansel();return toast(`Berbagi air ke ${p.name}`,`Sisa ${bag.air} botol. +35 poin`,2.8)}
 const mk=bag.nasi?'nasi':bag.roti?'roti':null;if(!mk)return toast('Makanan di ranselmu habis','',2.2);bag[mk]--;room.net.json({t:'coop',to:p.id,kind:mk});S.g.coop=(S.g.coop||0)+1;snd.rustle(.5);S.tasH='';isiRansel();toast(`Berbagi ${mk=='nasi'?'nasi':'roti'} ke ${p.name}`,'Kerja sama tim! +35 poin',2.8)}
// ---------- tenda ----------
// S.tn = tenda yang berdiri {x,z,y,yaw,o,isi}; S.dt = sedang di dalam; S.cine = sinema masuk
const DARI=(t,a,y,b)=>{const c=Math.cos(t.yaw),s=Math.sin(t.yaw);return[t.x+a*c+b*s,t.y+y,t.z-a*s+b*c]};
const posTenda=p=>W.pos.find(q=>(q.type=='pos'||q.type=='camp')&&Math.hypot(q.x-p.x,q.z-p.z)<(q.type=='camp'?24:15));
const datar=(x,z,R)=>{let a=1e9,b=-1e9;for(let k=0;k<13;k++){const q=k*.5236,r=k==12?0:k%2?R:R*.7,h=W.h(x+Math.cos(q)*r,z+Math.sin(q)*r);a=Math.min(a,h);b=Math.max(b,h)}const d=b-a,h0=W.h(x,z);return[d,d>.14?Math.max(h0,lerp(a,b,.58)):b]};
// cari tempat datar terdekat yang tidak menutup jalur, bangunan, api unggun, atau pohon
function cariTempat(){const p=me.pos,ob=[];/* papan, tiang, batu hias */props.group.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh)return;const x=o.matrixWorld.elements[12],z=o.matrixWorld.elements[14];if(Math.hypot(x-p.x,z-p.z)<13)ob.push([x,z])});const lk=mt.lake,br=W.bridge,jauh=(L,x,z,r)=>L.every(q=>Math.hypot(q.x-x,q.z-z)>r+Math.max(q.hw||0,q.hd||0)),dk=L=>L.filter(q=>Math.hypot(q.x-p.x,q.z-p.z)<24),A_=[[dk(props.plats),2.3],[dk(props.walls),2.3],[dk(props.roofs),1.9],[dk(props.fires),2.9],[dk(props.tents.map(t=>t.position)),2.9],[dk(props.logs),3.4],[dk(props.inter.filter(i=>i.type!='camp'&&i.type!='top')),2.1],[props.npc.filter(o=>!o.walk).map(o=>o.pos),2.2],[S.tL||[],3.3]];
 /* tiga kali cari: tempat yang lapang dulu, lalu yang makin sempit dan miring */
 for(const sempit of[0,1,2]){let best=null,be=1e9;for(let R=2.4;R<(sempit?12.5:9);R+=.8)for(let k=0;k<16;k++){const a=me.yaw+(k%2?1:-1)*Math.ceil(k/2)*.3927,x=p.x+Math.sin(a)*R,z=p.z+Math.cos(a)*R,n=W.near(x,z,S.hint);if(n.dist<(sempit?1.9:2.7)||n.dist>15)continue;const[d,h]=datar(x,z,1.7);if(d>[1.05,1.7,2.4][sempit])continue;const e=d*5+R*.35+Math.abs(k/16)*.8+Math.max(0,2.7-n.dist)*2;if(e>=be)continue;if(lk&&W.h(x,z)<lk.y+.3&&Math.hypot(x-lk.x,z-lk.z)<lk.r*1.8)continue;if(br&&Math.hypot(x-br.x,z-br.z)<br.L+5)continue;if(props.ramai?.gulud&&[[0,0],[1.5,0],[-1.5,0],[0,1.5],[0,-1.5]].some(q=>props.ramai.gulud(x+q[0],z+q[1])>.01))continue;
  if(A_.some(([L,r])=>!jauh(L,x,z,r-sempit*.3)))continue;if(ob.some(q=>Math.hypot(q[0]-x,q[1]-z)<2.15-sempit*.25))continue;const c={x,z};if(veg.collide(c,1.6-sempit*.2))continue;
  /* pintu menghadap jalur, kecuali tanah di depannya jauh lebih rendah atau lebih tinggi daripada lantai */const t=W.trail[n.i],y0=Math.atan2(t.x-x,t.z-z);let yaw=y0,by=1e9;for(let j=0;j<12;j++){const w=j*.5236,y=y0+w,q=h-W.h(x+Math.sin(y)*2.05,z+Math.cos(y)*2.05),s=Math.max(0,Math.abs(q)-.30)*3+(1-Math.cos(w))*.35;if(s<by){by=s;yaw=y}}best={x,z,y:h+.02,yaw};be=e}if(best)return best}return null}
// perataan tanah dan undakan tanah bertingkat di bawah tenda bila tanahnya miring
function pasangAlas(t){const o=alasTenda(t,(x,z)=>W.h(x,z));if(o)props.group.add(o);return o}
function pasangTenda(d,cepat){lepasTenda();const o=tendaLuar(JACKETS[conf.col??0]),t=S.tn={x:d.x,z:d.z,y:d.y,yaw:d.yaw,l:d.l?1:0,o,isi:isiTenda(),k:cepat?1:0,b:0,masak:d.masak||0};o.add(t.isi.g);o.position.set(t.x,t.y,t.z);o.rotation.y=t.yaw;props.group.add(o);t.pulih=ratakanTanahTenda(W,t);t.al=pasangAlas(t);const c=Math.cos(t.yaw),s=Math.sin(t.yaw),b={x:t.x,z:t.z,c,s,tenda:1};t.reg=[[props.roofs,{...b,yaw:t.yaw,hw:1.25,hd:1.08,y:t.y+1.25}],[props.plats,{...b,hw:1.35,hd:1.12,y:t.y+TD.lantai}],[props.walls,{...b,hw:1.32,hd:1.12,y0:t.y-.4,h:2,low:true}]];for(const[L,q]of t.reg)L.push(q);const e=DARI(t,0,0,2.05);t.px=e[0];t.pz=e[2];S.g.tenda={x:t.x,z:t.z,y:t.y,yaw:t.yaw,l:t.l};buatZona();veg.last.x=1e9;kirimTenda();return t}
function lepasTenda(){const t=S.tn;if(!t)return;S.tn=null;S.dt=false;props.group.remove(t.o);t.al?.removeFromParent();t.pulih?.();for(const[L,q]of t.reg){const i=L.indexOf(q);if(i>=0)L.splice(i,1)}if(S.g)S.g.tenda=null;buatZona();veg.last.x=1e9;kirimTenda()}
function kirimTenda(){if(room.on){const t=S.tn;room.net.json({t:'tenda',d:t&&{x:t.x,z:t.z,yaw:t.yaw,l:t.l}});S.tnW=room.net.ws}}
function dirikan(){if(S.tn)return toast('Tendamu sudah berdiri','Bongkar dulu untuk memindahkannya',2.4);if(!bag.tenda)return toast('Tenda tidak dibawa','',2);if(onBridge(me.pos.x,me.pos.z))return toast('Tidak bisa di atas jembatan','Menyeberang dulu, lalu dirikan tenda',2.6);if(S.rest)stand();const d=cariTempat();if(!d)return toast('Tidak cukup ruang di sini','Terhalang pohon, bangunan, atau tebing. Geser sedikit lalu coba lagi',3);ransel(false);bag.tenda=0;pasangTenda(d);snd.rustle(1.2);snd.zip(.5);setTimeout(()=>snd.rustle(1),450);toast('Tenda berdiri',coarse?'Mendekat ke pintunya untuk masuk':'Tekan E di pintunya untuk masuk',3.4);save()}
function bongkar(){if(!S.tn||S.busy)return;if(S.dt)return keluarTenda(true);lepasTenda();bag.tenda=1;snd.rustle(1.3);snd.zip(.4);toast('Tenda dilipat','Masuk kembali ke ransel',2.4);save()}
const diKubah=(t,x,y,z)=>{const dx=x-t.x,dz=z-t.z;if(dx*dx+dz*dz>4.5)return false;const c=Math.cos(t.yaw),s=Math.sin(t.yaw),a=(dx*c-dz*s)/(TD.A+.2),b=(dx*s+dz*c)/(TD.B+.2),R=Math.pow(a**4+b**4,.25);return R<1&&y-t.y<tinggi(R,0)+.25};
const PLD=[-.12,.02+TD.lantai+TD.kasur,-.42];
function masukTenda(){const t=S.tn;if(!t||S.busy||S.dt)return;if(S.carry)lepasGendong(true,true);if(ak.k)batal();ransel(false);petaBesar(false);if(document.pointerLockElement)document.exitPointerLock();keys.clear();S.busy=true;if(S.g.mantel){S.g.mantel=false;me.mantel(false)}const p=me.pos,lok=v=>{const c=Math.cos(t.yaw),s=Math.sin(t.yaw),dx=v.x-t.x,dz=v.z-t.z;return[dx*c-dz*s,v.y-t.y,dx*s+dz*c]};S.cine={t:0,h0:lok(p),y0:me.yaw,c0:lok(gfx.cam.position),l0:lok(cam.t||p),f0:gfx.cam.fov};document.body.classList.add('cine');snd.rustle(.5)}
// titik kamera di dalam: mengitari isi tenda, tidak pernah menembus kain
function kamDalam(yaw,pit){const s=Math.sin(yaw),c=Math.cos(yaw),q=.70*Math.pow(Math.abs(s)**4+Math.abs(c)**4,-.25);return[[s*q*TD.A,clamp(.92+(pit-.12)*.6,.62,1.12),c*q*TD.B],[-.10+s*.02,clamp(.50-(pit-.12)*.7,.1,1.1),-.12+c*.02]]}
const KY=.62,KP=.12;
function tandaDalam(){const t=S.tn;S.dt=true;S.busy=false;S.ky=KY;S.kp=KP;document.body.classList.add('tenda');S.tdH='';panelTenda();save()}
function sinema(dt){me.noPole=S.cine.t>1.6;const C=S.cine,t=S.tn,a=C.t;C.t+=dt;const b=C.t,at=(q,f)=>{if(a<q&&b>=q)f()};at(.55,()=>snd.zip(.75));at(1.5,()=>snd.rustle(.6));at(3.5,()=>{if(U.uNight.value>.4||(S.wx?.r||0)>.1)snd.zip(.7)});
 const s=(x,y)=>smooth(x,y,b),L=(u,v,k)=>u.map((q,i)=>lerp(q,v[i],k));let h=L([C.h0[0],0,C.h0[2]],[0,0,1.95],s(0,1.0));h=L(h,[0,0,.95],s(1.05,2.0));h=L(h,[PLD[0],0,PLD[2]],s(1.8,2.9));const w=DARI(t,h[0],0,h[2]),p=me.pos,v=Math.hypot(w[0]-p.x,w[2]-p.z)/Math.max(dt,.004);p.x=w[0];p.z=w[2];me.spd=damp(me.spd,b<2.9?Math.min(2,v):0,10,dt);const g0=ground(p.x,p.z);
 const yw=b<2.6?t.yaw+Math.PI:t.yaw,ds=((yw-me.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;me.yaw+=ds*(1-Math.exp(-(b<2.6?6:5)*dt));me.duck=damp(me.duck,b>.8&&b<2.7?1:0,6,dt);if(b>2.75&&!S.rest){me.setPack(false);me.noGear=true;me.gear.visible=false;const d=DARI(t,...PLD),e=[t.px,0,t.pz];S.rest={kind:'sit',spot:{x:d[0],y:d[1],z:d[2],yaw:t.yaw,ex:e[0],ez:e[2],taken:true}}}
 p.y=damp(p.y,S.rest?S.rest.spot.y:g0,12,dt);me.sit=damp(me.sit,S.rest?1:0,4.5,dt);me.air=me.lean=me.brace=me.roll=0;
 if(b>=4.7){S.cine=null;document.body.classList.remove('cine');cam.init=true;tandaDalam()}}
function kamSinema(c){const C=S.cine,t=S.tn,b=C.t,K=[[0,C.c0,C.l0,C.f0],[1.25,[1.75,1.05,3.55],[0,.75,.9],48],[2.5,[.42,.92,2.35],[0,.66,0],52],[3.35,[.20,.80,1.15],[-.05,.6,-.45],62],[4.7,...kamDalam(KY,KP),74]];let i=0;while(i<K.length-2&&b>K[i+1][0])i++;const A=K[i],B=K[i+1],h=B[0]-A[0],u=clamp((b-A[0])/h),T0=(k,j)=>{const a=K[Math.max(0,k-1)],z=K[Math.min(K.length-1,k+1)];return k==0||k==K.length-1?0*j:1/(z[0]-a[0])},her=(g)=>{const f=(k)=>g(K[k]),p=f(i),q=f(i+1),m0=i==0?0:(f(i+1)-f(i-1))*T0(i,1)*h,m1=i+1==K.length-1?0:(f(i+2)-f(i))*T0(i+1,1)*h,u2=u*u,u3=u2*u;return(2*u3-3*u2+1)*p+(u3-2*u2+u)*m0+(3*u2-2*u3)*q+(u3-u2)*m1};
 const P=[0,1,2].map(j=>her(k=>k[1][j])),Q=[0,1,2].map(j=>her(k=>k[2][j]));c.position.set(...DARI(t,...P));if(P[2]>1.6)c.position.y=Math.max(c.position.y,ground(c.position.x,c.position.z)+.35);c.lookAt(...DARI(t,...Q));c.fov=her(k=>k[3]);c.updateProjectionMatrix();cam.pos.copy(c.position)}
async function gelap(f,a=480,b=250){S.busy=true;$('#veil').classList.add('on');await new Promise(r=>setTimeout(r,a+250));try{await f()}finally{await new Promise(r=>setTimeout(r,b));$('#veil').classList.remove('on');S.busy=false}}
async function keluarTenda(lipat){const t=S.tn;if(!S.dt||S.busy)return;if(S.tidur)return bangun();snd.zip(.7);await gelap(()=>{if(S.tn!=t||S.mode!='play')return;luar();if(lipat){lepasTenda();bag.tenda=1;snd.rustle(1.2)}me.yaw=t.yaw;cam.yaw=t.yaw+1.9;cam.pitch=.1;cam.init=true});if(S.mode!='play')return;if(lipat)toast('Tenda dilipat','Masuk kembali ke ransel',2.4);save()}
function luar(){S.dt=false;S.tidur=false;S.cine=null;document.body.classList.remove('tenda','cine');me.noGear=me.noPole=false;stand();me.sit=me.lie=0}
// tidur: sendirian langsung ke fajar; di room menunggu semua pendaki ikut tidur
async function tidur(){if(S.tidur)return bangun();if(!S.dt||S.busy)return;const h=sampaiPagi(S.time);S.tidur=true;S.rest.kind='lie';if(room.on){room.net.json({t:'zz',on:true});if(!h)toast('Istirahat','Siang hari waktu room tetap berjalan',2.6);return}S.busy=true;S.tdH='';await new Promise(r=>setTimeout(r,1900));if(S.mode!='play'||!S.dt)return S.busy=false;await malamLewat(h||2)}
function bangun(){if(!S.tidur)return;S.tidur=false;if(S.rest)S.rest.kind='sit';if(room.on)room.net.json({t:'zz',on:false})}
async function malamLewat(h,rm){await gelap(async()=>{if(S.mode!='play'||!S.dt)return;const g=S.g;if(!rm)S.time+=h;g.el+=h;g.stam=Math.min(100,g.stam+h*12);g.hp=Math.min(100,g.hp+h*6);g.hot=100;g.eng=Math.max(12,g.eng-h*2);g.air=Math.max(12,g.air-h*1.8);g.slept=true;if(!rm){S.fw=-.6;clearTimeout(S.fwT);S.fwT=setTimeout(()=>S.fw=null,60000)}S.tidur=false;S.rest.kind='sit';me.lie=0;me.sit=1;S.tn.l=0;S.pagi=S.t;await new Promise(r=>setTimeout(r,500));skyF=0;applySun(true)},900,900);if(S.mode!='play'||!S.dt)return;save();toast(`Pukul ${hhmm(S.time)}`,h>2?'Selamat pagi. Tenagamu pulih.':'Badan sedikit lebih segar',4);const c=S.time%24;if(c>4.5&&c<8)snd.start(),[0,900,2100].forEach(k=>setTimeout(()=>snd.c&&snd.bird(),k))}
function masak(){const t=S.tn;if(!S.dt||S.busy||S.tidur)return;if(t.masak>=1){if(!mulai(AK.teh,{},{hot:40,air:30,eng:8}))return;S.gor=false;t.masak=0}else if(!t.masak){if(!bag.air)return toast('Tidak ada air untuk dimasak','Isi botol di mata air',2.6);bag.air--;t.masak=.001;snd.noise(3200,.35,.25,'highpass');toast('Memasak air',`Sisa ${bag.air} botol`,2)}S.tdH=''}
function lampuTenda(){const t=S.tn;t.l=t.l?0:1;S.g.tenda.l=t.l;snd.ui();kirimTenda();S.tdH=''}
const IKT={l:'<path d="M9 4h6M12 2v2M8 8h8l-1 9H9zM7 17h10M12 10v4"/>',k:'<path d="M5 9h14l-1 6H6zM3 11h2M12 21c-1.600 0-2.500-1-2.500-2.200 0-1 1-1.600 2.500-2.800 1.500 1.200 2.500 1.800 2.500 2.800C14.500 20 13.600 21 12 21zM9 6c0-1.500 1-1.500 1-3M14 6c0-1.500 1-1.500 1-3"/>',i:'<path d="M7 9a5 5 0 0 1 10 0v11H7zM9.500 5V3h5v2M7 13H5v5h2M17 13h2v5h-2M10 14h4"/>',t:'<path d="M19 14.500A7.500 7.500 0 0 1 9.500 5a7.500 7.500 0 1 0 9.500 9.500zM15 4h4l-4 4h4"/>',e:'<path d="M13 5H6v14h7M10 12h10M16.500 8.500L20 12l-3.500 3.500"/>',x:'<path d="M3 19L12 5l9 14zM12 5v14M8 19l4-6 4 6"/>'};
function panelTenda(){const o=$('#tn');if(o.hidden!=!S.dt)o.hidden=!S.dt;if(!S.dt)return;const t=S.tn,m=t.masak,zz=S.tidur,B=[['l',t.l?'Matikan lampu':'Nyalakan lampu','L'],['k',m>=1?'Minum teh hangat':m?`Memasak ${Math.round(m*100)}%`:'Masak air','K',m>0&&m<1],['i','Persediaan','I'],['t',zz?'Bangun':sampaiPagi(S.time)?'Tidur sampai pagi':'Tidur siang','T'],['e','Keluar','E'],['x','Bongkar tenda','X']],h=B.map(([k,n,c,d])=>`<button data-t="${k}"${d||S.busy?' disabled':''}${k=='k'&&m>=1?' class="ok"':''}><svg viewBox="0 0 24 24" aria-hidden="true">${IKT[k]}</svg><span>${n}</span><kbd>${c}</kbd></button>`).join('');if(h!=S.tdH)o.innerHTML=S.tdH=h}
const aksiTenda=k=>({l:lampuTenda,k:masak,i:()=>ransel(!S.tas),t:tidur,e:()=>keluarTenda(),x:()=>keluarTenda(true)})[k]?.();
$('#tn').onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled){snd.start();b.blur();aksiTenda(b.dataset.t)}};
// keadaan tubuh selama di tenda: hangat, tenaga pulih pelan
function diTenda(dt){const g=S.g,r=S.rest,lie=r.kind=='lie',p=me.pos,h=maju(S.time,dt)-S.time;S.time+=h;g.el+=h;const t=S.tn,q=lie?DARI(t,.05,PLD[1]-.055,-.52):DARI(t,...PLD);r.spot.x=q[0];r.spot.z=q[2];p.x=damp(p.x,q[0],4,dt);p.z=damp(p.z,q[2],4,dt);p.y=damp(p.y,q[1],6,dt);const yw=t.yaw+(lie?-Math.PI/2:0),d=((yw-me.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;me.yaw+=d*(1-Math.exp(-4*dt));me.tilt=0;me.spd=0;me.sit=damp(me.sit,lie?0:1,4,dt);me.lie=damp(me.lie,lie?1:0,3,dt);me.duck=damp(me.duck,0,6,dt);
 pulih(dt,lie?1.1:.7);g.air=clamp(g.air-dt*.02,0,100);g.eng=clamp(g.eng-dt*.02,0,100);g.hot=clamp(g.hot+dt*.5,0,100);if(g.air>0&&g.eng>0)g.hp=clamp(g.hp+dt*.3,0,100);S.sv=(S.sv||0)+dt;if(S.sv>12){S.sv=0;save()}}
// tenaga hanya kembali saat duduk, rebahan, atau tidur; lebih lambat bila lapar atau haus
function pulih(dt,v){const g=S.g;g.stam=clamp(g.stam+dt*v*(g.eng>10&&g.air>10?1:.4),0,100)}
const tL=new Map,hapusTL=i=>{const q=tL.get(i),k=q.L.indexOf(q.w);if(k>=0)q.L.splice(k,1);q.o.removeFromParent();q.al?.removeFromParent();if(q.W==W)q.pulih?.();tL.delete(i);veg.last.x=1e9};let tLt=0;
function tendaFrame(dt){const t=S.mode=='play'?S.tn:null,nt=U.uNight.value,siang=clamp(1-nt)*(1-(S.wx?.c||0)*.45);
 if(t){t.k=damp(t.k,1,3.2,dt);const k=t.k;t.o.scale.set(lerp(.55,1,k),Math.max(.04,k),lerp(.55,1,k));const mlm=nt>.4||(S.wx?.r||0)>.1,tb=S.cine?(S.cine.t>.55&&(S.cine.t<3.5||!mlm)?1:0):S.dt?(mlm||S.tidur?0:1):0;t.b+=clamp(tb-t.b,-dt*1.35,dt*1.35);const D=t.o.userData;D.buka.value=t.b;D.gulung.visible=t.b>.5;D.m.emissiveIntensity=t.l?.03+.26*nt:0;const I=t.isi,dk=S.dt||S.cine||Math.hypot(t.x-cam.pos.x,t.z-cam.pos.z)<14;I.g.visible=dk&&(t.b>.02||S.dt||!t.siap);t.siap=t.siap||t.k>.3&&I.g.visible;/* bahan disiapkan saat tenda didirikan */
  if(I.g.visible){I.lampu.emissiveIntensity=t.l?7:0;I.gantung.rotation.z=Math.sin(S.t*1.1)*.03;const v=bag.air+(t.masak>0?0:0);I.botol.forEach((o,i)=>o.visible=i<v);I.nasi.forEach((o,i)=>o.visible=i<bag.nasi);I.roti.forEach((o,i)=>o.visible=i<bag.roti);I.p3k.visible=!!bag.p3k;I.airPanci.visible=t.masak>0;const f=t.masak>0&&t.masak<1?1:0;I.api.value=damp(I.api.value,f,7,dt);I.apiO.visible=I.api.value>.02;I.uap.value=damp(I.uap.value,t.masak>.55?smooth(.55,1,t.masak):0,1.5,dt);I.uapO.visible=I.uap.value>.02;
   if(!I.tas&&me.gear){const q=me.gear.clone();q.position.set(1.12,-.90+TD.lantai,-.16);q.rotation.set(0,-.5,0);I.g.add(q);I.tas=q}if(I.tas)I.tas.visible=!!S.rest}
  cahayaDalam(JACKETS[conf.col??0],siang,t.b);if(t.masak>0&&t.masak<1&&!S.paused){t.masak=Math.min(1,t.masak+dt/16);if(Math.random()<dt*(4+t.masak*14))snd.didih(.25+t.masak);if(t.masak>=1){S.tdH='';toast('Air mendidih','Teh hangat siap diminum',2.6)}}
  if(S.tnJ!==undefined||1){const d=Math.hypot(t.x-me.pos.x,t.z-me.pos.z);if(d>45&&!t.j){t.j=1;toast('Tendamu masih berdiri','Kembali untuk membongkarnya kalau tidak dipakai lagi',4)}else if(d<20)t.j=0}}
 // tenda & api unggun teman satu room
 if((tLt-=dt)<0){tLt=.4;if(room.on&&S.mode=='play'&&S.tnW!=room.net.ws)kirimTenda();if(room.on&&S.mode=='play'&&S.apiW!=room.net.ws)kirimApi();const ada=new Set,adaA=new Set;if(room.in)for(const p of room.net.ps.values()){const fa=p.api;if(fa){adaA.add(p.id);const ak_=fa.x+','+fa.z;let qa=aL.get(p.id);if(qa&&(qa.k!=ak_||qa.W!=W)){qa.f.o.removeFromParent();qa.f.grp?.removeFromParent();const ix=props.fires.indexOf(qa.f);if(ix>=0)props.fires.splice(ix,1);aL.delete(p.id);qa=null}if(!qa){const f=buatApiUnggun(props.group,A,fa.x,W.h(fa.x,fa.z),fa.z);props.fires.push(f);aL.set(p.id,{k:ak_,W,f})}}const d=p.tenda;if(!d)continue;ada.add(p.id);const k=[d.x,d.z,d.yaw,p.col].join();let q=tL.get(p.id);if(q&&(q.k!=k||q.W!=W)){hapusTL(p.id);q=null}if(!q){const o=tendaLuar(JACKETS[p.col||0]),yT=datar(d.x,d.z,1.7)[1]+.02,td={x:d.x,z:d.z,y:yT,yaw:d.yaw};o.position.set(d.x,yT,d.z);o.rotation.y=d.yaw;props.group.add(o);const pulih=ratakanTanahTenda(W,td),al=pasangAlas(td);const w={x:d.x,z:d.z,c:Math.cos(d.yaw),s:Math.sin(d.yaw),hw:1.32,hd:1.12,y0:yT-.4,h:2,low:true};props.walls.push(w);tL.set(p.id,q={o,al,pulih,k,W,w,L:props.walls,x:d.x,z:d.z,y:yT,yaw:d.yaw});o.userData.gulung.visible=false;veg.last.x=1e9}q.l=d.l}for(const[i,qa]of aL)if(!adaA.has(i)){qa.f.o.removeFromParent();qa.f.grp?.removeFromParent();const ix=props.fires.indexOf(qa.f);if(ix>=0)props.fires.splice(ix,1);aL.delete(i)}for(const[i,q]of tL)if(!ada.has(i))hapusTL(i);S.tL=[...tL.values()];const L=[...(t?[t]:[]),...S.tL].sort((a,b)=>Math.hypot(a.x-cam.pos.x,a.z-cam.pos.z)-Math.hypot(b.x-cam.pos.x,b.z-cam.pos.z));{const q=L.map(a=>a.x+','+a.z).join();if(q!=W.tq){W.tq=q;W.tenda=L.slice();veg.last.x=1e9}}U.uTen.value.forEach((v,i)=>L[i]?v.set(L[i].x,L[i].z,L[i].al?2.55:1.95):v.set(0,0,-1))}
 for(const q of S.tL||[])q.o.userData.m.emissiveIntensity=(q.l?.26:.05)*nt;nat.dr.visible=!props.roofs.length||!t||Math.hypot(U.uRoof.value.x-t.x,U.uRoof.value.z-t.z)>.01}
// ---------- istirahat, jatuh, dan titik aman ----------
function spotNear(k){let b=null,bd=k=='lie'?2.4:1.7;for(const i of props.inter)if(i.type==k&&!i.spot.taken&&!room.taken(i.spot)){const d=Math.hypot(i.x-me.pos.x,i.z-me.pos.z);if(d<bd){bd=d;b=i.spot}}return b}
function startRest(kind,spot){if(air||S.down||S.busy||onBridge(me.pos.x,me.pos.z))return;if(S.carry)lepasGendong(true,true);if(!spot&&kind=='lie'){const n=W.normal(me.pos.x,me.pos.z,_n);if(n[1]<.94)return toast('Tanahnya terlalu miring','Cari tempat datar atau balai di pos',2.4)}S.rest={kind,spot};me.spd=0;me.tilt=spot?0:tiltAt(me.pos);const g=me.gear;if(spot){me.pos.set(spot.x,spot.y,spot.z);me.yaw=spot.yaw;cam.yaw=spot.yaw+Math.PI-.75;cam.pitch=kind=='lie'?.42:.16}me.seat=kind=='sit'&&spot?spot.seat:0;me.setPack(false);{const lx=kind=='lie'?(spot?.25:.75):.52,lz=kind=='lie'?(spot?1.5:-.3):.2,c=Math.cos(me.yaw),s=Math.sin(me.yaw),y=ground(me.pos.x+lx*c+lz*s,me.pos.z-lx*s+lz*c);g.position.set(lx,(y-me.pos.y)-.90,lz)}
 toast(kind=='lie'?'Rebahan':spot?'Duduk di bangku':'Beristirahat',(S.roof?'Teduh dari hujan dan angin. ':'')+(coarse?'Gerakkan tuas untuk berdiri':'Tekan tombol gerak untuk berdiri'),2.6)}
function stand(){const q=S.rest?.spot;S.rest=false;me.setPack(true);if(q){me.pos.x=q.ex;me.pos.z=q.ez;me.pos.y=ground(q.ex,q.ez)}me.seat=0;me.sit*=.6;me.lie*=.5;if(S.mode=='play')snd.rustle(.4)}
function respawn(){batal();if(S.dt||S.cine){S.busy=false;luar()}const q=S.safe,p=W.trail[q.i],n=W.trail[clamp(q.i+q.d*4,0,W.trail.length-1)];if(S.rest)stand();S.onObby=-1;S.obbyPl=null;for(const sg of props.obbySegs)sg.pijakan=null;me.pos.set(p.x,ground(p.x,p.z),p.z);me.yaw=cam.yaw=Math.atan2(n.x-p.x,n.z-p.z);cam.pitch=.1;cam.init=true;S.hint=q.i;me.tumble=0;me.spd=0;vy=0;air=false;S.down=null;S.slide=S.slip=S.stum=0;S.wasB=false;$('#bal').hidden=true;me.roll=0;me.bal=0;veg.last.x=1e9;S.inv=S.t+4;save()}
// jatuh berat: tersungkur, layar meredup, lalu bangkit di titik aman
function fallBig(t,d=12){if(S.down||S.t<(S.inv||0))return;if(S.carry)lepasGendong(true,true);batal();const g=S.g;if(S.rest)stand();S.down={t:0,vx:Math.sin(me.yaw)*Math.min(3,me.spd+1),vz:Math.cos(me.yaw)*Math.min(3,me.spd+1),s:0};g.hp=Math.max(Math.min(g.hp,14),g.hp-(bag.p3k?d*.6:d));g.falls++;me.spd=0;air=false;snd.thud();snd.rustle();const p=me.pos;nat.burst(U.uWet.value>.4?0:2,p.x,p.y+.1,p.z,U.uWet.value>.4?22:7,1.6,1.5,.4);toast(t,bag.p3k?'P3K mengurangi cedera':'Kondisimu menurun',2,'warn')}
// kemiringan tanah searah hadap, agar badan rebah mengikuti lereng
function tiltAt(p){const x=Math.sin(me.yaw)*.7,z=Math.cos(me.yaw)*.7;return Math.atan((ground(p.x+x,p.z+z)-ground(p.x-x,p.z-z))/1.4)}
function downStep(dt){const q=S.down,p=me.pos;q.t+=dt;const n=W.normal(p.x,p.z,_n),k=Math.exp(-1.6*dt);q.vx=q.vx*k+n[0]*5*dt;q.vz=q.vz*k+n[2]*5*dt;if(!q.s){p.x+=q.vx*dt;p.z+=q.vz*dt;dinding(p,S.hint);p.y=damp(p.y,W.h(p.x,p.z),14,dt)}me.tilt=tiltAt(p);me.tumble=damp(me.tumble,1,7,dt);me.air=damp(me.air,0,9,dt);me.sit=me.lie=0;S.time=maju(S.time,dt);if(q.t>1.25&&!q.s){q.s=1;$('#veil').classList.add('on')}if(q.t>2.1){const hp=S.g.hp;respawn();$('#veil').classList.remove('on');toast('Bangkit di titik aman',`Kondisi ${Math.round(hp)}%. Lanjutkan pelan-pelan.`,3)}}
function near(){if(S.down||S.dt||S.cine)return null;if(S.carry?.mode=='rider')return{type:'turunGendong',name:S.carry.name};if(ak?.k==AK.pegang)return SMP;if(ak?.k&&ak.k!=AK.plat)return null;if(S.rest)return null;const pr=t=>['trash','smpku','spring','sit','lie','warung','loket','plat','turun','bantuNpc'].includes(t);const p=me.pos;
 if(room.in&&room.crowd?.near&&!S.carry){const tm=room.crowd.near.find(q=>q.on&&q.d<3.2&&Math.hypot(q.h.pos.x-p.x,q.h.pos.z-p.z)<3.2);if(tm){const bt=!!(tm.f&(F.drink|F.tumble));return{type:bt?'tolongTeman':'bagiTeman',peer:tm}}}
 let b=null,bd=1e9;for(const i of props.inter){if(i.done)continue;if(i.type=='trash'&&!i.o.visible||i.spot?.taken||i.spot&&room.taken(i.spot))continue;if(i.type=='bantuNpc'&&i.npc?.helpData?.helped)continue;if(i.type=='loket'&&S.g.reg&&!S.g.top)continue;if(i.type=='warung'&&S.time-((S.g.war||{})[i.idx]??-99)<3)continue;const d=Math.hypot(i.x-p.x,i.z-p.z);if(d<i.r&&d/i.r*(pr(i.type)?(i.type=='sit'?.26:.2):1)<bd){if(i.type=='base'&&!S.g.top)continue;if(i.type=='top'&&S.g.photo)continue;if(i.type=='camp')continue;bd=d/i.r*(pr(i.type)?(i.type=='sit'?.26:.2):1);b=i}}if(b?.type=='plat'&&ak?.k==AK.plat)b={...b,type:'taruhPlat'};if(S.tn&&Math.hypot(S.tn.px-p.x,S.tn.pz-p.z)<1.7&&(!b||bd>.12))return MSK;const fa=props.fires.find(f=>f.m.uniforms.k.value>.4&&Math.hypot(f.x-p.x,f.z-p.z)<2.6);if(fa&&(!b||bd>.18))return{type:'seduh',f:fa};if(!b&&S.carry?.mode=='carrier')return{type:'turunkan',name:S.carry.name};if(!b&&ak?.k==AK.plat)return LPL;if(!b&&bag.tenda&&!S.tn&&(posTenda(p)||S.dm>1)&&!onBridge(p.x,p.z)&&!props.ramai?.blok?.(p.x,p.z)&&Math.hypot(W.pos[0].x-p.x,W.pos[0].z-p.z)>28&&S.onObby<0&&!S.obbyPl)return PSG;return b}
const SMP={type:'smp'},MSK={type:'masuk'},PSG={type:'pasang'},LPL={type:'lepasPlat'};
const LBL={smp:'Bawa sampah',smpku:'Pungut sampahmu',trash:'Pungut sampah (+Tenaga)',spring:'Isi botol air',masuk:'Masuk tenda',pasang:'Dirikan tenda',top:'Ambil foto puncak',base:'Lapor ke basecamp',sit:'Duduk',lie:'Rebahan',warung:'Pesan teh hangat dan gorengan',loket:'Daftar di loket',turun:'Fast travel ke basecamp',plat:'Ambil plat puncak',taruhPlat:'Kembalikan plat puncak',lepasPlat:'Lepas plat puncak',seduh:'Seduh minuman hangat',bantuNpc:'Bantu pendaki',tolongTeman:'Tolong teman',bagiTeman:'Bagi air ke teman',turunkan:'Turunkan teman',turunGendong:'Turun dari gendongan'};
function ambilPlat(){if(!ak||sibuk()||S.down||S.busy||S.cine||S.photo||S.dt)return;if(ak.k==AK.pegang)simpan(true);ak.mulai(AK.plat);snd.rustle(.5);toast('Plat puncak diambil',coarse?'Ketuk Foto untuk berfoto bersama plat':'Tekan P untuk foto, atau X untuk melepas',3.2)}
function lepasPlat(kembali){if(ak?.k!=AK.plat)return;ak.stop();snd.rustle(.4);toast(kembali?'Plat puncak dikembalikan':'Plat puncak dilepas','',2)}
async function turunCepat(){if(S.down||S.busy||S.cine||S.dt||S.mode!='play')return;if(S.carry)lepasGendong(true,true);ransel(false);petaBesar(false);if(document.pointerLockElement)document.exitPointerLock();keys.clear();const lipat=!!S.tn;await gelap(()=>{if(S.mode!='play')return;if(S.rest)stand();if(S.tn){lepasTenda();bag.tenda=1}const st=W.trail[2],nx=W.trail[8];me.pos.set(st.x,ground(st.x,st.z),st.z);me.yaw=cam.yaw=Math.atan2(nx.x-st.x,nx.z-st.z);cam.pitch=.1;cam.init=true;S.hint=2;aturSisiObby(2);S.safe={i:2,d:1};vy=0;air=false;me.spd=0;S.slide=S.slip=S.stum=0;S.g.top=true;veg.last.x=1e9;save()},420,240);if(S.mode!='play')return;toast('Tiba di basecamp',lipat?'Tendamu dilipat kembali. Lapor di loket untuk menyelesaikan pendakian':'Lapor di loket basecamp untuk menyelesaikan pendakian',4.2,'place')}
async function interact(){const i=near();if(!i||S.busy)return;snd.ui();if(i.type=='smp')return simpan();if(i.type=='smpku'){i.o.removeFromParent();props.inter.splice(props.inter.indexOf(i),1);S.g.litter.splice(S.g.litter.indexOf(i.q),1);simpanDi(i.q.k);snd.rustle(.4);return toast(NS[i.q.k]+' dipungut lagi','Terima kasih sudah menjaga gunung',2.2)}if(i.type=='masuk')return masukTenda();if(i.type=='pasang')return dirikan();if(i.type=='turun')return turunCepat();if(i.type=='plat')return ambilPlat();if(i.type=='taruhPlat'||i.type=='lepasPlat')return lepasPlat(i.type=='taruhPlat');if(i.type=='seduh')return seduhApi();if(i.type=='turunkan'||i.type=='turunGendong')return lepasGendong(true,false);if(i.type=='tolongTeman')return kirimCoop(i.peer,'tolong');if(i.type=='bagiTeman')return kirimCoop(i.peer,'air');if(i.type=='bantuNpc'){const h=i.npc.helpData;if(h.butuh=='air'){if(!bag.air)return toast('Air di ransel habis','Isi botol di mata air dulu untuk membantu',2.6,'warn');bag.air--}else if(!bag.p3k)return toast('Kotak P3K tidak dibawa','Pendaki ini butuh perban P3K',2.6,'warn');h.helped=true;i.npc.sit=0;i.npc.wave=1;S.g.helped=(S.g.helped||0)+1;S.g.stam=clamp(S.g.stam+20,0,100);S.g.hot=clamp(S.g.hot+10,0,100);if(h.butuh=='p3k'&&bag.roti<6)bag.roti++;snd.win();toast('Pendaki terbantu! (+80 poin)',h.butuh=='p3k'?'Terima kasih Kak, ini ada roti buat bekal! (+20 tenaga)':'Terima kasih airnya, Kak! (+20 tenaga)',4);S.tasH='';isiRansel();return save()}if(i.type=='trash'){i.o.userData.gone=true;i.o.visible=false;const k=props.trash.indexOf(i.o);(S.g.got=S.g.got||[]).push(k);S.g.trash++;const bonus=S.g.trash%3==0?15:8;S.g.stam=clamp(S.g.stam+bonus,0,100);toast(S.g.trash%3==0?'Aksi Zero Waste!':'Sampah dibawa turun',`${S.g.trash} dari ${props.trash.length} terkumpul (+${bonus} tenaga & +40 poin)`,2.6)}
 if(i.type=='spring'){if(!bag.kosong&&S.g.air>96)return toast('Semua botol masih penuh',`${bag.air} botol di ransel`,2.2);S.isi={m:i.m,s:i.m.sisi(me.pos.x,me.pos.z),n:0};if(!mulai(S.g.air>88&&bag.kosong?AK.isi:AK.tangan,{},{air:60}))S.isi=null}
 if(i.type=='sit'||i.type=='lie')startRest(i.type,i.spot);if(i.type=='loket'){if(S.g.top)return finish();S.g.reg=true;toast('Pendakian terdaftar','Patuhi tata tertib, dan lapor lagi di sini saat turun.',4)}
 if(i.type=='warung'){const g=S.g;(g.war??={})[i.idx]=S.time;S.gor=true;mulai(AK.teh,{},{hot:35,air:15});toast('Teh hangat dan gorengan','Silakan dinikmati, Kak',2.6)}
 if(i.type=='top')photo(true);if(i.type=='base')finish();}
function photo(top){if(S.dt||S.cine||S.isi)return;petaBesar(false);ransel(false);S.photo={top,yaw:me.yaw+Math.PI+.35,pitch:.04,dist:3.4,fov:52};if(top&&props.flag){const f=props.topAt(.45,-.45),Y=props.topYaw;me.pos.x=f[0];me.pos.z=f[1];me.pos.y=ground(me.pos.x,me.pos.z);me.yaw=S.photo.yaw=S.photo.face=Y+.12;me.wave=ak?.k==AK.plat?0:1;/* bingkai lebih lebar supaya papan nama dan bendera ikut terlihat */Object.assign(S.photo,{pitch:-.09,dist:4.6,fov:59})}me.spd=0;if(S.rest&&top)stand();document.body.classList.add('photo');$('#photo').hidden=false;if(document.pointerLockElement)document.exitPointerLock()}
function endPhoto(){S.photo=null;me.wave=0;document.body.classList.remove('photo');$('#photo').hidden=true;keys.clear()}
$('#px').onclick=endPhoto;$('#snap').onclick=()=>{gfx.render(sun);$('#c').toBlob(b=>{if(b){const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=`jejak-puncak-${mt.id}-${Date.now()}.jpg`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4e3)}},'image/jpeg',.94);snd.noise(5000,.06,.4,'highpass');const v=$('#veil');v.style.transition='none';v.style.background='#fff';v.style.opacity=.8;requestAnimationFrame(()=>requestAnimationFrame(()=>{v.style.transition='opacity .4s';v.style.opacity='';setTimeout(()=>{v.style.background='';v.style.transition=''},420)}));const t=S.photo?.top;S.g.photo++;endPhoto();toast(t?'Foto puncak tersimpan':'Foto tersimpan',t?'Sekarang turun dan lapor di basecamp':'',4);save()};
function finish(){const g=S.g,h=g.el;g.over=true;const base=1000*mt.diff+1000,tm=Math.max(0,Math.round((mt.km*1.1-h)*40)),sc=Math.round(base+tm+g.hp*5+g.trash*40+(g.obbyPts||(g.obby||0)*50)+(g.helped||0)*80+(g.coop||0)*35+(g.events||0)*30+(bag.sampah+bag.kosong)*20-(g.litter||[]).length*60+(g.reg?100:0)+(g.photo?300:0)-g.falls*50);const hm=Math.round(h*60),dur=`${hm/60|0} jam ${hm%60} menit`;const r=store.get('rec',{}),best=!g.skip&&(!r[mt.id]||r[mt.id].score<sc);if(best){r[mt.id]={score:sc,dur};store.set('rec',r)}wipe();snd.win();result('Pendakian selesai',`<p>${best?'Catatan terbaikmu di gunung ini.':g.skip?'Kamu sempat menyusul teman, jadi tidak masuk catatan terbaik.':'Catatan terbaikmu masih '+fmt(r[mt.id].score)+' poin.'}</p><div class="big">${fmt(sc)}</div><p>poin</p><div class="kv"><span>Lama pendakian</span><b>${dur}</b><span>Kondisi saat lapor</span><b>${Math.round(g.hp)}%</b><span>Zero Waste (sampah jalur)</span><b>${g.trash} dari ${props.trash.length}</b><span>Jalur lompat selesai</span><b>${g.obby||0} dari ${props.obbySegs?.length||0}</b><span>Bantu pendaki & co-op</span><b>${(g.helped||0)+(g.coop||0)} kali</b><span>Sampahmu sendiri</span><b>${bag.sampah+bag.kosong} dibawa${g.litter?.length?`, ${g.litter.length} tertinggal`:''}</b><span>Foto</span><b>${g.photo}</b><span>Terjatuh</span><b>${g.falls} kali</b></div>`)}
function result(t,h){if(document.pointerLockElement)document.exitPointerLock();S.paused=true;const d=$('#dlg');d.className='res';$('#dc').innerHTML=`<h2>${t}</h2>${h}<div class="row"><button class="go" id="rm">Ke menu utama</button></div>`;$('#rm').onclick=()=>d.close();d.onclose=()=>{S.paused=false;gfx.pu.uDead.value=0;menuScene()};d.showModal()}
function sar(){const g=S.g;if(g.over)return;g.over=true;wipe();result('Dijemput tim SAR',`<p>Kondisimu habis di ${fmt(W.mdpl(me.pos.y))} mdpl. Tim SAR membawamu turun dengan selamat.</p><p>${g.air<8?'Kamu kehabisan air. Isi ulang di mata air dan minum lebih sering.':g.eng<8?'Kamu kehabisan makanan. Bawa bekal lebih banyak.':g.hot<8?'Kamu kedinginan. Bawa jaket tebal dan hindari berhenti lama saat hujan.':'Atur langkah dan beristirahat sebelum tenaga habis.'}</p>`)}
function play(dt){S.tapakanObby=null;if(S.down)return downStep(dt);if(S.cine)return sinema(dt);if(S.dt)return diTenda(dt);const g=S.g,p=me.pos,k=c=>keys.has(c),low=W.bridge&&p.y<W.bridge.y-.95&&Math.hypot(p.x-W.bridge.x,p.z-W.bridge.z)<W.bridge.L+6,gnd=low?((x,z)=>W.h(x,z)):ground;const TS=room.on||!S.rest?1:S.rest.kind=='lie'?2.6:1.8,gh=maju(S.time,dt*TS)-S.time;S.time+=gh;g.el+=gh;
 // animasi cincin checkpoint Mount Pixi & platform obby (tetap berjalan saat digendong)
 if(props.obbyCps?.length){for(const cp of props.obbyCps){cp.ring1.rotation.z+=dt*1.45;cp.ring2.rotation.z-=dt*2.15;cp.ringGrp.position.y=.14+Math.sin(S.t*2.8+cp.num)*.045}}
 if(props.obby?.length){for(const o of props.obby){
  const prevX=o.x,prevZ=o.z;
  if(o.amp){
   const off=Math.sin(S.t*o.spd+o.ph)*o.amp;
   o.y=o.baseY+off;
   if(o.rope){
    o.rope.position.y=o.deckTieY+off;
    o.rope.scale.y=o.beamY-o.rope.position.y;
   }
  }
  if(o.ampX){const off=Math.sin(S.t*o.spd+o.ph)*o.ampX;o.x=o.baseX+o.nx*off;o.z=o.baseZ+o.nz*off;if(S.obbyPl==o&&!air&&!S.rest&&S.carry?.mode!='rider'){p.x+=o.x-prevX;p.z+=o.z-prevZ}}
  if(o.fragile){
   if(o.fState==1){o.fT+=dt;const fr=o.fT/o.holdDur,sh=.032*fr;o.mesh.position.set(o.x+Math.sin(S.t*52)*sh,o.y-fr*.09,o.z+Math.cos(S.t*58)*sh);o.mesh.rotation.z=Math.sin(S.t*38)*fr*.10;o.mesh.rotation.x=fr*.12;if(Math.random()<dt*9)nat.burst(2,o.x+(Math.random()-.5)*.6,o.y-.08,o.z+(Math.random()-.5)*.6,1,.4,.1,.2);if(o.fT>=o.holdDur){o.fState=2;o.fT=0;o.mesh.userData.gone=true;o.mesh.visible=false;o.mesh.rotation.x=o.mesh.rotation.z=0;if(S.obbyPl==o)S.obbyPl=null;snd.trunk();nat.burst(2,o.x,o.y-.05,o.z,10,1.3,.4,.3)}}
   else if(o.fState==2){o.fT+=dt;if(o.fT>=2.6){o.fState=0;o.fT=0;o.mesh.userData.gone=false;o.mesh.visible=true;o.mesh.rotation.x=o.mesh.rotation.z=0;o.mesh.position.set(o.x,o.y,o.z)}}
   else{o.mesh.rotation.x=o.mesh.rotation.z=0;o.mesh.position.set(o.x,o.y,o.z)}
  }else if(o.amp||o.ampX)o.mesh.position.set(o.x,o.y,o.z);
 }}
 // animasi builder kustom & mode digendong (rider): ikut posisi punggung penggendong (termasuk saat terbang)
 devBuilder.step(dt,S.t);
 if(S.carry?.mode=='rider'){const cp=room.in?room.crowd?.P.get(S.carry.id):null;if(!cp||!cp.on){lepasGendong(false,false)}else if(k('Space')){keys.delete('Space');lepasGendong(true,false)}else{const cy=cp.h.yaw,cFly=(cp.h.fly||0)>.25||((cp.f>>11)&15)==15,bx=cp.h.pos.x-Math.sin(cy)*(cFly?.48:.42),bz=cp.h.pos.z-Math.cos(cy)*(cFly?.48:.42),by=cp.h.pos.y+(cFly?.62:.54),ox=p.x,oy=p.y,oz=p.z;p.x=damp(p.x,bx,26,dt);p.z=damp(p.z,bz,26,dt);p.y=damp(p.y,by,26,dt);if(cFly)S.inv=S.t+4;
  if(!S.carry.dev){const blocked=tahanPintasObby(p,S.hint,ox,oz);if(blocked){p.y=oy;lepasGendong(true,false);p.set(ox,ground(ox,oz),oz);toast(blocked,'',2.2,'warn');return}}
  let dy=((cy-me.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;me.yaw+=dy*(1-Math.exp(-16*dt));me.spd=0;me.sit=damp(me.sit,1,10,dt);me.seat=.48;me.air=cFly?.6:0;me.lie=0;me.tumble=0;me.lean=cFly?.48:.22;pulih(dt,.9);g.hot=clamp(g.hot+dt*1.2,0,100);g.air=clamp(g.air-dt*.025,0,100);g.eng=clamp(g.eng-dt*.025,0,100);const nr=W.near(p.x,p.z,S.hint);S.hint=nr.i;if(S.carry.dev)aturSisiObby(S.hint);for(const q of W.pos)if(!g.reached.includes(q.idx)&&Math.hypot(q.x-p.x,q.z-p.z)<(q.type=='top'?7:12)){g.reached.push(q.idx);if(q.type=='top'){g.top=true;snd.win();toast(`Puncak ${mt.name}`,`${fmt(mt.summit)} mdpl. Abadikan, lalu turun dengan selamat.`,7,'place')}else toast(q.name,`${fmt(W.mdpl(q.y))} mdpl`,4,'place');save()}S.sv=(S.sv||0)+dt;if(S.sv>12){S.sv=0;save()}return}}
 if(S.carry?.mode=='carrier'&&(!room.in||!room.crowd?.P.get(S.carry.id)?.on))lepasGendong(false,false);
 if(S.tether?.mode=='puller'&&(!room.in||!room.crowd?.P.get(S.tether.id)?.on))lepasIkat(false,false);
 if(S.tether?.mode=='tied'){
  const cp=room.in?room.crowd?.P.get(S.tether.id):null;
  if(!cp||!cp.on){lepasIkat(false,false)}
  else{
   const dx=cp.h.pos.x-p.x,dy=cp.h.pos.y-p.y,dz=cp.h.pos.z-p.z,d=Math.hypot(dx,dy,dz)||.001,maxL=S.tether.len||3.0;
   const cAir=cp.h.pos.y>ground(cp.h.pos.x,cp.h.pos.z)+1.35;
   if(d>maxL){
    const pull=clamp((d-maxL)*7.5,2.5,38)*dt,f=Math.min(1,pull/d);
    p.x=clamp(p.x+dx*f,-1450,1450);p.z=clamp(p.z+dz*f,-1450,1450);
    if(cAir){p.y=damp(p.y,cp.h.pos.y-.35,8,dt);air=true;vy=0;S.inv=S.t+3}
    else{const gy=ground(p.x,p.z);p.y=Math.max(gy,p.y+dy*f)}
    const a=Math.atan2(dx,dz);let da=((a-me.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;me.yaw+=da*(1-Math.exp(-10*dt));
    me.spd=damp(me.spd,Math.min(5,(d-maxL)*3.2),8,dt);
    const nr=W.near(p.x,p.z,S.hint);S.hint=nr.i;aturSisiObby(S.hint);
   }
  }
 }
 if(S.devFly&&isDeveloper()){
  let ix=(k('KeyD')||k('ArrowRight')?1:0)-(k('KeyA')||k('ArrowLeft')?1:0)+joy.x,iz=(k('KeyW')||k('ArrowUp')?1:0)-(k('KeyS')||k('ArrowDown')?1:0)-joy.y;
  const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}
  const iy=(k('Space')?1:0)-(k('KeyC')||k('PageDown')?1:0);
  const boost=k('ShiftLeft')||k('ShiftRight');
  const spd=(S.devFlySpd||16)*(boost?2.2:1);
  if(il>.08){
   const a=cam.yaw+Math.atan2(-ix,iz);
   let d=((a-me.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;
   me.yaw+=d*(1-Math.exp(-10*dt));
   p.x=clamp(p.x+Math.sin(a)*spd*il*dt,-1450,1450);
   p.z=clamp(p.z+Math.cos(a)*spd*il*dt,-1450,1450);
  }
  p.y=clamp(p.y+iy*spd*.8*dt,ground(p.x,p.z)+.15,W.y1+420);
  me.spd=damp(me.spd,il>.08?Math.min(5,spd*.22):0,8,dt);
  me.fly=damp(me.fly||0,1,8,dt);
  me.flyMove=damp(me.flyMove||0,il>.08?il:0,6,dt);
  me.flyVert=damp(me.flyVert||0,iy,6,dt);
  me.flyBoost=damp(me.flyBoost||0,il>.08&&boost?1:0,6,dt);
  me.air=damp(me.air,1,10,dt);me.sit=me.lie=me.duck=me.brace=me.roll=0;vy=0;air=true;
  const nr=W.near(p.x,p.z,S.hint);S.hint=nr.i;aturSisiObby(S.hint);
  S.sv=(S.sv||0)+dt;if(S.sv>12){S.sv=0;save()}
  return;
 }
 if(S.devFly&&!isDeveloper())setDevFly(false,true);
 if(me.ironOn)me.setIron(false);
 me.fly=damp(me.fly||0,0,10,dt);me.flyMove=damp(me.flyMove||0,0,10,dt);me.flyVert=damp(me.flyVert||0,0,10,dt);me.flyBoost=damp(me.flyBoost||0,0,10,dt);
 let ix=(k('KeyD')||k('ArrowRight')?1:0)-(k('KeyA')||k('ArrowLeft')?1:0)+joy.x,iz=(k('KeyW')||k('ArrowUp')?1:0)-(k('KeyS')||k('ArrowDown')?1:0)-joy.y;const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}const moving=il>.12&&!S.busy;if(moving&&S.rest)stand();const lowT=S.near=props.lows.find(l=>Math.hypot(l.x-p.x,l.z-p.z)<4.2),under=lowT&&Math.abs((p.x-lowT.x)*lowT.cx+(p.z-lowT.z)*lowT.cz)<lowT.L&&Math.abs(-(p.x-lowT.x)*lowT.cz+(p.z-lowT.z)*lowT.cx)<.8&&me.duck>.4;
 const brace=k('KeyC')&&!air;const nr=W.near(p.x,p.z,S.hint);S.hint=nr.i;const tp=W.trail[nr.i],n=W.normal(p.x,p.z,_n);const f=[Math.sin(me.yaw),Math.cos(me.yaw)];const slope=-(n[0]*f[0]+n[2]*f[1])/n[1];const sand=W.m(p.x,p.z,2),al=clamp((p.y-W.y0)/(W.y1-W.y0)),w=weight();const dark=U.uNight.value>.6&&!g.lamp;
 const mkn=sibuk(),carrying=S.carry?.mode=='carrier',run=k('ShiftLeft')&&g.stam>4&&!brace&&!mkn&&!carrying;const onObbyNow=!!S.obbyPl||(air&&S.onObby>=0);const effSlope=onObbyNow?0:slope;let sp=run?5.0:2.4;if(carrying)sp*=.78;sp*=effSlope>0?Math.exp(-effSlope*.8):1-Math.min(.35,-effSlope*.35);sp*=1-(w-3)*.021;if(!onObbyNow)sp*=1-sand*.28*(slope>0?1:-.25);if(g.stam<12)sp*=.62;if(nr.dist>9&&!onObbyNow)sp*=.72;if(dark&&!onObbyNow)sp*=.6;if(under||brace&&lowT)sp*=.5;else if(brace)sp*=.12;const pudIn=!onObbyNow&&W.pudAt(p.x,p.z)>.05;if(pudIn)sp*=.82;if(S.stum>0)sp*=.15;const onB=!low&&onBridge(p.x,p.z);if(onB)sp=Math.min(sp,1.5);if(mkn){sp=Math.min(sp,1.25);if(moving)S.skA=false}
 const target=moving&&!S.rest?sp*Math.min(1,il):0;me.spd=damp(me.spd,target,moving?(run?3.2:4.2):6.5,dt);if(moving&&S.stum<=0){const a=cam.yaw+Math.atan2(-ix,iz);let d=((a-me.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;me.yaw+=d*(1-Math.exp(-(run?6:7.5)*dt));me.roll=damp(me.roll,clamp(-d*.07,-.08,.08),5,dt)}else me.roll=damp(me.roll,0,5,dt);
 me.duck=damp(me.duck,under||brace&&lowT?1:0,9,dt);const ox=p.x,oz=p.z;p.x+=Math.sin(me.yaw)*me.spd*dt;p.z+=Math.cos(me.yaw)*me.spd*dt;
 if(S.gust>.35&&!onB&&!S.rest&&!S.roof){const q=S.gust*(brace?.1:1.5)*dt;p.x+=U.uWind.value.x*q;p.z+=U.uWind.value.y*q;if(!S.gw||S.t-S.gw>25){S.gw=S.t;toast('Angin kencang',coarse?'Tahan tombol Tahan':'Tahan C agar tidak terdorong',3.5,'warn')}if(!brace)g.stam-=dt*2.5*S.gust}
 // lereng curam tidak bisa dipanjat
 const onP=platY(p.x,p.z)!=null||platY(ox,oz)!=null||alasY(p.x,p.z)!=null||alasY(ox,oz)!=null||obbyY(p.x,p.z)!=null||obbyY(ox,oz)!=null,h1=gnd(p.x,p.z),h0=gnd(ox,oz),dd=Math.hypot(p.x-ox,p.z-oz);if(dd>1e-5&&!onP&&(h1-h0)/dd>1.25&&!air&&!onB&&nr.dist>3&&!(!low&&onBridge(p.x,p.z))){p.x=ox;p.z=oz}else if(sand>.5&&slope>.35&&moving){p.x+=n[0]*dt*.16;p.z+=n[2]*dt*.16}
 if(n[1]<.62&&nr.dist>4&&!onB&&!S.rest&&!onP){p.x+=n[0]*dt*3.4;p.z+=n[2]*dt*3.4;S.slide=(S.slide||0)+dt;if(S.slide>.25&&(!S.slW||S.t-S.slW>8)){S.slW=S.t;toast('Lerengnya terlalu curam','Kembali ke jalur sebelum tergelincir',2,'warn')}if(S.slide>1.5&&S.t>=(S.inv||0))return fallBig('Tergelincir ke lereng',14)}else S.slide=Math.max(0,(S.slide||0)-dt*.8);
 // lari di turunan basah
 if(run&&moving&&U.uWet.value>.5&&slope<-.14&&!onP&&!S.roof){S.slip=(S.slip||0)+dt*(1+Math.min(1,-slope*2));if(S.slip>.5&&(!S.slN||S.t-S.slN>9)){S.slN=S.t;toast('Jalur licin','Jangan lari di turunan basah',2.2,'warn')}if(S.slip>2.2){S.slip=0;fall('Terpeleset',6);nat.burst(0,p.x,p.y+.05,p.z,18,1.8,1.5,.3)}}else S.slip=Math.max(0,(S.slip||0)-dt)
 const Lk=mt.lake;if(Lk&&Math.hypot(p.x-Lk.x,p.z-Lk.z)<Lk.r*1.7&&W.h(p.x,p.z)<Lk.y-.55){p.x=ox;p.z=oz}
 if(!S.rest&&!onB){dinding(p,nr.i);const hit=veg.collide(p);if(hit?.tree&&me.spd>.9&&S.t-(S.hitT||-9)>1.1){/* menabrak batang: pohon bergetar, daun dan air berguguran */S.hitT=S.t;const v=clamp(me.spd/5,.35,1);U.uHit.value.set(hit.x,hit.z,U.uTime.value,v);snd.trunk();const y=p.y;nat.burst(1,hit.x,y+3.2,hit.z,10+22*v|0,1.1,.5,1.7);if(U.uWet.value>.3)nat.burst(0,hit.x,y+3.4,hit.z,45,.7,.1,2.0);if(run){me.spd*=.2;S.stum=Math.max(S.stum,.35)}}
  if((S.brT=(S.brT||0)-dt)<0){S.brT=.12;const b=me.spd>.4&&veg.brush(p);S.brAmt=b?clamp(me.spd/3.4,.3,1):0;if(b){if(Math.random()<.35*S.brAmt)nat.burst(1,b.x,b.y+.7,b.z,1,.9,1.1,.4);if(U.uWet.value>.35&&Math.random()<.7)nat.burst(0,b.x,b.y+.7,b.z,4,.9,1,.45)}}
  // dinding dan perabot
  for(const b of props.walls){const dx=p.x-b.x,dz=p.z-b.z,lr=b.hw+b.hd+2;if(dx*dx+dz*dz>lr*lr)continue;if(p.y>b.y0+b.h-.15||p.y<b.y0-1.2)continue;const u=dx*b.c-dz*b.s,v=dx*b.s+dz*b.c,R=.24,ax=b.hw+R-Math.abs(u),az=b.hd+R-Math.abs(v);if(ax>0&&az>0){let du=0,dv=0;if(ax<az)du=ax*(Math.sign(u)||1);else dv=az*(Math.sign(v)||1);p.x+=du*b.c+dv*b.s;p.z+=-du*b.s+dv*b.c}}
  room.push(p,dt);warga?.dorong(p);wPuncak?.dorong(p);wKemah?.dorong(p);for(const o of props.npc){if(o.walk&&room.on)continue;const dx=p.x-o.pos.x,dz=p.z-o.pos.z,d=Math.hypot(dx,dz);if(d<.52&&d>.01){p.x=o.pos.x+dx/d*.52;p.z=o.pos.z+dz/d*.52;if(me.spd>2.4&&S.t-(o.bump||-9)>5){o.bump=S.t;snd.thud();me.spd*=.3;toast('Eh, pelan-pelan, Kak!','',2)}}}}
 if(!S.rest&&!onB){const o=dinding(p,nr.i),mv=Math.hypot(p.x-ox,p.z-oz);if(o>0&&moving){if(mv<me.spd*dt*.3)me.spd*=.55;if(!S.dgT||S.t-S.dgT>45){S.dgT=S.t;toast('Batas area pendakian','Kembali mendekat ke jalur',2.2)}}}
 // batang rendah
 if(lowT){const l=lowT,dx=p.x-l.x,dz=p.z-l.z,u=dx*l.cx+dz*l.cz,v=-dx*l.cz+dz*l.cx;if(Math.abs(u)<l.L&&Math.abs(v)<.36&&me.duck<.55){const sg=Math.sign(-(ox-l.x)*l.cz+(oz-l.z)*l.cx)||1;p.x=l.x+l.cx*u-l.cz*sg*.37;p.z=l.z+l.cz*u+l.cx*sg*.37;if(!l.hit||S.t-l.hit>4){l.hit=S.t;if(me.spd>3.6){fall('Terbentur batang rendah',6);snd.trunk()}else toast('Batang rendah',coarse?'Tahan tombol Tahan untuk merunduk':'Tahan C untuk merunduk',2.4)}}}
 // batu longsor
 for(const q of props.rockAt)if(Math.abs(nr.i-q.i)<9&&Math.abs(nr.i-q.i)>4&&nr.dist<6&&S.t-q.t>80&&!S.rest){q.t=S.t;snd.rumble();toast('Awas, batu longsor!','Berhenti dan biarkan lewat',2.6,'warn');for(let k=0;k<4;k++){const a=(k-1.5)*.9;nat.roll(q.x+q.ux*(13+k*.7)-q.uz*a,q.z+q.uz*(13+k*.7)+q.ux*a,-q.ux,-q.uz,.24+.07*(k%3),k*.42,q)}nat.burst(2,q.x+q.ux*13,W.h(q.x+q.ux*13,q.z+q.uz*13)+.3,q.z+q.uz*13,10,2,1,1.5)}
 for(const o of nat.rocks)if(o.on&&o.t>0&&!o.hit&&(!o.lane||Math.hypot(p.x-o.lane.x,p.z-o.lane.z)<4.5)&&Math.hypot(o.p.x-p.x,o.p.z-p.z)<o.r+.26&&p.y<o.p.y+o.r*.8&&p.y+1.7>o.p.y&&Math.hypot(o.v.x,o.v.z)>1.2){o.hit=true;return fallBig('Tertimpa batu',14)}
 // simpan titik aman terakhir di jalur (jangan pernah di dalam jurang obby)
 if((S.sfT=(S.sfT||0)-dt)<0){S.sfT=.4;const c=W.trail[nr.i];if(!air&&nr.dist<1.5&&sisiObbyCocok(nr.i)&&n[1]>.86&&S.stum<=0&&!S.slide&&!diJurang(c.x,c.z,W.h(c.x,c.z)-2)&&!props.logs.some(l=>Math.hypot(l.x-c.x,l.z-c.z)<3.5)&&!props.lows.some(l=>Math.hypot(l.x-c.x,l.z-c.z)<3.5)&&!props.rockAt.some(l=>Math.hypot(l.x-c.x,l.z-c.z)<9)&&!(W.bridge&&Math.hypot(W.bridge.x-c.x,W.bridge.z-c.z)<9)){const q=W.trail[Math.min(nr.i+1,W.trail.length-1)];S.safe={i:clamp(nr.i,2,W.trail.length-3),d:Math.sin(me.yaw)*(q.x-c.x)+Math.cos(me.yaw)*(q.z-c.z)>=0?1:-1}}}
 if(!S.rest)for(const m of props.mata){if(Math.abs(m.x-p.x)>4||Math.abs(m.z-p.z)>4)continue;for(const z of m.batas){const dx=p.x-z[0],dz=p.z-z[1],d=Math.hypot(dx,dz),R=z[2]+.18;if(d<R&&d>.01){p.x=z[0]+dx/d*R;p.z=z[1]+dz/d*R}}}
 if(!S.rest)for(const z of props.solid){const dx=p.x-z[0],dz=p.z-z[1],d=Math.hypot(dx,dz),R=1.2;if(d<R&&d>.01){p.x=z[0]+dx/d*R;p.z=z[1]+dz/d*R}}const lim=1450;p.x=clamp(p.x,-lim,lim);p.z=clamp(p.z,-lim,lim);
 for(const l of props.logs){const dx=p.x-l.x,dz=p.z-l.z,u=dx*l.cx+dz*l.cz,v=-dx*l.cz+dz*l.cx;if(Math.abs(u)<l.L&&Math.abs(v)<.42){const top=W.h(l.x,l.z)+l.h;if(p.y<top-.12){const s=Math.sign(-(ox-l.x)*l.cz+(oz-l.z)*l.cx)||1;p.x=l.x+l.cx*u-l.cz*s*.43;p.z=l.z+l.cz*u+l.cx*s*.43;if(!l.hit||S.t-l.hit>4){l.hit=S.t;if(me.spd>3.6)fall('Tersandung batang pohon');else toast('Batang tumbang',coarse?'Tekan Lompat':'Tekan Spasi untuk melompat',2)}}}}
 // keseimbangan di jembatan
 const b=W.bridge;if(onB){if(!S.wasB){S.bal=0;S.balV=.12;S.wasB=true;$('#bal').hidden=false}S.balV+=(noise(S.t*.9,4.4)*1.6+S.bal*1.25+(ix)*2.4)*dt*(me.spd>.3?1:.45);S.balV*=Math.exp(-1.1*dt);S.bal+=S.balV*dt;if(me.spd>.2){const s=Math.sign(Math.sin(me.yaw)*b.ux+Math.cos(me.yaw)*b.uz)||1;me.yaw=damp(me.yaw,me.yaw+(((Math.atan2(b.ux*s,b.uz*s)-me.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI),12,dt);const v=-(p.x-b.x)*b.uz+(p.z-b.z)*b.ux;const c=v*(1-Math.exp(-6*dt));p.x+=b.uz*c;p.z-=b.ux*c}me.roll=S.bal*.28;me.bal=damp(me.bal||0,1,5,dt);$('#bal i').style.left=50+clamp(S.bal,-1,1)*48+'%';if(Math.abs(S.bal)>1){const s=Math.sign(S.bal);p.x+=b.uz*s*1.1;p.z-=b.ux*s*1.1;return fallBig('Terpeleset dari jembatan',12)}}else{if(S.wasB){S.wasB=false;$('#bal').hidden=true}me.bal=damp(me.bal||0,0,5,dt)}
 // vertikal & tumbukan pilar obby (hanya saat di tanah dan jauh di bawah dek, tidak mengganggu ramp/lompatan)
 if(props.obby?.length&&!air){for(const o of props.obby){
  if(o.fState==2||o.ramp||o.isStart||o.isEnd)continue;
  const py=obbyPlY(o,p.x,p.z);
  if(p.y<py-.65){
   if(o.shape=='box'){const dx=p.x-o.x,dz=p.z-o.z,u=dx*o.c-dz*o.s,v=dx*o.s+dz*o.c,R=.18,ax=o.hw+R-Math.abs(u),az=o.hd+R-Math.abs(v);if(ax>0&&az>0){let du=0,dv=0;if(ax<az)du=ax*(Math.sign(u)||1);else dv=az*(Math.sign(v)||1);p.x+=du*o.c+dv*o.s;p.z+=-du*o.s+dv*o.c}}
   else{const dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz);if(d<o.r+.10&&d>.01){p.x=o.x+dx/d*(o.r+.10);p.z=o.z+dz/d*(o.r+.10)}}
  }
 }}
 if(!S.rest&&S.tether?.mode!='tied'&&(p.x!==ox||p.z!==oz))dindingObby(p,nr.i,ox,oz);
 const gy=S.rest?.spot?S.rest.spot.y:gnd(p.x,p.z);S.coy=air?Math.max(0,(S.coy||0)-dt):.14;if((!air||S.coy>0)&&k('Space')&&!S.rest&&!mkn&&g.stam>6&&S.stum<=0){vy=carrying?5.15:5.65;air=true;S.coy=0;g.stam-=carrying?3:2;keys.delete('Space')}if(air){vy-=12.5*dt;p.y+=vy*dt;if(p.y<=gy&&vy<0){p.y=gy;air=false;me.dip=clamp(-vy*.1,0,.8);snd.step(surf(p.x,p.z),true);if(vy<-9.5)return fallBig('Jatuh dari ketinggian',16)}}else if(gy<p.y-.55){air=true;vy=0}else p.y=damp(p.y,gy,26,dt);
 if(!air&&!S.rest){const bh=devBuilder.surfaceAt(p.x,p.z,p.y);if(bh?.item?.type=='bounce'&&Math.abs(p.y-bh.y)<.26){vy=11.6;air=true;S.inv=S.t+2.5;snd.step('wood',true)}}me.dip=damp(me.dip,S.stum>0?.9:0,6,dt);me.air=damp(me.air,air?1:0,12,dt);me.brace=damp(me.brace,brace&&!lowT?1:0,7,dt);me.lean=damp(me.lean,clamp(slope*.42,-.12,.32)+(S.stum>0?.5:0)+(carrying?.14:0),5,dt);S.stum-=dt;
 // jatuh ke jurang obby -> langsung kembali ke checkpoint (baik jatuh dari obby maupun melangkah ke jurang)
 {const jSeg=diJurang(p.x,p.z,p.y,nr.i);if(jSeg&&!S.rest){balikCheckpoint(jSeg,`Jatuh ke jurang ${jSeg.label}!`);return}}
 if(props.obbySegs?.length&&!air&&!S.rest){let hitPl=null;
  for(const o of props.obby){
   if(!obbyIn(o,p.x,p.z,.08))continue;
   const py=obbyPlY(o,p.x,p.z);
   if(Math.abs(p.y-py)>=.38)continue;
   hitPl??=o;
   if(!obbyIn(o,p.x,p.z)||Math.abs(gy-py)>.06)continue;
   if(!S.tapakanObby||py>obbyPlY(S.tapakanObby,p.x,p.z))S.tapakanObby=o;
   if(pijakObby(props.obbySegs[o.seg],o)){hitPl=o;break}
  }S.obbyPl=hitPl;if(hitPl){S.onObby=hitPl.seg;if(hitPl.fragile&&hitPl.fState==0){hitPl.fState=1;hitPl.fT=0;snd.rustle(.3)}}else if(S.onObby>=0){const seg=props.obbySegs[S.onObby];if(seg&&!seg.done&&seg.plats.some(o=>o.idx>0&&!o.isEnd&&Math.hypot(p.x-o.x,p.z-o.z)<3.4&&p.y<obbyPlY(o,p.x,p.z)-.75))balikCheckpoint(seg,`Terpeleset di ${seg.label}!`);else if(!seg||seg.done||Math.hypot(p.x-seg.endX,p.z-seg.endZ)>5.5&&Math.hypot(p.x-seg.startX,p.z-seg.startZ)>5.5)S.onObby=-1}}else if(air)S.obbyPl=null;
 me.sit=damp(me.sit,S.rest?.kind=='sit'?1:0,5,dt);me.lie=damp(me.lie,S.rest?.kind=='lie'?1:0,4,dt);isiFrame(dt,moving);if(ak.k==AK.pegang&&(S.smT-=dt)<0)simpan();me.waveT=Math.max(0,(me.waveT||0)-dt);me.wave=damp(me.wave,me.waveT>.3?1:0,6,dt);
 // kondisi tubuh
 const ef=me.spd/3*(1+Math.max(0,slope)*3.4)*(run?1.7:1)*(1+(w-3)*.035)*(carrying?1.32:1);if(S.rest)pulih(dt,S.rest.kind=='lie'?1.1:S.rest.spot?.9:.7);else if(me.spd>.4)g.stam-=dt*ef*(run?.45:.13);g.stam=clamp(g.stam,0,100);if(carrying&&g.stam<=1){lepasGendong(true,true);toast('Tenaga habis, teman diturunkan','Istirahat dulu sebelum menggendong lagi',3,'warn')}if(g.stam<14&&!S.rest&&(!S.lelah||S.t-S.lelah>50)){S.lelah=S.t;toast('Tenaga hampir habis',coarse?'Ketuk Duduk untuk beristirahat':'Tekan R untuk duduk beristirahat',3.4,'warn')}const sunny=(1-(S.wx?.c||0))*smooth(.2,.7,gfx.sunReal.y);const dr=dt*(S.rest?.4:1);g.air=clamp(g.air-dr*(.070+.082*sunny+(run?.08:0)),0,100);g.eng=clamp(g.eng-dr*(.062+(run?.04:0)),0,100);
 const fd=props.fires.some(f=>f.m.uniforms.k.value>.4&&Math.hypot(f.x-p.x,f.z-p.z)<5.5);if(fd)g.hot=Math.min(100,g.hot+dt*5.2);const nearTendaTeman=(S.tL||[]).some(t=>Math.hypot(t.x-p.x,t.z-p.z)<3.2);if(nearTendaTeman)g.hot=Math.min(100,g.hot+dt*2.2);const teduh=!!S.roof||nearTendaTeman;const windChill=(S.gust||0)*(g.mantel?.15:.42)+U.uNight.value*(S.brz||0)*.35;const rainChill=teduh?0:(S.wx?.r||0)*(g.mantel?.14:1.05);const jaketProt=(bag.jaket&&g.jaket)?.78:0;const cold=al*.58+U.uNight.value*.62+rainChill+windChill-(teduh?.25:0)-jaketProt-.28-(me.spd>1?.18:0);g.hot=clamp(g.hot-dt*(cold>0?cold*1.05:cold*1.5),0,100);
 if(g.hot<45&&bag.jaket&&!g.jaket&&(!S.jkW||S.t-S.jkW>45)){S.jkW=S.t;toast('Udara mulai dingin',coarse?'Ketuk Jaket atau Api unggun agar tidak hipotermia':'Tekan K pakai jaket tebal, atau U nyalakan api unggun',4,'warn')}
 if(g.hot<25&&(!S.hyW||S.t-S.hyW>28)){S.hyW=S.t;toast('Risiko hipotermia!','Pakai jaket (K), berteduh di tenda, atau nyalakan api unggun (U)',4.2,'warn')}
 let hd=0;if(g.air<=0)hd+=1.3;if(g.eng<=0)hd+=.9;if(g.hot<=0)hd+=1.4;if(g.stam<=0&&run)hd+=1;if(hd){g.hp-=hd*dt;if(!S.warn||S.t-S.warn>14){S.warn=S.t;toast(g.air<=0?'Dehidrasi':g.eng<=0?'Kelaparan':'Hipotermia',g.air<=0?'Segera minum':g.eng<=0?'Segera makan':'Pakai jaket (K), tenda, atau api unggun (U)',3.4,'warn')}}else if(S.rest)g.hp+=dt*(S.rest.kind=='lie'?1.4:.5);g.hp=clamp(g.hp,0,100);if(g.hp<=0)sar();
 eventJalur(dt,nr);
 if(p.y>=0){}for(const q of W.pos)if(!g.reached.includes(q.idx)&&Math.hypot(q.x-p.x,q.z-p.z)<(q.type=='top'?7:12)){g.reached.push(q.idx);if(q.type=='top'){g.top=true;snd.win();toast(`Puncak ${mt.name}`,`${fmt(mt.summit)} mdpl. Abadikan, lalu turun dengan selamat.`,7,'place')}else toast(q.name,`${fmt(W.mdpl(q.y))} mdpl`,4,'place');save()}
 if(dark&&(!S.dk||S.t-S.dk>40)){S.dk=S.t;toast('Terlalu gelap',coarse?'Tekan Senter':'Tekan L untuk menyalakan senter',3)}
 S.sv=(S.sv||0)+dt;if(S.sv>12){S.sv=0;save()}}
function fall(t,d=7){batal();const g=S.g;g.hp-=bag.p3k?d*.6:d;g.falls++;g.stam=Math.max(0,g.stam-8);S.stum=1.3;me.spd=0;snd.thud();toast(t,bag.p3k?'P3K mengurangi cedera':'Kondisimu menurun',2.6,'warn')}
// event acak jalur: kemunculan satwa liar sekitar pos, kabut mendadak, dan sapaan pendaki butuh bantuan
function eventJalur(dt,nr){
 if(props.helpNpc?.length){for(const n of props.helpNpc){const h=n.helpData;if(!h||h.helped)continue;const d=Math.hypot(n.pos.x-me.pos.x,n.pos.z-me.pos.z);if(d<7.5&&S.t-(h.said||-99)>36){h.said=S.t;toast(h.nama,h.pesan,4.4,'warn')}}}
 if(nr.i<14||nr.i>W.trail.length-16||S.rest||S.dt)return;
 S.evT=(S.evT??45)-dt;if(S.evT>0)return;S.evT=65+Math.random()*35;
 const pick=Math.random();
 if(pick<.55&&satwa?.L?.length){
  const target=satwa.L.find(o=>(o.k=='rusa'||o.k=='monyet')&&o.g);
  const ahead=W.trail[clamp(nr.i+10,4,W.trail.length-6)],nxt=W.trail[clamp(nr.i+13,4,W.trail.length-4)];
  const dx=nxt.x-ahead.x,dz=nxt.z-ahead.z,l=Math.hypot(dx,dz)||1,sd=Math.random()<.5?1:-1;
  const sx=ahead.x-dz/l*(target?.k=='rusa'?11:5.5)*sd,sz=ahead.z+dx/l*(target?.k=='rusa'?11:5.5)*sd;
  if(target&&satwa.aman(sx,sz,1)){
   target.g.x=sx;target.g.z=sz;target.g.panik=0;
   for(const q of target.g.L){q.x=sx+(Math.random()-.5)*3;q.z=sz+(Math.random()-.5)*3;q.st='diam';q.t=0;q.v=0;q.nx=null}
   if(target.k=='monyet')snd.c&&snd.monkey(0);else snd.rustle(.7);
   S.g.events=(S.g.events||0)+1;
   toast(target.k=='monyet'?'Monyet liar muncul di dekat jalur!':'Kawanan rusa terlihat di sisi jalur!','Jalan pelan untuk mengamati (+30 poin penjelajah)',4.4,'place');
  }
 }else if(pick<.85){
  S.fogEv=.68;
  toast('Kabut tebal mendadak turun!','Nyalakan headlamp (L) dan ikuti patok oranye',4.4,'warn');
 }else{
  S.gust=Math.max(S.gust||0,.72);
  toast('Angin dingin berhembus kencang!','Pakai jaket tebal (K) atau tahan posisi (C)',4.2,'warn');
 }
}
function npcs(dt){for(const n of props.npc){if(n.walk&&room.on){n.root.visible=false;continue}const dx=n.pos.x-cam.pos.x,dz=n.pos.z-cam.pos.z,d=Math.hypot(dx,dz);if(n.walk){const w=n.walk;w.i+=w.d*w.v*dt/1.5;if(w.i<12){w.d=1;w.i=12}if(w.i>W.trail.length-14){w.d=-1;w.i=W.trail.length-14}const i=w.i|0,f=w.i-i,a=W.trail[i],b=W.trail[i+1],q=W.trail[clamp(i+w.d*3,0,W.trail.length-1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1,ob=W.bridge&&Math.abs(a.d-W.bridge.d)<9?0:w.off,x=lerp(a.x,b.x,f)-(b.z-a.z)/l*ob,z=lerp(a.z,b.z,f)+(b.x-a.x)/l*ob;n.pos.set(x,ground(x,z),z);const y=Math.atan2(q.x-a.x,q.z-a.z);n.yaw+=((((y-n.yaw+Math.PI)%(2*Math.PI))+2*Math.PI)%(2*Math.PI)-Math.PI)*(1-Math.exp(-4*dt));n.spd=w.v;const pd=me?Math.hypot(n.pos.x-me.pos.x,n.pos.z-me.pos.z):99;n.wave=damp(n.wave,pd<6&&S.mode=='play'?1:0,5,dt);if(pd<5&&S.mode=='play'&&S.t-w.said>40){w.said=S.t||.1;const m=['Semangat, sebentar lagi sampai!','Permisi, duluan ya!','Hati-hati, jalurnya licin di atas.','Mari, Kak. Jangan lupa minum!'];toast(m[Math.random()*4|0],'',2.6)}}{const v=gfx.cam.matrixWorld.elements;n.root.userData.npc=1;n.root.visible=d<(n.walk?100:75)&&(d<9||-(dx*v[8]+dz*v[10])>0);const c=d<34;if(n.cs_!==c){n.cs_=c;n.root.traverse(o=>{if(o.isMesh){o.userData.cs??=o.castShadow;o.castShadow=c&&o.userData.cs}})}}{/* pendaki lain ikut memakai jas hujan */const r=S.mode=='play'?S.wx?.r||0:0;if(!n.keeper&&(r>.25||r<.05)&&n.mtl!=(r>.25))n.mantel(r>.25,!n.root.visible)}if(n.root.visible){n.rinci(d<5);n.update(dt,ground)}}}

// ---------- kamera & putaran ----------
const _w3=new T.Vector3();function jatuhSampah(s,v){const m=props.mata.find(m=>Math.hypot(m.x-s.p.x,m.z-s.p.z)<.5);if(m){const dx=s.p.x-m.x,dz=s.p.z-m.z,c=Math.cos(m.yaw),q=Math.sin(m.yaw);m.ob.ketuk(dx*c-dz*q,dx*q+dz*c,.012,.05);snd.splash();nat.burst(0,s.p.x,m.yl+.02,s.p.z,9,.6,1.4,.04)}else if(s.k=='botol')snd.kletak(Math.min(1,v/4));else if(s.n++<1)snd.kresek(.35,s.k=='kertas'?1900:4200)}
// saat makan dan minum kamera mengitari ke depan wajah; geser kamera atau berjalan untuk melepasnya
function sorot(dt){const on=S.mode=='play'&&S.skA&&!S.photo&&!S.down&&sibuk()&&ak.k<=8;if(!on&&ak?.k!=AK.pegang&&ak?.k<9)S.skA=S.skA&&sibuk();/* arah putar dipilih di frame pertama, seberapa lambat pun frame itu */const mula=!(S.skK>0),n=S.skP=clamp((mula?0:S.skP)+(on||S.skA&&ak?.k==AK.pegang?dt/1.15:-dt/.9));/* berangkat dan berhenti pelan */S.skK=n*n*n*(n*(n*6-15)+10);if(!(S.skK>0)&&!on)return[S.skK=0,0];let t;if(S.isi){const m=S.isi.m,q=m.yaw,z=[Math.sin(q)+Math.sin(me.yaw)*.42,Math.cos(q)+Math.cos(me.yaw)*.42];t=Math.atan2(-z[0],-z[1])}else{const a=me.yaw+Math.PI,w=v=>((v+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;S.skS=mula?(w(a-cam.yaw)>0?-1:1):S.skS||1;t=a+S.skS*.55}const d=((t-cam.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI,e=S.skK;/* arah putar tetap sama selama bergerak */if(mula||!S.skD)S.skD=Math.sign(d)||1;const D=Math.abs(d)>2.6&&Math.sign(d)!=S.skD?d+S.skD*2*Math.PI:d;return[e,S.skO=D*e]}
function lepasSorot(){if(!S.skA||!(S.skK>.01)){S.skA=false;return}cam.yaw+=S.skO||0;cam.pitch=lerp(cam.pitch,S.isi?.20:.05,S.skK);S.skA=false;S.skK=0}
function camera(dt){const c=gfx.cam;if(S.mode=='menu'){{const b=Math.atan2(S.mv.dx,S.mv.dz)+(S.lihat&&!$('#s2').hidden?2.75:0);me.yaw=damp(me.yaw,b,3.2,dt)}const m=S.mv,t=S.t*.05,a=Math.atan2(m.dx,m.dz)+Math.PI+.42+Math.sin(t)*.16,pt=view.w<view.h,D=3.9;const rx=Math.cos(a),rz=-Math.sin(a);const tx=me.pos.x-rx*1.05*(view.w>600?1:0),ty=me.pos.y+1.42,tz=me.pos.z-rz*1.05*(view.w>600?1:0);c.position.set(tx+Math.sin(a)*D,ty+.42+Math.sin(t*1.7)*.06,tz+Math.cos(a)*D);c.position.y=Math.max(c.position.y,W.h(c.position.x,c.position.z)+.5);c.lookAt(tx,ty+(pt?-.85:.02),tz);c.fov=pt?58:50;c.updateProjectionMatrix();cam.pos.copy(c.position);return}
 if(S.cine&&S.tn)return kamSinema(c);if(S.dt&&S.tn){const[a,b]=kamDalam(S.ky,S.kp),k=1-Math.exp(-14*dt),C=S.kd=S.kd&&S.kd.t==S.tn?S.kd:{t:S.tn,a,b};for(let i=0;i<3;i++){C.a[i]+=(a[i]-C.a[i])*k;C.b[i]+=(b[i]-C.b[i])*k}c.position.set(...DARI(S.tn,...C.a));{const e=S.skT=damp(S.skT||0,sibuk()?1:0,3,dt),q=DARI(S.tn,...C.b);me.headPos(_v);_v.y-=.14;c.lookAt(lerp(q[0],_v.x,e),lerp(q[1],_v.y,e),lerp(q[2],_v.z,e));c.fov=damp(c.fov,lerp(74,42,e),6,dt)}c.updateProjectionMatrix();cam.pos.copy(c.position);return}S.kd=null;const P=S.photo,sr=sorot(dt),yaw=P?P.yaw+Math.PI:cam.yaw+sr[1],pit=P?P.pitch:lerp(cam.pitch,S.isi?.20:.05,sr[0]),dist=P?P.dist:lerp(cam.dist,S.isi?2.3:1.32,sr[0]);_v.set(me.pos.x,me.pos.y+lerp(lerp(1.52,.95+(me.seat||0)*.8,me.sit),.55,Math.max(me.lie,me.tumble))*(P?.86:1)-me.duck*.35-me.jong*.62,me.pos.z);if(cam.init){cam.t=_v.clone();cam.init=false;cam.d=dist}cam.t.x=damp(cam.t.x,_v.x,18,dt);cam.t.z=damp(cam.t.z,_v.z,18,dt);cam.t.y=damp(cam.t.y,_v.y,9,dt);const sh=P?0:lerp(view.w<view.h?.12:.42,.05,sr[0]),cx=Math.cos(yaw),sx=Math.sin(yaw);const t={x:cam.t.x-cx*sh,y:cam.t.y+.12,z:cam.t.z+sx*sh};let D=dist;for(let q=.25;q<=1;q+=.125){const x=t.x-sx*Math.cos(pit)*dist*q,z=t.z-cx*Math.cos(pit)*dist*q,y=t.y+Math.sin(pit)*dist*q;const g=ground(x,z)+.28;if(y<g&&q>.3){/* naikkan kamera, bukan mendekat */const need=g-y;if(need>1.2)D=Math.min(D,dist*q)}}/* kamera tidak menembus dinding dan atap */{const rf=inRoof(me.pos.x,me.pos.z,.2);for(let q=.12;q<=1;q+=.08){const l=dist*q;if(l>D)break;const x=t.x-sx*Math.cos(pit)*l,z=t.z-cx*Math.cos(pit)*l,y=t.y+Math.sin(pit)*l;let hit=false;for(const b of props.walls){if(b.low)continue;const dx=x-b.x,dz=z-b.z;if(dx*dx+dz*dz>30||y>b.y0+b.h+.2)continue;if(Math.abs(dx*b.c-dz*b.s)<b.hw+.12&&Math.abs(dx*b.s+dz*b.c)<b.hd+.12&&b.hw+b.hd>.6){hit=true;break}}if(rf&&!hit&&y>rf.y-.12&&inRoof(x,z,.1)==rf)hit=true;if(!hit&&S.tn&&diKubah(S.tn,x,y,z))hit=true;if(!hit&&S.tL)for(const q of S.tL)if(diKubah(q,x,y,z))hit=true;if(hit){D=Math.min(D,Math.max(.7,l-dist*.08));break}}}cam.d=damp(cam.d,D,D<cam.d?16:4,dt);
 const x=t.x-sx*Math.cos(pit)*cam.d,z=t.z-cx*Math.cos(pit)*cam.d;let y=t.y+Math.sin(pit)*cam.d;y=Math.max(y,ground(x,z)+.32);const sk=S.gust*.012+(me.spd>4?.004:0);c.position.set(x,y,z);c.lookAt(t.x+sx*3*Math.cos(pit),t.y-Math.sin(pit)*3,t.z+cx*3*Math.cos(pit));if(sk)c.rotateZ(noise(S.t*5,1)*sk),c.rotateX(noise(S.t*6,8)*sk);c.fov=damp(c.fov,P?P.fov:cam.fov+(me.spd>4?5:0)+6*(me.flyBoost||0)+9*(S.lebar||0),5,dt);c.updateProjectionMatrix();cam.pos.copy(c.position)}
function autoExp(dt){gfx.exp.key=lerp(lerp(.118,.098,S.wx?.c||0),.070,U.uNight.value);gfx.exp.k=1-Math.exp(-(S.snapExp?50:1.6)*dt)}

// ---------- ransel ----------
const IKON={air:'<path class="b" d="M19 8h10v5H19z"/><path class="a" d="M17 17c0-2 2-2.500 2-4h10c0 1.500 2 2 2 4v23a2 2 0 0 1-2 2H19a2 2 0 0 1-2-2z"/><path class="c" d="M17 23h14v9H17z"/>',
nasi:'<path class="a" d="M7 20l17-8 17 8v14l-17 9-17-9z"/><path class="c" d="M7 20l17 8 17-8-17-8z"/><path d="M24 28v15M15.500 16l17 8v14M32.500 16l-17 8v14"/>',
roti:'<path class="a" d="M8 24c-3-6 2-11 8-11h16c6 0 11 5 8 11l-2 2v11a2 2 0 0 1-2 2H12a2 2 0 0 1-2-2V26z"/><path class="c" d="M16 20h16v12H16z"/><path d="M24 20v12M16 26h16"/>',
jaket:'<path class="a" d="M18 9h12l9 6 4 20-7 2-3-11v15H15V26l-3 11-7-2 4-20z"/><path class="b" d="M18 9l6 6 6-6M9 15l6 5h18l6-5-9-6-6 6-6-6z"/><path d="M24 15v26"/>',
lampu:'<path class="b" d="M6 20c6-7 30-7 36 0v8c-6-5-30-5-36 0z"/><rect class="a" x="15" y="15" width="18" height="18" rx="5"/><circle class="c" cx="24" cy="24" r="5.500"/>',
mantel:'<path class="a" d="M18 13C10 17 6 26 5 38l9-3 4 6 6-3 6 3 4-6 9 3C42 26 38 17 30 13z"/><path class="c" d="M24 5c-6 0-8 5-7 10 2 4 12 4 14 0 1-5-1-10-7-10z"/><path d="M24 19v19M14 35c0-7 1-11 3-14M34 35c0-7-1-11-3-14"/>',
p3k:'<path d="M18 14v-4h12v4"/><rect class="a" x="7" y="14" width="34" height="26" rx="4"/><path class="c" d="M21 19h6v5h5v6h-5v5h-6v-5h-5v-6h5z"/>',
tenda:'<path class="a" d="M17 11h15l12 27H28z"/><path class="c" d="M17 11l11 27H5z"/><path class="b" d="M17 19l6 19H11z"/>',
tongkat:'<path d="M14 13L30 40M33 11L18 38M27 38l6-2M15 35l6 3"/><path class="a" d="M10 8l5-2 5 9-5 2zM30 5l5 2-3 9-5-2z"/>',
kosong:'<path d="M19 8h10v5H19z"/><path d="M17 17c0-2 2-2.500 2-4h10c0 1.500 2 2 2 4v23a2 2 0 0 1-2 2H19a2 2 0 0 1-2-2zM17 23h14M17 32h14"/>',
sampah:'<path class="b" d="M20 12c-3-2-4-4-3-6h14c1 2 0 4-3 6z"/><path class="a" d="M20 12h8c9 5 13 13 12 21-1 7-7 9-16 9S9 40 8 33c-1-8 3-16 12-21z"/><path d="M17 24c-1 3-1 7 0 10M31 24c1 3 1 7 0 10"/>',
api:'<path class="a" d="M24 8c3 6 10 9 10 17a10 10 0 0 1-20 0c0-5 3-8 5-11 .5 3 2 4 3 4 0-4 0-7 2-10z"/><path class="c" d="M24 19c2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2-5 4-8z"/><path d="M11 38l26-4M11 34l26 4"/>'};
function ransel(on){if(!!S.tas==on)return;if(on&&(S.mode!='play'||S.photo||S.paused||S.busy))return;if(on)petaBesar(false);S.tas=on;$('#tas').hidden=!on;if(on){if(document.pointerLockElement)document.exitPointerLock();snd.ui();isiRansel()}}
function isiRansel(){if(!S.tas)return;const g=S.g,w=weight(),pk=(k,v)=>Math.round(g[k])+'%',L=[['air',bag.air,'Botol air','Minum',bag.air&&g.air<=96],['nasi',bag.nasi,'Nasi bungkus','Makan',bag.nasi&&g.eng<=96],['roti',bag.roti,'Roti dan cokelat','Makan',bag.roti&&g.eng<=96],['lampu',bag.lampu,'Senter kepala',g.lamp?'Matikan':'Nyalakan',bag.lampu],['jaket',bag.jaket,'Jaket tebal',g.jaket?'Lepas (K)':'Pakai (K)',bag.jaket],['mantel',bag.mantel,'Jas hujan',g.mantel?'Lepas':'Pakai',bag.mantel&&!S.dt],['api',1,'Api unggun',S.api?'Padamkan (U)':'Nyalakan (U)',!S.dt],['p3k',bag.p3k,'Kotak P3K',bag.p3k&&'Siap dipakai'],['tenda',bag.tenda,'Tenda',bag.tenda?'Dirikan':S.tn?'Sedang berdiri':'',bag.tenda&&!S.dt],['kosong',bag.kosong,'Botol kosong',bag.kosong&&'Isi di mata air'],['sampah',g.trash+bag.sampah,'Zero Waste',`${g.trash} dari ${props.trash.length} dipungut`]];
 const h=L.map(([k,n,t,a,b])=>`<button data-i="${k}" class="${n||k=='sampah'?'':'no'}${b?' bs':''}" ${b?'':'tabindex="-1"'}><svg viewBox="0 0 48 48" aria-hidden="true">${IKON[k]}</svg><b>${n}</b><span>${t}</span><small>${n||k=='sampah'||a?a||'':'Tidak ada'}</small></button>`).join('');if(S.tasH!=h)$('#tsi').innerHTML=S.tasH=h;$('#tsw').style.transform=`scaleX(${clamp(w/14)})`;$('#tsk').textContent=`${w.toFixed(1).replace('.',',')} kg dari 14 kg`;$('#tsm').disabled=!bag.air||g.air>96;$('#tse').disabled=!(bag.nasi||bag.roti)||g.eng>96;$('#tsm small').textContent=pk('air');$('#tse small').textContent=pk('eng')}
function pakai(k){if(k=='air'||k=='nasi'||k=='roti'||k=='api')ransel(false);if(k=='air')act.drink();else if(k=='nasi'||k=='roti')act.eat(k);else if(k=='lampu')act.lamp();else if(k=='jaket')act.jaket();else if(k=='mantel')act.mantel();else if(k=='api')act.api();else if(k=='tenda')dirikan();isiRansel()}
$('#tsi').onclick=e=>{const b=e.target.closest('button.bs');if(b){b.blur();pakai(b.dataset.i)}};$('#tsm').onclick=()=>pakai('air');$('#tse').onclick=()=>pakai('nasi');$('#tsx').onclick=()=>ransel(false);$('#tas').onclick=e=>{if(e.target.id=='tas')ransel(false)};
// ---------- peta 3D ----------
let peta=null,petaB=null;const isiPeta=(big)=>({x:me.pos.x,z:me.pos.z,yaw:me.yaw,hint:S.hint,top:S.g.top,reached:S.g.reached,dots:room.dots(),radar:devConsole.active&&devConsole.radar,tenda:S.tn,big,k:Math.min(2,devicePixelRatio||1)*(coarse?.72:1),pad:coarse?[46,20,14,20]:[96,50,26,50],t:S.t});
function gambarPeta(){const c=S.mx?$('#mxv'):$('#mapc'),p=S.mx?petaB:peta;if(!p)return;const k=Math.min(2,devicePixelRatio||1),w=Math.round(c.clientWidth*(S.mx?k:2)),h=Math.round(c.clientHeight*(S.mx?k:2));if(!w||!h)return;if(c.width!=w||c.height!=h){c.width=w;c.height=h}if(p.q!=1&&S.mx&&S.t-(p.mv||0)>.2)p.q=1;p.draw(c,isiPeta(!!S.mx))}
function petaBesar(on){if(!!S.mx==on)return;if(on&&(S.mode!='play'||S.photo||S.paused||S.busy))return;if(on)ransel(false);S.mx=on;$('#mapx').hidden=!on;if(on){if(!petaB||petaB.W!=W){petaB=Object.assign(Object.create(Map3D.prototype),peta,{layer:document.createElement('canvas'),key:''})}petaB.yaw=peta.yaw;petaB.pitch=peta.pitch;petaB.zoom=1;petaB.q=1;$('#mxn').textContent='Gunung '+mt.name;{const g=S.g,f=W.trail[S.hint].d/W.length,km=(g.top?2-f:f)*mt.km/2,y=W.mdpl(me.pos.y)-W.mdpl(W.pos[0].y);$('#mxs').innerHTML=[[km.toFixed(1).replace('.',',')+' km','sudah jalan'],[fmt(Math.max(0,Math.round(y)))+' m','di atas basecamp'],[`${W.pos.filter(q=>g.reached.includes(q.idx)).length}/${W.pos.length}`,'pos dilewati']].map(([a,b])=>`<p><b>${a}</b><span>${b}</span></p>`).join('')}if(document.pointerLockElement)document.exitPointerLock();snd.ui();gambarPeta()}}
function petaMasukan(){const c=$('#mxv'),P=new Map;let d0=0;const upd=()=>{petaB.q=.5;petaB.mv=S.t;hudT=Math.min(hudT,.03)};c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);P.set(e.pointerId,[e.clientX,e.clientY]);d0=0};c.onpointermove=e=>{const o=P.get(e.pointerId);if(!o)return;const[dx,dy]=view.vec(e.clientX-o[0],e.clientY-o[1]);o[0]=e.clientX;o[1]=e.clientY;if(P.size>1){const[a,b]=[...P.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(d0)petaB.zoom=clamp(petaB.zoom*d/d0,1,6);d0=d}else{petaB.yaw+=dx*.008;petaB.pitch=clamp(petaB.pitch+dy*.005,.2,1.25)}upd()};c.onpointerup=c.onpointercancel=e=>{P.delete(e.pointerId);d0=0};c.onwheel=e=>{e.preventDefault();petaB.zoom=clamp(petaB.zoom*Math.exp(-e.deltaY*.0012),1,6);upd()}}
let hudT=0;function hud(dt){if(noteT>0&&(noteT-=dt)<=0)$('#toast').classList.remove('on');S.dm=me.spd<.15&&!S.rest?(S.dm||0)+dt:0;if((hudT-=dt)>0)return;hudT=.1;const g=S.g,p=me.pos;$('#mdpl').textContent=fmt(W.mdpl(p.y));$('#clock').textContent=hhmm(S.time);const w=S.wx||{r:0,f:0,c:0};$('#wx').textContent=`${Math.round(lerp(21,6,(W.mdpl(p.y)-1500)/2200)+6*Math.max(0,gfx.sunReal.y)-w.r*3)}°C, ${w.r>.2?'hujan':w.f>.4?'berkabut':w.c>.4?'mendung':U.uNight.value>.6?'malam cerah':'cerah'}`;
 const H_=$('#hud');H_.classList.toggle('brace',S.gust>.2||S.near||keys.has('KeyC'));H_.classList.toggle('duck',!!me.duck&&me.duck>.5);
 for(const k of['stam','air','eng','hot','hp']){const e=$('#s-'+k),v=g[k];e.querySelector('.v').style.strokeDashoffset=100-v;e.classList.toggle('low',statRendah(v))}
 const fc=$('#fx-cold');if(fc)fc.style.setProperty('--cold',clamp((38-g.hot)/38,0,1).toFixed(2));
 const d=W.trail[S.hint].d;let t;if(g.top)t=g.photo?W.pos[0]:W.pos.at(-1);else t=W.pos.find(q=>!g.reached.includes(q.idx)&&q.d>d)||W.pos.at(-1);const m=Math.abs(t.d-d)/W.length*mt.km/2*1000;$('#objn').textContent=g.top?(g.photo?'Lapor ke basecamp':'Foto puncak'):t.name;$('#objd').textContent=m>=1000?(m/1000).toFixed(1).replace('.',',')+' km':Math.round(m/10)*10+' m';
 const i=near(),a=$('#act'),te=$('#te');a.hidden=!i||S.busy;te.hidden=!i;if(i){const lb=i.type=='tolongTeman'?`Tolong ${i.peer.name}`:i.type=='bagiTeman'?`Bagi air ke ${i.peer.name}`:i.type=='turunkan'?`Turunkan ${i.name}`:i.type=='turunGendong'?`Turun dari ${i.name}`:i.type=='bantuNpc'?`Bantu pendaki (${i.butuh=='air'?'Air':'P3K'})`:LBL[i.type];a.querySelector('span').textContent=lb;te.textContent=lb}
 {const a=W.pos.filter(q=>q.d<t.d-1).at(-1)?.d??0,b=g.top?W.length:t.d,f=g.top?1-d/W.length:(d-a)/Math.max(1,b-a);$('#objp').style.transform=`scaleX(${clamp(f)})`}
 gambarPeta();isiRansel();panelTenda();{const q=!!i&&(i.type=='masuk'||i.type=='smp'||i.type=='tolongTeman'||i.type=='bagiTeman')&&!S.busy,n=i?.type=='smp'?'Buang di sini':i?.type=='tolongTeman'||i?.type=='bagiTeman'?'Bagi makanan':'Bongkar';$('#act').classList.toggle('dua',q);$('#tx').hidden=!q;if(q&&$('#tx').textContent!=n)$('#tx').textContent=$('#act em').textContent=n}const c=$('#prof'),W_=c.clientWidth*2,H=c.clientHeight*2;if(c.width!=W_||c.height!=H){c.width=W_;c.height=H}const x=c.getContext('2d');x.clearRect(0,0,W_,H);const X=q=>12+(W_-24)*q/W.length,ys=W.trail,mn=Math.min(W.y0,...W.pos.map(q=>q.y))-8,Y=y=>H-14-(H-30)*(y-mn)/(W.y1-mn);x.lineJoin=x.lineCap='round';const ln=(a,b,s,w)=>{x.beginPath();for(let i=a;i<=b;i+=6)x.lineTo(X(ys[i].d),Y(ys[i].y));x.strokeStyle=s;x.lineWidth=w;x.stroke()};ln(0,ys.length-1,'rgba(0,0,0,.28)',7);ln(0,ys.length-1,'rgba(255,255,255,.55)',3);if(g.top)ln(S.hint,ys.length-1,'#ff6a33',4);else ln(0,S.hint,'#ff6a33',4);for(const q of W.pos){x.beginPath();x.arc(X(q.d),Y(q.y),q.type=='top'?6:4.5,0,7);x.fillStyle=g.reached.includes(q.idx)?'#ff6a33':'#fff';x.fill()}for(const q of room.dots()){const e=ys[q.ti];x.beginPath();x.arc(X(e.d),Y(e.y)-9,devConsole.active&&devConsole.radar?5.5:4.5,0,7);x.fillStyle=devConsole.active&&devConsole.radar?'#38f2d8':'rgba(255,255,255,.75)';x.fill()}x.beginPath();x.arc(X(d),Y(ys[S.hint].y),8,0,7);x.fillStyle='#fff';x.fill();x.strokeStyle='#ff6a33';x.lineWidth=5;x.stroke()}
let skyF=0,last=0,fps=60,scT=0;
function frame(dt){S.t+=dt;U.uTime.value=S.t;weather(dt);if(S.mode=='play'&&!S.paused&&!S.photo)play(dt);else if(S.mode=='menu')S.time+=dt*.004;else if(S.photo&&S.photo.top)me.yaw=S.photo.face;
 me.look=damp(me.look,S.photo||S.mode=='menu'?(S.mode=='menu'?.25*Math.sin(S.t*.2):0):clamp((((cam.yaw-me.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI))-Math.PI,-.9,.9)*(sibuk()?0:.7),4,dt);if(ak?.k&&!S.paused&&S.mode=='play')ak.update(dt,kejadian);const pant=S.mode=='play'&&statRendah(S.g.stam)&&!S.rest&&!S.dt&&!S.down&&!S.cine&&!S.carry&&!air&&!sibuk();
 me.ngos=damp(me.ngos,pant?1:0,8,dt);
 me.update(dt,tapakHiker);updateRepulsorFX(dt);updateTaliTether();npcs(dt);if(warga&&!S.paused){warga.perbarui(dt,gfx.cam,ground,S.mode=='play'?me:null,{jam:S.time%24,hujan:S.mode=='play'?S.wx?.r||0:0,main:S.mode=='play'&&!S.dt&&!sibuk(),t:S.t});keramaian()}if(wPuncak&&!S.paused){wPuncak.perbarui(dt,gfx.cam,ground,S.mode=='play'?me:null,{jam:S.time%24,hujan:S.mode=='play'?S.wx?.r||0:0,main:S.mode=='play'&&!S.dt&&!sibuk(),t:S.t});suasanaPuncak(dt)}if(wKemah&&!S.paused){suasanaKemah();wKemah.perbarui(dt,gfx.cam,ground,S.mode=='play'?me:null,{jam:S.time%24,hujan:S.mode=='play'?S.wx?.r||0:0,main:S.mode=='play'&&!S.dt&&!sibuk(),t:S.t})}if(S.mode=='play'){if(room.on)S.time=room.time();room.frame(dt)}U.uPlayer.value.copy(me.pos);applySun(!skyF);camera(dt);if(lem?.L.length&&!S.paused)lem.update(dt,_w3.set(U.uWind.value.x*(.6+U.uWind.value.z*2.5),0,U.uWind.value.y*(.6+U.uWind.value.z*2.5)),jatuhSampah);for(const q of props.mata)q.update(dt,cam.pos,S.wx?.r||0);tendaFrame(dt);
 const g=S.g,play_=S.mode=='play',on=play_&&g?.lamp&&!S.dt&&!(S.cine&&S.cine.t>2);const hp=me.headPos(_v);const lk=S.photo?me.yaw:cam.yaw;S.spot.position.set(hp.x+Math.sin(me.yaw)*.14,hp.y+.13,hp.z+Math.cos(me.yaw)*.14);S.spot.target.position.set(hp.x+Math.sin(lk)*8,hp.y-1.6-Math.sin(cam.pitch)*4,hp.z+Math.cos(lk)*8);S.spot.intensity=on?(bag.lampu?26:7):0;me.lamp.material.emissiveIntensity=on&&bag.lampu?9:0;gfx.pu.uLamp.value.set(S.spot.position.x,S.spot.position.y,S.spot.position.z,on?1:0);
 S.tl.color.setHex(0xffb060);let tn=null,td=60;for(const t of props.tents){const d=t.position.distanceTo(cam.pos);if(d<td){td=d;tn=t}}if(tn){S.tl.position.copy(tn.position);S.tl.position.y+=.6}S.tl.intensity=tn?.9*U.uNight.value:0;let ad=60;const ac=play_?me.pos:cam.pos;if(props.kemah&&U.uNight.value>.12)for(const q of props.kemah.lentera){const e=Math.hypot(q[0]-ac.x,q[2]-ac.z)+.8;if(e<ad&&e<45){ad=e;S.tl.position.set(q[0],q[1]-.12,q[2]);S.tl.intensity=2.6*U.uNight.value}}for(const f of props.fires){const k=f.m.uniforms.k.value,e=Math.hypot(f.x-ac.x,f.z-ac.z);if(k>.05&&e<ad){ad=e;S.tl.position.set(f.x,f.y+.55,f.z);S.tl.intensity=k*(3.2+.7*Math.sin(S.t*11)*Math.sin(S.t*7.3))*Math.max(.25,U.uNight.value)}}{const r=props.roofs.length&&S.roof;if(r&&U.uNight.value>.1&&!props.fires.some(f=>Math.hypot(f.x-r.x,f.z-r.z)<6)){S.tl.position.set(r.x,r.y-.45,r.z);S.tl.intensity=r.tenda?0:5*U.uNight.value}}if(S.tn?.l&&play_&&Math.hypot(S.tn.x-cam.pos.x,S.tn.z-cam.pos.z)<40){S.tl.position.set(...DARI(S.tn,-.12,1.12,.02));S.tl.color.setHex(0xffc98a);S.tl.intensity=5+.12*Math.sin(S.t*9)}else if(S.tn&&play_&&(S.dt||S.cine?.t>2.4)){/* cahaya siang yang memantul di dalam kain */S.tl.color.setHex(0xffd9b8);S.tl.position.set(...DARI(S.tn,.2,1.2,.3));S.tl.intensity=2.6*Math.max(0,1-U.uNight.value)}
 if(play_&&((me.fly||0)>.04||(me.iron||0)>.04)){const flK=Math.max(me.fly||0,Math.sin((me.iron||0)*Math.PI)*1.25);S.tl.color.setHex(0x3ad8ff);S.tl.position.set(me.pos.x,me.pos.y+.85,me.pos.z);S.tl.intensity=flK*(3.2+(me.flyMove||0)*1.6+(me.flyBoost||0)*2.8)*(.9+.1*Math.sin(S.t*52))}
 props.birds.material.uniforms.c.value.lerp(me.pos,.002);props.birds.visible=!satwa.k.dara&&U.uNight.value<.4;if(!S.paused)satwa.update(dt,{pos:me.pos,spd:S.mode=='play'?me.spd:0,yaw:S.mode=='play'?cam.yaw:me.yaw+Math.PI,cam:gfx.cam,i:S.hint||0,night:U.uNight.value,rain:S.wx?.r||0,wet:U.uWet.value,snd:S.mode=='play'?snd:null,nat});if(skyF++==0){props.birds.material.uniforms.c.value.copy(me.pos);gfx.skyStep(12,true);gfx.skyMix.value=1}else if(!(skyF&1))gfx.skyStep(Qx.sky>>6);if(gfx.newSky){gfx.newSky=false;gfx.skyMix.value=skyF<3?1:0}gfx.skyMix.value=Math.min(1,gfx.skyMix.value+dt*2.2);
 sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=!S.byg2||!(skyF&1)||S.mode!='play';gfx.updateEnv();gfx.cam.updateMatrixWorld();ter.update(gfx.cam);veg.update(gfx.cam,veg.last.x>1e8);const lowc=play_&&g?1-smooth(0,28,g.hp):0;gfx.pu.uDead.value=lowc;gfx.lens(cam.pos.distanceTo(hp),S.photo);if(!(skyF%20))for(const o of props.group.children){if(o.userData.npc)continue;const p=o.position,c=o.userData.c;if(c)o.userData.far=Math.hypot(c[0]-cam.pos.x,c[1]-cam.pos.z)-c[2]>Qx.shDist*.75;else if(!o.isInstancedMesh&&(p.x||p.z))o.userData.far=Math.hypot(p.x-cam.pos.x,p.z-cam.pos.z)>(Qx.level=='low'?110:180)}gfx.reflect(water,sun,veg,ter,props.group);gfx.render(sun);autoExp(dt);if(play_){hud(dt);room.ownDeveloperLabel(gfx.cam)}
 snd.fly(play_&&!S.paused&&S.devFly&&isDeveloper()&&(me.fly||0)>.04,me.flyMove||0,me.flyBoost||0,me.flyVert||0);
 snd.ramai?.(S.mode=='play'&&props.ramai?smooth(26,5,Math.hypot(props.ramai.c[0]-me.pos.x,props.ramai.c[1]-me.pos.z))*(warga?.aktif(S.time%24)??1):0);snd.update(S.t,{alt:clamp((me.pos.y-W.y0)/(W.y1-W.y0)),gust:S.gust||0,rain:S.wx?.r||0,forest:W.m(me.pos.x,me.pos.z,1),day:1-U.uNight.value,roof:!!S.roof&&S.mode=='play',brush:S.mode=='play'?S.brAmt||0:0,breeze:S.brz||0,wet:U.uWet.value,time:S.time%24,pancur:props.mata.reduce((a,m)=>Math.max(a,smooth(16,1.5,Math.hypot(m.x-me.pos.x,m.z-me.pos.z))),0)*(S.mode=='play'?1:0),camp:props.hut&&Math.hypot(props.hut[0]-me.pos.x,props.hut[1]-me.pos.z)<60,lake:mt.lake&&!mt.lake.natural&&Math.hypot(mt.lake.x-me.pos.x,mt.lake.z-me.pos.z)<mt.lake.r*2,fire:props.fires.reduce((a,f)=>Math.max(a,f.m.uniforms.k.value*smooth(9,1.5,Math.hypot(f.x-me.pos.x,f.z-me.pos.z))),0)})}
// penyesuaian beban otomatis. Resolusi gambar tidak pernah diturunkan supaya selalu tajam; yang dikurangi hanya kerapatan rumput,
// jarak semak, lalu seberapa sering bayangan digambar ulang. Dibatalkan bila tidak menambah fps (layar 30 Hz, dll.)
const tn={try:null,noL:0,noB:0};
function lite(on){if(!!S.lite==on)return;S.lite=on;document.body.classList.toggle('hemat',on);if(room.crowd)room.crowd.hemat=on;for(const g of veg.grass){const q=g.geometry;q.userData.n??=q.instanceCount;q.instanceCount=on?q.userData.n*.55|0:q.userData.n}jarakTumbuhan()}
function tune(){const q=tn.try;if(q){tn.try=null;if(fps<q.f*1.05){if(q.k=='l'){lite(false);tn.noL=S.t+120}else{S.byg2=false;tn.noB=S.t+120}}return}
 if(fps<52){if(!S.lite&&S.t>=tn.noL){tn.try={k:'l',f:fps};lite(true)}else if(!S.byg2&&S.t>=tn.noB){tn.try={k:'b',f:fps};S.byg2=true}}}
function loop(t){requestAnimationFrame(loop);if(S.mode=='load')return;const raw=(t-last)/1000||.016;last=t;const dt=Math.min(.05,raw);if(raw<.5)fps=1/lerp(1/fps,raw,.07);scT+=dt;if(scT>1.6&&!S.noScale&&S.mode=='play'){scT=0;tune()}frame(dt)}
// ---------- masukan ----------
const joy={x:0,y:0};addEventListener('keydown',e=>{if(e.target.tagName=='INPUT'||e.target.tagName=='SELECT'||$('#dlg').open)return;if(S.mode!='play')return;if((e.code=='Backquote'||e.code=='F2')&&isDeveloper()&&!S.photo&&!S.paused){e.preventDefault();return devConsole.toggle()}if(devConsole.open){if(e.code=='Escape'){e.preventDefault();devConsole.setOpen(false)}return}if(S.devFly&&e.ctrlKey&&!e.altKey&&!e.metaKey){e.preventDefault();return}if(['Space','ArrowUp','ArrowDown','Tab','Escape','PageDown'].includes(e.code))e.preventDefault();if(e.repeat)return;if((e.code=='Enter'||e.code=='NumpadEnter')&&room.in&&!S.photo&&!S.paused){e.preventDefault();return room.chat()}press(e.code)});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());addEventListener('beforeunload',e=>{if(S.mode=='play'&&S.devFly){e.preventDefault();e.returnValue=''}});
function press(c){if(c=='Escape'){if(devConsole.open)devConsole.setOpen(false);else if(devBuilder.open)devBuilder.setOpen(false);else if(S.mx)petaBesar(false);else if(S.tas)ransel(false);else if(S.photo)endPhoto();else open('pause');return}if(S.photo||S.paused||S.cine)return;if(S.dt&&!room.key(c)||S.dt&&!['KeyV','KeyB'].includes(c)){const k={KeyL:'l',KeyK:'k',KeyI:'i',Tab:'i',KeyT:'t',KeyE:'e',KeyX:'x'}[c];if(k)return S.busy?0:aksiTenda(k);if(!['KeyQ','KeyF','KeyM','KeyN'].includes(c)||S.busy)return}keys.add(c);if(room.key(c)&&c=='KeyV'||c=='KeyB')return;if(c=='KeyG')me.waveT=2.6;if(c=='KeyQ')act.drink();if(c=='KeyF')act.eat();if(!S.devFly&&c=='KeyR')act.rest();if(!S.devFly&&c=='KeyT')act.lie();if(c=='KeyL')act.lamp();if(c=='KeyJ')act.mantel();if(c=='KeyK')act.jaket();if(c=='KeyU')act.api();if(c=='KeyZ'&&(!S.devFly||isDeveloper()))mulaiGendong();if(c=='KeyE')interact();if(c=='KeyX'){const ni=near(),t=ni?.type;if(S.carry)lepasGendong(true,false);else if(S.tether?.mode=='puller')lepasIkat(true,false);else if(t=='masuk')bongkar();else if(t=='smp')buang();else if(t=='tolongTeman'||t=='bagiTeman')kirimCoop(ni.peer,'makan');else if(ak?.k==AK.plat)lepasPlat(false)}if(c=='KeyP')photo(false);if(c=='KeyM')petaBesar(!S.mx);if(c=='KeyI'||c=='Tab')ransel(!S.tas);if(c=='KeyN'){snd.toggle();toast(snd.on?'Suara nyala':'Suara mati','',1.6)}if(c=='KeyH'){const L=['auto','full','off'];opt.hud=L[(L.indexOf(opt.hud||'auto')+1)%3];store.set('opt',opt);toast('Tampilan '+{auto:'ringkas',full:'lengkap',off:'bersih'}[opt.hud],'',1.6)}}
const cEl=$('#c');let drag=null;const turn=(dx,dy)=>{const s=.0032*opt.sens;if(S.photo){S.photo.yaw-=dx*s;S.photo.pitch=clamp(S.photo.pitch+dy*s,-.45,1.2)}else if(S.dt){S.ky-=dx*s;S.kp=clamp(S.kp+dy*s,-.5,.5)}else if(S.mode=='play'){if(S.skA&&Math.abs(dx)+Math.abs(dy)>1.5)lepasSorot();cam.yaw-=dx*s;cam.pitch=clamp(cam.pitch+dy*s,-.55,1.25)}};
cEl.addEventListener('pointerdown',e=>{if(S.mode!='play')return;snd.start();if(e.pointerType=='mouse'&&!S.photo&&!S.paused&&!S.dt&&!S.cine&&!devBuilder.open){const r=cEl.requestPointerLock?.();r?.catch?.(()=>{})}drag={id:e.pointerId,x:e.clientX,y:e.clientY};try{cEl.setPointerCapture(e.pointerId)}catch{}});cEl.addEventListener('pointermove',e=>{if(document.pointerLockElement==cEl)return turn(e.movementX,e.movementY);if(drag&&drag.id==e.pointerId){const k=e.pointerType=='touch'?1.7:1;const[vx,vy]=view.vec(e.clientX-drag.x,e.clientY-drag.y);turn(vx*k,vy*k);drag.x=e.clientX;drag.y=e.clientY}});addEventListener('pointerup',e=>{if(drag?.id==e.pointerId)drag=null});let wasL=false;document.addEventListener('pointerlockchange',()=>{const l=!!document.pointerLockElement;if(wasL&&!l&&S.mode=='play'&&!S.photo&&!S.mx&&!S.tas&&!S.dt&&!S.cine&&!devConsole.open&&!devBuilder.open&&!$('#dlg').open&&document.hasFocus()){if(room.typing)room.close();else if(!room.asking)open('pause')}wasL=l});
cEl.addEventListener('wheel',e=>{e.preventDefault();if(S.photo)S.photo.fov=clamp(S.photo.fov+e.deltaY*.02,18,75);else cam.dist=clamp(cam.dist*(1+e.deltaY*.0011),2.1,11)},{passive:false});cEl.addEventListener('contextmenu',e=>e.preventDefault());
// di HP: masuk layar penuh dan kunci arah horizontal bila browser mendukung; bila tidak, putaran CSS yang bekerja
if(coarse)addEventListener('click',e=>{if(document.fullscreenElement||!e.target.closest?.('#start,#toPack,#together,#resume,#rgo'))return;const q=document.documentElement.requestFullscreen?.({navigationUI:'hide'});q?.then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})},true);
{const s=$('#stick'),i=s.firstElementChild;let id=null;const mv=e=>{const r=s.getBoundingClientRect();let[x,y]=view.vec((e.clientX-r.left-r.width/2)/(r.width*.4),(e.clientY-r.top-r.height/2)/(r.height*.4));const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}joy.x=x;joy.y=y;i.style.transform=`translate(${x*r.width*.3}px,${y*r.width*.3}px)`};s.onpointerdown=e=>{id=e.pointerId;s.setPointerCapture(id);mv(e)};s.onpointermove=e=>e.pointerId==id&&mv(e);s.onpointerup=s.onpointercancel=()=>{id=null;joy.x=joy.y=0;i.style.transform=''}}
$$('#tb button[data-k],#tm button[data-k],#tr button,.st[data-k]').forEach(b=>{b.onpointerdown=e=>{e.preventDefault();press(b.dataset.k);if(b.closest('#mo'))$('#more').click()};b.onpointerup=b.onpointercancel=b.onpointerleave=()=>keys.delete(b.dataset.k)});
let rszT=0;const onResize=()=>{if(!gfx)return;if(!mobile)return gfx.resize();clearTimeout(rszT);rszT=setTimeout(()=>gfx&&gfx.resize(),160)};
addEventListener('resize',onResize);addEventListener('orientationchange',onResize);document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();if(S.mode=='play')save()}});
window.G={S,cam,room,devConsole,devBuilder,U,keys,get W(){return W},get gfx(){return gfx},get me(){return me},get props(){return props},get veg(){return veg},get nat(){return nat},get satwa(){return satwa},ground,dirikan,bongkar,masukTenda,keluarTenda,tidur,masak,lampuTenda,ambilPlat,lepasPlat,turunCepat,buatApi,padamkanApi,seduhApi,startRest,stand,fallBig,get fps(){return fps},get bag(){return bag},frame,press,begin,near,tp(i){const p=W.trail[clamp(i,0,W.trail.length-1)],q=W.trail[Math.min(i+4,W.trail.length-1)];me.pos.set(p.x,ground(p.x,p.z),p.z);if(q!=p)me.yaw=cam.yaw=Math.atan2(q.x-p.x,q.z-p.z);S.hint=i;cam.init=true;veg.last.x=1e9}};
function susul(p){if(S.down||S.busy||S.cine)return;const n=W.near(p.h.pos.x,p.h.pos.z).i;S.safe={i:clamp(n-2,2,W.trail.length-3),d:1};S.g.skip=true;aturSisiObby(S.safe.i);respawn();toast('Menyusul '+p.name,`${fmt(W.mdpl(me.pos.y))} mdpl`,3)}
boot().catch(e=>{console.error(e);$('#lt').textContent='Ada berkas yang gagal dimuat: '+e.message+'. ';const b=document.createElement('button');b.textContent='Coba lagi';b.className='gh';b.style.cssText='display:block;margin-top:16px';b.onclick=()=>location.reload();$('#lt').append(b)});
