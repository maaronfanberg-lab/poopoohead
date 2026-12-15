let T=null; // the session track lives here
const buf=o=>[...new Set([].concat(...o).map(x=>x.buffer))];
onmessage=({data:m})=>{try{let r={},tx=[];
  if(m.c==='mips'){const lv=mips(m.L,m.R);r={lv};tx=buf(lv)}
  else if(m.c==='load'){T={L:m.L,R:m.R,sr:48000};const mo=mono12(T.L,T.R,48000),t=m.bpm?{bpm:m.bpm,phase:0}:findTempo(mo);T.bpm=t.bpm;T.ph=t.phase;const n=T.L.length,c=cutUp(T.L,T.R,48000,0,Math.min(n,48000*60),t.bpm);T.key=m.key||findKey(c.f);r={bpm:t.bpm,phase:t.phase,key:T.key}}
  else if(m.c==='base'){const a=Math.max(0,Math.round(m.a*48000)),b=Math.min(T.L.length,Math.round(m.b*48000)),q=retime(T.L.slice(a,b),T.R.slice(a,b),48000,T.bpm/m.bpm,m.semi);T.bL=q.L.slice();T.bR=q.R.slice();T.cut=cutUp(T.bL,T.bR,48000,0,T.bL.length,m.bpm);r={L:T.bL.slice(),R:T.bR.slice(),n:T.cut.n}}
  else if(m.c==='take'){const t=makeTake(T.bL,T.bR,48000,T.cut,m.adh,m.seed);r={L:t.L,R:t.R,map:t.map}}
  else if(m.c==='pitch'){const mo=mono12(m.L,m.R,48000),x=mo.x,W=1600;let bi=0,be=-1;for(let i=0;i+W*2<x.length;i+=W/2){let e=0;for(let k=0;k<W;k++)e+=x[i+k]*x[i+k];if(e>be){be=e;bi=i}}const d=[];let run=0,B=1,bl=0;for(let l=1;l<400;l++){let s=0;for(let k=0;k<W;k++){const u=x[bi+k]-x[bi+k+l];s+=u*u}run+=s;d[l]=s*l/run}
    for(let l=10;l<398;l++)if(d[l]<.18&&d[l]<=d[l+1]){bl=l;break}if(!bl)for(let l=10;l<398;l++)if(d[l]<B){B=d[l];bl=l}const p=bl+(d[bl-1]-d[bl+1])/(2*(d[bl-1]-2*d[bl]+d[bl+1])||1);r={hz:mo.sr/p,sure:1-d[bl]}}
  r.id=m.id;postMessage(r,tx)}catch(e){postMessage({id:m.id,err:String(e)})}};
