"""Volume II laboratory. python3 lab.py '<json task>' shard nshards outfile . Every task is deterministic in its seeds."""
import sys,json,os,time,numpy as np
from genome import *; from bench import scaler,zs,pdist2,meta; from descr import features; from dyn import dynamics,DN; from refs2 import *
from multiprocessing import Pool
NC=int(os.environ.get('NC',os.cpu_count())); NOM=ALL&~MASKS['NOISE']
def prior(o):
    """option dict -> prior class"""
    d=dict(twist=o.get('twist',0.),quiet=o.get('quiet',False),sig=o.get('sig',False),lock=o.get('lock',0.),mod=o.get('mod',0.),breath=o.get('breath',0.),modmax=o.get('modmax',.8))
    if o.get('bigN'): d['pN']={2:.05,3:.25,4:.35,5:.2,6:.15}
    if o.get('N'): d['pN']={int(o['N']):1.}
    if o.get('Kmin'): d['Kmin']=o['Kmin']
    return type('P',(V2,),d)
def alive(X):
    if len(X)<100 or not np.isfinite(X).all(): return False
    a,b=meta(X); Y=X-X.reshape(-1,3).mean(0); return b>.01 and b>1e-3*np.sqrt((Y**2).sum(-1).max())
def views(X):
    """features of all strands, the three largest, the largest"""
    if not alive(X): return np.full((3,46),np.nan)
    q=np.argsort(-X.var(0).sum(-1)); return np.array([features(X),features(X[:,np.sort(q[:3])]) if X.shape[1]>1 else features(X),features(X[:,q[:1]])])
def mixw(s,K):
    """readout gene: one filament X = sum_a c_a X_a, the general SU(2)-equivariant linear readout of all cells"""
    r=np.random.default_rng([s,4]); return .65**r.permutation(K)*r.choice([-1,1],K)
def views4(Xs,w=None,readout=None):
    """Xs: replicate runs of one law. Strand identity is fixed across replicates. Views: all strands, 3 largest, largest, single combined filament"""
    m=len(Xs); F=np.full((m,4,46),np.nan)
    if not all(alive(X) for X in Xs): return F
    v=sum(X.var(0).sum(-1) for X in Xs); q=np.argsort(-v); K=len(v); w=np.ones(1) if K==1 else w
    for j,X in enumerate(Xs):
        F[j,0]=features(X); F[j,1]=features(X[:,np.sort(q[:3])]) if K>3 else F[j,0]; F[j,2]=features(X[:,q[:1]]) if K>1 else F[j,0]
        F[j,3]=features(readout[j]) if readout is not None else features(np.einsum('a,tak->tk',w,X.astype(float))[:,None]) if K>1 else F[j,0]
    return F
def traj(sysn,s,j,o,**k):
    """trajectory [4800,K,3], numerical failure flag, bound violated flag"""
    if sysn=='genesis':
        g=genome2(s,prior(o)); c=compile_g(g); r=simulate(g,T=240,Ttr=80,seed=1000*s+j,comp=c,y0=start(g,1000*s+j,c),**k); return r['X'],r['bad'],r['rmax']>rho_bound_t(g,80.)*(1+1e-6)
    X=globals()[sysn](s,j).astype(np.float32); return X,0 if len(X) else 1,0
def w_rep(a):
    sysn,s,m,o=a; Xs=[];B=[]
    for j in range(m): X,b,v=traj(sysn,s,j,o); Xs.append(X); B.append((b,v))
    return views4(Xs,mixw(s,Xs[0].shape[1]) if len(Xs[0]) else None),np.array(B)
def w_om(a): 
    return views4([x[:,3:12].reshape(len(x),3,3) for x in a],readout=[x[:,None,:3] for x in a])
def rng_(a,sh,ns): L=a.get('seeds') or list(range(a['s0'],a['s0']+a['n'])); return L[sh::ns]
def t_rep(a,sh,ns,p):
    L=rng_(a,sh,ns)
    if a['sys']=='omef':
        F=[]
        for i in range(0,len(L),24):
            A=[omef(1,a['m'],s)[0] for s in L[i:i+24]]; F+=p.map(w_om,A,chunksize=1)
        return dict(seed=L,F=np.array(F,np.float32),B=np.zeros((len(L),a['m'],2)))
    R=p.map(w_rep,[(a['sys'],s,a['m'],a.get('o',{})) for s in L],chunksize=2); return dict(seed=L,F=np.array([r[0] for r in R],np.float32),B=np.array([r[1] for r in R]))
def w_big(a):
    sysn,s,o=a; t=time.process_time(); X,b,v=traj(sysn,s,0,o); t=time.process_time()-t; F=views(X); return F,(b,v,t,X.shape[1]),dynamics(X) if np.isfinite(F[0,0]) else np.full(len(DN),np.nan)
def w_bigom(a):
    x,t=a; u=x[:,3:12].reshape(len(x),3,3); F=np.array([views(u)[0],views(x[:,None,:3])[0],views(u)[2]]); return F,(0,0,t,3),dynamics(u) if np.isfinite(F[0,0]) else np.full(len(DN),np.nan)
def t_big(a,sh,ns,p):
    L=rng_(a,sh,ns)
    if a['sys']=='omef':
        R=[]
        for i in range(0,len(L),64):
            t=time.time(); A=p.map(om1,L[i:i+64],chunksize=2); t=(time.time()-t)*NC/len(A); R+=p.map(w_bigom,[(x,t) for x in A],chunksize=2)
    else: R=p.map(w_big,[(a['sys'],s,a.get('o',{})) for s in L],chunksize=8)
    return dict(seed=L,F=np.array([r[0] for r in R],np.float32),B=np.array([r[1] for r in R]),D=np.array([r[2] for r in R],np.float32))
def om1(s): return omef(1,1,s)[0,0]
def w_lyap(a):
    s,o,ne=a; g=genome2(s,prior(o)); G,P=compile_g(g); y=None; le,bad=lyap(g,ne=ne,Ttr=150,T=400,seed=s); r=simulate(g,T=240,Ttr=150,noise=0.,mask=NOM,seed=s); b=meta(r['X'])[1]; ln=lyap(g,ne=1,Ttr=150,T=400,seed=s,mask=ALL&~MASKS['NONC'])[0][0]; lt=lyap(g,ne=1,Ttr=150,T=400,seed=s,mask=ALL&~MASKS['TWIST'])[0][0]
    return np.concatenate([le,[bad,b,ln,lt,g['N'],g['K'],has_noise(g)]])
def t_lyap(a,sh,ns,p): L=rng_(a,sh,ns); return dict(seed=L,Y=np.array(p.map(w_lyap,[(s,a['o'],a['ne']) for s in L],chunksize=1)))
GN=['transport','exchange','triads','pump','diffusion','dephasing','drive','memory time','noise','competition','scale twist','breathing']
def w_gain(a): s,o,ms,sd=a; g=genome2(s,prior(o)); c=compile_g(g); X=simulate(g,T=240,Ttr=80,seed=sd,comp=c,y0=start(g,sd,c),ms=ms)['X']; return views(X)[0]
def t_sobol(a,sh,ns,p):
    from scipy.stats import qmc
    k=len(GN); n=a['npts']; S=[];Y=[];I=[]
    for s in rng_(a,sh,ns):
        g=genome2(s,prior(a['o']))
        if not np.isfinite(views(traj('genesis',s,0,a['o'])[0])[0,0]): continue
        u=qmc.Sobol(2*(k+1),seed=s).random(n); A,B=u[:,:k+1],u[:,k+1:]; rows=[A,B]
        for i in range(k+1): C=A.copy(); C[:,i]=B[:,i]; rows.append(C)
        X=np.concatenate(rows); Y.append(np.array(p.map(w_gain,[(s,a['o'],np.exp((x[:k]-.5)*2*np.log(3)),int(1+x[k]*1e6)) for x in X],chunksize=8),np.float32).reshape(k+3,n,46)); S.append(s); I.append([has_noise(g),any(c.get('X') is not None for c in g['cells']),any(c['ze']>0 for c in g['cells']),len(g['tri'])>0,sum(e['mode'] for e in g['edges']),sum(1-e['mode'] for e in g['edges']),g['comp']!='none',any(c['Y'] is not None for c in g['cells']),any(c['F'] is not None for c in g['cells'])])
    return dict(seed=S,Y=np.array(Y).reshape(-1,k+3,n,46),I=np.array(I).reshape(-1,9))
def t_sobolrows(a,sh,ns,p):
    """the design of t_sobol for ONE law, cut into runs so that a stiff law can be spread over many machines; same rows, same seeds"""
    from scipy.stats import qmc
    k=len(GN); n=a['npts']; s=a['law']; g=genome2(s,prior(a['o'])); assert np.isfinite(views(traj('genesis',s,0,a['o'])[0])[0,0]),'law not alive'
    u=qmc.Sobol(2*(k+1),seed=s).random(n); A,B=u[:,:k+1],u[:,k+1:]; rows=[A,B]
    for i in range(k+1): C=A.copy(); C[:,i]=B[:,i]; rows.append(C)
    X=np.concatenate(rows); J=list(range(len(X)))[sh::ns]; Y=np.array(p.map(w_gain,[(s,a['o'],np.exp((X[j][:k]-.5)*2*np.log(3)),int(1+X[j][k]*1e6)) for j in J],chunksize=1),np.float32)
    I=[has_noise(g),any(c.get('X') is not None for c in g['cells']),any(c['ze']>0 for c in g['cells']),len(g['tri'])>0,sum(e['mode'] for e in g['edges']),sum(1-e['mode'] for e in g['edges']),g['comp']!='none',any(c['Y'] is not None for c in g['cells']),any(c['F'] is not None for c in g['cells'])]
    return dict(seed=J,Y=Y,I=np.array([I]*len(J)))
def w_mind(a):
    """one journey of the phone app's autonomous mode, run with node on the app's own files"""
    import subprocess; d=os.path.join(HERE,'..','app','test','mind_run.js'); r=subprocess.run(['node',d,a[0],str(a[1]),str(a[2]),str(a[3])],capture_output=True,text=True); return r.stdout if r.returncode==0 else 'ERR '+r.stderr[-400:]
def t_mind(a,sh,ns,p): L=rng_(a,sh,ns); return dict(seed=L,J=np.array(p.map(w_mind,[(a['mode'],s,a['steps'],a['nc']) for s in L],chunksize=1)))
AB=['TRANS','EXCH','DIFF','TRI','PUMP','COMP','CAS','DEPH','DRIVE','MEM','PLAS','SWIT','NOISE','LAB','NONC','TWIST','BREATH']
def w_abl(a):
    s,o=a; g=genome2(s,prior(o)); c=compile_g(g); y=start(g,s,c); f=lambda **k:views(simulate(g,T=240,Ttr=80,seed=s,comp=c,**{'y0':y,**k})['X'])[[0,2]]; r=np.random.default_rng(s); return np.array([f(),f(y0=y*(1+1e-4*r.normal(size=len(y))))]+[f(mask=ALL&~MASKS[m]) for m in AB])
def t_abl(a,sh,ns,p): L=rng_(a,sh,ns); return dict(seed=L,F=np.array(p.map(w_abl,[(s,a['o']) for s in L],chunksize=1),np.float32))
# ---- evolution with replicated scoring: each shard is one independent run
def w_ev(a):
    t,m=a; g=json_in(t); c=compile_g(g); return np.array([views(simulate(g,T=240,Ttr=80,seed=j+1,comp=c,y0=start(g,j+1,c))['X'])[0] for j in range(m)],np.float32)
def t_evo(a,sh,ns,p):
    r=np.random.default_rng([77,sh]); P0=prior(a['o']); mu,sc=np.array(a['mu']),np.array(a['sc']); pop,m=a['pop'],a['m']; P=[genome2(a['s0']+10**5*sh+i,P0) for i in range(pop)]; AF=[];AG=[];AN=[];ev=0; base=[]
    for t in range(a['gens']+1):
        F=np.array(p.map(w_ev,[(json_out(g),m) for g in P],chunksize=2)); ev+=len(P)*m; ok=np.isfinite(F[:,:,0]).all(1); Z=zs(F,mu,sc)
        for g,z,k in zip(P,Z,ok):
            if k: AG.append(json_out(g)); AF.append(z.mean(0)); AN.append(np.sqrt(((z-z.mean(0))**2).sum(1).mean()))
        X=np.array(AF); d=np.sqrt(pdist2(X)); d.sort(1); nov=d[:,1:11].mean(1)-a.get('pen',1.)*np.array(AN); top=np.argsort(-nov)[:pop]; Q=[]
        while len(Q)<pop:
            u=r.random(); g=json_in(AG[top[r.integers(len(top))]])
            if u<.15: g=genome2(a['s0']+10**5*sh+5000+t*200+len(Q),P0)
            elif u<.4: g=crossover(g,json_in(AG[top[r.integers(len(top))]]),r)
            else:
                for _ in range(int(r.integers(1,4))): g,_,_=mutate(g,r)
            if g.get('sig'): g['sig']=[max(1,min(g['N']-1,(g['sig']*6)[i])) for i in range(g['K'])]
            if g['K']>=2 and roots(g): Q.append(g)
        P=Q
    L=[genome2(a['s0']+10**5*sh+50000+i,P0) for i in range(ev//m)]; F=np.array(p.map(w_ev,[(json_out(g),m) for g in L],chunksize=4)); ok=np.isfinite(F[:,:,0]).all(1); Z=zs(F[ok],mu,sc); top=np.argsort(-nov)[:60]
    return dict(seed=[sh],A=np.array(AF,np.float32),N=np.array(AN,np.float32),R=np.array(Z.mean(1),np.float32),RN=np.sqrt(((Z-Z.mean(1,keepdims=True))**2).sum(2).mean(1)).astype(np.float32),na=[len(AF)],nr=[len(Z)],G=np.array([AG[i] for i in top]))
def w_int(a):
    """integrators and float32 on one law, same start, same noise-free dynamics; plus noise-on fingerprints"""
    s,o=a; g=genome2(s,prior(o)); c=compile_g(g); y=start(g,s,c); n_=g['K']*2*g['N']**2; k=dict(comp=c,y0=y,noise=0.,mask=NOM); ref=simulate(g,T=3.2,Ttr=0,dt=.4/256,ev=2048,**k)['y'][:n_]; out=[]
    for me in(0,1,2): out+=[np.abs(simulate(g,T=3.2,Ttr=0,dt=d,ev=1000,method=me,**k)['y'][:n_]-ref).max() for d in(.05,.025,.0125)]
    F=[views(simulate(g,T=240,Ttr=80,method=me,**k)['X'])[0] for me in(0,1,2)]+[views(simulate(g,T=240,Ttr=80,dt=.0125,ev=4,**k)['X'])[0]]+[views(sim32(g,c,y))[0]]+[views(simulate(g,T=240,Ttr=80,comp=c,y0=start(g,s+999,c),noise=0.,mask=NOM)['X'])[0]]
    return np.concatenate([out]+F)
def t_int(a,sh,ns,p): L=rng_(a,sh,ns); return dict(seed=L,Y=np.array(p.map(w_int,[(s,a['o']) for s in L],chunksize=1)))
_L32=None
def sim32(g,c,y0,T=240,Ttr=80,ev=2,dt=DT):
    """identical source compiled with float in place of double (what a phone GPU offers)"""
    global _L32
    if _L32 is None: _L32=ctypes.CDLL(HERE+'/engine32.so')
    G,P=c; f=np.float32; q=lambda x:np.ascontiguousarray(x,f).ctypes.data_as(VP); n=int(round(T/dt)); m=int(round(Ttr/dt)); out=np.zeros((n//ev,g['K'],3),f); d=np.zeros(16,f); y=y0.astype(f).copy(); P32=P.astype(f)
    _L32.g_sim(G.ctypes.data_as(VP),P32.ctypes.data_as(VP),ctypes.c_int(NOM),ctypes.c_float(0.),None,ctypes.c_float(dt),ctypes.c_long(n),ctypes.c_long(m),ctypes.c_int(ev),ctypes.c_uint64(1),out.ctypes.data_as(VP),d.ctypes.data_as(VP),y.ctypes.data_as(VP),ctypes.c_int(1),None); return out
def w_flux(a):
    """scale energies, scale-to-scale flux by mechanism, strand synchrony along one trajectory"""
    s,o=a; g=genome2(s,prior(o)); c=compile_g(g); N,K=g['N'],g['K']; J=__import__('proj').Jm(N); y=start(g,s,c); m=2*N*N
    r=simulate(g,T=1,Ttr=100,seed=s,comp=c,y0=y); y=r['y']
    if r['bad']: return np.full(5+5*6,np.nan)
    I=np.eye(N*N).reshape(N*N,N,N).astype(complex); M=np.array([sum(j@(j@X-X@j)-(j@X-X@j)@j for j in J).ravel() for X in I]).T; w,V=np.linalg.eigh(M); l=np.round((np.sqrt(1+4*np.maximum(w,0))-1)/2).astype(int); E=np.zeros(5); T=np.zeros((6,5)); n=60
    for i in range(n):
        y=simulate(g,T=1.,Ttr=0,seed=s*7+i,comp=c,y0=y)['y']; W=(y[:K*m].reshape(K,2,N,N)); W=(W[:,0]+1j*W[:,1]).reshape(K,-1)@V.conj()
        for q in range(min(N,5)): E[q]+=(np.abs(W[:,l==q])**2).sum()/N/n
        for z,mk in enumerate((1|16384,2|16384,4|16384,65536,256,32)):
            D=rhs(g,y,mask=mk|512|1024|2048|8192|16384,comp=c)[:K*m].reshape(K,2,N,N); D=(D[:,0]+1j*D[:,1]).reshape(K,-1)@V.conj()
            for q in range(min(N,5)): T[z,q]+=(W[:,l==q].conj()*D[:,l==q]).real.sum()/N/n
    return np.concatenate([E,T.ravel()])
def t_flux(a,sh,ns,p): L=rng_(a,sh,ns); return dict(seed=L,Y=np.array(p.map(w_flux,[(s,a['o']) for s in L],chunksize=1)))
def w_nres(a):
    """one law on growing N: tensors B with l<=2 defined by the same components, commutators scaled by sqrt((N^2-1)/12)"""
    s,o,Ns=a; o_=dict(o); g=genome2(s,prior({**o,'N':3})); out=[]; r=np.random.default_rng(g['labseed']); co=[(r.normal(size=3),r.normal(size=(3,3))) for _ in range(g['nB'])]; y3=np.random.default_rng(s); ini=[(y3.normal(),y3.normal(size=3),y3.normal(size=(3,3)),y3.uniform(.2,1.2)) for _ in range(g['K'])]; J_=__import__('proj').Jm
    def mk(N,v0,v1,v2,nm):
        J=J_(N); X=v0*np.eye(N)+sum(v1[i]*J[i]/np.sqrt((N*N-1)/12) for i in range(3)); S=(v2+v2.T)/2; S=S-np.trace(S)/3*np.eye(3); Q=sum(S[i,j]*(J[i]@J[j]+J[j]@J[i])/2 for i in range(3) for j in range(3)); q=np.sqrt(np.trace(Q@Q).real/N); Q=Q*(np.sqrt((S*S).sum())/q if q>1e-12 else 0); X=X+Q; return X/np.sqrt(np.trace(X@X).real/N)*nm
    for N in Ns:
        h=cp(g); h['N']=N; h.pop('sig',None); f=np.sqrt((N*N-1)/8.)
        for c in h['cells']: c['om']=c['om']*f; c['ze']=c['ze']*f
        for t in h['tri']: t['k']=[x*f for x in t['k']]
        G,P=compile_g(h); nd=2*N*N*h['nB']; P=P.copy(); off=len(P)-nd-(2*h['K'] if any(c.get('X') is not None for c in h['cells']) else 0)-(h['K'] if any(c.get('Br') is not None for c in h['cells']) else 0)-(h['K'] if any(c.get('lockp') for c in h['cells']) else 0)
        for b,(v1,v2) in enumerate(co): B=mk(N,0.,v1,v2,1.); P[off+b*2*N*N:off+(b+1)*2*N*N]=np.concatenate([B.real.ravel(),B.imag.ravel()])
        y=simulate(h,T=0,Ttr=0,seed=s,comp=(G,P))['y']; m=2*N*N; K=h['K']
        for a_ in range(K):
            v0,v1,v2,nm=ini[a_]; W=mk(N,.5*v0,v1,v2,nm); b=np.concatenate([W.real.ravel(),W.imag.ravel()]); y[a_*m:(a_+1)*m]=b
            if h['cells'][a_]['mt']:
                for j in range(4): y[K*m+(a_*4+j)*m:K*m+(a_*4+j+1)*m]=b
        out.append(views(simulate(h,T=240,Ttr=80,comp=(G,P),y0=y,noise=0.,mask=NOM)['X'])[0])
    return np.array(out)
def t_nres(a,sh,ns,p): L=rng_(a,sh,ns); return dict(seed=L,F=np.array(p.map(w_nres,[(s,a['o'],a['Ns']) for s in L],chunksize=1),np.float32))
def t_bits(a,sh,ns,p):
    import hashlib; L=rng_(a,sh,ns); return dict(seed=L,h=np.array([hashlib.sha256(b''.join([traj('genesis',s,0,a['o'])[0].tobytes()])).hexdigest() for s in L]))
def w_stress(a):
    """failures and bound violations for a law, two mutants and a crossover; JSON round trip; run-time morph between two laws of equal size"""
    s,o=a; P=prior(o); g=genome2(s,P); k=np.random.default_rng([s,9]); L_=[g]
    for _ in range(2): L_.append(mutate(L_[-1],k)[0])
    L_.append(crossover(L_[-1],genome2(s+10**6,P),k)); out=[]
    for z in L_:
        if z.get('sig'): z['sig']=[max(1,min(z['N']-1,(z['sig']*6)[i])) for i in range(z['K'])]
        c=compile_g(z); r=simulate(z,T=120,Ttr=20,seed=s,comp=c,y0=start(z,s,c)); out+=[r['bad'],r['rmax']/max(rho_bound_t(z,20.),1e-9)]
    h=json_in(json_out(g)); a_=simulate(g,T=40,Ttr=0,seed=s,y0=start(g,s))['X']; b_=simulate(h,T=40,Ttr=0,seed=s,y0=start(h,s))['X']; return out+[np.array_equal(a_,b_,equal_nan=True)]
def t_stress(a,sh,ns,p): L=rng_(a,sh,ns); return dict(seed=L,Y=np.array(p.map(w_stress,[(s,a['o']) for s in L],chunksize=4),float))
if __name__=='__main__':
    a=json.loads(sys.argv[1]); sh,ns=int(sys.argv[2]),int(sys.argv[3]); t=time.time()
    if a.get('ref'): z=json.load(open(HERE+'/'+a['ref'])); a.update(z)
    with Pool(NC) as p: R=globals()['t_'+a['task']](a,sh,ns,p)
    np.savez_compressed(sys.argv[4],**{k:np.asarray(v) for k,v in R.items()}); print(a['id'],sh,ns,len(R['seed']),'%.0fs'%(time.time()-t),flush=True)
