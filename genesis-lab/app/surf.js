// which laws of the large sample own an emergent surface: sign changes of the determinant inside its radius, at 6 instants
const fs=require('fs'),{Engine}=require('./engine.js');Object.assign(globalThis,require('./genome.js'));const[,,sh,ns,list]=process.argv;
(async()=>{const E=await Engine.load(fs.readFileSync(__dirname+'/genesis-simd.wasm')),S=JSON.parse(fs.readFileSync(list)),out=[],pts=[];const n=13;for(let i=0;i<n;i++)for(let j=0;j<n;j++)for(let k=0;k<n;k++){const p=[i,j,k].map(q=>-1+2*(q+.5)/n);if(p[0]**2+p[1]**2+p[2]**2<1)pts.push(...p);}
for(let i=+sh;i<S.length;i+=+ns){const s=S[i],g=genome(s);if(g.K<3||g.N<3){out.push([s,0]);continue;}const c=compile(g),L=E.live(c,BigInt(s)*1000n,E.start(c,BigInt(s)*1000n,g.sig));L.set(ALL,Array(12).fill(1));const v=g.tri.length?g.tri[0].v:[0,1,2],N=c.N,m=2*N*N;let hit=0,vol=0;L.run(1200,4000);
 for(let q=0;q<6;q++){L.run(400,4000);if(L.bad)break;const y=L.state(),X=new Float64Array(3*m);let R=0;v.forEach((a,b)=>{X.set(y.subarray(a*m,(a+1)*m),b*m);let z=0;for(let t=0;t<m;t++)z+=y[a*m+t]**2;R+=z;});R=Math.sqrt(R);if(!(R>1e-3))break;const d=E.det(N,X,R,pts),inf=N%2?-1:1;let k=0;for(const x of d)if(x*inf<0)k++;if(k){hit++;vol+=k/d.length;}}
 out.push([s,hit,+(vol/6).toFixed(4)]);L.free();}
fs.writeFileSync(`test/surf.${sh}.json`,JSON.stringify(out));console.log(sh,out.length,out.filter(x=>x[1]).length);})();
