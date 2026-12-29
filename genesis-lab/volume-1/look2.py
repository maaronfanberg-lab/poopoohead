from membrane import *; from proj import *; from PIL import Image
from multiprocessing import Pool
def f(s):
    g=new_genome(s)
    if g['K']<3 or g['N']<3: return None
    r=simulate(g,T=60,Ttr=100,full=True,ev=8); v=(sorted(g['tri'],key=lambda t:-t['my'])[0]['v'] if g['tri'] else [0,1,2]); W=r['W'][:,v].astype(complex); X=moment(W)
    if np.sqrt(X.reshape(len(X),-1).var(0).sum())<.05: return None
    n=56; im=np.zeros((n,n)); one=None; T=[len(W)//2]; 
    A=W[T[0]]; R=radius(A)*.85; pts,a=grid(R,n); lm,ix=field(A,pts); e=2*R/n*.8; vol=np.exp(-(lm/e)**2).reshape(n,n,n)*1.; return (s,g['tri'][0]['my'] if g['tri'] else -1),vol.sum(1).T[::-1],np.unique(ix),np.abs(ix).max()
if __name__=='__main__':
    with Pool(2) as p: out=[o for o in p.map(f,range(110)) if o]
    print(len(out),'with surface',sum(o[3]>0 for o in out),'myers',sum(o[0][1]==1 for o in out),'myers&surface',sum(o[0][1]==1 and o[3]>0 for o in out)); out=[o for o in out if o[3]>0][:24]; S=224; im=Image.new('L',(8*S,3*S))
    for i,(s,v,ix,_) in enumerate(out): im.paste(Image.fromarray((np.clip(v/np.quantile(v,.997),0,1)**.7*255).astype(np.uint8)).resize((S,S),Image.BICUBIC),((i%8)*S,(i//8)*S)); print(s,ix,end=' ')
    im.save('mem0.png')
