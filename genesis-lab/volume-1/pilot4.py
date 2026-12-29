from cmp import *
if __name__=='__main__':
    G,m=80,4; D=dict(np.load('cmp_pilot.npz'))
    with Pool(2) as p:
        for nm,sp in(('P2',Spec),('P3',SpecH)):
            A,l=collect(p,'genesis',G,m,30000,sp); print(nm,'live',l,flush=True)
            for i,q in enumerate(('multi','single','3-strand')): D[f'{nm} {q}']=A[:,:,i]
    D={k:v for k,v in D.items() if not k.startswith('GENESIS')}; np.savez('pilot4.npz',**D); S,_,h=score(D,CLOUD,G=100)
    for k,v in S.items(): print('%-15s gamma %.1f alpha %.2f beta %.1f  reid %.2f'%(k,*v.mean(0)))
