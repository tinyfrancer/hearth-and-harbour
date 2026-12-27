#pragma once
#include "poses.h"
static const F PI=3.14159265f;
static void refit(Pose&q){fit(q,{.12,0,1},{-.12,0,1},{.6,-.6,-.4},{-.7,-.4,-.6});}
// The hero's sets, by tag. A bow is the only thing that changes how the arms are held.
enum Tag{T_IDLE,T_WALK,T_STRIKE,T_SHOOT,T_MIDLE,T_MSTRIKE,T_MSHOOT,T_WOOD,T_FISH,T_MINE,T_FORAGE,T_COOK,T_SMITH,T_CRAFT,T_FLETCH,T_ALCH,T_THIEVE,T_ROW,T_BUST=20,T_FULL=21};
static const F MENU=1.05f;
struct Held{HP h;V bh,bx,bf,str;bool drawn=false;};
static Held held(int t,int i){gLeg=.40f;Held r;HP&h=r.h;Pose&q=h.q;r.str={0,0,0};r.bx={-.18,.95,.22};r.bf={.55,-.10,.80};
 auto bowat=[&]{r.bh=q.haL+V{0,.02,.05};};
 // on the shore nobody crouches: they stand and stroll
 auto easy=[&](F b){gLeg=.380f;h=heroPose("stand",0,4);q=stand();move(q,{0,.03f,0});q.chest.y+=.007f*b;q.head.y+=.005f*b;q.neck.y+=.006f*b;q.shL.y+=.006f*b;q.shR.y+=.006f*b;q.headYaw=0;q.footL={.15,.05,.07};q.footR={-.16,.05,-.03};q.haL={.37f,.97f+.006f*b,.20f};q.haR={-.38f,.90f+.006f*b,.12f};h.sd={-.12,-.34,.93};h.sn={1,.2,.1};h.shn={.62,.10,.80};h.wind=.02f*b;h.trail=.04f;};
 if(t==T_IDLE||t==T_MIDLE){easy(sinf(i*1.57f));refit(q);bowat();return r;}
 if(t==T_WALK){F ph=i*.7854f;easy(0);legs(q,ph,.27f,.13f);move(q,{0,-.010f+.022f*cosf(2*ph+.6f),0});lean(q,.03f,-.05f*cosf(ph));q.haL={.37f,.93f,.12f-.15f*cosf(ph)};q.haR={-.38f,.90f,.08f+.17f*cosf(ph)};h.sd={-.10,-.40,.90};h.shn={.80,.1,.60};h.trail=.18f;h.wind=.05f*sinf(ph);h.ph=ph;refit(q);r.bx={.05,.62,.78};r.bf={.35,-.70,.60};bowat();return r;}
 if(t==T_STRIKE||t==T_MSTRIKE){h=heroPose("swing",i,4);bowat();return r;}
 if(t==T_SHOOT||t==T_MSHOOT){h=heroPose("idle",0,4);q.footL={.12,.05,.30};q.footR={-.20,.05,-.24};lean(q,i==2?-.02f:.02f,.13f);q.haL={.10,1.40,.62};r.bx={.16,.98,.0};r.bf={-.02,0,1};
  if(i==0){q.haR={-.08,1.38,.40};q.haL={.14,1.32,.56};}else if(i==1){q.haR={-.20,1.42,.0};r.drawn=true;}else if(i==2)q.haR={-.40,1.46,-.22};else{q.haR={-.36,1.18,.10};q.haL={.20,1.24,.50};}
  h.trail=i==2?.22f:.08f;h.wind=i==2?-.10f:0;h.ph=i;refit(q);bowat();r.str=q.haR+V{.05,.02,.05};return r;}
 if(t==T_BUST){h=heroPose("stand",0,4);q.headYaw=-.10f;q.haL={.34f,.86f,.10f};q.haR={-.36f,.86f,.08f};refit(q);bowat();return r;}
 if(t==T_FULL){easy(0);q.footL={.17,.05,.12};q.footR={-.18,.05,-.03};q.haR={-.47f,.93f,.16f};h.sd={-.30,-.52,.72};h.sn={1,-.2,.2};q.haL={.42f,1.02f,.28f};h.shn={.30,.12,1};h.wind=.10f;h.trail=.10f;refit(q);r.bx={-.12,.98,.10};r.bf={.75,.05,.62};bowat();return r;}
 // at work: four frames, the third is where it lands
 easy(0);F ph=i*1.5708f,b=sinf(ph);h.shn={.8,.1,.6};
 auto two=[&](F gap){V x=norm(h.sd);q.haL=q.haR+x*gap;};
 if(t==T_WOOD||t==T_MINE||t==T_SMITH){static const V HA[4]={{-.30,1.50,-.02},{-.20,1.56,.26},{-.04,1.02,.60},{-.14,1.12,.46}};static const V SD[4]={{-.20,.62,-.76},{-.05,.94,.10},{.10,-.10,.98},{.05,.30,.92}};static const F LZ[4]={-.03f,.03f,.17f,.10f};
  q.footL={.18,.05,.24};q.footR={-.20,.05,-.22};lean(q,LZ[i],i<2?.07f:-.08f);move(q,{0,i==2?-.05f:0,0});q.haR=HA[i];h.sd=SD[i];h.sn={1,0,0};if(t==T_WOOD){static const V S2[4]={{-.62,.50,-.55},{-.45,.52,.66},{.62,.02,.80},{.30,.20,.90}};h.sd=S2[i];h.sn={.3,1,0};if(i==2)q.haR={-.10,1.06,.56};}
  if(t==T_SMITH){static const V S3[4]={{-.15,.70,-.62},{-.05,.98,.10},{.02,-.02,1},{.02,.42,.90}};h.sd=S3[i];q.haR=i==0?V{-.34,1.46,.04}:i==1?V{-.28,1.50,.26}:i==2?V{-.14,1.06,.50}:V{-.20,1.24,.42};q.haL={.20,.98,.56};}else two(.24f);h.trail=i==2?.25f:.08f;}
 else if(t==T_FISH){q.footL={.17,.05,.16};q.footR={-.18,.05,-.12};lean(q,.02f,0);q.haR={-.10f,1.02f+.012f*b,.40f};h.sd={.02f,.52f+.05f*b,.86f};h.sn={1,0,0};two(.26f);}
 else if(t==T_FORAGE){move(q,{0,-.36f,-.05f});lean(q,.30f+.05f*b,-.05f);q.footL={.20,.05,.26};q.footR={-.18,.09,-.40};q.haR={-.08f,.50f+.10f*(i==3)-.06f*(i==2),.62f};h.sd={.1,-.3,.9};h.sn={1,0,0};q.haL={.30f,.56f,.34f};q.head.y-=.03f;h.trail=.06f;}
 else if(t==T_COOK){lean(q,.08f,0);q.haR={-.10f+.08f*cosf(ph),1.10f,.46f+.06f*b};h.sd={.06f*cosf(ph),-.80f,.55f+.10f*b};h.sn={1,0,0};q.haL={.34,.98,.20};}
 else if(t==T_CRAFT){lean(q,.05f,0);q.haL={.12f,1.08f,.38f};q.haR={-.12f-.07f*(i%2),1.12f+.10f*(i==1)+.03f*(i==2),.38f};h.sd={.6,.2,.4};h.sn={0,1,0};}
 else if(t==T_FLETCH){lean(q,.05f,0);q.haL={.20f,.98f,.40f};static const F K[4]={.0f,.10f,.22f,.12f};q.haR={-.14f+K[i],1.10f-.3f*K[i],.40f};h.sd={.30,-.30,.90};h.sn={0,1,.3};}
 else if(t==T_ALCH){q.haL={.20f,1.02f,.40f};q.haR={-.06f,1.28f+.03f*(i==2)+.015f*b,.40f};h.sd={.72f,i==2?-.45f:i==3?-.28f:.05f,.1f};h.sn={0,0,1};lean(q,.03f,0);}
 else if(t==T_THIEVE){move(q,{0,-.14f+.01f*b,0});lean(q,.18f+(i==2?.06f:0),-.08f);q.footL={.17,.05,.30};q.footR={-.17,.07,-.30};q.haR={-.06f,1.0f,i==2?.72f:i==1?.60f:.46f};h.sd={0,-.3,1};q.haL={.36,1.06,.02};}
 else if(t==T_ROW){static const F Z[4]={.62f,.56f,.30f,.36f},Y[4]={.92f,1.06f,1.04f,.88f},L[4]={.22f,.10f,-.10f,.02f};move(q,{0,-.40f,-.05f});lean(q,L[i],0);q.footL={.15,.12,.46};q.footR={-.15,.12,.46};q.haR={-.20f,Y[i]-.18f,Z[i]};q.haL={.20f,Y[i]-.18f,Z[i]};h.sd={-.90f,i==1||i==2?-.10f:-.34f,.25f-.35f*(i==0)+.35f*(i==2)};h.sn={0,1,0};}
 refit(q);bowat();return r;}
