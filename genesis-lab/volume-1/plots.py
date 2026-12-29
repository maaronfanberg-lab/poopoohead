import json,numpy as np,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
B,O,A,G,T1,T2='#257de0','#f47230','#00b894','#9c9c9c','#191919','#666666'
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':8,'axes.edgecolor':'#cccccc','axes.labelcolor':T2,'xtick.color':T2,'ytick.color':T2,'text.color':T1,'axes.spines.top':False,'axes.spines.right':False,'axes.linewidth':.7,'axes.titlesize':8.5,'axes.titleweight':'bold','axes.titlelocation':'left'})
fig,ax=plt.subplots(2,2,figsize=(7.1,5.0))
b=json.load(open('results/beta.json')); k=list(b)[::-1]; a=ax[0,0]
a.barh(range(len(k)),[b[x][0] for x in k],height=.62,color=[B if 'GEN' in x else O if 'OMEF' in x else G for x in k]); a.errorbar([b[x][0] for x in k],range(len(k)),xerr=[2*b[x][1] for x in k],fmt='none',ecolor=T1,elinewidth=.8,capsize=2)
m=max(b[x][0] for x in k)
for i,x in enumerate(k): a.text(b[x][0]+2*b[x][1]+.02*m,i,'%.1f'%b[x][0],va='center',color=T2)
a.set_yticks(range(len(k)),k); a.tick_params(axis='y',length=0); a.set_xlim(0,1.18*m); a.set_title('Laws distinguishable by geometry (β)'); a.set_xlabel('effective number, same sample size'); 
a=ax[0,1]; h=json.load(open('results/hom_sum.json')); x=[int(q) for q in h]; a.plot(range(len(x)),list(h.values()),color=B,lw=2,marker='o',ms=5.5,mec='w',mew=1); a.set_xticks(range(len(x)),x); a.set_ylim(0,12.5); a.set_xlabel('independent terms averaged per operator, m'); a.set_title('Averaging more terms: β')
for i,v in enumerate(h.values()): 
    if i in(0,len(h)-1): a.annotate('%.1f'%v,(i,v),xytext=(0,7),textcoords='offset points',ha='center',color=T2)
a=ax[1,0]; p=np.load('results/pack50.npy'); a.plot(np.arange(1,len(p)+1),p,color=B,lw=2); a.set_xlabel('living laws examined'); a.set_title('Forms farther apart than typical reruns'); a.annotate(f'{p[-1]:,}',(len(p),p[-1]),xytext=(0,6),textcoords='offset points',ha='right',color=T2); a.set_ylim(0,p[-1]*1.15); a.set_xlim(0,len(p)*1.02)
a=ax[1,1]; I=np.load('results/iso.npy'); t=[100,400,1600,3200]
for want,c,l in((1,A,'no lab tensor (symmetric)'),(0,B,'with lab tensor')):
    q=I[(I[:,1]==want)&((I[:,3]>.02)|np.load('results/iso_noisy.npy'))][:,4::2]; md=np.median(q,0); lo,hi=np.percentile(q,[25,75],0); a.fill_between(range(4),lo,hi,color=c,alpha=.14,lw=0); a.plot(range(4),md,color=c,lw=2,marker='o',ms=5.5,mec='w',mew=1,label=l+f' (n={len(q)})')
a.set_xticks(range(4),t); a.set_ylim(0,1); a.set_xlabel('observation time'); a.set_title('Roundness λ₃/λ₁ of the largest strand'); a.legend(frameon=False,loc='upper left',fontsize=7.2)
for a in ax.ravel(): a.grid(axis='x' if a is ax[0,0] else 'y',color='#eeeeee',lw=.7); a.set_axisbelow(True)
fig.tight_layout(w_pad=2,h_pad=1.6); fig.savefig('tex/fig_results.pdf'); fig.savefig('/tmp/tt/fr.png',dpi=130)
