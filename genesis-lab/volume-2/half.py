"""half-step comparison with sample times aligned (the task 'int' sampled the half-step run dt/2 earlier)"""
import numpy as np; from lab import *
C=dict(quiet=True,sig=True,lock=1.,mod=.8,breath=1.,twist=.35,modmax=2.)
def w(s):
    g=genome2(s,prior(C)); c=compile_g(g); y=start(g,s,c); k=dict(comp=c,y0=y,noise=0.,mask=NOM); a=simulate(g,T=240,Ttr=80,**k)['X']; b=simulate(g,T=240,Ttr=80.0125,dt=.0125,ev=4,**k)['X']; b0=simulate(g,T=240,Ttr=80,dt=.0125,ev=4,**k)['X']; n=min(len(a),len(b)); return np.concatenate([views(a)[0],views(b)[0],views(b0)[0],[np.abs(a[:40]-b[:40]).max(),np.abs(a[:40]-b0[:40]).max()]])
if __name__=='__main__':
    with Pool(2) as p: Y=np.array(p.map(w,range(24_000_000,24_000_400),chunksize=4))
    np.savez_compressed('data/half.npz',Y=Y); print(len(Y),'median state difference, aligned / shifted',np.nanmedian(Y[:,-2]),np.nanmedian(Y[:,-1]))
