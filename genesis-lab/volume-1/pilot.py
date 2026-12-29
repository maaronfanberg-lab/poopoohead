from bench import *
class V3(Spec): pB=(.05,.35,.35,.25); pAnchor=.85; ch=(.3,6.); pY=.75; pYlab=.7; pN={2:.2,3:.4,4:.3,5:.1}; pF=.45; pFlab=.5
class V4(V3): Kmax=4
class V5(V3): pNoise=.1; pH=.7; pF=.35
S=dict(V1=SpecV1,V2=Spec,V3=V3,V4=V4,V5=V5)
if __name__=='__main__':
    n=360; R={}
    with Pool(2) as p:
        for k,sp in S.items(): R[k]=np.array(p.map(job,[(s,sp) for s in range(n)],chunksize=6))
    np.savez('pilot.npz',**R); m,s=scaler([R[k][:,:37][R[k][:,50]>0] for k in R]); Z={k:zs(R[k][:,:37][R[k][:,50]>0],m,s) for k in R}; h=np.sqrt(np.median(pdist2(np.concatenate(list(Z.values())))))
    print('h',h)
    for k in R:
        L=R[k][:,50]>0; z=Z[k]; rr=np.random.default_rng(0); v=[[vendi(z[rr.choice(len(z),180,replace=False)],h*q) for _ in range(6)] for q in(.25,.5,1)]
        print(k,'live %.2f viol %d bad %d'%(L.mean(),(R[k][:,47]>R[k][:,54]).sum(),R[k][:,46].sum()),'t %.2f'%R[k][:,52].mean(),'Vendi',[f'{np.mean(x):.1f}±{np.std(x):.1f}' for x in v],'D2mid',np.round(np.percentile(R[k][L,13],[10,50,90]),2),'l3/l1',np.round(np.percentile(R[k][L,1],[10,50,90]),2))
