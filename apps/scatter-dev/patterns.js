// factory beats and the "Surprise" generator
const PAT=(()=>{
const {blank,FXN,PIN,POUT,SEQS,LFO0,D16}=SCH;
// pattern text: one group per beat; the number of characters in a group is that beat's speed. x hit, X accent, s soft, . empty
function rows(S,q,...R){const s=S.sq[q];const g=R[0].trim().split(/\s+/);s.n=g.length;g.forEach((b,i)=>s.res[i]=b.length);R.forEach((r,k)=>r.trim().split(/\s+/).forEach((b,i)=>[...b].forEach((c,j)=>s.c[k][i*8+j]={x:2,X:3,s:1}[c]||0)))}
function nums(S,q,t){const s=S.sq[q],g=t.trim().split(/\s*\|\s*/);s.n=g.length;g.forEach((b,i)=>{const a=b.split(/\s+/);s.res[i]=a.length;a.forEach((c,j)=>s.c[0][i*8+j]=+c||0)})}
function K(S,m,o){for(const k in o){const a=S.m[m].k[k];if(!a)throw Error(m+'.'+k);const v=o[k];if(Array.isArray(v)){a[0]=v[0];a[1]=v[1]||0;a[2]=v[2]||0}else a[0]=v}}
const nt=(n,o)=>(({C:0,'C#':1,D:2,'D#':3,E:4,F:5,'F#':6,G:7,'G#':8,A:9,'A#':10,B:11})[n]+(o+1)*12-12)/96, st=x=>(x+36)/72;
let N=null;const id=n=>{const i=N.indexOf(n);if(i<0)throw Error('no sound '+n);return i};
const bus=(S,i,s)=>S.m['I'+i].bus=[...s].map(Number);
function chain(S,cols){const n=S.patch;for(const k of FXN)n[k].park=1;cols.forEach((c,x)=>{const X=[18,50,82][x],st=92/(c.length+1);n[PIN[x]]={x:X,y:5,w:14,r:st+6};c.forEach((k,i)=>n[k]={x:X,y:Math.round(5+st*(i+1)),w:14,r:Math.round(st+6)})})}
const I={kick:0};
const F=[
['Broken',S=>{S.bpm=128;S.swing=.12;S.seed=404;
 rows(S,0,'X... ..x. ..X. .x..','.... X... .... X..s','..x. ..x. ..x. ..xx');S.sq[0].add=.05;S.sq[0].tr[2]=.8;
 rows(S,1,'x.x.x. ..x. x.x. ..x...','...x.. s... ..s. x.....','x..... .... ...x ......');S.sq[1].tr=[.8,.7,.5];S.sq[1].add=.1;
 rows(S,2,'x... ...x ..x. ....','.... ..x. .... x...');rows(S,3,'.... .... .... ....','..x. .... ..x. ....','.... .... .... ....','.... ...x .... ....','.... .... .... ....','.... .... .... ....');
 S.m.I0.smp=id('Kick 3');K(S,'I0',{kv:.55,kp:.23,kl:.5,kc:.4,lev:.52,spd:.5});S.m.I1.smp=id('Snare 2');K(S,'I1',{lev:.45,rv:.18,spd:[.5,.06,.4],len:.75});bus(S,1,'1000001');S.m.I2.smp=id('Hat 2');K(S,'I2',{lev:[.32,.12,.6],pan:[.5,.3,.7],len:[.5,.25,.6]});
 S.m.I3.smp=id('Hat 5');K(S,'I3',{lev:[.3,.12,.6],spd:[.55,.15,.6],pan:[.35,.3,.6]});S.m.I4.smp=id('Plate short');K(S,'I4',{lev:.32,spd:[.55,.3,.8],d1:[.2,.3,.4]});bus(S,4,'0000101');S.m.I5.smp=id('Voice ee');K(S,'I5',{lev:.34,spd:[.5,.25,.7],rev:.3});bus(S,5,'0001001');
 K(S,'I6',{nt:nt('F',1),nl:[.55,.15,.5],r1:st(0),m1:[.3,.25,.6],m2:0,r3:st(0),m3:.8,e1:.5,lp:[.55,.2,.5],lev:.5});K(S,'I7',{nt:nt('F',4),nl:[.45,.2,.5],r1:st(19),m1:[.35,.3,.7],r2:st(7),m2:.3,lev:.3,d1:[.4,.3,.5],rv:.3});bus(S,7,'0010001');
 S.t1.tg[6]=S.t1.tg[7]=1;S.t1.pr=.55;S.t1.sc=[1,0,0,1,0,1,0,1,0,0,1,0,0];S.t1.op=.2;
 S.m.I9.smp=id('Break broken');S.m.I9.mode=1;K(S,'I9',{sl:.72,sr:1,lev:.4,len:[.6,.2,.5]});bus(S,9,'0001000');S.m.I11.smp=id('Glass 2');K(S,'I11',{lev:.28,spd:[.5,.25,.8],rv:.4});
 chain(S,[['GR1','FLT'],['CRS','RPT'],['PHA']]);K(S,'GR1',{prb:.45,siz:[.45,.3,.8],spd:[.5,.3,.6]});K(S,'FLT',{prb:.6,lp:[.6,.35,.9],res:.35});K(S,'CRS',{prb:.5,smp:[.6,.3,.8]});K(S,'RPT',{prb:.35,siz:[.35,.3,.9]});K(S,'DL1',{tim:D16(3),lp:.65});K(S,'RVB',{siz:.45})}],
['Deep',S=>{S.bpm=118;S.swing=.08;S.seed=77;
 rows(S,0,'X... X... X... X...','.... x... .... x...','..x. ..x. ..x. ..x.');S.sq[0].tr[2]=.95;
 rows(S,1,'.x.x .x.x .x.x .x.x','.... .... ...s ....','.... ..s. .... .s..');S.sq[1].tr=[.55,.7,.6];
 rows(S,2,'...x .... ..x. ....','.... ..X. .... .... .... .... ...x ....');S.sq[2].n=8;for(let b=4;b<8;b++)for(let j=0;j<4;j++)S.sq[2].c[0][b*8+j]=S.sq[2].c[0][(b-4)*8+j];
 S.m.I0.smp=id('Kick 6');K(S,'I0',{kv:.62,kp:.24,kl:.52,kb:.45,kc:.15,kt:.15,lev:.5,spd:.45,len:.35});S.m.I1.smp=id('Clap 3');K(S,'I1',{lev:.3,rv:.35,hp:.35});S.m.I2.smp=id('Open hat 1');K(S,'I2',{lev:.27,len:[.45,.1,.6]});
 S.m.I3.smp=id('Hat 1');K(S,'I3',{lev:[.26,.12,.8],pan:[.6,.2,.6]});S.m.I4.smp=id('Wood 1');K(S,'I4',{lev:.3,d1:.5,spd:[.5,.1,.5]});S.m.I5.smp=id('Drum skin 3');K(S,'I5',{lev:.25,d2:.4});
 K(S,'I6',{nt:nt('A',1),nl:.5,r1:st(0),m1:.18,m2:0,m3:.85,lp:.5,lev:.5});S.m.I7.alg=4;S.m.I7.wv=[1,1,1];K(S,'I7',{nt:nt('A',3),nl:[.42,.1,.6],r1:st(0),r2:st(3),r3:st(7),m1:.6,m2:.6,m3:.6,e1:1,e2:1,lp:[.5,.22,1],res:.25,hp:.3,lev:.36,d1:.65,rv:.35});bus(S,7,'0010001');
 S.t1.tg[7]=1;S.t1.pr=.35;S.t1.sc=[1,0,0,1,0,0,0,0,0,0,1,0,0];
 S.m.TX1.on=1;S.m.TX1.smp=id('Slow chord');K(S,'TX1',{lev:.18,lp:.5,rv:.4,spd:.55});K(S,'DL1',{tim:D16(3),fdb:.82,lp:.55,hp:.35,la:.15,rv:.3});K(S,'RVB',{siz:.7,dmp:.5});chain(S,[['FLT'],['PHA'],['FLG','LV1']]);K(S,'MST',{bas:.3,lou:.22})}],
['Jungle',S=>{S.bpm=166;S.seed=93;nums(S,4,'1 2 3 4|5 6 7 8|1 2 11 4|5 0 7 13|1 2 3 1|5 15 7 8|9 10 11 11|13 14 15 16');S.sq[4].add=.1;S.sq[4].tr[0]=.95;S.m.I14.smp=id('Break fast');S.m.I14.div=16;K(S,'I14',{spd:.75,su:.75,lev:.6,hp:.12,drv:.15,gr:[0,.5,.12]});bus(S,14,'1001001');
 rows(S,0,'X... .... ..x. ....','.... .... .... ....','.... .... .... ....');S.m.I0.smp=id('Kick 1');S.m.I0.son=0;K(S,'I0',{kp:.22,kl:.55,kv:.55,kb:.5});
 rows(S,2,'x... .... ..x. .... x... ...x .... ....','.... .... .... ..x. .... .... .... ....');K(S,'I6',{nt:nt('E',1),nl:.68,r1:st(0),m1:[.25,.25,.7],m2:0,m3:.9,lp:[.5,.15,.6],lev:.56});K(S,'I7',{nt:nt('E',4),nl:.6,r1:st(12),m1:.3,m3:.6,lev:.27,d2:.5,rv:.5});S.t1.tg[6]=S.t1.tg[7]=1;S.t1.pr=.5;S.t1.sc=[1,0,0,1,0,1,0,1,0,0,1,0,0];
 rows(S,3,'.... .... .... ....','.... .... .... ....','.... .... .... ....','...s .... .x.. ....','.... .... .... ....','.... .... .... ....');S.m.I11.smp=id('Voice ah');K(S,'I11',{lev:.32,spd:[.45,.2,.6],d2:.4,rev:.3});
 chain(S,[['SPN','GR1'],['CRS'],['GLT','FLT']]);K(S,'SPN',{prb:.1,brk:.6,cue:.5});K(S,'GR1',{prb:.12,siz:[.4,.25,1],spd:[.5,.3,1]});K(S,'DL2',{tl:D16(3),tr:D16(4)});K(S,'MST',{cmp:.4,bas:.25})}],
['Skitter',S=>{S.bpm=142;S.seed=1212;
 rows(S,0,'X... .... ..x. ...x .... X... .... ..x.','.... .... X... .... .... .... X... ....','.... ..s. .... .... ...s .... .... .s..');
 rows(S,1,'x.x. xxxxxx x.x. xxx x.x. xxxxxxxx x.x. x.xx','.... ...... ..x. ... .... ........ .x.. ....','.... ...... .... ..x .... ........ .... ....');S.sq[1].tr=[.93,.7,.7];S.sq[1].add=.05;
 rows(S,2,'x... .... ..x. .... .... x... .... ....','.... ..x. .... .... x... .... ..x. ....');
 S.m.I0.smp=id('Kick 2');K(S,'I0',{kp:.2,kl:.68,kv:.6,kb:.5,kt:.35,lev:.52});S.m.I1.smp=id('Clap 2');K(S,'I1',{lev:.42,rv:.2,spd:[.5,.05,.5]});S.m.I2.smp=id('Click 6');K(S,'I2',{lev:.4,spd:[.5,.3,.8],pan:[.5,.4,.8]});
 S.m.I3.smp=id('Hat 1');K(S,'I3',{lev:[.32,.14,.8],spd:[.5,.12,.5],pan:[.5,.35,.6]});S.m.I4.smp=id('Zap 3');K(S,'I4',{lev:.3,spd:[.5,.25,.8],d1:.3});S.m.I5.smp=id('Voice eh');K(S,'I5',{lev:.36,d2:.4,spd:[.5,.2,.8]});bus(S,5,'0001001');
 K(S,'I6',{nt:nt('G',1),nl:.72,r1:st(0),m1:.15,m3:.9,lp:.5,lev:.52});K(S,'I7',{nt:nt('G',4),nl:.5,r1:st(24),m1:[.3,.2,.8],r2:st(12),m2:.2,m3:.7,lev:.28,d2:.45,rv:.4});S.t2.tg[7]=1;S.t2.nt=[0,3,7,10,12,7,3,-2];S.t1.tg[6]=1;S.t1.pr=.4;S.t1.sc=[1,0,0,1,0,0,0,1,0,0,0,0,0];S.t1.oc=[0,0,1,0,0];
 chain(S,[['RPT','FLT'],['GR2'],['SPN']]);K(S,'RPT',{prb:.6,siz:[.3,.25,1],num:[.4,.3,1],pch:[.5,.4,.7]});K(S,'FLT',{prb:.5,hp:[.4,.3,1]});K(S,'DL2',{tl:D16(2),tr:D16(3)})}],
['Metal',S=>{S.bpm=126;S.seed=2020;
 rows(S,0,'X... x... X.x. x...','.... X... .... X...','xxxx xxxx xxxx xxxx');S.sq[0].tr[2]=.75;S.sq[0].add=.03;
 rows(S,3,'x..x ..x. .x.. x...','.... ..x. .... ...x','..x. .... x... ....','.x.. .... ..x. .x..','.... x... .... ....','.... .... .... x...');S.sq[3].tr=[.8,.7,.6,.7,.8,.6];S.sq[3].add=.08;
 rows(S,2,'x.x. x.x. x.x. x.xx','.... .... ..x. ....');S.m.I0.smp=id('Kick 7');K(S,'I0',{kv:.5,kp:.26,kt:.5,kl:.42,lev:.52,drv:.12});S.m.I1.smp=id('Snare 5');K(S,'I1',{lev:.44,drv:.2,fold:[0,.3,.3],rv:.15});S.m.I2.smp=id('Hat 4');K(S,'I2',{lev:[.28,.12,.8],len:[.4,.25,.7],smp:[.9,.4,.3]});
 ['Plate low','Metal machine','Bar long','Plate short','Gong plate','Lorenz burst'].forEach((n,i)=>S.m['I'+(8+i)].smp=id(n));K(S,'I8',{lev:.33,spd:[.5,.2,.6],len:[.6,.2,.6],rm:[0,.6,.4],rf:[.4,.3,.8]});S.m.I9.mode=1;K(S,'I9',{sl:.6,sr:1,lev:.4});bus(S,9,'0001000');K(S,'I10',{lev:.26,spd:[.5,.25,.8],rv:.3});K(S,'I11',{lev:.36,spd:[.5,.3,.8],pan:[.5,.4,.9]});bus(S,11,'0000101');S.m.I12.mode=2;K(S,'I12',{lev:.33,len:.7,gt:.55,rv:.4});K(S,'I13',{lev:.32,d1:.4});
 S.m.I6.wv=[1,0,1];K(S,'I6',{nt:nt('D',1),nl:[.32,.15,.6],r1:st(7),m1:[.4,.3,.8],m2:0,m3:.8,lp:[.5,.25,.9],res:.4,lev:.42});K(S,'I7',{nt:nt('D',3),nl:.62,r1:st(6),m1:.6,m2:.4,m3:.7,lev:.3,rv:.4});
 chain(S,[['CRS','GR1'],['RM','RPT'],['FLT']]);K(S,'CRS',{prb:.6,bit:[.4,.3,.7],smp:[.55,.3,.9]});K(S,'GR1',{prb:.4,siz:[.4,.3,1],pch:[.5,.4,.5]});K(S,'RM',{prb:.6,frq:[.4,.4,1]});K(S,'RPT',{prb:.4,siz:[.3,.3,1]});K(S,'MST',{drv:.25,cmp:.4})}],
['Glass',S=>{S.bpm=92;S.swing=.15;S.seed=31;
 rows(S,0,'x... .... ..s. ....','.... s... .... x...','..x. .x.. ..x. ....');S.sq[0].tr=[.9,.8,.7];
 rows(S,1,'x.. .... x...x ....','... ..x. ..... x...','... s... ..... ..s.');S.sq[1].tr=[.8,.7,.6];S.sq[1].add=.12;
 rows(S,2,'x... .... .... .... ....','.x.x ..x. x... .x.. ..x.');
 S.m.I0.smp=id('Drum skin 1');K(S,'I0',{kv:.5,kp:.22,kl:.6,kb:.25,kc:.08,lev:.44});S.m.I1.smp=id('Wood 4');K(S,'I1',{lev:.36,rv:.45,spd:[.5,.1,.6]});S.m.I2.smp=id('Click 1');K(S,'I2',{lev:.36,d1:.5,spd:[.5,.3,.8],pan:[.5,.4,1]});
 ['Glass 1','Glass 3','Glass 4'].forEach((n,i)=>{S.m['I'+(3+i)].smp=id(n);K(S,'I'+(3+i),{lev:[.27,.1,.7],rv:.55,d2:.35,pan:[.5,.35,1]});S.t1.tg[3+i]=1});
 K(S,'I6',{nt:nt('C',2),nl:.75,r1:st(0),m1:.12,m2:0,m3:.8,lp:.45,lev:.44});K(S,'I7',{nt:nt('C',5),nl:[.5,.15,.6],r1:st(28),m1:[.22,.2,.8],e1:.35,m2:0,m3:.7,lev:.27,rv:.5,d1:.4});S.t1.tg[7]=1;S.t1.pr=.9;S.t1.op=.3;S.t1.sc=[1,0,1,0,1,0,0,1,0,1,0,0,0];
 S.m.TX1.on=1;S.m.TX1.smp=id('Glass rain');K(S,'TX1',{lev:.2,pch:.25,siz:.85,spd:.53,rv:.6,lp:.7});bus(S,3,'0001001');K(S,'RVB',{siz:.85,dmp:.4});K(S,'DL2',{tl:D16(3),tr:D16(5),fdb:.85});chain(S,[['GR2'],['PHA'],['FLT']]);K(S,'GR2',{prb:.4,siz:[.65,.25,1],lok:.8});K(S,'MST',{drv:0,cmp:.15,pun:.05,lou:.3})}],
['Maths',S=>{S.bpm=110;S.seed=314;S.dj={p:.6,l:7};
 rows(S,0,'X... ..x. .... x...','.... x... .... x...','.xx. .x.. .xx. .x.x');
 rows(S,1,'x.x x.x. ..x x...','..x .... x.. ..x.','... ..x. ... ....');S.sq[1].tr=[.85,.8,.8];S.sq[1].add=.1;
 rows(S,3,'x... .... ....','.... ..x. ....','.... .... x...','.x.. .... ....','.... .... .x..','.... ...x ....');
 S.m.I0.smp=id('Kick 8');K(S,'I0',{kv:.55,kp:.24,kl:.5,lev:.48,len:.4});S.m.I1.smp=id('Lorenz burst');K(S,'I1',{lev:.42,rv:.25,spd:[.5,.12,.6]});S.m.I2.smp=id('Primes click');K(S,'I2',{lev:.3,len:[.35,.2,.8],pan:[.5,.4,1]});
 ['Pi digits','Weierstrass','Collatz 27'].forEach((n,i)=>{S.m['I'+(3+i)].smp=id(n);K(S,'I'+(3+i),{lev:.3,spd:[.55,.25,.7],d1:.3,pan:[.5,.35,.8]})});
 ['Rössler tone','Logistic rise','Lorenz tone','Lorenz drone','Pi digits','Primes click'].forEach((n,i)=>{S.m['I'+(8+i)].smp=id(n);K(S,'I'+(8+i),{lev:.33,rv:.3,spd:[.5,.2,.8]})});S.m.I11.mode=2;K(S,'I11',{len:.8,spd:.7});bus(S,9,'0001001');bus(S,12,'0000101');S.t1.tg=S.t1.tg.map((_,i)=>+(i>2&&i<6||i==8||i==10));S.t1.pr=.8;S.t1.sc=[1,0,0,1,0,1,0,1,0,0,1,0,0];
 chain(S,[['RPT'],['GR1','PHA'],['FLT']]);K(S,'RPT',{prb:.5,siz:[.35,.3,1]});K(S,'GR1',{prb:.5,siz:[.5,.3,1]})}],
['Slow low',S=>{S.bpm=140;S.seed=50;
 rows(S,0,'X... .... ..x. .... .... .... .x.. ....','.... .... X... .... .... .... X... ..s.','.... x... .... ..x. ...x .... .... x...');
 rows(S,1,'x... x..x x... ..xx x... x..x x... xxxxxx','.... .... ...s .... .s.. .... .... ......','.... .... .... .... .... ..x. .... ......');S.sq[1].tr=[.85,.7,.7];
 rows(S,2,'X... .... .x.. ...x .... x... .... ..x.','.... .... .... .... ..x. .... .... ....');
 S.m.I0.smp=id('Kick 1');K(S,'I0',{kv:.55,kp:.25,kl:.45,lev:.54});S.m.I1.smp=id('Snare 7');K(S,'I1',{lev:.48,rv:.2});S.m.I2.smp=id('Wood 2');K(S,'I2',{lev:.3,d1:.4,spd:[.5,.15,.8]});S.m.I3.smp=id('Hat 3');K(S,'I3',{lev:[.28,.14,.8],pan:[.5,.3,.6]});S.m.I4.smp=id('Sweep 3');K(S,'I4',{lev:.25});S.m.I5.smp=id('Voice oh');K(S,'I5',{lev:.38,d2:.5,rv:.3});
 S.m.I6.wv=[0,0,0];K(S,'I6',{nt:nt('G',1),nl:[.7,.08,.5],r1:st(0),m1:[.35,.3,.8],r2:st(12),m2:.15,e1:1,m3:.9,lp:[.45,.1,.4],lev:.56});S.m.I6.lfo={sh:1,rt:.25,am:.45,sk:0,cy:1,re:1,sah:0,tg:['lp','m1']};S.t1.tg[6]=1;S.t1.pr=.45;S.t1.sc=[1,0,0,1,0,1,0,0,0,0,0,0,0];S.t1.oc=[0,0,1,0,0];
 S.m.I7.alg=4;K(S,'I7',{nt:nt('G',3),nl:.6,r2:st(3),r3:st(10),m1:.5,m2:.5,m3:.5,e1:1,e2:1,lev:.26,d1:.5,rv:.5});K(S,'DL1',{tim:D16(3),lp:.55});chain(S,[['FLT'],['RPT'],['GR1']]);K(S,'MST',{bas:.3})}]
];
function eu(k,n,r){return Array.from({length:n},(_,i)=>((i+r)*k)%n<k)}
function surprise(R){const S=blank(),ri=(a,b)=>a+Math.floor(R()*(b-a+1)),pk=a=>a[Math.floor(R()*a.length)],cat=c=>{const a=[];CAT.forEach((x,i)=>{if(c.includes(x))a.push(i)});return pk(a)};
 S.bpm=pk([84,92,104,112,120,126,128,132,138,142,150,160,168]);S.swing=pk([0,0,.08,.15,.22]);S.seed=ri(1,9999);S.dj={p:pk([0,0,.5,.8,.9]),l:pk([4,7,8,8,16])};
 const n=pk([4,4,8]);const put=(q,r,k,opt)=>{const s=S.sq[q];s.n=opt.n||n;for(let b=0;b<s.n;b++){if(r==0)s.res[b]=(opt.res&&R()<.25)?pk([2,3,4,6,8]):4;const e=eu(Math.max(0,k),16,opt.rot||0);for(let c=0;c<s.res[b];c++){const on=s.res[b]==4?e[(b%4)*4+c]:R()<.6;s.c[r][b*8+c]=on?(R()<.18?3:R()<.2?1:2):0}}};
 put(0,0,pk([3,4,5,5]),{rot:0});S.sq[0].c[0][0]=3;put(0,1,2,{rot:-4});put(0,2,pk([5,7,9,11]),{rot:ri(0,3)});S.sq[0].tr[2]=.6+R()*.4;
 put(1,0,pk([7,9,11,13]),{res:1,rot:1});put(1,1,pk([2,3,5]),{rot:ri(0,15)});put(1,2,pk([1,2,3]),{rot:ri(0,15)});S.sq[1].tr=[.8,.7,.6];S.sq[1].add=pk([0,.05,.12]);
 put(2,0,pk([3,4,5,6]),{rot:0});put(2,1,pk([1,2,3]),{rot:ri(0,15),n:pk([4,5,6,8])});const m=pk([3,4,5]);for(let r=0;r<6;r++)put(3,r,R()<.65?pk([1,1,2,3]):0,{rot:ri(0,15),n:pk([m,4])});S.sq[3].n=m;S.sq[3].tr=S.sq[3].tr.map(()=>.6+.4*R());
 S.m.I0.smp=cat(['Kick']);K(S,'I0',{kp:.18+R()*.1,kl:.4+R()*.3,kb:.3+R()*.4,kt:R()*.5,kv:.55,lev:.52});S.m.I1.smp=cat(['Snare','Clap']);S.m.I2.smp=cat(['Hat','Click','Wood']);S.m.I3.smp=cat(['Hat']);S.m.I4.smp=cat(['Metal','Zap','Wood','Maths']);S.m.I5.smp=cat(['Voice','Glass','Noise','Tom']);
 for(let i=8;i<14;i++){S.m['I'+i].smp=cat(R()<.3?['Loop']:['Metal','Glass','Voice','Maths','Zap','Tom','Noise','Click']);if(CAT[S.m['I'+i].smp]==='Loop'){S.m['I'+i].mode=pk([1,1,2]);K(S,'I'+i,{sl:.5+.3*R(),sr:pk([0,.5,1]),len:.5+.2*R()})}else K(S,'I'+i,{len:.5+.5*R()});K(S,'I'+i,{lev:[.33,.1,.6]})}
 K(S,'I1',{lev:.44});for(const i of[2,3])K(S,'I'+i,{lev:[.3,.12,.8]});for(const i of[4,5])K(S,'I'+i,{lev:[.32,.1,.6]});
 for(let i=1;i<14;i++){if(i==6||i==7)continue;const k=S.m['I'+i].k,x=i==1?.05:.1+R()*.25;k.spd=[.5,x,R()];if(i>1)k.pan=[.5,.4,R()];if(R()<.35)k.lp=[.6+.4*R(),.3,R()];if(R()<.25)k.rm=[0,.6,R()*.5],k.rf=[.4,.4,1];if(R()<.2)k.fold=[0,.4,R()*.6];k.rev=[R()<.3?R()*.6:0,0,0];if(i>2&&R()<.6)k[pk(['d1','d2'])]=[.2+.3*R(),.3,R()];if(R()<.5)k.rv=[.1+.3*R(),.2,R()*.6]}
 const root=ri(24,33);S.m.I6.alg=pk([0,1]);S.m.I6.wv=[pk([0,0,1]),0,pk([0,0,1])];K(S,'I6',{nt:(root-12)/96,nl:[.4+.3*R(),.12,.6],r1:st(pk([0,0,7,12])),m1:[.1+.3*R(),.25,.7],r2:st(pk([0,12])),m2:R()*.25,r3:st(0),m3:.85,lp:[.45+.15*R(),.15,.6],lev:.5});
 S.m.I7.alg=ri(0,4);K(S,'I7',{nt:(root+24+12*ri(0,1)-12)/96,nl:[.4+.25*R(),.15,.6],r1:st(pk([7,12,19,24,28])),m1:[.2+.3*R(),.3,.8],r2:st(pk([0,3,7,12])),m2:.2+.3*R(),r3:st(0),m3:.65,lev:.28,d1:.4*R(),rv:.2+.3*R()});
 const sc=pk([[0,3,5,7,10],[0,3,7],[0,2,3,7,8],[0,1,5,7,8],[0,2,4,7,9],[0,3,6,9]]);S.t1.sc=S.t1.sc.map((_,i)=>+sc.includes(i));S.t1.tg[6]=S.t1.tg[7]=1;S.t1.pr=.3+.6*R();S.t1.op=R()*.4;S.t1.oc=[0,0,1,1,0];
 const pool=FXN.slice();for(let i=pool.length-1;i>0;i--){const j=ri(0,i);[pool[i],pool[j]]=[pool[j],pool[i]]}const cols=[[],[],[]];pool.slice(0,ri(5,8)).forEach((f,i)=>cols[i%3].push(f));chain(S,cols);
 for(const f of FXN){const k=S.m[f].k;if(k.prb)k.prb[0]=.2+.45*R();for(const q in k)if(!SCH.DEFS[f].find(d=>d.k===q).c&&f[0]!=='L'){k[q][1]=.15+.3*R();k[q][2]=.4+.6*R()}if(f==='FLT'){k.lp[0]=.6;k.hp[0]=.1}}for(let b=0;b<4;b++)for(let c=0;c<4;c++)S.sq[5].c[0][b*8+c]=R()<.5?ri(1,7):0;
 for(let i=1;i<14;i++)if(i!=6&&i!=1&&R()<.42){const f=ri(0,2);S.m['I'+i].bus=[0,0,0,+(f==0),+(f==1),+(f==2),1]}
 if(R()<.35){S.m.TX1.on=1;S.m.TX1.smp=cat(['Loop','Glass','Voice']);K(S,'TX1',{lev:.18,rv:.5,lp:.6,pch:pk([.25,.5]),spd:.5+.1*R()})}if(R()<.3){S.m.HGR.on=1;K(S,'HGR',{pit:[.6,.3,1],mod:[.3,.3,1],rto:[.5,.4,.8]})}
 if(R()<.35){const Q=S.sq[4],a=CAT.map((c,i)=>i).filter(i=>/^Break|machine/.test(N[i]));S.m.I14.smp=pk(a);Q.n=pk([4,8]);for(let b=0;b<Q.n;b++)for(let c=0;c<4;c++)Q.c[0][b*8+c]=R()<.75?1+((R()<.7?b*4+c:ri(0,15))%16):0;K(S,'I14',{lev:.42,su:.4+.5*R(),hp:.25})}
 K(S,'DL1',{tim:D16(pk([2,3,3,4,6])),fdb:.7+.15*R(),lp:.5+.3*R()});K(S,'DL2',{tl:D16(pk([1,2,3])),tr:D16(pk([3,4,5]))});K(S,'RVB',{siz:.3+.6*R()});mix(S);return S}
let CAT=[];
// balance pass: small bright sounds up, kick layer down, percussion spread off centre
function mix(S){for(let i=0;i<14;i++){if(i==6||i==7)continue;const m=S.m['I'+i],c=CAT[m.smp],k=m.k;if(/Hat|Click|Wood|Zap|Glass|Noise/.test(c))k.lev[0]=Math.min(.62,k.lev[0]*1.32);else if(i>1)k.lev[0]*=1.12;if(i>7&&k.pan[2]<.3)k.pan=[.5+(i%2?.22:-.22),.2,.5]}S.m.I0.k.kv[0]*=.86;S.m.I6.k.lev[0]*=.93}
// play it silently, measure the loudest half second (ear-weighted), set "Level in" to match
function trim(S,sr,bufs,sec=3.2){const m=S.m.MST.k;m.pre[0]=.5;for(let t=0;t<4;t++){const c=new Core(sr,JSON.parse(JSON.stringify(S)),bufs),a=new Float32Array(128),b=new Float32Array(128),B=Math.ceil(sec*sr/128),W=Math.round(.5*sr/128);c.start();let lp=0,hp=0,e=0,mx=0,lim=0;const q=[];const k1=1-Math.exp(-TAU*1500/sr),k2=1-Math.exp(-TAU*60/sr);for(let i=0;i<B;i++){c.ms.gr=1;c.process(a,b,128);if(c.ms.gr<.794)lim++;let s=0;for(let j=0;j<128;j++){let x=(a[j]+b[j])*.5;hp+=(x-hp)*k2;x-=hp;lp+=(x-lp)*k1;x+=.55*(x-lp);s+=x*x}q.push(s);e+=s;if(q.length>W)e-=q.shift();if(q.length===W)mx=Math.max(mx,e/W/128)}
  const L=10*Math.log10(mx+1e-9);if(t==0){m.pre[0]=SCH.clamp(.5+(-14.5-L)/48,.25,.75);continue}if(lim/B<=.025)break;m.pre[0]-=1.6/48}return S}
return{trim,init(lib){N=lib.map(h=>h.n);CAT=lib.map(h=>h.c)},F:F.map(([n,f])=>({n,make(){const S=blank();f(S);mix(S);S.name=n;return S}})),surprise,K,eu}
})();
if(typeof module!=='undefined')module.exports=PAT;
