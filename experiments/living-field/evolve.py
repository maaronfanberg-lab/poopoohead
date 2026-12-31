"""Run a bounded novelty search over physically simulated acoustic worlds.
Procedural nonmusical textures; no audio copied from recordings. All scores are model proxies."""
import numpy as np, json, subprocess, random, time, os, sys
from pathlib import Path
from scipy.signal import butter,sosfiltfilt,fftconvolve
from scipy.io import wavfile
from audio_benchmark import features,distances,rms
from itertools import combinations
from concurrent.futures import ThreadPoolExecutor
SR=24000;N=SR*5;HOP=480;C=6;SEEDS=[101,202];HOLD=[303,404]
bands=[(110,230),(230,480),(480,960),(960,1900),(1900,3800),(3800,6500)]
rng=np.random.default_rng(492101)
# Learn statistics from a deliberately procedural, nonmusical reference texture.
fr=900; rr=np.random.default_rng(1904)
e=np.zeros((fr,C));events=rr.random(fr)<.17
shared=np.convolve(events*rr.uniform(.35,1.3,fr),np.exp(-np.arange(18)/3.3),mode='same')
profile=np.array([.24,.40,.53,.62,.42,.20])
for j in range(C):
    rare=(rr.random(fr)<(.08+.015*j))*rr.uniform(.3,1.2,fr)
    ind=np.convolve(rare,np.exp(-np.arange(12)/1.9),mode='same')
    e[:,j]=profile[j]*(.14+.65*shared+.5*ind)
logenv=np.log(np.maximum(e,1e-6));mu=logenv.mean(0);cov=np.cov(logenv,rowvar=False)
wavecache={};noise_cache={}
for seed in SEEDS+HOLD:
    r=np.random.default_rng(seed)
    carrier=np.stack([sosfiltfilt(butter(3,[l,h],btype='bandpass',fs=SR,output='sos'),r.normal(size=N)) for l,h in bands],axis=1)
    carrier/=np.maximum(rms(carrier,axis=0),1e-9)
    noise_cache[seed]=(carrier,r.normal(size=(N//HOP,C)))
def texture(g,seed):
    carrier,W=noise_cache[seed];f=g['coupling'];R=f*cov+(1-f)*np.diag(np.diag(cov));L=np.linalg.cholesky(R+np.eye(C)*1e-9)
    w=W@L.T;z=np.empty_like(w);z[0]=w[0];rho=g['memory']
    for i in range(1,len(z)):z[i]=rho*z[i-1]+np.sqrt(1-rho*rho)*w[i]
    z=np.clip((z-z.mean(0))*g['burst'], -2.8,2.8);E=np.exp(mu+z);amp=np.stack([np.interp(np.arange(N),np.arange(len(E))*HOP+HOP/2,E[:,j]) for j in range(C)],axis=1)
    x=carrier*amp
    # Keep each frequency band's RMS fixed to reference: no advantage for brightness or volume.
    x*=rms(e,axis=0)/np.maximum(rms(x,axis=0),1e-9)
    return np.column_stack([x[:,0]+x[:,1],x[:,2],x[:,3]+x[:,4],x[:,5]])
def ir(g):
    key=tuple(g[k] for k in ['layout_seed','walls','gap','obstacles','absorption','loss','speed','layout'])
    if key in wavecache:return wavecache[key]
    path=f'ir-{g["id"]}.f32'
    args=['./world']+[str(v) for v in key]+[path]
    subprocess.run(args,check=True)
    x=np.fromfile(path,dtype='<f4').reshape(4,10800,2).astype(float)
    assert np.isfinite(x).all() and np.max(np.abs(x))<5
    # Gentle truncation at end of finite simulation; no synthetic reflection or spatial processor.
    x[:,-720:,:]*=np.cos(np.linspace(0,np.pi/2,720))[None,:,None]**2
    wavecache[key]=x
    return x
def render(g,seed,impulse):
    x=texture(g,seed)
    y=np.stack([sum(fftconvolve(x[:,i],impulse[i,:,ch],mode='full')[:N] for i in range(4)) for ch in range(2)],axis=1)
    y=sosfiltfilt(butter(2,75,btype='highpass',fs=SR,output='sos'),y,axis=0)
    y=y[SR//2:SR*9//2] # 4s, exclude startup
    if not np.isfinite(y).all() or rms(y)<1e-7:raise ValueError('silent or unstable')
    return y
base={'id':'baseline','generation':0,'parent':None,'layout_seed':30,'walls':0,'gap':12,'obstacles':0,'absorption':.17,'loss':.0015,'speed':343,'layout':2,'coupling':.95,'memory':.80,'burst':1}
def metric(f):
    # Use only temporal modulation and cross-band envelope relations for selection.
    # Spectral shape, loudness, and stereo location are deliberately excluded.
    return (f['modulation_db'],f['correlation'])
def f_audio(x):return metric(features(np.mean(x,axis=1),SR))
def dist(a,b):return float(np.sqrt((rms(a[0]-b[0])/1.11)**2+(rms(a[1]-b[1])/.066)**2))
def avg(F):return tuple(np.mean([f[k] for f in F],axis=0) for k in (0,1))
BIR=ir(base); B={s:f_audio(render(base,s,BIR)) for s in SEEDS+HOLD}
# Negative controls: level, static frequency tilt, and stereo width.
ctrl=[]
for s in SEEDS+HOLD:
    x=render(base,s,BIR)
    low=sosfiltfilt(butter(2,700,fs=SR,output='sos'),x,axis=0)
    for z in [x*.25,low*.5+(x-low)*2,low*2+(x-low)*.5]:
        ctrl.append(dist(B[s],f_audio(z)))
    mid=x.mean(1);side=(x[:,0]-x[:,1])*.5
    ctrl.append(dist(B[s],f_audio(np.column_stack([mid+side*2,mid-side*2]))))
threshold=max(max(ctrl),dist(B[SEEDS[0]],B[SEEDS[1]]),.25)
print('Negative-control maximum',max(ctrl),'baseline variation',dist(B[101],B[202]),'threshold',threshold,flush=True)
def randg(id,generation=0):
    return {'id':id,'generation':generation,'parent':None,'layout_seed':int(rng.integers(1,100000)),'walls':int(rng.integers(0,5)),'gap':int(rng.integers(3,15)),'obstacles':int(rng.integers(0,6)),'absorption':round(float(rng.uniform(.003,.17)),4),'loss':round(float(rng.uniform(.0003,.008)),5),'speed':int(rng.integers(305,365)),'layout':int(rng.integers(0,3)),'coupling':round(float(rng.uniform(.05,1)),3),'memory':round(float(rng.uniform(.15,.97)),3),'burst':round(float(rng.uniform(.45,2.5)),3)}
def mutate(parent,id,generation):
    g=dict(parent);g.update(id=id,generation=generation,parent=parent['id'])
    # Maintain inherited base environment; mutate acoustic and texture genes independently.
    for k,sd,lo,hi,isint in [('walls',1.2,0,4,1),('gap',3,3,16,1),('obstacles',1.5,0,6,1),('absorption',.035,.003,.2,0),('loss',.001,.0003,.012,0),('speed',13,300,370,1),('coupling',.24,.02,1,0),('memory',.19,.08,.98,0),('burst',.45,.35,2.8,0)]:
        if rng.random()<.62:
            x=np.clip(g[k]+rng.normal(0,sd),lo,hi);g[k]=int(round(x)) if isint else round(float(x),5)
    if rng.random()<.20:g['layout']=int(rng.integers(0,3))
    if rng.random()<.16:g['layout_seed']=int(rng.integers(1,100000))
    return g
archive=[]
def evaluate(g):
    try:
        I=ir(g);F=[f_audio(render(g,s,I)) for s in SEEDS]
        baseline=[dist(f,B[s]) for s,f in zip(SEEDS,F)];within=dist(*F)
        novelty=min(baseline)/max(threshold,within)
        return dict(g=g,F=F,center=avg(F),novelty=novelty,baseline=baseline,within=within)
    except Exception as e:
        print('REJECT',g['id'],str(e),flush=True);return None
def evaluate_batch(genomes):
    # Physical solver is bounded and fully local.
    for g in genomes:
        a=evaluate(g)
        if a:
            archive.append(a);print(g['id'],g['generation'],'score',round(a['novelty'],3),'base',np.round(a['baseline'],2),'repeat',round(a['within'],2),flush=True)
def choose_diverse(pop,n):
    pool=sorted(pop,key=lambda a:a['novelty'],reverse=True);sel=[]
    if not pool:return sel
    sel.append(pool.pop(0))
    while pool and len(sel)<n:
        i=max(range(len(pool)),key=lambda i:pool[i]['novelty']*min(2.,min(dist(pool[i]['center'],s['center']) for s in sel)))
        sel.append(pool.pop(i))
    return sel
evaluate_batch([randg(f'W{i:02d}') for i in range(12)])
parents=choose_diverse(archive,4)
evaluate_batch([mutate(parents[i%len(parents)]['g'],f'W{i+12:02d}',1) for i in range(12)])
parents2=choose_diverse(archive,3)
evaluate_batch([mutate(parents2[i%len(parents2)]['g'],f'W{i+24:02d}',2) for i in range(6)])
# Validate leading, structurally distinct candidates on unseen source seeds; same criteria as training.
finalists=[]
for a in choose_diverse(archive,8):
    g=a['g'];I=ir(g);H=[f_audio(render(g,s,I)) for s in HOLD]
    held=[dist(f,B[s]) for s,f in zip(HOLD,H)];hwithin=dist(*H)
    lim=max(threshold,hwithin,dist(B[303],B[404]))
    ratio=min(held)/lim
    a['holdout']={'baseline_distance':held,'within':hwithin,'score':ratio}
    print('HOLDOUT',g['id'],round(ratio,3),flush=True)
    if ratio>=1.0 and a['novelty']>=1.0:
        if not finalists or min(dist(avg(H),b['Hcenter']) for b in finalists)>threshold*.55:
            a['Hcenter']=avg(H);finalists.append(a)
    if len(finalists)==3:break
# Top survivors only, optional montage at a fresh holdout seed.
if finalists:
    clips=[]
    for a in finalists:
        y=render(a['g'],404,ir(a['g']));y*=.11/rms(y);f=np.sin(np.linspace(0,np.pi/2,SR//15))**2;y[:len(f)]*=f[:,None];y[-len(f):]*=f[::-1,None];clips.append(y)
    gap=np.zeros((SR//2,2));out=np.concatenate([y for i,c in enumerate(clips) for y in ([c,gap] if i<len(clips)-1 else [c])])
    gain=min(1,.85/max(np.abs(out).max(),1e-8));wavfile.write('Evolved-Acoustic-Worlds.wav',SR,np.round(out*gain*32767).astype(np.int16))
else:gain=0
result={'description':'Novelty search with monaural temporal modulation and envelope correlation only, not a psychoacoustically validated novelty score. Gain, spectral tilt, and width negative controls. Two training and two untouched holdout seeds. All sounds procedural nonmusical.',
        'candidates_evaluated':len(archive),'generations':3,'training_seeds':SEEDS,'holdout_seeds':HOLD,'negative_control_max':max(ctrl),'training_threshold':threshold,
        'gen_best':{str(g):max(a['novelty'] for a in archive if a['g']['generation']==g) for g in range(3)},
        'candidates':[{'genome':a['g'],'training_score':a['novelty'],'training_baseline':a['baseline'],'training_within':a['within'],**({'holdout':a['holdout']} if 'holdout' in a else {})} for a in archive],
        'finalists':[{'genome':a['g'],'training_score':a['novelty'],'holdout':a['holdout']} for a in finalists],
        'audio_gain':gain}
Path('evolution-results.json').write_text(json.dumps(result,indent=2,allow_nan=False)+'\n')
print('RESULT',json.dumps({k:v for k,v in result.items() if k!='candidates'},indent=2),flush=True)
