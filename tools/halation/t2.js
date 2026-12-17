// every new sound control, full range: does a listener hear it? (mean third-octave change in L, R, mid, side over time)
const{H,run,rms,db,sr}=require('./t1.js');const LIST=H.LIST,IX=H.IX;
const N=4096;function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}for(let l=2;l<=n;l<<=1){const h=l>>1;for(let k=0;k<h;k++){const c=Math.cos(-2*Math.PI*k/l),s=Math.sin(-2*Math.PI*k/l);for(let i=k;i<n;i+=l){const b=i+h,x=re[b]*c-im[b]*s,y=re[b]*s+im[b]*c;re[b]=re[i]-x;im[b]=im[i]-y;re[i]+=x;im[i]+=y}}}}
function bands(x){const out=[];for(let o=0;o+N<=x.length;o+=N){const re=new Float64Array(N),im=new Float64Array(N);for(let i=0;i<N;i++)re[i]=x[o+i]*(.5-.5*Math.cos(2*Math.PI*i/N));fft(re,im);for(let b=0;b<27;b++){const a=40*2**(b/3),c=a*2**(1/3);let s=1e-10;for(let k=Math.max(1,Math.ceil(a*N/sr));k<Math.max(2,c*N/sr)&&k<N/2;k++)s+=(re[k]**2+im[k]**2)/N/N;out.push(10*Math.log10(s))}}return out}
const dist=(a,b)=>{let s=0,n=0;for(const c of['L','R','M','S']){const g=(r,c)=>c==='M'?r.L.map((v,i)=>(v+r.R[i])/2):c==='S'?r.L.map((v,i)=>(v-r.R[i])/2):r[c],x=bands(g(a,c)),y=bands(g(b,c));for(let i=0;i<x.length;i++)if(Math.max(x[i],y[i])>-75){s+=Math.abs(Math.max(x[i],-85)-Math.max(y[i],-85));n++}}return n?s/n:0};
const base={wLvl:.6,sLvl:.1,vMix:0,aA:.01,aR:.3,q1F:8000};
const ctx=id=>{const c={...base},k=id[1];
 if(/^w/.test(id))Object.assign(c,{wTab:0,wMod:id==='wDul'||/^wS/.test(id)?1:3,sLvl:0});if(id==='wSpd')c.wStk=3;if(id==='wPM')c.bTab=9;if(id==='w2')c.w1=.4;
 if(/^b(?!pm)/.test(id))Object.assign(c,{bLvl:.8,wLvl:0,sLvl:0,bMod:3,bTab:0});if(id==='bFin')Object.assign(c,{wLvl:.5,bMod:1});if(id==='bBend')c.bMod=0;if(id==='bSpd'||id==='bStk')Object.assign(c,{bMod:1,bStk:3});if(id==='bStag')c.bTab=2;
 if(/^i/.test(id))Object.assign(c,{iT:id==='iT'?0:1});if(/^q.D/.test(id))Object.assign(c,{['q'+k+'T']:1,['q'+k+'F']:2500});if(id==='q2D')c.q1T=0;
 if(/^g[WADL]/.test(id))Object.assign(c,{x1S:14,x1D:7,x1A:-.8,gD:.5,gA:.02});
 if(/^l/.test(id))Object.assign(c,{x1S:7+ +k,x1D:7,x1A:-.7,['l'+k+'R']:1,['l'+k+'W']:0});if(/^m/.test(id))Object.assign(c,{x1S:9+ +k,x1D:7,x1A:-.9,['m'+k+'R']:2});
 if(/^x/.test(id)){const j=id.slice(1,-1);Object.assign(c,{['x'+j+'S']:1,['x'+j+'D']:7,['x'+j+'A']:-1,l1R:1,vMix:.4,fLvl:.2,nLvl:.1,q2T:1,q2F:3000,tM:.4,tB:.4,iT:1,iMix:.5,bLvl:.3,wMod:3})}
 if(/^t(M|T|O|H|B$|B[tr]|D[t]|K|C|R[ai][dn])/.test(id))Object.assign(c,{tM:1,tRing:12,nLvl:.2,tHit:.2});if(id==='tDt')c.tDt=0;if(id==='tBr'||id==='tCp')c.tB=1;if(id==='tM')c.tRing=20;
 if(/^c/.test(id))c.cH=id==='cH'?0:8;if(/^p/.test(id))Object.assign(c,{pM:1,pO:2,pK:id==='pRo'||id==='pN'?4:15,pN:id==='pRo'?15:id==='pK'?15:15,bpm:140});if(id==='pRo')c.pK=4;if(/^sq/.test(id))Object.assign(c,{pM:5,pR:5,bpm:150,sqN:15});
 if(/^d/.test(id))Object.assign(c,{dMix:.8,aD:.1,aS:0,bpm:150,dT:3});if(id==='oMon')Object.assign(c,{sLvl:0,wDet:30,q1F:200,wStag:1,wMirr:1,wOct:0});return c};
const ev=[[0,'on',45],[.02,'on',52],[1.6,'off',45],[1.6,'off',52],[1.7,'on',64],[2.3,'off',64]];
const from=IX.wMod;let bad=[],n=0;
for(const p of LIST.slice(from)){const c=ctx(p.id);const vals=p.e?p.opts.map((_,i)=>i):[p.min,p.max];const E=/^sq\d|^p/.test(p.id)?[[0,'on',45],[3,'off',45]]:ev;const rs=vals.map(v=>run(H,{...c,[p.id]:v},E,3.2));let m=1e9;for(let i=1;i<rs.length;i++)m=Math.min(m,dist(rs[i-1],rs[i]));if(/^x.+D/.test(p.id))m=Math.min(...rs.slice(1).map(r=>dist(rs[0],r)));n++;for(const r of rs)for(const x of r.L)if(!(Math.abs(x)<=.9)){bad.push(p.id+' CEIL '+x);break}if(m<1)bad.push(p.id+':'+m.toFixed(2))}
console.log('new controls',n,'| under 1 dB or broken:',bad.length,bad.join(' '));
const D=LIST[IX.x1D].opts;const b={...ctx('x7S'),x7S:0,dMix:.2};const z=run(H,b,ev,3.2);console.log('destinations',D.map((d,i)=>i?d+' '+dist(z,run(H,{...b,x1S:1,x1D:i,x1A:.8},ev,3.2)).toFixed(1):'').join(', '));
