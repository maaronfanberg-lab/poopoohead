import sys,json; sys.path.insert(0,'/home/claude/g2'); import numpy as np
from lab import *
C=dict(quiet=True,sig=True,lock=1.,mod=.8,breath=1.,twist=.35,modmax=2.); P=prior(C); f=open('/home/claude/app/test/genomes.jsonl','w')
def put(tag,g,**k): G,D=compile_g(g); f.write(json.dumps(dict(tag=tag,G=G.tolist(),D=D.tolist(),sig=g.get('sig'),**k))+'\n')
for s in range(21000000,21002500): g=genome2(s,P); put('law',g,seed=s,bound=rho_bound(g))
for s in range(3000):
    r=np.random.default_rng([s,11]); g=genome2(30000000+s,P); ks=[]
    for _ in range(4): g,k,ok=mutate(g,r); ks.append([k,bool(ok)])
    put('mut',g,s=s,ks=ks)
for s in range(1500): r=np.random.default_rng([s,12]); a=genome2(31000000+s,P); b=genome2(32000000+s,P); put('cross',crossover(a,b,r),s=s)
