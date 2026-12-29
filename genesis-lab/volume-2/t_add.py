"""Additivity gate: Volume II with new features off must equal Volume I bit for bit."""
import sys,ctypes,numpy as np,importlib.util
from genome import *; import genome as g2
spec=importlib.util.spec_from_file_location('genome1','/home/claude/genesis/genome.py'); g1=importlib.util.module_from_spec(spec)
src=open('/home/claude/genesis/genome.py').read().replace("ctypes.CDLL(HERE+'/engine.so')","ctypes.CDLL('/tmp/engine1.so')"); exec(compile(src,'/home/claude/genesis/genome.py','exec'),g1.__dict__)
same=st=ms_=0; n=120
for s in range(n):
    a=g1.new_genome(s,g1.SpecH); b=genome2(s); r1=g1.simulate(a,T=60,Ttr=20,seed=3); r2=simulate(b,T=60,Ttr=20,seed=3); same+=np.array_equal(r1['X'],r2['X']); st+=np.array_equal(r1['y'],r2['y'])
    class T(V2): twist=.7
    t=genome2(s,T); r3=simulate(t,T=60,Ttr=20,seed=3,mask=ALL&~MASKS['TWIST']); r4=simulate(t,T=60,Ttr=20,seed=3,ms=[1]*10+[0]); ms_+=np.array_equal(r1['X'],r3['X']) and np.allclose(r1['X'],r4['X'],atol=1e-3) if not any(True for _ in ()) else 0
print('identical trajectories',same,'/',n,' identical final states',st,'/',n,' twist present but masked = Volume I',ms_,'/',n)
# energy neutrality, trace and hermiticity of the twist inside the engine
r=np.random.default_rng(0); w=[0,0]
class T(V2): twist=1.
def herm(N): X=r.normal(size=(N,N))+1j*r.normal(size=(N,N)); return (X+X.conj().T)/2
for s in range(300):
    g=genome2(s,T); c=compile_g(g); N,K=g['N'],g['K']; d=L.g_dim(*c); y=np.zeros(d); m=2*N*N
    for q in range(5*K): X=herm(N); y[q*m:(q+1)*m]=np.concatenate([X.real.ravel(),X.imag.ravel()])
    y[5*K*m:]=.4; dy=rhs(g,y,mask=MASKS['TWIST']|MASKS['NONC']|MASKS['LAB']|MASKS['MEM'],comp=c)[:K*m]; w[0]=max(w[0],abs(dy@y[:K*m])/(np.abs(dy).sum()+1e-300)); D=dy.reshape(K,2,N,N); w[1]=max(w[1],np.abs(D[:,0]-D[:,0].transpose(0,2,1)).max())
print('twist energy leak %.1e, hermiticity %.1e'%tuple(w))
# engine twist against an independent matrix formula
from proj import Jm
e=0
for s in range(60):
    g=genome2(s,T); 
    for c in g['cells']: c['X']=('LAB',(0,0,0.,0.),()) if g['nB'] else None
    if not g['nB']: continue
    N,K=g['N'],g['K']; c=compile_g(g); d=L.g_dim(*c); y=np.zeros(d); m=2*N*N; W=herm(N); y[:m]=np.concatenate([W.real.ravel(),W.imag.ravel()]); dy=rhs(g,y,mask=MASKS['TWIST']|MASKS['LAB'],comp=c)[:m]; A=dy[:N*N].reshape(N,N)+1j*dy[N*N:].reshape(N,N)
    B=lab(np.random.default_rng(g['labseed']),N); J=Jm(N); cas=lambda X:sum(j@(j@X-X@j)-(j@X-X@j)@j for j in J); I=np.eye(N*N).reshape(N*N,N,N); M=np.array([cas(x.astype(complex)).ravel() for x in I]).T; ev,V=np.linalg.eigh(M.real if np.abs(M.imag).max()<1e-9 else M); q=g['cells'][0]; ff=np.maximum(ev,0)/(N*(N-1)); f={0:lambda c:np.exp(-q['tp']*c),2:lambda c:c/q['tp']*np.exp(1-c/q['tp']),3:lambda c:np.where(c>1e-9,np.maximum(c,1e-12)**q['tp'],0)}[q['tf']](ff); S=lambda X:(V*f@(V.conj().T@X.ravel())).reshape(N,N); jo=lambda a,b:(a@b+b@a)/2; T_=q['tw']/np.sqrt(1+np.trace(B@B).real/N)*(S(jo(B,W))-jo(B,S(W))); e=max(e,np.abs(A-T_).max())
print('twist vs independent formula %.1e'%e)
