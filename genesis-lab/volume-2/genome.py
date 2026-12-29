"""GENESIS typed grammar, genomes, mutation, crossover, canonicalization, compilation to the C++ engine."""
import numpy as np, ctypes, json, math, os, hashlib
from collections import Counter
HERE=os.path.dirname(os.path.abspath(__file__)); L=ctypes.CDLL(HERE+'/engine.so')
I32=np.ctypeslib.ndpointer(np.int32,flags='C'); F64=np.ctypeslib.ndpointer(np.float64,flags='C'); VP=ctypes.c_void_p
L.g_sim.argtypes=[I32,F64,ctypes.c_int,ctypes.c_double,VP,ctypes.c_double,ctypes.c_long,ctypes.c_long,ctypes.c_int,ctypes.c_uint64,VP,F64,F64,ctypes.c_int,VP]
L.g_rhs.argtypes=[I32,F64,ctypes.c_int,ctypes.c_double,VP,F64,VP,ctypes.c_double,F64]
L.g_lyap.argtypes=[I32,F64,ctypes.c_int,VP,ctypes.c_double,ctypes.c_long,ctypes.c_long,ctypes.c_int,ctypes.c_int,ctypes.c_uint64,F64,VP]
L.g_dim.argtypes=[I32,F64]; L.g_fspec.restype=ctypes.c_double; L.g_fspec.argtypes=[ctypes.c_int,ctypes.c_double,ctypes.c_double]
L.g_eig.argtypes=[ctypes.c_int,F64,F64,F64]; L.g_basis.argtypes=[ctypes.c_int,F64,F64]
OP=dict(W=0,MEM=1,LAB=2,ETA=3,SPEC=10,MULT=11,JORD=20,LIE=21,CAYL=22,SAND=23,DCOM=24,NAMB=25,LINC=26,GATE=27,CAP=28,BLEND=29,
        INNER=40,ENTR=41,SKEW=42,CURV=43,BANDF=44,SIGM=45,PROD=46,SMIX=47,SHARE=48,CHIR=49,CLOCK=51)
# signature: (argument sorts, result sort).  M = Herm(N), S = R
SIG=dict(W=('','M'),MEM=('','M'),LAB=('','M'),ETA=('','M'),SPEC=('M','M'),MULT=('M','M'),JORD=('MM','M'),LIE=('MM','M'),CAYL=('MM','M'),SAND=('MM','M'),DCOM=('MM','M'),
  NAMB=('MMM','M'),LINC=('MM','M'),GATE=('SM','M'),CAP=('M','M'),BLEND=('SMM','M'),INNER=('MM','S'),ENTR=('M','S'),SKEW=('M','S'),CURV=('MM','S'),BANDF=('M','S'),SIGM=('S','S'),
  PROD=('SS','S'),SMIX=('SS','S'),SHARE=('','S'),CHIR=('MMM','S'),CLOCK=('','S'))
FAMILY=dict(W='state',MEM='memory (Volterra)',LAB='anisotropy',ETA='coloured noise',SPEC='spectral calculus',MULT='pseudodifferential',JORD='Jordan algebra',LIE='Lie algebra',CAYL='unitary transport',
  SAND='quadratic representation',DCOM='double commutator',NAMB='Nambu 3-bracket',LINC='linear',GATE='gating',CAP='normalization',BLEND='gating',INNER='correlation',ENTR='information',SKEW='spectral moment',
  CURV='curvature',BANDF='scale energy',SIGM='gating',PROD='gating',SMIX='gating',SHARE='competition',CHIR='chirality',CLOCK='nonautonomous')
SPECN=['tanh','sin','besselJ1','jacobi-sn','resolvent','hermite2','cos','gauss-odd']; EVEN={5,6}
MULTN=['heat','green','wavelet','riesz','lowpass']
COMM={'JORD','INNER','CURV'}
wM=dict(W=5,MEM=2,LAB=.8,ETA=.5,SPEC=3,MULT=2.5,JORD=2,LIE=3,CAYL=1.5,SAND=.8,DCOM=1.2,NAMB=1,LINC=2.5,GATE=1.5,BLEND=1)
wS=dict(INNER=2,ENTR=1.2,SKEW=1,CURV=1.5,BANDF=1.2,PROD=.6,SMIX=.8,SHARE=1.2,CHIR=1.2,CLOCK=.6)
MASKS=dict(TRANS=1,EXCH=2,TRI=4,PUMP=8,COMP=16,CUB=32,CAS=64,DEPH=128,DRIVE=256,MEM=512,PLAS=1024,SWIT=2048,NOISE=4096,LAB=8192,NONC=16384,DIFF=32768); ALL=262143; MASKS['TWIST']=65536; MASKS['BREATH']=131072; SLOTS=('H0','H1','S','Y','F','X','Br')
q4=lambda x: float('%.4g'%x)
def logu(r,a,b): return q4(math.exp(r.uniform(math.log(a),math.log(b))))
def params(r,op,K,nB):
    if op in('W','MEM','ETA'): return (int(r.integers(K)),0,0.,0.)
    if op=='LAB': return (int(r.integers(max(nB,1))),0,0.,0.)
    if op=='SPEC': return (0,int(r.integers(8)),logu(r,.5,3.5),q4(r.uniform(.3,.98)))
    if op=='MULT':
        f=int(r.integers(5)); return (0,f,{0:lambda:logu(r,.5,8),1:lambda:logu(r,1,30),2:lambda:logu(r,.1,1),3:lambda:q4(r.uniform(.2,1.5)),4:lambda:q4(r.uniform(.1,.8))}[f](),0.)
    if op=='CAYL': return (0,0,logu(r,.3,3),0.)
    if op in('LINC','SMIX'): return (0,0,q4(r.choice([-1,1])*r.uniform(.4,1.6)*(2 if op=='SMIX' else 1)),q4(r.choice([-1,1])*r.uniform(.4,1.6)*(2 if op=='SMIX' else 1)))
    if op=='ENTR': return (0,0,q4(r.uniform(.8,3)),0.)
    if op=='BANDF': return (0,int(r.integers(1,3)),0.,0.)
    if op=='SIGM': return (0,0,q4(r.choice([-1,1])*r.uniform(3,14)),q4(r.uniform(-.2,.6)))
    if op=='SHARE': return (int(r.integers(K)),0,q4(r.uniform(-4,4)),0.)
    if op=='CLOCK': return (0,0,logu(r,.03,2.5),q4(r.uniform(0,2*math.pi)))
    return (0,0,0.,0.)
# expression = (opname, (idx,variant,p,q), (children...))
def ckey(e):
    """commutant key: X and f(X) commute, so their Lie product is identically zero."""
    o,p,c=e
    if o in('SPEC','CAP'): return ckey(c[0])
    if o=='GATE': return ckey(c[1])
    if o=='JORD' and ckey(c[0])==ckey(c[1]): return ckey(c[0])
    if o=='SAND' and ckey(c[0])==ckey(c[1]): return ckey(c[0])
    if o=='LINC' and ckey(c[0])==ckey(c[1]): return ckey(c[0])
    if o=='BLEND' and ckey(c[1])==ckey(c[2]): return ckey(c[1])
    if o=='CAYL' and ckey(c[0])==ckey(c[1]): return ckey(c[1])
    return skey(e)
def skey(e,coef=True):
    o,p,c=e; ks=[skey(x,coef) for x in c]
    if o in COMM: ks.sort()
    q=p if coef else (p[0],p[1] if o in('SPEC','MULT','BANDF') else 0)
    return (o,q,tuple(ks))
def vacuous(e):
    """productions rejected because they are identically zero or identically trivial"""
    o,p,c=e
    if o in('LIE','CURV','DCOM'): return ckey(c[0])==ckey(c[1])
    if o=='CAYL': return ckey(c[0])==ckey(c[1])
    if o in('NAMB','CHIR'):
        k=[ckey(x) for x in c]; return len(set(k))<3 if o=='CHIR' else len({skey(x) for x in c})<3
    if o=='BLEND': return skey(c[1])==skey(c[2])
    if o=='MULT': return c[0][0]=='MULT' and c[0][1][1]==p[1]
    if o=='SPEC': return c[0][0]=='SPEC' and c[0][1][1]==p[1]
    if o=='CAP': return c[0][0]=='CAP'
    return False
class Spec:  # generator hyper-parameters (documented in the paper, Table: genome prior)
    depth=2; pN={2:.15,3:.35,4:.35,5:.15}; Kmin=2; Kmax=6; use=None
    pB=(.08,.42,.30,.20)      # number of anisotropy tensors B_k (0 = fully SU(2)-symmetric law)
    hier=False                # hierarchical prior: law-level latent scales shared by all cells
    pMyers=.6                 # share of active (chiral, energy-injecting) triads among all triads
    pAnchor=.75               # probability that a generator is anchored: H -> alpha H + beta B_k
    pYlab=.6; pY=.65; pNoise=.2; pF=.55; pFlab=.4; pH=.92; pH1=.35; ch=(.1,3.); mu=(.1,1.8)
class SpecV1(Spec): depth=3; pMyers=0.; pN={2:.12,3:.26,4:.36,5:.26}; pB=(.45,.35,.2,0.); pAnchor=0.; pYlab=0.; pY=.35; pNoise=None; pF=.6; pFlab=0.; pH=.88; pH1=.4; ch=(.05,1.2); mu=(-.2,1.6)
class SpecH(Spec):
    """hierarchical prior P3: every law draws shared latents (temperature, damping, coupling, density) and may own slow cells"""
    hier=True; thO=(.12,1.6); thC=(.25,2.5); thK=(.15,2.); dens=(.3,1.); pslow=.3; slow=(.03,.5)
def gen(r,sort,depth,K,nB,use):
    for _ in range(60):
        w=wM if sort=='M' else wS
        ops=[o for o in w if (use is None or o in use) and not(o=='LAB' and nB==0)]
        if depth<=0: ops=[o for o in ops if not SIG[o][0]] or (['W'] if sort=='M' else ['SHARE'])
        ws=np.array([w[o]*(1 if SIG[o][0] or depth<=0 else .55) for o in ops]); o=ops[r.choice(len(ops),p=ws/ws.sum())]
        ch=[]
        for s in SIG[o][0]:
            x=gen(r,s,depth-1,K,nB,use)
            if o in('GATE','BLEND','PROD') and s=='S': x=('SIGM',params(r,'SIGM',K,nB),(x,))
            ch.append(x)
        e=(o,params(r,o,K,nB),tuple(ch))
        if not vacuous(e): return e
    return ('W',(int(r.integers(K)),0,0.,0.),())
def leaves(e):
    if not e[2]: return [e]
    return [l for c in e[2] for l in leaves(c)]
def cells_in(e): return {l[1][0] for l in leaves(e) if l[0] in('W','MEM','SHARE')}
def gsig(r,depth,K,nB,use): return ('SIGM',params(r,'SIGM',K,nB),(gen(r,'S',depth,K,nB,use),))
def topology(r,K):
    k=r.choice(['ring','star','chain','modular','sparse','none']); E=[]
    if k=='ring' and K>2: E=[(i,(i+1)%K) for i in range(K)]
    elif k=='star': h=int(r.integers(K)); E=[(h,i) for i in range(K) if i!=h]
    elif k=='chain' or (k=='ring'): E=[(i,i+1) for i in range(K-1)]
    elif k=='modular': m=max(1,K//2); E=[(i,j) for i in range(K) for j in range(i+1,K) if (i<m)==(j<m)]+([(m-1,m)] if K>1 else [])
    elif k=='sparse': E=[(i,j) for i in range(K) for j in range(i+1,K) if r.random()<.35]
    return str(k),sorted(set(tuple(sorted(e)) for e in E))
def new_edge(r,a,b,K,nB,depth,use,mode=None):
    if r.random()<.5: a,b=b,a
    mode=int(r.random()<.28) if mode is None else mode; T=int(r.choice([0,1,2,3,4],p=[.25,.25,.1,.2,.2]))
    if T==2 and nB==0: T=3
    tc=int(r.integers(nB)) if T==2 else (int(r.choice([c for c in range(K) if c not in(a,b)])) if K>2 and T>=3 else 0)
    if T>=3 and K<=2: T=int(r.integers(2))
    return dict(a=int(a),b=int(b),mode=mode,T=0 if mode else T,tc=tc,g=gsig(r,depth-1,K,nB,use) if r.random()<.55 else None,k=logu(r,.08,1.2)*(1 if mode else r.choice([-1,1])),h=q4(r.uniform(-1,1)) if r.random()<.5 else 0.,e=logu(r,.02,.6),p=logu(r,.1,1))
def new_cell(r,a,K,nB,d,use,sp=Spec,noisy=None):
    H=lambda: next((e for e in (gen(r,'M',d,K,nB,use) for _ in range(40)) if ckey(e)!=('W',(a,0,0.,0.),())),None)
    LB=lambda: ('LAB',params(r,'LAB',K,nB),())
    def anchor(e,p):
        if e is None or nB==0 or r.random()>=p: return e
        x=('LINC',params(r,'LINC',K,nB),(e,LB())); return x if ckey(x)!=('W',(a,0,0.,0.),()) else e
    noisy=(r.random()<(sp.pNoise if sp.pNoise is not None else 1.)) if noisy is None else noisy
    c=dict(H0=anchor(H(),sp.pAnchor) if r.random()<sp.pH else None); c['H1']=anchor(H(),sp.pAnchor) if c['H0'] and r.random()<sp.pH1 else None; c['S']=gen(r,'S',max(d-1,1),K,nB,use) if c['H1'] else None
    c['Y']=(LB() if nB and r.random()<sp.pYlab else H()) if r.random()<sp.pY else None; c['F']=anchor(gen(r,'M',d,K,nB,use),sp.pFlab) if r.random()<sp.pF else None; c['mt']=int(r.choice([0,1,2],p=[.4,.32,.28]))
    c.update(om=logu(r,.5,4.5),mu=q4(r.uniform(*sp.mu)),nu=logu(r,.02,1.5),s=q4(r.uniform(.25,1.4)),ga=logu(r,.3,1.5),ch=logu(r,*sp.ch),be=logu(r,.1,1.5),tau=logu(r,.5,12),al=q4(r.uniform(.15,.9)),ze=logu(r,.02,.6) if noisy and r.random()<.4 else 0.,es=logu(r,.03,1.5)); return c
def lab(r,N):
    X=r.normal(size=(N,N))+1j*r.normal(size=(N,N)); X=(X+X.conj().T)/2; X-=np.trace(X)/N*np.eye(N)*.7; X/=np.sqrt(np.trace(X@X).real/N); return X
def new_genome(seed,sp=Spec):
    r=np.random.default_rng(seed); N=int(r.choice(list(sp.pN),p=list(sp.pN.values()))); K=int(r.integers(sp.Kmin,sp.Kmax+1)); nB=int(r.choice(4,p=sp.pB)); noisy=bool(sp.pNoise is None or r.random()<sp.pNoise); u=sp.use; d=sp.depth
    g=dict(seed=int(seed),N=N,K=K,nB=nB,labseed=int(r.integers(2**31))); g['cells']=[new_cell(r,a,K,nB,d,u,sp,noisy) for a in range(K)]
    k=r.choice(['none','symmetric','cyclic'],p=[.4,.3,.3]); rho=np.zeros((K,K))
    if k=='symmetric': rho=r.uniform(0,.8,(K,K)); rho=(rho+rho.T)/2*(r.random((K,K))<.6)
    if k=='cyclic':
        for a in range(K): rho[a,(a+1)%K]=r.uniform(1,2.4); rho[a,(a-1)%K]=r.uniform(0,.35)
    np.fill_diagonal(rho,0); g['rho']=[[q4(x) for x in row] for row in rho]; g['comp']=str(k)
    g['topo'],E=topology(r,K); g['edges']=[new_edge(r,a,b,K,nB,d,u) for a,b in E]; g['tri']=[]
    if K>=3:
        for _ in range(int(r.choice([0,1,2,3],p=[.35,.4,.17,.08]))): g['tri'].append(new_tri(r,K,sp.pMyers))
    g['tc']=logu(r,.2,8)
    if sp.hier: hierarchy(g,r,sp)
    return g
def hierarchy(g,r,sp):
    tO,tC,tK,de=logu(r,*sp.thO),logu(r,*sp.thC),logu(r,*sp.thK),r.uniform(*sp.dens); g['lat']=[tO,tC,tK,q4(de)]
    for a,c in enumerate(g['cells']):
        c['om']=q4(c['om']*tO); c['ch']=q4(c['ch']*tC); c['nu']=q4(c['nu']*tC)
        if a and r.random()>de: c['H1']=c['S']=None
        if a and r.random()>de: c['F']=None
        if a and r.random()>de: c['Y']=None
        if a and r.random()>de*1.3: c['H0']=c['H1']=c['S']=None
        if r.random()<sp.pslow:
            e=logu(r,*sp.slow)
            for n in('om','mu','ga','ch','nu','be'): c[n]=q4(c[n]*e)
    g['edges']=[dict(e,k=q4(e['k']*tK)) for i,e in enumerate(g['edges']) if i==0 or r.random()<de]
    for t in g['tri']: t['k']=[q4(t['k'][0]*tK),q4(t['k'][1]*tK),0.]if not t['my'] else [q4(x*g['cells'][a]['ga']) for x,a in zip(t['k'],t['v'])]; t['k'][2]=t['k'][2] if t['my'] else -(t['k'][0]+t['k'][1])
def new_tri(r,K,pM=None):
    pM=Spec.pMyers if pM is None else pM
    a,b,c=[int(x) for x in r.choice(K,3,replace=False)]
    if r.random()<pM: m=logu(r,.3,2.)*r.choice([-1,1]); return dict(v=[a,b,c],k=[q4(m*r.uniform(.6,1.4)) for _ in range(3)],my=1)
    k=r.normal(size=3); k-=k.mean(); k*=logu(r,.2,2)/np.abs(k).max(); k1,k2=q4(k[0]),q4(k[1]); return dict(v=[a,b,c],k=[k1,k2,-(k1+k2)],my=0)
def roots(g):
    out=[]
    for a,c in enumerate(g['cells']): out+=[((a,n),c[n]) for n in('H0','H1','S','Y','F') if c[n] is not None]
    out+=[(('e',i),e['g']) for i,e in enumerate(g['edges']) if e['g'] is not None]
    return out+[((a,n),c[n]) for n in('X','Br') for a,c in enumerate(g['cells']) if c.get(n) is not None]
def compile_g(g):
    """hash-consing: identical subexpressions are emitted once -> nonredundant expression graph"""
    K,N=g['K'],g['N']; tab={}; ins=[]
    def em(e):
        k=skey(e)
        if k in tab: return tab[k]
        o,p,c=e; ch=[em(x) for x in c]; ch=[p[0]]+[-1,-1] if not c else (ch+[-1,-1])[:3]
        ins.append((OP[o],*ch,p[1],p[2],p[3])); tab[k]=len(ins)-1; return tab[k]
    R={k:em(e) for k,e in roots(g)}; I=[]; D=[]
    for x in ins: I+=list(x[:5]); D+=list(x[5:])
    for a,c in enumerate(g['cells']):
        I+=[R.get((a,n),-1) for n in('H0','H1','S','Y','F')]+[c['mt']]; D+=[c['om'],c['mu'],c['nu'],c['s'],c['ga'],c['ch'],c['be'],c['tau'],c['al'],c['ze'],c['es']]
    D+=[x for row in g['rho'] for x in row]
    for i,e in enumerate(g['edges']): I+=[e['a'],e['b'],e['mode'],e['T'],e['tc'],R.get(('e',i),-1)]; D+=[e['k'],e['h'],e['e'],e['p']]
    for t in g['tri']: I+=t['v']; D+=t['k']
    D.append(g['tc']); r=np.random.default_rng(g['labseed'])
    for _ in range(g['nB']): X=lab(r,N); D+=list(X.real.ravel())+list(X.imag.ravel())
    if any(c.get('X') is not None for c in g['cells']):
        I.append(777)
        for a,c in enumerate(g['cells']): I+=[R.get((a,'X'),-1),c.get('tf',3)]; D+=[c.get('tw',0.),c.get('tp',1.)]
    if any(c.get('Br') is not None for c in g['cells']):
        I.append(778)
        for a,c in enumerate(g['cells']): I.append(R.get((a,'Br'),-1)); D.append(c.get('bh',0.))
    if any(c.get('lockp') for c in g['cells']): I.append(779); D+=[.5*c['om']*(c.get('lockp') or 0.) for c in g['cells']]  # rate of the lock, for the step rule only
    I+=[0,0,0]
    return np.array([N,K,len(ins),len(g['edges']),len(g['tri']),g['nB']]+I,np.int32),np.array(D,np.float64)
DT=.025
def ms_ptr(ms): return None if ms is None else np.asarray(ms,np.float64).ctypes.data_as(VP)
def simulate(g,T=400,Ttr=100,ev=2,seed=1,mask=ALL,noise=1.,ms=None,dt=DT,y0=None,full=False,comp=None,method=0):
    G,P=comp or compile_g(g); K,N=g['K'],g['N']; n=int(round(T/dt)); m=int(round(Ttr/dt)); nr=(n+ev-1)//ev; out=np.zeros((nr,K,3),np.float32); d=np.zeros(16); dim=L.g_dim(G,P); y=np.zeros(dim) if y0 is None else y0.copy()
    fl=np.zeros((nr,K,2,N,N),np.float32) if full else None; msa=None if ms is None else np.concatenate([np.asarray(ms,np.float64),np.ones(12)])[:12]
    bad=L.g_sim(G,P,mask,noise,None if msa is None else msa.ctypes.data_as(VP),dt,n,m,ev,seed,out.ctypes.data_as(VP),d,y,int(y0 is not None)+16*method,None if fl is None else fl.ctypes.data_as(VP))
    return dict(X=out,bad=bad,rmax=d[0],E=d[1],spec=d[3:3+N].copy(),y=y,W=(fl[:,:,0]+1j*fl[:,:,1]) if full else None,dim=dim)
def rhs(g,y,mask=ALL,eta=None,t=0.,ms=None,comp=None,noise=1.):
    G,P=comp or compile_g(g); dy=np.zeros_like(y); msa=None if ms is None else np.concatenate([np.asarray(ms,np.float64),np.ones(12)])[:12]; L.g_rhs(G,P,mask,noise,None if msa is None else msa.ctypes.data_as(VP),y,None if eta is None else eta.ctypes.data_as(VP),t,dy); return dy
def lyap(g,ne=8,Ttr=200,T=800,per=20,seed=1,mask=ALL,dt=DT,ms=None,series=False):
    G,P=compile_g(g); le=np.zeros(ne); nr=int(T/dt/per); s=np.zeros((nr,3)); msa=None if ms is None else np.concatenate([np.asarray(ms,np.float64),np.ones(12)])[:12]; bad=L.g_lyap(G,P,mask,None if msa is None else msa.ctypes.data_as(VP),dt,int(Ttr/dt),nr,per,ne,seed,le,s.ctypes.data_as(VP) if ne>=3 else None); return (le,bad,s) if series else (le,bad)
def bcoef(g):
    c=g['cells']; K=g['K']; return max(x['mu']+(x.get('bh',0.) if x.get('Br') is not None else 0.) for x in c), sum(abs(sum(t['k'])) for t in g['tri'])*2*math.sqrt(g['N'])/3**1.5, min(x['ga'] for x in c)/K, max((x['be'] if x['F'] is not None else 0) for x in c)*math.sqrt(K)
def rho_bound(g):
    """absorbing radius: largest root of mu r + k3 r^2 - a r^3 + b = 0 (Theorem: uniform dissipativity)"""
    mu,k3,a,b=bcoef(g); mu=max(mu,0); z=np.roots([-a,k3,mu,b]); z=z[np.abs(z.imag)<1e-9].real; return float(max(z.max(),0))
# ---- symmetry typing: group level (3: SU(N), 2: SU(2), 0: none) and parity under W->-W (+1,-1, 0=undefined)
def group(e):
    o,p,c=e; own=0 if o=='LAB' else 2 if o in('MULT','BANDF') else 3
    return min([own]+[group(x) for x in c])
def parity(e):
    o,p,c=e; q=[parity(x) for x in c]
    if o in('W','MEM'): return -1
    if o in('LAB','ETA','SHARE','CLOCK'): return 1
    if o=='SPEC': return 1 if (q[0]!=0 and p[1] in EVEN) else q[0]
    if o in('MULT','CAP','SKEW'): return q[0]
    if o in('JORD','LIE','INNER','PROD','GATE'): return q[0]*q[1]
    if o in('NAMB','CHIR'): return q[0]*q[1]*q[2]
    if o in('SAND','DCOM'): return q[1] if q[0] else 0
    if o=='CAYL': return q[1] if q[0]==1 else 0
    if o in('LINC','SMIX'): return q[0] if q[0]==q[1] else 0
    if o=='BLEND': return q[1] if q[0]==1 and q[1]==q[2] else 0
    if o=='CURV': return 1 if q[0]*q[1] else 0
    if o in('BANDF',): return 1 if q[0] else 0
    if o in('ENTR','SIGM'): return 1 if q[0]==1 else 0
    return 0
def symmetry(g):
    gl=min([2]+[group(e) for _,e in roots(g)]+[0 for e in g['edges'] if not e['mode'] and e['T']==2]); z=not g['tri']
    for k,e in roots(g):
        n=k[1] if k[0]!='e' else 'g'; s=parity(e); z&=(s==1 if n in('H0','H1','S','g','X','Br') else s!=0 if n=='Y' else s==-1)
    z&=all(e['mode'] or e['T']<3 for e in g['edges']); return gl,bool(z)
# ---- mutation / crossover
def sub_paths(e,p=()):
    out=[(p,SIG[e[0]][1])]
    for i,c in enumerate(e[2]): out+=sub_paths(c,p+(i,))
    return out
def get(e,p):
    for i in p: e=e[2][i]
    return e
def put(e,p,x):
    if not p: return x
    c=list(e[2]); c[p[0]]=put(c[p[0]],p[1:],x); return (e[0],e[1],tuple(c))
def allvac(e): return vacuous(e) or any(allvac(c) for c in e[2])
MUT=['breath','lock','twist','coef','replace','regrow','reindex','edge+','edge-','edgeT','tri+','tri-','mech','cell+','cell-','dimN','memory','comp']
def cp(g): return json_in(json_out(g))
def json_out(g): return json.dumps(g)
def tup(e): return None if e is None else (e[0],tuple([int(e[1][0]),int(e[1][1]),float(e[1][2]),float(e[1][3])]),tuple(tup(c) for c in e[2]))
def json_in(s):
    g=json.loads(s) if isinstance(s,str) else s
    for c in g['cells']:
        for n in SLOTS: c[n]=tup(c.get(n))
    for e in g['edges']: e['g']=tup(e['g'])
    return g
def mutate(g,r,kind=None,amp=.25,d=3):
    g=cp(g); K,nB=g['K'],g['nB']; kind=kind or str(r.choice(MUT)); rt=roots(g)
    def setroot(k,e):
        if k[0]=='e': g['edges'][k[1]]['g']=e
        else: g['cells'][k[0]][k[1]]=e
    if kind=='coef':
        for c in g['cells']:
            for n in('om','nu','ga','ch','be','tau','es','ze'): c[n]=q4(c[n]*math.exp(amp*r.normal()))
            c['mu']=q4(c['mu']+amp*r.normal()*.5); c['s']=q4(min(1.5,max(.2,c['s']+.2*amp*r.normal())))
        for c in g['cells']:
            if c.get('X') is not None: c['tw']=q4(c['tw']*math.exp(amp*r.normal())); c['tp']=q4(c['tp']*math.exp(.5*amp*r.normal()))
        for e in g['edges']: e['k']=q4(e['k']*math.exp(amp*r.normal()))
        def jig(e): return (e[0],(e[1][0],e[1][1],q4(e[1][2]*math.exp(amp*r.normal()*.6)),e[1][3]),tuple(jig(c) for c in e[2]))
        for k,e in rt: setroot(k,jig(e))
    elif kind in('replace','regrow','reindex'):
        if not rt: return g,kind,False
        k,e=rt[r.integers(len(rt))]; ps=sub_paths(e)
        if kind=='reindex': ps=[p for p in ps if get(e,p[0])[0] in('W','MEM','ETA','SHARE')]
        if kind=='replace': ps=[p for p in ps if get(e,p[0])[2] and get(e,p[0])[0]!='SIGM']
        if not ps: return g,kind,False
        p,s=ps[r.integers(len(ps))]; x=get(e,p)
        if kind=='reindex': y=(x[0],(int((x[1][0]+r.integers(1,K))%K),)+x[1][1:],())
        elif kind=='replace':
            alt=[o for o in SIG if SIG[o]==SIG[x[0]] and o!=x[0] and o!='CAP'] or [x[0]]; o=str(r.choice(alt)); y=(o,params(r,o,K,nB),x[2])
        else: y=gen(r,s,min(d,2),K,nB,None); y=('SIGM',params(r,'SIGM',K,nB),(y,)) if x[0]=='SIGM' else y
        z=put(e,p,y)
        if allvac(z) or (k[1] in('H0','H1','Y') and k[0]!='e' and ckey(z)==('W',(k[0],0,0.,0.),())): return g,kind,False
        setroot(k,z)
    elif kind=='edge+': a,b=r.choice(K,2,replace=False); g['edges'].append(new_edge(r,a,b,K,nB,d,None))
    elif kind=='edge-':
        if not g['edges']: return g,kind,False
        g['edges'].pop(int(r.integers(len(g['edges']))))
    elif kind=='edgeT':
        if not g['edges']: return g,kind,False
        i=int(r.integers(len(g['edges']))); e=g['edges'][i]; g['edges'][i]=new_edge(r,e['a'],e['b'],K,nB,d,None)
    elif kind=='tri+':
        if K<3: return g,kind,False
        t=new_tri(r,K)
        if t['my']: t['k']=[q4(x*g['cells'][a]['ga']) for x,a in zip(t['k'],t['v'])]  # chiral strength in units of the cell's own damping
        g['tri'].append(t)
    elif kind=='tri-':
        if not g['tri']: return g,kind,False
        g['tri'].pop(int(r.integers(len(g['tri']))))
    elif kind=='mech':
        a=int(r.integers(K)); c=g['cells'][a]; n=str(r.choice(['H0','Y','F','H1','ze'])); f=new_cell(r,a,K,nB,d,None)
        if n=='ze': c['ze']=0. if c['ze'] else logu(r,.02,.6)
        elif c[n] is not None: c[n]=None; 
        else:
            c[n]=gen(r,'M',d,K,nB,None)
            if ckey(c[n])==('W',(a,0,0.,0.),()): return g,kind,False
        if c['H0'] is None: c['H1']=None
        if c['H1'] is None: c['S']=None
        elif c['S'] is None: c['S']=gen(r,'S',d-1,K,nB,None)
    elif kind=='cell+':
        if K>=6: return g,kind,False
        g['K']=K+1; g['cells'].append(new_cell(r,K,K+1,nB,d,None)); g['rho']=[row+[q4(r.uniform(0,.8)) if g['comp']!='none' else 0.] for row in g['rho']]+[[q4(r.uniform(0,.8)) if g['comp']!='none' else 0. for _ in range(K)]+[0.]]; g['edges'].append(new_edge(r,K,int(r.integers(K)),K+1,nB,d,None))
    elif kind=='cell-':
        if K<=2: return g,kind,False
        z=int(r.integers(K)); g=drop_cell(g,z)
    elif kind=='dimN': g['N']=int(r.choice([n for n in(2,3,4,5) if n!=g['N']]))
    elif kind=='twist':
        c=g['cells'][int(r.integers(K))]
        if c.get('X') is not None: c['X']=None
        else: add_twist_cell(c,r,K,nB,g.get('lat',[1.])[0])
    elif kind=='breath':
        c=g['cells'][int(r.integers(K))]
        if c.get('Br') is not None: c['Br']=None
        else: add_breath_cell(g,int(r.integers(K)),r)
    elif kind=='lock':
        if not nB: return g,kind,False
        class Z: lock=1./K; mod=.6; quiet=True
        add_locks(g,Z,int(r.integers(2**31)))
    elif kind=='memory': c=g['cells'][int(r.integers(K))]; c['mt']=int(r.choice([m for m in(0,1,2) if m!=c['mt']])); c['tau']=logu(r,.5,12)
    elif kind=='comp':
        a,b=r.choice(K,2,replace=False); g['rho'][a][b]=0. if g['rho'][a][b] else q4(r.uniform(.2,2.4)); g['comp']='mutated'
    return g,kind,True
def remap(e,f):
    if e is None: return None
    p=(f(e[1][0]),)+tuple(e[1][1:]) if e[0] in('W','MEM','ETA','SHARE') else tuple(e[1]); return (e[0],p,tuple(remap(c,f) for c in e[2]))
def fix(g):
    """re-type after index surgery: drop any root that became vacuous"""
    for a,c in enumerate(g['cells']):
        for n in SLOTS:
            if c.get(n) is not None and (allvac(c[n]) or (n in('H0','H1','Y') and ckey(c[n])==('W',(a,0,0.,0.),()))): c[n]=None
        if c['H0'] is None and c['H1'] is not None: c['H0'],c['H1']=c['H1'],None
        if c['H1'] is None or c['S'] is None: c['H1']=c['S']=None
    for e in g['edges']:
        if e['g'] is not None and allvac(e['g']): e['g']=None
    return g
def drop_cell(g,z):
    K=g['K']; f=lambda i:(i if i<z else i-1)%(K-1); g['K']=K-1; g['cells'].pop(z)
    for c in g['cells']:
        for n in SLOTS: c[n]=remap(c.get(n),f)
    g['rho']=[[x for j,x in enumerate(row) if j!=z] for i,row in enumerate(g['rho']) if i!=z]; E=[]
    for e in g['edges']:
        if z in(e['a'],e['b']): continue
        e['a'],e['b']=f(e['a']),f(e['b']); e['g']=remap(e['g'],f)
        if e['T']>=3:
            e['tc']=f(e['tc'])
            if e['tc'] in(e['a'],e['b']): e['T']=0
        E.append(e)
    g['edges']=E; g['tri']=[dict(v=[f(i) for i in t['v']],k=t['k'],my=t.get('my',0)) for t in g['tri'] if z not in t['v']]; return fix(g)
def crossover(a,b,r):
    """cell-wise recombination; indices are re-typed modulo the child's K"""
    a,b=cp(a),cp(b); g=cp(a); K=g['K']; f=lambda i:i%K; take=r.random(K)<.5
    for i in range(K):
        if take[i]:
            c=b['cells'][i%b['K']]
            for n in SLOTS: c[n]=remap(c.get(n),f)
            for t in g['tri']:
                if t.get('my'): t['k']=[q4(x*c['ga']/g['cells'][i]['ga']) if v==i else x for x,v in zip(t['k'],t['v'])]
            g['cells'][i]=json.loads(json.dumps(c))
    if r.random()<.5: g['edges']=[dict(e,a=e['a']%K,b=e['b']%K,tc=e['tc']%(K if e['T']>=3 else max(1,g['nB'])),g=remap(e['g'],f)) for e in b['edges'] if e['a']%K!=e['b']%K]
    for e in g['edges']:
        if not e['mode'] and ((e['T']>=3 and e['tc'] in(e['a'],e['b'])) or (e['T']==2 and g['nB']==0)): e['T']=0
    g=json_in(json.dumps(g))
    if g['nB']==0:
        kill=lambda e:None if e is None or any(l[0]=='LAB' for l in leaves(e)) else e
        for c in g['cells']:
            for n in SLOTS: c[n]=kill(c.get(n))
        for e in g['edges']: e['g']=kill(e['g'])
    else:
        def fl(e): return None if e is None else (e[0],((e[1][0]%g['nB'],)+tuple(e[1][1:])) if e[0]=='LAB' else e[1],tuple(fl(c) for c in e[2]))
        for c in g['cells']:
            for n in SLOTS: c[n]=fl(c.get(n))
        for e in g['edges']: e['g']=fl(e['g'])
    return fix(g)
# ---- structure-only fingerprint and distance (coefficients ignored)
def bag(g):
    B=Counter()
    def w(e,par):
        o=e[0]+(str(e[1][1]) if o_in(e) else ''); B[par+'>'+o]+=1
        for c in e[2]: w(c,o)
    for k,e in roots(g): w(e,'edge' if k[0]=='e' else k[1])
    for e in g['edges']: B['E%d%d'%(e['mode'],e['T'])]+=1
    B['tri']+=len(g['tri']); B['myers']+=sum(t.get('my',0) for t in g['tri']); B['N%d'%g['N']]+=2; B['K']+=g['K']; B['comp:'+g['comp']]+=1
    for c in g['cells']: B['mt%d'%c['mt']]+=1; B['noise']+=c['ze']>0
    return +B
def o_in(e): return e[0] in('SPEC','MULT','BANDF')
def sdist(a,b):
    A,B=(x if isinstance(x,Counter) else bag(x) for x in(a,b)); k=set(A)|set(B); return 1-sum(min(A[x],B[x]) for x in k)/sum(max(A[x],B[x]) for x in k)
def shash(g):
    s=[g['N'],g['K'],g['nB'],g['topo'] if 0 else '',[[(n,skey(c[n],False)) if c.get(n) else None for n in SLOTS]+[c['mt'],c['ze']>0] for c in g['cells']],sorted((e['a'],e['b'],e['mode'],e['T'],e['tc'],skey(e['g'],False) if e['g'] else None) for e in g['edges']) if not any(e['g'] for e in g['edges']) else [(e['a'],e['b'],e['mode'],e['T'],e['tc'],skey(e['g'],False) if e['g'] else None) for e in g['edges']],sorted(tuple(t['v']) for t in g['tri']),[[x>0 for x in row] for row in g['rho']]]
    return hashlib.sha256(repr(s).encode()).hexdigest()[:20]
def rho_bound_t(g,t):
    """finite-time bound from arbitrary (even infinite) initial data: r' = mu r + k3 r^2 - a r^3 + b, r(0)=inf"""
    mu,k3,a,b=bcoef(g); s=1e-5; r=1/math.sqrt(2*a*s)*1.05+k3/a+b*s; f=lambda r:mu*r+k3*r*r-a*r**3+b
    while s<t and abs(f(r))>1e-10*max(r,1e-12):
        h=min(t-s,.25/(abs(mu)+2*k3*r+3*a*r*r+1e-9),.5); k1=f(r);k2=f(r+h*k1/2);k3_=f(r+h*k2/2);k4=f(r+h*k3_); r+=h/6*(k1+2*k2+2*k3_+k4); s+=h
    return r

# ======================= Volume II =======================
def add_twist_cell(c,r,K,nB,scale=1.):
    """scale twist: axis expression X, strength tw, symbol sigma (family tf in {heat,wavelet,riesz}, parameter tp)"""
    e=gen(r,'M',1,K,nB,None)
    if nB and r.random()<.6: e=('LINC',params(r,'LINC',K,nB),(e,('LAB',params(r,'LAB',K,nB),())))
    f=int(r.choice([0,2,3],p=[.3,.3,.4])); c['X']=e; c['tf']=f; c['tw']=logu(r,.3,4.); c['tp']={0:lambda:logu(r,1,8),2:lambda:logu(r,.15,.9),3:lambda:q4(r.uniform(.4,2.5))}[f]()
def quiet_expr(e):
    if e is None: return None
    if e[0]=='ETA': return ('MEM',e[1],())
    return (e[0],e[1],tuple(quiet_expr(c) for c in e[2]))
def has_noise(g): return any(l[0]=='ETA' for _,e in roots(g) for l in leaves(e)) or any(c['ze']>0 for c in g['cells'])
class V2(SpecH):
    """options of the Volume II prior; all off = Volume I"""
    twist=0.; quiet=False; sig=False; twK=False
def genome2(seed,sp=V2):
    """Volume I law of the same seed, plus Volume II features drawn from an independent stream"""
    g=new_genome(seed,sp); r=np.random.default_rng([seed,2]); K,nB=g['K'],g['nB']
    if sp.quiet and not any(c['ze']>0 for c in g['cells']):
        for c in g['cells']:
            for n in('H0','H1','S','Y','F'): c[n]=quiet_expr(c[n])
        for e in g['edges']: e['g']=quiet_expr(e['g'])
        g=fix(g)
    if sp.twist>0:
        tO=g['lat'][0]
        for c in g['cells']:
            if r.random()<sp.twist: add_twist_cell(c,r,K,nB); c['tw']=q4(c['tw']*tO)
    if sp.sig: g['sig']=[int(r.integers(1,g['N'])) for _ in range(K)]
    return g
def start(g,seed,comp=None):
    """initial state: GUE as in Volume I; if the genome carries signatures, eigenvalue signs are set accordingly"""
    G,P=comp or compile_g(g); y=simulate(g,T=0,Ttr=0,seed=seed,comp=(G,P))['y']; K,N=g['K'],g['N']; m=2*N*N
    if g.get('sig'):
        for a in range(K):
            W=y[a*m:a*m+N*N].reshape(N,N)+1j*y[a*m+N*N:(a+1)*m].reshape(N,N); w,V=np.linalg.eigh(W); w=np.abs(w); o=np.argsort(-w); sg=-np.ones(N); sg[o[:0]]=1; sg[np.arange(N)<g['sig'][a]]=1; W=(V*(w*sg))@V.conj().T; b=np.concatenate([W.real.ravel(),W.imag.ravel()]); y[a*m:(a+1)*m]=b
            if g['cells'][a]['mt']:
                for j in range(4): y[K*m+(a*4+j)*m:K*m+(a*4+j+1)*m]=b
    return y
# ---- latitude lock: Theta gets i[G,W_a] with G = sum_i tanh(p(cor(W_a,C_i)-q_i)/2) C_i, C_i commuting functions of one tensor B.
# Isospectral descent of Phi = sum_i phi_i(<C_i,W>): it selects one orbit out of the family that plain precession leaves neutral.
def lock_expr(a,k,qs,ps,mods=None):
    B=('LAB',(k,0,0.,0.),()); W=('W',(a,0,0.,0.),()); C=[B,('JORD',(0,0,0.,0.),(B,B)),('SPEC',(0,1,1.3,.5),(B,))]; G=None
    for i,(q,p) in enumerate(zip(qs,ps)):
        s=('INNER',(0,0,0.,0.),(W,C[i]))
        if mods and mods[i] is not None: s=('SMIX',(0,0,1.,q4(mods[i][0])),(s,mods[i][1]))
        g=('LINC',(0,0,2.,-1.),(('GATE',(0,0,0.,0.),(('SIGM',(0,0,q4(p),q4(q)),(s,)),C[i])),C[i])); G=g if G is None else ('LINC',(0,0,1.,1.),(G,g))
    return ('LIE',(0,0,0.,0.),(G,W))
def add_locks(g,sp,seed):
    r=np.random.default_rng([seed,3]); K,N=g['K'],g['N']
    if not g['nB']: return g
    for a,c in enumerate(g['cells']):
        if r.random()>=sp.lock: continue
        k=int(r.integers(g['nB'])); n=min(N-1,3); mods=[None]*n
        for i in range(n):
            if r.random()<sp.mod: 
                o=[b for b in range(K) if b!=a]; m=gen(r,'S',1,K,g['nB'],None if not sp.quiet else set(SIG)-{'ETA'}); mods[i]=(r.choice([-1,1])*math.exp(r.uniform(math.log(.1),math.log(getattr(sp,'modmax',.8)))),m)
        ps=[math.exp(r.uniform(math.log(4),math.log(30))) for _ in range(n)]; c['lockp']=q4(max(ps)); e=lock_expr(a,k,[r.uniform(-.45,.45) for _ in range(n)],ps,mods); st=q4(math.exp(r.uniform(math.log(.5),math.log(3)))); B=('LAB',(k,0,0.,0.),())
        h=c['H0']; base=('LINC',(0,0,q4(r.choice([-1,1])*r.uniform(.5,1.6)),st),(B,e)); c['H0']=base if h is None else ('LINC',(0,0,q4(r.uniform(.1,.7)),1.),(h,base))
    return g
def add_breath_cell(g,a,r,hmax=2.5):
    """breathing pump: signal = tanh mix of one own-phase signal and one signal from elsewhere (cell, clock)"""
    K,nB=g['K'],g['nB']; c=g['cells'][a]; W=('W',(a,0,0.,0.),()); own=('INNER',(0,0,0.,0.),(W,('LAB',params(r,'LAB',K,nB),()) if nB else ('W',(int((a+1)%K),0,0.,0.),())))
    b=int((a+r.integers(1,K))%K); oth=('CLOCK',(0,0,logu(r,.03,1.2),q4(r.uniform(0,2*math.pi))),()) if r.random()<.5 else ('INNER',(0,0,0.,0.),(('W',(b,0,0.,0.),()),('LAB',params(r,'LAB',K,nB),()) if nB else W)) if r.random()<.5 else ('SHARE',(b,0,q4(r.uniform(-4,4)),0.),())
    c['Br']=('SMIX',(0,0,q4(r.choice([-1,1])*r.uniform(.3,2.)),q4(r.choice([-1,1])*r.uniform(.3,2.))),(own,oth)); c['bh']=q4(c['ga']*math.exp(r.uniform(math.log(.4),math.log(hmax))))
def add_breath(g,sp,seed):
    r=np.random.default_rng([seed,5])
    for a in range(g['K']):
        if r.random()<sp.breath: add_breath_cell(g,a,r)
    return g
V2.lock=0.; V2.mod=0.; V2.breath=0.; V2.modmax=.8
_g2=genome2
def genome2(seed,sp=V2):
    g=_g2(seed,sp); g=add_locks(g,sp,seed) if sp.lock>0 else g; return add_breath(g,sp,seed) if sp.breath>0 else g
