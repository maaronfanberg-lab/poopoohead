# independent reference for the live blend: plain RK4 in Python on (1-theta) V_A + theta V_B with the paper's native right-hand side, tenfold smaller step
import sys,json; sys.path.insert(0,'/home/claude/g2'); import numpy as np
from lab import *
C=dict(quiet=True,sig=True,lock=1.,mod=.8,breath=1.,twist=.35,modmax=2.); P=prior(C); out=[]; by={}
for s in range(21000000,21000400): g=genome2(s,P); by.setdefault((g['N'],g['K']),[]).append(s)
pairs=[(v[i],v[i+1]) for k,v in sorted(by.items()) for i in range(0,3,2) if len(v)>i+1][:24]
for a,b in pairs:
    A,B=genome2(a,P),genome2(b,P); ca,cb=compile_g(A),compile_g(B); K,N=A['K'],A['N']; m=2*N*N; oM=K*m; y0=start(A,a,ca); ya=y0.copy(); yb=np.zeros(L.g_dim(*cb)); yb[:oM]=ya[:oM]
    for c in range(K):
        for j in range(4): yb[oM+(c*4+j)*m:oM+(c*4+j+1)*m]=ya[oM+(c*4+j)*m:oM+(c*4+j+1)*m] if A['cells'][c]['mt'] else ya[c*m:(c+1)*m]
    for e,x in enumerate(B['edges']): yb[oM*5+e]=x['k']
    yb[-K:]=ya[-K:]; h=.0025; U=2.; t=0.
    f=lambda ya,yb,t:(lambda da,db,w:((lambda c:(np.r_[c,da[oM:]],np.r_[c,db[oM:]]))((1-w)*da[:oM]+w*db[:oM])))(rhs(A,ya,mask=ALL&~4096,t=t,comp=ca),rhs(B,yb,mask=ALL&~4096,t=t,comp=cb),min(1,t/U))
    for i in range(int(round(U/h))):
        k1=f(ya,yb,t);k2=f(ya+h/2*k1[0],yb+h/2*k1[1],t+h/2);k3=f(ya+h/2*k2[0],yb+h/2*k2[1],t+h/2);k4=f(ya+h*k3[0],yb+h*k3[1],t+h); ya=ya+h/6*(k1[0]+2*k2[0]+2*k3[0]+k4[0]); yb=yb+h/6*(k1[1]+2*k2[1]+2*k3[1]+k4[1]); t+=h
    out.append(dict(a=a,b=b,y0=y0.tolist(),yb=yb.tolist(),n=oM))
json.dump(out,open('/home/claude/app/test/blend.json','w')); print(len(out),'pairs')
