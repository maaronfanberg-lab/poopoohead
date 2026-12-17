const src=document.getElementById('eng').textContent;
const {LIST:ALIST,IX,hallF,HN}=new Function(src.slice(0,src.indexOf('function makeEngine'))+';return{LIST,IX,hallF,HN}')();
const AN=ALIST.length,LIST=ALIST.concat(LENS);for(const k in LIX)IX[k]=AN+LIX[k];
const $=i=>document.getElementById(i),SKEY='halation-2',cl=(x,a,b)=>x<a?a:x>b?b:x;
const toU=(p,v)=>p.tap?Math.log(v/p.min)/Math.log(p.max/p.min):(v-p.min)/(p.max-p.min),fromU=(p,u)=>{u=cl(u,0,1);return p.tap?p.min*Math.pow(p.max/p.min,u):p.min+u*(p.max-p.min)};
let val=LIST.map(p=>p.def),ac=null,node=null,anL,anR,started=false,cur=0,info=null,star='',look='Anamorphic';
const send=m=>node&&node.port.postMessage(m);
// ---- morph: four corners hold every continuous sound control; the sound is their bilinear mix in control space
const CN=['Home','Glare','Tubes','Void'],MF=ALIST.map((p,i)=>!p.e&&!/^(vol|bpm|trim|y.+)$/.test(p.id)?i:-1).filter(i=>i>=0);let C4=[0,1,2,3].map(()=>new Float64Array(AN)),mp=[0,0],mt=[0,0],anim=2,aSp=.16,aT=0;const lz=[.6,1,24];
const wts=()=>[(1-mp[0])*(1-mp[1]),mp[0]*(1-mp[1]),(1-mp[0])*mp[1],mp[0]*mp[1]];
const mixAll=()=>{const w=wts(),m=[];for(const i of MF){const u=w[0]*C4[0][i]+w[1]*C4[1][i]+w[2]*C4[2][i]+w[3]*C4[3][i],v=fromU(ALIST[i],u);if(Math.abs(v-val[i])>1e-9){val[i]=v;m.push(i,v)}}return m};
let sdr=1;const rr=()=>(sdr=(sdr*16807)%2147483647)/2147483647;
function corners(s){sdr=s*7919+13;for(const i of MF){const u=toU(ALIST[i],val[i]);for(let k=0;k<4;k++)C4[k][i]=u}
 const t=(k,id,v)=>{const i=IX[id];C4[k][i]=cl(v,0,1)},a=(k,id,d)=>{const i=IX[id];C4[k][i]=cl(C4[k][i]+d,0,1)};
 a(1,'wPos',.2+rr()*.4);a(1,'w1',.2+rr()*.3);a(1,'wBend',.12+rr()*.2);a(1,'b1',.15+rr()*.2);a(1,'iDrv',.3);a(1,'q1F',.18);a(1,'q1R',.15);a(1,'fIdx',.15+rr()*.15);a(1,'wPM',.1+rr()*.15);a(1,'tM',-.3);a(1,'vMix',-.15);a(1,'aA',-.2);
 t(2,'tM',.85);a(2,'tRing',.25);a(2,'tB',.5);a(2,'tCp',.3*rr());a(2,'tBth',.12);a(2,'tRad',rr()*.3-.2);a(2,'q1F',.1);a(2,'w1',-.1);a(2,'sLvl',-.2);
 t(3,'vMix',.82);a(3,'vMid',.28);a(3,'vSize',.25);a(3,'vBlm',.35);a(3,'vDrf',.25);a(3,'aA',.3);a(3,'aR',.2);a(3,'q1F',-.14);a(3,'dMix',.2);a(3,'wStag',.3);a(3,'vEdge',rr()*.25)}
// ---- history
let past=[],fut=[],lastK='',lastT=0;const snap=()=>({cur,star,look,val:val.slice(),C4:C4.map(a=>a.slice()),mp:mp.slice(),mt:mt.slice()});
const mark=k=>{const t=performance.now();if(k!==lastK||t-lastT>900){past.push(snap());if(past.length>80)past.shift();fut.length=0;hb()}lastK=k;lastT=t};
const hb=()=>{$('undo').disabled=!past.length;const r=$('redo');if(r)r.disabled=!fut.length};
const put=s=>{cur=s.cur;star=s.star;look=s.look;const f=val[IX.vFrz];val=s.val.slice();val[IX.vFrz]=f;val[IX.yOn]=1;glide=null;C4=s.C4.map(a=>Float64Array.from(a));mp=s.mp.slice();mt=s.mt.slice();send({all:val.slice(0,AN)});title();draw(true);save()};
$('undo').onclick=()=>{if(!past.length)return;fut.push(snap());put(past.pop());lastK='';hb()};const redo=()=>{if(!fut.length)return;past.push(snap());put(fut.pop());lastK='';hb()};
const title=()=>{$('name').textContent=(PRESETS[cur]?PRESETS[cur][0]:'Saved')+star};
const REDRAW=/^(wMod|bMod|iT|q.T|cH|pM|pN|bSem)$/;
const set=(i,v,q)=>{const p=LIST[i];v=cl(p.e?Math.round(v):v,p.min,p.max);if(!q){mark(p.id)}if(i<AN&&!p.e&&MF.includes(i)){const d=toU(p,v)-toU(p,val[i]);for(const c of C4)c[i]=cl(c[i]+d,0,1);const w=wts();let u=0;for(let k=0;k<4;k++)u+=w[k]*C4[k][i];v=Math.abs(fromU(p,u)-v)<1e-6*(p.max-p.min)?v:fromU(p,u)}
 val[i]=v;if(i<AN)send({p:i,v});const t=tiles[i];if(t)t();if(p.id==='vFrz')$('frz').classList.toggle('on',v>.5);if(REDRAW.test(p.id))draw(true);save()};
let sT=0;const save=()=>{clearTimeout(sT);sT=setTimeout(()=>{try{localStorage.setItem(SKEY,JSON.stringify(pack()))}catch(e){}},400)};
const pack=()=>{const o={};LIST.forEach((p,i)=>{if(p.id!=='vFrz'&&p.id!=='yOn')o[p.id]=+val[i].toPrecision(6)});return{n:cur,star,look,o,mp,anim,aSp,trav,seed,c:C4.map(a=>MF.map(i=>+a[i].toFixed(4)))}};
const unpack=s=>{cur=cl(s.n|0,0,PRESETS.length-1);star=String(s.star||'').slice(0,12);look=LOOKS[s.look]?s.look:'Anamorphic';LIST.forEach((p,i)=>{const v=s.o&&s.o[p.id];val[i]=typeof v==='number'&&isFinite(v)?cl(p.e?Math.round(v):v,p.min,p.max):p.def});corners(cur);if(Array.isArray(s.c)&&s.c.length===4&&s.c.every(a=>a.length===MF.length))s.c.forEach((a,k)=>a.forEach((u,j)=>{if(isFinite(u))C4[k][MF[j]]=cl(+u,0,1)}));val[IX.yOn]=1;glide=null;mp=Array.isArray(s.mp)&&s.mp.length===2?s.mp.map(x=>cl(+x||0,0,1)):[0,0];mt=mp.slice();mixAll()};
// ---- audio
const WORK=`
class U extends AudioWorkletProcessor{constructor(){super();this.e=makeEngine(sampleRate);this.k=0;this.L=new Float32Array(128);this.R=new Float32Array(128);this.busy=0;this.n=0;this.cap=8;this.calm=0;
this.port.onmessage=({data:d})=>{const e=this.e;if(d.seed){e.reseed(d.seed)}else if(d.all){d.all.forEach((v,i)=>e.set(i,v))}else if(d.m){for(let i=0;i<d.m.length;i+=2)e.set(d.m[i],d.m[i+1])}else if(d.p!=null)e.set(d.p,d.v);else if(d.on!=null)e.noteOn(d.on,d.v);else if(d.off!=null)e.noteOff(d.off);else if(d.latch!=null)e.setLatch(d.latch);else if(d.quiet){e.allOff();e.clearVoid()}else if(d.rel)e.allOff()}}
process(i,o){const a=Date.now(),e=this.e,O=o[0],L=O[0],R=O[1]||this.R,n=L.length;for(let k=0;k<n;k+=32)e.block(L,R,k);this.busy+=Date.now()-a;this.n+=n;
if(this.n>=sampleRate*.5){const load=this.busy/1000/(this.n/sampleRate);if(load>.65&&this.cap>3){e.setCap(--this.cap);this.calm=0}else if(load<.35&&this.cap<12&&++this.calm>3){e.setCap(++this.cap);this.calm=0}this.busy=0;this.n=0}
if((this.k+=n)>=1536){this.k=0;const f=e.info();f.cap=this.cap;this.port.postMessage(f)}return true}}
registerProcessor('halation',U)`;
let starting=null,tickT=performance.now();
function start(){if(starting)return starting;return starting=(async()=>{
 try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch(e){}
 ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});ac.resume();$('go').textContent='';
 const code=src+WORK;try{await ac.audioWorklet.addModule(URL.createObjectURL(new Blob([code],{type:'text/javascript'})))}catch(e){await ac.audioWorklet.addModule('data:text/javascript;charset=utf-8,'+encodeURIComponent(code))}
 node=new AudioWorkletNode(ac,'halation',{numberOfInputs:0,outputChannelCount:[2]});node.onprocessorerror=()=>{$('go').textContent='Sound stopped. Reload the page.'};node.port.onmessage=e=>{info=e.data;const t=performance.now(),q=Math.min(.25,(t-tickT)/1000);tickT=t;if(!document.hidden){tubesIn();emit()}else morph(q);tick(q)};
 const sp=ac.createChannelSplitter(2);anL=ac.createAnalyser();anR=ac.createAnalyser();for(const a of[anL,anR]){a.fftSize=4096;a.smoothingTimeConstant=.3}
 gain=ac.createGain();gain.gain.value=0;node.connect(gain);gain.connect(ac.destination);node.connect(sp);sp.connect(anL,0);sp.connect(anR,1);
 send({seed});send({all:val.slice(0,AN)});started=true})().catch(e=>{$('go').textContent='Sound could not start here';starting=null;console.error(e)})}
const wake=()=>{if(!playing)play()};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&playing&&ac&&ac.state!=='running')ac.resume().catch(()=>{})});
$('go').onclick=()=>{if(!started)play();else $('full').onclick()};
// ---- tiles
const SHN=[['',''],['Phase pair',''],['Mirrors','Lean'],['Sync ratio','Octave down'],['Wraps','Soften'],['Formant','Key follow'],['Peak','Narrow'],['Over','Bend'],['Position jitter','Pitch jitter'],['Jitter','Hold']],INN=[['',''],['Fold','Bias'],['Drive','Bias'],['Rate loss','Bit loss'],['Ratio','Carrier']];
const nm=p=>p.id==='w1'?SHN[val[IX.wMod]][0]:p.id==='w2'?SHN[val[IX.wMod]][1]:p.id==='b1'?SHN[val[IX.bMod]][0]:p.id==='b2'?SHN[val[IX.bMod]][1]:p.id==='iDrv'?INN[val[IX.iT]][0]:p.id==='iOff'?INN[val[IX.iT]][1]:p.id==='q1F'||p.id==='q2F'?(val[IX[p.id.slice(0,2)+'T']]===7?'Vowel u o a e i':p.n):p.n;
const rel=p=>{const m=val[IX.wMod],b=val[IX.bMod],id=p.id;if(id==='vFrz'||id==='trim'||id==='yOn')return false;if(id==='wBend')return m===0;if(id==='bBend')return b===0;if(id==='w1'||id==='w2'||id==='b1'||id==='b2')return!!nm(p);if(/^i(Drv|Off|Mix)$/.test(id))return val[IX.iT]>0;if(/^q\d[FRKSD]$/.test(id))return val[IX[id.slice(0,2)+'T']]>0;if(id==='cS'||id==='cW')return val[IX.cH]>0;if(/^p[RPOGSNK]|^pRo/.test(id))return val[IX.pM]>0;return true};
const fmt=(p,v)=>{if(p.e)return p.opts[v];const u=p.unit;if(u==='%')return Math.round(v*100)+'%';if(u==='s')return v<.0995?Math.round(v*1000)+' ms':v<10?v.toFixed(2)+' s':v.toFixed(0)+' s';if(u==='Hz')return v>=1000?(v/1000).toFixed(1)+' kHz':v>=20?Math.round(v)+' Hz':v.toFixed(2)+' Hz';if(u==='bpm'||u===''||u==='bpm')return v.toFixed(u===''?1:0);if(u==='f')return'f/'+v.toFixed(1);return v.toFixed(v<10&&v>-10&&u!=='mm'?1:0)+' '+u};
let tiles={};
const step=(i,d)=>{const p=LIST[i];if(p.e){const n=p.opts.length;set(i,(val[i]+d+n)%n)}else set(i,fromU(p,Math.round(toU(p,val[i])*40+d)/40))};
// tap = click, so a scroll that begins on a button never fires it; a still press repeats
function rep(b,f){let t=0,r=0,x=0,y=0,held=false;const end=()=>{clearTimeout(t);clearInterval(r);t=r=0};
 b.addEventListener('pointerdown',e=>{held=false;x=e.clientX;y=e.clientY;end();t=setTimeout(()=>{held=true;r=setInterval(f,90)},420)});
 b.addEventListener('pointermove',e=>{if(Math.hypot(e.clientX-x,e.clientY-y)>8)end()});for(const k of['pointerup','pointercancel','pointerleave'])b.addEventListener(k,end);
 b.addEventListener('contextmenu',e=>e.preventDefault());b.addEventListener('click',()=>{if(!held)f();held=false})}
function tile(i,label){const p=LIST[i],n=label||nm(p),d=document.createElement('div');d.className='c';d.dataset.id=p.id;d.innerHTML='<button aria-label="Less '+n+'">−</button><button class="m" aria-label="'+n+'"><span>'+n+'</span><b></b>'+(p.e?'':'<i><u></u></i>')+'</button><button aria-label="More '+n+'">+</button>';
 const [a,m,z]=d.children,b=m.querySelector('b'),u=m.querySelector('u');rep(a,()=>step(i,-1));rep(z,()=>step(i,1));
 m.addEventListener('click',e=>{if(p.e)return step(i,1);const r=m.getBoundingClientRect();let q=e.detail===0?toU(p,val[i]):(e.clientX-r.left)/r.width;q=Math.round(cl((q-.04)/.92,0,1)*40)/40;set(i,fromU(p,q))});
 (tiles[i]=()=>{b.textContent=fmt(p,val[i]);if(u){const q=toU(p,val[i])*100,z0=p.min<0?toU(p,0)*100:0;u.style.left=Math.min(q,z0)+'%';u.style.width=Math.abs(q-z0)+'%'}})();return d}
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const GR={Sounds:{Browse:'browse',Path:'path',Rack:'rack',Morph:'morph',Saved:'saved'},Source:{'Wave A':['Wave'],'Wave B':['Wave B'],FM:['FM'],'Sub, noise':['Sub','Noise','Strike'],Insert:['Insert'],Filters:['Filter 1','Filter 2'],Amp:['Amp']},Tubes:{Tubes:['Tubes'],Chord:['Chord']},Motion:{Routes:'routes',LFO:['LFO 1','LFO 2','LFO 3','LFO 4'],Meta:['Meta 1','Meta 2','Meta 3','Meta 4'],Envelopes:['Envelope 2','Envelope 3','Random'],Arp:['Arp'],Riff:['Riff']},Space:{Echo:['Echo'],Void:['Void'],Output:['Output']},Lens:{Looks:'looks',Flare:['Streak','Ghosts','Glow'],Camera:['Camera','Air'],Film:['Film']}};
const GN={Wave:'Wave A'};let grp='Sounds',subs={Sounds:'Browse',Source:'Wave A',Tubes:'Tubes',Motion:'Routes',Space:'Void',Lens:'Looks'};
const RACK=['wLvl','wPos','w1|wBend','bLvl','fLvl','sLvl','q1F','q1R','tM','tRing','tOp','tB','dMix','dFb','vMix','vMid','aA','aR'],RN={wLvl:'Wave A level',wPos:'Wave A position',bLvl:'Wave B level',fLvl:'FM level',sLvl:'Sub level',q1F:'Filter',q1R:'Filter feedback',tM:'Tube mix',tRing:'Tube ring',tOp:'Tube opening',tB:'Second tube',dMix:'Echo mix',dFb:'Echo feedback',vMix:'Void mix',vMid:'Void decay',aA:'Attack',aR:'Release'};
function stages(k){const d=el('div','st');for(let j=0;j<8;j++){const i=IX['m'+k+'v'+j],b=el('button');b.setAttribute('aria-label','Meta '+k+' stage '+(j+1));b.innerHTML='<u></u>';b.onclick=e=>{const r=b.getBoundingClientRect();set(i,e.detail===0?(val[i]+.1)%1.05:Math.round((1-(e.clientY-r.top)/r.height)*20)/20)};tiles[i]=()=>{b.firstChild.style.height=val[i]*100+'%'};tiles[i]();d.append(b)}
 const n=IX['m'+k+'N'],t0=tiles[n];const up=()=>[...d.children].forEach((b,j)=>b.classList.toggle('off',j>=val[n]+2));tiles[n]=()=>{t0();up()};up();return d}
function riff(P){for(let h=0;h<2;h++){const d=el('div','st');for(let j=h*8;j<h*8+8;j++){const i=IX['sq'+j],b=el('button');b.setAttribute('aria-label','Riff step '+(j+1));b.innerHTML='<u></u><em></em>';b.onclick=e=>{const r=b.getBoundingClientRect(),n=1+Math.round(cl(1-(e.clientY-r.top-8)/(r.height-16),0,1)*24);set(i,e.detail===0?(val[i]+1)%26:n===val[i]?0:n)};tiles[i]=()=>{b.firstChild.style.height=val[i]?val[i]*4+'%':0;b.lastChild.textContent=val[i]?LIST[i].opts[val[i]]:'–';b.classList.toggle('off',j>val[IX.sqN])};tiles[i]();d.append(b)}P.append(d)}
 const t0=tiles[IX.sqN];tiles[IX.sqN]=()=>{t0&&t0();for(let j=0;j<16;j++)tiles[IX['sq'+j]]()}}
const group=(P,g,title)=>{const G=el('div','g');LIST.forEach((p,i)=>{if(p.g===g&&rel(p))G.append(tile(i))});P.append(el('h2','',title||GN[g]||g),G);return G};
function draw(keep){tiles={};const P=$('panel'),y=P.scrollTop;P.textContent='';const s=GR[grp],k=subs[grp],w=s[k],S=el('div','sub');
 for(const n in s){const b=el('button',n===k?'on':'',n);b.onclick=()=>{subs[grp]=n;draw()};S.append(b)}P.append(S);
 const list=(a,f,on)=>{const d=el('div','l');a.forEach((n,i)=>{const b=el('button',on(n,i)?'on':'',n);b.onclick=()=>f(n,i);d.append(b)});P.append(d)};
 if(w==='browse')list(PRESETS.map(p=>p[0]),(n,i)=>{mark('load');load(i);wake()},(n,i)=>i===cur&&!star.includes('saved'));
 else if(w==='path'){group(P,'Path');const ch=(t,a,f,on)=>{P.append(el('h2','',t));list(a,f,(n,i)=>i===on)};ch('Change sound by itself',['Stay here',...TR.slice(1).map(x=>'Every '+x+' min')],(n,i)=>{trav=i;travT=0;draw(true);save()},trav);ch('Fade out after',['Never',...TI.slice(1).map(x=>x+' min')],(n,i)=>{timer=i;timT=0;draw(true)},timer)}
 else if(w==='rack'){const G=el('div','g');for(const q of RACK){const id=q.split('|').find(x=>rel(LIST[IX[x]]));if(id)G.append(tile(IX[id],RN[id]||'Wave A '+nm(LIST[IX[id]]).toLowerCase()))}P.append(G)}
 else if(w==='morph'){const b=el('button');b.id='pad';b.setAttribute('aria-label','Morph field');b.innerHTML=CN.map((n,i)=>'<span style="'+(i&1?'right':'left')+':0;'+(i>1?'bottom':'top')+':0">'+n+'</span>').join('')+'<u></u>';b.onclick=e=>{if(!e.detail)return;const r=b.getBoundingClientRect();mark('morph');anim=0;mt=[cl((e.clientX-r.left-18)/(r.width-36),0,1),cl((e.clientY-r.top-18)/(r.height-36),0,1)];an()};P.append(b);
  const an=()=>{[...A.children].forEach((x,i)=>x.classList.toggle('on',i===anim))};
  list(CN,(n,i)=>{mark('morph');anim=0;mt=[i&1,i>>1];an()},()=>false);P.append(el('h2','','Move by itself'));const A=el('div','l');['Still','Orbit','Drift','Lorenz'].forEach((n,i)=>{const x=el('button',i===anim?'on':'',n);x.onclick=()=>{mark('anim');anim=i;an()};A.append(x)});P.append(A);
  P.append(el('h2','','Corners'));const d=el('div','l');for(const[n,f]of[['Slower',()=>{aSp=Math.max(.02,aSp/1.5)}],['Faster',()=>{aSp=Math.min(4,aSp*1.5)}],['New corners',()=>{mark('cor');const w=mp.slice();mp=[0,0];send({m:mixAll()});corners(Math.floor(Math.random()*1e5)+1);mp=w}],...CN.map((n,k)=>['Keep this as '+n,()=>{mark('keep'+k);const a=MF.map(i=>toU(ALIST[i],val[i]));MF.forEach((i,j)=>C4[k][i]=a[j]);save()}])]){const x=el('button','',n);x.onclick=f;d.append(x)}P.append(d);padUp()}
 else if(w==='saved'){let V=[];try{V=JSON.parse(localStorage.getItem(SKEY+'-saved'))||[]}catch(e){}const d=el('div','g');for(let i=0;i<12;i++){const c=el('div','c');c.style.gridTemplateColumns='minmax(0,1fr) 76px';const a=el('button','m'),b=el('button','',V[i]?'Replace':'Save');b.style.fontSize='16px';a.append(el('span','','Slot '+(i+1)),el('b','',V[i]?PRESETS[cl(V[i].n|0,0,PRESETS.length-1)][0]+' '+(V[i].star||''):'empty'));a.onclick=()=>{if(V[i]){mark('load');unpack(V[i]);send({all:val.slice(0,AN)});title();draw(true);save()}};b.onclick=()=>{V[i]=pack();V[i].star='*';try{localStorage.setItem(SKEY+'-saved',JSON.stringify(V));draw(true)}catch(e){b.textContent='No room'}};c.append(a,b);d.append(c)}const r=el('button','','Redo');r.id='redo';r.style.cssText='width:100%;margin-bottom:6px';r.onclick=redo;P.append(r,d);hb()}
 else if(w==='looks'){list(Object.keys(LOOKS),n=>{mark('look');setLook(n);draw(true);save()},n=>n===look);const G=el('div','g');G.style.marginTop='8px';for(const id of['Lsk','Lgh','Lbl','Lap','Lhz','Lex'])G.append(tile(IX[id]));P.append(G)}
 else if(w==='routes'){for(let i=1;i<=12;i++)group(P,'Route '+i)}
 else{for(const q of w){const G=group(P,q);if(/^Meta/.test(q))P.insertBefore(stages(q[5]),G);if(q==='Riff'){const r=el('div');riff(r);P.insertBefore(r,G);if(val[IX.pM]!==5){const b=el('button','','Play the riff');b.style.width='100%';b.onclick=()=>{set(IX.pM,5);wake()};P.insertBefore(b,r)}}}}
 for(const b of $('tabs').children)b.classList.toggle('on',b.textContent===grp);P.scrollTop=keep?y:0}
const padUp=()=>{const u=document.querySelector('#pad u');if(u){u.style.left='calc(18px + '+mp[0]+'*(100% - 36px))';u.style.top='calc(18px + '+mp[1]+'*(100% - 36px))'}};
for(const t in GR){const b=el('button','',t);b.onclick=()=>{grp=t;draw()};$('tabs').append(b)}
function setLook(n){look=n;const s=LOOKS[n];LENS.forEach(p=>{val[IX[p.id]]=s[p.id]!=null?s[p.id]:p.def})}
function load(k,soft){if(!soft){glide=null;pend2=0;travT=0}cur=(k+PRESETS.length)%PRESETS.length;star='';const s=PRESETS[cur][1];ALIST.forEach((p,i)=>{if(p.id==='yOn')val[i]=1;else if(p.id!=='vol'&&p.id!=='vFrz'&&p.id[0]!=='y')val[i]=s[p.id]!=null?s[p.id]:p.def});mp=[0,0];mt=[0,0];corners(cur+1);setLook(PRESETS[cur][2]);send({all:val.slice(0,AN)});title();draw(true);save()}
$('prev').onclick=()=>{mark('load');load(cur-1)};$('next').onclick=()=>{mark('load');load(cur+1)};$('name').onclick=()=>{document.body.classList.remove('big');grp='Sounds';subs.Sounds='Browse';draw()};
$('dice').onclick=()=>{mark('dice'+Math.random());const no=/^(vol|trim|vFrz|bpm|gld|.Lvl|aA|aS|aR|pM|pP|vMix|x\d+.|q.T|.Oct|cH|cW|sq\d*|sqN|iT|tTun|oBas|oMon|pN|pK|pRo|tKey|bSem|y.+)$/;ALIST.forEach((p,i)=>{if(no.test(p.id))return;if(p.e){if(Math.random()<.18)val[i]=Math.floor(Math.random()*p.opts.length)}else{let u=toU(p,val[i])+(Math.random()+Math.random()-1)*.28;if(/^q.F/.test(p.id))u=Math.max(.35,u);if(p.id==='vEdge')u=Math.min(u,.6);val[i]=fromU(p,u)}});
 const r=1+Math.floor(Math.random()*12),D=[1,4,7,8,11,14,15,17,19,20,22,23,25];val[IX['x'+r+'S']]=1+Math.floor(Math.random()*15);val[IX['x'+r+'D']]=D[Math.floor(Math.random()*D.length)];val[IX['x'+r+'A']]=(Math.random()-.5)*.9;
 star=' *';mp=[0,0];mt=[0,0];corners(1+Math.floor(Math.random()*9999));send({all:val.slice(0,AN)});title();draw(true);save()};
$('frz').onclick=()=>{wake();set(IX.vFrz,val[IX.vFrz]>.5?0:1,true)};
// ---- play, pause, travel, timer
let playing=false,gain=null,sus=0,trav=0,travT=0,timer=0,timT=0,glide=null,pend2=0;const TR=[0,2,5,10,20],TI=[0,15,30,60,120];
const CALM=PRESETS.map((p,i)=>/Crystal Bass|Gorilla|Lead|Acid|Stutter|Edge$|Twin Suns|Low Orbit|Dust Radio|Rust Water|Marimba|Glass Rain/.test(p[0])?-1:i).filter(i=>i>=0);
const face=()=>{$('play').textContent=playing?'Pause':'Play';$('play').classList.toggle('on',playing)};
async function play(){playing=true;face();clearTimeout(sus);if(!started)await start();if(!started){playing=false;return face()}await ac.resume();const t=ac.currentTime;gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(gain.gain.value,t);gain.gain.linearRampToValueAtTime(1,t+.8)}
function pause(sec){playing=false;face();if(!started)return;const t=ac.currentTime,d=sec||1.6;gain.gain.cancelScheduledValues(t);gain.gain.setValueAtTime(gain.gain.value,t);gain.gain.linearRampToValueAtTime(0,t+d);clearTimeout(sus);sus=setTimeout(()=>{if(!playing)ac.suspend()},d*1000+120)}
$('play').onclick=()=>playing?pause():play();$('full').onclick=()=>$('full').classList.toggle('on',document.body.classList.toggle('big'));
let seed=1+Math.floor(Math.random()*1e6);$('newp').onclick=()=>{seed=1+Math.floor(Math.random()*1e6);send({seed});if(!playing)play();save()};
// travel: let the notes go, change the instrument while only the void is sounding, and glide the space to its new shape
function travel(){const k=CALM.indexOf(cur),to=CALM[(k+1+CALM.length)%CALM.length];send({p:IX.yOn,v:0});pend2=5;travel.to=to}
function tick(dt){if(!playing)return;if(timer){timT+=dt;if(timT>=TI[timer]*60){timer=0;timT=0;pause(25);if(subs[grp]==='Path')draw(true)}}
 if(trav&&!pend2&&!glide){travT+=dt;if(travT>=TR[trav]*60){travT=0;travel()}}
 if(pend2){pend2=Math.max(0,pend2-dt);if(!pend2){const old=val.slice(),lk=LENS.map(p=>val[IX[p.id]]);load(travel.to,true);const ids=LIST.map((p,i)=>!p.e&&(p.g==='Void'||p.g==='Echo'||i>=AN)?i:-1).filter(i=>i>=0);glide={t:0,a:old,b:val.slice(),ids};for(const i of ids)val[i]=old[i];send({all:val.slice(0,AN)})}}
 if(glide){glide.t=Math.min(1,glide.t+dt/8);const s=glide.t*glide.t*(3-2*glide.t),m=[];for(const i of glide.ids){const p=LIST[i];val[i]=fromU(p,toU(p,glide.a[i])*(1-s)+toU(p,glide.b[i])*s);if(i<AN)m.push(i,val[i])}send({m});if(glide.t>=1)glide=null}}
// ---- picture data. Tubes: the standing wave in each waveguide. Dust: measured partials on Schwarzschild orbits (from Umbra), life = the void's own decay
const cv=$('cv');let lens=null,W=0,H=0,qual=1;try{lens=makeLens(cv)}catch(e){console.error(e)}if(!lens)$('go').textContent='Tap to start (no picture: WebGL 2 is missing)';
cv.addEventListener('webglcontextlost',e=>{e.preventDefault()});cv.addEventListener('webglcontextrestored',()=>{try{lens=makeLens(cv)}catch(e){lens=null}});
new ResizeObserver(()=>{const r=cv.getBoundingClientRect();W=r.width;H=r.height}).observe(cv);
const live=new Map(),HF=new Float64Array(40);let hN=24;const hall=()=>{hN=HN[val[IX.yN]];hallF(val[IX.yT],hN,val[IX.yR]*(info?info.ro:1),HF)};const idx=n=>{const f=440*Math.pow(2,(n-69)/12);let b=0,m=9;for(let i=0;i<hN;i++){const d=Math.abs(Math.log(HF[i]/f));if(d<m){m=d;b=i}}return b};
function tubesIn(){if(!lens)return;lens.envT.fill(0);live.clear();hall();if(!playing)return;const T=info.tb,E=lens.envT,ve=new Map(info.vv.map(([n,e])=>[idx(n),e])),wet=val[IX.tM]>.01,wt=.55+.45*Math.min(1,val[IX.tM]*2);
 if(T)for(let b=0;b<T.length;b+=86){const n=idx(T[b]);live.set(n,[T[b+1],T[b+2]]);for(let q=0;q<2;q++){if(q&&!T[b+2])continue;const o=b+6+q*40;let pk=1e-9;for(let k=0;k<40;k++)pk=Math.max(pk,T[o+k]);const A=Math.min(3.4,Math.pow(Math.max(pk,(ve.get(n+N0)||0)*.16),.7)*4.2)*wt;for(let c=0;c<2;c++)for(let k=0;k<20;k++){const j=((n*2+q)*20+k)*2+c,s=T[o+c*20+k]/pk,v=A*s*s*s;if(v>E[j])E[j]=v}}}
 for(const[n,e]of info.vv){const i=idx(n);if(live.has(i)&&wet)continue;const v=Math.pow(e,.8)*.6;for(let k=0;k<20;k++)for(let c=0;c<2;c++){const j=(i*40+k)*2+c;if(v>E[j])E[j]=v}}}
const TUNR=[.25,.5,2/3,1,1.5,2,3,4],BRR=[1,1.2,1.25,4/3,Math.SQRT2,1.5,1.618034,2,3];
const tubeLen=(i,q)=>{if(i>=hN||q&&val[IX.tB]<.01)return 0;const a=live.get(i);let l=a&&a[q];if(!l){const key=val[IX.tKey]*(69+12*Math.log2(HF[i]/440))+(1-val[IX.tKey])*48;l=343.2/(2*440*Math.pow(2,(key-69)/12)*TUNR[val[IX.tTun]]*(q?BRR[val[IX.tBr]]:1))}return cl(l-.6133*val[IX.tRad]/1000*(1+val[IX.tOp]),.07,7)};
const dust=[],MAXD=520,R0=15,HC2=Math.sqrt(12);let FL=null,FR=null;
function emit(){if(!anL||document.hidden)return;if(!FL){FL=new Float32Array(anL.frequencyBinCount);FR=new Float32Array(anL.frequencyBinCount)}
 for(const[a,F,c]of[[anL,FL,0],[anR,FR,1]]){a.getFloatFrequencyData(F);const bw=ac.sampleRate/4096;let n=0;for(let k=2;k<F.length-2&&n<4;k++){const v=F[k];if(v>-72&&v>F[k-1]&&v>=F[k+1]&&v>F[k-2]+3&&v>F[k+2]+3){if(Math.random()>(v+78)/50)continue;const d=.5*(F[k-1]-F[k+1])/(F[k-1]-2*v+F[k+1]),f=(k+d)*bw;n++;
  const o=Math.log2(f/65.406),T=val[IX.vFrz]>.5?1e9:Math.max(.6,val[IX.vMid]*(f<300?val[IX.vLo]:f>2600?val[IX.vHi]:1)*(1+9*Math.max(0,val[IX.vEdge]*2-.2)));
  if(dust.length>=MAXD)dust.splice(0,20);const q={r:R0*(.8+.06*o),p:2*Math.PI*(o-Math.floor(o))-Math.PI/2,v:0,h:0,c,t:0,T,s:cl((v+80)/13-o*.22,.5,5),a:Math.min(1,(v+80)/45)};q.h=q.r/Math.sqrt(q.r-3);q.k=Math.log(q.h/(HC2*.985));dust.push(q)}}}}
const buf=new Float32Array(900*8);let wL=null,wR=null,last=0,slow=0,fine=0;const ST={tail:[0,0],wave:[0,0],w:[[0,9,0],[0,9,0],[0,9,0]],dust:buf,nB:0,nF:0,len:tubeLen,rad:.015};
const trail=[[],[],[]];
// the paths: a small light over the water for each, with the way it has come
function motes(n,dt){const k0=val[IX.Lfl]/14*(W<H?.8:W/H>2?1.45:1.15),a=info&&playing?info.w:[];for(let j=0;j<3;j++){const w=a[j],t=trail[j];ST.w[j][2]*=.93;if(!w){if(t.length)t.pop();}else{const z=3.4+10.5*Math.pow(w[1],1.15),x=w[0]*z*Math.min(3,W/H)/k0*.93,p=t[0];if(!p||Math.hypot(p[0]-x,p[1]-z)>.05)t.unshift([x,z]);if(t.length>46)t.pop();ST.w[j]=[x,z,ST.w[j][2]+(.35+w[2]-ST.w[j][2])*.12]}
 for(let i=t.length-1;i>=0&&n<898;i--){const[x,z]=t[i],u=1-i/46;buf.set([x,.34+.05*Math.sin(x*2+z),z,i?.02*u:.06,j===1?0:j===2?1:.45,i?u*u*1.1:6,0,0],n*8);n++}}return n}
function orbits(dt){const frozen=val[IX.vFrz]>.5,gt=dt*46;for(let i=dust.length-1;i>=0;i--){const d=dust[i];if(frozen&&d.T<1e8){d.T=1e9;d.t=0;d.k=0}else if(!frozen&&d.T>1e8){d.T=Math.max(.6,val[IX.vMid]);d.t=0;d.k=Math.log(d.h/(HC2*.985))}d.t+=dt;d.h*=Math.exp(-d.k*dt/(d.T*.82));
  let m=cl(Math.ceil(gt/(.06*Math.pow(Math.max(d.r,2.2),1.5))),2,10);const e=gt/m,h2=d.h*d.h;for(;m--&&d.r>2;){const r=d.r,i1=1/r,i2=i1*i1;d.v+=e*(-i2+h2*i2*i1-3*h2*i2*i2);d.r+=e*d.v;d.p+=e*d.h/(d.r*d.r)}
  if(d.r<=2.02||d.t>d.T||d.r>40)dust.splice(i,1)}
 let n=0;for(let pass=0;pass<2;pass++){for(const d of dust){const s=Math.sin(d.p),co=Math.cos(d.p);if((s<0)!==!pass)continue;const al=d.a*(1-d.t/d.T)*Math.sqrt(Math.max(0,1-2/d.r))*Math.min(1,d.t*6+.1);if(al<.02)continue;const r=d.r*VS,z=VOIDP[2]-s*r*.95;if(z<2.5)continue;buf.set([VOIDP[0]+co*r,VOIDP[1]-s*r*.3+co*r*.14,z,.014+d.s*.012,d.c,al*(.5+d.s*.42),0,0],n*8);n++}if(!pass)ST.nB=n;else{n=motes(n,dt); ST.nF=n-ST.nB}}}
const LV={};const lensVals=()=>{for(const p of LENS)LV[p.id]=val[IX[p.id]];return LV};
let mT=0;
function morph(dt){
 if(anim){aT+=dt*aSp;if(anim===1)mt=[.5+.47*Math.cos(aT*.5+3.9),.5+.47*Math.sin(aT*.5+3.9)];else if(anim===2)mt=[.5+.3*Math.sin(aT*.23+4.5)+.19*Math.sin(aT*.61),.5+.3*Math.sin(aT*.31+4.6)+.19*Math.sin(aT*.47+1)];else{for(let n=0;n<4;n++){const h=dt*aSp*.12,s=lz;const dx=10*(s[1]-s[0]),dy=s[0]*(28-s[2])-s[1],dz=s[0]*s[1]-8/3*s[2];s[0]+=h*dx;s[1]+=h*dy;s[2]+=h*dz}mt=[cl(.5+lz[0]/42,0,1),cl((lz[2]-2)/46,0,1)]}}
 if(Math.abs(mt[0]-mp[0])+Math.abs(mt[1]-mp[1])>1e-4){const k=1-Math.exp(-dt/.22);for(let i=0;i<2;i++){mp[i]+=(mt[i]-mp[i])*k;if(Math.abs(mt[i]-mp[i])<4e-4)mp[i]=mt[i]}mT+=dt;if(mT>.03||mp[0]===mt[0]&&mp[1]===mt[1]){mT=0;const m=mixAll();if(m.length)send({m});for(const i in tiles)if(+i<AN&&!LIST[i].e)tiles[i]();if(!anim)save()}padUp()}
}
function frame(ts){requestAnimationFrame(frame);if(document.hidden)return;const dt=cl((ts-last)/1000||.016,.001,.05),raw=ts-last;last=ts;
 if(playing)morph(dt);
 if(!lens||!W)return;
 if(anL){if(!wL){wL=new Float32Array(2048);wR=new Float32Array(2048)}anL.getFloatTimeDomainData(wL);anR.getFloatTimeDomainData(wR);let a=0,b=0;for(let i=0;i<96;i++){a+=wL[i];b+=wR[i]}ST.wave[0]=a/96;ST.wave[1]=b/96}
 const t=info?info.tail:[0,0];for(let i=0;i<2;i++)ST.tail[i]+=(t[i]-ST.tail[i])*Math.min(1,dt*8);ST.rad=val[IX.tRad]/1000;orbits(dt);
 if(raw<120){if(raw>27){slow++;fine=0}else{fine++;slow=Math.max(0,slow-.25)}if(slow>40&&qual>.5){qual*=.82;slow=0}else if(fine>900&&qual<1){qual=Math.min(1,qual*1.1);fine=0}}
 const s=Math.min(2,devicePixelRatio||1)*qual*Math.min(1,Math.sqrt(1.1e6/(W*H*4)));lens.render(ST,lensVals(),Math.max(2,Math.round(W*s)),Math.max(2,Math.round(H*s)),dt)}
$('lk').onclick=()=>{const k=Object.keys(LOOKS);mark('look');setLook(k[(k.indexOf(look)+1)%k.length]);draw(true);save()};
$('shot').onclick=()=>{if(!lens)return;const m=Math.min(2600,lens.g.getParameter(lens.g.MAX_TEXTURE_SIZE)),a=W/H,w=Math.round(a>1?m:m*a),h=Math.round(a>1?m/a:m);lens.render(ST,lensVals(),w,h,0,true);cv.toBlob(b=>{if(!b)return;const i=$('simg');if(i.src)URL.revokeObjectURL(i.src);i.src=URL.createObjectURL(b);$('still').hidden=false},'image/jpeg',.95)};
$('sx').onclick=()=>{$('still').hidden=true};
// ---- begin
let s0=null;try{s0=JSON.parse(localStorage.getItem(SKEY))}catch(e){}
if(s0&&s0.o){unpack(s0);anim=cl(s0.anim|0,0,3);aSp=cl(+s0.aSp||.16,.02,4);trav=cl(s0.trav|0,0,4);seed=+s0.seed||seed;val[IX.vFrz]=0;title();draw()}else load(0);
hb();hall();face();requestAnimationFrame(frame);
window.__h={play,pause,travel,tick,get playing(){return playing},get trav(){return trav},get val(){return val},IX,LIST,LENS,AN,dust,ST,lens:()=>lens,set,load,setLook,LOOKS,PRESETS,send,get mp(){return mp},set info(v){info=v;tubesIn()},get info(){return info},get ac(){return ac},anL:()=>anL,lensVals,go(g,s){grp=g;if(s)subs[g]=s;draw()},GR};
