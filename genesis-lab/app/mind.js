// The app's own judgement. It proposes changes to the present law, scores what grows, moves on, learns which kinds of change pay, and leaves when it is bored.
// score = novelty - scatter: distance to the ten nearest forms (studied or already visited) minus how much the law differs from itself between two starts, the rule of the paper's evolution runs.
const KINDS=[...MUT,'cross'];
class Mind{
  constructor(o={}){this.r=o.rnd||new Rnd(Math.floor(Math.random()*4e9));this.mode=o.mode||'mind';this.ops=o.ops||{};this.mem=o.mem||[];this.elite=o.elite||[];this.bored=o.bored||0;this.step=o.step||0;for(const k of KINDS)this.ops[k]??=[0,0,0];} // tries, summed gain, summed gain squared
  // expected gain of a kind of change plus a bonus for the ones tried little
  worth(k){const[n,s]=this.ops[k];let N=0;for(const q of KINDS)N+=this.ops[q][0];return(s+.6)/(n+2)+.35*Math.sqrt(Math.log(2+N)/(1+n));}
  pick(){if(this.mode!=='mind')return this.r.pick(KINDS);const w=KINDS.map(k=>this.worth(k)**2),s=w.reduce((a,b)=>a+b,0);return this.r.pick(KINDS,w.map(x=>x/s));}
  static fits(g){return g.edges.length<=12&&g.tri.length<=6&&g.cells.some(c=>c.H0)&&compile(g).nI<=170;}
  propose(parent){const old=this.wide&&this.elite.length>2&&this.r.random()<.15,base=clone(old?this.elite[this.r.int(this.elite.length)]:parent);delete base._s;const p0=JSON.stringify(base);
    for(let i=0;i<40;i++){const kind=this.pick();let g;if(kind==='cross')g=crossover(base,genome(MAP.seed[this.r.int(MAP.n)]),this.r);else{const[h,,ok]=mutate(base,this.r,kind);if(!ok)continue;g=h;}fixSig(g);if(JSON.stringify(g)===p0||!Mind.fits(g))continue;return{g,kind,from:old?'before':'here'};}return{g:genome(33000000+this.r.int(400000000)),kind:'fresh',from:'here'};}
  // what one law is worth, from the features of its runs (null = came to rest)
  judge(F){if(F.some(f=>!f))return null;const Z=F.map(zscore),z=new Float32Array(37);for(const q of Z)for(let i=0;i<37;i++)z[i]+=q[i]/Z.length;let s=0;for(const q of Z)s+=zdist(q,z)**2;s=Math.sqrt(s/Z.length);const l=locate(z,this.mem),pub=locate(z);return{z,scatter:s,nov:l.nov,score:l.nov-s,pct:pub.pct,x:pub.x,y:pub.y,near:pub.near,known:pub.nov};}
  learn(kind,child,parent){const o=this.ops[kind];if(!o)return;const g=child&&parent?Math.max(0,Math.min(3,child.score-parent.score)):0;o[0]++;o[1]+=g;o[2]+=g*g;}
  // choose where to go. C: candidates {g,kind,j}. now: judgement of the present law
  choose(C,now){const L=C.filter(c=>c.j&&(!now||zdist(c.j.z,now.z)>1));if(!L.length)return null;if(this.mode==='drift')return L[this.r.int(L.length)];let b=L[0];for(const c of L)if(c.j.score>b.j.score)b=c;return b;}
  // moving on: remember the form, keep the best laws as ancestors, notice boredom
  moved(c,now){this.step++;this.mem.push(c.j.z);if(this.mem.length>700)this.mem.shift();if(now&&c.j.score<now.score-.15)this.bored++;else this.bored=Math.max(0,this.bored-1);this.elite.push(Object.assign(clone(c.g),{_s:c.j.score}));this.elite.sort((a,b)=>b._s-a._s);if(this.elite.length>12)this.elite.pop();}
  get wide(){return this.mode==='mind'||this.mode==='nolearn';}
  get restless(){return this.wide&&this.bored>=3;}
  // the studied law farthest from everywhere it has been, out of a random few hundred
  frontier(){let b=0,bd=-1;for(let q=0;q<300;q++){const i=this.r.int(MAP.n);let m=1e9;for(const z of this.mem){let d=0;for(let k=0;k<37;k++)d+=(MAP.Z[i*37+k]/31-z[k])**2;m=Math.min(m,d);}if(m>bd){bd=m;b=i;}}this.bored=0;return genome(MAP.seed[b]);}
}
if(typeof module!=='undefined')module.exports={Mind,KINDS};
