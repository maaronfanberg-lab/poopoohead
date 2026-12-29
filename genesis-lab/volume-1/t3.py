import numpy as np,time
from descr import *
r=np.random.default_rng(0)
from scipy.spatial.transform import Rotation as Ro
t=np.linspace(0,60*np.pi,6000)
circ=np.stack([np.cos(t),np.sin(t),0*t],1)
def show(n,X):
    t0=time.time();f,g=features(X.reshape(len(X),-1,3),True);print('%-10s'%n,'D2 %.2f %.2f'%tuple(f[12:14]),'betti@10',np.round(np.expm1(f[23:26])),'@16',np.round(np.expm1(f[26:29])),'H1max %.2f n>%.1f: %d'%(f[33],.3*f[33],sum((g[:,1]-g[:,0])>.3*f[33]) if len(g) else 0),'kappa*Rg %.3f tau*Rg %.3f chir %.2f'%(10**f[37],10**f[39],f[41]),'%.0f ms'%(1e3*(time.time()-t0)));return f
show('circle',circ)
a,b=1.,.35;h=np.stack([a*np.cos(t),a*np.sin(t),b*(t-t.mean())],1)[:1500];f=show('helix',h);print('   exact helix kappa*tau ratio',a/b,'measured',10**(f[37]-f[39]))
two=np.stack([circ,circ+[4,0,0]],1);show('2 circles',two)
s=r.normal(size=(6000,3));s/=np.linalg.norm(s,axis=1)[:,None];show('sphere',s);show('ball',s*r.random((6000,1))**(1/3))
u,v=r.random((2,20000))*2*np.pi;show('torus',np.stack([(2+.7*np.cos(v))*np.cos(u),(2+.7*np.cos(v))*np.sin(u),.7*np.sin(v)],1))
X=np.cumsum(r.normal(size=(5000,3)),0);X=np.stack([X,X[::-1]*.5],1);f0=features(X)
f1=features(X@Ro.random(random_state=1).as_matrix().T*7.3+[5,-3,2]);print('invariance max |df|',np.abs(f0-f1).max(),FN[np.abs(f0-f1).argmax()]);fm=features(X*[1,1,-1]);print('mirror flips chirality:',f0[41],fm[41],' writhe',f0[44],fm[44])
