"""Second derivation of every exact identity: the theorem on one side, the running engine on the other."""
import numpy as np, json
from genome import *; from proj import Jm,moment
r=np.random.default_rng(3); out={}
def herm(N,s=1.): X=r.normal(size=(N,N))+1j*r.normal(size=(N,N)); return s*(X+X.conj().T)/2
def pack(Ws): return np.concatenate([np.concatenate([w.real.ravel(),w.imag.ravel()]) for w in Ws])
def full(Ws,K):
    """cells + memory chains at their resting value + switches"""
    return np.concatenate([pack(Ws)]+[pack([w]*4) for w in Ws]+[np.full(K,.5)])
def unpack(y,K,N): return np.array([y[2*N*N*a:2*N*N*a+N*N].reshape(N,N)+1j*y[2*N*N*a+N*N:2*N*N*(a+1)].reshape(N,N) for a in range(K)])
def basis(N):
    B=[]
    for i in range(N):
        E=np.zeros((N,N),complex);E[i,i]=1;B.append(E)
        for j in range(i+1,N):
            E=np.zeros((N,N),complex);E[i,j]=E[j,i]=2**-.5;B.append(E);E=np.zeros((N,N),complex);E[i,j]=1j*2**-.5;E[j,i]=-1j*2**-.5;B.append(E)
    return B
# 1 su(2) algebra, Casimir spectrum and multiplicity
m=0
for N in(2,3,4,5,6):
    J=Jm(N); m=max(m,np.abs(J[0]@J[1]-J[1]@J[0]-1j*J[2]).max()); C=lambda X:sum(j@(j@X-X@j)-(j@X-X@j)@j for j in J); B=basis(N); M=np.array([[np.trace(b@C(a)).real for a in B] for b in B]); w=np.sort(np.linalg.eigvalsh(M)); e=np.sort(np.concatenate([[l*(l+1)]*(2*l+1) for l in range(N)])); m=max(m,np.abs(w-e).max())
out['Casimir spectrum l(l+1), mult 2l+1: max error']=m
def spec(**k):
    g=new_genome(0,SpecH); g.update(N=k['N'],K=k['K'],nB=0,edges=[],tri=k.get('tri',[]),rho=[[0.]*k['K'] for _ in range(k['K'])])
    g['cells']=[dict(H0=None,H1=None,S=None,Y=None,F=None,mt=0,om=1.,mu=0.,nu=0.,s=1.,ga=0.,ch=0.,be=0.,tau=1.,al=.5,ze=0.,es=1.,**{}) for _ in range(k['K'])]
    return g
# 2 trace of the Jacobian: cubic and Casimir terms, and the zero divergence of the commutator with a linear self-adjoint stream function
N=4; g=spec(N=N,K=1); g['cells'][0].update(ga=.7,nu=.9,s=.8,mu=.3,H0=('MULT',(0,1,3.,0.),(('W',(0,0,0.,0.),()),)),om=2.); W=herm(N,.6); B=basis(N); h=1e-5
def div(mask): 
    s=0
    for b in B: s+=np.trace(b@(unpack(rhs(g,full([W+h*b],1),mask=mask)[:2*N*N],1,N)[0]-unpack(rhs(g,full([W-h*b],1),mask=mask)[:2*N*N],1,N)[0])).real/(2*h)
    return s
pred=-.7*(2*N*np.trace(W@W).real+np.trace(W).real**2)+.3*N*N-.9*sum((2*l+1)*(l*(l+1)/(N*(N-1)))**.8 for l in range(1,N))
out['divergence formula (cubic+Casimir+pump) rel. error']=abs(div(ALL&~1)-pred)/abs(pred)
# transport with uncapped linear stream function is divergence free; with the cap the correction is explicit
def cm(a,b): return a@b-b@a
f=lambda W:1j*cm(sum(((1/(1+3*(l*(l+1)/(N*(N-1)))))*P[l](W)) for l in range(N)),W)
def projl(N):
    J=Jm(N);B=basis(N);C=lambda X:sum(cm(j,cm(j,X)) for j in J);M=np.array([[np.trace(b@C(a)).real for a in B] for b in B]);w,V=np.linalg.eigh(M);P=[]
    for l in range(N): S=V[:,np.abs(w-l*(l+1))<.5];Q=S@S.T;P.append(lambda X,Q=Q:sum(c*b for c,b in zip(Q@np.array([np.trace(b@X).real for b in B]),B)))
    return P
P=projl(N); out['div of i[LW,W], L self-adjoint (should vanish)']=abs(sum(np.trace(b@(f(W+h*b)-f(W-h*b))).real/(2*h) for b in B))
# 3 isospectrality: pure transport conserves every eigenvalue
g['cells'][0].update(ga=0.,nu=0.,mu=0.); y0=full([W],1); 
for dt in(.02,.01): 
    y=simulate(g,T=50,Ttr=0,dt=dt,y0=y0,mask=1|16384)['y']; assert np.abs(y[:32]-y0[:32]).max()>.05; out[f'isospectral drift over t=50, dt={dt}']=np.abs(np.linalg.eigvalsh(unpack(y,1,N)[0])-np.linalg.eigvalsh(W)).max()
# 4 neutral triads = Euler top for N=2 : conserve energy; 
g=spec(N=2,K=3,tri=[dict(v=[0,1,2],k=[1.,.5,-1.5],my=0)]); Ws=[herm(2,.7) for _ in range(3)]; y0=full(Ws,3); y=simulate(g,T=50,Ttr=0,dt=.01,y0=y0,mask=4|16384)['y']; assert np.abs(y[:24]-y0[:24]).max()>.05; out['neutral triad energy drift t=50']=abs((y[:24]**2).sum()/(y0[:24]**2).sum()-1)
# 5 chiral triad: fuzzy-sphere fixed point W_a = r J_a. r from mu r - k r^2 c - ga r^3 J^2 ; for N=2, J^2=1/4 exact
mu,ga,k=.4,.8,-1.1; g=spec(N=2,K=3,tri=[dict(v=[0,1,2],k=[k]*3,my=1)]); [c.update(mu=mu,ga=ga) for c in g['cells']]
J=Jm(2); y0=full([.3*J[i] for i in range(3)],3); y=simulate(g,T=80,Ttr=0,y0=y0)['y']; rr=np.sqrt((y[:24]**2).sum()/sum((np.abs(j)**2).sum() for j in J)); ex=max(np.roots([-ga/4,-k,mu]).real); out['fuzzy-sphere radius: engine vs root of mu - k r - ga r^2/4']=[float(rr),float(ex)]
# 6 SU(2) covariance: law without lab tensors commutes with rotations
from scipy.linalg import expm
worst=0
for s in range(400):
    g=new_genome(s,SpecH)
    if symmetry(g)[0]<2: continue
    N,K=g['N'],g['K']; c=compile_g(g); d=L.g_dim(*c); U=expm(1j*sum(a*j for a,j in zip(r.normal(size=3),Jm(N)))); Ws=[herm(N) for _ in range(5*K)]; e=[herm(N) for _ in range(K)]; R=lambda X:U@X@U.conj().T
    y=np.concatenate([pack(Ws),np.full(d-10*K*N*N,.4)]); y2=np.concatenate([pack([R(w) for w in Ws]),np.full(d-10*K*N*N,.4)]); a=unpack(rhs(g,y,eta=pack(e),comp=c)[:2*K*N*N],K,N); b=unpack(rhs(g,y2,eta=pack([R(x) for x in e]),comp=c)[:2*K*N*N],K,N); worst=max(worst,max(np.abs(R(x)-z).max() for x,z in zip(a,b))/np.abs(a).max())
out['SU(2) covariance of typed-symmetric laws: worst rel. error']=worst
# parity typing
w1=0;n1=0;bad=0
for s in range(1500):
    g=new_genome(s,SpecH); z=symmetry(g)[1]; N,K=g['N'],g['K']; c=compile_g(g); d=L.g_dim(*c); y=r.normal(size=d)*0; Ws=[herm(N) for _ in range(5*K)]; y[:10*K*N*N]=pack(Ws); y[10*K*N*N:]=.4; e=pack([herm(N) for _ in range(K)]); y2=y.copy(); y2[:10*K*N*N]*=-1; a=rhs(g,y,eta=e,comp=c)[:2*K*N*N]; b=rhs(g,y2,eta=e,comp=c)[:2*K*N*N]; q=np.abs(a+b).max()/np.abs(a).max()
    if z: w1=max(w1,q); n1+=1
    else: bad+=q<1e-12
out['parity typing: laws typed symmetric / worst violation / symmetric but untyped']=[n1,w1,int(bad)]
# 7 Lyapunov routine: exponents vs the exact mean divergence for a law whose full spectrum is computed
best=None
for q in range(60):
    rr=np.random.default_rng(q); u=rr.normal(size=2)*2; g_=spec(N=3,K=3,tri=[dict(v=[0,1,2],k=[float(u[0]),float(u[1]),float(-u.sum())],my=0)])
    for c in g_['cells']: c.update(mu=float(rr.uniform(-.8,1.2)),ga=.4,nu=float(rr.uniform(0,1.5)),s=1.)
    e=lyap(g_,ne=1,Ttr=100,T=200,seed=2)[0][0]
    if best is None or e>best[0]: best=(e,g_)
g=best[1]; le,b=lyap(g,ne=27+0,Ttr=100,T=1500,seed=2,mask=ALL&~2048); out['test law: largest exponent, number positive']=[float(le[0]),int((le>.005).sum())]
tr=simulate(g,T=1500,Ttr=100,seed=2,full=True,ev=4)['W']; t2=np.einsum('taij,taji->ta',tr,tr).real; t1=np.einsum('taii->ta',tr).real; dv=np.mean([sum(9*c['mu']-c['ga']*(6*t2[t,a]+t1[t,a]**2)-c['nu']*(3*2/6+5*6/6) for a,c in enumerate(g['cells'])) for t in range(0,len(tr),5)])
out['sum of all 27 Lyapunov exponents vs exact mean divergence']=[float(le.sum()),float(dv)]
# 8 memory kernel: fractional chain vs t^(alpha-1)
for al in(.2,.5,.8):
    lam=4*4.**-np.arange(4); cw=lam**-al; cw/=cw.sum(); t=np.logspace(np.log10(.3),np.log10(8),200); k=(cw*lam*np.exp(-np.outer(t,lam))).sum(1); lk=np.log(k); A=np.stack([np.log(t),np.ones(200)],1); co=np.linalg.lstsq(A,lk,rcond=None)[0]; out[f'fractional kernel alpha={al}: fitted exponent (target {al-1:.1f}), max log error']=[float(co[0]),float(np.abs(lk-A@co).max())]
json.dump(out,open('results/verify.json','w'),indent=1,default=float)
for k,v in out.items(): print(k,':',v)
