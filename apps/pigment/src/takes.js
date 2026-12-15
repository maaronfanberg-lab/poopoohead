// ---------- takes: new performances cut from your own track ----------
function fftr(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let L=2;L<=n;L<<=1){const H=L>>1,a=-2*Math.PI/L;for(let k=0;k<H;k++){const c=Math.cos(a*k),s=Math.sin(a*k);for(let i=k;i<n;i+=L){const b=i+H,x=re[b]*c-im[b]*s,y=re[b]*s+im[b]*c;re[b]=re[i]-x;im[b]=im[i]-y;re[i]+=x;im[i]+=y}}}}
function mono12(L,R,sr){const q=Math.max(1,Math.round(sr/12000)),n=Math.floor(L.length/q),o=new Float32Array(n);for(let i=0;i<n;i++){let a=0;for(let k=0;k<q;k++)a+=L[i*q+k]+R[i*q+k];o[i]=a/q/2}return{x:o,sr:sr/q}}
function findTempo(m){ // spectral flux, then autocorrelation with a gentle pull toward 105
  const N=512,h=Math.round(m.sr/100),F=Math.max(0,Math.floor((m.x.length-N)/h)),fl=new Float32Array(F),re=new Float64Array(N),im=new Float64Array(N);let pv=new Float32Array(N/2);
  for(let f=0;f<F;f++){for(let i=0;i<N;i++){re[i]=m.x[f*h+i]*(.5-.5*Math.cos(2*Math.PI*i/N));im[i]=0}fftr(re,im);let s=0;for(let k=1;k<N/2;k++){const a=Math.log(1e-4+Math.hypot(re[k],im[k]));if(f&&a>pv[k])s+=a-pv[k];pv[k]=a}fl[f]=s}
  const av=new Float32Array(F);let c=0;for(let f=0;f<F;f++){c+=fl[f]-(f>=50?fl[f-50]:0);av[f]=Math.max(0,fl[f]-c/Math.min(50,f+1))}
  const fr=m.sr/h,ac=l=>{let s=0;const i=Math.floor(l),u=l-i;for(let f=0;f+i+1<F;f++)s+=av[f]*(av[f+i]*(1-u)+av[f+i+1]*u);return s/Math.max(1,F-l)};
  if(F<300)return{bpm:90,phase:0,sure:0};
  let best=-1,b=90;const test=t=>{const l=fr*60/t;return(ac(l)+.5*ac(l*2)+.25*ac(l*4))*Math.exp(-.5*Math.pow(Math.log2(t/105)/.75,2))};
  for(let t=60;t<180;t*=1.005){const s=test(t);if(s>best){best=s;b=t}}for(let t=b*.994,e=b*1.006;t<e;t*=1.0005){const s=test(t);if(s>best){best=s;b=t}}
  const l=fr*60/b;let bp=0,bs=-1;for(let p=0;p<l;p+=1){let s=0;for(let x=p;x<F;x+=l)s+=av[x|0]+.5*(av[(x|0)+1]||0);if(s>bs){bs=s;bp=p}}
  return{bpm:Math.round(b*10)/10,phase:bp*h/m.sr,sure:best/(ac(0)+1e-9)}}
const KN='C C♯ D E♭ E F F♯ G A♭ A B♭ B'.split(' ');
function features(m,a,b){ // 12 pitch classes, loudness, brightness for one slice
  const N=2048,re=new Float64Array(N),im=new Float64Array(N),c=new Float64Array(12);let e=0,cn=0,cd=0;const hops=Math.max(1,Math.min(4,Math.round((b-a)/N)));
  for(let h=0;h<hops;h++){const s=Math.round(a+(b-a)*h/hops);for(let i=0;i<N;i++){const x=m.x[s+i]||0;re[i]=s+i<b?x*(.5-.5*Math.cos(2*Math.PI*i/Math.min(N,b-s))):0;im[i]=0;if(s+i<b)e+=x*x}fftr(re,im);
    for(let k=10;k<N/2;k++){const f=k*m.sr/N,p=re[k]*re[k]+im[k]*im[k];cn+=f*p;cd+=p;if(f<2200)c[((Math.round(69+12*Math.log2(f/440))%12)+12)%12]+=Math.sqrt(p)}}
  let s=0;for(const x of c)s+=x*x;s=Math.sqrt(s)+1e-9;return{c:Array.from(c,x=>x/s),e:Math.log10(1e-9+e/(b-a)),b:Math.log2(1+cn/(cd+1e-9)),w:s}}
function findKey(fs){const t=Array(12).fill(0);fs.forEach(f=>f.c.forEach((x,i)=>t[i]+=x*Math.sqrt(f.w)));const M=[6.35,2.23,3.48,2.33,4.38,4.09,2.52,5.19,2.39,3.66,2.29,2.88],m=[6.33,2.68,3.52,5.38,2.6,3.53,2.54,4.75,3.98,2.69,3.34,3.17];
  const cor=(p,r)=>{const a=t.reduce((x,y)=>x+y)/12,b=p.reduce((x,y)=>x+y)/12;let s=0,u=0,v=0;for(let i=0;i<12;i++){const x=t[(i+r)%12]-a,y=p[i]-b;s+=x*y;u+=x*x;v+=y*y}return s/Math.sqrt(u*v+1e-12)};
  let B=-9,o={k:0,minor:0};for(let r=0;r<12;r++)for(const mi of[0,1]){const s=cor(mi?m:M,r);if(s>B){B=s;o={k:r,minor:mi}}}return o}
const fdist=(p,q)=>{let s=0;for(let i=0;i<12;i++)s+=p.c[i]*q.c[i];return(1-s)+.25*Math.min(3,Math.abs(p.e-q.e))+.15*Math.min(3,Math.abs(p.b-q.b))};
// cut a region on its own half-beats and describe every slice
function cutUp(L,R,sr,a,b,bpm){const m=mono12(L,R,sr),sl=30/bpm*sr,n=Math.max(1,Math.floor((b-a)/sl+.02)),at=k=>k>=n?b:Math.round(a+k*sl),q=sr/m.sr,f=[];for(let k=0;k<n;k++)f.push(features(m,at(k)/q|0,at(k+1)/q|0));return{n,at,f,a,b}}
// adherence 1 returns the original sample for sample; lower values let each slice be replaced by others that flow or resemble it
function makeTake(L,R,sr,cut,adh,seed){const{n,at,f}=cut;let s=seed>>>0||1;const rnd=()=>{s=(s+0x6D2B79F5)|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const map=[],used=new Float64Array(n),free=1-adh;
  for(let k=0;k<n;k++){if(adh>=1||rnd()<adh*adh*adh){map.push(k);used[k]++;continue}
    let B=1e9,bj=k;const p=k?map[k-1]:-1;for(let j=0;j<n;j++){let c=(adh*1.6+.15)*fdist(f[j],f[k]);if(p>=0)c+=free*(j===p+1?-.25:(p+1<n?fdist(f[j],f[p+1]):.4));if((j&3)!==(k&3))c+=.35;if(((j^k)&1))c+=.6;c+=free*(.45*used[j]-.22*Math.log(-Math.log(rnd()*.9998+1e-4)+1e-9)*-1);if(c<B){B=c;bj=j}}map.push(bj);used[bj]++}
  const a=cut.a,N=cut.b-a,oL=L.slice(a,cut.b),oR=R.slice(a,cut.b),X=Math.round(.007*sr);
  for(let k=0;k<n;k++){const d=at(k)-a,e=at(k+1)-a,j=map[k],src=at(j);const join=k?map[k-1]+1===j:j===0;if(j!==k)for(let i=0;i<e-d;i++){const q=src+i;oL[d+i]=q<cut.b?L[q]:0;oR[d+i]=q<cut.b?R[q]:0}
    if(!join){const ps=k?at(map[k-1])+(d-(at(k-1)-a)):-1;for(let i=0;i<X&&d+i<e;i++){const w=.5-.5*Math.cos(Math.PI*i/X),q=ps+i;oL[d+i]=oL[d+i]*w+(ps>=0&&q<L.length?L[q]*(1-w):0);oR[d+i]=oR[d+i]*w+(ps>=0&&q<R.length?R[q]*(1-w):0)}}}
  return{L:oL,R:oR,map}}
// waveform-similarity overlap-add: change length by st, then read faster or slower to change pitch by semi
function retime(L,R,sr,st,semi){const pr=Math.pow(2,semi/12),T=st*pr;if(Math.abs(T-1)<1e-4&&Math.abs(semi)<1e-3)return{L,R};
  let A=L,Bb=R;if(Math.abs(T-1)>=1e-4){const W=Math.round(.06*sr)&~1,H=W>>1,S=Math.round(.012*sr),n=Math.round(L.length*T),a=new Float32Array(n+W),b=new Float32Array(n+W);let q=0;const g=new Float32Array(W);for(let i=0;i<W;i++)g[i]=.5-.5*Math.cos(2*Math.PI*i/W);
    for(let o=0;o<n;o+=H){let p=Math.round(o/T);if(o){let best=-1e9,bp=p;const nat=q+H;const score=(c,stp)=>{let s=0,e=1e-9;for(let i=0;i<H;i+=stp){const u=c+i,v=nat+i;if(u<0||u>=L.length||v>=L.length)continue;const x=L[u]+R[u],y=L[v]+R[v];s+=x*y;e+=x*x}return s/Math.sqrt(e)};
        for(let c=p-S;c<=p+S;c+=8){const s=score(c,12);if(s>best){best=s;bp=c}}const z=bp;best=-1e9;for(let c=z-8;c<=z+8;c++){const s=score(c,5);if(s>best){best=s;bp=c}}p=bp}
      q=p;for(let i=0;i<W;i++){const u=p+i;if(u>=0&&u<L.length){const w=o===0&&i<H?1:g[i];a[o+i]+=L[u]*w;b[o+i]+=R[u]*w}}}
    A=a.subarray(0,n);Bb=b.subarray(0,n)}
  if(Math.abs(semi)<1e-3)return{L:A,R:Bb};const M=mips(A,Bb),l=pr>1.42?1:0,D=M[l],r=pr/(1<<l),n=Math.round(L.length*st),rd=x=>{const o=new Float32Array(n);for(let i=0;i<n;i++){const p=i*r,k=p|0,f=p-k,a=x[k-1]||0,b=x[k]||0,c=x[k+1]||0,d=x[k+2]||0,u=.5*(c-a),m=a-2.5*b+2*c-.5*d,h=.5*(d-a)+1.5*(b-c);o[i]=((h*f+m)*f+u)*f+b}return o};return{L:rd(D[0]),R:rd(D[1])}}
