"""Volume II: raw results -> tex2/numbers.tex + tables. Nothing in the results sections is typed by hand. python3 analyze2.py <section ...|all>"""
import sys,json,os,time,numpy as np
from scipy import stats
from bench import scaler,zs,pdist2,holevo,vendi,reid
from dyn import DN
D='data/confirm-1/'; TX='tex2/'; os.makedirs(TX,exist_ok=True); os.makedirs('res',exist_ok=True); CL=np.arange(37)
SY=[('v2','GENESIS, Volume II'),('v1','GENESIS, Volume I'),('omef','OMEF'),('g_rnn','Random recurrent nets'),('g_zoo','Classical chaos'),('g_osc','Coupled oscillators'),('g_four','Random Fourier curves'),('g_lab','24-variable oscillator genomes')]
VW=['all strands','three strands','largest strand','one mixed filament']
f0=lambda x:'%d'%round(x); f1=lambda x:'%.1f'%x; f2=lambda x:'%.2f'%x; f3=lambda x:'%.3f'%x; pc=lambda x:r'%.1f\%%'%(100*x); th=lambda n:f'{int(round(n)):,}'.replace(',','\\,')
def sci(x): 
    if x==0: return '0'
    m,e=('%.0e'%x).split('e'); return r'\ensuremath{%s\times10^{%d}}'%(m,int(e))
def pv(p): return sci(p) if p<.001 else '%.3f'%p
def wilson(k,n,z=1.96): p=k/n; d=1+z*z/n; c=(p+z*z/2/n)/d; w=z*np.sqrt(p*(1-p)/n+z*z/4/n/n)/d; return c-w,c+w
def boot(x,fn=np.median,B=1000): r=np.random.default_rng(0); x=np.asarray(x); return np.percentile([fn(x[r.integers(0,len(x),len(x))]) for _ in range(B)],[2.5,97.5])
def table(fn,rows,spec,head): open(TX+fn+'.tex','w').write(r'\begin{tabular}{@{}%s@{}}\toprule '%spec+head+r'\\\midrule '+' '.join(' & '.join(map(str,r))+r'\\' for r in rows)+r'\bottomrule\end{tabular}')
L=lambda k:np.load(D+k+'.npz')
NUM={}
def tag(k,v): assert k.isalpha(),k; NUM[k]=str(v)
def save(sec): json.dump(NUM,open(f'res/num_{sec}.json','w'),indent=1); NUM.clear()
def refscale():
    """one yardstick for every section: robust centre/scale over the pooled replicated clouds, equal number of laws per system, all-strand and largest-strand views"""
    if os.path.exists('res/scale.npz'): z=np.load('res/scale.npz'); return z['mu'],z['sc'],float(z['h']),int(z['G'])
    A={k:L('rep_'+k)['F'] for k,_ in SY}; A={k:a[np.isfinite(a[:,:,:,0]).all((1,2))] for k,a in A.items()}; G=min(1000,min(map(len,A.values()))); P=np.concatenate([a[:G].reshape(-1,46) for a in A.values()]); mu,sc=scaler([P]); q=P[np.random.default_rng(0).choice(len(P),4000,replace=False)]; h=np.sqrt(np.median(pdist2(zs(q,mu,sc)[:,CL])))/2; np.savez('res/scale.npz',mu=mu,sc=sc,h=h,G=G); return mu,sc,h,G
def jack(z,h,J=10):
    """estimate and delete-a-group jackknife standard error of (gamma, alpha, beta)"""
    G=len(z); full=np.array(holevo(z,h)); b=np.array([holevo(z[np.arange(G)%J!=j],h) for j in range(J)]); return full,np.sqrt((J-1)/J*((b-b.mean(0))**2).sum(0))
def sec_beta():
    mu,sc,h,G=refscale(); tag('G',th(G)); tag('bw',f2(h)); rows=[]; R={}
    for k,nm in SY:
        z_=L('rep_'+k); F=z_['F']; ok=np.isfinite(F[:,:,:,0]).all((1,2)); o=[]
        for v in range(4):
            z=zs(F[ok][:G,:,v],mu,sc)[:,:,CL].astype(float); f,e=jack(z,h); rr=reid(z); R[f'{k}/{v}']=(f.tolist(),e.tolist(),rr); o.append(r'\textbf{%s} $\pm$ %s'%(f1(f[2]),f1(e[2])))
            print(k,VW[v],f.round(2),e.round(2),round(rr,3),flush=True)
        rows.append((nm,pc(np.isfinite(F[:,:,0,0]).mean()),*o))
        if k in('v1','v2'): tag('repBad'+('B' if k=='v2' else 'A'),int(z_['B'][:,:,0].sum())); tag('repViol'+('B' if k=='v2' else 'A'),int(z_['B'][:,:,1].sum()))
    table('t_beta',rows,'lrrrrr','System&alive in all 4 runs&'+'&'.join(VW)); json.dump(R,open('res/beta.json','w'))
    table('t_beta2',[(nm,*[x for v in(0,2) for x in(f1(R[f'{k}/{v}'][0][0]),f2(R[f'{k}/{v}'][0][1]),f2(R[f'{k}/{v}'][2]))]) for k,nm in SY],'lrrrrrr',r'&\multicolumn{3}{c}{all strands}&\multicolumn{3}{c}{largest strand}\\ System&$\gamma$&$\alpha$&re-id.&$\gamma$&$\alpha$&re-id.')
    nmv='ABCD'
    for k,t in(('v2','n'),('v1','o'),('omef','m')):
        for v in range(4): a=R[f'{k}/{v}']; tag(t+'b'+nmv[v],f1(a[0][2])); tag(t+'e'+nmv[v],f1(a[1][2])); tag(t+'r'+nmv[v],f2(a[2]))
    for v in range(4):
        for a,b,t in(('v2','omef','gapm'),('v2','v1','gapo')): x,y=R[f'{a}/{v}'],R[f'{b}/{v}']; d=x[0][2]-y[0][2]; s=np.hypot(x[1][2],y[1][2]); tag(t+nmv[v],('+' if d>0 else '$-$')+f1(abs(d))); tag(t+'z'+nmv[v],('' if d>0 else '$-$')+f1(abs(d/s)))
def sec_parts():
    """gamma, alpha and a few further entries of beta.json under names of their own; results of the follow-up tests"""
    R=json.load(open('res/beta.json'))
    for k,t in(('v2','n'),('v1','o'),('omef','m'),('g_rnn','w')):
        for v,c in((0,'A'),(1,'B'),(2,'C')): a=R[f'{k}/{v}']; tag(t+'g'+c,f1(a[0][0])); tag(t+'a'+c,f2(a[0][1]))
        if k=='g_rnn': tag('wbB',f1(R['g_rnn/1'][0][2])); tag('wbC',f1(R['g_rnn/2'][0][2])); tag('wrB',f2(R['g_rnn/1'][2]))
    Y=np.load('data/guess.npy'); tag('guN',len(Y)); tag('guGone',int((Y[:,1]<=.02).sum()))
    for k,t in(('v2','n'),('omef','m')): tag(t+'Lag',f0(np.nanmedian(L('big_'+k)['D'][:,0])))
def sec_big():
    mu,sc,h,_=refscale(); rows=[]; dr=[]; cp=[]; KD=['perm entropy','SampEn s1','SampEn s16','RQA determinism','RQA laminarity','speed CV','MI mean','MI surrogate','MST leaves','MST branch points','MST diameter']; T={}; Z={}; r=np.random.default_rng(0)
    for k,nm in SY:
        z=L('big_'+k); F,B,Y=z['F'],z['B'],z['D']; ok=np.isfinite(F[:,0,0]); n=len(F); lo,hi=wilson(ok.sum(),n); T[k]=B[:,2].mean(); Z[k]=zs(F[ok][:,0],mu,sc)[:,CL].astype(float); d={x:Y[ok][:,DN.index(x)] for x in KD}
        va=[vendi(Z[k][r.choice(len(Z[k]),3000,replace=False)],h) for _ in range(3)] if len(Z[k])>=3000 else [np.nan]
        rows.append((nm,th(n),pc(ok.mean()),'[%.1f, %.1f]'%(100*lo,100*hi),int(B[:,0].sum()) if k in('v1','v2') else '--',int(B[:,1].sum()) if k in('v1','v2') else '--',f2(T[k]),f1(np.mean(va))+r' $\pm$ '+f1(np.std(va))))
        dr.append((nm,)+tuple('%s \\,{\\scriptsize[%s,\\,%s]}'%tuple((f2 if np.nanmedian(np.abs(d[x]))<20 else f0)(q) for q in np.nanpercentile(d[x],[50,25,75])) if np.isfinite(d[x]).mean()>.2 else '--' for x in KD)); print(nm,rows[-1],flush=True)
    table('t_big',rows,'lrrrrrrr',r'System&laws&alive&95\%&failed&bound broken&CPU s/run&diversity')
    I=[0,2,3,4]; J=[5,6,7,8,9]; hd={'perm entropy':'permutation entropy','SampEn s1':'sample entropy, scale 1','SampEn s16':'sample entropy, scale 16','RQA determinism':'recurrence determinism','RQA laminarity':'laminarity','speed CV':'speed variation','MI mean':'mutual inform.\\ (nats)','MI surrogate':'same, time-shifted','MST leaves':'tree leaves','MST branch points':'tree branch points','MST diameter':'tree diameter'}
    for t,ix in(('t_dynA',I),('t_dynB',J)): table(t,[(x[0],)+tuple(x[1+i] for i in ix) for x in dr],'l'+'r'*len(ix),'System&'+'&'.join(hd[KD[i]] for i in ix))
    for k,t in(('v2','n'),('v1','o'),('omef','m')): 
        z=L('big_'+k); ok=np.isfinite(z['F'][:,0,0]); Y=z['D'][ok]; tag(t+'Live',pc(ok.mean())); tag(t+'Cpu',f2(T[k])); mi,su=Y[:,DN.index('MI mean')],Y[:,DN.index('MI surrogate')]; g=np.isfinite(mi)&np.isfinite(su); tag(t+'Mi',f2(np.median(mi[g]))); tag(t+'Sur',f2(np.median(su[g]))); tag(t+'MiAbove',pc((mi[g]>2*su[g]+.02).mean())); tag(t+'Pe',f2(np.nanmedian(Y[:,1]))); tag(t+'Det',f2(np.nanmedian(Y[:,7])))
    z=L('big_v2'); tag('bigN',th(len(z['F']))); tag('bigBad',int(z['B'][:,0].sum())); tag('bigViol',int(z['B'][:,1].sum())); tag('bigUp',sci(3/len(z['F'])))
    C=min(3500*T[k] for k in('v2','omef')); 
    for k,t in(('v2','n'),('omef','m')): m=min(int(C/T[k]),len(Z[k])); v=[vendi(Z[k][r.choice(len(Z[k]),m,replace=False)],h) for _ in range(3)]; tag(t+'EqN',th(m)); tag(t+'EqV',f1(np.mean(v))); print('equal CPU',k,m,np.mean(v))
    tag('eqC',th(C))
def sec_lyap():
    Y=L('lyap')['Y']; ne=24; ok=Y[:,ne]==0; Y=Y[ok]; l=Y[:,:ne]; al=Y[:,ne+1]>.01; ch=(l[:,0]>.02)&al; npos=(l>.02).sum(1); tag('lyN',len(Y)); tag('lyCh',pc(ch.mean())); tag('lyCI','[%.0f, %.0f]\\%%'%tuple(100*x for x in wilson(ch.sum(),len(Y)))); tag('lyFix',pc((~al).mean())); tag('lyReg',pc((al&~ch).mean())); tag('lyNo',pc((Y[:,ne+2]>.02).mean())); tag('lyNt',pc((Y[:,ne+3]>.02).mean())); tag('lyAny',pc((l[:,0]>.02).mean())); tag('lyPos',f0(np.median(npos[ch]))); tag('lyPosMax',int(npos.max()))
    ky=[]
    for q in l[ch]: c=np.cumsum(q); j=np.where(c<0)[0]; ky.append(np.inf if len(j)==0 else (j[0]+c[j[0]-1]/abs(q[j[0]]) if j[0] else 0))
    ky=np.array(ky); tag('kyQ',', '.join(f1(x) if np.isfinite(x) else '$>$24' for x in np.percentile(ky,[25,50,75],method='lower'))); tag('kyC',pc(np.isinf(ky).mean())); print(NUM)
def sec_abl():
    from lab import AB
    mu,sc,h,_=refscale(); F=L('abl')['F']; b=np.isfinite(F[:,0,0,0])&np.isfinite(F[:,1,0,0]); F=F[b]; rows=[]; NM=dict(TRANS='transport',EXCH='exchange',DIFF='diffusion',TRI='triads',PUMP='pump',COMP='competition',CAS='fractional diffusion',DEPH='dephasing',DRIVE='drive',MEM='memory',PLAS='plasticity',SWIT='law switching',NOISE='noise',LAB='anisotropy tensors',NONC='all commutators',TWIST='scale twist',BREATH='breathing pump')
    z=[zs(F[:,:,v],mu,sc)[:,:,CL].astype(float) for v in(0,1)]; fl=[np.sqrt(((q[:,1]-q[:,0])**2).sum(1)) for q in z]; tag('abN',len(F)); tag('abFloor',f2(np.median(fl[0]))); E={}
    for j,k in enumerate(AB):
        q=F[:,2+j]; lv=np.isfinite(q[:,0,0]); t=lv&(np.abs(q[:,0]-F[:,0,0]).max(1)>1e-9); o=[]; to=t|~lv
        for v in(0,1): d=np.sqrt(((z[v][t,2+j]-z[v][t,0])**2).sum(1)); e=d-fl[v][t]; p=min(1,stats.wilcoxon(e).pvalue*17); o+=[f2(np.median(e))+' {\\scriptsize[%s, %s]}'%tuple(f2(x) for x in boot(e)),pv(p)]; E[k,v]=(np.median(e),p)
        rows.append((E[k,0][0],(NM[k],int(to.sum()),pc(lv[to].mean()),*o)))
    rows.sort(key=lambda x:-x[0]); table('t_abl',[r for _,r in rows],'lrrrrrr',r'&&&\multicolumn{2}{c}{all strands}&\multicolumn{2}{c}{largest strand}\\ Removed&laws touched&alive after&extra change&$p$&extra change&$p$')
    for k,t in(('TWIST','abTw'),('BREATH','abBr'),('NOISE','abNo'),('PLAS','abPl'),('MEM','abMe'),('SWIT','abSw')): tag(t,f2(E[k,0][0])); tag(t+'P',pv(E[k,0][1]))
    tag('abLow',', '.join(r[0] for _,r in rows[::-1][:3])); tag('abIns',', '.join(NM[k] for k in AB if E[k,0][1]>.05) or 'none'); print(rows)
def sec_sobol():
    from lab import GN
    mu,sc,h,_=refscale(); z=L('sobol'); Y,I=z['Y'],z['I']; T=[]; S1=[]
    q_='data/confirm-2/sobol_rest.npz'; tag('soRest','0')
    if os.path.exists(q_): w=np.load(q_); Y,I=np.concatenate([Y,w['Y']]),np.concatenate([I,w['I']]); tag('soRest',len(w['Y']))
    for f in('law23','law56'):
        q_=f'data/confirm-3/{f}.npz'; w=np.load(q_); assert len(w['Y'])==15*128 and (w['seed']==np.arange(15*128)).all(),'incomplete '+f
        Y,I=np.concatenate([Y,w['Y'].reshape(1,15,128,46)]),np.concatenate([I,w['I'][:1]])
    for y in Y:
        q=np.nan_to_num(zs(y,mu,sc)[:,:,CL]).astype(float); a,b=q[0],q[1]; v=np.concatenate([a,b]).var(0)+1e-9; w=v>.02; n=len(GN)+1; T.append([((a-q[2+i])**2).mean(0)[w].sum()/2/v[w].sum() for i in range(n)]); S1.append([(b*(q[2+i]-a)).mean(0)[w].sum()/v[w].sum() for i in range(n)])
    T,S1=np.array(T),np.array(S1); nz=I[:,0]>0; k=GN.index('noise'); tag('soN',len(Y)); tag('soDrawn','64'); tag('soDead',64-len(Y)); tag('soNz',int(nz.sum())); tag('soNoise',f2(T[nz,k].mean())); tag('soNoiseMin',f2(T[nz,k].min())); tag('soNoiseHit','%d of %d'%((T[nz,k]>.05).sum(),nz.sum())); tag('soNoiseQuiet',f2(np.abs(T[~nz,k]).max())); tag('soSeed',f2(T[:,-1].mean())); tag('soFirst',f2(S1.sum(1).mean())); tag('soInter',pc(1-S1.sum(1).mean()))
    table('t_sobol',[({'diffusion':'fractional diffusion'}.get(GN[i],GN[i]),f2(T[:,i].mean()),'%s--%s'%(f2(T[:,i].min()),f2(T[:,i].max())),f2(S1[:,i].mean()),'%d/%d'%((T[:,i]>.05).sum(),len(Y))) for i in np.argsort(-T[:,:-1].mean(0))]+[(r'\emph{starting state}',f2(T[:,-1].mean()),'%s--%s'%(f2(T[:,-1].min()),f2(T[:,-1].max())),f2(S1[:,-1].mean()),'')],'lrrrr','Control&total effect&range over laws&alone&laws moved'); print(NUM,T[:,k].round(3))
def sec_int():
    mu,sc,h,_=refscale(); Y=L('int')['Y']; e=Y[:,:9].reshape(-1,3,3); g=(e[:,:,1]<.3).all(1)&(e[:,:,2]>1e-13).all(1); od=np.log2(e[g][:,:,1]/e[g][:,:,2]); F=Y[:,9:].reshape(len(Y),6,46); ok=np.isfinite(F[:,:,0]).all(1); z=zs(F[ok],mu,sc)[:,:,CL]; d=lambda j:np.sqrt(((z[:,j]-z[:,0])**2).sum(1)); H_=np.load('data/half.npz')['Y'][:,:138].reshape(-1,3,46); H_=zs(H_[np.isfinite(H_[:,:,0]).all(1)],mu,sc)[:,:,CL]; HA,HS=(np.median(np.sqrt(((H_[:,j]-H_[:,0])**2).sum(1))) for j in(1,2)); tag('inN',len(Y)); tag('inG',int(g.sum())); tag('inOk',int(ok.sum())); rows=[]
    for m,nm in enumerate(('explicit Runge--Kutta, 4th order','implicit midpoint','splitting with exact unitary transport')): rows.append((nm,f2(np.median(od[:,m])),sci(np.median(e[g][:,m,1])),f2(np.median(d(m))) if m else '0'))
    rows+=[('Runge--Kutta, half the step','','',f3(HA)),('Runge--Kutta, single precision','','',f3(np.median(d(4)))),(r'\emph{different starting state, same law}','','',f2(np.median(d(5))))]; table('t_int',rows,'lrrr','Method&measured order&median error, $t=3.2$&median change of form'); tag('inSp',f3(np.median(d(4)))); tag('inHalf',f3(HA)); tag('inShift',f2(HS)); tag('inMid',f2(np.median(d(1)))); tag('inSpl',f2(np.median(d(2)))); tag('inOrd','/'.join(f2(np.median(od[:,m])) for m in range(3))); tag('inRe',f2(np.median(d(5)))); w=stats.wilcoxon(d(4),d(5),alternative='less').pvalue; tag('inP',pv(w)); tag('inSpBig',pc((d(4)>d(5)).mean())); tag('inFail',int((~np.isfinite(F[:,4,0])&np.isfinite(F[:,0,0])).sum())); print(rows,NUM)
def sec_flux():
    Y=L('flux')['Y']; Y=Y[np.isfinite(Y).all(1)]; E=Y[:,:5]; T=Y[:,5:].reshape(-1,6,5); tot=E.sum(1); g=tot>1e-6; E,T,tot=E[g],T[g],tot[g]; e=E/tot[:,None]; tag('flN',len(E)); nm=['transport','exchange','triads','scale twist','drive','fractional diffusion']; rows=[]
    for j,n in enumerate(nm):
        q=T[:,j]/tot[:,None]; a=np.abs(q).sum(1); on=a>1e-6; s=q.sum(1); rows.append((n,int(on.sum()),f3(np.median(a[on])/2) if on.any() else '--',sci(np.median(np.abs(s[on])/a[on])) if j in(0,3) else f2(np.median(np.abs(s[on])/a[on])))); print(rows[-1])
    table('t_flux',rows,'lrrr','Mechanism&laws where active&energy moved, per unit time&net change / moved'); tag('flE',' / '.join(f2(x) for x in e.mean(0)))
def sec_nres():
    mu,sc,h,_=refscale(); F=L('nres')['F']; ok=np.isfinite(F[:,:,0]).all(1); z=zs(F[ok],mu,sc)[:,:,CL]; tag('resN',int(ok.sum())); Ns=[3,4,5,6]; d=[np.sqrt(((z[:,i+1]-z[:,i])**2).sum(1)) for i in range(3)]; r=np.random.default_rng(0); pm=[np.sqrt(((z[r.permutation(len(z)),i+1]-z[:,i])**2).sum(1)) for i in range(3)]
    table('t_nres',[(f'{Ns[i]} $\\to$ {Ns[i+1]}',f2(np.median(d[i])),'%s--%s'%tuple(f2(x) for x in np.percentile(d[i],[25,75])),f2(np.median(pm[i]))) for i in range(3)],'lrrr','Resolution $N$&median change of form&quartiles&two unrelated laws'); tag('resA',f2(np.median(d[0]))); tag('resC',f2(np.median(d[2]))); tag('resU',f2(np.median(pm[2]))); q=stats.wilcoxon(d[2],d[0]).pvalue; tag('resP',pv(q)); print(NUM)
def sec_evo():
    mu,sc,h,_=refscale(); ref=json.load(open('ref.json')); m0,s0=np.array(ref['mu']),np.array(ref['sc']); z=L('evo'); 
    V=[]; r=np.random.default_rng(0); n=int(min(z['na'].min(),z['nr'].min()))
    for i in range(len(z['na'])):
        g=int(z['seed'][i]); a=((z[f'A_{g}']*s0+m0-mu)/sc)[:,CL].clip(-4,4).astype(float); b=((z[f'R_{g}']*s0+m0-mu)/sc)[:,CL].clip(-4,4).astype(float); V.append([vendi(a[r.choice(len(a),n,replace=False)],h),vendi(b[r.choice(len(b),n,replace=False)],h),np.median(z[f'N_{g}']),np.median(z[f'RN_{g}'])])
    V=np.array(V); d=V[:,0]-V[:,1]; tag('evR',len(V)); tag('evN',th(n)); tag('evA','%s $\\pm$ %s'%(f1(V[:,0].mean()),f1(V[:,0].std(ddof=1)))); tag('evB','%s $\\pm$ %s'%(f1(V[:,1].mean()),f1(V[:,1].std(ddof=1)))); tag('evWin','%d of %d'%((d>0).sum(),len(d))); tag('evP',pv(stats.wilcoxon(d).pvalue)); tag('evNa',f2(V[:,2].mean())); tag('evNb',f2(V[:,3].mean())); print(V.round(2),NUM)
def sec_stress():
    Y=L('stress')['Y']; f=Y[:,[0,2,4,6]]; tag('stL',th(len(Y))); tag('stN',th(f.size)); tag('stBad',int(f.sum())); tag('stMax',f2(np.nanmax(Y[:,[1,3,5,7]]))); tag('stViol',int((Y[:,[1,3,5,7]]>1+1e-6).sum())); tag('stJson',pc(Y[:,8].mean())); tag('stUp',sci(3/f.size)); a,b=L('bitsA')['h'],L('bitsB')['h']; tag('biN',len(a)); tag('biS',int((a==b).sum())); print(NUM)
def sec_robust():
    """do the contrasts survive other bandwidths, feature sets and sample sizes?"""
    mu,sc,h,_=refscale(); K=[('v2','V2'),('v1','V1'),('omef','OMEF'),('g_rnn','nets')]; Z={}; 
    for k,_n in K: F=L('rep_'+k)['F']; ok=np.isfinite(F[:,:,:,0]).all((1,2)); Z[k]=zs(F[ok],mu,sc).astype(float)
    B=[('all 37 features, bandwidth $h$',CL,1.,500),('bandwidth $h/2$',CL,.5,500),('bandwidth $2h$',CL,2.,500),('without Betti numbers and persistence',np.arange(23),1.,500),('topology only',np.arange(23,37),1.,500),('radial and distance statistics only',np.arange(2,15),1.,500),('250 laws per system',CL,1.,250),('1000 laws per system',CL,1.,1000)]; rows=[]; low=9e9; W=[]
    for nm,ix,q,G in B:
        hb=h*q*np.sqrt(len(ix)/37); o=[]; R={}
        for v in(1,2):
            for k,_n in K: f,e=jack(Z[k][:G,:,v][:,:,ix],hb); R[k,v]=(f[2],e[2]); o.append(f1(f[2]) if k!='v2' else r'\textbf{%s}'%f1(f[2]))
        d=R['v2',2][0]-R['omef',2][0]; se=np.hypot(R['v2',2][1],R['omef',2][1]); W.append((nm,d/se,R['v2',2][0]/R['omef',2][0],R['v2',1][0]/R['omef',1][0],R['v2',2][0]/R['g_rnn',2][0],R['v2',1][0]/R['g_rnn',1][0])); rows.append((nm,*o,f1(d/se))); print(rows[-1],W[-1],flush=True)
    table('t_robust',rows,'lrrrrrrrrr',r'&\multicolumn{4}{c}{three strands}&\multicolumn{4}{c}{largest strand}&\\ $\beta$&V.\,II&V.\,I&OMEF&nets&V.\,II&V.\,I&OMEF&nets&$z$, V.\,II$-$OMEF')
    tag('roMinZ',f1(min(w[1] for w in W))); tag('roWin','%d of %d'%(sum(w[1]>2 for w in W),len(W))); tag('roLo',f2(min(w[2] for w in W))); tag('roHi',f2(max(w[2] for w in W))); tag('roLoC',f1(min(w[3] for w in W))); tag('roHiC',f1(max(w[3] for w in W)))
def sec_pilot():
    P=[('pilot-1',[('A0','Volume I prior'),('A1','quiet'),('A2','signature'),('A3','twist'),('A8','twist, quiet, signature, larger $N$'),('A7','twist, quiet, signature'),('omef','OMEF')]),('pilot-2',[('B0','quiet + signature'),('B2','+ lock .7'),('B4','+ lock .7, twist .35'),('B7','+ lock 1, twist .35'),('omef','OMEF')]),('pilot-3',[('C0','quiet + signature + lock 1'),('C1','+ breathing .7'),('C2','+ breathing 1'),('C3','+ breathing .7, twist .35'),('C4','+ breathing .7, twist .7'),('C5','+ breathing .7, twist .35, lock .7'),('C6',r'\textbf{+ breathing 1, twist .35, wide modulation (frozen)}'),('omef','OMEF')])]; rows=[]
    for d,L_ in P:
        A={};lv={}
        for k,_ in L_: F=np.load(f'data/{d}/{k}.npz')['F']; A[k]=F[np.isfinite(F[:,:,:,0]).all((1,2))]; lv[k]=np.isfinite(F[:,:,0,0]).mean()
        G=min(map(len,A.values())); Q=np.concatenate([a[:G].reshape(-1,46) for a in A.values()]); mu,sc=scaler([Q]); r=np.random.default_rng(0); q=Q[r.choice(len(Q),3000,replace=False)]; h=np.sqrt(np.median(pdist2(zs(q,mu,sc)[:,CL])))/2
        for i,(k,nm) in enumerate(L_):
            nv=A[k].shape[2]; o=[jack(zs(A[k][:G,:,v],mu,sc)[:,:,CL].astype(float),h) for v in (range(nv) if not(k=='omef' and nv==3) else (0,0,2,1))]; rows.append((d[-1] if i==0 else '',nm,pc(lv[k]),*['%s $\\pm$ %s'%(f1(f[2]),f1(e[2])) for f,e in o],*(['--'] if nv==3 and k!='omef' else []),f2(reid(zs(A[k][:G,:,2],mu,sc)[:,:,CL])))); print(rows[-1],flush=True)
    table('t_pilot',rows,'llrrrrrr','&Variant&alive&all&three&largest&mixed&re-id., largest')
SEC=['pilot','beta','parts','robust','big','lyap','abl','sobol','int','flux','nres','evo','stress']
if __name__=='__main__':
    for s in (SEC if sys.argv[1:]==['all'] else sys.argv[1:]): t=time.time(); globals()['sec_'+s](); save(s); print('==',s,'%.0fs'%(time.time()-t),flush=True)
    A={}
    for s in SEC:
        if os.path.exists(f'res/num_{s}.json'):
            q=json.load(open(f'res/num_{s}.json')); d=set(q)&set(A); assert not d,('two sections use the same name',s,d); A.update(q)
    open(TX+'numbers.tex','w').write('\n'.join(r'\newcommand{\%s}{%s}'%kv for kv in A.items())+'\n')
