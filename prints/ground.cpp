#include "mats.h"
#include <cstdio>
// ./ground y0 y1 (dots) : the town's ground, looked straight at: what lies at each dot, its lie, and which stone it is. 12 floats a dot, as shoot.h.
static const F AP=45.3333f,ZP=31.874f;static const int W=4320;
struct G_{F h;int m,id;bool face;F ao=1;};
static F roadX(F y){return 696+sinf(y/140)*14;}
static F shore(F x){if(x>=372)return 1484.8f;F f=x/372;return 1560-f*(1560-1484.8f-18)+sinf(x/37)*6+3*sinf(x/11);}
static G_ slab(F x,F z,int m,F rh,F sw){F j=floorf(z/rh),v=z-j*rh,xx=x+h1(j)*3;F i=floorf(xx/sw);F a=i*sw+(h2(i,j)-.5f)*sw*.4f,b=(i+1)*sw+(h2(i+1,j)-.5f)*sw*.4f;if(xx<a){i-=1;b=a;a=i*sw+(h2(i,j)-.5f)*sw*.4f;}else if(xx>b){i+=1;a=b;b=(i+1)*sw+(h2(i+1,j)-.5f)*sw*.4f;}F e=min(min(xx-a,b-xx),min(v,rh-v))+.02f*(vn(x*5,z*5)-.5f);F id=h2(i*1.3f,j*2.1f);F h=.045f*ss(0,.045f,e-.010f)+(id-.5f)*.03f+(h2(i,j+9)-.5f)*.035f*(xx-(a+b)/2)+.012f*(fbm(x*4,z*4)-.5f);if(id>.72f){F cx=(a+b)/2+(vn(z*3,i)-.5f)*.35f;h-=.022f*(1-ss(.004f,.02f,fabsf(xx-cx-.4f*(v-rh/2)*(h2(i,j+2)-.5f))));}return{h,m,(int)(id*900)+1000*(int)(fabsf(i)+3*fabsf(j))%30000,false,.55f+.45f*ss(0,.05f,e)};}
static G_ cobble(F x,F z){F s=.31f,bi=0,bj=0;F e=voro(x/s,z/(s*.86f),bi,bj);F id=h2(bi,bj);return{.055f*sqrtf(cl1(e*2.1f))+(id-.5f)*.020f,id>.90f?FLAG:COBB,(int)(id*900)+((int)fabsf(bi*7+bj*13)%31)*1000,false,.35f+.65f*ss(0,.22f,e)};}
static G_ grassAt(F x,F z){return{.075f*(fbm(x*1.1f,z*1.1f)-.45f)+.022f*(fbm(x*5,z*5)-.5f),GRASS,0,false};}
static G_ dirtAt(F x,F z,F cx){F s=.36f,bi=0,bj=0;F e=voro(x/s,z/(s*.8f),bi,bj,.8f);F k=h2(bi*1.7f,bj*.9f);if(k>.90f&&e>.14f)return{.040f*sqrtf(cl1((e-.14f)*2.2f)),ROCKM,2000+(int)(k*600),false};F r=0;if(cx>-1e8f)for(F d:{-16.f,14.f}){F q=fabsf(x*AP-cx-d)/7;r-=.05f*(1-ss(.3f,1.2f,q));}return{r+.04f*fbm(x*2.2f,z*2.2f),PATH,1,false};}
static G_ kerbAt(F x,F v,F hh,int k){F L=1.05f;F i=floorf(x/L+h1(k));F u=(x/L+h1(k)-i)*L;F e=min(min(u,L-u),min(v,hh-v));return{.05f*ss(0,.04f,e)+(h2(i,k)-.5f)*.02f,DRESS,40000+(int)i*3+k*100,false,.6f+.4f*ss(0,.04f,e)};}
static G_ wallAt(F x,F y,int m,int k){F id;F r=blocks(x+k*3.3f,y+7,id,.72f,.36f);return{r,m,50000+(int)(id*900)+k*1000,true};}
static bool stumpAt(F x,F y,G_&g){static const F S[5][3]={{262,532,22},{384,604,24},{96,478,18},{566,536,20},{180,700,19}};for(int i=0;i<5;i++){F r=S[i][2]*.56f,dx=x-S[i][0],dy=y-S[i][1];F a=dx/r;if(fabsf(a)>1.05f)continue;F b=dy/(r*.62f);F q=sqrtf(a*a+b*b);if(q<1){g={.02f*sinf(q*22),ENDGR,60000+i*5+(int)(q*3.2f),false};return true;}if(dy>0&&fabsf(a)<1&&dy<r*.62f*sqrtf(1-a*a)+10){g={.02f*sinf(asinf(cl(a,-1,1))*9),BARKM,60040+i,true};g.ao=.8f;return true;}}return false;}
static G_ at(F px,F py){F x=px/AP,z=py/ZP;G_ g;
 F sh=shore(px);
 if(py>=sh){F d=(py-sh)/408;F k=d*1.5f+.55f*(fbm(x*.33f,z*.42f)-.5f)+.10f*(fbm(x*2.2f,z*4.5f)-.5f);return{0,k>.62f?TIDEW:SEA,k>.62f?71000:70000,false};}
 if(px>=372&&py>=1420){F v=(py-1420)/ZP;if(py<1432.7f)return kerbAt(x,v,12.7f/ZP,3);F y=-(py-1432.7f)/32.2f;g=wallAt(x,y,MASON,1);F wet=-y-1.05f+.25f*(vn(x*2.3f,1)-.5f);if(wet>0){g.m=wet>.18f?WEED:MOSSM;g.id=52000;g.h+=.04f*vn(x*20,y*8);}for(int r:{540,620,1000,1200,1360}){F q=len(V{(px-r)/AP,(py-1456)/AP,0});if(fabsf(q-.10f)<.028f){g.m=IRONM;g.id=52100;g.h=.05f;}}return g;}
 if(px>=362&&px<374&&py>=1366){g=wallAt(z*.7f,x,DRESS,2);g.face=false;g.id=53000+(int)floorf(z/.42f);return g;}
 if(px<366&&py>=1368){ // the beach under its wall
  bool st=px>=150&&px<222;if(py<1402){if(st){F t=(py-1368)/8.5f;int n=(int)t;F f=fr(t);return{.0f,f<.55f?DRESS:MASON,54000+n*2+(f>.55f),f>=.55f};}if(py<1376)return kerbAt(x,(py-1368)/ZP,8.f/ZP,5);g=wallAt(x,-(py-1376)/32.2f,MASON,4);return g;}
  F r=sinf(9*(z*1.05f+.45f*sinf(x*.8f+1)+1.1f*vn(x*.7f,z*.7f)));F wet=(sh-py);g={.030f*(fbm(x*1.1f,z*1.1f)-.5f)+.010f*r,SANDM,55000,false};if(py<1410)g.ao=.55f+.45f*(py-1402)/8;if(wet<13+4*sinf(px/9)){g.m=PATH;g.h=0;g.id=55001;}return g;}
 if(py>=1104){ // the square
  F wx=(px-760)/92,wz=(py-1262)/50.6f;F w=sqrtf(wx*wx+wz*wz);if(w<1.02f){F an=atan2f(wz,wx);F ring=w*4;int ri=(int)min(ring,3.99f);F segs=6+ri*6;F sg=(an+3.14159f)/6.2832f*segs+ri*.5f;F e=min(min(fr(ring),1-fr(ring))*.5f,min(fr(sg),1-fr(sg))*w*2.02f*6.2832f/segs);F id=h2(floorf(sg),ri);if(ri==3&&fr(ring)>.72f)return{.07f,DRESS,56000+(int)floorf(sg*.5f),false};return{.05f*ss(0,.045f,e-.01f)+(id-.5f)*.025f,FLAG,56100+(int)(id*400)+ri*400,false,.55f+.45f*ss(0,.05f,e)};}
  if(w<1.10f&&wz>0)return{0,MASON,56050+(int)floorf(px/20),true,.8f};
  static const F PU[5][4]={{722,1392,15,5},{594,1190,12,4},{1110,1262,16,5},{404,1300,12,4},{950,1394,11,4}};for(auto&q:PU){F a=(px-q[0])/q[2],b=(py-q[1])/q[3];if(a*a+b*b<1+.3f*sinf(atan2f(b,a)*3+q[0]))return{0,PUDDLE,57000,false};}
  F rx=fabsf(px-roadX(py));bool mouth=px>646&&px<746;if(py<1144&&!mouth){if(py<1109)return kerbAt(x,(py-1104)/ZP,5.f/ZP,7);return slab(x,z,FLAG,.60f,1.0f);}(void)rx;
  F gu=fabsf(px-(696+3*sinf(py/60)));if(gu<4.5f)return{gu<2?-.03f:.02f,gu<2?MASON:DRESS,58000+(int)(py/16)*2+(gu<2),false,gu<2?.6f:1.f};if(fabsf(py-1330)<3)return{-.02f,MASON,58900+(int)(px/22),false,.6f};
  static const F SP[3][4]={{52,1176,60,36},{1012,1366,70,34},{1236,1164,50,30}};for(auto&q:SP)if(px>=q[0]&&px<q[0]+q[2]&&py>=q[1]&&py<q[1]+q[3])return slab(x,z,MASON,.24f,.34f);
  g=cobble(x,z);F ms=min(fabsf(py-1146),fabsf(1420-py))/10+1.2f*(fbm(x*1.5f,z*1.5f));if(ms<.72f&&g.ao<.72f){g.m=MOSSM;}return g;}
 if(stumpAt(px,py,g))return g;
 if(px>=1040&&px<1152&&py>=694&&py<742){F e=min(min(px-1040,1152-px),min(py-694,742-py));if(e<4)return{.05f,TIMBER,59000+(e==py-694||e==742-py),false};F v=fr((py-698)/10.f);F pl=len(V{(fr((px-1040)/9.f)-.5f)*9,(v-.42f)*10,0});if(pl<3.6f+.8f*sinf(px))return{.06f,CROP,59100+(int)(px/9)*7+(int)(py/10),false};return{.05f*sinf(v*6.28f),DIRT,59050+(int)((py-698)/10),false};}
 bool road=py<=1124&&fabsf(px-roadX(py))<=44+4*(vn(py/9,3)-.5f)+3*sinf(py/23);bool lane=px>=roadX(py)&&px<=1010-6*vn(py/6,1)&&fabsf(py-666-sinf(px/50)*3)<=20+5*(vn(px/9,2)-.5f);F pY=556+sinf(px/45)*6+(650-px)*.05f;bool path=px>322&&px<roadX(py)&&fabsf(py-pY)<(4+vn(px/9,py/9)*4)*sqrtf(cl1((px-322)/40));
 if(road)return dirtAt(x,z,roadX(py));if(lane||path)return dirtAt(x,z,-1e9f);
 g=grassAt(x,z);if(py<256){F f=(256-py)/60;if(vn(px/18,py/12)+.5f*vn(px/6,py/5)<f){g.m=MOSSM;}}else if(fbm(x*.55f+5,z*.7f)>.66f)g.m=GRASS,g.h+=.03f*(fbm(x*7,z*7)-.5f);return g;}
int main(int c,char**v){int y0=atoi(v[1]),y1=atoi(v[2]);(void)c;const int C=12;std::vector<F> o((size_t)W*(y1-y0)*C);const V S=norm(V{-.62f,1.f,.50f});std::atomic<int> r{y0};std::vector<std::thread> T;for(int k=0;k<4;k++)T.emplace_back([&]{for(;;){int y=r++;if(y>=y1)break;for(int x=0;x<W;x++){F px=(x+.5f)/3,py=(y+.5f)/3;G_ g=at(px,py);const F e=.34f;F dx=0,dy=0;G_ a=at(px+e,py),b=at(px,py+e);if(a.face==g.face)dx=cl((a.h-g.h)/(e/AP),-1.6f,1.6f);if(b.face==g.face)dy=cl((b.h-g.h)/(g.face?e/32.2f:e/ZP),-1.6f,1.6f);V n=g.face?norm(V{-dx,dy,1}):norm(V{-dx,1,-dy});F*q=&o[((size_t)(y-y0)*W+x)*C];q[0]=px/AP;q[1]=0;q[2]=py/ZP;q[3]=n.x;q[4]=n.y;q[5]=n.z;q[6]=g.m;q[7]=g.id;q[8]=g.ao;q[9]=max(0.f,dot(n,S));q[11]=1;}}});for(auto&t:T)t.join();fwrite(o.data(),4,o.size(),stdout);}
