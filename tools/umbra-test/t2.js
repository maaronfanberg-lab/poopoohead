const {run,rms,db,LIST,IX,sr,makeEngine}=require('./t.js');const fs=require('fs');
const PRE=new Function(fs.readFileSync(__dirname+'/presets.js','utf8')+';return PRESETS')();
const def={};LIST.forEach(p=>def[p.id]=p.def);
const chord=t=>[[0,'on',48],[.02,'on',55],[.04,'on',63],[t,'off',48],[t,'off',55],[t,'off',63]];
function wav(f,r){const n=r.L.length,b=Buffer.alloc(44+n*4);b.write('RIFF',0);b.writeUInt32LE(36+n*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(sr,24);b.writeUInt32LE(sr*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*4,40);for(let i=0;i<n;i++){b.writeInt16LE(Math.max(-1,Math.min(1,r.L[i]))*32767,44+i*4);b.writeInt16LE(Math.max(-1,Math.min(1,r.R[i]))*32767,46+i*4)}fs.writeFileSync(f,b)}
for(const [n,p] of PRE){const t=Date.now();const r=run({...def,...p},chord(8),14);const ms=Date.now()-t;let pk=0,c=0,jump=0;for(let i=1;i<r.L.length;i++){pk=Math.max(pk,Math.abs(r.L[i]),Math.abs(r.R[i]));c+=r.L[i]*r.R[i];jump=Math.max(jump,Math.abs(r.L[i]-r.L[i-1]))}
 const a=rms(r.L,0,14),b=rms(r.R,0,14);console.log(n.padEnd(18),'L',db(a).toFixed(1),'R',db(b).toFixed(1),'peak',pk.toFixed(2),'corr',(c/r.L.length/a/b).toFixed(2),'tail12s',db(rms(r.L,12,13)).toFixed(1),'jump',jump.toFixed(3),'cpu%',(ms/140).toFixed(1));wav('p_'+n.replace(/ /g,'_')+'.wav',r)}
