// Alat Editor & Builder Dunia / Obby in-game khusus akun developer
import * as T from 'three';
import {isDeveloper} from './developer.js';

const $=s=>document.querySelector(s);
const el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;return e};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rid=()=>Math.random().toString(36).slice(2,9);

export const BUILD_TYPES=[
 {id:'box',label:'Balok Pijakan',w:2.6,h:0.45,d:2.6,col:'#38bdf8',mat:'std'},
 {id:'plank',label:'Papan Titian',w:1.2,h:0.24,d:4.6,col:'#c08457',mat:'wood'},
 {id:'cyl',label:'Pilar Bulat',w:2.0,h:0.55,d:2.0,col:'#94a3b8',mat:'std'},
 {id:'ramp',label:'Tanjakan',w:2.2,h:0.32,d:4.2,col:'#f59e0b',mat:'wood'},
 {id:'bounce',label:'Trampolin Pantul',w:2.2,h:0.42,d:2.2,col:'#22c55e',mat:'neon'},
 {id:'move',label:'Platform Bergerak',w:2.4,h:0.40,d:2.4,col:'#a855f7',mat:'neon',mot:'y',amp:2.2,spd:1.6},
 {id:'wall',label:'Dinding',w:3.6,h:2.6,d:0.5,col:'#64748b',mat:'std'},
 {id:'flag',label:'Tiang Bendera',w:0.55,h:3.2,d:0.55,col:'#ef4444',mat:'neon'}
];

const MATS=[
 ['std','Standar / Batu'],
 ['wood','Kayu'],
 ['metal','Logam'],
 ['neon','Neon Menyala'],
 ['glass','Kaca Transparan']
];

const SWATCHES=[
 '#ef4444','#f59e0b','#eab308','#22c55e','#06b6d4',
 '#3b82f6','#a855f7','#f8fafc','#c08457','#334155'
];

function makeMaterial(col,mat){
 const color=new T.Color(col||'#38bdf8');
 if(mat=='neon'){
  return new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:0.85,roughness:0.25,metalness:0.15});
 }
 if(mat=='metal'){
  return new T.MeshStandardMaterial({color,roughness:0.26,metalness:0.82});
 }
 if(mat=='glass'){
  return new T.MeshStandardMaterial({color,roughness:0.12,metalness:0.1,transparent:true,opacity:0.48});
 }
 if(mat=='wood'){
  return new T.MeshStandardMaterial({color,roughness:0.86,metalness:0.02});
 }
 return new T.MeshStandardMaterial({color,roughness:0.76,metalness:0.08});
}

function buildGeometry(item){
 const w=clamp(Number(item.w)||2.4,0.3,24);
 const h=clamp(Number(item.h)||0.45,0.15,18);
 const d=clamp(Number(item.d)||2.4,0.3,24);
 if(item.type=='cyl'){
  return new T.CylinderGeometry(w*0.5,w*0.5,h,20);
 }
 if(item.type=='ramp'){
  const g=new T.BoxGeometry(w,h,d);
  g.rotateX(-0.34);
  return g;
 }
 if(item.type=='flag'){
  return new T.CylinderGeometry(0.06,0.08,h,10);
 }
 return new T.BoxGeometry(w,h,d);
}

export class DevBuilder{
 constructor(api){
  this.api=api;
  this.open=false;
  this.built=false;
  this.group=new T.Group();
  this.group.name='DevBuilderGroup';
  this.items=[];       // custom objects [{id,type,x,y,z,yaw,w,h,d,col,mat,mot,amp,spd,mesh,cx,cy,cz}]
  this.edits={};       // built-in obby edits keyed by index: {dx,dy,dz,sx,sy,sz,col,mat,del}
  this.origObby=new Map();
  this.sel=null;       // {kind:'custom',id} | {kind:'obby',idx}
  this.stepSize=1;
  this.addType='box';
  this.addCol='#38bdf8';
  this.addMat='std';
  this.undoStack=[];
  this.ray=new T.Raycaster();
  this.ndc=new T.Vector2();
  this.helper=null;
  this.syncTimer=0;
 }

 mount(){
  if(this.built)return;
  this.built=true;
  this.panel=$('#dev-builder');
  if(!this.panel)return;
  this.buildUI();
  this.bindCanvasClick();
 }

 attachScene(scene){
  if(!scene)return;
  if(this.group.parent!==scene)scene.add(this.group);
  this.origObby.clear();
  this.clearMeshes();
  this.loadLocal();
 }

 get mountainId(){return this.api.mountainId?.()||'prau'}
 get storageKey(){return `jp.dev.build.${this.mountainId}`}

 setOpen(on){
  const want=Boolean(on)&&isDeveloper()&&this.api.inPlay();
  this.open=want;
  if(this.panel)this.panel.hidden=!want;
  if(!want)this.select(null);
  else this.refreshUI();
  this.api.onToggle?.(want);
  return this.open;
 }

 toggle(){this.setOpen(!this.open);return this.open}

 syncAuth(){
  if(!isDeveloper()&&this.open)this.setOpen(false);
 }

 buildUI(){
  const p=this.panel;
  p.innerHTML=`
   <header>
    <div class="db-head"><b>OBBY STUDIO</b><small id="db-count">0 objek</small></div>
    <button id="db-close" class="ic" type="button" aria-label="Tutup editor">&times;</button>
   </header>
   <div class="db-body">
    <div class="db-sec">
     <div class="db-lbl">Tambah Objek / Obby</div>
     <div class="db-row">
      <select id="db-type">${BUILD_TYPES.map(t=>`<option value="${t.id}">${t.label}</option>`).join('')}</select>
      <button id="db-add" class="dev-act db-pri" type="button">+ Tambah</button>
     </div>
     <small class="db-hint">Klik objek di layar 3D untuk memilih (termasuk obby bawaan).</small>
    </div>
    <div id="db-sel-empty" class="db-empty">Belum ada objek dipilih. Tambah baru atau klik objek di dunia 3D.</div>
    <div id="db-sel-box" hidden>
     <div class="db-sec">
      <div class="db-sel-bar"><b id="db-sel-name">Objek</b><span id="db-sel-tag"></span></div>
      <div class="db-lbl">Pindah / Relokasi <span class="db-steps" id="db-steps"><button type="button" data-s="0.25">0.25m</button><button type="button" data-s="1" class="on">1m</button><button type="button" data-s="3">3m</button></span></div>
      <div class="db-grid3">
       <button type="button" data-mv="-x">X-</button><button type="button" data-mv="x">X+</button><button type="button" data-snap="front">Depanku</button>
       <button type="button" data-mv="-y">Y-</button><button type="button" data-mv="y">Y+</button><button type="button" data-snap="feet">Bawah Kaki</button>
       <button type="button" data-mv="-z">Z-</button><button type="button" data-mv="z">Z+</button><button type="button" data-snap="ground">Ke Tanah</button>
      </div>
     </div>
     <div class="db-sec">
      <div class="db-lbl">Putar & Ukuran</div>
      <div class="db-grid2">
       <label>Rotasi <input id="db-rot" type="range" min="0" max="360" step="5" value="0"></label>
       <label>Lebar (W) <input id="db-w" type="range" min="0.4" max="14" step="0.2" value="2.4"></label>
       <label>Tebal (H) <input id="db-h" type="range" min="0.2" max="10" step="0.1" value="0.45"></label>
       <label>Panjang (D) <input id="db-d" type="range" min="0.4" max="14" step="0.2" value="2.4"></label>
      </div>
     </div>
     <div class="db-sec">
      <div class="db-lbl">Warna & Bahan</div>
      <div class="db-row">
       <input id="db-col" type="color" value="#38bdf8" aria-label="Pilih warna">
       <select id="db-mat">${MATS.map(([v,l])=>`<option value="${v}">${l}</option>`).join('')}</select>
      </div>
      <div id="db-swatches" class="db-sw"></div>
     </div>
     <div class="db-sec" id="db-mot-sec">
      <div class="db-lbl">Gerak Platform</div>
      <div class="db-row">
       <select id="db-mot">
        <option value="none">Diam</option>
        <option value="y">Naik-Turun</option>
        <option value="x">Maju-Mundur</option>
       </select>
       <input id="db-amp" type="range" min="0.5" max="8" step="0.5" value="2" title="Jarak gerak">
      </div>
     </div>
     <div class="db-actions">
      <button id="db-dup" type="button">Duplikat</button>
      <button id="db-del" type="button" class="db-danger">Hapus</button>
     </div>
    </div>
    <div class="db-foot">
     <button id="db-undo" type="button">Undo</button>
     <button id="db-exp" type="button">Export</button>
     <button id="db-imp" type="button">Import</button>
     <button id="db-reset" type="button" class="db-danger">Reset</button>
    </div>
   </div>`;

  $('#db-close').onclick=()=>this.setOpen(false);
  const typeSel=$('#db-type');
  typeSel.onchange=()=>{
   this.addType=typeSel.value;
   const def=BUILD_TYPES.find(t=>t.id==this.addType);
   if(def){this.addCol=def.col;this.addMat=def.mat}
  };
  $('#db-add').onclick=()=>this.addObject(typeSel.value);

  const sw=$('#db-swatches');
  for(const hex of SWATCHES){
   const b=el('button','');
   b.type='button';b.style.background=hex;b.title=hex;
   b.onclick=()=>this.applyColor(hex);
   sw.append(b);
  }

  $('#db-steps').querySelectorAll('button').forEach(b=>{
   b.onclick=()=>{
    this.stepSize=Number(b.dataset.s)||1;
    $('#db-steps').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));
   };
  });

  p.querySelectorAll('[data-mv]').forEach(b=>{
   b.onclick=()=>{
    const d=b.dataset.mv,s=this.stepSize;
    if(d=='x')this.nudge(s,0,0);
    else if(d=='-x')this.nudge(-s,0,0);
    else if(d=='y')this.nudge(0,s,0);
    else if(d=='-y')this.nudge(0,-s,0);
    else if(d=='z')this.nudge(0,0,s);
    else if(d=='-z')this.nudge(0,0,-s);
   };
  });

  p.querySelectorAll('[data-snap]').forEach(b=>{
   b.onclick=()=>this.snapSelected(b.dataset.snap);
  });

  $('#db-rot').oninput=e=>this.applyTransform({yaw:Number(e.target.value)*Math.PI/180});
  $('#db-w').oninput=e=>this.applyTransform({w:Number(e.target.value)});
  $('#db-h').oninput=e=>this.applyTransform({h:Number(e.target.value)});
  $('#db-d').oninput=e=>this.applyTransform({d:Number(e.target.value)});
  $('#db-col').oninput=e=>this.applyColor(e.target.value);
  $('#db-mat').onchange=e=>this.applyMaterial(e.target.value);
  $('#db-mot').onchange=e=>this.applyMotion(e.target.value,Number($('#db-amp').value)||2);
  $('#db-amp').oninput=e=>this.applyMotion($('#db-mot').value,Number(e.target.value)||2);
  $('#db-dup').onclick=()=>this.duplicateSelected();
  $('#db-del').onclick=()=>this.deleteSelected();
  $('#db-undo').onclick=()=>this.undo();
  $('#db-exp').onclick=()=>this.exportJSON();
  $('#db-imp').onclick=()=>this.importJSON();
  $('#db-reset').onclick=()=>this.resetMountain();
 }

 bindCanvasClick(){
  const cv=$('#c');
  if(!cv)return;
  let downX=0,downY=0;
  cv.addEventListener('pointerdown',e=>{downX=e.clientX;downY=e.clientY});
  cv.addEventListener('pointerup',e=>{
   if(!this.open||!isDeveloper()||!this.api.inPlay())return;
   if(e.button!==0)return;
   if(Math.hypot(e.clientX-downX,e.clientY-downY)>7)return;
   if(document.pointerLockElement)return;
   const cam=this.api.camera?.();
   if(!cam)return;
   const rect=cv.getBoundingClientRect();
   this.ndc.set(((e.clientX-rect.left)/rect.width)*2-1,-((e.clientY-rect.top)/rect.height)*2+1);
   this.ray.setFromCamera(this.ndc,cam);
   const cMeshes=this.items.map(it=>it.mesh).filter(Boolean);
   const hits=this.ray.intersectObjects(cMeshes,true);
   if(hits.length){
    let obj=hits[0].object;
    while(obj&&!obj.userData.buildId&&obj.parent)obj=obj.parent;
    if(obj?.userData.buildId){
     this.select({kind:'custom',id:obj.userData.buildId});
     return;
    }
   }
   const obbyList=this.api.obbyList?.()||[];
   const oMeshes=obbyList.map((o,idx)=>o.mesh&&o.mesh.visible?o.mesh:null).filter(Boolean);
   const ohits=this.ray.intersectObjects(oMeshes,true);
   if(ohits.length){
    let obj=ohits[0].object;
    while(obj&&!oMeshes.includes(obj)&&obj.parent)obj=obj.parent;
    const idx=obbyList.findIndex(o=>o.mesh===obj);
    if(idx>=0){
     this.select({kind:'obby',idx});
     return;
    }
   }
  });
 }

 pushUndo(){
  this.undoStack.push(JSON.stringify(this.serialize()));
  if(this.undoStack.length>30)this.undoStack.shift();
 }

 undo(){
  if(!this.undoStack.length)return this.api.toast?.('Tidak ada langkah untuk dibatalkan','',2);
  const prev=JSON.parse(this.undoStack.pop());
  this.applyData(prev,true);
  this.api.toast?.('Perubahan dibatalkan (Undo)','',1.8);
 }

 addObject(typeId){
  const def=BUILD_TYPES.find(t=>t.id==typeId)||BUILD_TYPES[0];
  const me=this.api.player?.();
  if(!me)return;
  this.pushUndo();
  const dist=3.6;
  const x=me.pos.x+Math.sin(me.yaw)*dist;
  const z=me.pos.z+Math.cos(me.yaw)*dist;
  const gy=this.api.ground?.(x,z)??me.pos.y;
  const y=this.api.isFly?.()?me.pos.y:Math.max(gy+def.h*0.5,me.pos.y+0.1);
  const item={
   id:rid(),type:def.id,
   x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2),
   yaw:+me.yaw.toFixed(3),
   w:def.w,h:def.h,d:def.d,
   col:def.col,mat:def.mat,
   mot:def.mot||'none',amp:def.amp||2,spd:def.spd||1.6
  };
  this.spawnItemMesh(item);
  this.items.push(item);
  this.select({kind:'custom',id:item.id});
  this.commit();
  this.api.toast?.(`Ditambahkan: ${def.label}`,'Gunakan panel Obby Studio untuk geser & warnai',2.2);
 }

 spawnItemMesh(item){
  if(item.mesh){
   item.mesh.removeFromParent();
   item.mesh.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose()});
  }
  const mat=makeMaterial(item.col,item.mat);
  const mesh=new T.Mesh(buildGeometry(item),mat);
  mesh.castShadow=true;mesh.receiveShadow=true;
  if(item.type=='flag'){
   const cloth=new T.Mesh(new T.BoxGeometry(0.9,0.52,0.06),makeMaterial(item.col,'neon'));
   cloth.position.set(0.45,item.h*0.36,0);
   mesh.add(cloth);
  }else if(item.type=='bounce'){
   const ring=new T.Mesh(new T.TorusGeometry(Math.min(item.w,item.d)*0.36,0.06,8,20),makeMaterial('#fef08a','neon'));
   ring.rotation.x=Math.PI/2;ring.position.y=item.h*0.52;
   mesh.add(ring);
  }
  mesh.position.set(item.x,item.y,item.z);
  mesh.rotation.y=item.yaw||0;
  mesh.userData.buildId=item.id;
  item.cx=item.x;item.cy=item.y;item.cz=item.z;
  item.mesh=mesh;
  this.group.add(mesh);
  return mesh;
 }

 select(sel){
  this.sel=sel;
  if(this.helper){this.helper.removeFromParent();this.helper.dispose();this.helper=null}
  const mesh=this.selectedMesh();
  if(mesh&&this.group.parent){
   this.helper=new T.BoxHelper(mesh,0x7bf5dc);
   this.group.parent.add(this.helper);
  }
  this.refreshUI();
 }

 selectedItem(){
  if(this.sel?.kind=='custom')return this.items.find(it=>it.id===this.sel.id)||null;
  return null;
 }

 selectedObby(){
  if(this.sel?.kind=='obby'){
   const list=this.api.obbyList?.()||[];
   return list[this.sel.idx]||null;
  }
  return null;
 }

 selectedMesh(){
  const it=this.selectedItem();
  if(it)return it.mesh;
  const ob=this.selectedObby();
  if(ob)return ob.mesh;
  return null;
 }

 ensureOrigObby(idx,ob){
  if(this.origObby.has(idx))return this.origObby.get(idx);
  const orig={
   x:ob.x,y:ob.y,z:ob.z,
   baseX:ob.baseX,baseY:ob.baseY,baseZ:ob.baseZ,
   hw:ob.hw,hd:ob.hd,r:ob.r,
   sx:ob.mesh.scale.x,sy:ob.mesh.scale.y,sz:ob.mesh.scale.z,
   mx:ob.mesh.position.x,my:ob.mesh.position.y,mz:ob.mesh.position.z
  };
  this.origObby.set(idx,orig);
  return orig;
 }

 applyObbyEdit(idx,ed){
  const list=this.api.obbyList?.()||[];
  const ob=list[idx];
  if(!ob||!ob.mesh)return;
  const orig=this.ensureOrigObby(idx,ob);
  if(ed.del){
   ob.fState=2;ob.mesh.visible=false;ob.mesh.userData.gone=true;
   return;
  }
  ob.fState=0;ob.mesh.visible=true;ob.mesh.userData.gone=false;
  const dx=ed.dx||0,dy=ed.dy||0,dz=ed.dz||0;
  const sx=ed.sx||1,sy=ed.sy||1,sz=ed.sz||1;
  ob.x=orig.x+dx;ob.y=orig.y+dy;ob.z=orig.z+dz;
  if(orig.baseX!=null)ob.baseX=orig.baseX+dx;
  if(orig.baseY!=null)ob.baseY=orig.baseY+dy;
  if(orig.baseZ!=null)ob.baseZ=orig.baseZ+dz;
  if(orig.hw!=null)ob.hw=orig.hw*sx;
  if(orig.hd!=null)ob.hd=orig.hd*sz;
  if(orig.r!=null)ob.r=orig.r*Math.max(sx,sz);
  ob.mesh.position.set(orig.mx+dx,orig.my+dy,orig.mz+dz);
  ob.mesh.scale.set(orig.sx*sx,orig.sy*sy,orig.sz*sz);
  if(ed.col){
   const m=makeMaterial(ed.col,ed.mat||'std');
   ob.mesh.traverse(o=>{if(o.isMesh)o.material=m});
  }
 }

 nudge(dx,dy,dz){
  const it=this.selectedItem();
  if(it){
   this.pushUndo();
   it.x=+(it.x+dx).toFixed(2);
   it.y=+(it.y+dy).toFixed(2);
   it.z=+(it.z+dz).toFixed(2);
   it.cx=it.x;it.cy=it.y;it.cz=it.z;
   it.mesh.position.set(it.x,it.y,it.z);
   this.commit();
   return;
  }
  const ob=this.selectedObby();
  if(ob){
   this.pushUndo();
   const ed=this.edits[this.sel.idx]||(this.edits[this.sel.idx]={dx:0,dy:0,dz:0,sx:1,sy:1,sz:1});
   ed.dx=+(ed.dx+dx).toFixed(2);ed.dy=+(ed.dy+dy).toFixed(2);ed.dz=+(ed.dz+dz).toFixed(2);
   this.applyObbyEdit(this.sel.idx,ed);
   this.commit();
  }
 }

 snapSelected(mode){
  const me=this.api.player?.();
  if(!me)return;
  const it=this.selectedItem();
  if(it){
   this.pushUndo();
   if(mode=='front'){
    it.x=+(me.pos.x+Math.sin(me.yaw)*3.2).toFixed(2);
    it.z=+(me.pos.z+Math.cos(me.yaw)*3.2).toFixed(2);
    it.y=+(me.pos.y+0.2).toFixed(2);
   }else if(mode=='feet'){
    it.x=+me.pos.x.toFixed(2);
    it.z=+me.pos.z.toFixed(2);
    it.y=+(me.pos.y-it.h*0.5-0.02).toFixed(2);
   }else if(mode=='ground'){
    const gy=this.api.ground?.(it.x,it.z)??it.y;
    it.y=+(gy+it.h*0.5).toFixed(2);
   }
   it.cx=it.x;it.cy=it.y;it.cz=it.z;
   it.mesh.position.set(it.x,it.y,it.z);
   this.commit();
   return;
  }
  const ob=this.selectedObby();
  if(ob){
   this.pushUndo();
   const orig=this.ensureOrigObby(this.sel.idx,ob);
   const ed=this.edits[this.sel.idx]||(this.edits[this.sel.idx]={dx:0,dy:0,dz:0,sx:1,sy:1,sz:1});
   if(mode=='front'){
    ed.dx=+(me.pos.x+Math.sin(me.yaw)*3.2-orig.x).toFixed(2);
    ed.dz=+(me.pos.z+Math.cos(me.yaw)*3.2-orig.z).toFixed(2);
    ed.dy=+(me.pos.y-orig.y).toFixed(2);
   }else if(mode=='feet'){
    ed.dx=+(me.pos.x-orig.x).toFixed(2);
    ed.dz=+(me.pos.z-orig.z).toFixed(2);
    ed.dy=+(me.pos.y-0.05-orig.y).toFixed(2);
   }else if(mode=='ground'){
    const gy=this.api.ground?.(ob.x,ob.z)??ob.y;
    ed.dy=+(gy-orig.y).toFixed(2);
   }
   this.applyObbyEdit(this.sel.idx,ed);
   this.commit();
  }
 }

 applyTransform(patch){
  const it=this.selectedItem();
  if(it){
   if(patch.yaw!=null)it.yaw=+patch.yaw.toFixed(3);
   const geomChanged=(patch.w!=null&&patch.w!==it.w)||(patch.h!=null&&patch.h!==it.h)||(patch.d!=null&&patch.d!==it.d);
   if(patch.w!=null)it.w=+patch.w;
   if(patch.h!=null)it.h=+patch.h;
   if(patch.d!=null)it.d=+patch.d;
   if(geomChanged)this.spawnItemMesh(it);
   else if(it.mesh)it.mesh.rotation.y=it.yaw||0;
   this.select(this.sel);
   this.commit(true);
   return;
  }
  const ob=this.selectedObby();
  if(ob){
   const ed=this.edits[this.sel.idx]||(this.edits[this.sel.idx]={dx:0,dy:0,dz:0,sx:1,sy:1,sz:1});
   if(patch.w!=null)ed.sx=+(patch.w/2.4).toFixed(2);
   if(patch.h!=null)ed.sy=+(patch.h/0.45).toFixed(2);
   if(patch.d!=null)ed.sz=+(patch.d/2.4).toFixed(2);
   this.applyObbyEdit(this.sel.idx,ed);
   this.commit(true);
  }
 }

 applyColor(hex){
  const colEl=$('#db-col');if(colEl)colEl.value=hex;
  const it=this.selectedItem();
  if(it){
   this.pushUndo();
   it.col=hex;
   this.spawnItemMesh(it);
   this.select(this.sel);
   this.commit();
   return;
  }
  const ob=this.selectedObby();
  if(ob){
   this.pushUndo();
   const ed=this.edits[this.sel.idx]||(this.edits[this.sel.idx]={dx:0,dy:0,dz:0,sx:1,sy:1,sz:1});
   ed.col=hex;ed.mat=$('#db-mat').value||'std';
   this.applyObbyEdit(this.sel.idx,ed);
   this.commit();
  }
 }

 applyMaterial(mat){
  const it=this.selectedItem();
  if(it){
   this.pushUndo();
   it.mat=mat;
   this.spawnItemMesh(it);
   this.select(this.sel);
   this.commit();
   return;
  }
  const ob=this.selectedObby();
  if(ob){
   this.pushUndo();
   const ed=this.edits[this.sel.idx]||(this.edits[this.sel.idx]={dx:0,dy:0,dz:0,sx:1,sy:1,sz:1});
   ed.col=ed.col||$('#db-col').value||'#38bdf8';
   ed.mat=mat;
   this.applyObbyEdit(this.sel.idx,ed);
   this.commit();
  }
 }

 applyMotion(mot,amp){
  const it=this.selectedItem();
  if(!it)return;
  this.pushUndo();
  it.mot=mot;it.amp=amp;it.spd=it.spd||1.6;
  this.commit();
 }

 duplicateSelected(){
  const it=this.selectedItem();
  if(!it)return this.api.toast?.('Duplikat hanya untuk objek kustom','',2);
  this.pushUndo();
  const copy={...it,id:rid(),mesh:null,x:+(it.x+Math.sin(it.yaw||0)*2.6).toFixed(2),z:+(it.z+Math.cos(it.yaw||0)*2.6).toFixed(2)};
  this.spawnItemMesh(copy);
  this.items.push(copy);
  this.select({kind:'custom',id:copy.id});
  this.commit();
 }

 deleteSelected(){
  const it=this.selectedItem();
  if(it){
   this.pushUndo();
   it.mesh?.removeFromParent();
   this.items=this.items.filter(x=>x.id!==it.id);
   this.select(null);
   this.commit();
   this.api.toast?.('Objek dihapus','',1.8);
   return;
  }
  const ob=this.selectedObby();
  if(ob){
   this.pushUndo();
   const ed=this.edits[this.sel.idx]||(this.edits[this.sel.idx]={dx:0,dy:0,dz:0,sx:1,sy:1,sz:1});
   ed.del=true;
   this.applyObbyEdit(this.sel.idx,ed);
   this.select(null);
   this.commit();
   this.api.toast?.('Pijakan obby bawaan disembunyikan','Klik Reset untuk mengembalikan',2.4);
  }
 }

 resetMountain(){
  this.pushUndo();
  this.clearMeshes();
  this.items=[];
  for(const[idx,orig]of this.origObby.entries()){
   this.applyObbyEdit(idx,{dx:0,dy:0,dz:0,sx:1,sy:1,sz:1,del:false});
  }
  this.edits={};
  this.select(null);
  this.commit();
  this.api.toast?.('Editan obby di gunung ini direset','',2.2);
 }

 clearMeshes(){
  for(const it of this.items){
   it.mesh?.removeFromParent();
  }
  if(this.helper){this.helper.removeFromParent();this.helper.dispose();this.helper=null}
 }

 serialize(){
  return {
   m:this.mountainId,
   items:this.items.map(({id,type,x,y,z,yaw,w,h,d,col,mat,mot,amp,spd})=>({id,type,x,y,z,yaw,w,h,d,col,mat,mot,amp,spd})),
   edits:this.edits
  };
 }

 applyData(data,broadcast=false){
  if(!data||data.m&&data.m!==this.mountainId)return;
  this.clearMeshes();
  this.items=[];
  for(const raw of (data.items||[])){
   const it={...raw,mesh:null};
   this.spawnItemMesh(it);
   this.items.push(it);
  }
  // pulihkan obby bawaan yang sebelumnya diedit lalu terapkan editan baru
  for(const idx of this.origObby.keys()){
   this.applyObbyEdit(idx,{dx:0,dy:0,dz:0,sx:1,sy:1,sz:1,del:false});
  }
  this.edits=data.edits&&typeof data.edits=='object'?JSON.parse(JSON.stringify(data.edits)):{};
  for(const k of Object.keys(this.edits)){
   this.applyObbyEdit(Number(k),this.edits[k]);
  }
  this.select(null);
  this.saveLocal();
  if(broadcast)this.broadcastNow();
 }

 saveLocal(){
  try{localStorage.setItem(this.storageKey,JSON.stringify(this.serialize()))}catch{}
 }

 loadLocal(){
  try{
   const raw=localStorage.getItem(this.storageKey);
   if(raw)this.applyData(JSON.parse(raw),false);
  }catch{}
  this.refreshUI();
 }

 commit(debounced=false){
  this.saveLocal();
  this.refreshUI();
  if(debounced){
   clearTimeout(this.syncTimer);
   this.syncTimer=setTimeout(()=>this.broadcastNow(),180);
  }else this.broadcastNow();
 }

 broadcastNow(){
  if(!isDeveloper())return;
  this.api.broadcast?.(this.serialize());
 }

 exportJSON(){
  const txt=JSON.stringify(this.serialize());
  navigator.clipboard?.writeText(txt)
   .then(()=>this.api.toast?.('Data layout obby disalin ke clipboard',`${this.items.length} objek kustom`,2.6))
   .catch(()=>prompt('Salin JSON layout obby ini:',txt));
 }

 importJSON(){
  const raw=prompt('Tempel JSON layout obby:');
  if(!raw)return;
  try{
   const d=JSON.parse(raw);
   this.pushUndo();
   this.applyData({...d,m:this.mountainId},true);
   this.api.toast?.('Layout obby berhasil dimuat',`${this.items.length} objek kustom`,2.6);
  }catch{
   this.api.toast?.('Format JSON tidak valid','',2.4,'warn');
  }
 }

 refreshUI(){
  if(!this.panel)return;
  const cnt=$('#db-count');
  if(cnt)cnt.textContent=`${this.items.length} kustom · ${Object.keys(this.edits).length} edit`;
  const empty=$('#db-sel-empty'),box=$('#db-sel-box');
  if(!empty||!box)return;
  const it=this.selectedItem(),ob=this.selectedObby();
  if(!it&&!ob){
   empty.hidden=false;box.hidden=true;return;
  }
  empty.hidden=true;box.hidden=false;
  const name=$('#db-sel-name'),tag=$('#db-sel-tag'),motSec=$('#db-mot-sec');
  if(it){
   const def=BUILD_TYPES.find(t=>t.id==it.type);
   name.textContent=def?.label||it.type;
   tag.textContent='Kustom';
   $('#db-rot').value=String(Math.round(((it.yaw||0)*180/Math.PI%360+360)%360));
   $('#db-w').value=String(it.w);
   $('#db-h').value=String(it.h);
   $('#db-d').value=String(it.d);
   $('#db-col').value=it.col||'#38bdf8';
   $('#db-mat').value=it.mat||'std';
   $('#db-mot').value=it.mot||'none';
   $('#db-amp').value=String(it.amp||2);
   motSec.hidden=false;
   $('#db-dup').disabled=false;
  }else if(ob){
   const ed=this.edits[this.sel.idx]||{sx:1,sy:1,sz:1};
   name.textContent=`Obby Bawaan #${this.sel.idx+1}`;
   tag.textContent='Bawaan';
   $('#db-w').value=String(+(2.4*(ed.sx||1)).toFixed(1));
   $('#db-h').value=String(+(0.45*(ed.sy||1)).toFixed(2));
   $('#db-d').value=String(+(2.4*(ed.sz||1)).toFixed(1));
   if(ed.col)$('#db-col').value=ed.col;
   $('#db-mat').value=ed.mat||'std';
   motSec.hidden=true;
   $('#db-dup').disabled=true;
  }
 }

 step(dt,t){
  for(const it of this.items){
   if(!it.mesh)continue;
   if(it.mot=='y'){
    const off=Math.sin(t*(it.spd||1.6))*(it.amp||2);
    it.cx=it.x;it.cy=it.y+off;it.cz=it.z;
    it.mesh.position.set(it.cx,it.cy,it.cz);
   }else if(it.mot=='x'){
    const off=Math.sin(t*(it.spd||1.6))*(it.amp||2);
    const s=Math.sin(it.yaw||0),c=Math.cos(it.yaw||0);
    it.cx=it.x+c*off;it.cy=it.y;it.cz=it.z-s*off;
    it.mesh.position.set(it.cx,it.cy,it.cz);
   }else{
    it.cx=it.x;it.cy=it.y;it.cz=it.z;
   }
  }
  if(this.helper)this.helper.update();
 }

 surfaceAt(x,z,playerY){
  let bestY=null,bestItem=null;
  for(const it of this.items){
   if(it.type=='flag')continue;
   const cx=it.cx??it.x,cy=it.cy??it.y,cz=it.cz??it.z;
   const dx=x-cx,dz=z-cz;
   const c=Math.cos(-(it.yaw||0)),s=Math.sin(-(it.yaw||0));
   const lx=dx*c-dz*s,lz=dx*s+dz*c;
   if(it.type=='cyl'){
    const r=it.w*0.5+0.15;
    if(lx*lx+lz*lz>r*r)continue;
   }else{
    if(Math.abs(lx)>it.w*0.5+0.15||Math.abs(lz)>it.d*0.5+0.15)continue;
   }
   let topY=cy+it.h*0.5;
   if(it.type=='ramp'){
    const frac=clamp((lz+it.d*0.5)/Math.max(it.d,0.1),0,1);
    topY=cy+(frac-0.5)*it.d*Math.sin(0.34)+it.h*0.5;
   }
   if(playerY!=null&&playerY<topY-0.75)continue;
   if(bestY==null||topY>bestY){bestY=topY;bestItem=it}
  }
  return bestY==null?null:{y:bestY,item:bestItem};
 }
}
