"""Extra reference: the oscillator genomes of mathlab/breed.py in the same repository (24 coupled variables, ten operator types, six coupling families).
Same update rule, one genome at a time, random draws of fresh(); initial state jittered for replicates."""
import numpy as np,numba as nb
from refs import *
@nb.njit(cache=True)
def osc24(op,a,b,w,x,n,tr):
    D=24; fam=op//2; mem=x.copy(); out=np.empty((n,D)); om=np.linspace(.4,2.4,12)
    def f(x,mem):
        r=np.empty(D); y=np.empty(D)
        for i in range(12):
            p,q=x[2*i],x[2*i+1]; s=p*p+q*q; y[2*i]=(1-s)*p-om[i]*q; y[2*i+1]=(1-s)*q+om[i]*p
        for i in range(D):
            u,v,o=x[a[i]],x[b[i]],op[i]
            if o==0:z=np.sin(u*v)
            elif o==1:z=np.tanh(u+v)
            elif o==2:z=np.cos(u-v)
            elif o==3:z=u/(1+v*v)
            elif o==4:z=np.sin(u)*np.cos(v)
            elif o==5:z=np.tanh(u*v+v)
            elif o==6:z=np.sin(u+mem[b[i]])
            elif o==7:z=np.tanh(v-mem[a[i]])
            elif o==8:z=np.cos(u*v)/(1+u*u)
            else:z=np.sin(u-v)*np.tanh(mem[i])
            c=x[(i-2)%D]; j=(i-1)%D; ur,vr=x[a[j]],x[b[j]]; B=y[i]+w[i]*z*.45; F=fam[i]
            if F==1:B+=.5*np.sin(3*u-v)
            elif F==2:B+=.45*(u*vr-v*ur)
            elif F==3:B+=.7*np.tanh(mem[i]-c)
            elif F==4:B+=.5*np.sin(2*u)*np.cos(3*v)
            elif F==5:B+=.5*np.tanh(u*v)*np.sin(c)
            r[i]=B+.22*np.tanh(mem[i]-x[i])-.12*np.tanh(x[(i-12)%D])*x[i]-.12*np.tanh(x[i]-c)
        return r
    for t in range(n+tr):
        k=f(x,mem);l=f(x+.025*k,mem);m=f(x+.025*l,mem);o=f(x+.05*m,mem); x=x+.05*(k+2*l+2*m+o)/6; mem=mem+.05*.35*(x-mem); mem=mem+(1-np.exp(-.05/.8))*(x-mem)
        if t>=tr: out[t-tr]=x
    return out
PROJ=np.linalg.qr(np.random.default_rng(42).normal(size=(24,3)))[0]
def g_lab(s,j):
    r=np.random.default_rng([51,s]); op,a,b=r.integers(0,10,24),r.integers(0,24,24),r.integers(0,24,24); w=r.uniform(-2,2,24); q=np.random.default_rng([52,s,j]); X=osc24(op,a,b,w,np.linspace(-.8,.8,24)+q.normal(size=24)*.5,n,1500)
    return np.concatenate([(X@PROJ)[:,None],np.einsum('kab,tb->tka',np.random.default_rng(43).normal(size=(2,3,24))/np.sqrt(8),X)],1)
