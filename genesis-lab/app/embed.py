import numpy as np; from sklearn.manifold import TSNE; from sklearn.decomposition import PCA
m=np.load('/home/claude/app/test/map_in.npz'); Z=m['Z']; Y=TSNE(2,perplexity=40,init='pca',random_state=0,max_iter=900,n_jobs=1).fit_transform(Z); np.save('/home/claude/app/test/embed.npy',Y)
from sklearn.neighbors import NearestNeighbors as K
a=K(n_neighbors=11).fit(Z).kneighbors(Z,return_distance=False)[:,1:]; b=K(n_neighbors=11).fit(Y).kneighbors(Y,return_distance=False)[:,1:]; print('neighbours kept',np.mean([len(set(x)&set(y))/10 for x,y in zip(a,b)]),Y.min(0),Y.max(0))
