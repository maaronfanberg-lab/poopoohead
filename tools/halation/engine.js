const HN=[8,12,16,24,32,40];
// frequencies of the tubes in the hall, lowest first: whole-number multiples, a chain of pure 3:2, powers of the golden ratio, primes, whole-number divisions
function hallF(t,N,r,F){const PR=[2,3,5,7,11,13,17,19,23,29,31,37,41,43,47,53,59,61,67,71,73,79,83,89,97,101,103,107,109,113,127,131,137,139,149,151,157,163,167,173];for(let i=0;i<N;i++){let f;if(t===0)f=r*(i+1);else if(t===1){const o=Math.log2(1.5)*(i%7);f=r*Math.pow(2,o-Math.floor(o)+Math.floor(i/7))}else if(t===2){const o=i*Math.log2(1.6180339887)/4.6;f=r*Math.pow(2,(o-Math.floor(o))*4.6)}else if(t===3)f=r*PR[i]/2;else f=r*N/(i+1);F[i]=f}const G=Array.from(F.slice(0,N)).sort((a,b)=>a-b);for(let i=0;i<N;i++){let f=G[i];while(f>2300)f/=2;F[i]=f}}
// HALATION engine. Core: Umbra, stereo-per-voice hybrid synth falling into a 16-line orthogonal feedback-delay void.
const LIST=(()=>{const L=[];
const c=(id,g,n,min,max,def,tap,unit)=>L.push({id,g,n,min,max,def,tap:tap||0,unit:unit||'%'});
const e=(id,g,n,opts,def)=>L.push({id,g,n,opts,min:0,max:opts.length-1,def,e:1});
const BEATS=['1/4 beat','1/2 beat','1 beat','2 beats','4 beats','8 beats','16 beats','32 beats'];
const TN=['Saw Square','Bessel','Formant','Primes','Weierstrass','Logistic','Zeta','Thue Morse','Chebyshev','Kepler','Van der Pol','Cantor'];e('wTab','Wave','Table',TN,0);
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
for(const k of['1','2']){e('q'+k+'T','Filter '+k,'Type',['Off','Low pass','Band pass','High pass','Comb','Low pass 24','Notch','Vowel'],k==='1'?1:0);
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
const SRC=['None','LFO 1','LFO 2','Meta 1','Meta 2','Random','Envelope 2','Velocity','Key','Void tail','LFO 3','LFO 4','Meta 3','Meta 4','Envelope 3','Tubes'];
const DST=['None','Wave position','Wave bend','Wave level','FM index','FM level','Pitch','Filter 1','Filter 2','Noise level','Loudness','Pan','Void mix','Void edge','Void size','Wave A shape 1','Wave A shape 2','Wave B position','Wave B level','Wave B shape 1','B into A','Insert drive','Tube mix','Tube opening','Tube length','Second tube','Echo mix','Breath'];
for(let i=1;i<=6;i++){e('x'+i+'S','Route '+i,'From',SRC,0);e('x'+i+'D','Route '+i,'To',DST,0);c('x'+i+'A','Route '+i,'Amount',-1,1,0)}
e('pM','Arp','Mode',['Off','Up','Down','Walk','Chord','Riff'],0);e('pR','Arp','Step',['1/2','1/4','1/8','1/8 T','1/16','1/32'],2);
c('pP','Arp','Probability',0,1,1);e('pO','Arp','Octaves',['1','2','3'],0);c('pG','Arp','Gate',.05,1,.6);c('bpm','Arp','Tempo',40,180,84,0,'bpm');
c('vMix','Void','Mix',0,1,.45);c('vSize','Void','Size',.25,3,1.3,1,'x');c('vMid','Void','Decay',.3,60,8,1,'s');
c('vLo','Void','Low decay',.1,2,.8,1,'x');c('vHi','Void','High decay',.05,1.5,.35,1,'x');c('vPre','Void','Pre-delay',0,.5,.02,0,'s');
c('vBlm','Void','Bloom',0,1,.4);c('vDrf','Void','Drift',0,1,.35);c('vDirt','Void','Dirt',0,1,0);c('vEdge','Void','Edge',0,1,0);
c('vDuck','Void','Duck',0,1,0);c('vLC','Void','Low cut',20,800,120,1,'Hz');c('vHC','Void','High cut',500,18000,9000,1,'Hz');c('vWid','Void','Width',0,1.5,1);
e('vFrz','Void','Freeze',['Off','On'],0);
c('vol','Output','Volume',0,1,.75);c('trim','Output','Patch level',0,6,1,0,'x');c('gld','Output','Glide',0,1.5,0,0,'s');

// ---- Halation
const MODE=['Bend','Standard','Mirror','Hard sync','Wrap','Formant','Resonance','Gorilla','Random','Jitter'],STK=['1','2','3','4'];
e('wMod','Wave','Read',MODE,0);c('w1','Wave','Shape 1',0,1,.3);c('w2','Wave','Shape 2',0,1,0);c('wDul','Wave','Dull',0,1,0);e('wStk','Wave','Stack',STK,0);c('wSpd','Wave','Stack spread',0,60,14,0,'ct');c('wPM','Wave','B into A',0,1,0);
c('bLvl','Wave B','Level',0,1,0);e('bTab','Wave B','Table',TN,9);c('bPos','Wave B','Position',0,1,.4);e('bMod','Wave B','Read',MODE,1);c('b1','Wave B','Shape 1',0,1,.3);c('b2','Wave B','Shape 2',0,1,0);c('bBend','Wave B','Bend',-1,1,0);c('bDul','Wave B','Dull',0,1,0);
e('bOct','Wave B','Octave',['-2','-1','0','+1','+2'],2);e('bSem','Wave B','Interval',['−7','−5','0','+3','+4','+5','+7','+9','+10'],2);c('bFin','Wave B','Fine',-50,50,6,0,'ct');c('bStag','Wave B','Stagger',0,1,.2);e('bStk','Wave B','Stack',STK,0);c('bSpd','Wave B','Stack spread',0,60,14,0,'ct');
e('iT','Insert','Type',['Off','Fold','Clip','Crush','Ring'],0);c('iDrv','Insert','Drive',0,1,.4);c('iOff','Insert','Offset',0,1,0);c('iMix','Insert','Mix',0,1,1);
for(const k of['1','2'])c('q'+k+'D','Filter '+k,'Drive',0,1,0);
c('gW','Envelope 3','Delay',0,4,0,0,'s');c('gA','Envelope 3','Attack',.002,8,.4,1,'s');c('gD','Envelope 3','Decay',.01,12,2,1,'s');e('gL','Envelope 3','Repeat',['Once','Loop'],0);
for(const k of['3','4']){e('l'+k+'W','LFO '+k,'Shape',['Sine','Triangle','Ramp','Square','Lorenz'],k==='3'?1:4);c('l'+k+'R','LFO '+k,'Rate',.02,20,k==='3'?.07:.4,1,'Hz');c('l'+k+'S','LFO '+k,'Stagger',0,1,.5);c('l'+k+'M','LFO '+k,'Mirror',0,1,0)}
for(const k of['3','4']){e('m'+k+'R','Meta '+k,'Cycle',BEATS,k==='3'?3:5);e('m'+k+'P','Meta '+k,'Play',['Loop','Once','Ping pong'],0);e('m'+k+'N','Meta '+k,'Stages',['2','3','4','5','6','7','8'],6);c('m'+k+'C','Meta '+k,'Curve',-1,1,0);c('m'+k+'G','Meta '+k,'Stagger',0,1,.15);c('m'+k+'M','Meta '+k,'Mirror',0,1,0);
for(let i=0;i<8;i++)c('m'+k+'v'+i,'_m'+k,'Stage '+(i+1),0,1,[.1,.8,.4,1,.2,.6,.9,.3][(i*(k==='3'?5:7))%8])}
for(let i=7;i<=12;i++){e('x'+i+'S','Route '+i,'From',SRC,0);e('x'+i+'D','Route '+i,'To',DST,0);c('x'+i+'A','Route '+i,'Amount',-1,1,0)}
c('tM','Tubes','Mix',0,1,0);e('tTun','Tubes','Tuning',['-2 oct','-1 oct','-5th','Note','+5th','+1 oct','+oct 5th','+2 oct'],3);c('tOp','Tubes','Opening',0,1,1);c('tRad','Tubes','Radius',2,80,15,1,'mm');c('tRing','Tubes','Ring',.3,80,6,1,'x');c('tHit','Tubes','Listen at',0,1,.25);c('tBth','Tubes','Breath',0,1,0);c('tDt','Tubes','Ear detune',0,50,4,0,'ct');c('tKey','Tubes','Key follow',0,1,1);
c('tB','Tubes','Second tube',0,1,0);e('tBr','Tubes','Second ratio',['1:1','6:5','5:4','4:3','√2','3:2','φ','2:1','3:1'],5);c('tCp','Tubes','Couple',0,1,.3);
e('cH','Chord','Chord',['Off','Octave','Fifth','Power','Minor','Major','Sus 2','Sus 4','Minor 7','Major 7','Minor 9','Fourths','Cluster'],0);c('cS','Chord','Strum',0,.25,0,0,'s');e('cW','Chord','Voicing',['Close','Open'],0);
const NUM=[...Array(16)].map((_,i)=>i+1+'');e('pN','Arp','Pattern length',NUM,15);e('pK','Arp','Pulses',NUM,15);e('pRo','Arp','Rotate',['0','1','2','3','4','5','6','7'],0);c('pSw','Arp','Swing',0,.6,0);
const SQ=['rest'];for(let i=-12;i<=12;i++)SQ.push((i>0?'+':i<0?'−':'')+Math.abs(i));e('sqN','Riff','Riff length',NUM,7);for(let i=0;i<16;i++)e('sq'+i,'_sq','Step '+(i+1),SQ,[13,0,16,20,0,25,23,20,13,0,15,18,0,20,25,18][i]);
c('dMix','Echo','Mix',0,1,0);e('dT','Echo','Time',['1/32','1/16','1/8 T','1/8','1/8 dot','1/4','1/4 dot','1/2'],4);c('dFb','Echo','Feedback',0,.96,.45);c('dTone','Echo','Tone',0,1,.6);c('dPP','Echo','Ping pong',0,1,1);c('dWob','Echo','Wobble',0,1,.15);
e('yOn','_path','Play',['Off','On'],0);e('yP','Path','Path',['Lorenz','Rössler','Duffing','Drift'],0);c('yPc','Path','Pace',.04,3,.17,1,'x');e('yK','Path','Tubes at once',['1','2','3','4'],1);e('yW','Path','Paths',['One','Two','Three'],1);e('yT','Path','Tube lengths',['Harmonic','Pure fifths','Golden','Primes','Undertone'],1);e('yN','Path','Tubes in hall',HN.map(String),3);c('yR','Path','Longest tube',25,130,55,1,'Hz');e('yM','Path','Root moves',['Never','1 min','2 min','5 min','10 min'],2);c('yG','Path','Gusts',0,1,.5);
c('oBas','Output','Bass',0,12,0,0,'dB');c('oMon','Output','Bass to centre',0,1,0);
return L})();
const IX={};LIST.forEach((p,i)=>IX[p.id]=i);

function makeEngine(sr){
const CB=32,NV=12,TAU=Math.PI*2,I=IX;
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
 else if(tab===6)for(let k=1;k<H;k++){const t=(3+q*40)*Math.log(k),a=1/Math.sqrt(k);A[k]=a*Math.cos(t);B[k]=a*Math.sin(t)} // terms of zeta(1/2+it), t 3 to 43
 else if(tab===7)for(let k=1;k<H;k++){let b=0,x=k-1;while(x){b^=x&1;x>>=1}const w=k===1?1:Math.min(1,q*H*.12+.6/(k))*Math.max(0,Math.min(1,(2+q*90-k)*.5+1));B[k]=(b?-1:1)*w/Math.pow(k,.75)}
 else if(tab>=8){const re=new Float64Array(WN),im=new Float64Array(WN);
  if(tab===8){const d=1+q*11,n=d|0,u=d-n;for(let i=0;i<WN;i++){const t=TAU*i/WN,x=Math.sin(t),ac=Math.acos(Math.max(-1,Math.min(1,x*.999)));re[i]=Math.cos(n*ac)*(1-u)+Math.cos((n+1)*ac)*u+.35*x}}
  else if(tab===9){const e=.97*Math.sqrt(q);for(let i=0;i<WN;i++){const M=TAU*i/WN;let E=M+e*Math.sin(M);for(let n=0;n<12;n++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));re[i]=Math.cos(E)*.7+Math.sqrt(1-e*e)*Math.sin(E)*.7}}
  else if(tab===10){const mu=.05+q*q*9;let x=2,y=0;const h=.002;const st=()=>{const f=(x,y)=>mu*(1-x*x)*y-x;const a=y,b=f(x,y),c=y+h*.5*b,d=f(x+h*.5*a,c),e=y+h*.5*d,g=f(x+h*.5*c,e),p=y+h*g,r=f(x+h*e,p);x+=h/6*(a+2*c+2*e+p);y+=h/6*(b+2*d+2*g+r)};for(let n=0;n<40000;n++)st();let g=0;while(!(g<0&&x>=0)){g=x;st()}const X=[x];g=x;do{g=x;st();X.push(x)}while(!(g<0&&x>=0));for(let i=0;i<WN;i++){const u=i/WN*(X.length-1),j=u|0;re[i]=X[j]+(X[j+1]-X[j])*(u-j)}}
  else{const c=.34+.32*q*.98;const F=t=>{let y=0,s=1;for(let n=0;n<18;n++){if(t<c*.75){t/=c*.75;s*=.5}else if(t>1-c*.75){y+=s*.5;t=(t-(1-c*.75))/(c*.75);s*=.5}else return y+s*.5}return y};for(let i=0;i<WN;i++)re[i]=F(i/WN)-i/WN*(.25+.75*q)}
  fft(re,im,false);for(let k=1;k<H;k++){A[k]=re[k];B[k]=-im[k]}}
 else{const r=2.8+1.2*q;let x=.37;for(let n=0;n<200;n++)x=r*x*(1-x);B[1]=1;for(let k=2;k<H;k++){x=r*x*(1-x);B[k]=(x-.35)*1.6/k**.8}}
}
const NT=12,WT=[];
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
const mkTube=()=>({b:[0,1,2,3].map(()=>new Float32Array(16384)),w:0,d:new Float64Array(4),o:new Float64Array(4),lp:new Float64Array(4),g:new Float64Array(4),xf:0,E:0,f:new Float64Array(2),rf:-1,note:-1,tuned:false,a:.015});
function mkVoice(){const v={on:false,gate:false,note:60,vel:1,age:0,lp:60,t:0,env:0,st:0,e2:0,e2s:0,phL:0,phR:0,sph:0,tc:0,tm:0,te:0,ta:0,wpL:0,wpR:0,ampL:0,ampR:0,
 op:new Float64Array(12),oL:new Float64Array(6),oR:new Float64Array(6),fbL:0,fbR:0,n1:0,n2:0,n3:0,n4:0,d1:0,d2:0,mt:[0,0,0,0],mL:[0,0,0,0],mR:[0,0,0,0],root:60,fresh2:true,oph:new Float64Array(16),opar:new Uint8Array(16),oj:new Float64Array(64),opos:new Float64Array(4),odc:new Float64Array(4),ip:new Float64Array(2),ih:new Float64Array(2),ic:new Float64Array(2),fp:new Float64Array(4),zx:new Float64Array(24),pmL:0,pmR:0,tmx:0,e3:0,e3s:0,e3w:0,tb:mkTube(),
 z:new Float64Array(8),cb:[0,1,2,3].map(()=>new Float32Array(CBN)),cd:new Float64Array(4),cz:new Float64Array(4),ci:0,modL:new Float64Array(32),modR:new Float64Array(32),own:-1,fresh:true};return v}
const V=[];for(let i=0;i<NV;i++)V.push(mkVoice());
let clock=0,cap=8,ageC=0,lastV=V[0];
const vl=new Float64Array(CB),vr=new Float64Array(CB),bl=new Float64Array(CB),br=new Float64Array(CB),wl=new Float64Array(CB),wr=new Float64Array(CB);
// ---- notes
const held=[],phys=new Set();let latch=false,arpT=0,arpI=0,arpOff=[],walk=0;
function start1(note,vel,root){let v=null;for(const u of V)if(u.on&&u.note===note&&u.gate){v=u;break}
 if(!v){let n=0;for(const u of V)if(u.on)n++;if(n<cap)for(const u of V)if(!u.on&&(!v||u.tb.E<v.tb.E))v=u;
 if(!v){let b=1e9;for(const u of V)if(u.on){const s=(u.gate?10:0)+u.env+(u.gate?u.age/1e6:0);if(s<b){b=s;v=u}}}}
 const was=v.on;v.on=true;v.gate=true;v.note=note;v.vel=vel;v.age=++ageC;v.st=1;v.e2s=1;v.mt[0]=v.mt[1]=v.mt[2]=v.mt[3]=0;v.te=1;v.root=root;v.e3s=0;v.e3w=0;v.e3=0;
 if(!was){v.env=0;v.tc=v.tm=v.ta=0;v.e2=0;v.phL=v.phR=0;v.sph=0;v.op.fill(0);v.oL.fill(0);v.oR.fill(0);v.z.fill(0);for(const b of v.cb)b.fill(0);v.cz.fill(0);v.ampL=v.ampR=0;v.fresh=v.fresh2=true;v.zx.fill(0);v.odc.fill(0);v.ip.fill(0);v.fp.fill(0);v.ih.fill(0);v.ic.fill(0);v.lp=P[I.gld]>.001?lastV.lp:note}
 lastV=v;return v}
function noteOn(n,v){if(latch&&phys.size===0){for(const h of held)stop(h.n);held.length=0}phys.add(n);if(!held.some(h=>h.n===n))held.push({n,v});if(P[I.pM]<.5)start(n,v);else if(held.length===1)arpT=0}
function noteOff(n){phys.delete(n);if(latch)return;const i=held.findIndex(h=>h.n===n);if(i>=0)held.splice(i,1);if(P[I.pM]<.5)stop(n)}
function setLatch(b){latch=b;if(!b){for(let i=held.length-1;i>=0;i--)if(!phys.has(held[i].n)){stop(held[i].n);held.splice(i,1)}}}
function allOff(){for(const w of yw)w.c.length=0;yHold.clear();pend.length=0;held.length=0;phys.clear();arpOff.length=0;for(const u of V)u.gate=false}
let arpWas=0;const h0=h=>h[0].v*(arpI%4?.82:1);
function arp(){const m=P[I.pM]|0;if(m!==arpWas){if(arpWas===0){for(const h of held)stop(h.n);arpT=0}else if(m===0){for(const a of arpOff)stop(a.n);arpOff.length=0;for(const h of held)start(h.n,h.v)}arpWas=m}
 if(!m)return;for(let i=arpOff.length-1;i>=0;i--)if((arpOff[i].t-=CB)<=0){stop(arpOff[i].n);arpOff.splice(i,1)}
 if(!held.length){arpT=0;arpI=0;return}
 arpT-=CB;if(arpT>0)return;const len=STEP[P[I.pR]|0]*60/S[I.bpm]*sr;arpT+=S[I.pSw]>0?len*(1+(arpI&1?-1:1)*S[I.pSw]):len;if(arpT<0)arpT=len;
 const hs=held.slice().sort((a,b)=>a.n-b.n),oc=(P[I.pO]|0)+1,N=hs.length*oc;
 if(rnd()<=P[I.pP]&&P[I.pP]>0&&euclid(arpI)){const play=k=>{k=((k%N)+N)%N;const h=hs[k%hs.length],n=h.n+12*Math.floor(k/hs.length);for(let i=arpOff.length-1;i>=0;i--)if(arpOff[i].n===n)arpOff.splice(i,1);start(n,h.v);arpOff.push({n,t:len*P[I.pG]})};
  if(m===1)play(arpI);else if(m===2)play(N-1-arpI%N);else if(m===3){walk+=rnd()<.5?-1:1;if(rnd()<.25)walk+=rnd()<.5?-2:2;play(walk)}else if(m===5){const q=P[I.sq0+arpI%((P[I.sqN]|0)+1)]|0;if(q){const n=hs[0].n+q-13+12*(Math.floor(arpI/((P[I.sqN]|0)+1))%oc);for(let i=arpOff.length-1;i>=0;i--)if(arpOff[i].n===n)arpOff.splice(i,1);start(n,h0(hs));arpOff.push({n,t:len*P[I.pG]})}}else{const o=12*(arpI%oc);for(const h of hs){const n=h.n+o;for(let i=arpOff.length-1;i>=0;i--)if(arpOff[i].n===n)arpOff.splice(i,1);start(n,h.v);arpOff.push({n,t:len*P[I.pG]})}}}
 arpI++}
// ---- modulators
const lp=[0,.37,.11,.71],lv=[[.6,1,24],[-3,2,21],[4,-1,27],[-6,-8,20]],LL=[0,0,0,0],LR=[0,0,0,0],LBs=[I.l1W,I.l2W,I.l3W,I.l4W],MBs=[I.m1R,I.m2R,I.m3R,I.m4R];
const shp=(w,p)=>{p-=Math.floor(p);return w===0?Math.sin(TAU*p):w===1?(p<.25?4*p:p<.75?2-4*p:4*p-4):w===2?2*p-1:(p<.5?1:-1)};
function lfo(k){const b=LBs[k],w=P[b]|0,r=S[b+1],st=S[b+2],mi=S[b+3];let l,q;
 lp[k]+=r*CB/sr;if(lp[k]>1)lp[k]-=1;
 if(w===4){const s=lv[k],tt=r*CB/sr*.8;let n=Math.ceil(tt/.004),h=tt/n;for(;n--;){const dx=10*(s[1]-s[0]),dy=s[0]*(28-s[2])-s[1],dz=s[0]*s[1]-8/3*s[2];s[0]+=h*dx;s[1]+=h*dy;s[2]+=h*dz}l=s[0]/20;q=l*(1-st)+st*(s[2]-25)/20}
 else{l=shp(w,lp[k]-st*.25);q=shp(w,lp[k]+st*.25)}
 q*=1-2*mi;const a=w>1&&w<4?1-Math.exp(-CB/(.003*sr)):1;LL[k]+=(l-LL[k])*a;LR[k]+=(q-LR[k])*a}
const rv={t:0,a:[0,0],b:[0,0],o:[0,0]};
function ran(){rv.t+=S[I.rR]*CB/sr;if(rv.t>=1){rv.t-=1;for(let c=0;c<2;c++){rv.a[c]=rv.b[c]}const x=rnd()*2-1,y=rnd()*2-1,w=S[I.rW];rv.b[0]=x;rv.b[1]=x*(1-w)+y*w}
 const s=S[I.rS],u=rv.t,sm=u*u*(3-2*u),e=s<.01?1:Math.min(1,sm/s),a=1-Math.exp(-CB/(.002*sr));for(let c=0;c<2;c++)rv.o[c]+=(rv.a[c]+(rv.b[c]-rv.a[c])*e-rv.o[c])*a}
function metaAt(k,x){const b=MBs[k],v0=b+6,N=(P[b+2]|0)+2,m=P[b+1]|0;
 if(m===1)x=Math.max(0,Math.min(1,x));else if(m===2){x-=2*Math.floor(x/2);if(x>1)x=2-x}else x-=Math.floor(x);
 const loop=m===0,seg=loop?N:N-1,q=x*seg;let i=Math.floor(q);if(i>=seg)i=seg-1;let u=q-i;const c=S[b+3];if(c)u=Math.pow(u,Math.pow(2,3*c));
 const a=S[v0+i],d=S[v0+(i+1)%N];return a+(d-a)*u}
const tailE=[0,0];
const dG=new Float64Array(16);let gMix=0,gEdge=0,gSize=0;
function mods(v){const dt=CB/sr,bps=S[I.bpm]/60;const aS=1-Math.exp(-CB/(.002*sr));
 for(let k=0;k<4;k++){const b=MBs[k];v.mt[k]+=dt*bps/BEAT[P[b]|0];const g=S[b+4]*.25;let l=metaAt(k,v.mt[k]-g),r=metaAt(k,v.mt[k]+g);const mi=S[b+5];r=r*(1-mi)+(1-r)*mi;
  if(v.fresh){v.mL[k]=l;v.mR[k]=r}else{v.mL[k]+=(l-v.mL[k])*aS;v.mR[k]+=(r-v.mR[k])*aS}}
 const L=v.modL,R=v.modR;L.fill(0);R.fill(0);
 for(let i=0,b=I.x1S;i<12;i++,b=i===6?I.x7S:b+3){const s=P[b]|0,d=P[b+1]|0;if(!s||!d)continue;const a=S[b+2];let l,r;
  switch(s){case 1:l=LL[0];r=LR[0];break;case 2:l=LL[1];r=LR[1];break;case 3:l=v.mL[0];r=v.mR[0];break;case 4:l=v.mL[1];r=v.mR[1];break;case 5:l=rv.o[0];r=rv.o[1];break;case 6:l=r=v.e2;break;case 7:l=r=v.vel;break;case 8:l=r=(v.lp-60)/24;break;case 10:l=LL[2];r=LR[2];break;case 11:l=LL[3];r=LR[3];break;case 12:l=v.mL[2];r=v.mR[2];break;case 13:l=v.mL[3];r=v.mR[3];break;case 14:l=r=v.e3;break;case 15:l=r=Math.min(1,Math.sqrt(v.tb.E)*2.2);break;default:l=tailE[0];r=tailE[1]}
  L[d]+=a*l;R[d]+=a*r}}
const cl=(x,a,b)=>x<a?a:x>b?b:x;
function voice(v){
 const G=S[I.gld];v.lp=G>.001?v.lp+(v.note-v.lp)*(1-Math.exp(-CB/(G*.35*sr))):v.note;
 // envelope 2
 if(v.e2s===1){v.e2+=CB/(S[I.eA]*sr);if(v.e2>=1){v.e2=1;v.e2s=2}}else v.e2*=Math.exp(-CB*4/(S[I.eD]*sr));
 if(v.e3s===0){v.e3w+=CB/sr;if(v.e3w>=S[I.gW])v.e3s=1}else if(v.e3s===1){v.e3+=CB/(S[I.gA]*sr);if(v.e3>=1){v.e3=1;v.e3s=2}}else{v.e3*=Math.exp(-CB*4/(S[I.gD]*sr));if(P[I.gL]>.5&&v.e3<.03){v.e3s=0;v.e3w=0}}
 mods(v);const mL=v.modL,mR=v.modR,fr=v.fresh;v.fresh=false;v.fresh2=fr;
 vl.fill(0);vr.fill(0);
 const pb=v.lp-69,fL=440*Math.pow(2,(pb+mL[6]*12)/12),fR=440*Math.pow(2,(pb+mR[6]*12)/12);
 waveB(v,mL,mR,fL,fR);
 // wave
 const wa=cl(S[I.wLvl]+Math.max(mL[3],-1),0,1.2),wb=cl(S[I.wLvl]+Math.max(mR[3],-1),0,1.2);
 if(S[I.wLvl]>1e-4||wa>1e-4||wb>1e-4){if(useX(v))waveA(v,mL,mR,fL,fR,wa,wb);else{
  const T=WT[P[I.wTab]|0],oc=Math.pow(2,(P[I.wOct]|0)-2),det=Math.pow(2,S[I.wDet]/1200),st=S[I.wStag]*.5,mi=S[I.wMirr]*.25;
  for(let c=0;c<2;c++){const M=c?mR:mL,f=(c?fR*det:fL/det)*oc,inc=f/sr,o=c?vr:vl,g=c?wb:wa;
   const bend=cl(S[I.wBend]+M[2],-1,1),bk=bend<0?-bend*.28:bend*.557,bm=bend<0?2:1,sl=1+TAU*bm*bk;
   let mp=0,h=WN/2;while(mp<MP-1&&h*f*sl>sr*.5){h>>=1;mp++}
   const pt=cl(S[I.wPos]+M[1]*1.6+(c?st:-st),0,1)*(FR-1);let pos=c?v.wpR:v.wpL;if(fr)pos=pt;const dp=(pt-pos)/CB;let ph=c?v.phR:v.phL;const off=c?1+mi:1-mi;
   for(let i=0;i<CB;i++){pos+=dp;let fi=pos|0;if(fi>FR-2)fi=FR-2;const ff=pos-fi;let x=ph+off;x-=x|0;if(bk>0){x+=bk*sinT[(x*bm*SN)&8191]+1;x-=x|0}const q=x*WN;let j=q|0;if(j>=WN)j=WN-1;const u=q-j,a=(fi*MP+mp)*W1+j,b=a+MP*W1;
    const A=T[a]+(T[a+1]-T[a])*u,B=T[b]+(T[b+1]-T[b])*u;o[i]+=(A+(B-A)*ff)*g;ph+=inc;if(ph>=1)ph-=ph|0}
   if(c){v.wpR=pt;v.phR=ph}else{v.wpL=pt;v.phL=ph}v.opos[c]=pt}}}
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
 insertX(v,mL,mR,fL);
 // filters
 for(let q=0;q<2;q++){const b0=q?I.q2T:I.q1T,ty=P[b0]|0;if(!ty)continue;const rs=S[b0+2],kt=S[b0+3]*(v.lp-60)/12,sp=S[b0+4]*.5,dq=S[q?I.q2D:I.q1D];if(dq>1e-3)driveX(v,q,dq);
  for(let c=0;c<2;c++){const M=c?mR:mL,o=c?vr:vl,z=v.z,zi=q*4+c*2;let f=cl(S[b0+1]*Math.pow(2,kt+M[7+q]*5+(c?sp:-sp)),20,sr*.45);
   if(ty<4){const g=Math.tan(Math.PI*f/sr),k=2-1.94*rs,a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2;let s1=z[zi],s2=z[zi+1];const cp=1/Math.sqrt(1+rs*1.6);
    for(let i=0;i<CB;i++){const x=o[i],v3=x-s2,v1=a1*s1+a2*v3,v2=s2+a2*s1+a3*v3;s1=2*v1-s1;s2=2*v2-s2;o[i]=(ty===1?v2:ty===2?v1*k*1.3:x-k*v1-v2)*cp}
    z[zi]=s1;z[zi+1]=s2}
   else if(ty>4)filtX(v,o,ty,q*12+c*6,f,rs);
   else{const bi=q*2+c,B=v.cb[bi],dt=cl(sr/f,2,CBN-8),fb=rs*.97,g=Math.sqrt(1-fb*fb)*.9+.1;let d=v.cd[bi]||dt;if(fr)d=dt;const dd=(dt-d)/CB;let w=v.ci,lz=v.cz[bi];
    for(let i=0;i<CB;i++){d+=dd;const r=w-d+CBN*2,j=r|0,u=r-j,y=B[j&4095]+(B[(j+1)&4095]-B[j&4095])*u;lz+=.75*(y-lz);const s=o[i]+fb*lz;B[w&4095]=s;o[i]=s*g;w++}v.cd[bi]=dt;v.cz[bi]=lz;}}}
 v.ci=(v.ci+CB)&4095;
 // amp
 const vg=.25+.75*v.vel,A=Math.max(S[I.aA],.002)*sr,kD=1-Math.exp(-4/(S[I.aD]*sr)),kR=Math.exp(-5/(S[I.aR]*sr)),su=S[I.aS];
 const lg=cl(1+mL[10],0,2),rg=cl(1+mR[10],0,2),pn=cl((mL[11]+mR[11])*.5,-1,1),tL=lg*vg*Math.cos((pn+1)*Math.PI/4)*R2,tR=rg*vg*Math.sin((pn+1)*Math.PI/4)*R2;
 let aL=fr?tL:v.ampL,aR=fr?tR:v.ampR;const daL=(tL-aL)/CB,daR=(tR-aR)/CB;let e=v.env;
 if(!v.gate)v.st=3;v.tmx=cl(S[I.tM]+(mL[22]+mR[22])*.5,0,1);const td=v.tmx>1e-4?Math.cos(v.tmx*Math.PI/2):1,iL=tI[0],iR=tI[1];
 for(let i=0;i<CB;i++){if(v.st===1){e+=1/A;if(e>=1){e=1;v.st=2}}else if(v.st===2)e+=(su-e)*kD;else e*=kR;aL+=daL;aR+=daR;const q=vl[i]*e*aL,r=vr[i]*e*aR;iL[i]=q;iR[i]=r;bl[i]+=td*q;br[i]+=td*r}
 v.ampL=tL;v.ampR=tR;v.env=e;if(v.st===3&&e<1e-4)v.on=false;if(v.st===2&&su<1e-3&&e<1e-4)v.on=false}
// ==== HALATION ADDITIONS. Everything here is silent and skipped at its default setting; the Umbra core then runs bit for bit as before.
const sat1=x=>x/Math.sqrt(1+x*x*.12);
// ---- reading a wavetable ten ways
function oscX(v,k,c,o,g,f,A){ // k osc 0/1, c ear, A settings
 const{T,mode,s1,s2,bend,dul,N,spd,pos,off,pm,pb}=A,q0=k*2+c,fr=v.fresh2;
 const bk=mode===0?(bend<0?-bend*.28:bend*.557):0,bm=bend<0?2:1;let sl=1,r=1,n0=1,nf=0,a=.5;
 if(mode===0)sl=1+TAU*bm*bk;else if(mode===2){a=.5-.45*s2;r=Math.max(1,Math.min(1+7*s1,.28*sr*a/f));sl=r/a}else if(mode===3){r=Math.max(1,Math.min(Math.pow(2,s1*4),.36*sr/f));sl=r}
 else if(mode===4){r=1+15*s1;n0=r|0;nf=r-n0;sl=n0+(nf>0?1:0)}else if(mode===5){r=Math.max(.5,Math.min(64,60*Math.pow(2,s1*5)*Math.pow(f/130.8,s2)/f));sl=r}
 else if(mode===6){r=Math.max(1,Math.min(Math.pow(2,s1*6),.3*sr/f));sl=r}else if(mode===7)sl=1+TAU*s1*.8*(1+s2*6);
 sl+=pm*TAU*3;
 let mp=0,h=WN/2;while(mp<MP-1&&h*f*sl>sr*.5){h>>=1;mp++}
 const me=Math.max(mp,dul*(MP-1)),m0=Math.min(MP-1,me|0),mf=me-m0,mo=m0*W1,m1=mf>1e-3&&m0<MP-1?W1:0;
 const pt=cl(pos,0,1)*(FR-1);let p=v.opos[q0];if(fr)p=pt;const dp=(pt-p)/CB,nn=1/Math.sqrt(N);let dc=v.odc[q0];
 const rd=(x,fi,ff)=>{x-=Math.floor(x);const y=x*WN;let j=y|0;if(j>=WN)j=WN-1;const u=y-j,a0=fi*MP*W1+mo+j,b0=a0+MP*W1;let P=T[a0]+(T[a0+1]-T[a0])*u,Q=T[b0]+(T[b0+1]-T[b0])*u;let z=P+(Q-P)*ff;
  if(m1){const a1=a0+m1,b1=b0+m1;P=T[a1]+(T[a1+1]-T[a1])*u;Q=T[b1]+(T[b1+1]-T[b1])*u;z+=(P+(Q-P)*ff-z)*mf}return z};
 const p0=p;
 for(let u=0;u<N;u++){const s=q0*4+u;let ph=v.oph[s],pa=v.opar[s];const d=N>1?(2*u/(N-1)-1)*(c?-1:1)*(1+.17*u*(c?1:-.4)):0,inc0=f*Math.pow(2,d*spd/1200)/sr;
  if(fr){ph=off+u*.381966+(u&&c?.19:0);ph-=Math.floor(ph);pa=0;v.oj[s*4]=v.oj[s*4+1]=v.oj[s*4+2]=v.oj[s*4+3]=0}
  let inc=inc0*(mode===8?Math.pow(2,v.oj[s*4+2]*s2):mode===9?1+v.oj[s*4+2]*s1*.6:1);p=p0;const G=g*nn;
  for(let i=0;i<CB;i++){p+=dp;let P=p;if(mode===8){P+=(v.oj[s*4]+(v.oj[s*4+1]-v.oj[s*4])*ph)*s1*15;P=P<0?-P:P;if(P>15)P=30-P;P=cl(P,0,15)}
   let fi=P|0;if(fi>FR-2)fi=FR-2;const ff=P-fi,e=pm?pm*pb[i]:0;let y;
   switch(mode){
   case 0:{let x=ph+off*(k?1:1)+e;if(bk>0)x+=bk*sinT[((x-Math.floor(x))*bm*SN)&8191]+1;y=rd(x,fi,ff);break}
   case 1:y=s1>0?.5*(rd(ph+e,fi,ff)+rd(ph+e+s1*.5,fi,ff)):rd(ph+e,fi,ff);break;
   case 2:{let x=(ph<a?ph/a:(1-ph)/(1-a))*r;x-=2*Math.floor(x/2);if(x>1)x=2-x;y=rd(x+e,fi,ff);break}
   case 3:{const A0=pa?1-s2:1,A1=pa?1:1-s2;y=A0*rd(ph*r+e,fi,ff);if(ph<inc){const t=1-ph/inc;y-=.5*(A0*rd(e,fi,ff)-A1*rd(r+e,fi,ff))*t*t}else if(ph>1-inc){const t=1+(ph-1)/inc;y+=.5*(A1*rd(e,fi,ff)-A0*rd(r+e,fi,ff))*t*t}break}
   case 4:{y=rd(ph*n0+e,fi,ff);if(nf>0)y+=(rd(ph*(n0+1)+e,fi,ff)-y)*nf;if(s2>0)y*=1-s2+s2*(1-sinT[((ph+.25)*SN)&8191])*1.15;break}
   case 5:y=rd(ph*r+e,fi,ff)*(1-sinT[((ph+.25)*SN)&8191])*.82;break;
   case 6:{const w=Math.min(1,ph*r*2)*Math.pow(1-ph,1+s2*11);y=rd(ph*r+e,fi,ff)*w*(1.5+s2*1.4);break}
   case 7:y=rd(ph+e+s1*.8*sinT[(ph*SN)&8191]*(1+s2*1.5*sinT[(ph*3*SN)&8191]),fi,ff);break;
   default:y=rd(ph+e,fi,ff)}
   if(mode>1){dc+=dcK*(y-dc);y-=dc}
   o[i]+=y*G;ph+=inc;
   if(ph>=1){ph-=1;if(ph>=1)ph-=Math.floor(ph);pa^=1;if(mode>7){const j=s*4;if(mode===8){v.oj[j]=v.oj[j+1];v.oj[j+1]=rnd()*2-1;v.oj[j+2]=rnd()*2-1;inc=inc0*Math.pow(2,v.oj[j+2]*s2)}else if(--v.oj[j+3]<=0){v.oj[j+3]=1+Math.round(s2*23);v.oj[j+2]=rnd()*2-1;inc=inc0*(1+v.oj[j+2]*s1*.6)}}}
  }v.oph[s]=ph;v.opar[s]=pa}
 v.opos[q0]=pt;v.odc[q0]=dc}
const dcK=1-Math.exp(-TAU*9/sr),pbL2=new Float64Array(CB),pbR2=new Float64Array(CB),OA={T:null,mode:0,s1:0,s2:0,bend:0,dul:0,N:1,spd:0,pos:0,off:0,pm:0,pb:null};
function waveB(v,mL,mR,fL,fR){const la=cl(S[I.bLvl]+mL[18],0,1.2),lb=cl(S[I.bLvl]+mR[18],0,1.2),pa=cl(S[I.wPM]+mL[20],0,1),pbm=cl(S[I.wPM]+mR[20],0,1);v.pmL=pa*pa*.7;v.pmR=pbm*pbm*.7;
 if(la<1e-4&&lb<1e-4&&pa<1e-3&&pbm<1e-3)return;const oc=Math.pow(2,(P[I.bOct]|0)-2+(BSEMI[P[I.bSem]|0]+S[I.bFin]/100)/12);
 for(let c=0;c<2;c++){const M=c?mR:mL,o=c?pbR2:pbL2;o.fill(0);OA.T=WT[P[I.bTab]|0];OA.mode=P[I.bMod]|0;OA.s1=cl(S[I.b1]+M[19],0,1);OA.s2=S[I.b2];OA.bend=S[I.bBend];OA.dul=S[I.bDul];OA.N=(P[I.bStk]|0)+1;OA.spd=S[I.bSpd];OA.pos=S[I.bPos]+M[17]*1.6+(c?1:-1)*S[I.bStag]*.5;OA.off=c?.13:0;OA.pm=0;
  oscX(v,1,c,o,1,(c?fR:fL)*oc,OA);const g=c?lb:la,d=c?vr:vl;if(g>0)for(let i=0;i<CB;i++)d[i]+=o[i]*g}}
const BSEMI=[-7,-5,0,3,4,5,7,9,10];
function useX(v){return P[I.wMod]>.5||P[I.wDul]>0||S[I.wDul]>1e-4||P[I.wStk]>.5||v.pmL>1e-7||v.pmR>1e-7}
function waveA(v,mL,mR,fL,fR,wa,wb){const oc=Math.pow(2,(P[I.wOct]|0)-2),det=Math.pow(2,S[I.wDet]/1200),st=S[I.wStag]*.5,mi=S[I.wMirr]*.25;
 for(let c=0;c<2;c++){const M=c?mR:mL;OA.T=WT[P[I.wTab]|0];OA.mode=P[I.wMod]|0;OA.s1=cl(S[I.w1]+M[15],0,1);OA.s2=cl(S[I.w2]+M[16],0,1);OA.bend=cl(S[I.wBend]+M[2],-1,1);OA.dul=S[I.wDul];OA.N=(P[I.wStk]|0)+1;OA.spd=S[I.wSpd];OA.pos=S[I.wPos]+M[1]*1.6+(c?st:-st);OA.off=c?mi:1-mi;OA.pm=c?v.pmR:v.pmL;OA.pb=c?pbR2:pbL2;
  if(!v.fresh2)v.oph[c*4]=c?v.phR:v.phL;oscX(v,0,c,c?vr:vl,c?wb:wa,(c?fR*det:fL/det)*oc,OA);if(c){v.phR=v.oph[4];v.wpR=v.opos[1]}else{v.phL=v.oph[0];v.wpL=v.opos[0]}}}
// ---- insert: folding is antialiased by first-order antiderivative
function insertX(v,mL,mR,f){const ty=P[I.iT]|0;if(!ty)return;const mx=S[I.iMix],of=S[I.iOff];
 for(let c=0;c<2;c++){const o=c?vr:vl,dr=cl(S[I.iDrv]+(c?mR:mL)[21],0,1);let p=v.ip[c];
  if(ty===1){const k=1.1+dr*dr*16,b=of*Math.PI/2,sb=Math.sin(b);for(let i=0;i<CB;i++){const a=o[i]*k+b,d=a-p,y=(Math.abs(d)<1e-4?Math.sin((a+p)*.5):(Math.cos(p)-Math.cos(a))/d)-sb;p=a;o[i]+=(y*.62-o[i])*mx}}
  else if(ty===2){const k=1+dr*dr*45,b=of*1.2,tb=Math.tanh(b),g=Math.pow(k,-.42)*(1+of*.5);for(let i=0;i<CB;i++){const a=o[i]*k+b,y=(adaa(a,p)-tb)*g;p=a;o[i]+=(y-o[i])*mx}}
  else if(ty===3){const st=Math.pow(2,-dr*5.5),lv=Math.pow(2,8-of*6.6);let h=v.ih[c],n=v.ic[c];for(let i=0;i<CB;i++){n+=st;if(n>=1){n-=1;h=Math.round(o[i]*lv)/lv}o[i]+=(h-o[i])*mx}v.ih[c]=h;v.ic[c]=n}
  else{const inc=f*Math.pow(2,dr*5-2)*(c?1.003:1)/sr;let n=v.ic[c];for(let i=0;i<CB;i++){o[i]+=(o[i]*(sn(n)*1.3+of)-o[i])*mx;n+=inc}v.ic[c]=n-Math.floor(n)}
  v.ip[c]=p}}
// ---- extra filters: 24 dB, notch, vowel. Vowel formants after Peterson and Barney 1952 (men)
const VOW=[[300,870,2240],[570,840,2410],[730,1090,2440],[530,1840,2480],[270,2290,3010]],VG=[1,.6,.35];
function driveX(v,q,dr){const k=1+dr*dr*24,g=Math.pow(k,-.5);for(let c=0;c<2;c++){const o=c?vr:vl;let p=v.fp[q*2+c];for(let i=0;i<CB;i++){const a=o[i]*k;o[i]+=(adaa(a,p)*g-o[i])*Math.min(1,dr*10);p=a}v.fp[q*2+c]=p}}
function filtX(v,o,ty,z0,f,rs){const z=v.zx;
 if(ty===6){const g=Math.tan(Math.PI*f/sr),k=2-1.9*rs,a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2;let s1=z[z0],s2=z[z0+1];for(let i=0;i<CB;i++){const x=o[i],v3=x-s2,v1=a1*s1+a2*v3,v2=s2+a2*s1+a3*v3;s1=2*v1-s1;s2=2*v2-s2;o[i]=x-k*v1}z[z0]=s1;z[z0+1]=s2;return}
 if(ty===5){const g=Math.tan(Math.PI*f/sr),cp=1/Math.sqrt(1+rs*2.2);for(let n=0;n<2;n++){const k=n?.7654*(1-.965*rs):1.8478,a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2;let s1=z[z0+n*2],s2=z[z0+n*2+1];for(let i=0;i<CB;i++){const v3=o[i]-s2,v1=a1*s1+a2*v3,v2=s2+a2*s1+a3*v3;s1=2*v1-s1;s2=2*v2-s2;o[i]=n?sat1(v2)*cp:v2}z[z0+n*2]=s1;z[z0+n*2+1]=s2}return}
 const u=cl(Math.log(f/30)/Math.log(16000/30),0,1)*3.999,j=u|0,w=u-j;tmpX.set(o);o.fill(0);for(let n=0;n<3;n++){const F=VOW[j][n]*Math.pow(VOW[j+1][n]/VOW[j][n],w),Q=4+rs*26,g=Math.tan(Math.PI*F/sr),k=1/Q,a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2,G=VG[n]*k*(2+Math.sqrt(Q)*.5);let s1=z[z0+n*2],s2=z[z0+n*2+1];for(let i=0;i<CB;i++){const v3=tmpX[i]-s2,v1=a1*s1+a2*v3,v2=s2+a2*s1+a3*v3;s1=2*v1-s1;s2=2*v2-s2;o[i]+=v1*G}z[z0+n*2]=s1;z[z0+n*2+1]=s2}}
const tmpX=new Float64Array(CB);
// ---- TUBES: one waveguide per ear per tube per voice. Loss = viscous and thermal drag at the wall (sqrt f / radius) + sound radiated at open ends (Levine and Schwinger, (ka)^2/2)
const TB=16384,TK=TB-1,CS=343.2,TUN=[.25,.5,2/3,1,1.5,2,3,4],TBR=[1,1.2,1.25,4/3,Math.SQRT2,1.5,PH,2,3];
const lossNp=(nu,a,L,op)=>2*L*2.96e-5*Math.sqrt(nu)/a+(1+op)*.5*Math.pow(TAU*nu*a/CS,2);
const tc={g:0,p:0,pd:0};
function tubeCoef(f,a,op,ring){const closed=op<.5,f0=closed?f*.5:f,L=CS/(2*f),f1=Math.min(Math.max(f0*8,1500),sr*.3),A0=lossNp(f0,a,L,op)/ring,A1=lossNp(f1,a,L,op)/ring,G0=Math.exp(-Math.min(A0,6)),rho=Math.exp(-Math.min(Math.max(A1-A0,1e-6),5)),w0=TAU*f0/sr,w1=TAU*f1/sr,c0=Math.cos(w0),c1=Math.cos(w1),r2=rho*rho;
 const B=(c0-r2*c1)/(1-r2),p=B>1?B-Math.sqrt(B*B-1):0;tc.p=p;tc.g=Math.min(.99995,G0*Math.sqrt(1-2*p*c0+p*p)/(1-p));tc.pd=Math.atan2(p*Math.sin(w0),1-p*Math.cos(w0))/w0;tc.G0=G0;return tc}
const tI=[new Float64Array(CB),new Float64Array(CB)];
function tube(v){const t=v.tb,on=v.on;if(!on&&t.E<1e-9){t.E=0;t.tuned=false;return}
 const mL=v.modL,mR=v.modR,key=S[I.tKey]*v.lp+(1-S[I.tKey])*48,bas=440*Math.pow(2,(key-69)/12)*TUN[P[I.tTun]|0],op=cl(S[I.tOp]+(mL[23]+mR[23])*.5,0,1),rf=1-2*op,a=S[I.tRad]/1000,rg=S[I.tRing],B=S[I.tB]+(mL[25]+mR[25])*.5,two=B>1e-3||t.two>1e-3,bl2=cl(B,0,1),th=S[I.tCp]*Math.PI/4*Math.min(1,bl2*4),cC=Math.cos(th),sC=Math.sin(th),x=.02+S[I.tHit]*.46,br=cl(S[I.tBth]+(mL[27]+mR[27])*.5,0,1);t.two=bl2;t.rf=rf;t.a=a;
 const jump=t.tuned&&t.note!==v.note&&S[I.gld]<.001;t.note=v.note;const nq=two?2:1;
 for(let c=0;c<2;c++){const M=c?mR:mL,dt=Math.pow(2,((c?1:-1)*S[I.tDt]/2400)+M[24]*-1);
  for(let q=0;q<nq;q++){const j=c*2+q,f=cl(bas*dt*(q?TBR[P[I.tBr]|0]:1),sr/5800,sr*.2);tubeCoef(f,a,op,rg);t.lpk=tc.p;const N=sr/f,d=Math.max(3,N-tc.pd);if(!t.tuned||!t.d[j]){t.d[j]=d;t.o[j]=d}if(jump){t.o[j]=t.d[j];t.d[j]=d;t.xf=1}t['n'+j]=d;t['p'+j]=tc.p;t.g[j]=tc.g;t['N'+j]=N;if(!c)t.f[q]=f}}
 t.tuned=true;const mx=v.tmx,wet=Math.sin(mx*Math.PI/2)*.9,kx=1/(.01*sr);let E=0;
 for(let c=0;c<2;c++){const I0=tI[c],o=c?br2:bl2o,j0=c*2,b0=t.b[j0],b1=t.b[j0+1];let w=t.w,xf=t.xf;let z0=t.lp[j0],z1=t.lp[j0+1];
  const d0=t.d[j0],e0=(t['n'+j0]-d0)/CB,d1=t.d[j0+1],e1=two?(t['n'+(j0+1)]-d1)/CB:0,p0=t['p'+j0],p1=t['p'+(j0+1)],g0=t.g[j0]*rf,g1=t.g[j0+1]*rf,N0=t['N'+j0],N1=t['N'+(j0+1)],i0=Math.sqrt(Math.max(1-Math.abs(g0)*Math.min(1,tc.G0+.0),.0004))*1.15,i1=i0*bl2;
  const env=br>0?br*br*v.env*.5:0;
  for(let i=0;i<CB;i++){const inp=I0[i]+(env?env*(rnd()*2-1):0);
   let y=lag(b0,w-d0-e0*i);if(xf>0){y+=(lag(b0,w-t.o[j0])-y)*xf}z0+=(1-p0)*(y-z0);let A=-g0*z0,Bz=0;
   if(two){let y1=lag(b1,w-d1-e1*i);if(xf>0)y1+=(lag(b1,w-t.o[j0+1])-y1)*xf;z1+=(1-p1)*(y1-z1);Bz=-g1*z1;if(sC>0){const q=cC*A-sC*Bz;Bz=sC*A+cC*Bz;A=q}}
   A=sat1(A+inp*i0)+1e-20;b0[w&TK]=A;E+=A*A;let out=lin(b0,w-x*N0)+rf*lin(b0,w-N0+x*N0);
   if(two){Bz=sat1(Bz+inp*i1)+1e-20;b1[w&TK]=Bz;E+=Bz*Bz;out+=(lin(b1,w-x*N1)+rf*lin(b1,w-N1+x*N1))*bl2}
   o[i]+=out*wet;w++;if(xf>0)xf-=kx}
  t.lp[j0]=z0;t.lp[j0+1]=z1;if(c){t.w=w;t.xf=Math.max(0,xf)}}
 for(let j=0;j<4;j++)if(t['n'+j]&&(two||!(j&1)))t.d[j]=t['n'+j];t.E+=(E/CB*.5-t.E)*(1-Math.exp(-CB/(.03*sr)))}
let bl2o=null,br2=null;
const lin=(b,r)=>{const j=Math.floor(r),u=r-j;return b[j&TK]+(b[(j+1)&TK]-b[j&TK])*u};
const lag=(b,r)=>{const j=Math.floor(r),u=r-j,a=b[(j-1)&TK],c=b[j&TK],d=b[(j+1)&TK],e=b[(j+2)&TK];return c+.5*u*(d-a+u*(2*a-5*c+4*d-e+u*(3*(c-d)+e-a)))};
// standing wave inside a tube: rms pressure at 20 places, from the two waves travelling in it
const SP=20;function snapTube(v,q,out,o){const t=v.tb,N=t['N'+q]||0;if(!N){return}for(let c=0;c<2;c++){const b=t.b[c*2+q],M=t['N'+(c*2+q)]||N;for(let k=0;k<SP;k++){const x=(k+.5)/SP*M*.5;let s=0;for(let m=0;m<8;m++){const w=t.w-1-m*M/8,y=lin(b,w-x)+t.rf*lin(b,w-M+x);s+=y*y}out[o+c*SP+k]=Math.sqrt(s/8)}}}
// ---- echo
const DB=262144,DKX=DB-1,eb=[new Float32Array(DB),new Float32Array(DB)],ez=new Float64Array(4);let ew=0,ed0=0,eOn=0;
const DIV=[.125,.25,1/3,.5,.75,1,1.5,2];
function echo(){const mx=cl(S[I.dMix]+gEch,0,1);if(mx<1e-4&&eOn<=0)return;if(mx>=1e-4)eOn=sr*8;else eOn-=CB;const T=cl(DIV[P[I.dT]|0]*60/S[I.bpm]*sr,64,DB-64);if(!ed0)ed0=T;const fb=S[I.dFb],k=1-Math.exp(-TAU*400*Math.pow(40,S[I.dTone])/sr),kh=1-Math.exp(-TAU*110/sr),pp=S[I.dPP],wb=S[I.dWob]*.0016*sr;
 for(let i=0;i<CB;i++){const e=T-ed0;if(e)ed0+=Math.abs(e)<.01?e:cl(e*.0003,-.6,.6);const d1=ed0+wb*(1+Math.sin(TAU*(ew/sr)*.61)),d2=ed0+wb*(1+Math.sin(TAU*(ew/sr)*.47+1.3));const rr=(b,r)=>{const j=Math.floor(r),u=r-j;return b[j&DKX]+(b[(j+1)&DKX]-b[j&DKX])*u};
  let a=rr(eb[0],ew-d1),b=rr(eb[1],ew-d2);ez[0]+=k*(a-ez[0]);ez[1]+=k*(b-ez[1]);ez[2]+=kh*(ez[0]-ez[2]);ez[3]+=kh*(ez[1]-ez[3]);a=ez[0]-ez[2];b=ez[1]-ez[3];const m=(bl[i]+br[i])*.5,l=bl[i]+(m*1.4-bl[i])*pp,r=br[i]*(1-pp);
  eb[0][ew&DKX]=sat1(l+fb*(a+(b-a)*pp));eb[1][ew&DKX]=sat1(r+fb*(b+(a-b)*pp));ew++;bl[i]+=a*mx*1.1;br[i]+=b*mx*1.1}}
let gEch=0;
// ---- chords, strum, euclid, riff
const CHD=[[0],[0,12],[0,7],[0,7,12],[0,3,7],[0,4,7],[0,2,7],[0,5,7],[0,3,7,10],[0,4,7,11],[0,3,10,14],[0,5,10,15],[0,1,6,13]],pend=[];
function start(n,vel){const C=CHD[P[I.cH]|0];if(C.length<2)return start1(n,vel,n);const st=S[I.cS]*sr,up=S[I.cW]>.5?1:0;for(let i=0;i<C.length;i++){const m=n+C[i]+(up&&(i&1)?12:0);if(i&&st>CB)pend.push({n:m,v:vel,r:n,t:st*i});else start1(m,vel,n)}return lastV}
function stop(n){for(const u of V)if(u.on&&u.root===n)u.gate=false;for(let i=pend.length-1;i>=0;i--)if(pend[i].r===n)pend.splice(i,1)}
function strum(){for(let i=pend.length-1;i>=0;i--)if((pend[i].t-=CB)<=0){const q=pend.splice(i,1)[0];start1(q.n,q.v,q.r)}}
const euclid=i=>{const n=(P[I.pN]|0)+1,k=Math.min(n,(P[I.pK]|0)+1);if(k===n)return true;i=((i+(P[I.pRo]|0))%n+n)%n;return(i*k)%n<k};
// ---- bass shelf and mono floor
const lz=new Float64Array(2);const lkS=1-Math.exp(-TAU*105/sr);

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
 if(P[I.yOn]>.5||yHold.size)wind();if(pend.length)strum();arp();lfo(0);lfo(1);lfo(2);lfo(3);ran();bl.fill(0);br.fill(0);bl2o=bl;br2=br;for(const v of V){if(v.on)voice(v);else if(v.tb.E>0){tI[0].fill(0);tI[1].fill(0)}if(v.tmx>1e-4||v.tb.E>0)tube(v)}
 const a=lastV.modL,b=lastV.modR;const q=1-Math.exp(-CB/(.03*sr));
 if(!lastV.on)mods(lastV);gMix+=((a[12]+b[12])*.5-gMix)*q;gEdge+=((a[13]+b[13])*.5-gEdge)*q;gSize+=((a[14]+b[14])*.5-gSize)*q;gEch+=((a[26]+b[26])*.5-gEch)*q;echo();
 voidBlock();
 const mx=cl(S[I.vMix]+gMix,0,1),vo=S[I.vol]*S[I.vol]*S[I.trim]*1.7;let pk=0;const bsh=S[I.oBas]>.01?Math.pow(10,S[I.oBas]/20)-1:0,bmo=S[I.oMon]>.001?S[I.oMon]:0;const dm=(mx-mx0)/CB,dv=(vo-vo0)/CB;
 for(let i=0;i<CB;i++){mx0+=dm;vo0+=dv;const d=Math.cos(mx0*Math.PI/2)*vo0*.62,e=Math.sin(mx0*Math.PI/2)*vo0*1.25;bl[i]=bl[i]*d+wl[i]*e;br[i]=br[i]*d+wr[i]*e;if(bsh||bmo){lz[0]+=lkS*(bl[i]-lz[0]);lz[1]+=lkS*(br[i]-lz[1]);const m=(lz[0]-lz[1])*.5*bmo;bl[i]+=lz[0]*bsh-m;br[i]+=lz[1]*bsh+m}const p=Math.max(Math.abs(bl[i]),Math.abs(br[i]));if(p>pk)pk=p}
 mx0=mx;vo0=vo;if(!(pk<1e6)){reset();pk=0;bl.fill(0);br.fill(0)}
 const need=Math.min(1,CEIL/Math.max(pk,pk0,1e-9));const rel=1-Math.exp(-CB/(.18*sr));const g1=need<lg0?need:Math.min(need,lg0+(1-lg0)*rel);
 const dg=(g1-lg0)/CB;for(let i=0;i<CB;i++){lg0+=dg;oL[off+i]=pbL[i]*lg0;oR[off+i]=pbR[i]*lg0;pbL[i]=bl[i];pbR[i]=br[i]}lg0=g1;pk0=pk}
function clearVoid(){for(const B of D)B.fill(0);z1.fill(0);z2.fill(0);hc.fill(0);pL.fill(0);pR.fill(0);for(const a of[...ap,...lo])for(const q of a)q.b.fill(0);tailE[0]=tailE[1]=0;pxL=pxR=0;eb[0].fill(0);eb[1].fill(0);ez.fill(0);for(const v of V){for(const b of v.tb.b)b.fill(0);v.tb.lp.fill(0);v.tb.E=0;v.tb.tuned=false}}
function tubeInfo(){const L=V.filter(v=>v.tb.E>1e-7&&v.tb.tuned);const o=new Float32Array(L.length*86);L.forEach((v,i)=>{const b=i*86,t=v.tb;o[b]=v.note;o[b+1]=CS/(2*t.f[0]);o[b+2]=t.two>1e-3?CS/(2*t.f[1]):0;o[b+3]=t.rf;o[b+4]=t.a;o[b+5]=t.E;snapTube(v,0,o,b+6);if(t.two>1e-3)snapTube(v,1,o,b+46)});return o}
function reset(){clearVoid();for(const v of V){v.on=false;v.z.fill(0);v.zx.fill(0);v.odc.fill(0);v.ip.fill(0);v.fp.fill(0)}lz.fill(0)}
return{P,S,V,block,noteOn,noteOff,setLatch,allOff,clearVoid,set(i,v){if(v===v)P[i]=v<LIST[i].min?LIST[i].min:v>LIST[i].max?LIST[i].max:v},snap(){S.set(P)},setCap(n){cap=n},getCap:()=>cap,
 info:()=>({lines:Array.from(eL,e=>Math.sqrt(e/CB)),v:V.filter(v=>v.on).length,n:V.filter(v=>v.on&&v.gate).map(v=>v.note),lfo:[LL[0],LR[0],LL[1],LR[1]],ro:yRo,w:yw.slice(0,(P[I.yW]|0)+1).map(w=>[w.x,w.d,w.sp]),tb:tubeInfo(),vv:V.filter(v=>v.on).map(v=>[v.note,v.env]),m:[lastV.mL[0],lastV.mR[0],lastV.mL[1],lastV.mR[1]],mt:lastV.mt.slice(),on:lastV.on,gr:lg0,tail:tailE.slice(),frz}),
 _wt:WT,reseed,_yw:yw,_coef:tubeCoef,_loss:lossNp,_void:{D,dl,x}}}
