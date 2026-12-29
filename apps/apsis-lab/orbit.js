/* Apsis · parametric curves. Distances are in units of the major orbit. */
(function (root) {
'use strict';
const {sqrt,exp,atan,pow,abs,min,max,floor,PI} = Math;
const TAU=PI*2, clamp=(v,l,h)=>min(h,max(l,v));
// Interpolating the phase table keeps per-vertex trigonometry cheap.
const sine = new Float64Array(8193);
for(let i=0;i<=8192;i++)sine[i]=Math.sin(i*TAU/8192);
function sin(a){
  const f=a*(8192/TAU),k=floor(f),s=k&8191;
  return sine[s]+(sine[s+1]-sine[s])*(f-k);
}
function cos(a){
  const f=a*(8192/TAU),k=floor(f),s=(k+2048)&8191;
  return sine[s]+(sine[s+1]-sine[s])*(f-k);
}
function rng(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0; return seed*2.3283064365386963e-10}}
const forms=[
  {name:"Penumbra", description:"Two orbits pass above and below each other. The threads between them fold into the dark.", scale:1.72, view:[.53,-.15,-.35]},
  {name:"Hourglass", description:"A narrow waist opens in both directions. Each rim carries the imprint of an earlier turn.",scale:1.87, view:[.27,.01,-.21]},
  {name:"Rosette", description:"Lines join a pair of lights moving at different speeds. Their crossings trace petals.",scale:1.68, view:[.32,.03,.21]},
  {name:"Gemini", description:"Two equal rings trade places. Each carries a wake that winds through its twin.",scale:1.77, view:[.30,-.41,-.58]},
  {name:"Nautilus", description:"With each turn, the orbit shrinks. Smaller waves ride on the larger sweep of the shell.",scale:1.79, view:[.38,.12,.23]}
];

function rotation(x,y,z) {
  const a=cos(x),b=sin(x),c=cos(y),d=sin(y),e=cos(z),f=sin(z);
  return [e*c-f*b*d,-f*a,e*d+f*b*c, f*c+e*b*d,e*a,f*d-e*b*c,-a*d,b,a*c];
}
function mul(a,b){
  let o=[];
  for(let i=0;i<9;i++){
    const k=i-i%3,j=i%3;
    o.push(a[k]*b[j]+a[k+1]*b[j+3]+a[k+2]*b[j+6]);
  }
  return o;
}
function track(state,dx,dy,roll=0) {
  state.cam=mul(rotation(-dy,dx,roll),state.cam);
}
function scene(id=0) {
  let f=forms[id];
  return {id,time:0,cam:rotation(...f.view),...Lab.makeState(id),zoom:1,panX:0,panY:0,waves:[]};
}
class Geometry {
  constructor() {
    this.points=new Float32Array(4*290000);
    this.stars=new Float32Array(4*40000);
    this.lights=new Float32Array(4*72);
    this.paths=new Int32Array(2048);
    this.spiral=new Float64Array(1024);
  }
  build(state,L,quality=1,bx=L,by=L) {
    this.n=this.s=this.p=this.l=0;
    const {cam,time:t,id,zoom,panX,panY,waves,params:P,clockA:T,clockB:U,angles}=state;
    const radian=PI/180, startPhase=P.phase*radian;
    const rot=rotation((P.x+angles[0])*radian,(P.y+angles[1])*radian,(P.z+angles[2])*radian);
    const m=mul(cam,rot);
    const project=P.perspective*.01,shade=P.contrast*.01;
    const packing=P.packing,ax=atan(packing);
    function spread(r){
      if(abs(packing)<.00001)return r;
      return packing>0?atan(packing*r)/ax:Math.tan(ax*r)/packing;
    }
    const glow=P.dust*.01;
    this.halo=P.halo*.01;this.sky=P.sky*.01;
    const lobes=P.lobes,cycles=P.waves;
    const phi=P.petals,wind=P.wind;
    const angleA=P.opposition*radian, sizeB=P.secondSize*.01;
    const width=P.width*.01,ampA=P.amplitude*.01;
    const R2=P.core*.01;
    const ap=(P.opening??50)*.01, dep=P.depth*.01, den=P.threads*.01;
    const sz=L/forms[id].scale;
    const precession=id===1?.28*sin(t*.31):0;
    const cm=cos(precession),sm=sin(precession);
    const f=(.13+dep*1.52);
    const a0=m[0]*cm+m[1]*sm,a1=m[1]*cm-m[0]*sm,a2=m[2];
    const b0=m[3]*cm+m[4]*sm,b1=m[4]*cm-m[3]*sm,b2=m[5];
    const d0=m[6]*cm+m[7]*sm,d1=m[7]*cm-m[6]*sm,d2=m[8];
    const out=this.points,paths=this.paths,stars=this.stars,lights=this.lights;
    let i=0,j=0,l=0,p=0;
    const random=rng(id*803+34569);
    function vertex(x,y,z,w){
      const Z=d0*x+d1*y+d2*z, k=sz/max(.28,1-Z*project);
      out[i++]=(a0*x+a1*y+a2*z)*k;
      out[i++]=(b0*x+b1*y+b2*z)*k;
      out[i++]=Z;
      out[i++]=w*max(.11,1+shade*(-.24+.48*Z+.102*Z*Z));
    }
    function end() {paths[p++]=i/4;}
    function dust(u,v,w,s){
      stars[j++]=u;stars[j++]=v;stars[j++]=s;stars[j++]=w*glow;
    }
    function bead(u,v,w,s){
      lights[l++]=u;lights[l++]=v;lights[l++]=s;lights[l++]=w*glow;
    }
    // Sprinkle points along selected strands, in the strand's local coordinates.
    function garnish(start,amount,seed,weight,head=false){
      const n=i/4-start;
      for(let h=0;h<amount;h++){
        const phase=h*0.61803398875+seed+.027*t*(head?2:1);
        const q=(id===2||id===4||id===1&&n===88 ? .5-.49999*cos(phase*TAU) : phase-floor(phase))*(n-1),k=(floor(q)+start)*4;
        const c=q-floor(q),u=out[k]+(out[k+4]-out[k])*c,v=out[k+1]+(out[k+5]-out[k+1])*c;
        const e=weight*(.86+out[k+2]*.30);
        if(h===0 && head)bead(u,v,e,1.85+random()*1.9);
        else dust(u,v,e*(.24+random()*.61),.40+random()*.64);
      }
    }
    // A sheet is a time-ordered set of orbit traces. The integral of
    // 1/(1+x*x) remaps the phase coordinate to bunch threads at the folds.
    const N=floor((46+den*185)*quality), M=floor(280*quality);
    const twist=(P.twist||0)*.01, gap=(ap-.5)*2;
    if (id===0) {
      const phase=.98*T+startPhase, slow=.56*sin(.47*t);
      const amp=.59-.27*gap;
      for(let band=0;band<2;band++){
        const n=floor(N*(band?.73:1));
        const kMax=band?M:floor(1.2*M);
        for(let h=0;h<=n;h++){
          const start=i/4,r=h/n*2-1, v=spread(r),rim=(h==0||h==n);
          const beta=v*(1.52+.86*twist)+slow+(band?angleA:0),cb=cos(beta),sb=sin(beta);
          const rho=1.003+.125*width*v+.056*gap, a=amp*(band?sizeB:1)*(1-.20*r*r);
          const bright=(rim?.85:(.19+.095*cos(v*5+phase)))*(band?.78:1)*(1+.14*sin(h*2.38));
          for(let k=0;k<=kMax;k++){
            let u=TAU*k/kMax, c=u*lobes+phase, b=cycles*u-U*.20+v*1.3;
            let rad=rho+a*(cos(c)*cb-sin(c)*sb)+ampA*sin(b);
            let theta=u+P.shear*.01*sin(b-.6)+.19*twist*cos(c+beta);
            let z=f*(a*P.fold*.01*sin(c+beta)+.24*cos(b+v*.7)+.23*v*width);
            vertex(rad*cos(theta),rad*sin(theta),z,bright);
          }
          end();
          if(h%7===0||rim)garnish(start,rim?180:52,h*.1933+band*.218,rim?.76:.44,rim||h===floor(n*.5));
        }
      }
    } else if(id===1){
      for(let side=-1;side<=1;side+=2) {
        const n=floor(N*.87);
        for(let h=0;h<=n;h++){
          const start=i/4, r=h/n, v=spread(r),rim=(h==n||h===0);
          let z0=(P.gap*.01+.019*sin(t*.7))+P.height*v;
          const power=P.taper+.35*cos(.67*t)+.48*twist;
          const radius=(.037+.31*ap*ap)+(.98-.14*gap)*pow(v,power);
          const bright=rim?.82:(.226+.09*cos(17*v-1.7*t))*(.35+.6*r);
          const M1=floor(M*.69);
          for(let k=0;k<=M1;k++){
            const u=k/M1*TAU;
            const arg=lobes*u+side*(7+8*twist)*v+.88*T+startPhase;
            const alt=u*cycles-6*v*side-U*.6;
            const rad=radius*(1+ampA*cos(arg)+P.cross*cos(alt));
            const x=rad*cos(u)+P.bend*f*sin(5.7*v+.4*t)*v;
            const y=rad*sin(u)+.16*f*sin(alt)*v;
            const z=(z0+f*v*(.18*cos(alt+1)+.09*sin(arg)))*side;
            vertex(x,z,y,bright);
          }
          end();
          if(h%6===1||rim)garnish(start,rim?170:46,.458*h+1+side*.129,rim?.73:.40,rim);
        }
        for(let h=0;h<64;h++){
          const start=i/4,a=h/64*TAU;
          for(let k=0;k<=87;k++){
            const v=k/87,u=a-side*v*(2.43+2.66*twist)-.33*t;
            const radius=(.037+.31*ap*ap)+(.98-.14*gap)*pow(v,P.taper+.35*cos(.67*t)+.48*twist);
            const arg=lobes*u+side*(7+8*twist)*v+.88*T+startPhase,alt=u*cycles-6*v*side-U*.6;
            const rad=radius*(1+ampA*cos(arg)+P.cross*cos(alt));
            vertex(rad*cos(u)+P.bend*f*sin(5.7*v+.4*t)*v,side*(P.gap*.01+.019*sin(t*.7)+P.height*v+f*v*(.18*cos(alt+1)+.09*sin(arg))),rad*sin(u)+.16*f*sin(alt)*v,.094*v+.01);
          }
          end();
          if(h%4===1)garnish(start,32,h*.261,.52,h%28==1);
        }
      }
    } else if(id===2){
      for(let band=0;band<2;band++){
        const n=floor(N*(band?1.54:2.38)),m=floor(88*quality);
        for(let h=0;h<n;h++){
          const start=i/4,u=PI*(1+spread(h/n*2-1));
          const a=wind*u+.51*T,b=(wind+phi)*u+.31*U+sin(t*.25)*.52+startPhase;
          const R=(band?.78*R2:P.outer)+P.scallop*sin(a*phi-t);
          const r=(band?.44*R2:P.inner)+gap*.25;
          const x=R*cos(a),y=R*sin(a),z=.17*f*sin(b-a+.41*t);
          const dx=r*cos(b)-x,dy=r*sin(b)-y,dz=.32*f*cos((b-a)+.51*t)-z;
          const scale=.295+.115*sin(u*phi+t*.89);
          for(let k=0;k<=m;k++){
            const v=k/m, pulse=sin(PI*v), X=x+v*dx,Y=y+v*dy;
            const len=sqrt(X*X+Y*Y+.003);
            const angle=pulse*(twist*1.6+.24*cos(t*.59)+P.sway*.01*sin(b-a))*(band?-1:1);
            const g=1+(.03+ap*.34)*pulse/(len+.14);
            vertex(g*(X*cos(angle)-Y*sin(angle)),g*(Y*cos(angle)+X*sin(angle)),z+dz*v+pulse*f*P.arch*.01*sin(u*phi+t),scale*(.6+.4*v));
          }
          end();
          if(h%9==0)garnish(start,27,.7345*h,band?.52:.72,h%90==0);
        }
      }
    } else if (id===3){
      for(let side=-1;side<=1;side+=2) {
        const n=floor(N*.94);
        for(let h=0;h<=n;h++){
          const start=i/4,r=h/n*2-1,v=spread(r),rim=h===0||h===n;
          const beta=v*P.fan+.48*sin(t*.65)+(side===1?startPhase:0);
          const tilt=side*(P.tilt+.22*sin(U*.31)+.57*twist+P.lean*.01*v);
          const co=cos(tilt),si=sin(tilt);
          const amp=P.amplitude-.075*gap,sep=.664+.43*(gap-.10);
          const bright=rim?.86:(.18+.098*sin(7*v-t*.5));
          for(let k=0;k<=M;k++){
            const u=k/M*TAU;
            const osc=u*lobes+beta+T*.88;
            const rr=P.radius+amp*cos(osc)+.09*v;
            const x=rr*cos(u),y=rr*sin(u);
            let z=f*(amp*sin(osc)+.14*v+.22*cos(u+t*.4));
            vertex(side*(sep+x*co+z*si),side*y+P.cross*.01*sin(2*u-t*.5),side*(z*co-x*si+P.offset),bright);
          }
          end();
          if(h%6===0||rim)garnish(start,rim?140:33,h*.178+1+side*.06,rim?.88:.55,rim);
        }
      }
    } else {
      const n=floor(N*1.09),K=floor(M*1.84);
      const spiral=this.spiral;
      for(let k=0;k<=K;k++)spiral[k]=1.06*exp(-P.decay*k/K);
      for(let h=0;h<=n;h++){
        const r=h/n*2-1, v=spread(r),start=i/4;
        const rim=h==0||h==n, q=TAU*P.turns;
        const bright=rim?.92:.188+.08*sin(5*v-t*.6);
        for(let k=0;k<=K;k++){
          const u=k/K,a=q*u-.39*T;
          const radius=spiral[k];
          const w=a*cycles+U*2.2+v*P.waveSpacing+startPhase, tilt=PI*v-.58*t+P.flare*u;
          const amp=P.thickness*(.87+ampA*cos(w));
          const rr=radius*(1+amp*cos(tilt)+P.ridge*cos(w));
          const B=a+P.curl*sin(tilt)*.6932;
          vertex(rr*cos(B)-.169*cos(-.39*T),rr*sin(B)-.169*sin(-.39*T),
            f*(radius*(amp*sin(tilt)+.15*sin(w)+.48)-.39+u*P.lift),bright*(1-u*.7));
        }
        end();
        if(rim||h%3===1)garnish(start,rim?230:54,h*.1376,rim?.92:.52,rim||h%39===1);
      }
    }
    // Fit the projected body before adding the wider satellite trails.
    let x0=1e6,x1=-1e6,y0=1e6,y1=-1e6;
    for(let a=0;a<i;a+=16){
      x0=min(x0,out[a]);x1=max(x1,out[a]);y0=min(y0,out[a+1]);y1=max(y1,out[a+1]);
    }
    let cx=(x0+x1)*.47,cy=(y0+y1)*.47;
    let rX=max(x1-cx,cx-x0)/bx,rY=max(y1-cy,cy-y0)/by;
    const fit=zoom/(.045+.955*Math.pow(rX**10+rY**10,.1));
    if (P.orbits) {
      const q=id===1?1:2;
      for(let h=0;h<q;h++){
        const a0= -.48+state.satTime*(h===1?-.58:.76)+h*3.88;
        const r= (id===1?.89:(id===4?1.11:1.62))*(h===1?.935:1)*P.orbitSize*.01;
        const slant=(h===1?-.72:.74+sin(t*.29)*.22)+P.slant*radian;
        const cr=cos(slant),sr=sin(slant),sweep=(id===1?1.42:-.46)+.21*cos(t*.40)+h*.38;
        const dx=cos(sweep),dy=sin(sweep);
        const q1=520;
        for(let k=0;k<=q1;k++){
          const u=k/q1,a=(u-1)*TAU*P.trail*.01+a0;
          const x=r*cos(a),y=r*sin(a)*cr,z=r*sin(a)*sr;
          const lit=pow(u,5);
          const w=(.051+lit*.71+.028*cos(3*a))*(h?.53:1);
          vertex(x*dx-y*dy,x*dy+y*dx,z,w);
          if(k===q1)bead(out[i-4],out[i-3],h?.96:1.45,h?2.98:4.1);
          if(k%3===0)dust(out[i-4],out[i-3],.29+lit*.77,.5+random()*.44);
          const size=.022*sz*(.50+.48*cos(a*3+t));
          for(let d=0;d<3;d++){
            dust(out[i-4]+(random()-random())*size, out[i-3]+(random()-random())*size, (.12+.4*lit)*random(),.26+random()*.68);
          }
        }
        end();
      }
    }
    const offX=panX*L-cx*fit,offY=panY*L-cy*fit;
    for(let array of [out,stars,lights]){
      const count=array===out?i:array===stars?j:l;
      for(let a=0;a<count;a+=4){
        array[a]=array[a]*fit+offX;
        array[a+1]=array[a+1]*fit+offY;
      }
      for(let b=0;b<waves.length;b++){
        const q=waves[b],wx=q.x*L,wy=q.y*L;
        const radius=q.age*.87*L, low=max(0,radius-L*.45)**2,high=(radius+L*.45)**2;
        for(let a=0;a<count;a+=4){
          const dx=array[a]-wx,dy=array[a+1]-wy,D=dx*dx+dy*dy;
          if(D>low&&D<high){
            const dist=sqrt(D)+.001;
            const g=(dist-radius)*7.7/L;
            const bend=q.fade*L*exp(-g*g*.79)*.155/(dist+.03*L);
            array[a]+=(dx-g*.72*dy)*bend; array[a+1]+=(dy+g*.72*dx)*bend;
            if(array===out)array[a+3]*=1+.95*abs(bend)*dist/L;
          }
        }
      }
    }
    for(let wave of waves){
      const x=wave.x*L,y=wave.y*L,r=wave.age*.87*L;
      for(let k=0;k<540;k++){
        const c=TAU*k/540, R=r+(.017*L)*(random()-random())*wave.age;
        dust(x+R*cos(c),y+R*sin(c),.23*wave.fade*random(),.43+.62*random());
      }
    }
    this.n=i/4;this.p=p;this.s=j/4;this.l=l/4;
  }
}
root.Apsis={forms,scene,Geometry,track,mul,rotation,clamp,rng};
})(globalThis);
