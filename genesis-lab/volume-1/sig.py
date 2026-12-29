"""Falsification test of the skeleton theorem: does the eigenvalue signature of a law's cells separate its geometries?"""
from experiments import *
def sigs(y,K,N): return tuple(int((np.linalg.eigvalsh(y[2*N*N*a:2*N*N*a+N*N].reshape(N,N)+1j*y[2*N*N*a+N*N:2*N*N*(a+1)].reshape(N,N))>0).sum()) for a in range(K))
def x_sig(s):
    g=new_genome(s,SP); c=compile_g(g); K,N=g['K'],g['N']; o=[]
    for j in range(10):
        y=init_y(g,c,s*10+j); r=simulate(g,T=T0,Ttr=TR,noise=0.,mask=ALL&~MASKS['NOISE'],y0=y,comp=c); a,b=meta(r['X']); f=features(r['X']) if b>.01 else np.full(46,np.nan); o.append((sigs(y,K,N),sigs(r['y'],K,N),b,f))
    return K,N,o
if __name__=='__main__':
    n=int(sys.argv[1])
    with Pool(2) as p: R=p.map(x_sig,range(13*10**6,13*10**6+n),chunksize=2)
    import pickle; pickle.dump(R,open(OUT+'sig.pkl','wb')); kept=np.mean([a==b for K,N,o in R for A,B,_,_ in o for a,b in zip(A,B)]); print('cells keeping their initial signature',kept)
