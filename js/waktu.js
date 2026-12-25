// Jam permainan. Siang berjalan 34x waktu nyata, malam (18.00 sampai 05.30) lebih lambat sehingga terasa panjang.
// Dipakai bersama oleh permainan dan server room, jadi hasilnya selalu sama.
export const PAGI=5.5,SORE=18,SIANG=34/3600,MALAM=20/3600,HARI=(SORE-PAGI)/SIANG+(24-SORE+PAGI)/MALAM;
export const malam=h=>{const c=((h%24)+24)%24;return c>=SORE||c<PAGI};
export const laju=h=>malam(h)?MALAM:SIANG;
// majukan jam h selama s detik nyata
export function maju(h,s){if(!(s>0))return h;const d=Math.floor(s/HARI);h+=d*24;s-=d*HARI;for(let i=0;i<6;i++){const c=h%24,n=malam(h),e=n?(c<PAGI?PAGI:24+PAGI):SORE,r=n?MALAM:SIANG,q=(e-c)/r;if(s<=q)return h+s*r;h+=e-c+1e-7;s-=q}return h}
// lama tidur sampai fajar; 0 bila masih siang
export const BANGUN=5.25;
export const sampaiPagi=h=>{const c=((h%24)+24)%24;return c>=17?24+BANGUN-c:c<BANGUN-.4?BANGUN-c:0};
