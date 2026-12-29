import json,numpy as np,matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
B,B2,O,G,T1,T2='#257de0','#9cc4f2','#f47230','#9c9c9c','#191919','#666666'
plt.rcParams.update({'font.family':'DejaVu Sans','font.size':8,'axes.edgecolor':'#cccccc','xtick.color':T2,'ytick.color':T2,'text.color':T1,'axes.labelcolor':T2,'axes.spines.top':False,'axes.spines.right':False,'axes.linewidth':.7,'axes.titlesize':8.5,'axes.titleweight':'bold','axes.titlelocation':'left'})
R=json.load(open('res/beta.json')); K=[('v2','GENESIS, Volume II',B),('v1','GENESIS, Volume I',B2),('g_rnn','Random recurrent nets',G),('omef','OMEF',O),('g_zoo','Classical chaos',G),('g_four','Random Fourier curves',G),('g_osc','Coupled oscillators',G),('g_lab','24-variable genomes',G)][::-1]
fig,ax=plt.subplots(1,3,figsize=(7.1,2.5),sharey=True)
for a,(v,t) in zip(ax,((1,'Three strands'),(2,'Largest single strand'),(3,'One mixed filament'))):
    x=[R[f'{k}/{v}'][0][2] for k,_,_ in K]; e=[2*R[f'{k}/{v}'][1][2] for k,_,_ in K]; a.barh(range(8),x,height=.62,color=[c for *_,c in K]); a.errorbar(x,range(8),xerr=e,fmt='none',ecolor=T1,elinewidth=.8,capsize=2); m=max(x)
    for i,(q,w) in enumerate(zip(x,e)): a.text(q+w+.025*m,i,'%.1f'%q,va='center',color=T2)
    a.set_xlim(0,1.25*m); a.set_title(t); a.tick_params(axis='y',length=0); a.grid(axis='x',color='#eeeeee',lw=.7); a.set_axisbelow(True); a.set_yticks(range(8),[n for _,n,_ in K])
ax[1].set_xlabel('laws distinguishable by geometry (β), same number of laws per system'); fig.tight_layout(w_pad=1.4); fig.savefig('tex2/fig_beta.pdf'); fig.savefig('/tmp/tt/fb.png',dpi=150)
