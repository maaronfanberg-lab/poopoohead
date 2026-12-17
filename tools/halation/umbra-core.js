// UMBRA engine: stereo-per-voice hybrid synth falling into a 16-line orthogonal feedback-delay void.
const LIST=(()=>{const L=[];
const c=(id,g,n,min,max,def,tap,unit)=>L.push({id,g,n,min,max,def,tap:tap||0,unit:unit||'%'});
const e=(id,g,n,opts,def)=>L.push({id,g,n,opts,min:0,max:opts.length-1,def,e:1});
const BEATS=['1/4 beat','1/2 beat','1 beat','2 beats','4 beats','8 beats','16 beats','32 beats'];
e('wTab','Wave','Table',['Saw Square','Bessel','Formant','Primes','Weierstrass','Logistic'],0);
c('wLvl','Wave','Level',0,1,.7);c('wPos','Wave','Position',0,1,.2);c('wBend','Wave','Bend',-1,1,0);
c('wStag','Wave','Stagger',0,1,.2);c('wMirr','Wave','Mirror',0,1,.2);c('wDet','Wave','Ear detune',0,30,5,0,'ct');
e('wOct','Wave','Octave',['-2','-1','0','+1','+2'],2);
e('fAlg','FM','Algorithm',['Stack','Twin stacks','Three pairs','Branch','Fan','Organ'],2);
c('fLvl','FM','Level',0,1,0);c('fIdx','FM','Index',0,1,.3);
e('fRat','FM','Ratios',['1 1 1','1 2 3','1 3 5','1 2 7','1 √2','1 φ','1 3.5'],1);
c('fFb','FM','Feedback',0,1,0);c('fSpr','FM','Ear spread',0,1,.2);e('fOct','FM','Octave',['-2','-1','0','+1','+2'],2);
c('sLvl','Sub','Level',0,1,.3);e('sOct','Sub','Octave',['0','-1','-2'],1);c('sShp','Sub','Shape',0,1,0);
c('nLvl','Noise','Level',0,1,0);c('nCol','Noise','Colour',0,1,.4);
c('tLvl','Strike','Level',0,1,0);c('tRat','Strike','Ratio',.5,12,3.5,1,'x');c('tDec','Strike','Decay',.005,.8,.08,1,'s');
for(const k of['1','2']){e('q'+k+'T','Filter '+k,'Type',['Off','Low pass','Band pass','High pass','Comb'],k==='1'?1:0);
c('q'+k+'F','Filter '+k,'Frequency',30,16000,k==='1'?3000:600,1,'Hz');c('q'+k+'R','Filter '+k,'Feedback',0,1,.15);
c('q'+k+'K','Filter '+k,'Key track',0,1,.3);c('q'+k+'S','Filter '+k,'Ear spread',0,2,.2,0,'oct')}
c('aA','Amp','Attack',.002,8,.05,1,'s');c('aD','Amp','Decay',.01,10,1,1,'s');c('aS','Amp','Sustain',0,1,.8);c('aR','Amp','Release',.01,12,.8,1,'s');
c('eA','Envelope 2','Attack',.002,8,.01,1,'s');c('eD','Envelope 2','Decay',.01,12,1.2,1,'s');
for(const k of['1','2']){e('l'+k+'W','LFO '+k,'Shape',['Sine','Triangle','Ramp','Square','Lorenz'],0);c('l'+k+'R','LFO '+k,'Rate',.02,20,k==='1'?.15:.9,1,'Hz');
c('l'+k+'S','LFO '+k,'Stagger',0,1,.5);c('l'+k+'M','LFO '+k,'Mirror',0,1,0)}
for(const k of['1','2']){e('m'+k+'R','Meta '+k,'Cycle',BEATS,k==='1'?4:2);e('m'+k+'P','Meta '+k,'Play',['Loop','Once','Ping pong'],0);
e('m'+k+'N','Meta '+k,'Stages',['2','3','4','5','6','7','8'],6);c('m'+k+'C','Meta '+k,'Curve',-1,1,0);
c('m'+k+'G','Meta '+k,'Stagger',0,1,.15);c('m'+k+'M','Meta '+k,'Mirror',0,1,0);
for(let i=0;i<8;i++)c('m'+k+'v'+i,'_m'+k,'Stage '+(i+1),0,1,[.1,.8,.4,1,.2,.6,.9,.3][(i*(k==='1'?1:3))%8])}
c('rR','Random','Rate',.1,16,3,1,'Hz');c('rS','Random','Smooth',0,1,.5);c('rW','Random','Ear split',0,1,1);
const SRC=['None','LFO 1','LFO 2','Meta 1','Meta 2','Random','Envelope 2','Velocity','Key','Void tail'];
const DST=['None','Wave position','Wave bend','Wave level','FM index','FM level','Pitch','Filter 1','Filter 2','Noise level','Loudness','Pan','Void mix','Void edge','Void size'];
for(let i=1;i<=6;i++){e('x'+i+'S','Route '+i,'From',SRC,0);e('x'+i+'D','Route '+i,'To',DST,0);c('x'+i+'A','Route '+i,'Amount',-1,1,0)}
e('pM','Arp','Mode',['Off','Up','Down','Walk','Chord'],0);e('pR','Arp','Step',['1/2','1/4','1/8','1/8 T','1/16','1/32'],2);
c('pP','Arp','Probability',0,1,1);e('pO','Arp','Octaves',['1','2','3'],0);c('pG','Arp','Gate',.05,1,.6);c('bpm','Arp','Tempo',40,180,84,0,'bpm');
c('vMix','Void','Mix',0,1,.45);c('vSize','Void','Size',.25,3,1.3,1,'x');c('vMid','Void','Decay',.3,60,8,1,'s');
c('vLo','Void','Low decay',.1,2,.8,1,'x');c('vHi','Void','High decay',.05,1.5,.35,1,'x');c('vPre','Void','Pre-delay',0,.5,.02,0,'s');
c('vBlm','Void','Bloom',0,1,.4);c('vDrf','Void','Drift',0,1,.35);c('vDirt','Void','Dirt',0,1,0);c('vEdge','Void','Edge',0,1,0);
c('vDuck','Void','Duck',0,1,0);c('vLC','Void','Low cut',20,800,120,1,'Hz');c('vHC','Void','High cut',500,18000,9000,1,'Hz');c('vWid','Void','Width',0,1.5,1);
e('vFrz','Void','Freeze',['Off','On'],0);
c('vol','Output','Volume',0,1,.75);c('trim','Output','Patch level',0,2,1,0,'x');c('gld','Output','Glide',0,1.5,0,0,'s');
return L})();
const IX={};LIST.forEach((p,i)=>IX[p.id]=i);

function makeEngine(sr){
const CB=32,NV=8,TAU=Math.PI*2,I=IX;
const P=new Float64Array(LIST.length),S=new Float64Array(LIST.length);
LIST.forEach((p,i)=>{P[i]=S[i]=p.def});
const smooth=LIST.map(p=>!p.e);
const kS=1-Math.exp(-CB/(.02*sr));
let seed=0x9e3779b9|0;const rnd=()=>{seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return(seed>>>0)/4294967296};
// ---- sine table
const SN=8192,sinT=new Float64Array(SN+1);for(let i=0;i<=SN;i++)sinT[i]=Math.sin(TAU*i/SN);
const sn=x=>{x-=Math.floor(x);const p=x*SN,i=p|0;return sinT[i]+(sinT[i+1]-sinT[i])*(p-i)};
// ---- wavetables: 16 frames, 10 band-limited mips (512,256..1 harmonics)
const WN=1024,FR=16,MP=10,W1=WN+1;
function fft(re,im,inv){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
 for(let l=2;l<=n;l<<=1){const a=TAU/l*(inv?1:-1),wr=Math.cos(a),wi=Math.sin(a),h=l>>1;for(let i=0;i<n;i+=l){let cr=1,ci=0;for(let k=0;k<h;k++){const a0=i+k,b0=a0+h,xr=re[b0]*cr-im[b0]*ci,xi=re[b0]*ci+im[b0]*cr;re[b0]=re[a0]-xr;im[b0]=im[a0]-xi;re[a0]+=xr;im[a0]+=xi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
const isP=n=>{if(n<2)return false;for(let d=2;d*d<=n;d++)if(n%d===0)return false;return true};
function harm(tab,q,A,B){ // A cos, B sin amplitudes
 const H=WN/2;A.fill(0);B.fill(0);
 if(tab===0)for(let k=1;k<H;k++)B[k]=(1/k)*(k&1?1:1-q);
 else if(tab===1||tab===4){const re=new Float64Array(WN),im=new Float64Array(WN);
  if(tab===1){const b=.2+q*12;for(let i=0;i<WN;i++){const t=TAU*i/WN;re[i]=Math.sin(t+b*Math.sin(t))}}
  else{const a=.25+.6*q;for(let i=0;i<WN;i++){let s=0,g=1,f=1;for(let n=0;n<9;n++){s+=g*Math.sin(TAU*((f*i)%WN)/WN+n*.7);g*=a;f*=2}re[i]=s}}
  fft(re,im,false);for(let k=1;k<H;k++){A[k]=re[k];B[k]=-im[k]}}
 else if(tab===2)for(let k=1;k<H;k++){const c1=2+q*9,c2=6+q*17;B[k]=.5*Math.exp(-k*.9)+(Math.exp(-((k-c1)**2)/3)+.5*Math.exp(-((k-c2)**2)/6))/Math.sqrt(1+k*.15)}
 else if(tab===3){B[1]=1;const top=1+q*q*210+q*8;for(let k=2;k<H;k++)if(isP(k)){const w=Math.max(0,Math.min(1,top-k+1));B[k]=w*.9/Math.sqrt(k)*(k&2?1:-1)}}
 else{const r=2.8+1.2*q;let x=.37;for(let n=0;n<200;n++)x=r*x*(1-x);B[1]=1;for(let k=2;k<H;k++){x=r*x*(1-x);B[k]=(x-.35)*1.6/k**.8}}
}
const NT=6,WT=[];
{const A=new Float64Array(WN/2),B=new Float64Array(WN/2),re=new Float64Array(WN),im=new Float64Array(WN);
for(let t=0;t<NT;t++){const T=new Float32Array(FR*MP*W1);for(let f=0;f<FR;f++){harm(t,f/(FR-1),A,B);let e=0;for(let k=1;k<WN/2;k++)e+=A[k]*A[k]+B[k]*B[k];const g=.42/Math.sqrt(e/2);
 for(let m=0;m<MP;m++){const top=WN/2>>m;re.fill(0);im.fill(0);for(let k=1;k<WN/2&&k<=top;k++){re[k]=A[k]*g/2;im[k]=-B[k]*g/2;re[WN-k]=re[k];im[WN-k]=-im[k]}
  fft(re,im,true);const o=(f*MP+m)*W1;for(let i=0;i<WN;i++)T[o+i]=re[i];T[o+WN]=T[o]}}WT.push(T)}}
// ---- FM: op n reads sources a,b ; carriers flagged
const ALG=[ // [srcA,srcB] for ops 0..5, carriers
 {s:[[1,-1],[2,-1],[3,-1],[4,-1],[5,-1],[-1,-1]],c:[1,0,0,0,0,0]},
 {s:[[1,-1],[2,-1],[-1,-1],[4,-1],[5,-1],[-1,-1]],c:[1,0,0,1,0,0]},
 {s:[[1,-1],[-1,-1],[3,-1],[-1,-1],[5,-1],[-1,-1]],c:[1,0,1,0,1,0]},
 {s:[[1,2],[3,-1],[4,5],[-1,-1],[-1,-1],[-1,-1]],c:[1,0,0,0,0,0]},
 {s:[[5,-1],[5,-1],[5,-1],[5,-1],[5,-1],[-1,-1]],c:[1,1,1,1,1,0]},
 {s:[[-1,-1],[-1,-1],[-1,-1],[-1,-1],[-1,-1],[-1,-1]],c:[1,1,1,1,1,1]}].map(a=>({a:Int32Array.from(a.s.map(x=>x[0])),b:Int32Array.from(a.s.map(x=>x[1])),c:Float64Array.from(a.c),n:1/Math.sqrt(a.c.reduce((x,y)=>x+y))}));
const R2=Math.SQRT2,PH=(1+Math.sqrt(5))/2;
const RAT=[[1,1,1,1,1,1],[1,2,1,3,2,1],[1,3,1,5,3,1],[1,2,1,7,2,1],[1,R2,1,2*R2,2,R2],[1,PH,1,PH*PH,2,PH],[1,3.5,1,7,2,3.5]];
const BEAT=[.25,.5,1,2,4,8,16,32],STEP=[2,1,.5,1/3,.25,.125];
const CBN=4096;
const amF=new Float64Array(6),bwF=new Float64Array(6);
function mkVoice(){const v={on:false,gate:false,note:60,vel:1,age:0,lp:60,t:0,env:0,st:0,e2:0,e2s:0,phL:0,phR:0,sph:0,tc:0,tm:0,te:0,ta:0,wpL:0,wpR:0,ampL:0,ampR:0,
 op:new Float64Array(12),oL:new Float64Array(6),oR:new Float64Array(6),fbL:0,fbR:0,n1:0,n2:0,n3:0,n4:0,d1:0,d2:0,mt:[0,0],mL:[0,0],mR:[0,0],
 z:new Float64Array(8),cb:[0,1,2,3].map(()=>new Float32Array(CBN)),cd:new Float64Array(4),cz:new Float64Array(4),ci:0,modL:new Float64Array(16),modR:new Float64Array(16),own:-1,fresh:true};return v}
const V=[];for(let i=0;i<NV;i++)V.push(mkVoice());
let clock=0,cap=NV,ageC=0,lastV=V[0];
const vl=new Float64Array(CB),vr=new Float64Array(CB),bl=new Float64Array(CB),br=new Float64Array(CB),wl=new Float64Array(CB),wr=new Float64Array(CB);
// ---- notes
const held=[],phys=new Set();let latch=false,arpT=0,arpI=0,arpOff=[],walk=0;
function start(note,vel){let v=null;for(const u of V)if(u.on&&u.note===note&&u.gate){v=u;break}
 if(!v){let n=0;for(const u of V)if(u.on)n++;if(n<cap)for(const u of V)if(!u.on){v=u;break}
 if(!v){let b=1e9;for(const u of V)if(u.on){const s=(u.gate?10:0)+u.env+(u.gate?u.age/1e6:0);if(s<b){b=s;v=u}}}}
 const was=v.on;v.on=true;v.gate=true;v.note=note;v.vel=vel;v.age=++ageC;v.st=1;v.e2s=1;v.mt[0]=v.mt[1]=0;v.te=1;
 if(!was){v.env=0;v.tc=v.tm=v.ta=0;v.e2=0;v.phL=v.phR=0;v.sph=0;v.op.fill(0);v.oL.fill(0);v.oR.fill(0);v.z.fill(0);for(const b of v.cb)b.fill(0);v.cz.fill(0);v.ampL=v.ampR=0;v.fresh=true;v.lp=P[I.gld]>.001?lastV.lp:note}
 lastV=v;return v}
function stop(note){for(const u of V)if(u.on&&u.note===note)u.gate=false}
function noteOn(n,v){if(latch&&phys.size===0){for(const h of held)stop(h.n);held.length=0}phys.add(n);if(!held.some(h=>h.n===n))held.push({n,v});if(P[I.pM]<.5)start(n,v);else if(held.length===1)arpT=0}
function noteOff(n){phys.delete(n);if(latch)return;const i=held.findIndex(h=>h.n===n);if(i>=0)held.splice(i,1);if(P[I.pM]<.5)stop(n)}
function setLatch(b){latch=b;if(!b){for(let i=held.length-1;i>=0;i--)if(!phys.has(held[i].n)){stop(held[i].n);held.splice(i,1)}}}
function allOff(){held.length=0;phys.clear();arpOff.length=0;for(const u of V)u.gate=false}
let arpWas=0;
function arp(){const m=P[I.pM]|0;if(m!==arpWas){if(arpWas===0){for(const h of held)stop(h.n);arpT=0}else if(m===0){for(const a of arpOff)stop(a.n);arpOff.length=0;for(const h of held)start(h.n,h.v)}arpWas=m}
 if(!m)return;for(let i=arpOff.length-1;i>=0;i--)if((arpOff[i].t-=CB)<=0){stop(arpOff[i].n);arpOff.splice(i,1)}
 if(!held.length){arpT=0;arpI=0;return}
 arpT-=CB;if(arpT>0)return;const len=STEP[P[I.pR]|0]*60/S[I.bpm]*sr;arpT+=len;if(arpT<0)arpT=len;
 const hs=held.slice().sort((a,b)=>a.n-b.n),oc=(P[I.pO]|0)+1,N=hs.length*oc;
 if(rnd()<=P[I.pP]&&P[I.pP]>0){const play=k=>{k=((k%N)+N)%N;const h=hs[k%hs.length],n=h.n+12*Math.floor(k/hs.length);for(let i=arpOff.length-1;i>=0;i--)if(arpOff[i].n===n)arpOff.splice(i,1);start(n,h.v);arpOff.push({n,t:len*P[I.pG]})};
  if(m===1)play(arpI);else if(m===2)play(N-1-arpI%N);else if(m===3){walk+=rnd()<.5?-1:1;if(rnd()<.25)walk+=rnd()<.5?-2:2;play(walk)}else{const o=12*(arpI%oc);for(const h of hs){const n=h.n+o;for(let i=arpOff.length-1;i>=0;i--)if(arpOff[i].n===n)arpOff.splice(i,1);start(n,h.v);arpOff.push({n,t:len*P[I.pG]})}}}
 arpI++}
// ---- modulators
const lp=[0,.37],lv=[[.6,1,24],[-3,2,21]],LL=[0,0],LR=[0,0];
const shp=(w,p)=>{p-=Math.floor(p);return w===0?Math.sin(TAU*p):w===1?(p<.25?4*p:p<.75?2-4*p:4*p-4):w===2?2*p-1:(p<.5?1:-1)};
function lfo(k){const b=k?I.l2W:I.l1W,w=P[b]|0,r=S[b+1],st=S[b+2],mi=S[b+3];let l,q;
 lp[k]+=r*CB/sr;if(lp[k]>1)lp[k]-=1;
 if(w===4){const s=lv[k],tt=r*CB/sr*.8;let n=Math.ceil(tt/.004),h=tt/n;for(;n--;){const dx=10*(s[1]-s[0]),dy=s[0]*(28-s[2])-s[1],dz=s[0]*s[1]-8/3*s[2];s[0]+=h*dx;s[1]+=h*dy;s[2]+=h*dz}l=s[0]/20;q=l*(1-st)+st*(s[2]-25)/20}
 else{l=shp(w,lp[k]-st*.25);q=shp(w,lp[k]+st*.25)}
 q*=1-2*mi;const a=w>1&&w<4?1-Math.exp(-CB/(.003*sr)):1;LL[k]+=(l-LL[k])*a;LR[k]+=(q-LR[k])*a}
const rv={t:0,a:[0,0],b:[0,0],o:[0,0]};
function ran(){rv.t+=S[I.rR]*CB/sr;if(rv.t>=1){rv.t-=1;for(let c=0;c<2;c++){rv.a[c]=rv.b[c]}const x=rnd()*2-1,y=rnd()*2-1,w=S[I.rW];rv.b[0]=x;rv.b[1]=x*(1-w)+y*w}
 const s=S[I.rS],u=rv.t,sm=u*u*(3-2*u),e=s<.01?1:Math.min(1,sm/s),a=1-Math.exp(-CB/(.002*sr));for(let c=0;c<2;c++)rv.o[c]+=(rv.a[c]+(rv.b[c]-rv.a[c])*e-rv.o[c])*a}
function metaAt(k,x){const b=k?I.m2R:I.m1R,v0=b+6,N=(P[b+2]|0)+2,m=P[b+1]|0;
 if(m===1)x=Math.max(0,Math.min(1,x));else if(m===2){x-=2*Math.floor(x/2);if(x>1)x=2-x}else x-=Math.floor(x);
 const loop=m===0,seg=loop?N:N-1,q=x*seg;let i=Math.floor(q);if(i>=seg)i=seg-1;let u=q-i;const c=S[b+3];if(c)u=Math.pow(u,Math.pow(2,3*c));
 const a=S[v0+i],d=S[v0+(i+1)%N];return a+(d-a)*u}
const tailE=[0,0];
const dG=new Float64Array(16);let gMix=0,gEdge=0,gSize=0;
function mods(v){const dt=CB/sr,bps=S[I.bpm]/60;const aS=1-Math.exp(-CB/(.002*sr));
 for(let k=0;k<2;k++){const b=k?I.m2R:I.m1R;v.mt[k]+=dt*bps/BEAT[P[b]|0];const g=S[b+4]*.25;let l=metaAt(k,v.mt[k]-g),r=metaAt(k,v.mt[k]+g);const mi=S[b+5];r=r*(1-mi)+(1-r)*mi;
  if(v.fresh){v.mL[k]=l;v.mR[k]=r}else{v.mL[k]+=(l-v.mL[k])*aS;v.mR[k]+=(r-v.mR[k])*aS}}
 const L=v.modL,R=v.modR;L.fill(0);R.fill(0);
 for(let i=0,b=I.x1S;i<6;i++,b+=3){const s=P[b]|0,d=P[b+1]|0;if(!s||!d)continue;const a=S[b+2];let l,r;
  switch(s){case 1:l=LL[0];r=LR[0];break;case 2:l=LL[1];r=LR[1];break;case 3:l=v.mL[0];r=v.mR[0];break;case 4:l=v.mL[1];r=v.mR[1];break;case 5:l=rv.o[0];r=rv.o[1];break;case 6:l=r=v.e2;break;case 7:l=r=v.vel;break;case 8:l=r=(v.lp-60)/24;break;default:l=tailE[0];r=tailE[1]}
  L[d]+=a*l;R[d]+=a*r}}
const cl=(x,a,b)=>x<a?a:x>b?b:x;
function voice(v){
 const G=S[I.gld];v.lp=G>.001?v.lp+(v.note-v.lp)*(1-Math.exp(-CB/(G*.35*sr))):v.note;
 // envelope 2
 if(v.e2s===1){v.e2+=CB/(S[I.eA]*sr);if(v.e2>=1){v.e2=1;v.e2s=2}}else v.e2*=Math.exp(-CB*4/(S[I.eD]*sr));
 mods(v);const mL=v.modL,mR=v.modR,fr=v.fresh;v.fresh=false;
 vl.fill(0);vr.fill(0);
 const pb=v.lp-69,fL=440*Math.pow(2,(pb+mL[6]*12)/12),fR=440*Math.pow(2,(pb+mR[6]*12)/12);
 // wave
 const wa=cl(S[I.wLvl]+Math.max(mL[3],-1),0,1.2),wb=cl(S[I.wLvl]+Math.max(mR[3],-1),0,1.2);
 if(S[I.wLvl]>1e-4||wa>1e-4||wb>1e-4){
  const T=WT[P[I.wTab]|0],oc=Math.pow(2,(P[I.wOct]|0)-2),det=Math.pow(2,S[I.wDet]/1200),st=S[I.wStag]*.5,mi=S[I.wMirr]*.25;
  for(let c=0;c<2;c++){const M=c?mR:mL,f=(c?fR*det:fL/det)*oc,inc=f/sr,o=c?vr:vl,g=c?wb:wa;
   const bend=cl(S[I.wBend]+M[2],-1,1),bk=bend<0?-bend*.28:bend*.557,bm=bend<0?2:1,sl=1+TAU*bm*bk;
   let mp=0,h=WN/2;while(mp<MP-1&&h*f*sl>sr*.5){h>>=1;mp++}
   const pt=cl(S[I.wPos]+M[1]*1.6+(c?st:-st),0,1)*(FR-1);let pos=c?v.wpR:v.wpL;if(fr)pos=pt;const dp=(pt-pos)/CB;let ph=c?v.phR:v.phL;const off=c?1+mi:1-mi;
   for(let i=0;i<CB;i++){pos+=dp;let fi=pos|0;if(fi>FR-2)fi=FR-2;const ff=pos-fi;let x=ph+off;x-=x|0;if(bk>0){x+=bk*sinT[(x*bm*SN)&8191]+1;x-=x|0}const q=x*WN;let j=q|0;if(j>=WN)j=WN-1;const u=q-j,a=(fi*MP+mp)*W1+j,b=a+MP*W1;
    const A=T[a]+(T[a+1]-T[a])*u,B=T[b]+(T[b+1]-T[b])*u;o[i]+=(A+(B-A)*ff)*g;ph+=inc;if(ph>=1)ph-=ph|0}
   if(c){v.wpR=pt;v.phR=ph}else{v.wpL=pt;v.phL=ph}}}
 // fm
 const ga=cl(S[I.fLvl]+mL[5],0,1.2),gb=cl(S[I.fLvl]+mR[5],0,1.2);
 if(ga>1e-4||gb>1e-4){const A=ALG[P[I.fAlg]|0],rt=RAT[P[I.fRat]|0],oc=Math.pow(2,(P[I.fOct]|0)-2),sp=S[I.fSpr];
  for(let c=0;c<2;c++){const M=c?mR:mL,f=(c?fR:fL)*oc,op=v.op,k0=c*6,O=c?v.oR:v.oL,o=c?vr:vl,g=(c?gb:ga)*A.n*.6;
   const ix=cl(S[I.fIdx]+M[4],0,1),id=ix*ix*2.2*(c?1+sp*.35:1-sp*.35),fb=S[I.fFb]*.12;let fz=c?v.fbR:v.fbL;
   const a=A.a,b=A.b,cr=A.c;amF.fill(id);for(let n=5;n>=0;n--){bwF[n]=f*rt[n];const sa=a[n],sb=b[n];if(sa>=0){const rm=(sr*.46-f*rt[n])*(sb>=0?.5:1);let x=cl(rm/bwF[sa]-1.6,0,60);amF[sa]=Math.min(amF[sa],x/TAU);bwF[n]+=(amF[sa]*TAU+1.6)*bwF[sa];if(sb>=0){x=cl(rm/bwF[sb]-1.6,0,60);amF[sb]=Math.min(amF[sb],x/TAU);bwF[n]+=(amF[sb]*TAU+1.6)*bwF[sb]}}}
   for(let i=0;i<CB;i++){let s=0;for(let n=5;n>=0;n--){const k=k0+n;let p=op[k];const sa=a[n],sb=b[n];let m=0;if(sa>=0)m=O[sa]*amF[sa];if(sb>=0)m+=O[sb]*amF[sb];if(n===5){m=fz*fb;p+=m}else p+=m;
     p-=Math.floor(p);const q=p*SN,j=q|0,y=sinT[j]+(sinT[j+1]-sinT[j])*(q-j);O[n]=y;if(cr[n])s+=y;if(n===5)fz=(fz+y)*.5}o[i]+=s*g;
     for(let n=0;n<6;n++)op[k0+n]+=f*rt[n]*(1+(c?1:-1)*sp*.0025*n)/sr}
   for(let n=0;n<6;n++)op[k0+n]-=Math.floor(op[k0+n]);if(c)v.fbR=fz;else v.fbL=fz}}
 // sub
 const sg=S[I.sLvl]*.7;if(sg>1e-4){const f=440*Math.pow(2,pb/12)/(1<<(P[I.sOct]|0))/sr,sh=S[I.sShp];let p=v.sph;const ta=sh*Math.min(1,.06/f);
  for(let i=0;i<CB;i++){const y=sn(p),q=y+ta*(y*y*y-.75*y)*1.6+ta*.35*sn(2*p);vl[i]+=q*sg;vr[i]+=q*sg;p+=f;if(p>=1)p-=1}v.sph=p}
 // strike
 const tg=S[I.tLvl]*v.vel;if(tg>1e-4&&v.te>1e-5){const f=440*Math.pow(2,pb/12)/sr,r=S[I.tRat],k=Math.exp(-5/(S[I.tDec]*sr)),im=Math.min(.6,.4/(f*r+1e-9)*.3);let e=v.te,a=v.tc,b=v.tm,h=v.ta;const ks=1-Math.exp(-1/(.0005*sr));
  for(let i=0;i<CB;i++){h+=(e-h)*ks;const y=sn(a+h*im*sn(b))*h*tg*.9;vl[i]+=y;vr[i]+=y;a+=f;b+=f*r;e*=k}v.te=e;v.ta=h;v.tc=a-Math.floor(a);v.tm=b-Math.floor(b)}
 // noise
 const na=cl(S[I.nLvl]+mL[9]*2,0,1),nb=cl(S[I.nLvl]+mR[9]*2,0,1);if(na>1e-4||nb>1e-4){const c=S[I.nCol],k=c<.5?1-Math.exp(-TAU*60*Math.pow(260,c*2)/sr):1,g=c<.5?.22/Math.sqrt(k/(2-k)+.02):.22,du=c>.5?(c-.5)*2:0,pr=(18+400*(1-du))/sr,kd=Math.exp(-1/(.0006*sr));
  for(let i=0;i<CB;i++){const x=rnd()*2-1,y=rnd()*2-1;v.n1+=k*(x-v.n1);v.n2+=k*(y-v.n2);v.d1*=kd;v.d2*=kd;if(du>0){if(rnd()<pr)v.d1=(rnd()*2-1)*2.2;if(rnd()<pr)v.d2=(rnd()*2-1)*2.2}
   vl[i]+=na*((1-du)*v.n1*g+du*v.d1*(.5+.5*x));vr[i]+=nb*((1-du)*v.n2*g+du*v.d2*(.5+.5*y))}}
 // filters
 for(let q=0;q<2;q++){const b0=q?I.q2T:I.q1T,ty=P[b0]|0;if(!ty)continue;const rs=S[b0+2],kt=S[b0+3]*(v.lp-60)/12,sp=S[b0+4]*.5;
  for(let c=0;c<2;c++){const M=c?mR:mL,o=c?vr:vl,z=v.z,zi=q*4+c*2;let f=cl(S[b0+1]*Math.pow(2,kt+M[7+q]*5+(c?sp:-sp)),20,sr*.45);
   if(ty<4){const g=Math.tan(Math.PI*f/sr),k=2-1.94*rs,a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2;let s1=z[zi],s2=z[zi+1];const cp=1/Math.sqrt(1+rs*1.6);
    for(let i=0;i<CB;i++){const x=o[i],v3=x-s2,v1=a1*s1+a2*v3,v2=s2+a2*s1+a3*v3;s1=2*v1-s1;s2=2*v2-s2;o[i]=(ty===1?v2:ty===2?v1*k*1.3:x-k*v1-v2)*cp}
    z[zi]=s1;z[zi+1]=s2}
   else{const bi=q*2+c,B=v.cb[bi],dt=cl(sr/f,2,CBN-8),fb=rs*.97,g=Math.sqrt(1-fb*fb)*.9+.1;let d=v.cd[bi]||dt;if(fr)d=dt;const dd=(dt-d)/CB;let w=v.ci,lz=v.cz[bi];
    for(let i=0;i<CB;i++){d+=dd;const r=w-d+CBN*2,j=r|0,u=r-j,y=B[j&4095]+(B[(j+1)&4095]-B[j&4095])*u;lz+=.75*(y-lz);const s=o[i]+fb*lz;B[w&4095]=s;o[i]=s*g;w++}v.cd[bi]=dt;v.cz[bi]=lz;}}}
 v.ci=(v.ci+CB)&4095;
 // amp
 const vg=.25+.75*v.vel,A=Math.max(S[I.aA],.002)*sr,kD=1-Math.exp(-4/(S[I.aD]*sr)),kR=Math.exp(-5/(S[I.aR]*sr)),su=S[I.aS];
 const lg=cl(1+mL[10],0,2),rg=cl(1+mR[10],0,2),pn=cl((mL[11]+mR[11])*.5,-1,1),tL=lg*vg*Math.cos((pn+1)*Math.PI/4)*R2,tR=rg*vg*Math.sin((pn+1)*Math.PI/4)*R2;
 let aL=fr?tL:v.ampL,aR=fr?tR:v.ampR;const daL=(tL-aL)/CB,daR=(tR-aR)/CB;let e=v.env;
 if(!v.gate)v.st=3;
 for(let i=0;i<CB;i++){if(v.st===1){e+=1/A;if(e>=1){e=1;v.st=2}}else if(v.st===2)e+=(su-e)*kD;else e*=kR;aL+=daL;aR+=daR;bl[i]+=vl[i]*e*aL;br[i]+=vr[i]*e*aR}
 v.ampL=tL;v.ampR=tR;v.env=e;if(v.st===3&&e<1e-4)v.on=false;if(v.st===2&&su<1e-3&&e<1e-4)v.on=false}
// ==== THE VOID ====
const NL=16,DN=32768,DM=DN-1,D=[],dl=new Float64Array(NL),dT=new Float64Array(NL),gL=new Float64Array(NL).fill(.9),gM=new Float64Array(NL).fill(.9),gH=new Float64Array(NL).fill(.9),z1=new Float64Array(NL),z2=new Float64Array(NL),x=new Float64Array(NL),eL=new Float64Array(NL);
for(let i=0;i<NL;i++)D.push(new Float32Array(DN));
const base=[];for(let i=0;i<NL;i++)base.push(.0361*Math.pow(.1087/.0361,((i*7)%16)/15));
const npr=n=>{n|=1;while(!isP(n))n+=2;return n};
let w=0,sizeK=-1;
const th=new Float64Array(8),co=new Float64Array(8),si=new Float64Array(8),dc=new Float64Array(8),ds=new Float64Array(8);for(let i=0;i<8;i++){th[i]=i*.77;co[i]=Math.cos(th[i]);si[i]=Math.sin(th[i])}
const rate=[.11,.17,.23,.071,.29,.13,.19,.31];
const mkAp=(ms,g)=>({n:Math.max(1,npr(Math.round(ms*sr/1000))),b:null,i:0,g});
const ap=[[4.1,6.7,11.3,17.9],[4.6,7.4,10.4,19.1]].map(a=>a.map(m=>{const q=mkAp(m,.62);q.b=new Float32Array(q.n);return q}));
const lo=[[83,139,227],[91,127,241]].map(a=>a.map(m=>{const q=mkAp(m,.66);q.b=new Float32Array(q.n);return q}));
const apr=(q,x)=>{const y=q.b[q.i],u=x+q.g*y;q.b[q.i]=u;if(++q.i>=q.n)q.i=0;return y-q.g*u};
const PN=65536,pL=new Float32Array(PN),pR=new Float32Array(PN);let pw=0,pd=0;
const hc=new Float64Array(12);let dk=0,frz=0,pxL=0,pxR=0,dryE=0,inG=.5;
const F=a=>{a=Math.abs(a);return a+Math.log1p(Math.exp(-2*a))-Math.LN2};
const dcb=[0,0,0,0];
function adaa(a,p){const d=a-p;return Math.abs(d)<1e-4?Math.tanh((a+p)*.5):(F(a)-F(p))/d}
let lastEdge=0;
function voidBlock(){
 const size=cl(S[I.vSize]*Math.pow(2,gSize),.25,3);
 if(sizeK<0||Math.abs(size-sizeK)>.004*sizeK){sizeK=size;for(let i=0;i<NL;i++){dT[i]=npr(Math.round(base[i]*size*sr));if(!dl[i])dl[i]=dT[i]}}
 const fz=P[I.vFrz]>.5?1:0;frz+=(fz-frz)*(1-Math.exp(-CB/(.03*sr)));if(Math.abs(fz-frz)<1e-3)frz=fz;
 const ed=frz>0?0:cl(S[I.vEdge]+gEdge*1.4,0,1),m=S[I.vMid],e1=1-Math.min(1,ed*2),e3=1-.75*Math.min(1,ed*2),up=1+.2*Math.max(0,ed*2-1);
 let ms=0;for(let i=0;i<NL;i++){const L=dl[i]/sr,f=(t,k)=>{const g=Math.pow(10,-3*L*k/t);return g+(1-g)*frz};gM[i]=f(m,e1)*up;gL[i]=f(m*S[I.vLo],e3)*up;gH[i]=f(m*S[I.vHi],e3)*up;ms+=Math.pow(10,-6*L/m)}
 ms/=NL;const ig=Math.pow(1-ms,.36)*.62*(1-frz),dig=(ig-inG)/CB;
 const a1=1-Math.exp(-TAU*220/sr),a2=1-Math.exp(-TAU*3200/sr),dr=S[I.vDrf],sp=dr*dr*1.6+.0;
 for(let i=0;i<8;i++){th[i]+=TAU*rate[i]*sp*CB/sr*(i&1?1:-1);if(th[i]>TAU)th[i]-=TAU;if(th[i]<-TAU)th[i]+=TAU;dc[i]=(Math.cos(th[i])-co[i])/CB;ds[i]=(Math.sin(th[i])-si[i])/CB}
 const b=S[I.vBlm],b1=Math.cos(b*Math.PI/2),b2=Math.sin(b*Math.PI/2),pt=S[I.vPre]*sr;let dp=(pt-pd)/CB;
 const c=cl(S[I.vLC],10,sr*.4),g=Math.tan(Math.PI*c/sr),k=R2,ha=1/(1+g*(g+k)),hb=g*ha,hcf=g*hb;
 const g2=Math.tan(Math.PI*cl(S[I.vHC],200,sr*.45)/sr),ka=1/(1+g2*(g2+k)),kb=g2*ka,kc=g2*kb;
 const dt=S[I.vDirt],dv=1+dt*dt*22,dcg=Math.pow(dv,-.62),wd=S[I.vWid],du=S[I.vDuck];
 const kA=1-Math.exp(-1/(.004*sr)),kB=1-Math.exp(-1/(.35*sr)),sat=ed>0;let eSL=0,eSR=0;
 let moving=false;for(let i=0;i<NL;i++)if(dl[i]!==dT[i]){moving=true;break}
 eL.fill(0);
 for(let n=0;n<CB;n++){
  let L=bl[n],R=br[n];const dr0=Math.abs(L)+Math.abs(R);dk+=(dr0>dk?kA:kB)*(dr0-dk);
  // low cut before the tank
  let v3=L-hc[1],v1=ha*hc[0]+hb*v3,v2=hc[1]+hb*hc[0]+hcf*v3;hc[0]=2*v1-hc[0];hc[1]=2*v2-hc[1];L=L-k*v1-v2;
  v3=R-hc[3];v1=ha*hc[2]+hb*v3;v2=hc[3]+hb*hc[2]+hcf*v3;hc[2]=2*v1-hc[2];hc[3]=2*v2-hc[3];R=R-k*v1-v2;
  pL[pw&65535]=L;pR[pw&65535]=R;pd+=dp;{const r=pw-pd+PN,j=r|0,u=r-j;L=pL[j&65535]+(pL[(j+1)&65535]-pL[j&65535])*u;R=pR[j&65535]+(pR[(j+1)&65535]-pR[j&65535])*u}pw++;
  inG+=dig;L*=inG;R*=inG;
  for(let i=0;i<4;i++){L=apr(ap[0][i],L);R=apr(ap[1][i],R)}
  if(b>0){let l=L,r=R;for(let i=0;i<3;i++){l=apr(lo[0][i],l);r=apr(lo[1][i],r)}L=L*b1+l*b2;R=R*b1+r*b2}
  let oL=0,oR=0;
  for(let i=0;i<NL;i++){const B=D[i];let y;
   if(moving){let d=dl[i],e=dT[i]-d;if(e){const s=cl(e*.0004,-.25,.25);d=Math.abs(e)<.02?dT[i]:d+(Math.abs(s)<.004?Math.sign(e)*Math.min(.004,Math.abs(e)):s);dl[i]=d}const r=w-d+DN,j=r|0,u=r-j;y=B[j&DM]+(B[(j+1)&DM]-B[j&DM])*u}
   else y=B[(w-dl[i])&DM];
   z1[i]+=a1*(y-z1[i]);z2[i]+=a2*(y-z2[i]);y=gM[i]*y+(gL[i]-gM[i])*z1[i]+(gH[i]-gM[i])*(y-z2[i]);
   if(sat)y/=Math.sqrt(1+y*y*4);
   x[i]=y;eL[i]+=y*y;if(i&1)oR+=i&4?-y:y;else oL+=i&4?-y:y}
  for(let i=0;i<8;i++){co[i]+=dc[i];si[i]+=ds[i];const a=x[i],q=x[i+8];x[i]=co[i]*a-si[i]*q;x[i+8]=si[i]*a+co[i]*q}
  for(let h=1;h<16;h<<=1)for(let i=0;i<16;i+=h<<1)for(let j=i;j<i+h;j++){const a=x[j],q=x[j+h];x[j]=a+q;x[j+h]=a-q}
  for(let i=0;i<NL;i++)D[i][w&DM]=x[i]*.25+(i&1?(i&2?-R:R):(i&2?-L:L))*.35+1e-20;
  w=(w+1)&0x3fffffff;
  L=oL*.5;R=oR*.5;
  if(dt>0){const a=L*dv,q=R*dv,yl=adaa(a,pxL),yr=adaa(q,pxR);pxL=a;pxR=q;const mx=Math.min(1,dt*8);L+=(yl*dcg-L)*mx;R+=(yr*dcg-R)*mx}
  v3=L-hc[5];v1=ka*hc[4]+kb*v3;v2=hc[5]+kb*hc[4]+kc*v3;hc[4]=2*v1-hc[4];hc[5]=2*v2-hc[5];L=v2;
  v3=R-hc[7];v1=ka*hc[6]+kb*v3;v2=hc[7]+kb*hc[6]+kc*v3;hc[6]=2*v1-hc[6];hc[7]=2*v2-hc[7];R=v2;
  const M=(L+R)*.5,Q=(L-R)*.5*wd;L=M+Q;R=M-Q;eSL+=L*L;eSR+=R*R;
  const dg=du>0?1/(1+du*14*dk):1;wl[n]=L*dg;wr[n]=R*dg}
 for(let i=0;i<8;i++){co[i]=Math.cos(th[i]);si[i]=Math.sin(th[i])}
 inG=ig;pd=pt;const ke=1-Math.exp(-CB/(.12*sr));eSL=Math.min(1,Math.sqrt(eSL/CB)*4);eSR=Math.min(1,Math.sqrt(eSR/CB)*4);tailE[0]+=(eSL-tailE[0])*ke;tailE[1]+=(eSR-tailE[1])*ke}
// ---- limiter: 32-sample look-ahead, hard guaranteed ceiling
const pbL=new Float64Array(CB),pbR=new Float64Array(CB);let pk0=0,lg0=1,hold=1;const CEIL=.89;
let mx0=S[I.vMix],vo0=0,quiet=0;
function block(oL,oR,off){clock+=CB;
 for(let i=0;i<S.length;i++)if(smooth[i]){const d=P[i]-S[i];if(d!==0)S[i]=Math.abs(d)<1e-6*(1+Math.abs(P[i]))?P[i]:S[i]+d*kS}else S[i]=P[i];
 arp();lfo(0);lfo(1);ran();bl.fill(0);br.fill(0);for(const v of V)if(v.on)voice(v);
 const a=lastV.modL,b=lastV.modR;const q=1-Math.exp(-CB/(.03*sr));
 if(!lastV.on)mods(lastV);gMix+=((a[12]+b[12])*.5-gMix)*q;gEdge+=((a[13]+b[13])*.5-gEdge)*q;gSize+=((a[14]+b[14])*.5-gSize)*q;
 voidBlock();
 const mx=cl(S[I.vMix]+gMix,0,1),vo=S[I.vol]*S[I.vol]*S[I.trim]*1.7;let pk=0;const dm=(mx-mx0)/CB,dv=(vo-vo0)/CB;
 for(let i=0;i<CB;i++){mx0+=dm;vo0+=dv;const d=Math.cos(mx0*Math.PI/2)*vo0*.62,e=Math.sin(mx0*Math.PI/2)*vo0*1.25;bl[i]=bl[i]*d+wl[i]*e;br[i]=br[i]*d+wr[i]*e;const p=Math.max(Math.abs(bl[i]),Math.abs(br[i]));if(p>pk)pk=p}
 mx0=mx;vo0=vo;if(!(pk<1e6)){reset();pk=0;bl.fill(0);br.fill(0)}
 const need=Math.min(1,CEIL/Math.max(pk,pk0,1e-9));const rel=1-Math.exp(-CB/(.18*sr));const g1=need<lg0?need:Math.min(need,lg0+(1-lg0)*rel);
 const dg=(g1-lg0)/CB;for(let i=0;i<CB;i++){lg0+=dg;oL[off+i]=pbL[i]*lg0;oR[off+i]=pbR[i]*lg0;pbL[i]=bl[i];pbR[i]=br[i]}lg0=g1;pk0=pk}
function clearVoid(){for(const B of D)B.fill(0);z1.fill(0);z2.fill(0);hc.fill(0);pL.fill(0);pR.fill(0);for(const a of[...ap,...lo])for(const q of a)q.b.fill(0);tailE[0]=tailE[1]=0;pxL=pxR=0}
function reset(){clearVoid();for(const v of V){v.on=false;v.z.fill(0)}}
return{P,S,V,block,noteOn,noteOff,setLatch,allOff,clearVoid,set(i,v){if(v===v)P[i]=v<LIST[i].min?LIST[i].min:v>LIST[i].max?LIST[i].max:v},snap(){S.set(P)},setCap(n){cap=n},getCap:()=>cap,
 info:()=>({lines:Array.from(eL,e=>Math.sqrt(e/CB)),v:V.filter(v=>v.on).length,n:V.filter(v=>v.on&&v.gate).map(v=>v.note),lfo:[LL[0],LR[0],LL[1],LR[1]],m:[lastV.mL[0],lastV.mR[0],lastV.mL[1],lastV.mR[1]],mt:lastV.mt.slice(),on:lastV.on,gr:lg0,tail:tailE.slice(),frz}),
 _wt:WT,_void:{D,dl,x}}}
