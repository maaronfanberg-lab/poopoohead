// Just enough of the C++ library for the two unchanged research sources, for clang --target=wasm32 without a libc.
#pragma once
typedef __SIZE_TYPE__ size_t; typedef unsigned long long uint64_t; typedef unsigned int uint32_t; typedef int int32_t; typedef long long int64_t;
#define M_PI 3.14159265358979323846
#define M_SQRT1_2 0.70710678118654752440
#define IMP(n) __attribute__((import_module("m"),import_name(#n)))
extern "C"{ double sin(double); double cos(double); double exp(double); double log(double); double tanh(double); double asin(double); double log10(double); double asinh(double); double log1p(double); double pow(double,double);
void*memset(void*,int,size_t); void*memcpy(void*,const void*,size_t); void*memmove(void*,const void*,size_t); void*malloc(size_t); void free(void*); double j1(double); }
inline void*operator new(size_t,void*p)noexcept{return p;} void*operator new(size_t); void*operator new[](size_t); void operator delete(void*)noexcept; void operator delete(void*,size_t)noexcept; void operator delete[](void*)noexcept; void operator delete[](void*,size_t)noexcept;
namespace std{
using ::sin;using ::cos;using ::exp;using ::log;using ::pow;using ::tanh;using ::asin;using ::log10;using ::asinh;using ::log1p; using ::size_t; using ::uint64_t; using ::uint32_t;
inline double sqrt(double x){return __builtin_sqrt(x);} inline float sqrt(float x){return __builtin_sqrtf(x);} inline double sqrt(int x){return __builtin_sqrt((double)x);}
inline double fabs(double x){return __builtin_fabs(x);} inline float fabs(float x){return __builtin_fabsf(x);} inline double ceil(double x){return __builtin_ceil(x);} inline double floor(double x){return __builtin_floor(x);} inline int abs(int x){return x<0?-x:x;}
inline long lround(double x){return (long)(x<0?-__builtin_floor(-x+.5):__builtin_floor(x+.5));}
inline double ldexp(double x,int n){while(n-->0)x*=2;return x;}
inline bool isfinite(double x){return __builtin_fabs(x)<=1.7976931348623157e308;}
template<class T>struct remove_reference{typedef T type;};template<class T>struct remove_reference<T&>{typedef T type;};template<class T>struct remove_reference<T&&>{typedef T type;};
template<class T>struct remove_cv{typedef T type;};template<class T>struct remove_cv<const T>{typedef T type;};
template<class T>using decay_t=typename remove_cv<typename remove_reference<T>::type>::type;
template<class T>constexpr typename remove_reference<T>::type&&move(T&&t)noexcept{return static_cast<typename remove_reference<T>::type&&>(t);}
template<class T>constexpr const T&min(const T&a,const T&b){return b<a?b:a;} template<class T>constexpr const T&max(const T&a,const T&b){return a<b?b:a;}
template<class T>void swap(T&a,T&b){T t=move(a);a=move(b);b=move(t);}
template<class T>class vector{T*p=0;size_t n=0,c=0;void grow(size_t m){if(m<=c)return;size_t k=c*2>m?c*2:m;T*q=(T*)malloc(k*sizeof(T));for(size_t i=0;i<n;i++){new(q+i)T(move(p[i]));p[i].~T();}free(p);p=q;c=k;}
 public: typedef T value_type; vector(){} explicit vector(size_t m){resize(m);} vector(size_t m,const T&v){assign_(m,v);}
  vector(T*a,T*b){for(;a!=b;++a)push_back(*a);} vector(const vector&o){grow(o.n);for(size_t i=0;i<o.n;i++)new(p+i)T(o.p[i]);n=o.n;} vector(vector&&o)noexcept{p=o.p;n=o.n;c=o.c;o.p=0;o.n=o.c=0;}
  ~vector(){clear();free(p);} vector&operator=(const vector&o){if(this!=&o){clear();grow(o.n);for(size_t i=0;i<o.n;i++)new(p+i)T(o.p[i]);n=o.n;}return*this;} vector&operator=(vector&&o)noexcept{if(this!=&o){clear();free(p);p=o.p;n=o.n;c=o.c;o.p=0;o.n=o.c=0;}return*this;}
  void clear(){for(size_t i=0;i<n;i++)p[i].~T();n=0;} void reserve(size_t m){grow(m);} void resize(size_t m){grow(m);while(n<m)new(p+n++)T();while(n>m)p[--n].~T();}
  void assign_(size_t m,const T&v){T w(v);clear();grow(m);while(n<m)new(p+n++)T(w);} void assign(size_t m,const T&v){assign_(m,v);} void assign(const T*a,const T*b){clear();for(;a!=b;++a)push_back(*a);}
  void push_back(const T&v){T w(v);grow(n+1);new(p+n++)T(move(w));} void push_back(T&&v){T w(move(v));grow(n+1);new(p+n++)T(move(w));} void pop_back(){p[--n].~T();} T&back(){return p[n-1];}
  size_t size()const{return n;} bool empty()const{return!n;} T*data(){return p;} const T*data()const{return p;} T*begin(){return p;} T*end(){return p+n;} const T*begin()const{return p;} const T*end()const{return p+n;} T&operator[](size_t i){return p[i];} const T&operator[](size_t i)const{return p[i];}};
// heap sort: every comparison used by the sources is a total order, so any correct sort gives the same result
template<class I,class F>void sort(I a,I b,F f){long n=b-a;auto sift=[&](long i,long m){for(;;){long k=2*i+1;if(k>=m)return;if(k+1<m&&f(a[k],a[k+1]))k++;if(!f(a[i],a[k]))return;swap(a[i],a[k]);i=k;}};for(long i=n/2-1;i>=0;i--)sift(i,n);for(long m=n-1;m>0;m--){swap(a[0],a[m]);sift(0,m);}}
template<class I>void nth_element(I a,I k,I b){long l=0,r=b-a-1,q=k-a;while(l<r){auto x=a[(l+r)/2];long i=l,j=r;while(i<=j){while(a[i]<x)i++;while(x<a[j])j--;if(i<=j){swap(a[i],a[j]);i++;j--;}}if(q<=j)r=j;else if(q>=i)l=i;else return;}}
template<class I,class T>void iota(I a,I b,T v){for(;a!=b;++a)*a=v++;}
// same algorithms as libstdc++, so the same seed gives the same start on the phone and in the paper
struct mt19937_64{uint64_t s[312];int i;explicit mt19937_64(uint64_t x=5489){s[0]=x;for(int k=1;k<312;k++)s[k]=6364136223846793005ULL*(s[k-1]^(s[k-1]>>62))+k;i=312;}
  uint64_t operator()(){if(i>=312){for(int k=0;k<312;k++){uint64_t y=(s[k]&0xFFFFFFFF80000000ULL)|(s[(k+1)%312]&0x7FFFFFFFULL);s[k]=s[(k+156)%312]^(y>>1)^((y&1)?0xB5026F5AA96619E9ULL:0);}i=0;}uint64_t z=s[i++];z^=(z>>29)&0x5555555555555555ULL;z^=(z<<17)&0x71D67FFFEDA60000ULL;z^=(z<<37)&0xFFF7EEE000000000ULL;z^=z>>43;return z;}};
inline double canon(mt19937_64&g){double r=(double)g()/18446744073709551616.0;return r>=1?0.99999999999999988898:r;}
template<class T>struct uniform_real_distribution{double a,b;uniform_real_distribution(double x,double y):a(x),b(y){}double operator()(mt19937_64&g){return canon(g)*(b-a)+a;}};
template<class T>struct normal_distribution{double sv=0;bool has=false;double operator()(mt19937_64&g){if(has){has=false;return sv;}double x,y,r;do{x=2.0*canon(g)-1.0;y=2.0*canon(g)-1.0;r=x*x+y*y;}while(r>1.0||r==0.0);double m=sqrt(-2*::log(r)/r);sv=x*m;has=true;return y*m;}};
}
using std::isfinite;
