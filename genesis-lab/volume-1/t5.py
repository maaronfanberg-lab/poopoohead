from bench import *
def jj(s): g=new_genome(s); return np.concatenate([run(g),[rho_bound_t(g,80.)]])
if __name__=='__main__':
    with Pool(2) as p: R=np.array(p.map(jj,range(20000,20600),chunksize=8))
    print('bad',R[:,46].sum(),'viol',(R[:,47]>R[:,54]*(1+1e-6)).sum(),'max ratio',(R[:,47]/R[:,54]).max(),'live',R[:,50].mean(),'t',R[:,52].mean(),'t95',np.percentile(R[:,52],99))
    print('feature NaN among live',np.isnan(R[R[:,50]>0,:46]).any(1).sum())
