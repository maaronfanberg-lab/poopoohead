// Builds engine.js from the untouched Umbra core plus add.js. Every edit must match exactly once or the build stops.
const fs=require('fs'),d=__dirname;let s=fs.readFileSync(d+'/umbra-core.js','utf8');let n=0;
const ed=(a,b)=>{const k=s.split(a).length-1;if(k!==1)throw new Error('edit '+n+' matched '+k+' times: '+a.slice(0,80));s=s.replace(a,()=>b);n++};
ed("// UMBRA engine:","// HALATION engine. Core: Umbra,");
s=`const HN=[8,12,16,24,32,40];
// frequencies of the tubes in the hall, lowest first: whole-number multiples, a chain of pure 3:2, powers of the golden ratio, primes, whole-number divisions
function hallF(t,N,r,F){const PR=[2,3,5,7,11,13,17,19,23,29,31,37,41,43,47,53,59,61,67,71,73,79,83,89,97,101,103,107,109,113,127,131,137,139,149,151,157,163,167,173];for(let i=0;i<N;i++){let f;if(t===0)f=r*(i+1);else if(t===1){const o=Math.log2(1.5)*(i%7);f=r*Math.pow(2,o-Math.floor(o)+Math.floor(i/7))}else if(t===2){const o=i*Math.log2(1.6180339887)/4.6;f=r*Math.pow(2,(o-Math.floor(o))*4.6)}else if(t===3)f=r*PR[i]/2;else f=r*N/(i+1);F[i]=f}const G=Array.from(F.slice(0,N)).sort((a,b)=>a-b);for(let i=0;i<N;i++){let f=G[i];while(f>2300)f/=2;F[i]=f}}
`+s;
const TABS="['Saw Square','Bessel','Formant','Primes','Weierstrass','Logistic','Zeta','Thue Morse','Chebyshev','Kepler','Van der Pol','Cantor']";
ed("e('wTab','Wave','Table',['Saw Square','Bessel','Formant','Primes','Weierstrass','Logistic'],0);","const TN="+TABS+";e('wTab','Wave','Table',TN,0);");
ed("['Off','Low pass','Band pass','High pass','Comb']","['Off','Low pass','Band pass','High pass','Comb','Low pass 24','Notch','Vowel']");
ed("'Key','Void tail']","'Key','Void tail','LFO 3','LFO 4','Meta 3','Meta 4','Envelope 3','Tubes']");
ed("'Void edge','Void size']","'Void edge','Void size','Wave A shape 1','Wave A shape 2','Wave B position','Wave B level','Wave B shape 1','B into A','Insert drive','Tube mix','Tube opening','Tube length','Second tube','Echo mix','Breath']");
ed("['Off','Up','Down','Walk','Chord']","['Off','Up','Down','Walk','Chord','Riff']");
ed("return L})();\nconst IX",`
// ---- Halation
const MODE=['Bend','Standard','Mirror','Hard sync','Wrap','Formant','Resonance','Gorilla','Random','Jitter'],STK=['1','2','3','4'];
e('wMod','Wave','Read',MODE,0);c('w1','Wave','Shape 1',0,1,.3);c('w2','Wave','Shape 2',0,1,0);c('wDul','Wave','Dull',0,1,0);e('wStk','Wave','Stack',STK,0);c('wSpd','Wave','Stack spread',0,60,14,0,'ct');c('wPM','Wave','B into A',0,1,0);
c('bLvl','Wave B','Level',0,1,0);e('bTab','Wave B','Table',TN,9);c('bPos','Wave B','Position',0,1,.4);e('bMod','Wave B','Read',MODE,1);c('b1','Wave B','Shape 1',0,1,.3);c('b2','Wave B','Shape 2',0,1,0);c('bBend','Wave B','Bend',-1,1,0);c('bDul','Wave B','Dull',0,1,0);
e('bOct','Wave B','Octave',['-2','-1','0','+1','+2'],2);e('bSem','Wave B','Interval',['−7','−5','0','+3','+4','+5','+7','+9','+10'],2);c('bFin','Wave B','Fine',-50,50,6,0,'ct');c('bStag','Wave B','Stagger',0,1,.2);e('bStk','Wave B','Stack',STK,0);c('bSpd','Wave B','Stack spread',0,60,14,0,'ct');
e('iT','Insert','Type',['Off','Fold','Clip','Crush','Ring'],0);c('iDrv','Insert','Drive',0,1,.4);c('iOff','Insert','Offset',0,1,0);c('iMix','Insert','Mix',0,1,1);
for(const k of['1','2'])c('q'+k+'D','Filter '+k,'Drive',0,1,0);
c('gW','Envelope 3','Delay',0,4,0,0,'s');c('gA','Envelope 3','Attack',.002,8,.4,1,'s');c('gD','Envelope 3','Decay',.01,12,2,1,'s');e('gL','Envelope 3','Repeat',['Once','Loop'],0);
for(const k of['3','4']){e('l'+k+'W','LFO '+k,'Shape',['Sine','Triangle','Ramp','Square','Lorenz'],k==='3'?1:4);c('l'+k+'R','LFO '+k,'Rate',.02,20,k==='3'?.07:.4,1,'Hz');c('l'+k+'S','LFO '+k,'Stagger',0,1,.5);c('l'+k+'M','LFO '+k,'Mirror',0,1,0)}
for(const k of['3','4']){e('m'+k+'R','Meta '+k,'Cycle',BEATS,k==='3'?3:5);e('m'+k+'P','Meta '+k,'Play',['Loop','Once','Ping pong'],0);e('m'+k+'N','Meta '+k,'Stages',['2','3','4','5','6','7','8'],6);c('m'+k+'C','Meta '+k,'Curve',-1,1,0);c('m'+k+'G','Meta '+k,'Stagger',0,1,.15);c('m'+k+'M','Meta '+k,'Mirror',0,1,0);
for(let i=0;i<8;i++)c('m'+k+'v'+i,'_m'+k,'Stage '+(i+1),0,1,[.1,.8,.4,1,.2,.6,.9,.3][(i*(k==='3'?5:7))%8])}
for(let i=7;i<=12;i++){e('x'+i+'S','Route '+i,'From',SRC,0);e('x'+i+'D','Route '+i,'To',DST,0);c('x'+i+'A','Route '+i,'Amount',-1,1,0)}
c('tM','Tubes','Mix',0,1,0);e('tTun','Tubes','Tuning',['-2 oct','-1 oct','-5th','Note','+5th','+1 oct','+oct 5th','+2 oct'],3);c('tOp','Tubes','Opening',0,1,1);c('tRad','Tubes','Radius',2,80,15,1,'mm');c('tRing','Tubes','Ring',.3,80,6,1,'x');c('tHit','Tubes','Listen at',0,1,.25);c('tBth','Tubes','Breath',0,1,0);c('tDt','Tubes','Ear detune',0,50,4,0,'ct');c('tKey','Tubes','Key follow',0,1,1);
c('tB','Tubes','Second tube',0,1,0);e('tBr','Tubes','Second ratio',['1:1','6:5','5:4','4:3','√2','3:2','φ','2:1','3:1'],5);c('tCp','Tubes','Couple',0,1,.3);
e('cH','Chord','Chord',['Off','Octave','Fifth','Power','Minor','Major','Sus 2','Sus 4','Minor 7','Major 7','Minor 9','Fourths','Cluster'],0);c('cS','Chord','Strum',0,.25,0,0,'s');e('cW','Chord','Voicing',['Close','Open'],0);
const NUM=[...Array(16)].map((_,i)=>i+1+'');e('pN','Arp','Pattern length',NUM,15);e('pK','Arp','Pulses',NUM,15);e('pRo','Arp','Rotate',['0','1','2','3','4','5','6','7'],0);c('pSw','Arp','Swing',0,.6,0);
const SQ=['rest'];for(let i=-12;i<=12;i++)SQ.push((i>0?'+':i<0?'−':'')+Math.abs(i));e('sqN','Riff','Riff length',NUM,7);for(let i=0;i<16;i++)e('sq'+i,'_sq','Step '+(i+1),SQ,[13,0,16,20,0,25,23,20,13,0,15,18,0,20,25,18][i]);
c('dMix','Echo','Mix',0,1,0);e('dT','Echo','Time',['1/32','1/16','1/8 T','1/8','1/8 dot','1/4','1/4 dot','1/2'],4);c('dFb','Echo','Feedback',0,.96,.45);c('dTone','Echo','Tone',0,1,.6);c('dPP','Echo','Ping pong',0,1,1);c('dWob','Echo','Wobble',0,1,.15);
e('yOn','_path','Play',['Off','On'],0);e('yP','Path','Path',['Lorenz','Rössler','Duffing','Drift'],0);c('yPc','Path','Pace',.04,3,.17,1,'x');e('yK','Path','Tubes at once',['1','2','3','4'],1);e('yW','Path','Paths',['One','Two','Three'],1);e('yT','Path','Tube lengths',['Harmonic','Pure fifths','Golden','Primes','Undertone'],1);e('yN','Path','Tubes in hall',HN.map(String),3);c('yR','Path','Longest tube',25,130,55,1,'Hz');e('yM','Path','Root moves',['Never','1 min','2 min','5 min','10 min'],2);c('yG','Path','Gusts',0,1,.5);
c('oBas','Output','Bass',0,12,0,0,'dB');c('oMon','Output','Bass to centre',0,1,0);
return L})();
const IX`);
ed("const CB=32,NV=8,","const CB=32,NV=12,");
// six more tables
ed(" else{const r=2.8+1.2*q;",` else if(tab===6)for(let k=1;k<H;k++){const t=(3+q*40)*Math.log(k),a=1/Math.sqrt(k);A[k]=a*Math.cos(t);B[k]=a*Math.sin(t)} // terms of zeta(1/2+it), t 3 to 43
 else if(tab===7)for(let k=1;k<H;k++){let b=0,x=k-1;while(x){b^=x&1;x>>=1}const w=k===1?1:Math.min(1,q*H*.12+.6/(k))*Math.max(0,Math.min(1,(2+q*90-k)*.5+1));B[k]=(b?-1:1)*w/Math.pow(k,.75)}
 else if(tab>=8){const re=new Float64Array(WN),im=new Float64Array(WN);
  if(tab===8){const d=1+q*11,n=d|0,u=d-n;for(let i=0;i<WN;i++){const t=TAU*i/WN,x=Math.sin(t),ac=Math.acos(Math.max(-1,Math.min(1,x*.999)));re[i]=Math.cos(n*ac)*(1-u)+Math.cos((n+1)*ac)*u+.35*x}}
  else if(tab===9){const e=.97*Math.sqrt(q);for(let i=0;i<WN;i++){const M=TAU*i/WN;let E=M+e*Math.sin(M);for(let n=0;n<12;n++)E-=(E-e*Math.sin(E)-M)/(1-e*Math.cos(E));re[i]=Math.cos(E)*.7+Math.sqrt(1-e*e)*Math.sin(E)*.7}}
  else if(tab===10){const mu=.05+q*q*9;let x=2,y=0;const h=.002;const st=()=>{const f=(x,y)=>mu*(1-x*x)*y-x;const a=y,b=f(x,y),c=y+h*.5*b,d=f(x+h*.5*a,c),e=y+h*.5*d,g=f(x+h*.5*c,e),p=y+h*g,r=f(x+h*e,p);x+=h/6*(a+2*c+2*e+p);y+=h/6*(b+2*d+2*g+r)};for(let n=0;n<40000;n++)st();let g=0;while(!(g<0&&x>=0)){g=x;st()}const X=[x];g=x;do{g=x;st();X.push(x)}while(!(g<0&&x>=0));for(let i=0;i<WN;i++){const u=i/WN*(X.length-1),j=u|0;re[i]=X[j]+(X[j+1]-X[j])*(u-j)}}
  else{const c=.34+.32*q*.98;const F=t=>{let y=0,s=1;for(let n=0;n<18;n++){if(t<c*.75){t/=c*.75;s*=.5}else if(t>1-c*.75){y+=s*.5;t=(t-(1-c*.75))/(c*.75);s*=.5}else return y+s*.5}return y};for(let i=0;i<WN;i++)re[i]=F(i/WN)-i/WN*(.25+.75*q)}
  fft(re,im,false);for(let k=1;k<H;k++){A[k]=re[k];B[k]=-im[k]}}
 else{const r=2.8+1.2*q;`);
ed("const NT=6,WT=[]","const NT=12,WT=[]");
ed("c('trim','Output','Patch level',0,2,1,0,'x')","c('trim','Output','Patch level',0,6,1,0,'x')");
// voice state
ed("mt:[0,0],mL:[0,0],mR:[0,0],","mt:[0,0,0,0],mL:[0,0,0,0],mR:[0,0,0,0],root:60,fresh2:true,oph:new Float64Array(16),opar:new Uint8Array(16),oj:new Float64Array(64),opos:new Float64Array(4),odc:new Float64Array(4),ip:new Float64Array(2),ih:new Float64Array(2),ic:new Float64Array(2),fp:new Float64Array(4),zx:new Float64Array(24),pmL:0,pmR:0,tmx:0,e3:0,e3s:0,e3w:0,tb:mkTube(),");
ed("modL:new Float64Array(16),modR:new Float64Array(16)","modL:new Float64Array(32),modR:new Float64Array(32)");
ed("function mkVoice(){",fs.readFileSync(d+'/add.js','utf8').match(/const mkTube=.*\n/)[0].replace(/TB\b/g,'16384')+"function mkVoice(){");
ed("let clock=0,cap=NV,","let clock=0,cap=8,");
// notes
ed("function start(note,vel){let v=null;","function start1(note,vel,root){let v=null;");
ed("if(n<cap)for(const u of V)if(!u.on){v=u;break}","if(n<cap)for(const u of V)if(!u.on&&(!v||u.tb.E<v.tb.E))v=u;");
ed("v.mt[0]=v.mt[1]=0;v.te=1;","v.mt[0]=v.mt[1]=v.mt[2]=v.mt[3]=0;v.te=1;v.root=root;v.e3s=0;v.e3w=0;v.e3=0;");
ed("v.ampL=v.ampR=0;v.fresh=true;","v.ampL=v.ampR=0;v.fresh=v.fresh2=true;v.zx.fill(0);v.odc.fill(0);v.ip.fill(0);v.fp.fill(0);v.ih.fill(0);v.ic.fill(0);");
ed("function stop(note){for(const u of V)if(u.on&&u.note===note)u.gate=false}\n","");
ed("function allOff(){held.length=0;","function allOff(){for(const w of yw)w.c.length=0;yHold.clear();pend.length=0;held.length=0;");
ed("/60/S[I.bpm]*sr;arpT+=len;".replace('/60','*60'),"*60/S[I.bpm]*sr;arpT+=S[I.pSw]>0?len*(1+(arpI&1?-1:1)*S[I.pSw]):len;");
ed("if(rnd()<=P[I.pP]&&P[I.pP]>0){","if(rnd()<=P[I.pP]&&P[I.pP]>0&&euclid(arpI)){");
ed("play(walk)}else{const o=12*(arpI%oc);","play(walk)}else if(m===5){const q=P[I.sq0+arpI%((P[I.sqN]|0)+1)]|0;if(q){const n=hs[0].n+q-13+12*(Math.floor(arpI/((P[I.sqN]|0)+1))%oc);for(let i=arpOff.length-1;i>=0;i--)if(arpOff[i].n===n)arpOff.splice(i,1);start(n,h0(hs));arpOff.push({n,t:len*P[I.pG]})}}else{const o=12*(arpI%oc);");
ed("let arpWas=0;","let arpWas=0;const h0=h=>h[0].v*(arpI%4?.82:1);");
// modulators
ed("const lp=[0,.37],lv=[[.6,1,24],[-3,2,21]],LL=[0,0],LR=[0,0];","const lp=[0,.37,.11,.71],lv=[[.6,1,24],[-3,2,21],[4,-1,27],[-6,-8,20]],LL=[0,0,0,0],LR=[0,0,0,0],LBs=[I.l1W,I.l2W,I.l3W,I.l4W],MBs=[I.m1R,I.m2R,I.m3R,I.m4R];");
ed("const b=k?I.l2W:I.l1W,","const b=LBs[k],");
ed("function metaAt(k,x){const b=k?I.m2R:I.m1R,","function metaAt(k,x){const b=MBs[k],");
ed("for(let k=0;k<2;k++){const b=k?I.m2R:I.m1R;v.mt[k]","for(let k=0;k<4;k++){const b=MBs[k];v.mt[k]");
ed("for(let i=0,b=I.x1S;i<6;i++,b+=3){","for(let i=0,b=I.x1S;i<12;i++,b=i===6?I.x7S:b+3){");
ed("default:l=tailE[0];r=tailE[1]}","case 10:l=LL[2];r=LR[2];break;case 11:l=LL[3];r=LR[3];break;case 12:l=v.mL[2];r=v.mR[2];break;case 13:l=v.mL[3];r=v.mR[3];break;case 14:l=r=v.e3;break;case 15:l=r=Math.min(1,Math.sqrt(v.tb.E)*2.2);break;default:l=tailE[0];r=tailE[1]}");
ed(" mods(v);const mL=v.modL,mR=v.modR,fr=v.fresh;v.fresh=false;"," if(v.e3s===0){v.e3w+=CB/sr;if(v.e3w>=S[I.gW])v.e3s=1}else if(v.e3s===1){v.e3+=CB/(S[I.gA]*sr);if(v.e3>=1){v.e3=1;v.e3s=2}}else{v.e3*=Math.exp(-CB*4/(S[I.gD]*sr));if(P[I.gL]>.5&&v.e3<.03){v.e3s=0;v.e3w=0}}\n mods(v);const mL=v.modL,mR=v.modR,fr=v.fresh;v.fresh=false;v.fresh2=fr;");
// sources
ed(" // wave\n"," waveB(v,mL,mR,fL,fR);\n // wave\n");
ed("if(S[I.wLvl]>1e-4||wa>1e-4||wb>1e-4){\n","if(S[I.wLvl]>1e-4||wa>1e-4||wb>1e-4){if(useX(v))waveA(v,mL,mR,fL,fR,wa,wb);else{\n");
ed("if(c){v.wpR=pt;v.phR=ph}else{v.wpL=pt;v.phL=ph}}}","if(c){v.wpR=pt;v.phR=ph}else{v.wpL=pt;v.phL=ph}v.opos[c]=pt}}}");
ed(" // filters\n"," insertX(v,mL,mR,fL);\n // filters\n");
ed("sp=S[b0+4]*.5;\n","sp=S[b0+4]*.5,dq=S[q?I.q2D:I.q1D];if(dq>1e-3)driveX(v,q,dq);\n");
ed("   else{const bi=q*2+c,B=v.cb[bi]","   else if(ty>4)filtX(v,o,ty,q*12+c*6,f,rs);\n   else{const bi=q*2+c,B=v.cb[bi]");
ed(" if(!v.gate)v.st=3;\n"," if(!v.gate)v.st=3;v.tmx=cl(S[I.tM]+(mL[22]+mR[22])*.5,0,1);const td=v.tmx>1e-4?Math.cos(v.tmx*Math.PI/2):1,iL=tI[0],iR=tI[1];\n");
ed("bl[i]+=vl[i]*e*aL;br[i]+=vr[i]*e*aR}","const q=vl[i]*e*aL,r=vr[i]*e*aR;iL[i]=q;iR[i]=r;bl[i]+=td*q;br[i]+=td*r}");
ed("// ==== THE VOID ====",fs.readFileSync(d+'/add.js','utf8').replace(/const mkTube=.*\n/,'')+fs.readFileSync(d+'/wind.js','utf8')+"// ==== THE VOID ====");
// block
ed("arp();lfo(0);lfo(1);ran();bl.fill(0);br.fill(0);for(const v of V)if(v.on)voice(v);","if(P[I.yOn]>.5||yHold.size)wind();if(pend.length)strum();arp();lfo(0);lfo(1);lfo(2);lfo(3);ran();bl.fill(0);br.fill(0);bl2o=bl;br2=br;for(const v of V){if(v.on)voice(v);else if(v.tb.E>0){tI[0].fill(0);tI[1].fill(0)}if(v.tmx>1e-4||v.tb.E>0)tube(v)}");
ed("gSize+=((a[14]+b[14])*.5-gSize)*q;","gSize+=((a[14]+b[14])*.5-gSize)*q;gEch+=((a[26]+b[26])*.5-gEch)*q;echo();");
ed("br[i]=br[i]*d+wr[i]*e;const p=","br[i]=br[i]*d+wr[i]*e;if(bsh||bmo){lz[0]+=lkS*(bl[i]-lz[0]);lz[1]+=lkS*(br[i]-lz[1]);const m=(lz[0]-lz[1])*.5*bmo;bl[i]+=lz[0]*bsh-m;br[i]+=lz[1]*bsh+m}const p=");
ed("let pk=0;const dm=","let pk=0;const bsh=S[I.oBas]>.01?Math.pow(10,S[I.oBas]/20)-1:0,bmo=S[I.oMon]>.001?S[I.oMon]:0;const dm=");
ed("tailE[0]=tailE[1]=0;pxL=pxR=0}","tailE[0]=tailE[1]=0;pxL=pxR=0;eb[0].fill(0);eb[1].fill(0);ez.fill(0);for(const v of V){for(const b of v.tb.b)b.fill(0);v.tb.lp.fill(0);v.tb.E=0;v.tb.tuned=false}}");
ed("v.on=false;v.z.fill(0)}","v.on=false;v.z.fill(0);v.zx.fill(0);v.odc.fill(0);v.ip.fill(0);v.fp.fill(0)}lz.fill(0)");
ed("lfo:[LL[0],LR[0],LL[1],LR[1]]","lfo:[LL[0],LR[0],LL[1],LR[1]],ro:yRo,w:yw.slice(0,(P[I.yW]|0)+1).map(w=>[w.x,w.d,w.sp]),tb:tubeInfo(),vv:V.filter(v=>v.on).map(v=>[v.note,v.env])");
ed("function reset(){","function tubeInfo(){const L=V.filter(v=>v.tb.E>1e-7&&v.tb.tuned);const o=new Float32Array(L.length*86);L.forEach((v,i)=>{const b=i*86,t=v.tb;o[b]=v.note;o[b+1]=CS/(2*t.f[0]);o[b+2]=t.two>1e-3?CS/(2*t.f[1]):0;o[b+3]=t.rf;o[b+4]=t.a;o[b+5]=t.E;snapTube(v,0,o,b+6);if(t.two>1e-3)snapTube(v,1,o,b+46)});return o}\nfunction reset(){");
ed("_wt:WT,","_wt:WT,reseed,_yw:yw,_coef:tubeCoef,_loss:lossNp,");
fs.writeFileSync(d+'/engine.js',s);console.log(n+' edits applied,',s.length,'bytes');
