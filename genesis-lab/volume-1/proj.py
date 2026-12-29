"""Projections Pi: full state -> R^3. All are computed from the same stored trajectory W[t,a,N,N]."""
import numpy as np
from genome import *
def Jm(N):
    j=(N-1)/2; m=j-np.arange(N); Jz=np.diag(m).astype(complex); c=np.sqrt(np.arange(1,N)*(N-np.arange(1,N))); Jp=np.diag(c,1); Jx=(Jp+Jp.T)/2+0j; Jy=(Jp-Jp.T)/2j; return np.stack([Jx,Jy,Jz])
def moment(W): 
    N=W.shape[-1]; return np.einsum('taij,kji->tak',W,Jm(N)).real/N/np.sqrt((N*N-1)/12)
def active(X,tol=.02):
    s=np.sqrt(X.var(0).sum(-1)); k=s>=tol*max(s.max(),1e-300); return X[:,k]
def center(X): return X-X.mean(0,keepdims=True)
def P_union(W): return moment(W)
def P_active(W): return active(moment(W))
def P_nested(W): return center(active(moment(W)))
def P_quad(W): return center(active(moment(W@W)))
def P_inv(W):
    N=W.shape[-1]; W2=W@W; tr=lambda A:np.trace(A,axis1=-2,axis2=-1).real/N; return center(active(np.stack([tr(W),tr(W2),tr(W2@W)],-1)))
def P_single(W): X=moment(W); return X[:,[int(np.argmax(X.var(0).sum(-1)))]]
PR=dict(union=P_union,active=P_active,nested=P_nested,quad=P_quad,inv=P_inv,single=P_single)
