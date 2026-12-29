import numpy as np
from genome import *
# energy balance per term at random states: <y, dy> for each mechanism alone
r=np.random.default_rng(0); worst={}
def herm(N):
    X=r.normal(size=(N,N))+1j*r.normal(size=(N,N)); return (X+X.conj().T)/2
for s in range(400):
    g=new_genome(s); c=compile_g(g); N,K=g['N'],g['K']; d=L.g_dim(*c); y=np.zeros(d); n=2*N*N
    for a in range(K):
        for j in range(5):
            X=herm(N); o=(a*n if j==0 else K*n+(a*4+j-1)*n); y[o:o+n]=np.concatenate([X.real.ravel(),X.imag.ravel()])
    y[K*n*5:]=.4
    eta=np.concatenate([np.concatenate([X.real.ravel(),X.imag.ravel()]) for X in (herm(N) for _ in range(K))])
    base=512|1024|2048|8192|16384
    for nm in('TRANS','EXCH','TRI','NOISE','CAS','DEPH','DIFF','CUB'):
        dy=rhs(g,y,mask=base|MASKS[nm],eta=eta,comp=c); e=float(y[:K*n]@dy[:K*n]); z=np.abs(dy[:K*n]).sum()+1e-300
        D=dy[:K*n].reshape(K,2,N,N); herr=np.abs(D[:,0]-D[:,0].transpose(0,2,1)).max()+np.abs(D[:,1]+D[:,1].transpose(0,2,1)).max()
        w=worst.setdefault(nm,[0,0,0,None]); 
        if nm in('TRANS','EXCH','TRI','NOISE') and abs(e)/z>w[0]: w[0]=abs(e)/z; w[3]=s
        if nm in('CAS','DEPH','DIFF','CUB'): w[1]=max(w[1],e/z)
        w[2]=max(w[2],herr)
for k,v in worst.items(): print(k,'rel energy leak %.2e  max(dissipative sign) %.2e  hermiticity %.1e'%tuple(v[:3]),v[3])
