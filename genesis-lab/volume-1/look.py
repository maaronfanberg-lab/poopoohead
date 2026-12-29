import sys
from render import *
from multiprocessing import Pool
def f(s):
    r=simulate(new_genome(s,SpecH),T=600,Ttr=80); return r['X']
if __name__=='__main__':
    a,b=int(sys.argv[1]),int(sys.argv[2])
    with Pool(2) as p: X=p.map(f,range(a,b))
    keep=[(s,x) for s,x in zip(range(a,b),X) if np.sqrt(x[-1500:].reshape(1500,-1).var(0).sum())>.01][:40]; print(len(keep),'of',b-a)
    sheet([x for _,x in keep],8,250,sys.argv[3],[s for s,_ in keep])
