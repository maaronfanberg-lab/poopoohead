"""Reference systems. Every generator returns a [4800,K,3] array; identical features, identical sample counts."""
import numpy as np,numba as nb,subprocess,os,tempfile
n=4800
@nb.njit(cache=True)
def zoo(k,p,x,dt,sub,n,tr):
    out=np.empty((n,3))
    def f(x):
        a,b,c=x[0],x[1],x[2]; d=np.empty(3)
        if k==0: d[0]=10*p[0]*(b-a);d[1]=a*(28*p[1]-c)-b;d[2]=a*b-8/3*p[2]*c
        elif k==1: d[0]=-b-c;d[1]=a+.2*p[0]*b;d[2]=.2*p[1]+c*(a-5.7*p[2])
        elif k==2: d[0]=np.sin(b)-.19*p[0]*a;d[1]=np.sin(c)-.19*p[1]*b;d[2]=np.sin(a)-.19*p[2]*c
        elif k==3: d[0]=-1.4*p[0]*a-4*p[1]*(b+c)-b*b;d[1]=-1.4*p[0]*b-4*p[1]*(c+a)-c*c;d[2]=-1.4*p[2]*c-4*p[1]*(a+b)-a*a
        elif k==4: d[0]=35*p[0]*(b-a);d[1]=(28*p[1]-35*p[0])*a-a*c+28*p[1]*b;d[2]=a*b-3*p[2]*c
        elif k==5: d[0]=(c-.7*p[0])*a-3.5*b;d[1]=3.5*a+(c-.7*p[0])*b;d[2]=.6*p[1]+.95*c-c**3/3-(a*a+b*b)*(1+.25*p[2]*c)+.1*c*a**3
        elif k==6: d[0]=b*c;d[1]=a-b*p[0];d[2]=1*p[1]-a*b*p[2]
        elif k==7: d[0]=b-3*p[0]*a+2.7*b*c;d[1]=1.7*p[1]*b-a*c+c;d[2]=2*p[2]*a*b-9*c
        elif k==8: d[0]=-a+.32*p[0]*0+b*c;d[1]=-.35*p[1]*b*3-a*c+.3*a;d[2]=1.2*p[2]-a*b*1.-.5*c
        else: d[0]=b;d[1]=-a+b*c;d[2]=p[0]-b*b*p[1]
        return d
    for i in range(n+tr):
        for _ in range(sub):
            k1=f(x);k2=f(x+dt/2*k1);k3=f(x+dt/2*k2);k4=f(x+dt*k3);x=x+dt/6*(k1+2*k2+2*k3+k4)
        if not np.isfinite(x).all() or np.abs(x).max()>1e4: return out[:0]
        if i>=tr: out[i-tr]=x
    return out
STEP=[.02,.09,.35,.012,.008,.02,.15,.01,.06,.12]
def g_zoo(s,j):
    r=np.random.default_rng([11,s]); k=int(r.integers(10)); p=np.exp(r.normal(0,.12,3)); q=np.random.default_rng([12,s,j]); X=zoo(k,p,q.normal(size=3)*.8+.1,STEP[k]/4,4,n,1500); return X[:,None]
@nb.njit(cache=True)
def osc(W,A,om,mu,c2,z,dt,sub,n,tr):
    N=len(om); out=np.empty((n,N),np.complex128)
    def f(z):
        return (mu+1j*om)*z-(1+1j*c2)*np.abs(z)**2*z+W@z-A*z
    for i in range(n+tr):
        for _ in range(sub):
            k1=f(z);k2=f(z+dt/2*k1);k3=f(z+dt/2*k2);k4=f(z+dt*k3);z=z+dt/6*(k1+2*k2+2*k3+k4)
        if i>=tr: out[i-tr]=z
    return out
def g_osc(s,j):
    r=np.random.default_rng([21,s]); N=int(r.integers(4,17)); C=(r.random((N,N))<r.uniform(.1,.8))*r.uniform(.05,1.5)*np.exp(1j*r.uniform(-np.pi,np.pi,(N,N))*r.random()); np.fill_diagonal(C,0); q=np.random.default_rng([22,s,j])
    Z=osc(C/np.sqrt(N),np.abs(C).sum(1)/np.sqrt(N)*r.random(),r.normal(0,1.2,N),r.uniform(.3,1.5,N),r.normal(0,1,N),(q.normal(size=N)+1j*q.normal(size=N))+0j,.02,3,n,1500); P=r.normal(size=(3,3,2*N))/np.sqrt(2*N); return np.einsum('kab,tb->tka',P,np.concatenate([Z.real,Z.imag],1))
@nb.njit(cache=True)
def rnn(J,b,x,dt,sub,n,tr):
    out=np.empty((n,len(x)))
    def f(x): return -x+J@np.tanh(x)+b
    for i in range(n+tr):
        for _ in range(sub):
            k1=f(x);k2=f(x+dt/2*k1);k3=f(x+dt/2*k2);k4=f(x+dt*k3);x=x+dt/6*(k1+2*k2+2*k3+k4)
        if i>=tr: out[i-tr]=x
    return out
def g_rnn(s,j):
    r=np.random.default_rng([31,s]); N=int(r.integers(6,65)); J=r.normal(size=(N,N))*r.uniform(1.1,3.5)/np.sqrt(N); q=np.random.default_rng([32,s,j]); X=rnn(J,r.normal(size=N)*r.uniform(0,.5),q.normal(size=N),.05,2,n,1500); P=r.normal(size=(3,3,N))/np.sqrt(N); return np.einsum('kab,tb->tka',P,X)
def g_four(s,j):
    r=np.random.default_rng([41,s]); q=np.random.default_rng([42,s,j]); t=np.arange(n)*.05; X=np.zeros((n,3,3))
    for k in range(3):
        m=int(r.integers(2,6)); 
        for a in range(3): X[:,k,a]=(r.normal(size=m)*np.exp(-r.uniform(0,.006,m)*t[:,None])*np.cos(t[:,None]*r.choice([1,2,3,4,5,6,7],m)*(1+r.choice([0,1])*r.normal(0,.01,m))+r.uniform(0,2*np.pi,m)+q.uniform(0,2*np.pi))).sum(1)
    return X
def omef(G,m,seed0):
    f=tempfile.mktemp(); subprocess.run(['node',os.path.dirname(os.path.abspath(__file__))+'/omef_run.js',str(G),str(m),str(seed0),f],check=True,stderr=subprocess.DEVNULL); a=np.fromfile(f,np.float32).reshape(G,m,n,13); os.remove(f); return a
