import numpy as np,json
from pathlib import Path
rng=np.random.default_rng(20261229)
results=[]
for n in [8,16,32,64]:
 for seed in range(32):
  W=rng.normal(size=(n,n))*(rng.random((n,n))<.2)/np.sqrt(n*.2)
  types=rng.integers(0,4,n); x=rng.normal(size=n)
  def f(x):
   u=W@x; v=np.choose(types,[np.sin(u),np.tanh(u),np.cos(u),u/(1+u*u)])
   return -0.3*x+v
  def step(x,h):
   a=f(x);b=f(x+h*a/2);c=f(x+h*b/2);d=f(x+h*c)
   return x+h*(a+2*b+2*c+d)/6
  points=[]
  for t in range(1000):
   x=step(x,.05)
   if t>=500: points.append(x.copy())
  p=np.array(points); sv=np.linalg.svd(p-p.mean(0),compute_uv=False)**2
  rank=float(sv.sum()**2/max(1e-30,(sv**2).sum()))
  results.append(dict(n=n,seed=seed,edges=int(np.count_nonzero(W)),effective_state_rank=rank,max_abs=float(abs(p).max()),finite=bool(np.isfinite(p).all())))
out=Path("mathlab/outbox/genesis-network-pilot.json");out.parent.mkdir(exist_ok=True);out.write_text(json.dumps(dict(seed=20261229,dt=.05,steps=1000,results=results),indent=2))
