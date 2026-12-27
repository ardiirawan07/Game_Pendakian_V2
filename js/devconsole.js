// Console command prompt khusus akun developer: terbang, teleportasi, dan pelacak semua pemain
import {isDeveloper} from './developer.js';

const $=s=>document.querySelector(s);
const el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;return e};
const norm=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const fmtDist=m=>m>=1000?`${(m/1000).toFixed(2).replace('.',',')} km`:`${Math.round(m)} m`;
const fmtNum=n=>Math.round(n).toLocaleString('id-ID');

const QUICK=[
 ['Terbang','fly'],
 ['Obby Studio','build'],
 ['Radar','radar'],
 ['Basecamp','tp basecamp'],
 ['Puncak','tp puncak'],
 ['Checkpoint','cp'],
 ['Players','players'],
 ['Help','help']
];

export class DevConsole{
 constructor(api){
  this.api=api;
  this.open=false;
  this.radar=false;
  this.hist=[];
  this.hIdx=-1;
  this.built=false;
  this.refreshTimer=0;
 }

 mount(){
  if(this.built)return;
  this.built=true;
  this.btn=$('#dev-btn');
  this.panel=$('#dev-console');
  this.out=$('#dev-out');
  this.input=$('#dev-in');
  this.form=$('#dev-form');
  this.flyHint=$('#dev-fly-hint');
  this.statusEl=$('#dev-status');
  this.cpSel=$('#dev-cp-sel');
  this.cpGo=$('#dev-cp-go');
  this.plSel=$('#dev-pl-sel');
  this.plGo=$('#dev-pl-go');
  this.plCarry=$('#dev-pl-carry');
  this.plTie=$('#dev-pl-tie');
  const quick=$('#dev-quick');
  if(quick){
   quick.textContent='';
   for(const[label,cmd]of QUICK){
    const b=el('button','',label);
    b.type='button';
    b.onclick=()=>this.run(cmd);
    quick.append(b);
   }
  }
  if(this.cpGo)this.cpGo.onclick=()=>{
   const v=this.cpSel?.value;
   if(v)this.run(`tp cp ${v}`);
  };
  if(this.plGo)this.plGo.onclick=()=>{
   const v=this.plSel?.value;
   if(v)this.run(`tp player ${v}`);
  };
  if(this.plCarry)this.plCarry.onclick=()=>{
   if(this.api.isCarrying?.())return this.run('lepas');
   const v=this.plSel?.value;
   if(v)this.run(`carry ${v}`);
  };
  if(this.plTie)this.plTie.onclick=()=>{
   if(this.api.isTying?.())return this.run('untie');
   const v=this.plSel?.value;
   if(v)this.run(`ikat ${v}`);
  };
  if(this.btn)this.btn.onclick=()=>{this.btn.blur();this.toggle()};
  const close=$('#dev-close');
  if(close)close.onclick=()=>this.setOpen(false);
  addEventListener('resize',()=>this.updateLayout());
  if(this.form)this.form.onsubmit=e=>{
   e.preventDefault();
   const raw=this.input.value.trim();
   this.input.value='';
   if(raw)this.run(raw);
  };
  if(this.input)this.input.onkeydown=e=>{
   e.stopPropagation();
   if(e.key=='Escape'||e.code=='Backquote'||e.code=='F2'){
    e.preventDefault();
    this.setOpen(false);
    return;
   }
   if(e.key=='ArrowUp'&&this.hist.length){
    e.preventDefault();
    this.hIdx=this.hIdx<0?this.hist.length-1:Math.max(0,this.hIdx-1);
    this.input.value=this.hist[this.hIdx];
   }else if(e.key=='ArrowDown'&&this.hist.length){
    e.preventDefault();
    if(this.hIdx<0)return;
    if(++this.hIdx>=this.hist.length){this.hIdx=-1;this.input.value=''}
    else this.input.value=this.hist[this.hIdx];
   }
  };
  this.syncAuth();
 }

 get active(){return isDeveloper()}

 syncAuth(){
  const ok=this.active;
  if(!ok){
   this.radar=false;
   this.api.setFly(false,true);
   this.setOpen(false);
  }
  if(this.btn)this.btn.hidden=!ok||!this.api.inPlay();
  this.updateBadges();
 }

 updateBadges(){
  const ok=this.active&&this.api.inPlay();
  const fly=ok&&this.api.isFly();
  const radar=ok&&this.radar;
  if(this.btn)this.btn.hidden=!ok;
  if(this.flyHint)this.flyHint.hidden=!fly;
  if(this.statusEl){
   const parts=[`FLY ${fly?'ON':'OFF'} (${this.api.flySpeed()} m/s)`,`RADAR ${radar?'ON':'OFF'}`];
   if(this.api.isCarrying?.())parts.push(`GENDONG ${this.api.carryName?.()}`);
   if(this.api.isTying?.())parts.push(`IKAT ${this.api.tieName?.()}`);
   if(this.api.isBuilderOpen?.())parts.push('STUDIO ON');
   this.statusEl.textContent=parts.join(' · ');
  }
  if(this.plCarry)this.plCarry.textContent=this.api.isCarrying?.()?'Lepas':'Gendong';
  if(this.plTie)this.plTie.textContent=this.api.isTying?.()?'Lepas Ikat':'Ikat';
  if(this.open)this.updateLayout();
 }

 updateLayout(){
  if(!this.panel||!this.open)return;
  const vw=window.innerWidth||1280,vh=window.innerHeight||720;
  const hr=$('#hr');
  const keys=$('#keys');
  const tr=$('#tr');
  const hrR=hr?hr.getBoundingClientRect():null;
  const pad=Math.max(12,Math.round(Math.min(32,vw*0.024)));
  const top=hrR&&hrR.height>0?Math.ceil(hrR.bottom+8):pad+160;
  let right=pad;
  let bottomLimit=vh-pad;
  const keysVis=keys&&getComputedStyle(keys).display!=='none';
  const trVis=tr&&getComputedStyle(tr).display!=='none';
  if(keysVis){
   const kR=keys.getBoundingClientRect();
   if(kR.height>0){
    const gap=kR.top-top-10;
    if(gap>=220){
     bottomLimit=Math.floor(kR.top-10);
    }else{
     right=Math.ceil(vw-kR.left+10);
     bottomLimit=vh-pad;
    }
   }
  }else if(trVis){
   const tR=tr.getBoundingClientRect();
   if(tR.height>0){
    const gap=tR.top-top-10;
    if(gap>=190)bottomLimit=Math.floor(tR.top-10);
   }
  }
  const maxH=Math.max(180,Math.min(410,bottomLimit-top));
  this.panel.style.setProperty('--dev-top',`${top}px`);
  this.panel.style.setProperty('--dev-r',`${right}px`);
  this.panel.style.setProperty('--dev-maxh',`${maxH}px`);
 }

 refreshLists(){
  if(!this.open||!this.active||!this.api.inPlay())return;
  if(this.cpSel){
   const cps=this.api.checkpoints?.()||[];
   const prev=this.cpSel.value;
   this.cpSel.textContent='';
   if(!cps.length){
    const o=el('option','','Tidak ada checkpoint');
    o.value='';
    this.cpSel.append(o);
    this.cpSel.disabled=true;
    if(this.cpGo)this.cpGo.disabled=true;
   }else{
    for(const c of cps){
     const o=el('option','',`CP ${c.num} · ${c.label} (${fmtNum(c.mdpl)} mdpl)`);
     o.value=String(c.num);
     this.cpSel.append(o);
    }
    if(prev&&cps.some(c=>String(c.num)===prev))this.cpSel.value=prev;
    this.cpSel.disabled=false;
    if(this.cpGo)this.cpGo.disabled=false;
   }
  }
  if(this.plSel){
   const peers=(this.api.players?.()||[]).filter(p=>p.on&&p.init);
   const prev=this.plSel.value;
   this.plSel.textContent='';
   if(!this.api.inRoom()){
    const o=el('option','','Mode solo (tidak ada player lain)');
    o.value='';
    this.plSel.append(o);
    this.plSel.disabled=true;
    if(this.plGo)this.plGo.disabled=true;
    if(this.plCarry)this.plCarry.disabled=!this.api.isCarrying?.();
    if(this.plTie)this.plTie.disabled=!this.api.isTying?.();
   }else if(!peers.length){
    const o=el('option','','Belum ada player lain di room');
    o.value='';
    this.plSel.append(o);
    this.plSel.disabled=true;
    if(this.plGo)this.plGo.disabled=true;
    if(this.plCarry)this.plCarry.disabled=!this.api.isCarrying?.();
    if(this.plTie)this.plTie.disabled=!this.api.isTying?.();
   }else{
    for(const p of peers){
     const o=el('option','',`${p.name} (${fmtDist(p.dist)} · ${fmtNum(p.mdpl)} mdpl)`);
     o.value=p.name;
     this.plSel.append(o);
    }
    if(prev&&peers.some(p=>p.name===prev))this.plSel.value=prev;
    this.plSel.disabled=false;
    if(this.plGo)this.plGo.disabled=false;
    if(this.plCarry)this.plCarry.disabled=false;
    if(this.plTie)this.plTie.disabled=false;
   }
  }
 }

 toggle(){
  if(!this.active||!this.api.inPlay())return false;
  this.setOpen(!this.open);
  return true;
 }

 setOpen(on){
  const want=Boolean(on)&&this.active&&this.api.inPlay();
  if(this.open===want){this.updateBadges();return}
  this.open=want;
  if(this.panel)this.panel.hidden=!want;
  if(this.refreshTimer){clearInterval(this.refreshTimer);this.refreshTimer=0}
  if(want){
   this.api.onOpen?.();
   if(this.out&&!this.out.childElementCount){
    this.log('Developer Console aktif. Ketik "help" untuk daftar perintah.','ok');
   }
   this.refreshLists();
   this.updateBadges();
   requestAnimationFrame(()=>this.updateLayout());
   this.refreshTimer=setInterval(()=>this.refreshLists(),1200);
   setTimeout(()=>this.input?.focus(),0);
  }else{
   this.input?.blur();
   this.updateBadges();
  }
 }

 log(text,cls='info',action=null){
  if(!this.out)return;
  const row=el('div','dev-line '+cls);
  const span=el('span','',text);
  row.append(span);
  if(action){
   const b=el('button','dev-act',action.label);
   b.type='button';
   b.onclick=()=>this.run(action.cmd);
   row.append(b);
  }
  this.out.append(row);
  while(this.out.children.length>120)this.out.firstChild.remove();
  this.out.scrollTop=this.out.scrollHeight;
 }

 run(raw){
  if(!this.active){
   this.setOpen(false);
   return false;
  }
  const clean=String(raw||'').trim();
  if(!clean)return false;
  if(this.hist[this.hist.length-1]!==clean){
   this.hist.push(clean);
   if(this.hist.length>50)this.hist.shift();
  }
  this.hIdx=-1;
  this.log('> '+clean,'cmd');
  const text=clean.replace(/^\/+/,'');
  const parts=text.split(/\s+/);
  const cmd=(parts[0]||'').toLowerCase();
  const arg=parts.slice(1).join(' ').trim();

  if(cmd=='help'||cmd=='?'){
   this.log('Perintah Developer Console:','ok');
   this.log('  fly [on|off|kecepatan]  — aktifkan/matikan terbang (bisa sambil gendong & tarik player)');
   this.log('  build [on|off|add <tipe>] — buka Obby Studio (tambah, pindah, ubah ukuran, warna, hapus)');
   this.log('  carry / gendong <nama>  — gendong player (bisa langsung diajak terbang)');
   this.log('  ikat / tie <nama>       — ikat player dengan tali 3D dan tarik mengikutimu');
   this.log('  lepas / untie           — turunkan gendongan atau lepas ikatan tali');
   this.log('  speed <angka>           — atur kecepatan terbang (4–80 m/s)');
   this.log('  tp basecamp | puncak    — teleport ke basecamp atau puncak');
   this.log('  tp pos <nomor/nama>     — teleport ke pos/camp (mis. tp pos 1, tp pos 2, tp camp)');
   this.log('  tp cp <nomor>           — teleport ke checkpoint obby (mis. tp cp 1, tp cp 9)');
   this.log('  tp player <nama>        — teleport ke pemain di room');
   this.log('  tp <x> <y> <z>          — teleport ke koordinat langsung');
   this.log('  pos                     — daftar semua pos, camp, basecamp & puncak');
   this.log('  cp                      — daftar semua checkpoint obby beserta tombol TP');
   this.log('  players                 — lihat lokasi semua pemain (jarak, mdpl, pos terdekat)');
   this.log('  radar [on|off]          — tampilkan semua pemain di layar & peta dari jarak mana saja');
   this.log('  where                   — lihat koordinat dan ketinggian kamu saat ini');
   this.log('  clear                   — bersihkan layar console');
   return true;
  }

  if(cmd=='clear'||cmd=='cls'){
   if(this.out)this.out.textContent='';
   return true;
  }

  if(cmd=='fly'){
   if(!arg){
    const next=!this.api.isFly();
    this.api.setFly(next);
    this.log(`Mode terbang ${next?'AKTIF':'MATI'} (${this.api.flySpeed()} m/s). Spasi naik, C turun, Shift cepat.`,next?'ok':'info');
   }else if(/^(on|1|aktif|true)$/i.test(arg)){
    this.api.setFly(true);
    this.log(`Mode terbang AKTIF (${this.api.flySpeed()} m/s).`,'ok');
   }else if(/^(off|0|mati|false)$/i.test(arg)){
    this.api.setFly(false);
    this.log('Mode terbang MATI.','info');
   }else if(!Number.isNaN(Number(arg))){
    const spd=this.api.setFlySpeed(Number(arg));
    this.api.setFly(true);
    this.log(`Mode terbang AKTIF dengan kecepatan ${spd} m/s.`,'ok');
   }else{
    this.log('Gunakan: fly [on|off|kecepatan]','err');
    return false;
   }
   this.updateBadges();
   return true;
  }

  if(cmd=='speed'){
   const v=Number(arg);
   if(!arg||Number.isNaN(v)){
    this.log(`Kecepatan terbang saat ini: ${this.api.flySpeed()} m/s. Contoh: speed 24`,'info');
    return true;
   }
   const spd=this.api.setFlySpeed(v);
   this.log(`Kecepatan terbang diatur ke ${spd} m/s.`,'ok');
   this.updateBadges();
   return true;
  }

  if(cmd=='radar'||cmd=='esp'||cmd=='see'||cmd=='track'){
   let next=!this.radar;
   if(/^(on|1|aktif|true)$/i.test(arg))next=true;
   else if(/^(off|0|mati|false)$/i.test(arg))next=false;
   else if(arg){this.log('Gunakan: radar [on|off]','err');return false}
   this.radar=next;
   this.updateBadges();
   this.log(`Radar semua pemain ${next?'AKTIF — semua pemain terlihat di layar & peta dari mana saja':'MATI'}.`,next?'ok':'info');
   return true;
  }

  if(cmd=='where'||cmd=='loc'){
   const info=this.api.where();
   this.log(`Posisi kamu: ${info.nearest} · ${fmtNum(info.mdpl)} mdpl · (${info.x.toFixed(1)}, ${info.y.toFixed(1)}, ${info.z.toFixed(1)})`,'ok');
   return true;
  }

  if(cmd=='pos'||cmd=='lokasi'||cmd=='listpos'){
   const list=this.api.positions();
   this.log(`Daftar lokasi di Gunung ${this.api.mountainName()} (${list.length} titik):`,'ok');
   for(const q of list){
    const tag=q.type=='base'?'BASECAMP':q.type=='top'?'PUNCAK':q.type=='camp'?'CAMP':'POS';
    this.log(`  [${tag}] ${q.name} · ${fmtNum(q.mdpl)} mdpl (${fmtDist(q.dist)})`,'info',{label:'TP',cmd:`tp ${q.cmd}`});
   }
   return true;
  }

  if(cmd=='cp'||cmd=='checkpoint'||cmd=='checkpoints'||cmd=='listcp'){
   const cps=this.api.checkpoints?.()||[];
   if(!cps.length){
    this.log(`Tidak ada checkpoint obby di Gunung ${this.api.mountainName()}.`,'warn');
    return true;
   }
   this.log(`Daftar checkpoint di Gunung ${this.api.mountainName()} (${cps.length} CP):`,'ok');
   for(const c of cps){
    const tag=c.isEnd?'AKHIR':'AWAL';
    this.log(`  [CP ${c.num}] ${c.label} (${tag}) · ${fmtNum(c.mdpl)} mdpl (${fmtDist(c.dist)})`,'info',{label:'TP',cmd:`tp cp ${c.num}`});
   }
   return true;
  }

  if(cmd=='players'||cmd=='who'||cmd=='list'){
   const info=this.api.where();
   const peers=this.api.players();
   this.log(`Kamu (${info.name}): ${info.nearest} · ${fmtNum(info.mdpl)} mdpl · (${info.x.toFixed(1)}, ${info.y.toFixed(1)}, ${info.z.toFixed(1)})`,'ok');
   if(!this.api.inRoom()){
    this.log('Saat ini kamu bermain solo (belum masuk room).','warn');
    return true;
   }
   if(!peers.length){
    this.log('Belum ada pemain lain di room ini.','info');
    return true;
   }
   this.log(`Pemain lain di room (${peers.length} orang):`,'ok');
   for(const p of peers){
    if(!p.on||!p.init){
     this.log(`  ${p.name} — masih bersiap di menu`,'warn');
     continue;
    }
    this.log(
     `  ${p.name} · ${fmtDist(p.dist)} · ${fmtNum(p.mdpl)} mdpl · dekat ${p.nearest} (${p.x.toFixed(0)}, ${p.y.toFixed(0)}, ${p.z.toFixed(0)})`,
     'info',
     {label:'TP',cmd:`tp player ${p.name}`}
    );
   }
   return true;
  }

  if(cmd=='tp'||cmd=='teleport'){
   return this.handleTp(arg);
  }

  if(cmd=='build'||cmd=='studio'||cmd=='editor'||cmd=='obby'){
   if(arg.toLowerCase().startsWith('add ')){
    const tp=arg.slice(4).trim().toLowerCase();
    this.api.toggleBuilder?.(true);
    this.api.builderAdd?.(tp);
    this.log(`Menambahkan objek "${tp}" di Obby Studio.`,'ok');
    return true;
   }
   let next=null;
   if(/^(on|1|aktif|buka)$/i.test(arg))next=true;
   else if(/^(off|0|mati|tutup)$/i.test(arg))next=false;
   const on=this.api.toggleBuilder?.(next);
   this.log(`Obby Studio ${on?'TERBUKA — klik objek di layar 3D untuk edit/relokasi/warnai/hapus':'DITUTUP'}.`,on?'ok':'info');
   this.updateBadges();
   return true;
  }

  if(cmd=='carry'||cmd=='gendong'){
   if(!arg){
    if(this.api.isCarrying?.()){this.api.dropCarry?.();this.log('Gendongan diturunkan.','info');return true}
    const v=this.plSel?.value;
    if(v)return this.run(`carry ${v}`);
    this.log('Gunakan: carry <nama player> atau pilih player di dropdown.','err');
    return false;
   }
   const target=this.findPlayer(arg);
   if(!target)return false;
   this.api.carryPlayer?.(target);
   this.log(`Menggendong ${target.name}. Aktifkan "fly" untuk langsung mengajaknya terbang!`,'ok');
   this.updateBadges();
   return true;
  }

  if(cmd=='ikat'||cmd=='tie'||cmd=='tether'){
   if(/^(off|0|lepas)$/i.test(arg)){
    this.api.untiePlayer?.();
    this.log('Ikatan tali dilepas.','info');
    this.updateBadges();
    return true;
   }
   if(!arg){
    if(this.api.isTying?.()){this.api.untiePlayer?.();this.log('Ikatan tali dilepas.','info');return true}
    const v=this.plSel?.value;
    if(v)return this.run(`ikat ${v}`);
    this.log('Gunakan: ikat <nama player> atau pilih player di dropdown.','err');
    return false;
   }
   const target=this.findPlayer(arg);
   if(!target)return false;
   this.api.tiePlayer?.(target);
   this.log(`Mengikat ${target.name} dengan tali penarik. Jalan atau terbang untuk menariknya!`,'ok');
   this.updateBadges();
   return true;
  }

  if(cmd=='lepas'||cmd=='drop'||cmd=='untie'){
   let did=false;
   if(this.api.isCarrying?.()){this.api.dropCarry?.();this.log('Gendongan diturunkan.','info');did=true}
   if(this.api.isTying?.()){this.api.untiePlayer?.();this.log('Ikatan tali dilepas.','info');did=true}
   if(!did)this.log('Tidak ada pemain yang sedang digendong atau diikat.','warn');
   this.updateBadges();
   return true;
  }

  this.log(`Perintah tidak dikenal: "${cmd}". Ketik "help" untuk bantuan.`,'err');
  return false;
 }

 handleTp(arg){
  if(!arg){
   this.log('Gunakan: tp basecamp | tp puncak | tp pos <nomor/nama> | tp cp <nomor> | tp player <nama> | tp <x> <y> <z>','err');
   return false;
  }
  const nums=arg.split(/\s+/).map(Number);
  if(nums.length===3&&nums.every(n=>!Number.isNaN(n))){
   this.api.tpCoord(nums[0],nums[1],nums[2],'Koordinat');
   this.log(`Teleport ke (${nums[0].toFixed(1)}, ${nums[1].toFixed(1)}, ${nums[2].toFixed(1)}).`,'ok');
   return true;
  }

  const lower=arg.toLowerCase().trim();
  const list=this.api.positions();

  // Explicit checkpoint: tp cp [nomor] / tp checkpoint [nomor] / tp cp9
  if(/^(?:cp|checkpoint|checkpoints)$/.test(lower)){
   return this.run('cp');
  }
  const cpMatch=lower.match(/^(?:cp|checkpoint)\s*(\d+)$/);
  if(cpMatch){
   return this.tpToCp(Number(cpMatch[1]));
  }

  // Explicit player prefix: tp player [name]
  if(/^(?:player|players|pemain)$/.test(lower)){
   return this.run('players');
  }
  if(/^(?:player|pemain)\s+/.test(lower)){
   return this.tpToPlayer(arg.replace(/^(?:player|pemain)\s+/i,'').trim());
  }

  // Basecamp / Puncak shortcuts
  if(/^(basecamp|bc|base|gerbang)$/.test(lower)){
   const base=list.find(q=>q.type=='base')||list[0];
   this.api.tpPos(base);
   this.log(`Teleport ke ${base.name} (${fmtNum(base.mdpl)} mdpl).`,'ok');
   return true;
  }
  if(/^(puncak|summit|top|mahameru)$/.test(lower)){
   const top=list.find(q=>q.type=='top')||list[list.length-1];
   this.api.tpPos(top);
   this.log(`Teleport ke ${top.name} (${fmtNum(top.mdpl)} mdpl).`,'ok');
   return true;
  }

  // Pos by number: "pos 1", "pos1", "1", "camp"
  const posNum=lower.match(/^(?:pos\s*)?(\d+)$/);
  if(posNum){
   const n=posNum[1];
   const byNum=list.find(q=>new RegExp(`^pos\\s*${n}\\b`,'i').test(q.name))||list[Number(n)];
   if(byNum){
    this.api.tpPos(byNum);
    this.log(`Teleport ke ${byNum.name} (${fmtNum(byNum.mdpl)} mdpl).`,'ok');
    return true;
   }
  }
  if(lower=='camp'){
   const camp=list.find(q=>q.type=='camp');
   if(camp){
    this.api.tpPos(camp);
    this.log(`Teleport ke ${camp.name} (${fmtNum(camp.mdpl)} mdpl).`,'ok');
    return true;
   }
  }

  // Match position by name (normalized substring)
  const qNorm=norm(lower.replace(/^pos\s+/,''));
  const posMatches=list.filter(q=>norm(q.name).includes(qNorm));
  if(posMatches.length===1){
   this.api.tpPos(posMatches[0]);
   this.log(`Teleport ke ${posMatches[0].name} (${fmtNum(posMatches[0].mdpl)} mdpl).`,'ok');
   return true;
  }

  // Match player in room
  if(this.tpToPlayer(arg,true))return true;

  if(posMatches.length>1){
   this.log(`Ada beberapa lokasi cocok untuk "${arg}":`,'warn');
   for(const q of posMatches)this.log(`  ${q.name}`,'info',{label:'TP',cmd:`tp ${q.cmd}`});
   return false;
  }

  this.log(`Tujuan "${arg}" tidak ditemukan. Ketik "pos", "cp", atau "players" untuk melihat daftar.`,'err');
  return false;
 }

 tpToCp(num){
  const cps=this.api.checkpoints?.()||[];
  const target=cps.find(c=>c.num===num);
  if(!target){
   const max=cps.length?cps[cps.length-1].num:0;
   this.log(max?`Checkpoint ${num} tidak ditemukan (tersedia CP 1–${max}).`:'Tidak ada checkpoint di gunung ini.','err');
   return false;
  }
  this.api.tpCp(target);
  this.log(`Teleport ke Checkpoint ${target.num} — ${target.label} (${fmtNum(target.mdpl)} mdpl).`,'ok');
  this.refreshLists();
  return true;
 }

 findPlayer(query){
  const peers=this.api.players().filter(p=>p.on&&p.init);
  const q=String(query||'').toLowerCase();
  const exact=peers.find(p=>p.name.toLowerCase()===q);
  const matches=exact?[exact]:peers.filter(p=>p.name.toLowerCase().includes(q));
  if(matches.length===1)return matches[0];
  if(matches.length>1){
   this.log(`Ada ${matches.length} pemain cocok untuk "${query}":`,'warn');
   for(const p of matches)this.log(`  ${p.name} (${fmtNum(p.mdpl)} mdpl)`,'info');
   return null;
  }
  this.log(this.api.inRoom()?`Pemain "${query}" tidak ditemukan atau belum masuk dunia.`:'Kamu sedang bermain solo (tidak ada pemain lain).','err');
  return null;
 }

 tpToPlayer(query,silentMiss=false){
  const peers=this.api.players().filter(p=>p.on&&p.init);
  const q=query.toLowerCase();
  const exact=peers.find(p=>p.name.toLowerCase()===q);
  const matches=exact?[exact]:peers.filter(p=>p.name.toLowerCase().includes(q));
  if(matches.length===1){
   const target=matches[0];
   this.api.tpPlayer(target);
   this.log(`Teleport ke pemain ${target.name} (${fmtNum(target.mdpl)} mdpl).`,'ok');
   this.refreshLists();
   return true;
  }
  if(matches.length>1){
   this.log(`Ada ${matches.length} pemain cocok untuk "${query}":`,'warn');
   for(const p of matches)this.log(`  ${p.name} (${fmtNum(p.mdpl)} mdpl)`,'info',{label:'TP',cmd:`tp player ${p.name}`});
   return true;
  }
  if(!silentMiss){
   this.log(this.api.inRoom()?`Pemain "${query}" tidak ditemukan atau belum masuk dunia.`:'Kamu sedang bermain solo (tidak ada pemain lain).','err');
  }
  return false;
 }
}
