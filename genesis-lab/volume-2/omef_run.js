// Runs the ORIGINAL OMEF-A core (unmodified equations). Only a test hook is injected before the UI start-up line.
const fs=require('fs'),vm=require('vm');const [,,G,m,seed0,out]=process.argv;const D=__dirname+'/omef_src/';
let core=fs.readFileSync(D+'omef-a-core-v2.js','utf8'),sp=fs.readFileSync(D+'omef-a-species.js','utf8');
const mark="Object.keys(PRESETS).forEach(";if(core.split(mark).length!==2)throw'hook';core=core.replace(mark,"window.__mk=makeStepper;window.__B=[BREC,BEQ,BREL];return;"+mark);
const el=()=>new Proxy(function(){},{get:(t,k)=>k==='value'?'100':k===Symbol.toPrimitive?()=>'' :el(),set:()=>true,apply:()=>el()});
const ctx={Math:Object.create(null),console,Float64Array,Infinity,isFinite,Object,Date,parseInt,String,Number,setTimeout:()=>0,clearTimeout:()=>0,Array};for(const k of Object.getOwnPropertyNames(Math))ctx.Math[k]=Math[k];ctx.window=ctx;ctx.document=new Proxy({},{get:()=>()=>el()});ctx.getComputedStyle=()=>el();vm.createContext(ctx);
try{vm.runInContext(sp,ctx)}catch(e){console.error('species UI part skipped:',String(e).slice(0,90))}vm.runInContext(core,ctx);
function rng(a){return()=>{let t=a+=0x6D2B79F5;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296}}
const R={pair:[58,235],triad:[28,285],market:[62,190],shadow:[48,240],regime:[38,235],golden:[42,260],fib:[58,255],learning:[38,240],stability:[24,180],accounting:[28,155],projection:[0,100]};
const A=['base','base','lattice','triad','shadow','spectral','account','regime','fib','golden','learning','fracture','lowrank','rotation','market','covariance','observer','counter','inflation','recession'];
const n=4800,tr=800,buf=new Float32Array(n*13);const fd=fs.openSync(out,'w');for(let g=0;g<+G;g++){const r=rng((+seed0+g)*7919+13),p={};for(const k in R)p[k]=(R[k][0]+r()*(R[k][1]-R[k][0]))/100;const arch=A[Math.floor(r()*A.length)],phase=r()*2*Math.PI;ctx.OMEFA_SPECIES=arch==='base'?null:{arch,phase};
 for(let j=0;j<+m;j++){const st=ctx.__mk(p,1+((+seed0+g)*31+j*7717)%99991);for(let t=0;t<n+tr;t++){const o=st.next();if(t<tr)continue;const q=(t-tr)*13,U=st.state.U;let z=0;for(let i=0;i<10;i++){buf[q+3+i]=U[i];z+=1.65*ctx.__B[0][i]*U[i]}buf[q]=o[0];buf[q+1]=o[1];buf[q+2]=z}fs.writeSync(fd,Buffer.from(buf.buffer))}}
