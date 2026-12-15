// ---------- curve lanes: a lane is a list of points [position 0-1, height 0-1, bend]; bend 9 holds until the next point ----------
const LT=[...MODT,'cut','res',...FXP.map(d=>d[0])],LD=k=>EMP.find(d=>d[0]===k)||VP.find(d=>d[0]===k)||FXP.find(d=>d[0]===k),LEM=k=>MODT.includes(k);
const r3=x=>Math.round(Math.max(0,Math.min(1,x))*1000)/1000;
function seeded(s){s=s>>>0||1;return()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const tidy=p=>{const o=[];p.sort((a,b)=>a[0]-b[0]);for(const q of p){const x=Math.round(q[0]*1e5)/1e5;if(x<0||x>=.99999)continue;const v=[x,r3(q[1]),q[2]||0];if(o.length&&x-o[o.length-1][0]<1e-4)o[o.length-1]=v;else o.push(v)}if(!o.length)o.push([0,.5,0]);if(o[0][0]>0)o.unshift([0,o[o.length-1][1],o[o.length-1][2]===9?9:0]);return o};
const GEN={
 // a real Lorenz orbit. The stretch is picked where the orbit nearly returns to where it began, so the loop closes by itself
 Chaos(n,r){const T=n*(.35+r()*.5),h=.01,N=Math.round(T/h),M=N+12000,X=new Float64Array(M*3);let a=1+r()*8,b=1+r()*8,c=18+r()*12;for(let i=-2000;i<M;i++){const f=(x,y,z)=>[10*(y-x),x*(28-z)-y,x*y-8/3*z],k=f(a,b,c),m=f(a+h/2*k[0],b+h/2*k[1],c+h/2*k[2]),q=f(a+h/2*m[0],b+h/2*m[1],c+h/2*m[2]),w=f(a+h*q[0],b+h*q[1],c+h*q[2]);a+=h/6*(k[0]+2*m[0]+2*q[0]+w[0]);b+=h/6*(k[1]+2*m[1]+2*q[1]+w[1]);c+=h/6*(k[2]+2*m[2]+2*q[2]+w[2]);if(i>=0){X[i*3]=a;X[i*3+1]=b;X[i*3+2]=c}}
  let s=0,bd=1e9;for(let i=0;i<M-N;i++){const d=(X[i*3]-X[(i+N)*3])**2+(X[i*3+1]-X[(i+N)*3+1])**2+(X[i*3+2]-X[(i+N)*3+2])**2;if(d<bd){bd=d;s=i}}
  const ax=r()*3|0,P=Math.min(256,n*4),o=[];for(let k=0;k<P;k++){const v=X[(s+Math.round(k/P*N))*3+ax];o.push([k/P,ax===2?(v-2)/46:ax===1?(v+25)/50:(v+20)/40,0])}return o},
 // ramps, chops, stutters and drops on the grid
 Neuro(n,r){const o=[];let b=0;while(b<n){const L=Math.min(n-b,[.5,.75,1,1,1.5,2][r()*6|0]),k=r()*6|0,x=b/n,w=L/n,h=.55+r()*.45,l=r()*.25;
   if(k===0)o.push([x,l,.6],[x+w*.97,h,9]);else if(k===1)o.push([x,h,-.7],[x+w*.97,l,9]);else if(k===2){const q=[3,4,6][r()*3|0];for(let i=0;i<q;i++)o.push([x+w*i/q,h*(1-i/q*.5),9],[x+w*(i+.5)/q,l,9])}else if(k===3)o.push([x,h,9],[x+w*.5,l,9]);else if(k===4)o.push([x,l,.4],[x+w*.35,h,-.8],[x+w*.96,l,9]);else o.push([x,l,0],[x+w*.25,h,0],[x+w*.5,l+.15,0],[x+w*.75,h*.8,0]);b+=L}return o},
 Steps(n,r){const st=[.25,.5,.5,.75,1,1/3,2][r()*7|0],o=[];let p=.5;for(let b=0;b<n-1e-6;b+=st){let v=r();if(Math.abs(v-p)<.12)v=r();p=v;o.push([b/n,v,9])}return o},
 // wanders widely, then settles to rest before it starts again
 Drift(n,r){const K=Math.max(6,Math.min(48,n*1.5|0)),c=.3+r()*.4,o=[];for(let i=0;i<K;i++){const u=i/K;o.push([(i+(i?(r()-.5)*.6:0))/K,c+(r()*2-1)*.55*Math.pow(1-u,1.3),0])}return o},
 Sine(n,r,c=0){const q=c||[1,2,4][r()*3|0],o=[];for(let i=0;i<q*12;i++)o.push([i/q/12,.5-.5*Math.cos(Math.PI*2*i/12),0]);return o},
 Triangle(n){const q=Math.max(1,n/4),o=[];for(let i=0;i<q;i++)o.push([i/q,0,0],[(i+.5)/q,1,0]);return o},Saw(n){const q=Math.max(1,n/2),o=[];for(let i=0;i<q;i++)o.push([i/q,0,0],[(i+.985)/q,1,9]);return o},Square(n){const q=Math.max(1,n/2),o=[];for(let i=0;i<q;i++)o.push([i/q,1,9],[(i+.5)/q,0,9]);return o},
 Pump(n){const o=[];for(let i=0;i<n;i++)o.push([i/n,0,-.55],[(i+.8)/n,1,9]);return o},
 Acid(n,r){const o=[],p=[0,.2,.35,.5,.7,1];let v=.35;for(let i=0;i<n*4;i++){const sl=r()<.3;v=p[r()*6|0];o.push([i/n/4,v,sl?0:9])}return o},
 Glitch(n,r){const o=[];let b=0;while(b<n){if(r()<.45){const q=[4,8][r()*2|0];for(let i=0;i<q;i++)o.push([(b+i/q)/n,i%2?r()*.3:.6+r()*.4,9])}else o.push([b/n,r(),9]);b++}return o}};
const FILL=['Chaos','Neuro','Steps','Drift'],SHAPES=['Sine','Triangle','Saw','Square','Pump','Acid','Glitch'];
const flip=d=>d.map(q=>[q[0],r3(1-q[1]),q[2]]);
function bend1(d,r,m){return d.map(q=>[q[0],q[1]+(r()*2-1)*m,q[2]===9?9:Math.max(-1,Math.min(1,q[2]+(r()*2-1)*m*2))])}
// same anchors, different road between them: highs stay high, lows stay low
function prism(d,n,r){const o=[];d.forEach((q,i)=>{const e=i+1<d.length?d[i+1]:[1,d[0][1]],w=e[0]-q[0],inv=q[1];o.push([q[0],inv,0]);const k=w*n>=.5?r()*4|0:0;if(k===0)o[o.length-1][2]=r()*2-1;else if(k===1)o[o.length-1][2]=9;else if(k===2)o.push([q[0]+w*.5,inv+(e[1]-inv)*(r()<.5?.1:.9),0]);else o.push([q[0]+w*.33,e[1],0],[q[0]+w*.66,inv,0])});return o}
function bloom(d,n,r,m,i){const sh=Math.round(r()*4)/4*m,inv=i%2?m:0;let o=d.map(q=>{const y=q[1]*(1-inv)+(1-q[1])*inv;return[(q[0]+sh)%1,y,q[2]]});return bend1(o,r,m*.3)}
function motion(p,name,seed,act){const r=seeded(seed),n=p.lb*4,L=p.lanes,free=L.filter(l=>!l.lock),A=L[act]||L[0];if(!L.length)return;
  if(FILL.includes(name))free.forEach(l=>l.d=tidy(GEN[name](n,r)));
  else if(name==='Mirror')for(let i=0;i<free.length;i+=2){const d=tidy(GEN[FILL[r()*3|0]](n,r));free[i].d=d;if(free[i+1])free[i+1].d=flip(d)}
  else if(name==='Bloom')free.forEach((l,i)=>{if(l!==A)l.d=tidy(bloom(A.d,n,r,p.lm,i))});else if(name==='Prism')free.forEach(l=>{if(l!==A)l.d=tidy(prism(A.d,n,r))});
  else if(name==='Mutate'){if(A)A.d=tidy(bend1(A.d,r,.22))}else if(name==='Shuffle'){const d=free.map(l=>l.d);for(let i=d.length-1;i>0;i--){const j=r()*(i+1)|0;[d[i],d[j]]=[d[j],d[i]]}if(free.length>1&&free.every((l,i)=>l.d===d[i]))d.push(d.shift());free.forEach((l,i)=>l.d=d[i])}}
const laneVal=(p,k,e)=>LEM(k)?p.em[e===4?0:e][k]:p.v[k]!==undefined?p.v[k]:p.fx[k];
function mkLane(p,k,e){const d=LD(k),c=nrm(d,laneVal(p,k,e)),w={ry:.19,rx:.1,tune:.125,cut:.24,rev:.35,skip:.3,spx:.3,spy:.3}[k]||.24;let lo=c-w,hi=c+w;if(lo<0){hi=Math.min(1,hi-lo);lo=0}if(hi>1){lo=Math.max(0,lo-hi+1);hi=1}return{t:k,e,lo:r3(lo),hi:r3(hi),r:1,on:1,lock:0,d:[[0,.5,0]]}}
function autoMap(p,seed){const r=seeded(seed),use=[...new Set(p.cells.filter(x=>x))].map(x=>x-1),o=[],has=(k,e)=>p.lanes.concat(o).some(l=>l.t===k&&l.e===e);
  const add=(k,e)=>{if(!has(k,e)&&p.lanes.length+o.length<12)o.push(mkLane(p,k,LEM(k)?e:4))};
  for(const e of use.slice(0,4)){const c=['ry','len','spy','shp','rev','den','tilt','rx'].map(k=>[r()-(k==='ry'?.5:k==='len'?.2:0),k]).sort((a,b)=>a[0]-b[0]);add(c[0][1],e);add(c[1][1],e);if(p.em[e].tw<.9)add('tc',e)}
  add('cut',4);add(r()<.5?'dlMix':'rvMix',4);if(r()<.5)add('res',4);p.lanes.push(...o)}
