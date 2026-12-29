# the old crossover child itself (without the unit fix): does the re-dividing step carry it through?
import numpy as np, genome as G; from lab import *
O=dict(quiet=True,sig=True,lock=1.,mod=.8,breath=1.,twist=.35,modmax=2.); s=61502; P=prior(O)
g=genome2(s,P); k=np.random.default_rng([s,9]); a=mutate(g,k)[0]; b=mutate(a,k)[0]; d=genome2(s+10**6,P); z=crossover(b,d,k)
if z.get('sig'): z['sig']=[max(1,min(z['N']-1,(z['sig']*6)[i])) for i in range(z['K'])]
for t in z['tri']: t['k']=[-1.507,-.6641,-1.477]
c=compile_g(z)
for dt in(.025,.0125):
    r=simulate(z,T=1.2,Ttr=0,seed=s,comp=c,y0=start(z,s,c),dt=dt,ev=2); print('forced old strengths: dt',dt,'failure',r['bad'],'largest radius %.2f'%r['rmax'],'bound %.0f'%rho_bound(z))
