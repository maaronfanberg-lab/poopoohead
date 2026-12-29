/* Apsis · monochrome photon accumulation for prints and low-power fallback */
(function(root){
'use strict';
const {abs,min,max,floor,sqrt,exp}=Math;
const curve=new Uint8Array(32768);
for(let i=0;i<curve.length;i++)curve[i]=Math.round(253*(1-exp(-i*.00078)));
function point(data,W,H,x,y,r,e) {
  const ix=Math.floor(x),iy=Math.floor(y),n=Math.ceil(2.3*r),a=1/(r*r);
  if(ix<-n||ix>=W+n||iy<-n||iy>=H+n)return;
  for(let v=max(0,iy-n);v<=min(H-1,iy+n);v++){
    let d=(v-y)*(v-y);
    for(let u=max(0,ix-n);u<=min(W-1,ix+n);u++){
      data[v*W+u]+=e*exp(-(d+(u-x)*(u-x))*a);
    }
  }
}
function lines(data,W,H,G,cx,cy,b){
  let p=G.points,a=0;
  for(let path=0;path<G.p;path++){
    const end=G.paths[path]*4; 
    let x=p[a]+cx,y=p[a+1]+cy,w=p[a+3];
    for(a+=4;a<end;a+=4){
      const X=p[a]+cx,Y=p[a+1]+cy,d=X-x,e=Y-y;
      const u=(w+p[a+3])*.5*b;
      w=p[a+3];
      if((x>0||X>0)&&(y>0||Y>0)&&(x<W-1||X<W-1)&&(y<H-1||Y<H-1)){
        if(abs(d)>abs(e)){
          const slope=e/d, value=u*sqrt(1+slope*slope);
          let v=Math.ceil(min(X,x)),limit=min(max(X,x),W-1);
          if(v<0)v=0;
          for(let q=y+(v-x)*slope;v<limit;v++,q+=slope){
            if(q>=0&&q<H-1){let m=q|0, j=m*W+v,s=q-m;data[j]+=value*(1-s);data[j+W]+=value*s;}
          }
        }else if(e!==0){
          const slope=d/e, value=u*sqrt(1+slope*slope);
          let v=Math.ceil(min(Y,y)),limit=min(max(Y,y),H-1);
          if(v<0)v=0;
          for(let q=x+(v-y)*slope;v<limit;v++,q+=slope){
            if(q>=0&&q<W-1){let m=q|0,j=v*W+m,s=q-m;data[j]+=value*(1-s);data[j+1]+=value*s;}
          }
        }
      }
      x=X;y=Y;
    }
  }
}
function blur(a,b,W,H,r){
  const d=1/(2*r+1);
  for(let y=0;y<H;y++){
    let j=y*W,acc=0;
    for(let x=-r;x<W;x++){
      if(x+r<W)acc+=a[j+x+r];
      if(x>r)acc-=a[j+x-r-1];
      if(x>=0)b[j+x]=acc*d;
    }
  }
  for(let x=0;x<W;x++){
    let acc=0;
    for(let y=-r;y<H;y++){
      if(y+r<H)acc+=b[(y+r)*W+x];
      if(y>r)acc-=b[(y-r-1)*W+x];
      if(y>=0)a[y*W+x]=acc*d;
    }
  }
}
class Silver {
  constructor(w,h,sky=true){
    this.w=w;this.h=h;this.data=new Float32Array(w*h);
    this.sky=sky;
    this.bg=new Float32Array(w*h);
    this.rgba=new Uint8ClampedArray(w*h*4);
    this.light=new Float32Array(Math.ceil(w/4)*Math.ceil(h/4));
    this.tmp=new Float32Array(this.light.length);
    if(sky){
      const rand=Apsis.rng(83);
      const scale=Math.max(.55,Math.min(w,h)/870);
      for(let k=0;k<w*h/(490*scale*scale);k++){
        const u=rand()*w,v=rand()*h,s=rand(),lum=Math.pow(s,5)*.42+.042;
        point(this.bg,w,h,u,v,(.36+s*.43)*scale+.23,lum);
        if(s>.99)point(this.bg,w,h,u,v,3.4*scale,.026);
      }
    }
  }
  draw(G,cx=this.w/2,cy=this.h/2,L=min(this.w,this.h)*.475,exposure=1,useGlow=true){
    const {data,rgba,w:W,h:H,light,tmp,bg,sky}=this;
    data.fill(0);
    const ss=max(.55,L/435);
    lines(data,W,H,G,cx,cy,exposure*(ss*.83+.17));
    for(let i=0;i<G.s*4;i+=4){
      let st=G.stars;
      point(data,W,H,cx+st[i],cy+st[i+1],.21+ss*st[i+2],st[i+3]*exposure);
    }
    const w=Math.ceil(W/4),h=Math.ceil(H/4);
    light.fill(0);
    if(useGlow) {
      for(let y=0;y<H;y++)for(let x=0,j=(y>>2)*w,i=y*W;x<W;x++)light[j+(x>>2)]+=min(data[i+x],2.5)*.0625;
      let r=Math.max(1,Math.round(2.1*ss));
      blur(light,tmp,w,h,r);blur(light,tmp,w,h,r);blur(light,tmp,w,h,r+1);
    }
    for(let i=0;i<G.l*4;i+=4){
      let pts=G.lights,x=pts[i]+cx,y=pts[i+1]+cy,s=pts[i+2]*ss*.75+.28,a=pts[i+3];
      point(data,W,H,x,y,s*7,a*.067);
      point(data,W,H,x,y,s*2.7,a*.36);
      point(data,W,H,x,y,s,a*4.4);
    }
    for(let y=0,i=0,j=0;y<H;y++){
      const k=(y>>2)*w,K=min(k+w,w*(h-1)),v=(y&3)*.25;
      for(let x=0;x<W;x++,i++){
        let q=k+(x>>2),Q=K+(x>>2),z=(x&3)*.25;
        let fog=(light[q]*(1-v)+light[Q]*v)*(1-z)+(light[q+1]*(1-v)+light[Q+1]*v)*z;
        if(!(fog>=0))fog=0;
        let u=curve[min(32767,((data[i]+.19*G.halo*fog+bg[i]*G.sky)*1024)|0)]+(sky?2:0);
        rgba[j++]=u;rgba[j++]=u;rgba[j++]=u;rgba[j++]=255;
      }
    }
    return rgba;
  }
}
root.Apsis.Silver=Silver;
})(globalThis);
