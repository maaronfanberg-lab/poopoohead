from bench import *; from descr import FN; from lab import prior; CL=np.arange(37)
Z=np.load('data/pilot-1/A7.npz'); O=np.load('data/pilot-1/omef.npz'); F=Z['F']; ok=np.isfinite(F[:,:,:,0]).all((1,2)); S=Z['seed'][ok]; F=F[ok]; Fo=O['F'][np.isfinite(O['F'][:,:,:,0]).all((1,2))]
mu,s=scaler([F[:,:,2].reshape(-1,46),Fo[:,:,2].reshape(-1,46)]); 
P=prior(dict(quiet=True,sig=True,twist=.7)); at=[]
for q in S:
    g=genome2(int(q),P); at.append([has_noise(g),min(c['mu'] for c in g['cells'])<.08 or any(c['ga']<.25 for c in g['cells']),g['N'],g['K'],any(l[0]=='CLOCK' for _,e in roots(g) for l in leaves(e)),any(c['F'] is not None for c in g['cells'])])
at=np.array(at)
for v,nm in((0,'multi'),(2,'single')):
    z=zs(F[:,:,v],mu,s)[:,:,CL]; w=np.sqrt(((z-z.mean(1,keepdims=True))**2).sum(2).mean(1)); print(nm,'within-law scatter median %.2f'%np.median(w))
    for i,n in enumerate(('noise','slow cell','N','K','clock','drive')): print('   ',n,{int(x):round(float(np.median(w[at[:,i]==x])),2) for x in np.unique(at[:,i])})
z=zs(Fo[:,:,2],mu,s)[:,:,CL]; print('OMEF single scatter %.2f'%np.median(np.sqrt(((z-z.mean(1,keepdims=True))**2).sum(2).mean(1))))
a=zs(F[:,:,2],mu,s).mean(1); b=zs(Fo[:,:,2],mu,s).mean(1); print('between-law sd, single strand: GENESIS / OMEF, and medians'); 
for i in range(37): print('%-12s %.2f %.2f   med %.2f %.2f'%(FN[i],a[:,i].std(),b[:,i].std(),np.median(a[:,i]),np.median(b[:,i])),end='\n' if i%2 else '   |   ')
