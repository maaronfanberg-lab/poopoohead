const fs=require('fs'),vm=require('vm');const g={Math,Float32Array,Float64Array,Int8Array,Int32Array,Uint8Array,Array,Object,Number,console,performance};
const src=fs.readFileSync(__dirname+'/engine.js','utf8')+fs.readFileSync(__dirname+'/patch.js','utf8')+'\n;({makeEngine,mips,defPatch,EMP,VP,FXP,MODT,SRC,FTYPES,DIVS,euclid,den,nrm})';
const K=vm.runInNewContext(src,g);module.exports=K;
if(require.main!==module)return;
const sr=48000,N=524288;let pass=0,fail=0;const ok=(n,c,m)=>{c?pass++:fail++;console.log(c?'pass':'FAIL',n,m)};
const sine=f=>Float32Array.from({length:N},(_,i)=>.3*Math.sin(2*Math.PI*f*i/sr));
const mk=(L,R,seed)=>{const e=K.makeEngine(sr,seed),m=K.mips(L,R||L);for(let i=0;i<8;i++)e.setTrack(i,{n:L.length,sr,lv:m});return e};
const run=(e,sec)=>{const n=Math.round(sec*sr/128),L=new Float32Array(n*128),R=new Float32Array(n*128),evs=[];for(let i=0;i<n;i++){e.block(L.subarray(i*128,i*128+128),R.subarray(i*128,i*128+128));const v=e.events();for(let j=0;j<v.length;j+=6)evs.push([i*128/sr,...v.subarray(j,j+6)])}return{L,R,evs}};
const rms=(x,a=0,b=x.length)=>{let s=0;for(let i=a;i<b;i++)s+=x[i]*x[i];return Math.sqrt(s/(b-a))},db=x=>20*Math.log10(x);
const dry=()=>{const p=K.defPatch();p.fx.rvMix=0;p.v.a=.005;p.em.forEach(e=>{e.pan=0;e.fin=.005});return p};
const goertz=(x,f,a,b)=>{let c=0,s=0;for(let i=a;i<b;i++){const w=.5-.5*Math.cos(2*Math.PI*(i-a)/(b-a));c+=w*x[i]*Math.cos(2*Math.PI*f*i/sr);s+=w*x[i]*Math.sin(2*Math.PI*f*i/sr)}return Math.hypot(c,s)};
const one=c=>{const a=Array(64).fill(0);(Array.isArray(c)?c:[c]).forEach(i=>a[i]=1);return a};
{ // pitch: one long grain, note A4 over a C4 sine
  for(const [note,up] of [[69,'up 9 st'],[60,'unity'],[48,'down 12'],[84,'up 24 (band-limited copy)']]){const p=dry();p.em[0].len=8;p.em[0].den=.25;p.em[0].atk=1;p.em[0].shp=.01;p.em[0].spy=0;const e=mk(sine(261.6256));e.setPatch(p);e.setCells(one(0));e.noteOn('a',note,1);const o=run(e,2.2),t=261.6256*Math.pow(2,(note-60)/12);
    let best=0,bf=0;for(let c=-20;c<=20;c+=.5){const f=t*Math.pow(2,c/1200),m=goertz(o.L,f,24000,96000);if(m>best){best=m;bf=c}}ok('pitch '+up,Math.abs(bf)<=.5,bf+' cents')}}
{ // loudness stays level as density rises (incoherent grains)
  const L=new Float32Array(N),q=(()=>{let s=1;return()=>(s=(s*16807)%2147483647)/2147483647})();for(let i=0;i<N;i++)L[i]=.2*(q()*2-1);const r=[];
  for(const d of [1,2,4,8,16]){const p=dry();Object.assign(p.em[0],{len:.1,den:d,spy:4});const e=mk(L);e.setPatch(p);e.setCells(one(0));e.noteOn('a',60,1);r.push(db(rms(run(e,6).L,48000)))}
  ok('density keeps loudness',Math.max(...r)-Math.min(...r)<1.5,r.map(x=>x.toFixed(1)).join(' '))}
{const r=[];const L=sine(300);for(const c of [.01,.5,1]){const p=dry();Object.assign(p.em[0],{len:.2,den:1,shp:c,jit:0});const e=mk(L);e.setPatch(p);e.setCells(one(0));e.noteOn('a',60,1);r.push(db(rms(run(e,6).L,48000)))}ok('softness keeps loudness',Math.max(...r)-Math.min(...r)<1.2,r.map(x=>x.toFixed(1)).join(' '))}
{ // positions, counts, skip, reverse, spray
  const p=dry();Object.assign(p.em[0],{len:.05,den:4,jit:0,spy:0,skip:.5,rev:.25});let e=mk(sine(200));e.setPatch(p);e.setCells(one(8*3+5));e.noteOn('a',60,1);let v=run(e,20).evs;const exp=20/(.05*N/8/sr)*4*.5;
  ok('grain rate with 50% skip',Math.abs(v.length/exp-1)<.12,v.length+' vs '+exp.toFixed(0));ok('reverse 25%',Math.abs(v.filter(x=>x[5]<0).length/v.length-.25)<.05,(100*v.filter(x=>x[5]<0).length/v.length).toFixed(0)+'%');
  ok('grains start in the painted cell',v.every(x=>x[1]===5&&Math.abs(x[2]-3)<.01),'track 5 cell 3');
  Object.assign(p.em[0],{skip:0,rev:0,spx:2,spy:1});e=mk(sine(200));e.setPatch(p);e.setCells(one(8*3+4));e.noteOn('a',60,1);v=run(e,10).evs;const xs=v.map(x=>x[1]),ys=v.map(x=>x[2]);ok('spray 2 tracks, 1 cell',Math.min(...xs)===2&&Math.max(...xs)<=6&&Math.min(...ys)>=1.99&&Math.max(...ys)<=4.01,Math.min(...xs)+'-'+Math.max(...xs)+' / '+Math.min(...ys).toFixed(2)+'-'+Math.max(...ys).toFixed(2));
  Object.assign(p.em[0],{spx:0,spy:0,rx:1.25});e=mk(sine(200));e.setPatch(p);e.setCells(one(2));e.noteOn('a',60,1);v=run(e,10).evs;const fr=v.filter(x=>x[1]===4).length/v.length;ok('shift 1.25 shares grains 75/25',Math.abs(fr-.25)<.05&&v.every(x=>x[1]===3||x[1]===4),(fr*100).toFixed(0)+'% on next track')}
{ // clock
  const p=dry();p.bpm=120;Object.assign(p.em[0],{sync:1,div:4,ek:3,en:8,er:0,len:.05,jit:0});const e=mk(sine(200));e.setPatch(p);e.setCells(one(0));e.noteOn('a',60,1);const t=run(e,4).evs.map(x=>x[0]),w=[];for(let k=0;k<16;k++)if([1,0,0,1,0,0,1,0][k%8])w.push(k*.25);
  ok('Euclid 3 in 8 at 120',t.length===w.length&&t.every((x,i)=>Math.abs(x-w[i])<.003),t.map(x=>x.toFixed(2)).join(' '));ok('Euclid patterns',K.euclid(3,8,0).join('')==='10010010'&&K.euclid(5,8,0).reduce((a,b)=>a+b)===5&&K.euclid(4,4,2).join('')==='1111',K.euclid(5,8,0).join(''))}
{ // effects at zero mix change nothing
  const f=s=>{const p=dry();p.em[0].send=s;const e=mk(sine(220),null,5);e.setPatch(p);e.setCells(one(0));e.noteOn('a',60,1);return run(e,1)},a=f(0),b=f(1);let m=0;for(let i=0;i<a.L.length;i++)m=Math.max(m,Math.abs(a.L[i]-b.L[i]));ok('effects off = untouched sound',m<1e-6,'max diff '+m.toExponential(1))}
{ // worst case never clips
  const p=K.defPatch();p.v.master=1;p.em.forEach(q=>{q.vol=1;q.len=2;q.den=24});Object.assign(p.fx,{chMix:1,chFb:.9,dlMix:1.5,dlFb:.98,rvMix:1,rvSize:.99,ptMix:1});const e=mk(sine(110).map(x=>x*3));e.setCap(1024);e.setPatch(p);e.setCells(Array.from({length:64},(_,i)=>1+i%4));for(let i=0;i<16;i++)e.noteOn(i,40+i*3,1);const o=run(e,4);let m=0,bad=0,hard=0;for(const x of o.L){m=Math.max(m,Math.abs(x));if(!isFinite(x))bad++;if(Math.abs(x)>=.985)hard++}ok('everything at maximum',m<=.9851&&!bad&&hard/o.L.length<.001,'peak '+m.toFixed(3)+', hard-clipped '+hard)}
{ // reverb time, freeze
  const T=s=>{const p=dry();p.fx.rvMix=1;p.fx.rvSize=s;p.fx.rvColor=1;p.v.r=.01;const L=new Float32Array(N);let q=1;for(let i=0;i<N;i++)L[i]=.2*(((q=(q*16807)%2147483647)/2147483647)*2-1);const e=mk(L);e.setPatch(p);e.setCells(one(0));e.noteOn('a',60,1);run(e,1.5);e.noteOff('a');run(e,.3);const o=run(e,4).L;return[db(rms(o,0,24000)),db(rms(o,96000,120000))]};
  const a=T(.5),b=T(.8);ok('bigger reverb rings longer',b[0]-b[1]<a[0]-a[1]-5,(a[0]-a[1]).toFixed(0)+' dB vs '+(b[0]-b[1]).toFixed(0)+' dB lost in 2 s')}
{ // speed
  for(const c of [128,256,512,1024]){const p=dry();p.fx.rvMix=.3;p.fx.dlMix=.3;p.fx.chMix=.3;p.em[0].len=1;p.em[0].den=24;const e=mk(sine(220),sine(221));e.setCap(c);e.setPatch(p);e.setCells(one([0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15]));for(let i=0;i<4;i++)e.noteOn(i,55+i*3,.5);run(e,1);const t=performance.now();run(e,4);console.log('     ',e.stats().ng,'grains: '+((performance.now()-t)/40).toFixed(1)+'% of one core here')}}
console.log(pass+' pass, '+fail+' fail');
