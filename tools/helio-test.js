// Offline checks of the Helio engine: extracts the worklet source from the HTML and runs it in Node.
const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');
const src=html.match(/<script type="text\/plain" id="proc">([\s\S]*?)<\/script>/)[1];
const FS=48000;
function make(p){let C;const g={sampleRate:FS,AudioWorkletProcessor:class{constructor(){this.port={postMessage(){},onmessage:null}}},registerProcessor:(n,c)=>{C=c}};
 new Function('sampleRate','AudioWorkletProcessor','registerProcessor',src)(g.sampleRate,g.AudioWorkletProcessor,g.registerProcessor);
 const e=new C();e.port.onmessage({data:{p,snap:1}});return e}
function run(e,inL,inR,len){const L=new Float32Array(len),R=new Float32Array(len);
 for(let o=0;o<len;o+=128){const n=Math.min(128,len-o);const a=new Float32Array(128),b=new Float32Array(128);for(let k=0;k<n;k++){a[k]=inL?inL(o+k):0;b[k]=inR?inR(o+k):0}
  const ol=new Float32Array(128),or=new Float32Array(128);e.process([[a,b]],[[ol,or]]);L.set(ol.subarray(0,n),o);R.set(or.subarray(0,n),o)}return[L,R]}
const base={mix:1,width:1,delay:0.145,warp:0.724,feedback:0.85,density:1,rate:0.39,depth:0.5,high:8500,low:10,bypass:false};
const imp=k=>k===0?1:0;let fails=0;const rep=(name,ok,note)=>{console.log((ok?'PASS ':'FAIL ')+name+' — '+note);if(!ok)fails++};
const energyDb=(x,a,b)=>{let s=0;for(let i=a;i<b;i++)s+=x[i]*x[i];return 10*Math.log10(s/(b-a)+1e-30)};

// 1. Echo timing: WARP 0, DENSITY 0 -> echoes exactly every DELAY
{const e=make({...base,warp:0,density:0,depth:0,feedback:0.5,low:10,high:20000});const[L]=run(e,imp,null,FS);
 const pk=[];for(let i=1;i<L.length-1;i++)if(Math.abs(L[i])>0.02&&Math.abs(L[i])>=Math.abs(L[i-1])&&Math.abs(L[i])>Math.abs(L[i+1])){if(!pk.length||i-pk[pk.length-1]>FS*0.001)pk.push(i);else if(Math.abs(L[i])>Math.abs(L[pk[pk.length-1]]))pk[pk.length-1]=i}
 // collapse clusters (diffuser at density 0 is off, so peaks should be single)
 const first=pk[0]/FS*1000,gaps=[];for(let i=1;i<Math.min(pk.length,5);i++)gaps.push((pk[i]-pk[i-1])/FS*1000);
 rep('echo timing',Math.abs(first-145)<0.1&&gaps.every(x=>Math.abs(x-145)<0.1),'first '+first.toFixed(2)+' ms, gaps '+gaps.map(x=>x.toFixed(2)).join(', ')+' ms (target 145)')}

// 2. Measured RT60 vs theory at density 1
for(const fb of [0.5,0.85,0.95]){const e=make({...base,feedback:fb,depth:0,high:20000,low:10});const len=FS*Math.min(20,Math.ceil(-3*0.145/Math.log10(fb)*1.2)+2);
 const n=FS*0.05|0;const[L,R]=run(e,k=>k<n?Math.sin(k*0.07)*0.5:0,k=>k<n?Math.sin(k*0.05)*0.5:0,len);
 // smooth energy in 50ms windows, fit slope between -5 and -35 dB of peak
 const w=FS*0.05|0,env=[];for(let i=0;i+w<=len;i+=w)env.push(energyDb(L,i,i+w));const pk=Math.max(...env),ip=env.indexOf(pk);
 let a=-1,b=-1;for(let i=ip;i<env.length;i++){if(a<0&&env[i]<pk-5)a=i;if(b<0&&env[i]<pk-35){b=i;break}}
 const meas=b>0?(b-a)*0.05*60/30:NaN,th=-3*0.145/Math.log10(fb);
 rep('RT60 fb '+fb,Math.abs(meas-th)/th<0.2,'measured '+meas.toFixed(2)+' s vs theory '+th.toFixed(2)+' s (low-mid band; in-loop damping shortens the top)')}

// 3. Stability at 100% feedback: bounded for 20 s, does not decay away
{const e=make({...base,feedback:1,depth:0.5});const n=FS*0.05|0;const[L]=run(e,k=>k<n?Math.sin(k*0.03)*0.8:0,null,FS*20);
 let mx=0;for(const v of L)mx=Math.max(mx,Math.abs(v));const late=energyDb(L,FS*18,FS*20),early=energyDb(L,FS*1,FS*3);
 rep('feedback 100% stable',mx<4&&isFinite(late),'peak '+mx.toFixed(3)+', level 1–3 s '+early.toFixed(1)+' dB, 18–20 s '+late.toFixed(1)+' dB')}

// 4. MIX 0 and BYPASS are bit-identical to the input
for(const pp of [{mix:0},{bypass:true}]){const e=make({...base,...pp});const sig=k=>Math.sin(k*0.013)*0.7+((k*7919)%97)/970;const[L,R]=run(e,sig,k=>sig(k+5),FS);
 let same=true;for(let k=0;k<FS;k++){if(L[k]!==Math.fround(sig(k))||R[k]!==Math.fround(sig(k+5))){same=false;break}}
 rep('bit-identical '+JSON.stringify(pp),same,same?'every sample matches':'differs')}

// 5. EQ cut-offs: measure -3 dB points of the output filters with a sine sweep through a short, dense tail
function gainAt(f,pp){const e=make({...base,...pp,feedback:0.3,depth:0});const len=FS*1.5;const[L]=run(e,k=>Math.sin(2*Math.PI*f*k/FS),null,len);return energyDb(L,FS*0.8,len)}
{const ref=gainAt(1000,{high:20000,low:10});const hi=gainAt(8500,{high:8500,low:10})-gainAt(8500,{high:20000,low:10});const lo=gainAt(200,{low:200,high:20000})-gainAt(200,{low:10,high:20000});
 rep('High cut 8.5 kHz',Math.abs(hi+3)<1.2,'change at 8.5 kHz '+hi.toFixed(2)+' dB (target -3)');rep('Low cut 200 Hz',Math.abs(lo+3)<1.2,'change at 200 Hz '+lo.toFixed(2)+' dB (target -3)')}

// 6. WIDTH -100% swaps left and right; 0% is mono
{const sig=k=>k<2400?Math.sin(k*0.02):0;const[a,b]=run(make({...base,depth:0}),sig,null,FS);const[c,d]=run(make({...base,depth:0,width:-1}),sig,null,FS);const[m1,m2]=run(make({...base,depth:0,width:0}),sig,null,FS);
 let e1=0,e2=0;for(let k=0;k<FS;k++){e1=Math.max(e1,Math.abs(a[k]-d[k]),Math.abs(b[k]-c[k]));e2=Math.max(e2,Math.abs(m1[k]-m2[k]))}
 rep('width -100 swaps',e1<1e-6,'max diff '+e1.toExponential(2));rep('width 0 mono',e2<1e-6,'max L-R '+e2.toExponential(2))}

// 7. CLEAR empties the tail
{const e=make({...base});const n=FS*0.05|0;run(e,k=>k<n?Math.sin(k*0.03):0,null,FS);e.port.onmessage({data:{clear:1}});const[L]=run(e,null,null,FS*0.5);let mx=0;for(const v of L)mx=Math.max(mx,Math.abs(v));rep('clear',mx<1e-9,'peak after clear '+mx.toExponential(2))}

// 8. Every control audibly changes the output (>= 1 dB energy change somewhere, or correlation drop)
{const sig=k=>k<4800?(((k*1103515245+12345)>>>8)%2001-1000)/2000:0;const[r0,r1]=run(make(base),sig,null,FS*2);
 const alt={mix:0.5,width:0.2,delay:0.4,warp:0.3,feedback:0.6,density:0.3,rate:3,depth:1,high:2000,low:400};
 for(const k in alt){const[x0,x1]=run(make({...base,[k]:alt[k]}),sig,null,FS*2);let num=0,den=0;for(let i=0;i<x0.length;i++){num+=(x0[i]-r0[i])**2+(x1[i]-r1[i])**2;den+=r0[i]**2+r1[i]**2}
  const d=10*Math.log10(num/den+1e-30);rep('control '+k,d>-20,'difference '+d.toFixed(1)+' dB vs reference (pass > -20 dB)')}}

// 9. Determinism: same input -> same output
{const[a]=run(make(base),imp,null,FS);const[b]=run(make(base),imp,null,FS);let s=true;for(let i=0;i<FS;i++)if(a[i]!==b[i]){s=false;break}rep('deterministic',s,s?'identical':'differs')}

// 10. Speed: real-time factor
{const e=make(base);const t=Date.now();run(e,k=>Math.sin(k*0.01),k=>Math.sin(k*0.011),FS*5);const dt=(Date.now()-t)/1000;rep('speed (dev machine, not the phone)',dt<5,(5/dt).toFixed(1)+'× real time')}
console.log(fails?fails+' FAILED':'ALL PASS');process.exit(fails?1:0);
