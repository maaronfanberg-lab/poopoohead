// GENESIS reference engine, Volume II. With twist absent and noise gain 1 it is bit-identical to Volume I.
// New: scale twist T_X W = sigma(C)(X o W) - X o (sigma(C) W) (energy-neutral, crosses scales); noise gain reaches every noise input;
// breathing pump mu_a + h_a tanh(2 s) with a grammar scalar s; alternative integrators (implicit midpoint, transport splitting). State: K Hermitian NxN matrices W_a + memory chains + plastic couplings + law switches.
// Every law is a typed straight-line program (hash-consed DAG). See genesis.pdf for the mathematics.
#include <cmath>
#include <cstring>
#include <cstdint>
#include <vector>
#include <random>
#include <algorithm>
using std::vector;
enum Op{ W_=0,MEM=1,BLAB=2,ETA=3, SPEC=10,MULT=11, JORD=20,LIE=21,CAYL=22,SAND=23,DCOM=24,NAMB=25,LINC=26,GATE=27,CAP=28,BLEND=29,
         INNER=40,ENTR=41,SKEW=42,CURV=43,BANDF=44,SIGM=45,PROD=46,SMIX=47,SHARE=48,CHIR=49,CLOCK=51 };
enum Mask{ mTRANS=1,mEXCH=2,mTRI=4,mPUMP=8,mCOMP=16,mCUB=32,mCAS=64,mDEPH=128,mDRIVE=256,mMEM=512,mPLAS=1024,mSWIT=2048,mNOISE=4096,mLAB=8192,mNONC=16384,mDIFF=32768,mTWIST=65536,mBREATH=131072 };
struct Ins{int op,a,b,c,f; double p,q;};
static const int JM=4;
template<int N> struct H{ double r[N][N], i[N][N]; };
template<int N> static inline void zero(H<N>&A){memset(&A,0,sizeof A);}
template<int N> static inline __attribute__((always_inline)) void mul(const H<N>&A,const H<N>&B,H<N>&C){
  for(int i=0;i<N;i++){double cr[N],ci[N];for(int j=0;j<N;j++)cr[j]=ci[j]=0;
    for(int k=0;k<N;k++){double ar=A.r[i][k],ai=A.i[i][k];for(int j=0;j<N;j++){cr[j]+=ar*B.r[k][j]-ai*B.i[k][j];ci[j]+=ar*B.i[k][j]+ai*B.r[k][j];}}
    for(int j=0;j<N;j++){C.r[i][j]=cr[j];C.i[i][j]=ci[j];}}}
// i[A,B] for Hermitian A,B : P=AB, i(P-P^dag)
template<int N> static inline void lie(const H<N>&A,const H<N>&B,H<N>&C){H<N>P;mul(A,B,P);
  for(int i=0;i<N;i++)for(int j=0;j<N;j++){C.r[i][j]=-(P.i[i][j]+P.i[j][i]);C.i[i][j]=P.r[i][j]-P.r[j][i];}}
template<int N> static inline void jor(const H<N>&A,const H<N>&B,H<N>&C){H<N>P;mul(A,B,P);
  for(int i=0;i<N;i++)for(int j=0;j<N;j++){C.r[i][j]=.5*(P.r[i][j]+P.r[j][i]);C.i[i][j]=.5*(P.i[i][j]-P.i[j][i]);}}
template<int N> static inline double ip(const H<N>&A,const H<N>&B){double s=0;for(int i=0;i<N;i++)for(int j=0;j<N;j++)s+=A.r[i][j]*B.r[i][j]+A.i[i][j]*B.i[i][j];return s/N;}
template<int N> static inline void axpy(H<N>&A,double c,const H<N>&B){for(int i=0;i<N;i++)for(int j=0;j<N;j++){A.r[i][j]+=c*B.r[i][j];A.i[i][j]+=c*B.i[i][j];}}
template<int N> static inline void lin(H<N>&A,double c,const H<N>&B,double d,const H<N>&C){for(int i=0;i<N;i++)for(int j=0;j<N;j++){A.r[i][j]=c*B.r[i][j]+d*C.r[i][j];A.i[i][j]=c*B.i[i][j]+d*C.i[i][j];}}
// cyclic complex Jacobi for Hermitian matrices: A = V diag(w) V^dag
template<int N> static void eig(const H<N>&A0,double*w,H<N>&V){
  H<N>A=A0; zero(V); for(int i=0;i<N;i++)V.r[i][i]=1;
  double tot=0;for(int i=0;i<N;i++)for(int j=0;j<N;j++)tot+=A.r[i][j]*A.r[i][j]+A.i[i][j]*A.i[i][j];
  for(int sw=0;sw<30;sw++){double off=0;for(int i=0;i<N;i++)for(int j=i+1;j<N;j++)off+=A.r[i][j]*A.r[i][j]+A.i[i][j]*A.i[i][j];
    if(off<=1e-24*tot+1e-300)break;
    for(int p=0;p<N;p++)for(int q=p+1;q<N;q++){double br=A.r[p][q],bi=A.i[p][q],b=std::sqrt(br*br+bi*bi); if(b<1e-300)continue;
      double pr=br/b,pi=bi/b, th=(A.r[q][q]-A.r[p][p])/(2*b), t=(th>=0?1.:-1.)/(std::fabs(th)+std::sqrt(1+th*th)), c=1/std::sqrt(1+t*t), s=t*c;
      // column rotation: col_p' = c col_p - s e^{-i phi} col_q ; col_q' = s e^{i phi} col_p + c col_q
      double sr=s*pr,si=s*pi;
      for(int k=0;k<N;k++){double xr=A.r[k][p],xi=A.i[k][p],yr=A.r[k][q],yi=A.i[k][q];
        A.r[k][p]=c*xr-(sr*yr+si*yi);A.i[k][p]=c*xi-(sr*yi-si*yr);A.r[k][q]=(sr*xr-si*xi)+c*yr;A.i[k][q]=(sr*xi+si*xr)+c*yi;
        xr=V.r[k][p];xi=V.i[k][p];yr=V.r[k][q];yi=V.i[k][q];
        V.r[k][p]=c*xr-(sr*yr+si*yi);V.i[k][p]=c*xi-(sr*yi-si*yr);V.r[k][q]=(sr*xr-si*xi)+c*yr;V.i[k][q]=(sr*xi+si*xr)+c*yi;}
      for(int k=0;k<N;k++){double xr=A.r[p][k],xi=A.i[p][k],yr=A.r[q][k],yi=A.i[q][k];
        A.r[p][k]=c*xr-(sr*yr-si*yi);A.i[p][k]=c*xi-(sr*yi+si*yr);A.r[q][k]=(sr*xr+si*xi)+c*yr;A.i[q][k]=(sr*xi-si*xr)+c*yi;}
      A.r[p][q]=A.i[p][q]=A.r[q][p]=A.i[q][p]=0;A.i[p][p]=A.i[q][q]=0;}}
  for(int i=0;i<N;i++)w[i]=A.r[i][i];}
// warm-started spectral decomposition: diagonalize V0^dag A V0 (nearly diagonal along a trajectory); restart from identity every 256 calls
template<int N> struct Warm{H<N>V;int n=0;};
template<int N> static void eigw(const H<N>&A,double*w,H<N>&V,Warm<N>&S){if((S.n++&255)==0){eig(A,w,V);S.V=V;return;}
  H<N>Vd,P,Q,V1;for(int i=0;i<N;i++)for(int j=0;j<N;j++){Vd.r[i][j]=S.V.r[j][i];Vd.i[i][j]=-S.V.i[j][i];}mul(Vd,A,P);mul(P,S.V,Q);eig(Q,w,V1);mul(S.V,V1,V);S.V=V;}
template<int N> static void synth(const H<N>&V,const double*fr,const double*fi,H<N>&C){ // V diag(f) V^dag
  H<N>T,Vd;for(int i=0;i<N;i++)for(int j=0;j<N;j++){T.r[i][j]=V.r[i][j]*fr[j]-(fi?V.i[i][j]*fi[j]:0);T.i[i][j]=V.i[i][j]*fr[j]+(fi?V.r[i][j]*fi[j]:0);Vd.r[i][j]=V.r[j][i];Vd.i[i][j]=-V.i[j][i];}
  mul(T,Vd,C);}
static double sn(double u,double m){ // Jacobi sn by descending Landau / AGM
  double a[12],c[12];a[0]=1;double b=std::sqrt(1-m);c[0]=std::sqrt(m);int n=0;while(std::fabs(c[n])>1e-14&&n<10){a[n+1]=.5*(a[n]+b);c[n+1]=.5*(a[n]-b);b=std::sqrt(a[n]*b);n++;}
  double ph=std::ldexp(a[n]*u,n);for(;n>0;n--)ph=.5*(std::asin(c[n]/a[n]*std::sin(ph))+ph);return std::sin(ph);}
static double fspec(int f,double x,double m){switch(f){case 0:return std::tanh(x);case 1:return std::sin(x);case 2:return 1.7186*::j1(x);case 3:return sn(x,m);case 4:return 2*x/(1+x*x);
  case 5:return (x*x-1)*std::exp(-.5*x*x);case 6:return std::cos(x);case 7:return 1.6487*x*std::exp(-.5*x*x);}return x;}
template<int N> struct Mult{double m[N][N][N];}; // SU(2)-multiplier: acts on each diagonal separately
template<int N> struct Basis{ // U[m][l-index][j] : normalized spherical-tensor basis on m-th diagonal, with l
  double J[3][N][N][2]; double U[N][N][N];int L[N][N];
  Basis(){double j=(N-1)/2.;memset(J,0,sizeof J);for(int a=0;a<N;a++){J[2][a][a][0]=j-a;if(a+1<N){double c=std::sqrt((a+1)*(double)(N-1-a));J[0][a][a+1][0]=J[0][a+1][a][0]=.5*c;J[1][a][a+1][1]=-.5*c;J[1][a+1][a][1]=.5*c;}}
    for(int m=0;m<N;m++){int n=N-m;double A[N][N];memset(A,0,sizeof A);
      // C X on diagonal m: tridiagonal. C = sum_i [J_i,[J_i,X]] = m^2 X + .5([J+,[J-,X]]+[J-,[J+,X]])
      auto cp=[&](int a){return (a<0||a+1>=N)?0.:std::sqrt((a+1)*(double)(N-1-a));}; // <a|J+|a+1>
      for(int a=0;a<n;a++){int b=a+m;A[a][a]=m*m+.5*(cp(a-1)*cp(a-1)+cp(a)*cp(a)+cp(b-1)*cp(b-1)+cp(b)*cp(b));if(a+1<n)A[a][a+1]=A[a+1][a]=-cp(a)*cp(b);}
      double V[N][N];for(int i=0;i<n;i++)for(int k=0;k<n;k++)V[i][k]=i==k;
      for(int sw=0;sw<60;sw++)for(int p=0;p<n;p++)for(int q=p+1;q<n;q++){if(std::fabs(A[p][q])<1e-300)continue;double th=(A[q][q]-A[p][p])/(2*A[p][q]),t=(th>=0?1.:-1.)/(std::fabs(th)+std::sqrt(1+th*th)),c=1/std::sqrt(1+t*t),s=t*c;
        for(int k=0;k<n;k++){double x=A[k][p],y=A[k][q];A[k][p]=c*x-s*y;A[k][q]=s*x+c*y;}for(int k=0;k<n;k++){double x=A[p][k],y=A[q][k];A[p][k]=c*x-s*y;A[q][k]=s*x+c*y;}for(int k=0;k<n;k++){double x=V[k][p],y=V[k][q];V[k][p]=c*x-s*y;V[k][q]=s*x+c*y;}}
      for(int k=0;k<n;k++){int l=(int)std::lround((std::sqrt(1+4*std::max(0.,A[k][k]))-1)/2);L[m][k]=l;for(int a=0;a<n;a++)U[m][k][a]=V[a][k];}}}
  void make(const double*sym,Mult<N>&M)const{for(int m=0;m<N;m++)for(int a=0;a<N-m;a++)for(int b=0;b<N-m;b++){double s=0;for(int k=0;k<N-m;k++)s+=U[m][k][a]*sym[L[m][k]]*U[m][k][b];M.m[m][a][b]=s;}}
};
template<int N> static inline void apply(const Mult<N>&M,const H<N>&X,H<N>&Y){for(int m=0;m<N;m++)for(int a=0;a<N-m;a++){double r=0,i=0;for(int b=0;b<N-m;b++){r+=M.m[m][a][b]*X.r[b][b+m];i+=M.m[m][a][b]*X.i[b][b+m];}
  Y.r[a][a+m]=r;Y.i[a][a+m]=m?i:0;Y.r[a+m][a]=r;Y.i[a+m][a]=m?-i:0;}}
// symbols on the normalized Casimir c_l=l(l+1)/(N(N-1))
static double symb(int f,double c,double p,double q){switch(f){case 0:return std::exp(-p*c);case 1:return 1/(1+p*c);case 2:{double u=c/p;return u*std::exp(1-u);}case 3:return std::pow(c,p);case 4:return c<=p?1.:0.;}return 1;}
template<int N> struct Sys{
  int K,nI,nE,nT,nB;vector<Ins>I;struct Cell{int H0,H1,S,Y,F,mt;double om,mu,nu,s,ga,ch,be,tau,al,ze,es;double lam[JM],cw[JM];Mult<N>D;int X=-1;double tw=0;Mult<N>S2;int Br=-1;double bh=0,ex=0;};vector<Cell>c;vector<double>rho;
  struct Edge{int a,b,mode,T,tc,g;double k,h,e,p;Mult<N>M;};vector<Edge>E;struct Tri{int a,b,c;double k[3];};vector<Tri>T;vector<H<N>>B;vector<Mult<N>>IM;Basis<N>bs;int dim,oM,oK,oS;int mask;double noise=1,tc=1;
  vector<H<N>>R;vector<double>S;vector<Warm<N>>ws;vector<H<N>>eta;double mscale[16];int method=0;
  void load(const int*g,const double*p){int i=0,d=0;K=g[1];nI=g[2];nE=g[3];nT=g[4];nB=g[5];i=6;I.resize(nI);IM.resize(nI);
    for(auto&x:I){x.op=g[i];x.a=g[i+1];x.b=g[i+2];x.c=g[i+3];x.f=g[i+4];i+=5;x.p=p[d++];x.q=p[d++];}
    for(int k=0;k<nI;k++)if(I[k].op==BANDF){double s[N];for(int l=0;l<N;l++)s[l]=l==I[k].f;bs.make(s,IM[k]);}
    for(int k=0;k<nI;k++)if(I[k].op==MULT){double s[N];for(int l=0;l<N;l++)s[l]=symb(I[k].f,l*(l+1.)/(N*(N-1.)),I[k].p,I[k].q);bs.make(s,IM[k]);}
    c.resize(K);for(auto&x:c){x.H0=g[i];x.H1=g[i+1];x.S=g[i+2];x.Y=g[i+3];x.F=g[i+4];x.mt=g[i+5];i+=6;x.om=p[d];x.mu=p[d+1];x.nu=p[d+2];x.s=p[d+3];x.ga=p[d+4];x.ch=p[d+5];x.be=p[d+6];x.tau=p[d+7];x.al=p[d+8];x.ze=p[d+9];x.es=p[d+10];d+=11;
      double s[N];for(int l=0;l<N;l++)s[l]=l?std::pow(l*(l+1.)/(N*(N-1.)),x.s):0;bs.make(s,x.D);double z=0;for(int j=0;j<JM;j++){if(x.mt==1){x.lam[j]=JM/x.tau;x.cw[j]=j==JM-1;}else{x.lam[j]=4/x.tau*std::pow(4.,-j);x.cw[j]=std::pow(x.lam[j],-x.al);}z+=x.cw[j];}for(int j=0;j<JM;j++)x.cw[j]/=z;}
    rho.assign(p+d,p+d+K*K);d+=K*K;E.resize(nE);for(auto&x:E){x.a=g[i];x.b=g[i+1];x.mode=g[i+2];x.T=g[i+3];x.tc=g[i+4];x.g=g[i+5];i+=6;x.k=p[d];x.h=p[d+1];x.e=p[d+2];x.p=p[d+3];d+=4;double s[N];for(int l=0;l<N;l++)s[l]=symb(2,l*(l+1.)/(N*(N-1.)),x.p,0);bs.make(s,x.M);}
    T.resize(nT);for(auto&x:T){x.a=g[i];x.b=g[i+1];x.c=g[i+2];i+=3;for(int j=0;j<3;j++)x.k[j]=p[d++];}
    tc=p[d++];B.resize(nB);for(auto&b:B){for(int a=0;a<N;a++)for(int e=0;e<N;e++)b.r[a][e]=p[d++];for(int a=0;a<N;a++)for(int e=0;e<N;e++)b.i[a][e]=p[d++];}
    if(g[5]>=0&&g[i]==777){i++;for(auto&x:c){x.X=g[i];int f=g[i+1];i+=2;x.tw=p[d];double pw=p[d+1];d+=2;double s[N];for(int l=0;l<N;l++)s[l]=symb(f,l*(l+1.)/(N*(N-1.)),pw,0);bs.make(s,x.S2);}}
    if(g[5]>=0&&g[i]==778){i++;for(auto&x:c){x.Br=g[i++];x.bh=p[d++];}}
    if(g[5]>=0&&g[i]==779){i++;for(auto&x:c)x.ex=p[d++];}
    oM=K*2*N*N;oK=oM*(1+JM);oS=oK+nE;dim=oS+K;R.resize(nI);S.resize(nI);ws.resize(nI);eta.resize(K);for(auto&x:eta)zero(x);for(double&x:mscale)x=1;}
  H<N>&cell(double*y,int a)const{return*(H<N>*)(y+a*2*N*N);}const H<N>&cell(const double*y,int a)const{return*(const H<N>*)(y+a*2*N*N);}
  const H<N>&mem(const double*y,int a,int j)const{return*(const H<N>*)(y+oM+(a*JM+j)*2*N*N);}
  void prog(const double*y,double t){bool nc=mask&mNONC;for(int k=0;k<nI;k++){const Ins&x=I[k];H<N>&O=R[k];auto&A=R[x.a<0?0:x.a];auto&Bb=R[x.b<0?0:x.b];auto&Cc=R[x.c<0?0:x.c];switch(x.op){
    case W_:O=cell(y,x.a);break;
    case MEM:if((mask&mMEM)&&c[x.a].mt){zero(O);for(int j=0;j<JM;j++)if(c[x.a].cw[j]!=0)axpy(O,c[x.a].cw[j],mem(y,x.a,j));}else O=cell(y,x.a);break;
    case BLAB:if(mask&mLAB)O=B[x.a];else zero(O);break;
    case ETA:O=eta[x.a];if(!(mask&mNOISE))zero(O);else if(mscale[8]!=1)lin(O,mscale[8],O,0.,O);break;
    case SPEC:{double w[N],f[N];H<N>V;eigw(A,w,V,ws[k]);for(int i=0;i<N;i++)f[i]=fspec(x.f,x.p*w[i],x.q);synth(V,f,(double*)0,O);break;}
    case MULT:apply(IM[k],A,O);break;
    case JORD:jor(A,Bb,O);break;
    case LIE:if(nc)lie(A,Bb,O);else zero(O);break;
    case CAYL:if(nc){double w[N],fr[N],fi[N];H<N>V,U,Ud,P;eigw(A,w,V,ws[k]);for(int i=0;i<N;i++){double z=x.p*w[i],q=1+z*z;fr[i]=(1-z*z)/q;fi[i]=-2*z/q;}synth(V,fr,fi,U);for(int i=0;i<N;i++)for(int j=0;j<N;j++){Ud.r[i][j]=U.r[j][i];Ud.i[i][j]=-U.i[j][i];}mul(U,Bb,P);mul(P,Ud,O);}else O=Bb;break;
    case SAND:{H<N>P;mul(A,Bb,P);mul(P,A,O);break;}
    case DCOM:if(nc){H<N>P;lie(A,Bb,P);lie(A,P,O);for(int i=0;i<N;i++)for(int j=0;j<N;j++){O.r[i][j]=-O.r[i][j];O.i[i][j]=-O.i[i][j];}}else zero(O);break; // [A,[A,B]]
    case NAMB:if(nc){H<N>P,Q;zero(O);lie(Bb,Cc,P);jor(A,P,Q);axpy(O,1.,Q);lie(Cc,A,P);jor(Bb,P,Q);axpy(O,1.,Q);lie(A,Bb,P);jor(Cc,P,Q);axpy(O,1.,Q);}else zero(O);break; // i(A[B,C]+cyc)
    case LINC:lin(O,x.p,A,x.q,Bb);break;
    case GATE:lin(O,S[x.a],Bb,0.,Bb);break;
    case CAP:{double n=1/std::sqrt(1+ip(A,A));lin(O,n,A,0.,A);break;}
    case BLEND:lin(O,S[x.a],Bb,1-S[x.a],Cc);break;
    case INNER:S[k]=ip(A,Bb)/std::sqrt((1+ip(A,A))*(1+ip(Bb,Bb)));break;
    case ENTR:{double w[N],m=-1e300,z=0,s=0;H<N>V;eigw(A,w,V,ws[k]);for(int i=0;i<N;i++)m=std::max(m,x.p*w[i]);for(int i=0;i<N;i++){w[i]=std::exp(x.p*w[i]-m);z+=w[i];}for(int i=0;i<N;i++){double q=w[i]/z;if(q>1e-300)s-=q*std::log(q);}S[k]=s/std::log((double)N);break;}
    case SKEW:{H<N>P;mul(A,A,P);S[k]=ip(P,A)/std::pow(1+ip(A,A),1.5);break;}
    case CURV:{H<N>P;lie(A,Bb,P);S[k]=nc?ip(P,P)/((1+ip(A,A))*(1+ip(Bb,Bb))):0;break;}
    case BANDF:{H<N>P;apply(IM[k],A,P);S[k]=ip(P,P)/(1e-6+ip(A,A));break;}
    case SIGM:S[k]=1/(1+std::exp(-x.p*(S[x.a]-x.q)));break;
    case PROD:S[k]=S[x.a]*S[x.b];break;
    case SMIX:S[k]=std::tanh(x.p*S[x.a]+x.q*S[x.b]);break;
    case SHARE:{double m=-1e300,z=0,v[16];for(int a=0;a<K;a++){v[a]=x.p*ip(cell(y,a),cell(y,a));m=std::max(m,v[a]);}for(int a=0;a<K;a++)z+=std::exp(v[a]-m);S[k]=std::exp(v[x.a]-m)/z;break;}
    case CHIR:{H<N>P;lie(A,Bb,P);S[k]=nc?ip(P,Cc)/std::sqrt((1+ip(A,A))*(1+ip(Bb,Bb))*(1+ip(Cc,Cc))):0;break;}
    case CLOCK:S[k]=std::cos(x.p*t+x.q);break;}}}
  void rhs(const double*y,double t,double*dy){memset(dy,0,dim*sizeof(double));prog(y,t);double n2[16];for(int a=0;a<K;a++)n2[a]=ip(cell(y,a),cell(y,a));H<N>P,Q,Z;bool nc=mask&mNONC;
    for(int a=0;a<K;a++){Cell&x=c[a];const H<N>&W=cell(y,a);H<N>&D=cell(dy,a);double s=(mask&mSWIT)?y[oS+a]:.5;
      if(nc){zero(Z);bool any=false;if((mask&mTRANS)&&x.H0>=0){if(x.H1>=0)lin(P,1-s,R[x.H0],s,R[x.H1]);else P=R[x.H0];double n=mscale[0]*x.om/std::sqrt(1+ip(P,P));axpy(Z,n,P);any=true;}if((mask&mNOISE)&&x.ze>0){axpy(Z,mscale[8]*noise*x.ze,eta[a]);any=true;}if(any){lie(Z,W,P);axpy(D,1.,P);}}
      if((mask&mTWIST)&&x.X>=0){const H<N>&X=R[x.X];double n=mscale[10]*x.tw/std::sqrt(1+ip(X,X));jor(X,W,P);apply(x.S2,P,Q);axpy(D,n,Q);apply(x.S2,W,P);jor(X,P,Q);axpy(D,-n,Q);}
      double lin0=0;if(mask&mPUMP)lin0+=mscale[3]*x.mu;if((mask&mBREATH)&&x.Br>=0)lin0+=mscale[11]*x.bh*std::tanh(2*S[x.Br]);if(mask&mCOMP)for(int b=0;b<K;b++)lin0-=mscale[9]*rho[a*K+b]*n2[b];axpy(D,lin0,W);
      if(mask&mCUB){mul(W,W,P);mul(P,W,Q);axpy(D,-x.ga,Q);}
      if(mask&mCAS){apply(x.D,W,P);axpy(D,-mscale[4]*x.nu,P);}
      if((mask&mDEPH)&&nc&&x.Y>=0){const H<N>&Y=R[x.Y];lie(Y,W,P);lie(Y,P,Q);axpy(D,mscale[5]*x.ch/(1+ip(Y,Y)),Q);} // -chi[Y,[Y,W]]
      if((mask&mDRIVE)&&x.F>=0){double n=mscale[6]*x.be/std::sqrt(1+ip(R[x.F],R[x.F]));axpy(D,n,R[x.F]);}
      if(x.mt)for(int j=0;j<JM;j++){H<N>&O=*(H<N>*)(dy+oM+(a*JM+j)*2*N*N);double l=x.lam[j]/mscale[7];lin(O,l,(x.mt==1&&j)?mem(y,a,j-1):W,-l,mem(y,a,j));}
      dy[oS+a]=(x.S>=0)?x.es*(1/(1+std::exp(-6*S[x.S]))-y[oS+a]):0;}
    for(int e=0;e<nE;e++){Edge&x=E[e];if(!(mask&(x.mode?mDIFF:mEXCH))){continue;}const H<N>&A=cell(y,x.a),&Bb=cell(y,x.b);double k=((mask&mPLAS)?y[oK+e]:x.k)*mscale[1]*(x.g>=0?S[x.g]:1);double cor=0;
      if(x.mode){lin(P,1.,Bb,-1.,A);axpy(cell(dy,x.a),k,P);axpy(cell(dy,x.b),-k,P);cor=ip(A,Bb);}
      else{const H<N>*Tm=x.T==2?&B[x.tc]:(x.T>=3?&cell(y,x.tc):0);bool on=!(x.T==2&&!(mask&mLAB));if(on)switch(x.T){
        case 0:axpy(cell(dy,x.a),k,Bb);axpy(cell(dy,x.b),-k,A);cor=ip(A,Bb);break;
        case 1:apply(x.M,Bb,P);cor=ip(A,P);axpy(cell(dy,x.a),k,P);apply(x.M,A,P);axpy(cell(dy,x.b),-k,P);break;
        case 2:case 3:if(nc){lie(*Tm,Bb,P);cor=ip(A,P);axpy(cell(dy,x.a),k,P);lie(*Tm,A,P);axpy(cell(dy,x.b),k,P);}break;
        case 4:jor(*Tm,Bb,P);cor=ip(A,P);axpy(cell(dy,x.a),k,P);jor(*Tm,A,P);axpy(cell(dy,x.b),-k,P);break;}}
      dy[oK+e]=x.e*(x.k*(1+x.h*std::tanh(2*cor))-y[oK+e]);}
    if((mask&mTRI)&&nc)for(auto&x:T){const H<N>&A=cell(y,x.a),&Bb=cell(y,x.b),&Cc=cell(y,x.c);double m=mscale[2];lie(Bb,Cc,P);axpy(cell(dy,x.a),m*x.k[0],P);lie(Cc,A,P);axpy(cell(dy,x.b),m*x.k[1],P);lie(A,Bb,P);axpy(cell(dy,x.c),m*x.k[2],P);}
  }
  typedef std::mt19937_64 Rng;static void gue(Rng&g,H<N>&X,double s){std::normal_distribution<double>n;for(int i=0;i<N;i++){X.r[i][i]=n(g)*s;X.i[i][i]=0;for(int j=i+1;j<N;j++){double a=n(g)*s*M_SQRT1_2,b=n(g)*s*M_SQRT1_2;X.r[i][j]=X.r[j][i]=a;X.i[i][j]=b;X.i[j][i]=-b;}}} // E|X|^2 = N s^2 -> normalized with s=1/sqrt(N)
  void init(Rng&g,double*y){memset(y,0,dim*sizeof(double));std::uniform_real_distribution<double>u(.2,1.2);for(int a=0;a<K;a++){gue(g,cell(y,a),u(g)/std::sqrt((double)N));if(c[a].mt)for(int j=0;j<JM;j++)*(H<N>*)(y+oM+(a*JM+j)*2*N*N)=cell(y,a);y[oS+a]=.5;}for(int e=0;e<nE;e++)y[oK+e]=E[e].k;}
  vector<double>k1,k2,k3,k4,yt;vector<H<N>>eta1,eta0;
  // substep count from an a-priori rate bound (no clipping of the law): dt_sub * Lambda <= 0.9
  int nsub(const double*y,double h)const{double w[16],m=0;for(int a=0;a<K;a++){w[a]=std::sqrt(ip(cell(y,a),cell(y,a)));m=std::max(m,w[a]);}double L=0;for(int a=0;a<K;a++){const Cell&x=c[a];double r=3*x.ga*std::min(N*w[a]*w[a],2.*N*.5*w[a]*w[a])+x.nu*mscale[4]+4*x.ch*mscale[5]+x.om*mscale[0];if(x.X>=0&&(mask&mTWIST))r+=2*x.tw*mscale[10];if(x.Br>=0&&(mask&mBREATH))r+=x.bh*mscale[11];if(mask&mTRANS)r+=x.ex*mscale[0];L=std::max(L,r);}double q=0;for(auto&t:T)for(double k:t.k)q=std::max(q,std::fabs(k));L+=2*q*mscale[2]*std::sqrt(N*.5)*m;return std::max(1,(int)std::ceil(std::min(h*L/.9,1e8)));}
  // complete rate bound: the planned one plus competition (rho_ab |W_b|^2, normalised) and the pump
  int need(const double*y,double h)const{int n=nsub(y,h);if(!(mask&mCOMP))return n;double n2[16],L=0;for(int a=0;a<K;a++)n2[a]=ip(cell(y,a),cell(y,a));for(int a=0;a<K;a++){double r=0;for(int b=0;b<K;b++)r+=std::fabs(rho[a*K+b])*n2[b];L=std::max(L,r*mscale[9]);}return n+(int)std::min(h*L/.9,1e8);}
  void sub1(double*y,double t,double h,bool st,double f,double w){if(method==1)imid(y,t,h,st,f,w);else if(method==2)split(y,t,h,st,f,w);else rk4(y,t,h,st,f,w);}
  // the rate bound is looked at again after every substep: if the state has grown so much that the planned substep is >1.5x too long, the rest of the step is re-divided
  void step(double*y,double t,double H_,bool st,int*ns=0){int n=ns&&*ns?*ns:nsub(y,H_);{int q=ns&&*ns?0:need(y,H_);if(q>1.5*n+1)n=q;}if(ns)*ns=n;
    for(int j=0;j<n;j++){sub1(y,t+j*H_/n,H_/n,st,double(j)/n,1./n);
      if(!ns&&j+1<n&&need(y,H_)>1.5*n+1){double f=double(j+1)/n;while(f<1-1e-12){int q=need(y,H_);double w=std::min(1./q,1-f);sub1(y,t+f*H_,w*H_,st,f,w);f+=w;}return;}}}
  // implicit midpoint: conserves every quadratic invariant of the energy-neutral part exactly
  void imid(double*y,double t,double h,bool stoch,double f0,double df){int n=dim;k1.resize(n);yt.resize(n);if(stoch)for(int a=0;a<K;a++)lin(eta[a],1-(f0+.5*df),eta0[a],f0+.5*df,eta1[a]);
    rhs(y,t,k1.data());for(int i=0;i<n;i++)yt[i]=y[i]+.5*h*k1[i];for(int it=0;it<60;it++){rhs(yt.data(),t+.5*h,k1.data());double e=0,m=0;for(int i=0;i<n;i++){double z=y[i]+.5*h*k1[i];e=std::max(e,std::fabs(z-yt[i]));m=std::max(m,std::fabs(z));yt[i]=z;}if(e<=1e-14*(1+m))break;}
    for(int i=0;i<n;i++)y[i]=2*yt[i]-y[i];herm(y);}
  // Strang splitting: half step of everything but transport, unitary Cayley transport (isospectral), half step
  void split(double*y,double t,double h,bool stoch,double f0,double df){int m0=mask;mask=m0&~(mTRANS);vector<double>keep(K);for(int a=0;a<K;a++){keep[a]=c[a].ze;c[a].ze=0;}rk4(y,t,.5*h,stoch,f0,.5*df);mask=m0;
    if(stoch)for(int a=0;a<K;a++)lin(eta[a],1-(f0+.5*df),eta0[a],f0+.5*df,eta1[a]);vector<double>y0(y,y+dim),ym(y,y+dim);
    for(int it=0;it<(((m0&mTRANS)&&(m0&mNONC))?4:0);it++){prog(ym.data(),t+.5*h);for(int a=0;a<K;a++){Cell&x=c[a];H<N>P,Z,U,Ud,V;zero(Z);bool any=false;double s=(m0&mSWIT)?ym[oS+a]:.5;if(x.H0>=0){if(x.H1>=0)lin(P,1-s,R[x.H0],s,R[x.H1]);else P=R[x.H0];axpy(Z,mscale[0]*x.om/std::sqrt(1+ip(P,P)),P);any=true;}if((m0&mNOISE)&&keep[a]>0){axpy(Z,mscale[8]*noise*keep[a],eta[a]);any=true;}if(!any)continue;
      double w[N],fr[N],fi[N];eig(Z,w,V);for(int i=0;i<N;i++){double z=.5*h*w[i],q=1+z*z;fr[i]=(1-z*z)/q;fi[i]=2*z/q;}synth(V,fr,fi,U);for(int i=0;i<N;i++)for(int j=0;j<N;j++){Ud.r[i][j]=U.r[j][i];Ud.i[i][j]=-U.i[j][i];}const H<N>&W=cell(y0.data(),a);H<N>A,Bm;mul(U,W,A);mul(A,Ud,Bm);cell(y,a)=Bm;}
      for(int a=0;a<K;a++){H<N>&M=cell(ym.data(),a);lin(M,.5,cell(y0.data(),a),.5,cell(y,a));}}
    mask=m0&~(mTRANS);rk4(y,t+.5*h,.5*h,stoch,f0+.5*df,.5*df);mask=m0;for(int a=0;a<K;a++)c[a].ze=keep[a];}

  void rk4(double*y,double t,double h,bool stoch,double f0,double df){int n=dim;k1.resize(n);k2.resize(n);k3.resize(n);k4.resize(n);yt.resize(n);
    auto setn=[&](double f){if(stoch)for(int a=0;a<K;a++)lin(eta[a],1-(f0+f*df),eta0[a],f0+f*df,eta1[a]);};
    setn(0);rhs(y,t,k1.data());for(int i=0;i<n;i++)yt[i]=y[i]+.5*h*k1[i];setn(.5);rhs(yt.data(),t+.5*h,k2.data());for(int i=0;i<n;i++)yt[i]=y[i]+.5*h*k2[i];rhs(yt.data(),t+.5*h,k3.data());for(int i=0;i<n;i++)yt[i]=y[i]+h*k3[i];setn(1);rhs(yt.data(),t+h,k4.data());
    for(int i=0;i<n;i++)y[i]+=h/6*(k1[i]+2*k2[i]+2*k3[i]+k4[i]);herm(y);}
  // Herm(N) is invariant but transversally unstable in redundant coordinates: rounding must be projected out every step.
  void herm(double*y)const{int nm=K*(1+JM);for(int a=0;a<nm;a++){if(a>=K&&!c[(a-K)/JM].mt)continue;H<N>&X=*(H<N>*)(y+a*2*N*N);for(int i=0;i<N;i++){X.i[i][i]=0;for(int j=i+1;j<N;j++){double r=.5*(X.r[i][j]+X.r[j][i]),m=.5*(X.i[i][j]-X.i[j][i]);X.r[i][j]=X.r[j][i]=r;X.i[i][j]=m;X.i[j][i]=-m;}}}}
  void adv(Rng&g,double h){double a=std::exp(-h/tc),b=std::sqrt(1-a*a);eta0=eta1;for(int k=0;k<K;k++){H<N>X;gue(g,X,1/std::sqrt((double)N));lin(eta1[k],a,eta0[k],b,X);}}
  void obs(const double*y,int a,double*o)const{const H<N>&W=cell(y,a);double nn=std::sqrt((N*N-1)/12.);for(int k=0;k<3;k++){double s=0;for(int i=0;i<N;i++)for(int j=0;j<N;j++)s+=W.r[i][j]*bs.J[k][i][j][0]+W.i[i][j]*bs.J[k][i][j][1];o[k]=s/N/nn;}}
  int sim(double dt,long nst,long ntr,int ev,uint64_t seed,float*out,double*diag,double*yio,int useinit,float*full){Rng g(seed);vector<double>y(dim);if(useinit)memcpy(y.data(),yio,dim*8);else init(g,y.data());bool st=(mask&mNOISE)&&noise>0;eta0.resize(K);eta1.resize(K);for(auto&x:eta1){if(st)gue(g,x,1/std::sqrt((double)N));else zero(x);}
    double mx=0,mE=0;long r=0;vector<double>spec(N,0.);int bad=0;for(long s=0;s<nst+ntr;s++){if(st)adv(g,dt);step(y.data(),s*dt,dt,st);if(s>=ntr&&(s-ntr)%ev==0){double e=0;for(int a=0;a<K;a++){double o[3];obs(y.data(),a,o);for(int k=0;k<3;k++)out[(r*K+a)*3+k]=o[k];e+=ip(cell(y.data(),a),cell(y.data(),a));if(full)for(int i=0;i<2*N*N;i++)full[(r*K+a)*2*N*N+i]=y[a*2*N*N+i];}r++;if(!(e<1e12)){bad=1;break;}mE+=e;mx=std::max(mx,e);}}
    diag[0]=std::sqrt(mx);diag[1]=mE/std::max(1L,r);diag[2]=r;for(int l=0;l<N;l++){double s[N];Mult<N>M;H<N>P;for(int q=0;q<N;q++)s[q]=q==l;bs.make(s,M);double e=0;for(int a=0;a<K;a++){apply(M,cell(y.data(),a),P);e+=ip(P,P);}diag[3+l]=e;}
    memcpy(yio,y.data(),dim*8);return bad;}
  int lyap(double dt,long ntr,long nren,int per,int ne,uint64_t seed,double*le,double*ser){Rng g(seed);vector<double>y(dim);init(g,y.data());mask&=~mNOISE;for(long s=0;s<ntr;s++)step(y.data(),s*dt,dt,false);vector<vector<double>>q(ne,vector<double>(dim));std::normal_distribution<double>n;
    for(auto&v:q){memset(v.data(),0,dim*8);for(int a=0;a<K;a++){gue(g,cell(v.data(),a),1.);if(c[a].mt)for(int j=0;j<JM;j++)gue(g,*(H<N>*)(v.data()+oM+(a*JM+j)*2*N*N),1.);if(c[a].S>=0)v[oS+a]=n(g);}for(int e=0;e<nE;e++)v[oK+e]=n(g);}
    const double d=1e-6;vector<double>sum(ne,0.),z(dim),p(dim);auto gs=[&](bool acc,long k){for(int i=0;i<ne;i++){for(int rep=0;rep<2;rep++)for(int j=0;j<i;j++){double s=0;for(int m=0;m<dim;m++)s+=q[i][m]*q[j][m];for(int m=0;m<dim;m++)q[i][m]-=s*q[j][m];}double s=0;for(double v:q[i])s+=v*v;s=std::sqrt(s);if(!(s>0)||!std::isfinite(s))return 1;for(double&v:q[i])v/=s;if(acc){sum[i]+=std::log(s);if(ser&&i<3)ser[k*3+i]=std::log(s)/(per*dt);}}return 0;};if(gs(false,0))return 1;
    double t=ntr*dt;for(long k=0;k<nren;k++){vector<double>y0=y;vector<int>ns(per,0);for(int s=0;s<per;s++)step(y.data(),t+s*dt,dt,false,&ns[s]);for(int i=0;i<ne;i++){for(int m=0;m<dim;m++)p[m]=y0[m]+d*q[i][m];for(int s=0;s<per;s++)step(p.data(),t+s*dt,dt,false,&ns[s]);for(int m=0;m<dim;m++)q[i][m]=(p[m]-y[m])/d;}t+=per*dt;if(gs(true,k))return 1;}
    for(int i=0;i<ne;i++)le[i]=sum[i]/(nren*per*dt);return 0;}
};
template<class F> static int disp(int N,F f){switch(N){case 2:return f((Sys<2>*)0);case 3:return f((Sys<3>*)0);case 4:return f((Sys<4>*)0);case 5:return f((Sys<5>*)0);case 6:return f((Sys<6>*)0);case 7:return f((Sys<7>*)0);case 8:return f((Sys<8>*)0);}return -9;}
extern "C"{
int g_dim(const int*g,const double*p){return disp(g[0],[&](auto*q){std::decay_t<decltype(*q)>S;S.load(g,p);return S.dim;});}
int g_sim(const int*g,const double*p,int mask,double noise,const double*ms,double dt,long nst,long ntr,int ev,uint64_t seed,float*out,double*diag,double*yio,int ui,float*full){return disp(g[0],[&](auto*q){std::decay_t<decltype(*q)>S;S.load(g,p);S.mask=mask;S.noise=noise;if(ms)memcpy(S.mscale,ms,12*8);S.method=ui>>4;ui&=15;return S.sim(dt,nst,ntr,ev,seed,out,diag,yio,ui,full);});}
int g_rhs(const int*g,const double*p,int mask,double noise,const double*ms,const double*y,const double*eta,double t,double*dy){return disp(g[0],[&](auto*q){std::decay_t<decltype(*q)>S;S.load(g,p);S.mask=mask;S.noise=noise;if(ms)memcpy(S.mscale,ms,12*8);if(eta)memcpy((void*)S.eta.data(),eta,S.K*sizeof(S.eta[0]));S.rhs(y,t,dy);return 0;});}
int g_lyap(const int*g,const double*p,int mask,const double*ms,double dt,long ntr,long nren,int per,int ne,uint64_t seed,double*le,double*ser){return disp(g[0],[&](auto*q){std::decay_t<decltype(*q)>S;S.load(g,p);S.mask=mask;if(ms)memcpy(S.mscale,ms,12*8);return S.lyap(dt,ntr,nren,per,ne,seed,le,ser);});}
int g_eig(int N,const double*A,double*w,double*V){return disp(N,[&](auto*q){typedef std::decay_t<decltype(*q)>T;typename std::remove_reference<decltype(((T*)0)->R[0])>::type a,v;memcpy(&a,A,sizeof a);eig(a,w,v);memcpy(V,&v,sizeof v);return 0;});}
int g_basis(int N,double*J,double*spec){return disp(N,[&](auto*q){typedef std::decay_t<decltype(*q)>T;T S;memcpy(J,S.bs.J,sizeof S.bs.J);int k=0;for(int m=0;m<N;m++)for(int a=0;a<N-m;a++)spec[k++]=S.bs.L[m][a];return 0;});}
double g_fspec(int f,double x,double m){return fspec(f,x,m);}
}
