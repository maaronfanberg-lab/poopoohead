// sets each sound's patch level so all land at one loudness; writes presets.js
const{H,run,rms,db,sr,PRE}=require('./t1.js');const fs=require('fs');const NEW=new Function(fs.readFileSync('presets-src.js','utf8')+';return PRESETS')();
const look={'First Ember':'Anamorphic','Past the Horizon':'Nocturne','Glass Rain':'Crystal','Low Orbit':'Nocturne','Prime Bells':'Halo','Stutter Field':'Old print','Choir of Orbits':'Halo','Unstable Edge':'Rust','Dust and Copper':'Rust','Twin Suns':'Anamorphic'};
const all=[...NEW,...PRE.map(([n,p])=>[n,p,look[n]])];let kw; // K-weighting-like: 100 Hz high pass, then +4 dB above 1.5k
const K=x=>{let l=0,h=0,o=new Float32Array(x.length);const a=1-Math.exp(-2*Math.PI*60/sr),b=1-Math.exp(-2*Math.PI*1500/sr);for(let i=0;i<x.length;i++){l+=a*(x[i]-l);const y=x[i]-l;h+=b*(y-h);o[i]=y+.58*(y-h)}return o};
const loud=r=>{const a=K(r.L),b=K(r.R);let m=0;for(let t=.2;t<5.4;t+=.2){const q=Math.hypot(rms(a,t,t+.8),rms(b,t,t+.8))/Math.SQRT2;m=Math.max(m,q)}return db(m)};
const out=[];for(const[n,p,l]of all){for(const k in p)if(H.IX[k]==null)throw n+' no '+k;const low=/Bass|Gorilla|Low Orbit|Acid/.test(n),ev=p.cH||low?[[0,'on',low?33:48],[4,'off',low?33:48]]:[[0,'on',48],[.02,'on',55],[.04,'on',63],[4,'off',48],[4,'off',55],[4,'off',63]];
 let t=p.trim||1,r,g=0,it=0;do{r=run(H,{...p,trim:t},ev,6.5);g=-18.5-loud(r);t=Math.max(.05,Math.min(6,t*10**(g/20)));it++}while(Math.abs(g)>.4&&it<7);
 let pk=0,j=0,c=0;for(let i=1;i<r.L.length;i++){pk=Math.max(pk,Math.abs(r.L[i]),Math.abs(r.R[i]));c+=r.L[i]*r.R[i]}const st=c/r.L.length/rms(r.L,0,6.5)/rms(r.R,0,6.5);
 p.trim=+t.toFixed(2);out.push([n,p,l]);console.log(n.padEnd(20),'trim',p.trim,'loud',loud(r).toFixed(1),'peak',pk.toFixed(2),'corr',st.toFixed(2),'end',db(rms(r.L,6,6.5)).toFixed(0))}
fs.writeFileSync('presets.js','const PRESETS=[\n'+out.map(([n,p,l])=>`['${n}',{${Object.entries(p).map(([k,v])=>k+':'+v).join(',')}},'${l}']`).join(',\n')+'\n];\n');
