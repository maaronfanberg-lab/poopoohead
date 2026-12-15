// ---------- parameters shared by the page and the engine ----------
// [key,label,min,max,curve,default,unit]  curve: lin | log | pN (value = range * x^N, bipolar keeps sign)
const EMP=[
['vol','Volume',0,1,'lin',.75,'%'],['len','Grain length',.004,8,'log',.6,'cells'],['den','Density',.25,24,'log',4,'×'],['jit','Timing jitter',0,1,'lin',.3,'%'],
['spx','Spray across',0,8,'p2',0,'tracks'],['spy','Spray down',0,8,'p2',.15,'cells'],['rx','Shift across',-8,8,'lin',0,'tracks'],['ry','Shift down',-8,8,'lin',0,'cells'],
['tune','Pitch',-48,48,'int',0,'st'],['det','Fine pitch',-100,100,'lin',0,'cents'],['ts','Pitch spread',0,12,'p2',0,'st'],
['pan','Pan spread',0,1,'lin',.6,'%'],['shp','Grain softness',.01,1,'lin',1,'%'],['tilt','Pluck to swell',-1,1,'lin',0,''],
['skip','Grain skip',0,.98,'lin',0,'%'],['rev','Reverse',0,1,'lin',0,'%'],
['tc','Tone center',80,12000,'log',1000,'Hz'],['tw','Tone width',0,1,'lin',1,'%'],['send','Effects send',0,1,'lin',1,'%'],['filt','Filter send',0,1,'lin',1,'%'],
['fin','Fade in',.005,8,'log',.05,'s'],['fout','Fade out',.005,8,'log',.4,'s'],['ek','Euclid hits',1,16,'int',5,''],['en','Euclid steps',1,16,'int',8,''],['er','Euclid rotate',0,15,'int',0,'']];
const VP=[['a','Attack',.002,10,'log',.3,'s'],['d','Decay',.005,10,'log',1,'s'],['s','Sustain',0,1,'lin',.9,'%'],['r','Release',.01,15,'log',2,'s'],
['cut','Cutoff',30,18000,'log',18000,'Hz'],['res','Emphasis',0,1,'lin',.15,'%'],['key','Key tracking',0,1,'lin',0,'%'],['master','Master',0,1,'lin',.75,'%']];
const FXP=[['chDepth','Depth',0,1,'lin',.4,'%'],['chRate','Speed',.03,8,'log',.4,'Hz'],['chFb','Flange',0,.93,'lin',0,'%'],['chMix','Mix',0,1,'lin',0,'%'],
['dlFb','Feedback',0,.98,'lin',.45,'%'],['dlTime','Time',.02,2,'log',.45,'s'],['dlColor','Color',0,1,'lin',.4,'%'],['dlMix','Mix',0,1.5,'lin',0,'%'],
['rvSize','Size',0,1,'lin',.7,'%'],['rvColor','Color',0,1,'lin',.5,'%'],['rvPre','Pre-delay',0,.4,'lin',.02,'s'],['rvMix','Mix',0,1,'lin',.3,'%'],
['ptAge','Age',0,1,'lin',.3,'%'],['ptSlip','Slip',0,1,'lin',.2,'%'],['ptComp','Compress',0,1,'lin',.3,'%'],['ptMix','Mix',0,1,'lin',0,'%']];
const DIVS=[['1/32',.125],['1/16T',1/6],['1/16',.25],['1/8T',1/3],['1/8',.5],['1/4T',2/3],['1/4',1],['1/2',2],['1 bar',4],['2 bars',8]];
const SRC=['Off','Sine','Triangle','Square','Saw','Slow noise','Sample & hold','Lorenz x','Lorenz z','Pi digits','Rise then hold','Rise then fall','Velocity','Key'];
const FTYPES=['Low 12','Low 24','Band 12','High 12','Vowel','Rake'];
const MODT=['vol','len','den','spx','spy','rx','ry','tune','det','ts','pan','shp','tilt','skip','rev','tc','tw','send'];
const nrm=(d,v)=>d[4]==='log'?Math.log(v/d[2])/Math.log(d[3]/d[2]):d[4][0]==='p'?Math.pow((v-d[2])/(d[3]-d[2]),1/+d[4][1]):(v-d[2])/(d[3]-d[2]);
const den=(d,x)=>{x=x<0?0:x>1?1:x;return d[4]==='log'?d[2]*Math.pow(d[3]/d[2],x):d[4][0]==='p'?d[2]+(d[3]-d[2])*Math.pow(x,+d[4][1]):d[2]+(d[3]-d[2])*x};
const euclid=(k,n,r)=>{k=Math.min(k,n);const o=[];for(let i=0;i<n;i++)o.push(((((i+n-r%n)%n)*k)%n)<k?1:0);return o};
// ---------- the engine ----------
function makeEngine(sr,seed){
  const B=128,TAU=Math.PI*2,NV=16,MAXG=1024,EP={},NP=EMP.length;EMP.forEach((d,i)=>EP[d[0]]=i);
  let S=(seed||20261215)>>>0;const rnd=()=>{S=(S+0x6D2B79F5)|0;let t=Math.imul(S^S>>>15,1|S);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const WN=1024,WT=new Float32Array(WN+2);for(let i=0;i<=WN+1;i++)WT[i]=.5-.5*Math.cos(Math.PI*Math.min(1,i/WN));
  const tr=[];for(let i=0;i<8;i++)tr.push({n:0,sr:48000,lv:null,vol:1,on:true,tune:0});
  const cells=new Int8Array(64),cg=new Float32Array(64),cgt=new Float32Array(64),cem=new Int8Array(64),cseq=new Int32Array(64);let seq=0,placed=0;
  let P=null,cap=640,clock=0,tape=null,rec=null,dropped=0;
  const em=[];for(let e=0;e<4;e++)em.push({base:new Float64Array(NP),sync:false,div:4,snap:0,align:false,atk:false,pat:[1],mods:[]});
  let key=[0,2,4,5,7,9,11],keyRoot=0;
  // grains
  const G={v:new Uint8Array(MAXG),e:new Uint8Array(MAXG),t:new Uint8Array(MAXG),l:new Uint8Array(MAXG),pos:new Float64Array(MAXG),inc:new Float64Array(MAXG),n:new Int32Array(MAXG),i:new Int32Array(MAXG),gl:new Float32Array(MAXG),gr:new Float32Array(MAXG),A:new Int32Array(MAXG),R:new Int32Array(MAXG),id:new Int32Array(MAXG)};let ng=0,gid=0;
  const bus=new Float32Array(NV*4*2*B),busOn=new Uint8Array(NV*4),tail=new Int32Array(NV*4);
  const V=[];for(let i=0;i<NV;i++)V.push({on:false,gate:false,id:null,note:60,vel:1,env:0,st:0,age:0,fresh:true,nx:new Float64Array(64),sq:new Int32Array(64),
    ph:new Float64Array(10),hold:new Float64Array(10),prev:new Float64Array(10),step:new Int32Array(10),me:new Float64Array(10),ms:new Int8Array(10),lz:[],pv:new Float64Array(4*NP),cut:18000,res:.2,tone:new Float64Array(4*4),flt:new Float64Array(4*2*8),rk:null,rkp:0,rkph:0});
  V.forEach(v=>{for(let i=0;i<10;i++)v.lz.push([1,1,20])});
  const PI='31415926535897932384626433832795028841971693993751058209749445923078164062862089986280348253421170679';
  // effects
  const DL=Math.ceil(sr*2.1)+8,mk=n=>[new Float32Array(n),new Float32Array(n)],ch=mk(Math.ceil(sr*.06)),dl=mk(DL),pre=mk(Math.ceil(sr*.42)),sl=mk(Math.ceil(sr*.06));
  let chp=0,chph=0,dlp=0,prep=0,slp=0,slph=0,slph2=0,slr=0,dlt=0,cenv=0;const dst=new Float64Array(8),pst=new Float64Array(12),rst=new Float64Array(8),rlp=new Float64Array(8),rhp=new Float64Array(8);
  const FL=[.0297,.0371,.0411,.0437,.0533,.0617,.0683,.0797].map(x=>Math.round(x*sr)|1),FD=FL.map(n=>new Float32Array(n+400)),FPH=FL.map((_,i)=>i/8);let fp=0;
  const AL=[142,107,379,277].map(x=>Math.round(x*sr/29761)),AP=[0,1].map(c=>AL.map(n=>({b:new Float32Array(n+(c?23:0)),p:0})));
  const C={};let cInit=false;const LA=Math.round(sr*.003),lb=mk(LA+1);let lp=0,lg=1,lh=0,dc=new Float64Array(4);
  const ev=[],EVM=240;let evn=0;const evb=new Float32Array(EVM*6);
  // curve lanes run on one shared clock and take the place of a control's setting
  const eb=[0,1,2,3].map(()=>new Float64Array(NP)),lo={},LX=[],LY=[],LI=[];let lbeat=0;
  function laneAt(d,x,i){if(i>=d.length||d[i][0]>x)i=0;while(i+1<d.length&&d[i+1][0]<=x)i++;laneAt.i=i;const a=d[i],c=a[2];if(c===9)return a[1];const b=d[i+1],x1=b?b[0]:1,y1=b?b[1]:d[0][1];let u=(x-a[0])/(x1-a[0]);if(c>0)u=Math.pow(u,1+c*3);else if(c<0)u=1-Math.pow(1-u,1-c*3);return a[1]+(y1-a[1])*u}
  function lanes(){for(let e=0;e<4;e++)eb[e].set(em[e].base);for(const k in lo)delete lo[k];const L=P.lanes;if(!L||!L.length)return;const n=P.lb*4,k1=P.ls>0?1-Math.exp(-B/(sr*.6*P.ls*P.ls)):1;
    for(let i=0;i<L.length;i++){const l=L[i];if(!l.on||!l.d.length)continue;const x=(lbeat/n*l.r)%1;let y=laneAt(l.d,x,LI[i]||0);LI[i]=laneAt.i;y=.5+(y-.5)*P.ld;LY[i]=LY[i]===undefined?y:LY[i]+(y-LY[i])*k1;y=LY[i];LX[i]=x;
      const k=EP[l.t],d=k!==undefined?EMP[k]:VP.find(q=>q[0]===l.t)||FXP.find(q=>q[0]===l.t);if(!d)continue;let v=den(d,l.lo+(l.hi-l.lo)*y);
      if(l.t==='tune'&&P.lq){let b=0,bd=99;const w=Math.round(v);for(let z=w-6;z<=w+6;z++)if(key.indexOf(((z%12)+12)%12)>=0&&Math.abs(z-v)<bd){bd=Math.abs(z-v);b=z}v=b}
      if(k!==undefined){for(let e=0;e<4;e++)if(l.e===4||l.e===e)eb[e][k]=v}else lo[l.t]=v}
    lbeat+=B/sr*P.bpm/60}
  function setPatch(p){P=p;
    for(let e=0;e<4;e++){const q=p.em[e],E=em[e];for(let i=0;i<NP;i++)E.base[i]=q[EMP[i][0]];E.sync=!!q.sync;E.div=q.div;E.snap=q.snap|0;E.align=!!q.align;E.atk=!!q.atk;E.pat=euclid(q.ek,q.en,q.er)}
    for(let i=0;i<8;i++){tr[i].vol=p.tv[i];tr[i].tune=p.tt[i]}
    key=p.scale||key;keyRoot=p.root||0;
    for(const d of VP)if(C[d[0]]===undefined)C[d[0]]=p.v[d[0]];for(const d of FXP)if(C[d[0]]===undefined)C[d[0]]=p.fx[d[0]]}
  function setCells(a){placed=0;for(let i=0;i<64;i++){const c=a[i];if(c){placed++;if(cells[i]!==c){cells[i]=c;cseq[i]=++seq}cem[i]=c-1;cgt[i]=1}else{cells[i]=0;cgt[i]=0}}}
  function noteOn(id,note,vel){
    let v=V.find(v=>v.on&&v.gate&&v.id===id);if(v)return;
    v=V.find(v=>!v.on)||V.filter(v=>!v.gate).sort((a,b)=>a.env-b.env)[0]||V.slice().sort((a,b)=>a.age-b.age)[0];
    const i=V.indexOf(v);if(v.on)for(let g=ng-1;g>=0;g--)if(G.v[g]===i)kill(g);
    v.on=v.gate=v.fresh=true;v.id=id;v.note=note;v.vel=vel;v.env=0;v.st=1;v.age=++seq;v.sq.fill(-1);v.tone.fill(0);v.flt.fill(0);v.me.fill(0);v.ms.fill(1);v.step.fill(0);
    if(v.rk)v.rk.fill(0);
    for(let m=0;m<10;m++){const M=P.mods[m];v.ph[m]=M?M.ph:0;v.hold[m]=rnd()*2-1;v.prev[m]=rnd()*2-1;v.lz[m]=[1+rnd()*9,1+rnd()*9,15+rnd()*15]}}
  const noteOff=id=>{for(const v of V)if(v.on&&v.id===id)v.gate=false};
  const panic=()=>{for(const v of V)v.gate=false};
  function kill(g){ng--;if(g!==ng)for(const k in G)G[k][g]=G[k][ng]}
  function mods(v){ // ten modulators per voice; each may bend the size or speed of the next one
    const pv=v.pv;for(let e=0;e<4;e++)pv.set(eb[e],e*NP);v.cut=C.cut;v.res=C.res;let nsz=0,nsp=0;
    for(let m=0;m<10;m++){const M=P.mods[m];if(!M||!M.src){nsz=nsp=0;continue}
      const sp=M.sp*Math.pow(2,nsp*4),sz=Math.max(-1,Math.min(1,M.sz+nsz));nsz=nsp=0;let x=0;const s=M.src,dt=B/sr;
      if(s<=6||s===9){const o=v.ph[m];v.ph[m]+=sp*dt;let wrap=false;if(v.ph[m]>=1){v.ph[m]-=Math.floor(v.ph[m]);wrap=true}const f=v.ph[m];
        if(s===1)x=Math.sin(TAU*f);else if(s===2)x=f<.25?4*f:f<.75?2-4*f:4*f-4;else if(s===3)x=f<.5?1:-1;else if(s===4)x=2*f-1;
        else{if(wrap){v.prev[m]=v.hold[m];v.hold[m]=rnd()*2-1;v.step[m]++}if(s===5){const u=f*f*(3-2*f);x=v.prev[m]+(v.hold[m]-v.prev[m])*u}else if(s===6)x=v.hold[m];else x=PI.charCodeAt(v.step[m]%PI.length)/4.5-32/3-1}}
      else if(s===7||s===8){const L=v.lz[m];let h=sp*.75*dt,n=Math.max(1,Math.ceil(h/.01));h/=n;while(n--){const a=L[0],b=L[1],c=L[2],mx=a+h/2*10*(b-a),my=b+h/2*(a*(28-c)-b),mz=c+h/2*(a*b-8/3*c);L[0]+=h*10*(my-mx);L[1]+=h*(mx*(28-mz)-my);L[2]+=h*(mx*my-8/3*mz)}x=s===7?L[0]/19:(L[2]-24.5)/21}
      else if(s===10||s===11){if(s===10?v.gate:v.ms[m]){v.me[m]+=dt/M.a;if(v.me[m]>=1){v.me[m]=1;v.ms[m]=0}}else v.me[m]*=Math.exp(-dt/(M.r/3));x=v.me[m]}
      else if(s===12)x=v.vel*2-1;else x=(v.note-60)/24;
      if(M.uni&&s<10)x=.5+.5*x;x*=sz;v['m'+m]=x;
      const t=M.t;if(t==='cut')v.cut*=Math.pow(2,x*6);else if(t==='res')v.res+=x;else if(t==='nsz')nsz=x;else if(t==='nsp')nsp=x;
      else{const k=EP[t],d=EMP[k];if(k!==undefined)for(let e=0;e<4;e++)if(M.e===4||M.e===e){const j=e*NP+k;if(t==='tune')pv[j]+=x*12;else if(t==='rx'||t==='ry')pv[j]+=x*8;else pv[j]=den(d,nrm(d,pv[j])+x)}}}
    if(P.v.key)v.cut*=Math.pow(2,(v.note-60)/12*P.v.key)}
  function spawn(vi,v,c,off,first){
    const e=cem[c],o=e*NP,pv=v.pv,E=em[e];
    if(rnd()<pv[o+EP.skip])return 0;if(ng>=cap){dropped++;return 0}
    let x=(c&7)+pv[o+EP.rx],y=(c>>3)+pv[o+EP.ry];const sx=pv[o+EP.spx],sy=pv[o+EP.spy];
    if(sx>0)x+=sx*(2*rnd()-1);if(sy>0)y+=sy*(2*rnd()-1);
    if(E.align){x=Math.round(x);y=Math.round(y)}else x=Math.floor(x+rnd()); // between two tracks, grains are shared out in proportion
    if(Number.isInteger(x)===false)x=Math.floor(x);
    x=((x%8)+8)%8;y=((y%8)+8)%8;const T=tr[x];if(!T.n)return 0;
    let st=v.note-60+pv[o+EP.tune]+pv[o+EP.det]/100+T.tune,sp=pv[o+EP.ts];
    if(sp>0){let r=sp*(2*rnd()-1);const q=E.snap;if(q===1)r=Math.round(r/7)*7;else if(q===2)r=Math.round(r/12)*12;else if(q===3){const a=[-12,-7,-5,0,5,7,12];let b=0;for(const z of a)if(Math.abs(z-r)<Math.abs(b-r))b=z;r=b}
      else if(q===4){const pc=((v.note-keyRoot)%12+12)%12;let b=0,bd=99;for(let z=-12;z<=12;z++){const w=((pc+z)%12+12)%12;if(key.indexOf(w)>=0&&Math.abs(z-r)<bd){bd=Math.abs(z-r);b=z}}r=b}st+=r}
    const ratio=Math.pow(2,st/12)*T.sr/sr,cl=T.n/8;let a=y*cl,span=Math.min(pv[o+EP.len]*cl,T.n-a-4);if(span<8)span=8;if(a+span>T.n-4)a=T.n-4-span;
    let n=Math.max(48,Math.round(span/ratio));const g=ng++,rev=rnd()<pv[o+EP.rev];
    let l=0,rr=ratio;while(rr>1.42&&l<3){rr/=2;l++}
    G.v[g]=vi;G.e[g]=e;G.t[g]=x;G.l[g]=l;const s=1/(1<<l);G.pos[g]=(rev?a+span-1:a)*s;G.inc[g]=(rev?-1:1)*rr;G.n[g]=n;G.i[g]=-off;G.id[g]=++gid;
    const sh=pv[o+EP.shp],ti=pv[o+EP.tilt];let A=Math.max(sr*.0012,n*sh*(.5+.5*ti)),R=Math.max(sr*.0012,n*sh*(.5-.5*ti));if(A+R>n){const k=n/(A+R);A*=k;R*=k}
    if(first&&E.atk)A=Math.min(A,sr*.0015);G.A[g]=Math.max(1,A);G.R[g]=Math.max(1,R);
    const nd=E.sync?1:pv[o+EP.den],amp=pv[o+EP.vol]*pv[o+EP.vol]*T.vol*T.vol/Math.sqrt(1-.625*(A+R)/n)/Math.sqrt(Math.max(1,nd))/Math.pow(Math.max(1,placed),.35)*cg[c];
    const p=pv[o+EP.pan]*(2*rnd()-1);G.gl[g]=amp*Math.min(1,Math.cos((p+1)*Math.PI/4)*Math.SQRT2);G.gr[g]=amp*Math.min(1,Math.sin((p+1)*Math.PI/4)*Math.SQRT2);
    if(evn<EVM){const k=evn*6;evb[k]=x;evb[k+1]=a/cl;evb[k+2]=span/cl;evb[k+3]=n/sr;evb[k+4]=rev?-e-1:e+1;evb[k+5]=amp;evn++}
    return n}
  function schedule(vi,v){
    const pv=v.pv,bpm=P.bpm;
    for(let c=0;c<64;c++){if(!cells[c]&&cg[c]<.001){v.sq[c]=-1;continue}
      const e=cem[c],E=em[e],o=e*NP,fresh=v.sq[c]!==cseq[c];
      if(E.sync){const st=DIVS[E.div][1]*60/bpm*sr,a=clock/st,k0=Math.ceil(a-1e-9);if(fresh)v.sq[c]=cseq[c];
        for(let k=k0;k*st<clock+B;k++)if(E.pat[k%E.pat.length]){let off=Math.max(0,k*st-clock)|0;off+=pv[o+EP.jit]>0?Math.floor(rnd()*pv[o+EP.jit]*Math.max(0,B-1-off)):0;spawn(vi,v,c,off,true)}}
      else{let first=false;if(fresh){v.sq[c]=cseq[c];first=E.atk;v.nx[c]=E.atk?0:-1}
        if(v.nx[c]<0){ // start anywhere inside one interval so many emitters don't fire together
          v.nx[c]=rnd()*len0(v,c)/pv[o+EP.den]}
        let guard=0;while(v.nx[c]<B&&guard++<64){let n=spawn(vi,v,c,v.nx[c]|0,first);first=false;if(!n)n=len0(v,c);const j=pv[o+EP.jit];
          v.nx[c]+=Math.max(sr*.0007,n/pv[o+EP.den]*(1-j+j*-Math.log(1-rnd()*.9999)))}
        v.nx[c]-=B;if(v.nx[c]<0)v.nx[c]=0}}}
  function len0(v,c){const o=cem[c]*NP,T=tr[c&7],n=T.n||480000;return Math.min(v.pv[o+EP.len],8-(c>>3))*n/8/(Math.pow(2,(v.note-60+v.pv[o+EP.tune])/12)*T.sr/sr)}
  function renderGrains(){
    for(let g=ng-1;g>=0;g--){const vi=G.v[g],b=vi*4+G.e[g],lv=tr[G.t[g]].lv;if(!lv){kill(g);continue}
      if(!busOn[b]){busOn[b]=1;bus.fill(0,b*2*B,(b+1)*2*B)}
      const D=lv[G.l[g]],L=D[0],R=D[1],bl=b*2*B,br=bl+B,n=G.n[g],A=G.A[g],Re=G.R[g],gl=G.gl[g],gr=G.gr[g],inc=G.inc[g],ka=WN/A,kr=WN/Re,M=L.length-3;let i=G.i[g],p=G.pos[g],s=0;
      if(i<0){s=-i;i=0;if(s>=B){G.i[g]+=B;continue}}
      const end=Math.min(B,s+n-i),ra=n-Re;
      for(;s<end;s++,i++){let q=p|0,f=p-q;if(q<1){q=1;f=0}else if(q>M){q=M;f=0}const w=i<A?WT[i*ka|0]:i>=ra?WT[(n-i)*kr|0]:1;p+=inc;
        let a=L[q-1],x=L[q],c=L[q+1],d=L[q+2],k=.5*(c-a),m=a-2.5*x+2*c-.5*d,h=.5*(d-a)+1.5*(x-c);bus[bl+s]+=gl*w*(((h*f+m)*f+k)*f+x);
        a=R[q-1];x=R[q];c=R[q+1];d=R[q+2];k=.5*(c-a);m=a-2.5*x+2*c-.5*d;h=.5*(d-a)+1.5*(x-c);bus[br+s]+=gr*w*(((h*f+m)*f+k)*f+x)}
      if(i>=n)kill(g);else{G.i[g]=i;G.pos[g]=p}}}
  const VOW=[[325,700,2530],[400,1920,2560],[400,800,2830],[270,2290,3010],[730,1090,2440]];
  function svf(st,o,f,Q,type,buf,k,wet,buf2){ // trapezoidal state-variable filter
    const g=Math.tan(Math.PI*Math.min(.45*sr,f)/sr),r=1/Q,a1=1/(1+g*(g+r)),a2=g*a1,a3=g*a2;let i1=st[o],i2=st[o+1];
    for(let i=0;i<B;i++){const x=buf[k+i],v3=x-i2,v1=a1*i1+a2*v3,v2=i2+a2*i1+a3*v3;i1=2*v1-i1;i2=2*v2-i2;const y=type===0?v2:type===1?v1*r:x-r*v1-v2;if(buf2)buf2[i]+=wet*y;else buf[k+i]=x+wet*(y-x)}
    st[o]=Math.abs(i1)<1e-20?0:i1;st[o+1]=Math.abs(i2)<1e-20?0:i2}
  const tmp=new Float32Array(B),sl0=new Float32Array(B),sr0=new Float32Array(B),outL=new Float32Array(B),outR=new Float32Array(B);
  function voiceOut(vi,v,e0,e1){
    for(let e=0;e<4;e++){const b=vi*4+e;if(!busOn[b]){if(tail[b]<=0)continue;bus.fill(0,b*2*B,(b+1)*2*B);tail[b]-=B}else{busOn[b]=0;tail[b]=sr*.3|0}
      const o=e*NP,pv=v.pv,w=pv[o+EP.tw],c=pv[o+EP.tc],k0=b*2*B;
      if(w<.995){const hi=Math.min(sr*.45,c*Math.pow(2,.15+w*7)),lo=Math.max(5,c/Math.pow(2,.15+w*7)),kl=1-Math.exp(-TAU*hi/sr),kh=1-Math.exp(-TAU*lo/sr);
        for(let s=0;s<2;s++){let a=v.tone[e*4+s*2],h=v.tone[e*4+s*2+1];const k=k0+s*B;for(let i=0;i<B;i++){a+=kl*(bus[k+i]-a);h+=kh*(a-h);bus[k+i]=a-h}v.tone[e*4+s*2]=a;v.tone[e*4+s*2+1]=h}}
      const fs=pv[o+EP.filt],ty=P.v.type|0,cut=Math.max(20,Math.min(sr*.45,v.cut)),res=Math.max(0,Math.min(1,v.res));
      if(fs>.001&&!(ty<2&&cut>=17900&&res<.2)){const Q=.6*Math.pow(40,res*res);
        for(let s=0;s<2;s++){const k=k0+s*B,so=(e*2+s)*8;
          if(ty===0)svf(v.flt,so,cut,Q,0,bus,k,fs);else if(ty===1){if(fs>.999){svf(v.flt,so,cut,.6,0,bus,k,1);svf(v.flt,so+2,cut,Q,0,bus,k,1)}else{tmp.set(bus.subarray(k,k+B));svf(v.flt,so,cut,.6,0,bus,k,1);svf(v.flt,so+2,cut,Q,0,bus,k,1);for(let i=0;i<B;i++)bus[k+i]=tmp[i]+fs*(bus[k+i]-tmp[i])}}
          else if(ty===2)svf(v.flt,so,cut,Q,1,bus,k,fs);else if(ty===3)svf(v.flt,so,cut,Q,2,bus,k,fs);
          else if(ty===4){const u=Math.max(0,Math.min(3.999,Math.log2(cut/30)/Math.log2(600)*4)),i0=u|0,f=u-i0;tmp.fill(0);for(let j=0;j<3;j++)svf(v.flt,so+j*2,VOW[i0][j]+(VOW[i0+1][j]-VOW[i0][j])*f,[6,9,12][j],1,bus,k,[2.6,1.9,1.2][j],tmp);const m=fs*Math.min(1,res*1.0);for(let i=0;i<B;i++)bus[k+i]+=m*(tmp[i]-bus[k+i])}
          else{const N=4096;if(!v.rk)v.rk=new Float32Array(8*N);const D=Math.max(2,Math.min(N-4,sr/Math.max(20,cut))),base=(e*2+s)*N,x2=res*2-1,fb=Math.sign(x2)*Math.min(.96,Math.abs(x2)*1.92),am=Math.max(0,Math.abs(x2)-.5)*2;let p=v.rkp;
            for(let i=0;i<B;i++){const q=p-D+N*2,a=Math.floor(q),f=q-a,y=v.rk[base+(a&4095)]*(1-f)+v.rk[base+((a+1)&4095)]*f,m=am?1-am*.5*(1+Math.sin(v.rkph+i*TAU*3/sr)):1,x=bus[k+i],z=x+fb*m*y;v.rk[base+(p&4095)]=z;bus[k+i]=x+fs*(z*(1-.6*Math.abs(fb))-x);p++}}}}
      const se=pv[o+EP.send],a0=e0*v.vel,da=(e1-e0)*v.vel/B;
      for(let i=0;i<B;i++){const a=a0+da*(i+1),l=bus[k0+i]*a,r=bus[k0+B+i]*a;sl0[i]+=l*se;sr0[i]+=r*se;outL[i]+=l*(1-se);outR[i]+=r*(1-se)}}
    v.rkp=(v.rkp+B)&0xffffff;v.rkph=(v.rkph+B*TAU*3/sr)%TAU}
  const frac=(b,p,d)=>{const n=b.length;let q=p-d;while(q<0)q+=n;if(q>=n)q-=n;const a=q|0,f=q-a;return b[a]+f*(b[a+1===n?0:a+1]-b[a])};
  function effects(){const L=sl0,R=sr0;
    if(C.chMix>.0005){const m=C.chMix,dp=C.chDepth*C.chDepth*.009,n=ch[0].length;for(let i=0;i<B;i++){chph+=C.chRate/sr;if(chph>=1)chph--;const a=Math.sin(TAU*chph),b=Math.cos(TAU*chph),l=frac(ch[0],chp,(.0012+dp*(1+a)+.004*C.chDepth)*sr),r=frac(ch[1],chp,(.0012+dp*(1+b)+.004*C.chDepth)*sr);ch[0][chp]=L[i]+C.chFb*l;ch[1][chp]=R[i]+C.chFb*r;chp=chp+1===n?0:chp+1;const g=1-.5*m,w=m*(1-.45*C.chFb)*.75;L[i]=L[i]*g+l*w;R[i]=R[i]*g+r*w}}
    const dt=P.fx.dlSync?Math.min(2,DIVS[P.fx.dlDiv][1]*60/P.bpm):C.dlTime;if(!dlt)dlt=dt;
    {const m=C.dlMix,fb=C.dlFb,pg=P.fx.dlPong,co=C.dlColor,kl=1-Math.exp(-TAU*(16000*Math.pow(.07,co))/sr),kh=1-Math.exp(-TAU*(20+330*co*co)/sr),ks=1-Math.exp(-1/(.12*sr));
      for(let i=0;i<B;i++){dlt+=(dt-dlt)*ks;let l=frac(dl[0],dlp,dlt*sr),r=frac(dl[1],dlp,dlt*sr);dst[0]+=kl*(l-dst[0]);dst[1]+=kh*(dst[0]-dst[1]);l=dst[0]-dst[1];dst[2]+=kl*(r-dst[2]);dst[3]+=kh*(dst[2]-dst[3]);r=dst[2]-dst[3];
        const c=x=>x>1?1.5-.5/x:x<-1?-1.5-.5/x:x;if(pg){dl[0][dlp]=c((L[i]+R[i])*.7+fb*r);dl[1][dlp]=c(fb*l)}else{dl[0][dlp]=c(L[i]+fb*l);dl[1][dlp]=c(R[i]+fb*r)}dlp=dlp+1===DL?0:dlp+1;if(m>.0005){L[i]+=l*m;R[i]+=r*m}}}
    {const m=C.rvMix,sz=C.rvSize,frz=sz>.995,rt=.25*Math.pow(160,sz),co=C.rvColor,n=pre[0].length,pd=C.rvPre*sr+1,damp=frz?1:1-Math.exp(-TAU*(1800+9000*co)/sr),klo=1-Math.exp(-TAU*(frz?1:90)/sr),gs=FL.map(d=>frz?1:Math.pow(10,-3*d/sr/rt)),inn=frz?0:.35,kc=1-Math.exp(-TAU*(1200*Math.pow(13,co))/sr),kcl=1-Math.exp(-TAU*(20+260*co*co)/sr),y=new Float64Array(8);
      for(let i=0;i<B;i++){pre[0][prep]=L[i];pre[1][prep]=R[i];let a=frac(pre[0],prep,pd-1),b=frac(pre[1],prep,pd-1);prep=prep+1===n?0:prep+1;
        for(let c=0;c<2;c++){let x=c?b:a;for(let j=0;j<4;j++){const q=AP[c][j],g=j<2?.75:.625,d=q.b[q.p],z=x-g*d;q.b[q.p]=z;q.p=q.p+1===q.b.length?0:q.p+1;x=d+g*z}if(c)b=x;else a=x}
        let sum=0;for(let j=0;j<8;j++){const q=FD[j];let dm=FL[j];if(!frz){FPH[j]+=(.21+.07*j)/sr;if(FPH[j]>=1)FPH[j]--;dm+=12*(FPH[j]<.5?4*FPH[j]-1:3-4*FPH[j])}const x=frac(q,fp%q.length,dm);rst[j]+=damp*(x-rst[j]);rlp[j]+=klo*(rst[j]-rlp[j]);y[j]=(frz?x:rst[j]-rlp[j]*.6)*gs[j];sum+=y[j]}
        sum*=.25;for(let j=0;j<8;j++)FD[j][fp%FD[j].length]=y[j]-sum+inn*(j&1?b:a)*(j&2?1:-1);fp++;
        if(m>.0005){let l=(y[0]+y[2]-y[4]+y[6])*.8,r=(y[1]+y[3]-y[5]+y[7])*.8;rhp[0]+=kc*(l-rhp[0]);rhp[1]+=kc*(r-rhp[1]);rhp[2]+=kcl*(rhp[0]-rhp[2]);rhp[3]+=kcl*(rhp[1]-rhp[3]);l=rhp[0]-rhp[2];r=rhp[1]-rhp[3];const d=Math.cos(m*Math.PI/2),w=Math.sin(m*Math.PI/2);L[i]=L[i]*d+l*w*1.25;R[i]=R[i]*d+r*w*1.25}}}
    if(C.ptMix>.0005){const m=C.ptMix,ag=C.ptAge,sp=C.ptSlip,cp=C.ptComp,n=sl[0].length,kl=1-Math.exp(-TAU*17000*Math.pow(.1,ag)/sr),kh=1-Math.exp(-TAU*(15+260*ag*ag)/sr),at=1-Math.exp(-1/(.006*sr)),re=1-Math.exp(-1/(.16*sr));
      for(let i=0;i<B;i++){slph+=.83/sr;if(slph>=1){slph--;slr=rnd()}slph2+=7.3/sr;if(slph2>=1)slph2--;const d=(.012+sp*sp*(.006*Math.sin(TAU*slph)*(.6+.4*slr)+.00035*Math.sin(TAU*slph2)))*sr;sl[0][slp]=L[i];sl[1][slp]=R[i];let l=frac(sl[0],slp,d),r=frac(sl[1],slp,d);slp=slp+1===n?0:slp+1;
        const dv=1+ag*1.6;pst[0]+=kl*(l-pst[0]);pst[1]+=kl*(pst[0]-pst[1]);pst[2]+=kh*(pst[1]-pst[2]);l=Math.tanh((pst[1]-pst[2])*dv)/dv;pst[3]+=kl*(r-pst[3]);pst[4]+=kl*(pst[3]-pst[4]);pst[5]+=kh*(pst[4]-pst[5]);r=Math.tanh((pst[4]-pst[5])*dv)/dv;
        const pk=Math.max(Math.abs(l),Math.abs(r));cenv+=(pk>cenv?at:re)*(pk-cenv);const g=Math.pow(Math.max(1,cenv/.06),-.75*cp)*(1+cp*2.2);L[i]+=m*(l*g-L[i]);R[i]+=m*(r*g-R[i])}}}
  function block(oL,oR){
    outL.fill(0);outR.fill(0);sl0.fill(0);sr0.fill(0);if(!P)return;
    const cs=1-Math.exp(-B/(.02*sr));lanes();for(const d of VP){const k=d[0];C[k]+=((lo[k]===undefined?P.v[k]:lo[k])-C[k])*(cInit?cs:1)}for(const d of FXP){const k=d[0];C[k]+=((lo[k]===undefined?P.fx[k]:lo[k])-C[k])*(cInit?cs:1)}cInit=true;
    for(let c=0;c<64;c++)if(cg[c]!==cgt[c]){const q=em[cem[c]].base,T=q[cgt[c]>cg[c]?EP.fin:EP.fout],s=B/sr/T;cg[c]=cgt[c]>cg[c]?Math.min(1,cg[c]+s):Math.max(0,cg[c]-s)}
    const envs=[];for(let i=0;i<NV;i++){const v=V[i];if(!v.on)continue;mods(v);const e0=v.env,dt=B/sr;
      if(!v.gate)v.env*=Math.exp(-dt/(P.v.r/4));else if(v.st===1){v.env+=dt/P.v.a;if(v.env>=1){v.env=1;v.st=2}}else v.env+=(P.v.s-v.env)*(1-Math.exp(-dt/(P.v.d/3)));
      if(v.gate||v.env>2e-3)schedule(i,v);envs.push(i,e0);if(!v.gate&&v.env<2e-5){v.on=false;for(let g=ng-1;g>=0;g--)if(G.v[g]===i)kill(g);for(let e=0;e<4;e++)tail[i*4+e]=0}}
    renderGrains();for(let k=0;k<envs.length;k+=2)if(V[envs[k]].on)voiceOut(envs[k],V[envs[k]],envs[k+1],V[envs[k]].env);
    effects();const mv=C.master*C.master*5*(P.trim||1);
    for(let i=0;i<B;i++){let l=(outL[i]+sl0[i])*mv,r=(outR[i]+sr0[i])*mv;
      if(tape){let a=0,b=0;for(const k of tape.d){const g=k.c+(k.g-k.c)*.002;k.c=g;if(g>1e-5&&tape.p<k.L.length){a+=k.L[tape.p]*g;b+=k.R[tape.p]*g}}l+=a;r+=b;tape.p++;if(tape.p>=tape.n)tape.p=0}
      const ol=l;dc[0]+=(l-dc[0])*.0008;l-=dc[0];dc[1]+=(r-dc[1])*.0008;r-=dc[1];
      if(rec){if(rec.i<rec.L.length){rec.L[rec.i]=l;rec.R[rec.i++]=r}else rec.done=true}
      const pk=Math.max(Math.abs(l),Math.abs(r)),t=pk>.94?.94/pk:1;if(t<=lh||lh===0){lh=t;limN=LA}else if(limN>0)limN--;else lh=1;lg+=lh<lg?(lh-lg)*(5.5/LA):(lh-lg)*(1/(.12*sr));
      const dlq=lp+1>LA?0:lp+1;lb[0][lp]=l;lb[1][lp]=r;lp=dlq;const a=lb[0][lp]*lg,b=lb[1][lp]*lg;oL[i]=a>.985?.985:a<-.985?-.985:a;oR[i]=b>.985?.985:b<-.985?-.985:b}
    clock+=B}
  let limN=0;
  return{block,setPatch,setCells,noteOn,noteOff,panic,setTrack(i,t){for(let g=ng-1;g>=0;g--)if(G.t[g]===i)kill(g);Object.assign(tr[i],t)},setCap(n){cap=Math.max(24,Math.min(MAXG,n))},
    setTape(t){if(!t){tape=null;return}tape={p:t.p||0,n:t.n,d:t.d.map(d=>({L:d.L,R:d.R,g:d.g,c:0}))}},tapeGain(i,g){if(tape&&tape.d[i])tape.d[i].g=g},
    startRec(s){rec={L:new Float32Array(Math.round(s*sr)),R:new Float32Array(Math.round(s*sr)),i:0}},stopRec(){const r=rec;rec=null;return r&&{L:r.L.subarray(0,r.i),R:r.R.subarray(0,r.i)}},recDone:()=>rec&&rec.done,recPos:()=>rec?rec.i/sr:0,
    events(){const e=evb.slice(0,evn*6);evn=0;return e},stats:()=>({lx:LX.slice(0,P&&P.lanes?P.lanes.length:0),ly:LY.slice(0,12),lbeat,ng,cap,dropped,voices:V.filter(v=>v.on).length,clock,tp:tape?tape.p/sr:0,mod:(v=>v?Array.from({length:10},(_,m)=>v['m'+m]||0):null)(V.find(v=>v.on&&v.gate))}),V,G,tr,em,C}}
// half-band copies for clean upward pitch shifts
function mips(L,R){const out=[[L,R]];const K=15,h=[];let sm=0;for(let i=-K;i<=K;i++){const s=i?Math.sin(Math.PI*i*.46)/(Math.PI*i):.46,w=.42+.5*Math.cos(Math.PI*i/(K+1))+.08*Math.cos(2*Math.PI*i/(K+1));h.push(s*w);sm+=s*w}
  for(let l=1;l<4;l++){out.push(out[l-1].map(x=>{const n=(x.length>>1)+4,y=new Float32Array(n);for(let i=0;i<n;i++){let a=0,c=i*2;for(let k=-K;k<=K;k++){const j=c+k;if(j>=0&&j<x.length)a+=x[j]*h[k+K]}y[i]=a/sm}return y}))}return out}
