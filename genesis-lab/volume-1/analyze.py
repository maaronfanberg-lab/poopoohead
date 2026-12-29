"""Raw results -> numbers.tex + tables. Nothing in the paper's results is typed by hand."""
import sys,json,pickle,os
from experiments import *; from scipy import stats
IN=OUT; TX='tex/'; NUM={}; tag=lambda k,v:NUM.__setitem__(k,v)
f0=lambda x:'%d'%round(x); f1=lambda x:'%.1f'%x; f2=lambda x:'%.2f'%x; pc=lambda x:r'%.1f\%%'%(100*x); th=lambda n:f'{int(n):,}'.replace(',','\\,')
def sci(x): 
    m,e=('%.0e'%x).split('e'); return r'%s\times10^{%d}'%(m,int(e))
def boot(x,fn=np.mean,B=2000,seed=0): r=np.random.default_rng(seed); x=np.asarray(x); v=np.array([fn(x[r.integers(0,len(x),len(x))]) for _ in range(B)]); return np.percentile(v,[2.5,97.5])
def wilson(k,n,z=1.96): p=k/n; d=1+z*z/n; c=(p+z*z/2/n)/d; w=z*np.sqrt(p*(1-p)/n+z*z/4/n/n)/d; return c-w,c+w
def table(fn,rows,spec,head): open(TX+fn,'w').write(r'\begin{tabular}{@{}%s@{}}\toprule '%spec+head+r'\\\midrule '+' '.join(' & '.join(map(str,r))+r'\\' for r in rows)+r'\bottomrule\end{tabular}')
have=lambda f:os.path.exists(IN+f)
# ---------- verify + fingerprint
V=json.load(open(IN+'verify.json')); F=json.load(open(IN+'fingerprint.json')); vk=list(V)
for a,k in zip('ABC',[k for k in vk if k.startswith('fractional')]): tag('frac'+a,'%.2f'%V[k][0])
fz=V['fuzzy-sphere radius: engine vs root of mu - k r - ga r^2/4']; tag('fuzzyErr',r'\ensuremath{%s}'%sci(max(abs(fz[0]/fz[1]-1),1e-16)))
ls=V['sum of all 27 Lyapunov exponents vs exact mean divergence']; tag('lyapSum','%.4f'%ls[0]); tag('lyapDiv','%.4f'%ls[1]); p_=V['parity typing: laws typed symmetric / worst violation / symmetric but untyped']; tag('parT',p_[0]); tag('parU',p_[2])
iso=[V[k] for k in vk if k.startswith('isospectral')]
def cn(l): return r'(%s)'%',\\ '.join(x if 'e' not in x else r'%s\!\cdot\!10^{%d}'%(x.split('e')[0],int(x.split('e')[1])) for x in l)
tag('cntM',cn(F['matrix expressions by depth (K=4,1 tensor)'])); tag('cntS',cn(F['scalar expressions by depth'])); tag('growth',f1(F['growth constant per node (n=60)'])); tag('vacRej',pc(F['share of raw typed draws rejected as vacuous']))
table('t_verify.tex',[('Casimir spectrum and multiplicities, $N=2..6$','Lemma \\ref{lem:decomp}','$%s$'%sci(V[vk[0]])),('Trace of Jacobian vs closed form, relative','Theorem \\ref{thm:div}','$%s$'%sci(V[vk[1]])),('$\\nabla\\cdot\\cb{LW}W=0$, $L$ self-adjoint','Lemma \\ref{lem:trace}','$%s$'%sci(V[vk[2]])),('Eigenvalue drift under transport, $t=50$, $dt=.02\\,/\\,.01$','Theorem \\ref{thm:skel}','$%s\\,/\\,%s$'%(sci(iso[0]),sci(iso[1]))),('Energy drift of a neutral triad, $t=50$','Theorem \\ref{thm:diss}','$%s$'%sci(V['neutral triad energy drift t=50'])),('Fuzzy-sphere radius vs root of \\eqref{eq:fuzzy}, relative','Prop. \\ref{prop:fuzzy}',NUM['fuzzyErr']),('$SU(2)$ covariance of typed-symmetric laws','Theorem \\ref{thm:sym}','$%s$'%sci(V['SU(2) covariance of typed-symmetric laws: worst rel. error'])),('Sum of 27 Lyapunov exponents / mean divergence','Theorem \\ref{thm:div}','$%s\\,/\\,%s$'%(NUM['lyapSum'],NUM['lyapDiv'])),('Fuzzy sphere of spin $j$: zero set at $|x|=j$, index 1','Theorem \\ref{thm:mem}','grid exact')],'llr','Check & Claim & Error or value')
q=lambda k,d=0:'%s&%s&%s'%tuple(('%.'+str(d)+'f')%x for x in F[k])
rows=[(n,q(k,d)) for n,k,d in(('distinct operators (of %d)'%F['operators used overall'],'distinct operators',0),('operator families','operator families',0),('expression graph nodes after sharing','DAG nodes',0),('expression tree nodes','tree nodes',0),('expression depth','depth',0),('cells $K$','cells',0),('directed coupling density','coupling density',2),('modularity of coupling graph','modularity',2),('Laplacian spectral gap (normalised)','spectral gap',2),('independent feedback cycles','feedback cycles',0),('share of cells in one feedback component','largest SCC share',2),('non-zero coefficients','non-zero coefficients',0),('canonical serialisation, bytes','serialized bytes',0),('LZMA2 description length, bytes','LZMA bytes',0))]
if 'true dim' in F: rows.insert(5,('independent state dimension',q('true dim')))
table('t_struct.tex',rows,'lrrr','Quantity per law&5\\%&median&95\\%')
sd=F['pairwise structural distance (5,50,95%)']; tag('sdMed',f2(sd[1])); tag('arch',th(F['distinct architectures in 3000'])); a=F['equation source bytes raw/LZMA: OMEF-A'];b=F['equation source bytes raw/LZMA: GENESIS engine']; tag('omefBytes',th(a[1])); tag('genBytes',th(b[1]))
# ---------- main
M=np.load(IN+'main.npz'); R,HH=M['R'],M['H']; n=len(R); live=R[:,50]>0; tag('nMain',th(n)); tag('nBad',int(R[:,46].sum())); tag('nViol',int((R[:,54]==0).sum())); rt=(R[:,47]/R[:,55]); tag('ratioMax',f2(rt.max())); tag('ratioMed',f2(np.median(rt))); tag('failUp',r'\ensuremath{%s}'%sci(3/n))
lo,hi=wilson(live.sum(),n); tag('live',pc(live.mean())); tag('liveCI','[%.1f, %.1f]\\%%'%(100*lo,100*hi)); tag('nLive',th(live.sum())); tag('uniqArch',th(len(set(HH)))); tag('secs',f2(R[:,52].mean()))
Fm=R[live][:,:46]; iB=R[live][:,58]; gl=R[live][:,63]
def aniso(m): return 10**Fm[m,1]
s0=(gl==2); tag('nSym',th(s0.sum()))
nl=[any(l[0]=='ETA' for _,e in roots(g) for l in leaves(e)) or any(c['ze']>0 for c in g['cells']) for g in (new_genome(10**6+i,SP) for i in range(3000))]; tag('noisy',pc(np.mean(nl))); nl=np.array(nl); lv3=R[:3000,50]>0; tag('liveNoisy',pc(lv3[nl].mean())); tag('liveQuiet',pc(lv3[~nl].mean()))
from scipy.stats import mannwhitneyu,spearmanr
def cliff(a,b): u=mannwhitneyu(a,b); return 2*u.statistic/len(a)/len(b)-1,u.pvalue
d,p=cliff(aniso(s0),aniso(~s0)); tag('isoSym',f2(np.median(aniso(s0)))); tag('isoLab',f2(np.median(aniso(~s0)))); tag('isoCliff',f2(d)); tag('isoP',r'\ensuremath{%s}'%sci(max(p,1e-300)) if p<.01 else f2(p))
lv={}; 
for nm,col in(('N',56),('K',57)): lv[nm]=[(int(v),live[R[:,col]==v].mean(),(R[:,col]==v).sum()) for v in np.unique(R[:,col])]
tag('liveByN',', '.join('%s'%pc(x[1]) for x in lv['N'])); tag('liveByK',', '.join('%s'%pc(x[1]) for x in lv['K']))
mu,sc=scaler([Fm]); Z=zs(Fm,mu,sc); C=np.cov(Z.T); w=np.linalg.eigvalsh(C)[::-1]; tag('featPR',f1(w.sum()**2/(w**2).sum())); tag('featNinety',int(np.searchsorted(np.cumsum(w)/w.sum(),.9)+1))
qs=np.percentile(Fm[:,13],[5,25,50,75,95]); tag('DtwoQ',', '.join(f2(x) for x in qs)); by=[('b_0',26),('b_1',27),('b_2',28)]; tag('bettiMed',', '.join('$%s$: %s'%(k,'/'.join(f0(x) for x in np.expm1(np.percentile(Fm[:,i],[50,95])))) for k,i in by)); tag('cavShare',pc((Fm[:,28]>0).mean()))
# distinguishable families: packing at the replicate threshold
if have('cmp.npz'):
    D=dict(np.load(IN+'cmp.npz')); LV=json.load(open(IN+'cmp_live.json')); G=min(map(len,D.values())); S,ZZ,h=score(D,CLOUD,reps=1,G=10**9); 
    order=['GENESIS all strands','GENESIS 3 strands','GENESIS 1 strand','OMEF 3 strands','OMEF readout','Classical chaos','Oscillator networks','Random nets','Fourier curves']; lk=lambda k:'GENESIS' if 'GEN' in k else 'OMEF' if 'OMEF' in k else k; rows=[]; BT={}
    r=np.random.default_rng(1); m=int(.8*G)
    for k in order:
        z=ZZ[k][:G]; full=holevo(z,h/2)+(reid(z),); sub=np.array([holevo(z[r.choice(G,m,replace=False)],h/2)[2] for _ in range(24)]); BT[k]=(full[2],sub.std()*np.sqrt(m/(G-m)))
        oth=[holevo(z,h*q)[2] for q in(.25,1.)]; rows.append((k,z.shape[0],pc(LV[lk(k)]),f1(full[0]),f2(full[1]),'\\textbf{%s} $\\pm$ %s'%(f1(full[2]),f1(BT[k][1])),f1(oth[0]),f1(oth[1]),f2(full[3])))
    table('t_cmp.tex',rows,'lrrrrrrrr','System&laws&alive&$\\gamma$&$\\alpha$&$\\beta=e^{\\chi}$&$\\beta(h/2)$&$\\beta(2h)$&re-id.'); tag('cmpG',G); json.dump(BT,open(IN+'beta.json','w'))
    for t,k in(('bGa','GENESIS all strands'),('bGc','GENESIS 3 strands'),('bGs','GENESIS 1 strand'),('bOc','OMEF 3 strands'),('bOr','OMEF readout')): tag(t,f1(BT[k][0])); tag(t+'E',f1(BT[k][1]))
    # bandwidth ladder and feature-block robustness for the two key contrasts
    blocks={'all cloud features':CLOUD,'without Betti and persistence':np.array([i for i in CLOUD if not(23<=i<37)]),'topology only':np.arange(23,37),'radial and distance only':np.arange(2,15)}; rows=[]
    for nm,ix in blocks.items():
        S2,Z2,h2=score(D,ix,reps=1,G=10**9); rows.append((nm,len(ix))+tuple(f1(holevo(Z2[k][:G],h2/2)[2]) for k in order[:5]))
    table('t_robust.tex',rows,'lrrrrrr','Feature set&dim&GEN all&GEN 3&GEN 1&OMEF 3&OMEF read')
    # replicate threshold -> packing on the main sample
    A=zs(D['GENESIS all strands'],mu,sc); iu=np.triu_indices(A.shape[1],1); within=np.concatenate([np.sqrt(pdist2(a))[iu] for a in A]); thr=np.quantile(within,.95); tag('packThr',f2(thr)); tag('withinMed',f2(np.median(within)))
    btw=np.sqrt(pdist2(Z[:2000]))[np.triu_indices(2000,1)]; tag('btwMed',f2(np.median(btw))); tag('btwAbove',pc((btw>thr).mean()))
    def pack(Z,t):
        c=[];curve=[]
        for i,z in enumerate(Z):
            if not c or ((np.array(c)-z)**2).sum(1).min()>t*t: c.append(z)
            curve.append(len(c))
        return curve
    pk=pack(Z,thr); nn=len(pk); tag('packN',th(pk[-1])); al=np.log(pk[-1]/pk[nn//4])/np.log(nn/(nn//4+1)); tag('packAl',f2(al)); np.save(IN+'pack.npy',np.array(pk)); tag('packHalf',th(pk[nn//2]))
    p5=pack(Z,np.median(within)); tag('packMedian',th(p5[-1])); tag('packMedAl',f2(np.log(p5[-1]/p5[nn//4])/np.log(nn/(nn//4+1)))); tag('packMedHalf',th(p5[nn//2])); np.save(IN+'pack50.npy',np.array(p5))
# ---------- Lyapunov
if have('lyap.npy'):
    Y=np.load(IN+'lyap.npy'); ok=Y[:,10]==0; Y=Y[ok]; l1=Y[:,0]; e=np.abs(Y[:,11]-Y[:,12])/2; tag('nLyap',len(Y)); al=Y[:,14]>.01; ch=(l1>.02)&al; fx=~al; tag('chaos',pc(ch.mean())); tag('chaosCI','[%.0f, %.0f]\\%%'%tuple(100*x for x in wilson(ch.sum(),len(Y)))); tag('fixed',pc(fx.mean())); tag('regular',pc((al&~ch).mean())); np_=(Y[:,:10]>.02).sum(1); tag('nposMed',f0(np.median(np_[ch]))); tag('nposMax',int(np_.max())); tag('hyper',pc((np_>1).mean())); tag('lmax','%.2f, %.2f, %.2f'%tuple(np.percentile(l1[ch],[10,50,90]))); tag('lerr',f2(np.median(e[ch])))
    ky=[];cens=0
    for r_ in Y[ch]:
        c=np.cumsum(r_[:10]); k=np.where(c<0)[0]
        if len(k)==0: cens+=1;ky.append(np.inf)
        else: k=k[0]; ky.append(k+c[k-1]/abs(r_[k]) if k else 0)
    ky=np.array(ky); tag('kyTen','%.1f'%np.percentile(ky,10,method='lower')); tag('kyCens',pc(cens/len(ky))); ncx=Y[:,13]; tag('noncomChaos',pc((ncx>.02).mean())); tag('wasChaos',pc((l1>.02).mean()))
    g3=Y[ch][:,19+13]; f13=np.isfinite(g3)&np.isfinite(ky); rr=spearmanr(ky[f13],g3[f13]); tag('kyDtwo',f2(rr.statistic)); np.savez(IN+'ky.npz',ky=ky,l1=l1,ch=ch)
# ---------- ablation
if have('abl.npz'):
    A=np.load(IN+'abl.npz'); X,nm=A['R'],list(A['names']); n0=len(X); tag('nAbl',n0); base=zs(X[:,0,:46],mu,sc); fl=np.sqrt(((zs(X[:,1,:46],mu,sc)-base)**2).sum(1)); rows=[]; rr=np.random.default_rng(0); tag('floorMed',f2(np.nanmedian(fl)))
    NMS={'-TRANS':'transport','-EXCH':'exchange','-DIFF':'diffusion','-TRI':'triads','-PUMP':'pump','-COMP':'competition','-CAS':'fractional diffusion','-DEPH':'dephasing','-DRIVE':'drive','-MEM':'memory','-PLAS':'plasticity','-SWIT':'law switching','-NOISE':'noise','-LAB':'anisotropy tensors','-NONC':'all commutators','-TRANS-TRI':'transport + triads','-EXCH-TRI':'exchange + triads','-DEPH-LAB':'dephasing + tensors','-MEM-PLAS':'memory + plasticity','-EXCH-DIFF':'exchange + diffusion'}
    ex_={}
    for j,k in enumerate(nm):
        if j<2: continue
        L=X[:,j,50]>0; z=zs(X[:,j,:46],mu,sc); chg=np.sqrt(((z-base)**2).sum(1)); touched=np.any(np.abs(X[:,j,:46]-X[:,0,:46])>1e-9,1)|~L; g_=L&touched; eff=chg[g_]-fl[g_]; ci=boot(eff,np.nanmedian,500) if g_.sum()>8 else (np.nan,np.nan); pv=stats.wilcoxon(eff).pvalue if g_.sum()>10 else 1; ex_[k]=np.nanmedian(eff); v=vendi(np.nan_to_num(z[L][rr.permutation(L.sum())[:110]]),6.) if L.sum()>=110 else np.nan; rows.append((NMS[k],pc(touched.mean()),pc(L.mean()),'%.1f'%np.nanmedian(chg[g_]),'%.1f [%.1f, %.1f]'%(ex_[k],*ci),'$%s$'%sci(max(pv*(len(nm)-2),1e-99)) if pv*(len(nm)-2)<.05 else 'n.s.','--' if np.isnan(v) else f1(v),'%+.0f\\%%'%(100*(X[:,j,52].sum()/X[:,0,52].sum()-1))))
    v0=vendi(base[rr.permutation(n0)[:110]],6.); tag('ablV',f1(v0)); table('t_abl.tex',rows,'lrrrrrrr','Removed&laws touched&alive&change&excess over floor&$p$ (Bonf.)&diversity&cost'); json.dump(ex_,open(IN+'abl_sum.json','w'))
    top=sorted([(v,k) for k,v in ex_.items() if k.count('-')==1],reverse=True); tag('ablTop',', '.join(NMS[k] for v,k in top[:4])); tag('ablLow',', '.join(NMS[k] for v,k in top[::-1][:3]))
# ---------- homogenization
if have('hom.npz'):
    H=np.load(IN+'hom.npz'); ms_=[1,2,4,8,16]; Hs={m:H[str(m)] for m in ms_}; rows=[]; hb={}
    gmin=min((h_[:,:,50]>0).all(1).sum() for h_ in Hs.values()); r=np.random.default_rng(0); hh=6.
    for m in ms_:
        ok=(Hs[m][:,:,50]>0).all(1); z=zs(Hs[m][ok][:,:,:46],mu,sc); v=np.array([holevo(z[r.choice(len(z),gmin,replace=False)],hh) for _ in range(12)]); g_=z.mean(1); between=np.sqrt(np.median(pdist2(g_)[np.triu_indices(len(g_),1)])); rows.append((m,ok.sum(),pc((Hs[m][:,:,50]>0).mean()),f1(v[:,0].mean()),f2(v[:,1].mean()),'\\textbf{%s} $\\pm$ %s'%(f1(v[:,2].mean()),f1(v[:,2].std())),f2(between),f2(np.median(10**Hs[m][ok][:,:,1])))); hb[m]=v[:,2].mean()
    table('t_hom.tex',rows,'rrrrrrrr','$m$&laws&alive&$\\gamma$&$\\alpha$&$\\beta$&median distance&$\\lambda_3/\\lambda_1$'); tag('homA',f1(hb[1])); tag('homB',f1(hb[16])); tag('homG',gmin); json.dump(hb,open(IN+'hom_sum.json','w'))
# number of cells: does K add diversity or saturate?
rows=[]; r=np.random.default_rng(0)
for K_ in range(2,7):
    z=Z[R[live][:,57]==K_]; v=[vendi(z[r.choice(len(z),400,replace=False)],6.) for _ in range(5)]; rows.append((K_,th(len(z)),pc(lv['K'][K_-2][1]),f1(np.mean(v))+' $\\pm$ '+f1(np.std(v))))
table('t_K.tex',rows,'rrrr','$K$&laws alive&alive&Vendi (400 laws)'); tag('KtwoV',rows[0][3]); tag('KsixV',rows[-1][3]); tag('KfourV',rows[2][3])
# ---------- parameters
if have('jac.npz'):
    J=np.load(IN+'jac.npz'); rows=[]
    for s in J:
        Y=J[s]; np_=Y.shape[1]; A_=zs(Y[0],mu,sc); A_=np.nan_to_num((A_[:,0]-A_[:,1])/(2*np.log(1.1))); N0=zs(Y[1],mu,sc); N0=np.nan_to_num((N0[:,0]-N0[:,1])/(2*np.log(1.1))); s1=np.linalg.svd(A_,compute_uv=False); s0_=np.linalg.svd(N0,compute_uv=False); er=int((s1>s0_[0]).sum()); act=(np.sqrt((A_**2).sum(1))>np.quantile(np.sqrt((N0**2).sum(1)),.95)).mean(); pr=(s1**2).sum()**2/(s1**4).sum(); pa=s1[:len(s0_)]>s0_; pa=int(np.argmin(pa)) if not pa.all() else len(pa); rows.append((np_,er,act,pr,(s1>.1*s1[0]).sum(),(s1>.01*s1[0]).sum(),pa))
    P_=np.array(rows,float); tag('nJac',len(P_)); tag('parN','%d--%d'%(P_[:,0].min(),P_[:,0].max())); tag('effRank','%.0f (range %d--%d)'%(np.median(P_[:,1]),P_[:,1].min(),P_[:,1].max())); tag('actShare',pc(P_[:,2].mean())); tag('rankTen','%.0f'%np.median(P_[:,4])); tag('rankHun','%.0f'%np.median(P_[:,5])); tag('parAn','%.0f (range %d--%d)'%(np.median(P_[:,6]),P_[:,6].min(),P_[:,6].max())); tag('jacPR',f1(np.median(P_[:,3])))
if have('sobol.npz'):
    Y=np.load(IN+'sobol.npz')['Y']; out=[]
    for y in Y:
        z=np.nan_to_num(zs(y,mu,sc)); A_,B_=z[0],z[1]; v=np.concatenate([A_,B_]).var(0)+1e-9; T=np.array([((A_-z[2+i])**2).mean(0)/2 for i in range(11)]); S1=np.array([(B_*(z[2+i]-A_)).mean(0) for i in range(11)]); wt=v>.02; out.append((T[:,wt].sum(1)/v[wt].sum(),S1[:,wt].sum(1)/v[wt].sum()))
    O=np.array(out); T,S1=O[:,0],O[:,1]; tag('nSob',len(Y)); tag('sobSeed',f2(T[:,10].mean())); rows=[(MSN[i],f2(T[:,i].mean()),'%.2f--%.2f'%(T[:,i].min(),T[:,i].max()),f2(S1[:,i].mean()),'%d/%d'%((T[:,i]>.05).sum(),len(Y))) for i in np.argsort(-T[:,:10].mean(0))]+[('\\emph{initial state (reference)}',f2(T[:,10].mean()),'%.2f--%.2f'%(T[:,10].min(),T[:,10].max()),f2(S1[:,10].mean()),'')]; table('t_sobol.tex',rows,'lrrrr','Control&total effect&range over laws&first order&laws with effect $>.05$'); tag('sobInter',pc(1-S1.sum(1).mean()))
# ---------- mutation + evolution
if have('mut.npz'):
    Q=np.load(IN+'mut.npz'); za,zb=zs(Q['a'][:,:46],mu,sc),zs(Q['b'][:,:46],mu,sc); d=np.sqrt(((za-zb)**2).sum(1)); kd,ok=Q['kind'],Q['ok']; lb=Q['b'][:,50]==1; rows=[]; nm={'coef':'coefficients only ($\\pm25\\%$)','replace':'replace operator','regrow':'regrow subtree','reindex':'rewire a leaf','edge+':'add edge','edge-':'remove edge','edgeT':'change edge operator','tri+':'add triad','tri-':'remove triad','mech':'toggle mechanism','cell+':'add cell','cell-':'remove cell','dimN':'change $N$','memory':'change memory','comp':'change competition','crossover':'crossover','floor':'\\emph{state perturbed $10^{-4}$, new noise}','reseed':'\\emph{new initial state, new noise}'}
    for k in nm:
        i=kd==k
        if not i.any(): continue
        g_=i&ok&lb; rows.append((nm[k],i.sum(),pc(ok[i].mean()),pc(lb[i&ok].mean()),int(np.nansum(Q['b'][i&ok][:,46])),f2(np.nanmedian(Q['sd'][i&ok])),'%.1f'%np.nanmedian(d[g_]),'%.1f--%.1f'%tuple(np.nanpercentile(d[g_],[25,75]))))
    table('t_mut.tex',rows,'lrrrrrrr','Mutation&tried&well typed&alive&failed&structural dist.&geometric dist.&quartiles'); st=~np.isin(kd,['coef','floor','reseed','crossover'])
    a_=d[(kd=='coef')&lb];b_=d[st&ok&lb]; c_,p=cliff(b_[np.isfinite(b_)],a_[np.isfinite(a_)]); tag('mutCoef',f1(np.nanmedian(a_))); tag('mutStr',f1(np.nanmedian(b_))); tag('mutCliff',f2(c_)); tag('mutP',r'\ensuremath{%s}'%sci(p) if p<.05 else 'n.s.'); tag('mutAcc',pc(ok[st].mean())); tag('mutLive',pc(lb[st&ok].mean())); tag('mutBad',int(np.nansum(Q['b'][ok][:,46]))); tag('mutN',th(ok.sum()))
if have('evo.npz'):
    E_=np.load(IN+'evo.npz'); FE=E_['F']; n1=min(len(FE),nn); t_=thr; a_=pack(FE[:n1],t_)[-1]; r=np.random.default_rng(0); b_=[pack(Z[r.choice(len(Z),n1,replace=False)],t_)[-1] for _ in range(10)]; tag('evoN',th(n1)); tag('evoPack',th(a_)); tag('rndPack','%.0f $\\pm$ %.0f'%(np.mean(b_),np.std(b_))); v=vendi(FE[:n1],6.); u=[vendi(Z[r.choice(len(Z),n1,replace=False)],6.) for _ in range(5)]; tag('evoV',f1(v)); tag('rndV','%.1f $\\pm$ %.1f'%(np.mean(u),np.std(u))); lg=E_['log']; tag('evoLiveA',pc(lg[0,1])); tag('evoLiveB',pc(lg[-6:,1].mean())); tag('evoBad',int(lg[:,2].sum())); tag('evoEv',th(lg[-1,0]))
    nb_=np.sqrt(pdist2(FE,Z).min(1)); t2=np.median(within); tag('evoNew',pc((nb_>t2).mean())); tag('evoPackB',th(pack(FE[:n1],t2)[-1])); b2=[pack(Z[r.choice(len(Z),n1,replace=False)],t2)[-1] for _ in range(5)]; tag('rndPackB','%.0f $\\pm$ %.0f'%(np.mean(b2),np.std(b2))); u=np.sqrt(pdist2(Z[:1300],Z[1300:]).min(1)); tag('rndNew',pc((u>t2).mean()))
# ---------- convergence
if have('conv.npy'):
    C_=np.load(IN+'conv.npy'); e=C_[:,:4]; sl=np.log2(e[:,:-1]/e[:,1:]); g_=(e[:,3]>1e-13)&(e[:,0]<.3); tag('order',f2(np.median(sl[g_][:,1]))); tag('nConv',len(C_)); tag('errDt',r'\ensuremath{%s}'%sci(np.median(e[:,1]))); a_,b_,c_=(zs(C_[:,4+46*i:4+46*(i+1)],mu,sc) for i in range(3)); L=C_[:,-1]>0; d1=np.sqrt(((a_-b_)**2).sum(1))[L]; d2=np.sqrt(((a_-c_)**2).sum(1))[L]; tag('convD',f2(np.nanmedian(d1))); tag('convS',f2(np.nanmedian(d2)))
if have('mem.npy'):
    m_=np.load(IN+'mem.npy'); y=m_[:,2:27].reshape(-1,5,5); idx=y[:,:,0]; any_=(idx>0).any(1); my=m_[:,1]; tag('nMem',len(m_)); 
    for t,c in(('memNone',my<0),('memNeu',my==0),('memChi',my==1)): tag(t,'%d/%d'%(any_[c].sum(),c.sum()))
    b=y[idx>0]; tag('memMulti',pc((b[:,1]>1).mean())); tag('memTor',pc((b[:,2]>0).mean())); tag('memCav',pc((b[:,3]>0).mean())); ch_=[len({tuple(q[1:4]) for q in yy if q[0]>0}|({(0,)} if (yy[:,0]==0).any() else set()))>1 for yy in y[any_]]; tag('memChange',pc(np.mean(ch_))); tag('memIdx',int(np.nanmax(idx)))
if have('sig.pkl'):
    Q=pickle.load(open(IN+'sig.pkl','rb')); same=[];dif=[];keep=[];rn=[]; r=np.random.default_rng(0); ncl=[]
    def stat(sg_,D_): 
        s=np.array([[x==y for y in sg_] for x in sg_]); iu=np.triu_indices(len(sg_),1); s,dd=s[iu],D_[iu]; return (np.median(dd[~s])-np.median(dd[s])) if s.any() and (~s).any() else np.nan
    st_=[];nul=[]
    for K_,N_,o in Q:
        keep+=[a==b for A_,B_,_,_ in o for a,b in zip(A_,B_)]; o=[q for q in o if np.isfinite(q[3]).all()]
        if len(o)<6: continue
        z=zs(np.array([q[3] for q in o]),mu,sc); D_=np.sqrt(pdist2(z)); sg_=[q[1] for q in o]; v=stat(sg_,D_); ncl.append(len(set(sg_)))
        if np.isnan(v): continue
        st_.append(v); nul.append([stat([sg_[i] for i in r.permutation(len(sg_))],D_) for _ in range(200)])
    st_=np.array(st_);nul=np.array(nul); T_=np.median(st_); N_=np.nanmedian(nul,0); tag('sigKeep',pc(np.mean(keep))); tag('sigLaws',len(st_)); tag('sigGap',f2(T_)); tag('sigCI','[%.2f, %.2f]'%tuple(boot(st_,np.median))); tag('sigP','%.3f'%((1+(N_>=T_).sum())/(1+len(N_)))); tag('sigPos',pc((st_>0).mean())); tag('sigCl',f1(np.mean(ncl)))
if have('iso.npy'):
    I=np.load(IN+'iso.npy'); ac=(I[:,3]>.02)|np.load(IN+'iso_noisy.npy'); sy=I[(I[:,1]==1)&ac]; an=I[(I[:,1]==0)&ac]; tag('isoNs',len(sy)); tag('isoNa',len(an)); tag('isoSa',f2(np.median(sy[:,4]))); tag('isoSb',f2(np.median(sy[:,10]))); tag('isoAa',f2(np.median(an[:,4]))); tag('isoAb',f2(np.median(an[:,10]))); c_,p=cliff(sy[:,10],an[:,10]); tag('isoC',f2(c_)); tag('isoPl',r'\ensuremath{%s}'%sci(p) if p<.05 else r'\ensuremath{p=%.2f}'%p); tag('isoMsa',f2(np.median(sy[:,5]))); tag('isoMsb',f2(np.median(sy[:,11]))); tag('isoMaa',f2(np.median(an[:,5]))); tag('isoMab',f2(np.median(an[:,11]))); c_,p=cliff(sy[:,11],an[:,11]); tag('isoMp',r'\ensuremath{p=%.3f}'%p)
# ---------- pilot tables
PL='';here=os.path.dirname(os.path.abspath(__file__))+'/'
D4=dict(np.load(here+'pilot4.npz')); S4,Z4,h4=score(D4,CLOUD,reps=1,G=10**9); g4=min(map(len,D4.values())); D2=np.load(here+'pilot2.npz'); D2={k:D2[k][(D2[k][:,:,50]>0).all(1)][:,:,:46] for k in D2}; g2=min(map(len,D2.values())); S2_,Z2_,h2_=score(D2,CLOUD,reps=1,G=10**9); r=np.random.default_rng(0)
v2={k:np.mean([holevo(z[r.choice(len(z),g2,replace=False)],h2_/2)[2] for _ in range(8)]) for k,z in Z2_.items()}; v4={k:holevo(z[:g4],h4/2)[2] for k,z in Z4.items()}
P3=np.load(here+'pilot3.npy'); ok=np.isfinite(P3[...,0]).all((1,2)); P3=P3[ok]; m3,s3=scaler([P3.reshape(-1,46)]); Z3=zs(P3,m3,s3); h3=np.sqrt(np.median(pdist2(Z3.reshape(-1,46)[::3]))); pn=['all strands, raw position','moving strands only','strands centred on their means','moment of $W_a^2$','spectral invariants $\\tr W^k$','largest strand only']; v3=[holevo(Z3[:,:,i],h3/2)[2] for i in range(6)]
L_=[('first prior (%d laws)'%g2,f1(v2['V1'])),('anchored prior (%d laws)'%g2,f1(v2['V2'])),('anchored prior',f1(v4['P2 multi'])),('hierarchical prior',f1(v4['P3 multi'])),('hierarchical, 3 strands',f1(v4['P3 3-strand'])),('hierarchical, 1 strand',f1(v4['P3 single']))]
table('t_pilot.tex',[(a_,b_,c_,f1(d_)) for (a_,b_),(c_,d_) in zip(L_,zip(pn,v3))],'lr@{\qquad}lr','Sampling prior&$\\beta$&Projection&$\\beta$'); tag('pilG',g4); tag('pilP',int(ok.sum()))
tag('dagMed',f0(F['DAG nodes'][1])); tag('lzMed',f0(F['LZMA bytes'][1]))
open(TX+'numbers.tex','w').write('\n'.join(r'\newcommand{\%s}{%s}'%(k,v) for k,v in NUM.items())+'\n'); json.dump({k:str(v) for k,v in NUM.items()},open(IN+'numbers.json','w'),indent=1)
if __name__=='__main__': print('\n'.join('%s = %s'%kv for kv in NUM.items()))
