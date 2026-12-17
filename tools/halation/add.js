// ==== HALATION ADDITIONS. Everything here is silent and skipped at its default setting; the Umbra core then runs bit for bit as before.
const sat1=x=>x/Math.sqrt(1+x*x*.12);
// ---- reading a wavetable ten ways
function oscX(v,k,c,o,g,f,A){ // k osc 0/1, c ear, A settings
 const{T,mode,s1,s2,bend,dul,N,spd,pos,off,pm,pb}=A,q0=k*2+c,fr=v.fresh2;
 const bk=mode===0?(bend<0?-bend*.28:bend*.557):0,bm=bend<0?2:1;let sl=1,r=1,n0=1,nf=0,a=.5;
 if(mode===0)sl=1+TAU*bm*bk;else if(mode===2){a=.5-.45*s2;r=Math.max(1,Math.min(1+7*s1,.28*sr*a/f));sl=r/a}else if(mode===3){r=Math.max(1,Math.min(Math.pow(2,s1*4),.36*sr/f));sl=r}
 else if(mode===4){r=1+15*s1;n0=r|0;nf=r-n0;sl=n0+(nf>0?1:0)}else if(mode===5){r=Math.max(.5,Math.min(64,60*Math.pow(2,s1*5)*Math.pow(f/130.8,s2)/f));sl=r}
 else if(mode===6){r=Math.max(1,Math.min(Math.pow(2,s1*6),.3*sr/f));sl=r}else if(mode===7)sl=1+TAU*s1*.8*(1+s2*6);
 sl+=pm*TAU*3;
 let mp=0,h=WN/2;while(mp<MP-1&&h*f*sl>sr*.5){h>>=1;mp++}
 const me=Math.max(mp,dul*(MP-1)),m0=Math.min(MP-1,me|0),mf=me-m0,mo=m0*W1,m1=mf>1e-3&&m0<MP-1?W1:0;
 const pt=cl(pos,0,1)*(FR-1);let p=v.opos[q0];if(fr)p=pt;const dp=(pt-p)/CB,nn=1/Math.sqrt(N);let dc=v.odc[q0];
 const rd=(x,fi,ff)=>{x-=Math.floor(x);const y=x*WN;let j=y|0;if(j>=WN)j=WN-1;const u=y-j,a0=fi*MP*W1+mo+j,b0=a0+MP*W1;let P=T[a0]+(T[a0+1]-T[a0])*u,Q=T[b0]+(T[b0+1]-T[b0])*u;let z=P+(Q-P)*ff;
  if(m1){const a1=a0+m1,b1=b0+m1;P=T[a1]+(T[a1+1]-T[a1])*u;Q=T[b1]+(T[b1+1]-T[b1])*u;z+=(P+(Q-P)*ff-z)*mf}return z};
 const p0=p;
 for(let u=0;u<N;u++){const s=q0*4+u;let ph=v.oph[s],pa=v.opar[s];const d=N>1?(2*u/(N-1)-1)*(c?-1:1)*(1+.17*u*(c?1:-.4)):0,inc0=f*Math.pow(2,d*spd/1200)/sr;
  if(fr){ph=off+u*.381966+(u&&c?.19:0);ph-=Math.floor(ph);pa=0;v.oj[s*4]=v.oj[s*4+1]=v.oj[s*4+2]=v.oj[s*4+3]=0}
  let inc=inc0*(mode===8?Math.pow(2,v.oj[s*4+2]*s2):mode===9?1+v.oj[s*4+2]*s1*.6:1);p=p0;const G=g*nn;
  for(let i=0;i<CB;i++){p+=dp;let P=p;if(mode===8){P+=(v.oj[s*4]+(v.oj[s*4+1]-v.oj[s*4])*ph)*s1*15;P=P<0?-P:P;if(P>15)P=30-P;P=cl(P,0,15)}
   let fi=P|0;if(fi>FR-2)fi=FR-2;const ff=P-fi,e=pm?pm*pb[i]:0;let y;
   switch(mode){
   case 0:{let x=ph+off*(k?1:1)+e;if(bk>0)x+=bk*sinT[((x-Math.floor(x))*bm*SN)&8191]+1;y=rd(x,fi,ff);break}
   case 1:y=s1>0?.5*(rd(ph+e,fi,ff)+rd(ph+e+s1*.5,fi,ff)):rd(ph+e,fi,ff);break;
   case 2:{let x=(ph<a?ph/a:(1-ph)/(1-a))*r;x-=2*Math.floor(x/2);if(x>1)x=2-x;y=rd(x+e,fi,ff);break}
   case 3:{const A0=pa?1-s2:1,A1=pa?1:1-s2;y=A0*rd(ph*r+e,fi,ff);if(ph<inc){const t=1-ph/inc;y-=.5*(A0*rd(e,fi,ff)-A1*rd(r+e,fi,ff))*t*t}else if(ph>1-inc){const t=1+(ph-1)/inc;y+=.5*(A1*rd(e,fi,ff)-A0*rd(r+e,fi,ff))*t*t}break}
   case 4:{y=rd(ph*n0+e,fi,ff);if(nf>0)y+=(rd(ph*(n0+1)+e,fi,ff)-y)*nf;if(s2>0)y*=1-s2+s2*(1-sinT[((ph+.25)*SN)&8191])*1.15;break}
   case 5:y=rd(ph*r+e,fi,ff)*(1-sinT[((ph+.25)*SN)&8191])*.82;break;
   case 6:{const w=Math.min(1,ph*r*2)*Math.pow(1-ph,1+s2*11);y=rd(ph*r+e,fi,ff)*w*(1.5+s2*1.4);break}
   case 7:y=rd(ph+e+s1*.8*sinT[(ph*SN)&8191]*(1+s2*1.5*sinT[(ph*3*SN)&8191]),fi,ff);break;
   default:y=rd(ph+e,fi,ff)}
   if(mode>1){dc+=dcK*(y-dc);y-=dc}
   o[i]+=y*G;ph+=inc;
   if(ph>=1){ph-=1;if(ph>=1)ph-=Math.floor(ph);pa^=1;if(mode>7){const j=s*4;if(mode===8){v.oj[j]=v.oj[j+1];v.oj[j+1]=rnd()*2-1;v.oj[j+2]=rnd()*2-1;inc=inc0*Math.pow(2,v.oj[j+2]*s2)}else if(--v.oj[j+3]<=0){v.oj[j+3]=1+Math.round(s2*23);v.oj[j+2]=rnd()*2-1;inc=inc0*(1+v.oj[j+2]*s1*.6)}}}
  }v.oph[s]=ph;v.opar[s]=pa}
 v.opos[q0]=pt;v.odc[q0]=dc}
const dcK=1-Math.exp(-TAU*9/sr),pbL2=new Float64Array(CB),pbR2=new Float64Array(CB),OA={T:null,mode:0,s1:0,s2:0,bend:0,dul:0,N:1,spd:0,pos:0,off:0,pm:0,pb:null};
function waveB(v,mL,mR,fL,fR){const la=cl(S[I.bLvl]+mL[18],0,1.2),lb=cl(S[I.bLvl]+mR[18],0,1.2),pa=cl(S[I.wPM]+mL[20],0,1),pbm=cl(S[I.wPM]+mR[20],0,1);v.pmL=pa*pa*.7;v.pmR=pbm*pbm*.7;
 if(la<1e-4&&lb<1e-4&&pa<1e-3&&pbm<1e-3)return;const oc=Math.pow(2,(P[I.bOct]|0)-2+(BSEMI[P[I.bSem]|0]+S[I.bFin]/100)/12);
 for(let c=0;c<2;c++){const M=c?mR:mL,o=c?pbR2:pbL2;o.fill(0);OA.T=WT[P[I.bTab]|0];OA.mode=P[I.bMod]|0;OA.s1=cl(S[I.b1]+M[19],0,1);OA.s2=S[I.b2];OA.bend=S[I.bBend];OA.dul=S[I.bDul];OA.N=(P[I.bStk]|0)+1;OA.spd=S[I.bSpd];OA.pos=S[I.bPos]+M[17]*1.6+(c?1:-1)*S[I.bStag]*.5;OA.off=c?.13:0;OA.pm=0;
  oscX(v,1,c,o,1,(c?fR:fL)*oc,OA);const g=c?lb:la,d=c?vr:vl;if(g>0)for(let i=0;i<CB;i++)d[i]+=o[i]*g}}
const BSEMI=[-7,-5,0,3,4,5,7,9,10];
function useX(v){return P[I.wMod]>.5||P[I.wDul]>0||S[I.wDul]>1e-4||P[I.wStk]>.5||v.pmL>1e-7||v.pmR>1e-7}
function waveA(v,mL,mR,fL,fR,wa,wb){const oc=Math.pow(2,(P[I.wOct]|0)-2),det=Math.pow(2,S[I.wDet]/1200),st=S[I.wStag]*.5,mi=S[I.wMirr]*.25;
 for(let c=0;c<2;c++){const M=c?mR:mL;OA.T=WT[P[I.wTab]|0];OA.mode=P[I.wMod]|0;OA.s1=cl(S[I.w1]+M[15],0,1);OA.s2=cl(S[I.w2]+M[16],0,1);OA.bend=cl(S[I.wBend]+M[2],-1,1);OA.dul=S[I.wDul];OA.N=(P[I.wStk]|0)+1;OA.spd=S[I.wSpd];OA.pos=S[I.wPos]+M[1]*1.6+(c?st:-st);OA.off=c?mi:1-mi;OA.pm=c?v.pmR:v.pmL;OA.pb=c?pbR2:pbL2;
  if(!v.fresh2)v.oph[c*4]=c?v.phR:v.phL;oscX(v,0,c,c?vr:vl,c?wb:wa,(c?fR*det:fL/det)*oc,OA);if(c){v.phR=v.oph[4];v.wpR=v.opos[1]}else{v.phL=v.oph[0];v.wpL=v.opos[0]}}}
// ---- insert: folding is antialiased by first-order antiderivative
function insertX(v,mL,mR,f){const ty=P[I.iT]|0;if(!ty)return;const mx=S[I.iMix],of=S[I.iOff];
 for(let c=0;c<2;c++){const o=c?vr:vl,dr=cl(S[I.iDrv]+(c?mR:mL)[21],0,1);let p=v.ip[c];
  if(ty===1){const k=1.1+dr*dr*16,b=of*Math.PI/2,sb=Math.sin(b);for(let i=0;i<CB;i++){const a=o[i]*k+b,d=a-p,y=(Math.abs(d)<1e-4?Math.sin((a+p)*.5):(Math.cos(p)-Math.cos(a))/d)-sb;p=a;o[i]+=(y*.62-o[i])*mx}}
  else if(ty===2){const k=1+dr*dr*45,b=of*1.2,tb=Math.tanh(b),g=Math.pow(k,-.42)*(1+of*.5);for(let i=0;i<CB;i++){const a=o[i]*k+b,y=(adaa(a,p)-tb)*g;p=a;o[i]+=(y-o[i])*mx}}
  else if(ty===3){const st=Math.pow(2,-dr*5.5),lv=Math.pow(2,8-of*6.6);let h=v.ih[c],n=v.ic[c];for(let i=0;i<CB;i++){n+=st;if(n>=1){n-=1;h=Math.round(o[i]*lv)/lv}o[i]+=(h-o[i])*mx}v.ih[c]=h;v.ic[c]=n}
  else{const inc=f*Math.pow(2,dr*5-2)*(c?1.003:1)/sr;let n=v.ic[c];for(let i=0;i<CB;i++){o[i]+=(o[i]*(sn(n)*1.3+of)-o[i])*mx;n+=inc}v.ic[c]=n-Math.floor(n)}
  v.ip[c]=p}}
// ---- extra filters: 24 dB, notch, vowel. Vowel formants after Peterson and Barney 1952 (men)
const VOW=[[300,870,2240],[570,840,2410],[730,1090,2440],[530,1840,2480],[270,2290,3010]],VG=[1,.6,.35];
function driveX(v,q,dr){const k=1+dr*dr*24,g=Math.pow(k,-.5);for(let c=0;c<2;c++){const o=c?vr:vl;let p=v.fp[q*2+c];for(let i=0;i<CB;i++){const a=o[i]*k;o[i]+=(adaa(a,p)*g-o[i])*Math.min(1,dr*10);p=a}v.fp[q*2+c]=p}}
function filtX(v,o,ty,z0,f,rs){const z=v.zx;
 if(ty===6){const g=Math.tan(Math.PI*f/sr),k=2-1.9*rs,a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2;let s1=z[z0],s2=z[z0+1];for(let i=0;i<CB;i++){const x=o[i],v3=x-s2,v1=a1*s1+a2*v3,v2=s2+a2*s1+a3*v3;s1=2*v1-s1;s2=2*v2-s2;o[i]=x-k*v1}z[z0]=s1;z[z0+1]=s2;return}
 if(ty===5){const g=Math.tan(Math.PI*f/sr),cp=1/Math.sqrt(1+rs*2.2);for(let n=0;n<2;n++){const k=n?.7654*(1-.965*rs):1.8478,a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2;let s1=z[z0+n*2],s2=z[z0+n*2+1];for(let i=0;i<CB;i++){const v3=o[i]-s2,v1=a1*s1+a2*v3,v2=s2+a2*s1+a3*v3;s1=2*v1-s1;s2=2*v2-s2;o[i]=n?sat1(v2)*cp:v2}z[z0+n*2]=s1;z[z0+n*2+1]=s2}return}
 const u=cl(Math.log(f/30)/Math.log(16000/30),0,1)*3.999,j=u|0,w=u-j;tmpX.set(o);o.fill(0);for(let n=0;n<3;n++){const F=VOW[j][n]*Math.pow(VOW[j+1][n]/VOW[j][n],w),Q=4+rs*26,g=Math.tan(Math.PI*F/sr),k=1/Q,a1=1/(1+g*(g+k)),a2=g*a1,a3=g*a2,G=VG[n]*k*(2+Math.sqrt(Q)*.5);let s1=z[z0+n*2],s2=z[z0+n*2+1];for(let i=0;i<CB;i++){const v3=tmpX[i]-s2,v1=a1*s1+a2*v3,v2=s2+a2*s1+a3*v3;s1=2*v1-s1;s2=2*v2-s2;o[i]+=v1*G}z[z0+n*2]=s1;z[z0+n*2+1]=s2}}
const tmpX=new Float64Array(CB);
// ---- TUBES: one waveguide per ear per tube per voice. Loss = viscous and thermal drag at the wall (sqrt f / radius) + sound radiated at open ends (Levine and Schwinger, (ka)^2/2)
const TB=16384,TK=TB-1,CS=343.2,TUN=[.25,.5,2/3,1,1.5,2,3,4],TBR=[1,1.2,1.25,4/3,Math.SQRT2,1.5,PH,2,3];
const mkTube=()=>({b:[0,1,2,3].map(()=>new Float32Array(TB)),w:0,d:new Float64Array(4),o:new Float64Array(4),lp:new Float64Array(4),g:new Float64Array(4),xf:0,E:0,f:new Float64Array(2),rf:-1,note:-1,tuned:false,a:.015});
const lossNp=(nu,a,L,op)=>2*L*2.96e-5*Math.sqrt(nu)/a+(1+op)*.5*Math.pow(TAU*nu*a/CS,2);
const tc={g:0,p:0,pd:0};
function tubeCoef(f,a,op,ring){const closed=op<.5,f0=closed?f*.5:f,L=CS/(2*f),f1=Math.min(Math.max(f0*8,1500),sr*.3),A0=lossNp(f0,a,L,op)/ring,A1=lossNp(f1,a,L,op)/ring,G0=Math.exp(-Math.min(A0,6)),rho=Math.exp(-Math.min(Math.max(A1-A0,1e-6),5)),w0=TAU*f0/sr,w1=TAU*f1/sr,c0=Math.cos(w0),c1=Math.cos(w1),r2=rho*rho;
 const B=(c0-r2*c1)/(1-r2),p=B>1?B-Math.sqrt(B*B-1):0;tc.p=p;tc.g=Math.min(.99995,G0*Math.sqrt(1-2*p*c0+p*p)/(1-p));tc.pd=Math.atan2(p*Math.sin(w0),1-p*Math.cos(w0))/w0;tc.G0=G0;return tc}
const tI=[new Float64Array(CB),new Float64Array(CB)];
function tube(v){const t=v.tb,on=v.on;if(!on&&t.E<1e-9){t.E=0;t.tuned=false;return}
 const mL=v.modL,mR=v.modR,key=S[I.tKey]*v.lp+(1-S[I.tKey])*48,bas=440*Math.pow(2,(key-69)/12)*TUN[P[I.tTun]|0],op=cl(S[I.tOp]+(mL[23]+mR[23])*.5,0,1),rf=1-2*op,a=S[I.tRad]/1000,rg=S[I.tRing],B=S[I.tB]+(mL[25]+mR[25])*.5,two=B>1e-3||t.two>1e-3,bl2=cl(B,0,1),th=S[I.tCp]*Math.PI/4*Math.min(1,bl2*4),cC=Math.cos(th),sC=Math.sin(th),x=.02+S[I.tHit]*.46,br=cl(S[I.tBth]+(mL[27]+mR[27])*.5,0,1);t.two=bl2;t.rf=rf;t.a=a;
 const jump=t.tuned&&t.note!==v.note&&S[I.gld]<.001;t.note=v.note;const nq=two?2:1;
 for(let c=0;c<2;c++){const M=c?mR:mL,dt=Math.pow(2,((c?1:-1)*S[I.tDt]/2400)+M[24]*-1);
  for(let q=0;q<nq;q++){const j=c*2+q,f=cl(bas*dt*(q?TBR[P[I.tBr]|0]:1),sr/5800,sr*.2);tubeCoef(f,a,op,rg);t.lpk=tc.p;const N=sr/f,d=Math.max(3,N-tc.pd);if(!t.tuned||!t.d[j]){t.d[j]=d;t.o[j]=d}if(jump){t.o[j]=t.d[j];t.d[j]=d;t.xf=1}t['n'+j]=d;t['p'+j]=tc.p;t.g[j]=tc.g;t['N'+j]=N;if(!c)t.f[q]=f}}
 t.tuned=true;const mx=v.tmx,wet=Math.sin(mx*Math.PI/2)*.9,kx=1/(.01*sr);let E=0;
 for(let c=0;c<2;c++){const I0=tI[c],o=c?br2:bl2o,j0=c*2,b0=t.b[j0],b1=t.b[j0+1];let w=t.w,xf=t.xf;let z0=t.lp[j0],z1=t.lp[j0+1];
  const d0=t.d[j0],e0=(t['n'+j0]-d0)/CB,d1=t.d[j0+1],e1=two?(t['n'+(j0+1)]-d1)/CB:0,p0=t['p'+j0],p1=t['p'+(j0+1)],g0=t.g[j0]*rf,g1=t.g[j0+1]*rf,N0=t['N'+j0],N1=t['N'+(j0+1)],i0=Math.sqrt(Math.max(1-Math.abs(g0)*Math.min(1,tc.G0+.0),.0004))*1.15,i1=i0*bl2;
  const env=br>0?br*br*v.env*.5:0;
  for(let i=0;i<CB;i++){const inp=I0[i]+(env?env*(rnd()*2-1):0);
   let y=lag(b0,w-d0-e0*i);if(xf>0){y+=(lag(b0,w-t.o[j0])-y)*xf}z0+=(1-p0)*(y-z0);let A=-g0*z0,Bz=0;
   if(two){let y1=lag(b1,w-d1-e1*i);if(xf>0)y1+=(lag(b1,w-t.o[j0+1])-y1)*xf;z1+=(1-p1)*(y1-z1);Bz=-g1*z1;if(sC>0){const q=cC*A-sC*Bz;Bz=sC*A+cC*Bz;A=q}}
   A=sat1(A+inp*i0)+1e-20;b0[w&TK]=A;E+=A*A;let out=lin(b0,w-x*N0)+rf*lin(b0,w-N0+x*N0);
   if(two){Bz=sat1(Bz+inp*i1)+1e-20;b1[w&TK]=Bz;E+=Bz*Bz;out+=(lin(b1,w-x*N1)+rf*lin(b1,w-N1+x*N1))*bl2}
   o[i]+=out*wet;w++;if(xf>0)xf-=kx}
  t.lp[j0]=z0;t.lp[j0+1]=z1;if(c){t.w=w;t.xf=Math.max(0,xf)}}
 for(let j=0;j<4;j++)if(t['n'+j]&&(two||!(j&1)))t.d[j]=t['n'+j];t.E+=(E/CB*.5-t.E)*(1-Math.exp(-CB/(.03*sr)))}
let bl2o=null,br2=null;
const lin=(b,r)=>{const j=Math.floor(r),u=r-j;return b[j&TK]+(b[(j+1)&TK]-b[j&TK])*u};
const lag=(b,r)=>{const j=Math.floor(r),u=r-j,a=b[(j-1)&TK],c=b[j&TK],d=b[(j+1)&TK],e=b[(j+2)&TK];return c+.5*u*(d-a+u*(2*a-5*c+4*d-e+u*(3*(c-d)+e-a)))};
// standing wave inside a tube: rms pressure at 20 places, from the two waves travelling in it
const SP=20;function snapTube(v,q,out,o){const t=v.tb,N=t['N'+q]||0;if(!N){return}for(let c=0;c<2;c++){const b=t.b[c*2+q],M=t['N'+(c*2+q)]||N;for(let k=0;k<SP;k++){const x=(k+.5)/SP*M*.5;let s=0;for(let m=0;m<8;m++){const w=t.w-1-m*M/8,y=lin(b,w-x)+t.rf*lin(b,w-M+x);s+=y*y}out[o+c*SP+k]=Math.sqrt(s/8)}}}
// ---- echo
const DB=262144,DKX=DB-1,eb=[new Float32Array(DB),new Float32Array(DB)],ez=new Float64Array(4);let ew=0,ed0=0,eOn=0;
const DIV=[.125,.25,1/3,.5,.75,1,1.5,2];
function echo(){const mx=cl(S[I.dMix]+gEch,0,1);if(mx<1e-4&&eOn<=0)return;if(mx>=1e-4)eOn=sr*8;else eOn-=CB;const T=cl(DIV[P[I.dT]|0]*60/S[I.bpm]*sr,64,DB-64);if(!ed0)ed0=T;const fb=S[I.dFb],k=1-Math.exp(-TAU*400*Math.pow(40,S[I.dTone])/sr),kh=1-Math.exp(-TAU*110/sr),pp=S[I.dPP],wb=S[I.dWob]*.0016*sr;
 for(let i=0;i<CB;i++){const e=T-ed0;if(e)ed0+=Math.abs(e)<.01?e:cl(e*.0003,-.6,.6);const d1=ed0+wb*(1+Math.sin(TAU*(ew/sr)*.61)),d2=ed0+wb*(1+Math.sin(TAU*(ew/sr)*.47+1.3));const rr=(b,r)=>{const j=Math.floor(r),u=r-j;return b[j&DKX]+(b[(j+1)&DKX]-b[j&DKX])*u};
  let a=rr(eb[0],ew-d1),b=rr(eb[1],ew-d2);ez[0]+=k*(a-ez[0]);ez[1]+=k*(b-ez[1]);ez[2]+=kh*(ez[0]-ez[2]);ez[3]+=kh*(ez[1]-ez[3]);a=ez[0]-ez[2];b=ez[1]-ez[3];const m=(bl[i]+br[i])*.5,l=bl[i]+(m*1.4-bl[i])*pp,r=br[i]*(1-pp);
  eb[0][ew&DKX]=sat1(l+fb*(a+(b-a)*pp));eb[1][ew&DKX]=sat1(r+fb*(b+(a-b)*pp));ew++;bl[i]+=a*mx*1.1;br[i]+=b*mx*1.1}}
let gEch=0;
// ---- chords, strum, euclid, riff
const CHD=[[0],[0,12],[0,7],[0,7,12],[0,3,7],[0,4,7],[0,2,7],[0,5,7],[0,3,7,10],[0,4,7,11],[0,3,10,14],[0,5,10,15],[0,1,6,13]],pend=[];
function start(n,vel){const C=CHD[P[I.cH]|0];if(C.length<2)return start1(n,vel,n);const st=S[I.cS]*sr,up=S[I.cW]>.5?1:0;for(let i=0;i<C.length;i++){const m=n+C[i]+(up&&(i&1)?12:0);if(i&&st>CB)pend.push({n:m,v:vel,r:n,t:st*i});else start1(m,vel,n)}return lastV}
function stop(n){for(const u of V)if(u.on&&u.root===n)u.gate=false;for(let i=pend.length-1;i>=0;i--)if(pend[i].r===n)pend.splice(i,1)}
function strum(){for(let i=pend.length-1;i>=0;i--)if((pend[i].t-=CB)<=0){const q=pend.splice(i,1)[0];start1(q.n,q.v,q.r)}}
const euclid=i=>{const n=(P[I.pN]|0)+1,k=Math.min(n,(P[I.pK]|0)+1);if(k===n)return true;i=((i+(P[I.pRo]|0))%n+n)%n;return(i*k)%n<k};
// ---- bass shelf and mono floor
const lz=new Float64Array(2);const lkS=1-Math.exp(-TAU*105/sr);
