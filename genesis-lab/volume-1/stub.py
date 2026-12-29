import re,os
t=''.join(open('tex/'+f).read() for f in('a.tex','b.tex','c.tex','d.tex','r.tex','z.tex')); n=open('tex/numbers.tex').read(); p=open('tex/pre.tex').read(); x=open('tex/text.tex').read() if os.path.exists('tex/text.tex') else ''
d=set(re.findall(r'\\newcommand\{\\(\w+)\}',n+p+x)); want=set(re.findall(r'\\([A-Za-z]+)',t)); 
cand=[w for w in want if re.search(r'(Text|Word)$',w) or w in set(re.findall(r'\\(n[A-Z]\w+|par\w+|eff\w+|rank\w+|act\w+|mut\w+|evo\w+|rnd\w+|sig[A-Z]\w+|sob\w+|hom[A-Z]\w*|iso[A-Z]\w*|abl\w+|ky\w+|chaos|regular|fixed|lmax|lerr|npos\w+|hyper|wasChaos|noncomChaos|floorMed)',t))]
miss=sorted(w for w in cand if w not in d and w not in('noindent','newline','nabla','notag','nopagebreak'))
open('tex/stubs.tex','w').write('\n'.join(r'\newcommand{\%s}{\textbf{??}}'%w for w in miss)); print(miss)
for f in re.findall(r'\\input\{(t_\w+\.tex)\}',t):
    if not os.path.exists('tex/'+f): open('tex/'+f,'w').write('??'); print('stub table',f)
