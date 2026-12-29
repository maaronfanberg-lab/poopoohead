import numpy as np
from genome import *
from PIL import Image,ImageDraw
def view(X,rot=(.5,.7)):
    P=X-X.reshape(-1,3).mean(0); a,b=rot; Rz=np.array([[np.cos(a),-np.sin(a),0],[np.sin(a),np.cos(a),0],[0,0,1]]); Rx=np.array([[1,0,0],[0,np.cos(b),-np.sin(b)],[0,np.sin(b),np.cos(b)]]); return P@(Rx@Rz).T
def lum(X,S=300,sub=10,gam=.42,rot=(.5,.7),col=None,ss=2,fill=.9):
    """additive line density of the strands; X: [n,K,3]. No smoothing, bloom or reshaping: only brightness = log density."""
    P=view(X,rot); n,K,_=P.shape; r=np.quantile(np.abs(P[...,:2]).max(-1),.9995)*1.02+1e-12; S2=S*ss; H=np.zeros((3,S2*S2)); from scipy.interpolate import CubicSpline
    for k in range(K):
        if P[:,k].std()<1e-6*r: continue
        cs=CubicSpline(np.arange(n),P[:,k]); t=np.arange((n-1)*sub)/sub; Q=cs(t); ix=((Q[:,0]/r*fill*.5+.5)*S2).astype(int); iy=((.5-Q[:,1]/r*fill*.5)*S2).astype(int); m=(ix>=0)&(ix<S2)&(iy>=0)&(iy<S2); h=np.bincount(iy[m]*S2+ix[m],minlength=S2*S2)
        c=(1,1,1) if col is None else col[k%len(col)]
        for q in range(3): H[q]+=h*c[q]
    H=H.reshape(3,S2,S2); H=H.reshape(3,S,ss,S,ss).mean((2,4)); v=np.log1p(H*3); m=np.quantile(v[v>0],.997) if (v>0).any() else 1; return (np.clip(v/m,0,1)**(1/(1/gam)*2.0)*255).transpose(1,2,0).astype(np.uint8)
def sheet(items,cols,S,fn,labels=None,**k):
    rows=(len(items)+cols-1)//cols; im=Image.new('RGB',(cols*S,rows*S)); d=ImageDraw.Draw(im)
    for i,X in enumerate(items):
        im.paste(Image.fromarray(lum(X,S,**k)),((i%cols)*S,(i//cols)*S))
        if labels: d.text(((i%cols)*S+6,(i//cols)*S+4),str(labels[i]),fill=(120,120,120))
    im.save(fn); return im
