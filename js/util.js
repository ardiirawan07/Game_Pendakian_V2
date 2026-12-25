export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// Gradient noise 2D, kira-kira -1..1
const P=new Uint8Array(512),G=new Float32Array(512);
{const r=rng(1337),p=[...Array(256).keys()];for(let i=255;i>0;i--){const j=r()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}
for(let i=0;i<512;i++)P[i]=p[i&255];for(let i=0;i<256;i++){const a=i/256*Math.PI*2;G[i*2]=Math.cos(a);G[i*2+1]=Math.sin(a)}}
export function noise(x,y){const xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,X=xi&255,Y=yi&255;
const u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);
const a=P[P[X]+Y]*2,b=P[P[X+1]+Y]*2,c=P[P[X]+Y+1]*2,d=P[P[X+1]+Y+1]*2;
const n0=G[a]*fx+G[a+1]*fy,n1=G[b]*(fx-1)+G[b+1]*fy,n2=G[c]*fx+G[c+1]*(fy-1),n3=G[d]*(fx-1)+G[d+1]*(fy-1);
return(n0+(n1-n0)*u+(n2+(n3-n2)*u-n0-(n1-n0)*u)*v)*1.45}
export function fbm(x,y,o=5,g=.5){let s=0,a=1,n=0;for(let i=0;i<o;i++){s+=a*noise(x,y);n+=a;a*=g;const t=x*1.6+y*1.2;y=y*1.6-x*1.2+7.3;x=t+3.1}return s/n}
export function ridged(x,y,o=5){let s=0,a=1,n=0,p=1;for(let i=0;i<o;i++){let v=1-Math.abs(noise(x,y));v*=v;s+=a*v*p;p=v;n+=a;a*=.5;const t=x*1.6+y*1.2;y=y*1.6-x*1.2+5.7;x=t+1.9}return s/n}
export const tick=()=>new Promise(r=>setTimeout(r,0));
// Unduhan yang gagal sesaat dicoba lagi sebelum menyerah
export async function retry(f,n=4){for(let i=1;;i++)try{return await f()}catch(e){if(i>=n)throw e;console.warn('Coba lagi:',e?.message||e);await new Promise(r=>setTimeout(r,350*i*i))}}
export const loadBitmap=u=>retry(async()=>{const r=await fetch(u);if(!r.ok)throw new Error(`${u} (${r.status})`);return createImageBitmap(await r.blob())});

// Layar sentuh selalu horizontal. Saat perangkat tegak, CSS memutar seluruh halaman 90 derajat; view memberi ukuran dan arah yang sudah diputar.
const rotQ=globalThis.matchMedia?.('(pointer:coarse) and (orientation:portrait)')||{matches:false};
export const view={get rot(){return rotQ.matches},get w(){return rotQ.matches?innerHeight:innerWidth},get h(){return rotQ.matches?innerWidth:innerHeight},vec:(x,y)=>rotQ.matches?[y,-x]:[x,y]};
