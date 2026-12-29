from genome import *
from multiprocessing import Pool
class T(V2): quiet=True;sig=True;lock=1.;mod=.8;breath=1.;twist=.35
def f(s):
    g=genome2(s,T); c=compile_g(g); y=start(g,s,c); r=simulate(g,T=100,Ttr=20,comp=c,y0=y); h=json_in(json_out(g)); r2=simulate(h,T=100,Ttr=20,y0=start(h,s)); k=np.random.default_rng(s); m,kd,ok=mutate(g,k); x=crossover(m,genome2(s+5000,T),k)
    q=[simulate(z,T=60,Ttr=20,y0=start(z,s) if not z.get('sig') or len(z['sig'])==z['K'] and max(z['sig'])<z['N'] else None) for z in(m,x)]
    return r['bad'],r['rmax']/rho_bound_t(g,20.),np.array_equal(r['X'],r2['X']),q[0]['bad']+q[1]['bad'],max(q[0]['rmax']/rho_bound_t(m,20.),q[1]['rmax']/rho_bound_t(x,20.))
if __name__=='__main__':
    with Pool(2) as p: R=np.array(p.map(f,range(1200),chunksize=8))
    print('1200 Volume II laws: failures',R[:,0].sum(),' max radius/bound %.3f'%R[:,1].max(),' JSON identical',R[:,2].mean(),' mutants+crossovers: failures',R[:,3].sum(),' max radius/bound %.3f'%R[:,4].max())
