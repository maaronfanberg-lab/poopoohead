// Symmetric two-speaker model. No measured iPhone transfer functions.
(function(root){
const N=512,L=257,D=128;
const profiles={
 close:{amp:[.91,.85,.68,.42,.19],tau:[.20,.24,.28,.32,.34]},
 balanced:{amp:[.95,.89,.76,.50,.25],tau:[.12,.17,.22,.28,.31]},
 far:{amp:[.97,.93,.83,.60,.30],tau:[.055,.09,.14,.19,.23]}
};
const bands=[200,650,1600,4000,9000];
function smooth(a,b,x){let t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)}
function interp(f,arr){if(f<=bands[0])return arr[0];for(let i=1;i<bands.length;i++)if(f<=bands[i]){let t=Math.log(f/bands[i-1])/Math.log(bands[i]/bands[i-1]);return arr[i-1]+t*(arr[i]-arr[i-1])}return arr[arr.length-1]}
function cross(f,p,offset=0){let v=profiles[p.profile]||profiles.balanced,a=interp(f,v.amp),d=interp(f,v.tau)*p.delay/.25;d+=offset*.035;a=Math.max(0,Math.min(.985,a+offset*.04));let w=-2*Math.PI*f*d/1000;return [a*Math.cos(w),a*Math.sin(w)]}
function responses(f,p){let blend=(p.gain/.75)*smooth(p.low*.75,p.low*1.65,f)*(1-smooth(p.high*.8,p.high*1.25,f)),out=[];
 for(let sign of [1,-1]){let ar=0,ai=0,pow=0;for(let off of [-1,0,1]){let [r,i]=cross(f,p,off);r=1+sign*r;i=sign*i;ar+=r/3;ai+=i/3;pow+=(r*r+i*i)/3}
 // Ridge prior around unity, plus 9.5 dB boost cap; protects ill-conditioned bins.
 let reg=.035+.09*(1-p.gain/.75),den=pow+reg,r=(ar+reg)/den,i=-ai/den;
 let magnitude=Math.hypot(r,i);if(magnitude>3){r*=3/magnitude;i*=3/magnitude}
 out.push([1+blend*(r-1),blend*i]);
 }return out
}
function design(p,sr){let bins=Array.from({length:N/2+1},(_,k)=>responses(k*sr/N,p));let mid=new Float32Array(L),side=new Float32Array(L);for(let n=0;n<L;n++){let t=n-D,win=.42+.5*Math.cos(Math.PI*t/D)+.08*Math.cos(2*Math.PI*t/D);for(let j=0;j<2;j++){let v=bins[0][j][0]+bins[N/2][j][0]*Math.cos(Math.PI*t);for(let k=1;k<N/2;k++){let w=2*Math.PI*k*t/N;v+=2*(bins[k][j][0]*Math.cos(w)-bins[k][j][1]*Math.sin(w))} (j?side:mid)[n]=v/N*win}}
 return {mid,side}
}
root.CrossModel={design,responses,cross,profiles,D,L};
})(typeof globalThis!=='undefined'?globalThis:this);
