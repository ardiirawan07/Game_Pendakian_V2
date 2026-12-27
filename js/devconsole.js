// Console command prompt khusus akun developer: terbang, teleportasi, dan pelacak semua pemain
import {isDeveloper} from './developer.js';

const $=s=>document.querySelector(s);
const el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;return e};
const norm=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const fmtDist=m=>m>=1000?`${(m/1000).toFixed(2).replace('.',',')} km`:`${Math.round(m)} m`;
const fmtNum=n=>Math.round(n).toLocaleString('id-ID');

const QUICK=[
 ['Terbang','fly'],
 ['Radar','radar'],
 ['Basecamp','tp basecamp'],
 ['Puncak','tp puncak'],
 ['Pos','pos'],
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
  if(this.btn)this.btn.onclick=()=>{this.btn.blur();this.toggle()};
  const close=$('#dev-close');
  if(close)close.onclick=()=>this.setOpen(false);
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
   this.statusEl.textContent=`FLY ${fly?'ON':'OFF'} (${this.api.flySpeed()} m/s) · RADAR ${radar?'ON':'OFF'}`;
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
  if(want){
   this.api.onOpen?.();
   if(this.out&&!this.out.childElementCount){
    this.log('Developer Console aktif. Ketik "help" untuk daftar perintah.','ok');
   }
   this.updateBadges();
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
   this.log('  fly [on|off|kecepatan]  — aktifkan/matikan terbang (Spasi naik, C/Ctrl turun, Shift cepat)');
   this.log('  speed <angka>           — atur kecepatan terbang (4–80 m/s)');
   this.log('  tp basecamp | puncak    — teleport ke basecamp atau puncak');
   this.log('  tp pos <nomor/nama>     — teleport ke pos/camp (mis. tp pos 1, tp pos 2, tp camp)');
   this.log('  tp <nama_player>        — teleport ke pemain di room');
   this.log('  tp <x> <y> <z>          — teleport ke koordinat langsung');
   this.log('  pos                     — daftar semua pos, camp, basecamp & puncak');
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
    this.log(`Mode terbang ${next?'AKTIF':'MATI'} (${this.api.flySpeed()} m/s). Spasi naik, C/Ctrl turun, Shift cepat.`,next?'ok':'info');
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

  this.log(`Perintah tidak dikenal: "${cmd}". Ketik "help" untuk bantuan.`,'err');
  return false;
 }

 handleTp(arg){
  if(!arg){
   this.log('Gunakan: tp basecamp | tp puncak | tp pos <nomor/nama> | tp <nama_player> | tp <x> <y> <z>','err');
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

  // Explicit player prefix: tp player <name>
  if(/^player\s+/.test(lower)){
   return this.tpToPlayer(arg.replace(/^player\s+/i,'').trim());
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

  this.log(`Tujuan "${arg}" tidak ditemukan. Ketik "pos" atau "players" untuk melihat daftar.`,'err');
  return false;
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
