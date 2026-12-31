"""Auditory-inspired objective comparison. Not a validated perceptual or localization score."""
import argparse,json
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import correlate,welch
from itertools import combinations

def rms(x,axis=None):return np.sqrt(np.mean(np.square(x),axis=axis))
def db(x):return 20*np.log10(np.maximum(x,1e-12))
def normalized(x):
    x=np.asarray(x,dtype=float)
    if x.ndim==1:x=np.column_stack([x,x])
    return x[:,:2]/max(rms(x),1e-12)
def erb(f):return 21.4*np.log10(1+.00437*f)
def inv_erb(e):return (10**(e/21.4)-1)/.00437
def features(audio,sr):
    """24 ERB-spaced filters, compressive envelopes, 4 modulation bands, cross-band correlations."""
    x=normalized(audio)
    n=len(x);freq=np.fft.fftfreq(n,1/sr);X=np.fft.fft(x,axis=0)
    centers=inv_erb(np.linspace(erb(110),erb(min(7800,sr*.38)),24))
    # Analytic Gaussian auditory-band approximation, not the original McDermott model.
    hop=max(1,round(sr/200));m=n//hop;envs=[];spec=[]
    for fc in centers:
        bandwidth=24.7*(1+.00437*fc)
        sigma=bandwidth/(2*np.sqrt(np.log(2)))
        weights=np.exp(-.5*((freq-fc)/sigma)**2)*(freq>=0)
        a=np.abs(np.fft.ifft(X*(2*weights[:,None]),axis=0))
        spec.append(db(rms(a)))
        envs.append((np.mean(a**.3,axis=1)[:m*hop].reshape(m,hop).mean(1)))
    E=np.stack(envs,axis=1);corr=np.corrcoef(E,rowvar=False)
    cf=corr[np.triu_indices(len(centers),1)]
    ff,P=welch(E-E.mean(0),fs=sr/hop,nperseg=min(256,m),axis=0)
    total=np.maximum(P.sum(0),1e-12)
    mod=[]
    for lo,hi in [(.5,2),(2,8),(8,32),(32,80)]:
        mod.extend(10*np.log10(np.maximum(P[(ff>=lo)&(ff<hi)].sum(0)/total,1e-8)))
    l,r=x.T;maxlag=round(sr*.001)
    c=correlate(l,r,method='fft');mid=n-1
    cc=c[mid-maxlag:mid+maxlag+1]/max(np.linalg.norm(l)*np.linalg.norm(r),1e-12)
    return {'spectral_db':np.asarray(spec),'modulation_db':np.asarray(mod),'correlation':cf,
            'spatial':np.array([np.max(np.abs(cc)),db(rms(l)/max(rms(r),1e-12)),db(rms((l+r)*.5)/max(rms(x),1e-12))])}

def distances(a,b):
    return {k:float(rms(a[k]-b[k])) for k in ['spectral_db','modulation_db','correlation']}
def summary(f):return {'channel_correlation_within_1ms':float(f['spatial'][0]),'left_right_level_difference_db':float(f['spatial'][1]),'mono_rms_loss_db':float(f['spatial'][2]),'strong_mono_cancellation_flag':bool(f['spatial'][2]<-6)}
def read_audio(path):
    sr,x=wavfile.read(path)
    if np.issubdtype(x.dtype,np.integer):x=x.astype(float)/max(abs(np.iinfo(x.dtype).min),np.iinfo(x.dtype).max)
    return sr,x
def compare_file(path,segments):
    sr,x=read_audio(path); clips={name:x[round(start*sr):round(end*sr)] for name,start,end in segments}
    if any(len(z)<sr for z in clips.values()):raise ValueError('Each segment must contain at least a second')
    F={name:features(z,sr) for name,z in clips.items()}
    return {'levels_dbfs':{name:float(db(rms(z))) for name,z in clips.items()},'signal_summary':{name:summary(f) for name,f in F.items()},
            'comparisons':{a+' vs '+b:distances(F[a],F[b]) for a,b in combinations(F,2)}}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('wav');p.add_argument('--segments',required=True,help='JSON list: [["name", start_seconds, end_seconds], ...]');p.add_argument('--out')
    args=p.parse_args();out=compare_file(args.wav,json.loads(args.segments));s=json.dumps(out,indent=2,allow_nan=False)
    if args.out:Path(args.out).write_text(s+'\n')
    print(s)
