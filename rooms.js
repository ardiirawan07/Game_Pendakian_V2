// Room bersama: WebSocket minimal (RFC 6455) + penyiar posisi, chat, dan suara
import crypto from 'crypto';
import {maju,sampaiPagi} from './js/waktu.js';
export const MAX=40;const TICK=100,NEAR=150,HEAR=45,TALK=6,SZ=19,MT=['prau','semeru','rinjani'],AB='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const clean=(s,n)=>Array.from(String(s??'').normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu,'').replace(/\s+/g,' ').trim()).slice(0,n).join('');
const frame=(op,b)=>{const n=b.length,h=n<126?Buffer.from([128|op,n]):n<65536?Buffer.from([128|op,126,n>>8,n&255]):null;if(!h)throw new Error('besar');return Buffer.concat([h,b])};
const txt=o=>frame(1,Buffer.from(JSON.stringify(o)));
export function rooms(){const RM=new Map;let conns=0;
 const pub=c=>({id:c.id,badgePeer:c.badgePeer,name:c.name,sex:c.sex,col:c.col,on:!!c.st,tenda:c.tenda||null,api:c.api||null});
 const each=(r,f,x)=>{for(const c of r.cs.values())if(c!=x)f(c)};
 const all=(r,o,x)=>{const b=txt(o);each(r,c=>c.send(b),x)};
 const el=r=>Date.now()-r.t0,jam=r=>maju(r.time,el(r)/1000-r.s0);
 // semua yang sedang bermain tidur: jam room dilompati sampai fajar
 function tidur(r){const L=[...r.cs.values()].filter(c=>c.st),n=L.filter(c=>c.zz).length;if(!n){if(r.zz)all(r,{t:'zz',n:0,of:L.length});r.zz=0;return}r.zz=n;const h=sampaiPagi(jam(r));if(n==L.length&&h){r.time=jam(r)+h;r.s0=el(r)/1000;for(const c of L)c.zz=false;r.zz=0;all(r,{t:'pagi',time:r.time,s0:r.s0,h})}else all(r,{t:'zz',n,of:L.length})}
 function leave(c){const r=c.room;if(!r)return;c.room=null;r.cs.delete(c.id);all(r,{t:'del',id:c.id});if(r.host==c.id){r.host=r.cs.keys().next().value||0;all(r,{t:'host',id:r.host})}if(!r.cs.size)r.empty=Date.now();else if(r.zz)tidur(r)}
 function join(c,m){if(c.room)return;const err=s=>c.send(txt({t:'err',s}));let r;
  if(m.create){const k=m.create;if(!MT.includes(k.m))return err('Gunung tidak dikenal');if(RM.size>=60)return err('Server sedang penuh. Coba lagi nanti.');let code;do code=Array.from({length:5},()=>AB[crypto.randomInt(AB.length)]).join('');while(RM.has(code));const time=[2.5,5.75,13].includes(k.time)?k.time:5.75;r={code,rid:crypto.randomBytes(6).toString('hex'),m:k.m,time,s0:0,zz:0,pub:!!k.pub,t0:Date.now(),cs:new Map,host:0,ban:new Set,n:0};RM.set(code,r)}
  else{r=RM.get(String(m.room||'').toUpperCase());if(!r)return err('Room tidak ditemukan. Periksa lagi kodenya.');if(r.cs.size>=MAX)return err(`Room sudah penuh (${MAX} orang).`);if(r.ban.has(c.ip+m.cid))return err('Kamu dikeluarkan dari room ini.')}
  let id=1;while(r.cs.has(id))id++;Object.assign(c,{id,room:r,badgePeer:crypto.randomBytes(12).toString('hex'),cid:String(m.cid||'').slice(0,40),name:clean(m.name,16)||'Pendaki '+id,sex:m.sex?1:0,col:Math.max(0,Math.min(49,m.col|0)),st:null,tenda:null,api:null,zz:false,hear:new Map});r.cs.set(id,c);r.empty=0;if(!r.host)r.host=id;
  c.send(txt({t:'ok',id,badgePeer:c.badgePeer,code:r.code,rid:r.rid,m:r.m,time:r.time,s0:r.s0,el:el(r),host:r.host,max:MAX,ps:[...r.cs.values()].filter(q=>q!=c).map(pub),build:r.build||null}));all(r,{t:'add',p:pub(c)},c)}
 function text(c,s){let m;try{m=JSON.parse(s)}catch{return c.close()}if(!m||typeof m!='object')return;if(m.t=='join')return join(c,m);const r=c.room;if(!r)return;
  if(m.t=='chat'){const n=Date.now();c.ch=(c.ch||[]).filter(t=>n-t<8000);const s=clean(m.s,160);if(!s)return;if(c.ch.length>=6)return c.send(txt({t:'slow'}));c.ch.push(n);all(r,{t:'chat',id:c.id,s})}
  else if(m.t=='me'){c.name=clean(m.name,16)||c.name;c.sex=m.sex?1:0;c.col=Math.max(0,Math.min(49,m.col|0));all(r,{t:'add',p:pub(c)},c)}
  else if(m.t=='kick'&&r.host==c.id){const q=r.cs.get(m.id);if(q&&q!=c){r.ban.add(q.ip+q.cid);q.send(txt({t:'err',s:'Kamu dikeluarkan dari room ini.',out:1}));leave(q);q.close()}}
  else if(m.t=='tenda'){const d=m.d,ok=d&&[d.x,d.z,d.yaw].every(Number.isFinite)&&Math.abs(d.x)<2000&&Math.abs(d.z)<2000;c.tenda=ok?{x:d.x,z:d.z,yaw:d.yaw,l:d.l?1:0}:null;all(r,{t:'tenda',id:c.id,d:c.tenda},c)}
  else if(m.t=='api'){const d=m.d,ok=d&&[d.x,d.z].every(Number.isFinite)&&Math.abs(d.x)<2000&&Math.abs(d.z)<2000;c.api=ok?{x:d.x,z:d.z}:null;all(r,{t:'api',id:c.id,d:c.api},c)}
  else if(m.t=='coop'&&['air','nasi','roti','tolong','gendong','dev_gendong','lepas','ikat','lepas_ikat'].includes(m.kind)){const q=r.cs.get(m.to);if(q&&q!=c)q.send(txt({t:'coop',from:c.id,name:c.name,kind:m.kind}))}
  else if(m.t=='build'&&m.d&&typeof m.d=='object'){r.build=m.d;all(r,{t:'build',from:c.id,d:m.d},c)}
  else if(m.t=='zz'){c.zz=!!m.on;tidur(r)}
  else if(m.t=='leave'){leave(c);c.close()}}
 function bin(c,b){const r=c.room;if(!r)return;
  if(b[0]==1&&b.length==SZ+1){const x=b.readFloatLE(1),y=b.readFloatLE(5),z=b.readFloatLE(9);if(!(Math.abs(x)<2000&&Math.abs(y)<9000&&Math.abs(z)<2000))return;const s=Buffer.allocUnsafe(SZ+1);s[0]=c.id;b.copy(s,1,1);c.new=!c.st||!c.st.equals(s);if(c.new)c.ver=(c.ver|0)+1;c.st=s;c.x=x;c.z=z}
  else if(b[0]==2&&b.length>8&&b.length<420&&c.st){const n=Date.now();if(n-(c.vt||0)>1000){c.vt=n;c.vn=0}if(++c.vn>34)return;const ht=b[1]==1,o=Buffer.allocUnsafe(b.length+1);o[0]=2;o[1]=c.id;b.copy(o,2,1);const f=frame(2,o);
   // tiap orang mendengar paling banyak TALK pembicara sekaligus; suara dekat hanya sampai HEAR meter
   each(r,q=>{if(!q.st||!ht&&Math.hypot(q.x-c.x,q.z-c.z)>HEAR)return;for(const[k,t]of q.hear)if(n-t>400)q.hear.delete(k);if(!q.hear.has(c.id)&&q.hear.size>=TALK)return;q.hear.set(c.id,n);q.send(f,1)},c)}}
 // siaran posisi: yang dekat 10x per detik, yang jauh 2x per detik, hanya bila berubah
 let tk=0;setInterval(()=>{tk++;const now=Date.now();for(const r of RM.values()){if(!r.cs.size){if(now-r.empty>180000)RM.delete(r.code);continue}const L=[...r.cs.values()].filter(c=>c.st);
   for(const q of L){const o=[];for(const c of L){if(c==q)continue;const far=Math.hypot(c.x-q.x,c.z-q.z)>NEAR;if(far&&(tk+c.id)%5)continue;const k=q.seen.get(c)||0;if(k==c.ver&&(tk+c.id)%20)continue;q.seen.set(c,c.ver);o.push(c.st)}
    if(!o.length&&tk%10)continue;const h=Buffer.allocUnsafe(6);h[0]=1;h.writeUInt32LE(el(r)>>>0,1);h[5]=o.length;q.send(frame(2,Buffer.concat([h,...o])),1)}}},TICK).unref();
 function upgrade(q,s,head){const bad=c=>{s.end(`HTTP/1.1 ${c}\r\nConnection: close\r\n\r\n`)};s.on('error',()=>s.destroy());const key=q.headers['sec-websocket-key'],og=q.headers.origin;
  if(q.url!='/ws'||!key||q.headers['sec-websocket-version']!='13')return bad('400 Bad Request');if(og){let h;try{h=new URL(og).host}catch{}if(h!=q.headers.host&&h!=q.headers['x-forwarded-host'])return bad('403 Forbidden')}if(conns>=600)return bad('503 Service Unavailable');
  s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+crypto.createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');s.setNoDelay(true);s.setTimeout(0);conns++;
  let buf=head?.length?Buffer.from(head):Buffer.alloc(0),alive=Date.now(),tok=150,tt=Date.now(),done=false;
  const c={ip:s.remoteAddress,seen:new WeakMap,send(b,skip){if(done||s.destroyed)return;const w=s.writableLength;if(skip&&w>131072)return;if(w>1048576)return s.destroy();s.write(b)},close(){if(done)return;try{s.end(frame(8,Buffer.alloc(0)))}catch{}setTimeout(()=>s.destroy(),500)}};
  const ping=setInterval(()=>{if(Date.now()-alive>45000)return s.destroy();if(!c.room&&Date.now()-tt0>60000)return c.close();c.send(frame(9,Buffer.alloc(0)))},15000),tt0=Date.now();
  s.on('close',()=>{done=true;conns--;clearInterval(ping);leave(c)});
  const read=()=>{while(buf.length>=2){const fin=buf[0]&128,op=buf[0]&15,mk=buf[1]&128;let n=buf[1]&127,p=2;if(!mk||!fin||buf[0]&112||n==127)return s.destroy();if(n==126){if(buf.length<4)return;n=buf.readUInt16BE(2);p=4}if(n>32768)return s.destroy();if(buf.length<p+4+n)return;const k=buf.subarray(p,p+4),d=Buffer.from(buf.subarray(p+4,p+4+n));for(let i=0;i<n;i++)d[i]^=k[i&3];buf=buf.subarray(p+4+n);alive=Date.now();
    tok=Math.min(150,tok+(alive-tt)*.08);tt=alive;if(--tok<0)return s.destroy();
    if(op==1)text(c,d.toString('utf8'));else if(op==2)bin(c,d);else if(op==8){c.close();return}else if(op==9)c.send(frame(10,d));else if(op!=10)return s.destroy()}};
  s.on('data',b=>{buf=buf.length?Buffer.concat([buf,b]):b;try{read()}catch(e){console.error(e);s.destroy()}});if(buf.length)read()}
 return{upgrade,list:()=>[...RM.values()].filter(r=>r.pub&&r.cs.size).map(r=>({code:r.code,m:r.m,n:r.cs.size,max:MAX,host:r.cs.get(r.host)?.name})).slice(0,30),info:k=>{const r=RM.get(k.toUpperCase());return r&&{code:r.code,m:r.m,n:r.cs.size,max:MAX}}}}
