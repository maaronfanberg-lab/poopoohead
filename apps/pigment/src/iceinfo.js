const fs=require('fs');const h=fs.readFileSync('/home/claude/pig/ice.html','utf8');
const i=h.indexOf('const J={');const line=h.slice(i+8,h.indexOf('\n',i));let s=line.trim();s=s.replace(/;\s*$/,'');const J=JSON.parse(s);
for(const q of J.src)console.log(q.n,q.k,q.r,q.b,(Buffer.from(q.s,'base64').length/2/q.r).toFixed(2)+'s');
console.log(Object.keys(J),J.air&&Object.keys(J.air),J.air&&(Buffer.from(J.air.s,'base64').length/2/J.air.r));
fs.writeFileSync('/home/claude/pig/ice.json',JSON.stringify(J));
