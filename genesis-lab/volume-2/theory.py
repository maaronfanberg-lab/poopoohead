"""Scale twist T_X W = sigma(C)(X o W) - X o (sigma(C) W): checks before any engine work."""
import numpy as np, sys
sys.path.insert(0,'/home/claude/genesis')
from proj import Jm
r=np.random.default_rng(0)
def basis(N):
    B=[]
    for i in range(N):
        E=np.zeros((N,N),complex);E[i,i]=1;B.append(E)
        for j in range(i+1,N):
            E=np.zeros((N,N),complex);E[i,j]=E[j,i]=2**-.5;B.append(E);E=np.zeros((N,N),complex);E[i,j]=1j*2**-.5;E[j,i]=-1j*2**-.5;B.append(E)
    return np.array(B)
def mats(N):
    B=basis(N);J=Jm(N);cm=lambda a,b:a@b-b@a; mat=lambda f:np.array([[np.trace(b@f(a)).real for a in B] for b in B]); C=mat(lambda X:sum(cm(j,cm(j,X)) for j in J)); w,V=np.linalg.eigh(C); l=np.round((np.sqrt(1+4*np.abs(w))-1)/2).astype(int); return B,C,V,l,mat
def closure(G,tol=1e-8):
    d=G[0].shape[0]; Q=np.zeros((0,d*d)); new=list(G); basis_=[]
    def add(M):
        nonlocal Q
        v=M.ravel().copy()
        for _ in range(2): v-=Q.T@(Q@v)
        n=np.linalg.norm(v)
        if n>tol*max(1,np.linalg.norm(M)): Q=np.vstack([Q,v/n]); basis_.append((v/n).reshape(d,d)); return True
        return False
    for M in new: add(M)
    i=0
    while i<len(basis_):
        for j in range(i+1): 
            A,B=basis_[i],basis_[j]; add(A@B-B@A)
            if len(basis_)==d*(d-1)//2: return len(basis_)
        i+=1
    return len(basis_)
for N in(2,3,4):
    B,C,V,l,mat=mats(N); d=N*N; c=l*(l+1)/(N*(N-1)); S=V@np.diag(c**.7)@V.T
    jor=lambda X:mat(lambda W:(X@W+W@X)/2); lie=lambda X:mat(lambda W:1j*(X@W-W@X))
    X=np.einsum('i,ijk',r.normal(size=d),B); T=S@jor(X)-jor(X)@S; Tv=V.T@T@V; same=max(abs(Tv[i,j]) for i in range(d) for j in range(d) if l[i]==l[j]); L=V.T@lie(X)@V; cross=max(abs(L[i,j]) for i in range(d) for j in range(d) if (l[i]==1)!=(l[j]==1) and l[i]==1) if N>2 else 0
    ad=[lie(b) for b in B]; tw=[S@jor(b)-jor(b)@S for b in B]
    print('N',N,'skew error %.1e'%np.abs(T+T.T).max(),'trace %.1e'%abs(np.trace(T)),'same-scale block %.1e'%same,'| transport into l=1 from other scales, single X (nonzero possible via X of other l) %.2f'%cross)
    print('   Lie algebra generated: transport',closure(ad),' twist',closure(tw),' both',closure(ad+tw),' so(N^2) =',d*(d-1)//2,flush=True)
