#define main pieces_main
#include "pieces.cpp"
#undef main
// ./title <id> : the harbour from across the water, seen nearly level; and the near jetty
static F fit(F a){return a;}
static H quay(V p){H o{1e9,0,0};// long wall, coping, bollards and a stair; top at 0, water at -1.7
 V q=p-V{0,-.95f,-1.2f};U(o,box(q,{0,0,0},{40.f,.95f,1.2f},.02f)-.018f*(vn(p.x*3,p.y*3)-.5f),MASON,1);V r=p-V{0,-.06f,-.06f};F u=fr(r.x/1.15f);U(o,box(r,{0,0,0},{40.f,.10f,.14f},.02f)+.02f*ss(.92f,1,fabsf(u-.5f)*2),DRESS,2);
 F k=6.3f;F i=floorf(p.x/k+.5f);V s=p-V{i*k+1.6f,0,-.35f};U(o,cyl(s,{0,.20f,0},.13f,.20f,.04f),IRONM,3);U(o,cyl(s,{0,.40f,0},.18f,.05f,.03f),IRONM,4);
 V t=p-V{i*k-1.1f,-.75f,.02f};if(((int)fabsf(i))%2==1)U(o,tor(rx(t,1.571f),{0,0,0},.20f,.04f),IRONM,5);return o;}
static H jettyT(V p){H o{1e9,0,0};const F X1=1.45f;// deck runs off to the left, ends at X1
 F pw=.30f,j=floorf(p.x/pw),v=fr(p.x/pw);F e=max(max(fabsf(p.z)-.78f-.05f*(h1(j)-.5f),fabsf(p.y+.05f)-.055f-.02f*(h1(j+7)-.5f)),p.x-X1);U(o,(e+.03f*ss(.86f,1,fabsf(v-.5f)*2))*.7f,BOARDM,1+((int)fabsf(j))%40);
 for(int s=-1;s<=1;s+=2)U(o,max(box(p-V{0,-.20f,s*.66f},{0,0,0},{40.f,.09f,.06f},.01f),p.x-X1+.06f),TIMBER,60);
 F k=2.35f,i=floorf((p.x-1.1f)/k+.5f);if(i>0)i=0;for(int s=-1;s<=1;s+=2){V q=p-V{1.1f+i*k,0,s*.70f};U(o,max(cyl(q,{0,-1.4f,0},.115f,1.9f,.03f)-.010f*sinf(p.y*9+i),q.y-.36f),TIMBER,62);U(o,cyl(q,{0,.37f,0},.13f,.03f,.01f),IRONM,63);}
 for(int s=0;s<1;s++){V q=p-V{1.1f+i*k,-1.0f,0};U(o,cap(rx(q,.75f),{0,-.9f,0},{0,.9f,0},.05f),TIMBER,64);}
 {V q=p-V{1.28f,.06f,.45f};U(o,tor(q,{0,0,0},.17f,.045f),ROPEM,65);U(o,tor(q,{0,.08f,0},.15f,.045f),ROPEM,66);}
 {V q=p-V{-2.05f,0,-.35f};U(o,cap(q,{0,0,0},{0,2.45f,0},.075f,.06f)-.008f*sinf(p.y*14),TIMBER,70);U(o,cap(q,{-.12f,2.36f,0},{.70f,2.36f,0},.05f),TIMBER,71);U(o,cap(q,{0,1.90f,0},{.42f,2.32f,0},.035f),TIMBER,72);U(o,cap(q,{.62f,2.32f,0},{.62f,2.10f,0},.012f),IRONM,73);lantern(o,q,{.62f,1.80f,0},1.15f,80);}
 {V q=p-V{-3.15f,.36f,-.12f};crateAt(o,p,{-3.15f,0,-.12f},.34f,.12f,90);(void)q;}
 {V q=p-V{-1.15f,0,.30f};F r=sqrtf(q.x*q.x+q.z*q.z);U(o,max(max(r-(.13f+.10f*q.y),fabsf(q.y-.16f)-.16f),-max(r-(.10f+.10f*q.y),.03f-q.y))*.8f,IRONM,100);U(o,max(r-.14f,fabsf(q.y-.24f)-.01f),SEA,101);}
 return o;}
int main(int c,char**v){build();std::string w=v[1];if(getenv("NT"))NT=atoi(getenv("NT"));if(getenv("PXM"))PXM=atof(getenv("PXM"));(void)c;(void)fit;
 if(w=="jetty"){tilt(.26f);shoot(jettyT,-250,82,-110,130,24,{{{-1.43f,1.80f,-.35f+.25f},1.5f}},0,false);return 0;}
 tilt(.15f);F s=1.42f;// heights open out as the view comes down level
 if(w=="quay"){shoot(quay,-1450,1450,-100,40,30,{},0,false);return 0;}
 auto&q=P.at(w);shoot(q.f,q.x0-10,q.x1+10,min(q.y0,-30.f)-20,q.y1*s+20,30,q.L,0,false);}
