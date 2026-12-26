// Papan nama puncak: tugu kayu beratap di atas pondasi batu, huruf dipahat ke papan tebal lalu dicat.
// Huruf dan relief gunung digambar dua kali, sebagai warna dan sebagai kedalaman pahatan, sehingga ikut tersinari matahari.
import * as T from 'three';
import {patch} from './gfx.js';
import {rng,noise,lerp} from './util.js';
import {Kit,box,cyl,atap,MATS as X} from './build.js';
import {batang,lilit,tali} from './jembatan.js';
const PI=Math.PI,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const GAYA={prau:{cat:'#f3e9cf',aksen:'#f0a63a',dasar:'rgba(52,27,12,.80)',batu:'kali',puncak:[[0,.62],[.16,.40],[.30,.52],[.46,.30],[.60,.44],[.78,.34],[1,.66]]},
 semeru:{cat:'#f4efe4',aksen:'#ef7b3c',dasar:'rgba(38,34,33,.70)',batu:'andesit',puncak:[[0,.80],[.18,.62],[.34,.36],[.44,.14],[.50,.11],[.56,.15],[.68,.40],[.84,.64],[1,.82]]},
 rinjani:{cat:'#f5ecd2',aksen:'#e9b23c',dasar:'rgba(20,38,34,.80)',batu:'kali',puncak:[[0,.74],[.14,.56],[.26,.60],[.42,.34],[.55,.10],[.62,.22],[.74,.30],[.86,.56],[1,.78]]}};
// tulis: fungsi yang menggambar bagian terpahat dengan satu warna; hasilnya bahan berwarna dan berelief
function ukiran(w,h,G,tulis,sd){const N=w>1.5?1536:1024,H=Math.round(N*h/w),mk=()=>{const c=document.createElement('canvas');c.width=N;c.height=H;return[c,c.getContext('2d')]},[a,g]=mk(),[b,q]=mk(),[m,e]=mk(),r=rng(sd);
 /* kayu: serat dari papan yang sama dengan bangunan, lalu diberi warna pernis */
 const k=X.wood.map.image,kb=X.wood.bumpMap.image,s=N/w*1.1;for(let x=0;x<N;x+=s)for(let y=-r()*s*.4;y<H;y+=s){g.drawImage(k,x,y,s,s);q.drawImage(kb,x,y,s,s)}g.fillStyle=G.dasar;g.globalCompositeOperation='multiply';g.fillRect(0,0,N,H);g.globalCompositeOperation='source-over';
 q.fillStyle='rgba(200,200,200,.55)';q.fillRect(0,0,N,H);
 const cat=(c,t,dx=0,dy=0)=>{e.clearRect(0,0,N,H);e.save();e.translate(dx,dy);tulis(e,N,H,c);e.restore();t.drawImage(m,0,0)};
 /* dinding pahatan gelap di atas kiri, bibir terang di bawah kanan */
 const p=N/1024;g.globalAlpha=.75;cat('all:#0d0805',g,-3*p,-3*p);g.globalAlpha=.35;cat('all:#d8b48a',g,2.5*p,2.5*p);g.globalAlpha=1;cat('',g);
 q.filter=`blur(${1.6*p}px)`;cat('all:#1c1c1c',q);q.filter='none';
 /* cat mengelupas mengikuti serat, dan noda air */
 g.globalCompositeOperation='source-over';for(let i=0;i<420;i++){const x=r()*N,y=r()*H;g.fillStyle=`rgba(${58+r()*30},${36+r()*20},${22+r()*12},${r()*.42})`;g.fillRect(x,y,(4+r()*46)*p,(.6+r()*1.7)*p)}for(let i=0;i<16;i++){const x=r()*N,l=H*(.2+r()*.6),f=g.createLinearGradient(0,0,0,l);f.addColorStop(0,'rgba(12,9,7,.34)');f.addColorStop(1,'rgba(12,9,7,0)');g.fillStyle=f;g.fillRect(x,0,(3+r()*12)*p,l)}
 const t=new T.CanvasTexture(a),u=new T.CanvasTexture(b);t.colorSpace=T.SRGBColorSpace;t.anisotropy=u.anisotropy=8;return patch(new T.MeshStandardMaterial({map:t,bumpMap:u,bumpScale:7,roughness:.62}),{key:'ppn'})}
const warna=(c,k)=>c.startsWith('all:')?c.slice(4):k;
function huruf(g,t,x,y,z,maks,sp=0,al='center',tebal=900){g.textAlign=al;g.textBaseline='middle';g.letterSpacing=sp+'px';g.font=`${tebal} ${z}px Archivo,Arial,sans-serif`;const m=g.measureText(t).width;if(m>maks){z*=maks/m;g.letterSpacing=sp*maks/m+'px';g.font=`${tebal} ${z}px Archivo,Arial,sans-serif`}g.fillText(t,x+(al=='center'?sp/2:0),y);g.letterSpacing='0px'}
// papan tebal dengan tepi alami; muka depan dan belakang terpisah supaya hanya dua bahan
function papanAlami(k,G,w,h,t,y,z,mat,sd,rx=0,rz=0){const geser=(a,b)=>{const ty=Math.abs(b)/(h/2),tx=Math.abs(a)/(w/2);return[a+(tx>.94?noise(b*9+sd,a)*.022:0),b+Math.sign(b)*(ty>.9?noise(a*2.6+sd,Math.sign(b)*4)*.026+noise(a*9+sd,Math.sign(b))*.007:0)]};const ubah=g=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const[a,b]=geser(p.getX(i),p.getY(i));p.setX(i,a);p.setY(i,b)}g.computeVertexNormals();return g};
 const b=ubah(new T.BoxGeometry(w,h,t,30,6,1)),u=b.attributes.uv,p=b.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,p.getX(i)*.6+sd,p.getY(i)*.6+p.getZ(i));k.add(X.dark,b,0,y,z,rx,0,rz);const E=new T.Euler(rx,0,rz,'YXZ');for(const s of[1,-1]){const g=ubah(new T.PlaneGeometry(w-.012,h-.012,30,6));const o=new T.Mesh(g,mat);if(s<0){/* tulisan di belakang tetap terbaca dari belakang */const a=g.attributes.uv,ix=g.index.array;for(let i=0;i<a.count;i++)a.setX(i,1-a.getX(i));for(let i=0;i<ix.length;i+=3){const c=ix[i];ix[i]=ix[i+1];ix[i+1]=c}g.computeVertexNormals()}g.translate(0,0,s*(t/2+.0025));o.position.set(0,y,z);o.rotation.copy(E);o.receiveShadow=true;k.muka.push(o)}}
export function papanPuncak({M,A,h}){const k=new Kit(),G=GAYA[M.id]||GAYA.prau,r=rng(M.seed+17),mk=X[G.batu],kulit=X.bark;k.muka=[];
 // ---- pondasi: dua undak batu, sudutnya bongkahan
 k.add(mk,box(2.62,.62,.86,1.3),0,-.13,0);k.add(mk,box(2.30,.20,.58,1.3),0,.27,0);k.add(X.semen,box(2.34,.035,.62),0,.385,0);k.add(X.semen,box(2.66,.03,.90),0,.19,0);
 for(let i=0;i<16;i++){const a=i/16*2*PI+r()*.25,x=Math.cos(a)*(1.42+r()*.12),z=Math.sin(a)*(.58+r()*.10),s=.13+r()*.16,g=A.rocks[i%A.rocks.length].lo||A.rocks[i%A.rocks.length].hi,o=new T.Mesh(g,A.rockMat);o.scale.setScalar(s);o.rotation.set(r()*3,r()*6,r()*3);o.position.set(x,h(x,z)+s*.22,z);o.castShadow=o.receiveShadow=true;k.obj.add(o)}
 // ---- rangka kayu gelondong dengan ikatan tali
 const xt=1.06;for(const e of[-1,1]){batang(k,kulit,V(e*(xt+.03),.10,0),V(e*xt,2.30,0),.088,.074,e*4+M.seed,{sg:12});lilit(k,V(e*xt,2.16,0),V(0,1,0),.088,5,e);lilit(k,V(e*(xt+.02),.52,0),V(0,1,0),.092,3,e);/* siku penopang */batang(k,X.dark,V(e*(xt-.02),1.86,0),V(e*(xt-.34),2.17,0),.034,.030,e*7,{sg:8})}
 batang(k,kulit,V(-1.34,2.20,.0),V(1.34,2.22,.0),.070,.064,M.seed+3,{sg:12});batang(k,X.dark,V(-1.12,.80,-.045),V(1.12,.79,-.045),.036,.032,M.seed+5,{sg:8});
 // ---- atap kecil
 if(M.id=='rinjani')atap(k,2.62,2.29,.42,.40,X.alang,{t:.12,uv:1.1});else{const hd=.44,rs=.27,a=Math.atan2(rs,hd),L=hd/Math.cos(a),n=17,w=2.70;for(const s of[-1,1]){k.add(X.dark,box(w-.10,.018,L-.03),0,2.29+rs/2-.012,s*hd/2,s*a);for(let j=0;j<4;j++)for(let i=0;i<n+(j%2);i++){const b=w/n,x=-w/2+(i+(j%2?0:.5))*b,l=L/4*1.55,t=(j+.52)/4,y=2.29+rs*(1-t)+.014+.004*r(),g=box(b*(.86+r()*.10),.013,l,.7);if(Math.abs(x)>w/2-.02&&j%2)continue;k.add(r()<.25?X.wood:X.dark,g,x,y,s*hd*t,s*(a-.055)+(r()-.5)*.03,(r()-.5)*.03,0)}}batang(k,kulit,V(-w/2-.05,2.29+rs+.030,0),V(w/2+.05,2.29+rs+.035,0),.046,.042,M.seed+8,{sg:9})}
 // ---- papan utama
 const nama=M.name.toUpperCase(),depan=ukiran(1.92,.86,G,(g,N,H,c)=>{const cat=warna(c,G.cat),ak=warna(c,G.aksen);/* bingkai */g.strokeStyle=ak;g.lineWidth=H*.012;g.beginPath();g.roundRect(N*.028,H*.065,N*.944,H*.87,H*.06);g.stroke();for(const[a,b]of[[.052,.12],[.948,.12],[.052,.88],[.948,.88]]){g.fillStyle=ak;g.beginPath();g.arc(N*a,H*b,H*.014,0,7);g.fill()}
  /* relief gunung dan matahari */const x0=N*.27,x1=N*.73,y0=H*.10,yh=H*.30,P=G.puncak.map(([a,b])=>[lerp(x0,x1,a),y0+b*yh]);g.fillStyle=ak;g.beginPath();g.arc(lerp(x0,x1,M.id=='semeru'?.72:.24),y0+yh*.26,H*.050,0,7);g.fill();g.fillStyle=cat;g.beginPath();g.moveTo(x0,y0+yh*.92);for(const p of P)g.lineTo(...p);g.lineTo(x1,y0+yh*.92);g.closePath();g.fill();if(!c.startsWith('all:')){/* lereng gelap di sisi kanan tiap puncak */g.fillStyle='rgba(45,28,16,.62)';for(let i=1;i<P.length-1;i++)if(P[i][1]<P[i-1][1]&&P[i][1]<=P[i+1][1]){const[a,b]=P[i],d=y0+yh*.92-b;g.beginPath();g.moveTo(a,b);g.lineTo(a+d*.22,b+d*.34);g.lineTo(a+d*.06,b+d*.50);g.lineTo(a+d*.34,b+d);g.lineTo(P[i+1][0]+d*.25,b+d);g.lineTo(...P[i+1]);g.closePath();g.fill()}}
  g.fillStyle=ak;g.fillRect(N*.10,H*.375,N*.145,H*.010);g.fillRect(N*.755,H*.375,N*.145,H*.010);
  g.fillStyle=cat;huruf(g,'PUNCAK',N/2,H*.475,H*.125,N*.5,H*.085,'center',700);huruf(g,nama,N/2,H*.735,H*.40,N*.84,H*.030)},M.seed+1);
 papanAlami(k,G,1.92,.86,.075,1.57,.0,depan,M.seed*.37);for(const e of[-1,1])for(const y of[1.30,1.84]){const g=new T.CylinderGeometry(.017,.017,.012,8);g.rotateX(PI/2);for(const z of[.044,-.044])k.add(X.zinc,g,e*.905,y,z)}
 // ---- papan ketinggian, digantung dengan tali
 const tg=ukiran(1.40,.30,G,(g,N,H,c)=>{g.fillStyle=warna(c,G.aksen);huruf(g,M.summit.toLocaleString('id-ID')+' MDPL',N/2,H*.54,H*.74,N*.86,H*.05)},M.seed+2);papanAlami(k,G,1.40,.30,.055,.935,.03,tg,M.seed*.71,.03,.006);for(const e of[-1,1]){const x=e*.52;tali(k,[V(x,1.18,.045),V(x+.004,1.13,.052),V(x,1.06,.045)],.010,8);tali(k,[V(x,1.18,-.045),V(x-.004,1.13,-.03),V(x,1.06,.012)],.010,8)}
 const tm=ukiran(1.14,.155,G,(g,N,H,c)=>{g.fillStyle=warna(c,G.cat);huruf(g,M.place.toUpperCase(),N/2,H*.55,H*.56,N*.90,H*.09,'center',700)},M.seed+3);papanAlami(k,G,1.14,.155,.045,.655,.035,tm,M.seed*.93,.02,-.008);for(const e of[-1,1])tali(k,[V(e*.44,.80,.035),V(e*.445,.76,.045),V(e*.44,.72,.035)],.008,6);
 // ---- jejak pendaki: slayer yang diikat dan stiker komunitas di tiang
 const ST=[0xc8452f,0xe8e2d2,0x2f7a6a,0xd9a23a,0x2f5f8a];for(let i=0;i<9;i++){const e=i%2?1:-1,y=.74+r()*1.0,a=(r()-.5)*1.5,R=.0835-(y-.1)*.006;k.add(X.plastik,box(.045+r()*.02,.035+r()*.03,.002),e*(xt+.015)+Math.sin(a)*R,y,Math.cos(a)*R,0,a,(r()-.5)*.5,ST[i%5])}
 for(const[e,y,c]of[[-1,1.02,0xb8322a],[1,1.16,0xd98a1f]]){const g=new T.TorusGeometry(.090,.017,6,14);g.rotateX(PI/2);k.add(X.terpal,g,e*(xt+.015),y,0,.08,0,0,c);for(const s of[-1,1]){const q=new T.PlaneGeometry(.07,.24,2,5),p=q.attributes.position;for(let i=0;i<p.count;i++){const t=.5-p.getY(i)/.24;p.setX(i,p.getX(i)*(1-.6*t)+s*t*.05);p.setZ(i,.012*Math.sin(t*5+s))}q.computeVertexNormals();k.add(X.terpal,q,e*(xt+.015)+s*.02,y-.12,.105,0,s*.2,0,c)}}
 k.out();for(const o of k.muka)k.obj.add(o);return k.obj}
