# reference numbers from the native engine of the paper
import sys,json; sys.path.insert(0,'/home/claude/g2'); import numpy as np
from lab import *; from descr import features
C=dict(quiet=True,sig=True,lock=1.,mod=.8,breath=1.,twist=.35,modmax=2.); P=prior(C); out=[]
for s in range(21000000,21000200):
    g=genome2(s,P); G,D=compile_g(g); y=start(g,1000*s,(G,D)); r=simulate(g,T=5,Ttr=0,seed=1000*s,comp=(G,D),y0=y); f=None
    if s%10==0: q=simulate(g,T=240,Ttr=80,seed=1000*s,comp=(G,D),y0=y); f=features(q['X']); f=None if not np.isfinite(f).all() else f.tolist()
    out.append(dict(seed=s,G=G.tolist(),D=D.tolist(),sig=g.get('sig'),y0=y.tolist(),X=r['X'].ravel().tolist(),y=r['y'].tolist(),K=g['K'],N=g['N'],f=f,rhs=rhs(g,r['y'],comp=(G,D)).tolist(),nE=len(g['edges']),nT=len(g['tri'])))
json.dump(out,open('/home/claude/app/test/ref.json','w'))
