import numpy as np,time; from lab import *
C=dict(quiet=True,sig=True,lock=1.,mod=.8,breath=1.,twist=.35,modmax=2.); P=prior(C)
def f(s): g=genome2(int(s),P); m=ALL&~MASKS['NONC']; k=dict(ne=1,Ttr=150,T=400,seed=int(s)); return [lyap(g,mask=m,**k)[0][0],lyap(g,mask=m&~MASKS['BREATH'],**k)[0][0],lyap(g,mask=ALL&~MASKS['BREATH'],**k)[0][0]]
def tm(a): s,ms=a; g=genome2(s,P); t=time.time(); r=simulate(g,T=24,Ttr=8,seed=1,comp=compile_g(g),y0=start(g,1),ms=ms); return s,round((time.time()-t)*10,1),r['bad'],round(float(r['rmax']),2)
if __name__=='__main__':
    z=np.load('data/confirm-1/lyap.npz'); s=z['seed'][(z['Y'][:,24]==0)&(z['Y'][:,26]>.02)]
    with Pool(2) as p:
        Y=np.array(p.map(f,s,chunksize=1)); print(len(s),'laws chaotic without commutators; still chaotic when breathing is removed as well:',(Y[:,1]>.02).sum(),' reproduced',(Y[:,0]>.02).sum()); np.save('data/guess.npy',Y)
        o=np.ones(12); h=o.copy(); h[[2,3,11]]=3.; print('s per full run, base / pump,triads,breathing x3:',[(tm((26000000+i,o)),tm((26000000+i,h))) for i in(23,56,0,1)])
    for k in('v2','v1','omef'): 
        q=np.load(f'data/confirm-1/big_{k}.npz'); print(k,'autocorrelation time in samples, quartiles',np.nanpercentile(q['D'][:,0],[25,50,75]))
