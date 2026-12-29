import numpy as np,time
from genome import *
from multiprocessing import Pool
def f(s):
    g=new_genome(s);t=time.time();r=simulate(g,T=400);X=r['X'].reshape(len(r['X']),-1);h=len(X)//2
    sp=np.sqrt(X.var(0).sum());late=np.sqrt(X[-h//2:].var(0).sum());return s,g['N'],g['K'],r['bad'],r['rmax'],rho_bound(g),sp,late,time.time()-t
if __name__=='__main__':
    with Pool(2) as p: R=np.array(p.map(f,range(400)))
    print('bad',R[:,3].sum(),'viol',(R[:,4]>R[:,5]).sum(),'max ratio',np.max(R[:,4]/R[:,5]),'collapsed(late std<1e-3)',np.mean(R[:,7]<1e-3),'s/genome',R[:,8].mean(),'by N',[round(R[R[:,1]==n,8].mean(),2) for n in(2,3,4,5)])
    print('late std pct',np.percentile(R[:,7],[5,25,50,75,95]))
