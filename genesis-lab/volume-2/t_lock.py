"""Latitude lock alone: do different initial states of one law converge to one orbit?"""
from genome import *; from proj import moment,Jm
def iso(N,lock,seed):
    g=new_genome(0,SpecH); g.update(N=N,K=1,nB=1,labseed=seed,edges=[],tri=[],rho=[[0.]]); r=np.random.default_rng(seed); n=min(N-1,3); B=('LAB',(0,0,0.,0.),()); e=lock_expr(0,0,[r.uniform(-.3,.3) for _ in range(n)],[12.]*n); H=('LINC',(0,0,1.,2.),(B,e)) if lock else B
    g['cells']=[dict(H0=H,H1=None,S=None,Y=None,F=None,X=None,mt=0,om=1.5,mu=1.,nu=0.,s=1.,ga=1.,ch=0.,be=0.,tau=1.,al=.5,ze=0.,es=1.)]; return g
for N in(2,3,4):
    for lock in(0,1):
        v=[]
        for sd in range(6):
            g=iso(N,lock,sd); g['sig']=[1]; c=compile_g(g); B=lab(np.random.default_rng(sd),N); w,U=np.linalg.eigh(B); d=[]
            for j in range(8):
                y=start(g,100+j,c); r=simulate(g,T=300,Ttr=200,comp=c,y0=y,full=True,noise=0.); W=r['W'][:,0]; d.append(np.einsum('ia,tij,ja->ta',U.conj(),W,U).real.mean(0))
            d=np.array(d); v.append(d.std(0).max())
        print('N',N,'lock' if lock else 'free','spread of the conserved diagonal over 8 starts, 6 laws:',np.round(v,4))
