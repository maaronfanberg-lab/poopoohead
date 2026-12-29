"""Emergent membrane: Sigma = { x in R^3 : det( sum_i sigma_i (x) (X_i - x_i) ) = 0 } for three Hermitian matrices X_i."""
import numpy as np
from genome import *
from proj import Jm
SG=np.array([[[0,1],[1,0]],[[0,-1j],[1j,0]],[[1,0],[0,-1]]],complex)
def dirac(X,pts):
    N=X.shape[-1]; A=sum(np.kron(SG[i],X[i]) for i in range(3)); B=[np.kron(SG[i],np.eye(N)) for i in range(3)]; return A[None]-sum(pts[:,i,None,None]*B[i][None] for i in range(3))
def field(X,pts,ch=40000):
    lm=np.empty(len(pts)); ix=np.empty(len(pts),int)
    for s in range(0,len(pts),ch):
        w=np.linalg.eigvalsh(dirac(X,pts[s:s+ch])); lm[s:s+ch]=np.abs(w).min(1); ix[s:s+ch]=((w>0).sum(1)-(w<0).sum(1))//2
    return lm,ix
def radius(X): A=sum(np.kron(SG[i],X[i]) for i in range(3)); return np.abs(np.linalg.eigvalsh(A)).max()
def grid(R,n): a=np.linspace(-R,R,n); return np.stack(np.meshgrid(a,a,a,indexing='ij'),-1).reshape(-1,3),a
