#include "shim.h"
extern "C"{
IMP(sin) double m_sin(double); double sin(double x){return m_sin(x);}
IMP(cos) double m_cos(double); double cos(double x){return m_cos(x);}
IMP(exp) double m_exp(double); double exp(double x){return m_exp(x);}
IMP(log) double m_log(double); double log(double x){return m_log(x);}
IMP(tanh) double m_tanh(double); double tanh(double x){return m_tanh(x);}
IMP(asin) double m_asin(double); double asin(double x){return m_asin(x);}
IMP(log10) double m_log10(double); double log10(double x){return m_log10(x);}
IMP(asinh) double m_asinh(double); double asinh(double x){return m_asinh(x);}
IMP(log1p) double m_log1p(double); double log1p(double x){return m_log1p(x);}
IMP(pow) double m_pow(double,double); double pow(double x,double y){return m_pow(x,y);} double exp2(double x){return m_pow(2.0,x);}
extern unsigned char __heap_base;
// size-class free lists over a growing heap
static size_t top=0;static void*fl[33];
void*malloc(size_t n){int k=4;while(((size_t)1<<k)<n+16)k++;if(fl[k]){void*p=fl[k];fl[k]=*(void**)p;return p;}if(!top)top=((size_t)&__heap_base+15)&~(size_t)15;size_t b=(size_t)1<<k,e=top+b;while(e>__builtin_wasm_memory_size(0)*65536u)if(__builtin_wasm_memory_grow(0,(b>>16)+16)==(size_t)-1)__builtin_trap();unsigned char*q=(unsigned char*)top;top=e;*(int*)q=k;return q+16;}
void free(void*p){if(!p)return;int k=*(int*)((unsigned char*)p-16);*(void**)p=fl[k];fl[k]=p;}
void*memset(void*d,int c,size_t n){__builtin_memset(d,c,n);return d;}
void*memcpy(void*d,const void*s,size_t n){__builtin_memcpy(d,s,n);return d;}
void*memmove(void*d,const void*s,size_t n){__builtin_memmove(d,s,n);return d;}
// Bessel J1: power series for small arguments, trapezoid rule on (1/pi) int cos(t-x sin t) dt otherwise (converges exponentially)
double j1(double x){double a=__builtin_fabs(x);if(a<5){double q=-.25*x*x,t=.5*x,s=t;for(int k=1;k<40;k++){t*=q/(k*(k+1.));s+=t;if(__builtin_fabs(t)<1e-18*__builtin_fabs(s))break;}return s;}int n=28+(int)(1.15*a);double s=0;for(int i=0;i<n;i++){double t=M_PI*(i+.5)/n;s+=cos(t-x*sin(t));}return s/n;}
}
void*operator new(size_t n){return malloc(n);}void*operator new[](size_t n){return malloc(n);}void operator delete(void*p)noexcept{free(p);}void operator delete(void*p,size_t)noexcept{free(p);}void operator delete[](void*p)noexcept{free(p);}void operator delete[](void*p,size_t)noexcept{free(p);}
