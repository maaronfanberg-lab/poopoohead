// Approximate direct-path geometry, not measured transfer functions. Coordinates in meters,
// relative to the seat; receiver time alignment assumed, equal speaker gains within each channel.
(function(root){
const P=[[-2.45,.12,1.23],[-1.29,.2,-4.21],[-.51,-.55,1.28],[-.60,-.55,-4.70],[-1.35,.30,-2.90],[2.01,-.02,-2.13],[2.01,-.02,1.27]];
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]],conj=a=>[a[0],-a[1]],div=(a,b)=>{let d=b[0]*b[0]+b[1]*b[1];let z=mul(a,conj(b));return [z[0]/d,z[1]/d]},scale=(a,v)=>[a[0]*v,a[1]*v],abs=a=>Math.hypot(...a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{let t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const defaults={left:[1,2,3,4,5],right:[5,6,7],strength:.55,cutoff:2400,alignment:true};
function transfer(f,ids,ear,aligned){let h=[0,0],norm=0,distances=ids.map(i=>Math.hypot(...P[i-1])),min=Math.min(...distances);ids.forEach((id,i)=>{let [x,y,z]=P[id-1],r=distances[i],re=Math.hypot(x-ear,y,z),delay=(re-(aligned?r:min))/343,shadow=1/(1+Math.max(0,-x*ear/(r*.09))*f/1800),amp=shadow/r,angle=-2*Math.PI*f*delay;norm+=1/r;h=add(h,[amp*Math.cos(angle),amp*Math.sin(angle)])});return scale(h,1/Math.max(norm,1e-8))}
function at(f,p){let H=[[transfer(f,p.left,-.09,p.alignment),transfer(f,p.right,-.09,p.alignment)],[transfer(f,p.left,.09,p.alignment),transfer(f,p.right,.09,p.alignment)]], A=[[0,0],[0,0]], lambda=.20;
let a=add(add(mul(conj(H[0][0]),H[0][0]),mul(conj(H[1][0]),H[1][0])),[lambda,0]),d=add(add(mul(conj(H[0][1]),H[0][1]),mul(conj(H[1][1]),H[1][1])),[lambda,0]),b=add(mul(conj(H[0][0]),H[0][1]),mul(conj(H[1][0]),H[1][1])),det=sub(mul(a,d),mul(b,conj(b)));
let blend=p.strength*smooth(220,450,f)*(1-smooth(p.cutoff*.7,p.cutoff*1.3,f)),out=[];
for(let k=0;k<2;k++){let u=add(conj(H[k][0]),[k===0?lambda:0,0]),v=add(conj(H[k][1]),[k===1?lambda:0,0]);let l=div(sub(mul(d,u),mul(b,v)),det),r=div(sub(mul(a,v),mul(conj(b),u)),det);out[k]=[l,r].map((s,i)=>{let m=abs(s);if(m>2.2)s=scale(s,2.2/m);return add([i===k?1-blend:0,0],scale(s,blend))})}
return [out[0][0],out[1][0],out[0][1],out[1][1]]}
function design(p,sr){const N=1024,D=256,L=513, bins=Array.from({length:N/2+1},(_,k)=>at(k*sr/N,p)),h=Array.from({length:4},()=>new Float32Array(L));for(let n=0;n<L;n++){let t=n-D,w=.42+.5*Math.cos(Math.PI*t/D)+.08*Math.cos(2*Math.PI*t/D);for(let j=0;j<4;j++){let v=bins[0][j][0]+bins[N/2][j][0]*Math.cos(Math.PI*t);for(let k=1;k<N/2;k++){let a=2*Math.PI*k*t/N;v+=2*(bins[k][j][0]*Math.cos(a)-bins[k][j][1]*Math.sin(a))}h[j][n]=v/N*w}}return h}
function connect(ctx,source,destination){let split=ctx.createChannelSplitter(2),merge=ctx.createChannelMerger(2),convs=Array.from({length:4},()=>{let c=ctx.createConvolver();c.normalize=false;return c});source.connect(split);for(let i=0;i<4;i++){split.connect(convs[i],i%2);convs[i].connect(merge,0,Math.floor(i/2))}merge.connect(destination);return {set(p){let h=design(p,ctx.sampleRate);convs.forEach((c,i)=>{let b=ctx.createBuffer(1,h[i].length,ctx.sampleRate);b.getChannelData(0).set(h[i]);c.buffer=b})}}}
function load(){try{let p=JSON.parse(localStorage.getItem('crossfield-room-v1'));if(p&&p.left?.length&&p.right?.length)return {...defaults,...p}}catch{}return {...defaults}}
root.RoomModel={P,defaults,design,connect,load,at};
})(globalThis);
