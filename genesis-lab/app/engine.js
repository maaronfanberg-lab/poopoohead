// Thin wrapper around the compiled engine. Runs in a worker, in the page and in the tests.
const M_ENV={m:{sin:Math.sin,cos:Math.cos,exp:Math.exp,log:Math.log,pow:Math.pow,tanh:Math.tanh,asin:Math.asin,log10:Math.log10,asinh:Math.asinh,log1p:Math.log1p}};
class Engine{
  constructor(inst){this.x=inst.exports;this.tmp=[];}
  static async load(bytes){return new Engine((await WebAssembly.instantiate(bytes,M_ENV)).instance);}
  f64(p,n){return new Float64Array(this.x.memory.buffer,p,n);} f32(p,n){return new Float32Array(this.x.memory.buffer,p,n);} i32(p,n){return new Int32Array(this.x.memory.buffer,p,n);}
  put(T,a){const p=this.x.g_malloc(a.length*T.BYTES_PER_ELEMENT+16);new T(this.x.memory.buffer,p,a.length).set(a);this.tmp.push(p);return p;}
  room(bytes){const p=this.x.g_malloc(bytes+16);this.tmp.push(p);return p;}
  done(){for(const p of this.tmp)this.x.g_free(p);this.tmp.length=0;}
  static split(seed){const b=BigInt(seed);return[Number(b&0xffffffffn)|0,Number((b>>32n)&0xffffffffn)|0];}
  start(c,seed,sig){const[l,h]=Engine.split(seed),d=c.K*2*c.N*c.N*5+c.nE+c.K,y=this.room(d*8);const n=this.x.g_start(this.put(Int32Array,c.G),this.put(Float64Array,c.D),l,h,sig?this.put(Int32Array,sig):0,y);const o=this.f64(y,n).slice();this.done();return o;}
  live(c,seed,y0){const[l,h]=Engine.split(seed);const p=this.x.lv_new(this.put(Int32Array,c.G),this.put(Float64Array,c.D),l,h,y0?this.put(Float64Array,y0):0);this.done();return new Live(this,p,c);}
  features(X,n,K){const f=this.room(368),g=this.room(3200),k=this.room(8);const e=this.x.descr(this.put(Float32Array,X),n,K,f,g,k);const o=this.f64(f,46).slice();this.done();return e?null:o;}
  det(N,X,R,pts){const n=pts.length/3,o=this.room(n*8);this.x.g_det(N,this.put(Float64Array,X),R,n,this.put(Float64Array,pts),o);const v=this.f64(o,n).slice();this.done();return v;}
}
class Live{
  constructor(E,p,c){this.E=E;this.p=p;this.c=c;this.cap=4096;this.buf=E.x.g_malloc(this.cap*c.K*12+16);this.bad=false;}
  free(){this.E.x.lv_del(this.p);this.E.x.g_free(this.buf);this.p=0;}
  set(mask,ms){this.E.x.lv_set(this.p,mask,this.E.put(Float64Array,ms));this.E.done();}
  load(c,carry){if(c.K!==this.c.K){this.E.x.g_free(this.buf);this.buf=this.E.x.g_malloc(this.cap*c.K*12+16);}this.E.x.lv_load(this.p,this.E.put(Int32Array,c.G),this.E.put(Float64Array,c.D),carry);this.E.done();this.c=c;this.bad=false;}
  blend(c,units){const ok=this.E.x.lv_blend(this.p,this.E.put(Int32Array,c.G),this.E.put(Float64Array,c.D),units);this.E.done();if(ok)this.c=c;return!!ok;}
  get theta(){return this.E.x.lv_theta(this.p);}
  run(n,ev){const r=this.E.x.lv_run(this.p,n,ev,this.buf);if(r<0){this.bad=true;return new Float32Array(0);}return this.E.f32(this.buf,r*this.c.K*3).slice();}
  get time(){return this.E.x.lv_time(this.p)*.025;}
  state(){const d=this.E.room(8);const q=this.E.x.lv_state(this.p,d);const n=this.E.i32(d,1)[0];const o=this.E.f64(q,n).slice();this.E.done();return o;}
  diag(){const{K,N,nE}=this.c,n=2*K*N+2*K+nE,o=this.E.room(n*8);this.E.x.lv_diag(this.p,o);const v=this.E.f64(o,n).slice();this.E.done();let k=0;const take=m=>v.slice(k,k+=m);return{eig:take(K*N),band:take(K*N),n2:take(K),s:take(K),kap:take(nE)};}
  terms(T){const n=T.length/3,o=this.E.room(n*8),c=this.E.room(64);this.E.x.lv_terms(this.p,this.E.put(Int32Array,T),n,o,c);const r={t:this.E.f64(o,n).slice(),chk:this.E.f64(c,this.c.K).slice()};this.E.done();return r;}
  lyap(n,restart){return this.E.x.lv_lyap(this.p,n,restart?1:0);}
}
if(typeof module!=='undefined')module.exports={Engine,Live};
