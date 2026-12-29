/* Apsis • analytical coverage for subpixel filaments and silver haloes. */
(function(root) {
'use strict';
const linesV=`#version 300 es
precision highp float;
layout(location=0) in vec4 p;
layout(location=1) in vec4 q;
uniform vec2 size;
uniform vec2 center;
uniform float exposure;
out vec2 uv;
flat out vec2 info;
void main(){
  vec2 d=q.xy-p.xy;
  float len=max(length(d),.0001);
  vec2 dir=d/len;
  float x=(gl_VertexID<2?-.5:len+.5);
  float y=(gl_VertexID%2==0?-1.22:1.22);
  vec2 ab=p.xy+dir*x+vec2(-dir.y,dir.x)*y;
  uv=vec2(x,y);
  info=vec2(len,exposure*(p.w+abs(q.w))*.5);
  gl_Position=(p.w<0.||len<.001)?vec4(-2.,-2.,0.,1.):vec4((ab+center)/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;
const linesF=`#version 300 es
precision highp float;
in vec2 uv;
flat in vec2 info;
out vec4 color;
void main(){
  float tip=clamp(min(uv.x,info.x-uv.x)+.5,0.,min(1.,info.x));
  float energy=info.y*tip*max(0.,1.-abs(uv.y)*.91)*.91;
  color=vec4(vec3(1.-exp(-energy)),1.);
}`;
const dotsV=`#version 300 es
precision highp float;
layout(location=0) in vec4 p;
uniform vec2 size;
uniform vec2 center;
uniform vec2 scale;
uniform int kind;
out vec2 ion;
void main(){
  gl_Position=vec4((p.xy+center)/size*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
  float radius=kind==0?p.z:(kind==1?p.z*scale.x+.21:p.z*scale.x*.75+.28);
  gl_PointSize=max(2.,ceil(radius*(kind==2?25.:4.)));
  ion=vec2(gl_PointSize/radius,p.w*scale.y);
}`;
const dotsF=`#version 300 es
precision highp float;
in vec2 ion;
uniform int kind;
out vec4 color;
void main(){
  vec2 d=(gl_PointCoord-.5)*ion.x;
  float r2=dot(d,d),e=exp(-r2);
  if(kind==2) e=4.4*e+.36*exp(-r2*.137)+.073*exp(-r2*.0204);
  color=vec4(vec3(1.-exp(-e*ion.y)),1.);
}`;
const quadV=`#version 300 es
out vec2 uv;
void main(){
  uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
  gl_Position=vec4(uv*2.-1.,0.,1.);
}`;
const quadF=`#version 300 es
precision highp float;
uniform sampler2D buf;
uniform float radius;
uniform float bloom;
in vec2 uv;
out vec4 color;
void main(){
  float g=textureLod(buf,uv,0.).r;
  float halo=textureLod(buf,uv,radius).r*.16+textureLod(buf,uv,radius+1.8).r*.075;
  color=vec4(vec3(.007+.993*(g+bloom*halo*(1.-g))),1.);
}`;
function makeProgram(gl,v,f,names) {
  const pr=gl.createProgram();
  for(let [source,type] of [[v,gl.VERTEX_SHADER],[f,gl.FRAGMENT_SHADER]]){
    const sh=gl.createShader(type);
    gl.shaderSource(sh,source);gl.compileShader(sh);
    if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(pr,sh);gl.deleteShader(sh);
  }
  gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
  const prop={pr};
  for(let n of names.split(" "))prop[n]=gl.getUniformLocation(pr,n);
  return prop;
}
class Light {
  constructor(gl){
    this.gl=gl;
    this.line=makeProgram(gl,linesV,linesF,'size center exposure');
    this.dot=makeProgram(gl,dotsV,dotsF,'size center scale kind');
    this.pass=makeProgram(gl,quadV,quadF,'radius buf bloom');
    this.traces=gl.createBuffer();this.dots=gl.createBuffer();this.sky=gl.createBuffer();
    this.fbo=gl.createFramebuffer();this.tex=gl.createTexture();
    this.vao=gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.traces);
    for(let a=0;a<=1;a++){
      gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a,4,gl.FLOAT,false,16,a*16);
      gl.vertexAttribDivisor(a,1);
    }
    gl.bindVertexArray(null);
    gl.disable(gl.DEPTH_TEST);gl.disable(gl.DITHER);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_COLOR);
  }
  resize(w,h){
    const gl=this.gl;
    this.w=w;this.h=h;
    gl.viewport(0,0,w,h);
    gl.bindTexture(gl.TEXTURE_2D,this.tex);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,this.tex,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer unavailable');
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    const rand=Apsis.rng(83),sky=[];
    const factor=Math.max(.55,Math.min(w,h)/870);
    for(let k=0;k<w*h/(490*factor*factor);k++){
      let u=rand()*w+.5,v=rand()*h+.5,s=rand();
      sky.push(u,v,(.36+s*.43)*factor+.23,Math.pow(s,5)*.42+.042);
      if(s>.99)sky.push(u,v,3.4*factor,.026);
    }
    this.count=sky.length/4;
    gl.bindBuffer(gl.ARRAY_BUFFER,this.sky);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(sky),gl.STATIC_DRAW);
  }
  draw(G,cx,cy,L,exposure) {
    const {gl,w,h,line,dot,pass}=this;
    const ss=Math.max(.55,L/435);
    gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);
    gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);gl.enable(gl.BLEND);
    gl.useProgram(line.pr);gl.uniform2f(line.size,w,h);
    gl.uniform2f(line.center,cx,cy);
    gl.uniform1f(line.exposure,.85*exposure*(ss*.83+.17));
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,this.traces);
    for(let k=0;k<G.p;k++)G.points[G.paths[k]*4-1]=-Math.abs(G.points[G.paths[k]*4-1])-.000001;
    gl.bufferData(gl.ARRAY_BUFFER,G.points.subarray(0,G.n*4),gl.STREAM_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,G.n-1);
    gl.bindVertexArray(null);
    gl.useProgram(dot.pr);
    gl.uniform2f(dot.size,w,h);gl.enableVertexAttribArray(0);
    for(let kind=0;kind<3;kind++){
      const length=[this.count,G.s,G.l][kind];
      if(!length)continue;
      gl.bindBuffer(gl.ARRAY_BUFFER,kind===0?this.sky:this.dots);
      if(kind)gl.bufferData(gl.ARRAY_BUFFER,(kind===1?G.stars:G.lights).subarray(0,length*4),gl.STREAM_DRAW);
      gl.vertexAttribPointer(0,4,gl.FLOAT,false,16,0);
      gl.uniform1i(dot.kind,kind);
      gl.uniform2f(dot.center,kind?cx:0,kind?cy:0);
      gl.uniform2f(dot.scale,ss,kind===1?.80*exposure:(kind===0?.8*G.sky:.8));
      gl.drawArrays(gl.POINTS,0,length);
    }
    gl.disableVertexAttribArray(0);
    gl.disable(gl.BLEND);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
    gl.bindTexture(gl.TEXTURE_2D,this.tex);gl.generateMipmap(gl.TEXTURE_2D);
    gl.useProgram(pass.pr);
    gl.uniform1i(pass.buf,0);gl.uniform1f(pass.bloom,G.halo);
    gl.uniform1f(pass.radius,Math.max(2.1,3.85+Math.log2(ss)));
    gl.drawArrays(gl.TRIANGLES,0,3);
  }
}
root.Apsis.Light=Light;
})(globalThis);
