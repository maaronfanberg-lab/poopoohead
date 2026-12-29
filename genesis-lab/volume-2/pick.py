import sys; from figs2 import *; import figs2
if __name__=='__main__':
    z=np.load('data/confirm-1/big_v2.npz'); F=z['F'][:,0]; ok=np.isfinite(F[:,0]); s=z['seed'][ok]; F=F[ok]
    if sys.argv[1]=='cand': c=[int(x) for x,f in zip(s,F) if 1.0<f[13]<2.6 and 10**f[1]>.03][:72]; S,n,fn=200,12,'/tmp/tt/cand.png'
    else: c=[21000000+int(x) for x in sys.argv[2].split(',')]; S,n,fn=480,3,'/tmp/tt/pick.png'
    with Pool(2) as p: im=p.map(long,[('genesis',x,C,False,S) for x in c],chunksize=1)
    k=[(x,i) for x,i in zip(c,im) if i is not None]; im=[i for _,i in k]; figs2.SEP=(); figs2.grid_([im[j:j+n] for j in range(0,len(im),n)],fn); print([x-21000000 for x,_ in k])
