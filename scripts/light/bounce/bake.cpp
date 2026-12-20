// Reproducible diffuse probe bake, metres, +Y up. No network, imported assets or libraries.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <vector>
using namespace std;
constexpr int NX=20,NY=12,NZ=64,N=NX*NY*NZ, MAX_BOUNCES=3;
constexpr float PI=3.14159265359f;
struct V {
  float x=0,y=0,z=0;
  float operator[](int a)const {return a==0?x:a==1?y:z;}
  V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
  V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
  V operator*(V b)const{return {x*b.x,y*b.y,z*b.z};}
  V operator*(float b)const{return {x*b,y*b,z*b};}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
V unit(V v){return v*(1.f/sqrtf(dot(v,v)));}
V minimum(V a,V b){return {min(a.x,b.x),min(a.y,b.y),min(a.z,b.z)};}
V maximum(V a,V b){return {max(a.x,b.x),max(a.y,b.y),max(a.z,b.z)};}
V axis(int i,float s){return i==0?V{s,0,0}:i==1?V{0,s,0}:V{0,0,s};}
struct Box {V lo,hi;};
struct Shape { Box box; V reflectance; float radius; bool floor; };
vector<Shape> objects;
void block(V center,V size,V color,float radius=0,bool floor=false){
  objects.push_back({{center-size*.5f,center+size*.5f},color,radius,floor});
}
const V sunDir=unit({-1,.75f,-.6f}), sunRGB={6.f,4.522f,2.773f};
const V stone={.59f,.503f,.397f}, floorRed={.3270f,.1302f,.0734f},
  wood={.15f,.067f,.034f},brass={.254f,.124f,.044f},lapis={.031f,.067f,.092f};
constexpr float xRing=-.5495318f,zRing=-19.15f,yRing=5.27f;
void create(){
  block({0,-.075f,-12},{11,.15f,32},floorRed,0,true);
  block({0,8.57f,(zRing+5.4f)*.5f},{11,.38f,2.6f-zRing},stone);
  block({0,8.57f,(-29.4f+zRing)*.5f},{11,.38f,26.6f+zRing},stone);
  block({-3.725f,8.57f,zRing},{3.55f,.38f,2.8f},stone);
  block({2.925f,8.57f,zRing},{5.15f,.38f,2.8f},stone);
  for (int i=0;i<7;i++){
    float z=-2.6f-i*4;
    for(float x:{-4.42f,3.65f}){
      if(x>0 && i!=6)continue;
      block({x,.105f,z},{1.17f,.21f,1.17f},stone);
      block({x,.315f,z},{1.14f,.21f,1.14f},stone,.57f);
      block({x,3.436f,z},{.86f,6.04f,.86f},stone,.43f);
      block({x,7.08f,z},{1.23f,1.3f,1.23f},brass,.615f);
      block({x,7.859f,z},{1.42f,.282f,1.42f},stone);
    }
    if(abs(z-zRing)<1.9f){
      for(float s:{-1.f,1.f}){
        float w=3.7f-s*xRing;
        block({s*(5.1f-w*.5f),8.18f,z},{w,.38f,1},stone);
      }
    }else block({0,8.18f,z},{10.2f,.38f,1},stone);
  }
  block({4.92f,2.813f,-14.8f},{.74f,5.626f,26.4f},wood);
  block({4.92f,6.94f,-14.8f},{.74f,2.63f,26.4f},stone);
  block({0,5.7f,1.4f},{10.3f,4.6f,6.2f},stone);
  block({0,1.7f,3.92f},{10.3f,3.4f,.16f},stone);
  block({0,1.55f,3.75f},{3.27f,3.1f,.18f},lapis);
  for(float side:{-1.f,1.f}){
    block({side*3.62f,1.7f,1.4f},{3,3.4f,6.2f},stone);
    block({side*2.12f,1.7f,-1.61f},{.22f,3.4f,.51f},stone);
  }
  block({0,3.49f,-1.6f},{4.26f,.18f,.63f},stone);
  block({-5,.14f,-14.8f},{.33f,.28f,26.4f},stone);
  block({-5,.78f,-14.8f},{.37f,.136f,26.4f},stone);
  block({0,.87f,zRing},{1.66f,.1f,1.66f},brass,.83f);
  block({0,.41f,zRing},{.86f,.82f,.86f},stone,.43f);
  // Opaque annulus above the instrument. Negative radius flags an annular disc.
  block({xRing,yRing,zRing},{6.8f,.04f,6.8f},brass,-3.4f);
  for(V c:vector<V>{{-2.8f,.73f,-6.52f},{3.15f,.73f,-8.45f},{-2.92f,.73f,-12.97f},
       {3.22f,.73f,-19.08f},{-2.85f,.73f,-17.2f},{-2.67f,.73f,-23.5f}})
    block(c,{.79f,.06f,1.25f},wood);
}
struct Ray {
  V p,d,inverse;
  static float inv(float x){return fabsf(x)<1e-13f?1e13f:1.f/x;}
  Ray(V point,V dir):p(point),d(dir),inverse({inv(d.x),inv(d.y),inv(d.z)}){}
};
struct Hit {float t=1e3f;V normal; int id=-1;};
bool slab(const Ray& r,const Box& b,float limit,float& t,float& far,int& a){
  V s=(b.lo-r.p)*r.inverse,e=(b.hi-r.p)*r.inverse;
  V lo=minimum(s,e),hi=maximum(s,e);
  a=lo.x>lo.y?0:1;
  if(lo.z>lo[a])a=2;
  t=lo[a]; far=min(hi.x,min(hi.y,hi.z));
  return t<limit && far>=max(t,.00001f);
}
bool intersect(int id,const Ray& r,Hit& h){
  const Shape& s=objects[id];
  float t,far;int a;
  if(!slab(r,s.box,h.t,t,far,a))return false;
  V n=axis(a,r.d[a]<0?1:-1);
  if(s.radius!=0){
    V c=(s.box.lo+s.box.hi)*.5f;
    V v=r.p-c;
    if(s.radius<0){
      if(fabsf(r.d.y)<1e-7f)return false;
      t=-v.y/r.d.y;
      V q=v+r.d*t;
      float rr=q.x*q.x+q.z*q.z;
      if(rr<1.03f*1.03f || rr>3.4f*3.4f)return false;
      n={0,r.d.y>0?-1.f:1.f,0};
    }else{
      float aa=1-r.d.y*r.d.y,bb=r.d.x*v.x+r.d.z*v.z,cc=v.x*v.x+v.z*v.z-s.radius*s.radius;
      V q=v+r.d*t;
      if(a!=1 || q.x*q.x+q.z*q.z>s.radius*s.radius){
        float delta=bb*bb-aa*cc;
        if(delta<0 || aa<1e-7f)return false;
        t=(-bb-sqrtf(delta))/aa;
        q=v+r.d*t;
        if(fabsf(q.y)>(s.box.hi.y-c.y))return false;
        n=unit({q.x,0,q.z});
      }
    }
  }
  if(t<.00001f||t>=h.t)return false;
  h={t,n,id};
  return true;
}
struct Node {Box box; int start,end,left=-1,right=-1;};
vector<Node> nodes;
int build(int start,int end){
  const int id=nodes.size();
  Box b=objects[start].box;
  for(int i=start+1;i<end;i++){
    b.lo=minimum(b.lo,objects[i].box.lo);
    b.hi=maximum(b.hi,objects[i].box.hi);
  }
  nodes.push_back({b,start,end});
  if(end-start>3){
    V extent=b.hi-b.lo;
    int k=extent.x>extent.y?0:1;
    if(extent.z>extent[k])k=2;
    int mid=(start+end)/2;
    nth_element(objects.begin()+start,objects.begin()+mid,objects.begin()+end,[=](auto a,auto b){
      return a.box.lo[k]+a.box.hi[k]<b.box.lo[k]+b.box.hi[k];
    });
    int left=build(start,mid),right=build(mid,end);
    nodes[id].left=left;nodes[id].right=right;
  }
  return id;
}
template<bool shadow> Hit cast(const Ray& r){
  int stack[64]={0},top=1;
  Hit hit;
  while(top){
    const auto& n=nodes[stack[--top]];
    float t,far;int a;
    if(!slab(r,n.box,hit.t,t,far,a))continue;
    if(n.left>=0){stack[top++]=n.right;stack[top++]=n.left;}
    else for(int i=n.start;i<n.end;i++)
      if(intersect(i,r,hit)&&shadow)return hit;
  }
  return hit;
}
bool inside(V p){
  for(const auto& s:objects){
    const auto& b=s.box;
    if(p.x<b.lo.x-.001f||p.x>b.hi.x+.001f||p.y<b.lo.y-.001f||
       p.y>b.hi.y+.001f||p.z<b.lo.z-.001f||p.z>b.hi.z+.001f)continue;
    V v=p-(b.lo+b.hi)*.5f;
    float r2=v.x*v.x+v.z*v.z;
    if(s.radius!=0 && r2>s.radius*s.radius)continue;
    if(s.radius<0 && r2<1.03f*1.03f)continue;
    return true;
  }
  return false;
}
float radical(int n,int base){
  float ans=0,w=1.f;
  for(;n;n/=base){w/=base;ans+=w*(n%base);}
  return ans;
}
uint32_t hash32(uint32_t x){
  x^=x>>16; x*=0x7feb352du; x^=x>>15; x*=0x846ca68bu; x^=x>>16;
  return x;
}
using Sample=array<float,8>;
vector<Sample> paths;
constexpr int primes[]={2,3,5,7,11,13,17,19};
float frac(float f){return f-floorf(f);}
V sphere(float u,float v){
  float h=1-2*u,r=sqrtf(max(0.f,1-h*h));
  return {r*cosf(2*PI*v),h,r*sinf(2*PI*v)};
}
V cosine(V n,float u,float v){
  float x=sqrtf(u)*cosf(2*PI*v),z=sqrtf(u)*sinf(2*PI*v);
  if(fabsf(n.y)>.5f)return {x,n.y*sqrtf(1-u),z};
  return n*sqrtf(1-u)+V{-n.z*x,z,n.x*x};
}
// Environment in radiance times pi, open to the sky and a dimmer harbour below.
V environment(V d){
  float weight=clamp(d.y*3+.5f,0.f,1.f);
  return V{.41f,.38f,.34f}*(1-weight)+V{1.08f,1.19f,1.3f}*weight;
}
struct Probe {V total,b1,b2,b3,neutral;};
Probe trace(V p,int i){
  if(inside(p))return {{-1,-1,-1},{},{},{},{}};
  Sample shift;
  for(int k=0;k<8;k++)shift[k]=(hash32(8*i+k+3)>>8)*0x1p-24f;
  V color[3]={},neutral;
  for(const auto& point:paths){
    auto sample=[&](int k){return frac(shift[k]+point[k]);};
    Ray r(p,sphere(sample(0),sample(1)));
    V rho={1,1,1},gray=rho;
    for(int depth=0;depth<=MAX_BOUNCES;depth++){
      Hit hit=cast<false>(r);
      if(hit.id<0){
        // No contribution if a direction sees the sky directly from the probe.
        if(depth>0){
          auto e=environment(r.d);
          color[depth-1]=color[depth-1]+rho*e;
          neutral=neutral+gray*e;
        }
        break;
      }
      if(depth==MAX_BOUNCES)break;
      const auto& s=objects[hit.id];
      rho=rho*s.reflectance;
      gray=gray*(s.floor?V{.16792f,.16792f,.16792f}:s.reflectance);
      V origin=r.p+r.d*hit.t+hit.normal*.0005f;
      float cosineSun=dot(hit.normal,sunDir);
      if(cosineSun>0 && cast<true>(Ray(origin,sunDir)).id<0){
        color[depth]=color[depth]+rho*sunRGB*cosineSun;
        neutral=neutral+gray*sunRGB*cosineSun;
      }
      r=Ray(origin,cosine(hit.normal,sample(2+2*depth),sample(3+2*depth)));
    }
  }
  for(auto& c:color)c=c*(1.f/paths.size());
  return {color[0]+color[1]+color[2],color[0],color[1],color[2],neutral*(1.f/paths.size())};
}
int main(int argc,char** argv){
  create();
  build(0,objects.size());
  const int spp=argc>1?atoi(argv[1]):2048;
  if(spp<1)return 1;
  for(int i=1;i<=spp;i++){
    Sample p;
    for(int k=0;k<8;k++)p[k]=radical(i,primes[k]);
    paths.push_back(p);
  }
  vector<Probe> result(N);
  #pragma omp parallel for num_threads(2) schedule(dynamic,16)
  for(int i=0;i<N;i++){
    int x=i%NX,y=(i/NX)%NY,z=i/(NX*NY);
    result[i]=trace({-5+(x+.5f)*10/NX,(y+.5f)*8/NY,-28+(z+.5f)*32/NZ},i);
  }
  static_assert(sizeof(Probe)==60);
  return fwrite(result.data(),sizeof(Probe),N,stdout)==N?0:1;
}
