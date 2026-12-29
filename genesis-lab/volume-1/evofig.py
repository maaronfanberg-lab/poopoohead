from figs import *
if __name__=='__main__':
    E=np.load('results/evo.npz'); Z=E['F']; d=np.sqrt(pdist2(Z)); d.sort(1); i=np.argsort(-d[:,1:11].mean(1))[:260]; sub=Z[i]; k=[i[j] for j in fps(sub,24,0)]
    with Pool(2) as p: grid_(p.map(big,[(str(E['G'][j]),900,300,2) for j in k],chunksize=1),8,'tex/fig_evo.png')
