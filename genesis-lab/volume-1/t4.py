from membrane import *; from descr import *
import time
# known answers: fuzzy sphere, commuting matrices, two separated spheres, covariance
for N in(2,3,4,5):
    J=Jm(N); j=(N-1)/2; p=np.stack([np.zeros(400),np.zeros(400),np.linspace(0,j+1.5,400)],1); lm,ix=field(J,p); k=np.where(np.diff(np.sign(ix)))[0]; print('fuzzy sphere N=%d radius'%N,p[lm.argmin(),2],'expected j=',j,'index inside',ix[0],'outside',ix[-1])
r=np.random.default_rng(0)
D=[np.diag(r.normal(size=4)).astype(complex) for _ in range(3)]; q=np.stack([np.diag(d).real for d in D],1); print('commuting: |lambda_min| at the 4 joint eigenvalues',field(np.array(D),q)[0].round(12),'index elsewhere',np.unique(field(np.array(D),r.normal(size=(3000,3))*2)[1]))
