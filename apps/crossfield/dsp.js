class Band {
 constructor(){this.z1=0;this.z2=0;this.b0=0;this.b1=0;this.b2=0;this.a1=0;this.a2=0}
 tune(f,sr,hp){const w=2*Math.PI*Math.min(f,sr*.45)/sr,c=Math.cos(w),a=Math.sin(w)/Math.SQRT2,d=1+a;this.b0=(hp?(1+c):(1-c))/2/d;this.b1=(hp?-(1+c):(1-c))/d;this.b2=this.b0;this.a1=-2*c/d;this.a2=(1-a)/d}
 do(x){const y=this.b0*x+this.z1;this.z1=this.b1*x-this.a1*y+this.z2;this.z2=this.b2*x-this.a2*y;return y}
}
class Crossfield extends AudioWorkletProcessor {
 constructor(){super();this.params={low:350,high:7250,delay:.25,gain:.45,mode:'dry',trim:0,mono:false};this.appliedGain=0;this.appliedWidth=0;this.appliedTrim=1;this.delaySamples=.25*sampleRate/1000;this.rings=[new Float32Array(256),new Float32Array(256)];this.hp=[new Band(),new Band()];this.lp=[new Band(),new Band()];this.ptr=0;this.lastLow=0;this.lastHigh=0;this.counter=0;this.sum=0;this.pk=0;this.clips=0;this.adv=0;this.fptr=0;this.midHist=new Float32Array(1024);this.sideHist=new Float32Array(1024);this.legacyL=new Float32Array(512);this.legacyR=new Float32Array(512);this.midF=new Float32Array(257);this.sideF=new Float32Array(257);this.midF[128]=this.sideF[128]=1;this.oldM=this.midF;this.oldS=this.sideF;this.fade=1;this.port.onmessage=e=>{if(e.data.filters){this.oldM=this.midF;this.oldS=this.sideF;this.midF=e.data.filters.mid;this.sideF=e.data.filters.side;this.fade=0}else Object.assign(this.params,e.data)}}
 process(ins,outs){let input=ins[0],o=outs[0],p=this.params;if(!o.length)return true;let l=o[0],r=o[1];if(!r)return true;
 if(p.low!==this.lastLow||p.high!==this.lastHigh){for(let k=0;k<2;k++){this.hp[k].tune(p.low,sampleRate,true);this.lp[k].tune(p.high,sampleRate,false)}this.lastLow=p.low;this.lastHigh=p.high}
 let target=p.mode==='xtc'?p.gain:0,wt=p.mode==='wide'?p.gain:0,trim=p.mode==='dry'?1:Math.pow(10,p.trim/20),advTarget=p.mode==='advanced'?1:0,delay=p.delay*sampleRate/1000,alpha=1-Math.exp(-1/(sampleRate*.025));
 for(let i=0;i<l.length;i++){let x=input[0]?.[i]||0,y=input[1]?.[i]??x;this.adv+=(advTarget-this.adv)*alpha;this.appliedGain+=(target-this.appliedGain)*alpha;this.appliedWidth+=(wt-this.appliedWidth)*alpha;this.appliedTrim+=(trim-this.appliedTrim)*alpha;this.delaySamples+=(delay-this.delaySamples)*alpha;
 let at=(this.ptr-this.delaySamples+256)%256,idx=Math.floor(at),frac=at-idx;let a=this.rings[0][idx]*(1-frac)+this.rings[0][(idx+1)%256]*frac,b=this.rings[1][idx]*(1-frac)+this.rings[1][(idx+1)%256]*frac;
 let u=x-this.appliedGain*b,v=y-this.appliedGain*a;this.rings[0][this.ptr]=this.lp[0].do(this.hp[0].do(u));this.rings[1][this.ptr]=this.lp[1].do(this.hp[1].do(v));this.ptr=(this.ptr+1)%256;
 let side=(x-y)*.5*this.appliedWidth;
 let k=this.fptr, m=(x+y)*.5,sd=(x-y)*.5;
 this.midHist[k]=this.midHist[k+512]=m;this.sideHist[k]=this.sideHist[k+512]=sd;this.legacyL[k]=u+side;this.legacyR[k]=v-side;
 let read=(k+512-128)%512;u=this.legacyL[read];v=this.legacyR[read];
 if(this.adv>.0001||advTarget){let am=0,as=0,om=0,os=0;let at=k+512;for(let j=0;j<257;j++){let mh=this.midHist[at-j],sh=this.sideHist[at-j];am+=mh*this.midF[j];as+=sh*this.sideF[j];if(this.fade<1){om+=mh*this.oldM[j];os+=sh*this.oldS[j]}}if(this.fade<1){am=om+(am-om)*this.fade;as=os+(as-os)*this.fade;this.fade=Math.min(1,this.fade+1/(sampleRate*.035))}u+=(am+as-u)*this.adv;v+=(am-as-v)*this.adv;}else this.fade=1;
 this.fptr=(k+1)%512;u*=this.appliedTrim*.25;v*=this.appliedTrim*.25;if(p.mono)u=v=(u+v)*.5;
 this.sum+=u*u+v*v;this.pk=Math.max(this.pk,Math.abs(u),Math.abs(v));if(Math.abs(u)>1||Math.abs(v)>1)this.clips++;l[i]=Math.max(-1,Math.min(1,u));r[i]=Math.max(-1,Math.min(1,v));this.counter++;
 }if(this.counter>=sampleRate/8){this.port.postMessage({rms:Math.sqrt(this.sum/(2*this.counter)),peak:this.pk,clips:this.clips});this.pk=this.sum=this.counter=this.clips=0}return true}
}
registerProcessor('crossfield',Crossfield);
