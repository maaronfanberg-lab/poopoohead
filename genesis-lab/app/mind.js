// The app's own judgement. It proposes changes to the present law, scores what grows, moves on, learns which kinds of change pay, and leaves when it is bored.
// score = novelty - scatter: distance to the ten nearest forms (studied or already visited) minus how much the law differs from itself between two starts, the rule of the paper's evolution runs.
const KINDS=[...MUT,'cross'];
// how often a kind of change gave the best child of its batch in 100 test journeys (41,461 children): where it starts from
const PRIOR={cross:.121,'cell+':.191,dimN:.124,coef:.187,'cell-':.147,edgeT:.14,lock:.162,comp:.122,'edge-':.122,'edge+':.141,'tri+':.117,twist:.108,mech:.101,breath:.119,regrow:.094,'tri-':.118,replace:.105,reindex:.101,memory:.07};
class Mind{
  constructor(o={}){this.r=o.rnd||new Rnd(Math.floor(Math.random()*4e9));this.mode=o.mode||'mind';this.ops=o.ops||{};this.mem=o.mem||[];this.elite=o.elite||[];this.bored=o.bored||0;this.step=o.step||0;for(const k of[...KINDS,'x1','x2','x3'])this.ops[k]??=[0,0];} // tries, summed gain, summed gain squared
  // chance that a kind of change gives the best child: its own record on top of what the tests taught, worth 40 tries
  worth(k){const[n,s]=this.ops[k];return(s+40*PRIOR[k])/(n+40);}
  // how many changes at once: its own record on top of an even start, worth 16 tries
  bold(m){const[n,s]=this.ops['x'+m];return(s+2)/(n+16);}
  get learns(){return this.mode==='mind'||this.mode==='bold';}
  draw(L,w){const s=w.reduce((a,b)=>a+b,0);return this.r.pick(L,w.map(x=>x/s));}
  pick(){return this.learns?this.draw(KINDS,KINDS.map(k=>this.worth(k)**2)):this.r.pick(KINDS);}
  static fits(g){return g.edges.length<=12&&g.tri.length<=6&&g.cells.some(c=>c.H0)&&compile(g).nI<=170;}
  propose(parent){const old=this.wide&&this.elite.length>2&&this.r.random()<.15,base=clone(old?this.elite[this.r.int(this.elite.length)]:parent);delete base._s;const p0=JSON.stringify(base);
    const m=this.mode==='bold'?this.draw([1,2,3],[1,2,3].map(k=>this.bold(k)**2)):1;
    for(let i=0;i<40;i++){let g=base;const kinds=[];for(let t=0;t<12&&kinds.length<m;t++){const k=this.pick();if(k==='cross')g=crossover(g,genome(MAP.seed[this.r.int(MAP.n)]),this.r);else{const[h,,ok]=mutate(g,this.r,k);if(!ok)continue;g=h;}kinds.push(k);}if(!kinds.length)continue;fixSig(g);if(JSON.stringify(g)===p0||!Mind.fits(g))continue;return{g,kind:kinds[0],kinds,from:old?'before':'here'};}return{g:genome(33000000+this.r.int(400000000)),kind:'fresh',kinds:[],from:'here'};}
  // what one law is worth, from the features of its runs (null = came to rest)
  judge(F){if(F.some(f=>!f))return null;const Z=F.map(zscore),z=new Float32Array(37);for(const q of Z)for(let i=0;i<37;i++)z[i]+=q[i]/Z.length;let s=0;for(const q of Z)s+=zdist(q,z)**2;s=Math.sqrt(s/Z.length);const l=locate(z,this.mem),pub=locate(z);return{z,scatter:s,nov:l.nov,score:l.nov-s,pct:pub.pct,x:pub.x,y:pub.y,near:pub.near,known:pub.nov};}
  // after a move: every kind of change in the batch had a try, those of the chosen child had a success
  learn(C,best){for(const c of C){const w=c===best?1:0,add=k=>{const o=this.ops[k];if(o){o[0]++;o[1]+=w;}};c.kinds.forEach(add);if(c.kinds.length)add('x'+c.kinds.length);}}
  // choose where to go. C: candidates {g,kind,j}. now: judgement of the present law
  choose(C,now){const L=C.filter(c=>c.j&&(!now||zdist(c.j.z,now.z)>1));if(!L.length)return null;if(this.mode==='drift')return L[this.r.int(L.length)];let b=L[0];for(const c of L)if(c.j.score>b.j.score)b=c;return b;}
  // moving on: remember the form, keep the best laws as ancestors, notice boredom
  moved(c,now){this.step++;this.mem.push(c.j.z);if(this.mem.length>700)this.mem.shift();if(now&&c.j.score<now.score-.15)this.bored++;else this.bored=Math.max(0,this.bored-1);this.elite.push(Object.assign(clone(c.g),{_s:c.j.score}));this.elite.sort((a,b)=>b._s-a._s);if(this.elite.length>12)this.elite.pop();}
  get wide(){return this.learns||this.mode==='nolearn';}
  get restless(){return this.wide&&this.bored>=3;}
  // the studied law farthest from everywhere it has been, out of a random few hundred
  frontier(){let b=0,bd=-1;for(let q=0;q<300;q++){const i=this.r.int(MAP.n);let m=1e9;for(const z of this.mem){let d=0;for(let k=0;k<37;k++)d+=(MAP.Z[i*37+k]/31-z[k])**2;m=Math.min(m,d);}if(m>bd){bd=m;b=i;}}this.bored=0;return genome(MAP.seed[b]);}
}
if(typeof module!=='undefined')module.exports={Mind,KINDS};
