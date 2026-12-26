// Data dunia: peta ketinggian, erosi hidrolik, jalur, masker vegetasi
import {rng,fbm,noise,ridged,smooth,lerp,clamp,tick} from './util.js';
export const SIZE=3072,N=1536,CELL=SIZE/N,FN=768,FSIZE=36864,TN=4096;
export function catmull(p,t){const n=p.length-1,i=Math.min(n-1,Math.max(0,Math.floor(t))),f=t-i,a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(n,i+2)];
 return[0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*f+(2*a[k]-5*b[k]+4*c[k]-d[k])*f*f+(-a[k]+3*b[k]-3*c[k]+d[k])*f*f*f))}
function erode(h,n,cell,drops,seed){const r=rng(seed);
 for(let d=0;d<drops;d++){let x=1+r()*(n-3),y=1+r()*(n-3),dx=0,dy=0,v=1,w=1,s=0;
  for(let k=0;k<44;k++){const xi=x|0,yi=y|0,u=x-xi,q=y-yi,i=yi*n+xi,a=h[i],b=h[i+1],c=h[i+n],e=h[i+n+1];
   const gx=((b-a)*(1-q)+(e-c)*q)/cell,gy=((c-a)*(1-u)+(e-b)*u)/cell,h0=a*(1-u)*(1-q)+b*u*(1-q)+c*(1-u)*q+e*u*q;
   dx=dx*.12-gx*.88;dy=dy*.12-gy*.88;const l=Math.hypot(dx,dy);if(l<1e-5)break;dx/=l;dy/=l;x+=dx;y+=dy;
   if(x<1||y<1||x>=n-2||y>=n-2)break;const X=x|0,Y=y|0,U=x-X,Q=y-Y,j=Y*n+X;
   const h1=h[j]*(1-U)*(1-Q)+h[j+1]*U*(1-Q)+h[j+n]*(1-U)*Q+h[j+n+1]*U*Q,dh=h1-h0;
   const cap=Math.max(-dh/cell,.012)*v*w*7;
   if(s>cap||dh>0){const m=dh>0?Math.min(dh,s):(s-cap)*.28;s-=m;h[i]+=m*(1-u)*(1-q);h[i+1]+=m*u*(1-q);h[i+n]+=m*(1-u)*q;h[i+n+1]+=m*u*q}
   else{const m=Math.min((cap-s)*.26,-dh);s+=m;h[i]-=m*(1-u)*(1-q);h[i+1]-=m*u*(1-q);h[i+n]-=m*(1-u)*q;h[i+n+1]-=m*u*q}
   v=Math.min(3.2,Math.sqrt(Math.max(.05,v*v-dh*.12)));w*=.975}}}
export async function buildWorld(M,prog=()=>{}){
 const W={M},half=SIZE/2;
 const n2=N/2,c2=CELL*2,m=new Float32Array(n2*n2);
 for(let j=0;j<n2;j++){for(let i=0;i<n2;i++)m[j*n2+i]=M.macro((i+.5)*c2-half,(j+.5)*c2-half);if(j%96==0){prog(j/n2*.25);await tick()}}
 const e=m.slice();for(let i=0;i<e.length;i++)e[i]+=fbm(i%n2*.045,(i/n2|0)*.045,3)*3.5;
 for(let k=0;k<6;k++){erode(e,n2,c2,45000,M.seed*31+k);prog(.25+k*.06);await tick()}
 const H=new Float32Array(N*N),samp=(a,n,x,y)=>{x=clamp(x,0,n-1.001);y=clamp(y,0,n-1.001);const X=x|0,Y=y|0,u=x-X,v=y-Y,i=Y*n+X;return(a[i]*(1-u)+a[i+1]*u)*(1-v)+(a[i+n]*(1-u)+a[i+n+1]*u)*v};
 for(let j=0;j<N;j++){for(let i=0;i<N;i++){const x=(i+.5)*CELL-half,z=(j+.5)*CELL-half,ed=smooth(half,half-260,Math.max(Math.abs(x),Math.abs(z)));
   const a=samp(m,n2,i/2-.25,j/2-.25),b=samp(e,n2,i/2-.25,j/2-.25);
   H[j*N+i]=lerp(a,b,ed)+(fbm(x*.045,z*.045,3)*1.15)*ed}if(j%200==0){prog(.62+j/N*.12);await tick()}}
 const L=M.lake;
 if(L&&!L.natural)for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+.5)*CELL-half-L.x,z=(j+.5)*CELL-half-L.z,r=Math.hypot(x,z);if(r>L.r*2.9)continue;
  const a=Math.atan2(z,x),R=L.r*(1+.26*noise(Math.cos(a)*1.3+5,Math.sin(a)*1.3)+.08*noise(Math.cos(a)*5,Math.sin(a)*5));const k=j*N+i,d=r-R;
  const tgt=d<0?L.y-Math.min(11,-d*.16):L.y+.5+d*.10+Math.max(0,d-45)*.25;H[k]=d<0?tgt:lerp(tgt,Math.max(H[k],L.y+2),smooth(20,L.r*1.55,d))}
 // Jalur
 const segs=M.way.length-1;let sN=segs*60;const raw=[];
 for(let i=0;i<=sN;i++){const t=i/sN*segs,p=catmull(M.way,t);const e0=Math.min(1,t,segs-t);p[0]+=noise(t*3.1,M.seed)*9*e0;p[1]+=noise(t*3.1,M.seed+50)*7*e0;raw.push([p[0],p[1],t])}
 const hAt=(x,z)=>samp(H,N,(x+half)/CELL-.5,(z+half)/CELL-.5);
 const resample=(a,st)=>{let acc=0,last=a[0];const o=[{x:last[0],z:last[1],t:0,d:0}];for(let i=1;i<a.length;i++){const p=a[i];let D=Math.hypot(p[0]-last[0],p[1]-last[1]);while(D>=st){const f=st/D;last=[lerp(last[0],p[0],f),lerp(last[1],p[1],f),lerp(last[2],p[2],f)];acc+=st;o.push({x:last[0],z:last[1],t:last[2],d:acc});D=Math.hypot(p[0]-last[0],p[1]-last[1])}}return o};
 // setapak berkelok: zigzag tajam di lereng curam, liukan acak di tempat landai, lurus di pos dan jembatan
 const base=resample(raw,1.5),nb=base.length,Z=new Float32Array(nb),Q=new Float32Array(nb),nx=[],nz=[];
 const keep=M.pos.map(([t,,ty])=>[t,ty=='camp'||ty=='base'?26:ty=='top'?16:13]);if(M.bridge!=null)keep.push([M.bridge,22]);const kd=keep.map(([t,r])=>{let i=0;while(i<nb-1&&base[i].t<t)i++;return[base[i].d,r]});
 for(let i=0;i<nb;i++){const a=base[Math.max(0,i-4)],b=base[Math.min(nb-1,i+4)],p=base[i],l=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/l,tz=(b.z-a.z)/l;nx.push(-tz);nz.push(tx);
  const h0=hAt(p.x,p.z),up=Math.abs(hAt(p.x+tx*14,p.z+tz*14)-hAt(p.x-tx*14,p.z-tz*14))/28,l1=hAt(p.x-tz*11,p.z+tx*11)-h0,l2=hAt(p.x+tz*11,p.z-tx*11)-h0;
  let q=1;for(const[d,r]of kd)q*=smooth(r,r+26,Math.abs(p.d-d));if(L&&!L.natural)q*=smooth(L.r*1.25,L.r*1.7,Math.hypot(p.x-L.x,p.z-L.z));q*=smooth(.85,.4,Math.max(Math.abs(l1),Math.abs(l2))/11);
  const dir=(M.direct||[]).some(([a,b])=>p.t>a&&p.t<b)?0:1;Q[i]=q;Z[i]=smooth(.17,.30,up)*dir*smooth(-.12,.04,noise(p.d*.0085,M.seed+9))}
 {const c=Z.slice();for(let i=0;i<nb;i++){let s=0;for(let k=-7;k<=7;k++)s+=c[clamp(i+k,0,nb-1)];Z[i]=s/15}}
 const bent=[];let ph=0;for(let i=0;i<nb;i++){const p=base[i],z=Z[i];ph+=1.5/(12+4*noise(p.d*.02,M.seed+3));const amp=12.5+6*noise(p.d*.013,M.seed+5);
  const tri=Math.asin(.975*Math.sin(ph*Math.PI))/1.35,wig=noise(p.d*.030,M.seed+21)*15+noise(p.d*.075,M.seed+31)*7;const o=(z*tri*amp+(1-z)*wig)*Q[i];bent.push([p.x+nx[i]*o,p.z+nz[i]*o,p.t])}
 for(let k=0;k<2;k++){const c=bent.map(b=>b.slice());for(let i=1;i<nb-1;i++)for(const q of[0,1])bent[i][q]=(c[i-1][q]+c[i][q]*2+c[i+1][q])/4}
 const pts=resample(bent,1.5),acc=pts.at(-1).d;
 let y=pts.map(p=>hAt(p.x,p.z));
 for(let k=0;k<3;k++){const q=y.slice();for(let i=0;i<y.length;i++){let s=0,c=0;const w=Math.min(5,i,y.length-1-i);for(let j=-w;j<=w;j++){s+=y[i+j];c++}q[i]=s/c}y=q}
 {const B=M.pos.map(([t])=>{let i=0;while(i<pts.length-1&&pts[i].t<t)i++;return pts[i].d});pts.forEach((p,i)=>{let e=1;for(const d of B)e*=smooth(10,40,Math.abs(p.d-d));/* undakan: tanjakan pendek yang curam diselingi bagian landai */p.y=y[i]+noise(p.d*.16,7)*.35+(Math.sin(p.d*.115+M.seed)*2.1+noise(p.d*.05,M.seed+61)*2.2)*e;if(L&&Math.hypot(p.x-L.x,p.z-L.z)<L.r*2)p.y=Math.max(p.y,L.y+.8)})}
 // pelataran pos ikut membentuk profil jalur, lalu kemiringan dibatasi supaya selalu bisa didaki
 const padR=t=>t=='camp'?20:t=='base'?18:t=='top'?(M.id=='rinjani'?9:12):8;for(const[t,,type]of M.pos){let i=0;while(i<pts.length-1&&pts[i].t<t)i++;const c=pts[i],R=padR(type),cy=c.y;for(let k=Math.max(0,i-40);k<Math.min(pts.length,i+41);k++){const p=pts[k];p.y=lerp(p.y,cy+(p.y-cy)*.12,smooth(R*1.9,R*.75,Math.hypot(p.x-c.x,p.z-c.z)))}}
 for(let k=0,cap=1.36;k<3000;k++){let ch=0;for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],e=Math.abs(b.y-a.y)-cap;if(e>.004){const s=Math.sign(b.y-a.y)*e*.5;a.y+=s;b.y-=s;ch=1}}if(!ch)break}
 W.trail=pts;W.length=acc;
 // jarak ke jalur (kisi dunia) dan peta jalur halus 0,75 m untuk shader
 const TD=new Float32Array(N*N).fill(99),SY=new Float32Array(N*N),SW=new Float32Array(N*N),TR=new Uint8Array(TN*TN*2);
 const splat=(n,rad,f)=>{const c=SIZE/n,R=Math.ceil(rad/c);for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz||1,gi=(a.x+half)/c|0,gj=(a.z+half)/c|0;for(let j=Math.max(0,gj-R);j<=Math.min(n-1,gj+R);j++)for(let k=Math.max(0,gi-R);k<=Math.min(n-1,gi+R);k++){const x=(k+.5)*c-half-a.x,z=(j+.5)*c-half-a.z,u=clamp((x*dx+z*dz)/l2),d=Math.hypot(x-dx*u,z-dz*u);if(d<rad)f(j*n+k,d,lerp(a.y,b.y,u))}}};
 splat(N,13,(q,d,h)=>{if(d<TD[q])TD[q]=d;const w=1/(d*d+.25)**2;SY[q]+=h*w;SW[q]+=w});splat(TN,6,(q,d)=>{const v=(1-d/6)*255;if(v>TR[q*2])TR[q*2]=v});for(const[t,,ty]of M.pos){let i=0;while(i<pts.length-1&&pts[i].t<t)i++;const p=pts[i],r0=ty=='top'?1.6:ty=='pos'?1.2:1.7,c=SIZE/TN,R=12;for(let j=-R;j<=R;j++)for(let k=-R;k<=R;k++){const gi=((p.x+half)/c|0)+k,gj=((p.z+half)/c|0)+j,x=(gi+.5)*c-half-p.x,z=(gj+.5)*c-half-p.z,d=Math.max(0,Math.hypot(x,z)+noise(x*.45+t,z*.45)*1.9-r0);if(d<6)TR[(gj*TN+gi)*2]=Math.max(TR[(gj*TN+gi)*2],(1-d/6)*255)}}
 for(let i=0;i<TD.length;i++)if(TD[i]<11){const d=TD[i],w=smooth(10.5,1.7,d);H[i]=lerp(H[i],SY[i]/SW[i]-.14*smooth(2.2,.3,d),w)}
 // pelataran datar di pos
 W.pos=M.pos.map(([t,name,type],idx)=>{let i=0;while(i<pts.length-1&&pts[i].t<t)i++;return{i,t,name,type,idx,...pts[i],d:pts[i].d}});
 for(const p of W.pos){const R=padR(p.type),gi=(p.x+half)/CELL-.5,gj=(p.z+half)/CELL-.5,r=R/CELL*2|0;
  for(let j=gj-r|0;j<=gj+r;j++)for(let k=gi-r|0;k<=gi+r;k++){if(j<0||k<0||j>=N||k>=N)continue;const q=j*N+k,d=Math.hypot(k-gi,j-gj)*CELL;H[q]=lerp(H[q],p.y+(H[q]-p.y)*.12,smooth(R*1.9,R*.75,d)*smooth(1.5,6,TD[q]))}}
 // puncak benar-benar titik tertinggi
 {const p=W.pos.at(-1);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const q=j*N+i,d=Math.hypot((i+.5)*CELL-half-p.x,(j+.5)*CELL-half-p.z);if(d<8)continue;const cap=p.y-.4-Math.min(d-8,160)*.045,e=H[q]-cap;if(e>-3)H[q]=cap-3+3*(1-Math.exp(-(e+3)/3))+Math.min(1,(e+3)/20)*.6}}
 // parit di bawah jembatan kayu
 if(M.bridge!=null){let i=0;while(pts[i].t<M.bridge)i++;const a=pts[i-4],b=pts[i+4],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),ux=dx/l,uz=dz/l,cx=(a.x+b.x)/2,cz=(a.z+b.z)/2,R=70/CELL|0,gi=(cx+half)/CELL|0,gj=(cz+half)/CELL|0,yy=pts[i].y;
  for(let j=gj-R;j<=gj+R;j++)for(let k=gi-R;k<=gi+R;k++){const x=(k+.5)*CELL-half-cx,z=(j+.5)*CELL-half-cz,v=-x*uz+z*ux,u=x*ux+z*uz+noise(v*.05,3)*5*smooth(3,18,Math.abs(v));const q=j*N+k,f=smooth(34,16,Math.abs(v));if(Math.abs(u)<16&&f>0){const g=smooth(6.2,1.6,Math.abs(u));/* tumpuan jembatan rata sampai 8,4 m dari tengah parit, lalu segera kembali ke kemiringan asli jalur */const flat=lerp(H[q],yy,Math.max(smooth(13,5,Math.abs(u)),smooth(14.5,8.4,Math.abs(u)))*smooth(8,2.6,Math.abs(v)));H[q]=lerp(flat,Math.min(flat,yy)-3.6,g*f);if(g>.1)TD[q]=Math.max(TD[q],lerp(TD[q],12,g))}}
  W.bridge={x:cx,z:cz,ux,uz,y:yy+.02,L:5.6,w:.52,d:pts[i].d}}
 prog(.8);await tick();
 // Normal + oklusi (dari beda ketinggian terhadap rata-rata sekitar)
 const nrm=new Uint8Array(N*N*4),mask=new Uint8Array(N*N*4),blur=new Float32Array(n2*n2);
 {const t=new Float32Array(n2*n2),r=7;for(let j=0;j<n2;j++)for(let i=0;i<n2;i++)t[j*n2+i]=H[j*2*N+i*2];
  const t2=new Float32Array(n2*n2);for(let j=0;j<n2;j++){let s=0;for(let k=-r;k<=r;k++)s+=t[j*n2+clamp(k,0,n2-1)];for(let i=0;i<n2;i++){t2[j*n2+i]=s/(2*r+1);s+=t[j*n2+clamp(i+r+1,0,n2-1)]-t[j*n2+clamp(i-r,0,n2-1)]}}
  for(let i=0;i<n2;i++){let s=0;for(let k=-r;k<=r;k++)s+=t2[clamp(k,0,n2-1)*n2+i];for(let j=0;j<n2;j++){blur[j*n2+i]=s/(2*r+1);s+=t2[clamp(j+r+1,0,n2-1)*n2+i]-t2[clamp(j-r,0,n2-1)*n2+i]}}}
 for(let j=0;j<N;j++){for(let i=0;i<N;i++){const q=j*N+i,x=(i+.5)*CELL-half,z=(j+.5)*CELL-half;
   const gx=(H[j*N+Math.min(N-1,i+1)]-H[j*N+Math.max(0,i-1)])/(2*CELL),gz=(H[Math.min(N-1,j+1)*N+i]-H[Math.max(0,j-1)*N+i])/(2*CELL),l=1/Math.hypot(gx,1,gz);
   const ao=clamp(1-(blur[(j>>1)*n2+(i>>1)]-H[q])*.045,.35,1);
   nrm[q*4]=(-gx*l*.5+.5)*255;nrm[q*4+1]=l*255;nrm[q*4+2]=(-gz*l*.5+.5)*255;nrm[q*4+3]=ao*255;
   const sl=1-l,td=TD[q];let f=clamp(M.forest(x,z,H[q]))*smooth(.42,.22,sl)*smooth(1.7,4.4,td),s=clamp(M.sand(x,z,H[q]));
   if(L&&Math.hypot(x-L.x,z-L.z)<L.r*1.7)f*=smooth(L.y+1.2,L.y+4,H[q]);for(const p of W.pos)f*=smooth(p.type=='pos'?6:15,p.type=='pos'?14:30,Math.hypot(p.x-x,p.z-z));f*=1-s;
   mask[q*4]=smooth(4.2,0,td)*255;mask[q*4+1]=f*255;mask[q*4+2]=s*255;mask[q*4+3]=clamp(.5+.5*fbm(x*.011,z*.011,4)*1.5)*255}
  if(j%200==0){prog(.8+j/N*.14);await tick()}}
 const FH=new Float32Array(FN*FN),fc=FSIZE/FN;for(let j=0;j<FN;j++){for(let i=0;i<FN;i++)FH[j*FN+i]=M.macro((i+.5)*fc-FSIZE/2,(j+.5)*fc-FSIZE/2);if(j%128==0){prog(.94+j/FN*.06);await tick()}}
 Object.assign(W,{H,nrm,mask,FH,TD,TR});
 // B-spline bikubik, identik dengan versi di shader
 W.h=(x,z)=>{const fx=(x+half)/CELL-.5,fz=(z+half)/CELL-.5,X=Math.floor(fx),Z=Math.floor(fz),u=fx-X,v=fz-Z;if(X<1||Z<1||X>=N-2||Z>=N-2)return M.macro(x,z);
  const w=t=>[(1-t)**3/6,(3*t**3-6*t*t+4)/6,(-3*t**3+3*t*t+3*t+1)/6,t**3/6],a=w(u),b=w(v);let s=0;for(let j=0;j<4;j++){const o=(Z+j-1)*N+X-1;s+=b[j]*(H[o]*a[0]+H[o+1]*a[1]+H[o+2]*a[2]+H[o+3]*a[3])}return s};
 W.normal=(x,z,o=[0,1,0],e=.8)=>{const a=(W.h(x-e,z)-W.h(x+e,z))/(2*e),b=(W.h(x,z-e)-W.h(x,z+e))/(2*e),l=1/Math.hypot(a,1,b);o[0]=a*l;o[1]=l;o[2]=b*l;return o};
 // ratakan persegi F (cx,cz,c,s,hw,hd) pada ketinggian y dengan tepi landai; keep = denah yang sudah rata
 W.flat=(F,y,keep=[])=>{const R=Math.hypot(F.hw,F.hd)+11,i0=Math.max(2,(F.cx-R+half)/CELL|0),i1=Math.min(N-3,(F.cx+R+half)/CELL|0),j0=Math.max(2,(F.cz-R+half)/CELL|0),j1=Math.min(N-3,(F.cz+R+half)/CELL|0),D=(f,x,z)=>{const dx=x-f.cx,dz=z-f.cz;return Math.hypot(Math.max(0,Math.abs(dx*f.c-dz*f.s)-f.hw),Math.max(0,Math.abs(dx*f.s+dz*f.c)-f.hd))};
  for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const q=j*N+i,x=(i+.5)*CELL-half,z=(j+.5)*CELL-half,d=D(F,x,z),dh=Math.abs(H[q]-y);let w=1-smooth(2.9,Math.min(10.5,5.6+dh*2),d);/* jalur di samping bangunan mempertahankan kemiringannya sendiri */w*=lerp(1,smooth(.8,4.2,TD[q]),smooth(1.4,2.8,d));for(const k of keep)w*=smooth(2.9,5.5,D(k,x,z));H[q]+=(y-H[q])*w}
  for(let j=j0-1;j<=j1+1;j++)for(let i=i0-1;i<=i1+1;i++){const q=j*N+i,gx=(H[q+1]-H[q-1])/(2*CELL),gz=(H[q+N]-H[q-N])/(2*CELL),l=1/Math.hypot(gx,1,gz);nrm[q*4]=(-gx*l*.5+.5)*255;nrm[q*4+1]=l*255;nrm[q*4+2]=(-gz*l*.5+.5)*255}};
 // badan jalan: tanah mengikuti profil titik L ({x,z,y}) selebar hw, lalu melandai ke lereng; keep = denah yang tidak boleh berubah
 W.ukir=(L,hw,keep=[])=>{const RR=13,D=(f,x,z)=>{const dx=x-f.cx,dz=z-f.cz;return Math.hypot(Math.max(0,Math.abs(dx*f.c-dz*f.s)-f.hw),Math.max(0,Math.abs(dx*f.s+dz*f.c)-f.hd))},M_=new Map;for(let k=0;k<L.length-1;k++){const a=L[k],b=L[k+1],dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz||1,gi=(a.x+half)/CELL|0,gj=(a.z+half)/CELL|0,R=RR/CELL+1|0;for(let j=gj-R;j<=gj+R;j++)for(let i=gi-R;i<=gi+R;i++){if(i<2||j<2||i>N-3||j>N-3)continue;const x=(i+.5)*CELL-half-a.x,z=(j+.5)*CELL-half-a.z,u=clamp((x*dx+z*dz)/l2),d=Math.hypot(x-dx*u,z-dz*u),q=j*N+i,o=M_.get(q);if(!o||d<o[0])M_.set(q,[d,lerp(a.y,b.y,u)])}}
  for(const[q,[d,y]]of M_){const x=(q%N+.5)*CELL-half,z=((q/N|0)+.5)*CELL-half,dh=Math.abs(H[q]-y);let w=1-smooth(hw+1.3,Math.min(RR-.5,hw+3.4+dh*2),d);for(const k of keep)w*=smooth(1.2,4,D(k,x,z));H[q]+=(y-H[q])*w}
  for(const q of M_.keys()){const gx=(H[q+1]-H[q-1])/(2*CELL),gz=(H[q+N]-H[q-N])/(2*CELL),l=1/Math.hypot(gx,1,gz);nrm[q*4]=(-gx*l*.5+.5)*255;nrm[q*4+1]=l*255;nrm[q*4+2]=(-gz*l*.5+.5)*255}};
 W.bentuk=M_=>{for(const[q,y]of M_)H[q]=y;const K=new Set;for(const q of M_.keys())for(const d of[0,1,-1,N,-N])K.add(q+d);for(const q of K){const gx=(H[q+1]-H[q-1])/(2*CELL),gz=(H[q+N]-H[q-N])/(2*CELL),l=1/Math.hypot(gx,1,gz);nrm[q*4]=(-gx*l*.5+.5)*255;nrm[q*4+1]=l*255;nrm[q*4+2]=(-gz*l*.5+.5)*255}};
 W.m=(x,z,c)=>{const i=clamp((x+half)/CELL|0,0,N-1),j=clamp((z+half)/CELL|0,0,N-1);return mask[(j*N+i)*4+c]/255};
 W.near=(x,z,hint)=>{let b=0,bd=1e9;const a=hint==null?0:Math.max(0,hint-60),e=hint==null?pts.length:Math.min(pts.length,hint+60);for(let i=a;i<e;i++){const d=(pts[i].x-x)**2+(pts[i].z-z)**2;if(d<bd){bd=d;b=i}}return{i:b,dist:Math.sqrt(bd)}};
 const y0=W.pos[0].y,y1=W.h(W.pos.at(-1).x,W.pos.at(-1).z);W.y0=y0;W.y1=y1;W.mdpl=y=>M.start+(y-y0)/(y1-y0)*(M.summit-M.start);
 W.cloudY=lerp(y0,y1,1)+M.cloud*(y1-y0)-20;prog(1);return W}
