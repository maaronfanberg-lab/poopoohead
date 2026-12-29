"""independent checks of the Volume II proofs (no engine code): completeness for N=2..6, lock descent and absence of false minima"""
import numpy as np
from itertools import combinations
def spin(N): 
    j=(N-1)/2; m=j-np.arange(N); Jz=np.diag(m).astype(complex); c=np.sqrt(j*(j+1)-m[1:]*(m[1:]+1)); Jp=np.diag(c,1).astype(complex); return (Jp+Jp.conj().T)/2,(Jp-Jp.conj().T)/2j,Jz
def basis(N):
    B=[np.eye(N,dtype=complex)]
    for i,j in combinations(range(N),2): e=np.zeros((N,N),complex); e[i,j]=e[j,i]=np.sqrt(N/2); B.append(e); e=np.zeros((N,N),complex); e[i,j]=-1j*np.sqrt(N/2); e[j,i]=1j*np.sqrt(N/2); B.append(e)
    for k in range(1,N): d=np.zeros(N); d[:k]=1; d[k]=-k; B.append(np.diag(d*np.sqrt(N/(k*(k+1)))).astype(complex))
    return np.array(B)
r=np.random.default_rng(0); herm=lambda N:(lambda A:(A+A.conj().T)/2)(r.normal(size=(N,N))+1j*r.normal(size=(N,N)))
def mat(f,B): N=B.shape[1]; Y=np.array([f(b) for b in B]); return np.einsum('aij,bji->ab',B,Y).real/N
for N in range(2,7):
    B=basis(N); J=spin(N); cas=lambda X:sum(p@(p@X-X@p)-(p@X-X@p)@p for p in J)/(N*(N-1)); Cm=mat(cas,B); w,V=np.linalg.eigh(Cm); S=(V*np.exp(-3*np.maximum(w,0)))@V.T; X=herm(N); X-=np.trace(X)/N*np.eye(N); Lx=mat(lambda W:(X@W+W@X)/2,B); T=S@Lx-Lx@S; ads=[mat(lambda W,H=H:1j*(H@W-W@H),B) for H in B[1:]]
    n=N*N; iu=np.triu_indices(n,1); m1=np.abs(T[1:,0]-((S-S[0,0]*np.eye(n))@Lx[:,0])[1:]).max()
    # Lie algebra generated: grow by random brackets, track rank
    G=[a for a in ads]+[T]; span=np.array([g[iu]/np.linalg.norm(g) for g in G]); R=np.linalg.matrix_rank(span,1e-8)
    while True:
        new=[]
        for _ in range(min(400,2*n*(n-1)//2)): a=sum(r.normal()*g for g in G); b=ads[r.integers(len(ads))] if r.random()<.5 else sum(r.normal()*g for g in G); c=a@b-b@a; new.append(c/np.linalg.norm(c))
        Q=np.vstack([span,[c[iu] for c in new]]); u,s,vt=np.linalg.svd(Q,full_matrices=False); k=(s>1e-8*s[0]).sum(); span=vt[:k]; G=[]
        for v in vt[:k]: M=np.zeros((n,n)); M[iu]=v; G.append(M-M.T)
        if k==R: break
        R=k
    print('N=%d  twist skew error %.0e  column on the unit matrix = (sigma-sigma_0)X: %.0e  generated dimension %d of %d'%(N,np.abs(T+T.T).max(),m1,R,n*(n-1)//2),flush=True)
# lock: descent identity and no false minima: many starts on one random orbit, all reach the same value of Phi
for N in(2,3,4):
    bad=0;sp=[]; mono=0; lv=[]
    for t in range(12):
        e=np.sort(r.normal(size=N)); b=r.normal(size=N); b-=b.mean(); Bm=np.diag(b/np.sqrt((b**2).mean())); C=[Bm,Bm@Bm,np.diag(np.sin(1.3*np.diag(Bm)))][:N-1]; q=r.uniform(-.45,.45,N-1)*.8; p=np.exp(r.uniform(np.log(4),np.log(12),N-1)); val=[];D=[]
        for s in range(10):
            U=np.linalg.qr(r.normal(size=(N,N))+1j*r.normal(size=(N,N)))[0]; W=(U*e)@U.conj().T; ph=lambda W:sum(2/pp*np.log(np.cosh(pp*(np.trace(c@W).real/N-qq)/2)) for c,qq,pp in zip(C,q,p)); last=ph(W); h=.02
            for it in range(60000):
                G=sum(np.tanh(pp*(np.trace(c@W).real/N-qq)/2)*c for c,qq,pp in zip(C,q,p)); A=1j*(G@W-W@G); g=np.sqrt(np.trace(A@A).real/N)
                if g<1e-7: break
                w_,v_=np.linalg.eigh(A); Z=(v_*np.exp(1j*h/max(1,g)*w_))@v_.conj().T; W=Z@W@Z.conj().T; x=ph(W); mono+=x>last+1e-9; last=x
            val.append(ph(W)); D.append([np.trace(c@W).real/N for c in C])
        sp.append(np.ptp(val)); lv.append(np.ptp(np.array(D),0).max())
    print('lock N=%d: 12 orbits x 10 starts, spread of final Phi: max %.1e; spread of final latitudes: median %.1e max %.1e; upward steps %d'%(N,max(sp),np.median(lv),max(lv),mono),flush=True)
