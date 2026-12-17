// ---- the picture: a rank of real tubes over water, the void behind them, seen through a lens. WebGL 2, linear light.
const LENS=(()=>{const L=[];const c=(id,g,n,min,max,def,tap,unit)=>L.push({id,g,n,min,max,def,tap:tap||0,unit:unit||'%'});const e=(id,g,n,opts,def)=>L.push({id,g,n,opts,min:0,max:opts.length-1,def,e:1});
c('Lsk','Streak','Streak',0,1,.45);c('Lsl','Streak','Length',0,1,.6);c('Lsw','Streak','Thickness',0,1,.2);e('Lsc','Streak','Tint',['Filament','Ice','Lilac','Source'],0);
c('Lgh','Ghosts','Ghosts',0,1,.3);c('Lgn','Ghosts','Complexity',1,8,5,0,'');c('Lgs','Ghosts','Spread',.2,1.6,.8,0,'x');
c('Lbl','Glow','Bloom',0,1,.35);c('Lhl','Glow','Halation',0,1,.3);c('Lvl','Glow','Veil',0,1,.15);c('Ldt','Glow','Lens dirt',0,1,.15);
c('Lfc','Camera','Focus',3,20,6,1,'m');c('Lap','Camera','Aperture',1.2,16,2.8,1,'f');c('Lfl','Camera','Focal length',18,70,28,1,'mm');c('Lca','Camera','Colour fringe',0,1,.2);c('Ldi','Camera','Barrel',-.5,.5,.06);c('Lrf','Camera','Water ripple',0,1,.45);
c('Lhz','Air','Haze',0,1,.35);c('Lfg','Air','Ground fog',0,1,.3);
c('Lex','Film','Exposure',-2,2,0,0,'ev');c('Lct','Film','Contrast',0,1,.35);e('Lrs','Film','Response',['Linear','Soft','Print','Bleach','Silver'],1);c('Ltm','Film','Temperature',-1,1,0);c('Lti','Film','Tint',-1,1,0);c('Lvb','Film','Vibrance',-1,1,.1);c('Lst','Film','Saturation',0,2,1,0,'x');c('Lsh','Film','Shadow tone',-1,1,.2);c('Lvg','Film','Vignette',0,1,.35);c('Lgr','Film','Grain',0,1,.25);
return L})();
const LIX={};LENS.forEach((p,i)=>LIX[p.id]=i);
const LOOKS={Anamorphic:{},
Rust:{Lsk:.6,Lsl:.8,Lsc:1,Ltm:.45,Lsh:-.4,Lrs:2,Lct:.5,Lhl:.5,Lgr:.35,Lhz:.45,Lfg:.15,Lrf:.6,Lgh:.15},
Moss:{Lsk:.2,Lsc:0,Ltm:-.1,Lti:-.45,Lsh:.6,Lhz:.6,Lfg:.65,Lbl:.4,Lap:1.6,Lfc:5,Lgh:.4},
Crystal:{Lsk:.5,Lsc:2,Lsl:.45,Ltm:-.35,Lti:.35,Lvb:.6,Lct:.5,Lca:.55,Lhz:.15,Lfg:.1,Lgh:.5,Lgn:7,Lgs:1.1,Lrf:.25},
Halo:{Lsk:.12,Lbl:.75,Lhl:.7,Lvl:.4,Ltm:.15,Lct:.15,Lap:1.4,Lfc:4.5,Ldt:.35,Lhz:.5},
Nocturne:{Lsk:.35,Lsc:1,Lex:-.4,Ltm:-.5,Lsh:.7,Lst:.8,Lct:.55,Lvg:.6,Lhz:.2,Lfg:.4,Lfl:40},
'Old print':{Lrs:2,Lst:.6,Ltm:.5,Lgr:.85,Lvg:.7,Lhl:.6,Lca:.6,Ldi:.25,Ldt:.6,Lsk:.25,Lct:.25},
Silver:{Lrs:4,Lst:0,Lct:.6,Lgr:.6,Lsk:.4,Lsc:3,Lgh:.1,Lvg:.5,Lbl:.4},
Clean:{Lsk:0,Lgh:0,Lbl:.1,Lhl:0,Lvl:0,Ldt:0,Lca:0,Ldi:0,Lhz:.15,Lfg:0,Lvg:0,Lgr:0,Lap:16,Lct:.3,Lsh:0}};
const VOIDP=[2.6,2.5,17],VS=.56,N0=0,NT2=40;
function makeLens(cv){
const g=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:false,powerPreference:'high-performance'});if(!g)return null;
const hdr=!!(g.getExtension('EXT_color_buffer_float')||g.getExtension('EXT_color_buffer_half_float'));
const HD='#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n';
const prog=(vs,fs)=>{const p=g.createProgram();for(const[t,s]of[[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){const h=g.createShader(t);g.shaderSource(h,HD+s);g.compileShader(h);if(!g.getShaderParameter(h,g.COMPILE_STATUS)&&!g.isContextLost())throw new Error(g.getShaderInfoLog(h)+s.slice(0,60));g.attachShader(p,h)}g.bindAttribLocation(p,0,'q');g.bindAttribLocation(p,1,'a');g.bindAttribLocation(p,2,'b');g.linkProgram(p);if(!g.getProgramParameter(p,g.LINK_STATUS)&&!g.isContextLost())throw new Error(g.getProgramInfoLog(p));const u={},n=g.getProgramParameter(p,g.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const k=g.getActiveUniform(p,i).name.replace('[0]','');u[k]=g.getUniformLocation(p,k)}return{p,u}};
const FS='in vec2 q;out vec2 uv;void main(){uv=q*.5+.5;gl_Position=vec4(q,0.,1.);}';
const CAM='uniform vec4 cam;uniform vec2 lens;uniform float flip,asp,px,haze;'; // cam: x, horizon, k, height ; lens: aperture, focus
const HZ='const vec3 HC=vec3(.016,.034,.034);';
const pBg=prog(FS,HZ+CAM+'in vec2 uv;out vec4 o;void main(){vec2 p=uv*2.-1.;float y=(p.y-cam.y)/cam.z;float x=p.x*asp/cam.z;float a=exp(-abs(y)*3.2);float b=exp(-dot(vec2(x-.16,y*1.3-.06),vec2(x-.16,y*1.3-.06))*9.);o=vec4((vec3(.004,.0075,.008)+HC*(a*.55+b*.9)*(.25+haze*1.6)),1.);}');
const pTube=prog(CAM+'in vec2 q;in vec4 a;in vec4 b;out vec2 l;out float w,c,t,z;flat out float row;flat out float sd;void main(){z=a.z;float s=cam.z/z;w=max(b.x*s,px*.85);c=lens.x*abs(1./lens.y-1./z)*cam.z+px*.7;float W=w+c;float hy=c/s;float y=mix(a.y-hy,a.y+a.w+hy,q.y*.5+.5);t=(y-a.y)/a.w;l=vec2(q.x*W,0.);row=b.y;sd=b.w;gl_Position=vec4(((a.x-cam.x)*s+q.x*W)/asp,(y*flip-cam.w)*s+cam.y,0.,1.);}',
HZ+'uniform sampler2D D;uniform float haze;in vec2 l;in float w,c,t,z;flat in float row;flat in float sd;out vec4 o;float S(float x){x=clamp(x,-1.,1.);return x*.75-x*x*x*.25;}void main(){float cov=clamp(S((l.x+w)/c)-S((l.x-w)/c),0.,1.);if(t<0.||t>1.)cov*=.0;float n=clamp(l.x/w,-1.,1.),nz=sqrt(max(0.,1.-n*n));float r1=pow(max(0.,n*-.82+nz*.57),14.),r2=pow(max(0.,n*.93+nz*.36),9.);vec3 st=vec3(.011,.019,.02)+vec3(.16,.24,.25)*r1*(.35+.65*sd)+vec3(.13,.075,.04)*r2*(1.-sd*.6);st*=.35+.65*smoothstep(0.,.25,t);float x=clamp(t,0.,1.)*20.-.5;int i=int(clamp(floor(x),0.,18.));vec2 e=mix(texelFetch(D,ivec2(i,int(row)),0).xy,texelFetch(D,ivec2(i+1,int(row)),0).xy,clamp(x-float(i),0.,1.));vec2 sp=vec2(smoothstep(.75,-.55,n),smoothstep(-.55,.75,n));vec3 em=vec3(1.,.36,.085)*e.x*sp.x+vec3(.5,.42,1.)*e.y*sp.y;float m=min(e.x,e.y);em+=vec3(1.,.86,.8)*m*m*.35*nz;float T=exp(-z*haze*.085);vec3 col=mix(HC*(.6+haze),st,T)+em*(.35+.65*nz)*mix(1.,T,.5)*1.25;o=vec4(col*cov,cov*.97);}');
const pDust=prog(CAM+'in vec2 q;in vec4 a;in vec4 b;out vec2 l;out vec3 k;void main(){float s=cam.z/a.z;float c=lens.x*abs(1./lens.y-1./a.z)*cam.z;float w=max(a.w*s,px*.8),W=w+c;l=q;vec3 L=vec3(1.,.36,.085),R=vec3(.5,.42,1.);k=mix(L,R,b.x)*b.y*(w*w)/(W*W);W*=1.6;gl_Position=vec4(((a.x-cam.x)*s+q.x*W)/asp,(a.y*flip-cam.w)*s+cam.y+q.y*W,0.,1.);}','in vec2 l;in vec3 k;out vec4 o;void main(){float d=dot(l,l);float a=exp(-d*4.5)*smoothstep(1.,.6,d);o=vec4(k*a,0.);}');
const pVoid=prog(CAM+'in vec2 q;in vec4 a;in vec4 b;out vec2 l;void main(){float s=cam.z/a.z;l=q*1.5;gl_Position=vec4(((a.x-cam.x)*s+q.x*a.w*1.5*s)/asp,(a.y*flip-cam.w)*s+cam.y+q.y*a.w*1.5*s,0.,1.);}','uniform vec2 tail;in vec2 l;out vec4 o;void main(){float r=length(l),f=fwidth(r)*1.2;float d=1.-smoothstep(1.-f,1.+f,r);float u=smoothstep(-.5,.7,l.x+l.y*.25);float T=mix(tail.x,tail.y,u);vec3 c=mix(vec3(1.,.36,.085),vec3(.5,.42,1.),u);float w=.006+.05*T;float ring=exp(-pow((r-1.02)/w,2.))*(.12+T*3.)+exp(-max(0.,r-1.02)*(9.-5.*T))*step(1.02,r)*(.015+T*.4);o=vec4(c*ring*smoothstep(1.5,1.2,r),d);}');
const pWat=prog(FS,HZ+CAM+'uniform sampler2D A,R,H;uniform vec3 vd,w0,w1,w2;uniform float t,rip,fog;vec2 wk(vec3 w,vec2 p){vec2 d=p-w.xy;float r=length(d)+.02;return d/r*cos(r*7.-t*5.)*exp(-r*1.1)*w.z;}in vec2 uv;out vec4 o;float h(float r,float c){return texture(H,vec2(clamp(r*.052,0.,.99),c)).r;}void main(){vec2 p=uv*2.-1.;vec3 c;if(p.y>=cam.y)c=texture(A,uv).rgb;else{float z=cam.w*cam.z/(cam.y-p.y);float X=p.x*asp*z/cam.z+cam.x;vec2 d=vec2(X-vd.x,z-vd.z);float r=length(d);float sd=smoothstep(-.6,.6,d.x/max(r,.01));float s0=mix(h(r+.22,.25),h(r+.22,.75),sd)-mix(h(r-.22,.25),h(r-.22,.75),sd);vec2 n=d/max(r,.01)*s0*3.2;n+=vec2(sin(X*3.1+t*.7+sin(z*1.3))*.012+sin(X*7.7-z*2.9-t*1.1)*.007,sin(z*2.3-t*.8+sin(X*1.7)*1.4)*.016+sin(z*5.9+X*3.3+t*1.3)*.008)*1.4;n+=(wk(w0,vec2(X,z))+wk(w1,vec2(X,z))+wk(w2,vec2(X,z)))*.22;n*=rip;float q=1./(1.+z*.12);vec2 o2=vec2(n.x*.16,n.y*.5)*q;float cs=cam.w/length(vec2(z,cam.w));float F=.06+.94*pow(1.-cs,3.5);vec2 ru=uv+o2;ru.y=min(ru.y,cam.y*.5+.499);c=texture(R,ru).rgb*F*.85+vec3(.002,.0045,.0048);c+=HC*F*(.15+abs(n.y)*2.);c=mix(c,HC,(1.-exp(-z*haze*.05))*.6);}float f=exp(-abs(p.y-cam.y-.02)*7.)*fog;float w=.6+.4*sin(uv.x*5.+t*.13+sin(uv.x*11.-t*.09));c=mix(c,HC*(1.6+2.*texture(A,vec2(uv.x,.6)).rgb),f*.75*w);o=vec4(c,1.);}');
const pDown=prog(FS,'uniform sampler2D A;uniform vec2 s;uniform float th;in vec2 uv;out vec4 o;vec3 f(vec2 d){vec3 c=min(texture(A,uv+d*s).rgb,vec3(60.));if(th>0.){float m=max(c.r,max(c.g,c.b));c*=max(0.,m-th)/max(m,1e-4);c/=1.+max(c.r,max(c.g,c.b))*.08;}return c;}void main(){o=vec4((f(vec2(-.5))+f(vec2(.5))+f(vec2(.5,-.5))+f(vec2(-.5,.5)))*.2+f(vec2(0.))*.2,1.);}');
const pUp=prog(FS,'uniform sampler2D A,B;uniform vec2 s;uniform float m;in vec2 uv;out vec4 o;void main(){vec3 c=texture(A,uv).rgb*4.;for(int i=0;i<4;i++){float a=float(i)*1.5708;c+=texture(A,uv+vec2(cos(a),sin(a))*s).rgb*2.+texture(A,uv+vec2(cos(a+.7854),sin(a+.7854))*s*1.414).rgb;}o=vec4(texture(B,uv).rgb+c/16.*m,1.);}');
const pStr=prog(FS,'uniform sampler2D A;uniform float s,at,th;in vec2 uv;out vec4 o;void main(){vec3 c=vec3(0.);float W=0.;for(int i=-4;i<=4;i++){float w=pow(at,abs(float(i)));vec2 p=uv+vec2(float(i)*s,0.);if(p.x>0.&&p.x<1.)c+=texture(A,p).rgb*w;W+=w;}c/=W;if(th>0.){float m=max(c.r,max(c.g,c.b));c*=max(0.,m-th)/max(m,1e-4)*9.;}o=vec4(c,1.);}');
const pFin=prog(FS,`uniform sampler2D C,B,K,G,V;uniform vec4 f1,f2,f3,f4,f5,f6;uniform float asp,sd,resp;uniform vec3 stc;in vec2 uv;out vec4 o;
float hs(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
// f1 streak ghosts ghostN spread | f2 bloom halation veil dirt | f3 fringe barrel exposure contrast | f4 temp tint vibrance sat | f5 shadow vignette grain | f6 res
vec3 curve(vec3 x){return (x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);}
void main(){vec2 d=uv-.5;float r2=dot(d*vec2(min(asp,1.6),1.),d*vec2(min(asp,1.6),1.));vec2 u=.5+d*(1.+f3.y*r2*1.1)/(1.+max(f3.y,0.)*.28);
vec2 ca=d*(.2+r2)*f3.x*.075;vec3 c=vec3(texture(C,u+ca).r,texture(C,u).g,texture(C,u-ca).b);vec3 b=texture(B,u).rgb;vec3 wide=texture(V,u).rgb;
c=c*(1.-f2.x*.12)+b*f2.x*.5;c+=vec3(1.,.21,.045)*max(vec3(0.),vec3(dot(b,vec3(.5,.35,.15)))-c*.25)*f2.y*.6;
vec3 st=texture(K,u).rgb;vec3 sc=stc.x<0.?st:stc*dot(st,vec3(.45,.35,.2))*1.5;c+=sc*f1.x*9.;
vec3 gh=vec3(0.);for(int i=0;i<8;i++){float w=clamp(f1.z-float(i),0.,1.);if(w<=0.)break;float k=float(i);float sc2=(mod(k,2.)<.5?-1.:1.)*(1.15+.46*k)/max(f1.w,.2)*.8;vec2 p=.5+(u-.5)*sc2*vec2(.92,1.12);vec2 e=(p-.5)*2.;float m=smoothstep(1.,.35,max(abs(e.x),abs(e.y)));vec3 tn=.55+.45*cos(6.2832*(vec3(0.,.33,.62)+k*.23+.1));vec2 cs=(p-.5)*.02;gh+=vec3(texture(G,p+cs).r,texture(G,p).g,texture(G,p-cs).b)*tn*m*w;}c+=gh*f1.y*.34;
float avg=dot(textureLod(V,vec2(.5),0.).rgb+texture(V,vec2(.25,.6)).rgb+texture(V,vec2(.75,.6)).rgb,vec3(.11));c+=(wide*.8+vec3(avg)*vec3(1.,.85,.75)*.5+.004)*f2.z;
float dr=smoothstep(.52,.9,vn(uv*vec2(asp,1.)*7.+3.))*.6+smoothstep(.7,.95,vn(uv*vec2(asp,1.)*23.))*.8+.25*smoothstep(.55,.8,vn(vec2(uv.x*asp*2.+uv.y*3.,uv.y*31.-uv.x*9.)));c+=(b*.6+wide*1.2)*dr*f2.w*1.6;
c*=exp2(f3.z);c*=vec3(1.+f4.x*.32,1.+f4.x*.02-f4.y*.22,1.-f4.x*.34+f4.y*.06);c=max(c,0.);
c*=1.-f5.y*smoothstep(.08,.62,r2*1.35);
float L=dot(c,vec3(.2126,.7152,.0722));
if(resp<.5)c=min(c*1.5,1.);else if(resp<1.5)c=curve(c*1.35);else if(resp<2.5){c=curve(c*1.5);c=mix(c,c*c*(3.-2.*c),.35);c=c*vec3(.96,.93,.86)+vec3(.022,.018,.026);}else if(resp<3.5){c=curve(c*1.7);float l=dot(c,vec3(.3,.6,.1));vec3 ov=mix(2.*c*l,1.-2.*(1.-c)*(1.-l),step(.4,l));c=mix(c,ov,.6)*1.05;c=mix(vec3(l),c,.55);}else{float l=dot(c,vec3(.42,.43,.15));c=vec3(curve(vec3(l*1.6)));}
c=pow(clamp(c,0.,1.),vec3(1./2.2));vec3 sC=c*c*(3.-2.*c);c=mix(c,sC,f3.w*.95);
float l=dot(c,vec3(.3,.59,.11));float mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));float sa=mx-mn;c=mix(vec3(l),c,max(0.,f4.w+f4.z*(1.-sa)*1.1));
float sh=pow(1.-clamp(l,0.,1.),5.);c+=sh*f5.x*vec3(-.035,.028,.05)*(f5.x>0.?1.:-1.)*(f5.x>0.?1.:0.)+sh*max(-f5.x,0.)*vec3(.065,.022,-.02);
vec2 gp=uv*f6.xy/vec2(1.9,1.2);float gn=(hs(floor(gp)+sd*91.)+hs(floor(gp*.6)+sd*47.+7.)-1.);c+=gn*f5.z*.13*(.35+.65*(1.-abs(2.*l-1.)));
c+=(hs(gl_FragCoord.xy+sd*13.)-.5)/255.;o=vec4(clamp(c,0.,1.),1.);}`);
const quad=g.createBuffer();g.bindBuffer(g.ARRAY_BUFFER,quad);g.bufferData(g.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),g.STATIC_DRAW);
const inst=n=>{const v=g.createVertexArray(),b=g.createBuffer();g.bindVertexArray(v);g.bindBuffer(g.ARRAY_BUFFER,quad);g.enableVertexAttribArray(0);g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);if(n){g.bindBuffer(g.ARRAY_BUFFER,b);g.bufferData(g.ARRAY_BUFFER,n*32,g.DYNAMIC_DRAW);for(const i of[1,2]){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,4,g.FLOAT,false,32,(i-1)*16);g.vertexAttribDivisor(i,1)}}g.bindVertexArray(null);return{v,b,d:new Float32Array(n*8)}};
const vQ=inst(0),vT=inst(NT2*2),vD=inst(900),vV=inst(1);
const tex=(w,h,i,f,t,lin,data)=>{const x=g.createTexture();g.bindTexture(g.TEXTURE_2D,x);g.texImage2D(g.TEXTURE_2D,0,i,w,h,0,f,t,data||null);for(const[k,v]of[[g.TEXTURE_MIN_FILTER,lin?g.LINEAR:g.NEAREST],[g.TEXTURE_MAG_FILTER,lin?g.LINEAR:g.NEAREST],[g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE],[g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE]])g.texParameteri(g.TEXTURE_2D,k,v);return x};
const env=new Float32Array(20*NT2*2*2),envT=new Float32Array(env.length),tE=tex(20,NT2*2,g.RG32F,g.RG,g.FLOAT,false);
const HW=256,his=new Float32Array(HW*2),tH=tex(HW,2,g.R16F,g.RED,g.FLOAT,true);
const rt=(w,h)=>{w=Math.max(1,w|0);h=Math.max(1,h|0);const t=hdr?tex(w,h,g.RGBA16F,g.RGBA,g.HALF_FLOAT,true):tex(w,h,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,true),f=g.createFramebuffer();g.bindFramebuffer(g.FRAMEBUFFER,f);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,t,0);return{t,f,w,h}};
let T=null;const alloc=(w,h)=>{if(T){for(const r of T.all){g.deleteTexture(r.t);g.deleteFramebuffer(r.f)}}T={w,h,A:rt(w,h),R:rt(w/2,h/2),C:rt(w,h),D:[],U:[],K:[]};let a=w,b=h;for(let i=0;i<6;i++){a=Math.max(2,a/2);b=Math.max(2,b/2);T.D.push(rt(a,b));T.U.push(rt(a,b))}T.K=[rt(w/4,h/2),rt(w/4,h/2)];T.all=[T.A,T.R,T.C,...T.D,...T.U,...T.K]};
const to=r=>{g.bindFramebuffer(g.FRAMEBUFFER,r?r.f:null);g.viewport(0,0,r?r.w:cv.width,r?r.h:cv.height)};
const use=(P,o)=>{g.useProgram(P.p);let n=0;for(const k in o){const v=o[k],u=P.u[k];if(u==null)continue;if(v instanceof WebGLTexture){g.activeTexture(g.TEXTURE0+n);g.bindTexture(g.TEXTURE_2D,v);g.uniform1i(u,n++)}else if(typeof v==='number')g.uniform1f(u,v);else g['uniform'+v.length+'f'](u,...v)}};
const full=()=>{g.bindVertexArray(vQ.v);g.drawArrays(g.TRIANGLE_STRIP,0,4)};
// where each note's tube hangs: two irrational strides, so no row, no mirror
const fr=x=>x-Math.floor(x),spots=[];for(let i=0;i<NT2;i++){const z=3.4+10.5*Math.pow(fr(i*.7548776662+.17),1.15);spots.push({x:fr(i*.6180339887+.31)*2-1,z,y:.16+fr(i*.5698402910)*1.5,s:fr(i*.4142135)})}
const len=spots.map(()=>[0,0]),order=[...Array(NT2).keys()].sort((a,b)=>spots[b].z-spots[a].z);
let time=0,seed=0;
function sceneTo(r,flip,L,k,yh,camx,st,asp,px){const A=.028/L.Lap*13*(L.Lfl/28),U={cam:[camx,yh,k,1.5],lens:[A,L.Lfc],flip,asp,px,haze:L.Lhz,tail:st.tail,D:tE};
 to(r);g.disable(g.BLEND);use(pBg,U);full();g.enable(g.BLEND);g.blendFunc(g.ONE,g.ONE_MINUS_SRC_ALPHA);
 if(st.nB){use(pDust,U);g.bindVertexArray(vD.v);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,st.nB)}
 use(pVoid,U);g.bindVertexArray(vV.v);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,1);
 if(st.nF){use(pDust,U);g.bindVertexArray(vD.v);g.bindBuffer(g.ARRAY_BUFFER,vD.b);for(const i of[1,2])g.vertexAttribPointer(i,4,g.FLOAT,false,32,(i-1)*16+st.nB*32);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,st.nF);for(const i of[1,2])g.vertexAttribPointer(i,4,g.FLOAT,false,32,(i-1)*16)}
 use(pTube,U);g.bindVertexArray(vT.v);g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,st.nT);g.disable(g.BLEND)}
// st: {rows: Map note->{e:Float32Array 80}, lens of tubes, dust, tail, wave}
function render(st,L,W,H,dt,still){if(g.isContextLost())return;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}if(!T||T.w!==W||T.h!==H)alloc(W,H);
 if(!still){time+=dt;seed=(seed+.137)%1;const kf=1-Math.exp(-dt/.05),kd=1-Math.exp(-dt/.16);for(let i=0;i<env.length;i++)env[i]+=(envT[i]-env[i])*(envT[i]>env[i]?kf:kd);
  for(let c=0;c<2;c++){const o=c*HW;his.copyWithin(o+1,o,o+HW-1);his[o]=his[o+1]*.35+st.wave[c]*.65}}
 g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,tE);g.texSubImage2D(g.TEXTURE_2D,0,0,0,20,NT2*2,g.RG,g.FLOAT,env);g.bindTexture(g.TEXTURE_2D,tH);g.texSubImage2D(g.TEXTURE_2D,0,0,0,HW,2,g.RED,g.FLOAT,his);
 const zm=W<H?.8:W/H>2?1.45:1.15,k0=L.Lfl/14*zm;let n=0;for(const i of order)for(let q=1;q>=0;q--){const l=st.len(i+N0,q);if(!l){len[i][q]=0;continue}const s=spots[i],b=n*8;len[i][q]+=((l)-len[i][q])*(len[i][q]?Math.min(1,dt*9):1);vT.d.set([s.x*s.z*Math.min(3,W/H)/k0*.93+q*(.1+st.rad*3),s.y+q*.12,s.z+q*.05,len[i][q],Math.max(.009,st.rad*2.1)*(q?.8:1),i*2+q,0,s.s],b);n++}st.nT=n;g.bindBuffer(g.ARRAY_BUFFER,vT.b);g.bufferSubData(g.ARRAY_BUFFER,0,vT.d,0,n*8);
 g.bindBuffer(g.ARRAY_BUFFER,vD.b);if(st.nB+st.nF)g.bufferSubData(g.ARRAY_BUFFER,0,st.dust,0,(st.nB+st.nF)*8);g.bindBuffer(g.ARRAY_BUFFER,vV.b);g.bufferSubData(g.ARRAY_BUFFER,0,new Float32Array([VOIDP[0],VOIDP[1],VOIDP[2],5.196*.8*VS,0,0,0,0]));
 const asp=W/H,k=L.Lfl/14*zm,yh=asp<1?-.3:-.34,camx=.35*Math.sin(time*.043)+.2*Math.sin(time*.027+1),px=2/H;
 sceneTo(T.A,1,L,k,yh,camx,st,asp,px);sceneTo(T.R,-1,L,k,yh,camx,st,asp,px*2);
 to(T.C);use(pWat,{cam:[camx,yh,k,1.5],asp,haze:L.Lhz,A:T.A.t,R:T.R.t,H:tH,vd:VOIDP,w0:st.w[0],w1:st.w[1],w2:st.w[2],t:time,rip:L.Lrf*2.2,fog:L.Lfg});full();
 let s=T.C;T.D.forEach((d,i)=>{to(d);use(pDown,{A:s.t,s:[1/s.w,1/s.h],th:i?0:.22});full();s=d});
 s=T.D[5];for(let i=4;i>=0;i--){to(T.U[i]);use(pUp,{A:s.t,B:T.D[i].t,s:[1/s.w,1/s.h],m:.8});full();s=T.U[i]}
 const q=Math.round(L.Lsw*3.4);s=T.D[Math.min(3,q)];const at=.55+.4*L.Lsl;for(let i=0;i<4;i++){const d=T.K[i&1];to(d);use(pStr,{A:s.t,s:Math.pow(5,i)*(.25+L.Lsl)*1.1/(T.w/4)*Math.min(1.5,T.w/700),th:i?0:.16,at:i===3?at:Math.min(.97,at+.1)});full();s=d}
 to(null);use(pFin,{C:T.C.t,B:T.U[0].t,K:T.K[1].t,G:T.U[2].t,V:T.U[4].t,f1:[L.Lsk,L.Lgh,L.Lgn,L.Lgs],f2:[L.Lbl,L.Lhl,L.Lvl,L.Ldt],f3:[L.Lca,L.Ldi,L.Lex,L.Lct],f4:[L.Ltm,L.Lti,L.Lvb,L.Lst],f5:[L.Lsh,L.Lvg,L.Lgr,0],f6:[W,H,0,0],asp,sd:seed,resp:L.Lrs,stc:[[1,.4,.1],[.35,.8,1],[.62,.45,1],[-1,0,0]][L.Lsc]});full()}
return{render,env,envT,g,free(){T&&alloc(4,4)}}}
