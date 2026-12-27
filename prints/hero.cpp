#include "acts.h"
#include "eng.h"
#include <map>
// ./hero <layer> [tag] : one thing the hero wears (or is), in every way they stand, cut out alone.
enum Ly{L_SKIN,L_HAIR,L_BEARD,L_TORSO,L_LEGS,L_HEAD,L_CLOAK,L_OFF,L_NECK,L_WRIST};
static bool gHelm=false;
static Ly layerOf(int m,int p){if(gHelm&&m==DARK&&p==145)return L_HEAD;
 if(p>=220)return L_WRIST;if(p>=210)return L_NECK;if(p>=200)return L_HEAD;
 if(p==199||(p>=101&&p<=109))return L_LEGS;if(p>=110&&p<=119)return L_TORSO;
 if(p>=120&&p<140)return m==S_SKIN||m==S_GLOVE?L_SKIN:L_TORSO;
 if(p>=170&&p<=178&&m!=S_HAIR&&m!=S_BEARD)return L_OFF;
 if(p==150||p==151||(p==152&&m==S_FIT))return L_CLOAK;
 if(m==S_HEAD||m==S_HTRIM||m==S_PLUME||m==S_CLOAK||m==S_TTRIM)return L_HEAD;
 if(p>=190)return L_BEARD;if(m==S_HAIR||m==S_BEARD||(m==S_FIT&&p>=180))return L_HAIR;
 return L_SKIN;}
static int gL=0;static bool gG=false;static bool pick(int m,int p){Ly l=layerOf(m,p);if(gG&&(m==S_GLOVE))l=L_TORSO;return l==gL;}
struct Def{Ly l;Look k;Arm a=A_NONE;bool gl=false;};
int main(int c,char**v){std::string who=v[1];int only=c>2?atoi(v[2]):-1;if(getenv("NT"))NT=atoi(getenv("NT"));
 Look B;B.cloak=0;B.beard=0;B.hair=BALD_;B.torso=TUNIC;B.head=BARE;
 std::map<std::string,Def> M;auto put=[&](std::string n,Ly l,std::function<void(Look&)> f){Def d;d.l=l;d.k=B;f(d.k);M[n]=d;};
 put("skin",L_SKIN,[](Look&){});
 const char*HN[11]={"short","long","braid","shaggy","bald","ponytail","topknot","curly","mohawk","bob","twin_braids"};
 for(int i=0;i<11;i++){put(std::string("hair-")+HN[i],L_HAIR,[=](Look&k){k.hair=i;});if(i!=BALD_&&i!=MOHAWK_)put(std::string("under-")+HN[i],L_HAIR,[=](Look&k){k.hair=i;k.head=SKULL;});}
 const char*BN[7]={"none","stubble","moustache","short_beard","full_beard","braided_beard","mutton_chops"};
 for(int i=1;i<7;i++)put(std::string("beard-")+BN[i],L_BEARD,[=](Look&k){k.beard=i;});
 struct TT_{const char*n;Torso t;bool tr;};for(auto t:{TT_{"tunic",TUNIC,0},TT_{"disc",DISC,0},TT_{"mail",MAILT,0},TT_{"jerkin",JERK,0},TT_{"coat",COATT,1},TT_{"studcoat",STUD,1},TT_{"plate",PLATET,1}})put(std::string("body-")+t.n,L_TORSO,[=](Look&k){k.torso=t.t;k.trim=t.tr;});
 M["body-plate"].gl=true;
 put("legs-plain",L_LEGS,[](Look&){});put("legs-greaves",L_LEGS,[](Look&k){k.greaves=true;});
 struct HT_{const char*n;Head h;};for(auto t:{HT_{"skull",SKULL},HT_{"nasal",NASAL},HT_{"hood",HOODH},HT_{"flaps",FLAPS},HT_{"broad",BROAD},HT_{"tricorn",TRI},HT_{"slouch",SLOUCH},HT_{"helm",HELM},HT_{"cowl",COWLH},HT_{"mush",MUSH}})put(std::string("head-")+t.n,L_HEAD,[=](Look&k){k.head=t.h;k.trim=true;});
 put("cloak",L_CLOAK,[](Look&k){k.cloak=1;});
 struct OT{const char*n;Off o;};for(auto t:{OT{"round",ROUND_},OT{"heater",HEATER_},OT{"kite",KITE_},OT{"scale",SCALE_},OT{"shell",SHELL_},OT{"spyglass",SPY_},OT{"quiver",QUIV_}})put(std::string("off-")+t.n,L_OFF,[=](Look&k){k.off=t.o;});
 const char*NN[5]={"shell","stone","tooth","amulet","briar"};for(int i=0;i<5;i++)put(std::string("neck-")+NN[i],L_NECK,[=](Look&k){k.neckl=i+1;});
 const char*WN[3]={"bracer","shells","bangle"};for(int i=0;i<3;i++)put(std::string("wrist-")+WN[i],L_WRIST,[=](Look&k){k.wrist=i+1;});
 std::map<std::string,Arm> AW={{"arm-short",A_SHORT},{"arm-sword",A_SWORD},{"arm-knight",A_KNIGHT},{"arm-cutlass",A_CUTLASS},{"arm-hatchet",A_HATCHET},{"arm-axe",A_AXE},{"arm-board",A_BOARD},{"arm-club",A_CLUB},{"arm-maul",A_MAUL},{"arm-anchor",A_ANCHOR},{"arm-bow1",A_BOW1},{"arm-bow2",A_BOW2},{"arm-bow3",A_BOW3},{"tools",A_GRAB}};
 if(who=="list"){for(auto&m:M)puts(m.first.c_str());for(auto&a:AW)puts(a.first.c_str());puts("shade");return 0;}
 bool tool=who=="tools",arm=AW.count(who),bow=arm&&(who.substr(0,7)=="arm-bow"),shade=who=="shade";
 if(!arm&&!shade&&!M.count(who)){fprintf(stderr,"no %s\n",who.c_str());return 1;}
 Def D=arm||shade?Def{L_SKIN,B}:M[who];gL=D.l;gG=D.gl;gHelm=who=="head-helm";Arm A=arm?AW[who]:A_NONE;
 bool shield=D.l==L_OFF&&D.k.off!=QUIV_,quiv=D.l==L_OFF&&D.k.off==QUIV_;
 auto shot=[&](int t,int i,F yaw,int d){
  if(only>=0&&t!=only)return;bool work=t>=T_WOOD&&t<=T_ROW,up=t==T_BUST;
  if(tool!=work&&(arm||shield))return;if(shield&&(t==T_SHOOT||t==T_MSHOOT))return;if(up&&(arm||shield||shade||D.l==L_LEGS))return;if(shade&&t==T_FULL)return;
  if(arm&&!tool&&(bow?(t==T_STRIKE||t==T_MSTRIKE):(t==T_SHOOT||t==T_MSHOOT)))return;(void)quiv;
  Held H0=held(t,i);HP h=H0.h;gTrail=h.trail;gPh=h.ph;Look k=D.k;Arm a=A;
  if(tool){static const Arm TA[11]={A_AXE,A_ROD,A_PICK,A_NONE,A_SPOON,A_HAMMER,A_NEEDLE,A_KNIFE,A_VIAL,A_NONE,A_OAR};a=TA[t-T_WOOD];if(a==A_NONE)return;}
  V sh=h.q.haL+V{.05,.06,.03};
  Fr3 f3=bow?frame3(H0.bh,H0.bx,cross(H0.bx,H0.bf)):frame3(h.q.haR,h.sd,h.sn);V str=bow?H0.str:h.q.haL;bool dr=H0.drawn;
  Fn full=[=](V p){PKP=nullptr;V l=ry(p,-yaw);H o=person(l,h.q,k,h.wind,sh,h.shn);if(a!=A_NONE){H w=arms(l,a,f3,str,dr);if(w.d<o.d)o=w;}return o;};
  Fn part=[=](V p){V l=ry(p,-yaw);if(a!=A_NONE){PKP=nullptr;return arms(l,a,f3,str,dr);}PKP=pick;H o=person(l,h.q,k,h.wind,sh,h.shn);PKP=nullptr;return o;};
  V bc={0,.95,0};F br=1.35f;if(a!=A_NONE){br=t==T_FISH?2.3f:bow?1.95f:1.9f;}
  tilt(.78f);PX=136;
  if(t==T_BUST){tilt(.10f);PX=640;bc={0,1.52,.05};br=.52f;}
  if(t==T_FULL){tilt(.26f);PX=400;}
  if(shade){Look w=B;w.cloak=0;Fn g=[=](V p){PKP=nullptr;return person(ry(p,-yaw),h.q,w,h.wind,sh,h.shn);};Fn none=[=](V p){H o=g(p);return o;};render({none,nullptr,bc,br,1.05f,true,t,d,i});return;}
  Job j{part,nullptr,bc,br,.01f,false,t,d,i};j.g=full;render(j);};
 auto dirs=[&](int t,int n){for(int d:{0,2,4})for(int i=0;i<n;i++)shot(t,i,d*PI/4,d);};auto menu=[&](int t){for(int i=0;i<4;i++)shot(t,i,MENU,9);};
 dirs(T_IDLE,4);dirs(T_WALK,8);dirs(T_STRIKE,4);dirs(T_SHOOT,4);menu(T_MIDLE);menu(T_MSTRIKE);menu(T_MSHOOT);for(int t=T_WOOD;t<=T_ROW;t++)menu(t);shot(T_BUST,0,.42f,9);shot(T_FULL,0,.38f,9);}
