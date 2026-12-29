from figs import *; import texlaw
PICK=[1,3,75,428,404,471,436,319]
def one(k):
    s=10**6+k; g=new_genome(s,SP); r=simulate(g,T=1600,Ttr=80,seed=1); Image.fromarray(lum(r['X'],760,sub=8)).save(f'tex/law_{k}.png'); f=features(r['X']); G,P=compile_g(g); le=lyap(g,ne=2,Ttr=100,T=300,seed=1)[0]
    return k,g['N'],g['K'],int(G[2]),f,le,rho_bound(g),r['rmax'],g['nB']
if __name__=='__main__':
    with Pool(2) as p: O=p.map(one,PICK,chunksize=1)
    t=[]
    for i,(k,N,K,nI,f,le,rb,rm,nB) in enumerate(O):
        g=new_genome(10**6+k,SP); det='chaotic' if le[0]>.02 else 'regular'
        t.append(r'\noindent\begin{minipage}{\textwidth}\begin{minipage}[c]{.27\textwidth}\includegraphics[width=\textwidth]{law_%d.png}\end{minipage}\hfill\begin{minipage}[c]{.70\textwidth}\small\textbf{Law %d} \ (seed $10^6+%d$). $N=%d$, $K=%d$, %d anisotropy tensor%s, %d expression nodes. Noise-free exponents $\lambda_1=%.3f$, $\lambda_2=%.3f$: %s. Correlation slope at mid scale %.2f. Bound $\rho_*=%.2f$, largest $\rho$ seen %.2f.\end{minipage}\par '%(k,i+1,k,N,K,nB,'' if nB==1 else 's',nI,le[0],le[1],det,f[13],rb,rm)+'\n'+texlaw.tex(g,84)+'\n\\medskip\\hrule\\end{minipage}\\par\\medskip\n')
    open('tex/worked.tex','w').write('\n'.join(t)); print([(k,round(float(le[0]),3)) for k,N,K,nI,f,le,*_ in O])
