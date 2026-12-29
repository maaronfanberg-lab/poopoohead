from pilot import *
class V6(Spec): depth=2; pN={2:.15,3:.35,4:.35,5:.15}; pB=(.05,.35,.35,.25); pAnchor=.85; ch=(.1,3.); pYlab=.5; pNoise=.2
S2=dict(V1=SpecV1,V2=Spec,V3=V3,V6=V6)
if __name__=='__main__':
    G,m=130,4; R={}
    with Pool(2) as p:
        for k,sp in S2.items(): R[k]=np.array(p.map(jobr,[(s,sp,m) for s in range(5000,5000+G)],chunksize=4))
    np.savez('pilot2.npz',**R)
    A={k:R[k][(R[k][:,:,50]>0).all(1)] for k in R}; mu,s=scaler([a.reshape(-1,a.shape[2])[:,:46] for a in A.values()]); 
    for nm,ix in(('cloud',np.arange(37)),('all',np.arange(46))):
        Z={k:zs(a[:,:,:46],mu,s)[:,:,ix] for k,a in A.items()}; h=np.sqrt(np.median(pdist2(np.concatenate([z.reshape(-1,len(ix)) for z in Z.values()]))))
        for k,z in Z.items():
            rr=np.random.default_rng(0); n=min(map(len,Z.values())); v=np.array([holevo(z[rr.choice(len(z),n,replace=False)],h/2)+(reid(z[rr.choice(len(z),n,replace=False)]),) for _ in range(5)]).mean(0)
            print(nm,k,'n',n,'live',len(z)/G,'gamma %.1f alpha %.2f beta %.1f reid %.2f'%tuple(v))
