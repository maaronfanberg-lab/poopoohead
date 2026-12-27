// every knob and setting, no skip list: low vs high must change the sound by an audible amount
const X=require('./run.js'),{SCH}=X,sr=48000;const clone=o=>JSON.parse(JSON.stringify(o));
const N=1024,BF=[];for(let f=40;f<18000;f*=1.32)BF.push(f);
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}for(let L=2;L<=n;L<<=1){const a=-2*Math.PI/L;for(let i=0;i<n;i+=L)for(let k=0;k<L/2;k++){const c=Math.cos(a*k),s=Math.sin(a*k),p=i+k,q=p+L/2,x=re[q]*c-im[q]*s,y=re[q]*s+im[q]*c;re[q]=re[p]-x;im[q]=im[p]-y;re[p]+=x;im[p]+=y}}}
function spec(o){const F=[];for(const x of[o.l,o.r])for(let a=0;a+N<=x.length;a+=N){const re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<N;i++)re[i]=x[a+i]*(.5-.5*Math.cos(2*Math.PI*i/N));fft(re,im);const b=new Float64Array(BF.length);for(let k=1;k<N/2;k++){const f=k*sr/N;const j=Math.min(BF.length-1,Math.max(0,Math.round(Math.log(f/40)/Math.log(1.32))));b[j]+=re[k]**2+im[k]**2}F.push(b)}return F}
// mean dB change over the time-frequency cells that can be heard (within 45 dB of the loudest, not masked by a neighbour 25 dB up)
function diff(A,B){let mx=0;for(const S of[A,B])for(const f of S)for(const v of f)mx=Math.max(mx,v);const fl=mx*3e-5;let s=0,w=0;for(let i=0;i<A.length;i++){let lm=0;for(let j=0;j<BF.length;j++)lm=Math.max(lm,A[i][j],B[i][j]);if(lm<fl)continue;for(let j=0;j<BF.length;j++){const a=A[i][j],b=B[i][j],m=Math.max(a,b);if(m<fl||m<lm*.003)continue;s+=Math.min(30,Math.abs(10*Math.log10((a+fl)/(b+fl))));w++}}return w?s/w:0}
const G=(S,sq,row,st,v=2)=>st.forEach(k=>S.sq[sq].c[row][(k>>2)*8+(k&3)]=v);
const idx=n=>X.lib().findIndex(h=>h.n===n);
function rig(m){const S=SCH.blank();S.sq[0].n=2;
 const inst=(i,sm)=>{const q=SCH.SEQS.findIndex(s=>s.i.includes(i)),r=SCH.SEQS[q].i.indexOf(i);S.sq[q].n=2;G(S,q,r,[0,3,6],q==4?3:2);if('smp'in S.m['I'+i])S.m['I'+i].smp=sm;return S.m['I'+i]};
 if(m[0]=='I'&&m!=='IN'){const i=+m.slice(1);const M=inst(i,i==14?idx('Break fast'):idx('Snare 2'));if(i==0)M.k.kv[0]=.5}
 else if(SCH.FX[m]||m[0]=='X'){const M=inst(1,idx('Break heavy')),n=S.patch;M.k.lev[0]=.6;M.bus=[0,0,0,1,0,0,0];const z=SCH.FX[m]?m:'FLT';for(const k in n)if(!SCH.PIN.includes(k)&&!SCH.POUT.includes(k))n[k].park=1;n[z]={x:18,y:50,w:14,r:60};n.FX1.r=60;S.m[z].k.prb&&(S.m[z].k.prb[0]=1)}
 else if(m[0]=='D'||m=='RVB'){const M=inst(1,idx('Snare 2'));M.k[{DL1:'d1',DL2:'d2',RVB:'rv'}[m]][0]=.8}
 else if(m=='HGR'){S.m.HGR.on=1;S.m.HGR.k.trg[0]=1;S.m.HGR.k.lev[0]=.6}
 else if(m[0]=='T'){S.m[m].on=1;S.m[m].smp=idx('Glass rain');S.m[m].k.lev[0]=.6}
 else {inst(0,idx('Kick 1'));const a=inst(1,idx('Snare 2'));a.k.pan[0]=.2;inst(8,idx('Slow chord'));S.m.I8.k.pan[0]=.9;if(m[0]=='B'&&m.length==2){const b=+m[1];for(const i of[0,1,8])S.m['I'+i].bus=[b==1,b==2,b==3,b==4,b==5,b==6,0].map(Number)}}
 return S}
// companions: settings a knob needs before it can matter
const NEED={sl:M=>M.mode=1,sr:M=>{M.mode=1;M.k.sl[0]=.5},gs:M=>M.mode=2,gd:M=>M.mode=2,gj:M=>M.mode=2,gt:M=>M.mode=2,rf:M=>M.k.rm[0]=.8,res:M=>{M.k.lp[0]=.5},shp:M=>M.k.len[0]=.6,bt:M=>M.k.bnd[0]=.8,atk:M=>0,lr:M=>M.k.la[0]=.6,lok:M=>0,frq:M=>0,hld:M=>0,spt:M=>0};
const TH=.7;let fail=0,n=0,min=[99,''];const rows=[];
function test(name,A,B,sec=1.6){const a=spec(X.render(A,sec)),b=spec(X.render(B,sec)),d=diff(a,b);n++;if(d<min[0])min=[d,name];if(d<TH){fail++;console.log('FAIL',name,d.toFixed(2)+' dB')}rows.push([name,d]);return d}
const only=process.argv[2];
for(const m in SCH.DEFS){if(only&&m!==only)continue;for(const d of SCH.DEFS[m]){const S=rig(m);if(NEED[d.k]&&S.m[m].k)NEED[d.k](S.m[m]);const k=S.m[m].k;
  if(d.k[0]==='k'&&m==='I0')S.m.I0.son=0;if(m==='FLT'&&(d.k==='thr'||d.k==='prb'))k.hp[0]=.7;if(d.k==='thr'&&/^LV|^SN/.test(m))for(const z in k)if(z!=='thr'){k[z][1]=.5;k[z][2]=1}if(m==='GLT'){S.sq[5].n=2;for(let q=0;q<2;q++)for(let c=0;c<4;c++)S.sq[5].c[0][q*8+c]=[3,0,2,1][c];if(d.k!=='on')k.on[0]=1;if(d.k=='off'){k.on[0]=.4}}
  if(m[0]=='D')k.fdb[0]=.85;if(d.k==='spt'&&m[0]=='D'){S.m.I1.k.pan[0]=0;k.spt[0]=0}
  if(d.k==='d1'||d.k==='d2'||d.k==='rv'){S.m.DL1.k.rv[0]=0}if(m==='HGR'){if(d.k==='rto')k.mod[0]=.7}
  if(d.k==='cv'){S.m[m].bus=[0,0,0,1,0,0,0];S.patch=Object.assign(S.patch);S.m.FLT.k.prb[0]=1;S.m.FLT.k.hp[0]=.7;S.m.GR1.k.prb[0]=1}
  if(d.k==='tri'){k.siz&&(k.siz[0]=.4)}if(m==='RPT'&&d.k!=='num')k.num[0]=.5;if(m==='RPT'&&d.k==='thr'||d.k==='thr'){}
  if(d.k==='par'||d.k==='cue')k.brk[0]=.7;
  if(/^[rme][12]$/.test(d.k)){S.m[m].alg=0;k.m1[0]=.6;k.m2[0]=.6;k.e1[0]=.8}if(m==='MST'&&d.k==='wid'){}
  const A=clone(S),B=clone(S);A.m[m].k[d.k][0]=0;B.m[m].k[d.k][0]=1;test(m+'.'+d.k,A,B)}}
if(!only){// settings
 for(let i=0;i<15;i++){const m='I'+i;const S=rig(m);const v=(f,g,nm)=>{const A=clone(S),B=clone(S);f(A.m[m]);g(B.m[m]);test(m+' '+nm,A,B)};
  if('mode'in S.m[m]){for(const[a,b]of[[0,1],[0,2],[1,2]])v(M=>M.mode=a,M=>M.mode=b,'play mode '+a+'/'+b);v(M=>{M.mode=1;M.dir=0},M=>{M.mode=1;M.dir=1},'direction');v(M=>M.smp=0,M=>M.smp=50,'sound')}
  if(S.m[m].wv){for(let a=1;a<5;a++){v(M=>{M.alg=0;M.k.m2[0]=.6},M=>{M.alg=a;M.k.m2[0]=.6},'algorithm '+(a+1));for(let o=0;o<3;o++)v(M=>{M.alg=4;M.k.m1[0]=M.k.m2[0]=.7},M=>{M.alg=4;M.k.m1[0]=M.k.m2[0]=.7;M.wv[o]=a},'op '+(o+1)+' wave '+a)}}
  if('div'in S.m[m]){v(M=>M.div=4,M=>M.div=32,'slices');v(M=>M.bars=0,M=>M.bars=2,'fit to bars')}if(i==0)v(M=>M.ktr=0,M=>M.ktr=1,'kick on/off'),v(M=>M.son=0,M=>M.son=1,'sample on/off');
  for(let sh=0;sh<6;sh++)v(M=>{},M=>{M.lfo={sh,rt:.3,am:.8,sk:0,cy:1,re:1,sah:0,tg:['lp','lev']}},'lfo shape '+sh);
  const lf=(o,p,nm)=>{const b={sh:2,rt:.1,am:-.9,sk:0,cy:1,re:1,sah:0,tg:['lp','lev']};v(M=>M.lfo=Object.assign({},b,o),M=>M.lfo=Object.assign({},b,p),'lfo '+nm)};if(i<2||i==6||i==14){lf({rt:-.3},{rt:.6},'rate');lf({am:-.9},{am:.9},'amount');lf({sk:-.9},{sk:.9},'skew');lf({cy:1,rt:.5},{cy:0,rt:.5},'repeat/once');lf({re:0,rt:-.2},{re:1,rt:-.2},'restart');lf({sah:0},{sah:4},'steps')}}
 for(const f of SCH.FXN)if(!SCH.NOPRB[f]||true){const S=rig(f);if(f=='FLT')S.m.FLT.k.lp[0]=.3;if(f==='GLT'){S.sq[5].n=2;for(let q=0;q<2;q++)for(let c=0;c<4;c++)S.sq[5].c[0][q*8+c]=[3,0,2,1][c];S.m.GLT.k.on[0]=1}if(f[0]=='L')S.m[f].k.lev[0]=.2;const A=clone(S),B=clone(S);A.m[f].sw=0;B.m[f].sw=2;test(f+' off / always on',A,B)}
 for(let k=0;k<3;k++){const S=rig('X');const B=clone(S);B.xl[k]=Object.assign(SCH.LFO0(),{tg:'FLT.lp',am:-1,rt:.2});B.m.FLT.sw=2;const A=clone(S);A.m.FLT.sw=2;test('Patch LFO '+(k+1),A,B)}
 for(let t=0;t<8;t++){const S=rig('MST');const c0=clone(S);const a=spec(X.render(S,1.6)),b=spec(X.render(c0,1.6,c=>{const f=c.fire.bind(c);let d=0;c.fire=x=>{f(x);if(++d==3)c.livePad(t,true)}}));const d=diff(a,b);n++;rows.push(['Live '+X.LIVE[t],d]);if(d<TH){fail++;console.log('FAIL live',X.LIVE[t],d)}}
 {const S=rig('MST');for(const[nm,f]of[['swing',s=>s.swing=.6],['bpm',s=>s.bpm=150],['volume',s=>s.vol=.4],['cut group',s=>{s.cut[0]=1}],['memory',s=>s.dj.p=1]]){const A=clone(S),B=clone(S);for(const s of[A,B]){G(s,0,1,[1,2,3,5,7]);s.m.I1.k.lp=[.6,.4,1];s.m.I1.k.spd=[.5,.3,1];s.dj.l=2;s.m.I0.smp=idx('Slow chord')}f(B);test('Global '+nm,A,B)}}
}
rows.sort((a,b)=>a[1]-b[1]);console.log(n+' controls, '+fail+' below '+TH+' dB; weakest: '+rows.slice(0,14).map(r=>r[0]+' '+r[1].toFixed(2)).join(' | '));
