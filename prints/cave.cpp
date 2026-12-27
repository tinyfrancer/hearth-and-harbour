#include "mats.h"
#include <cstdio>
#include <cstring>
// ./cave <grid file> <theme 0 grotto 1 tidepool 2 burrow> : a dungeon room's ground and walls, looked straight at. 12 floats a dot, as shoot.h.
static const F AP=45.3333f,ZP=31.874f,HP=32.2f;static int CO_,RO,TH;static char Gd[40][60]; // 0 wall 1 rock 2 sand 3 planks 4 shallows 5 deep 6 door
struct G_{F h;int m,id;bool face;F ao=1;};
static int cell(int c,int r){if(c<0||r<0||c>=CO_||r>=RO)return 0;return Gd[r][c]-'0';}
static int cellp(F x,F y){return cell((int)floorf(x/24),(int)floorf(y/24));}
template<class Fn>static F smooth(F px,F py,Fn f){F x=px/24-.5f,y=py/24-.5f;int c=(int)floorf(x),r=(int)floorf(y);F u=x-c,v=y-r,s=0,w=0;for(int j=0;j<2;j++)for(int i=0;i<2;i++){int k=cell(c+i,r+j);if(k==0||k==6)continue;F q=(i?u:1-u)*(j?v:1-v)+1e-4f;s+=q*f(k);w+=q;}return w>0?s/w:0;}
static F h_bump(F e){return sqrtf(cl1(e));}
static G_ face(F x,F y,F px){ // y up from the foot, metres
 if(TH==0){F bi=0,bj=0;F e=voro(x/.80f+.35f*vn(y*2,x),(y+5)/.46f,bi,bj,.95f);F k=h2(bi,bj*1.7f);F u=x/.80f-bi-.5f,v=(y+5)/.46f-bj-.5f;G_ g{.17f*h_bump(e*1.7f)+(k-.5f)*.10f+.05f*u*(k-.5f)*4+.04f*v*(h2(bj,bi)-.5f)*4+.02f*fbm(x*5,y*5),CAVE,(int)(k*900)+1000,true,.45f+.55f*ss(0,.16f,e)};if(y>1.12f+.12f*sinf(x*2)&&vn(x*4,y*4)>.62f)g.m=MOSSM;if(y<.10f+.10f*vn(x*5,1)){g.m=MOSSM;g.id=1950;}return g;}
 if(TH==1){F yy=y+.10f*sinf(x*1.3f)+.05f*vn(x*3,2);F st=yy/.23f;F j=floorf(st);F xx=x/1.1f+h1(j)*3;F i=floorf(xx);F e=min(min(fr(st),1-fr(st))*.23f,min(fr(xx),1-fr(xx))*1.1f);F k=h2(i,j);G_ g{.07f*ss(0,.05f,e)+(k-.5f)*.12f+.03f*fbm(x*4,y*7),ROCKM,2000+(int)(k*900),true,.5f+.5f*ss(0,.05f,e)};if(yy>1.28f){g.m=GRASS;g.id=2950;g.h+=.05f*vn(x*12,y*9);}else if(vn(x*2.2f,yy*3)>.74f){g.m=MOSSM;g.id=2951;}if(y<.16f+.07f*vn(x*6,3)){g.m=WEED;g.id=2952;g.h+=.04f*vn(x*18,y*8);}return g;}
 // the burrow: packed earth, roots through it, propped with timber
 F pr=fr(px/190.f+.12f)*190;F pd=min(fabsf(pr-30),fabsf(pr-78));if(pd<4.f&&y<1.30f)return{.16f+.05f*sqrtf(max(0.f,1-pd*pd/16)),TIMBER,3000+(int)(px/190)*4+(pr>54),true};if(y>1.20f&&y<1.36f&&pr>22&&pr<86)return{.20f,TIMBER,3002+(int)(px/190)*4,true};
 G_ g{.10f*fbm(x*1.6f,y*2.2f)+.04f*fbm(x*6,y*6),DIRT,3100,true,1};for(int k=0;k<5;k++){F t=(y-1.5f)/-1.5f;F cx=x*1.0f-.55f*sinf(t*2.2f+k*1.7f+floorf(x/3.1f)*2)+k*.62f;F q=fabsf(fr(cx/3.1f)-.5f)*3.1f;F w=.055f*(1-.75f*t)*(1+.4f*sinf(y*9+k));if(q<w){g.h+=.09f*sqrtf(cl1(1-q*q/(w*w)));g.m=ROOTM;g.id=3110+k;}}
 F bi=0,bj=0;F e=voro(x/.34f,(y+4)/.28f,bi,bj,.9f);F k=h2(bi*1.9f,bj);if(g.m==DIRT&&k>.84f&&e>.18f){g.h+=.05f*h_bump((e-.18f)*2.5f);g.m=ROCKM;g.id=3200+(int)(k*900);}return g;}
static G_ rim(F px,F py,F d){F x=px/AP,z=py/ZP;F bi=0,bj=0;F s=.42f;F e=voro(x/s,z/(s*.9f),bi,bj,.8f);F k=h2(bi,bj);if(d>15+9*k)return{0,VOIDM,4000,false,1};int m=TH==0?CAVE:TH==1?ROCKM:DIRT;if(TH==1&&k>.6f)m=GRASS;return{.12f*h_bump(e*1.6f)+(k-.5f)*.06f,m,4100+(int)(k*900),false,.30f+.4f*ss(0,.2f,e)*(1-d/26)};}
static G_ at(F px,F py){F x=px/AP,z=py/ZP;F wx=px+3.2f*(vn(py/9,px/40)-.5f)*2,wy=py;int k=cellp(px,py);
 if(k==0){ // a wall: its face if there is a floor below, else its top
  int c=(int)floorf(cl(px,0,CO_*24-1)/24),r=(int)floorf(cl(py,0,RO*24-1)/24);for(int j=1;j<=2;j++){int kk=cell(c,r+j);if(kk&&kk!=6){F foot=(r+j)*24;F y=(foot-py)/HP;if(y<=48/HP)return face(x,y,px);}}
  F d=99;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++)if(cell(c+i,r+j)){F ex=max(0.f,max((c+i)*24-px,px-(c+i+1)*24)),ey=max(0.f,max((r+j)*24-py,py-(r+j+1)*24));d=min(d,sqrtf(ex*ex+ey*ey));}return rim(px,py,d+3*vn(px/7,py/7));}
 if(k==6){F u=px<48?px:CO_*24-px;F dd=cl1(1-u/24);return{.02f*fbm(x*4,z*4),dd>.55f?VOIDM:(TH==1?SANDM:TH==2?DIRT:CAVEF),5000,false,.5f*(1-dd)};}
 int up=cell((int)floorf(px/24),(int)floorf(py/24)-1);F into=fr(py/24)*24;F wao=1;for(int i=-1;i<=1;i++)for(int j=-1;j<=0;j++){int cc=(int)floorf(px/24)+i,rr=(int)floorf(py/24)+j;if(!cell(cc,rr)){F ex=max(0.f,max(cc*24-px,px-(cc+1)*24)),ey=max(0.f,py-(rr+1)*24);wao=min(wao,.42f+.58f*cl1(sqrtf(ex*ex+ey*ey)/11));}}
 G_ g;
 if(k==3){if(TH==2){F j=floorf(z/.52f),v=z-j*.52f,xx=x+h1(j)*2;F i=floorf(xx/.66f);F u=xx-i*.66f;F id=h2(i,j);F e=min(min(u,.66f-u),min(v,.52f-v))+.02f*(vn(x*5,z*5)-.5f);g={.05f*ss(0,.05f,e-.01f)+(id-.5f)*.05f+.02f*fbm(x*4,z*4),FLAG,5100+(int)(id*900),false,.5f+.5f*ss(0,.06f,e)};}
  else{F bw=.235f;F j=floorf(z/bw),v=fr(z/bw);F L=2.1f;F xx=x/L+h1(j)*3;F i=floorf(xx);F id=h2(i,j);F e=min(min(v,1-v)*bw,min(fr(xx),1-fr(xx))*L);g={.03f*ss(0,.022f,e)+(id-.5f)*.03f+.006f*sinf(z*70+4*vn(x*2,j)),BOARDM,5200+(int)(id*900),false,.45f+.55f*ss(0,.03f,e)};F nail=len(V{(fr(xx)-.03f)*L,0,(v-.5f)*bw});if(nail<.018f){g.m=IRONM;g.id=6150;}}
  g.ao*=wao;return g;}
 if(up==3&&into<9&&TH!=2){G_ q{.02f*sinf(px*.8f),TIMBER,6200+(int)floorf(px/40),true,.75f};if(into>6)q.m=VOIDM;return q;}
 F wet=smooth(px,py,[](int k){return k==4?1.f:k==5?2.f:0.f;})+.42f*(fbm(px/19,py/15)-.5f)+.10f*(vn(px/5,py/5)-.5f);
 if(wet>1.5f)return{0,TIDEW,6300,false};if(wet>.5f)return{0,SEA,6301,false};
 F sand=smooth(px,py,[](int k){return k==2?1.f:k==1?0.f:.5f;})+.5f*(fbm(px/22,py/17)-.5f);bool nosand=true;for(int i=-1;i<=1&&nosand;i++)for(int j=-1;j<=1;j++)if(cell((int)floorf(px/24)+i,(int)floorf(py/24)+j)==2){nosand=false;break;}
 if(!nosand&&sand>.5f){F r=sinf(9*(z*1.0f+.40f*sinf(x*.8f+1)+1.1f*vn(x*.7f,z*.7f)));g={.035f*(fbm(x*1.1f,z*1.1f)-.5f)+.010f*r,SANDM,6400,false,1};if(TH==2){g.m=GRASS;g.h=.09f*vn(x*9,z*9);g.id=6402;}else if(wet>.26f+.06f*sinf(px/8)){g.m=PATH;g.id=6401;g.h=0;}}
 else if(TH==2){g={.05f*(fbm(x*1.3f,z*1.3f)-.5f)+.016f*fbm(x*7,z*7),DIRT,6500,false,1};F ms=fbm(x*.55f+3,z*.75f);if(ms>.61f){g.m=MOSSM;g.id=6510;g.h+=.05f*vn(x*8,z*8);}else{F bi=0,bj=0;F e=voro(x/.30f,z/.27f,bi,bj,.9f);F q=h2(bi*2.3f,bj);if(q>.93f&&e>.2f)g={.05f*h_bump((e-.2f)*2.5f),ROCKM,6600+(int)(q*900),false};}}
 else{F s=TH==1?.46f:.58f;F bi=0,bj=0;F e=voro(x/s,z/(s*.86f),bi,bj,.85f);F q=h2(bi,bj);F u=x/s-bi-.5f,v=z/(s*.86f)-bj-.5f;g={(TH==1?.10f:.055f)*h_bump(e*2.3f)+(q-.5f)*.05f+(h2(bj,bi)-.5f)*.07f*u+(h2(bi+5,bj)-.5f)*.06f*v+.015f*fbm(x*4,z*4),TH==1?ROCKM:CAVEF,7000+(int)(q*900)+((int)fabsf(bi*7+bj*13)%31)*1000,false,.42f+.58f*ss(0,.16f,e)};if(q>.86f&&TH==1){g.m=MOSSM;}if(q<.05f&&e>.12f){g.m=PUDDLE;g.h=0;g.id=6990;}}
 g.ao*=wao;(void)wx;(void)wy;return g;}
int main(int c,char**v){FILE*f=fopen(v[1],"r");TH=atoi(v[2]);(void)c;if(fscanf(f,"%d %d",&CO_,&RO)!=2)return 1;for(int r=0;r<RO;r++)if(fscanf(f,"%s",Gd[r])!=1)return 1;const int W=CO_*72,Hh=RO*72,C=12;std::vector<F> o((size_t)W*Hh*C);const V S=norm(V{-.62f,1.f,.50f});std::atomic<int> n{0};std::vector<std::thread> T;
 for(int k=0;k<3;k++)T.emplace_back([&]{for(;;){int y=n++;if(y>=Hh)break;for(int x=0;x<W;x++){F px=(x+.5f)/3,py=(y+.5f)/3;G_ g=at(px,py);const F e=.34f;F dx=0,dy=0;G_ a=at(px+e,py),b=at(px,py+e);if(a.face==g.face)dx=cl((a.h-g.h)/(e/AP),-1.6f,1.6f);if(b.face==g.face)dy=cl((b.h-g.h)/(g.face?e/HP:e/ZP),-1.6f,1.6f);V nn=g.face?norm(V{-dx,dy,1}):norm(V{-dx,1,-dy});F*q=&o[((size_t)y*W+x)*C];q[0]=px/AP;q[1]=0;q[2]=py/ZP;q[3]=nn.x;q[4]=nn.y;q[5]=nn.z;q[6]=g.m;q[7]=g.id;q[8]=g.ao;q[9]=max(0.f,dot(nn,S));q[11]=1;}}});for(auto&t:T)t.join();fwrite(o.data(),4,o.size(),stdout);}
