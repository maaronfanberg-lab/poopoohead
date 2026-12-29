from bench import *; from proj import *
def jp(a):
    s,sp,m=a; g=new_genome(s,sp); c=compile_g(g); o=np.full((m,len(PR),46),np.nan)
    for j in range(m):
        r=simulate(g,T=240,Ttr=80,seed=1000*s+j,comp=c,full=True)
        if r['bad']: continue
        for i,f in enumerate(PR.values()):
            X=f(r['W']); 
            if np.sqrt(X[len(X)//2:].reshape(len(X)//2+len(X)%2,-1).var(0).sum())>.01: o[j,i]=features(X)
    return o
if __name__=='__main__':
    G,m=120,4
    with Pool(2) as p: R=np.array(p.map(jp,[(s,Spec,m) for s in range(5000,5000+G)],chunksize=4))
    np.save('pilot3.npy',R); ok=np.isfinite(R[...,0]).all((1,2)); R=R[ok]; mu,sc=scaler([R.reshape(-1,46)]); Z=zs(R,mu,sc); h=np.sqrt(np.median(pdist2(Z.reshape(-1,46)[::3]))); print('n',ok.sum())
    for i,k in enumerate(PR): print(k,'gamma %.1f alpha %.2f beta %.1f'%holevo(Z[:,:,i],h/2),'reid %.2f'%reid(Z[:,:,i]))
    A=np.concatenate([Z[:,:,i] for i in(2,3,4)],-1); print('nested+quad+inv joint beta %.1f'%holevo(A/np.sqrt(3),h/2)[2],'reid %.2f'%reid(A))
