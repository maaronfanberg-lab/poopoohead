import numpy as np,json,sys
n=sys.argv[1]; J={}
for m in sys.argv[2:]:
    a=np.load(f'data/{n}/mind_{m}.npz',allow_pickle=True)['J']; e=[x for x in a if str(x).startswith('ERR')]; J[m]=[json.loads(str(x)) for x in a if not str(x).startswith('ERR')]; print(m,len(J[m]),'errors',len(e),[str(x)[:200] for x in e[:2]])
seeds=set.intersection(*[{x['seed'] for x in v} for v in J.values()]); print('shared journeys',len(seeds))
def met(x):
    o=x['out']; Z=np.array([q['z'] for q in o if q.get('z')]); d=((Z[:,None]-Z[None])**2).sum(-1); K=np.exp(-d/(2*37)); w=np.linalg.eigvalsh(K/len(Z)); w=w[w>1e-12]
    f=lambda a:[q[a] for q in o if q.get(a) is not None]
    return dict(steps=len(o),known=np.mean(f('known')),late=np.mean(f('known')[len(o)//2:]),pct=np.mean(f('pct')),top=np.mean(sorted(f('known'))[-10:]),scatter=np.mean(f('scatter')),vendi=float(np.exp(-(w*np.log(w)).sum())),kinds=len({q['kind'] for q in o}),nI=np.mean(f('nI')))
R={m:{x['seed']:met(x) for x in v if x['seed'] in seeds} for m,v in J.items()}; S=sorted(seeds); keys=list(R[sys.argv[2]][S[0]])
print('%-10s'%''+''.join('%9s'%k for k in keys))
for m in R: print('%-10s'%m+''.join('%9.2f'%np.mean([R[m][s][k] for s in S]) for k in keys))
rng=np.random.default_rng(0)
for o in list(R)[1:]:
    for k in ('known','late','top','pct','vendi','scatter'):
        d=np.array([R[sys.argv[2]][s][k]-R[o][s][k] for s in S]); b=rng.choice(d,(4000,len(d))).mean(1); print(f'{sys.argv[2]}-{o:9s}{k:8s}{d.mean():7.2f}  [{np.percentile(b,2.5):.2f}, {np.percentile(b,97.5):.2f}]  wins {(d>0).sum()} of {len(d)}')
json.dump(R,open(f'res/{n}.json','w'))
