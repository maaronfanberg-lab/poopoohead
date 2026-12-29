from membrane import *; from experiments import *; from PIL import Image
class Q(SpecH): Kmin=3; pN={3:.45,4:.4,5:.15}
def shot(a):
    s,i,n=a; g=new_genome(s,Q); t=sorted(g['tri'],key=lambda t:-t['my']); v=t[0]['v'] if t else [0,1,2]; r=simulate(g,T=60,Ttr=120,ev=8,full=True); W=r['W'][:,v].astype(complex); A=W[int(np.linspace(0,len(W)-1,5)[i])]; A=A-np.einsum('kii->k',A)[:,None,None]/A.shape[-1]*np.eye(A.shape[-1]); R=radius(A)*.8
    c,sn=np.cos(.6),np.sin(.6); a_=np.linspace(-R,R,n); X,Y,Z=np.meshgrid(a_,a_,a_,indexing='ij'); p=np.stack([X,c*Y-sn*Z,sn*Y+c*Z],-1).reshape(-1,3); lm,ix=field(A,p); e=2*R/n; d=np.exp(-(lm/e)**2).reshape(n,n,n); im=d.sum(2).T[::-1]; return np.clip(im/np.quantile(im,.998),0,1)**.8
if __name__=='__main__':
    M=np.load('results/mem.npy'); L=[]
    for m in M:
        y=m[2:27].reshape(5,5)
        for i,q in enumerate(y):
            if q[0]>0: L.append((10*(q[2]>0)+4*(q[1]>1)+3*(q[0]>1)+2*(q[3]>0)+q[4],int(m[0]),i,q[:4]))
    L.sort(key=lambda x:-x[0]); seen=set();P=[]
    for x in L:
        if x[1] not in seen: seen.add(x[1]);P.append(x)
    P=P[:10]+P[len(P)//3::max(1,len(P)//9)][:6]; print([(x[1]-12*10**6,x[2],x[3].astype(int).tolist()) for x in P])
    with Pool(2) as p: I=p.map(shot,[(x[1],x[2],84) for x in P],chunksize=1)
    S=260; im=Image.new('L',(8*S,2*S))
    for i,a in enumerate(I): im.paste(Image.fromarray((a*255).astype(np.uint8)).resize((S-6,S-6),Image.BICUBIC),((i%8)*S,(i//8)*S))
    im.save('tex/fig_mem.png')
