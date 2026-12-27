// Peta 3D gunung: maket memanjang mengikuti jalur, diiris tegak sehingga lapisan tanahnya terlihat, dengan garis kontur.
// Digambar kolom demi kolom di kanvas 2D dari data ketinggian dunia, dan hanya digambar ulang saat sudut pandang berubah.
import {clamp,lerp,smooth,noise} from './util.js';
const NA=460,O='#ff6a33',KR='#f6f0df',TX='#14241f';
export class Map3D{
 constructor(W,air=[]){this.W=W;this.air=air;const tr=W.trail,L=W.M.lake,p0=W.pos[0],p1=W.pos.at(-1),l=Math.hypot(p1.x-p0.x,p1.z-p0.z)||1,ax=this.ax=(p1.x-p0.x)/l,az=this.az=(p1.z-p0.z)/l;
  // a = sepanjang jalur (basecamp -> puncak), b = melintang
  let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;for(const p of tr){const a=p.x*ax+p.z*az,b=-p.x*az+p.z*ax;a0=Math.min(a0,a);a1=Math.max(a1,a);b0=Math.min(b0,b);b1=Math.max(b1,b)}
  const len=a1-a0,A=this.A=len/2+len*.075+30,B=this.B=clamp((b1-b0)/2+len*.06+35,len*.17,len*.34),ca=(a0+a1)/2,cb=(b0+b1)/2;this.cx=ca*ax-cb*az;this.cz=ca*az+cb*ax;
  const NB=this.NB=Math.max(60,Math.round(NA*B/A)),st=this.st=2*A/NA,n=NA*NB,H=this.H=new Float32Array(n),C=this.C=new Float32Array(n*3),G=this.G=new Float32Array(n);let h0=1e9,h1=-1e9;const wx=(i,j)=>{const a=-A+(i+.5)*st,b=-B+(j+.5)*st;return[this.cx+a*ax-b*az,this.cz+a*az+b*ax]},lk=(x,z,h)=>L&&h<=L.y+.01&&Math.hypot(x-L.x,z-L.z)<L.r*1.9;
  for(let j=0;j<NB;j++)for(let i=0;i<NA;i++){const[x,z]=wx(i,j);let h=W.h(x,z);if(lk(x,z,h))h=L.y;H[j*NA+i]=h;h0=Math.min(h0,h);h1=Math.max(h1,h)}
  this.h0=h0;this.h1=h1;this.ex=clamp(A*2*.30/(h1-h0),.9,2.3);const rs=h1-h0,ks=[5,10,20,25,50];this.ci=ks.find(k=>rs/k<44)||50;const mix=(a,b,t)=>a.map((v,m)=>lerp(v,b[m],t));
  for(let j=0;j<NB;j++)for(let i=0;i<NA;i++){const q=j*NA+i,[x,z]=wx(i,j),h=H[q],g=(I,J)=>H[clamp(J,0,NB-1)*NA+clamp(I,0,NA-1)],ga=(g(i+1,j)-g(i-1,j))/(2*st),gb=(g(i,j+1)-g(i,j-1))/(2*st),ea=ga*this.ex,eb=gb*this.ex,nl=1/Math.hypot(ea,1,eb),cv=(g(i-3,j)+g(i+3,j)+g(i,j-3)+g(i,j+3)-4*h)/(3*st);G[q]=Math.hypot(ga,gb);
   const t=clamp((h-h0)/rs),inn=Math.max(Math.abs(x),Math.abs(z))<1500,f=inn?W.m(x,z,1):0,s=inn?W.m(x,z,2):0;let k=t<.5?mix([.41,.52,.35],[.62,.67,.46],t*2):mix([.58,.65,.42],[.90,.85,.67],t*2-1);k=mix(k,[.33,.46,.30],f*.42);k=mix(k,[.70,.65,.56],s*.7);k=mix(k,[.60,.55,.44],smooth(.80,.55,nl)*.35*(1-f));const la=lk(x,z,h);if(la)k=[.36,.62,.70];
   const li=la?1:(.50+.72*Math.max(0,(ea*.50+.66+eb*this.sb()*.56)*nl))*clamp(1-cv*.30,.66,1.20);for(let m=0;m<3;m++)C[q*3+m]=255*k[m]*li}
  this.yaw0=this.yaw=Math.atan2(ax,az)+Math.PI/2-.34;this.pitch=.46;this.zoom=1;this.layer=document.createElement('canvas');this.key=''}
 sb(){return -1}
 loc(x,z){const dx=x-this.cx,dz=z-this.cz;return[dx*this.ax+dz*this.az,-dx*this.az+dz*this.ax]}
 hAt(x,z){const[a,b]=this.loc(x,z);return this.hL(a,b)}
 hL(a,b){const N=NA,u=clamp((a+this.A)/this.st-.5,0,N-1.001),v=clamp((b+this.B)/this.st-.5,0,this.NB-1.001),i=u|0,j=v|0,s=u-i,t=v-j,q=j*N+i,H=this.H;return(H[q]*(1-s)+H[q+1]*s)*(1-t)+(H[q+N]*(1-s)+H[q+N+1]*s)*t}
 // pas-kan maket ke bingkai: pad = [atas, kanan, bawah, kiri]
 view(w,h,pad,fx,fz){const V={w,h,s:1,sp:Math.sin(this.pitch),cp:Math.cos(this.pitch),sy:Math.sin(this.yaw),cy:Math.cos(this.yaw),ox:0,oy:0};let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;const bs=this.base=this.h0-this.A*.055/this.ex;for(let j=0;j<=12;j++)for(let i=0;i<=40;i++){const a=(i/20-1)*this.A,b=(j/6-1)*this.B,x=this.cx+a*this.ax-b*this.az,z=this.cz+a*this.az+b*this.ax,p=this.proj(V,x,this.hL(a,b),z);x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,this.proj(V,x,bs,z)[1])}
  const s=Math.min((w-pad[1]-pad[3])/(x1-x0),(h-pad[0]-pad[2])/(y1-y0))*this.zoom;V.s=s;V.ox=(w+pad[3]-pad[1])/2-(x0+x1)/2*s;V.oy=(h+pad[0]-pad[2])/2-(y0+y1)/2*s;const f=smooth(1,1.9,this.zoom);if(f>0&&fx!=null){const p=this.proj(V,fx,this.hAt(fx,fz),fz);V.ox+=(w/2-p[0])*f;V.oy+=(h*.52-p[1])*f}return V}
 proj(V,x,y,z){const dx=x-this.cx,dz=z-this.cz,u=-dx*V.cy+dz*V.sy,v=dx*V.sy+dz*V.cy;return[V.ox+u*V.s,V.oy-(v*V.sp+(y-this.h0)*this.ex*V.cp)*V.s,v]}
 relief(V){const{w,h,s,sp,cp,sy,cy,ox,oy}=V,cv=this.layer;cv.width=w;cv.height=h;const g=cv.getContext('2d'),im=g.createImageData(w,h),D=im.data,{A,B,H,C,G,st,NB,ci}=this,N=NA,k=this.ex*cp*s,dv=Math.max(.7/(sp*s),st*.3);
  // kanan layar dan arah pandang dalam sumbu maket
  const ua=-cy*this.ax+sy*this.az,ub=cy*this.az+sy*this.ax,va=sy*this.ax+cy*this.az,vb=-sy*this.az+cy*this.ax,yb=this.base-this.h0,thin=Math.max(.55,s*st*.32);
  for(let X=0;X<w;X++){const u=(X+.5-ox)/s,oa=u*ua,ob=u*ub;let v0=-1e9,v1=1e9,sd=0;if(Math.abs(va)>1e-6){const p=(-A-oa)/va,q=(A-oa)/va;v0=Math.min(p,q);v1=Math.max(p,q)}else if(Math.abs(oa)>A)continue;if(Math.abs(vb)>1e-6){const p=(-B-ob)/vb,q=(B-ob)/vb;if(Math.min(p,q)>v0){v0=Math.min(p,q);sd=1}v1=Math.min(v1,Math.max(p,q))}else if(Math.abs(ob)>B)continue;if(v0>=v1)continue;let top=h,first=true;
   for(let v=v0;v<=v1;v+=dv){let a=(oa+v*va+A)/st-.5,b=(ob+v*vb+B)/st-.5;a=a<0?0:a>N-1.001?N-1.001:a;b=b<0?0:b>NB-1.001?NB-1.001:b;const i=a|0,j=b|0,q=j*N+i;const fa=a-i,fb=b-j,w0=(1-fa)*(1-fb),w1=fa*(1-fb),w2=(1-fa)*fb,w3=fa*fb,e=H[q]*w0+H[q+1]*w1+H[q+N]*w2+H[q+N+1]*w3,yf=oy-v*sp*s-(e-this.h0)*k;
    if(first){first=false;/* irisan tanah berlapis */const y0=Math.max(0,Math.ceil(yf)),y1=Math.min(h,Math.ceil(oy-v*sp*s-yb*k)),pos=sd?a:b*1.7+99,wv=noise(pos*.014,3)*9+noise(pos*.06,8)*2.2+noise(pos*.3,5)*.5,sh=sd?1:.74,tk=Math.max(26,(y1-yf));for(let y=y0;y<y1;y++){const d=(y-yf)/k*1.0,z=(y-yf)/s/A*150+wv,bd=.5+.5*Math.sin(z*.34),gr=noise(X/s/A*340,y/s/A*340)*.16+noise(X*.9,y*.9)*.07,m=(.78+.24*smooth(.25,.75,bd)+gr)*sh*(1-.22*(y-yf)/tk)*(d<0?1:1),p=(y*w+X)*4,tp=smooth(0,Math.max(2,s*A*.010),y-yf);D[p]=lerp(66,96,tp)*m;D[p+1]=lerp(58,66,tp)*m;D[p+2]=lerp(34,44,tp)*m;D[p+3]=255}top=Math.min(h,y0)}
    if(yf>=top)continue;const c=q*3,N3=N*3;let r=C[c]*w0+C[c+3]*w1+C[c+N3]*w2+C[c+N3+3]*w3,gn=C[c+1]*w0+C[c+4]*w1+C[c+N3+1]*w2+C[c+N3+4]*w3,bl=C[c+2]*w0+C[c+5]*w1+C[c+N3+2]*w2+C[c+N3+5]*w3;
    /* garis kontur: tebal tiap kelipatan lima */const lv=e/ci,nr=Math.round(lv),gd=G[q]*w0+G[q+1]*w1+G[q+N]*w2+G[q+N+1]*w3;if(gd>.045){const px=Math.abs(lv-nr)*ci/gd*s,mj=nr%5==0,wd=(mj?1.15:.75)*Math.max(1,w/1100);if(px<wd+.7){const o=1-(mj?.46:.24)*clamp(wd+.7-px)*smooth(.045,.12,gd);r*=o;gn*=o;bl*=o}}
    r=r>255?255:r;gn=gn>255?255:gn;bl=bl>255?255:bl;let y=top-1;const yi=Math.max(0,Math.ceil(yf));for(;y>=yi;y--){const p=(y*w+X)*4;D[p]=r;D[p+1]=gn;D[p+2]=bl;D[p+3]=255}
    if(yi>0&&yi<=top){const p=((yi-1)*w+X)*4;if(D[p+3]<255||1){D[p]=r;D[p+1]=gn;D[p+2]=bl;D[p+3]=255*(yi-yf)}}top=Math.min(top,yi);if(top<=0)break}}
  g.putImageData(im,0,0);
  const tr=this.W.trail,P=this.P=[];for(let i=0;i<tr.length;i+=3){const p=tr[i],[x,y]=this.proj(V,p.x,this.hAt(p.x,p.z)+1.5,p.z);P.push([x,y,this.hid(V,p.x,p.z),i])}
  for(let i=1;i<P.length-1;i++)if(P[i-1][2]==P[i+1][2])P[i][2]=P[i-1][2]}
 hid(V,x,z){const h=this.hAt(x,z)+(this.h1-this.h0)*.012,sl=V.sp/V.cp/this.ex;for(let d=this.st*2;d<this.A*2;d+=this.st*1.3){const X=x-V.sy*d,Z=z-V.cy*d,[a,b]=this.loc(X,Z);if(Math.abs(a)>this.A||Math.abs(b)>this.B)return false;if(this.hL(a,b)>h+d*sl)return true}return false}
 // o: {x,z,yaw,hint,top,reached,dots,big,k,t}
 draw(c,o){const w=c.width,h=c.height;if(!w||!h)return;const q=this.q||1,foc=this.zoom>1,z=o.big?(o.k||1):w/330,pad=o.big?(o.pad||[90,40,30,40]).map(v=>v*z):[34*z,8*z,8*z,8*z],V=this.view(w,h,pad,foc?o.x:null,o.z),key=[w,h,q,this.yaw.toFixed(3),this.pitch.toFixed(3),this.zoom.toFixed(3),foc?Math.round(o.x/3)+','+Math.round(o.z/3):''].join();
  if(key!=this.key){this.key=key;this.V=V;if(q!=1){this.relief({...V,w:Math.round(w*q),h:Math.round(h*q),s:V.s*q,ox:V.ox*q,oy:V.oy*q});for(const p of this.P){p[0]/=q;p[1]/=q}}else this.relief(V)}
  const U=this.V,g=c.getContext('2d'),P=this.P;g.clearRect(0,0,w,h);g.imageSmoothingEnabled=true;g.drawImage(this.layer,0,0,w,h);g.lineCap=g.lineJoin='round';
  const seg=(a,b,hd,col,lw,dash)=>{g.beginPath();let on=false;for(let i=0;i<P.length;i++){const p=P[i];if(p[3]<a||p[3]>b+3||p[2]!=hd){on=false;continue}if(on)g.lineTo(p[0],p[1]);else{if(i&&P[i-1][3]>=a){g.moveTo(P[i-1][0],P[i-1][1]);g.lineTo(p[0],p[1])}else g.moveTo(p[0],p[1]);on=true}}g.strokeStyle=col;g.lineWidth=lw;g.setLineDash(dash||[]);g.stroke();g.setLineDash([])};
  const E=this.W.trail.length,t=o.big?1:.8,from=o.top?o.hint:0,to=o.top?E:o.hint;seg(0,E,true,'rgba(20,36,31,.7)',1.8*z*t,[1,5.5*z*t]);seg(0,E,false,'rgba(20,36,31,.62)',6.6*z*t);seg(0,E,false,KR,4*z*t);seg(from,to,true,O,2.2*z*t,[1,5.5*z*t]);seg(from,to,false,O,4.6*z*t);
  const at=(x,y)=>this.proj(U,x,this.hAt(x,y)+1.5,y),dia=(x,y,r,f,s,lw)=>{g.beginPath();g.moveTo(x,y-r);g.lineTo(x+r,y);g.lineTo(x,y+r);g.lineTo(x-r,y);g.closePath();g.fillStyle=f;g.strokeStyle=s;g.lineWidth=lw;g.stroke();g.fill()};
  const T=[];for(const p of this.air){const[x,y]=at(p.x,p.z);T.push({x,y,n:'MATA AIR',bg:'#bfe3ee',f:'#4fb4d3',p:0})}
  for(const p of this.W.pos){const[x,y]=at(p.x,p.z),tp=p.type=='top';T.push({x,y,n:tp?'PUNCAK '+this.W.M.summit.toLocaleString('id-ID'):p.type=='base'?'BASECAMP':(p.name.match(/^Pos \d+/)?.[0]||p.name).toUpperCase(),bg:tp?O:KR,f:o.reached.includes(p.idx)?O:'#fff',p:tp?3:1,tp})}
  if(o.tenda){const[x,y]=at(o.tenda.x,o.tenda.z);T.push({x,y,n:'TENDA',bg:'#fff',f:'#1d5c66',p:2})}
  const me=at(o.x,o.z);T.push({x:me[0],y:me[1],n:'KAMU',bg:'#c8401a',fg:'#fff',f:O,p:4,me:1});
  // nama di atas tiang; yang bertumpuk dinaikkan
  const fs=(o.big?14:11)*z,hh=fs*1.72;g.font=`700 ${fs}px Archivo,sans-serif`;try{g.fontStretch='condensed'}catch{}g.textBaseline='middle';g.textAlign='left';const used=[[me[0]-11*z,me[1]-fs*.86,22*z]],L=T.filter(q=>o.big||q.me);
  for(const q of L.sort((a,b)=>b.p-a.p)){const tw=g.measureText(q.n).width+fs*1.15;let bx=clamp(q.x-tw/2,4,w-tw-4),by=q.y-fs*(q.tp?3.1:q.me?2.5:2.8)-hh/2,k=0;while(k++<14&&used.some(u=>bx<u[0]+u[2]+3*z&&bx+tw+3*z>u[0]&&by<u[1]+hh+2*z&&by+hh+2*z>u[1]))by-=hh*.36;by=Math.max(3,by);used.push([bx,by,tw]);q.b=[bx,by,tw]}
  for(const q of L.slice().reverse()){g.beginPath();g.moveTo(q.x,q.b[1]+hh);g.lineTo(q.x,q.y);g.strokeStyle='rgba(20,36,31,.55)';g.lineWidth=3*z;g.stroke();g.strokeStyle='#fff';g.lineWidth=1.3*z;g.stroke()}
  for(const d of o.dots||[]){const[x,y]=at(d.h.pos.x,d.h.pos.z);g.beginPath();g.arc(x,y,(o.radar?5.4:4.4)*z*t,0,7);g.fillStyle=o.radar?'#38f2d8':'#fff';g.strokeStyle=o.radar?'#092329':'#1d5c66';g.lineWidth=2.6*z*t;g.stroke();g.fill();if(o.radar&&d.name){const rfs=(o.big?11.5:9.5)*z,padX=rfs*.45,rh=rfs*1.45;g.font=`700 ${rfs}px Archivo,sans-serif`;const tw=g.measureText(d.name).width+padX*2,bx=clamp(x-tw/2,3,w-tw-3),by=Math.max(3,y-rh-7*z);g.beginPath();g.roundRect(bx,by,tw,rh,3*z);g.fillStyle='rgba(8,24,28,.88)';g.fill();g.fillStyle='#8afbe8';g.fillText(d.name,bx+padX,by+rh/2+rfs*.05)}}
  for(const q of T)if(!q.me)dia(q.x,q.y,(o.big?6.5:4.4)*z,q.f,TX,2.2*z*t);
  {const[x,y]=me,pu=(o.t*.7)%1,r=(7+15*pu)*z*t;g.beginPath();g.ellipse(x,y,r,r*Math.max(.4,U.sp),0,0,7);g.strokeStyle=O;g.globalAlpha=1-pu;g.lineWidth=2.4*z;g.stroke();g.globalAlpha=1;
   const f=24*z*t/U.s,gy=this.hAt(o.x,o.z)+1.5,F=k=>this.proj(U,o.x+Math.sin(o.yaw+k)*f,gy,o.z+Math.cos(o.yaw+k)*f),a=F(-.42),b=F(.42);g.beginPath();g.moveTo(x,y);g.lineTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.closePath();g.fillStyle='rgba(255,106,51,.5)';g.fill();dia(x,y,8*z*t,O,'#fff',2.6*z*t)}
  for(const q of L.slice().reverse()){const[bx,by,tw]=q.b;g.shadowColor='rgba(0,0,0,.35)';g.shadowBlur=5*z;g.shadowOffsetY=2*z;g.beginPath();g.roundRect(bx,by,tw,hh,3*z);g.fillStyle=q.bg;g.fill();g.shadowColor='transparent';g.fillStyle=q.fg||TX;g.fillText(q.n,bx+fs*.575,by+hh/2+fs*.06)}}
}
