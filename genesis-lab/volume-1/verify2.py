"""Component forms: N=2 vector reduction, spherical-tensor structure constants, differential rules."""
import numpy as np,json
from sympy.physics.quantum.cg import CG
from sympy.physics.wigner import wigner_6j
from sympy import Rational as Q, N as nn
from proj import Jm; from genome import *
r=np.random.default_rng(1); out={}; S=np.array([[[0,1],[1,0]],[[0,-1j],[1j,0]],[[1,0],[0,-1]]],complex)
def cm(a,b): return a@b-b@a
v=lambda w0,w:w0*np.eye(2)+np.einsum('i,ijk',w,S); e=0
for _ in range(50):
    h0,w0,y0=r.normal(size=3);h,w,y=r.normal(size=(3,3)); H,W,Y=v(h0,h),v(w0,w),v(y0,y); n2=w@w
    e=max(e,np.abs(1j*cm(H,W)-v(0,-2*np.cross(h,w))).max(),np.abs(W@W@W-v(w0**3+3*w0*n2,(3*w0**2+n2)*w)).max(),np.abs(cm(Y,cm(Y,W))-v(0,4*((y@y)*w-(y@w)*y))).max(),np.abs((H@W+W@H)/2-v(h0*w0+h@w,h0*w+w0*h)).max())
out['N=2 vector reduction']=e
def T(N): # spherical tensors with tr(T^dag T)=N, built from CG
    j=Q(N-1,2); D={}
    for l in range(N):
        for m in range(-l,l+1):
            A=np.zeros((N,N))
            for a in range(N):
                for b in range(N): 
                    ma,mb=j-a,j-b
                    if ma-mb==m: A[a,b]=float(nn(CG(j,mb,l,m,j,ma).doit()))*np.sqrt((2*l+1)/N)
            D[l,m]=A*np.sqrt(N)
    return D
e=0;par=0
for N in(2,3,4):
    D=T(N); j=Q(N-1,2)
    for (l1,m1),A in D.items():
        assert abs(np.trace(A.T@A)-N)<1e-9
        for (l2,m2),B in D.items():
            P=np.zeros((N,N)); C=np.zeros((N,N))
            for l in range(abs(l1-l2),min(N-1,l1+l2)+1):
                if abs(m1+m2)>l: continue
                c=np.sqrt(N)*(-1)**int(2*j+l)*np.sqrt((2*l1+1)*(2*l2+1))*float(nn(wigner_6j(l1,l2,l,j,j,j)))*float(nn(CG(l1,m1,l2,m2,l,m1+m2).doit())); P+=c*D[l,m1+m2]
                if (l1+l2+l)%2: C+=2*c*D[l,m1+m2]
            e=max(e,np.abs(A@B-P).max()); par=max(par,np.abs(A@B-B@A-C).max())
out['fuzzy product: 6j structure constants, N=2..4']=e; out['commutator = odd l1+l2+l part']=par
# Daletskii-Krein and other differential rules by central differences
def herm(N): X=r.normal(size=(N,N))+1j*r.normal(size=(N,N)); return (X+X.conj().T)/2
def fm(f,X): w,V=np.linalg.eigh(X); return V@np.diag(f(w))@V.conj().T
e=0;h=1e-5
for f,df in((np.tanh,lambda x:1/np.cosh(x)**2),(np.sin,np.cos),(lambda x:2*x/(1+x*x),lambda x:2*(1-x*x)/(1+x*x)**2)):
    for _ in range(10):
        X,d=herm(4),herm(4); w,V=np.linalg.eigh(X); a,b=np.meshgrid(w,w,indexing='ij'); g=np.where(np.abs(a-b)>1e-9,(f(a)-f(b))/np.where(a==b,1,a-b),df(a)); A=V@(g*(V.conj().T@d@V))@V.conj().T; e=max(e,np.abs(A-(fm(f,X+h*d)-fm(f,X-h*d))/(2*h)).max())
ip=lambda a,b:np.trace(a@b).real/len(a); cap=lambda X:X/np.sqrt(1+ip(X,X))
for _ in range(10): X,d=herm(4),herm(4); s=1+ip(X,X); e=max(e,np.abs(d/np.sqrt(s)-X*ip(X,d)/s**1.5-(cap(X+h*d)-cap(X-h*d))/(2*h)).max())
for _ in range(10):
    X,Y,d=herm(4),herm(4),herm(4); p=.7; I=np.eye(4); U=lambda X:(I-1j*p*X)@np.linalg.inv(I+1j*p*X); tr_=lambda X:U(X)@Y@U(X).conj().T; R=np.linalg.inv(I+1j*p*X); K=2*p*R@d@R.conj().T; e=max(e,np.abs(-1j*cm(K,tr_(X)) -(tr_(X+h*d)-tr_(X-h*d))/(2*h)).max())
out['differential rules vs central differences']=e
# moment of transport involves equal scales only
J=Jm(4); B=[]
out2=0
D=T(4)
for (l1,m1),A in D.items():
    for (l2,m2),Bm in D.items():
        if l1!=l2: out2=max(out2,max(abs(np.trace(q@(A@Bm-Bm@A))) for q in J))
out['l=1 moment of [T_l,T_l\'], l != l\' (should vanish)']=out2
V=json.load(open('results/verify.json')); V['component']=out; json.dump(V,open('results/verify.json','w'),indent=1,default=float)
for k,x in out.items(): print(k,x)
