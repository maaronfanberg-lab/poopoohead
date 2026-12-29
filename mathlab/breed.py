import numpy as np,json
from pathlib import Path
rng=np.random.default_rng(20261230)
N=256; D=24
def fresh():
 return (rng.integers(0,10,(N,D)),rng.integers(0,D,(N,D)),rng.integers(0,D,(N,D)),rng.uniform(-2,2,(N,D)))
def evaluate(g):
 op,a,b,w=g
 family=op//2
 x=np.broadcast_to(np.linspace(-.8,.8,D),(N,D)).copy()
 memory=x.copy()
 rows=np.arange(N)[:,None]
 memory=x.copy()
 def f(x):
  u=x[rows,a];v=x[rows,b]
  z=np.choose(op,[np.sin(u*v),np.tanh(u+v),np.cos(u-v),u/(1+v*v),np.sin(u)*np.cos(v),np.tanh(u*v+v),np.sin(u+memory[rows,b]),np.tanh(v-memory[rows,a]),np.cos(u*v)/(1+u*u),np.sin(u-v)*np.tanh(memory)])
  p,q=x[:,::2],x[:,1::2];r=p*p+q*q
  y=np.empty_like(x);omega=np.linspace(.4,2.4,D//2)
  y[:,::2]=(1-r)*p-omega*q;y[:,1::2]=(1-r)*q+omega*p
  base=y+w*z*.45
  cross=np.roll(x,2,axis=1)
  alternatives=[base,base+.5*np.sin(3*u-v),base+.45*(u*np.roll(v,1,axis=1)-v*np.roll(u,1,axis=1)),base+.7*np.tanh(memory-cross),base+.5*np.sin(2*u)*np.cos(3*v),base+.5*np.tanh(u*v)*np.sin(cross)]
  return np.choose(family,alternatives)+.22*np.tanh(memory-x)-.12*np.tanh(np.roll(x,D//2,axis=1))*x-.12*np.tanh(x-np.roll(x,2,axis=1))
 samples=[]
 for t in range(800):
  k=f(x);l=f(x+.025*k);m=f(x+.025*l);n=f(x+.05*m)
  x+=.05*(k+2*l+2*m+n)/6
  memory+=.05*.35*(x-memory)
  memory+= (1-np.exp(-.05/.8))*(x-memory)
  if t>=400 and t%4==0:samples.append(x.copy())
 p=np.array(samples).transpose(1,0,2);p-=p.mean(1,keepdims=True)
 s=np.linalg.svd(p,compute_uv=False)**2
 rank=s.sum(1)**2/np.maximum(1e-20,(s*s).sum(1))
 variance=s.sum(1)/len(samples)
 # Fixed orthonormal projection, shared by every genome.
 projection=np.linalg.qr(np.random.default_rng(42).normal(size=(D,3)))[0]
 xyz=p@projection
 xyz/=np.maximum(1e-10,np.sqrt(np.mean(np.sum(xyz*xyz,axis=2),axis=1)))[:,None,None]
 occupancy=[];turn=[]
 for q in xyz:
  bins=np.floor(q*4).astype(int)
  occupancy.append(len(np.unique(bins,axis=0))/len(q))
  v=np.diff(q,axis=0);v/=np.maximum(1e-10,np.linalg.norm(v,axis=1))[:,None]
  turn.append(float(np.mean(np.arccos(np.clip(np.sum(v[1:]*v[:-1],axis=1),-1,1)))))
 occupancy=np.array(occupancy);turn=np.array(turn)
 score=(rank/D+occupancy+np.minimum(turn,1))*np.minimum(1,variance/.5)

 return score,rank,variance,occupancy,turn
g=fresh();history=[];champions=[]
for generation in range(12):
 score,rank,var,occ,turn=evaluate(g); order=np.argsort(score)[::-1];best=order[0]
 history.append(dict(generation=generation,mean_rank=float(rank.mean()),mean_occupancy=float(occ.mean()),mean_turn=float(turn.mean()),best_occupancy=float(occ[best]),best_turn=float(turn[best]),best_score=float(score[best]),feature_spread=float(np.std(np.stack([rank/D,occ,turn],axis=1),axis=0).sum()),best_rank=float(rank[best]),finite=int(np.isfinite(score).sum())))
 champions.append(dict(genome=[v[best].tolist() for v in g],score=float(score[best])))
 features=np.stack([rank/D,occ,turn],axis=1)
 distance=np.linalg.norm(features[:,None,:]-features[None,:,:],axis=2)
 novelty=np.sort(distance,axis=1)[:,1:11].mean(1)
 parents=np.argsort(score+8*novelty)[-64:];i=rng.choice(parents,N);j=rng.choice(parents,N);mask=rng.random((N,D))<.5;mut=rng.random((N,D))<.12
 new=fresh();g=tuple(np.where(mut,z,np.where(mask,v[i],v[j])) for v,z in zip(g,new))
 for v,c in zip(g,champions[-1]["genome"]):v[0]=c
out=Path("mathlab/outbox/breeding-ecosystem-001.json");out.parent.mkdir(exist_ok=True);out.write_text(json.dumps(dict(seed=20261230,population=N,generations=12,history=history,champions=champions),indent=2))

# Retry ecosystem workflow
