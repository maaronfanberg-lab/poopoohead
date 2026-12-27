const X=require('./run.js'),{SCH,PAT,Core}=X;PAT.init(X.lib());const lib=X.lib().map(h=>h.d);let sd=+process.argv[2]||5;const R=()=>{sd=Math.imul(sd,1664525)+1013904223|0;return(sd>>>0)/4294967296};const found={};
const nan=a=>{for(const x of a)if(x!==x||Math.abs(x)>1e6)return true;return false};
for(let t=0;t<40;t++){const S=PAT.surprise(R);const c=new Core(48000,S,lib);c.start();const l=new Float32Array(128),r=new Float32Array(128);let hit=null;
 const names=[...Array(15).keys()].map(i=>'I'+i);for(const I of c.ins){const f=I.render.bind(I);I.render=n=>{f(n);if(!hit&&(nan(c.tL.subarray(0,n))||nan(c.tmp.subarray(0,n))))hit='I'+I.i+' '+JSON.stringify({mode:I.M.S.mode,smp:X.lib()[I.M.S.smp]&&X.lib()[I.M.S.smp].n})+' '+I.M.defs.map((d,j)=>d.k+'='+(+I.M.ph[j]).toPrecision(3)).join(' ')}}
 for(const k in c.fx){const F=c.fx[k],f=F.run.bind(F);F.run=(a,b,n)=>{const was=nan(a.subarray(0,n));f(a,b,n);if(!hit&&!was&&(nan(a.subarray(0,n))))hit=k+' '+F.M.defs.map((d,j)=>d.k+'='+(+F.M.ph[j]).toPrecision(3)).join(' ')}}
 for(const[k,o]of[['dl1',c.dl1],['dl2',c.dl2],['rv',c.rv]]){const f=o.run.bind(o);o.run=(a,b,n,x,y)=>{const z=f(a,b,n,x,y);if(!hit&&z&&nan(x.subarray(0,n)))hit=k;return z}}
 for(let i=0;i<3750&&!hit;i++)c.process(l,r,128);if(hit)console.log(t,hit.slice(0,420))}
