import numpy as np,json,base64,glob
m=np.load('test/map_in.npz'); Z=m['Z']; s=m['s']; D=m['D']; Y=np.load('test/embed.npy'); n=len(s); mu,sc=m['mu'][:37],m['sc'][:37]
Y=(Y-Y.min(0))/(Y.max(0)-Y.min(0)); xy=np.round(Y*65535).astype('<u2')
d=np.diff(np.r_[s[0],s]); assert d.max()<256
def KK(x): r=np.random.default_rng(int(x)); r.choice([2,3,4,5],p=[.15,.35,.35,.15]); return int(r.integers(2,7))
K=np.array([KK(x) for x in s]); pe=D[:,1]; q=np.argsort(np.argsort(np.nan_to_num(pe)))/n
S=np.zeros(n,int); f=glob.glob('test/surf.*.json'); 
if len(f)==2: H={a[0]:a[1] for g in f for a in json.load(open(g))}; S=np.array([H[int(x)] for x in s])
# novelty of every known law against the others, as percentiles
z8=np.clip(np.round(Z*31),-127,127).astype(np.int8); W=z8.astype(np.float32)/31; from sklearn.neighbors import NearestNeighbors as NN
dist,_=NN(n_neighbors=30).fit(W).kneighbors(W); nov=np.array([np.mean([t for t in r if t*t>.02][:10]) for r in dist]); nq=np.percentile(nov,np.arange(1,101))
b=d.astype('u1').tobytes()+xy.tobytes()+K.astype('u1').tobytes()+np.round(q*255).astype('u1').tobytes()+S.astype('u1').tobytes()+z8.tobytes()
json.dump(dict(n=n,s0=int(s[0]),bin=base64.b64encode(b).decode(),mu=mu.round(6).tolist(),sc=sc.round(6).tolist(),nq=nq.round(3).tolist()),open('data.json','w')); print(n,len(b),'surfaces',(S>0).sum(),(S>2).sum(),'K',np.bincount(K),'novelty quantiles',nq[[9,49,89]])

assert n==8705 and len(b)==n*(1+4+1+1+1+37)
