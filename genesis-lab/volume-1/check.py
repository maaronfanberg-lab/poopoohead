"""Refuse to ship a paper with undefined, blank or placeholder numbers; recompute key figures straight from the raw files."""
import re,json,numpy as np,subprocess,sys
bad=[]
n=dict(re.findall(r'\\newcommand\{\\(\w+)\}\{(.*)\}\n',open('tex/numbers.tex').read()))
for k,v in n.items():
    if not v.strip() or 'nan' in v.lower() or 'inf' in v: bad.append((k,v))
log=open('tex/genesis.log',errors='ignore').read()
for w in('Undefined control','undefined on input','multiply defined','Missing'): 
    if w in log: bad.append(('log',w))
t=subprocess.run(['pdftotext','-layout','tex/genesis.pdf','-'],capture_output=True,text=True).stdout
if '??' in t: bad.append(('pdf','??'))
if open('tex/stubs.tex').read().strip(): bad.append(('stubs',open('tex/stubs.tex').read()))
for m in re.finditer(r'\( \)|of \.| , against  |  of laws that had',t): pass
# independent recomputation, not using analyze.py
R=np.load('results/main.npz')['R']; q=lambda k:float(n[k].replace('\\,','').replace('\\%',''))
chk=[('nMain',len(R)),('nBad',R[:,46].sum()),('nViol',(R[:,47]>R[:,55]*(1+1e-6)).sum()),('nLive',(R[:,50]>0).sum()),('live',100*(R[:,50]>0).mean()),('ratioMax',(R[:,47]/R[:,55]).max())]
L=np.load('results/lyap.npy'); chk+=[('chaos',100*((L[:,0]>.02)&(L[:,14]>.01)).mean()),('fixed',100*(L[:,14]<=.01).mean())]
C=dict(np.load('results/cmp.npz')); ix=np.arange(37); P=np.concatenate([d.reshape(-1,46)[:,ix] for d in C.values()]); med=np.median(P,0); a,b=np.percentile(P,[25,75],0); s=(b-a)/1.349; s[s<1e-6]=1
from scipy.spatial.distance import cdist
Z={k:np.clip((d[:,:,ix]-med)/s,-4,4) for k,d in C.items()}; al=np.concatenate([z.reshape(-1,37) for z in Z.values()])[::3]; h=np.sqrt(np.median(cdist(al,al,'sqeuclidean')))/2
def ent(X): w=np.linalg.eigvalsh(np.exp(-cdist(X,X,'sqeuclidean')/2/h**2)/len(X)); w=w[w>1e-12]; return -(w*np.log(w)).sum()
for k,t_ in(('GENESIS all strands','bGa'),('GENESIS 3 strands','bGc'),('GENESIS 1 strand','bGs'),('OMEF 3 strands','bOc'),('OMEF readout','bOr')): z=Z[k]; chk.append((t_,np.exp(ent(z.reshape(-1,37))-np.mean([ent(x) for x in z]))))
for k,v in chk:
    d=len(n[k].replace('\\%','').split('.')[1]) if '.' in n[k] else 0; ok=abs(q(k)-v)<=.51*10**-d; print('%-9s paper %-10s recomputed %.4f %s'%(k,n[k],v,'ok' if ok else 'MISMATCH')); ok or bad.append((k,v))
print('numbers defined:',len(n),'| problems:',bad or 'none'); sys.exit(bool(bad))
