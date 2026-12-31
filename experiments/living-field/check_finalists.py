# Reuse precisely the same definitions up to the evolution run, no repeated candidate changes.
from pathlib import Path
import json
ns={}
source=Path('evolve.py').read_text()
prefix=source.split("evaluate_batch([randg")[0]
exec(prefix,ns)
r=json.loads(Path('evolution-results.json').read_text());base=ns['base'];render=ns['render'];ir=ns['ir'];f_audio=ns['f_audio'];dist=ns['dist'];B=ns['B'];HOLD=ns['HOLD'];avg=ns['avg']
final=r['finalists'];F={};ablations={}
for a in final:
    g=a['genome'];name=g['id'];I=ir(g)
    G=dict(base);G.update({k:g[k] for k in ['layout_seed','walls','gap','obstacles','absorption','loss','speed','layout']});G['id']=name+'-geometry-only'
    T=dict(base);T.update({k:g[k] for k in ['coupling','memory','burst']})
    F[name]=[f_audio(render(g,s,I)) for s in HOLD]
    geom=[f_audio(render(G,s,I)) for s in HOLD]
    tex=[f_audio(render(T,s,ns['BIR'])) for s in HOLD]
    ablations[name]={'full_vs_texture_only':[dist(f,t) for f,t in zip(F[name],tex)],
                     'full_vs_geometry_only':[dist(f,t) for f,t in zip(F[name],geom)],
                     'geometry_only_vs_baseline':[dist(f,B[s]) for f,s in zip(geom,HOLD)],
                     'texture_only_vs_baseline':[dist(f,B[s]) for f,s in zip(tex,HOLD)]}
pairs={}
from itertools import combinations
for a,b in combinations(F,2):
    pairs[a+' vs '+b]=[dist(x,y) for x,y in zip(F[a],F[b])]
r['ablation']=ablations;r['heldout_pairwise_distance']=pairs
Path('evolution-results.json').write_text(json.dumps(r,indent=2,allow_nan=False)+'\n')
print(json.dumps({'ablation':ablations,'pairs':pairs},indent=2))
