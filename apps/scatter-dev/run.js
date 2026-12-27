// test loader: same concatenation the page uses
const fs=require('fs');const src=['schema.js','lib.js','core.js','patterns.js'].map(f=>fs.readFileSync(__dirname+'/'+f,'utf8').replace(/if\(typeof module.*\n/g,'')).join('\n');
const X=new Function(src+';return{SCH,SLIB,Core,Dice,LIVE,Mod,PAT}')();
X.sr=48000;let L=null;X.lib=()=>L||(L=X.SLIB.build(48000));
X.render=(S,sec,f,mic)=>{const c=new X.Core(X.sr,JSON.parse(JSON.stringify(S)),X.lib().map(h=>h.d));const n=Math.ceil(sec*X.sr/128)*128,l=new Float32Array(n),r=new Float32Array(n);f&&f(c);c.start();c.noteLog=[];const a=new Float32Array(128),b=new Float32Array(128);for(let i=0;i<n;i+=128){c.ms.gr=1;if(mic)c.process(a,b,128,mic.subarray(i,i+128),mic.subarray(i,i+128));else c.process(a,b,128);(c.grs||(c.grs=[])).push(c.ms.gr);l.set(a,i);r.set(b,i)}return{l,r,c}};
module.exports=X;
