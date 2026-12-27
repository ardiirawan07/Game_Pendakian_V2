// Main bareng: menghubungkan room, pendaki lain, chat, dan voice chat dengan permainan
import {maju} from './waktu.js';
import * as T from 'three';
import {Net} from './net.js';
import {NetSupa,SUPA} from './netsupa.js';
import {Crowd,F} from './crowd.js';
import {Voice} from './voice.js';
import {MOUNTAINS} from './mountains.js';
import {clamp,view} from './util.js';
import {developerTitle,publishDeveloperTitle,readDeveloperTitles} from './developer.js';
const $=s=>document.querySelector(s),el=(t,c,s)=>{const e=document.createElement(t);if(c)e.className=c;if(s!=null)e.textContent=s;return e};
const local=/^(localhost|127\.|\[::1\])/.test(location.hostname);
export class Room{
 constructor(g){this.g=g;this.v=new Voice(b=>this.net.raw(b));this.v.setVol(g.opt.vv??1);this.v.open=g.opt.mic=='open';this.talk=[];this.tags=[];this.developerTitles=new Map();this.sayQ=[];this.mt=0;
  this.net=new (SUPA?NetSupa:Net)({add:(p,nw)=>{this.crowd?.add(p);if(nw&&this.in){this.line(null,`${p.name} bergabung`);g.onPeerJoin?.(p)}this.count()},del:p=>{this.crowd?.del(p.id);g.coop?.(p.id,p.name,'keluar');if(this.in)this.line(null,`${p.name} keluar`);this.count()},host:()=>this.count(),state:(id,t,s)=>{if(!this.crowd)return;const q=this.net.ps.get(id);if(q)q.on=true;this.crowd.push(id,t,s)},chat:(id,s)=>this.said(id,s),coop:(from,name,kind)=>g.coop?.(from,name,kind),build:(from,d)=>g.build?.(from,d),zz:(n,of)=>g.zz(n,of),pagi:h=>g.pagi(h),slow:()=>this.line(null,'Terlalu cepat. Tunggu sebentar sebelum mengirim lagi.'),
   voice:(id,ch,seq,b)=>{const p=this.crowd?.P.get(id);if(!this.in||!p||p.mute||!p.on)return;this.v.recv(id,ch,seq,b,this.space(p,ch))},out:s=>{this.end();g.toast('Keluar dari room',s,6,'warn')},lost:k=>!k&&this.retry()});
  const f=$('#cf'),i=$('#ci');f.onsubmit=e=>{e.preventDefault();const s=i.value.trim();if(s&&this.on)this.net.json({t:'chat',s});i.value='';this.close()};i.onkeydown=e=>{e.stopPropagation();if(e.key=='Escape'){e.preventDefault();this.close()}};i.placeholder=g.coarse?'Tulis pesan':'Tulis pesan (Enter)';i.onfocus=()=>this.chat();i.onblur=()=>setTimeout(()=>this.typing&&document.activeElement!=i&&this.close(),120);$('#cb').onclick=()=>this.chat();$('#rc').onclick=()=>g.open('peers');$('#rcopy').onclick=e=>this.copy(e.target);
  const off=()=>{this.v.ptt=null};addEventListener('blur',off);document.addEventListener('visibilitychange',()=>document.hidden&&off())}
 get on(){return this.net.on}get rid(){return this.net.rid}get n(){return this.net.ps.size+1}
 sec(){return(this.net.el?.()??this.net.now())/1000}time(){return maju(this.net.time0,this.sec()-this.net.s0)}
 async join(m){const q=await this.net.connect({...m,...this.g.who(),cid:this.g.cid});this.cn=0;this.count();return q}
 // masuk dunia
 async prepare(){if(!this.crowd)this.crowd=await Crowd.make(this.g.gfx().scene,this.g.gfx().q.level=='low');this.crowd.clear();for(const p of this.net.ps.values())this.crowd.add(p)}
 enter(){this.in=true;this.syncDeveloperTitle();this.net.json({t:'me',...this.g.who()});document.body.classList.add('room');$('#msgs').textContent='';this.v.play();this.count();this.line(null,this.g.coarse?'Ketuk Chat untuk menulis. Tahan ikon mikrofon untuk bicara.':'Enter untuk chat. Tahan V untuk bicara ke sekitar, B untuk bicara lewat HT.');if(this.v.open)this.arm()}
 leave(){this.net.close();this.end();this.net.rid=null}
 end(){clearTimeout(this.rt);this.in=false;this.developerTitles.clear();this.developerReadAt=0;this.v.stop();this.crowd?.clear();this.close();document.body.classList.remove('room');for(const t of this.tags)t.e.hidden=true;this.talk=[];$('#tk').textContent='';this.tkS='';this.count()}
 retry(){if(!this.in){this.count();return this.g.gone?.()}this.crowd.clear();this.count();if(this.cn==0)this.line(null,'Sambungan room terputus. Menyambungkan lagi…');if(++this.cn>8){this.line(null,'Room tidak bisa dihubungi. Kamu melanjutkan sendiri.');this.end();return}clearTimeout(this.rt);this.rt=setTimeout(async()=>{const code=this.net.code,n=this.cn;try{await this.join({room:code});for(const p of this.net.ps.values())this.crowd.add(p);this.syncDeveloperTitle();this.line(null,'Tersambung lagi.')}catch(e){this.cn=/tidak (tersambung|menjawab)/.test(e.message)?n:8;if(this.in)this.retry()}},Math.min(8000,1200*this.cn))}
 // ---------- chat ----------
 chat(){if(!this.in||this.typing)return;this.typing=true;this.g.keys.clear();$('#chat').classList.add('open');if(document.pointerLockElement)document.exitPointerLock();$('#ci').focus();const m=$('#msgs');m.scrollTop=1e6}
 close(){if(!this.typing)return;this.typing=false;$('#chat').classList.remove('open');$('#ci').blur();$('#msgs').scrollTop=1e6}
 line(who,s,c=''){const m=$('#msgs'),d=el('p',who?c:'sys');if(who)d.append(el('b','',who));d.append(s);m.append(d);while(m.children.length>60)m.firstChild.remove();m.scrollTop=1e6;const T=who?11000:6000;setTimeout(()=>d.classList.add('old'),T);setTimeout(()=>d.classList.add('gone'),T+650)}
 said(id,s){const me=id==this.net.id;if(!this.in)return;const p=me?null:this.crowd.P.get(id);if(!me&&(!p||p.mute))return;if(p){p.say=s;p.sayT=performance.now()+Math.min(9000,3500+s.length*70)}this.line(me?this.g.who().name||'Kamu':p.name,s,me?'me':'');if(!me)this.g.snd.tone&&this.g.snd.c&&this.g.snd.tone(620,760,.09,.025,'sine')}
 // ---------- suara ----------
 async arm(){if(this.v.s)return true;if(!this.v.ok){this.g.toast('Mikrofon tidak tersedia di alamat ini',window.isSecureContext?'Browser ini belum mendukung voice chat.':'Voice chat butuh HTTPS atau localhost.',5,'warn');return false}if(this.asking)return false;this.asking=true;if(document.pointerLockElement)document.exitPointerLock();try{const ok=await this.v.mic();if(ok&&this.in)this.g.toast('Mikrofon siap',this.v.open?'Mikrofon terbuka untuk orang di sekitarmu':this.g.coarse?'Tahan ikon mikrofon untuk bicara':'Tahan V untuk sekitar, B untuk HT',3.5);if(!this.in)this.v.stop();return ok}catch(e){this.g.toast('Mikrofon tidak bisa dipakai',e.name=='NotAllowedError'?'Izinkan mikrofon lewat ikon di bilah alamat, lalu coba lagi.':e.name=='NotFoundError'?'Tidak ada mikrofon yang terpasang.':'Periksa apakah mikrofon dipakai aplikasi lain.',5,'warn');return false}finally{setTimeout(()=>this.asking=false,300)}}
 space(p,ch){if(ch==1)return{vol:.75,pan:0};const c=this.g.cam,m=this.g.me().pos,dx=p.h.pos.x-m.x,dz=p.h.pos.z-m.z,d=Math.hypot(dx,dz)||1;return{vol:Math.pow(clamp(1-(d-2)/43),1.6),pan:d<.6?0:clamp((-dx*Math.cos(c.yaw)+dz*Math.sin(c.yaw))/d,-1,1)*.8}}
 key(c){if(!this.in)return false;if(c=='KeyV'||c=='KeyB'){if(!this.v.s)this.arm();else if(c=='KeyB')this.g.snd.c&&this.g.snd.tone(920,760,.07,.03,'square')}return true}
 // ---------- tiap frame ----------
 taken(s){return !!(this.in&&this.crowd?.occupied(s.x,s.z))}
 push(p,dt){if(!this.in||!this.crowd.near)return;const cid=this.g.S.carry?.id;for(const q of this.crowd.near){if(q.d>14)break;if(q.id==cid||q.f&(F.spot|F.lie|F.tumble))continue;const o=q.h.pos,dx=p.x-o.x,dz=p.z-o.z,d=Math.hypot(dx,dz);if(d<.5&&Math.abs(p.y-o.y)<1.4){const k=(.5-d)*Math.min(1,dt*7),a=d>.01?0:1;p.x+=(a?1:dx/d)*k;p.z+=(a?0:dz/d)*k}}}
 frame(dt){if(!this.in)return;const g=this.g,S=g.S,me=g.me(),on=this.on;this.crowd.update(dt,on?this.net.now():0,g.gfx().cam,g.ground,g.night());
  if(on){const r=S.rest,rid=S.carry?.mode=='rider',bt=S.g&&(S.g.stam<22||S.g.hot<25||S.g.hp<35||S.down),akCode=S.devFly?15:(me.aksi?me.aksi.k:0),f=(r?.kind=='sit'||rid?F.sit:0)|(r?.kind=='lie'?F.lie:0)|(r?.spot||rid?F.spot:0)|(me.air>.4?F.air:0)|(me.brace>.4?F.brace:0)|(me.duck>.4?F.duck:0)|(S.down?F.tumble:0)|(me.wave>.4||me.waveT>.3?F.wave:0)|(bt?F.drink:0)|(akCode<<11)|(S.g?.lamp?F.lamp:0)|((me.bal||0)>.4?F.bal:0)|(me.mtl?F.mantel:0);this.net.state({x:me.pos.x,y:me.pos.y,z:me.pos.z,yaw:me.yaw,sp:me.spd,f,seat:rid?.48:(me.seat||0),tilt:me.tilt||0});
   const k=S.paused||S.photo?null:g.keys.has('KeyV')?0:g.keys.has('KeyB')?1:null;this.v.ptt=k}else this.v.ptt=null;
  // indeks jalur tiap orang untuk peta ketinggian, satu orang per frame
  const L=[...this.crowd.P.values()];if(L.length){const p=L[this.mt++%L.length];if(p.on&&p.init){const n=g.W().near(p.h.pos.x,p.h.pos.z,p.ti);p.ti=n.i;p.td=n.dist}}
  if(on)this.refreshDeveloperTitles();
  this.label(g.gfx().cam,L);if((this.tt=(this.tt||0)-dt)<0){this.tt=.15;this.speakers(L)}}
 speakers(L){const o=[];const v=this.v;if(v.s&&v.live)o.push([v.ptt==1?'Kamu (HT)':v.ptt==0?'Kamu':'Kamu',1]);else if(v.s&&v.open)o.push(['Mikrofon terbuka',2]);for(const p of L){const t=v.talking(p.id);p.tk=t;if(t)o.push([p.name+(t==2?' (HT)':''),0])}const mxk=this.g.coarse?1:3;if(o.length>mxk)o.splice(mxk,99,[`+${o.length-mxk}`,3]);const s=JSON.stringify(o);if(s==this.tkS)return;this.tkS=s;const k=$('#tk');k.textContent='';for(const[t,c]of o){const e=el('span',c==1?'me':c==2?'idle':'');if(c==3){e.className='n';e.textContent=t;k.append(e);continue}e.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a2.6 2.6 0 0 0-2.6 2.6v5a2.6 2.6 0 0 0 5.2 0v-5A2.6 2.6 0 0 0 12 4zM6.5 11.5a5.5 5.5 0 0 0 11 0M12 17v3"/></svg>';e.append(t);k.append(e)}}
 syncDeveloperTitle(){
  if(!this.on||!this.in||!this.net.badgePeer||!developerTitle()||this.developerWriting)return;
  this.developerWriteAt=Date.now()+30000;
  this.developerWriting=publishDeveloperTitle(this.rid,this.net.badgePeer)
   .then(()=>{this.developerWriteAt=Date.now()+180000})
   .catch(()=>{}).finally(()=>{this.developerWriting=null});
 }
 refreshDeveloperTitles(){
  const now=Date.now();
  if(now>=(this.developerWriteAt||0))this.syncDeveloperTitle();
  if(now<(this.developerReadAt||0)||this.developerReading)return;
  const peers=[...this.net.ps.values()].map(p=>p.badgePeer).filter(Boolean);
  if(!peers.length){this.developerTitles.clear();return}
  const rid=this.rid;
  this.developerReadAt=now+15000;
  this.developerReading=readDeveloperTitles(rid,peers)
   .then(titles=>{if(this.in&&this.rid===rid)this.developerTitles=titles})
   .catch(()=>{this.developerTitles.clear();this.developerReadAt=Date.now()+60000})
   .finally(()=>{this.developerReading=null});
 }
 ownDeveloperLabel(cam){
  const el=$('#own-developer-tag'), title=developerTitle();
  if(!title||this.g.S.photo||this.g.S.cine){el.hidden=true;return}
  const me=this.g.me(), p=me.pos, v=this._ownV||(this._ownV=new T.Vector3());
  v.set(p.x,p.y+(me.lie>.5||me.tumble>.5?.75:me.sit>.5?1.2:1.98),p.z).project(cam);
  el.hidden=v.z<-1||v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1;
  if(el.hidden)return;
  const name=this.g.who().name||'Pendaki';
  if(el.firstChild.textContent!==title)el.firstChild.textContent=title;
  if(el.lastChild.textContent!==name)el.lastChild.textContent=name;
  el.style.transform='translate('+((v.x*.5+.5)*view.w)+'px,'+((.5-v.y*.5)*view.h)+'px) translate(-50%,-100%)';
 }
 label(cam,L){const w=view.w,h=view.h,W=this.g.W(),v=this._v||(this._v=new T.Vector3()),now=performance.now(),q=[],radar=!!this.g.devRadar?.();if(!this.g.S.photo&&this.on){const meP=this.g.me().pos,src=radar?[...this.crowd.P.values()].filter(p=>p.on&&p.init).map(p=>{p.d=Math.hypot(p.h.pos.x-meP.x,p.h.pos.z-meP.z);return p}).sort((a,b)=>a.d-b.d):(this.crowd.near||[]);for(const p of src){const say=p.say&&p.sayT>now;if(!radar&&(p.d>(say||p.tk?75:42)||q.length>=(w<900?4:12)))continue;const o=p.h.pos,y=o.y+(p.h.lie>.5||p.h.tumble>.5?.75:p.h.sit>.5?(p.h.seat?1.75:1.2):1.98);
    if(!radar){if((p.lt=(p.lt||0)-1)<0){p.lt=10+(p.id%5);p.hid=false;const c=cam.position;for(let k=1;k<8;k++){const t=k/8,x=c.x+(o.x-c.x)*t,z=c.z+(o.z-c.z)*t;if(W.h(x,z)>c.y+(y-c.y)*t+.1){p.hid=true;break}}}
    if(p.hid)continue}v.set(o.x,y,o.z).project(cam);if(v.z<-1||v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1)continue;const X=(v.x*.5+.5)*w,Y=(.5-v.y*.5)*h,r=Math.max(12+p.name.length*3.4,say?Math.min(108,14+p.say.length*3.6):0);/* label yang bertumpuk dengan orang lebih dekat disembunyikan */if(!radar&&q.some(a=>Math.abs(a[1]-X)<r+a[4]&&Y-a[2]<(say?66:24)&&a[2]-Y<(a[3]?66:24)))continue;q.push([p,X,Y,say,r])}}
  while(this.tags.length<q.length){const e=el('div','tag');e.append(el('i'),el('span','developer-title'),el('b'),el('em'));$('#tags').append(e);this.tags.push({e})}this.tags.forEach((t,i)=>{const a=q[i];if(!a){if(!t.e.hidden)t.e.hidden=true;return}const[p,x,y,say]=a,e=t.e;e.hidden=false;const bt=!!(p.f&(F.drink|F.tumble));const k=say?p.say:bt?'Butuh bantuan!':'';const nameEl=e.children[2],metaEl=e.children[3];if(t.n!=p.name){t.n=p.name;nameEl.textContent=p.name}const title=this.developerTitles.get(this.net.ps.get(p.id)?.badgePeer)||'';const label=e.children[1];if(label.textContent!==title)label.textContent=title;label.hidden=!title;if(t.s!=k){t.s=k;e.firstChild.textContent=k;e.firstChild.hidden=!k}const meta=radar?`${p.d>=1000?(p.d/1000).toFixed(2).replace('.',',')+' km':Math.round(p.d)+' m'} · ${Math.round(W.mdpl(p.h.pos.y)).toLocaleString('id-ID')} mdpl`:'';if(metaEl.textContent!==meta)metaEl.textContent=meta;metaEl.hidden=!radar;const c=(p.tk?'tag tk':bt?'tag help':'tag')+(radar?' radar':'');if(e.className!=c)e.className=c;e.style.opacity=radar?1:clamp(1.25-p.d/(say||p.tk?80:44));e.style.zIndex=1000-(p.d|0);e.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%) scale(${radar?.92:clamp(1.12-p.d*.012,.72,1).toFixed(2)})`})}
 dots(){if(!this.in||!this.on)return[];const radar=!!this.g.devRadar?.(),W=this.g.W();return[...this.crowd.P.values()].filter(p=>{if(!p.on||!p.init)return false;if(p.ti==null&&radar){const n=W.near(p.h.pos.x,p.h.pos.z);p.ti=n.i;p.td=n.dist}return p.ti!=null})}
 // ---------- dialog ----------
 count(){const b=$('#rc');b.hidden=!this.in;b.querySelector('b').textContent=this.on?this.net.code:'';b.querySelector('span').textContent=this.on?this.n:'Menyambungkan…';b.setAttribute('aria-label',`${this.n} pendaki di room`);const s=$('#rs');s.hidden=!this.on||this.in;if(this.on)$('#rst').textContent=`${this.n} dari ${this.net.max} orang`,$('#rsc').textContent=this.net.code;if($('#dlg').open&&$('#dlg').className=='peers')this.peers($('#plist'))}
 link(){return location.origin+location.pathname+'?room='+this.net.code}
 async copy(b){const o=b.textContent;try{await navigator.clipboard.writeText(this.link());b.textContent='Tersalin'}catch{prompt('Salin tautan ini',this.link())}setTimeout(()=>b.textContent=o,1600)}
 dlg(k,c){if(k=='peers'){c.innerHTML='<h2></h2><div class="code"><b></b><button class="gh">Salin tautan</button></div><small class="nt" id="ln"></small><div id="plist"></div>';c.querySelector('h2').textContent='Pendaki di room';c.querySelector('.code b').textContent=this.net.code;c.querySelector('.code button').onclick=e=>this.copy(e.target);$('#ln').textContent=local?'Tautan localhost hanya berlaku di komputer ini. Teman perlu alamat jaringan atau alamat hosting.':'Bagikan tautan atau kode ini ke teman.';this.peers($('#plist'));return}
  const g=this.g,code=(g.code||'').toUpperCase();let tab=code?'in':'new',m=g.sel().id,t=5.75,pub=false;
  const draw=()=>{const nm=$('#rnm')?.value??g.store.get('name',''),cv=$('#rcd')?.value??code;c.innerHTML=`<h2>Main bareng</h2><div class="seg" id="rt"><button data-v="new">Buat room</button><button data-v="in">Masuk room</button></div><div class="f2"><div><label for="rnm">Nama</label><input id="rnm" class="in" maxlength="16" placeholder="Nama pendaki" autocomplete="off"></div>${tab=='new'?`<div><label>Gunung</label><div class="seg" id="rm_">${MOUNTAINS.map(q=>`<button data-v="${q.id}">${q.name}</button>`).join('')}</div></div><div><label>Jam berangkat</label><div class="seg" id="rtm"><button data-v="2.5">02.30</button><button data-v="5.75">05.45</button><button data-v="13">13.00</button></div></div><div><label>Siapa yang bisa masuk</label><div class="seg" id="rp"><button data-v="0">Yang punya kode</button><button data-v="1">Siapa saja</button></div></div></div>`:`<div><label for="rcd">Kode room</label><input id="rcd" class="in cd" maxlength="5" placeholder="ABC12" autocomplete="off" autocapitalize="characters" spellcheck="false"></div></div><label>Room terbuka</label><div id="rl"><p>Memuat daftar room…</p></div>`}<p id="re" role="alert"></p><button class="go wide" id="rgo">${tab=='new'?'Buat room':'Masuk room'}</button>`;
   $('#rnm').value=nm;const seg=(id,v,f)=>c.querySelectorAll(id+' button').forEach(b=>{b.classList.toggle('on',b.dataset.v==String(v));b.onclick=()=>{g.snd.start();g.snd.ui();f(b.dataset.v);draw()}});seg('#rt',tab,v=>tab=v);if(tab=='new'){seg('#rm_',m,v=>m=v);seg('#rtm',t,v=>t=+v);seg('#rp',+pub,v=>pub=v=='1')}else{$('#rcd').value=cv;this.list(m=>{$('#rcd').value=m;go()})}
   const go=async()=>{const b=$('#rgo'),e=$('#re');if(b.disabled)return;const k=$('#rcd')?.value.trim().toUpperCase();if(tab=='in'&&k.length!=5){e.textContent='Kode room terdiri dari 5 huruf atau angka.';return}g.snd.start();g.snd.ui();g.store.set('name',$('#rnm').value.trim());$('#nm').value=$('#rnm').value.trim();b.disabled=true;b.textContent='Menyambungkan…';e.textContent='';try{await this.join(tab=='new'?{create:{m,time:t,pub}}:{room:k});g.code='';$('#dlg').close();g.pack(this.net.m)}catch(x){if($('#re')){e.textContent=x.message+(!SUPA&&/tersambung/.test(x.message)?' Isi js/config.js (Supabase) atau jalankan lewat server.js.':'');b.disabled=false;b.textContent=tab=='new'?'Buat room':'Masuk room'}}};$('#rgo').onclick=go;c.querySelectorAll('.in').forEach(i=>i.onkeydown=e=>e.key=='Enter'&&go())};draw()}
 async list(pick){let L=null;try{L=await this.net.list()}catch{}const o=$('#rl');if(!o)return;o.textContent='';if(!L)return o.append(el('p','','Daftar room tidak bisa dimuat.'));if(!L.length)return o.append(el('p','','Belum ada room terbuka. Buat room baru atau masukkan kode dari teman.'));for(const r of L){const b=el('button','pr'),m=MOUNTAINS.find(q=>q.id==r.m);b.append(el('b','',`${m?.name||r.m}, bersama ${r.host||'pendaki'}`),el('span','',`${r.n}/${r.max}`));b.disabled=r.n>=r.max;b.onclick=()=>pick(r.code);o.append(b)}}
 peers(o){if(!o)return;const g=this.g,W=g.W(),me=g.me();o.textContent='';const row=(n,sub,b=[])=>{const d=el('div','it'),s=el('span','',n);s.append(el('small','',sub));const r=el('div');r.append(...b);d.append(s,r);o.append(d)};const tag=id=>id==this.net.hid?'Ketua room, ':'';row((g.who().name||'Kamu')+' (kamu)',tag(this.net.id)+Math.round(W.mdpl(me.pos.y))+' mdpl');
  for(const p of [...this.crowd.P.values()].sort((a,b)=>a.name.localeCompare(b.name))){const bt=(t,f)=>{const b=el('button','sm',t);b.onclick=f;return b},B=[];if(p.on)B.push(bt('Susul',()=>{$('#dlg').close();g.susul(p)}));B.push(bt(p.mute?'Bunyikan':'Bisukan',()=>{p.mute=!p.mute;this.peers(o)}));if(this.net.host){const k=bt('Keluarkan',()=>{if(k.sure)this.net.json({t:'kick',id:p.id});else{k.sure=1;k.textContent='Yakin?'}});B.push(k)}row(p.name,tag(p.id)+(p.on&&p.init?`${Math.round(W.mdpl(p.h.pos.y))} mdpl`:'masih bersiap')+(this.net.jalur(p.id)&&', '+this.net.jalur(p.id)),B)}}
}
