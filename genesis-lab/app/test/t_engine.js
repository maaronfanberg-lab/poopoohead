const fs=require('fs'),{Engine}=require('../engine.js');
(async()=>{const R=JSON.parse(fs.readFileSync(__dirname+'/ref.json'));
for(const v of['simd','plain']){const E=await Engine.load(fs.readFileSync(__dirname+`/../genesis-${v}.wasm`));let ds=0,dx=[],dy=0,df=0,nf=0,bits=0,t=0,steps=0;const mx=(a,b)=>{let m=0;for(let i=0;i<a.length;i++)m=Math.max(m,Math.abs(a[i]-b[i]));return m;};
 for(const r of R){const c={G:r.G,D:r.D,K:r.K,N:r.N,nE:r.nE};const y=E.start(c,BigInt(r.seed)*1000n,r.sig);if(y.length!==r.y0.length)throw'dim';ds=Math.max(ds,mx(y,r.y0));
  const L=E.live(c,BigInt(r.seed)*1000n,r.y0);L.set(262143,new Array(12).fill(1));const X=L.run(200,2);const e=mx(X,r.X);dx.push(e);bits+=e===0;dy=Math.max(dy,mx(L.state(),r.y));
  const t0=performance.now();for(let i=0;i<10;i++)L.run(200,2);t+=performance.now()-t0;steps+=2000;L.free();
  if(r.f){const L=E.live(c,BigInt(r.seed)*1000n,r.y0);L.set(262143,new Array(12).fill(1));L.run(1600,2);for(let i=0;i<1600;i+=1600);L.run(1600,2);const P=[];for(let i=0;i<9600;i+=1600)P.push(...L.run(1600,2));const f=E.features(Float32Array.from(P),4800,r.K);if(f){df=Math.max(df,mx(f,r.f));nf++;if(mx(f,r.f)>.05)console.log('  features',r.seed,mx(f,r.f).toFixed(3));}L.free();}}
 dx.sort((a,b)=>a-b);console.log(v,'laws',R.length,'start max diff',ds.toExponential(1),'| t=5 path diff median',dx[100].toExponential(1),'max',dx[199].toExponential(1),'identical',bits,'| end state max',dy.toExponential(1),'| fingerprints compared',nf,'| steps/s',Math.round(steps/t*1000));}
})();
