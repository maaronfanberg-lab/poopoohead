import sys; sys.argv=['x']; sys.path.insert(0,'src')
import render as r, numpy as np
from render import *
BPM=80; b=60/BPM; n=int(32*b*SR); o=np.zeros((2,n+SR*8)); q=np.random.default_rng(4)
def put(y,beat,g=1,p=0):
    a=int(beat*b*SR+q.normal(0,60)+200); y=np.atleast_2d(y); y=np.vstack([y,y]) if len(y)==1 else y
    if a<n: o[0,a:a+y.shape[1]]+=y[0]*g*(1-p); o[1,a:a+y.shape[1]]+=y[1]*g*(1+p)
def T(s): return np.arange(int(s*SR))/SR
t=T(.5); kick=np.sin(2*np.pi*(48*t+18*(1-np.exp(-t*30))/30*6))*np.exp(-t*9)
t2=T(.25); brush=S.sosfilt(S.butter(2,[900,7500],'bp',fs=SR,output='sos'),q.normal(size=len(t2)))*np.exp(-t2*18)*np.minimum(1,t2/.004)
t3=T(.06); hat=S.sosfilt(S.butter(2,7000,'hp',fs=SR,output='sos'),q.normal(size=len(t3)))*np.exp(-t3*70)
def bass(m,d): t=T(d+.1); f=hz(m); return (np.sin(2*np.pi*f*t)+.35*np.sin(4*np.pi*f*t)*np.exp(-t*5)+.12*np.sin(6*np.pi*f*t)*np.exp(-t*8))*np.minimum(1,t/.006)*np.where(t>d,np.exp(-(t-d)*60),1)*np.exp(-t*.9)
def ep(m,d):
    t=T(d+.5); f=hz(m); return np.sin(2*np.pi*f*t+1.1*np.exp(-t*4)*np.sin(2*np.pi*f*t))*np.exp(-t*1.6)*np.minimum(1,t/.003)*np.where(t>d,np.exp(-(t-d)*12),1)
ch=[(40,[68,71,75,78]),(37,[68,71,76,80]),(45,[69,73,76,80]),(47,[69,71,75,78])]
mel=[(0,83),(1.5,80),(2.5,78),(3,76),(4.5,78),(5.5,80),(7,71),(8,85),(9.5,83),(11,80),(12.5,78),(14,75),(15,76)]
for bar in range(8):
    B=bar*4; root,c=ch[bar%4]
    for x in (0,2.5): put(kick,B+x,.8)
    if bar%2: put(kick,B+1.75,.5)
    for x in (1,3): put(brush,B+x,.55,.1)
    for k in range(8): put(hat,B+k/2+(.08 if k%2 else 0),.16 if k%2 else .09,-.3)
    for x,d,m in ((0,1.2,0),(1.5,.4,0),(2.5,.9,7),(3.5,.4,12)): put(bass(root+m,d*b),B+x,.42)
    for x,d in ((0,1.4),(1.5,.7),(2.75,1)):
        for i,m in enumerate(c): put(ep(m,d*b),B+x+.012*i,.085,(i-1.5)/5)
for rep in (0,16):
    for x,m in mel: put(piano(m-(12 if rep else 0),.6,1.2),rep+x,.35,.25)
r.N=n; 
x=room(o[:,:n],1.4,.12); x=lev(x,-17); wavfile.write('/tmp/d.wav',SR,(x.T*32767).astype(np.int16))
subprocess.run('ffmpeg -loglevel error -y -i /tmp/d.wav -b:a 160k audio/groove.mp3',shell=True,check=True); print(n/SR)
