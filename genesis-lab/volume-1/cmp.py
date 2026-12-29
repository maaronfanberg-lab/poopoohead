from bench import *; from refs import *; from proj import active
import sys
def lv(X): 
    if len(X)<n: return False
    a,b=meta(X); Y=X-X.reshape(-1,3).mean(0); return b>.01 and b>1e-3*np.sqrt((Y**2).sum(-1).max())
def feat(X): return features(X) if lv(X) else np.full(46,np.nan)
def j_gen(a): 
    s,m,sp=a; g=new_genome(s,sp); c=compile_g(g); o=[]
    for j in range(m):
        X=simulate(g,T=240,Ttr=80,seed=1000*s+j,comp=c)['X']; q=np.argsort(-X.var(0).sum(-1)); o.append([feat(X),feat(X[:,q[:1]]),feat(X[:,np.sort(q[:3])])])
    return np.array(o)
def j_ref(a): f,s,m=a; return np.array([[feat(globals()[f](s,j).astype(np.float32))] for j in range(m)])
def j_om(a): return np.array([[feat(a[j][:,None,:3]),feat(a[j][:,4:13].reshape(n,3,3)),feat(a[j][:,None,4:7])] for j in range(len(a))])
def collect(p,name,G,m,s0,sp=Spec):
    """draw laws until G laws have all m replicates alive; also return the raw live rate"""
    out=[];tried=0;s=s0
    while len(out)<G and tried<12*G:
        b=max(16,int((G-len(out))*1.2))
        if name=='genesis': R=p.map(j_gen,[(x,m,sp) for x in range(s,s+b)],chunksize=4)
        elif name=='omef': 
            A=omef(b,m,s); R=p.map(j_om,[A[i] for i in range(b)],chunksize=4)
        else: R=p.map(j_ref,[(name,x,m) for x in range(s,s+b)],chunksize=4)
        s+=b;tried+=b; out+=[r for r in R if np.isfinite(r).all()]
    return np.array(out[:G]),len(out)/tried
def score(D,ix,hq=.5,reps=8,G=None,seed=0):
    """D: dict name->[G,m,46]; common scaler and bandwidth"""
    mu,s=scaler([d.reshape(-1,46)[:,ix] for d in D.values()]); Z={k:zs(d[:,:,ix],mu,s) for k,d in D.items()}; h=np.sqrt(np.median(pdist2(np.concatenate([z.reshape(-1,len(ix)) for z in Z.values()])[::3]))); r=np.random.default_rng(seed); G=min(G or 10**9,min(map(len,Z.values())))
    return {k:np.array([holevo(z[r.choice(len(z),G if len(z)==G else int(G*.8),replace=False)],h*hq)+(reid(z),) for _ in range(reps)]) for k,z in Z.items()},Z,h
if __name__=='__main__':
    G,m=80,4; D={}; 
    with Pool(2) as p:
        A,l=collect(p,'genesis',G,m,30000); D['GENESIS multi'],D['GENESIS single']=A[:,:,0],A[:,:,1]; D['GENESIS 3-strand']=A[:,:,2]; print('live',l)
        A,l=collect(p,'omef',G,m,1); print('omef live',l); D['OMEF native']=A[:,:,0]; D['OMEF 3-strand']=A[:,:,1]
        for k in('g_zoo','g_osc','g_rnn','g_four'): A,l=collect(p,k,G,m,1); print(k,'live',l,len(A)); D[k]=A[:,:,0]
    np.savez('cmp_pilot.npz',**D); S,_,h=score(D,CLOUD,G=100)
    for k,v in S.items(): print('%-15s gamma %.1f alpha %.2f beta %.1f ± %.1f  reid %.2f'%(k,*v.mean(0)[:3],v[:,2].std(),v[0,3]))
