const fs=require('fs'),G=require('../genome.js');const L=fs.readFileSync(__dirname+'/genomes.jsonl','utf8').trim().split('\n').map(JSON.parse);
const st={};let worst=0,shown=0;const kinds={};
for(const x of L){let g;if(x.tag==='law')g=G.genome(x.seed);else if(x.tag==='mut'){const r=new G.Rnd([x.s,11]);g=G.genome(30000000+x.s);const ks=[];for(let i=0;i<4;i++){const[h,k,ok]=G.mutate(g,r);g=h;ks.push([k,ok]);kinds[k]=(kinds[k]||0)+1;}if(JSON.stringify(ks)!==JSON.stringify(x.ks)){st[x.tag+' kinds differ']=(st[x.tag+' kinds differ']||0)+1;}}else g=G.crossover(G.genome(31000000+x.s),G.genome(32000000+x.s),new G.Rnd([x.s,12]));
 const c=G.compile(g);let ok=c.G.length===x.G.length&&c.G.every((v,i)=>v===x.G[i])&&c.D.length===x.D.length&&JSON.stringify(g.sig)===JSON.stringify(x.sig),m=0;if(ok)for(let i=0;i<c.D.length;i++)m=Math.max(m,Math.abs(c.D[i]-x.D[i])/Math.max(1,Math.abs(x.D[i])));if(m>1e-12)ok=false;else worst=Math.max(worst,m);
 if(x.bound!==undefined&&Math.abs(G.bound(g)-x.bound)>1e-6*x.bound){st['bound differs']=(st['bound differs']||0)+1;}
 st[x.tag+(ok?' identical':' DIFFERENT')]=(st[x.tag+(ok?' identical':' DIFFERENT')]||0)+1;if(!ok&&shown++<4)console.log(x.tag,x.seed??x.s,x.ks,c.G.length,x.G.length,m);}
console.log(st,'largest rounding difference',worst.toExponential(1),'kinds tested',Object.keys(kinds).length);
