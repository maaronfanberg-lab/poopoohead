"""All GENESIS experiments. usage: python3 experiments.py STAGE . Seeds are disjoint from the pilot seeds (<40000)."""
from cmp import *; from membrane import field,radius,grid; import scipy.special
SP=SpecH; OUT='results/'; os.makedirs(OUT,exist_ok=True)
def x_main(s):
    g=new_genome(s,SP); c=compile_g(g); r=run(g,comp=c); bd=rho_bound_t(g,TR); ok=r[47]<=bd*(1+1e-6); gl,z=symmetry(g)
    return np.concatenate([r,[ok,bd,g['N'],g['K'],g['nB'],c[0][2],len(g['edges']),len(g['tri']),sum(t['my'] for t in g['tri']),gl,z,sum(x['mt']>0 for x in g['cells']),any(x['ze']>0 for x in g['cells'])]+g['lat']]),shash(g)
def st_main(p,n=10000):
    A=[];H=[];t=time.time()
    for i,(r,h) in enumerate(p.imap(x_main,range(10**6,10**6+n),chunksize=10)):
        A.append(r);H.append(h)
        if i%250==249: np.savez(OUT+'main.npz',R=np.array(A),H=np.array(H)); print(i+1,'%.0fs'%(time.time()-t),'bad',int(np.array(A)[:,46].sum()),'viol',int((np.array(A)[:,54]==0).sum()),'live %.3f'%np.array(A)[:,50].mean(),flush=True)
def st_cmp(p,G=300,m=4):
    D={};L={}
    A,l=collect(p,'genesis',G,m,2*10**6,SP); L['GENESIS']=l
    for i,q in enumerate(('GENESIS all strands','GENESIS 1 strand','GENESIS 3 strands')): D[q]=A[:,:,i]
    A,l=collect(p,'omef',G,m,100000); L['OMEF']=l; D['OMEF readout']=A[:,:,0]; D['OMEF 3 strands']=A[:,:,1]; print(L,flush=True)
    for k,q in(('g_zoo','Classical chaos'),('g_osc','Oscillator networks'),('g_rnn','Random nets'),('g_four','Fourier curves')): A,l=collect(p,k,G,m,100000); L[q]=l; D[q]=A[:,:,0]; print(q,l,len(A),flush=True)
    np.savez(OUT+'cmp.npz',**D); json.dump(L,open(OUT+'cmp_live.json','w'))
ABL={'full':ALL}; ABL.update({'-'+k:ALL&~MASKS[k] for k in('TRANS','EXCH','DIFF','TRI','PUMP','COMP','CAS','DEPH','DRIVE','MEM','PLAS','SWIT','NOISE','LAB','NONC')}); ABL.update({'-TRANS-TRI':ALL&~1&~4,'-EXCH-TRI':ALL&~2&~4,'-DEPH-LAB':ALL&~128&~8192,'-MEM-PLAS':ALL&~512&~1024,'-EXCH-DIFF':ALL&~2&~32768})
def init_y(g,c,seed): return simulate(g,T=0,Ttr=0,seed=seed,comp=c)['y']
def x_abl(s):
    g=new_genome(s,SP); c=compile_g(g); y=init_y(g,c,s); b=run(g,seed=s,y0=y,comp=c)
    if not b[50]: return None
    r=np.random.default_rng(s); q=run(g,seed=s,y0=y*(1+1e-4*r.normal()),comp=c); return np.array([b,q]+[run(g,seed=s,y0=y,comp=c,mask=M) for k,M in ABL.items() if k!='full'])
def st_abl(p,n=230): np.savez(OUT+'abl.npz',R=np.array([x for x in p.map(x_abl,range(3*10**6,3*10**6+n),chunksize=2) if x is not None]),names=np.array(['full','floor']+[k for k in ABL if k!='full']))
def x_lyap(s):
    g=new_genome(s,SP); le,bad,ser=lyap(g,ne=10,Ttr=100,T=300,seed=s,series=True); h=len(ser)//2; l2,b2=lyap(g,ne=1,Ttr=100,T=300,seed=s,mask=ALL&~MASKS['NONC']); r=simulate(g,T=240,Ttr=100,noise=0.,mask=ALL&~MASKS['NOISE'],seed=s); a,b=meta(r['X'])
    f=features(r['X']) if b>.01 else np.full(46,np.nan); return np.concatenate([le,[bad,ser[:h,0].mean(),ser[h:,0].mean(),l2[0],b,g['N'],g['K'],r['dim'],s],f])
def st_lyap(p,n=300): np.save(OUT+'lyap.npy',np.array(p.map(x_lyap,range(4*10**6,4*10**6+n),chunksize=2)))
def avg_expr(r,m,K,nB):
    e=None
    for i in range(m):
        x=('CAP',(0,0,0.,0.),(gen(r,'M',2,K,nB,None),)); e=x if e is None else ('LINC',(0,0,q4(math.sqrt(i/(i+1))),q4(math.sqrt(1/(i+1)))),(e,x))
    return e
def hom_genome(s,m):
    class Q(SpecH): pN={3:1.}; Kmin=4; Kmax=4; pB=(0,1.,0,0); pNoise=0.
    g=new_genome(s,Q); r=np.random.default_rng([s,m]); 
    for a,c in enumerate(g['cells']): c['H0']=avg_expr(r,m,4,1); c['H1']=c['S']=None; c['F']=avg_expr(r,m,4,1); c['Y']=None
    return g
def x_hom(a): 
    s,m=a; g=hom_genome(s,m); c=compile_g(g); return np.stack([run(g,seed=s*10+j,comp=c)[:51] for j in range(3)])
def st_hom(p,G=110):
    R={str(m):np.array(p.map(x_hom,[(s,m) for s in range(5*10**6,5*10**6+G)],chunksize=4)) for m in(1,2,4,8,16)}; np.savez(OUT+'hom.npz',**R)
def live_seeds(p,s0,n): 
    out=[];s=s0
    while len(out)<n: v=list(range(s,s+32)); R=p.map(x_livec,v); out+=[a for a,b in zip(v,R) if b]; s+=32
    return out[:n]
def x_livec(s): return bool(run(new_genome(s,SP),seed=s)[50])
def x_ms(a): s,ms,sd=a; g=new_genome(s,SP); return run(g,seed=sd,ms=ms)[:46]
MSN=['transport','exchange','triads','pump','diffusion','dephasing','drive','memory time','noise','competition']
def st_sobol(p,nl=8,n=32):
    from scipy.stats import qmc
    L=live_seeds(p,6*10**6,nl); out=[]
    for s in L:
        u=qmc.Sobol(22,seed=int(s)).random(n); A,B=u[:,:11],u[:,11:]; rows=[A,B]
        for i in range(11): C=A.copy(); C[:,i]=B[:,i]; rows.append(C)
        X=np.concatenate(rows); J=[(s,np.exp((x[:10]-.5)*2*np.log(3)),int(1+x[10]*1e6)) for x in X]; out.append(np.array(p.map(x_ms,J,chunksize=8)).reshape(13,n,46)); print(s,flush=True)
    np.savez(OUT+'sobol.npz',Y=np.array(out),seeds=np.array(L))
def eff_params(g):
    """indices in the flat coefficient vector that are live (used by the law) and non-zero"""
    G,P=compile_g(g); nI=G[2]; idx=[]; 
    for k in range(nI): idx+=[i for i in(2*k,2*k+1) if P[i]!=0 and G[6+5*k] in(10,11,22,26,41,45,47,48,51)]
    o=2*nI
    for a,c in enumerate(g['cells']): idx+=[o+i for i,u in enumerate([c['H0'] is not None,1,1,1,1,c['Y'] is not None,c['F'] is not None,c['mt']>0,c['mt']==2,c['ze']>0,c['S'] is not None]) if u and P[o+i]!=0]; o+=11
    idx+=[o+i for i in range(g['K']**2) if P[o+i]!=0]; o+=g['K']**2
    for e in g['edges']: idx+=[o+i for i in((0,1,2,3) if e['T']==1 and not e['mode'] else (0,1,2)) if P[o+i]!=0]; o+=4
    idx+=list(range(o,o+3*len(g['tri']))); o+=3*len(g['tri']); return G,P,idx+([o] if any(c['ze']>0 for c in g['cells']) else [])
def x_jac(a):
    s,i,f,k=a; g=new_genome(s,SP); G,P,ix=eff_params(g); P=P.copy(); y=init_y(g,(G,P),s)
    if i>=0: P[i]*=f
    else: y=y*(1+1e-3*np.random.default_rng([s,k]).normal(size=len(y))); 
    return run(g,seed=s,comp=(G,P),y0=y)[:46]
def st_jac(p,nl=14):
    L=live_seeds(p,7*10**6,nl); D={}
    for s in L:
        ix=eff_params(new_genome(s,SP))[2]; J=[(s,i,f,0) for i in ix for f in(1.1,1/1.1)]+[(s,-1,1.,k) for k in range(2*len(ix))]; Y=np.array(p.map(x_jac,J,chunksize=4)); D[str(s)]=Y.reshape(2,len(ix),2,46); print(s,len(ix),flush=True); np.savez(OUT+'jac.npz',**D)
def x_mut(a):
    s,k=a; g=new_genome(s,SP); y=init_y(g,compile_g(g),s); r=np.random.default_rng([s,k]); b=run(g,seed=s)
    if not b[50]: return None
    out=[]
    for j in range(k):
        kind=MUT[(s+j*7)%len(MUT)] if j else 'coef'; h,kd,ok=mutate(g,r,kind); q=run(h,seed=s) if ok else np.full(54,np.nan); out.append((kind,ok,sdist(g,h) if ok else np.nan,b,q))
    f=run(g,seed=s,y0=y*(1+1e-4),); out.append(('floor',True,0.,b,f)); q=run(g,seed=s+77); out.append(('reseed',True,0.,b,q))
    h=crossover(g,new_genome(s+50000,SP),r); out.append(('crossover',True,sdist(g,h),b,run(h,seed=s))); return out
def st_mut(p,n=330):
    R=[y for x in p.map(x_mut,[(s,5) for s in range(8*10**6,8*10**6+n)],chunksize=4) if x is not None for y in x]; np.savez(OUT+'mut.npz',kind=np.array([r[0] for r in R]),ok=np.array([r[1] for r in R]),sd=np.array([r[2] for r in R]),a=np.array([r[3] for r in R]),b=np.array([r[4] for r in R]))
def x_ev(s): return run(json_in(s),seed=1)
def st_evo(p,gen_=30,pop=48):
    M=np.load(OUT+'main.npz')['R']; F=M[M[:,50]>0][:,:46]; mu,sc=scaler([F]); r=np.random.default_rng(99); P=[new_genome(9*10**6+i,SP) for i in range(pop)]; AF=[];AG=[];PF=None;log=[]; ev=0
    for t in range(gen_+1):
        R=np.array(p.map(x_ev,[json_out(g) for g in P],chunksize=3)); ev+=len(P); lv_=R[:,50]>0; Z=zs(R[:,:46],mu,sc); C=[(g,z) for g,z,l in zip(P,Z,lv_) if l]; log.append((ev,lv_.mean(),R[:,46].sum())); AG+=[json_out(g) for g,_ in C]; AF+=[z for _,z in C]
        X=np.array(AF); d=np.sqrt(pdist2(X)); d.sort(1); nov=d[:,1:11].mean(1); top=np.argsort(-nov)[:pop]; Q=[]
        while len(Q)<pop:
            u=r.random(); a=json_in(AG[top[r.integers(len(top))]])
            if u<.15: g=new_genome(int(9*10**6+10**5+t*1000+len(Q)),SP)
            elif u<.4: g=crossover(a,json_in(AG[top[r.integers(len(top))]]),r)
            else:
                g=a
                for _ in range(int(r.integers(1,4))): g,_,_=mutate(g,r)
            if g['K']>=2 and roots(g): Q.append(g)
        P=Q; print(t,ev,len(AF),'live %.2f'%lv_.mean(),flush=True)
    np.savez(OUT+'evo.npz',F=np.array(AF),G=np.array(AG),log=np.array(log),mu=mu,sc=sc)
def x_conv(s):
    g=new_genome(s,SP); c=compile_g(g); y=init_y(g,c,s); o=[]
    k=dict(T=4.,Ttr=0,noise=0.,mask=ALL&~MASKS['NOISE'],y0=y,comp=c); n_=g['K']*2*g['N']**2
    ref=simulate(g,dt=.4/512,ev=512,**k)['y'][:n_]; o=[np.abs(simulate(g,dt=.4/q,ev=q,**k)['y'][:n_]-ref).max() for q in(8,16,32,64)]
    f=[run(g,seed=s,y0=y,comp=c,dt=d,ev=int(round(.05/d))) for d in(.025,.0125)]+[run(g,seed=s+1,comp=c)]; return np.concatenate([o,*[q[:46] for q in f],[f[0][50]]])
def st_conv(p,n=90): np.save(OUT+'conv.npy',np.array(p.map(x_conv,range(11*10**6,11*10**6+n),chunksize=3)))
import ctypes as ct
def x_mem(s):
    from scipy.ndimage import label
    class Q(SpecH): Kmin=3; pN={3:.45,4:.4,5:.15}
    g=new_genome(s,Q); t=sorted(g['tri'],key=lambda t:-t['my']); v=t[0]['v'] if t else [0,1,2]; my=t[0]['my'] if t else -1; r=simulate(g,T=60,Ttr=120,ev=8,full=True); 
    if r['bad']: return [s,my]+[np.nan]*26
    W=r['W'][:,v].astype(complex); o=[]; n_=30
    for i in np.linspace(0,len(W)-1,5).astype(int):
        A=W[i]; A=A-np.einsum('kii->k',A)[:,None,None]/A.shape[-1]*np.eye(A.shape[-1]); R=radius(A)
        if R<1e-3: o+=[0,0,0,0,0]; continue
        pts,_=grid(R*.8,n_); lm,ix=field(A,pts); B=(ix!=0).reshape(n_,n_,n_); lab,nc=label(B); chi=None; b=betti3(np.pad(B,1)); o+=[np.abs(ix).max(),b[0],b[1],b[2],B.mean()]
    return [s,my]+o+[g['N']]
def betti3(B):
    from scipy.ndimage import label
    b0=label(B,np.ones((3,3,3)))[1]; b2=label(~B)[1]-1; m=2*np.array(B.shape)+1; C=np.zeros(m,bool); x,y,z=np.nonzero(B)
    for a in range(3):
        for d in range(3):
            for e in range(3): C[2*x+a,2*y+d,2*z+e]=1
    i,j,k=np.nonzero(C); chi=(1-2*((i%2+j%2+k%2)%2)).sum(); return b0,b0+b2-chi,b2
def st_mem(p,n=200): np.save(OUT+'mem.npy',np.array([np.array(x+[np.nan]*(28-len(x)),float) for x in p.map(x_mem,range(12*10**6,12*10**6+n),chunksize=4)]))
def x_iso(a):
    s,want=a; g=new_genome(s,SP); 
    if (symmetry(g)[0]==2)!=want: return None
    r=simulate(g,T=3200,Ttr=80,seed=s,ev=8); X=r['X'].astype(float); k=int(np.argmax(X.var(0).sum(-1))); X=X[:,k]; n_=len(X)
    if X[n_//2:].std()<.02: return None
    o=[]
    for f in(1/32,1/8,1/2,1.): Y=X[:int(n_*f)]; w=np.linalg.eigvalsh(np.cov(Y.T)); o+=[w[0]/w[2],np.linalg.norm(Y.mean(0))/np.sqrt(np.trace(np.cov(Y.T))+(Y.mean(0)**2).sum())]
    le=lyap(g,ne=1,Ttr=100,T=200,seed=s)[0][0]; return [s,want,any(c['ze']>0 for c in g['cells']),le]+o
def st_iso(p,n=90):
    out=[]
    for want,s0 in((True,14*10**6),(False,15*10**6)):
        got=[];s=s0
        while len(got)<n: b=2400 if want else 200; c=list(range(s,s+b)); s+=b; c=[q for q,k in zip(c,p.map(is_sym,c,chunksize=50)) if k==want][:int((n-len(got))*1.5)+4]; got+=[x for x in p.map(x_iso,[(q,want) for q in c],chunksize=2) if x]
        out+=got[:n]; print(want,len(got),flush=True)
    np.save(OUT+'iso.npy',np.array(out,float))
def is_sym(s): return symmetry(new_genome(s,SP))[0]==2
if __name__=='__main__':
    kw={k:int(v) for k,v in(x.split('=') for x in sys.argv[2:])}
    with Pool(2) as p:
        for st in sys.argv[1].split(','): t=time.time(); globals()['st_'+st](p,**kw); print('STAGE',st,'done %.0fs'%(time.time()-t),flush=True)
