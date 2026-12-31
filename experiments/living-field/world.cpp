#include <vector>
#include <cmath>
#include <cstdio>
#include <cstdint>
#include <algorithm>
#include <random>
#include <cstdlib>
using namespace std;
// Compact scalar pressure FDTD for an imaginary 2D space. Neumann reflection.
// All four source impulse responses are rendered individually.
int main(int argc,char**argv){
 if(argc!=10)return 1;
 const int W=56,H=44,K=W*H,SR=24000,N=10800,S=4;
 int seed=atoi(argv[1]),walls=atoi(argv[2]),gap=atoi(argv[3]),obst=atoi(argv[4]);float absorption=atof(argv[5]),loss=atof(argv[6]),speed=atof(argv[7]);int layout=atoi(argv[8]);
 float mu=pow(speed/(SR*.030f),2.f);if(!(mu>0&&mu<.5f))return 2;
 mt19937 rng(seed); auto ri=[&](int lo,int hi){return lo+int(rng()%uint32_t(hi-lo+1));};
 vector<unsigned char> mask(K,0);vector<float>damping(K,0),result(S*N*2);
 int sx[S]={8,16,39,47},sy[S]={11,33,10,34};int mx[2]={25,31},my[2]={22,22};
 for(int y=0;y<H;y++)for(int x=0;x<W;x++){int k=y*W+x;mask[k]=(x==0||y==0||x==W-1||y==H-1);int e=min({x,y,W-1-x,H-1-y});damping[k]=loss+(e<7?absorption*pow((7-e)/7.f,2.f):0);}
 for(int i=0;i<walls;i++){
   bool vertical=(layout==0?true:layout==1?false:((i+seed)%2==0));
   int pos=vertical?int((i+1)*W/(walls+1)):int((i+1)*H/(walls+1));
   if(vertical){
     int center=ri(10,H-11);for(int y=2;y<H-2;y++)if(abs(y-center)>gap/2)for(int x=max(2,pos-1);x<=min(W-3,pos);x++)mask[y*W+x]=1;
   }else{int center=ri(12,W-13);for(int x=2;x<W-2;x++)if(abs(x-center)>gap/2)for(int y=max(2,pos-1);y<=min(H-3,pos);y++)mask[y*W+x]=1;}
 }
 for(int i=0;i<obst;i++){
   int x0=ri(7,W-8),y0=ri(7,H-8),rx=ri(2,7),ry=ri(2,6);
   for(int y=max(1,y0-ry);y<=min(H-2,y0+ry);y++)for(int x=max(1,x0-rx);x<=min(W-2,x0+rx);x++)if(pow((x-x0)/float(rx),2)+pow((y-y0)/float(ry),2)<1)mask[y*W+x]=1;
 }
 auto carve=[&](int x0,int y0){for(int dy=-2;dy<=2;dy++)for(int dx=-2;dx<=2;dx++)if((dx*dx+dy*dy)<=6)mask[(y0+dy)*W+x0+dx]=0;};
 for(int i=0;i<S;i++)carve(sx[i],sy[i]);for(int i=0;i<2;i++)carve(mx[i],my[i]);
 // Add absorption near internal material surfaces according to loss.
 for(int y=1;y<H-1;y++)for(int x=1;x<W-1;x++){int k=y*W+x;if(!mask[k]&&(mask[k-1]||mask[k+1]||mask[k-W]||mask[k+W]))damping[k]+=loss*3;}
 // Precompute no-flux neighbors for branch-free inner update.
 vector<int> left(K),right(K),top(K),bottom(K);vector<float>a(K),b(K),c(K);
 for(int y=1;y<H-1;y++)for(int x=1;x<W-1;x++){int k=y*W+x;left[k]=mask[k-1]?k:k-1;right[k]=mask[k+1]?k:k+1;top[k]=mask[k-W]?k:k-W;bottom[k]=mask[k+W]?k:k+W;float d=damping[k];a[k]=mask[k]?0:2-d-4*mu;b[k]=mask[k]?0:1-d;c[k]=mask[k]?0:mu;}
 for(int s=0;s<S;s++){
   vector<float>prev(K,0),p(K,0),next(K,0);p[sy[s]*W+sx[s]]=1.f;
   for(int n=0;n<N;n++){
      for(int y=1;y<H-1;y++)for(int x=1;x<W-1;x++){int k=y*W+x;
        next[k]=a[k]*p[k]-b[k]*prev[k]+c[k]*(p[left[k]]+p[right[k]]+p[top[k]]+p[bottom[k]]);}
      prev.swap(p);p.swap(next);
      for(int ch=0;ch<2;ch++){float val=p[my[ch]*W+mx[ch]];if(!isfinite(val))return 3;result[(s*N+n)*2+ch]=val;}
   }
 }
 FILE*f=fopen(argv[9],"wb");if(!f)return 4;fwrite(result.data(),sizeof(float),result.size(),f);fclose(f);
 return 0;
}
