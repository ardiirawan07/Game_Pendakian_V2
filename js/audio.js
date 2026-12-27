// Semua suara disintesis langsung (tanpa berkas audio)
import {clamp} from './util.js';
export class Sound{constructor(){this.on=true}
 start(){if(this.c){this.c.resume();return}const c=this.c=new (window.AudioContext||window.webkitAudioContext)();this.out=c.createGain();this.out.gain.value=this.on?.8:0;const cp=c.createDynamicsCompressor();this.out.connect(cp).connect(c.destination);const b=this.nb=c.createBuffer(1,c.sampleRate*3,c.sampleRate),d=b.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){const w=Math.random()*2-1;l=(l+.03*w)/1.03;d[i]=w*.35+l*4}
  const loop=(type,f,q)=>{const s=c.createBufferSource();s.buffer=b;s.loop=true;s.playbackRate.value=.8+Math.random()*.3;const fl=c.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(this.out);s.start();return{g,fl}};this.wind=loop('bandpass',320,.7);this.wind2=loop('bandpass',900,3);this.rain=loop('highpass',2600,.4);this.leaf=loop('bandpass',3600,.6);this.roof=loop('bandpass',620,.6);this.brush=loop('bandpass',2900,.8);this.pan1=loop('bandpass',2300,.9);this.pan2=loop('bandpass',640,1.6);this.api=loop('bandpass',480,.8);this.nt=0;this.ni=0;this.nd=0;this.nf=0;this.next=0;this.cr=0}
 toggle(){this.on=!this.on;if(this.out)this.out.gain.setTargetAtTime(this.on?.8:0,this.c.currentTime,.1);return this.on}
 update(t,s){if(!this.c)return;const n=this.c.currentTime,g=(a,v)=>a.gain.setTargetAtTime(v,n,.5);const gu=.6+.4*Math.sin(t*.37)*Math.sin(t*.83+1);g(this.wind.g,(.05+.26*s.alt+.5*s.gust)*gu);this.wind.fl.frequency.setTargetAtTime(260+gu*260+s.gust*300,n,.6);g(this.wind2.g,(.012+.05*s.alt+.18*s.gust)*gu);g(this.rain.g,s.rain*(s.roof?.07:.16));g(this.roof.g,s.rain*(s.roof?.55:0));g(this.leaf.g,(s.forest*.028+s.forest*s.breeze*.075)*gu);this.brush.g.gain.setTargetAtTime(s.brush*.22,n,.06);g(this.api.g,s.fire*.10);{const v=(s.pancur||0)**1.6;this.pan1.g.gain.setTargetAtTime(v*.050,n,.25);this.pan2.g.gain.setTargetAtTime(v*.060,n,.25);if(v>.03&&Math.random()<.30){const f=420+Math.random()*900;this.tone(f,f*(1.25+Math.random()*.5),.03+Math.random()*.05,.020*v,'sine',Math.random()*.02,Math.random()*.5-.25)}}if(s.fire>.2&&Math.random()<.05)this.noise(1800+Math.random()*2500,.03,.10*s.fire,'bandpass');this.fauna(t,s);
  if(t>this.next){this.next=t+1.2+Math.random()*5;if(s.day>.3&&s.rain<.2&&Math.random()<.25+s.forest)this.bird()}if(t>this.cr){this.cr=t+.55+Math.random()*.3;if(s.day<.25&&s.alt<.75&&s.rain<.2)this.cricket()}}
 // satwa sesuai tempat, waktu, dan cuaca
 fauna(t,s){const R=Math.random;if(t>this.ni){this.ni=t+7+R()*13;const p=R()*1.6-.8;if(s.rain>.45&&R()<.5)this.thunder();else if(s.rain>.25)return;else if(s.day<.25){if(s.forest>.2&&R()<.55)this.owl(p);else if(s.alt<.6)this.gecko(p)}else if(s.forest>.25){const q=R();q<.34?this.dove(p):q<.58?this.monkey(p):q<.8?this.woodpecker(p):this.gibbon(p)}else if(s.alt>.45&&R()<.5)this.eagle(p);else this.dove(p)}
  if(t>this.nt){this.nt=t+.11;/* tonggeret di hutan siang dan senja */const c=s.forest*(s.day>.25?1:0)*(1-s.rain*1.6)*Math.max(0,Math.sin(t*.13)*.6+.35);if(c>.08)this.noise(5200+400*Math.sin(t*.13),.07,.030*c,'bandpass')}
  if(t>this.nf){this.nf=t+.35+R()*.7;if(s.wet>.35&&s.rain<.75&&s.alt<.6&&(s.day<.5||s.lake))this.frog(R()*1.6-.8)}
  if(t>this.nd){this.nd=t+9+R()*14;if(s.camp&&s.time>4.4&&s.time<8.5)this.rooster(R()-.5)}}
 kokok(){if(!this.c)return;for(let k=0;k<5;k++)this.tone(620+Math.random()*160,430,.07,.035,'sawtooth',k*.12);for(let k=0;k<7;k++)this.noise(700+Math.random()*500,.05,.16,'bandpass',.05+k*.065)}
 gaok(p){if(!this.c)return;for(let k=0;k<3;k++){this.tone(640,470,.24,.030,'sawtooth',k*.36,p);this.noise(1500,.22,.05,'bandpass',k*.36)}for(let k=0;k<6;k++)this.noise(520,.07,.16,'bandpass',.1+k*.12)}
 owl(p){for(const[a,d]of[[0,.22],[.42,.16],[.66,.55]])this.tone(395,360,d,.045,'sine',a,p)}
 dove(p){for(let k=0;k<3;k++){this.tone(560,690,.13,.022,'sine',k*.95,p);this.tone(640,600,.16,.024,'sine',k*.95+.17,p);this.tone(590,520,.24,.022,'sine',k*.95+.36,p)}}
 gecko(p){for(let k=0;k<4;k++){this.tone(520,300,.08,.028,'square',k*.62,p);this.tone(330,250,.13,.022,'square',k*.62+.16,p)}}
 monkey(p){for(let k=0;k<5+Math.random()*4;k++)this.tone(900+Math.random()*300,1500-Math.random()*400,.07,.014,'sawtooth',k*.15+Math.random()*.04,p)}
 gibbon(p){for(let k=0;k<6;k++)this.tone(520+k*45,900+k*85,.42-.03*k,.016+.002*k,'sine',k*.55-(k*k)*.02,p)}
 woodpecker(p){for(let k=0;k<13;k++)this.noise(1300,.028,.07*(1-k*.05),'bandpass',k*.052)}
 eagle(p){this.tone(2900,2100,.75,.016,'sawtooth',0,p);this.tone(2700,1900,.9,.012,'sawtooth',1.0,p)}
 frog(p){const f=170+Math.random()*130;for(let k=0;k<4;k++)this.tone(f,f*1.25,.045,.022,'square',k*.06,p)}
 rooster(p){for(const[a,b,d,t]of[[500,760,.16,0],[760,720,.14,.2],[700,980,.22,.38],[980,560,.75,.62]])this.tone(a,b,d,.016,'sawtooth',t,p)}
 thunder(){const v=.25+Math.random()*.35;this.noise(170,2.9,v);this.noise(90,2.9,v*1.3,'lowpass',.5+Math.random()*.7)}
 splash(run){this.noise(1500,.16,run?.42:.26,'bandpass');this.noise(4200,.13,run?.16:.09,'highpass',.03);this.c&&this.tone(320,720,.07,.03,'sine',.05)}
 rustle(v=1){for(let i=0;i<4;i++)this.noise(2600+Math.random()*1900,.10+Math.random()*.12,.16*v,'bandpass',i*.07+Math.random()*.04)}
 trunk(){this.noise(210,.16,.6);this.c&&this.tone(130,75,.13,.18);this.rustle(1.2)}
 rock(v){this.noise(320,.16,.55*v);this.noise(1500,.05,.2*v,'bandpass')}rumble(){this.noise(120,2.6,.75);this.noise(420,1.8,.16,'lowpass',.3)}
 tone(f0,f1,d,v,ty='sine',at=0,pan=0){const c=this.c,o=c.createOscillator(),g=c.createGain(),p=c.createStereoPanner(),n=c.currentTime+at;o.type=ty;o.frequency.setValueAtTime(f0,n);o.frequency.exponentialRampToValueAtTime(f1,n+d);g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v,n+d*.2);g.gain.exponentialRampToValueAtTime(1e-4,n+d);p.pan.value=pan;o.connect(g).connect(p).connect(this.out);o.start(n);o.stop(n+d+.02)}
 bird(){const k=Math.random()*3|0,p=Math.random()*1.6-.8,v=.012+Math.random()*.03,f=2200+Math.random()*2200;if(k==0)for(let i=0;i<4+Math.random()*4;i++)this.tone(f*(1+.2*Math.random()),f*1.35,.07,v,'sine',i*.11,p);else if(k==1){this.tone(f*.7,f*.95,.28,v,'sine',0,p);this.tone(f*.95,f*.6,.36,v,'sine',.3,p)}else for(let i=0;i<9;i++)this.tone(f*1.2,f*1.05,.035,v*.8,'triangle',i*.055,p)}
 cricket(){const p=Math.random()*1.4-.7;for(let i=0;i<3;i++)this.tone(4300,4260,.04,.008,'sine',i*.06,p)}
 noise(f,d,v,ty='lowpass',at=0){if(!this.c)return;const c=this.c,s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain(),n=c.currentTime+at;s.buffer=this.nb;fl.type=ty;fl.frequency.value=f;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(1e-4,n+d);s.connect(fl).connect(g).connect(this.out);s.start(n,Math.random()*2);s.stop(n+d)}
 step(k,run){const v=run?.34:.22;this.noise(k=='sand'?900:k=='wood'?420:650,k=='sand'?.2:.1,v*.8);this.noise(k=='grass'?2600:k=='wood'?700:1900,k=='sand'?.18:.07,v*(k=='rock'?.55:.32),'bandpass',.02);if(k=='wood')this.c&&this.tone(150,90,.1,.12)}
 zip(d=.8){for(let i=0;i<d*26;i++)this.noise(2100+i*70+Math.random()*300,.035,.13,'bandpass',i/26)}didih(v){this.noise(700+Math.random()*500,.09,.05*v,'bandpass');Math.random()<.4&&this.c&&this.tone(240+Math.random()*160,420,.05,.012*v)}
 // keramaian basecamp: gumam orang, gitar, dan ketukan mangkuk bakso
 ramai(v){if(!this.c)return;if(!this.gm){if(v<=0)return;const c=this.c,mk=(f,q)=>{const s=c.createBufferSource();s.buffer=this.nb;s.loop=true;s.playbackRate.value=.7+Math.random()*.4;const l=c.createBiquadFilter();l.type='bandpass';l.frequency.value=f;l.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(l).connect(g).connect(this.out);s.start();return{g,l}};this.gm=[mk(330,3.2),mk(560,4.5),mk(980,5)]}const n=this.c.currentTime,t=n*1.7;this.gm.forEach((o,i)=>{const a=Math.max(0,Math.sin(t*(2.1+i*.7)+i*2)*Math.sin(t*(.9+i*.31)+i)+.35);o.g.gain.setTargetAtTime(v*a*[.20,.15,.07][i],n,.09);o.l.frequency.setTargetAtTime([330,560,980][i]*(1+.12*Math.sin(t*(1.3+i))),n,.12)})}
 petik(k,v){if(!this.c)return;const A=[[196,247,294,392],[165,247,330,392],[131,262,330,392],[147,220,294,370]][(k>>2)%4],q=[0,2,1,3][k%4];this.tone(A[q],A[q]*.998,.95,.034*v,'triangle');this.tone(A[q]*2,A[q]*2,.40,.010*v,'sine');if(k%4==0)this.tone(A[0]/2,A[0]/2,1.2,.030*v,'triangle')}
 mangkuk(v){if(this.c)for(let i=0;i<5;i++)this.tone(2350+(i%2)*120,2300,.13,.028*v,'sine',.35+i*.21)}
 ui(){this.c&&(this.noise(1800,.05,.12,'bandpass'),this.tone(420,300,.06,.05,'triangle'))}
 // makan dan minum
 tutup(){for(let i=0;i<5;i++)this.noise(3400+i*260,.018,.10,'bandpass',i*.075)}teguk(){if(!this.c)return;for(let i=0;i<2;i++){this.tone(210+Math.random()*30,120,.10,.10,'sine',i*.27+.05);this.tone(430,780,.05,.022,'sine',i*.27+.14)}this.noise(1100,.30,.035,'bandpass')}
 lega(){this.noise(1500,.42,.05,'bandpass');this.noise(700,.35,.04,'bandpass',.05)}seruput(){this.noise(2600,.34,.07,'bandpass');this.noise(4200,.26,.035,'bandpass',.05);this.c&&this.tone(200,130,.09,.06,'sine',.48)}
 kresek(v=1,f=4200){for(let i=0;i<11;i++)this.noise(f*(.7+Math.random()*.8),.02+Math.random()*.04,(.05+Math.random()*.09)*v,'bandpass',i*.036+Math.random()*.03)}
 kunyah(at=0,rn){this.noise(rn?2900:1500,.07,rn?.16:.08,'bandpass',at);if(rn)this.noise(4300,.05,.09,'bandpass',at+.03);for(let i=0;i<3;i++){this.noise(rn?1900:900,.07,rn?.07:.045,'bandpass',at+.22+i*.24+Math.random()*.03)}}
 kletak(v){this.noise(1250,.07,.24*v,'bandpass');this.c&&this.tone(620+Math.random()*120,380,.06,.05*v,'triangle')}
 isiBotol(d){if(!this.c)return;for(let i=0;i<d*24;i++){const q=i/(d*24);this.noise(700+q*q*2300+Math.random()*200,.07,.075,'bandpass',i/24);if(Math.random()<.4)this.tone(300+q*700,420+q*900,.04,.018,'sine',i/24)}}thud(){this.noise(260,.25,.7)}
 win(){if(this.c)[392,523,659,784].forEach((f,i)=>{this.tone(f,f,1.4,.06,'triangle',i*.17);this.tone(f*2,f*2,.9,.02,'sine',i*.17)})}
 // efek suara transformasi armor & pendorong repulsor gaya Iron Man: servo pengunci pelat, faceplate clamp, charge-up, dengung plasma & jet dinamis, sonic boost, & power-down
 repulsorOn(){if(!this.c)return;
  // klik servo mekanis & hentakan logam saat tiap part armor mengunci satu per satu (sepatu -> paha -> pinggul -> dada -> bahu -> gauntlet -> helm)
  for(const[t,f1,f2]of[[.28,460,820],[.40,510,890],[.56,590,1020],[.74,660,1140],[.89,760,1320],[1.06,860,1440],[1.24,960,1560],[1.39,1220,420]]){
   this.tone(f1,f2,.065,.046,'square',t);this.noise(2000+f1,.045,.072,'bandpass',t);
   this.tone(170,62,.075,.055,'triangle',t+.01);
  }
  // dentuman kunci helm + nyala Arc Reactor & repulsor
  this.tone(195,58,.16,.13,'triangle',1.39);
  this.tone(210,1480,.55,.085,'sine',.86);this.tone(420,2960,.48,.038,'triangle',.88);this.tone(115,620,.44,.045,'sawtooth',.86);
  this.tone(145,44,.30,.16,'sine',1.02);this.noise(980,.40,.22,'bandpass',.95);this.noise(2400,.26,.10,'highpass',1.02)}
 repulsorOff(){if(!this.c)return;
  this.tone(1320,170,.42,.075,'sine',0);this.tone(660,88,.38,.045,'triangle',.02);this.noise(1600,.28,.09,'bandpass',0);
  // servo membuka helm & melepas part armor secara berurutan terbalik
  for(const[t,f1,f2]of[[.06,1180,640],[.22,980,540],[.42,820,440],[.64,660,360],[.84,520,270]]){
   this.tone(f1,f2,.06,.038,'square',t);this.noise(1800,.04,.06,'bandpass',t);
  }}
 repulsorBoost(){if(!this.c)return;
  this.tone(320,1750,.32,.075,'sine',0);this.tone(160,820,.26,.042,'sawtooth',0);this.tone(130,42,.24,.15,'sine',.03);
  this.noise(1400,.42,.26,'bandpass',.02);this.noise(3400,.28,.11,'highpass',.04)}
 fly(on,move=0,boost=0,vert=0){if(!this.c)return;const c=this.c,n=c.currentTime;
  if(!this.fl){if(!on)return;
   // 1) dengung plasma arc-reactor (sawtooth + triangle melewati bandpass resonan)
   const o1=c.createOscillator(),o2=c.createOscillator(),hf=c.createBiquadFilter(),hg=c.createGain();
   o1.type='sawtooth';o2.type='triangle';o1.frequency.value=128;o2.frequency.value=192;
   hf.type='bandpass';hf.frequency.value=320;hf.Q.value=3.2;hg.gain.value=0;
   o1.connect(hf);o2.connect(hf);hf.connect(hg).connect(this.out);o1.start();o2.start();
   // 2) desing turbin ion frekuensi tinggi
   const o3=c.createOscillator(),tg=c.createGain();
   o3.type='sine';o3.frequency.value=640;tg.gain.value=0;o3.connect(tg).connect(this.out);o3.start();
   // 3) deru jet supersonik (bandpass noise) & 4) getaran sub-bass pendorong (lowpass noise)
   const mkN=(ty,f,q)=>{const s=c.createBufferSource();s.buffer=this.nb;s.loop=true;const fl=c.createBiquadFilter();fl.type=ty;fl.frequency.value=f;fl.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(fl).connect(g).connect(this.out);s.start();return{fl,g}};
   const jet=mkN('bandpass',620,.85),sub=mkN('lowpass',150,.7);
   this.fl={o1,o2,o3,hf,hg,tg,jet,sub,wasBoost:false};
  }
  const f=this.fl;
  if(!on){
   f.hg.gain.setTargetAtTime(0,n,.11);f.tg.gain.setTargetAtTime(0,n,.10);
   f.jet.g.gain.setTargetAtTime(0,n,.12);f.sub.g.gain.setTargetAtTime(0,n,.12);
   f.wasBoost=false;return;
  }
  const m=clamp(move),b=clamp(boost),v=clamp(Math.abs(vert));
  const pwr=.35+m*.45+b*.65+v*.22;
  if(b>.55&&!f.wasBoost){f.wasBoost=true;this.repulsorBoost()}else if(b<.2)f.wasBoost=false;
  const f1=118+m*58+b*95+v*24,f3=580+m*360+b*680+v*160;
  f.o1.frequency.setTargetAtTime(f1,n,.08);f.o2.frequency.setTargetAtTime(f1*1.503,n,.08);
  f.hf.frequency.setTargetAtTime(280+m*220+b*420+v*110,n,.09);
  f.hg.gain.setTargetAtTime(.058+pwr*.048,n,.09);
  f.o3.frequency.setTargetAtTime(f3,n,.08);f.tg.gain.setTargetAtTime(.014+m*.014+b*.026+v*.010,n,.09);
  f.jet.fl.frequency.setTargetAtTime(480+m*680+b*1050+v*240,n,.08);
  f.jet.g.gain.setTargetAtTime(.085+m*.14+b*.24+v*.06,n,.09);
  f.sub.fl.frequency.setTargetAtTime(125+m*55+b*90,n,.10);
  f.sub.g.gain.setTargetAtTime(.11+m*.12+b*.18+v*.05,n,.10);
 }
}
