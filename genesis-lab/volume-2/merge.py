"""Merge shard files; report every missing shard instead of hiding it."""
import sys,glob,json,os,numpy as np
src,dst,job=sys.argv[1:]; log={}
for t in json.load(open(job))['tasks']:
    f=[f'{src}/{t["id"]}.{i}.npz' for i in range(t.get('shards',1))]; have=[x for x in f if os.path.exists(x)]; log[t['id']]=dict(task=t,shards=len(f),missing=[i for i,x in enumerate(f) if x not in have])
    if not have: continue
    Z=[dict(np.load(x)) for x in have]; Z=[z for z in Z if len(z['seed'])]; o=np.argsort(np.concatenate([z['seed'] for z in Z]),kind='stable'); n=[len(z['seed']) for z in Z]; out={}
    for k in Z[0]:
        A=[z[k] for z in Z]; per=all(len(a)==m for a,m in zip(A,n)); 
        if per: out[k]=np.concatenate(A)[o]
        else:
            for z,a in zip(Z,A): out[f'{k}_{int(z["seed"][0])}']=a
    np.savez_compressed(f'{dst}/{t["id"]}.npz',**out); log[t['id']]['laws']=int(sum(n))
json.dump(log,open(dst+'/log.json','w'),indent=1); print(json.dumps({k:(v.get('laws'),v['missing']) for k,v in log.items()}))
