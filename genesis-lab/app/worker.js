// Both kinds of worker: the live law (role L) and the breeders that grow and measure new laws (role B)
let EN,runs=[],cur=null,mask=ALL,ms=Array(12).fill(1),L=9600,fill=0,rate=8,play=true,timer=0,last=0,debt=0,watch=0,Tl=null,ly=null,gen_=0,epoch=0,quietUntil=0;
const now=()=>performance.now();
const boot=async m=>{EN=await Engine.load(m.wasm);postMessage({t:'ready'});};
function open(m){for(const r of runs)r.free();runs=[];cur=m.g;gen_=m.gen;mask=m.mask;ms=m.ms;const c=compile(cur);for(let i=0;i<m.starts;i++){const sd=BigInt(m.start)+BigInt(i);let r;if(m.y0&&i===0){r=EN.live(c,sd,m.y0);}else r=EN.live(c,sd,EN.start(c,sd,cur.sig));r.set(mask,ms);runs.push(r);}
  if(m.skip)for(const r of runs){const t0=now();let k=0;while(k<m.skip&&now()-t0<1500/runs.length){r.run(80,1000);k+=80;}}fill=L;ly=null;last=now();debt=0;wake();}
function wake(){if(!timer&&(play||fill>0)&&runs.length)timer=setTimeout(tick,0);}
function batch(parts){const n=parts.reduce((s,p)=>s+p.length,0),o=new Float32Array(n);let k=0;for(const p of parts){o.set(p,k);k+=p.length;}return o;}
function tick(){timer=0;if(!(play||fill>0)||!runs.length)return;const t0=now(),K=cur.K,out=runs.map(()=>[]);let bad=false;
  if(fill>0){do{runs.forEach((r,i)=>out[i].push(r.run(40,2)));fill-=20;}while(fill>0&&now()-t0<20&&!(bad=runs.some(r=>r.bad)));last=now();}
  else{debt=Math.min(debt+(t0-last)/1000*rate/.025,800);last=t0;let n=Math.floor(debt/2)*2;debt-=n;while(n>0&&now()-t0<24){const q=Math.min(n,40);runs.forEach((r,i)=>out[i].push(r.run(q,2)));n-=q;}bad=runs.some(r=>r.bad);}
  if(bad)postMessage({t:'bad',gen:gen_});
  const X=out.map(batch);postMessage({t:'x',gen:gen_,X,time:runs[0].time,filling:fill>0},X.map(x=>x.buffer));
  if(watch&&t0>quietUntil){quietUntil=t0+(watch===2?90:170);const r=runs[0],d=r.diag();const o={t:'d',gen:gen_,d,time:r.time};if(Tl&&watch===1)o.T=r.terms(Tl).t;if(watch===2){const e=now();let v=0;do{v=r.lyap(20,!ly);ly=ly||{n:0};ly.n+=20;}while(now()-e<8);o.ly=[v,ly.n*.025];}if(watch===3)o.y=r.state();postMessage(o);}
  timer=setTimeout(tick,fill>0?0:Math.max(4,30-(now()-t0)));}
// ---- breeders
const queue=[];let busy=false;
async function breed(){if(busy)return;busy=true;while(queue.length){const j=queue.shift();if(j.epoch<epoch&&!j.keep)continue;try{const g=j.g,c=compile(g);c.sig=g.sig;const F=[];let first=null,dead=false,bad=false;
    for(let q=0;q<(j.reps||1)&&!dead&&!bad;q++){const it=grow(EN,c,BigInt(j.start)+BigInt(q),j.mask,j.ms);let s;while(!(s=it.next()).done){await new Promise(z=>setTimeout(z,0));if(j.epoch<epoch&&!j.keep){dead=true;}}if(dead)break;F.push(s.value.f);first=first||s.value;bad=bad||s.value.bad||!s.value.f;}
    if(dead)continue;const K=g.K,th=new Float32Array(1600*3*K);if(first.n===4800)for(let i=0;i<1600;i++)th.set(first.X.subarray(i*9*K,i*9*K+3*K),i*3*K);postMessage({t:'bred',id:j.id,tag:j.tag,epoch:j.epoch,X:th,K,f:F[0],F,alive:F.length===(j.reps||1)&&F.every(f=>f),bad},[th.buffer]);}catch(e){postMessage({t:'bred',id:j.id,tag:j.tag,epoch:j.epoch,alive:false,bad:true,F:[null],err:String(e)});}}busy=false;}
onmessage=e=>{const m=e.data;switch(m.t){case'init':boot(m);break;case'open':open(m);break;case'len':L=m.L;break;
  case'edit':{cur=m.g;gen_=m.gen;const c=compile(cur);for(const r of runs)r.load(c,m.carry);fill=m.fill??L;ly=null;wake();break;}
  case'blend':{cur=m.g;ms=m.ms;const c=compile(cur);for(const r of runs)r.set(mask,ms);if(!runs.every(r=>r.blend(c,m.units))){for(const r of runs)r.load(c,1);}if(m.rate)rate=m.rate;fill=0;last=now();ly=null;Tl=m.T||null;wake();break;}
  case'set':mask=m.mask;ms=m.ms;for(const r of runs)r.set(mask,ms);fill=m.fill??L;ly=null;wake();break;
  case'rate':rate=m.rate;break;case'play':play=m.on;if(!play)fill=0;last=now();wake();break;case'watch':watch=m.w;Tl=m.T||Tl;break;
  case'echo':postMessage({t:'echo',id:m.id,mask,ms:[...ms],g:JSON.stringify(cur),n:runs.length,rate,play,L});break;case'state':postMessage({t:'state',id:m.id,y:runs[0]?runs[0].state():null});break;
  case'job':queue.push(m.j);breed();break;case'epoch':epoch=m.epoch;break;}};
