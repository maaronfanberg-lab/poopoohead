// SCATTER 2 — shared description of every module and knob (used by engine, screen and tests)
const SCH=(()=>{
const clamp=(x,a,b)=>x<a?a:x>b?b:x;
const E=(a,b)=>v=>a*Math.pow(b/a,v), L=(a,b)=>v=>a+(b-a)*v, I=(a,b)=>v=>Math.round(a+(b-a)*v);
const pct=v=>Math.round(v*100)+'%', hz=x=>x>=1000?(x/1000).toFixed(x>=1e4?1:2)+'k':Math.round(x)+'', ms=x=>x>=1?x.toFixed(2)+' s':Math.round(x*1000)+' ms';
const sg=x=>(x>0?'+':'')+x, id=v=>v;
// [key,label,map,default,format(normalised,mapped),kind]  kind: ''=dice knob, 'c'=plain chance, 'n'=steps count of the knob
const P=(k,l,m,d,f,o)=>({k,l,m,d,f:f||((v)=>pct(v)),c:!!(o&&o.c),n:(o&&o.n)||100});
const hzF=(v,x)=>hz(x)+' Hz', msF=(v,x)=>ms(x), biF=(v,x)=>sg(Math.round(x*100))+'%', stF=(v,x)=>sg(Math.round(x*10)/10)+' st';
const gain=v=>v<=0?0:Math.pow(v*2,1.66);
const lvF=(v,x)=>v<=0?'off':sg((20*Math.log10(x)).toFixed(1))+' dB';
const panF=(v,x)=>Math.abs(x)<.005?'centre':(x<0?'L ':'R ')+Math.round(Math.abs(x)*50);
const hpF=(v,x)=>v<=0?'off':hz(x)+' Hz', lpF=(v,x)=>v>=1?'open':hz(x)+' Hz';
const HP=P('hp','Low cut',E(20,12000),0,hpF), LP=P('lp','High cut',E(60,20000),1,lpF), RES=P('res','Resonance',id,0);
const BIT=P('bit','Bit depth',L(1,16),1,(v,x)=>v>=1?'clean':x.toFixed(1)+' bit'), SMP=P('smp','Sample rate',E(.012,1),1,(v,x)=>v>=1?'clean':hz(x*48000)+' Hz');
const LEV=P('lev','Level',gain,.5,lvF);
const STRIP=[P('drv','Drive',id,0),P('rm','Ring amount',id,0),P('rf','Ring pitch',E(20,6000),.3,hzF),HP,LP,RES,BIT,SMP,P('fold','Fold',id,0),
 P('d1','Echo 1',id,0),P('d2','Echo 2',id,0),P('rv','Reverb',id,0),P('pan','Pan',L(-1,1),.5,panF),LEV,P('cv','Trigger effects',id,1,null,{c:1})];
const SAMP=[P('spd','Speed',E(.125,8),.5,(v,x)=>x.toFixed(2)+'×'),P('trn','Transpose',I(-36,36),.5,stF,{n:72}),P('rev','Play backwards',id,0,null,{c:1}),P('st','Start point',id,0),
 P('atk','Attack',v=>v*v*v*.8,0,msF),P('len','Length',v=>v>=1?999:.008*Math.pow(500,v),1,(v,x)=>v>=1?'full':ms(x)),P('shp','Fade shape',E(.4,7),.55,(v,x)=>'^'+x.toFixed(1)),
 P('bnd','Pitch bend',I(-48,48),.5,stF,{n:96}),P('bt','Bend time',E(.005,1),.45,msF)];
const SLI=[P('sl','Slices',v=>Math.max(1,Math.round(Math.pow(64,v))),.5,(v,x)=>x+'',{n:64}),P('sr','Random slice',id,0,null,{c:1})];
const GRA=[P('gs','Grain size',E(.005,.25),.55,msF),P('gd','Grain spacing',E(.003,.25),.45,msF),P('gj','Grain scatter',id,.2),P('gt','Grain travel',L(-2,2),.75,(v,x)=>x.toFixed(2)+'×')];
const KICK=[P('kv','Kick level',gain,.5,lvF),P('kp','Kick pitch',E(25,400),.24,hzF),P('kl','Kick length',E(.03,2.5),.55,msF),P('kb','Kick punch',E(1,16),.55,(v,x)=>x.toFixed(1)+'×'),P('kc','Kick click',id,.35),P('kt','Kick grit',id,.2)];
const FMP=[P('nt','Note',I(12,108),.375,(v,x)=>['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'][x%12]+(Math.floor(x/12)-1),{n:96}),P('nl','Note length',E(.02,5),.5,msF)];
for(let o=1;o<=3;o++)FMP.push(P('r'+o,'Op '+o+' ratio',v=>Math.round((v*72-36)*2)/2,.5,stF,{n:144}),P('m'+o,'Op '+o+' amount',id,o==3?.7:.3),P('e'+o,'Op '+o+' fade',E(.02,1),o==3?1:.7,(v,x)=>Math.round(x*100)+'%'));
const SLC=[P('spd','Speed',L(-2,2),.75,(v,x)=>x.toFixed(2)+'×'),P('st','Start point',id,0),P('en','End point',id,1),P('gr','Grain',id,0),P('su','Sustain',id,.5)];
const THR=P('thr','Trigger needed',v=>v*8,.125,(v,x)=>x.toFixed(1),{c:1,n:16}),PRB=P('prb','Chance on',id,.5,null,{c:1});
const BI=L(-1,1);
const FX={
 FLT:{l:'Filter',c:0,k:[HP,LP,RES]},
 FLG:{l:'Flanger',c:1,k:[P('del','Delay',E(.0003,.012),.5,(v,x)=>(x*1000).toFixed(1)+' ms'),P('fdb','Feedback',BI,.75,biF)]},
 PHA:{l:'Phaser',c:1,k:[P('amt','Amount',id,.8),P('frq','Frequency',E(100,8000),.5,hzF)]},
 RM:{l:'Ring mod',c:1,k:[P('amt','Amount',id,.7),P('frq','Frequency',E(20,6000),.4,hzF)]},
 CRS:{l:'Crusher',c:0,k:[P('bit','Bit depth',L(1,16),.35,BIT.f),P('smp','Sample rate',E(.012,1),.6,SMP.f)]},
 GR1:{l:'Grains 1',c:2,k:[P('smt','Smooth',id,.5),P('jit','Scatter',id,.35),P('dst','Grain spacing',E(.004,.2),.45,msF),P('spd','Travel',L(-2,2),.625,(v,x)=>x.toFixed(2)+'×'),P('pch','Pitch',I(-24,24),.5,stF,{n:48}),P('siz','Grain size',E(.005,.25),.5,msF)]},
 GR2:{l:'Grains 2',c:2,k:[P('smt','Smooth',id,.5),P('lok','Pitch follows size',id,.5),P('jit','Scatter',id,.35),P('dst','Grain spacing',E(.004,.2),.45,msF),P('spd','Travel',L(-2,2),.625,(v,x)=>x.toFixed(2)+'×'),P('siz','Grain size',E(.005,.25),.5,msF)]},
 SPN:{l:'Turntable',c:3,k:[P('brk','Brake',id,.6),P('acc','Push / pull',BI,.5,biF),P('cue','Jump back',id,.2),P('par','Split sides',id,.1)]},
 GLT:{l:'Glitch steps',c:4,k:[P('on','Turn on',id,.5,null,{c:1}),P('off','Turn off',id,.5,null,{c:1}),P('tri','Triplets',id,.2),P('hld','Hold',id,1)]},
 RPT:{l:'Repeater',c:4,k:[P('siz','Repeat size',v=>Math.pow(2,-5+v*5),.4,(v,x)=>(x*4).toFixed(2)+'/16'),P('num','Repeats',I(1,16),.4,(v,x)=>x+'',{n:15}),P('tri','Triplets',id,.2),P('hld','Hold',id,1),P('amp','Fade in / out',BI,.5,biF),P('pch','Pitch step',I(-12,12),.5,stF,{n:24})]},
 LV1:{l:'Level 1',c:0,k:[LEV]},LV2:{l:'Level 2',c:0,k:[LEV]},
 SN1:{l:'Send 1',c:5,k:[P('d1','Echo 1',id,.3),P('d2','Echo 2',id,0),P('rv','Reverb',id,.3)]},
 SN2:{l:'Send 2',c:5,k:[P('d1','Echo 1',id,0),P('d2','Echo 2',id,.4),P('rv','Reverb',id,.3)]}
};
const NOTHR={FLG:1,PHA:1,RM:1};const NOPRB={GLT:1,LV1:1,LV2:1,SN1:1,SN2:1};
for(const f in FX){if(!NOPRB[f])FX[f].k=[PRB,...FX[f].k];if(!NOTHR[f])FX[f].k=[THR,...FX[f].k]}
const FXN=Object.keys(FX);
const TIM=(k,l,d)=>P(k,l,E(.125,8),d,(v,x)=>x.toFixed(2)+'/16',{n:96});
const D16=v=>Math.log(v/.125)/Math.log(64);
const DEFS={
 DL1:[TIM('tim','Echo time',D16(3)),P('fdb','Feedback',BI,.75,biF),P('spt','Swap sides',id,.8),P('lr','Wobble rate',E(.05,12),.3,(v,x)=>x.toFixed(2)+' Hz'),P('la','Wobble amount',id,0),HP,P('lp','High cut',E(60,20000),.75,lpF),RES,P('d2','To echo 2',id,0),P('rv','To reverb',id,.15),LEV],
 DL2:[TIM('tl','Left time',D16(4)),TIM('tr','Right time',D16(3)),P('fdb','Feedback',BI,.75,biF),P('spt','Swap sides',id,0),P('hp','Low cut',E(20,12000),.35,hpF),P('lp','High cut',E(60,20000),.8,lpF),RES,P('rv','To reverb',id,.1),LEV],
 RVB:[P('siz','Room size',id,.55),P('dmp','Damping',id,.35),P('hp','Low cut',E(20,12000),.3,hpF),P('lp','High cut',E(60,20000),.85,lpF),LEV],
 HGR:[P('trg','Beep chance',id,.2,null,{c:1}),P('rpt','Beep again',id,.1,null,{c:1}),P('pit','Pitch',E(200,8000),.6,hzF),P('rto','Mod ratio',v=>Math.round((v*72-36)*2)/2,.5,stF,{n:144}),P('mod','Mod depth',id,.25),P('blen','Beep length',E(.01,.6),.4,msF),P('d1','Echo 1',id,.3),P('rv','Reverb',id,.4),P('lev','Level',gain,.3,lvF)],
 MST:[P('pre','Level in',L(-24,24),.5,(v,x)=>sg(x.toFixed(1))+' dB',{n:96}),P('drv','Drive',id,.1),P('cmp','Glue',id,.3),P('pun','Punch',id,.2),P('bas','Bass',id,.12),P('tlt','Tilt dark / bright',BI,.58,biF),P('wid','Width',v=>v*2,.65,(v,x)=>Math.round(x*100)+'%'),P('lou','Loudness',L(0,18),.25,(v,x)=>'+'+x.toFixed(1)+' dB')]
};
DEFS.MIC=[P('gin','Mic boost',L(0,42),.62,(v,x)=>'+'+Math.round(x)+' dB'),P('gat','Cut quiet sounds',id,.15,(v)=>v<=0?'off':Math.round(-75+50*v)+' dB'),P('sns','Hit sensitivity',id,.5,null,{c:1}),...STRIP.map(d=>d.k==='lev'?P('lev','Level',gain,.5,lvF):d)];
const TEX=[P('pch','Pitch',I(-24,24),.5,stF,{n:48}),P('siz','Grain size',E(.01,.4),.7,msF),P('dst','Grain spacing',E(.005,.3),.5,msF),P('jit','Scatter',id,.5),P('spd','Travel',BI,.6,(v,x)=>x.toFixed(2)+'×'),P('st','Start point',id,0),HP,LP,RES,P('rv','Reverb',id,.3),P('pan','Pan',L(-1,1),.5,panF),P('lev','Level',gain,0,lvF)];
DEFS.TX1=TEX;DEFS.TX2=TEX;
for(let b=1;b<=6;b++)DEFS['B'+b]=[P('lev','Level',v=>gain(v),.5,lvF),P('drv','Distortion',id,0)];
for(const f in FX)DEFS[f]=FX[f].k;
DEFS.I0=[...KICK,...SAMP,...SLI,...GRA,...STRIP];
for(let i=1;i<14;i++)DEFS['I'+i]=(i==6||i==7)?[...FMP,...STRIP]:[...SAMP,...SLI,...GRA,...STRIP];
DEFS.I14=[...SLC,...STRIP];
const INAME=['A1','A2','A3','B1','B2','B3','FM1','FM2','C1','C2','C3','C4','C5','C6','Slicer'];
const SEQS=[{l:'Kit A',i:[0,1,2]},{l:'Kit B',i:[3,4,5]},{l:'FM',i:[6,7]},{l:'Kit C',i:[8,9,10,11,12,13]},{l:'Slicer',i:[14]},{l:'Glitch',i:[]}];
const LTG={};for(const k in DEFS)LTG[k]=DEFS[k].filter(d=>!d.c).map(d=>d.k);
const LFO0=()=>({sh:0,rt:0,am:0,sk:0,cy:1,re:1,sah:0,tg:[]});
const SHAPES=['Sine','Triangle','Saw','Square','Random','Noise'];
const WAVES=['Sine','Saw','Square','Random','Noise'];
const ALGS=['1→2→3','1+2→3','1→2, 1→3','1→2, 3','1, 2, 3'];
// ---- patcher geometry: a node feeds every node below it that sits inside its arc ----
const PIN=['FX1','FX2','FX3'],POUT=['BUS4','BUS5','BUS6'];
function wires(nodes){const names=Object.keys(nodes).filter(n=>!nodes[n].park).sort((a,b)=>nodes[a].y-nodes[b].y||nodes[a].x-nodes[b].x),w=[];
 for(const a of names){const A=nodes[a];if(POUT.includes(a))continue;for(const b of names){if(a===b||PIN.includes(b))continue;const B=nodes[b],dy=B.y-A.y,dx=B.x-A.x;if(dy<=0)continue;
  if(Math.hypot(dx,dy)<=A.r&&Math.abs(Math.atan2(dx,dy))*180/Math.PI<=A.w)w.push([a,b])}}
 return{order:names,w}}
function defPatch(){const n={};const put=(k,x,y,w,r)=>n[k]={x,y,w:w||14,r:r||30};
 put('FX1',18,5);put('FX2',50,5);put('FX3',82,5);
 put('FLT',18,28);put('GR1',18,51);put('SPN',18,74);
 put('RM',50,28);put('CRS',50,51);put('GLT',50,74);
 put('FLG',82,24,14,26);put('RPT',82,44,14,26);put('SN1',82,62,14,24);put('LV1',82,79,14,24);
 put('BUS4',18,97);put('BUS5',50,97);put('BUS6',82,97);
 for(const k of ['PHA','GR2','LV2','SN2'])n[k]={x:50,y:50,w:14,r:30,park:1};
 return n}
function defMod(key){const k={};for(const d of DEFS[key])k[d.k]=[d.d,0,0];const m={k};
 if(key[0]==='I'){const i=+key.slice(1);m.bus=[1,0,0,0,0,0,1];m.lfo=LFO0();m.voi=i==14?1:4;
  if(i==6||i==7){m.alg=0;m.wv=[0,0,0]}else if(i<14){m.smp=0;m.mode=0;m.dir=0}else{m.smp=0;m.div=16;m.bars=0}
  if(i==0){m.ktr=1;m.son=1}}
 if(key==='MIC'){m.on=0;m.sp=0;m.bus=[0,0,0,1,0,0,1];m.lfo=LFO0()}
 if(FX[key])m.sw=1; // 0 off · 1 dice · 2 always on
 if(key==='DL1'||key==='DL2'||key==='RVB')m.out=key==='DL1'?3:4;
 if(key==='HGR'){m.on=0;m.bus=2}
 if(key==='TX1'||key==='TX2'){m.on=0;m.smp=0;m.bus=2;m.lfo=LFO0()}
 if(key[0]==='B'&&key.length==2)m.ms=(key==='B3'||key==='B6')?1:0;
 return m}
function blank(){const S={v:2,bpm:120,swing:0,seed:2121,dj:{p:0,l:8},vol:.8,sq:[],m:{},cut:[0,0,0,0],patch:defPatch(),
  t1:{sc:[1,0,0,0,0,0,0,0,0,0,0,0,0],oc:[0,1,1,1,0],op:0,pr:0,tg:new Array(15).fill(0)},t2:{nt:[],di:0,tg:new Array(15).fill(0)},
  xl:[0,1,2].map(()=>Object.assign(LFO0(),{tg:''}))};
 SEQS.forEach((q,i)=>{const rows=Math.max(1,q.i.length);S.sq.push({n:4,res:new Array(32).fill(4),c:Array.from({length:rows},()=>new Array(256).fill(0)),tr:new Array(rows).fill(1),add:0,mu:new Array(rows).fill(0),on:1})});
 for(const k in DEFS)S.m[k]=defMod(k);
 return S}
// older saved beats gain any module added later
function fix(S){for(const k in DEFS){const m=S.m[k]||(S.m[k]=defMod(k));for(const d of DEFS[k])if(!m.k[d.k])m.k[d.k]=[d.d,0,0]}return S}
return{fix,clamp,DEFS,FX,FXN,INAME,SEQS,SHAPES,WAVES,ALGS,PIN,POUT,NOTHR,NOPRB,wires,blank,defMod,defPatch,LFO0,LTG,D16,gain}
})();
if(typeof module!=='undefined')module.exports=SCH;
