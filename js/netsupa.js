// Room tanpa server sendiri. Supabase Realtime mempertemukan pemain (presence) serta meneruskan chat dan tanda sambung;
// posisi dan suara dikirim langsung antar pemain lewat WebRTC. Pasangan yang gagal tersambung langsung memakai
// Supabase untuk posisi dengan laju hemat (tanpa suara). Antarmukanya sama dengan Net di net.js.
import {SUPABASE_URL,SUPABASE_KEY,MAKS_PEMAIN,ICE} from './config.js';
import {kemas,buka,SZ} from './net.js';
import {maju,sampaiPagi} from './waktu.js';
const uji=/^(localhost|127\.|\[::1\])/.test(location.hostname)&&(()=>{try{return JSON.parse(localStorage.getItem('jp.supa'))}catch{}})();
const URL_=String(uji?.url||SUPABASE_URL).trim().replace(/\/(rest|realtime|auth)\/v1.*$/,'').replace(/\/+$/,''),KEY=String(uji?.key||SUPABASE_KEY).trim();
export const SUPA=!!(URL_&&KEY)&&!new URLSearchParams(location.search).has('server');
export const MAX=Math.max(2,Math.min(40,MAKS_PEMAIN|0||20));
const MT=['prau','semeru','rinjani'],AB='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',JAM=[2.5,5.75,13],DENGAR=45,DEKAT=150,BICARA=6;
const acak=(n,a=AB)=>Array.from(crypto.getRandomValues(new Uint32Array(n)),v=>a[v%a.length]).join('');
const bersih=(s,n)=>Array.from(String(s??'').normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,'').replace(/\s+/g,' ').trim()).slice(0,n).join('');
const b64=u=>btoa(String.fromCharCode(...u)),dari64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const angka=(v,a,b,d)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d,simpan=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{}},ambil=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const tunggu=t=>new Promise(r=>setTimeout(r,t));
// pengatur waktu di worker: tetap berdetak walau tab tidak terlihat
const detak=(f,t)=>{let w;try{const u=URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${t})`]));w=new Worker(u);URL.revokeObjectURL(u);w.onmessage=f;return()=>w.terminate()}catch{const i=setInterval(f,t);return()=>clearInterval(i)}};

// ---------- satu saluran Supabase Realtime (protokol Phoenix 1.0.0) ----------
class Saluran{
 constructor(topik,kunci,h){this.t='realtime:'+topik;this.k=kunci;this.h=h;this.ref=0;this.P=new Map;this.hidup=false}
 buka(){return new Promise((ok,no)=>{let ws,beres=false;const gagal=s=>{if(!beres){beres=true;clearTimeout(to);no(new Error(s))}this.tutup()},to=setTimeout(()=>gagal('Supabase tidak menjawab. Coba lagi.'),10000);
  try{ws=this.ws=new WebSocket(URL_.replace(/^http/,'ws')+'/realtime/v1/websocket?apikey='+encodeURIComponent(KEY)+'&vsn=1.0.0')}catch{return gagal('Alamat Supabase di js/config.js tidak benar.')}
  ws.onopen=()=>{this.jr=String(++this.ref);this.kirim('phx_join',{config:{broadcast:{ack:false,self:false},presence:{enabled:true,key:this.k},postgres_changes:[],private:false}},this.jr);this.hb=detak(()=>{if(ws.readyState!=1)return;if(this.tj&&performance.now()-this.tj>40000)return ws.close();ws.send(JSON.stringify({topic:'phoenix',event:'heartbeat',payload:{},ref:String(++this.ref)}))},15000)};
  ws.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch{return}this.tj=performance.now();if(m.topic!=this.t)return;const p=m.payload||{};
   if(m.event=='phx_reply'&&m.ref==this.jr){if(p.status=='ok')this.hidup=true;else gagal(/Rate|many/i.test(JSON.stringify(p.response||''))?'Supabase sedang penuh. Tunggu sebentar lalu coba lagi.':'Supabase menolak sambungan. Periksa setelan Realtime dan kunci di js/config.js.')}
   else if(m.event=='presence_state'){this.P.clear();this.masuk(p);if(!beres){beres=true;clearTimeout(to);ok()}this.h.hadir?.()}
   else if(m.event=='presence_diff'){this.masuk(p.joins||{});for(const k in p.leaves||{}){const a=this.P.get(k);if(!a)continue;for(const q of p.leaves[k].metas||[])a.delete(q.phx_ref);if(!a.size)this.P.delete(k)}if(beres)this.h.hadir?.()}
   else if(m.event=='broadcast')this.h.siar?.(p.payload||{});else if(m.event=='phx_error'||m.event=='phx_close')ws.close()};
  ws.onclose=()=>{const h=this.hidup;this.tutup();gagal('Supabase tidak tersambung. Periksa internet atau isi js/config.js.');if(h)this.h.putus?.()};ws.onerror=()=>{}})}
 masuk(o){for(const k in o){let a=this.P.get(k);if(!a)this.P.set(k,a=new Map);for(const q of o[k].metas||[]){a.delete(q.phx_ref);a.set(q.phx_ref,q)}}}
 // data terbaru tiap anggota
 get ada(){const o=new Map;for(const[k,a]of this.P){const v=[...a.values()].at(-1);if(v)o.set(k,v)}return o}
 kirim(event,payload,ref=String(++this.ref)){if(this.ws?.readyState==1)this.ws.send(JSON.stringify({topic:this.t,event,payload,ref,join_ref:this.jr}))}
 siar(d){this.kirim('broadcast',{type:'broadcast',event:'m',payload:d})}
 catat(d){this.kirim('presence',{type:'presence',event:'track',payload:d})}
 tutup(){this.hb?.();this.hb=null;this.hidup=false;const w=this.ws;this.ws=null;if(w){w.onclose=w.onmessage=null;try{w.close()}catch{}}}
}

export async function peekRoom(kode){
 if(!SUPA)return null;
 kode=String(kode||'').toUpperCase();
 if(!/^[A-Z0-9]{5}$/.test(kode))return null;
 const lama=ambil('jp.room');
 if(lama&&lama.code==kode&&Date.now()-lama.at<6e5&&MT.includes(lama.R?.m))return lama.R.m;
 const s=new Saluran('jp-'+kode,acak(8),{});
 try{
  await Promise.race([s.buka(),tunggu(2600).then(()=>{throw 0})]);
  for(let i=0;i<10;i++){
   for(const q of s.ada.values())if(q?.R&&MT.includes(q.R.m))return q.R.m;
   await tunggu(200);
  }
 }catch{}finally{s.tutup()}
 return null;
}

const L_=s=>s.ada.size>0;
export class NetSupa{
 constructor(h){this.h=h;this.on=false;this.ps=new Map;this.off=0;this.lt=0;this.O=new Map;addEventListener('pagehide',()=>this.pamit());addEventListener('pageshow',e=>{if(e.persisted&&this.on){this.close();this.h.lost?.(false)}})}
 // now = jam lokal untuk gerak teman; el = lama room berjalan (milidetik) untuk jam permainan
 now(){return performance.now()}el(){return performance.now()+this.off}
 get host(){return this.on&&this.hid==this.id}
 // ---------- masuk dan keluar ----------
 async connect(m){this.close();const s=this.sesi={},batal=()=>{if(this.sesi!=s)throw new Error('Dibatalkan.')};this.ws=s;this.u=acak(8);this.badgePeer=this.u;this.id=1;this.O.clear();this.larang=new Set;this.dengar=new Map;this.chT=[];this.trk=[];this.kenal=new Map;this.tamat=new Set;
  const buat=async kode=>{this.sal?.tutup();this.sal=new Saluran('jp-'+kode,this.u,{hadir:()=>this.on&&this.hadir(),siar:d=>this.terima(d),putus:()=>this.putus(s)});await this.sal.buka();batal()};
  let R,kode;
  if(m.create){const k=m.create;if(!MT.includes(k.m))throw new Error('Gunung tidak dikenal');for(let i=0;i<4;i++){kode=acak(5);await buat(kode);if(!this.sal.P.size)break}R={rid:acak(12,'0123456789abcdef'),m:k.m,time:JAM.includes(k.time)?k.time:5.75,s0:0,t0:Date.now(),v:0,pub:k.pub?1:0};this.off=-performance.now();this.j=0}
  else{kode=String(m.room||'').toUpperCase();const lama=ambil('jp.room'),ku=lama&&lama.code==kode&&Date.now()-lama.at<6e5?lama.R:null;await buat(kode);/* daftar hadir Supabase bisa terlambat beberapa detik */for(let i=0;i<18&&![...this.sal.ada.values()].some(q=>this.periksaR(q.R));i++){await tunggu(200);batal()}const L=[...this.sal.ada.values()].filter(q=>this.periksaR(q.R));
   /* room kosong hanya bisa dihidupkan lagi oleh orang yang baru saja ada di dalamnya */if(!L.length&&!this.periksaR(ku)){this.close();throw new Error('Room tidak ditemukan. Periksa lagi kodenya, dan pastikan masih ada orang di dalamnya.')}
   if(this.sal.P.size>=MAX){this.close();throw new Error(`Room sudah penuh (${MAX} orang).`)}R=L.length?L.map(q=>q.R).sort((a,b)=>b.v-a.v||a.t0-b.t0)[0]:ku;R={...R};if((ambil('jp.larang')||[]).includes(R.rid)){this.close();throw new Error('Kamu dikeluarkan dari room ini.')}
   this.off=Date.now()-R.t0-performance.now();this.j=null}
  this.R=R;this.code=kode;this.rid=R.rid;this.m=R.m;this.max=MAX;this.me={n:bersih(m.name,16),s:m.sex?1:0,c:angka(m.col|0,0,49,0),cid:bersih(m.cid,40),d:null,f:null,z:0};this.main=false;this.salinR();
  /* nomor urut masuk menentukan ketua; jam komputer tiap orang bisa berbeda, jadi jam room dicocokkan saat ketua menjawab */this.cocok=!L_(this.sal);if(this.j==null)this.j=Math.max(0,...[...this.sal.ada.values()].map(q=>Number.isFinite(q.j)?q.j:0))+1;
  this.on=true;this.catat(true);this.hadir();this.tik=detak(()=>this.rawat(),1000);this.ingat();
  return{t:'ok',id:this.id,code:kode,rid:R.rid,m:R.m,time:R.time,s0:R.s0,host:this.hid,max:MAX,ps:[...this.ps.values()]}}
 periksaR(R){return!!R&&MT.includes(R.m)&&typeof R.rid=='string'&&R.rid.length<40&&[R.time,R.s0,R.t0,R.v].every(Number.isFinite)&&R.time>=0&&R.time<1e5&&R.s0>=0}
 salinR(){this.time0=this.R.time;this.s0=this.R.s0}
 ingat(){if(this.on)simpan('jp.room',{code:this.code,R:this.R,at:Date.now()})}
 pamit(){if(!this.on)return;this.ingat();this.sal?.siar({k:'dah',u:this.u})}
 close(){this.pamit();this.sesi=null;this.ws=null;this.on=false;this.tik?.();this.tik=null;clearTimeout(this.trT);this.trT=0;for(const o of this.O.values())this.lepas(o);this.O.clear();this.ps.clear();const s=this.sal;this.sal=null;if(s){s.h={};s.kirim('phx_leave',{});setTimeout(()=>s.tutup(),150)}this.lobi?.tutup();this.lobi=null}
 // sambungan ke Supabase terputus: posisi tetap jalan antar pemain sambil menyambung lagi diam-diam
 async putus(s){if(this.sesi!=s||!this.on)return;for(let i=0;i<5;i++){await tunggu(600+i*1500+Math.random()*900);if(this.sesi!=s)return;try{await this.sal.buka();if(this.sesi!=s)return;this.trk=[];this.catat(true);this.hadir();return}catch{}}if(this.sesi!=s)return;this.close();this.h.lost?.(false)}
 // ---------- daftar pemain ----------
 catat(kini,tambah=0){/* Supabase membatasi 5 catatan per 30 detik */clearTimeout(this.trT);const n=performance.now();this.trk=this.trk.filter(t=>n-t<31000);const w=this.trk.length>=5?31050-(n-this.trk[0]):kini?0:450+tambah;const f=()=>{if(!this.on||!this.sal?.hidup)return;this.trk.push(performance.now());this.sal.catat({...this.me,j:this.j,R:this.R})};w?this.trT=setTimeout(f,w):f()}
 hadir(){const A=this.sal.ada,kini=performance.now();/* pemain yang memperkenalkan diri lewat pesan, sebelum daftar hadir sampai */for(const[u,k]of this.kenal)if(A.has(u)||kini-k.t>15000)this.kenal.delete(u);else A.set(u,k.q);
  for(const[u,q]of A){if(u==this.u||!/^[A-Z0-9]{8}$/.test(u)||this.larang.has(q.cid)||this.tamat.has(u))continue;let o=this.O.get(u);const nw=!o;if(nw){if(this.O.size>=MAX-1)continue;let id=1;const pakai=new Set([this.id,...[...this.O.values()].map(x=>x.id)]);while(pakai.has(id))id++;this.O.set(u,o={u,id,coba:0,sejak:kini,lag:0,base:null});}
   o.pergi=0;o.j=Number.isFinite(q.j)?q.j:1e12;o.cid=q.cid;o.zv=q.z|0;const p={id:o.id,badgePeer:u,name:bersih(q.n,16)||'Pendaki '+o.id,sex:q.s?1:0,col:angka(q.c|0,0,49,0),tenda:this.tenda(q.d),api:this.api_(q.f)},l=this.ps.get(o.id);this.ps.set(o.id,p);if(nw||l.name!=p.name||l.sex!=p.sex||l.col!=p.col)this.h.add?.(p,nw&&this.siap);
   if(this.periksaR(q.R)&&q.R.rid==this.R.rid&&q.R.v>this.R.v)this.pagi(q.R)}
  for(const o of this.O.values())if(!A.has(o.u)&&!o.pergi)o.pergi=kini;
  this.siap=true;this.ketua();this.jodoh();this.hitungTidur()}
 tenda(d){return d&&[d.x,d.z,d.yaw].every(Number.isFinite)&&Math.abs(d.x)<2000&&Math.abs(d.z)<2000?{x:d.x,z:d.z,yaw:d.yaw,l:d.l?1:0}:null}
 api_(d){return d&&[d.x,d.z].every(Number.isFinite)&&Math.abs(d.x)<2000&&Math.abs(d.z)<2000?{x:d.x,z:d.z}:null}
 ketua(){let b={j:this.j,u:this.u,id:this.id};for(const o of this.O.values())if(!o.pergi&&(o.j<b.j||o.j==b.j&&o.u<b.u))b=o;if(b.id!=this.hid){this.hid=b.id;this.h.host?.()}}
 buang(o){this.O.delete(o.u);this.lepas(o);const p=this.ps.get(o.id);this.ps.delete(o.id);if(p)this.h.del?.(p);this.ketua();this.hitungTidur()}
 rawat(){if(!this.on)return;const n=performance.now();for(const o of[...this.O.values()])if(o.pergi&&n-o.pergi>9000)this.buang(o);this.jodoh();if((this.ing=(this.ing|0)+1)%20==0)this.ingat();this.umumkan()}
 // ---------- pesan lewat Supabase ----------
 terima(d){const u=d.u;if(typeof u!='string'||u==this.u)return;
  if(this.on&&d.k=='o'&&d.I&&typeof d.I=='object'&&!this.O.has(u)&&this.kenal.size<40){this.kenal.set(u,{q:d.I,t:performance.now()});this.hadir()}
  const o=this.O.get(u);if(!this.on||!o)return;
  if(d.k=='chat'){const n=Date.now(),s=bersih(d.s,160);o.ch=(o.ch||[]).filter(t=>n-t<8000);if(!s||o.ch.length>=8)return;o.ch.push(n);this.h.chat?.(o.id,s)}
  else if(d.k=='dah'){this.tamat.add(u);this.buang(o)}
  else if(d.k=='pagi'&&o.id==this.hid&&this.periksaR(d.R)&&d.R.rid==this.R.rid&&d.R.v>this.R.v)this.pagi(d.R);
  else if(d.k=='o'&&d.d?.[this.u])this.jawab(o,d.d[this.u]);
  else if(d.k=='a'&&Array.isArray(d.L)){for(const q of d.L.slice(0,60))if(q?.to==this.u){this.setelJam(o,d.el);const a=this.O.get(q.u);if(a?.pc&&a.tawar&&a.pc.signalingState=='have-local-offer'&&q.n==a.n)a.pc.setRemoteDescription({type:'answer',sdp:String(q.d)}).catch(()=>{})}}
  else if(d.k=='p'&&!this.langsung(o)&&typeof d.s=='string'){try{const b=dari64(d.s);if(b.length==SZ)this.posisi(o,d.t,new DataView(b.buffer),0,true)}catch{}}
  else if(d.k=='coop'&&d.to==this.u&&['air','nasi','roti','tolong','gendong','dev_gendong','lepas','ikat','lepas_ikat'].includes(d.kind)){const p=this.ps.get(o.id);this.h.coop?.(o.id,p?.name||'Teman',d.kind)}
  else if(d.k=='build'&&d.d&&typeof d.d=='object'){this.h.build?.(o.id,d.d)}
  else if(d.k=='keluar'&&o.id==this.hid){if(d.to==this.u){const L=(ambil('jp.larang')||[]).slice(-20);L.push(this.rid);simpan('jp.larang',L);this.close();simpan('jp.room',null);this.h.out?.('Kamu dikeluarkan dari room ini.')}else{this.tamat.add(d.to);const q=this.O.get(d.to);if(q){if(q.cid)this.larang.add(q.cid);this.buang(q)}}}}
 json(m){if(!this.on)return;
  if(m.t=='chat'){const n=Date.now(),s=bersih(m.s,160);this.chT=this.chT.filter(t=>n-t<8000);if(!s)return;if(this.chT.length>=6)return this.h.slow?.();this.chT.push(n);this.sal.siar({k:'chat',u:this.u,s});this.h.chat?.(this.id,s)}
  else if(m.t=='me'){const a=this.me,n=bersih(m.name,16),s=m.sex?1:0,c=angka(m.col|0,0,49,0);if(a.n!=n||a.s!=s||a.c!=c){Object.assign(a,{n,s,c});this.catat()}}
  else if(m.t=='tenda'){const d=this.tenda(m.d);if(JSON.stringify(d)!=JSON.stringify(this.me.d)){this.me.d=d;this.catat()}}
  else if(m.t=='api'){const d=this.api_(m.d);if(JSON.stringify(d)!=JSON.stringify(this.me.f)){this.me.f=d;this.catat()}}
  else if(m.t=='coop'&&['air','nasi','roti','tolong','gendong','dev_gendong','lepas','ikat','lepas_ikat'].includes(m.kind)){const o=[...this.O.values()].find(o=>o.id==m.to);if(o)this.sal?.siar({k:'coop',u:this.u,to:o.u,kind:m.kind})}
  else if(m.t=='build'&&m.d&&typeof m.d=='object'){this.sal?.siar({k:'build',u:this.u,d:m.d})}
  else if(m.t=='zz'){this.me.z=m.on?this.R.v+1:0;this.catat(false,Math.random()*this.O.size*330);this.hitungTidur()}
  else if(m.t=='kick'&&this.host){const o=[...this.O.values()].find(o=>o.id==m.id);if(o){this.tamat.add(o.u);this.sal.siar({k:'keluar',u:this.u,to:o.u});if(o.cid)this.larang.add(o.cid);this.buang(o)}}}
 // semua yang bermain tidur: ketua melompatkan jam room sampai fajar
 hitungTidur(){if(!this.on)return;/* tanda tidur berlaku untuk satu malam: nilainya nomor malam room */const mlm=this.R.v+1,L=[...this.O.values()].filter(o=>o.main&&!o.pergi),of=L.length+(this.main?1:0),n=L.filter(o=>o.zv==mlm).length+(this.me.z==mlm?1:0),k=n+'/'+of;if(k==this.zk||!n&&!this.zn){this.zk=k;return}this.zk=k;this.zn=n;this.h.zz?.(n,of);
  if(n==of&&this.host){const jam=maju(this.R.time,this.el()/1000-this.R.s0),h=sampaiPagi(jam);if(h)this.pagi({...this.R,time:jam+h,s0:this.el()/1000,v:this.R.v+1})}}
 pagi(R){const h=Math.max(0,R.time-maju(this.R.time,Math.max(0,R.s0-this.R.s0)));this.R={...R};this.salinR();this.me.z=0;this.zn=0;this.zk='';if(this.host){this.sal.siar({k:'pagi',u:this.u,R:this.R});this.catat(true)}this.h.pagi?.(h)}
 // ---------- sambungan langsung ----------
 langsung(o){return o.dc?.readyState=='open'}
 lepas(o){clearTimeout(o.to);const p=o.pc;o.pc=o.dc=null;if(p){p.onconnectionstatechange=null;try{p.close()}catch{}}}
 buatPc(o){this.lepas(o);const pc=o.pc=new RTCPeerConnection({iceServers:ICE}),dc=o.dc=pc.createDataChannel('g',{negotiated:true,id:1,ordered:false,maxRetransmits:0});dc.binaryType='arraybuffer';dc.onopen=()=>{o.coba=0;o.lag=0;o.base=null;clearTimeout(o.to)};dc.onmessage=e=>e.data instanceof ArrayBuffer&&this.biner(o,e.data);pc.onconnectionstatechange=()=>{if(o.pc==pc&&/failed|closed/.test(pc.connectionState))this.lepas(o)};o.to=setTimeout(()=>{if(o.pc==pc&&!this.langsung(o))this.lepas(o)},16000);return pc}
 // alamat dikumpulkan dulu supaya cukup satu pesan per orang
 kumpul(pc){return new Promise(ok=>{if(pc.iceGatheringState=='complete')return ok();const t=setTimeout(ok,1800);pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState=='complete'){clearTimeout(t);ok()}}})}
 // yang datang belakangan menawarkan sambungan ke semua yang sudah ada, sekaligus dalam satu pesan
 async jodoh(){if(!this.on||this.sibuk||!this.sal?.hidup||typeof RTCPeerConnection=='undefined')return;const n=performance.now(),L=[...this.O.values()].filter(o=>!o.pergi&&!o.pc&&(this.j>o.j||this.j==o.j&&this.u>o.u)&&o.coba<6&&n>(o.lagi||0));if(!L.length)return;this.sibuk=true;const s=this.sesi,D={};
  try{await Promise.all(L.map(async o=>{o.coba++;o.lagi=performance.now()+3000*2**o.coba;try{const pc=this.buatPc(o);o.tawar=true;o.n=acak(4);await pc.setLocalDescription(await pc.createOffer());await this.kumpul(pc);if(o.pc==pc)D[o.u]={s:pc.localDescription.sdp,n:o.n}}catch{this.lepas(o)}}));if(this.sesi==s&&this.sal?.hidup&&Object.keys(D).length)this.sal.siar({k:'o',u:this.u,d:D,I:{...this.me,j:this.j}})}finally{this.sibuk=false}}
 async jawab(o,q){const s=this.sesi;try{const pc=this.buatPc(o);o.tawar=false;await pc.setRemoteDescription({type:'offer',sdp:String(q.s)});await pc.setLocalDescription(await pc.createAnswer());await this.kumpul(pc);if(this.sesi!=s||o.pc!=pc)return;
   /* jawaban dititipkan ke ketua lewat jalur langsung, lalu dikirim sekaligus; tanpa itu batas pesan per detik cepat habis */const a={u:this.u,to:o.u,n:q.n,d:pc.localDescription.sdp},K=[...this.O.values()].find(x=>x.id==this.hid);if(this.host)this.titip(a);else if(K&&this.langsung(K)){const t=new TextEncoder().encode(JSON.stringify(a)),b=new Uint8Array(t.length+1);b[0]=3;b.set(t,1);K.dc.send(b)}else{await tunggu(Math.random()*this.O.size*200);if(this.sesi==s)this.sal.siar({k:'a',u:this.u,el:Math.round(this.el()),L:[a]})}}catch{this.lepas(o)}}
 titip(a){(this.ttp||=[]).push(a);if(this.ttT)return;this.ttT=setTimeout(()=>{this.ttT=0;const L=this.ttp;this.ttp=[];if(this.on&&L.length)this.sal.siar({k:'a',u:this.u,el:Math.round(this.el()),L})},900)}
 setelJam(o,el){if(this.cocok||!Number.isFinite(el)||el<0)return;this.cocok=o.id==this.hid;this.off=el+70-performance.now()}
 kirim(o,b){const d=o.dc;if(d?.readyState=='open'&&d.bufferedAmount<65536)try{d.send(b)}catch{}}
 biner(o,b){const v=new DataView(b);if(!this.on||b.byteLength<5)return;if(v.getUint8(0)==1&&b.byteLength==5+SZ)this.posisi(o,v.getUint32(1,true),v,5,false);
  else if(v.getUint8(0)==3&&this.host&&b.byteLength<9000){try{const a=JSON.parse(new TextDecoder().decode(new Uint8Array(b,1)));if(this.O.has(a.to))this.titip({u:o.u,to:a.to,n:String(a.n),d:String(a.d)})}catch{}}
  else if(v.getUint8(0)==2&&b.byteLength>8&&b.byteLength<420){const n=performance.now();if(n-(o.vt||0)>1000){o.vt=n;o.vn=0}if(++o.vn>34)return;for(const[k,t]of this.dengar)if(n-t>400)this.dengar.delete(k);if(!this.dengar.has(o.id)&&this.dengar.size>=BICARA)return;this.dengar.set(o.id,n);this.h.voice?.(o.id,v.getUint8(1)?1:0,v.getUint8(2),new Uint8Array(b,3))}}
 // waktu kirim tiap orang disejajarkan ke jam sendiri dengan mengikuti paket yang paling cepat sampai
 posisi(o,t,v,p,hemat){if(!Number.isFinite(t))return;const s=buka(v,p);if(![s.x,s.y,s.z].every(Number.isFinite)||Math.abs(s.x)>2000||Math.abs(s.z)>2000||Math.abs(s.y)>9000)return;const n=this.now(),b=n-t;o.base=o.base==null||b<o.base||b>o.base+3000?b:o.base+(b-o.base)*.002;const jeda=o.tt!=null?Math.max(0,t-o.tt):100;if(o.tt!=null&&t<=o.tt&&t>o.tt-3000)return;o.tt=t;o.lag+=((hemat?Math.min(1600,jeda*1.25-80):0)-o.lag)*(hemat?.35:.2);o.main=true;o.x=s.x;o.z=s.z;this.h.state?.(o.id,t+o.base+Math.max(0,o.lag),s)}
 state(s){const n=performance.now();if(!this.on||n-this.lt<98)return;this.lt=n;this.main=true;const b=this.buf||=new DataView(new ArrayBuffer(5+SZ));b.setUint8(0,1);b.setUint32(1,Math.max(0,Math.round(this.now())),true);kemas(b,5,s);this.x=s.x;this.z=s.z;const isi=b64(new Uint8Array(b.buffer,5)),beda=isi!=this.isi;this.isi=isi;const k=this.tk=(this.tk|0)+1;let sisa=0;
  for(const o of this.O.values()){if(o.pergi)continue;if(this.langsung(o)){const jauh=o.x!=null&&Math.hypot(o.x-s.x,o.z-s.z)>DEKAT;if((beda||(k+o.id)%20==0)&&!(jauh&&(k+o.id)%5))this.kirim(o,b.buffer)}else if(n-o.sejak>5000)sisa++}
  /* cadangan lewat Supabase: seluruh room memakai kira-kira 40 pesan per detik */if(sisa){const N=this.O.size+1,jeda=Math.max(250,N*N/40*1000)*(this.goyang||=.85+Math.random()*.3);if(n-(this.ct||-1e9)>jeda&&(isi!=this.ci||n-this.ct>8000)){this.ct=n;this.ci=isi;this.goyang=.8+Math.random()*.4;this.sal?.siar({k:'p',u:this.u,t:b.getUint32(1,true),s:isi})}}}
 raw(b){if(!this.on||b[0]!=2)return;const dekat=b[1]!=1;for(const o of this.O.values())if(this.langsung(o)&&(!dekat||o.x!=null&&this.x!=null&&Math.hypot(o.x-this.x,o.z-this.z)<=DENGAR))this.kirim(o,b)}
 // jumlah teman yang tersambung langsung, untuk keterangan di daftar pendaki
 jalur(id){const o=[...this.O.values()].find(o=>o.id==id);return!o||this.langsung(o)?'':performance.now()-o.sejak<8000?'menyambungkan':'tanpa suara'}
 // ---------- daftar room terbuka ----------
 async umumkan(){const mau=this.on&&this.R.pub&&this.host;if(!mau){if(this.lobi){this.lobi.tutup();this.lobi=null}return}if(this.lobiT&&performance.now()<this.lobiT)return;const d={code:this.code,m:this.m,n:this.O.size+1,host:this.me.n||'pendaki'},k=JSON.stringify(d);if(this.lobi?.hidup&&k==this.lobiK)return;this.lobiT=performance.now()+12000;const s=this.sesi;try{if(!this.lobi?.hidup){this.lobi?.tutup();const l=this.lobi=new Saluran('jp-lobi',this.u,{});await l.buka();if(this.sesi!=s)return l.tutup()}this.lobi.catat(d);this.lobiK=k}catch{}}
 async list(){const l=new Saluran('jp-lobi',acak(8),{});try{await l.buka();return[...l.ada.values()].filter(r=>/^[A-Z0-9]{5}$/.test(r.code)&&MT.includes(r.m)).map(r=>({code:r.code,m:r.m,n:angka(r.n|0,1,40,1),max:MAX,host:bersih(r.host,16)})).slice(0,30)}finally{l.tutup()}}
}
