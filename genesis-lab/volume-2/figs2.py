"""Volume II figures. python3 figs2.py strands|gallery|charts"""
import sys,json,numpy as np
from render import *; from genome import *; from lab import prior,views,alive,mixw,traj; from bench import *; from refs2 import omef; from multiprocessing import Pool
C=dict(quiet=True,sig=True,lock=1.,mod=.8,breath=1.,twist=.35,modmax=2.)
def grid_(rows,fn,gap=4,sep=14):
    S=rows[0][0].shape[0]; n=max(map(len,rows)); im=Image.new('RGB',(n*(S+gap)-gap,sum(S+(sep if i in SEP else gap) for i in range(len(rows)))-gap),(0,0,0)); y=0
    for i,r in enumerate(rows):
        for j,a in enumerate(r): im.paste(Image.fromarray(a),(j*(S+gap),y))
        y+=S+(sep if i in SEP else gap)
    im.save(fn)
def long(a):
    k,s,o,one,S=a; 
    if k=='omef': X=omef(1,1,s)[0,0][:,3:12].reshape(-1,3,3)
    else: g=genome2(s,prior(o)); c=compile_g(g); X=simulate(g,T=500,Ttr=80,seed=1000*s,comp=c,y0=start(g,1000*s,c),ev=2)['X']
    if not alive(X): return None
    if one: X=X[:,[int(X.var(0).sum(-1).argmax())]]
    if k=='omef': X=np.asarray(X)
    return lum(X.astype(float),S,sub=6)
def fps(Z,k,start=0):
    d=((Z-Z[start])**2).sum(1); o=[start]
    for _ in range(k-1): i=int(d.argmax()); o.append(i); d=np.minimum(d,((Z-Z[i])**2).sum(1))
    return o
if __name__=='__main__':
    w=sys.argv[1]
    with Pool(2) as p:
        if w=='strands': # first living laws in seed order, no selection
            SEP=(1,3); R=[]
            for k,s0,o in(('genesis',20_000_000,{}),('genesis',20_000_000,C),('omef',100_000,None)):
                q=[x for x in p.map(long,[(k,s0+i,o,True,240) for i in range(40)],chunksize=1) if x is not None][:20]; R+=[q[:10],q[10:]]
            grid_(R,'tex2/fig_strands.png')
        if w=='gallery':
            SEP=(); z=np.load('data/confirm-1/big_v2.npz'); F=z['F'][:,0]; ok=np.isfinite(F[:,0]); q=np.load('res/scale.npz'); Z=zs(F[ok],q['mu'],q['sc'])[:,:37]; sd=z['seed'][ok]; i=fps(Z,40,int((Z**2).sum(1).argmin())); im=p.map(long,[('genesis',int(sd[j]),C,False,300) for j in i],chunksize=1); im=[x for x in im if x is not None]; grid_([im[j:j+8] for j in range(0,40,8)],'tex2/fig_gallery.png'); print([int(sd[j]) for j in i])
