const fs=require('fs');const {makeEngine,LIST,IX}=new Function(fs.readFileSync(__dirname+'/engine.js','utf8')+';return{makeEngine,LIST,IX}')();
const sr=48000;
function run(set,ev,sec,e){e=e||makeEngine(sr);for(const k in set){if(IX[k]==null)throw'no '+k;e.set(IX[k],set[k])}e.snap();const n=Math.ceil(sec*sr/32)*32,L=new Float32Array(n),R=new Float32Array(n);let j=0;ev=ev.slice().sort((a,b)=>a[0]-b[0]);for(let i=0;i<n;i+=32){while(j<ev.length&&ev[j][0]*sr<=i){const a=ev[j++];a[1]==='on'?e.noteOn(a[2],a[3]||.8):a[1]==='off'?e.noteOff(a[2]):e.set(IX[a[1]],a[2])}e.block(L,R,i)}return{L,R,e}}
const rms=(x,a,b)=>{let s=0;a=a*sr|0;b=b*sr|0;for(let i=a;i<b;i++)s+=x[i]*x[i];return Math.sqrt(s/(b-a))};const db=x=>20*Math.log10(x+1e-12);
module.exports={run,rms,db,makeEngine,LIST,IX,sr};
if(require.main===module){
const t0=Date.now();const e0=makeEngine(sr);console.log('init ms',Date.now()-t0,'params',LIST.length);
// T60 checks
const dry={wLvl:0,sLvl:0,tLvl:0,nLvl:1,nCol:.5,q1T:0,aA:.002,aR:.02,vMix:1,vLC:20,vHC:18000,vBlm:0,vDrf:0,vPre:0};
for(const T of[.6,2,8,20])for(const dr of[0,1]){const r=run({...dry,vMid:T,vLo:1,vHi:1,vDrf:dr},[[0,'on',60],[.5,'off',60]],.8+T*.6);const a=.7,b=.7+T*.5;const d=db(rms(r.L,a,a+.1))-db(rms(r.L,b,b+.1));console.log('T60 set',T,'drift',dr,'measured',(60*(b-a)/d).toFixed(2))}
// freeze
{const r=run({...dry,vMid:8,vDrf:1},[[0,'on',60],[1,'off',60],[.9,'vFrz',1]],62);console.log('freeze 3s',db(rms(r.L,3,5)).toFixed(2),'30s',db(rms(r.L,30,32)).toFixed(2),'60s',db(rms(r.L,60,62)).toFixed(2))}
// bloom centroid
for(const b of[0,.5,1]){const r=run({...dry,vMid:3,vBlm:b,vFrz:0},[[0,'on',60],[.03,'off',60]],4);let s=0,t=0;for(let i=0;i<r.L.length;i++){const q=r.L[i]**2;s+=q;t+=q*i/sr}console.log('bloom',b,'energy centre s',(t/s).toFixed(3))}
// edge bounded
{const r=run({...dry,vEdge:1,vMid:10},[[0,'on',60],[.5,'off',60]],40);let p=0;for(const x of r.L)p=Math.max(p,Math.abs(x));console.log('edge peak',p.toFixed(3),'rms 5s',db(rms(r.L,5,6)).toFixed(1),'39s',db(rms(r.L,39,40)).toFixed(1))}
// speed worst
{const all={wLvl:.6,fLvl:.6,sLvl:.3,nLvl:.2,tLvl:.5,q1T:4,q2T:1,vDirt:.6,vEdge:.3,vBlm:.5,vDrf:.6};const ev=[];for(let i=0;i<8;i++)ev.push([0,'on',48+i*3]);const t=Date.now();run(all,ev,10);console.log('CPU worst 8 voices % realtime',((Date.now()-t)/100).toFixed(1))}
}
