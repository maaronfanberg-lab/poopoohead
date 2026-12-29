"""Refuse to ship Volume II with undefined, blank or placeholder numbers; recompute headline figures from the raw files by separate code (no analyze2, bench or genome import)."""
import re,json,sys,subprocess,numpy as np
from scipy.spatial.distance import cdist
D='data/confirm-1/'; bad=[]; n=dict(re.findall(r'\\newcommand\{\\(\w+)\}\{(.*)\}\n',open('tex2/numbers.tex').read()+'\n'))
for k,v in n.items():
    if not v.strip() or 'nan' in v.lower() or re.search(r'\binf\b',v): bad.append((k,v))
log=open('tex2/genesis2.log',errors='ignore').read()
for w in('Undefined control','undefined on input','multiply defined','Missing','undefined references','Citation'): 
    if w in log: bad.append(('log',w))
t=subprocess.run(['pdftotext','-layout','tex2/genesis2.pdf','-'],capture_output=True,text=True).stdout
for w in('??','TODO','nan'): 
    if re.search(r'(?<![a-z])'+re.escape(w)+r'(?![a-z])',t): bad.append(('pdf',w))
used=set(re.findall(r'\\([a-zA-Z]+)',''.join(open(f'tex2/{f}').read() for f in('a.tex','b.tex','r.tex','z.tex','text2.tex'))))
q=lambda k:float(n[k].replace('\\,','').replace('\\%','').replace('$','').replace('+',''))
L=lambda k:np.load(D+k+'.npz'); chk=[]
nm=['v2','v1','omef','g_rnn','g_zoo','g_osc','g_four','g_lab']; A={k:L('rep_'+k)['F'].astype(float) for k in nm}; A={k:a[~np.isnan(a[...,0]).reshape(len(a),-1).any(1)] for k,a in A.items()}; G=int(q('G')); A={k:a[:G] for k,a in A.items()}
P=np.concatenate([a.reshape(-1,46) for a in A.values()]); med=np.median(P,0); a,b=np.percentile(P,[25,75],0); s=(b-a)/1.349; s[s<1e-6]=1; Z={k:np.clip((x-med)/s,-4,4)[...,:37] for k,x in A.items()}
r=np.random.default_rng(12345); al=np.concatenate([z.reshape(-1,37) for z in Z.values()]); al=al[r.choice(len(al),6000,replace=False)]; h=np.sqrt(np.median(cdist(al,al,'sqeuclidean')))/2; chk.append(('bw',h,.03))
h=float(np.load('res/scale.npz')['h'])
def ent(X): w=np.linalg.eigvalsh(np.exp(-cdist(X,X,'sqeuclidean')/2/h**2)/len(X)); w=w[w>1e-12]; return -(w*np.log(w)).sum()
for k,p in(('v2','n'),('v1','o'),('omef','m')):
    for v,c in((0,'A'),(2,'C')): z=Z[k][:,:,v]; chk.append((p+'b'+c,np.exp(ent(z.reshape(-1,37))-np.mean([ent(x) for x in z])),None))
B=L('big_v2'); chk+=[('bigBad',B['B'][:,0].sum(),None),('bigViol',B['B'][:,1].sum(),None),('nLive',100*np.mean(~np.isnan(B['F'][:,0,0])),None),('oLive',100*np.mean(~np.isnan(L('big_v1')['F'][:,0,0])),None),('mLive',100*np.mean(~np.isnan(L('big_omef')['F'][:,0,0])),None),('nCpu',B['B'][:,2].mean(),None)]
Y=L('lyap')['Y']; Y=Y[Y[:,24]==0]; chk+=[('lyN',len(Y),None),('lyCh',100*np.mean((Y[:,0]>.02)&(Y[:,25]>.01)),None),('lyFix',100*np.mean(Y[:,25]<=.01),None)]
def reid(z): X=z.reshape(-1,37); d=cdist(X,X); np.fill_diagonal(d,9e9); l=np.repeat(np.arange(len(z)),z.shape[1]); return (l[d.argmin(1)]==l).mean()
chk+=[('nrC',reid(Z['v2'][:,:,2]),None),('orC',reid(Z['v1'][:,:,2]),None),('mrC',reid(Z['omef'][:,:,2]),None)]
src=open('tex2/numbers.tex').read(); nm_=re.findall(r'\\newcommand\{\\(\w+)\}',src); dup={k for k in nm_ if nm_.count(k)>1}; dup and bad.append(('reused names',dup))
S=L('stress')['Y']; chk+=[('stBad',S[:,[0,2,4,6]].sum(),None),('stMax',np.nanmax(S[:,[1,3,5,7]]),None)]
for k,v,tol in chk:
    d=len(n[k].replace('\\%','').split('.')[1]) if '.' in n[k] else 0; ok=abs(q(k)-v)<=(tol or .51*10**-d); print('%-8s paper %-9s recomputed %.4f %s'%(k,n[k],v,'ok' if ok else 'MISMATCH')); ok or bad.append((k,v))
print('numbers defined:',len(n),' unused:',sorted(k for k in n if k not in used)[:60],'\nproblems:',bad or 'none'); sys.exit(bool(bad))
