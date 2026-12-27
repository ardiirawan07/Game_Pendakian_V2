// Model baju dan jas hujan kelelawar: bentuk per model diubah di vertex shader, motif digambar per piksel
import * as T from 'three';
export const BAJU=['Jaket gunung','Bulu angsa','Flanel','Fleece','Kaus'];
export const ponco_=[0xd9a514,0xd9a514,0x1f4a8a,0xc23a1c,0x1f4a8a,0xd9a514,0x2c6a4c,0xc23a1c,0x2c6a4c,0xc23a1c];// warna jas hujan, dipilih agar kontras dengan jaketnya
// ---------- vertex ----------
export const BAJU_V=/*glsl*/`
vec3 lgn_(vec3 p,out float R,out float t){float s=p.x<0.?-1.:1.;vec3 a=vec3(.168*s,1.42,-.015),b=vec3(.262*s,1.165,-.03),c=vec3(.300*s,.925,.03),u=b-a,v=c-b;float q=clamp(dot(p-a,u)/dot(u,u),0.,1.),w=clamp(dot(p-b,v)/dot(v,v),0.,1.);vec3 A=a+u*q,B=b+v*w;
 if(distance(p,A)<distance(p,B)){R=mix(.047,.038,q)+.003*sin(q*3.14);t=q*.5;return A;}R=mix(.038,.026,w)+.006*sin(min(w*1.7,1.)*3.14);t=.5+w*.5;return B;}
float gelembung_(float v){return sqrt(abs(sin(v*3.14159)));}
/* g = model baju, mt = sedang memakai jas hujan (lengan dirampingkan supaya tidak menembus), jk = 0..1 jaket tebal */
void baju_(float g,float mt,float jk,inout vec3 p,inout vec3 n){float a=abs(p.x),ln=smoothstep(-.004,.014,a-.176-(1.40-p.y)*.09)*step(p.y,1.45),R,t;vec3 A=lgn_(p,R,t);
 float jM=jk>.001?mix(smoothstep(.24,.78,jk),smoothstep(.04,.48,jk),ln):0.;
 if(g>.5&&g<1.5){float bd=smoothstep(.87,.92,p.y)*smoothstep(1.47,1.42,p.y);p+=n*mix(bd*(.002+.010*gelembung_(p.y/.062)),(.003+.014*gelembung_(t*8.5))*smoothstep(1.,.93,t),ln)*(1.-.85*mt)*(1.-jM);}
 else if(g>1.5&&g<2.5)p-=n*.003*(1.-jM);else if(g>3.5){float k=smoothstep(.285,.30,t)*ln*(1.-jM);p+=n*.007*(1.-k)*ln*smoothstep(.12,.28,t)*(1.-jM);vec3 d=normalize(p-A);p=mix(p,A+d*R,k);n=normalize(mix(n,d,k));}
 if(jM>.001){float bd=smoothstep(.86,.91,p.y)*smoothstep(1.48,1.42,p.y);float col=smoothstep(1.42,1.48,p.y)*smoothstep(1.56,1.50,p.y)*(1.-ln);
  float puff=mix(bd*(.011+.018*gelembung_(p.y/.072))+col*.019,(.010+.017*gelembung_(t*7.5))*smoothstep(1.,.91,t),ln);
  p+=n*puff*jM*(1.-.88*mt);}
 p-=n*mt*(.004+.011*ln+.026*smoothstep(1.24,1.36,p.y)*smoothstep(.08,.15,a));}
/* jas hujan: q.x sudut keliling, q.y jarak dari leher (negatif = tudung); d = pergeseran tanpa ransel; on = 0..1 dipakai */
void ponco_(vec3 d,float np,float on,float lag,float sd,vec2 q,inout vec3 p,inout vec3 n){p+=d*np;float s=max(q.y,0.),f=s*s,a=q.x*6.28318,w=.30+uWind.z*.9+lag*.35,t=uTime*(2.6+1.6*uWind.z)+sd;
 float h1=a*3.-t+s*4.,h2=a*7.+t*1.7-s*9.;p+=n*f*(sin(h1)*.026+sin(h2)*.010)*w;vec3 T_=normalize(vec3(n.z,0.,-n.x)+1e-4);n=normalize(n-T_*f*(cos(h1)*.28+cos(h2)*.22)*w);
 p.z-=lag*f*(.10+.03*sin(t*1.3));p.y+=lag*f*.05*step(n.z,0.);float k=smoothstep(s*.5,s*.5+.5,on);p=mix(vec3(p.x*.30,1.80+s*.05,-.04+p.z*.2),p,k);if(on<.01)p=vec3(0.,1.3,0.);}
`;
// ---------- fragment ----------
export const BAJU_F=/*glsl*/`
float hK_=0.,gK_=1.;
#define GR_(d,t,q) smoothstep(t+q,t-q,abs(d))
float lj_(float x,float w,float f){float d=abs(fract(x)-.5);return smoothstep(w+f,w-f,d);}
void kain_(float g,float jk,vec3 p,vec3 A,vec3 B,vec3 S,inout vec3 c,inout float ro){float a=abs(p.x),sg=p.x<0.?-1.:1.,fr=smoothstep(.03,.05,p.z),wx=fwidth(p.x)+1e-5,wy=fwidth(p.y)+1e-5,wl=length(fwidth(p))+1e-5;float dl=a-.176-(1.40-p.y)*.09,ln=smoothstep(-wl,wl,dl)*step(p.y,1.45);
 vec3 a0=vec3(.168*sg,1.42,-.015),b0=vec3(.262*sg,1.165,-.03),c0=vec3(.300*sg,.925,.03);float tu=dot(p-a0,b0-a0)/dot(b0-a0,b0-a0),tf=dot(p-b0,c0-b0)/dot(c0-b0,c0-b0),t=tu<1.&&tf<.02?clamp(tu,0.,1.)*.5:.5+clamp(tf,0.,1.)*.5;
 float zp=GR_(a,.0042,wx)*fr,sm=GR_(dl,.0013,wl)*step(1.20,p.y)*step(p.y,1.45),tt=.6+.4*step(.5,fract(p.y*330.));c=A;
 if(g<.5){/* jaket gunung dua warna */float yk=max(smoothstep(1.3885-wy,1.3885+wy,p.y),smoothstep(.985+wy,.985-wy,p.y)*ln);c=mix(A,B,yk);}
 else if(g<1.5){/* bulu angsa: petak menggembung */float v=mix(p.y/.062,t*8.5,ln),e=abs(fract(v)-.5)*2.,on=mix(step(.87,p.y)*step(p.y,1.45),step(t,.95),ln);float j=smoothstep(.80,1.,e)*on;c*=1.-.50*j;hK_-=j*.0035;hK_+=texture2D(tNoise,vec2(p.x+p.z,p.y*.6)*5.).r*.004*on;ro=.46;c=mix(c,B,zp);c*=mix(1.,tt,zp);c=mix(c,B,smoothstep(1.47,1.475,p.y));gK_=.35;
  c=mix(c,vec3(.8),GR_(p.x-.088,.016,wx)*GR_(p.y-1.31,.006,wy)*fr);}
 else if(g<2.5){/* flanel kotak-kotak */vec2 C=ln>.5?p.xz-(t<.5?mix(a0,b0,t*2.):mix(b0,c0,t*2.-1.)).xz:p.xz;float an=atan(C.x,C.y)/6.28318,U_=an*(ln>.5?4.:12.),V_=mix(p.y,t*.55,ln)/.078,F=wl/.078;
  float bu=lj_(U_,.24,F),bv=lj_(V_,.24,F),lu=lj_(U_+.5,.028,F),lv=lj_(V_+.5,.028,F);float tw=.90+.10*sin((p.x+p.y+p.z)*2600.)*smoothstep(.0012,.0003,wl);c=mix(A,B*.7,(bu+bv)*.5)*tw;c=mix(c,vec3(.72,.66,.54),max(lu,lv)*.42);
  float pl=GR_(a-.017,.0012,wx)*fr*step(p.y,1.50);c*=1.-.5*max(pl,sm);hK_+=smoothstep(.0185,.0165,a)*fr*.0016;float by=abs(fract(p.y/.082)-.5)*.082;float bt=smoothstep(.0062,.0048,length(vec2(p.x,by)))*fr*step(.90,p.y)*step(p.y,1.49);c=mix(c,vec3(.70,.66,.58),bt);hK_+=bt*.002;
  float px=a-.088,pb=max(abs(px)-.040,abs(p.y-1.275)-.045);float pe=GR_(pb+.002,.0012,wx)*fr;c*=1.-.45*pe;hK_+=step(pb,0.)*fr*.0012;ro=.93;gK_=.8;}
 else if(g<3.5){/* fleece setengah ritsleting */float z2=zp*step(1.29,p.y);vec2 q=vec2(p.x+p.z*.8,p.y+p.z*.3);float n=texture2D(tNoise,q*17.).g+.6*texture2D(tNoise,q*39.).r;c*=.74+.34*n;hK_+=n*.0022;float px=p.x-.088,pb=max(abs(px)-.043,abs(p.y-1.285)-.050);float pk=smoothstep(wx,-wx,pb)*fr;c=mix(c,B,pk);c=mix(c,B*tt,z2);c=mix(c,B,max(smoothstep(.985+wy,.985-wy,p.y)*ln*.0+step(.965,t)*ln,step(p.y,.885)));c*=1.-.35*sm;ro=.97;gK_=.55;}
 else{/* kaus lengan pendek */float k=smoothstep(.29-wl*2.,.29+wl*2.,t)*ln,hm=GR_(t-.268,.004,wl*2.)*ln;c*=.95+.08*texture2D(tNoise,p.xy*9.).r;c*=1.-.30*max(hm,max(sm,GR_(p.y-.885,.0014,wy)));
  /* sablon gunung kecil di dada */vec2 m=vec2(p.x,p.y-1.225);float g1=max(abs(m.x+.012)*1.25+m.y-.052,-m.y),g2=max(abs(m.x-.030)*1.25+m.y-.034,-m.y),gm=smoothstep(wx,-wx,min(g1,g2))*fr;float sl=smoothstep(wx,-wx,g1)*step(.031+.006*sin(m.x*260.),m.y);c=mix(c,vec3(.80,.77,.70),gm*(1.-.55*sl));
  float n=texture2D(tNoise,p.xy*6.+p.z*4.).r;c=mix(c,S*(.98+.22*n),k);ro=mix(.92,.55,k);gK_=1.-k;hK_=0.;}
 /* jaket tebal ekspedisi (puffer parka berlapis dengan bahu cordura gelap, strip reflektif, kerah tinggi & ritsleting naik) */
 if(jk>.001){
  float openF=fr*(1.-smoothstep(.01,.16,a));
  float jCov=mix(smoothstep(.26+.34*openF,.50+.34*openF,jk),smoothstep(.04,.44,jk),ln);
  if(jCov>.001){
   float v=mix(p.y/.072,t*7.5,ln),e=abs(fract(v)-.5)*2.,on=mix(step(.86,p.y)*step(p.y,1.46),step(t,.92),ln);
   float jh=smoothstep(.76,1.,e)*on;
   /* warna parka ekspedisi kontras dengan bahu & manset cordura gelap */
   vec3 parkaCol=mix(vec3(.78,.22,.08),mix(vec3(.10,.19,.32),A*1.15,.55),.42);
   vec3 yokeCol=vec3(.09,.10,.12);
   float yoke=max(smoothstep(1.365-wy,1.375+wy,p.y)*(1.-ln),step(.89,t)*ln);
   vec3 jc=mix(parkaCol,yokeCol,yoke);
   jc*=1.-.54*jh;
   /* strip reflektif keselamatan di dada & lengan */
   float ref=max(GR_(p.y-1.355,.0085,wy)*(1.-ln),GR_(t-.42,.024,wl*2.)*ln);
   jc=mix(jc,vec3(.86,.88,.90),ref*.88);
   /* patch ekspedisi di dada kiri */
   float ptc=GR_(p.x-.088,.020,wx)*GR_(p.y-1.28,.013,wy)*fr;
   jc=mix(jc,vec3(.92,.66,.14),ptc);
   /* ritsleting badai hitam yang menutup naik saat jk 0.66..0.98 */
   float zipY=mix(.86,1.53,smoothstep(.66,.98,jk));
   float zipOn=step(p.y,zipY)*fr;
   float flap=GR_(a,.013,wx)*zipOn;
   jc=mix(jc,vec3(.07,.075,.085),flap*.92);
   jc=mix(jc,vec3(.78,.80,.82),GR_(a,.0035,wx)*zipOn*tt);
   /* kerah bulu/fleece hangat di leher */
   jc=mix(jc,vec3(.13,.14,.16),smoothstep(1.465,1.48,p.y));
   float jhK=-jh*.0048+texture2D(tNoise,vec2(p.x+p.z,p.y*.55)*5.5).r*.0045*on+flap*.0022;
   c=mix(c,jc,jCov);ro=mix(ro,mix(.42,.22,ref),jCov);gK_=mix(gK_,.28,jCov);hK_=mix(hK_,jhK,jCov);
  }
 }
 }
/* jas hujan plastik */
void mantel_(vec2 q,vec3 p,vec3 J,bool dep,inout vec3 c,inout float ro){float w=fwidth(p.y)+fwidth(p.x)+1e-5,s=q.y;c=J;float kr=kusut_(vec2(q.x*3.4,max(s,-.4)*1.1+p.x*.4)),pj=texture2D(tNoise,vec2(q.x*2.,s*.12)).r;hK_=kr*.30+pj*.012*smoothstep(.1,.5,s);float a=abs(p.x);
 float jh=s>0.?max(GR_(s-.955,.0022,w*.6),GR_(p.x,.0012,w)*.6):max(GR_(p.x,.0014,w)*step(1.7,p.y),GR_(s+.13,.006,w)*.8);c*=1.-.35*jh;hK_-=jh*.0008;
 if(s>0.){float an=min(abs(fract(q.x)-.25),abs(fract(q.x)-.75));float kn=smoothstep(.013,.009,length(vec2(an*2.2,abs(fract(s*7.)-.5)/7.)))*step(.45,s)*step(s,.93);c=mix(c,vec3(.55),kn);float rf=smoothstep(.018,.015,abs(s-.60));c=mix(c,vec3(.62,.64,.64),rf*.8);}
 c*=.88+.24*texture2D(tNoise,vec2(q.x*3.,s)).r;if(!dep)c*=.42;ro=.33;gK_=0.;
 /* butir air mengalir */float b=smoothstep(.60,.78,texture2D(tNoise,p.xy*vec2(26.,17.)+vec2(p.z*19.,uTime*.05*step(.02,uRain))).g)*uWet;hK_+=b*.0011;ro=mix(ro,.10,b*.8);}
`;
// ---------- bentuk jas hujan ----------
const KR=[[[0,1.535,.082],[0,1.475,.115],[0,1.36,.160],[0,1.15,.182],[0,.90,.208],[0,.66,.235]],
 [[.055,1.535,.062],[.115,1.488,.078],[.168,1.36,.143],[.200,1.13,.172],[.225,.88,.205],[.240,.66,.220]],
 [[.078,1.538,.022],[.168,1.500,.032],[.240,1.36,.088],[.300,1.12,.110],[.340,.92,.130],[.350,.72,.140]],
 [[.082,1.540,-.015],[.196,1.496,-.02],[.274,1.36,-.025],[.335,1.10,-.01],[.375,.93,.02],[.385,.78,.02]]],
 BK=[[[.070,1.545,-.055],[.165,1.52,-.12],[.250,1.42,-.20],[.305,1.16,-.22],[.330,.92,-.22],[.345,.72,-.22]],
 [[.045,1.550,-.085],[.14,1.655,-.20],[.200,1.60,-.42],[.225,1.25,-.455],[.235,.92,-.46],[.245,.66,-.46]],
 [[0,1.555,-.098],[0,1.675,-.19],[0,1.665,-.37],[0,1.50,-.475],[0,1.0,-.49],[0,.64,-.50]]],
 BN=[[[.070,1.545,-.055],[.15,1.495,-.085],[.225,1.36,-.13],[.265,1.12,-.145],[.285,.9,-.15],[.30,.70,-.155]],
 [[.045,1.550,-.085],[.095,1.497,-.135],[.13,1.36,-.185],[.145,1.12,-.175],[.16,.9,-.195],[.17,.66,-.215]],
 [[0,1.555,-.098],[0,1.50,-.15],[0,1.36,-.20],[0,1.12,-.185],[0,.9,-.21],[0,.64,-.235]]];
const cr=(a,b,c,d,t)=>[0,1,2].map(i=>.5*(2*b[i]+(c[i]-a[i])*t+(2*a[i]-5*b[i]+4*c[i]-d[i])*t*t+(3*b[i]-a[i]-3*c[i]+d[i])*t*t*t)),sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const mir=k=>k.map(p=>[-p[0],p[1],p[2]]);
let PG=null;
export function bentukPonco(REST,BN_){if(PG)return PG;const NA=60,NS=20,mk=B=>{const K=[...KR,...B],L=[...K,...K.slice(1,-1).reverse().map(mir)],n=L.length,at=(i,j)=>L[(i%n+n)%n][Math.min(5,Math.max(0,j))];return(a,s)=>{const x=a*n,i=Math.floor(x),f=x-i,y=Math.min(4.9999,s*5),j=Math.floor(y),g=y-j,R=[-1,0,1,2].map(q=>cr(at(i+q,j-1),at(i+q,j),at(i+q,j+1),at(i+q,j+2),g));return cr(...R,f)}},A=mk(BK),N=mk(BN);
 const P=[],D=[],UV=[],I=[],SI=[],SW=[],bi=n=>BN_.indexOf(n),bobot=w=>{w=w.filter(q=>q[1]>.004).sort((a,b)=>b[1]-a[1]).slice(0,4);const t=w.reduce((s,q)=>s+q[1],0);for(let i=0;i<4;i++){SI.push(w[i]?bi(w[i][0]):0);SW.push(w[i]?w[i][1]/t:0)}};
 for(let j=0;j<=NS;j++)for(let i=0;i<=NA;i++){const a=(i%NA)/NA,s=j/NS,p=A(a,s),q=N(a,s),h=Math.min(a,1-a)*12,/* 0 depan .. 6 belakang */S=p[0]>=0?'L':'R',u=s*5;
  /* lipatan jatuh, makin dalam ke arah tepi bawah */const lp=Math.pow(s,1.4)*(.019*Math.sin(a*6.283*9+1)+.010*Math.sin(a*6.283*15))*(1-.7*sm(4.6,5.2,h)),l=Math.hypot(p[0],p[2]+.1)||1;for(const o of[p,q]){o[0]+=p[0]/l*lp;o[2]+=(p[2]+.1)/l*lp}
  P.push(...p);D.push(q[0]-p[0],q[1]-p[1],q[2]-p[2]);UV.push(i/NA,Math.max(.0001,s));
  const L=sm(1.1,2.5,h)*sm(4.8,3.7,h)*sm(.5,1.8,u),e=sm(2.1,3.3,u),ua=L*(1-e),fa=L*e*(1-.42*sm(4,5,u)),r=1-ua-fa,F=sm(2.6,1.3,h)*sm(3.1,5,u)*.62*r,kn=.5+.5*Math.max(-1,Math.min(1,p[0]/.12)),b=r-F,pl=(h>4.2?0:sm(2.2,3.6,u))*b;bobot([['ua'+S,ua],['fa'+S,fa],['thL',F*kn],['thR',F*(1-kn)],['pelvis',pl],['chest',b-pl]])}
 const W=NA+1;for(let j=0;j<NS;j++)for(let i=0;i<NA;i++){const o=j*W+i;I.push(o,o+W,o+1,o+1,o+W,o+W+1)}
 // tudung
 const o0=P.length/3,NU=10,NF=28;for(let j=0;j<=NU;j++)for(let i=0;i<=NF;i++){const u=j/NU,f=(i%NF)/NF*Math.PI*2,k=Math.sqrt(Math.max(0,1-Math.pow(Math.max(0,(u-.45)/.55),2.2))),rx=(.100+.014*sm(0,.4,u))*k,ry=(.137+.006*sm(0,.4,u))*k,c=Math.cos(f),x=Math.sin(f)*rx*(1-.12*sm(0,-1,c)),y=1.674-.006*u+c*ry,z=.080-.236*u+.024*Math.max(0,c)*(1-u)**2-.030*Math.max(0,-c)*(1-u);P.push(x,y,z);D.push(0,0,0);UV.push(i/NF,-.02-u);const h=sm(1.52,1.60,y);bobot([['head',h],['neck',(1-h)*.6],['chest',(1-h)*.4]])}
 const V=NF+1;for(let j=0;j<NU;j++)for(let i=0;i<NF;i++){const o=o0+j*V+i;I.push(o,o+1,o+V,o+1,o+V+1,o+V)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();
 // sambungan keliling: normal di kedua sisi disamakan
 {const n=g.attributes.normal,sam=(a,b)=>{const v=[n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)],l=Math.hypot(...v)||1;for(const i of[a,b])n.setXYZ(i,v[0]/l,v[1]/l,v[2]/l)};for(let j=0;j<=NS;j++)sam(j*W,j*W+NA);for(let j=0;j<NU;j++)sam(o0+j*V,o0+j*V+NF);for(let i=0;i<=NF;i++)n.setXYZ(o0+NU*V+i,0,0,-1)}
 g.setAttribute('uv',new T.Float32BufferAttribute(UV,2));g.setAttribute('aD',new T.Float32BufferAttribute(D,3));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(SI,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(SW,4));return PG=g}
