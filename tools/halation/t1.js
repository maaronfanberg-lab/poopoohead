// identity with Umbra, tube physics against independent theory, osc aliasing, chords, riff, cpu
const fs=require('fs'),ld=f=>new Function(fs.readFileSync(__dirname+'/'+f,'utf8')+';return{makeEngine,LIST,IX}')();
const H=ld('engine.js'),U=ld('umbra-core.js'),sr=48000;
const PRE=new Function(fs.readFileSync(__dirname+'/../umbra-test/presets.js','utf8')+';return PRESETS')();
function run(E,set,ev,sec){const e=E.makeEngine(sr);for(const k in set){if(E.IX[k]==null)throw'no '+k;e.set(E.IX[k],set[k])}e.snap();const n=Math.ceil(sec*sr/32)*32,L=new Float32Array(n),R=new Float32Array(n);let j=0;ev=ev.slice().sort((a,b)=>a[0]-b[0]);for(let i=0;i<n;i+=32){while(j<ev.length&&ev[j][0]*sr<=i){const a=ev[j++];a[1]==='on'?e.noteOn(a[2],a[3]||.8):a[1]==='off'?e.noteOff(a[2]):a[1]==='latch'?e.setLatch(a[2]):e.set(E.IX[a[1]],a[2])}e.block(L,R,i)}return{L,R,e}}
const rms=(x,a,b)=>{let s=0;a=a*sr|0;b=b*sr|0;for(let i=a;i<b;i++)s+=x[i]*x[i];return Math.sqrt(s/(b-a))},db=x=>20*Math.log10(x+1e-12);
module.exports={H,U,run,rms,db,sr,PRE};
if(require.main!==module)return;
let fail=0;const ok=(n,c,m)=>{if(!c)fail++;console.log(c?'PASS':'FAIL',n,m||'')};
const same=(a,b)=>{for(let i=0;i<a.L.length;i++)if(a.L[i]!==b.L[i]||a.R[i]!==b.R[i])return i;return-1};
{let bad=0,N=0;const ev=[];for(let i=0;i<9;i++)ev.push([i*.13,'on',40+i*5,.5+i*.05],[1.3+i*.1,'off',40+i*5]);ev.push([2.4,'vFrz',1],[2.8,'vFrz',0],[2.5,'on',50],[3,'off',50]);
 for(const[,p]of PRE){N++;if(same(run(H,p,ev,3.4),run(U,p,ev,3.4))>=0)bad++}
 let q=7;const rn=()=>(q=(q*16807)%2147483647)/2147483647;
 for(let t=0;t<60;t++){const s={};U.LIST.forEach(p=>{if(rn()<.6)s[p.id]=p.e?Math.floor(rn()*p.opts.length):p.tap?p.min*(p.max/p.min)**rn():p.min+(p.max-p.min)*rn()});N++;const i=same(run(H,s,ev,3),run(U,s,ev,3));if(i>=0){bad++;if(bad<3)console.log('diff at',i/sr,JSON.stringify(s))}}
 ok('identical to Umbra when additions are off',!bad,`${N-bad}/${N} runs bit-identical`)}
// ---- tubes: resonance measured from impulse response, compared with round trip theory done separately here
const tb={wLvl:0,sLvl:0,nLvl:0,tLvl:0,q1T:0,vMix:0,tM:1,tDt:0,tHit:.2,tKey:1,aA:.002,aR:.01,aS:1};
function peak(x,f0,w){ // refine by maximising the DFT magnitude
 const n=x.length,m=f=>{let a=0,b=0;const k=2*Math.PI*f/sr;for(let i=0;i<n;i++){const h=.5-.5*Math.cos(2*Math.PI*i/n);a+=x[i]*h*Math.cos(k*i);b+=x[i]*h*Math.sin(k*i)}return a*a+b*b};let best=0,bf=f0;for(let c=-w;c<=w;c+=.5){const v=m(f0*2**(c/1200));if(v>best){best=v;bf=f0*2**(c/1200)}}return{f:bf,a:best}}
const pluck=(o,n,sec)=>run(H,{...tb,nLvl:1,nCol:.5,...o},[[0,'on',n],[.02,'off',n]],sec);
{let worst=-1,wd='',meas=0,silent=0;for(const n of[28,40,52,64,76,88])for(const op of[1,0])for(const rad of[4,15,40]){const f=440*2**((n-69)/12);const r=pluck({tOp:op,tRad:rad,tRing:30},n,.75);const x=r.L.subarray(.1*sr,.7*sr);const want=op?f:f/2;meas++;if(rms(x,0,.2)<1e-5){silent++;continue}const c=1200*Math.log2(peak(x,want,60).f/want);if(Math.abs(c)>worst){worst=Math.abs(c);wd=`note ${n} open ${op} r ${rad}mm ${c.toFixed(1)}ct`}}ok('tube pitch, open = c/2L, closed = c/4L',worst<=4,`worst ${wd}, ${meas-silent}/${meas} measured`)}
{ // harmonic parity
 const n=45,f=110;for(const op of[1,0]){const r=pluck({tOp:op,tRing:20},n,.8),x=r.L.subarray(.1*sr,.7*sr),a=[1,2,3,4].map(k=>10*Math.log10(peak(x,f/2*k,10).a+1e-9));const ev=Math.max(a[1],a[3]),od=Math.max(a[0],a[2]);ok(op?'open tube: only multiples of f':'closed tube: only odd multiples of f/2',op?ev-od>25:od-ev>25,a.map(v=>v.toFixed(0)).join(' '))}}
{ // decay: T60 = 6.91 * roundtrip / loss
 let w=0,d='';for(const[n,rad,ring]of[[40,15,6],[52,15,10],[64,8,10],[64,30,10],[76,15,20],[52,60,20]]){const f=440*2**((n-69)/12),L=343.2/(2*f),A=(2*L*2.96e-5*Math.sqrt(f)/(rad/1000)+(2*Math.PI*f*rad/1000/343.2)**2)/ring,T=6.9078/A/f;const r=pluck({tRad:rad,tRing:ring,tOp:1,aR:.01},n,T*.5+.4);
  const seg=(t)=>{const N=Math.min(8192,Math.round(8*sr/f));const x=r.L.subarray(t*sr|0,(t*sr|0)+N);return 10*Math.log10(peak(x,f,6).a)};const t0=.1+T*.05,t1=t0+T*.25;const m=60*(t1-t0)/(seg(t0)-seg(t1)),e=m/T-1;if(Math.abs(e)>Math.abs(w)){w=e;d=`note ${n} r${rad} theory ${T.toFixed(2)}s measured ${m.toFixed(2)}s`}}ok('tube decay against loss theory',Math.abs(w)<.08,d)}
{const e0=pluck({tOp:.5,tRing:80},52,.5);console.log('   half-open first 20 ms',db(rms(e0.L,0,.02)).toFixed(0)+' dB');const r=e0;ok('half-open far end absorbs (no ring)',db(rms(r.L,.2,.3))<-70,db(rms(r.L,.2,.3)).toFixed(0)+' dB')}
{let pk=0,nan=0;for(const tCp of[0,.5,1])for(const tBr of[0,4,8]){const r=run(H,{...tb,wLvl:1,wTab:0,tRing:80,tB:1,tCp,tBr,trim:2,vol:1},[[0,'on',45,1],[0,'on',52,1],[0,'on',57,1]],6);for(const x of r.L){if(!(Math.abs(x)<=.9))nan++;pk=Math.max(pk,Math.abs(x))}}ok('coupled tubes stay bounded at longest ring',!nan,'peak '+pk.toFixed(2))}
// ---- read modes: energy off the harmonic grid
{const base={sLvl:0,vMix:0,q1T:0,aA:.01,wDet:0,wStag:0,wMirr:0,wTab:0,wPos:0,wLvl:.8};const N=32768;const res=[];for(let m=0;m<10;m++){let worst=-200;for(const s of[.2,.55,.9])for(const n of[69,89]){const r=run(H,{...base,wMod:m,w1:s,w2:.0,wBend:m===0?s:0},[[0,'on',n]],1);const x=r.L.subarray(.25*sr,.25*sr+N),re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<N;i++){const t=2*Math.PI*i/N;re[i]=x[i]*(.35875-.48829*Math.cos(t)+.14128*Math.cos(2*t)-.01168*Math.cos(3*t))}fft(re,im);const f=440*2**((n-69)/12)*N/sr;let on=0,off=0;for(let k=8;k<N/2;k++){const p=re[k]**2+im[k]**2,d=Math.abs(k/f-Math.round(k/f))*f;if(d<6&&k>f*.5)on+=p;else off+=p}worst=Math.max(worst,10*Math.log10(off/on))}res.push(H.LIST[H.IX.wMod].opts[m]+' '+worst.toFixed(0))}console.log('alias/inharmonic dB:',res.join(', '))}
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}for(let l=2;l<=n;l<<=1){const h=l>>1;for(let k=0;k<h;k++){const c=Math.cos(-2*Math.PI*k/l),s=Math.sin(-2*Math.PI*k/l);for(let i=k;i<n;i+=l){const b=i+h,x=re[b]*c-im[b]*s,y=re[b]*s+im[b]*c;re[b]=re[i]-x;im[b]=im[i]-y;re[i]+=x;im[i]+=y}}}}
// ---- wavetables sane, all distinct across position
{const e=H.makeEngine(sr);let bad='';e._wt.forEach((T,t)=>{let mx=0;for(const x of T){if(!(Math.abs(x)<9))bad+=t+' ';mx=Math.max(mx,Math.abs(x))}let s=0;const o=15*10*1025;for(let i=0;i<1024;i++)s+=(T[i]-T[o+i])**2;if(Math.sqrt(s/1024)<.1)bad+='flat'+t;});ok('12 tables finite and change with position',!bad,bad)}
// ---- stuck notes: chords, strum, arps, riff, chord type changed while held
{let stuck=0,n=0;for(const cH of[0,4,10,12])for(const cS of[0,.2])for(const pM of[0,1,3,4,5]){n++;const r=run(H,{cH,cS,pM,aR:.05,sLvl:0,wLvl:.5,vMix:0},[[0,'on',48],[.1,'on',52],[.3,'cH',(cH+3)%13],[.6,'off',48],[.65,'off',52]],1.6);if(r.e.V.some(v=>v.on))stuck++}ok('no stuck notes',!stuck,n+' combinations')}
{const e=run(H,{pM:5,pR:4,bpm:120,pK:4,pN:15,aR:.02,aD:.05,aS:0,vMix:0},[[0,'on',48]],4);ok('riff plays',rms(e.L,0,4)>.005,db(rms(e.L,0,4)).toFixed(1))}
// ---- cpu
const cpu=(n,s,k)=>{const ev=[];for(let i=0;i<k;i++)ev.push([0,'on',40+i*4]);const t=process.hrtime.bigint();run(H,s,ev,6);console.log('cpu',n,(Number(process.hrtime.bigint()-t)/6e7).toFixed(1)+'% of one core')};
cpu('umbra-like 8 voices',{wLvl:.6,fLvl:.4,q1T:1},8);cpu('both waves + tubes x2, 8 voices',{wLvl:.6,bLvl:.6,q1T:5,tM:.5,tB:.5,dMix:.3},8);cpu('everything, stack 4, 8 voices',{wLvl:.6,wStk:3,wDul:.3,bLvl:.6,bStk:3,bMod:3,wPM:.3,fLvl:.5,iT:1,q1T:5,q2T:7,tM:.5,tB:.5,dMix:.3,nLvl:.2},8);
console.log(fail?fail+' FAILED':'ALL PASS');
