import * as T from 'three';
import {U,COMMON,patch} from './gfx.js';
import {N,FN,TN,SIZE,FSIZE} from './world.js';
import {clamp,loadBitmap} from './util.js';
import {GLSL_PETAK} from './ladang.js';
const LAYERS=['forrest_ground_01','forest_leaves_02','rocky_trail_02','rock_face_03','gravelly_sand','rocks_ground_02'];
export async function loadLayers(r,prog,size=1024){const n=LAYERS.length,cv=typeof OffscreenCanvas!='undefined'?new OffscreenCanvas(size,size):Object.assign(document.createElement('canvas'),{width:size,height:size}),g=cv.getContext('2d',{willReadFrequently:true});const mk=()=>new Uint8Array(size*size*4*n),A=mk(),B=mk();let k=0;
 const get=async(f)=>{const im=await loadBitmap(f);g.drawImage(im,0,0,size,size);im.close();prog&&prog(++k/(n*2));return g.getImageData(0,0,size,size).data};
 for(let i=0;i<n;i++){const o=i*size*size*4;const a=await get(`assets/tex/${LAYERS[i]}_d.jpg`);let mean=0;for(let q=0;q<a.length;q+=64)mean+=a[q]*.3+a[q+1]*.6+a[q+2]*.1;mean/=a.length/64;for(let q=0;q<a.length;q+=4)a[q+3]=clamp(128+(a[q]*.3+a[q+1]*.6+a[q+2]*.1-mean)*1.5,1,255);A.set(a,o);B.set(await get(`assets/tex/${LAYERS[i]}_n.jpg`),o)}
 const tx=(d,srgb)=>{const t=new T.DataArrayTexture(d,size,size,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t};
 cv.width=cv.height=1;
 return{A:tx(A,true),B:tx(B,false)}}
export function setWorldTextures(W){const dt=(d,n,f,ty,mip)=>{const t=new T.DataTexture(d,n,n,f,ty);t.magFilter=T.LinearFilter;t.minFilter=mip?T.LinearMipmapLinearFilter:T.LinearFilter;t.generateMipmaps=!!mip;t.needsUpdate=true;return t};
 for(const k of ['tH','tFH','tN','tMask','tTrail'])U[k].value?.dispose();
 U.tH.value=dt(W.H,N,T.RedFormat,T.FloatType);U.tFH.value=dt(W.FH,FN,T.RedFormat,T.FloatType);U.tN.value=dt(W.nrm,N,T.RGBAFormat,T.UnsignedByteType,1);U.tMask.value=dt(W.mask,N,T.RGBAFormat,T.UnsignedByteType,1);
 {const t=dt(W.TR,TN,T.RGFormat,T.UnsignedByteType,1);t.anisotropy=8;t.unpackAlignment=1;U.tTrail.value=t}
 U.uGrass.value.setRGB(...W.M.grass.map((v,i)=>v*[.56,.56,.52][i]));U.uDry.value=W.M.dry;U.uDark.value=W.M.dark}
export class Terrain{
 constructor(W,layers,grid=32){this.W=W;this.max=700;const g=new T.InstancedBufferGeometry(),n=grid,p=[],ix=[];for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)p.push(i/n,0,j/n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;(i+j)&1?ix.push(a,c,b,b,c,d):ix.push(a,c,d,a,d,b)}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(p.map((_,i)=>i%3==1?1:0),3));g.setIndex(ix);this.data=new Float32Array(this.max*4);this.att=new T.InstancedBufferAttribute(this.data,4);this.att.setUsage(T.DynamicDrawUsage);g.setAttribute('aNode',this.att);
  const m=patch(new T.MeshStandardMaterial({roughness:.95,metalness:0}),{key:'terrain',uniforms:{tA:{value:layers.A},tB:{value:layers.B}},
   vpars:`attribute vec4 aNode;const float GN=${n.toFixed(1)};uniform sampler2D tPlz;uniform vec4 uPlz;uniform vec2 uPlzR;`+GLSL_PETAK,
   vert:`{vec2 gp=position.xz;vec2 w=aNode.xy+gp*aNode.z;float dd=distance(w,uCam.xz),k=clamp((dd-aNode.w*.72)/(aNode.w*.25),0.,1.);gp-=fract(gp*GN*.5)*2./GN*k;w=aNode.xy+gp*aNode.z;transformed=vec3(w.x,ht(w),w.y);
    /* guludan ladang: permukaan benar-benar naik turun di dekat kamera */if(uPlz.w>1.5&&dd<40.&&aNode.z<12.){vec2 pq=(w-uPlz.xy)/uPlz.z+.5;if(pq.x>0.&&pq.y>0.&&pq.x<1.&&pq.y<1.){float la=lad_(textureLod(tPlz,pq,0.));if(la>.01){vec2 L=lk_(w);float r=abs(fract(ptk_(L).x/.82+.5)-.5)*2.;transformed.y+=.17*(1.-smoothstep(.26,1.,r))*smoothstep(.75,1.25,tepi_(L))*la*smoothstep(34.,22.,dd);}}}}`,
   fpars:/*glsl*/`uniform highp sampler2DArray tA,tB;uniform sampler2D tPlz;uniform vec4 uPlz;uniform vec2 uPlzR;
    ${GLSL_PETAK}
    float h21_(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
    vec3 gN;float gR;float gSp=1.;float gFl;
    struct L6{vec4 a;vec2 n;};
    void sam(int i,vec2 uv,vec2 dx,vec2 dy,float fk,out vec4 a,out vec2 n){a=textureGrad(tA,vec3(uv,i),dx,dy);n=fk>.74?vec2(0.):textureGrad(tB,vec3(uv,i),dx,dy).xy*2.-1.;n.y=-n.y;if(fk<.02)return;
      vec2 u2=mat2(.8,.6,-.6,.8)*uv*.19;vec4 b=textureGrad(tA,vec3(u2,i),dx*.19,dy*.19);vec2 bn=textureGrad(tB,vec3(u2,i),dx*.19,dy*.19).xy*2.-1.;bn.y=-bn.y;a=mix(a,b,fk);n=mix(n,bn,fk);}`,
   frag:{map_fragment:/*glsl*/`
    vec2 P=vWPos.xz;float cd=length(vWPos-uCam);float nw=nearW(P);vec4 nt=texture2D(tN,nuv(P)),mk=texture2D(tMask,nuv(P));vec3 gn;
    if(nw<1.){float e=48.;float a=cub(tFH,(P-vec2(e,0.))/FS+.5,${FN.toFixed(1)}),b=cub(tFH,(P+vec2(e,0.))/FS+.5,${FN.toFixed(1)}),c=cub(tFH,(P-vec2(0.,e))/FS+.5,${FN.toFixed(1)}),d=cub(tFH,(P+vec2(0.,e))/FS+.5,${FN.toFixed(1)});vec4 nn=textureLod(tNoise,P*.0011,0.)-.5;gn=normalize(vec3((a-b)/(2.*e)+nn.x*.35,1.,(c-d)/(2.*e)+nn.y*.35));float fo=smoothstep(.55,.25,length(gn.xz))*smoothstep(-.12,.2,nn.z+.1);gn=normalize(mix(gn,nt.xyz*2.-1.,0.));mk=mix(vec4(0.,.35+fo*.6,0.,.5+nn.w),mk,nw);}else gn=vec3(0.,1.,0.);
    vec3 nn2=vec3(nt.x*2.-1.,nt.y,nt.z*2.-1.);gn=normalize(mix(gn,nn2,nw));
    vec4 nA=texture2D(tNoise,P*.021),nB=texture2D(tNoise,P*.0045),nC=texture2D(tNoise,P*.13);
    float sl=1.-gn.y;float wc=smoothstep(.20,.33,sl+(nA.r-.5)*.16+(nB.g-.5)*.08);
    float td=(1.-texture2D(tTrail,nuv(P)).r)*6.;float tw_=.62+(nA.g-.5)*.5+(nC.r-.5)*.55;float wt=smoothstep(tw_+.38,tw_-.12,td)*nw;float wf=smoothstep(.25,.6,mk.g+(nA.b-.5)*.4);float ws=smoothstep(.3,.65,mk.b+(nA.r-.5)*.35);
    float wr=smoothstep(.56,.72,nB.r*.6+nA.a*.4+sl*.55)*(1.-wf*.7);
    float w[6];w[1]=wf;w[0]=1.;w[5]=wr*1.1;w[4]=ws;w[2]=wt;w[3]=wc;
    // berlapis: rumput < batu kecil < hutan < pasir < tebing < jalur
    w[0]*=(1.-wf)*(1.-wr)*(1.-ws);w[5]*=(1.-ws*.72);w[1]*=1.-ws;w[3]*=1.-ws*.55;for(int i=0;i<6;i++)if(i!=3&&i!=2)w[i]*=1.-w[3];for(int i=0;i<6;i++)if(i!=2)w[i]*=1.-wt*(1.-ws*.5);
    vec2 dx=dFdx(P),dy=dFdy(P);float fk=smoothstep(14.,90.,cd)*.75;vec4 ca=vec4(0.);vec2 na=vec2(0.);float tw=0.;vec3 cliffN=vec3(0.);
    const float sc[6]=float[6](.42,.40,.36,.13,.45,.36);
    /* di tengah petak ladang lapisan tanah biasa tertutup seluruhnya, jadi tidak perlu dihitung */if(uPlz.w>1.5){vec2 pq=(P-uPlz.xy)/uPlz.z+.5;if(pq.x>0.&&pq.y>0.&&pq.x<1.&&pq.y<1.&&lad_(textureLod(tPlz,pq,0.))>.99&&tepi_(lk_(P))>1.35)for(int i=0;i<6;i++)w[i]=0.;}
    for(int i=0;i<6;i++){if(w[i]<.05)continue;vec4 a;vec2 n;
     if(i==3){vec3 bw=pow(abs(gn),vec3(4.));bw/=bw.x+bw.y+bw.z;vec4 a1;vec2 n1;a=vec4(0.);n=vec2(0.);vec3 qx=dFdx(vWPos)*sc[3],qy=dFdy(vWPos)*sc[3],q=vWPos*sc[3];
       if(bw.x>.05){sam(3,vec2(q.z,-q.y),vec2(qx.z,-qx.y),vec2(qy.z,-qy.y),fk*.7,a1,n1);a+=a1*bw.x;cliffN+=vec3(0.,-n1.y,n1.x)*bw.x;}
       if(bw.z>.05){sam(3,vec2(q.x,-q.y),vec2(qx.x,-qx.y),vec2(qy.x,-qy.y),fk*.7,a1,n1);a+=a1*bw.z;cliffN+=vec3(n1.x,-n1.y,0.)*bw.z;}
       if(bw.y>.05){sam(3,q.xz,qx.xz,qy.xz,fk*.7,a1,n1);a+=a1*bw.y;cliffN+=vec3(n1.x,0.,n1.y)*bw.y;}
       a.rgb=mix(a.rgb,vec3(dot(a.rgb,vec3(.33)))*vec3(.92,.9,.86),.62+.2*uDark)*mix(.95,.62,uDark);a.rgb=mix(a.rgb,a.rgb*vec3(.75,.88,.55),smoothstep(.45,.75,nA.g)*(1.-ws)*.8);}
     else sam(i,P*sc[i],dx*sc[i],dy*sc[i],fk,a,n);
     if(i==0){float l=dot(a.rgb,vec3(.3,.6,.1));vec3 gc=mix(uGrass,vec3(.27,.215,.115),uDry*smoothstep(.3,.8,nB.a*.6+nA.r*.4));a.rgb=mix(a.rgb,gc*l*3.1,.72);}
     if(i==1){a.rgb=mix(a.rgb,vec3(dot(a.rgb,vec3(.33)))*vec3(1.05,.95,.8),.62)*.55;a.rgb=mix(a.rgb,a.rgb*vec3(.6,.9,.45),smoothstep(.5,.7,nA.b)*.6);if(cd>70.)a.rgb=mix(a.rgb,vec3(.040,.058,.022)*(.6+nA.r*.9),smoothstep(70.,260.,cd));}
     if(i==2)a.rgb=mix(a.rgb,vec3(dot(a.rgb,vec3(.33)))*vec3(1.08,.97,.84),.62+.2*uDark)*mix(.80,.60,uDark);
     if(i==4)a.rgb=vec3(dot(a.rgb,vec3(.33)))*mix(vec3(.62,.55,.48),vec3(.43,.41,.40),uDark)*(.8+.45*nB.r);
     if(i==5)a.rgb=mix(a.rgb,vec3(dot(a.rgb,vec3(.33)))*.8,.45+.35*uDark)*.85;if(i==5)a.rgb=mix(a.rgb,vec3(.125,.112,.092),.55)*mix(1.,.72,uDark);
     float ww=w[i]*exp2((a.a-.5)*7.*(1.-fk));ca+=a*ww;na+=n*ww*(i==3?0.:1.);tw+=ww;}
    ca/=max(tw,1e-4);na/=max(tw,1e-4);float cw=w[3];
    float dk=mix(1.,.45,smoothstep(20.,200.,cd));vec3 dn=vec3(na.x,0.,na.y)*.85*dk+cliffN*cw*1.1*dk;gN=normalize(gn+dn);gR=mix(.96,.80,cw)*mix(1.,mix(1.10,.72,ca.a)*(.90+.22*nC.g),uFx.w);
    vec3 alb=ca.rgb*(.72+.56*nB.b);alb*=mix(1.,.62+.76*ca.a,.55*(1.-fk));
    ${W.M.lake?`{vec2 lq=P-vec2(${W.M.lake.x.toFixed(1)},${W.M.lake.z.toFixed(1)});float wt2=smoothstep(${(W.M.lake.y+1.1).toFixed(1)},${(W.M.lake.y+.15).toFixed(1)},vWPos.y)*step(length(lq),${(W.M.lake.r*1.8).toFixed(1)});alb*=mix(1.,.45,wt2);gR=mix(gR,.35,wt2);}`:''}
    {float rut=smoothstep(.75,.1,td+(nC.g-.5)*.4),ed=smoothstep(.45,.0,abs(td-tw_-.12));alb*=1.-(.20*rut*wt+.22*ed*(1.-ws))*nw*smoothstep(160.,30.,cd);alb=mix(alb,vec3(dot(alb,vec3(.33)))*vec3(1.12,.95,.76),.35*smoothstep(1.7,.7,td)*(1.-wt)*nw);}
    /* pelataran basecamp: paving bata dan aspal. tPlz: R = jarak tepi paving, G = jarak tepi aspal, B = garis putus marka jalan */
    float keras=0.;if(uPlz.z>0.){vec2 pq=(P-uPlz.xy)/uPlz.z+.5;if(pq.x>0.&&pq.y>0.&&pq.x<1.&&pq.y<1.){vec4 pz=textureLod(tPlz,pq,0.);float pv=(pz.r-.5)*6.,as=(pz.g-.5)*8.;vec2 L=vec2(uPlzR.x*(P.x-uPlz.x)-uPlzR.y*(P.y-uPlz.y),uPlzR.y*(P.x-uPlz.x)+uPlzR.x*(P.y-uPlz.y));float fw=max(length(dx)+length(dy),1e-4)*.7,rg=(nC.g-.5);
     float ka=smoothstep(-fw,fw,as+rg*.10+(nA.g-.5)*.12),kp=smoothstep(-fw,fw,pv)*(1.-ka);
     if(kp>.01){vec2 b=L/.105,i=floor(b),f=b-i;float r=mod(i.x-i.y,4.);vec2 o=i,e;if(r<1.5){if(r>.5){o.x-=1.;f.x+=1.;}e=vec2(min(f.x,2.-f.x),min(f.y,1.-f.y));}else{if(r<2.5){o.y-=1.;f.y+=1.;}e=vec2(min(f.x,1.-f.x),min(f.y,2.-f.y));}float hs=h21_(o),px=fw/.105,lod=smoothstep(.55,.12,px),ed=min(e.x,e.y),nat=smoothstep(.03+px*.5,.10+px*.5,ed);
      vec2 zn=abs(fract(L/vec2(4.2,4.2))-.5);float bd=smoothstep(.462-fw*.2,.466+fw*.2,max(zn.x,zn.y));vec3 pc=mix(vec3(.205,.190,.175),vec3(.225,.105,.075),bd*step(uPlz.w,1.5));pc*=mix(1.,.74+.52*hs,lod*.8+.1);pc*=.80+.42*nC.r;pc=mix(pc,pc*vec3(.62,.72,.45),smoothstep(.55,.78,nA.b*.6+nC.b*.5)*.55);vec3 jt=mix(vec3(.055,.050,.040),vec3(.060,.075,.028),smoothstep(.45,.62,nA.r));pc=mix(mix(pc,jt,.16),mix(jt,pc,nat),lod);
      float kn=smoothstep(.17+fw,.17-fw,pv);pc=mix(pc,vec3(.30,.29,.27)*(.75+.5*nC.g)*mix(1.,smoothstep(.0,.05,abs(fract((L.x+L.y)*.9)-.5)*1.1),lod),kn);
      vec2 tn=vec2(0.);if(e.x<e.y)tn.x=(f.x<(r<1.5?1.:.5)?-1.:1.)*(1.-smoothstep(.0,.16,e.x));else tn.y=(f.y<(r<1.5?.5:1.)?-1.:1.)*(1.-smoothstep(.0,.16,e.y));tn+=(vec2(hs,fract(hs*7.3))-.5)*.10;tn*=.55*lod*(1.-kn);vec3 pn=normalize(gn+vec3(uPlzR.x*tn.x+uPlzR.y*tn.y,0.,-uPlzR.y*tn.x+uPlzR.x*tn.y));
      float kot=smoothstep(.35,.75,nB.r*.5+nC.r*.6)*.40;pc=mix(pc,alb,kot*.55);alb=mix(alb,pc,kp);gN=normalize(mix(gN,pn,kp));gR=mix(gR,.80+.12*nC.g,kp);}
     if(ka>.01){/* tiga putaran berbeda supaya ulangan noise tidak membentuk kotak-kotak */mat2 r1=mat2(.80,.60,-.60,.80),r2=mat2(.28,.96,-.96,.28);vec4 n1=mix(textureLod(tNoise,r1*P*.43,clamp(log2(fw*110.),0.,6.)),textureLod(tNoise,r2*P*.71,clamp(log2(fw*180.),0.,6.)),.5);float gr=mix(h21_(floor(P*85.)),h21_(floor(r1*P*55.)),.5),gl=smoothstep(.012,.004,fw);vec4 n2=vec4(mix(.5,gr,gl),.5,mix(.5,h21_(floor(r2*P*70.)),gl),.5);float but=(n2.r-.5)*.75+(n1.b-.5)*.35;vec3 ac=vec3(.050,.050,.052)*(1.+but)*(.82+.45*nA.r);/* tambalan dan retak */float tb=smoothstep(.60,.63,nB.g*.55+nA.b*.55);ac*=mix(1.,.72,tb);float rk=abs(nC.r-.5+(n1.g-.5)*.22);ac*=1.-.55*smoothstep(.012+fw*.3,.004,rk)*smoothstep(.45,.6,nA.g)*smoothstep(.12,.03,fw);
      ac=mix(ac,vec3(.17,.14,.105),smoothstep(.85,.0,as+rg*.7)*.55+smoothstep(.62,.8,nA.a)*.18);if(pz.b>.15){float us=smoothstep(.36,.60,n1.r*.7+n2.r*.3);float mk_=smoothstep(.055+fw,.055,abs(as-.28))+smoothstep(.06+fw,.06,(uPlz.w>1.5?3.4:2.6)-as)*smoothstep(.60,.66,pz.b);ac=mix(ac,vec3(.50,.49,.45),clamp(mk_,0.,1.)*(.35+.5*us)*smoothstep(.35,.06,fw));}
      /* gang beton: pelat bersambung, jalur roda lebih terang */if(pz.a>.6){float bt=smoothstep(.7,.95,pz.a),sb=smoothstep(.02+fw,.004,abs(fract(L.y/3.2)-.5)*3.2-.0)*smoothstep(.12,.03,fw);vec3 bc=vec3(.235,.228,.215)*(.72+.42*nA.r)*(.86+.30*n1.r)*(.95+.10*n2.r);bc*=1.-.55*sb;bc*=1.-.30*smoothstep(.45,.0,as);bc=mix(bc,vec3(.085,.095,.050),smoothstep(.60,.78,nC.g*.6+n1.b*.5)*smoothstep(.55,.0,as)*.7);ac=mix(ac,bc,bt);}
      alb=mix(alb,ac,ka);gN=normalize(mix(gN,normalize(gn+vec3(n2.r-.5,0.,n2.g-.5)*.30*smoothstep(.05,.01,fw)),ka));gR=mix(gR,.86-.10*n1.r,ka);}
     /* ladang kentang: guludan bermulsa plastik, alur tanah di antaranya */
     float lz=(1.-max(ka,kp))*step(1.5,uPlz.w),ap=smoothstep(.01,.235,pz.a)*(1.-smoothstep(.55,.70,pz.a))*(1.-smoothstep(.375,.40,pz.g))*lz;vec4 pz2=pz;pz2.a+=((nC.b-.5)*.16+(nA.r-.5)*.10)*step(.03,pz.a)*step(pz.a,.44);float la=lad_(pz2)*lz;vec3 tj=vec3(0.);vec2 tn=vec2(0.);float tk=.5;
     if(ap>.01){/* tanah ladang memakai bahan yang sama persis dengan jalur pendakian: tekstur, skala, dan warnanya */vec4 t1;sam(2,P*.36,dx*.36,dy*.36,fk,t1,tn);tk=t1.a;tj=mix(t1.rgb,vec3(dot(t1.rgb,vec3(.33)))*vec3(1.08,.97,.84),.62+.2*uDark)*mix(.80,.60,uDark)*(.72+.56*nB.b)*mix(1.,.62+.76*tk,.55*(1.-fk));tj=mix(tj,vec3(dot(tj,vec3(.33)))*vec3(1.12,.95,.76),.35);
      /* di antara jalur dan guludan tanahnya terbuka, rumputnya tinggal berkelompok */float bk=ap*smoothstep(.40,.62,nC.b*.40+nA.r*.25+nC.g*.15+ap*.42);alb=mix(alb,tj,bk);gN=normalize(mix(gN,normalize(gn+vec3(tn.x,0.,tn.y)*.85*dk),bk));}
     if(la>.01){vec2 L0=L;vec4 pt4=ptk_(L);L=pt4.xy;float gx=L.x/.82,rr=abs(fract(gx+.5)-.5)*2.,lod=smoothstep(.45,.12,fw),pk=pt4.w<.2?.05:pt4.w<.43?.2:pt4.w<.7?.5:.9,dkt=1.-smoothstep(26.,44.,cd);
      /* petak: <.12 baru diolah, <.32 daun bawang, <.78 kentang bermulsa, sisanya kubis bermulsa */float bt=tepi_(L0)+(nC.b-.5)*.30,pm=smoothstep(1.05,.88,bt),ms=step(.32,pk),oy=step(pk,.12);
      float hl=length(vec2(fract(gx+.5)-.5,fract(L.y/.46+.5)-.5)*vec2(.82,.46));float ml=smoothstep(.74,.68,rr+(nC.g-.5)*.10)*ms;ml*=smoothstep(.30,.43,pz2.a);float gp=mix(h21_(floor(P*46.)),h21_(floor(P.yx*29.+3.)),.5),gd=smoothstep(.022,.006,fw);
      vec3 so=tj*.93;so*=mix(1.,.62,smoothstep(.50,1.,rr)*lod);so=mix(so,vec3(.20,.17,.14)*(.7+.6*gp),step(.965,gp)*gd*.8);/* jerami dan gulma di alur */so=mix(so,vec3(.052,.080,.024)*(.6+.8*nC.g),smoothstep(.60,.80,nC.b*.6+nB.g*.45)*smoothstep(.55,.9,rr)*.75*(1.-oy));
      /* mulsa plastik perak: kerutan, debu, dan lubang tanam */float kr=textureLod(tNoise,vec2(L.x*1.9,L.y*.55),clamp(log2(fw*300.),0.,6.)).g;vec3 mu=vec3(.098,.102,.108)*(.66+.62*kr)*(.85+.3*nC.g);mu=mix(mu,so*1.15,smoothstep(.34,.70,nC.r*.45+tk*.40+nB.b*.2)*.75);mu=mix(so*.55,mu,mix(1.,smoothstep(.085,.115,hl+(nC.b-.5)*.03),lod*dkt));vec3 lc=mix(so,mu,ml*lod+.35*(1.-lod)*ms);
      vec2 dq=vec2(fract(gx+.5)-.5,fract(L.y/.46+.5)-.5)*vec2(.82,.46);/* rumpun dari jauh; dekat kamera diganti tanaman sungguhan dan tinggal bayangannya */vec2 di=vec2(floor(gx+.5),floor(L.y/.46+.5));float dr=h21_(di),an=atan(dq.y,dq.x),rl=length(dq)*(1.18+.30*cos(an*5.+dr*6.28)+.16*cos(an*11.+dr*17.))/(.72+.5*dr);float dn=smoothstep(.20,.10,rl+(nC.b-.5)*.10)*step(.05,dr)*(1.-oy);
      vec3 wt3=pk<.32?vec3(.060,.110,.034):pk<.78?vec3(.062,.112,.030):vec3(.085,.140,.078);vec3 dg=wt3*mix(.42,1.25,smoothstep(.02,.15,rl))*(.65+.8*nC.g)*(.8+.5*dr);lc=mix(lc,lc*.42,smoothstep(.24,.04,length(dq))*dkt*lod*(1.-oy)*smoothstep(.235,.32,pz.a));lc=mix(lc,dg,mix(.62*(1.-oy),dn*.95*(1.-dkt),lod));
      /* pematang: tanah terinjak dan rumput di tepinya */vec3 pt3=mix(tj,alb,smoothstep(.35,.62,nC.b*.45+nA.r*.35+smoothstep(.12,.80,bt)*.22+smoothstep(.93,.80,gn.y)*.35));lc=mix(lc,pt3,pm);ml*=1.-pm;
      alb=mix(alb,lc,la);float sg=sign(fract(gx+.5)-.5);/* kemiringan sisi guludan, turunan dari bentuk aslinya */float ts=clamp((rr-.26)/.74,0.,1.),tl=.17*6.*ts*(1.-ts)/.74/.41*mix(.35,1.,lod)*smoothstep(.75,1.25,tepi_(L0));vec2 sa=vec2(cos(pt4.z),sin(pt4.z))*sg*tl,sw=vec2(uPlzR.x*sa.x+uPlzR.y*sa.y,-uPlzR.y*sa.x+uPlzR.x*sa.y);gN=normalize(mix(gN,normalize(gn+vec3(sw.x,0.,sw.y)+vec3(tn.x,0.,tn.y)*(1.-ml*.85)*.85*dk+vec3(kr-.5,0.,nC.r-.5)*.55*ml*lod),la));gR=mix(gR,mix(.95,.56,ml*lod),la*(1.-pm));}
     keras=max(ka,kp);}}
    float pf=pud(P);float wet=uWet*(.55+.45*nA.r);wet=max(wet,uPud*smoothstep(-.55,.0,pf));if(roofIn(P,-.3))wet*=.1;alb*=1.-.56*wet;alb*=1.-.28*smoothstep(-.25,.05,pf);gR=mix(gR,mix(.36,.17,smoothstep(.42,.62,nA.r)*uWet),wet*(1.-sl*1.4));/* tanah basah tidak memantulkan langit sekuat es: pepohonan di sekitar menutup kaki langit */gSp=mix(1.,.42,clamp(wet,0.,1.));
    if(keras>.01&&wet>.01){float pl=smoothstep(.53,.64,nA.g*.45+nC.r*.35+nB.r*.25)*uWet*keras,w2=uWet*keras;/* lapisan tipis merata, lalu genangan dangkal di bagian cekung */gR=mix(gR,mix(.52,.16,pl),w2);alb*=mix(1.,.72,pl);gN=normalize(mix(gN,gn,pl*.85));gSp=mix(gSp,mix(.30,.38,pl),w2);}
    diffuseColor.rgb=alb;`,
    roughnessmap_fragment:'float roughnessFactor=clamp(gR,.05,1.);',lights_fragment_maps:'#include <lights_fragment_maps>\nradiance*=gSp;',normal_fragment_maps:'normal=normalize((viewMatrix*vec4(gN,0.)).xyz);'}});
  m.side=T.FrontSide;this.mesh=new T.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.receiveShadow=true;this.mesh.renderOrder=2;this.mesh.castShadow=false;this.geo=g;this.fr=new T.Frustum();this.pm=new T.Matrix4();this.box=new T.Box3();this.k=2.3}
 update(cam){this.pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse.copy(cam.matrixWorld).invert());this.fr.setFromProjectionMatrix(this.pm);this.n=0;const cx=cam.position.x,cz=cam.position.z,W=this.W,k=this.k,/* di ladang petak tanah dibelah lebih rapat supaya guludan terbentuk */KL=4.4;
  const go=(x,z,s,l)=>{const h=W.h(x+s/2,z+s/2),e=s*.75+15;this.box.min.set(x,h-e,z);this.box.max.set(x+s,h+e,z+s);if(s<8000&&!this.fr.intersectsBox(this.box))return;
   const dx=Math.max(x-cx,0,cx-x-s),dz=Math.max(z-cz,0,cz-z-s),d=Math.hypot(dx,dz);
   if(l>0&&d<s*.5*k){const q=s/2;go(x,z,q,l-1);go(x+q,z,q,l-1);go(x,z+q,q,l-1);go(x+q,z+q,q,l-1)}
   else if(l<1&&l>-3&&W.adaLadang&&d<s*.5*KL&&W.adaLadang(x,z,s)){const q=s/2;go(x,z,q,l-1);go(x+q,z,q,l-1);go(x,z+q,q,l-1);go(x+q,z+q,q,l-1)}
   else if(this.n<this.max){this.data.set([x,z,s,s*(l<0?KL:k)],this.n*4);this.n++}};
  go(-16384,-16384,32768,11);{const d=this.data,k=[];for(let i=0;i<this.n;i++){const a=d.slice(i*4,i*4+4);a.q=Math.hypot(a[0]+a[2]/2-cx,a[1]+a[2]/2-cz)-a[2]*.7;k.push(a)}k.sort((a,b)=>a.q-b.q).forEach((a,i)=>d.set(a,i*4))}this.geo.instanceCount=this.n;this.att.needsUpdate=true}
}
export function makeWater(L,lv='high'){const g=new T.CircleGeometry(L.r*(L.natural?1:1.5),64);g.rotateX(-Math.PI/2);const m=new T.ShaderMaterial({uniforms:{...U,uY:{value:L.y},tRefl:{value:null},uRM:{value:new T.Matrix4()},uReflK:{value:0}},vertexShader:'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}',
 fragmentShader:`#define CAUS ${lv=='low'?3:lv=='medium'?4:5}\n#define RSTEP ${lv=='low'?18:30}\n`+COMMON+/*glsl*/`uniform sampler2D tSky,tAmb,tRefl;uniform mat4 uRM;uniform float uY,uReflK;varying vec3 w;vec2 skyUV(vec3 d){return vec2(atan(d.z,d.x)/6.2831853+.5,sqrt(clamp(asin(clamp(d.y,-1.,1.))/1.5707963,0.,1.)));}
  // kaustik: garis cahaya yang terfokus oleh permukaan air
  float caus(vec2 p){vec2 q=mod(p*.9,6.28318)-250.,i=q;float c=1.,t=uTime*.55;for(int n=0;n<CAUS;n++){float a=t*(1.-3.5/float(n+1));i=q+vec2(cos(a-i.x)+sin(a+i.y),sin(a-i.y)+cos(a+i.x));c+=1./length(vec2(q.x/(sin(i.x+a)/.005),q.y/(cos(i.y+a)/.005)));}c=1.17-pow(c/float(CAUS),1.4);return min(pow(abs(c),8.),3.);}
  vec2 wn(vec2 p,float s,float v){return(textureLod(tNoise,p*s+uTime*v*uWind.xy,0.).rg-.5);}
  void main(){float d=ht(w.xz);float dep=uY-d;if(dep<0.)discard;vec3 V=normalize(w-uCam);float cd=length(w-uCam);
   vec2 n2=wn(w.xz,.021,.006)*.10+wn(w.zx,.09,.016)*.10+wn(w.xz*mat2(.8,.6,-.6,.8),.31,.03)*.12*exp(-cd*.01);n2*=1./(1.+cd*.022);vec3 n=normalize(vec3(n2.x,1.,n2.y));vec3 R=reflect(V,n);R.y=abs(R.y)+.004;
   vec3 rc=textureLod(tSky,skyUV(R),0.).rgb;rc=min(rc,vec3(6.));float t=3.;vec3 amb=textureLod(tAmb,vec2(.3,.9),0.).rgb;
   if(uReflK>.5){vec4 rp=uRM*vec4(w,1.);vec2 ru=rp.xy/rp.w+n2*vec2(.9,1.6);vec4 rf=textureLod(tRefl,clamp(ru,.002,.998),0.);float ra=clamp(rf.a,0.,1.);rc=rc*(1.-ra)+mix(rf.rgb,textureLod(tAmb,vec2(skyUV(R).x,.2),0.).rgb*ra,.18);}else
   for(int i=0;i<RSTEP;i++){vec3 q=w+R*t;vec4 mk=textureLod(tMask,nuv(q.xz),0.);float h=textureLod(tH,nuv(q.xz),0.).r+mk.g*9.;if(q.y<h){vec3 nn=textureLod(tN,nuv(q.xz),0.).xyz;nn=vec3(nn.x*2.-1.,nn.y,nn.z*2.-1.);vec3 al=mix(uGrass*.42,vec3(.035,.05,.02),mk.g);al=mix(al,vec3(.12),mk.b);float sh=worldSun(q);rc=al*(uSunCol*sh*max(0.,dot(nn,uSun))*.318+amb*1.9);rc=mix(rc,textureLod(tAmb,vec2(skyUV(R).x,.2),0.).rgb,1.-exp(-t*.00025));break;}t+=max(1.5+t*.07,(q.y-h)*.45);if(t>1600.)break;}
   float F=.02+.98*pow(1.-max(0.,dot(-V,n)),5.);vec3 ref=refract(V,n,.75);float pl=dep/max(.12,-ref.y);vec3 abs_=exp(-pl*vec3(.62,.21,.17));float sh=worldSun(w);vec3 li=uSunCol*sh*max(uSun.y,0.)*.318+amb*2.2;
   vec3 bed=vec3(.17,.14,.09)*(.6+.8*textureLod(tNoise,(w.xz+ref.xz*pl)*.11,0.).g);vec3 cau=vec3(1.)+(caus(w.xz+ref.xz*pl)-.22)*vec3(.9,1.,1.05)*1.5*uFx.z*sh*smoothstep(0.,.35,dep)*exp(-dep*.22)*exp(-cd*.012);
   vec3 body=bed*li*abs_*cau+vec3(.004,.026,.026)*li*(1.-abs_);vec3 H=normalize(uSun-V);float sp=pow(max(dot(n,H),0.),900.)*18.*sh;
   vec3 c=mix(body,rc,F)+uSunCol*sp*F*4.;float fo=smoothstep(.16,.0,dep)*smoothstep(.35,.7,textureLod(tNoise,w.xz*.35+uTime*.01,0.).r+.15);c=mix(c,li*.75,fo*.35);
   gl_FragColor=vec4(c,1.);}`});
 const me=new T.Mesh(g,m);me.position.set(L.x,L.y,L.z);return me}
