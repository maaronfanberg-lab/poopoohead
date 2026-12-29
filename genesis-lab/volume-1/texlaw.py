"""Typeset a genome as its governing equations (every number printed is the one simulated)."""
from genome import *
def num(x):
    s='%.3g'%x
    if 'e' in s: m,e=s.split('e'); return r'%s\!\cdot\!10^{%d}'%(m,int(e))
    return s
FN=[r'\tanh',r'\sin',r'\mathrm J_1',r'\mathrm{sn}',r'\mathrm R',r'\mathrm h_2',r'\cos',r'\mathrm h_1']
def sg(x,first): s=num(abs(x)); return ('-' if x<0 else ('' if first else '+'))+s
def ex(e):
    o,p,c=e; i,v,a,b=p; z=[ex(x) for x in c]; par=lambda q,x:r'\big(%s\big)'%x if q[0] in('LINC','BLEND') else x
    if o=='W': return 'W_{%d}'%(i+1)
    if o=='MEM': return 'M_{%d}'%(i+1)
    if o=='LAB': return 'B_{%d}'%(i+1)
    if o=='ETA': return r'\eta_{%d}'%(i+1)
    if o=='SPEC': return FN[v]+r'\big(%s\,%s%s\big)'%(num(a),par(c[0],z[0]),(r'\,|\,'+num(b)) if v==3 else '')
    if o=='MULT': return [r'e^{-%s\hat{\cas}}',r'(1+%s\hat{\cas})^{-1}',r'\psi_{%s}(\hat{\cas})',r'\hat{\cas}^{\,%s}',r'\mathbf 1_{\hat{\cas}\le%s}'][v]%num(a)+par(c[0],z[0]) if c[0][0] in('W','MEM','LAB','ETA','LINC','BLEND') else [r'e^{-%s\hat{\cas}}',r'(1+%s\hat{\cas})^{-1}',r'\psi_{%s}(\hat{\cas})',r'\hat{\cas}^{\,%s}',r'\mathbf 1_{\hat{\cas}\le%s}'][v]%num(a)+r'\big(%s\big)'%z[0]
    if o=='JORD': return r'\big(%s\circ %s\big)'%(par(c[0],z[0]),par(c[1],z[1]))
    if o=='LIE': return r'\cb{%s}{%s}'%tuple(z)
    if o=='CAYL': return r'\mathcal U_{%s\,%s}\big[%s\big]'%(num(a),par(c[0],z[0]),z[1])
    if o=='SAND': return r'%s\cdot %s\cdot %s'%(par(c[0],z[0]),par(c[1],z[1]),par(c[0],z[0]))
    if o=='DCOM': return r'\big[%s,[%s,%s]\big]'%(z[0],z[0],z[1])
    if o=='NAMB': return r'\big\{%s,\,%s,\,%s\big\}'%tuple(z)
    if o=='LINC': return sg(a,1)+r'\,'+par(c[0],z[0])+sg(b,0)+r'\,'+par(c[1],z[1])
    if o=='GATE': return z[0]+r'\,'+par(c[1],z[1])
    if o=='CAP': return r'\cp{%s}'%z[0]
    if o=='BLEND': return r'\big\lceil %s\;;\;%s,\;%s\big\rfloor'%tuple(z)
    if o=='INNER': return r'\mathrm{cor}(%s,%s)'%tuple(z)
    if o=='ENTR': return r'\mathcal S(%s\,%s)'%(num(a),par(c[0],z[0]))
    if o=='SKEW': return r'\mathrm{sk}(%s)'%z[0]
    if o=='CURV': return r'\mathrm{cur}(%s,%s)'%tuple(z)
    if o=='BANDF': return r'\mathrm{bd}_{%d}(%s)'%(v,z[0])
    if o=='SIGM': return r'S\big(%s(%s%s)\big)'%(num(a),z[0],sg(-b,0))
    if o=='PROD': return z[0]+r'\,'+z[1]
    if o=='SMIX': return r'\tanh\big(%s%s%s%s\big)'%(sg(a,1),z[0],sg(b,0),z[1])
    if o=='SHARE': return r'\mathrm{sh}_{%d}^{(%s)}'%(i+1,num(a))
    if o=='CHIR': return r'\mathrm{chi}(%s,%s,%s)'%tuple(z)
    if o=='CLOCK': return r'\cos(%s\,t+%s)'%(num(a),num(b))
def law(g):
    K=g['K']; L=[]
    for a,c in enumerate(g['cells']):
        t=[]
        if c['H0'] is not None:
            h=ex(c['H0']); 
            if c['H1'] is not None: h=r'(1-s_{%d})\big[%s\big]+s_{%d}\big[%s\big]'%(a+1,h,a+1,ex(c['H1']))
            t.append(r'\mathrm i\big[\,%s\cp{%s}%s,\;W_{%d}\big]'%(num(c['om']),h,(r'+%s\,\eta_{%d}'%(num(c['ze']),a+1)) if c['ze']>0 else '',a+1))
        elif c['ze']>0: t.append(r'\mathrm i\big[%s\,\eta_{%d},W_{%d}\big]'%(num(c['ze']),a+1,a+1))
        for i,e in enumerate(g['edges']):
            if a not in(e['a'],e['b']): continue
            o=e['b'] if a==e['a'] else e['a']; gg='' if e['g'] is None else r'\,g_{%d}'%(i+1); W='W_{%d}'%(o+1)
            if e['mode']: t.append(r'+\kappa_{%d}%s(%s-W_{%d})'%(i+1,gg,W,a+1)); continue
            tc=e['tc']+1; T=[W,r'\psi_{%s}(\hat{\cas})%s'%(num(e['p']),W),r'\cb{B_{%d}}{%s}'%(tc,W),r'\cb{W_{%d}}{%s}'%(tc,W),r'\big(W_{%d}\circ %s\big)'%(tc,W)][e['T']]; t.append(('+' if a==e['a'] or e['T'] in(2,3) else '-')+r'\kappa_{%d}%s\,%s'%(i+1,gg,T))
        for q in g['tri']:
            if a in q['v']:
                i=q['v'].index(a); b,d=q['v'][(i+1)%3],q['v'][(i+2)%3]
                if q['k'][i]: t.append(sg(q['k'][i],0)+r'\,\cb{W_{%d}}{W_{%d}}'%(b+1,d+1))
        co=''.join('-%s\\n{W_{%d}}^2'%(num(g['rho'][a][b]),b+1) for b in range(K) if g['rho'][a][b]); t.append((r'+\big(%s%s\big)W_{%d}'%(num(c['mu']),co,a+1)) if co else sg(c['mu'],0)+r'\,W_{%d}'%(a+1)); t.append(r'-%s\,W_{%d}^3-%s\,\hat{\cas}^{\,%s}W_{%d}'%(num(c['ga']),a+1,num(c['nu']),num(c['s']),a+1))
        if c['Y'] is not None: y=ex(c['Y']); t.append(r'-%s\,\mathfrak D_{%s}W_{%d}'%(num(c['ch']),r'\,'+y if len(y)<12 else r'\big\langle %s\big\rangle'%y,a+1))
        if c['F'] is not None: t.append(r'+%s\cp{%s}'%(num(c['be']),ex(c['F'])))
        L.append((r'\dot W_{%d}'%(a+1),t))
    aux=[]
    for a,c in enumerate(g['cells']):
        if c['S'] is not None: aux.append((r'\dot s_{%d}'%(a+1),[r'%s\big(S(6\,%s)-s_{%d}\big)'%(num(c['es']),ex(c['S']),a+1)]))
        used=any(l[0]=='MEM' and l[1][0]==a for _,e in roots(g) for l in leaves(e))
        if used and c['mt']: aux.append((r'M_{%d}'%(a+1),[(r'\mathrm{Erl}_{\tau=%s}*W_{%d}'%(num(c['tau']),a+1)) if c['mt']==1 else r'\mathrm{Fr}_{\alpha=%s,\tau=%s}*W_{%d}'%(num(c['al']),num(c['tau']),a+1)]))
        elif used: aux.append((r'M_{%d}'%(a+1),['W_{%d}'%(a+1)]))
    for i,e in enumerate(g['edges']):
        aux.append((r'\kappa_{%d}'%(i+1),[num(e['k'])+(r'\,(1%s\,\mathrm{Hebb}),\ \epsilon=%s'%(sg(e['h'],0),num(e['e'])) if e['h'] else '')]))
        if e['g'] is not None: aux.append((r'g_{%d}'%(i+1),[ex(e['g'])]))
    return L,aux
def wid(s): 
    import re
    s=re.sub(r'\\(hat|cas|big|cp|mathrm|mathcal|n|cb|mathbf|mathfrak|circ|langle|rangle|!|,|;)',' ',s); return len(re.sub(r'[\\{}^_ ]','',s))
def tex(g,width=92):
    L,aux=law(g); o=[]
    for l,t in L:
        line='';n=0;first=True
        for q in t:
            w=wid(q)
            if n+w>width and n: o.append((l if first else '',line)); first=False; line=r'\quad '; n=2
            line+=q; n+=w
        o.append((l if first else '',line))
    s=r'\par\noindent\adjustbox{max width=\textwidth}{\footnotesize$\begin{aligned}'+'\\\\[-1pt]\n'.join('%s&%s%s'%(l,'=' if l else '',b) for l,b in o)+r'\end{aligned}$}\par\smallskip '
    A=[r'$%s=%s$'%(l,''.join(t)) for l,t in aux]; return s+(r'{\footnotesize\noindent '+r';\ \ '.join(A)+'.\\par}' if A else '')
if __name__=='__main__':
    import sys; print(tex(new_genome(int(sys.argv[1]),SpecH)))
