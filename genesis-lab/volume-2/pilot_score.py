import numpy as np,sys,os
from bench import *
D=sys.argv[1]; CL=np.arange(37); VW=['all','3 strands','largest strand','one mixed filament']; names=[x for x in sys.argv[2].split(',') if os.path.exists(f'{D}/{x}.npz')]
Z={k:np.load(f'{D}/{k}.npz') for k in names}; A={k:z['F'][np.isfinite(z['F'][:,:,:,0]).all((1,2))] for k,z in Z.items()}; live={k:np.isfinite(z['F'][:,:,0,0]).mean() for k,z in Z.items()}
G=min(len(a) for a in A.values()); print('common number of laws',G,{k:len(a) for k,a in A.items()},'failures',{k:(int(z['B'][:,:,0].sum()),int(z['B'][:,:,1].sum())) for k,z in Z.items() if k[0] in 'ABCDE'})
P=np.concatenate([a[:G].reshape(-1,46) for a in A.values()]); mu,s=scaler([P]); r=np.random.default_rng(0); q=P[r.choice(len(P),3000,replace=False)]; h=np.sqrt(np.median(pdist2(zs(q,mu,s)[:,CL])))/2
print('%-6s live '%'','   '.join('%-22s'%v for v in VW),' (gamma alpha beta±se reid)')
for k,a in A.items():
    o=[]
    for v in range(a.shape[2]):
        z=zs(a[:,:,v],mu,s)[:,:,CL]; b=[holevo(z[r.choice(len(z),int(.7*G),replace=False)],h)[2] for _ in range(6)]; g,al,be=holevo(z[:G],h); o.append('%6.1f %.2f %5.1f±%.1f %.2f'%(g,al,be,np.std(b),reid(z[:G])))
    print('%-6s %.2f '%(k,live[k]),'  '.join(o),flush=True)
