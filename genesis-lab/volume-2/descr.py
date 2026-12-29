import numpy as np,ctypes,os
D=ctypes.CDLL(os.path.dirname(os.path.abspath(__file__))+'/geomlib.so')
FN=['log l2/l1','log l3/l1','r10','r50','r90','log kurt','skew']+['d%02d'%q for q in(5,25,50,75,95)]+['D2 .05-.15','D2 .15-.45','D2 .45-1.2','occ10','occ16','occ26']+['ang%d'%l for l in range(1,6)]+['b%d@%d'%(k,m) for m in(10,16,26) for k in range(3)]+['H1 total','H1 max','H1 entropy','H0 max','H0 mean','med log kappa','spread kappa','med log tau','spread tau','chirality','tangent max','tangent min','writhe','crossing']
CLOUD=np.arange(37); CURVE=np.arange(37,46)
def features(X,dgm=False):
    X=np.ascontiguousarray(X,np.float32); f=np.zeros(46); g=np.zeros(400); n=ctypes.c_int(0)
    p=lambda a:a.ctypes.data_as(ctypes.c_void_p); e=D.descr(p(X),X.shape[0],X.shape[1],p(f),p(g),ctypes.byref(n))
    if e: f[:]=np.nan
    return (f,g[:2*n.value].reshape(-1,2)) if dgm else f
