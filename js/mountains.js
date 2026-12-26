import {fbm,ridged,noise,smooth,lerp,clamp} from './util.js';
const hyp=Math.hypot;
// Kerucut gunung api berlereng cekung dengan alur air (barranco) yang memancar dari puncak
function cone(x,z,cx,cz,H,R,g=.16,s=1,round=.09){
  const dx=x-cx,dz=z-cz,r0=hyp(dx,dz);if(r0>R*6)return 0;const k=R*round,r=Math.sqrt(r0*r0+k*k)-k;
  const ux=dx/(r0+1e-3),uz=dz/(r0+1e-3),t=r/R;
  const w=noise(ux*2+s,uz*2+t*.6)*.35;
  const gl=ridged(ux*3.2+s*7+w,uz*3.2+w+t*.25,3)*.65+ridged(ux*8+s,uz*8+t*.5+w,2)*.35;
  return H*Math.exp(-t*1.25)*(1+(gl-.55)*g*2*smooth(.05,.7,t))}
const low=(x,z)=>-120*smooth(1500,5200,hyp(x,z))+fbm(x*.00035,z*.00035,5)*190*smooth(1200,4200,hyp(x,z));
export const MOUNTAINS=[
{id:'prau',name:'Prau',route:'Patakbanteng',place:'Wonosobo, Jawa Tengah',start:1780,summit:2565,km:5.8,level:'Menantang',diff:1,seed:11,
 desc:'Tanjakan hutan yang rapat, lalu padang sabana bergelombang. Dari puncak, Sindoro dan Sumbing berdiri di atas lautan awan.',
 grass:[.235,.30,.115],dry:.35,dark:.0,cloud:-.30,look:[.2,1],flower:1,
 macro(x,z){const zz=z+noise(x*.0016,3)*170+noise(x*.005,9)*45;
  let h=335*(1-smooth(60,1330,zz))*(1-.55*smooth(-700,-2100,z))*(1-.8*smooth(1500,4200,Math.abs(x)));
  h+=(ridged(x*.0021+4,z*.0011,4)-.5)*95*smooth(1500,700,z)*smooth(-50,420,z);
  h+=fbm(x*.0036,z*.0036,3)*46*smooth(420,60,z)*smooth(2600,900,hyp(x,z))+fbm(x*.0085+9,z*.0085,2)*9;
  h+=cone(x,z,-60,-250,34,170,0);
  return h+low(x,z)+cone(x,z,-2700,6100,1500,1750,.2,3)+cone(x,z,2100,8800,1650,1950,.2,5)+cone(x,z,-9800,1500,900,1900,.2,8)/* Merbabu, Merapi, Lawu, dan Slamet di kejauhan */+cone(x,z,7400,12400,1500,1750,.2,11)+cone(x,z,10600,13600,1450,1350,.24,12)+cone(x,z,15800,7200,1150,2100,.18,13)+cone(x,z,-14800,-4200,1500,2000,.18,14)},
 way:[[80,1190],[-50,1020],[60,880],[-60,750],[60,620],[-30,500],[50,380],[10,250],[70,110],[-40,0],[10,-120],[-60,-250]],
 pos:[[0,'Basecamp Patakbanteng','base'],[2,'Pos 1 Sikut Dewo','pos'],[4,'Pos 2 Canggal Walangan','pos'],[6,'Pos 3 Cacingan','pos'],[8.6,'Bukit Teletubbies','camp'],[11,'Puncak Prau','top']],
 springs:[4],logs:[1.4,2.7,3.5,4.6,5.5],bridge:3.1,forest:(x,z,h)=>smooth(140,330,z+noise(x*.01,z*.01)*110)*(.75+.5*noise(x*.006,z*.006)),
 sand:()=>0},
{id:'semeru',name:'Semeru',route:'Ranu Pani',place:'Lumajang, Jawa Timur',start:2100,summit:3676,km:35,level:'Ekstrem',diff:3,seed:23,
 desc:'Hutan cemara, danau Ranu Kumbolo, dan Tanjakan Cinta. Setelah itu, pasir vulkanik Mahameru yang merosot di setiap langkah.',
 grass:[.29,.31,.13],dry:.55,dark:1,cloud:-.42,look:[0,-1],flower:.6,smoke:[20,-715],
 lake:{x:-190,z:545,r:128,y:128},
 macro(x,z){let h=lerp(0,165,1-smooth(100,1350,z+noise(x*.002,1)*160))*(1-.7*smooth(1500,4200,hyp(x,z)));
  h+=(ridged(x*.0024,z*.0024+3,4)-.45)*105*smooth(150,420,hyp(x+190,z-545))*smooth(-120,240,z)*smooth(2600,1200,hyp(x,z))+fbm(x*.007,z*.007,3)*10;
  h+=smooth(420,250,Math.abs(z-395)+Math.abs(x+90)*.4)*20;
  {const q=hyp(x+190,(z-545)*1.05);h=lerp(130+q*.055+fbm(x*.008,z*.008,3)*7,h,smooth(150,470,q));}
  return h+cone(x,z,0,-655,560,430,.25,2,.05)+low(x,z)+cone(x,z,2600,2900,620,1500,.2,6)+cone(x,z,-3800,-1200,900,1500,.2,4)+cone(x,z,-8800,5600,1500,2600,.18,7)/* Arjuno, Welirang, Argopuro, dan Raung */+cone(x,z,-12200,-6800,1350,1600,.2,11)+cone(x,z,-14400,-4600,1150,1500,.22,12)+cone(x,z,11500,-5200,1100,1800,.2,13)+cone(x,z,15600,900,1350,2000,.18,14)},
 way:[[170,1230],[50,1080],[130,930],[20,790],[10,650],[-35,520],[-50,420],[-90,320],[-20,200],[50,80],[0,-50],[50,-170],[0,-280],[45,-370],[-25,-440],[30,-510],[-15,-570],[5,-650]],
 pos:[[0,'Ranu Pani','base'],[2,'Pos 1 Landengan Dowo','pos'],[3,'Pos 2 Watu Rejeng','pos'],[4.6,'Ranu Kumbolo','camp'],[7,'Tanjakan Cinta','pos'],[8.6,'Oro-oro Ombo','pos'],[11,'Kalimati','camp'],[14,'Batas Vegetasi','pos'],[17,'Puncak Mahameru','top']],
 direct:[[5.3,7]],springs:[4.6,10.6],logs:[.8,1.6,2.5,3.3,9.7,10.4],bridge:2.2,forest:(x,z,h)=>(smooth(620,760,z)+smooth(50,-10,z)*smooth(-330,-210,z)*.9+.16*smooth(330,560,hyp(x+90,z-300)))*(.8+.4*noise(x*.008,z*.008)),
 sand:(x,z,h)=>smooth(-250,-360,z+noise(x*.012,z*.012)*60)*smooth(900,520,hyp(x,z+655))},
{id:'rinjani',name:'Rinjani',route:'Sembalun',place:'Lombok Timur, NTB',start:1150,summit:3726,km:26.8,level:'Ekstrem',diff:3,seed:37,
 desc:'Sabana Sembalun yang terbuka, tujuh Bukit Penyesalan, lalu bibir kaldera dengan Danau Segara Anak jauh di bawah kaki.',
 grass:[.36,.33,.15],dry:.85,dark:.75,cloud:-.38,look:[-1,-.1],flower:.8,smoke:[-640,-690],
 lake:{x:-560,z:-650,r:430,y:236,natural:1},
 macro(x,z){const cx=-550,cz=-650,dx=x-cx,dz=z-cz,r=hyp(dx,dz),a=Math.atan2(dz,dx),R=520+noise(Math.cos(a)*1.7+3,Math.sin(a)*1.7)*70;
  const t=(r-R)/760,ux=dx/(r+1),uz=dz/(r+1),gl=ridged(ux*4+2,uz*4+t*.3,4);
  let o=430*Math.exp(-Math.max(0,t)*1.35)*(1+(gl-.55)*.42*smooth(.02,.5,t));
  if(r<R){const w=(R-r)/200;o=lerp(430,205,smooth(0,1,w))+(ridged(ux*9,uz*9+w*.4,3)-.5)*70*smooth(0,.35,w)*smooth(1.25,.6,w);}
  o+=cone(x,z,-30,-930,250,230,.14,4,.08)*smooth(330,560,r)+cone(x,z,-640,-690,150,115,.14,9);
  o*=1-.6*smooth(1800,4200,hyp(x,z));
  o+=(ridged(x*.0026,z*.0026,4)-.45)*70*smooth(620,950,r)*smooth(3000,1500,hyp(x,z))+fbm(x*.007,z*.007,3)*9*smooth(480,640,r);
  return o+low(x,z)+cone(x,z,7800,5200,900,2300,.2,1)+cone(x,z,-9500,2500,1500,2500,.18,3)/* Agung dan Batur di barat, Tambora di timur */+cone(x,z,-15200,-2600,1500,1750,.2,11)+cone(x,z,-14000,-6800,800,1500,.2,12)+cone(x,z,15400,-4200,1250,2300,.16,13)},
 way:[[430,1210],[330,1050],[385,890],[270,740],[310,570],[190,420],[230,270],[110,120],[70,-20],[-20,-130],[-60,-230],[-90,-330],[-45,-440],[-10,-560],[15,-680],[-10,-790],[-28,-920]],
 pos:[[0,'Gerbang Sembalun','base'],[2,'Pos 1 Pemantauan','pos'],[4,'Pos 2 Tengengean','pos'],[5.7,'Pos 3 Pada Balong','pos'],[8,'Bukit Penyesalan','pos'],[11.2,'Plawangan Sembalun','camp'],[14,'Punggungan Pasir','pos'],[16,'Puncak Rinjani','top']],
 springs:[4,11.2],logs:[2.6,6.5,7.3,8.5],bridge:3.4,forest:(x,z,h)=>smooth(230,110,z+noise(x*.01,z*.01)*90)*smooth(-420,-250,z)*smooth(560,640,hyp(x+550,z+650))*.75+.10*smooth(-300,100,z)*smooth(-.1,.5,noise(x*.006,z*.006)),
 sand:(x,z,h)=>smooth(330,190,hyp(x+30,z+930)+noise(x*.012,z*.012)*70)*.95}
];
// Patakbanteng: lereng di sekitar basecamp Prau dibentuk mengikuti desa aslinya. Dari halaman basecamp, gang turun ke Jalan Dieng
// dan rumah warga naik di sisi seberangnya. (a searah jalur, b ke kanan jalur)
export const PRAU={x:80,z:1190,u:[-.63941266,-.76886374]};
{const P=MOUNTAINS.find(m=>m.id=='prau'),m0=P.macro.bind(P),f0=P.forest.bind(P),n=[-PRAU.u[1],PRAU.u[0]],Y=m0(PRAU.x,PRAU.z);const ab=(x,z)=>{const dx=x-PRAU.x,dz=z-PRAU.z;return[dx*PRAU.u[0]+dz*PRAU.u[1],dx*n[0]+dz*n[1]]},W=(a,b)=>(1-smooth(.80,1.45,hyp((a+55)/140,(b-20)/205)))*(1-smooth(48,115,a));
 P.macro=(x,z)=>{const h=m0(x,z);if(Math.abs(x-PRAU.x)>520||Math.abs(z-PRAU.z)>520)return h;const[a,b]=ab(x,z),w=W(a,b);if(w<=0)return h;const s=-.407*a+.914*b,y=Y+(s>0?-.052*s:-.085*s*smooth(0,60,-s))+5.6*smooth(13,42,a)+.05*Math.max(0,a-42)+noise(x*.021,z*.021)*.8;return lerp(h,y,w)};
 P.forest=(x,z,h)=>{const f=f0(x,z,h);if(Math.abs(x-PRAU.x)>420||Math.abs(z-PRAU.z)>420)return f;const[a,b]=ab(x,z);return f*(1-(1-smooth(.62,1.0,hyp((a+50)/150,(b-20)/215)))*(1-smooth(60,95,a))*.93)}}
