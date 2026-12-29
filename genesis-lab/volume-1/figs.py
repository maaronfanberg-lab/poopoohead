from render import *; from bench import *; from descr import features
import sys
SP=SpecH
def big(a):
    s,T,S,ev=a; g=new_genome(int(s),SP) if not isinstance(s,str) else json_in(s); r=simulate(g,T=T,Ttr=80,seed=1,ev=ev); return lum(r['X'],S,sub=max(2,int(6*ev/2)))
def grid_(ims,cols,fn,gap=4):
    S=ims[0].shape[0]; rows=-(-len(ims)//cols); im=Image.new('RGB',(cols*(S+gap)-gap,rows*(S+gap)-gap),(0,0,0))
    for i,a in enumerate(ims): im.paste(Image.fromarray(a),((i%cols)*(S+gap),(i//cols)*(S+gap)))
    im.save(fn)
def living(): R=np.load('results/main.npz')['R']; L=R[:,50]>0; return np.where(L)[0]+10**6,R[L]
def fps(Z,k,start=0):
    d=((Z-Z[start])**2).sum(1); o=[start]
    for _ in range(k-1): i=int(d.argmax()); o.append(i); d=np.minimum(d,((Z-Z[i])**2).sum(1))
    return o
if __name__=='__main__':
    w=sys.argv[1]; sd,R=living(); F=R[:,:46]; mu,sc=scaler([F]); Z=zs(F,mu,sc)
    with Pool(2) as p:
        if w=='first': grid_(p.map(big,[(s,800,300,2) for s in sd[:40]],chunksize=1),8,'tex/fig_first.png'); print(list(sd[:40]))
        if w=='cand': # candidates for close-up: living, well sampled strands
            c=[i for i in range(len(sd)) if 1.0<R[i,13]<2.6 and 10**R[i,1]>.02][int(sys.argv[2]):][:64]; grid_(p.map(big,[(sd[i],900,220,2) for i in c],chunksize=1),8,sys.argv[3]); print([int(sd[i]-10**6) for i in c])
        if w=='fps': i=fps(Z,40,int(np.argmin((Z**2).sum(1)))); grid_(p.map(big,[(sd[j],800,300,2) for j in i],chunksize=1),8,'tex/fig_fps.png'); print([int(sd[j]) for j in i])
