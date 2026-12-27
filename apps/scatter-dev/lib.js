// SCATTER 2 — built-in sounds, all computed from equations (no recordings)
const SLIB=(()=>{
function R(s){s=(s*2654435761)>>>0||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/2147483648-1}}
const TAU=Math.PI*2;
function filt(d,sr,type,f,q){const g=Math.tan(Math.PI*Math.min(f,sr*.45)/sr),k=1/q,a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2;let c1=0,c2=0;const o=new Float32Array(d.length);
 for(let i=0;i<d.length;i++){const v3=d[i]-c2,v1=a1*c1+a2*v3,v2=c2+a2*c1+a3*v3;c1=2*v1-c1;c2=2*v2-c2;o[i]=type==='lp'?v2:type==='bp'?v1*k:d[i]-k*v1-v2}return o}
function norm(d,p=.9){let m=0;for(const x of d)m=Math.max(m,Math.abs(x));if(m>0)for(let i=0;i<d.length;i++)d[i]*=p/m;const n=Math.min(d.length,200);for(let i=0;i<n;i++)d[d.length-1-i]*=i/n;return d}
function mk(sr,s){return new Float32Array(Math.ceil(sr*s))}
function dc(d,sr){return filt(d,sr,'hp',20,.7)}
function kick(sr,f,p,pd,ad,ck,dr,sd){const d=mk(sr,ad*3.2),r=R(sd);let ph=0;for(let i=0;i<d.length;i++){const t=i/sr;ph+=f*(1+(p-1)*Math.exp(-t/pd)+(p-1)*.6*Math.exp(-t/(pd*.15)))/sr;let y=Math.sin(TAU*ph)*Math.exp(-t/ad)*Math.min(1,i/24+.2);y+=ck*r()*Math.exp(-t/.0025);d[i]=Math.tanh(y*dr)}return norm(d)}
function snare(sr,f,tone,nz,nd,bp,q,sd){const d=mk(sr,Math.max(.12,nd*5)),n=mk(sr,d.length/sr),r=R(sd);for(let i=0;i<n.length;i++)n[i]=r()*Math.exp(-i/sr/nd);const b=filt(filt(n,sr,'bp',bp,q),sr,'hp',400,.7);
 for(let i=0;i<d.length;i++){const t=i/sr,sw=1+.7*Math.exp(-t/.008);d[i]=Math.tanh(1.6*(tone*(Math.sin(TAU*f*t*sw)*Math.exp(-t/.06)+.6*Math.sin(TAU*f*1.593*t*sw)*Math.exp(-t/.035))+nz*2.2*(b[i]||0)+.5*r()*Math.exp(-t/.0015)))}return norm(d)}
function clap(sr,n,gap,td,bp,sd){const d=mk(sr,.05+td*5),r=R(sd);for(let i=0;i<d.length;i++){const t=i/sr;let e=0;for(let k=0;k<n;k++){const u=t-k*gap;if(u>=0)e=Math.max(e,Math.exp(-u/(k==n-1?td:.0045)))}d[i]=r()*e}return norm(filt(filt(d,sr,'bp',bp,1.1),sr,'hp',500,.7))}
function hat(sr,dec,hp,mt,sd,base=1){const d=mk(sr,Math.max(.03,dec*6)),r=R(sd),fr=[205.3,304.4,369.6,522.7,540,800].map(x=>x*2*base),ph=fr.map((_,i)=>i*.13);for(let i=0;i<d.length;i++){const t=i/sr;let y=0;for(let k=0;k<6;k++){ph[k]+=fr[k]/sr;y+=(ph[k]%1)<.5?1:-1}d[i]=(mt*y/6+(1-mt)*r())*Math.exp(-t/dec)}return norm(filt(filt(d,sr,'hp',hp,.8),sr,'hp',hp*.7,.7))}
// modal synthesis: exact eigenfrequency ratios of real objects
const BAR=[1,2.7565,5.4039,8.9330,13.3443],MEMB=[1,1.5933,2.1355,2.2954,2.6531,2.9173,3.1555,3.5001],TUBE=[1,2.7565,5.4039,8.9330];
const PLATE=(()=>{const a=[];for(let m=1;m<6;m++)for(let n=1;n<5;n++)a.push((m*m+n*n*1.37)/2.37);return a.sort((x,y)=>x-y).slice(0,14)})();
function modal(sr,f,rat,dec,tilt,hit,sd){const d=mk(sr,Math.min(3,dec*4)),r=R(sd);rat.forEach((q,k)=>{const w=f*q;if(w>sr*.42)return;const a=Math.pow(k+1,-tilt),dk=dec/Math.pow(q,.8),c=2*Math.cos(TAU*w/sr)*Math.exp(-1/(sr*dk)),e=-Math.exp(-2/(sr*dk));let y1=0,y2=0;const n=Math.min(d.length,Math.ceil(sr*dk*8));for(let i=0;i<n;i++){const x=i==0?Math.sin(TAU*w/sr):0,y=x+c*y1+e*y2;y2=y1;y1=y;d[i]+=a*y}});for(let i=0;i<sr*.004;i++)d[i]+=hit*r()*Math.exp(-i/sr/.0008);return norm(d)}
function zap(sr,f0,f1,t1,dec,sq){const d=mk(sr,dec*5);let ph=0;for(let i=0;i<d.length;i++){const t=i/sr;ph+=(f1+(f0-f1)*Math.exp(-t/t1))/sr;const s=Math.sin(TAU*ph);d[i]=(sq?Math.tanh(s*6):s)*Math.exp(-t/dec)}return norm(d)}
function voice(sr,f0,F,dur,gl){const d=mk(sr,dur);let ph=0;for(let i=0;i<d.length;i++){const t=i/sr;ph+=f0*(1+gl*t/dur)/sr;if(ph>=1){ph-=1;d[i]=1}}let o=mk(sr,dur);F.forEach(([f,a,q])=>{const b=filt(d,sr,'bp',f,q);for(let i=0;i<o.length;i++)o[i]+=a*b[i]});for(let i=0;i<o.length;i++){const t=i/sr;o[i]*=Math.min(1,t/.008)*Math.pow(1-t/dur,1.2)}return norm(o)}
function click(sr,f,n,gap,sd){const d=mk(sr,.02+n*gap),r=R(sd);for(let k=0;k<n;k++){const o=Math.floor(k*gap*sr);for(let i=0;i<sr*.006&&o+i<d.length;i++)d[o+i]+=Math.sin(TAU*f*(1+.3*k)*i/sr)*Math.exp(-i/sr/.0009)*(1-.4*k/n)+.3*r()*Math.exp(-i/sr/.0004)}return norm(d)}
function sweep(sr,a,b,dur,rev,sd){const n=mk(sr,dur),r=R(sd);let c1=0,c2=0;for(let i=0;i<n.length;i++){const u=i/n.length,f=a*Math.pow(b/a,u),g=Math.tan(Math.PI*f/sr),k=.35,a1=1/(1+g*(g+k)),v3=r()-c2,v1=a1*c1+g*a1*v3,v2=c2+g*v1;c1=2*v1-c1;c2=2*v2-c2;n[i]=v1*k*(rev?u*u:Math.pow(1-u,2))}return norm(n)}
// sound straight from number sequences and trajectories
function lorenz(sr,dur,spd,ax){let x=.1,y=0,z=20;const d=mk(sr,dur),h=spd/sr;for(let i=0;i<2000;i++){const a=10*(y-x),b=x*(28-z)-y,c=x*y-8/3*z;x+=a*.004;y+=b*.004;z+=c*.004}
 for(let i=0;i<d.length;i++){const f=(X,Y,Z)=>[10*(Y-X),X*(28-Z)-Y,X*Y-8/3*Z];const k1=f(x,y,z),k2=f(x+h/2*k1[0],y+h/2*k1[1],z+h/2*k1[2]);x+=h*k2[0];y+=h*k2[1];z+=h*k2[2];d[i]=ax?z-24:x}return dc(d,sr)}
function rossler(sr,dur,spd){let x=1,y=1,z=0;const d=mk(sr,dur),h=spd/sr;for(let i=0;i<d.length+4000;i++){const f=(X,Y,Z)=>[-Y-Z,X+.2*Y,.2+Z*(X-5.7)];const k1=f(x,y,z),k2=f(x+h/2*k1[0],y+h/2*k1[1],z+h/2*k1[2]);x+=h*k2[0];y+=h*k2[1];z+=h*k2[2];if(i>=4000)d[i-4000]=x+z*.5}return dc(d,sr)}
function logistic(sr,dur,r0,r1,hold){const d=mk(sr,dur);let x=.41;for(let i=0;i<d.length;i++){if(i%hold==0)x=(r0+(r1-r0)*i/d.length)*x*(1-x);d[i]=x-.6}return dc(d,sr)}
function primes(n){const s=new Uint8Array(n),o=[];for(let i=2;i<n;i++)if(!s[i]){o.push(i);for(let j=i*i;j<n;j+=i)s[j]=1}return o}
const PI='31415926535897932384626433832795028841971693993751058209749445923078164062862089986280348253421170679';
function shape(d,sr,dec,at=.001){for(let i=0;i<d.length;i++){const t=i/sr;d[i]*=Math.min(1,t/at)*Math.exp(-t/dec)}return norm(d)}
function build(sr){const H=[],add=(c,n,d)=>H.push({n,c,d});
 const K=[[52,5,.03,.16,.3,1.6],[45,7,.05,.28,.15,1.3],[62,4,.02,.09,.6,2.4],[38,9,.045,.4,.1,1.2],[55,12,.012,.12,.8,3.5],[70,3,.03,.07,.2,1.2],[48,6,.08,.2,.4,5],[33,5,.12,.5,.05,1.1]];
 K.forEach((p,i)=>add('Kick','Kick '+(i+1),kick(sr,...p,11+i)));
 [[185,.8,.6,.06,3200,.7],[210,.5,1,.09,2400,.6],[160,1,.4,.035,4500,.8],[240,.6,.9,.045,6000,.5],[195,.3,1.2,.14,1800,.9],[330,.9,.7,.025,5200,.7],[150,.7,1.1,.2,3000,.4],[270,1,.25,.02,8000,1]].forEach((p,i)=>add('Snare','Snare '+(i+1),snare(sr,...p,31+i)));
 [[3,.011,.07,1250],[4,.009,.04,1800],[5,.014,.12,950],[2,.02,.03,2600]].forEach((p,i)=>add('Clap','Clap '+(i+1),clap(sr,...p,51+i)));
 [[.012,8000,.8,1],[.025,7000,.6,1.1],[.018,9500,.2,1],[.04,6000,.9,.8],[.007,10500,.4,1.3],[.03,5000,1,1.5]].forEach((p,i)=>add('Hat','Hat '+(i+1),hat(sr,p[0],p[1],p[2],61+i,p[3])));
 [[.16,7000,.7,1],[.28,6000,.5,1.2],[.5,5000,.9,.9]].forEach((p,i)=>add('Open hat','Open hat '+(i+1),hat(sr,p[0],p[1],p[2],71+i,p[3])));
 [[420,BAR,.03,.8,.5],[880,BAR,.022,.4,.6],[1500,TUBE,.018,.3,.8],[260,MEMB,.05,.7,.3]].forEach((p,i)=>add('Wood','Wood '+(i+1),modal(sr,...p,81+i)));
 [[95,MEMB,.22,1.1,.2],[140,MEMB,.18,1,.25],[210,MEMB,.13,.9,.3]].forEach((p,i)=>add('Tom','Drum skin '+(i+1),modal(sr,...p,86+i)));
 [[210,PLATE,.4,.35,.5],[340,PLATE,.25,.2,.6],[620,BAR,.5,.6,.3],[470,PLATE,.09,.1,.8],[1100,PLATE,.16,.3,.7],[155,PLATE,.8,.5,.3]].forEach((p,i)=>add('Metal',['Plate low','Plate mid','Bar long','Plate short','Plate high','Gong plate'][i],modal(sr,...p,91+i)));
 [[1760,BAR,.35,.9,.1],[2490,BAR,.22,.7,.15],[880,TUBE,.7,1.1,.1],[3520,BAR,.12,.5,.2]].forEach((p,i)=>add('Glass','Glass '+(i+1),modal(sr,...p,101+i)));
 [[2400,1,.01],[5200,1,.01],[900,1,.01],[3000,3,.006],[7000,5,.004],[1300,4,.011],[4200,8,.0025],[600,2,.018]].forEach((p,i)=>add('Click','Click '+(i+1),click(sr,...p,111+i)));
 [[6000,60,.02,.06,0],[3000,200,.05,.09,1],[12000,900,.012,.03,0],[90,1800,.08,.08,1],[8000,45,.06,.14,0],[1500,300,.004,.05,1]].forEach((p,i)=>add('Zap','Zap '+(i+1),zap(sr,...p)));
 [[110,[[730,1,9],[1090,.6,10],[2440,.35,12]],.3,-.1],[165,[[270,1,8],[2290,.5,14],[3010,.4,14]],.22,.15],[92,[[570,1,8],[840,.8,9],[2410,.2,12]],.4,-.3],[220,[[660,1,9],[1720,.6,12],[2410,.4,12]],.16,.4]].forEach((p,i)=>add('Voice','Voice '+['ah','ee','oh','eh'][i],voice(sr,...p)));
 [[300,9000,.6,1],[9000,200,.5,0],[1200,6000,.25,1],[5000,90,1.1,0]].forEach((p,i)=>add('Noise','Sweep '+(i+1),sweep(sr,...p,131+i)));
 add('Maths','Lorenz tone',shape(lorenz(sr,.5,520,0),sr,.14));add('Maths','Lorenz burst',shape(lorenz(sr,.2,2600,1),sr,.04));
 add('Maths','Rössler tone',shape(rossler(sr,.6,900),sr,.16));add('Maths','Logistic rise',shape(logistic(sr,.4,3.45,3.99,9),sr,.18));
 {const p=primes(9000),d=mk(sr,.5);for(const q of p){const i=q*3;if(i<d.length)for(let j=0;j<60&&i+j<d.length;j++)d[i+j]+=Math.sin(j*.55)*Math.exp(-j/12)}add('Maths','Primes click',shape(d,sr,.3))}
 {const d=mk(sr,.35);for(let i=0;i<d.length;i++){const ph=i*110/sr*8,k=Math.floor(ph)%100,u=ph%1;d[i]=((+PI[k])*(1-u)+(+PI[k+1])*u)-4.5}add('Maths','Pi digits',shape(dc(d,sr),sr,.12))}
 {const d=mk(sr,.5);for(let i=0;i<d.length;i++){const t=i/sr;let y=0;for(let k=0;k<9;k++){const w=70*Math.pow(2.5,k);if(w<sr*.4)y+=Math.pow(.62,k)*Math.cos(TAU*w*t)}d[i]=y}add('Maths','Weierstrass',shape(d,sr,.17))}
 {const d=mk(sr,.45);let n=27,p=0;for(let i=0;i<d.length&&n>1;){const f=80*Math.pow(2,Math.log2(n)*.45);const len=Math.floor(sr*.0036);for(let j=0;j<len&&i<d.length;j++,i++){p+=f/sr;d[i]=Math.sin(TAU*p)}n=n%2?3*n+1:n/2}add('Maths','Collatz 27',shape(d,sr,.35))}
 // loops
 const by=n=>H.find(h=>h.n===n).d;const loop=(name,bpm,beats,ev,post)=>{const spb=60/bpm*sr,d=new Float32Array(Math.round(spb*beats));for(const [n,t,g,rt] of ev){const s=by(n),o=Math.round(t*spb),q=rt||1;for(let i=0;o+i<d.length&&i*q<s.length-1;i++){const p=i*q,k=p|0;d[o+i]+=g*(s[k]+(s[k+1]-s[k])*(p-k))}}for(let i=0;i<d.length;i++)d[i]=Math.tanh(d[i]*1.3);add('Loop',name,norm(post?post(d):d));H[H.length-1].beats=beats};
 const st=(n,pos,g=1,rt=1)=>pos.map(p=>Array.isArray(p)?[n,p[0]/4,p[1]*g,rt]:[n,p/4,g,rt]);
 loop('Break fast',168,8,[...st('Kick 1',[0,2,10,11,16,18,26],.95),...st('Snare 1',[4,12,20,28,[7,.35],[9,.4],[15,.45],[23,.35],[25,.45],[30,.6],[31,.3]],.8),...st('Hat 2',[0,2,4,6,8,10,12,14,16,18,20,22,24,26,28,30],.3),...st('Open hat 1',[14,30],.25)]);
 loop('Break heavy',92,4,[...st('Kick 4',[0,7,10],1),...st('Snare 5',[4,12],.8),...st('Hat 4',[0,2,4,6,8,10,12,14],.3),...st('Snare 3',[[9,.3],[15,.4]],.8)]);
 loop('Break broken',130,8,[...st('Kick 3',[0,3,10,16,19,21,26],.95),...st('Snare 4',[4,12,20,28,[13,.4],[27,.5]],.75),...st('Click 4',[1,6,7,9,14,17,22,25,30],.45),...st('Hat 5',[0,1,2,4,5,6,8,9,10,12,13,14,16,17,18,20,21,22,24,25,26,28,29,30],.25)]);
 loop('Metal machine',120,4,[...st('Plate short',[0,3,6,9,12],.6),...st('Plate low',[4],.6),...st('Wood 3',[1,2,5,7,8,10,11,13,14,15],.35),...st('Kick 5',[0,8],.8)]);
 loop('Glass rain',100,8,[0,1.5,2.25,3,4.5,5,6.75,7.25].flatMap((t,i)=>[['Glass '+(i%4+1),t,.5,[1,1.189,.749,1.498,.891,1.335,.667,1.122][i]]]));
 loop('Voices',110,8,[['Voice ah',0,.7],['Voice ee',1.5,.5],['Voice oh',2,.7],['Voice eh',3.25,.5],['Voice ah',4,.6,1.189],['Voice eh',5,.5,.75],['Voice oh',5.75,.7,1.12],['Voice ee',6.5,.5,1.5],['Voice ee',7.25,.4,2]]);
 {const d=lorenz(sr,5,60,0);add('Loop','Lorenz drone',norm(filt(d,sr,'lp',2600,.8)))}
 {const d=mk(sr,5);[55,82.4,110,164.8,220,277.2,329.6,440].forEach((f,k)=>{for(const dt of[-.12,.12]){let p=k*.21;for(let i=0;i<d.length;i++){p+=(f+dt*(k+1))/sr;d[i]+=(((p%1)*2-1)+Math.sin(TAU*p))*.5/(1+k*.35)}}});add('Loop','Slow chord',norm(filt(d,sr,'lp',1500,.7)))}
 // measured position on the sound map: brightness (spectral centroid) × length (time to fall 30 dB)
 for(const h of H)measure(h,sr);return H}
function measure(h,sr){const d=h.d,N=Math.min(d.length,sr*2|0);let e=0,de=0;for(let i=1;i<N;i++){e+=d[i]*d[i];const q=d[i]-d[i-1];de+=q*q}h.f=Math.sqrt(de/(e+1e-12))*sr/TAU; // energy-weighted RMS frequency
 const w=sr*.005|0;let pk=0;const en=[];for(let i=0;i+w<=d.length;i+=w){let s=0;for(let j=0;j<w;j++)s+=d[i+j]*d[i+j];en.push(s);pk=Math.max(pk,s)}let last=0;en.forEach((s,i)=>{if(s>pk*.001)last=i});h.t=(last+1)*w/sr;return h}
return{build,measure}
})();
if(typeof module!=='undefined')module.exports=SLIB;
