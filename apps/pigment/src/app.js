{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],EC=['#5b8cff','#ff5a40','#ffce2e','#46d3bd'],EN=['Blue','Red','Yellow','Sea green'];
const el=(t,a,...k)=>{const n=document.createElement(t);for(const x in a||{}){if(x==='on')n.addEventListener('click',a.on);else if(x==='text')n.textContent=a.text;else if(x==='cls')n.className=a.cls;else n.setAttribute(x,a[x])}n.append(...k);return n};
let P,ctx=null,node=null,tab='Play',em=0,mode='Toggle',hold=true,busy='',msg='',selT=0,rec=0,starting=false;
const held=new Map(),T=Array.from({length:8},()=>null),live=[];let st={ng:0,load:0,voices:0,tp:0,rp:0,mod:null},ci=0,saves=[],hist=[],lastJ='';
const ls=(k,v)=>{try{if(v===undefined)return JSON.parse(localStorage.getItem('pigment.'+k));localStorage.setItem('pigment.'+k,JSON.stringify(v))}catch(e){return null}};
// ---------- threads ----------
const wk=new Worker(URL.createObjectURL(new Blob([$('#dsp').textContent,$('#tk').textContent,$('#wk').textContent],{type:'text/javascript'})));let wid=0;const wait={};
wk.onmessage=({data:m})=>{const w=wait[m.id];delete wait[m.id];if(w)m.err?w[1](new Error(m.err)):w[0](m)};
const ask=(m,tx)=>new Promise((a,b)=>{m.id=++wid;wait[m.id]=[a,b];wk.postMessage(m,tx||[])});
const send=(m,tx)=>node&&node.port.postMessage(m,tx||[]);
const say=t=>{busy=t;title()};
// ---------- sounds ----------
const OC=window.OfflineAudioContext||window.webkitOfflineAudioContext;
async function decode(ab){const c=new OC(2,1,48000),b=await new Promise((r,j)=>{const p=c.decodeAudioData(ab,r,j);if(p&&p.then)p.then(r,j)});const L=b.getChannelData(0).slice(),R=b.numberOfChannels>1?b.getChannelData(1).slice():L.slice();return{L,R}}
const lib={};async function factory(set,i){const u=set==='groove'?'audio/groove.mp3':'audio/'+set+i+'.mp3';const r=await fetch(u);if(!r.ok)throw new Error('sound '+u);return decode(await r.arrayBuffer())}
async function setTrack(i,a,name,own){const t=T[i]={L:a.L,R:a.R,name,own:own||0,pk:null};t.pk=peaks(t.L,t.R,256);bgDirty=true;await pushTrack(i);if(T[i]===t&&tab==='Tracks')draw()}
async function pushTrack(i){const t=T[i];if(!t||!node)return;const L=t.L.slice(),R=t.R.slice(),r=await ask({c:'mips',L,R},[L.buffer,R.buffer]);if(T[i]!==t)return;const s=new Set();r.lv.forEach(l=>l.forEach(x=>s.add(x.buffer)));send({track:{i,n:t.L.length,sr:48000,lv:r.lv}},[...s])}
function peaks(L,R,n){const o=new Float32Array(n),q=L.length/n;let m=1e-6;for(let i=0;i<n;i++){let p=0;for(let k=i*q|0,e=(i+1)*q|0;k<e;k+=7)p=Math.max(p,Math.abs(L[k]),Math.abs(R[k]));o[i]=p;m=Math.max(m,p)}for(let i=0;i<n;i++)o[i]=Math.sqrt(o[i]/m);return o}
let loadTok=0;async function loadSet(set){const k=++loadTok;say('Loading sounds');try{
    if(set==='groove'){const a=await factory(set);if(k!==loadTok)return;const q=144000;await Promise.all(T.map((_,i)=>setTrack(i,{L:a.L.slice(i*q,i*q+q),R:a.R.slice(i*q,i*q+q)},SETS.groove[2][i])))}
    else await Promise.all(T.map(async(_,i)=>{const a=await factory(set,i);if(k===loadTok)await setTrack(i,a,SETS[set][2][i])}));
    if(k===loadTok)say('')}catch(e){if(k===loadTok)say('Could not load the sounds. Check the connection.')}}
// ---------- own audio is kept on this device with a saved canvas ----------
const idb=()=>new Promise((r,j)=>{const q=indexedDB.open('pigment',1);q.onupgradeneeded=()=>q.result.createObjectStore('a');q.onsuccess=()=>r(q.result);q.onerror=j});
async function put(k,v){const d=await idb();return new Promise((r,j)=>{const t=d.transaction('a','readwrite');v?t.objectStore('a').put(v,k):t.objectStore('a').delete(k);t.oncomplete=r;t.onerror=t.onabort=j})}
async function get(k){const d=await idb();return new Promise((r,j)=>{const q=d.transaction('a').objectStore('a').get(k);q.onsuccess=()=>r(q.result);q.onerror=j})}
const i16=x=>Int16Array.from(x,v=>Math.max(-1,Math.min(1,v))*32767),f32=x=>Float32Array.from(x,v=>v/32767);
// ---------- patch ----------
const all=()=>[...CANVASES.map(c=>c.n),...saves.map(s=>s.name)];
function push(cells){if(node){send({patch:P});if(cells)send({cells:P.cells})}clearTimeout(push.t);push.t=setTimeout(()=>{const j=JSON.stringify(P);if(j!==lastJ){if(lastJ)hist.push(lastJ);if(hist.length>40)hist.shift();lastJ=j;ls('last',{p:P,i:ci});$('#un').disabled=!hist.length}},350)}
async function use(p,fresh,i){const old=P;P=p;if(!old||fresh||old.set!==p.set||p.own||old.own){const s=p.set;loadSet(s).then(async()=>{if(p.own)for(const t of p.own)try{const a=await get(p.id+'/'+t);if(a&&P===p)await setTrack(t,{L:f32(a.L),R:f32(a.R)},a.name,1)}catch(e){}})}
  if(i!==undefined)ci=i;push(true);keys();title();draw();bgDirty=true;if(i!==undefined&&ctx){allOff();P.notes.forEach(n=>on('k'+n,n))}}
const step=d=>{const n=all().length;const i=(ci+d+n)%n;use(i<CANVASES.length?build(CANVASES[i]):Object.assign(defPatch(),JSON.parse(JSON.stringify(saves[i-CANVASES.length]))),false,i)};
async function save(){const own=[];const p=JSON.parse(JSON.stringify(P));let k=1;while(all().includes('Mine '+k))k++;p.name='Mine '+k;p.id='c'+Date.now();p.notes=[...held.values()].map(h=>h.n).slice(0,6);if(!p.notes.length)p.notes=P.notes;
  try{for(let i=0;i<8;i++)if(T[i]&&T[i].own){await put(p.id+'/'+i,{L:i16(T[i].L),R:i16(T[i].R),name:T[i].name});own.push(i)}}catch(e){say('This device would not store the recordings');setTimeout(()=>say(''),3500)}
  p.own=own.length?own:0;saves.push(p);ls('saves',saves);P=JSON.parse(JSON.stringify(p));ci=all().length-1;lastJ='';push();title();if(tab==='Play')draw()}
function title(){$('#nm b').textContent=P?P.name:'Pigment';$('#nm span').textContent=busy||msg||(P?(T.every(t=>t&&t.own)?'Your sound':SETS[P.set][0]+(T.some(t=>t&&t.own)?' + yours':'')):'')}
// ---------- audio ----------
async function start(){if(ctx||starting)return;starting=true;$('#go').textContent='One moment';
  try{try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
    const u=$('#unlock');{const n=800,b=new Uint8Array(44+n),d=new DataView(b.buffer);const w=(o,s)=>[...s].forEach((c,i)=>b[o+i]=c.charCodeAt(0));w(0,'RIFF');d.setUint32(4,36+n,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,8000,true);d.setUint32(28,8000,true);d.setUint16(32,1,true);d.setUint16(34,8,true);w(36,'data');d.setUint32(40,n,true);b.fill(128,44);u.src=URL.createObjectURL(new Blob([b],{type:'audio/wav'}));u.play().catch(()=>{})}
    const AC=window.AudioContext||window.webkitAudioContext;let c;try{c=new AC({latencyHint:'interactive',sampleRate:48000})}catch(e){c=new AC()}c.resume();
    await c.audioWorklet.addModule(URL.createObjectURL(new Blob([$('#dsp').textContent,$('#wl').textContent],{type:'text/javascript'})));
    node=new AudioWorkletNode(c,'pigment',{numberOfInputs:0,numberOfOutputs:1,outputChannelCount:[2]});node.connect(c.destination);node.port.onmessage=heard;node.onprocessorerror=()=>say('The sound engine stopped. Reload to restart it.');ctx=c;
    push(true);$('#go').hidden=true;if(held.size)for(const[id,h]of held)on(id,h.n);else P.notes.forEach(n=>on('k'+n,n));await Promise.all(T.map((_,i)=>pushTrack(i)));
    c.onstatechange=()=>{if(c.state!=='running'&&document.visibilityState==='visible'){$('#go').hidden=false;$('#go').textContent='Tap to resume'}else $('#go').hidden=true}
  }catch(e){starting=false;ctx=null;node=null;$('#go').textContent='Sound could not start. Tap to try again'}}
$('#go').onclick=()=>{if(ctx){ctx.resume();$('#unlock').play().catch(()=>{});$('#go').hidden=true}else start()};
document.addEventListener('visibilitychange',()=>{if(ctx&&document.visibilityState==='visible'&&ctx.state!=='running')ctx.resume().catch(()=>{})});
function heard({data:m}){if(m.st)st=m.st;if(m.rec){gotRec(m.rec);return}if(m.ev){const now=performance.now();for(let i=0;i<m.ev.length;i+=6){if(live.length>260)live.shift();live.push({x:m.ev[i],y:m.ev[i+1],s:m.ev[i+2],d:Math.max(60,m.ev[i+3]*1000),e:Math.abs(m.ev[i+4])-1,r:m.ev[i+4]<0,a:m.ev[i+5],t:now,o:Math.random()-.5})}}}
// ---------- keyboard ----------
const NN='C C♯ D E♭ E F F♯ G A♭ A B♭ B'.split(' ');
const noteAt=i=>{const s=P.scale,k=s.length;return P.base+12*Math.floor(i/k)+s[i%k]};
function on(id,n){held.set(id,{n});send({on:[id,n,.85]});lit()}function off(id){held.delete(id);send({off:id});lit()}
function allOff(){held.clear();send({panic:1});lit()}
function lit(){$$('#kb div').forEach(d=>d.classList.toggle('d',[...held.values()].some(h=>h.n===+d.dataset.n)))}
function keys(){const kb=$('#kb');kb.replaceChildren();for(let r=1;r>=0;r--)for(let i=0;i<8;i++){const n=noteAt(r*8+i);kb.append(el('div',{'data-n':n,cls:((n-P.base)%12+12)%12?'':'r',role:'button',tabindex:0,'aria-label':NN[((n%12)+12)%12]+(Math.floor(n/12)-1),text:NN[((n%12)+12)%12]+(((n-P.base)%12+12)%12?'':Math.floor(n/12)-1)}))}lit()}
{const kb=$('#kb'),pt=new Map(),hit=e=>{const d=document.elementFromPoint(e.clientX,e.clientY);return d&&d.parentNode===kb?+d.dataset.n:null};
  kb.addEventListener('pointerdown',e=>{e.preventDefault();const n=hit(e);if(n===null)return;if(!ctx)start();const id='k'+n;if(hold){held.has(id)?off(id):on(id,n)}else{pt.set(e.pointerId,id);on(id,n)}});
  kb.addEventListener('pointermove',e=>{if(!pt.has(e.pointerId))return;const n=hit(e),o=pt.get(e.pointerId);if(n!==null&&'k'+n!==o){off(o);pt.set(e.pointerId,'k'+n);on('k'+n,n)}});
  const up=e=>{const o=pt.get(e.pointerId);if(o){pt.delete(e.pointerId);off(o)}};window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up);
  kb.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();const n=+e.target.dataset.n,id='k'+n;held.has(id)?off(id):on(id,n)}})}
$('#hold').onclick=()=>{hold=!hold;$('#hold').setAttribute('aria-pressed',hold);if(!hold)allOff()};
// ---------- canvas ----------
const cv=$('#cv'),g=cv.getContext('2d');let W=0,H=0,bg=null,bgDirty=true;
{const pt=new Map();const cell=e=>{const r=cv.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)/r.width*8),y=Math.floor((e.clientY-r.top)/r.height*8);return x<0||y<0||x>7||y>7?-1:y*8+x};let latched=false;
  const set=(c,v)=>{if(P.cells[c]!==v){P.cells[c]=v;push(true)}};
  cv.addEventListener('pointerdown',e=>{e.preventDefault();const c=cell(e);if(c<0)return;try{cv.setPointerCapture(e.pointerId)}catch(x){}const v=em+1;
    if(mode==='Touch'){pt.set(e.pointerId,{c,was:P.cells[c]});set(c,v)}
    else if(mode==='Latch'){if(!pt.size)P.cells=P.cells.map(x=>x===v?0:x);pt.set(e.pointerId,{c});P.cells[c]=v;push(true)}
    else{const rm=P.cells[c]===v;pt.set(e.pointerId,{c,rm});set(c,rm?0:v)}});
  cv.addEventListener('pointermove',e=>{const p=pt.get(e.pointerId);if(!p)return;const c=cell(e);if(c<0||c===p.c)return;
    if(mode==='Touch'){const o=p.c;P.cells[o]=p.was;p.was=P.cells[c];p.c=c;P.cells[c]=em+1;push(true)}else if(mode==='Latch'){P.cells[p.c]=0;p.c=c;P.cells[c]=em+1;push(true)}else{p.c=c;set(c,p.rm?(P.cells[c]===em+1?0:P.cells[c]):em+1)}});
  const up=e=>{const p=pt.get(e.pointerId);if(!p)return;pt.delete(e.pointerId);if(mode==='Touch')set(p.c,p.was)};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up)}
function paintBg(){bgDirty=false;const d=Math.min(2,devicePixelRatio||1);W=cv.clientWidth;H=cv.clientHeight;cv.width=W*d;cv.height=H*d;bg=document.createElement('canvas');bg.width=W*d;bg.height=H*d;const b=bg.getContext('2d');b.scale(d,d);g.setTransform(d,0,0,d,0,0);const cw=W/8,chh=H/8;
  for(let i=0;i<8;i++){const t=T[i];b.fillStyle=i%2?'#12141a':'#0f1116';b.fillRect(i*cw,0,cw,H);if(!t)continue;b.fillStyle=t.own?'#6d675a':'#454a59';b.beginPath();const n=t.pk.length;b.moveTo((i+.5)*cw,0);for(let k=0;k<n;k++)b.lineTo((i+.5+.44*t.pk[k])*cw,(k+.5)/n*H);b.lineTo((i+.5)*cw,H);for(let k=n-1;k>=0;k--)b.lineTo((i+.5-.44*t.pk[k])*cw,(k+.5)/n*H);b.fill()}
  b.strokeStyle='#0b0c10';b.lineWidth=2;for(let i=1;i<8;i++){b.beginPath();b.moveTo(0,i*chh);b.lineTo(W,i*chh);b.moveTo(i*cw,0);b.lineTo(i*cw,H);b.stroke()}}
new ResizeObserver(()=>{bgDirty=true}).observe(cv);
let arm=false,mpage=0,act=0;
function addLane(k,e){let i=P.lanes.findIndex(l=>l.t===k&&l.e===e);if(i<0){if(P.lanes.length>=12)return;const l=mkLane(P,k,e);l.d=tidy(GEN[FILL[Math.random()*3|0]](P.lb*4,seeded(Date.now())));P.lanes.push(l);i=P.lanes.length-1}act=i;push()}
const lname=l=>LD(l.t)[1]+(l.t.startsWith('dl')?' (delay)':l.t.startsWith('rv')?' (reverb)':l.t.startsWith('ch')?' (chorus)':l.t.startsWith('pt')?' (patina)':LEM(l.t)?(l.e===4?', all':', '+EN[l.e].toLowerCase()):'');
const lcol=l=>LEM(l.t)&&l.e<4?EC[l.e]:'#f4f1e8';
function drawLane(c,l,i){const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;if(c.width!==Math.round(w*d)||c.height!==Math.round(h*d)){c.width=Math.round(w*d);c.height=Math.round(h*d)}const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);const n=P.lb,Y=v=>h-5-(h-10)*v;
  x.fillStyle='#23262f';for(let b=1;b<n;b++)x.fillRect(b*w/n,0,1,h);const path=()=>{x.beginPath();l.d.forEach((q,k)=>{const e=l.d[k+1]||[1,l.d[0][1]],a=q[0]*w,z=e[0]*w;k?x.lineTo(a,Y(q[1])):x.moveTo(a,Y(q[1]));if(q[2]===9)x.lineTo(z,Y(q[1]));else if(q[2])for(let s=1;s<=8;s++){const u=s/8,f=q[2]>0?Math.pow(u,1+q[2]*3):1-Math.pow(1-u,1-q[2]*3);x.lineTo(a+(z-a)*u,Y(q[1]+(e[1]-q[1])*f))}else x.lineTo(z,Y(e[1]))})};
  const C=lcol(l);path();x.lineTo(w,h);x.lineTo(0,h);x.fillStyle=C;x.globalAlpha=.18;x.fill();path();x.globalAlpha=1;x.strokeStyle=C;x.lineWidth=1.6;x.stroke();if(i===act&&l.d.length<70){x.fillStyle=C;l.d.forEach(q=>{x.beginPath();x.arc(q[0]*w,Y(q[1]),2.6,0,7);x.fill()})}
  x.font='500 14px Jost,system-ui';x.lineWidth=4;x.strokeStyle='#0b0c10';x.strokeText(lname(l),8,17);x.fillStyle='#f4f1e8';x.fillText(lname(l),8,17);
  if(l.on&&st.lx&&st.lx[i]!==undefined){const px=st.lx[i]*w;x.fillStyle='#f4f1e8';x.globalAlpha=.5;x.fillRect(px,0,1,h);x.globalAlpha=1;x.beginPath();x.arc(px,Y(st.ly[i]),4.5,0,7);x.fill()}}
const five=(...k)=>{const b=bt(...k);b.className='bt five';return b};
function curvesPage(p){act=Math.max(0,Math.min(act,P.lanes.length-1));const run=n=>()=>{if(!P.lanes.length)autoMap(P,Date.now());if(['Bloom','Prism'].includes(n)&&P.lanes[act].d.length<2)motion(P,'Chaos',Date.now(),act);motion(P,n,Date.now(),act);push();draw()};
  p.append(bt(B('Map for me',()=>{autoMap(P,Date.now());const n=P.lanes.filter(l=>l.d.length<2);n.forEach(l=>l.d=tidy(GEN[FILL[Math.random()*3|0]](P.lb*4,seeded(Math.random()*1e9))));push();draw()}),B(arm?'Tap any control name':'Map by touch',()=>{arm=!arm;draw()},arm)));
  p.append(five(...['Chaos','Neuro','Steps','Mirror','Drift'].map(n=>B(n,run(n)))),five(...['Bloom','Prism','Mutate','Shuffle'].map(n=>B(n,run(n)))));
  const more=document.createDocumentFragment();P.lanes.forEach((l,i)=>{const c=el('canvas',{role:'img','aria-label':lname(l)+' curve',tabindex:0});c.addEventListener('click',e=>{if(i!==act){act=i;draw();return}const q=c.getBoundingClientRect(),n=P.lb*4,g=Math.min(n*2,64),x=Math.min(g-1,Math.max(0,Math.round((e.clientX-q.left)/q.width*g)))/g,y=r3(1-(e.clientY-q.top-5)/(q.height-10));let k=-1,bd=.6/g;l.d.forEach((z,j)=>{const a=Math.abs(z[0]-x);if(a<bd){bd=a;k=j}});if(k>=0)l.d[k]=[l.d[k][0],y,l.d[k][2]];else{let m=0;l.d.forEach((z,j)=>{if(z[0]<x)m=j});l.d.push([x,y,l.d[m][2]])}l.d=tidy(l.d);push()});
    const lk=B(l.lock?'Locked':'Lock',()=>{l.lock=l.lock?0:1;push();draw()},l.lock);const s=el('div',{cls:'ln'+(i===act?' s':'')+(l.on?'':' x')},c,lk);p.append(s);
    if(i===act){const p=more,k=LD(l.t),sh=(o,t)=>{const r=row([o,t,0,1,'lin',.5,'%'],l);const b=r.querySelector('b'),f=()=>b.textContent=fmt(k,den(k,l[o]));f();r.addEventListener('click',()=>setTimeout(f));return r};
      p.append(sh('lo','Lowest'),sh('hi','Highest'),two('Speed',pick('Lane speed',[[.25,'Quarter'],[.5,'Half'],[1,'Normal'],[2,'Double'],[4,'Four times']],l.r,v=>{l.r=+v;push()})),two('Shape',pick('Shape',[['','Choose one'],...SHAPES.map(x=>[x,x])],'',v=>{if(v){l.d=tidy(GEN[v](P.lb*4,seeded(Date.now())));push()}})),bt(...(l.t==='tune'?[B('Keep to the scale',()=>{P.lq=P.lq?0:1;push();draw()},P.lq)]:[]),B('Flip',()=>{l.d=flip(l.d);push()}),B(l.on?'Pause':'Run',()=>{l.on=l.on?0:1;push();draw()}),B('Remove',()=>{P.lanes.splice(i,1);push();draw()})))}});
  if(P.lanes.length)p.append(h2(lname(P.lanes[act])),more);p.append(h2('All lanes'),two('Bars',pick('Bars',[2,4,8,16,32].map(b=>[b,b]),P.lb,v=>{P.lb=+v;push()})));if(P.lanes.length)p.append(row(['ld','Depth',0,1,'lin',1,'%'],P),row(['ls','Smooth',0,1,'lin',0,'%'],P),row(['lm','Bloom spread',0,1,'lin',.5,'%'],P),row(['bpm','Tempo',30,220,'int',80,'bpm'],P),bt(B('Unlock all',()=>{P.lanes.forEach(l=>l.lock=0);push();draw()}),B('Clear lanes',()=>{P.lanes=[];push();draw()})))}
function frame(now){requestAnimationFrame(frame);if(document.hidden||!P)return;
  if(tab==='Motion'&&!mpage)$$('.ln canvas').forEach((c,i)=>P.lanes[i]&&drawLane(c,P.lanes[i],i));if(tab==='Motion'&&mpage&&st.mod)$$('.mm').forEach((n,i)=>{const v=st.mod[i]||0;n.style.left=(50+50*Math.max(-1,Math.min(1,v)))+'%'});
  if(tab==='Takes')clock();if(tab==='Tracks'&&rec){const n=$('#rs');if(n)n.textContent='Stop, '+st.rp.toFixed(1)+' s'}
  if(bgDirty||!bg)paintBg();if(!W)return;g.globalCompositeOperation='source-over';g.globalAlpha=1;g.drawImage(bg,0,0,W,H);const cw=W/8,ch=H/8,R=Math.min(cw,ch);
  for(let c=0;c<64;c++){const e=P.cells[c];if(!e)continue;const x=((c&7)+.5)*cw,y=((c>>3)+.5)*ch,v=P.em[e-1].vol,r=R*(.26+.3*v);g.fillStyle=EC[e-1];g.globalAlpha=.3;g.beginPath();g.arc(x,y,r*1.25,0,7);g.fill();g.globalAlpha=1;g.beginPath();g.arc(x,y,r*.62,0,7);g.fill()}
  g.globalCompositeOperation='lighter';
  for(let i=live.length-1;i>=0;i--){const q=live[i],f=Math.max(0,(now-q.t)/q.d);if(f>=1){live.splice(i,1);continue}const E=P.em[q.e],A=Math.max(.02,E.shp*(.5+.5*E.tilt)),B=Math.max(.02,E.shp*(.5-.5*E.tilt)),w=f<A?f/A:f>1-B?(1-f)/B:1,y=(q.y+q.s*(q.r?1-f:f))*ch,x=(q.x+.5+q.o*.75*(.25+E.pan*.75))*cw;
    g.fillStyle=EC[q.e];g.globalAlpha=.75*w;g.beginPath();g.arc(x,y,R*(.05+.2*Math.min(1,Math.sqrt(q.a)))*(.6+.4*w),0,7);g.fill()}}
requestAnimationFrame(frame);
// ---------- controls: tap the bar, or use − and +. Nothing grabs a scroll ----------
function fmt(d,v){const u=d[6];if(u==='%')return Math.round(v*100)+'%';if(u==='Hz')return v>=1000?(v/1000).toFixed(1)+' kHz':(v<10?v.toFixed(2):Math.round(v))+' Hz';if(u==='s')return v<1?Math.round(v*1000)+' ms':v.toFixed(1)+' s';const s=d[4]==='int'?String(Math.round(v)):Math.abs(v)<1?v.toFixed(2):v.toFixed(1);return(d[2]<0&&v>0?'+':'')+s+(u?' '+u:'')}
function rep(b,f){let t,i,x=0,y=0,r=false;const s=()=>{clearTimeout(t);clearInterval(i)};b.addEventListener('pointerdown',e=>{x=e.clientX;y=e.clientY;r=false;s();t=setTimeout(()=>{r=true;i=setInterval(f,80)},450)});b.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>10)s()});for(const k of['pointerup','pointercancel','pointerleave'])b.addEventListener(k,s);b.addEventListener('click',()=>{if(r){r=false;return}f()});b.addEventListener('contextmenu',e=>e.preventDefault())}
function row(d,o,fn,off){const r=el('div',{cls:'row'+(off?' off':'')}),i=el('i'),b=el('b'),t=el('div',{cls:'tr',role:'slider',tabindex:0,'aria-label':d[1],id:'s-'+d[0]}),bi=d[2]<0;if(bi)t.append(el('u'));t.append(i,b);
  const up=()=>{const x=nrm(d,o[d[0]]);if(bi){i.style.left=Math.min(50,x*100)+'%';i.style.width=Math.abs(x-.5)*100+'%'}else i.style.width=x*100+'%';b.textContent=fmt(d,o[d[0]]);t.setAttribute('aria-valuetext',b.textContent);t.setAttribute('aria-valuenow',Math.round(x*100))};
  const set=v=>{o[d[0]]=Math.max(d[2],Math.min(d[3],d[4]==='int'?Math.round(v):v));up();(fn||push)()};const st=s=>{const v=o[d[0]];if(d[4]==='int')set(v+s);else if(bi&&d[3]>2)set(Math.round((v+s*(d[3]>20?1:.25))*100)/100);else set(den(d,Math.round((nrm(d,v)+s*.02)*200)/200))};
  t.addEventListener('click',e=>{const q=t.getBoundingClientRect();let x=(e.clientX-q.left-4)/(q.width-8);if(bi&&Math.abs(x-.5)<.04)x=.5;set(den(d,x))});t.addEventListener('keydown',e=>{const s={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(s){e.preventDefault();st(s)}});
  const a=el('button',{text:'−','aria-label':d[1]+' down'}),c=el('button',{text:'+','aria-label':d[1]+' up'});rep(a,()=>st(-1));rep(c,()=>st(1));up();const lane=P.lanes.some(l=>l.t===d[0]&&(LEM(d[0])?o===P.em[em]&&(l.e===4||l.e===em):o===P.v||o===P.fx));r.append(el('span',{text:d[1]+(lane?' ∿':'')}),a,t,c);if(LT.includes(d[0])&&(o===P.em[em]||o===P.v||o===P.fx))r.firstChild.addEventListener('click',()=>{if(!arm)return;addLane(d[0],LEM(d[0])?em:4);msg=d[1]+' is mapped';title();setTimeout(()=>{msg='';title()},1500)});return r}
const bt=(...k)=>el('div',{cls:'bt'},...k),B=(t,f,on)=>{const b=el('button',{text:t,on:f});if(on!==undefined)b.setAttribute('aria-pressed',!!on);return b},h2=t=>el('h2',{text:t});
function pick(label,opts,val,f){const s=el('select',{cls:'sel2','aria-label':label});opts.forEach(([v,t])=>{const o=el('option',{value:v,text:t});if(String(v)===String(val))o.selected=true;s.append(o)});s.addEventListener('change',()=>f(s.value));return s}
const two=(t,n)=>el('div',{cls:'two'},el('span',{text:t}),n);
const D=k=>EMP.find(d=>d[0]===k),VD=k=>VP.find(d=>d[0]===k);
// ---------- pages ----------
const PAGES={
Play(p){p.append(bt(B('Surprise me',surprise),B('Clear color',()=>{P.cells=P.cells.map(x=>x===em+1?0:x);push(true)}),B('Clear all',()=>{P.cells=P.cells.map(()=>0);push(true)}),...(P.id?[B('Delete '+P.name,del)]:[])))},
Grains(p){const E=P.em[em],e=k=>row(D(k),E),t=(k,n)=>B(n,()=>{E[k]=E[k]?0:1;push();draw()},E[k]);
  p.append(h2(EN[em]+' grains'),bt(...[['Pad',PAD],['Rhythm',RHY],['Scatter',SCA]].map(([n,q])=>B(n,()=>{Object.assign(E,q);push();draw()})),B('Copy to all',()=>{P.em=P.em.map(()=>({...E}));push();msg='Copied to every color';title();setTimeout(()=>{msg='';title()},1500)})),
    e('vol'),e('len'),row(D('den'),E,null,E.sync),e('jit'),h2('Where they come from'),e('spx'),e('spy'),e('rx'),e('ry'),bt(t('align','Start on cell edges')),
    h2('Pitch'),e('tune'),e('det'),e('ts'),two('Spread to',pick('Spread to',[[0,'Anything'],[1,'Fifths'],[2,'Octaves'],[3,'Fifths and octaves'],[4,'The scale']],E.snap,v=>{E.snap=+v;push()})),
    h2('Shape'),e('shp'),e('tilt'),e('pan'),e('skip'),e('rev'),bt(t('atk','Sharp first grain')),
    h2('Clock'),bt(B('Free',()=>{E.sync=0;push();draw()},!E.sync),B('In time',()=>{E.sync=1;push();draw()},E.sync)));
  if(E.sync)p.append(two('Every',pick('Every',DIVS.map((d,i)=>[i,d[0]]),E.div,v=>{E.div=+v;push()})),e('ek'),e('en'),e('er'),row(['bpm','Tempo',30,220,'int',80,'bpm'],P));
  p.append(h2('Tone and sends'),e('tc'),e('tw'),e('filt'),e('send'),e('fin'),e('fout'))},
Voice(p){const v=k=>row(VD(k),P.v);p.append(h2('Envelope'),v('a'),v('d'),v('s'),v('r'),h2('Filter'),two('Type',pick('Filter type',FTYPES.map((t,i)=>[i,t]),P.v.type,x=>{P.v.type=+x;push()})),v('cut'),v('res'),v('key'),h2('Keyboard'),two('Scale',pick('Scale',Object.keys(SCALES).map(k=>[k,k]),P.sc,x=>{P.sc=x;P.scale=SCALES[x];allOff();keys();push()})),row(['base','Lowest key',24,72,'int',48,''],P,()=>{allOff();P.root=P.base%12;keys();push()}),row(['bpm','Tempo',30,220,'int',80,'bpm'],P),v('master'))},
Motion(p){p.append(bt(B('Curves',()=>{mpage=0;draw()},!mpage),B('Modulators',()=>{mpage=1;draw()},mpage)));if(!mpage)return curvesPage(p);const tg=[['cut','Filter cutoff'],['res','Filter emphasis'],...MODT.map(k=>[k,D(k)[1]]),['nsz','Size of next motion'],['nsp','Speed of next motion']];
  P.mods.forEach((m,i)=>{const s=el('section',{});const dot=el('div',{cls:'tr',style:'height:10px;margin:4px 0'},el('u',{cls:'mm'}));dot.firstChild.style.background='var(--ink)';dot.firstChild.style.width='6px';
    s.append(h2('Motion '+(i+1)),two('Source',pick('Source '+(i+1),SRC.map((t,k)=>[k,t]),m.src,v=>{m.src=+v;push();draw()})));
    if(m.src){const env=m.src===10||m.src===11;s.append(dot,two('Moves',pick('Moves '+(i+1),tg,m.t,v=>{m.t=v;push();draw()})));if(MODT.includes(m.t))s.append(two('On',pick('On '+(i+1),[[4,'Every color'],...EN.map((n,k)=>[k,n])],m.e,v=>{m.e=+v;push()})));
      s.append(row(['sz','Size',-1,1,'lin',.3,'%'],m));if(env)s.append(row(['a','Rise',.005,12,'log',.5,'s'],m),row(['r','Fall',.01,15,'log',1,'s'],m));else if(m.src<12){s.append(row(['sp','Speed',.02,20,'log',.2,'Hz'],m));if(m.src<5)s.append(row(['ph','Start point',0,1,'lin',0,'%'],m));s.append(bt(B('Both ways',()=>{m.uni=0;push();draw()},!m.uni),B('One way',()=>{m.uni=1;push();draw()},m.uni)))}}
    p.append(s)})},
FX(p){const f=k=>row(FXP.find(d=>d[0]===k),P.fx);const sec=(t,k,x)=>p.append(h2(t),...(x||[]),...k.map(f));sec('Chorus',['chMix','chDepth','chRate','chFb']);
  p.append(h2('Delay'),bt(B('Ping-pong',()=>{P.fx.dlPong=P.fx.dlPong?0:1;push();draw()},P.fx.dlPong),B('In time',()=>{P.fx.dlSync=P.fx.dlSync?0:1;push();draw()},P.fx.dlSync)),f('dlMix'),P.fx.dlSync?two('Every',pick('Delay every',DIVS.slice(0,8).map((d,i)=>[i,d[0]]),P.fx.dlDiv,v=>{P.fx.dlDiv=+v;push()})):f('dlTime'),f('dlFb'),f('dlColor'));
  sec('Reverb',['rvMix','rvSize','rvColor','rvPre']);p.append(el('p',{text:'At full size the reverb freezes and holds what is already in it.'}));sec('Patina',['ptMix','ptAge','ptSlip','ptComp'])},
Tracks(p){p.append(h2('Sounds'),bt(...Object.keys(SETS).map(k=>B(SETS[k][0],()=>{P.set=k;P.own=0;T.forEach((t,i)=>T[i]=null);loadSet(k).then(()=>tab==='Tracks'&&draw());push();draw();title()},P.set===k))),h2('Columns'));
  T.forEach((t,i)=>{const b=el('button',{cls:'trk','aria-pressed':i===selT,on:()=>{selT=i;draw()}},el('b',{text:i+1}),el('b',{text:t?t.name:'Loading'}),el('span',{text:t?(t.L.length/48000).toFixed(1)+' s':''}));p.append(b)});
  const t=T[selT];p.append(h2('Column '+(selT+1)),row(['v','Volume',0,1,'lin',.8,'%'],{get v(){return P.tv[selT]},set v(x){P.tv[selT]=x}}),row(['v2','Tuning',-24,24,'lin',0,'st'],{get v2(){return P.tt[selT]},set v2(x){P.tt[selT]=x}}),
    bt(B('Load a file',()=>$('#fi').click()),B('Load several',()=>$('#fm').click()),...(navigator.mediaDevices&&window===window.top?[B(mic?'Stop':'Record the mic',doMic,!!mic)]:[])),
    bt((()=>{const b=B(rec?'Stop':'Record what you hear',()=>{if(!ctx)return;if(rec)send({recStop:1});else{rec=1;send({rec:10.9});draw()}},!!rec);b.id='rs';return b})()),
    bt(B('Reverse',()=>edit(t=>{t.L.reverse();t.R.reverse()})),B('Even out',()=>edit(t=>{let m=1e-6;for(let i=0;i<t.L.length;i++)m=Math.max(m,Math.abs(t.L[i]),Math.abs(t.R[i]));m=.9/m;for(let i=0;i<t.L.length;i++){t.L[i]*=m;t.R[i]*=m}})),B('Tune to C',tuneC)))},
Takes(p){takesPage(p)}};
function draw(){const p=$('#panel'),s=p.scrollTop,k=tab+em+selT;document.body.className=(tab==='Play'?'play':'t-'+tab)+(arm?' arm':'')+(tab==='Motion'&&!mpage?' curves':'');document.body.style.setProperty('--em',tab==='Grains'||tab==='Play'?EC[em]:'#8f95a6');p.replaceChildren();if(P)PAGES[tab](p);p.scrollTop=draw.k&&draw.k.startsWith(tab)?s:0;draw.k=k;
  $$('#tabs button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===tab));const E=$('#ems');E.replaceChildren(...EC.map((c,i)=>{const b=el('button',{cls:'em','aria-label':EN[i]+' emitter','aria-pressed':i===em,style:'--c:'+c,on:()=>{em=i;draw()}},el('i'));return b}),pick('Touch mode',[['Toggle','Toggle'],['Touch','Touch'],['Latch','Replace']],mode,v=>{mode=v;ls('mode',v)}),B('−8',()=>oct(-12)));E.lastChild.id='od';E.lastChild.setAttribute('aria-label','Octave down')}
const oct=d=>{P.base=Math.max(24,Math.min(72,P.base+d));allOff();keys();push()};$('#ou').onclick=()=>oct(12);
$('#tabs').append(...Object.keys(PAGES).map(t=>B(t,()=>{tab=t;draw();bgDirty=true})));
function del(){const i=ci-CANVASES.length,s=saves[i];if(!s)return;saves.splice(i,1);ls('saves',saves);(s.own||[]).forEach(t=>put(s.id+'/'+t).catch(()=>{}));step(-1)}
function surprise(){const r=Math.random,pk=a=>a[r()*a.length|0],q=build(pk(CANVASES.slice(0,-1)));q.name='Surprise';q.cells=Array(64).fill(0);
  for(let e=0;e<4;e++){const s=pk([PAD,PAD,RHY,SCA]);Object.assign(q.em[e],s,{len:den(D('len'),Math.min(.95,Math.max(.25,nrm(D('len'),s.len)+(r()-.5)*.3))),den:den(D('den'),nrm(D('den'),s.den)+(r()-.5)*.25),tune:pk([-12,-12,0,0,0,7,12]),vol:.5+r()*.35,spy:r()*r()*2,pan:.3+r()*.7});if(s===RHY){q.em[e].ek=2+(r()*6|0);q.em[e].en=pk([8,8,12,16]);q.em[e].er=r()*8|0;q.em[e].div=pk([2,3,4])}const n=1+(r()*3|0),x=r()*8|0;for(let k=0;k<n;k++)q.cells[(r()*8|0)*8+Math.min(7,x+(r()*2|0))]=e+1}
  q.mods.forEach(m=>m.src=0);for(let i=0;i<3;i++)q.mods[i]={...defMod(),src:pk([5,5,7,7,8,9,2]),t:pk(['ry','ry','spy','len','cut','vol','shp','skip']),e:r()*5|0,sz:(.1+r()*.3)*(r()<.5?-1:1),sp:den(['',,.05,3,'log'],r())};
  Object.assign(q.fx,{rvMix:.2+r()*.35,rvSize:.4+r()*.35,dlMix:r()<.6?r()*.4:0,dlSync:1,dlDiv:pk([3,4,6]),chMix:r()<.4?r()*.5:0});q.trim=1;q.notes=[...held.values()].map(h=>h.n);if(!q.notes.length)q.notes=build(CANVASES[0]).notes;q.base=P.base;use(q,false);if(ctx&&!held.size)q.notes.forEach(n=>on('k'+n,n))}
// ---------- own recordings ----------
async function file(f,i){say('Reading '+f.name.slice(0,24));const a=await decode(await f.arrayBuffer()),n=Math.min(a.L.length,523200);await setTrack(i,{L:a.L.slice(0,n),R:a.R.slice(0,n)},f.name.replace(/\.\w+$/,'').slice(0,28),1)}
const bad=e=>{say('That file could not be read as sound');setTimeout(()=>say(''),3500)};
let want='';$('#fi').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(want==='take'){want='';return sessFile(f)}try{await file(f,selT);say('');draw()}catch(x){bad(x)}};
$('#fm').onchange=async e=>{const fs=[...e.target.files].slice(0,8);e.target.value='';try{for(let k=0;k<fs.length;k++)await file(fs[k],(selT+k)%8);say('');draw()}catch(x){bad(x)}};
async function edit(f){const t=T[selT];if(!t)return;const c={L:t.L.slice(),R:t.R.slice()};f(c);await setTrack(selT,c,t.name,1);draw()}
async function tuneC(){const t=T[selT];if(!t)return;const L=t.L.slice(),R=t.R.slice(),r=await ask({c:'pitch',L,R},[L.buffer,R.buffer]);const m=69+12*Math.log2(r.hz/440);if(r.sure<.6){msg='No clear pitch in this one';}else{let d=60-m;d=((d%12)+18)%12-6;P.tt[selT]=Math.round(d*100)/100;msg='Heard '+Math.round(r.hz)+' Hz';push()}title();setTimeout(()=>{msg='';title()},2500);draw()}
async function gotRec(r){rec=0;if(r.L.length<4800){draw();return}let a=r;if(r.sr!==48000){const c=new OC(2,Math.ceil(r.L.length*48000/r.sr),48000),b=c.createBuffer(2,r.L.length,r.sr);b.copyToChannel(r.L,0);b.copyToChannel(r.R,1);const s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start();const o=await c.startRendering();a={L:o.getChannelData(0).slice(),R:o.getChannelData(1).slice()}}await setTrack(selT,a,'Resampled',1);draw()}
let mic=null;async function doMic(){if(mic){mic.stop();return}try{const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});const m=mic=new MediaRecorder(s),ch=[];const i=selT;allOff();m.ondataavailable=e=>ch.push(e.data);m.onstop=async()=>{mic=null;s.getTracks().forEach(t=>t.stop());try{const a=await decode(await new Blob(ch,{type:m.mimeType}).arrayBuffer());const n=Math.min(a.L.length,523200);await setTrack(i,{L:a.L.slice(0,n),R:a.R.slice(0,n)},'Microphone',1)}catch(x){bad(x)}draw()};m.start();setTimeout(()=>mic===m&&m.stop(),10900);draw()}catch(e){msg='The microphone was not allowed';title()}}
// ---------- takes ----------
const S={ready:false,name:'Groove, 8 bars',a:0,b:24,len:24,bpm:80,key:{k:4,minor:0},det:null,adh:.6,take:0,takes:[null,null,null],base:null,M:true,Solo:false,playing:false,vol:.8,work:''};
async function sessLoad(a,name,known){S.work='Listening to your track';S.ready=false;S.playing=false;send({tape:null});if(tab==='Takes')draw();const n=Math.min(a.L.length,48000*150);S.pk=peaks(a.L.subarray(0,n),a.R.subarray(0,n),600);S.len=n/48000;S.name=name;const L=a.L.slice(0,n),R=a.R.slice(0,n),r=await ask({c:'load',L,R,...known},[L.buffer,R.buffer]);S.det={bpm:r.bpm,key:r.key};S.bpm=Math.round(r.bpm);S.key={...r.key};const bt=60/r.bpm;S.a=known?0:Math.min(r.phase,S.len/2);S.b=Math.min(S.len,S.a+Math.max(8,Math.min(32,Math.floor((S.len-S.a)/bt/4)*4))*bt);await rebase()}
async function rebase(){S.work='Cutting takes';if(tab==='Takes')draw();let d=((S.key.k-S.det.key.k)%12+18)%12-6;const bpm=S.bpm===Math.round(S.det.bpm)?S.det.bpm:S.bpm;const r=await ask({c:'base',a:S.a,b:S.b,bpm,semi:d});S.base={L:r.L,R:r.R,pk:peaks(r.L,r.R,300)};await cut()}
async function cut(){S.work='Cutting takes';const s=Date.now()%1e6;for(let i=0;i<3;i++){const t=await ask({c:'take',adh:S.adh,seed:s+i*7919});S.takes[i]={L:t.L,R:t.R,map:t.map,pk:peaks(t.L,t.R,300)}}S.ready=true;S.work='';if(S.playing)roll(true);if(tab==='Takes')draw()}
const gains=()=>{const v=S.vol*S.vol*1.1;send({tg:[0,S.M&&!S.Solo?0:v]});send({tg:[1,S.Solo?0:v]})};
function roll(keep){const t=S.takes[S.take];if(!S.base||!t)return;S.playing=true;const v=S.vol*S.vol*1.1,n=S.base.L.length;send({tape:{n,p:keep?Math.min(n-1,Math.round(st.tp*ctx.sampleRate)):0,d:[{L:S.base.L,R:S.base.R,g:S.M&&!S.Solo?0:v},{L:t.L,R:t.R,g:S.Solo?0:v}]}})}
async function sessFile(f){try{S.work='Reading the file';draw();const a=await decode(await f.arrayBuffer());await sessLoad(a,f.name.replace(/\.\w+$/,'').slice(0,28))}catch(e){S.work='';bad(e);draw()}}
async function tapeStart(k){if(!ctx)await start();if(!ctx)return;if(k!==undefined&&k!==S.take){S.take=k;S.Solo=false;roll(S.playing)}else if(S.playing&&k!==undefined&&S.Solo){S.Solo=false;gains()}else if(S.playing){S.playing=false;send({tape:null})}else{if(k!==undefined)S.Solo=false;allOff();roll(false)}draw()}
async function paintWith(i){const t=i<0?S.base:S.takes[i],n=Math.min(Math.floor(t.L.length/8),523200);S.playing=false;send({tape:null});say('Spreading it over the canvas');for(let k=0;k<8;k++)await setTrack(k,{L:t.L.slice(k*n,k*n+n),R:t.R.slice(k*n,k*n+n)},(i<0?'Track':'Take '+(i+1))+', part '+(k+1),1);P.bpm=S.bpm;P.sc=S.key.minor?'Minor':'Major';P.scale=SCALES[P.sc];say('');tab='Play';keys();push();draw();bgDirty=true;if(!held.size)on('k60',60)}
function wave(pk,col,map){const c=el('canvas',{cls:'wv'});c.pk=pk;requestAnimationFrame(()=>{const d=Math.min(2,devicePixelRatio||1),w=c.clientWidth,h=c.clientHeight;if(!w)return;c.width=w*d;c.height=h*d;const x=c.getContext('2d');x.scale(d,d);const n=pk.length,m=map&&map.length;for(let i=0;i<n;i++){const moved=m&&map[Math.min(m-1,i*m/n|0)]!==(i*m/n|0);x.fillStyle=moved?'#ffce2e':col;const a=Math.max(1,pk[i]*h*.44);x.fillRect(i*w/n,h/2-a,Math.max(1,w/n-.6),a*2)}c._d=[w,h]});return c}
function takesPage(p){if(!S.det&&!S.work){S.work='Loading';factory('groove').then(a=>sessLoad(a,'Groove, 8 bars',{bpm:80,key:{k:4,minor:0}})).catch(()=>{S.work='Could not load the demo track';draw()})}
  const R=S.ready;p.append(h2('Your track'));
  const pl=B(S.playing?'■':'▶',()=>tapeStart());pl.setAttribute('aria-label',S.playing?'Stop':'Play');pl.disabled=!R;p.append(el('div',{cls:'ss'},pl,el('div',{id:'clk',text:'00:00'}),pick('Key',[0,1].flatMap(m=>NN.map((n,k)=>[k+','+m,n+(m?' min':' maj')])),S.key.k+','+S.key.minor,v=>{const[k,m]=v.split(',').map(Number);const same=S.key.k===k;S.key={k,minor:m};if(!same&&S.det)rebase()}),B('Load',()=>{want='take';$('#fi').click()})));
  const w=S.pk?wave(S.pk,'#aeb2bd'):el('div',{cls:'wv'});w.id='yt';const box=el('div',{cls:'full',style:'position:relative'},w);if(S.pk){box.append(el('div',{style:`position:absolute;top:0;bottom:0;left:${S.a/S.len*100}%;width:${(S.b-S.a)/S.len*100}%;border:2px solid #ffce2e;border-radius:8px;pointer-events:none`}))}p.append(el('p',{text:S.work||S.name+', '+S.det.bpm+' bpm, sounds like '+KN[S.det.key.k]+(S.det.key.minor?' minor':' major')}),box);
  if(!S.det)return;const bt1=60/S.det.bpm,later=()=>{clearTimeout(later.t);draw();later.t=setTimeout(rebase,700)},tm=s=>{const m=s/60|0;return m+':'+String(Math.floor(s%60)).padStart(2,'0')};
  const trim=(lab,f)=>{const a=B('−',()=>{f(-1);later()}),c=B('+',()=>{f(1);later()});a.setAttribute('aria-label',lab+' earlier');c.setAttribute('aria-label',lab+' later');return el('div',{style:'display:grid;grid-template-columns:44px 1fr 44px;align-items:center;text-align:center;flex:1 1 140px'},a,el('span',{text:lab}),c)};
  p.append(bt(trim('Start '+tm(S.a),s=>{S.a=Math.max(0,Math.min(S.b-4*bt1,S.a+s*bt1*(S.len>60?4:1)))}),trim('End '+tm(S.b),s=>{S.b=Math.min(S.len,S.a+60,Math.max(S.a+4*bt1,S.b+s*bt1*(S.len>60?4:1)))})),
    bt(B('Mute',()=>{S.M=!S.M;S.Solo=false;gains();draw()},S.M),B('Solo',()=>{S.Solo=!S.Solo;gains();draw()},S.Solo),B('Paint with it',()=>paintWith(-1))),
    row(['bpm','Tempo',40,200,'int',80,'bpm'],S,()=>{clearTimeout(later.t);later.t=setTimeout(rebase,700)}),row(['vol','Volume',0,1,'lin',.8,'%'],S,gains),h2('Takes'));
  for(let i=0;i<3;i++){const t=S.takes[i],on=S.playing&&S.take===i&&!S.Solo,b=B(on?'■':'▶',()=>tapeStart(i),S.take===i);b.setAttribute('aria-label','Take '+(i+1));b.disabled=!R;const q=B('Paint',()=>paintWith(i));q.disabled=!R;p.append(el('div',{cls:'tk'},b,t?wave(t.pk,'#aeb2bd',t.map):el('div',{cls:'wv'}),q))}
  p.append(el('p',{text:'Yellow marks what moved from its original place. At 100% a take is the track itself.'}),row(['adh','Adherence',0,1,'lin',.6,'%'],S,()=>{clearTimeout(later.u);later.u=setTimeout(cut,500)}),bt(B('New takes',()=>{if(R)cut()})))}
function clock(){const c=$('#clk');if(!c)return;const s=S.playing?st.tp*ctx.sampleRate/48000:0,m=Math.floor(s/60);c.textContent=String(m).padStart(2,'0')+':'+String(Math.floor(s%60)).padStart(2,'0')}
// ---------- begin ----------
$('#pv').onclick=()=>step(-1);$('#nx').onclick=()=>step(1);$('#sv').onclick=save;$('#un').onclick=()=>{const j=hist.pop();if(!j)return;lastJ=j;const p=JSON.parse(j);use(p,false);$('#un').disabled=!hist.length};$('#un').disabled=true;
saves=ls('saves')||[];mode=ls('mode')||'Toggle';const last=ls('last');let p0=null;if(last&&last.p&&last.p.em&&last.p.v&&SETS[last.p.set]){p0=Object.assign(defPatch(),last.p);ci=Math.min(last.i||0,all().length-1)}
use(p0||build(CANVASES[0]),true);
window.__pig={get P(){return P},get st(){return st},get S(){return S},T,held,get ctx(){return ctx},use,build,CANVASES};
}
