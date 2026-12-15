import numpy as np, json, base64, subprocess, os, sys
from scipy import signal as S
from scipy.io import wavfile
SR=48000; N=int(10.9*SR); CELL=N//8; t=np.arange(N)/SR; rng=np.random.default_rng(7)
os.makedirs('audio',exist_ok=True)
def lev(x,db=-20,pk=.9):
    x=np.atleast_2d(x); x=np.vstack([x,x]) if x.shape[0]==1 else x
    x=S.sosfilt(S.butter(2,18,'hp',fs=SR,output='sos'),x); r=np.sqrt((x**2).mean())
    x=x*(10**(db/20)/(r+1e-12)); p=abs(x).max(); return x*min(1,pk/p)
def save(name,x,db=-20):
    assert np.isfinite(x).all(),name
    x=lev(x[...,:N],db); f=int(.004*SR); x[:,:f]*=np.linspace(0,1,f); x[:,-f*4:]*=np.linspace(1,0,f*4)
    wavfile.write('/tmp/a.wav',SR,(x.T*32767).astype(np.int16))
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i','/tmp/a.wav','-b:a','128k',f'audio/{name}.mp3'],check=True)
    cells=[20*np.log10(np.sqrt((x[:,i*CELL:(i+1)*CELL]**2).mean())+1e-9) for i in range(8)]
    print(name,'peak %.2f'%abs(x).max(),'cells dB',np.round(cells).astype(int).tolist(),flush=True)
def hz(m): return 440*2**((m-69)/12)
def room(x,rt=2.2,mix=.25,seed=3):
    n=int(rt*SR); r=np.random.default_rng(seed); e=10**(-3*np.arange(n)/n)
    b=S.butter(1,[180,5200],'bp',fs=SR,output='sos'); ir=S.sosfilt(b,r.normal(size=(2,n))*e); ir/=np.sqrt((ir**2).sum(1,keepdims=True))
    x=np.atleast_2d(x); x=np.vstack([x,x]) if x.shape[0]==1 else x
    return x+mix*np.stack([S.fftconvolve(x[c],ir[c])[:x.shape[1]] for c in(0,1)])
# ---------- Moonlight: Clair de lune, bars 1-14, stiff-string piano ----------
def piano(m,vel,dur):
    f0=hz(m); B=2.2e-4*2**((m-60)/9); L=min(dur+.5,9); n=int(L*SR); tt=np.arange(n)/SR; y=np.zeros((2,n))
    T=7*2**(-(m-48)/17)
    for h in range(1,int(min(36,15000/f0))+1):
        fh=f0*h*np.sqrt(1+B*h*h); a=abs(np.sin(np.pi*h/8.3))/h**(1.35-.5*vel)*np.exp(-fh/(2200+3800*vel)); 
        d1=T/(1+.012*h*h+.1*h)
        for c,dt in((0,-.35),(1,.35)):
            p=rng.uniform(0,6.28); w=2*np.pi*fh*2**(dt/1200)
            y[c]+=a*(.75*np.exp(-6.9*tt/d1)+.25*np.exp(-6.9*tt/(d1*3.2)))*np.sin(w*tt+p)
    y*=np.minimum(1,tt/.004); rel=np.where(tt>dur,np.exp(-(tt-dur)*9),1); y*=rel
    pan=(m-60)/60; y[0]*=1-pan*.5; y[1]*=1+pan*.5; return y*vel
def moon():
    C=json.load(open('clair.json')); U=.55
    def seg(a,b,U,pedal):
        o=np.zeros((2,N+SR*12))
        for s,e,v,m in C:
            if s>=b or e<=a: continue
            s0=max(s,a); i=int((s0-a)*U*SR); d=(e-s0)*U*pedal; y=piano(m,.72 if v==0 else .5,d); o[:,i:i+y.shape[1]]+=y[:,:o.shape[1]-i]
        return o[:,:N]
    for k in range(7): save('moon%d'%k,room(seg(18*k,18*k+19.5,U,1.15)))
    save('moon7',room(seg(0,126,10.2/126,14),3.5,.5))
# ---------- Struck & bowed (root C) ----------
def modal(f0,ratios,amps,decs,n,det=.4):
    tt=np.arange(n)/SR; y=np.zeros((2,n))
    for r,a,d in zip(ratios,amps,decs):
        for c in(0,1): y[c]+=a*np.exp(-6.9*tt/d)*np.sin(2*np.pi*f0*r*tt*(2**((det if c else -det)/1200))+rng.uniform(0,.4))
    return y*np.minimum(1,tt/.0015)
def cells(fn):
    o=np.zeros((2,N+12*SR))
    for i in range(8):
        y=fn(i); a=i*CELL; o[:,a:a+y.shape[1]]+=y
    return o[:,:N]
def bowed(m,br,n=None):
    n=n or N; tt=np.arange(n)/SR; f0=hz(m); y=np.zeros((2,n)); vib=np.cumsum(1+.0028*np.sin(2*np.pi*5.1*tt+1)+.0006*S.lfilter([.0005],[1,-.9995],rng.normal(size=n))*40)/SR
    for h in range(1,int(min(60,11000/f0))+1):
        form=sum(g*np.exp(-((f0*h-c)/w)**2) for c,w,g in((280,90,1.),(470,120,.9),(1100,350,.6),(2600,700,.5)))+.18
        a=form/h*np.exp(-f0*h/br)
        for c in(0,1): y[c]+=a*np.sin(2*np.pi*f0*h*vib+rng.uniform(0,6.28))
    return y
V=dict(U=(325,700,2530),E=(400,1920,2560),O=(400,800,2830),I=(270,2290,3010),A=(730,1090,2440))
def choir(ms):
    seq='UOAEIEAO'; y=np.zeros((2,N)); pos=np.clip(np.arange(N)/CELL-.5,0,7); i0=np.minimum(pos.astype(int),6); fr=pos-i0
    F=[np.array([V[v][k] for v in seq],float) for k in range(3)]; fk=[f[i0]+(f[i0+1]-f[i0])*fr for f in F]
    for m in ms:
        for s in range(4):
            f0=hz(m)*2**(rng.normal(0,6)/1200); kx=np.arange(0,N+2400,2400); jit=np.interp(np.arange(N),kx,rng.normal(0,.0025,len(kx))); ph=2*np.pi*np.cumsum(f0*(1+.005*np.sin(2*np.pi*(4.7+.3*s)*t+s)+jit))/SR; p=rng.uniform(.2,.8)
            for h in range(1,int(5200/f0)+1):
                fh=f0*h; g=sum(q/(1+((fh-f)/b)**2) for f,b,q in zip(fk,(70,100,160),(1,.55,.3)))+.01
                x=g/h**.6*np.sin(h*ph+rng.uniform(0,6.28)); y[0]+=x*(1-p); y[1]+=x*p
    return y
def struck():
    tank=lambda i: modal(hz(36)*[1,1,.75,1,1.5,1,.75,.5][i],[1,1.504,2.0,2.74,3.0,4.07,5.43],[1,.5,.42,.3,.2,.13,.08],[6,4.5,4,3,2.6,1.6,1],9*SR,1.5)
    save('struck0',room(cells(tank),3,.2))
    notes=[60,67,72,76,74,79,84,69]
    tub=[2.0,2.99,4.17,5.43,6.8,8.2]
    chime=lambda i: modal(hz(notes[i])/2,[1]+tub,[.12,1,.75,.6,.34,.2,.1],[6,7,5.5,4,2.6,1.6,1],9*SR,1.1)
    save('struck1',room(cells(chime),3,.25))
    y=np.zeros((2,N))
    for i,b in enumerate((500,900,1500,2400,3600,5200,3000,1100)):
        w=np.clip(1-abs(np.arange(N)/CELL-.5-i),0,1); 
        if i==0:w[:CELL//2]=1
        if i==7:w[-CELL//2:]=1
        rs=rng; y+=w*bowed(48,b)
    save('struck2',room(y,2.4,.3)); 
    save('struck3',room(choir((60,67)),2.8,.3))
    def glass(i):
        n=int(CELL*1.5);tt=np.arange(n)/SR;f=hz([72,76,79,84,83,79,74,67][i]);e=np.minimum(1,tt/.35)*np.clip((n/SR-tt)/.6,0,1)
        return np.stack([e*(1+.25*np.sin(2*np.pi*(3.1+.4*i)*tt+c))*(np.sin(2*np.pi*f*tt+c)+.12*np.sin(2*np.pi*f*2.32*tt)+.05*np.sin(2*np.pi*f*4.25*tt)) for c in(0,1.2)])
    save('struck4',room(cells(glass),3,.35))
    o=np.zeros((2,N+SR*10)); arp=[48,55,60,64,67,71,74,76,79,83,84,88]
    for k in range(32):
        m=arp[(k*5)%12 if k%8 else 0]; y=piano(m,.5+.3*(k%4==0),3)*np.exp(-np.arange(int(3.5*SR))/SR*1.6); a=int(k*CELL/4); o[:,a:a+y.shape[1]]+=y
    save('struck5',room(o[:,:N],2,.2))
    z=rng.normal(size=(2,N)); y=np.zeros((2,N))
    for k,m in enumerate((48,55,60,67,72,79,84,91)):
        w=np.exp(-.5*((np.arange(N)/CELL-.5-k)/1.1)**2); b,a=S.iirpeak(hz(m),18,fs=SR); y+=w*S.lfilter(b,a,z)
    save('struck6',room(y+.02*S.sosfilt(S.butter(1,3000,'lp',fs=SR,output='sos'),z),2.4,.3),-21)
    def tine(i):
        f=hz([60,64,67,71,72,67,62,55][i]);n=4*SR;tt=np.arange(n)/SR;I=1.6*np.exp(-tt*5)
        y=np.exp(-tt*1.5)*np.sin(2*np.pi*f*tt+I*np.sin(2*np.pi*f*tt))+.12*np.exp(-tt*9)*np.sin(2*np.pi*f*14.02*tt); tr=.35*np.sin(2*np.pi*4.6*tt)
        return np.stack([y*(1-tr),y*(1+tr)])*np.minimum(1,tt/.002)
    save('struck7',room(cells(tine),2,.2))
# ---------- True math: every value below is the mathematics' own ----------
def ode(f,s,dt,n,par=None):
    import ctypes; raise NotImplementedError
def math():
    C=r'''
#include <math.h>
void lorenz(double*o,int n,double h){double x=1,y=1,z=20;for(int i=-200000;i<n;i++){double k[4][3],a=x,b=y,c=z;for(int s=0;s<4;s++){k[s][0]=10*(b-a);k[s][1]=a*(28-c)-b;k[s][2]=a*b-8./3*c;double q=s<2?h/2:h;a=x+q*k[s][0];b=y+q*k[s][1];c=z+q*k[s][2];}
x+=h/6*(k[0][0]+2*k[1][0]+2*k[2][0]+k[3][0]);y+=h/6*(k[0][1]+2*k[1][1]+2*k[2][1]+k[3][1]);z+=h/6*(k[0][2]+2*k[1][2]+2*k[2][2]+k[3][2]);if(i>=0){o[2*i]=x;o[2*i+1]=z-23.5;}}}
void rossler(double*o,int n,double h){double x=1,y=1,z=0;for(int i=-200000;i<n;i++){double cc=i<0?2.5:2.5+3.5*i/n,k[4][3],a=x,b=y,c=z;for(int s=0;s<4;s++){k[s][0]=-b-c;k[s][1]=a+.2*b;k[s][2]=.2+c*(a-cc);double q=s<2?h/2:h;a=x+q*k[s][0];b=y+q*k[s][1];c=z+q*k[s][2];}
x+=h/6*(k[0][0]+2*k[1][0]+2*k[2][0]+k[3][0]);y+=h/6*(k[0][1]+2*k[1][1]+2*k[2][1]+k[3][1]);z+=h/6*(k[0][2]+2*k[1][2]+2*k[2][2]+k[3][2]);if(i>=0){o[2*i]=x;o[2*i+1]=y;}}}
'''
    open('/tmp/o.c','w').write(C); subprocess.run('gcc -O3 -shared -fPIC -o /tmp/o.so /tmp/o.c -lm',shell=True,check=True)
    import ctypes; lib=ctypes.CDLL('/tmp/o.so')
    def run(nm,h):
        o=np.zeros(2*N); getattr(lib,nm)(o.ctypes.data_as(ctypes.c_void_p),N,ctypes.c_double(h)); return o.reshape(-1,2).T
    save('math0',run('lorenz',.75*261.63/48000/1.33/1.0))            # loop time ~.75 -> near middle C
    save('math1',run('rossler',5.9*130.8/48000))                       # c: 2.5 -> 6, period doubling into chaos
    # zeta zeros: partial n at gamma_n * 8 Hz, entering one by one down the column
    from scipy.optimize import brentq
    from scipy.special import loggamma
    def zeta(s,M=60): # Euler-Maclaurin
        n=np.arange(1,M); z=(n**-s).sum()+M**(1-s)/(s-1)+.5*M**-s; term=s*M**(-s-1); B=(1/6,-1/30,1/42,-1/30,5/66,-691/2730,7/6); fac=2.
        for k,b in enumerate(B,1):
            z+=b/fac*term; term*=(s+2*k-1)*(s+2*k)/M**2; fac*=(2*k+1)*(2*k+2)
        return z
    def Z(x): return (np.exp(1j*(loggamma(.25+.5j*x).imag-x/2*np.log(np.pi)))*zeta(.5+1j*x)).real
    xs=np.arange(10,125,.05); zs=[Z(x) for x in xs]; g=[brentq(Z,xs[i],xs[i+1]) for i in range(len(xs)-1) if zs[i]*zs[i+1]<0][:40]
    assert len(g)==40 and abs(g[0]-14.134725142)<1e-6 and abs(g[9]-49.773832478)<1e-6 and abs(g[29]-101.317851006)<1e-6,g
    y=np.zeros((2,N)); u=np.arange(N)/N
    for n,x in enumerate(g): y[n%2]+=np.clip((u*40-n)*2+1,0,1)*np.sin(2*np.pi*x*8*t)/np.sqrt(1/4+x*x); 
    y=y+.5*y[::-1]; save('math2',y)
    pr=[p for p in range(2,230) if all(p%q for q in range(2,int(p**.5)+1))]
    y=np.zeros((2,N))
    for n,p in enumerate(pr): y[n%2]+=np.clip((u*len(pr)-n)*2+1,0,1)*np.sin(2*np.pi*p*32.703*t)/p**.8
    save('math3',y+.5*y[::-1])
    M=N//6+2; o=np.zeros(M); x=.4
    for i in range(M): r=3.45+.55*i/M; x=r*x*(1-x); o[i]=x
    z=S.resample_poly(o-S.savgol_filter(o,801,1),6,1)[:N]; save('math4',z,-22)  # logistic map, r 3.45 -> 4, 8000 iterations a second
    one=10**830
    def at(q):
        tot=0; p=one//q; k=1; sg=1
        while p: tot+=sg*(p//k); p//=q*q; k+=2; sg=-sg
        return tot
    d=[int(c) for c in str(4*(4*at(5)-at(239)))][:800]; assert ''.join(map(str,d[:12]))=='314159265358' and ''.join(map(str,d[762:768]))=='999999'
    y=np.zeros((2,N)); K=80; pos=np.arange(N)/N*K; hop=N//K
    for h in range(10):
        lv=np.array([d[b*10+h]/9 for b in range(K)]+[0]); i=np.minimum(pos.astype(int),K-1); f=np.clip((pos-i)*6,0,1); p=np.concatenate([[0],lv])[i]; a=p+(lv[i]-p)*f
        y[h%2]+=a*np.sin(2*np.pi*130.81*(h+1)*t)/(h+1)**.5
    save('math5',y+.5*y[::-1])                                          # digits of pi as the levels of harmonics 1-10
    y=np.zeros(N); 
    for n in range(1,13): y+=np.clip((u*12.5-n)*1.5+1,0,1)*np.sin(2*np.pi*65.406*n*n*t)/(n*n)**.5
    save('math6',y)                                                     # Riemann's sum sin(n^2 x)
    segs=[];f=[]
    for s in (27,97,871,6171,703,231,313,639):
        v=s; tr=[]
        while v!=1: tr.append(v); v=v//2 if v%2==0 else 3*v+1
        q=np.log2(np.array(tr+[1.])); f.append(np.interp(np.linspace(0,len(q)-1,CELL),np.arange(len(q)),q)+0)
    f=np.concatenate(f); f=np.pad(f,(0,max(0,N-len(f))),mode='edge')[:N]; fr=55*2**(f/4); ph=2*np.pi*np.cumsum(fr)/SR
    save('math7',np.stack([np.sin(ph)+.3*np.sin(2*ph),np.sin(ph+.6)+.3*np.sin(3*ph)]))  # eight Collatz orbits, pitch = log2 of the orbit
# ---------- Lake ice: Alex's recording ----------
def ice():
    J=json.load(open('ice.json')); D={}
    for q in J['src']:
        a=np.frombuffer(base64.b64decode(q['s']),'<i2').astype(float)/32768; D[q['n']]=S.resample_poly(a,SR//q['r'],1) if q['r']!=SR else a
    air=S.resample_poly(np.frombuffer(base64.b64decode(J['air']['s']),'<i2').astype(float)/32768,SR//J['air']['r'],1)
    def slow(x,r): 
        n=int(len(x)/r); return np.interp(np.arange(n)*r,np.arange(len(x)),x)
    def far(x,ml,mr): # two mics under the sheet: bending waves, high pitches arrive first, farther mic later
        n=1<<int(np.ceil(np.log2(len(x)+3*SR))); f=np.fft.rfftfreq(n,1/SR); w=2*np.pi*np.maximum(f,1); h=.3
        c=2*np.sqrt(w)*(9e9*h*h/(12*(1-.33**2)*917))**.25; c=1/np.sqrt(1/c**2+1/1700**2); X=np.fft.rfft(x,n); dm=min(ml,mr); out=[]
        for d in(ml,mr):
            tau=np.clip(d/c-dm/1700,0,2.4); ph=-np.cumsum(tau)*2*np.pi*(f[1]); g=np.sqrt(dm/d)*np.exp(-2.3e-7*f*d)*np.clip((f-18)/22,0,1); out.append(np.fft.irfft(X*g*np.exp(1j*ph),n))
        return np.stack(out)
    r=np.random.default_rng(11)
    def even(o):
        g=[.1/(np.sqrt((o[:,i*CELL:(i+1)*CELL]**2).mean())+1e-9) for i in range(8)]; o=o*np.interp(np.arange(o.shape[1]),(np.arange(8)+.5)*CELL,g); o=o*squash(o/abs(o).max())
        g=[.1/(np.sqrt((o[:,i*CELL:(i+1)*CELL]**2).mean())+1e-9) for i in range(8)]; o=o*np.interp(np.arange(o.shape[1]),(np.arange(8)+.5)*CELL,g); return np.tanh(o*1.2)
    def squash(o): # ride the gain so single clicks don't drown the quieter ice
        from scipy.ndimage import maximum_filter1d, uniform_filter1d
        e=maximum_filter1d(abs(o).max(0),961); g=np.minimum(1,.06/(e+1e-9))**.8; return uniform_filter1d(g,481)
    def put(o,y,a):
        a=int(a); y=np.atleast_2d(y); y=np.vstack([y,y]) if len(y)==1 else y
        if a<o.shape[1]: m=min(y.shape[1],o.shape[1]-a); o[:,a:a+m]+=y[:,:m]
    cr=[q['n'] for q in J['src'] if q['k']=='crack']; gr=[q['n'] for q in J['src'] if q['k']=='groan']
    nm=lambda k:D[k]/(abs(D[k]).max()+1e-9)
    o=np.zeros((2,N)) # cracks, true speed at the top, slowing down the column
    for i,s in enumerate((1,.7,.5,.35,.25,.18,.12,.08)):
        for k in range(3): put(o,slow(nm(cr[(i*3+k)%len(cr)]),s)*.9,i*CELL+k*CELL/3)
    o=even(o); save('ice0',o,-23)
    o=np.zeros((2,N))                   # pew: cracks heard by two far-apart mics
    for i in range(16): put(o,far(nm(cr[i%len(cr)]),*( (60+i*25,180+i*30)[::1 if i%2 else -1])),i*CELL/2)
    o=even(o); save('ice1',o,-23)
    for j,g in enumerate(gr):
        o=np.zeros((2,N)); x=nm(g); i=0; sp=(1,.8,.63,.5,.4,.32); a=0; k=0
        while a<N: y=slow(x,sp[k%6]); e=np.minimum(1,np.arange(len(y))/2000)*np.minimum(1,(len(y)-np.arange(len(y)))/6000); put(o,y*e,a); a+=len(y)-6000; k+=1
        o[1]=np.roll(o[1],int(.011*SR)); save('ice%d'%(2+j),o)
    o=np.zeros((2,N)); a=0
    while a<N: put(o,air*np.hanning(len(air)),a); put(o,np.vstack([air*0,air[::-1]*np.hanning(len(air))]),a+len(air)//4); a+=len(air)//2
    save('ice6',o,-26)
    o=np.zeros((2,N))
    for i in range(150):
        u=r.random()**.6; y=slow(nm(cr[r.integers(len(cr))]),2**r.uniform(-1.5,.6))*r.uniform(.15,1); p=r.random(); put(o,np.vstack([y*(1-p),y*p]),u*N)
    save('ice7',o*squash(o/abs(o).max()),-23)
if __name__=="__main__":
  for w in sys.argv[1:]: globals()[w]()
