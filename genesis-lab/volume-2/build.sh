#!/bin/bash
# strict IEEE arithmetic: no reassociation, no contraction -> results do not depend on compiler version or CPU
set -e
F="-O3 -march=x86-64-v3 -mtune=generic -fno-math-errno -ffp-contract=off -std=c++17 -shared -fPIC"
g++ $F -o engine.so engine.cpp; g++ $F -o geomlib.so descr.cpp
sed -E 's/\bdouble\b/float/g; s/1e-24\*tot\+1e-300/1e-11f*tot+1e-30f/; s/b<1e-300/b<1e-30f/; s/A\[p\]\[q\]\)<1e-300/A[p][q])<1e-20f/; s/::j1\(/(float)::j1(/; s/K\*8\b/K*8/' engine.cpp | sed -E 's/dim\*8/dim*4/g; s/11\*8/11*4/g; s/>1e-14/>1e-7f/; s/>1e-300/>1e-30f/' > engine32.cpp
sed -i 's|^using std::vector;|using std::vector; namespace std{inline float max(float a,double b){return a>b?a:(float)b;}inline float max(double a,float b){return a>b?(float)a:b;}inline float min(float a,double b){return a<b?a:(float)b;}inline float min(double a,float b){return a<b?(float)a:b;}}|' engine32.cpp
g++ $F -Wno-narrowing -o engine32.so engine32.cpp
