import numpy as np,json
from pathlib import Path
rng=np.random.default_rng(20261230)
N=256; D=12
def fresh():
 return (rng.integers(0,6,(N,D)),rng.integers(0,D,(N,D)),rng.integers(0,D,(N,D)),rng.uniform(-2,2,(N,D)))
def evaluate(g):
 op,a,b,w=g
 x=np.broadcast_to(np.linspace(-.8,.8,D),(N,D)).copy()
 rows=np.arange(N)[:,None]
 def f(x):
  u=x[rows,a];v=x[rows,b]
  z=np.choose(op,[np.sin(u*v),np.tanh(u+v),np.cos(u-v),u/(1+v*v),np.sin(u)*np.cos(v),np.tanh(u*v+v)])
  p,q=x[:,::2],x[:,1::2];r=p*p+q*q
  y=np.empty_like(x);omega=np.linspace(.4,2.4,D//2)
  y[:,::2]=(1-r)*p-omega*q;y[:,1::2]=(1-r)*q+omega*p
  return y+w*z*.45
 samples=[]
 for t in range(800):
  k=f(x);l=f(x+.025*k);m=f(x+.025*l);n=f(x+.05*m)
  x+=.05*(k+2*l+2*m+n)/6
  if t>=400 and t%4==0:samples.append(x.copy())
 p=np.array(samples).transpose(1,0,2);p-=p.mean(1,keepdims=True)
 s=np.linalg.svd(p,compute_uv=False)**2
 rank=s.sum(1)**2/np.maximum(1e-20,(s*s).sum(1))
 variance=s.sum(1)/len(samples)
 score=rank*np.minimum(1,variance/.5)
 return score,rank,variance
g=fresh();history=[];champions=[]
for generation in range(12):
 score,rank,var=evaluate(g); order=np.argsort(score)[::-1];best=order[0]
 history.append(dict(generation=generation,mean_rank=float(rank.mean()),best_score=float(score[best]),best_rank=float(rank[best]),finite=int(np.isfinite(score).sum())))
 champions.append(dict(genome=[v[best].tolist() for v in g],score=float(score[best])))
 parents=order[:64];i=rng.choice(parents,N);j=rng.choice(parents,N);mask=rng.random((N,D))<.5;mut=rng.random((N,D))<.12
 new=fresh();g=tuple(np.where(mut,z,np.where(mask,v[i],v[j])) for v,z in zip(g,new))
 for v,c in zip(g,champions[-1]["genome"]):v[0]=c
out=Path("mathlab/outbox/breeding-001.json");out.parent.mkdir(exist_ok=True);out.write_text(json.dumps(dict(seed=20261230,population=N,generations=12,history=history,champions=champions),indent=2))
