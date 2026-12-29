import numpy as np; from lab import *
Z=np.load('data/pilot-3/stress.npz'); i=int(np.where(Z['Y'][:,6]>0)[0][0]); s=int(Z['seed'][i]); O=dict(quiet=True,sig=True,lock=1.,mod=.8,breath=1.,twist=.35,modmax=2.); print('seed',s,Z['Y'][i].round(2))
P=prior(O); g=genome2(s,P); k=np.random.default_rng([s,9]); a=mutate(g,k)[0]; b=mutate(a,k)[0]; z=crossover(b,genome2(s+10**6,P),k)
if z.get('sig'): z['sig']=[max(1,min(z['N']-1,(z['sig']*6)[i])) for i in range(z['K'])]
c=compile_g(z); y=start(z,s,c); print('N,K',z['N'],z['K'],'bound',rho_bound(z),'coef',bcoef(z)); print([(q['ga'],q['mu'],q.get('bh'),q.get('lockp'),q['om'],q['ch'],q.get('tw')) for q in z['cells']],z['tri'],[(e['k'],e['mode'],e['T']) for e in z['edges']])
for dt in(.025,.0125): r=simulate(z,T=120,Ttr=20,seed=s,comp=c,y0=y,dt=dt,ev=2); print(dt,r['bad'],r['rmax'])
for m in MASKS: 
    if simulate(z,T=120,Ttr=20,seed=s,comp=c,y0=y,mask=ALL&~MASKS[m])['bad']==0: print('cured by removing',m)
print('--- history')
yy=y
for k in range(4000):
    r=simulate(z,T=.025,Ttr=0,seed=5,comp=c,y0=yy); y2=r['y']
    if not np.isfinite(y2).all(): print('dies at step',k,'state max',np.abs(yy).max(),np.isfinite(rhs(z,yy,comp=c)).all()); break
    if k%40==0 or np.abs(y2).max()>50: print(k,round(np.abs(y2).max(),2),end=' | ')
    yy=y2
