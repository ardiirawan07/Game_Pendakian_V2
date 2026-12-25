// Worklet mikrofon: turunkan ke 16 kHz dan kirim potongan 40 ms
registerProcessor('mic',class extends AudioWorkletProcessor{constructor(){super();this.k=sampleRate/16000;this.p=0;this.l=0;this.b=new Float32Array(640);this.n=0}
 process(i){const x=i[0]?.[0];if(!x)return true;while(this.p<x.length){const j=Math.floor(this.p),f=this.p-j,a=j?x[j-1]:this.l;this.b[this.n++]=a+(x[j]-a)*f;if(this.n==640){this.port.postMessage(this.b);this.n=0}this.p+=this.k}this.p-=x.length;this.l=x[x.length-1];return true}});
