#include "acts.h"
#include "beasts2.h"
#include "eng.h"
#include <map>
// ./folk <who> [tag] : townsfolk (idle, stroll, face), what lives in the caves (side on), and every other face.
enum{E_IDLE=0,E_WALK=1,E_WIND=2,E_STRIKE=3,E_HURT=4,E_FALL=5,E_X1=6,E_X2=7,E_FACE=20};
struct P_{Look k;Arm a=A_NONE;F S=1;int eyes=0,mouth=0,ear=0,prop=0;const char*pose="";};
// what they have about them, for the likeness
static void props(H&o,V p,const Pose&q,int k){V c=q.chest;
 if(k==1){V a=c+V{.40,.36,.10};U(o,cap(p,a+V{0,.12,0},a,.006),S_STRING,230);V f=p-(a+V{0,-.14,0});F d=ell(f,{0,0,0},{.058,.135,.040});U(o,d,S_BLADE,231);U(o,max(ell(f,{0,-.165,0},{.075,.045,.014}),-1.f),S_BLADE,232);U(o,sph(f,{.018,.085,.036},.012),DARK,233);}
 else if(k==2){for(int i=0;i<6;i++)U(o,cyl(p,c+V{.36f+.008f*(i%2),-.10f+.040f*i,.20},.085,.017,.006),S_FIT,230+i%2);for(int i=0;i<3;i++)U(o,cyl(p,c+V{.24f+.006f*(i%2),-.10f+.040f*i,.30},.080,.017,.006),S_FIT,232+i%2);}
 else if(k==3){for(int i=0;i<4;i++)U(o,box(p,c+V{.37f+.02f*(i%2),-.06f+.066f*i,.18},{.13,.028,.09},.010),i%2?S_OFF:S_OFF2,230+i%2);}
 else if(k==4){V b=c+V{.33,-.02,.24};U(o,box(p,b,{.16,.11,.10},.02),S_HAFT,230);for(int s=-1;s<=1;s+=2)U(o,box(p,b+V{s*.10f,0,0},{.018,.118,.108},.01),S_BLADE,231);U(o,box(p,b+V{0,.02,.10},{.030,.038,.012},.006),S_FIT,232);U(o,sph(p,b+V{0,.02,.115},.010),DARK,233);}
 else if(k==5){U(o,cap(p,c+V{.36,-.5,.16},c+V{.36,.30,.16},.016),DARK,230);U(o,sph(p,c+V{.36,.34,.16},.045),S_FIT,231);}
 else if(k==6){for(int i=0;i<4;i++){V a=q.head+V{.24f,.05f-.0f*i,.02f+.05f*i-.08f};U(o,cap(p,a,a+V{.02f*sinf(i*2.f),-.20f-.05f*(i%2),.02},.016,.012),i==0?RED:i==1?S_GEM:i==2?GOLD:S_PLUME,230+i);}for(int i=0;i<3;i++)U(o,box(p,c+V{(i-1)*.15f,-.02f-.05f*(i%2),.185f-.05f*fabsf(i-1.f)},{.045,.05,.02},.01),i==0?S_GEM:i==1?RED:GOLD,234+i);}
 else if(k==7){V b=c+V{.33,-.04,.20};U(o,smin(ell(p,b,{.13,.13,.11}),cyl(p,b+V{0,.11,0},.085,.03,.02),.05),S_SLEEVE,230);U(o,ell(p,b+V{0,.145,0},{.078,.05,.075}),S_GEM,231);}
 else if(k==8){V a=q.head+V{-.15,.02,.02};U(o,cap(p,a+V{.01,-.02,.10},a+V{-.05,.22,-.16},.007),S_TOOTH,230);U(o,ell(rx(p-(a+V{-.04,.17,-.12}),.6f),{0,0,0},{.010,.10,.032}),S_TOOTH,231);}
 else if(k==9){V b=mix(q.haL,q.haR,.5f)+V{0,.06,.10};U(o,cyl(p,b,.115f,.135f,.03f)+0.f,S_HAFT,230);for(int s=-1;s<=1;s+=2)U(o,cyl(p,b+V{0,s*.085f,0},.124,.014,.004),S_BLADE,231);U(o,smin(cap(p,b+V{0,.13,0},b+V{.02,.20,.01},.010),cap(p,b+V{.02,.20,.01},b+V{.06,.24,.03},.010),.01),S_STRING,232);U(o,sph(p,b+V{.066,.25,.034},.026),FIRE,233);}
 else if(k==10){V a=q.haR+V{0,.0,.04};U(o,cap(p,a+V{0,-.9,0},a+V{.02,.80,0},.018),S_HAFT,230);U(o,cap(p,a+V{.02,.80,0},a+V{.02,.95,0},.030,.004),S_BLADE,231);}
 else if(k==11){for(int i=0;i<4;i++)U(o,cap(p,q.head+V{(i-1.5f)*.05f,-.12,.17},q.head+V{(i-1.5f)*.065f,-.30f+.05f*(i%2),.20},.014,.006),S_EXTRA,230+i);}
 else if(k==12){V b=c+V{-.02,-.02,.0};for(int i=0;i<4;i++)U(o,max(fabsf(ell(p,b,{.236,.286,.176}))-.006f,fabsf(p.y-b.y-.16f+.10f*i)-.018f),S_TTRIM,234+i%2);}}
int main(int c,char**v){std::string who=v[1];int only=c>2?atoi(v[2]):-1;if(getenv("NT"))NT=atoi(getenv("NT"));
 auto L=[](Head h,Torso t,int hair,int beard,bool mask=false,bool trim=true,int cloak=0){Look k;k.head=h;k.torso=t;k.hair=hair;k.beard=beard;k.mask=mask;k.trim=trim;k.cloak=cloak;return k;};
 std::map<std::string,P_> M={
  {"smith",{L(BARE,APRONT,BALD_,4),A_HAMMER}},{"trader",{L(BANDANA,ROBET,BRAID_,0),A_NONE,1,0,2}},{"pirate",{L(TRI,COATT,SHORT_,3),A_CUTLASS,1,2,0,1}},{"alewife",{L(BARE,ROBET,KNOT_,0),A_NONE,1,1,1}},
  {"market",{L(STRAW,ROBET,BRAID_,0),A_NONE,1,0,2}},{"docker",{L(FLATC,JERK,SHORT_,3),A_NONE}},{"elder",{L(BARE,ROBET,BALD_,4),A_STAFF1,.97,5}},{"ferryman",{L(SOU,COATT,SHORT_,3),A_NONE,1,2,0,0,10}},
  {"footpad",{L(HOODH,COATT,SHORT_,0,true),A_CLUB}},{"smuggler",{L(KNIT,COATT,SHORT_,4),A_CUTLASS}},{"brigand",{L(BARE,STUD,SHORT_,0,true),A_AXE}},
  {"deckhand",{L(BANDANA,TUNIC,SHORT_,1,false,false),A_CUTLASS,1,0,3,1,12}},{"powder_monkey",{L(BARE,TUNIC,BALD_,0,false,false),A_NONE,.80,0,3,0,9}},{"brinebeard",{L(TRI,COATT,SHORT_,5),A_ANCHOR,1.50,5,0,0,11}},{"cap_guard",{L(MUSH,STUD,BALD_,0),A_GAFF,.95,5}},
  {"steal_fisherman",{L(BROAD,TUNIC,SHORT_,1),A_NONE,1,1,4}},{"steal_fish_stall",{L(BANDANA,TUNIC,BOB_,0),A_NONE,1,0,0,1,1}},{"steal_sailor",{L(KNIT,TUNIC,SHORT_,3),A_NONE,1,0,4,1,12}},{"steal_pedlar",{L(BROAD,COATT,SHORT_,0),A_NONE,1,0,2,0,6}},{"steal_strongbox",{L(BARE,COATT,SHORT_,0),A_NONE,1,3,0,0,8}},
  {"steal_spice_merchant",{L(TURB,ROBET,SHORT_,2),A_NONE,1,1,1,0,7}},{"steal_customs_house",{L(BARE,COATT,SHORT_,0),A_NONE,1,3,4,0,3}},{"steal_noble",{L(WIG,COATT,BALD_,0),A_NONE,1,5,0,0,5}},{"steal_guild_coffer",{L(BOWL,COATT,SHORT_,1),A_NONE,1,1,4,0,4}},{"steal_counting_house",{L(BARE,COATT,BALD_,6),A_NONE,1,4,0,0,2}}};
 {P_ g={L(BARE,JERK,0,0),A_BOW1};g.k.kind=1;g.S=.86f;M["goblin_poacher"]=g;g={L(SKULL,STUD,0,0),A_AXE};g.k.kind=1;g.k.trim=true;g.S=1.08f;M["hobgoblin"]=g;g={L(BARE,ROBET,1,0),A_STAFF1};g.k.kind=2;g.k.trim=true;M["briar_hag"]=g;}
 struct B_{int m;F S;V c;F r,yaw;};// a creature: which model, how big, and where its likeness is taken
 std::map<std::string,B_> Q={{"dock_rat",{1,1.0,{0,.27,.34},.33,.52}},{"sand_crab",{2,.92,{0,.36,.14},.60,.16}},{"giant_crab",{2,1.62,{0,.36,.14},.60,.16}},{"grey_wolf",{10,1,{0,.84,.52},.36,.62}},{"dire_wolf",{11,1.3,{0,.86,.54},.38,.90}},{"bramble_boar",{12,1.05,{0,.50,.50},.40,.50}},{"black_bear",{13,1.2,{0,.70,.56},.44,.42}},{"bramble_hound",{14,1.12,{0,.84,.52},.38,.90}},
  {"bramble_wyrm",{15,1.1,{.02,.74,.12},.62,.55}},{"thieving_gull",{16,1,{0,.52,.14},.34,.80}},{"ships_parrot",{17,1,{0,.50,.06},.36,.75}},{"lantern_moth",{18,1.1,{0,.80,.0},.50,.32}},{"spore_puff",{19,1.12,{0,.24,0},.34,.40}},{"old_snapper",{20,1.55,{0,.40,.50},.50,.60}},{"marsh_troll",{30,1.22,{0,1.52,.10},.44,.42}},{"hill_ogre",{31,1.5,{0,1.52,.10},.42,.42}},{"moss_golem",{32,1.32,{0,1.52,.08},.46,.38}},{"badger_king",{33,1.35,{0,1.56,.10},.42,.40}}};
 if(who=="list"){for(auto&a:M)puts(a.first.c_str());for(auto&a:Q)puts(a.first.c_str());return 0;}
 const F SIDE=1.12f;bool town=who=="smith"||who=="trader"||who=="pirate"||who=="alewife"||who=="market"||who=="docker"||who=="elder"||who=="ferryman";
 struct Shot{int t,i,n,d;F yaw;};std::vector<Shot> S;if(town){for(int d:{0,2,4}){for(int i=0;i<4;i++)S.push_back({E_IDLE,i,4,d,d*PI/4});if(who=="market"||who=="elder"||who=="docker")for(int i=0;i<8;i++)S.push_back({E_WALK,i,8,d,d*PI/4});}}
 static const char*CAVE[]={"dock_rat","sand_crab","giant_crab","smuggler","deckhand","powder_monkey","ships_parrot","brinebeard","old_snapper","spore_puff","cap_guard","bramble_hound","lantern_moth","badger_king"};
 for(auto n:CAVE)if(who==n){for(int i=0;i<4;i++)S.push_back({E_IDLE,i,4,2,SIDE});for(int i=0;i<8;i++)S.push_back({E_WALK,i,8,2,SIDE});for(int i=0;i<2;i++)S.push_back({E_WIND,i,2,2,SIDE});for(int i=0;i<3;i++)S.push_back({E_STRIKE,i,3,2,SIDE});S.push_back({E_HURT,0,1,2,SIDE});for(int i=0;i<3;i++)S.push_back({E_FALL,i,3,2,SIDE});if(who=="brinebeard"||who=="badger_king"){for(int i=0;i<2;i++)S.push_back({E_X1,i,2,2,SIDE});for(int i=0;i<2;i++)S.push_back({E_X2,i,2,2,SIDE});}}
 S.push_back({E_FACE,0,1,9,0});
 for(auto s:S){if(only>=0&&s.t!=only)continue;bool face=s.t==E_FACE;Fn f;V bc,fc;F br,fr=.5f,sc=1;int t=s.t,i=s.i;F ph=(F)s.i/s.n*2*PI,yaw=s.yaw;F shr=1.05f;
  if(M.count(who)){P_ d=M[who];{static const char*F_[]={"trader","alewife","market","steal_fish_stall"};gFem=0;for(auto n:F_)if(who==n)gFem=1;static const char*A_[]={"footpad","smuggler","brigand","deckhand","brinebeard","cap_guard","pirate"};gBrow=2;for(auto n:A_)if(who==n)gBrow=1;}gEyes=d.eyes;gMouth=d.mouth;gEar=d.ear;F Z=sc=d.S;Look k=d.k;if(face)yaw=.36f;
   Held H0=held(t==E_WALK?T_WALK:t==E_IDLE?T_IDLE:face?T_BUST:T_IDLE,t==E_WALK?i:i%4);HP h=H0.h;Pose&q=h.q;gLeg=.40f;
   if(town&&t==E_IDLE){if(who=="alewife"||who=="trader"||who=="market"){q.haL={.15f,1.04f,.24f};q.haR={-.15f,1.03f,.25f};}if(who=="elder"){q.haR={-.34f,1.06f,.24f};h.sd={0,1,.04};}if(who=="smith"){q.haR={-.40,.92,.14};h.sd={-.1,-.80,.35};}if(who=="ferryman"){q.haR={-.40,1.12,.20};}if(who=="docker"){q.haL={.27f,.98f,.12f};q.haR={-.27f,.98f,.12f};}if(who=="pirate"){q.haL={.25f,.98f,.10f};}}
   if(who=="elder"&&(t==E_WALK||face)){q.haR={-.36f,1.08f,.26f};h.sd={0,1,.05};}if(who=="ferryman"&&face)q.haR={-.36,1.10,.18};
   if(face&&!town){q.haR={-.40,1.10,.24};h.sd={-.10,1,.06};h.sn={.9,0,.4};q.haL={.30,.90,.2};}
   if(who=="powder_monkey"){q.haL={.13f,1.06f,.30f};q.haR={-.13f,1.06f,.30f};}
   if(t==E_WIND){h=held(T_STRIKE,0).h;if(i)lean(h.q,-.04f,.03f);}if(t==E_STRIKE)h=held(T_STRIKE,i+1).h;if(t==E_HURT)h=heroPose("hurt",0,1);if(t==E_FALL)h=heroPose("dead",i>0?1:0,2);
   if(t==E_FALL&&i==1){h.roll*=.55f;h.lift=.10f;}
   if(who=="powder_monkey"&&(t==E_WIND||t==E_STRIKE)){Pose&z=h.q;if(t==E_WIND){z.haL={.14,1.66,-.02};z.haR={-.14,1.66,-.02};}else if(i==0){z.haL={.14,1.50,.42};z.haR={-.14,1.50,.42};}else{z.haL={.16,1.02,.50};z.haR={-.16,1.02,.50};}}
   if(who=="cap_guard"&&t!=E_FALL&&!face){if(t==E_WIND){h.q.haR={-.36,1.24,-.16};h.sd={.08,.05,1};}else if(t==E_STRIKE){h.q.haR=i==0?V{-.18,1.16,.52}:i==1?V{-.14,1.12,.62}:V{-.26,1.10,.36};h.sd={.03,-.05,1};}else{h.sd={.0,1,.10};h.q.haR={-.40,1.05,.22};}}
   if(who=="brinebeard"){if(t==E_X1){h=held(T_STRIKE,0).h;h.q.haR={-.30,1.92,.02};h.sd={-.1,.90,-.40};h.q.haL={.36,1.70,.10};lean(h.q,-.08f,0);}if(t==E_X2){h=heroPose("crush",i+1,3);}}
   refit(h.q);if(t==E_FALL||t==E_HURT)(void)0;
   Arm A=d.a;int pr=d.prop;if(who=="goblin_poacher"){H0=held(face?T_BUST:t==E_WALK?T_WALK:T_IDLE,0);h.q.haL={.36,1.12,.26};refit(h.q);H0.bh=h.q.haL+V{0,.02,.05};H0.bx={-.10,.98,.10};H0.bf={.6,0,.8};}
   Fr3 f3=who=="goblin_poacher"?frame3(H0.bh,H0.bx,cross(H0.bx,H0.bf)):frame3(h.q.haR,h.sd,h.sn);gTrail=h.trail;gPh=h.ph;
   f=[=](V p){V l=ry(p*(1/Z),-yaw);if(h.roll!=0){l=l-V{0,h.lift,0};l.z-=.8f;l=rx(l,-h.roll);}H o=person(l,h.q,k,h.wind,{0,0,0},{0,0,1});if(A!=A_NONE){H w=arms(l,A,f3,{0,0,0},false);if(w.d<o.d)o=w;}if(pr&&(pr>=9||face))props(o,pr<9&&pr!=8&&pr!=6?l-V{-.12,.15,.05}:pr==6?l-V{-.05,.06,.02}:pr==9&&face?l-V{0,.10,0}:l,h.q,pr);o.d*=Z;return o;};
   bc=V{0,.95,0}*Z;br=(A==A_ANCHOR||A==A_GAFF||who=="elder"||who=="ferryman"||who=="briar_hag"?2.1f:A!=A_NONE?1.8f:1.40f)*Z;if(h.roll!=0)br=2.4f*Z;fc=V{0,1.545f,.03f}*Z;fr=.40f*Z;if(k.kind==1)fr=.46f*Z;if(who=="briar_hag"||who=="cap_guard"||pr==9)fr=.45f*Z;if(k.kind==1){fc.y-=.0f;}shr=1.05f*Z;}
  else{B_ d=Q[who];F Z=sc=d.S;if(face)yaw=d.yaw;BP b;b.ph=ph;if(t==E_WALK)b.run=1;if(t==E_IDLE)b.claw=.12f;if(t==E_WIND){b.crouch=1;b.claw=1;b.gape=.3f;}if(t==E_STRIKE){b.gape=i==2?.3f:1;b.claw=i==0?.7f:.2f;b.leap=i==0?.6f:i==1?1.f:.3f;}if(t==E_HURT){b.crouch=.7f;b.gape=.5f;b.limp=.2f;}if(t==E_FALL){b.limp=1;b.flip=i==0?.35f:1;}if(face){b.gape=d.m>=10&&d.m<=15&&d.m!=13?.45f:d.m==17?.3f:d.m==16?.35f:0;b.claw=d.m==2?.85f:0;b.ph=.6f;}
   int m=d.m;if((m==16||m==17)&&t==E_IDLE)b.claw=0;if((m==16||m==17)&&t==E_WALK){b.claw=.5f+.5f*sinf(ph);b.leap=.5f;}if(m==1&&t==E_STRIKE)b.claw=0;if(m==20&&t==E_IDLE)b.claw=0;
   if(m>=30){HP h=heroPose(t==E_WALK?"walk":t==E_HURT?"hurt":t==E_FALL?"dead":t==E_STRIKE?"crush":t==E_WIND?"raise":"idle",t==E_WALK?i:t==E_FALL?(i?1:0):t==E_STRIKE?min(i+1,2):0,t==E_WALK?8:2);Pose&q=h.q;F br_=sinf(ph);
    if(t==E_IDLE||t==E_WALK||face){q.haL={.52f,.86f+.01f*br_,.16f};q.haR={-.52f,.88f+.01f*br_,.18f};if(t==E_WALK){q.haL.z-=.20f*cosf(ph);q.haR.z+=.20f*cosf(ph);}}q.shL.x=.34f;q.shR.x=-.34f;if(m==33&&!face&&t<=1){q.haR={-.50,1.05,.26};h.sd={0,1,.05};}
    if(t==E_WIND){q.haL={.40,1.74,.05};q.haR={-.40,1.76,.02};}if(t==E_STRIKE){q.haL={.20f,i==0?1.20f:.62f,.62f};q.haR={-.20f,i==0?1.20f:.62f,.64f};}if(t==E_X1){q.haL={.62,1.50,.12};q.haR={-.62,1.52,.12};q.head.y+=.03f;}if(t==E_X2){move(q,{0,-.30f,0});lean(q,.25f,0);q.haL={.26,.40,.50};q.haR={-.26,.42,.52};}
    if(t==E_FALL&&i==1){h.roll*=.55f;h.lift=.1f;}refit(q);Arm A=m==31?A_CLUB:m==33&&t<=1?A_STAFF3:A_NONE;if(m==31){h.sd={-.1,.75,.65};}Fr3 f3=frame3(q.haR+V{0,0,.03},h.sd,{1,0,.2});
    f=[=](V p){V l=ry(p*(1/Z),-yaw);if(h.roll!=0){l=l-V{0,h.lift,0};l.z-=.8f;l=rx(l,-h.roll);}H o=brute(l,h.q,m-30,h.wind);if(A!=A_NONE&&!face){H w=arms(l,A,f3,{0,0,0},false);if(w.d<o.d)o=w;}o.d*=Z*.92f;return o;};bc=V{0,.95,0}*Z;br=(h.roll!=0?2.4f:A!=A_NONE?2.1f:1.55f)*Z;shr=1.15f*Z;}
   else{f=[=](V p){V l=ry(p*(1/Z),-yaw);H o=m==1?rat(l,b,false):m==2?crab(l,b,false):m==10?quad(l,b,QWOLF):m==11?quad(l,b,QDIRE):m==12?quad(l,b,QBOAR):m==13?quad(l,b,QBEAR):m==14?quad(l,b,QHOUND):m==15?wyrm(l,b):m==16?bird(l,b,false):m==17?bird(l,b,true):m==18?moth(l,b):m==19?puff(l,b):snapper(l,b);o.d*=Z*.92f;return o;};
    bc=V{0,m==18?.75f:.45f,0}*Z;br=(m==20?1.25f:m==15?1.3f:m==18?1.15f:m>=10&&m<=14?1.25f:1.05f)*Z;shr=(m==16||m==17||m==19?.42f:m==18?.40f:.85f)*Z;}
   fc=ry(d.c,yaw)*Z;fr=d.r*Z;}
  if(!face){tilt(.78f);PX=136;KW=max(1.f,sc);render({f,nullptr,bc,br,shr,true,t,s.d,i});}
  else{tilt(who=="sand_crab"||who=="giant_crab"?.42f:.13f);PX=216/fr;KW=max(.6f,fr/.52f);Fn g=[=](V p){return f(p+fc);};render({g,nullptr,V{0,0,0},fr*1.75f,.01f,false,t,9,0,fc.y});}}}
