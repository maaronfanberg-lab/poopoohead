"""Structural and algorithmic fingerprint of the law space (no simulation)."""
import numpy as np,networkx as nx,json,lzma,zlib,re
from genome import *
SP=SpecH; o={}
# --- exact counts of well-typed expression skeletons by depth (indices kept, coefficients ignored, vacuity rules off = upper bound)
def counts(K,nB,D):
    M=[3*K+nB]; S=[K+1]; C2=lambda t:t*(t-1)//2; C3=lambda t:t*(t-1)*(t-2)//6
    for d in range(D):
        m,s=M[-1],S[-1]; M.append(3*K+nB+8*m+5*m+m+(C2(m)+m)+C2(m)+3*m*m+C3(m)+(C2(m)+m)+s*m+s*m*m); S.append(K+1+(C2(m)+m)+m+m+C2(m)+2*m+s+(C2(s)+s)+(C2(s)+s)+C3(m))
    return M,S
M,S=counts(4,1,3); o['matrix expressions by depth (K=4,1 tensor)']=['%d'%x if x<1e7 else '%.3e'%x for x in M]; o['scalar expressions by depth']=['%d'%x if x<1e7 else '%.3e'%x for x in S]
# by size n (nodes): generating-function recursion, ordered trees; growth constant from the ratio
def bysize(K,nB,nmax):
    m=[0.]*(nmax+1); s=[0.]*(nmax+1); m[1]=3*K+nB; s[1]=K+1
    a1M=14;  # unary M->M
    for n in range(2,nmax+1):
        mm=sum(m[i]*m[n-1-i] for i in range(1,n-1)); sm=sum(s[i]*m[n-1-i] for i in range(1,n-1)); ss=sum(s[i]*s[n-1-i] for i in range(1,n-1)); mmm=sum(m[i]*m[j]*m[n-1-i-j] for i in range(1,n-2) for j in range(1,n-1-i)); smm=sum(s[i]*m[j]*m[n-1-i-j] for i in range(1,n-2) for j in range(1,n-1-i))
        m[n]=a1M*m[n-1]+(.5+.5+3+.5)*mm+mmm/6+sm+smm; s[n]=4*m[n-1]+s[n-1]+(.5+.5)*mm+ss+mmm/6
    return m,s
m,s=bysize(4,1,60); o['growth constant per node (n=60)']=m[60]/m[59]*(1+1.5/60)
# --- vacuity: is the commutant rule doing its job?
r=np.random.default_rng(5); acc=rej=0; small=0; tot=0
def rawgen(sort,d): 
    ops=[q for q in (wM if sort=='M' else wS) if d>0 or not SIG[q][0]]; w=np.array([(wM if sort=='M' else wS)[q] for q in ops]); q=ops[r.choice(len(ops),p=w/w.sum())]; return (q,params(r,q,4,1),tuple(rawgen(x,d-1) for x in SIG[q][0]))
for _ in range(20000):
    e=rawgen('M',2)
    if allvac(e): rej+=1
    else: acc+=1
o['share of raw typed draws rejected as vacuous']=rej/(acc+rej)
# --- per-law statistics
R=[];codes=[];hs=set();ops=set();raw=[]
for i in range(3000):
    g=new_genome(10**6+i,SP); G,P=compile_g(g); K=g['K']; rt=roots(g); size=sum(len(sub_paths(e)) for _,e in rt); dep=max([max(len(p) for p,_ in sub_paths(e)) for _,e in rt] or [0]); I=G[6:6+5*G[2]].reshape(-1,5)
    D=nx.DiGraph(); D.add_nodes_from(range(K))
    for k,e in rt:
        c=cells_in(e)
        for t in ([k[0]] if k[0]!='e' else [g['edges'][k[1]]['a'],g['edges'][k[1]]['b']]): D.add_edges_from((x,t) for x in c)
    for e in g['edges']: D.add_edge(e['a'],e['b']);D.add_edge(e['b'],e['a']); e['T']>=3 and D.add_edges_from([(e['tc'],e['a']),(e['tc'],e['b'])])
    for t in g['tri']: a,b,c=t['v']; D.add_edges_from((x,y) for x in t['v'] for y in t['v'] if x!=y)
    for a in range(K):
        for b in range(K):
            if g['rho'][a][b]: D.add_edge(b,a)
    U=nx.Graph(D.to_undirected()); U.remove_edges_from(nx.selfloop_edges(U)); scc=[len(c) for c in nx.strongly_connected_components(D)]; cyc=D.number_of_edges()-K+nx.number_strongly_connected_components(D)-sum(1 for u,v in D.edges if 0)
    cyc=sum(D.subgraph(c).number_of_edges()-len(c)+1 for c in nx.strongly_connected_components(D)); lap=np.sort(nx.normalized_laplacian_spectrum(U)) if U.number_of_edges() else np.zeros(K)
    mod=max([nx.algorithms.community.modularity(U,c) for c in [nx.algorithms.community.greedy_modularity_communities(U)]]) if U.number_of_edges() else 0
    fam=set(FAMILY[k] for k in SIG if (I[:,0]==OP[k]).any()); so=set(map(int,I[:,0])); ops|=so
    np_=int((P!=0).sum()); ser=json_out({k:v for k,v in g.items() if k not in('seed','lat')}).encode(); cz=len(lzma.compress(ser,format=lzma.FORMAT_RAW,filters=[{'id':lzma.FILTER_LZMA2,'preset':9}])); codes.append(ser)
    R.append([g['N']**2*(K+4*sum(c['mt']>0 for c in g['cells']))+len(g['edges'])+sum(c['S'] is not None for c in g['cells']),len(so),len(fam),G[2],size,dep,L.g_dim(G,P)-0,K,nx.density(D) if K>1 else 0,mod,lap[1] if K>1 else 0,cyc,max(scc)/K,np_,len(ser),cz]); hs.add(shash(g))
R=np.array(R,float); nm=['true dim','distinct operators','operator families','DAG nodes','tree nodes','depth','state dim','cells','coupling density','modularity','spectral gap','feedback cycles','largest SCC share','non-zero coefficients','serialized bytes','LZMA bytes']
for i,k in enumerate(nm): o[k]=[float(x) for x in np.percentile(R[:,i],[5,50,95])]
o['operators used overall']=len(ops); o['distinct architectures in 3000']=len(hs); B=[bag(new_genome(10**6+i,SP)) for i in range(300)]; d=[sdist(B[i],B[j]) for i in range(300) for j in range(i)]; o['pairwise structural distance (5,50,95%)']=[float(x) for x in np.percentile(d,[5,50,95])]
# --- source-level proxy: comment-stripped equation code, identical compressor
def strip(t): t=re.sub(r'/\*.*?\*/','',t,flags=re.S); t=re.sub(r'//[^\n]*','',t); return re.sub(r'\s+',' ',t).encode()
C=open('omef_src/omef-a-core-v2.js').read(); a=C.index('function H(s,lag,i)'); b=C.index('function makeStepper'); om=strip(C[a:b])+strip(open('omef_src/omef-a-species.js').read().split('Math.tanh=speciesTanh')[0]); E=open('engine.cpp').read(); ge=strip(E[E.index('// i[A,B] for Hermitian'):E.index('typedef std::mt19937_64 Rng')])
lz=lambda b:len(lzma.compress(b,format=lzma.FORMAT_RAW,filters=[{'id':lzma.FILTER_LZMA2,'preset':9}])); o['equation source bytes raw/LZMA: OMEF-A']=[len(om),lz(om)]; o['equation source bytes raw/LZMA: GENESIS engine']=[len(ge),lz(ge)]
json.dump(o,open('results/fingerprint.json','w'),indent=1)
for k,v in o.items(): print(k,':',np.round(v,3) if not isinstance(v[0] if isinstance(v,list) else v,str) else v)
