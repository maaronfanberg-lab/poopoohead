
// ---- the player: chaotic paths wander over the floor of the hall; whichever tubes stand nearest are the ones that sound
const yX=[],yD=[];for(let i=0;i<40;i++){const a=i*.6180339887+.31,b=i*.7548776662+.17;yX.push((a-Math.floor(a))*2-1);yD.push(b-Math.floor(b))}
const yw=[0,1,2].map(()=>({s:[0,0,0],t:0,x:0,d:.5,sp:0,c:[]})),yHold=new Map(),yH=new Float64Array(40);let yRo=1,yRt=0,yC=0,yR0=1;
const yrn=()=>(yR0=(yR0*16807)%2147483647)/2147483647;
function reseed(s){yR0=(Math.abs(s|0)%2147483000)+1;for(let i=0;i<5;i++)yrn();yRo=1;yRt=0;for(const w of yw){w.s=[yrn()*2-1,yrn()*2-1,yrn()];w.t=yrn()*400;w.seed=true}}
const yDX=(p,s,t)=>{const[x,y,z]=s;return p===0?[10*(y-x),x*(28-z)-y,x*y-8/3*z]:p===1?[-y-z,x+.2*y,.2+z*(x-5.7)]:[y,x-x*x*x-.2*y+.3*Math.cos(t),0]};
function yMove(w,j,dt){const p=P[I.yP]|0,pace=S[I.yPc]*[1,.4,.66][j],ox=w.x,od=w.d;
 if(p===3){w.t+=dt*pace*.8;const t=w.t;w.x=.6*Math.sin(t)+.38*Math.sin(t*Math.SQRT2+1.1+j);w.d=.5+.3*Math.sin(t*PH*.5+j*2)+.19*Math.sin(t*Math.sqrt(3)+.4)}
 else{let T=dt*pace*[.34,1.7,1.5][p];if(w.seed||w.p!==p){w.p=p;w.seed=false;w.s=p===0?[w.s[0]%1*8+1,w.s[1]%1*8,20]:p===1?[w.s[0]%1*4+1,w.s[1]%1*4,.1]:[w.s[0]%1,w.s[1]%1*.5,0];for(let i=0;i<2500;i++)yRK(w,p,.01)}
  const n=Math.max(1,Math.ceil(T/.01));for(let i=0;i<n;i++)yRK(w,p,T/n);const s=w.s;if(!(Math.abs(s[0])+Math.abs(s[1])+Math.abs(s[2])<1e3)){w.s=[1,1,p===0?20:.1]}
  if(p===0){w.x=s[0]/20;w.d=(s[2]-3)/44}else if(p===1){w.x=(s[0]-1.2)/10;w.d=(s[1]+10.5)/18.5}else{w.x=s[0]/1.5;w.d=.5+s[1]/2.2}}
 w.x=cl(w.x,-1,1);w.d=cl(w.d,0,1);const v=Math.hypot((w.x-ox)*.5,w.d-od)/dt/Math.max(.02,pace);w.sp+=(Math.min(1,v*2.2)-w.sp)*.2}
function yRK(w,p,h){const s=w.s,k1=yDX(p,s,w.t),a=s.map((v,i)=>v+h/2*k1[i]),k2=yDX(p,a,w.t+h/2),b=s.map((v,i)=>v+h/2*k2[i]),k3=yDX(p,b,w.t+h/2),c=s.map((v,i)=>v+h*k3[i]),k4=yDX(p,c,w.t+h);for(let i=0;i<3;i++)s[i]+=h/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i]);w.t+=h}
const yOff=i=>{const h=yHold.get(i);if(h&&--h.c<=0){yHold.delete(i);noteOff(h.n)}};
function wind(){if(P[I.yOn]<.5){for(const w of yw){for(const c of w.c)yOff(c.i);w.c.length=0}return}
 if(++yC<8)return;yC=0;const dt=CB*8/sr,N=HN[P[I.yN]|0],M=[0,1,2,5,10][P[I.yM]|0]*60;
 if(M){yRt+=dt;if(yRt>=M){yRt=0;yRo*=[1.5,2/3,4/3,.75,1.25,.8][Math.floor(yrn()*6)];while(yRo>1.42)yRo/=2;while(yRo<.71)yRo*=2}}else yRo=1;
 hallF(P[I.yT]|0,N,S[I.yR]*yRo,yH);const nw=(P[I.yW]|0)+1;
 for(let j=0;j<3;j++){const w=yw[j];if(j>=nw){for(const c of w.c)yOff(c.i);w.c.length=0;continue}yMove(w,j,dt);
  const lo=j===2?N>>1:0,hi=j===1?Math.max(3,Math.round(N*.22)):N,k=j?1:(P[I.yK]|0)+1,near=[];
  for(let i=lo;i<hi;i++){const on=w.c.some(c=>c.i===i);let d=Math.hypot((yX[i]-w.x)*.5,yD[i]-w.d)*(on?.82:1);near.push([d,i])}near.sort((a,b)=>a[0]-b[0]);near.length=k;
  for(let q=w.c.length-1;q>=0;q--){const c=w.c[q];c.t+=dt;if(c.t>.3&&!near.some(a=>a[1]===c.i)||c.i>=N){yOff(c.i);w.c.splice(q,1)}}
  for(const[,i]of near)if(w.c.length<k&&!w.c.some(c=>c.i===i)){w.c.push({i,t:0});const h=yHold.get(i);if(h)h.c++;else{const n=69+12*Math.log2(yH[i]/440),g=S[I.yG],v=cl(.72+g*(w.sp-.45)*1.1,.12,1)*(j===2?.75:1);yHold.set(i,{n,c:1});noteOn(n,v)}}}}
