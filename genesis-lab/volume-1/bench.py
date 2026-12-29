import numpy as np,time,sys
from genome import *
from descr import *
from multiprocessing import Pool
T0,TR=240,80
def meta(X):
    n=len(X); Y=X.reshape(n,-1); h=n//2; a=np.sqrt(Y[:h].var(0).sum()); b=np.sqrt(Y[h:].var(0).sum()); return a,b
def run(g,seed=1,**k):
    k.setdefault('T',T0); k.setdefault('Ttr',TR); t=time.time(); r=simulate(g,seed=seed,**k); a,b=meta(r['X']); live=(not r['bad']) and b>.01
    f=features(r['X']) if live else np.full(46,np.nan)
    return np.concatenate([f,[r['bad'],r['rmax'],a,b,live,r['E'],time.time()-t,r['dim']]])
def job(a):
    s,sp=a; g=new_genome(s,sp); return np.concatenate([run(g),[rho_bound(g),g['N'],g['K'],g['nB']]])
def scaler(Fs):
    F=np.concatenate(Fs); m=np.nanmedian(F,0); q=np.nanpercentile(F,[25,75],0); s=(q[1]-q[0])/1.349; s[s<1e-6]=1; return m,s
def zs(F,m,s): return np.clip((F-m)/s,-4,4)
def pdist2(A,B=None):
    B=A if B is None else B; return np.maximum((A*A).sum(1)[:,None]+(B*B).sum(1)[None]-2*A@B.T,0)
def vendi(Z,h):
    w=np.linalg.eigvalsh(np.exp(-pdist2(Z)/(2*h*h))/len(Z)); w=w[w>1e-12]; return float(np.exp(-(w*np.log(w)).sum()))
def vn(Z,h):
    w=np.linalg.eigvalsh(np.exp(-pdist2(Z)/(2*h*h))/len(Z)); w=w[w>1e-12]; return float(-(w*np.log(w)).sum())
def holevo(Z,h):
    """Z:[G,m,D]. chi = S(mean rho)-mean S(rho_g); beta=e^chi = effective number of laws distinguishable through geometry"""
    G,m,D=Z.shape; ga=vn(Z.reshape(G*m,D),h); al=np.mean([vn(z,h) for z in Z]); return np.exp(ga),np.exp(al),np.exp(ga-al)
def reid(Z):
    G,m,D=Z.shape; X=Z.reshape(G*m,D); d=pdist2(X); np.fill_diagonal(d,np.inf); l=np.repeat(np.arange(G),m); return np.mean(l[d.argmin(1)]==l)
def jobr(a):
    s,sp,m=a; g=new_genome(s,sp); c=compile_g(g); return np.stack([run(g,seed=1000*s+j,comp=c) for j in range(m)])
