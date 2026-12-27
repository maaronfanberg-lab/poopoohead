// SCATTER 2 engine — pure, deterministic: output depends only on (state, sounds, calls)
const TPB=840,NB=128,TAU=6.283185307179586;
const TS=4096,SIN=new Float32Array(TS+2);for(let i=0;i<=TS+1;i++)SIN[i]=Math.sin(TAU*i/TS);
const HAN=new Float32Array(1025);for(let i=0;i<=1024;i++)HAN[i]=.5-.5*Math.cos(TAU*i/1024);
function sinT(p){p-=Math.floor(p);const x=p*TS,i=x|0;return SIN[i]+(SIN[i+1]-SIN[i])*(x-i)}
function sat(x){return x<=-3?-1:x>=3?1:x*(27+x*x)/(27+9*x*x)}
function hsh(s){let h=2166136261;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;return h>>>0}
const cl=(x,a,b)=>x<a?a:x>b?b:x;
// one memory cell per dice: own random stream, remembers its last 32 throws
class Dice{constructor(name,seed){this.a=new Uint8Array(32);this.b=new Uint8Array(32);this.name=name;this.reseed(seed)}
 reseed(seed){this.s=(hsh(this.name)^Math.imul(seed|0,2654435761))>>>0||1;for(let i=0;i<6;i++)this.nx();this.n=0;this.x=0;this.y=0}
 nx(){let s=this.s;s^=s<<13;s^=s>>>17;s^=s<<5;this.s=s;return s>>>0}
 roll(dj,len){const u=this.nx(),v=this.nx();let x=(u>>>9)&255,y=(v>>>11)&255;const c=(u>>>19)&255;if(this.n>=len&&c<dj){const j=(this.n-len)&31;x=this.a[j];y=this.b[j]}
  const i=this.n&31;this.a[i]=x;this.b[i]=y;this.x=x;this.y=y;if(++this.n>1e9)this.n=64+(this.n&31);return x}}
class Mod{constructor(key,seed){this.key=key;this.defs=SCH.DEFS[key];const n=this.n=this.defs.length;this.ix={};this.defs.forEach((d,i)=>this.ix[d.k]=i);
  this.v=new Float32Array(n);this.r=new Float32Array(n);this.p=new Float32Array(n);this.cur=new Float32Array(n);this.eff=new Float32Array(n);this.lf=new Float32Array(n);this.ph=new Float64Array(n);
  this.dice=this.defs.map(d=>new Dice(key+'.'+d.k,seed));this.S=null;this.hits=0;this.hasL=false}
 load(S){this.S=S;for(let i=0;i<this.n;i++){const a=S.k[this.defs[i].k];this.v[i]=a[0];this.r[i]=a[1];this.p[i]=a[2];this.ev(i)}}
 knob(i){const a=this.S.k[this.defs[i].k];this.v[i]=a[0];this.r[i]=a[1];this.p[i]=a[2];this.ev(i)}
 ev(i){const v=this.v[i],d=this.dice[i];let c=v;if(!this.defs[i].c&&this.p[i]>0&&d.n>0&&d.x<Math.round(this.p[i]*256)){const lo=Math.max(0,v-this.r[i]),hi=Math.min(1,v+this.r[i]);c=lo+(hi-lo)*d.y/255}this.cur[i]=c;this.fx(i)}
 fx(i){const e=this.eff[i]=cl(this.cur[i]+this.lf[i],0,1);this.ph[i]=this.defs[i].m(e)}
 roll(dj,len){for(let i=0;i<this.n;i++){if(this.defs[i].c)continue;this.dice[i].roll(dj,len);if(this.p[i]>0)this.ev(i)}this.hits++}
 chance(k,dj,len){const i=this.ix[k];return this.dice[i].roll(dj,len)<Math.round(this.v[i]*256)}
 lfo(i,x){if(this.lf[i]!==x){this.lf[i]=x;this.fx(i)}}
 g(k){return this.ph[this.ix[k]]}
 e(k){return this.eff[this.ix[k]]}}
class Lfo{constructor(name,seed){this.d=new Dice('lfo.'+name,seed);this.p=0;this.out=0;this.h=0;this.done=false;this.st=-1;this.br=0}
 hit(L){if(L.re||!L.cy){this.p=0;this.done=false;if(L.sh==4){this.d.roll(0,8);this.h=this.d.y/127.5-1}}}
 step(L,beats,tick){const f=Math.pow(2,L.rt*4);if(!this.done){this.p+=beats*f;if(this.p>=1){if(L.cy){this.p-=Math.floor(this.p);this.d.roll(0,8);this.h=this.d.y/127.5-1}else{this.p=1;this.done=true}}}
  const p=this.p,k=cl(.5+L.sk*.49,.01,.99);let y;switch(L.sh){case 0:y=sinT(p<k?p/k*.5:.5+(p-k)/(1-k)*.5);break;case 1:y=p<k?p/k*2-1:1-(p-k)/(1-k)*2;break;case 2:y=Math.pow(p,Math.pow(4,-L.sk))*2-1;break;case 3:y=p<k?1:-1;break;case 4:y=this.h;break;default:this.d.roll(0,8);y=this.br=this.br*(.9-.4*(L.rt+1))+(this.d.y/127.5-1)*.6;y=cl(y,-1,1)}
  if(L.sah){const s=Math.floor(tick/(TPB/L.sah));if(s!==this.st){this.st=s;this.out=y}}else this.out=y;return this.out*L.am*.5}}
class Svf{constructor(){this.a=0;this.b=0;this.c=0;this.d=0;this.f=-1;this.q=-1;this.a1=1;this.a2=0;this.a3=0;this.k=1}
 set(f,q,sr){if(f===this.f&&q===this.q)return;this.f=f;this.q=q;const g=Math.tan(Math.PI*Math.min(f,sr*.45)/sr);this.k=1/(.7+q*q*14);this.a1=1/(1+g*(g+this.k));this.a2=g*this.a1;this.a3=g*this.a2}
 lp(x,n){let{a,b}=this;const{a1,a2,a3}=this;for(let i=0;i<n;i++){const v3=x[i]-b,v1=a1*a+a2*v3,v2=b+a2*a+a3*v3;a=2*v1-a;b=2*v2-b;x[i]=v2}this.a=a;this.b=b}
 hp(x,n){let{a,b}=this;const{a1,a2,a3,k}=this;for(let i=0;i<n;i++){const v0=x[i],v3=v0-b,v1=a1*a+a2*v3,v2=b+a2*a+a3*v3;a=2*v1-a;b=2*v2-b;x[i]=v0-k*v1-v2}this.a=a;this.b=b}
 z(){if(!(Math.abs(this.a)+Math.abs(this.b)<1e4)){this.a=0;this.b=0}else if(Math.abs(this.a)<1e-15)this.a=0}}
class Crush{constructor(){this.h=0;this.c=1}
 run(x,n,bits,rate){const q=Math.pow(2,bits-1),iq=1/q;let{h,c}=this;for(let i=0;i<n;i++){c+=rate;if(c>=1){c-=Math.floor(c);h=bits>=16?x[i]:Math.round(x[i]*q)*iq}x[i]=h}this.h=h;this.c=c}}
// band-limited saw / square tables, one per octave
const WT=(()=>{const N=1024,t=[[],[]];for(let o=0;o<9;o++){const H=Math.max(1,Math.floor(400/Math.pow(2,o))),a=new Float32Array(N+2),b=new Float32Array(N+2);for(let h=1;h<=H;h++)for(let i=0;i<=N+1;i++){const s=SIN[(h*i*4)%TS];const l=Math.sin(Math.PI*h/(H+1))/(Math.PI*h/(H+1));a[i]+=s/h*.6366*l;if(h&1)b[i]+=s/h*1.2732*l}t[0].push(a);t[1].push(b)}return t})();
const RW=(()=>{let s=77;const a=new Float32Array(33);for(let i=0;i<32;i++){s=Math.imul(s,1103515245)+12345|0;a[i]=((s>>>16)&1023)/511.5-1}a[32]=a[0];return a})();
class Voice{constructor(){this.on=false;this.t=0;this.kill=0;this.gp=new Float32Array(8);this.gr=new Float32Array(8);this.gt=new Int32Array(8).fill(-1);this.gn=new Float32Array(8);this.p1=0;this.p2=0;this.p3=0;this.age=0}}
class Inst{constructor(i,core){this.i=i;this.c=core;const key=i==15?'MIC':'I'+i;this.M=core.mods[key];this.fm=i==6||i==7;this.vs=Array.from({length:8},()=>new Voice());this.ks=i==0?[0,1,2].map(()=>new Voice()):null;this.hpf=new Svf();this.lpf=new Svf();this.cr=new Crush();this.rp=0;this.gL=0;this.gR=0;this.s=[0,0,0];this.idle=true;this.L=new Lfo(key,core.S.seed);this.ns=(i*7919+1)|0;this.sli=0;this.dir=1;this.tail=0;this.age=0;this.lvl=0}
 noise(){this.ns=Math.imul(this.ns,1664525)+1013904223|0;return this.ns/2147483648}
 cut(){for(const v of this.vs)if(v.on&&!v.kill)v.kill=96;if(this.ks)for(const v of this.ks)if(v.on&&!v.kill)v.kill=96}
 hit(str,semi,acc){const M=this.M,S=M.S,sr=this.c.sr,dj=this.c.dj,dl=this.c.dl;const amp=str>=2?1.25:str>=1?.85:.42;const mx=cl(S.voi|0,1,this.c.guard?2:8);
  let act=0,old=null;for(const v of this.vs)if(v.on&&!v.kill){act++;if(!old||v.age<old.age)old=v}if(act>=mx&&old)old.kill=96;
  let v=this.vs.find(q=>!q.on);if(!v){v=this.vs.reduce((a,b)=>a.age<b.age?a:b)}
  v.on=S.son!==0;v.t=0;v.kill=0;v.age=++this.age;v.amp=amp;if(this.idle)this.fresh=true;this.idle=false;
  if(this.fm){v.note=M.g('nt')+semi;v.len=Math.max(64,M.g('nl')*sr);v.p1=v.p2=v.p3=0;v.r=[M.g('r1'),M.g('r2'),M.g('r3')];v.m=[M.e('m1'),M.e('m2'),M.e('m3')];v.e=[M.g('e1'),M.g('e2'),M.g('e3')];return}
  const smp=this.c.lib[S.smp]||this.c.lib[0];v.b=smp;const N=smp.length;let rate=M.g('spd');
  if(this.i==14){const D=cl(S.div|0,1,128),a=Math.min(M.e('st'),.98),z=Math.max(a+.01,M.e('en')),W=(z-a)*N,k=cl(this.sli,0,D-1);const L=W/D;
   v.mode=M.e('gr')>0.004?2:1;v.a=a*N+k*L;v.z=v.a+L;const sgn=rate<0?-1:1;rate=Math.max(.02,Math.abs(rate))*sgn;if(S.bars>0){rate*=W/(S.bars*this.c.S.sq[0].n*60/this.c.S.bpm*sr)}
   rate*=Math.pow(2,semi/12);v.rate=rate;v.pos=rate<0?v.z-2:v.a;v.len=Math.max(64,L/Math.abs(rate));v.at=48;v.su=M.e('su');v.shp=1;v.bnd=0;v.bt=1;v.full=false;
   if(v.mode==2){const g=M.e('gr');v.gs=(.12*Math.pow(.05,g))*sr;v.gd=v.gs*.5;v.gj=.02*g;v.gtr=rate;v.pit=1;v.nx=0;v.gt.fill(-1)}return}
  rate*=Math.pow(2,(M.g('trn')+semi)/12);let rev=M.chance('rev',dj,dl);const st=Math.min(M.e('st'),.98);
  const full=M.g('len')>=900;v.at=Math.max(12,M.g('atk')*sr);v.shp=M.g('shp');v.bnd=M.g('bnd');v.bt=Math.max(8,M.g('bt')*sr);v.su=-1;v.mode=S.mode|0;v.full=full;
  if(v.mode==1){const D=M.g('sl');let k;const rs=M.chance('sr',dj,dl);if(rs)k=Math.floor(M.dice[M.ix.sr].y/256*D);else{k=((this.sli%D)+D)%D;if(S.dir==0)this.sli++;else if(S.dir==1)this.sli--;else{this.sli+=this.dir;if(this.sli>=D-1){this.sli=D-1;this.dir=-1}else if(this.sli<=0){this.sli=0;this.dir=1}}}
   const L=(1-st)*N/D;v.a=st*N+k*L;v.z=v.a+L}else{v.a=st*N;v.z=N}
  v.rate=rev?-rate:rate;v.pos=rev?v.z-2:v.a;v.len=full?(v.z-v.a)/rate:M.g('len')*sr;
  if(v.mode==2){v.gs=M.g('gs')*sr;v.gd=Math.max(32,M.g('gd')*sr);v.gj=M.e('gj')*.25;v.gtr=M.g('gt')*(rev?-1:1);v.pit=rate;v.nx=0;v.gt.fill(-1);v.pos=rev?v.z-2:v.a;if(full)v.len=(v.z-v.a)/Math.max(.05,Math.abs(v.gtr))}
  if(this.ks&&(S.ktr==1||(S.ktr==2&&str>=2))&&M.g('kv')>0){let k=this.ks.find(q=>!q.on)||this.ks[0];for(const q of this.ks)if(q.on&&q!==k)q.kill=96;k.on=true;k.t=0;k.kill=0;k.p1=0;k.amp=amp*M.g('kv');k.f=M.g('kp')*Math.pow(2,semi/12);k.len=M.g('kl')*sr;k.pu=M.g('kb')-1;k.ck=M.e('kc');k.gt2=M.e('kt');k.pe=1;k.pk=Math.exp(-1/(sr*.028));k.ce=1}}
 env(v,t){let e=t<v.at?t/v.at:1;if(v.su>=0){const u=t/v.len;if(u>=1)return 0;const d=Math.exp(-t/(this.c.sr*.045));e*=v.su+(1-v.su)*d;const r=(v.len-t)/96;return r<1?e*r:e}
  const u=(t-v.at)/Math.max(1,v.len-v.at);if(u>=1)return 0;if(!v.full&&u>0)e*=Math.pow(1-u,v.shp);else{const r=(v.len-t)/96;if(r<1)e*=Math.max(0,r)}return e}
 smp(v,o,n){const b=v.b,N=b.length-2,KS=1/96;let i=0;while(i<n&&v.on){const m=Math.min(16-(v.t&15),n-i);let e0=this.env(v,v.t)*v.amp;const e1=this.env(v,v.t+m)*v.amp,de=(e1-e0)/m;let q=1;if(v.bnd){const u=1-v.t/v.bt;if(u>0)q=Math.pow(2,v.bnd*u*u/12)}
   if(v.mode<2){let p=v.pos;const r=v.rate*q;for(let j=0;j<m;j++){if(p<v.a||p>=v.z||p>=N||p<1){if(p<1&&r>0){p+=r;e0+=de;continue}v.on=false;break}const k=p|0,f=p-k,y0=b[k-1],y1=b[k],y2=b[k+1],y3=b[k+2],c1=.5*(y2-y0),c2=y0-2.5*y1+2*y2-.5*y3,c3=.5*(y3-y0)+1.5*(y1-y2);let y=(((c3*f+c2)*f+c1)*f+y1)*e0;if(v.kill){y*=v.kill*KS;if(--v.kill<=0){v.on=false;break}}o[i+j]+=y;p+=r;e0+=de}v.pos=p}
   else{const W=v.z-v.a;for(let j=0;j<m;j++){if(--v.nx<=0){for(let g=0;g<8;g++)if(v.gt[g]<0){let p=v.pos+this.noise()*v.gj*Math.min(W,this.c.sr);p=v.a+(((p-v.a)%W)+W)%W;v.gp[g]=p;v.gt[g]=0;v.gn[g]=Math.max(64,v.gs);break}v.nx=v.gd}
     let y=0;for(let g=0;g<8;g++){const t=v.gt[g];if(t<0)continue;const L=v.gn[g];if(t>=L){v.gt[g]=-1;continue}let p=v.gp[g]+t*v.pit*q;if(p>=N)p-=N*Math.floor(p/N);if(p<0)p=0;const k=p|0;y+=(b[k]+(b[k+1]-b[k])*(p-k))*HAN[t/L*1024|0];v.gt[g]=t+1}
     v.pos+=v.gtr;if(v.pos>=v.z)v.pos-=W;else if(v.pos<v.a)v.pos+=W;y*=e0*.9;if(v.kill){y*=v.kill*KS;if(--v.kill<=0){v.on=false;break}}o[i+j]+=y;e0+=de}}
   v.t+=m;i+=m;if(v.t>=v.len)v.on=false}}
 op(w,p,inc){switch(w){case 0:return sinT(p);case 1:case 2:{p-=Math.floor(p);const o=cl(Math.ceil(Math.log2(Math.max(1e-6,inc)*800)),0,8),T=WT[w-1][o],x=p*1024,k=x|0;return T[k]+(T[k+1]-T[k])*(x-k)}case 3:p-=Math.floor(p);return RW[p*32|0];default:return this.noise()}}
 fmv(v,o,n){const S=this.M.S,sr=this.c.sr,A=S.alg|0,w=S.wv,base=440*Math.pow(2,(v.note-69)/12)/sr;const I=[0,1,2].map(k=>Math.min(.45,base*Math.pow(2,v.r[k]/12)));let i=0;const m2=v.m,X=[m2[0]*m2[0]*2.2,m2[1]*m2[1]*2.2,1];
  const E=(k,t)=>{const u=t/(v.len*v.e[k]);return u>=1?0:Math.min(1,t/24)*(1-u)*(1-u)*(1-u)};
  while(i<n&&v.on){const m=Math.min(16-(v.t&15),n-i);let a=E(0,v.t),b=E(1,v.t),c=E(2,v.t);const da=(E(0,v.t+m)-a)/m,db=(E(1,v.t+m)-b)/m,dc=(E(2,v.t+m)-c)/m;for(let j=0;j<m;j++){let y;const p1=v.p1,p2=v.p2,p3=v.p3;
    if(A==0){const x=this.op(w[0],p1,I[0])*a*X[0],z=this.op(w[1],p2+x,I[1])*b*X[1];y=this.op(w[2],p3+z,I[2])*c*m2[2]}
    else if(A==1){const x=this.op(w[0],p1,I[0])*a*X[0]+this.op(w[1],p2,I[1])*b*X[1];y=this.op(w[2],p3+x,I[2])*c*m2[2]}
    else if(A==2){const x=this.op(w[0],p1,I[0])*a*X[0];y=(this.op(w[1],p2+x,I[1])*b*m2[1]+this.op(w[2],p3+x,I[2])*c*m2[2])*.75}
    else if(A==3){const x=this.op(w[0],p1,I[0])*a*X[0];y=(this.op(w[1],p2+x,I[1])*b*m2[1]+this.op(w[2],p3,I[2])*c*m2[2])*.75}
    else y=(this.op(w[0],p1,I[0])*a*m2[0]+this.op(w[1],p2,I[1])*b*m2[1]+this.op(w[2],p3,I[2])*c*m2[2])*.6;
    y*=v.amp*.8;if(v.kill){y*=v.kill/96;if(--v.kill<=0){v.on=false;break}}o[i+j]+=y;v.p1=p1+I[0];v.p2=p2+I[1];v.p3=p3+I[2];a+=da;b+=db;c+=dc}
   if(v.p1>64)v.p1-=64;if(v.p2>64)v.p2-=64;if(v.p3>64)v.p3-=64;v.t+=m;i+=m;if(v.t>=v.len)v.on=false}}
 kick(v,o,n){const sr=this.c.sr,dr=1+v.gt2*v.gt2*18,iv=1/Math.pow(dr,.35);for(let i=0;i<n;i++){const u=v.t/v.len;if(u>=1){v.on=false;return}v.p1+=v.f*(1+v.pu*v.pe*v.pe)/sr;v.pe*=v.pk;v.ce*=.985;const e=(1-u)*(1-u)*Math.min(1,v.t/20);let y=sat(sinT(v.p1)*e*dr)*iv+v.ck*.7*this.noise()*v.ce;y*=v.amp;if(v.kill){y*=v.kill/96;if(--v.kill<=0){v.on=false;return}}o[i]+=y;v.t++}}
 render(n){const C=this.c,b=C.tmp,M=this.M,S=M.S,sr=C.sr;b.fill(0,0,n);let act=false;for(const v of this.vs)if(v.on){act=true;this.fm?this.fmv(v,b,n):this.smp(v,b,n)}if(this.ks)for(const v of this.ks)if(v.on){act=true;this.kick(v,b,n)}
  if(!act){if(++this.tail>60){this.idle=true;this.tail=0;this.hpf.a=this.hpf.b=this.lpf.a=this.lpf.b=0;this.cr.h=0;this.lvl=0;return}}else this.tail=0;this.strip(b,n)}
 strip(b,n){const C=this.c,M=this.M,S=M.S,sr=C.sr;
  const dr=M.e('drv');if(dr>0){const g=1+dr*dr*40,k=.5/sat(.5*g);for(let i=0;i<n;i++)b[i]=sat(b[i]*g)*k}
  const ra=M.e('rm');if(ra>0){const inc=M.g('rf')/sr;let p=this.rp;for(let i=0;i<n;i++){b[i]*=1-ra+ra*sinT(p);p+=inc}this.rp=p-Math.floor(p)}
  const res=M.e('res');if(M.e('hp')>0){this.hpf.set(M.g('hp'),res,sr);this.hpf.hp(b,n);this.hpf.z()}if(M.e('lp')<1){this.lpf.set(M.g('lp'),res,sr);this.lpf.lp(b,n);this.lpf.z()}
  if(M.e('bit')<1||M.e('smp')<1)this.cr.run(b,n,M.e('bit')<1?M.g('bit'):16,M.e('smp')<1?M.g('smp'):1);
  const fo=M.e('fold');if(fo>0){const d=(1+fo*7)*.25,mx=Math.min(1,fo*8);for(let i=0;i<n;i++)b[i]=b[i]*(1-mx)+sinT(b[i]*d)*.8*mx}
  const pn=M.g('pan'),lv=M.g('lev'),tL=lv*Math.cos((pn+1)*.7853981)*1.2,tR=lv*Math.sin((pn+1)*.7853981)*1.2;if(this.fresh){this.gL=tL;this.gR=tR;this.fresh=false}let gL=this.gL,gR=this.gR;const B=S.bus,D=C.bus,F=C.fxi,Z=C.snd;
  const l=C.tL,r=C.tR;let pk=0;for(let i=0;i<n;i++){gL+=(tL-gL)*.03;gR+=(tR-gR)*.03;l[i]=b[i]*gL;r[i]=b[i]*gR;const q=Math.abs(b[i]);if(q>pk)pk=q}this.gL=gL;this.gR=gR;this.lvl=Math.max(this.lvl*.9,pk*lv);
  for(let q=0;q<3;q++){if(B[q])add(D[q],l,r,1,n);if(B[3+q])add(F[q],l,r,1,n)}
  if(B[6])for(let q=0;q<3;q++){const t=M.e(q==0?'d1':q==1?'d2':'rv'),s0=this.s[q];if(t>0||s0>1e-4){this.s[q]=ramp(Z[q],l,r,s0,t,n)}}}}
// live microphone: gate, hit detector and feedback guard, then the same strip every instrument has
class Mic extends Inst{constructor(c){super(15,c);this.e=0;this.f=0;this.sl=0;this.gg=0;this.open=false;this.rf2=0;this.pend=false;this.wt=0;this.dcx=0;this.dcy=0;this.pk=0;this.was=false;this.hg=1;this.hl=1;this.howls=0;this.st=0;this.cn=0;this.wn=0;this.we=0;this.wp=0;this.wc=0;this.ref=0;this.de=0;this.dn=0;this.rest=0;this.arm=true}
 reset(){this.hl=1;this.st=0;this.wc=0;this.rest=0}
 run(o,n){const C=this.c,M=this.M,S=M.S,I=C.mi,sr=C.sr,on=S.on&&I;if(on&&!this.was)this.reset();this.was=!!on;if(!on){this.wt=0;this.pk=0;if(this.gg<1e-4&&this.tail>60){this.gg=0;return}}
  const b=C.tmp,x0=I?I[0]:null,x1=I?I[1]:null,gn=Math.pow(10,M.g('gin')/20),gv=M.e('gat'),th=gv<=0?0:Math.pow(10,(-75+50*gv)/20),sn=M.v[M.ix.sns],mn=Math.pow(10,-(14+44*sn)/20);const ka=1-Math.exp(-1/(sr*.001)),kr=1-Math.exp(-1/(sr*.03)),sa=1-Math.exp(-1/(sr*.04)),s2=1-Math.exp(-1/(sr*.12)),er=1-Math.exp(-1/(sr*.09));let pk=0;
  for(let i=0;i<n;i++){let x=on?(x0[o+i]+x1[o+i])*.5:0;if(x!==x)x=0;const y=x-this.dcx+.996*this.dcy;this.dcx=x;this.dcy=y;const a=Math.abs(y);this.e+=(a-this.e)*(a>this.e?ka:er);if(this.open){if(this.e<th*.5)this.open=false}else if(this.e>=th)this.open=true;this.gg+=((this.open&&on?1:0)-this.gg)*(this.open?.02:.0006);
   const z=y*gn,q=Math.abs(z);if(q>pk)pk=q;this.f+=(q-this.f)*(q>this.f?ka:kr);this.sl+=(q-this.sl)*(q>this.sl?sa:s2);if(this.rf2>0)this.rf2--;else if(!this.arm){if(this.f<this.sl*1.15||this.f<mn*.5)this.arm=true}else if(sn>0&&on&&this.f>mn&&this.f>this.sl*1.8){this.rf2=sr*.09|0;this.arm=false;this.pend=true}
   this.guard1(z,y,sr);const t=this.st==1?0:this.hl;this.hg+=(t-this.hg)*.004;b[i]=sat(z*this.gg*this.hg*.9)*1.1}
  this.pk=Math.max(this.pk*.9,pk);if(on)this.tail=0;else this.tail++;if(this.pend||n)C.lfoI(this,n);this.strip(b,n)}
 // feedback is a steady pure tone that dies when the mic is closed; a whistle or a note does not. So: suspect, close for 0.16 s, compare.
 guard1(z,y,sr){if(this.st==1){this.cn--;if(this.cn<sr*.04){this.de+=y*y;this.dn++}if(this.cn<=0){const r=Math.sqrt(this.de/Math.max(1,this.dn));this.st=0;this.wc=0;if(r<this.ref*.3){this.hl*=.32;this.howls++;this.rest=sr*.4|0}else this.rest=sr*3|0}return}
  if(this.rest>0){this.rest--;return}this.we+=y*y;const a=Math.abs(y);if(a>this.wp)this.wp=a;if(++this.wn>=2048){const r=Math.sqrt(this.we/2048),l=Math.abs(this.hl*r*Math.pow(10,this.M.g('gin')/20));if(l>.09&&this.wp<r*1.75){if(++this.wc>=6){this.st=1;this.cn=sr*.16|0;this.ref=r;this.de=0;this.dn=0}}else this.wc=0;this.we=0;this.wp=0;this.wn=0}}
 // called between audio pieces, so triggers land cleanly
 hitNow(){const C=this.c,M=this.M,S=M.S;this.pend=false;M.roll(C.dj,C.dl);this.L.hit(S.lfo);this.hits=(this.hits||0)+1;C.nIn.fill(0);if(M.chance('cv',C.dj,C.dl)){let a=false;for(let k=0;k<3;k++)if(S.bus[3+k]){C.nIn[k]=1;a=true}if(a)C.flow()}}}
function add(d,l,r,g,n){const a=d[0],b=d[1];for(let i=0;i<n;i++){a[i]+=l[i]*g;b[i]+=r[i]*g}}
function ramp(d,l,r,g0,g1,n){const a=d[0],b=d[1];let g=g0;for(let i=0;i<n;i++){g+=(g1-g)*.03;a[i]+=l[i]*g;b[i]+=r[i]*g}return g}
// ---------- effects: every one is (l,r in place). `w` fades between dry and effect in ~2 ms ----------
class Fx{constructor(k,c){this.k=k;this.c=c;this.M=c.mods[k];this.on=false;this.w=0;this.hits=0;this.l=new Float32Array(NB);this.r=new Float32Array(NB);this.init&&this.init()}
 want(){const s=this.M.S.sw;return s==2||(s==1&&this.on)}
 // trigger logic follows the manual: below the threshold nothing happens and nothing is passed on
 trig(s){const M=this.M,c=this.c;if(!SCH.NOTHR[this.k]&&s+1e-6<M.g('thr'))return 0;if(M.S.sw==0)return s;const ok=SCH.NOPRB[this.k]?true:M.chance('prb',c.dj,c.dl);this.hits++;if(ok){M.roll(c.dj,c.dl);this.on=true;this.go&&this.go()}else this.on=false;return s}
 run(L,R,n){const w1=this.want()?1:0;if(w1==0&&this.w<.001){this.w=0;this.pass&&this.pass(L,R,n);return}const l=this.l,r=this.r;for(let i=0;i<n;i++){l[i]=L[i];r[i]=R[i]}this.dsp(l,r,n);let w=this.w;for(let i=0;i<n;i++){w+=(w1-w)*.02;L[i]+=(l[i]-L[i])*w;R[i]+=(r[i]-R[i])*w}this.w=w}}
class FFlt extends Fx{init(){this.h=[new Svf(),new Svf()];this.p=[new Svf(),new Svf()]}dsp(l,r,n){const M=this.M,q=M.e('res'),sr=this.c.sr;if(M.e('hp')>0){for(let k=0;k<2;k++){this.h[k].set(M.g('hp'),q,sr);this.h[k].hp(k?r:l,n);this.h[k].z()}}if(M.e('lp')<1){for(let k=0;k<2;k++){this.p[k].set(M.g('lp'),q,sr);this.p[k].lp(k?r:l,n);this.p[k].z()}}}}
class FFlg extends Fx{init(){this.b=[new Float32Array(1024),new Float32Array(1024)];this.i=0;this.d=100;this.d2=100}
 dsp(l,r,n){const M=this.M,t=M.g('del')*this.c.sr,f=M.g('fdb')*.94;const A=this.b[0],B=this.b[1];let d=this.d,j=this.i;for(let i=0;i<n;i++){d+=(t-d)*.002;const e=Math.min(1000,Math.max(1,d)),p=j-e+1024,k=p|0,q=p-k,a=A[k&1023]+(A[(k+1)&1023]-A[k&1023])*q,b=B[k&1023]+(B[(k+1)&1023]-B[k&1023])*q;A[j]=sat(l[i]+a*f);B[j]=sat(r[i]+b*f);l[i]=(l[i]+a)*.7;r[i]=(r[i]+b)*.7;j=(j+1)&1023}this.d=d;this.i=j}}
class FPha extends Fx{init(){this.z=new Float32Array(14);this.f=1000}
 dsp(l,r,n){const M=this.M,a=M.e('amt'),t=M.g('frq'),z=this.z,sr=this.c.sr;let f=this.f;f+=(t-f)*.5;this.f=f;const g=Math.tan(Math.PI*Math.min(f,sr*.4)/sr),k=(g-1)/(g+1);for(let s=0;s<2;s++){const x=s?r:l,o=s*7;let fb=z[o+6];for(let i=0;i<n;i++){let y=x[i]+fb*.6;for(let q=0;q<6;q++){const v=k*y+z[o+q];z[o+q]=y-k*v;y=v}fb=sat(y);x[i]=x[i]*(1-a*.5)+y*a*.5}z[o+6]=fb}}}
class FRm extends Fx{init(){this.p=0}dsp(l,r,n){const a=this.M.e('amt'),d=this.M.g('frq')/this.c.sr;let p=this.p;for(let i=0;i<n;i++){const s=1-a+a*sinT(p)*1.2;l[i]*=s;r[i]*=s;p+=d}this.p=p-Math.floor(p)}}
class FCrs extends Fx{init(){this.x=[new Crush(),new Crush()]}dsp(l,r,n){const M=this.M,b=M.e('bit')<1?M.g('bit'):16,s=M.g('smp');this.x[0].run(l,n,b,s);this.x[1].run(r,n,b,s)}}
const HN=1<<17,HM=HN-1;
class Hist extends Fx{init(){this.b=[new Float32Array(HN),new Float32Array(HN)];this.j=0;this.init2()}
 pass(L,R,n){const A=this.b[0],B=this.b[1];let j=this.j;for(let i=0;i<n;i++){A[j]=L[i];B[j]=R[i];j=(j+1)&HM}this.j=j}}
function rd(b,p){const k=Math.floor(p),f=p-k;const a=b[k&HM];return a+(b[(k+1)&HM]-a)*f}
class FGrn extends Hist{init2(){this.g=Array.from({length:10},()=>({t:-1,p:0,L:1,r:1,h:true,a:1}));this.nx=0;this.h=0;this.lock=this.k==='GR2';this.lag=0;this.ns=99;this.D=new Dice(this.k+'.g',this.c.S.seed)}
 go(){this.lag=0;this.nx=0}
 dsp(l,r,n){const M=this.M,sr=this.c.sr,sz=M.g('siz')*sr,ds=M.g('dst')*sr,sp=M.g('spd'),jt=M.e('jit')*.3*sr,A=this.b[0],B=this.b[1],D=this.D,am=1/Math.sqrt(Math.max(1,sz/ds));let j=this.j;for(let i=0;i<n;i++){A[j]=l[i];B[j]=r[i];
   if(--this.nx<=0){let g=null;for(const q of this.g)if(q.t<0){g=q;break}D.roll(0,8);const x=D.x/255,y=D.y/255;D.roll(0,8);if(g){let rt=this.lock?1:Math.pow(2,M.g('pch')/12),L=sz;if(this.lock){L=sz*(.5+y);if(D.x<M.e('lok')*256)rt=Math.pow(2,Math.round((.5-y)*24)/12)}g.t=0;g.L=Math.max(96,L);g.r=rt;g.h=D.y<M.e('smt')*256;g.p=j-Math.max(this.lag+x*jt,Math.max(0,g.L*(rt-1))+2);g.a=am*(g.h?1.25:.9)}this.nx=ds*(.75+.5*y)}
   this.lag+=1-sp;if(this.lag>HN*.8||this.lag<0)this.lag=this.lag<0?0:HN*.05;let a=0,b=0;for(const g of this.g){if(g.t<0)continue;if(g.t>=g.L){g.t=-1;continue}const e=g.h?HAN[g.t/g.L*1024|0]:Math.min(1,g.t/40,(g.L-g.t)/40);const p=g.p+g.t*g.r;a+=rd(A,p)*e*g.a;b+=rd(B,p)*e*g.a;g.t++}l[i]=a;r[i]=b;j=(j+1)&HM}this.j=j}}
class FSpn extends Hist{init2(){this.p=[0,0];this.r=[1,1];this.t=0;this.cu=[0,0,0,0];this.D=new Dice(this.k+'.s',this.c.S.seed);this.par=[1,1]}
 go(){const D=this.D,c=this.c,M=this.M;D.roll(c.dj,c.dl);let p=this.j;if(D.x<M.e('cue')*256&&this.hits>2){p=this.cu[D.y&3];if(((this.j-p)&HM)>HN*.7)p=this.j}this.cu[this.hits&3]=this.j;this.p[0]=this.p[1]=p;this.r[0]=this.r[1]=1;this.t=0;D.roll(c.dj,c.dl);this.par[0]=this.par[1]=1;if(D.x<M.e('par')*256)this.par[D.y&1]=.35}
 dsp(l,r,n){const M=this.M,sr=this.c.sr,bk=M.e('brk'),ac=M.g('acc'),A=this.b[0],B=this.b[1];let j=this.j;for(let i=0;i<n;i++){A[j]=l[i];B[j]=r[i];const t=this.t/sr;for(let s=0;s<2;s++){const q=t*this.par[s];const rt=cl(1-bk*(1-Math.exp(-q*7))*1.02+ac*q*6,-3,3);let p=this.p[s];const lag=(j-p)&HM;if(rt>1&&lag<=rt)p=j;const g=Math.min(1,Math.abs(rt)*6);const y=rd(s?B:A,p)*g;if(s)r[i]=y;else l[i]=y;this.p[s]=(p+rt+HN)%HN}this.t++;j=(j+1)&HM}this.j=j}}
class Loop{constructor(){this.on=false;this.s=0;this.L=1;this.i=0;this.r=1;this.g=1;this.hd=1}
 start(j,L,hd){this.on=true;this.s=j;this.L=Math.max(48,Math.min(HN*.45,L));this.i=0;this.r=1;this.g=1;this.hd=hd}}
class FRpt extends Hist{init2(){this.q=new Loop();this.rep=0}
 trig(s){if(this.q.on&&this.want()&&s+1e-6>=this.M.g('thr')&&this.M.S.sw==1){return s}return super.trig(s)}
 go(){const M=this.M,D=M.dice[M.ix.tri];let L=M.g('siz')*this.c.spb*(D.y/256<M.e('tri')?2/3:1);this.q.start(this.j,L,Math.max(.04,M.e('hld')));this.rep=0;this.num=M.g('num');this.am=M.g('amp');this.pc=M.g('pch')}
 dsp(l,r,n){const A=this.b[0],B=this.b[1],q=this.q;let j=this.j;if(!q.on&&this.M.S.sw==2)this.go();for(let i=0;i<n;i++){A[j]=l[i];B[j]=r[i];if(q.on){const u=q.i/q.L;let e=Math.min(1,(q.i+1)/32,(q.L-q.i)/32);if(u>q.hd)e*=Math.max(0,1-(q.i-q.hd*q.L)/64);if(this.rep>0){const p=q.s+((q.i*q.r)%q.L);l[i]=rd(A,p)*e*q.g;r[i]=rd(B,p)*e*q.g}else{e=u>q.hd?e:1;l[i]*=e;r[i]*=e}
    if(++q.i>=q.L){q.i=0;this.rep++;const am=this.am;q.g=am<0?Math.pow(1+am*.7,this.rep):am>0?Math.min(1,(this.rep/(this.num+1)))*am+(1-am):1;q.r=cl(Math.pow(2,this.pc*this.rep/12),.06,8);if(this.rep>this.num){q.on=false;if(this.M.S.sw==1)this.on=false;else this.go()}}}j=(j+1)&HM}this.j=j}}
class FGlt extends Hist{init2(){this.q=new Loop();this.D=new Dice('GLT.t',this.c.S.seed)}
 trig(s){const M=this.M,c=this.c;if(s+1e-6<M.g('thr'))return 0;if(M.S.sw==0)return s;this.hits++;if(M.chance('on',c.dj,c.dl)){M.roll(c.dj,c.dl);this.on=true;return s}if(M.chance('off',c.dj,c.dl)){this.on=false;this.q.on=false;return s}return this.on?0:s}
 cell(h){if(h>0&&this.want()){const M=this.M,c=this.c;this.D.roll(c.dj,c.dl);this.q.start(this.j,h/16*c.spb*(this.D.x<M.e('tri')*256?2/3:1),Math.max(.04,M.e('hld')));this.rep=0}}
 dsp(l,r,n){const A=this.b[0],B=this.b[1],q=this.q;let j=this.j;for(let i=0;i<n;i++){A[j]=l[i];B[j]=r[i];if(q.on){const u=q.i/q.L;let e=Math.min(1,(q.i+1)/32,(q.L-q.i)/32);if(u>q.hd)e*=Math.max(0,1-(q.i-q.hd*q.L)/64);if(this.rep>0){l[i]=A[(q.s+q.i)&HM]*e;r[i]=B[(q.s+q.i)&HM]*e}else{e=u>q.hd?e:1;l[i]*=e;r[i]*=e}if(++q.i>=q.L){q.i=0;this.rep++}}j=(j+1)&HM}this.j=j}}
class FLev extends Fx{init(){this.g=1}want(){return this.M.S.sw>0}dsp(l,r,n){const t=this.M.g('lev');let g=this.g;for(let i=0;i<n;i++){g+=(t-g)*.03;l[i]*=g;r[i]*=g}this.g=g}}
class FSnd extends Fx{init(){this.s=[0,0,0]}want(){return this.M.S.sw>0}run(L,R,n){const w=this.want(),Z=this.c.snd,K=['d1','d2','rv'];for(let q=0;q<3;q++){const t=w?this.M.e(K[q]):0;if(t>0||this.s[q]>1e-4)this.s[q]=ramp(Z[q],L,R,this.s[q],t,n)}}}
const FXC={FLT:FFlt,FLG:FFlg,PHA:FPha,RM:FRm,CRS:FCrs,GR1:FGrn,GR2:FGrn,SPN:FSpn,GLT:FGlt,RPT:FRpt,LV1:FLev,LV2:FLev,SN1:FSnd,SN2:FSnd};
class Delay{constructor(k,c){this.k=k;this.c=c;this.M=c.mods[k];const N=this.N=Math.ceil(c.sr*3.2);this.b=[new Float32Array(N),new Float32Array(N)];this.j=0;this.d=[0,0];this.o=[0,0];this.x=[1,1];this.f=[new Svf(),new Svf(),new Svf(),new Svf()];this.p=0;this.fl=[0,0];this.q=0;this.hits=0}
 run(l,r,n,oL,oR){const M=this.M,c=this.c,s16=c.spb/4,N=this.N;let act=false;for(let i=0;i<n;i+=8)if(l[i]!==0||r[i]!==0){act=true;break}if(act)this.q=0;else if(++this.q>1400){return false}
  const T=this.k==='DL1'?[M.g('tim'),M.g('tim')]:[M.g('tl'),M.g('tr')];let wob=0;if(this.k==='DL1'){this.p+=M.g('lr')*n/c.sr;this.p-=Math.floor(this.p);wob=sinT(this.p)*M.e('la')*M.e('la')*.02*c.sr}
  for(let s=0;s<2;s++){const t=cl(T[s]*s16+wob,24,N-4);if(this.d[s]===0)this.d[s]=t;if(this.x[s]>=1&&Math.abs(t-this.d[s])>this.d[s]*.03+wob){this.o[s]=this.d[s];this.d[s]=t;this.x[s]=0}else if(this.x[s]>=1)this.tg=t;this.tt=this.tt||[0,0];this.tt[s]=t}
  const fb=M.g('fdb')*.98,sp=M.e('spt'),A=this.b,rs=M.e('res'),hp=M.e('hp')>0,lp=M.e('lp')<1;let j=this.j;const a=oL,b=oR,rdx=(B,d)=>{let p=j-d;if(p<0)p+=N;const k=p|0,f=p-k,k2=k+1>=N?0:k+1;return B[k]+(B[k2]-B[k])*f};
  let f0=this.fl[0],f1=this.fl[1];const ka=1/(c.sr*.02);
  for(let i=0;i<n;i++){let y0,y1;for(let s=0;s<2;s++){if(this.x[s]>=1)this.d[s]+=(this.tt[s]-this.d[s])*.0008;let y=rdx(A[s],this.d[s]);if(this.x[s]<1){y=y*this.x[s]+rdx(A[s],this.o[s])*(1-this.x[s]);this.x[s]+=ka}if(s)y1=y;else y0=y}a[i]=y0;b[i]=y1;
   // filters sit in the loop
   if(hp){const F=this.f[0],G=this.f[1];if(i==0){F.set(M.g('hp'),rs,c.sr);G.set(M.g('hp'),rs,c.sr)}y0=s1h(F,y0);y1=s1h(G,y1)}if(lp){const F=this.f[2],G=this.f[3];if(i==0){F.set(M.g('lp'),rs,c.sr);G.set(M.g('lp'),rs,c.sr)}y0=s1l(F,y0);y1=s1l(G,y1)}
   a[i]=y0;b[i]=y1;const u=y0*(1-sp)+y1*sp,v=y1*(1-sp)+y0*sp;const inL=sp>0&&this.k==='DL1'?l[i]*(1-sp*.5)+r[i]*sp*.5:l[i],inR=this.k==='DL1'?r[i]*(1-sp):r[i];A[0][j]=satw(inL+u*fb);A[1][j]=satw(inR+v*fb);if(++j>=N)j=0}
  this.j=j;for(const F of this.f)F.z();return true}}
function satw(x){return x>-.8&&x<.8?x:(x>0?.8+.7*sat((x-.8)/.7):-.8+.7*sat((x+.8)/.7))}
function s1l(F,x){const v3=x-F.b,v1=F.a1*F.a+F.a2*v3,v2=F.b+F.a2*F.a+F.a3*v3;F.a=2*v1-F.a;F.b=2*v2-F.b;return v2}
function s1h(F,x){const v3=x-F.b,v1=F.a1*F.a+F.a2*v3,v2=F.b+F.a2*F.a+F.a3*v3;F.a=2*v1-F.a;F.b=2*v2-F.b;return x-F.k*v1-v2}
class Verb{constructor(c){this.c=c;this.M=c.mods.RVB;const L=[1117,1361,1613,1871,2143,2383,2659,2927].map(x=>x*c.sr/48000);this.L=L;this.N=16384;this.b=L.map(()=>new Float32Array(this.N));this.j=0;this.z=new Float32Array(8);this.d=new Float32Array(L);this.f=[new Svf(),new Svf(),new Svf(),new Svf()];this.q=9999;this.ap=[142,379].map(x=>({b:[new Float32Array(1024),new Float32Array(1024)],n:x}));this.y=new Float32Array(8);this.p=0;this.hits=0}
 run(l,r,n,oL,oR){const M=this.M,c=this.c;let act=false;for(let i=0;i<n;i+=8)if(l[i]!==0||r[i]!==0){act=true;break}if(act)this.q=0;else if(++this.q>2200)return false;
  const sz=.35+M.e('siz')*2.2,rt=.4*Math.pow(18,M.e('siz')),dm=.05+.9*(1-M.e('dmp')),N=this.N,m=N-1,y=this.y,z=this.z;let j=this.j;
  for(let k=0;k<2;k++){const x=k?r:l;if(M.e('hp')>0){this.f[k].set(M.g('hp'),0,c.sr);this.f[k].hp(x,n);this.f[k].z()}if(M.e('lp')<1){this.f[2+k].set(M.g('lp'),0,c.sr);this.f[2+k].lp(x,n);this.f[2+k].z()}}
  this.p+=n/c.sr*.6;const g=this.g||(this.g=new Float32Array(8));for(let k=0;k<8;k++)g[k]=Math.pow(10,-3*this.L[k]*sz/c.sr/rt);
  for(let i=0;i<n;i++){let a=l[i],b=r[i];for(const A of this.ap){const q=j&1023,h=(j-A.n)&1023;const u=A.b[0][h],v=A.b[1][h];const e=a-.6*u,f=b-.6*v;A.b[0][q]=e;A.b[1][q]=f;a=u+.6*e;b=v+.6*f}
   for(let k=0;k<8;k++){const t=Math.min(N-4,this.L[k]*sz)+(k==2||k==5?sinT(this.p+k*.3)*7:0);this.d[k]+=(t-this.d[k])*.0004;const p=j-this.d[k],w=Math.floor(p),f=p-w;const B=this.b[k];const s=B[w&m]+(B[(w+1)&m]-B[w&m])*f;z[k]+=(s-z[k])*dm;y[k]=z[k]*g[k]}
   oL[i]=(y[0]+y[2]-y[4]+y[6])*1.6;oR[i]=(y[1]-y[3]+y[5]+y[7])*1.6;
   // 8×8 Hadamard: energy-preserving mix
   for(let h=1;h<8;h<<=1)for(let k=0;k<8;k+=h*2)for(let q=k;q<k+h;q++){const s=y[q],t=y[q+h];y[q]=s+t;y[q+h]=s-t}
   for(let k=0;k<8;k++)this.b[k][j]=y[k]*.35355339+((k&1)?b:a)*.5;j=(j+1)&m}
  this.j=j;return true}}
class Tex{constructor(k,c){this.k=k;this.c=c;this.M=c.mods[k];this.g=Array.from({length:8},()=>({t:-1,p:0,L:1,r:1,pl:.7,pr:.7}));this.nx=0;this.pos=0;this.D=new Dice(k,c.S.seed);this.h=[new Svf(),new Svf()];this.f=[new Svf(),new Svf()];this.a=0;this.L=new Lfo(k,c.S.seed)}
 run(n){const M=this.M,S=M.S,c=this.c,on=S.on?1:0;if(!on&&this.a<.001)return;const b=c.lib[S.smp]||c.lib[0],N=b.length-2,l=c.tL,r=c.tR,sz=M.g('siz')*c.sr,ds=M.g('dst')*c.sr,sp=M.g('spd'),rt=Math.pow(2,M.g('pch')/12),st=M.e('st')*N*.95,W=N-st,lv=M.g('lev'),pn=M.g('pan'),D=this.D,am=.9/Math.sqrt(Math.max(1,sz/ds)),pL=Math.cos((pn+1)*.7853981)*1.2,pR=Math.sin((pn+1)*.7853981)*1.2;
  for(let i=0;i<n;i++){if(--this.nx<=0){D.roll(0,8);const x=D.x/127.5-1,y=D.y/255;for(const g of this.g)if(g.t<0){let p=this.pos+x*M.e('jit')*Math.min(W*.5,c.sr);p=((p%W)+W)%W;g.p=st+p;g.t=0;g.L=Math.max(128,sz*(.8+.4*y));g.r=rt;g.pl=.7+.5*(y-.5);g.pr=1.4-g.pl;break}this.nx=ds*(.7+.6*y)}
   let a=0,q=0;for(const g of this.g){if(g.t<0)continue;if(g.t>=g.L){g.t=-1;continue}let p=g.p+g.t*g.r;p=p%N;const k=p|0,y=(b[k]+(b[k+1]-b[k])*(p-k))*HAN[g.t/g.L*1024|0]*am;a+=y*g.pl;q+=y*g.pr;g.t++}this.pos+=sp;if(this.pos>=W)this.pos-=W;else if(this.pos<0)this.pos+=W;this.a+=(on*lv-this.a)*.002;l[i]=a*this.a*pL;r[i]=q*this.a*pR}
  const rs=M.e('res');for(let k=0;k<2;k++){const x=k?r:l;if(M.e('hp')>0){this.h[k].set(M.g('hp'),rs,c.sr);this.h[k].hp(x,n);this.h[k].z()}if(M.e('lp')<1){this.f[k].set(M.g('lp'),rs,c.sr);this.f[k].lp(x,n);this.f[k].z()}}
  add(S.bus<3?c.bus[S.bus]:c.fxi[S.bus-3],l,r,1,n);const rv=M.e('rv');if(rv>0)add(c.snd[2],l,r,rv,n)}}
class Beep{constructor(c){this.c=c;this.M=c.mods.HGR;this.on=false;this.t=0;this.p=0;this.q=0}
 start(){const M=this.M,c=this.c;M.roll(c.dj,c.dl);this.f=M.g('pit')/c.sr;this.r=this.f*Math.pow(2,M.g('rto')/12);this.d=M.e('mod')*M.e('mod')*3;this.L=M.g('blen')*c.sr;this.t=0;this.on=true}
 run(n){if(!this.on)return;const M=this.M,c=this.c,l=c.tL;l.fill(0,0,n);for(let i=0;i<n;i++){const u=this.t/this.L;if(u>=1){if(M.S.on&&M.chance('rpt',c.dj,c.dl))this.start();else{this.on=false;break}}const e=Math.min(1,this.t/40)*Math.pow(1-this.t/this.L,2);l[i]=sinT(this.p+sinT(this.q)*this.d*e)*e*.5;this.p+=this.f;this.q+=this.r;if(this.p>64)this.p-=64;if(this.q>64)this.q-=64;this.t++}
  const g=M.g('lev');for(let i=0;i<n;i++)l[i]*=g;add(M.S.bus<3?c.bus[M.S.bus]:c.fxi[M.S.bus-3],l,l,1,n);if(M.e('d1')>0)add(c.snd[0],l,l,M.e('d1'),n);if(M.e('rv')>0)add(c.snd[2],l,l,M.e('rv'),n)}}
class Master{constructor(c){this.c=c;this.M=c.mods.MST;const f=()=>new Svf();this.lo=[f(),f()];this.mi=[f(),f()];this.env=[0,0,0];this.gn=[1,1,1];this.rin=1e-4;this.rout=1e-4;this.bs=f();this.bh=f();this.bh2=f();this.sd=f();this.tz=[0,0];this.fe=0;this.se=0;const L=this.L=Math.round(c.sr*.002);this.dl=[new Float32Array(L),new Float32Array(L)];this.dj=0;this.q=new Float32Array(L);this.qi=0;this.sum=L;this.q.fill(1);this.rel=1;this.dqv=new Float32Array(L+2);this.dqn=new Float64Array(L+2);this.dh=0;this.dt=0;this.n=0;this.gr=1;this.tl=new Float32Array(NB);this.tb=new Float32Array(NB);this.lr=[new Float32Array(NB),new Float32Array(NB)];this.mr=[new Float32Array(NB),new Float32Array(NB)];this.bw=0;this.vo=c.S.vol;this.punch=0}
 run(L,R,n){const M=this.M,sr=this.c.sr,pre=Math.pow(10,M.g('pre')/20);let pk=0;
  const dr=M.e('drv');if(pre!==1)for(let i=0;i<n;i++){L[i]*=pre;R[i]*=pre}
  if(dr>0){const g=1+dr*dr*14;let a=this.rin,b=this.rout;for(let i=0;i<n;i++){const x=L[i],y=R[i],u=sat(x*g),v=sat(y*g);a+=(x*x+y*y-a)*.0004;b+=(u*u+v*v-b)*.0004;const k=Math.sqrt((a+1e-9)/(b+1e-9)),m=Math.min(1,dr*3);L[i]=x*(1-m)+u*k*m;R[i]=y*(1-m)+v*k*m}this.rin=a;this.rout=b}
  const cm=M.e('cmp');if(cm>0){const la=this.lr[0],lb=this.lr[1],ma=this.mr[0],mb=this.mr[1];for(let i=0;i<n;i++){la[i]=L[i];lb[i]=R[i]}this.lo[0].set(110,0,sr);this.lo[1].set(110,0,sr);this.lo[0].lp(la,n);this.lo[1].lp(lb,n);for(let i=0;i<n;i++){ma[i]=L[i]-la[i];mb[i]=R[i]-lb[i]}const ha=this.tl,hb=this.tb;for(let i=0;i<n;i++){ha[i]=ma[i];hb[i]=mb[i]}this.mi[0].set(2200,0,sr);this.mi[1].set(2200,0,sr);this.mi[0].lp(ma,n);this.mi[1].lp(mb,n);
   const E=this.env,ra=1-Math.exp(-1/(sr*.012)),rr=1-Math.exp(-1/(sr*.16)),th=.22,sl=cm*.65,mk=1+cm*.5;for(let i=0;i<n;i++){const h0=ha[i]-ma[i],h1=hb[i]-mb[i];const p=Math.max(Math.abs(la[i]),Math.abs(lb[i])),q=Math.max(Math.abs(ma[i]),Math.abs(mb[i])),s=Math.max(Math.abs(h0),Math.abs(h1));E[0]+=(p-E[0])*(p>E[0]?ra:rr);E[1]+=(q-E[1])*(q>E[1]?ra:rr);E[2]+=(s-E[2])*(s>E[2]?ra:rr);
    if((i&15)==0)for(let k=0;k<3;k++)this.gn[k]=(E[k]>th?Math.pow(E[k]/th,-sl):1)*mk;const G=this.gn;L[i]=la[i]*G[0]+ma[i]*G[1]+h0*G[2];R[i]=lb[i]*G[0]+mb[i]*G[1]+h1*G[2]}}
  const pu=M.e('pun');if(pu>0){const fa=1-Math.exp(-1/(sr*.0008)),fr=1-Math.exp(-1/(sr*.03)),sa=1-Math.exp(-1/(sr*.02)),s2=1-Math.exp(-1/(sr*.08));for(let i=0;i<n;i++){const x=Math.max(Math.abs(L[i]),Math.abs(R[i]));this.fe+=(x-this.fe)*(x>this.fe?fa:fr);this.se+=(x-this.se)*(x>this.se?sa:s2);const g=1+pu*1.4*cl((this.fe-this.se)/(this.fe+.02),0,1);this.punch+=(g-this.punch)*.05;L[i]*=this.punch;R[i]*=this.punch}}
  // bass: low band reinforced, plus its 2nd–3rd harmonics so small speakers can still hear the line
  const ba=M.e('bas');if(ba>0||this.bw>0.001){const b=this.tl,h=this.tb;for(let i=0;i<n;i++)b[i]=(L[i]+R[i])*.5;this.bs.set(75,0,sr);this.bs.lp(b,n);for(let i=0;i<n;i++){const x=b[i];h[i]=(Math.abs(x)*1.1+sat(x*3)*.45)*1}this.bh.set(90,.05,sr);this.bh.hp(h,n);this.bh2.set(280,0,sr);this.bh2.lp(h,n);for(let i=0;i<n;i++){this.bw+=(ba-this.bw)*.001;const y=(b[i]*.9+h[i]*.7)*this.bw;L[i]+=y;R[i]+=y}}
  const tl=M.g('tlt');if(Math.abs(tl)>.004){const k=1-Math.exp(-TAU*700/sr),gl=Math.pow(10,-tl*6/20),gh=Math.pow(10,tl*6/20);let a=this.tz[0],b=this.tz[1];for(let i=0;i<n;i++){a+=(L[i]-a)*k;b+=(R[i]-b)*k;L[i]=a*gl+(L[i]-a)*gh;R[i]=b*gl+(R[i]-b)*gh}this.tz[0]=a;this.tz[1]=b}
  // width acts on the side signal above 120 Hz; lows stay centred
  {const w=M.g('wid'),s=this.tl;for(let i=0;i<n;i++)s[i]=(L[i]-R[i])*.5;this.sd.set(120,0,sr);this.sd.hp(s,n);for(let i=0;i<n;i++){const m=(L[i]+R[i])*.5,x=s[i]*w;L[i]=m+x;R[i]=m-x}}
  const lo=Math.pow(10,M.g('lou')/20),C=.9885,W=this.L,vol=this.c.S.vol;const cap=W+2;
  for(let i=0;i<n;i++){let a=satw(L[i]*lo*.36),b=satw(R[i]*lo*.36);if(a!==a||b!==b){a=0;b=0}const x=Math.max(Math.abs(a),Math.abs(b)),g=x>C?C/x:1;const N=this.n++;while(this.dt>this.dh&&this.dqv[(this.dt-1)%cap]>=g)this.dt--;this.dqv[this.dt%cap]=g;this.dqn[this.dt%cap]=N;this.dt++;while(this.dqn[this.dh%cap]<=N-W)this.dh++;const m=this.dqv[this.dh%cap];this.rel=m<this.rel?m:this.rel+(m-this.rel)*.00035;this.sum+=this.rel-this.q[this.qi];this.q[this.qi]=this.rel;if(++this.qi>=W){this.qi=0;let s=0;for(let k=0;k<W;k++)s+=this.q[k];this.sum=s}const G=this.sum/W;const A=this.dl[0],B=this.dl[1],j=this.dj;/* delay is W-1 samples */const p=(j+1)%W;A[j]=a;B[j]=b;this.vo+=(vol-this.vo)*.001;L[i]=A[p]*G*this.vo;R[i]=B[p]*G*this.vo;this.dj=p;if(G<this.gr)this.gr=G;const u=Math.abs(L[i]);if(u>pk)pk=u}
  this.pk=Math.max((this.pk||0)*.95,pk)}}
// live performance effects, chained in the order they are switched on
const LIVE=['Repeat 1/8','Repeat 1/16','Repeat 1/32','Grains','Brake','Pull back','Lows only','Highs only'];
class Live{constructor(t,c){this.t=t;this.c=c;this.on=false;this.w=0;this.dead=false;this.b=[new Float32Array(HN),new Float32Array(HN)];this.j=0;this.q=new Loop();this.s=0;this.f=[new Svf(),new Svf()];this.p=0;this.tm=0;this.nx=0;this.g=[0,1,2,3].map(()=>({t:-1,p:0,L:1}));this.D=new Dice('live'+t,1);this.l=new Float32Array(NB);this.r=new Float32Array(NB)}
 go(on){this.on=on;if(on){this.q.start(this.j,this.c.spb/[2,4,8][this.t]||1,1);this.s=this.j;this.p=this.j;this.tm=0;this.rep=0}}
 rec(L,R,n){const A=this.b[0],B=this.b[1];let j=this.j;for(let i=0;i<n;i++){A[j]=L[i];B[j]=R[i];j=(j+1)&HM}}
 run(L,R,n){this.rec(L,R,n);const c=this.c,sr=c.sr,A=this.b[0],B=this.b[1],l=this.l,r=this.r;const w1=this.on?1:0;if(!w1&&this.w<.001){this.w=0;this.j=(this.j+n)&HM;return}for(let i=0;i<n;i++){l[i]=L[i];r[i]=R[i]}let j=this.j;
  if(this.t<3){const q=this.q;for(let i=0;i<n;i++){const e=Math.min(1,(q.i+1)/32,(q.L-q.i)/32);if(this.rep>0){l[i]=A[(q.s+q.i)&HM]*e;r[i]=B[(q.s+q.i)&HM]*e}if(++q.i>=q.L){q.i=0;this.rep++}}}
  else if(this.t==3){for(let i=0;i<n;i++){if(--this.nx<=0){this.D.roll(0,8);for(const g of this.g)if(g.t<0){g.t=0;g.L=sr*.07;g.p=this.s-this.D.y/255*c.spb*.5-sr*.07;break}this.nx=sr*.026}let a=0,b=0;for(const g of this.g){if(g.t<0)continue;if(g.t>=g.L){g.t=-1;continue}const e=HAN[g.t/g.L*1024|0];a+=rd(A,g.p+g.t)*e;b+=rd(B,g.p+g.t)*e;g.t++}l[i]=a*.8;r[i]=b*.8}}
  else if(this.t<6){for(let i=0;i<n;i++){const t=this.tm++/sr;const rt=this.t==4?Math.exp(-t*3.2)-.02:cl(1-t*7,-2.2,1);const g=Math.min(1,Math.abs(rt)*8);l[i]=rd(A,this.p)*g;r[i]=rd(B,this.p)*g;this.p=(this.p+(this.t==4?Math.max(0,rt):rt)+HN)%HN}}
  else for(let k=0;k<2;k++){const x=k?r:l;this.f[k].set(this.t==6?220:1800,.25,sr);this.t==6?this.f[k].lp(x,n):this.f[k].hp(x,n);this.f[k].z()}
  let w=this.w;for(let i=0;i<n;i++){w+=(w1-w)*.015;L[i]+=(l[i]-L[i])*w;R[i]+=(r[i]-R[i])*w}this.w=w;this.j=(this.j+n)&HM}}
class Core{constructor(sr,S,lib){this.sr=sr;this.lib=lib&&lib.length?lib:[new Float32Array(64)];this.S=S;this.mods={};for(const k in SCH.DEFS)this.mods[k]=new Mod(k,S.seed);const pr=()=>[new Float32Array(NB),new Float32Array(NB)];
  this.tmp=new Float32Array(NB);this.tL=new Float32Array(NB);this.tR=new Float32Array(NB);this.bus=[0,1,2,3,4,5].map(pr);this.fxi=[0,1,2].map(pr);this.snd=[0,1,2].map(pr);this.A=pr();this.B=pr();this.X=pr();
  SCH.fix(S);for(const k in this.mods)this.mods[k].load(S.m[k]);this.ins=[];for(let i=0;i<15;i++)this.ins.push(new Inst(i,this));this.mic=new Mic(this);this.mi=null;this.fx={};for(const k of SCH.FXN)this.fx[k]=new FXC[k](k,this);this.nb={};for(const k of [...SCH.FXN,...SCH.PIN,...SCH.POUT])this.nb[k]=pr();
  this.dl1=new Delay('DL1',this);this.dl2=new Delay('DL2',this);this.rv=new Verb(this);this.tx=[new Tex('TX1',this),new Tex('TX2',this)];this.hg=new Beep(this);this.ms=new Master(this);this.xl=[0,1,2].map(i=>new Lfo('X'+i,S.seed));
  this.live=LIVE.map((_,i)=>new Live(i,this));this.lorder=[];this.play=false;this.tp=0;this.q=S.sq.map(()=>({b:0,c:0,nx:0,on:0,o:0}));this.qk=0;this.barN=0;this.pend=null;this.tr=[];this.tdc=S.sq.map((q,i)=>q.c.map((_,r)=>new Dice('trig'+i+'.'+r,S.seed)));this.adc=S.sq.map((_,i)=>new Dice('add'+i,S.seed));this.t1=[0,1].map(i=>new Dice('trp'+i,S.seed));this.t2i=-1;this.t2d=1;this.nIn=new Float32Array(3);this.pin={FX1:0,FX2:0,FX3:0};this.hits=new Uint32Array(15);this.strg=new Float32Array(15);this.noteLog=null;this.guard=false;this.maxV=1;this.sync()}
 sync(){const S=this.S;this.dj=Math.round(S.dj.p*256);this.dl=cl(S.dj.l|0,1,32);this.spb=60/S.bpm*this.sr;const W=SCH.wires(S.patch);this.ord=W.order.filter(n=>!SCH.PIN.includes(n));this.up={};for(const n of W.order)this.up[n]=[];for(const[a,b]of W.w)this.up[b].push(a);this.wl=W.w}
 load(S,keep){const old=this.S;this.S=SCH.fix(S);for(const k in this.mods)this.mods[k].load(S.m[k]);if(S.seed!==old.seed)this.reseed();if(S.mem)this.setMem(S.mem);this.sync();for(let i=0;i<6;i++){this.q[i].b=0;this.q[i].c=0}}
 reload(S){const p=this.q.map(q=>({...q}));this.load(S);this.q.forEach((q,i)=>Object.assign(q,p[i]))}
 reseed(){const s=this.S.seed;for(const k in this.mods)for(const d of this.mods[k].dice)d.reseed(s);for(const a of this.tdc)for(const d of a)d.reseed(s);for(const d of this.adc)d.reseed(s);for(const d of this.t1)d.reseed(s)}
 allDice(){const o=[];for(const k in this.mods)for(const d of this.mods[k].dice)o.push(d);for(const a of this.tdc)o.push(...a);o.push(...this.adc,...this.t1);return o}
 getMem(){const o={};for(const d of this.allDice())if(d.n>0){const m=Math.min(d.n,32);let s='';for(let i=0;i<m;i++){const j=(d.n-m+i)&31;s+=String.fromCharCode(33+(d.a[j]>>4),33+(d.a[j]&15),33+(d.b[j]>>4),33+(d.b[j]&15))}o[d.name]=s}return o}
 setMem(o){for(const d of this.allDice()){const s=o[d.name];if(!s)continue;const m=s.length/4;for(let i=0;i<m;i++){const g=k=>s.charCodeAt(i*4+k)-33;d.a[i]=g(0)*16+g(1);d.b[i]=g(2)*16+g(3)}d.n=m}}
 edit(path,val){let o=this.S;for(let i=0;i<path.length-1;i++)o=o[path[i]];o[path[path.length-1]]=val;if(path[0]==='m'&&path[2]==='k'){const m=this.mods[path[1]];m.knob(m.ix[path[3]])}else if(path[0]!=='sq')this.sync();if(path[0]==='seed')this.reseed()}
 start(){this.play=true;this.tp=0;for(const q of this.q){q.b=0;q.c=0;q.nx=0}this.qk=0;this.bar=0;this.t2i=-1;this.t2d=1}
 stop(){this.play=false;for(const i of this.ins)i.cut();for(const k in this.fx){const f=this.fx[k];f.on=false;if(f.q instanceof Loop)f.q.on=false}}
 queue(S){if(this.play)this.pend=S;else this.load(S)}
 cellTick(q,s){const n=s.res[q.b];return q.t0+q.c*TPB/n+((n==4&&(q.c&1))?Math.round(this.S.swing*TPB/8):0)}
 fire(t){const S=this.S;this.nIn.fill(0);let any=false;
  if(this.bar<=t){if(this.pend){const p=this.pend;this.pend=null;this.load(p);for(const q of this.q){q.nx=t;q.b=0;q.c=0}this.swapped=true}this.bar=t+TPB*this.S.sq[0].n;this.barN++}
  if(this.qk<=t){this.qk+=TPB;const H=this.mods.HGR;if(H.S.on&&H.chance('trg',this.dj,this.dl)&&!this.hg.on)this.hg.start();for(const x of this.tx)if(x.M.S.on){x.M.roll(this.dj,this.dl);x.L.hit(x.M.S.lfo)}}
  for(let i=0;i<6;i++){const q=this.q[i],s=this.S.sq[i];if(q.nx>t)continue;if(q.b>=s.n){q.b=0;q.c=0}if(q.c>=s.res[q.b])q.c=0;const ix=q.b*8+q.c;if(q.c==0)q.t0=t;q.sb=q.b;q.sc=q.c;if(s.on)this.step(i,s,ix);if(++q.c>=s.res[q.b]){q.c=0;if(++q.b>=s.n)q.b=0;q.nx=q.t0+TPB}else q.nx=this.cellTick(q,s)}
  for(let k=0;k<3;k++)if(this.nIn[k]>0)any=true;if(any)this.flow()}
 step(i,s,ix){if(i==5){this.fx.GLT.cell(s.c[0][ix]);return}if(i==4){const v=s.c[0][ix];let go=false,sl=v-1;if(v>0){go=this.tdc[4][0].roll(this.dj,this.dl)<Math.round(s.tr[0]*256)}if(!go&&s.add>0&&this.adc[4].roll(this.dj,this.dl)<Math.round(s.add*256)){go=true;sl=Math.floor(this.adc[4].y/256*this.S.m.I14.div)}if(go&&!s.mu[0]){this.ins[14].sli=sl;this.hit(14,1)}return}
  const I=SCH.SEQS[i].i;let any=false;for(let r=0;r<I.length;r++){const v=s.c[r][ix];if(v>0&&this.tdc[i][r].roll(this.dj,this.dl)<Math.round(s.tr[r]*256)){any=true;if(!s.mu[r])this.hit(I[r],v==1?.5:v==2?1:2)}}
  if(!any&&s.add>0){const d=this.adc[i];if(d.roll(this.dj,this.dl)<Math.round(s.add*256)){const r=Math.floor(d.y/256*I.length);if(!s.mu[r])this.hit(I[r],.5)}}}
 semi(i){const S=this.S;let s=0;if(S.t1.tg[i]&&S.t1.pr>0){const d=this.t1[0],o=this.t1[1];if(d.roll(this.dj,this.dl)<Math.round(S.t1.pr*256)){const a=[];for(let k=0;k<13;k++)if(S.t1.sc[k])a.push(k);if(a.length)s+=a[Math.floor(d.y/256*a.length)];if(o.roll(this.dj,this.dl)<Math.round(S.t1.op*256)){const b=[];for(let k=0;k<5;k++)if(S.t1.oc[k])b.push(k-2);if(b.length)s+=12*b[Math.floor(o.y/256*b.length)]}}}
  const N=S.t2.nt.length;if(S.t2.tg[i]&&N){if(S.t2.di==0)this.t2i=(this.t2i+1)%N;else if(S.t2.di==1)this.t2i=this.t2i<=0?N-1:this.t2i-1;else{if(N==1)this.t2i=0;else{if(this.t2i<0){this.t2i=0;this.t2d=1}else{if(this.t2i>=N-1)this.t2d=-1;else if(this.t2i<=0)this.t2d=1;this.t2i+=this.t2d}}}s+=S.t2.nt[this.t2i]}return s}
 hit(i,str){const I=this.ins[i],M=I.M,S=M.S;M.roll(this.dj,this.dl);I.L.hit(S.lfo);this.lfoI(I,0);const g=SCH.SEQS.findIndex(q=>q.i.includes(i));if(g<4&&this.S.cut[g])for(const k of SCH.SEQS[g].i)if(k!==i)this.ins[k].cut();const sm=this.semi(i);I.hit(str,sm);this.hits[i]++;this.strg[i]=str;if(this.noteLog)this.noteLog.push({t:this.abs||0,i,str,sm});
  if(M.chance('cv',this.dj,this.dl)){for(let k=0;k<3;k++)if(S.bus[3+k])this.nIn[k]+=str;if(S.bus[6]){if(M.v[M.ix.d1]>0)this.mods.DL1.roll(this.dj,this.dl);if(M.v[M.ix.d2]>0)this.mods.DL2.roll(this.dj,this.dl);if(M.v[M.ix.rv]>0)this.mods.RVB.roll(this.dj,this.dl)}}}
 // triggers travel down the same wires as the sound; strengths arriving together add up
 flow(){const s={FX1:this.nIn[0],FX2:this.nIn[1],FX3:this.nIn[2]};for(const n of this.ord){let x=0;for(const u of this.up[n])x+=s[u]||0;if(x<=0){s[n]=0;continue}const F=this.fx[n];if(!F){s[n]=x;this.mods['B'+(4+SCH.POUT.indexOf(n))].roll(this.dj,this.dl);continue}s[n]=F.trig(x);if(s[n]>0)this.S.xl.forEach((L,k)=>{if(L.tg&&L.tg.split('.')[0]===n)this.xl[k].hit(L)})}for(let k=0;k<3;k++)if(this.nIn[k]>0)this.pin[SCH.PIN[k]]++}
 lfoI(I,n){const L=I.M.S.lfo;if(!L)return;if(!L.tg.length){if(I.M.hasL){for(let k=0;k<I.M.n;k++)I.M.lfo(k,0);I.M.hasL=false}return}const x=I.L.step(L,n/this.spb,this.tp);if(I.M.hasL!==L.tg.join()){for(let k=0;k<I.M.n;k++)I.M.lfo(k,0);I.M.hasL=L.tg.join()}for(const t of L.tg)I.M.lfo(I.M.ix[t],x)}
 render(l,r,o,n){for(let b=0;b<6;b++){this.bus[b][0].fill(0,0,n);this.bus[b][1].fill(0,0,n)}for(let b=0;b<3;b++){this.fxi[b][0].fill(0,0,n);this.fxi[b][1].fill(0,0,n);this.snd[b][0].fill(0,0,n);this.snd[b][1].fill(0,0,n)}
  for(const I of this.ins){if(I.idle)continue;this.lfoI(I,n);I.render(n)}if(this.mi||this.mic.was||this.mic.gg>0)this.mic.run(o,n);for(const x of this.tx){if(x.M.S.on)this.lfoI(x,n);x.run(n)}this.hg.run(n);
  const xl=this.S.xl;for(let k=0;k<3;k++){const L=xl[k],T=this.xl[k];if(T.t&&T.t!==L.tg){const[a,b]=T.t.split('.');this.mods[a].lfo(this.mods[a].ix[b],0)}T.t=L.tg;if(L.tg&&L.am){const[a,b]=L.tg.split('.');this.mods[a].lfo(this.mods[a].ix[b],T.step(L,n/this.spb,this.tp))}else if(L.tg){const[a,b]=L.tg.split('.');this.mods[a].lfo(this.mods[a].ix[b],0)}}
  for(let k=0;k<3;k++){const d=this.nb[SCH.PIN[k]],s=this.fxi[k];for(let i=0;i<n;i++){d[0][i]=s[0][i];d[1][i]=s[1][i]}}
  for(const nm of this.ord){const d=this.nb[nm],a=d[0],b=d[1];a.fill(0,0,n);b.fill(0,0,n);for(const u of this.up[nm])add(d,this.nb[u][0],this.nb[u][1],1,n);const F=this.fx[nm];if(F)F.run(a,b,n);else add(this.bus[3+SCH.POUT.indexOf(nm)],a,b,1,n)}
  const X=this.X,Z=this.snd;if(this.dl1.run(Z[0][0],Z[0][1],n,X[0],X[1])){const M=this.mods.DL1;add(this.bus[M.S.out],X[0],X[1],M.g('lev'),n);if(M.e('d2')>0)add(Z[1],X[0],X[1],M.e('d2'),n);if(M.e('rv')>0)add(Z[2],X[0],X[1],M.e('rv'),n)}
  if(this.dl2.run(Z[1][0],Z[1][1],n,X[0],X[1])){const M=this.mods.DL2;add(this.bus[M.S.out],X[0],X[1],M.g('lev'),n);if(M.e('rv')>0)add(Z[2],X[0],X[1],M.e('rv'),n)}
  if(this.rv.run(Z[2][0],Z[2][1],n,X[0],X[1])){const M=this.mods.RVB;add(this.bus[M.S.out],X[0],X[1],M.g('lev'),n)}
  const A=this.A,B=this.B;A[0].fill(0,0,n);A[1].fill(0,0,n);B[0].fill(0,0,n);B[1].fill(0,0,n);this.bl=this.bl||new Float32Array(6);
  for(let b=0;b<6;b++){const M=this.mods['B'+(b+1)],d=this.bus[b],dr=M.e('drv'),g=M.g('lev');if(dr>0){const h=1+dr*dr*30,k=.4/sat(.4*h);for(let i=0;i<n;i++){d[0][i]=sat(d[0][i]*h)*k;d[1][i]=sat(d[1][i]*h)*k}}add(M.S.ms?B:A,d[0],d[1],g,n);let p=0;for(let i=0;i<n;i+=4){const q=Math.abs(d[0][i]);if(q>p)p=q}this.bl[b]=Math.max(this.bl[b]*.92,p*g)}
  for(const t of this.lorder)this.live[t].run(A[0],A[1],n);for(let t=0;t<8;t++)if(!this.lorder.includes(t)){const v=this.live[t];v.rec(A[0],A[1],n);v.j=(v.j+n)&HM}
  if(this.lorder.length)this.lorder=this.lorder.filter(t=>this.live[t].on||this.live[t].w>.001);
  let ck=0;for(let i=0;i<n;i++){A[0][i]+=B[0][i];A[1][i]+=B[1][i];ck+=A[0][i]+A[1][i]}if(!(Math.abs(ck)<1e6)){this.heal();A[0].fill(0,0,n);A[1].fill(0,0,n)}this.ms.run(A[0],A[1],n);for(let i=0;i<n;i++){l[o+i]=A[0][i];r[o+i]=A[1][i]}}
 heal(){this.heals=(this.heals||0)+1;for(let i=0;i<15;i++){const h=this.ins[i];this.ins[i]=new Inst(i,this);this.ins[i].sli=h.sli}for(const k of SCH.FXN){const o=this.fx[k].on;this.fx[k]=new FXC[k](k,this);this.fx[k].on=o&&k!=='RPT'}this.mic=new Mic(this);this.dl1=new Delay('DL1',this);this.dl2=new Delay('DL2',this);this.rv=new Verb(this);this.tx=[new Tex('TX1',this),new Tex('TX2',this)];this.ms=new Master(this);for(const v of this.live)v.b.forEach(b=>b.fill(0))}
 livePad(t,on){const v=this.live[t];if(on){if(!this.lorder.includes(t))this.lorder.push(t);v.go(true)}else v.go(false)}
 process(l,r,n,ml,mr){let o=0;this.mi=ml?[ml,mr||ml]:null;const dt=TPB*this.S.bpm/60/this.sr;while(o<n){if(this.mic.pend)this.mic.hitNow();let m=Math.min(NB,n-o);if(this.play){let nx=Math.min(this.bar,this.qk);for(const q of this.q)if(q.nx<nx)nx=q.nx;const s=Math.ceil((nx-this.tp)/dt-1e-7);if(s<=0){this.fire(nx);continue}if(s<m)m=s}this.render(l,r,o,m);if(this.play)this.tp+=m*dt;o+=m;this.abs=(this.abs||0)+m}}
}
if(typeof module!=='undefined')module.exports={Core,Dice,LIVE};
