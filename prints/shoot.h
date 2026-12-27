#pragma once
#include "mats.h"
#include <functional>
#include <cstring>
#include <cstdio>
#include <unistd.h>
// One thing seen from the coast's own slant, 3 dots to an art pixel: what it is, how it is lit, and the shadow it throws on flat ground.
typedef std::function<H(V)> Fn;static F camE=.78f,SI=sinf(.78f),CO=cosf(.78f);static void tilt(F e){camE=e;SI=sinf(e);CO=cosf(e);}static const F AP=45.3333f;static F PXM=136,SEND=14;
static const V SUN=norm(V{-.62f,1.f,.50f});struct Lm{V p;F pw;};static int NT=4;
template<class X>static void par(int n,X f){std::atomic<int> r{0};std::vector<std::thread> T;auto w=[&]{for(;;){int i=r++;if(i>=n)break;f(i);}};for(int i=0;i<NT;i++)T.emplace_back(w);for(auto&t:T)t.join();}
static bool glowm(int m){return m==LAMPL||m==EMBER||m==FIRE||m==GLOWM;}
static F shade(const Fn&f,V p,V l,F end,F soft){F t=.03f,r=1;for(int i=0;i<70&&t<end;i++){H h=f(p+l*t);if(glowm(h.m)&&h.d<.05f){t+=.06f;continue;}r=min(r,soft*h.d/t);if(h.d<.002f)return 0;t+=cl(h.d,.02f,.5f);}return cl1(r);}
// x0..y1 in art pixels round the foot (y up); hdr: W H C A ax tag. Channels: pos3 nrm3 mat part ao sun lamp ground
static void shoot(const Fn&f,F x0,F x1,F y0,F y1,F zr,const std::vector<Lm>&L,int tag,bool ground=true,V org0={0,0,0}){const F ps=1/PXM;const F S=PXM/AP;const V Up={0,CO,-SI},D={0,-SI,-CO};int W=(int)lrintf((x1-x0)*S),Hh=(int)lrintf((y1-y0)*S);const int C=12,B=8;W=(W+B-1)/B*B;Hh=(Hh+B-1)/B*B;std::vector<F> buf((size_t)W*Hh*C,0.f);
 auto org=[&](F i,F j){return org0+V{1,0,0}*(x0/AP+i*ps)+Up*(y1/AP-j*ps)-D*zr;};F far=zr*2;int bw=W/B,bh=Hh/B;std::vector<F> st(bw*bh,-1.f);F cone=B*.5f*1.4143f*ps+.004f;
 par(bh,[&](int j){for(int i=0;i<bw;i++){V o=org(i*B+B*.5f,j*B+B*.5f);F t=0;for(int k=0;k<220&&t<far;k++){F d=f(o+D*t).d;if(d<cone){st[j*bw+i]=max(0.f,t-cone*2);break;}t+=max(d*.9f,.006f);}}});
 par(Hh,[&](int y){for(int x=0;x<W;x++){F*b=&buf[((size_t)y*W+x)*C];V o=org(x+.5f,y+.5f);F t=st[(y/B)*bw+x/B];H h{1e9,0,0};bool hit=false;F tf=(o.y)/SI;if(t>=0)for(int i=0;i<260;i++){h=f(o+D*t);if(h.d<.0013f){hit=true;break;}t+=h.d*.9f;if((ground&&t>tf)||t>far)break;}
  if(!hit){if(!ground)continue;V p=o+D*tf;if(tf<0)continue;F s=shade(f,p+V{0,.01f,0},SUN,14,10);F ao=0,sc=1;for(int k=1;k<=4;k++){F q=.10f*k*k*.5f;ao+=(q-min(f(p+V{0,q,0}).d,q))*sc;sc*=.6f;}b[8]=cl1(1-1.0f*ao);b[9]=s;b[11]=1;b[0]=p.x;b[2]=p.z;continue;}
  V p=o+D*t;const F e=.0024f;V k1={1,-1,-1},k2={-1,-1,1},k3={-1,1,-1},k4={1,1,1};V n=norm(k1*f(p+k1*e).d+k2*f(p+k2*e).d+k3*f(p+k3*e).d+k4*f(p+k4*e).d);b[0]=p.x;b[1]=p.y;b[2]=p.z;b[3]=n.x;b[4]=n.y;b[5]=n.z;b[6]=h.m;b[7]=h.p;F ao=0,sc=1;for(int k=1;k<=5;k++){F q=.06f*k*k*.6f;V z=p+n*q;F d=f(z).d;if(ground)d=min(d,z.y);ao+=(q-min(d,q))*sc;sc*=.6f;}b[8]=cl1(1-1.35f*ao);
  F nd=dot(n,SUN);b[9]=nd<=0?0:nd*shade(f,p+n*.02f,SUN,SEND,14);F lm=0;for(auto&l:L){V d=l.p-p;F ds=len(d);d=d*(1/ds);F q=max(0.f,dot(n,d)*.8f+.2f)*l.pw/(1+.5f*ds+.5f*ds*ds);if(q>.02f)lm+=q*shade(f,p+n*.02f,d,ds-.18f,8);}b[10]=lm;}});
 int hd[8]={W,Hh,C,(int)lrintf(y1*S),(int)lrintf(-x0*S),tag,(int)lrintf(PXM*10),(int)lrintf(camE*1e4f)};fwrite(hd,4,8,stdout);fwrite(buf.data(),4,buf.size(),stdout);fflush(stdout);}
