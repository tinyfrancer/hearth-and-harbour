#define main props_main
#include "props.cpp"
#undef main
// ./doors <theme>_<shut|open>_<l|r> : the gate across a way out in a side wall, set at an angle so its face shows
static H gate(V p0,int th,bool open,int side){H o{1e9,0,0};V p=ry(p0,side*.80f);const F W=.50f,Ht=1.30f;
 for(int s=-1;s<=1;s+=2){V b{s*W,0,0},t{s*W,Ht,0};
  if(th==0){Bx(o,p,{s*W,Ht*.5f,0},{.075f,Ht*.5f+.04f,.075f},TIMBER,2+s);Bx(o,p,{s*W,.09f,0},{.10f,.09f,.10f},ROCKM,6+s);Bx(o,p,{s*W,Ht-.02f,0},{.09f,.03f,.09f},IRONM,8+s);}
  else if(th==1){for(int k=0;k<4;k++)stoneBall(o,p,{s*W+.02f*sinf(k*2.f+s),.16f+.32f*k,0},{.155f-.012f*k,.19f,.145f-.01f*k},k*3.f+s,ROCKM,2+s+k*4);}
  else U(o,root(p,{s*(W+.10f),0,.03f},{s*(W+.06f),1.05f,0},{s*.06f,Ht+.16f,0},.105f,.07f),ROOTM,2+s);}
 if(th==0){Bx(o,p,{0,Ht+.05f,0},{W+.16f,.075f,.085f},TIMBER,20);for(int s=-1;s<=1;s+=2)U(o,cap(p,{s*(W-.02f),Ht-.24f,0},{s*(W-.24f),Ht,0},.035f),TIMBER,22+s);}
 else if(th==1){V q=rz(p-V{0,Ht+.05f,0},.05f);U(o,cap(q,{-(W+.20f),0,0},{W+.20f,.03f,0},.085f,.065f)-.012f*sinf(p.x*17+p.y*9),BARKM,20);for(int s=-1;s<=1;s+=2)U(o,tor(rz(p-V{s*W,Ht+.05f,0},1.571f),{0,0,0},.10f,.025f),ROPEM,22+s);}
 else{U(o,root(p,{-.30f,Ht-.02f,.06f},{0,Ht+.30f,.05f},{.34f,Ht-.06f,.05f},.06f,.05f),ROOTM,20);glowcap(o,p,{-.36f,Ht-.02f,.06f},.9f,60);glowcap(o,p,{.30f,Ht+.06f,.08f},.7f,64);}
 const int m=th==0?IRONM:th==1?BARKM:ROOTM;const F lift=open?Ht-.20f:0;
 if(!open){for(int i=0;i<4;i++){F x=-.31f+.205f*i;if(th==2)U(o,root(p,{x,0,0},{x+.10f*((i%2)?1:-1),.6f,.03f},{x*.7f,Ht+.02f,0},.05f,.035f),m,30+i);else U(o,cap(p,{x,.02f,0},{x+(th==1?.03f*sinf(i*3.f):0),Ht-.02f,0},th==0?.034f:.046f,th==0?.034f:.038f)-(th==1?.006f*sinf(p.y*21+i):0),m,30+i);}
  for(F y:{.34f,.88f}){if(th==0)Bx(o,p,{0,y,.01f},{W-.06f,.042f,.045f},m,y<.5f?40:41);else if(th==1)U(o,cap(p,{-W+.05f,y,.05f},{W-.05f,y+.07f,.05f},.042f),BARKM,y<.5f?40:41);else U(o,root(p,{-W+.02f,y,.05f},{0,y+.14f,.07f},{W-.02f,y-.05f,.05f},.042f,.036f),m,y<.5f?40:41);}
  if(th==0){Bx(o,p,{0,.61f,.05f},{.11f,.10f,.05f},BRASS,50);U(o,max(len(V{p.x,p.y-.62f,0})-.03f,fabsf(p.z-.10f)-.02f),VOIDM,51);}}
 else{for(int i=0;i<4;i++){F x=-.31f+.205f*i;if(th==2)U(o,root(p,{x,Ht+.02f,0},{x+.05f,Ht-.10f,.02f},{x-.02f,lift,.02f},.045f,.012f),m,30+i);else U(o,cap(p,{x,Ht,0},{x,lift,0},.034f,.012f),m,30+i);}}
 {V l{side*-.62f,Ht-.32f,.16f};U(o,cap(p,{side*-W,Ht-.02f,.05f},{l.x,Ht+.02f,l.z},.018f),IRONM,70);if(th!=1){lantern(o,p,l,.78f,72);if(!open&&o.m==LAMPL)o.m=PANE;}}
 return o;}
int main(int c,char**v){P.clear();for(int t=0;t<3;t++)for(int op=0;op<2;op++)for(int s=0;s<2;s++){std::string n=std::string(1,"gtb"[t])+(op?"_open_":"_shut_")+(s?"r":"l");
 #define D(T,O_,S) if(t==T&&op==O_&&s==S)P[n]={[](V p){return gate(p,T,O_,S?1:-1);},-34,34,-26,74,{}};
 D(0,0,0)D(0,0,1)D(0,1,0)D(0,1,1)D(1,0,0)D(1,0,1)D(1,1,0)D(1,1,1)D(2,0,0)D(2,0,1)D(2,1,0)D(2,1,1)}
if(getenv("NT"))NT=atoi(getenv("NT"));if(getenv("PXM"))PXM=atof(getenv("PXM"));(void)c;std::string w=v[1];if(w=="list"){for(auto&a:P)puts(a.first.c_str());return 0;}auto&q=P.at(w);if(q.ground){q.x1+=q.y1/32.2f*.62f*AP*.8f;}shoot(q.f,q.x0,q.x1,q.y0,q.y1,q.zr,q.L,0,q.ground);}
