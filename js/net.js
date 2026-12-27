// Sambungan room: WebSocket, jam bersama, dan paket biner kecil (20 byte per posisi)
export const SZ=19;
export function kemas(b,p,s){b.setFloat32(p,s.x,true);b.setFloat32(p+4,s.y,true);b.setFloat32(p+8,s.z,true);const y=((s.yaw+Math.PI)%(2*Math.PI)+2*Math.PI)%(2*Math.PI)-Math.PI;b.setInt16(p+12,Math.round(y*10000),true);b.setUint8(p+14,Math.min(255,Math.round(s.sp*30)));b.setUint16(p+15,s.f,true);b.setUint8(p+17,Math.min(255,Math.max(0,Math.round(s.seat*100))));b.setInt8(p+18,Math.max(-127,Math.min(127,Math.round(s.tilt*80))))}
export const buka=(b,p)=>({x:b.getFloat32(p,true),y:b.getFloat32(p+4,true),z:b.getFloat32(p+8,true),yaw:b.getInt16(p+12,true)/10000,sp:b.getUint8(p+14)/30,f:b.getUint16(p+15,true),seat:b.getUint8(p+17)/100,tilt:b.getInt8(p+18)/80});
export class Net{
 constructor(h){this.h=h;this.on=false;this.ps=new Map;this.buf=new DataView(new ArrayBuffer(20));this.lt=0}
 now(){return performance.now()+this.off}
 get host(){return this.on&&this.hid==this.id}
 connect(m){this.close();this.last=m;return new Promise((ok,no)=>{let ws,done=false;const fail=s=>{if(!done){done=true;no(new Error(s))}};try{ws=new WebSocket((location.protocol=='https:'?'wss://':'ws://')+location.host+'/ws')}catch{return fail('Server room tidak tersambung.')}this.ws=ws;ws.binaryType='arraybuffer';const to=setTimeout(()=>{fail('Server room tidak menjawab.');ws.close()},9000);ws.onopen=()=>ws.send(JSON.stringify({t:'join',...m}));
   ws.onmessage=e=>{if(this.ws!=ws)return;if(typeof e.data!='string')return this.bin(e.data);const q=JSON.parse(e.data);if(q.t=='ok'){clearTimeout(to);this.on=true;this.id=q.id;this.badgePeer=q.badgePeer;this.code=q.code;this.rid=q.rid;this.m=q.m;this.time0=q.time;this.s0=q.s0||0;this.max=q.max;this.hid=q.host;this.off=q.el-performance.now();this.ps=new Map(q.ps.map(p=>[p.id,p]));if(q.build)this.h.build?.(0,q.build);done=true;ok(q);return}if(q.t=='err'){if(q.out){this.kicked=true;this.h.out?.(q.s)}else fail(q.s);return}
    if(q.t=='add'){const nw=!this.ps.has(q.p.id);this.ps.set(q.p.id,q.p);this.h.add?.(q.p,nw)}else if(q.t=='del'){const p=this.ps.get(q.id);this.ps.delete(q.id);p&&this.h.del?.(p)}else if(q.t=='host'){this.hid=q.id;this.h.host?.()}else if(q.t=='chat')this.h.chat?.(q.id,q.s);else if(q.t=='tenda'){const p=this.ps.get(q.id);if(p)p.tenda=q.d}else if(q.t=='api'){const p=this.ps.get(q.id);if(p)p.api=q.d}else if(q.t=='coop'){this.h.coop?.(q.from,q.name,q.kind)}else if(q.t=='build'){this.h.build?.(q.from,q.d)}else if(q.t=='zz')this.h.zz?.(q.n,q.of);else if(q.t=='pagi'){this.time0=q.time;this.s0=q.s0;this.h.pagi?.(q.h)}else if(q.t=='slow')this.h.slow?.()};
   ws.onclose=()=>{clearTimeout(to);fail('Server room tidak tersambung.');if(this.ws!=ws)return;const was=this.on;this.on=false;this.ws=null;if(was)this.h.lost?.(this.kicked);this.kicked=false};ws.onerror=()=>{}})}
 close(){const w=this.ws;this.ws=null;this.on=false;this.ps.clear();if(w){try{w.readyState==1&&w.send('{"t":"leave"}');w.close()}catch{}}}
 json(o){this.ws?.readyState==1&&this.ws.send(JSON.stringify(o))}
 raw(b){const w=this.ws;if(w?.readyState==1&&w.bufferedAmount<65536)w.send(b)}
 state(s){const n=performance.now();if(!this.on||n-this.lt<98)return;this.lt=n;const b=this.buf;b.setUint8(0,1);kemas(b,1,s);this.raw(b.buffer)}
 async list(){const r=await fetch('/api/rooms');return r.ok?r.json():null}
 jalur(){return''}
 bin(d){const b=new DataView(d);if(b.getUint8(0)==1){const t=b.getUint32(1,true),n=b.getUint8(5),o=t-performance.now();/* jam server: ikuti paket yang paling cepat sampai */this.off=o>this.off||o<this.off-3000?o:this.off+(o-this.off)*.002;for(let i=0,p=6;i<n;i++,p+=20)this.h.state?.(b.getUint8(p),t,buka(b,p+1))}
  else if(b.getUint8(0)==2)this.h.voice?.(b.getUint8(1),b.getUint8(2),b.getUint8(3),new Uint8Array(d,4))}
}
