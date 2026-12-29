"""Dynamical measures of a set of strands X[n,K,3]: permutation and multiscale entropy, recurrence quantification,
intermittency, coupling between strands, branching of the drawn form."""
import numpy as np,numba as nb
from math import factorial
DN=['lag','perm entropy','SampEn s1','SampEn s2','SampEn s4','SampEn s8','SampEn s16','RQA determinism','RQA laminarity','RQA mean diagonal','RQA diagonal entropy','speed CV','log-speed kurtosis','MI mean','MI max','MI surrogate','linear R2 max','MST leaves','MST branch points','MST diameter']
@nb.njit(cache=True)
def acf_lag(x):
    n=len(x); x=x-x.mean(); v=(x*x).mean()
    if v<=0: return 1
    for l in range(1,n//4):
        if (x[:-l]*x[l:]).mean()<v/np.e: return l
    return n//4
@nb.njit(cache=True)
def permen(x,d,tau):
    n=len(x)-(d-1)*tau
    if n<50: return np.nan
    cnt=np.zeros(3125); 
    for i in range(n):
        code=0
        for a in range(d):
            r=0
            for b in range(d):
                if x[i+b*tau]<x[i+a*tau] or (x[i+b*tau]==x[i+a*tau] and b<a): r+=1
            code=code*5+r
        cnt[code]+=1
    p=cnt[cnt>0]/n; return -(p*np.log(p)).sum()
@nb.njit(cache=True)
def sampen(x,m,r):
    n=len(x); A=0; B=0
    for i in range(n-m):
        for j in range(i+1,n-m):
            ok=True
            for k in range(m):
                if abs(x[i+k]-x[j+k])>r: ok=False; break
            if ok:
                B+=1
                if abs(x[i+m]-x[j+m])<=r: A+=1
    return np.nan if B==0 else (-np.log(A/B) if A>0 else np.log(B))
@nb.njit(cache=True)
def rqa(P,eps,th):
    n=len(P); e2=eps*eps; H=np.zeros(n+1); V=0.; rec=0.
    for d in range(th,n):
        run=0
        for i in range(n-d):
            s=0.
            for k in range(3): s+=(P[i,k]-P[i+d,k])**2
            if s<e2: run+=1; rec+=1
            else:
                H[run]+=1; run=0
        H[run]+=1
    for i in range(n):
        run=0
        for j in range(i+th,n):
            s=0.
            for k in range(3): s+=(P[i,k]-P[j,k])**2
            if s<e2: run+=1
            else:
                if run>=2: V+=run
                run=0
        if run>=2: V+=run
    H[0]=0; l=np.arange(n+1)*1.; tot=(H*l).sum()
    if tot==0: return 0.,0.,0.,0.
    q=H.copy(); q[1]=0; s=q.sum(); det=(q*l).sum()/tot
    if s==0: return det,V/tot,0.,0.
    p=q[q>0]/s; return det,V/tot,(q*l).sum()/s,-(p*np.log(p)).sum()
@nb.njit(cache=True)
def ksg_counts(x,y,k):
    n=len(x); nx=np.zeros(n); ny=np.zeros(n); d=np.empty(n)
    for i in range(n):
        for j in range(n): d[j]=max(abs(x[i]-x[j]),abs(y[i]-y[j]))
        d[i]=1e300; e=np.partition(d,k-1)[k-1]
        for j in range(n):
            if j!=i: nx[i]+=abs(x[i]-x[j])<e; ny[i]+=abs(y[i]-y[j])<e
    return nx,ny
def ksg(x,y,k=4):
    from scipy.special import digamma as g
    a=np.argsort(np.argsort(x))/len(x); b=np.argsort(np.argsort(y))/len(y); nx,ny=ksg_counts(a,b,k); return float(g(k)+g(len(x))-(g(nx+1)+g(ny+1)).mean())
def mst(P,L=160):
    from scipy.sparse.csgraph import minimum_spanning_tree,shortest_path; from scipy.spatial.distance import cdist
    i=[0]; d=((P-P[0])**2).sum(1)
    for _ in range(L-1): j=int(d.argmax()); i.append(j); d=np.minimum(d,((P-P[j])**2).sum(1))
    D=cdist(P[i],P[i])+1e-9; np.fill_diagonal(D,0); T=minimum_spanning_tree(D).toarray(); A=(T+T.T)>0; g=A.sum(1); S=shortest_path(T,directed=False); return (g==1).mean(),(g>=3).mean(),S.max()/T.sum()
def dynamics(X):
    X=np.asarray(X,float); n,K,_=X.shape; o=np.full(len(DN),np.nan); s=np.sqrt(X.var(0).sum(-1)); k=int(s.argmax()); Y=X[:,k]-X[:,k].mean(0); u,sv,vt=np.linalg.svd(Y,full_matrices=False); x=np.ascontiguousarray(Y@vt[0]); lag=acf_lag(x); o[0]=lag
    t=max(1,lag//3); o[1]=permen(x,5,t)/np.log(factorial(5)); st=max(1,n//1200); z=x[::st]; z=(z-z.mean())/(z.std()+1e-300)
    for i,q in enumerate((1,2,4,8,16)): c=z[:len(z)//q*q].reshape(-1,q).mean(1); o[2+i]=sampen(np.ascontiguousarray(c),2,.2)
    P=np.ascontiguousarray(Y[::max(1,n//900)]/s[k]); r=np.random.default_rng(0); a,b=r.integers(len(P),size=(2,20000)); w=max(2,int(lag/max(1,n//900))); m=np.abs(a-b)>w; eps=np.quantile(np.sqrt(((P[a[m]]-P[b[m]])**2).sum(1)),.05); o[7:11]=rqa(P,max(eps,1e-9),w)
    v=np.sqrt((np.diff(Y,axis=0)**2).sum(1)); o[11]=v.std()/(v.mean()+1e-300); lv=np.log(v+1e-12); o[12]=((lv-lv.mean())**4).mean()/(lv.var()**2+1e-300)
    act=[j for j in range(K) if s[j]>.02*s.max()]
    if len(act)>1:
        S=max(1,n//500); pc=[]
        for j in act: q=X[:,j]-X[:,j].mean(0); pc.append((q@np.linalg.svd(q,full_matrices=False)[2][0])[::S])
        M=[];N=[];R2=[]
        for a in range(len(act)):
            for b in range(a+1,len(act)):
                M.append(ksg(pc[a],pc[b])); L_=len(pc[a]); N.append(np.mean([ksg(pc[a],np.roll(pc[b],int(L_*f))) for f in(.31,.52,.73)])); A=np.c_[X[:,act[a]],np.ones(n)][::4]; B=X[::4,act[b]]; res=B-A@np.linalg.lstsq(A,B,rcond=None)[0]; R2.append(1-res.var(0).sum()/B.var(0).sum())
        o[13:17]=np.mean(M),np.max(M),np.mean(N),np.max(R2)
    Q=(X-X.reshape(-1,3).mean(0)).reshape(-1,3); Q=Q[::max(1,len(Q)//3000)]; o[17:20]=mst(Q); return o
if __name__=='__main__':
    r=np.random.default_rng(1); n=4800; t=np.arange(n)*.05
    def pr(nm,X): print('%-14s'%nm,' '.join('%s=%.2f'%(a.replace('RQA ','').replace(' ','_'),b) for a,b in zip(DN,dynamics(X)) if np.isfinite(b)))
    c=np.stack([np.cos(t),np.sin(t),0*t],-1)[:,None]; pr('circle',c); pr('white noise',r.normal(size=(n,1,3)))
    x=np.array([1.,1,1]);L=[]
    for i in range(6*n):
        f=lambda x:np.array([10*(x[1]-x[0]),x[0]*(28-x[2])-x[1],x[0]*x[1]-8/3*x[2]]); h=.005; k1=f(x);k2=f(x+h/2*k1);k3=f(x+h/2*k2);k4=f(x+h*k3);x=x+h/6*(k1+2*k2+2*k3+k4)
        if i%6==0: L.append(x)
    L=np.array(L)[:,None]; pr('Lorenz',L); R=np.linalg.qr(r.normal(size=(3,3)))[0]; pr('synced pair',np.concatenate([L,L@R*.5+3],1)); pr('independent',np.concatenate([np.cumsum(r.normal(size=(n,1,3)),0)*0+r.normal(size=(n,1,3)),L],1))
    g=r.normal(size=(2,6000)); y=.8*g[0]+.6*g[1]; print('KSG gaussian rho=.8: %.3f exact %.3f'%(ksg(g[0][:1500],y[:1500]),-.5*np.log(1-.64)))
    star=np.concatenate([np.linspace(0,1,400)[:,None]*v for v in np.linalg.qr(r.normal(size=(3,3)))[0]]); print('3-armed star: leaves*L, branch*L',np.round(np.array(mst(star))[:2]*160),' line',np.round(np.array(mst(np.linspace(0,1,900)[:,None]*np.ones(3)))*160)[:2]); import time; q=time.time(); [dynamics(L) for _ in range(5)]; print('%.0f ms'%((time.time()-q)*200))
