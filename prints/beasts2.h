#pragma once
#include "beasts.h"
// ---- four legs: wolf, boar, bear, and the one made of brambles
struct Qd{F len,ht,tk,hr,sn;int kind;F mane;};
static const Qd QWOLF={.62,.60,.170,.118,.22,0,.6},QDIRE={.66,.62,.205,.138,.25,0,1.f},QBOAR={.56,.46,.230,.150,.17,1,.8},QBEAR={.70,.56,.275,.165,.13,2,0},QHOUND={.64,.62,.160,.128,.25,3,.7};
static H quad(V p,const BP&b,const Qd&k){H o{1e9,0,0};if(b.flip>0){p=p-V{0,k.tk+.02f,0};p=rz(p,1.45f*b.flip);p=p+V{0,k.ht*.75f,0};}
 F tk=k.tk;bool W=k.kind==0||k.kind==3;F bob=.018f*sinf(b.ph*2)*b.run+b.leap*.14f;F low=b.crouch*.12f+b.limp*.14f;
 V ru={0,k.ht+bob-b.limp*.10f,-k.len*.5f},ch={0,k.ht+.02f+bob-low,k.len*.34f+b.leap*.08f};
 F d=ell(p,ru,{tk*.86f,tk*(W?.95f:1.f),tk*1.25f});d=smin(d,ell(p,ch,{tk,tk*(W?1.25f:1.12f),tk*1.2f}),.12f);d=smin(d,cap(p,ru,ch,tk*(W?.70f:.95f)),.10f);F bod=d;
 if(k.kind==3)d+=.014f*sinf(p.z*34+p.x*18+p.y*12);else d+=.006f*sinf(p.z*44+p.y*24)*cl1((p.y-k.ht+.05f)*9);U(o,d*.8f,S_TORSO,101);if(k.kind!=3)U(o,max(bod-.004f,p.y-(ru.y-tk*.55f+ (p.z+.3f)*(ch.y-ru.y))),S_BELLY,102);
 // where the head goes
 V hd=ch+(W?V{0,.24f-.20f*b.crouch-.22f*b.limp,tk+.17f}:k.kind==1?V{0,-.01f-.05f*b.crouch-.10f*b.limp,tk+.15f}:V{0,.12f-.10f*b.crouch-.16f*b.limp,tk+.14f});
 U(o,smin(cap(p,ch+V{0,.05,.02},hd+V{0,-.02,-.05},tk*(W?.80f:.90f),k.hr*.86f),bod+.02f,.05f),S_TORSO,103);
 // ruff and ridge
 int n=k.kind==1?9:10;if(k.mane>0)for(int i=0;i<n;i++){F t=(F)i/(n-1);V a=mix(ru+V{0,tk*.7f,-.05f},hd+V{0,k.hr*.6f,-.08f},t);V e=a+V{((i%2)*2-1)*.035f,(k.kind==1?.13f:.09f)*k.mane*(.6f+.8f*sinf(t*3.1f)),-.09f};U(o,cap(p,a,e,.055,.005),S_HAIR,104+i%2);}
 if(W)for(int i=0;i<7;i++){F a=(i-3)*.52f;V s=mix(ch,hd,.45f)+V{sinf(a)*tk*.86f,-cosf(a)*tk*.70f+.02f,.02f};U(o,cap(p,s,s+V{sinf(a)*.06f,-.10f-.03f*(i%2),-.04f},.055,.006),k.kind==3?S_TORSO:S_BELLY,106+i%2);}
 // the head, in units of its own size
 F R=k.hr;V q=rx(p-hd,.10f+.20f*b.crouch-.30f*b.leap)*(1/R);H h{1e9,0,0};F sn=k.sn/R;F g=b.gape;
 F s=ell(q,{0,0,0},{1.f,.95f,1.05f});F r0=W?.60f:k.kind==1?.74f:.60f,r1=W?.34f:k.kind==1?.50f:.44f;V sa={0,-.18,.55},sb={0,W?-.30f:-.34f,.75f+sn*.75f};s=smin(s,cap(q,sa,sb,r0,r1),.30f);U(h,s,S_TORSO,110);
 U(h,max(cap(q,sa+V{0,-.05,.05},sb+V{0,-.03,.0},r0*1.02f,r1*1.04f),-(-.02f-.22f*cl1((q.z-.4f))-q.y)*-1.f),S_BELLY,111);
 V ja={0,-.42f,.35f},jb={0,-.52f-.55f*g,.62f+sn*.62f};U(h,cap(q,ja,jb,.40f,.22f),S_BELLY,112);
 if(g>.1f)U(h,cap(q,mix(sa,ja,.5f),mix(sb,jb,.5f)+V{0,0,-.05f},.36f,.22f),S_SKIN,113);else for(int e=-1;e<=1;e+=2)U(h,cap(q,{e*r1*.98f,sb.y-r1*.55f,sb.z-.05f},{e*r0*.96f,-.46f,.62f},.045f),DARK,113);
 if(k.kind==1){V c=sb+V{0,.0,r1*.75f};V z=q-c;U(h,max(sqrtf(z.x*z.x+z.y*z.y*1.25f)-.50f,fabsf(z.z)-.14f),S_SKIN,114);for(int e=-1;e<=1;e+=2)U(h,ell(q,c+V{e*.18f,.02,.13},{.09,.14,.06}),DARK,115);}
 else U(h,ell(q,sb+V{0,r1*.45f,r1*.75f},{.22,.16,.17}),DARK,115);
 for(int e=-1;e<=1;e+=2){V y={e*(W?.52f:.55f),W?.26f:.24f,W?.74f:.80f};U(h,ell(q,y,{.17,.14,.13}),b.limp>.5f?DARK:S_EYE,116);U(h,ell(q,y+V{e*.02f,-.01,.10},{.055,.10,.06}),DARK,117);U(h,cap(q,y+V{-e*.24f,.02,.10},y+V{e*.16f,.25,-.02},.085,.05),k.kind==1?S_HAIR:S_TORSO,118);
  if(W){V a={e*.55f,.55,-.10},z={e*.82f,1.55f-.5f*b.crouch-.7f*b.limp,-.25f-.3f*b.crouch};U(h,cap(q,a,z,.40f,.05f),S_TORSO,119);U(h,cap(q,a+V{0,.1,.20},z+V{0,-.18,.10},.24f,.03f),S_SKIN,120);}
  else if(k.kind==1){V a={e*.72f,.50,-.15},z={e*1.45f,.95f-.4f*b.limp,-.30};U(h,cap(q,a,z,.34f,.05f),S_TORSO,119);U(h,cap(q,a+V{0,.0,.22},z+V{0,-.04,.10},.20f,.03f),S_SKIN,120);
   V t0={e*.52f,-.55,.95},t1={e*.80f,-.50,1.12},t2={e*.86f,-.02,1.14};U(h,smin(cap(q,t0,t1,.13,.12),cap(q,t1,t2,.12,.02),.05f),S_TOOTH,121);}
  else{U(h,ell(q,{e*.78f,.72,-.20},{.38,.38,.18}),S_TORSO,119);U(h,ell(q,{e*.80f,.72,-.06},{.23,.23,.12}),S_SKIN,120);}}
 if(W||g>.1f){int m=W?4:3;for(int e=-1;e<=1;e+=2)for(int i=0;i<m;i++){F t=(i+.6f)/m;V a=mix(V{e*r0*.75f,-.42f,.75f},sb+V{e*r1*.70f,-r1*.55f,r1*.1f},t);U(h,cap(q,a,a+V{0,i==m-1?-.34f:-.17f,.02f},i==m-1?.085f:.06f,.01f),S_TOOTH,122);if(g>.1f){V z=mix(ja+V{e*.26f,.25,.3},jb+V{e*.15f,.16,.02},t);U(h,cap(q,z,z+V{0,.2,0},.06f,.01f),S_TOOTH,123);}}}
 h.d*=R*.86f;if(h.d<o.d)o=h;
 // legs
 auto leg=[&](V hip,F ph,int id,bool hind){F z=sinf(ph)*b.run,u=max(0.f,cosf(ph))*b.run;V f={hip.x*(1.02f+.15f*b.crouch),.035f+.10f*u,hip.z+.20f*z+(hind?-.05f:.03f)};if(b.leap>0){f.y=hip.y-.30f;f.z+=hind?-.30f:.32f;}if(b.limp>0){f.z+=hind?-.10f:.16f;}V kn=mix(hip,f,.52f)+V{0,0,hind?-.09f:.03f};F t=tk*(W?.42f:.50f);
  U(o,smin(cap(p,hip,kn,t*(hind?1.25f:1.f),t*.60f),cap(p,kn,f+V{0,.03,-.01},t*.60f,t*.48f),.05f),S_TORSO,id);U(o,ell(p,f+V{0,.005,.045},{t*.72f,.045,t*1.05f}),k.kind==1?DARK:S_LEGS,id+1);if(k.kind!=1)for(int i=-1;i<=1;i++)U(o,cap(p,f+V{i*t*.40f,.0,.045f+t*.8f},f+V{i*t*.45f,-.02,.075f+t*1.15f},.013,.004),k.kind==2?S_TOOTH:DARK,id+1);};
 leg(ru+V{tk*.62f,-tk*.30f,-.02},b.ph,130,true);leg(ru+V{-tk*.62f,-tk*.30f,-.02},b.ph+3.14f,132,true);leg(ch+V{tk*.66f,-tk*.45f,.02},b.ph+3.6f,134,false);leg(ch+V{-tk*.66f,-tk*.45f,.02},b.ph+.5f,136,false);
 if(W){V a=ru+V{0,.04,-tk*1.1f},m=a+V{.04f*sinf(b.ph),-.10f+.20f*b.leap+.12f*b.run,-.16f},e=a+V{.10f*sinf(b.ph),-.24f+.42f*b.leap+.25f*b.run,-.30f};U(o,smin(cap(p,a,m,.045,.080),cap(p,m,e,.080,.010),.05f),S_HAIR,140);}
 else if(k.kind==1)U(o,cap(p,ru+V{0,.08,-tk*1.2f},ru+V{.05f*sinf(b.ph),-.06,-tk*1.2f-.10f},.022,.010),S_TORSO,140);
 if(k.kind==1||k.kind==3){ // what it pushed through
  int m=k.kind==3?16:9;for(int i=0;i<m;i++){F t=h1(i*3+1);F a=(h1(i*7+2)-.5f)*2.6f;V c=mix(ru,ch,t)+V{sinf(a)*tk*.95f,cosf(a)*tk*(W?1.05f:1.08f),(h1(i)-.5f)*.1f};V u=norm(V{sinf(a),cosf(a),.3f*(h1(i+9)-.5f)});V s=norm(cross(u,{0,.2,1}));V e=c+s*(.10f*(i%2?1:-1))+u*.03f;U(o,cap(p,c-s*(.08f*(i%2?1:-1)),e,.016,.010),S_EXTRA,142+i%3);U(o,cap(p,c,c+u*.075f,.014,.002),S_EXTRA,142+i%3);U(o,cap(p,e,e+u*.05f,.011,.002),S_EXTRA,142+i%3);if(i%2)U(o,ell(p,e+u*.02f,{.045,.018,.030}),S_PLUME,146+i%3);}}
 return o;}
// ---- a long thing with thorns down its back
static H wyrm(V p,const BP&b){H o{1e9,0,0};static const V P[9]={{-.62,.07,-.30},{-.30,.10,-.52},{.20,.12,-.50},{.52,.13,-.18},{.42,.14,.24},{.0,.18,.30},{-.22,.42,.12},{-.12,.80,.02},{.06,1.04,.20}};static const F R[9]={.02f,.07f,.115f,.145f,.155f,.155f,.145f,.120f,.105f};
 F rise=-.18f*b.crouch-.55f*b.limp;V prev=P[0];F pr=R[0];const int M=26;F d=1e9;int seg=0;V near={0,0,0},ax={0,0,1};F nr=.1f;
 for(int i=1;i<=M;i++){F u=(F)i/M*8;int j=min((int)u,7);F t=u-j;auto g=[&](int k)->V{k=(int)cl((F)k,0,8);V v=P[k];if(k>=6){v.y+=rise*(k-5)/3.f;v.x+=.02f*sinf(b.ph+k);v.z+=.18f*b.leap*(k-5)/3.f+.05f*b.crouch;}return v;};V a=g(j-1),c=g(j),e=g(j+1),f=g(j+2);V v=(c*2.f+(e-a)*t+(a*2.f-c*5.f+e*4.f-f)*(t*t)+(c*3.f-a-e*3.f+f)*(t*t*t))*.5f;F r=mix(R[j],R[j+1],t);F q=cap(p,prev,v,pr,r);if(q<d){seg=i;near=mix(prev,v,.5f);ax=norm(v-prev);nr=r;}d=min(d,q);
  if(i>3&&i<M){V up=i>17?norm(V{0,.35,-1}):V{0,1,0};V s=v+up*r*.7f;U(o,cap(p,s,s+up*(.10f+.05f*(i%2))+(i>17?V{0,.04,0}:V{0,0,0}),.040,.003),S_TTRIM,104+i%2);}
  prev=v;pr=r;}
 V w=p-near;F al=fr((len(p-near)*0+dot(w,ax))/.055f);U(o,(d-.008f*ss(0,.5f,al))*.75f,S_TORSO,101);{V fw=seg>16?V{.1,0,1}:V{0,-1,.2};U(o,max(d-.012f-.006f*al,-(dot(w,norm(fw))-nr*.62f))*.75f,S_BELLY,102);}
 V hd=prev+V{.02,.05,.06};V q=rx(ry(p-hd,-.12f),.18f+.2f*b.crouch-.2f*b.leap)*(1/.135f);H h{1e9,0,0};F g=b.gape;
 U(h,smin(ell(q,{0,0,0},{1.05f,.90f,1.10f}),cap(q,{0,-.10,.6},{0,-.22,1.75},.70f,.42f),.3f),S_TORSO,110);U(h,cap(q,{0,-.48,.3},{0,-.62f-.55f*g,1.55},.50f,.28f),S_BELLY,112);if(g>.1f)U(h,cap(q,{0,-.35,.4},{0,-.42f-.25f*g,1.5},.48f,.28f),S_SKIN,113);
 for(int e=-1;e<=1;e+=2){V y={e*.66f,.36,.62};U(h,ell(q,y,{.22,.20,.20}),S_EYE,114);U(h,ell(q,y+V{e*.10f,0,.12},{.06,.15,.08}),DARK,115);U(h,cap(q,y+V{-e*.22f,.12,.18},y+V{e*.12f,.30,-.25},.12,.06),S_TORSO,116);U(h,cap(q,{e*.45f,.60,-.30},{e*.95f,1.65,-1.15},.24f,.03f),S_TTRIM,117);U(h,cap(q,{e*.85f,.05,-.35},{e*1.45f,.30,-1.0},.22f,.03f),S_TTRIM,118);U(h,sph(q,{e*.20f,.12,2.02},.085),DARK,119);
  for(int i=0;i<4;i++){V a={e*(.55f-.07f*i),-.42f,.85f+.33f*i};U(h,cap(q,a,a+V{0,-.30f-.12f*(i==3),.03},.09f,.01f),S_TOOTH,120);}}
 h.d*=.135f*.85f;if(h.d<o.d)o=h;
 for(int i=0;i<9;i++){F a=i*.7f;V c=P[2+i%4]+V{.10f*sinf(a*3),.13,.10f*cosf(a*5)};U(o,ell(p,c,{.055,.022,.035}),S_PLUME,130+i%3);}
 return o;}
// ---- wings
static H bird(V p,const BP&b,bool parrot){H o{1e9,0,0};if(b.flip>0){p=p-V{0,.14,0};p=rz(p,2.6f*b.flip);p=p+V{0,.34,0};}
 F up=b.claw,hop=.03f*fabsf(sinf(b.ph))*b.run+b.leap*.30f;p.y-=hop;V bd={0,.36,0};V q=rx(p-bd,parrot?-.75f:-.18f);
 F d=ell(q,{0,0,0},{.135,.140,.235});U(o,d,S_TORSO,101);
 V nk=parrot?V{0,.60,.08}:V{0,.60,.20};nk=nk+V{0,-.10f*b.crouch-.16f*b.limp,.06f*b.crouch+.08f*b.leap};U(o,smin(d+.01f,cap(p,bd+V{0,.05,.08},nk,.125,.090),.05),S_TORSO,101);
 V h=rx(p-nk,.05f+.3f*b.crouch-.2f*b.gape);U(o,sph(h,{0,.03,.02},parrot?.115f:.105f),S_HEAD,103);
 if(parrot){for(int s=-1;s<=1;s+=2){U(o,ell(h,{s*.085f,.045,.075},{.038,.055,.050}),S_TOOTH,104);U(o,sph(h,{s*.104f,.058,.094},.024),S_EYE,105);U(o,sph(h,{s*.117f,.060,.108},.012),DARK,106);}U(o,smin(cap(h,{0,.055,.10},{0,.020,.19},.062,.050),cap(h,{0,.020,.19},{0,-.075,.185},.050,.010),.03),S_TOOTH,107);U(o,cap(h,{0,-.035,.10},{0,-.060f-.05f*b.gape,.155},.034,.018),DARK,108);for(int i=0;i<3;i++)U(o,cap(h,{0,.12,-.02},{0,.20f+.02f*i+.04f*up,-.07f-.05f*i},.026,.006),S_HEAD,109);}
 else{for(int s=-1;s<=1;s+=2){U(o,sph(h,{s*.070f,.052,.080},.026),S_EYE,105);U(o,sph(h,{s*.080f,.052,.100},.013),DARK,106);U(o,cap(h,{s*.035f,.085,.105},{s*.092f,.095,.060},.014,.008),S_LEGS,109);}U(o,smin(cap(h,{0,.03,.10},{0,.015,.25},.036,.030),cap(h,{0,.015,.25},{0,-.030,.275},.030,.010),.01),GOLD,107);U(o,cap(h,{0,-.005,.10},{0,-.015f-.07f*b.gape,.225},.024,.012),GOLD,108);}
 for(int s=-1;s<=1;s+=2){ // folded, or thrown up
  for(int i=0;i<5;i++){V a={s*.115f,.44f-.02f*i,.06f-.03f*i},f0={s*(.155f-.012f*i),.35f-.035f*i,-.20f-.055f*i},f1={s*(.55f-.02f*i+.10f*(i<2)),.80f-.13f*i,-.02f-.10f*i};if(parrot)f0=f0+V{0,-.10f,.10f};V e=mix(f0,f1,up);V u=e-a;F L=len(u);u=u*(1/L);V r=p-a;F t=cl(dot(r,u),0,L);V c=r-u*t;F w=(.050f+.018f*up)*(.55f+.9f*sinf(2.6f*t/L+.35f)*.6f);V nn=norm(up>.5f?V{0,.3,1}:V{(F)s,.2,0});F z=dot(c,nn);F y=sqrtf(max(0.f,dot(c,c)-z*z));U(o,max(y-w,fabsf(z)-.016f)*.7f,i>2&&!parrot?S_LEGS:parrot&&i>2?S_PLUME:S_SLEEVE,110+i);}}
 int nt=parrot?4:3;for(int i=0;i<nt;i++){V a=bd+(parrot?V{0,-.14,-.10}:V{0,.03,-.20}),e=a+(parrot?V{(i-1.5f)*.035f,-.24f-.03f*(i%2),-.10}:V{(i-1)*.05f,.0,-.15});U(o,cap(p,a,e,.030,.020),parrot?(i%2?S_PLUME:S_SLEEVE):S_LEGS,120+i);}
 for(int s=-1;s<=1;s+=2){V a={s*.055f,.25,.02},f={s*.065f,.02f-hop*.4f,.03f+.06f*sinf(b.ph+(s>0?0:3.1f))*b.run};if(hop>.1f)f=a+V{0,-.12,-.05};U(o,cap(p,a,f,.018,.014),GOLD,126);for(int i=-1;i<=1;i++)U(o,cap(p,f,f+V{i*.04f,-.008,.07},.013,.008),GOLD,127);}
 return o;}
static H moth(V p,const BP&b){H o{1e9,0,0};p.y-=.55f*(1-b.limp)+.03f*sinf(b.ph);if(b.limp>0){p.y-=.12f;}V q=rx(p-V{0,.10,0},-.25f+.3f*b.leap);
 F d=smin(ell(q,{0,.0,0},{.120,.150,.120}),cap(q,{0,-.10,-.02},{0,-.34,-.10},.110,.040),.05);d+=.007f*sinf(q.y*70+atan2f(q.x,q.z)*4);U(o,d*.8f,S_TORSO,101);for(int i=0;i<9;i++){F a=i*.698f;U(o,cap(q,{.08f*sinf(a),.10,.08f*cosf(a)},{.165f*sinf(a),.05f+.02f*(i%2),.165f*cosf(a)},.045,.008),S_BELLY,102+i%2);}
 V h=q-V{0,.23f,.05};U(o,sph(h,{0,0,0},.110),S_TORSO,104);for(int s=-1;s<=1;s+=2){U(o,sph(h,{s*.070f,.010,.075},.060),S_EYE,105);U(o,sph(h,{s*.078f,.010,.118},.024),DARK,106);V a={s*.04f,.09,.04},m={s*.14f,.22,.08},e={s*.27f,.25,.10};U(o,smin(cap(h,a,m,.013,.012),cap(h,m,e,.012,.008),.01),S_LEGS,107);for(int i=0;i<4;i++){V c=mix(m,e,i/3.5f);U(o,cap(h,c,c+V{s*.01f,.05,.0},.009,.003),S_LEGS,107);}}
 F fl=.55f*sinf(b.ph)*(1-b.limp)+.35f*b.claw;for(int s=-1;s<=1;s+=2)for(int w=0;w<2;w++){V a={s*.08f,w?-.02f:.10f,-.05f};V r=q-a;r=ry(r,s*(.35f+fl*.9f));r=rz(r,-s*(w?-.62f:.30f));V c={s*(w?.22f:.30f),0,0};V rad=w?V{.24,.15,.020}:V{.33,.20,.020};F e=ell(r,c,rad);F ed=.006f*sinf(atan2f(r.y*1.4f,r.x-c.x)*9);U(o,(e+ed)*.6f,S_SLEEVE,110+w);V sp=c+V{s*.08f,0,0};U(o,max(e-.006f,len(V{r.x-sp.x,r.y-sp.y,0})-.075f)*.6f,S_PLUME,112);U(o,max(e-.012f,len(V{r.x-sp.x,r.y-sp.y,0})-.032f)*.6f,DARK,113);{F ee=len(V{(r.x-c.x)/rad.x,(r.y-c.y)/rad.y,0});U(o,max(e+ed-.004f,.84f*rad.y-ee*rad.y)*.6f,S_BELLY,114);}}
 {V c=q+V{0,.30,-.16};V l=c;for(int s=-1;s<=1;s+=2)U(o,cap(q,{s*.06f,-.06,.08},{s*.02f,-.18,.16},.014,.010),S_LEGS,115);U(o,cyl(l,{0,.08,0},.045,.012,.005),GOLD,116);U(o,cyl(l,{0,-.06,0},.050,.012,.005),GOLD,116);U(o,cyl(l,{0,.01,0},.036,.055,.01),S_GLOW,117);U(o,cap(l,{0,.09,0},{0,.13,0},.010),GOLD,118);}
 return o;}
static H puff(V p,const BP&b){H o{1e9,0,0};F sw=1+.16f*b.crouch-.22f*b.leap-.35f*b.limp+.02f*sinf(b.ph);V c={0,.25f*(b.limp>0?.6f:1.f)+.05f*b.leap+.02f*fabsf(sinf(b.ph))*b.run,0};V q=p-c;F d=ell(q,{0,0,0},V{.225,.205,.215}*sw);for(int i=0;i<16;i++){F z=1-1.0f*(i+.5f)/16,a=i*2.4f,r=sqrtf(max(0.f,1-z*z));if(r*cosf(a)>.55f)continue;d=smin(d,sph(q,V{.22f*r*sinf(a),.20f*z,.21f*r*cosf(a)}*sw,.022f),.02f);}U(o,d*.85f,S_TORSO,101);
 U(o,max(ell(q,{0,0,0},V{.231,.211,.221}*sw),q.y+.11f),S_BELLY,102);{V t=V{0,.195,0}*sw;U(o,cyl(q,t,.035,.030,.01),S_BELLY,103);U(o,cyl(q,t+V{0,.03,0},.022,.012,.0),DARK,104);if(b.leap>0)for(int i=0;i<7;i++){F a=i*.9f;U(o,sph(q,t+V{.09f*sinf(a)*(.4f+.1f*i),.07f+.035f*i,.09f*cosf(a)},.035f-.002f*i),S_EXTRA,105);}}
 for(int s=-1;s<=1;s+=2){F z=.20f*sw;U(o,ell(q,{s*.078f,.028,z},{.024,.032,.018}),DARK,106);U(o,cap(q,{s*.035f,.070,z},{s*.115f,.100,z-.02f},.013,.010),S_BELLY,107);U(o,ell(p,{s*.10f,.04,.05f+.05f*sinf(b.ph+(s>0?0:3.1f))*b.run},{.060,.045,.085}),S_LEGS,108);}
 U(o,ell(q,{0,-.055,.205f*sw},b.crouch>0?V{.05,.012,.02}:V{.024,.028,.02}),DARK,109);return o;}
// ---- something under a shell that has been there a good while
static H snapper(V p,const BP&b){H o{1e9,0,0};if(b.flip>0){p=p-V{0,.28,0};p=rz(p,2.8f*b.flip);p=p+V{0,.34,0};}F lo=-.05f*b.crouch-.07f*b.limp+.01f*sinf(b.ph);V c={0,.24f+lo,-.08};V q=p-c;
 F d=smax(ell(q,{0,0,0},{.46,.34,.52}),-(q.y+.02f),.04f);F rx_=q.x/.20f+.5f,rz_=q.z/.20f+.5f;V cell={(floorf(rx_)-.0f)*.20f,0,(floorf(rz_))*.20f};F cr=min(min(fr(rx_),1-fr(rx_)),min(fr(rz_),1-fr(rz_)));d-=.028f*ss(0,.4f,cr);(void)cell;U(o,d*.75f,S_TORSO,101+((int)floorf(rx_)+(int)floorf(rz_)*3+40)%5);
 U(o,(max(ell(q,{0,0,0},{.51,.10,.57}),fabsf(q.y+.03f)-.05f)+.008f*sinf(atan2f(q.x,q.z)*18))*.8f,S_TTRIM,108);
 for(int i=0;i<11;i++){F a=i*2.4f+.4f,r=.06f+.030f*i;V m={r*sinf(a),.34f*sqrtf(max(0.f,1-r*r*4.4f)),r*cosf(a)};U(o,ell(q,m,{.085,.035,.075}),S_EXTRA,110+i%3);if(i%3==0)U(o,cap(q,m,m+V{.03f,.13,-.03},.018,.004),S_EXTRA,113);}
 U(o,sph(q,{.20,.27,.20},.04),S_PLUME,114);U(o,cap(q,{-.24,.24,.10},{-.20,.36,.14},.030,.030),S_TOOTH,115);
 F out=.10f*b.leap+.22f*(b.gape>.5f)-.10f*b.crouch;V hd={.02f*sinf(b.ph),.34f+lo*1.5f+.10f*b.claw-.12f*b.limp,.66f+out};U(o,cap(p,c+V{0,-.02,.35},hd,.125,.115),S_SKIN,116);V h=(p-hd);U(o,ell(h,{0,.03,.04},{.145,.125,.17}),S_SKIN,117);
 F g=b.gape;U(o,smin(cap(h,{0,.0,.14},{0,-.02,.24},.085,.05),cap(h,{0,-.02,.24},{0,-.09,.26},.05,.008),.02),S_TOOTH,118);U(o,cap(h,{0,-.075,.06},{0,-.09f-.10f*g,.20},.075,.03),S_TOOTH,119);if(g>.1f)U(o,cap(h,{0,-.04,.08},{0,-.05f-.05f*g,.18},.07,.03),RED,120);
 for(int s=-1;s<=1;s+=2){U(o,sph(h,{s*.095f,.075,.135},.032),S_EYE,121);U(o,sph(h,{s*.105f,.075,.158},.015),DARK,122);U(o,cap(h,{s*.03f,.105,.165},{s*.14f,.135,.09},.026,.016),S_SKIN,123);
  for(int k=0;k<2;k++){F ph=b.ph+(k?1.6f:0)+(s>0?0:3.1f);V a={s*.34f,.17f+lo,k?-.36f:.24f},f={s*.50f,.05f+.05f*max(0.f,cosf(ph))*b.run,(k?-.44f:.34f)+.10f*sinf(ph)*b.run};U(o,cap(p,a,f,.105,.080),S_SKIN,124+k);for(int i=-1;i<=1;i++)U(o,cap(p,f+V{i*.05f,-.02,.05},f+V{i*.06f+s*.02f,-.04,.12},.022,.006),S_TOOTH,126);}}
 U(o,cap(p,c+V{0,-.05,-.48},c+V{.05f*sinf(b.ph),-.12,-.72},.05,.008),S_SKIN,128);return o;}
// ---- the big ones on two legs. kinds: 0 troll 1 ogre 2 golem 3 the badger
static F rock(V p,V c,V r,int id){V q=p-c;F n=.035f*(vn(q.x*9+id*7,q.y*9+id*3)+vn(q.z*9+id,q.y*8)-1);V a={fabsf(q.x)/r.x,fabsf(q.y)/r.y,fabsf(q.z)/r.z};F e=ell(p,c,r);F bx=(max(a.x*.86f+a.y*.5f,max(a.y*.86f+a.z*.5f,a.z*.86f+a.x*.5f))-1.05f)*min(r.x,min(r.y,r.z));return max(e,bx)+n;}
static H brute(V p,const Pose&q,int kd,F wind){H o{1e9,0,0};bool T=kd==0,O=kd==1,G=kd==2,K=kd==3;(void)wind;
 auto P2=[&](V c,V r,int id){return G?rock(p,c,r,id):ell(p,c,r);};
 for(int s=0;s<2;s++){V h=s?q.hipL:q.hipR,k=s?q.kneeL:q.kneeR,f=s?q.footL:q.footR;int id=101+s*3;if(G){U(o,rock(p,mix(h,k,.6f),{.12,.18,.12},id)*.7f,S_TORSO,id);U(o,rock(p,mix(k,f,.55f),{.11,.16,.12},id+1)*.7f,S_TORSO,id+1);U(o,rock(p,f+V{0,.04,.05},{.13,.08,.17},id+2)*.7f,S_TORSO,id+2);}
  else{U(o,cap(p,h,k,.135,.105),K?S_LEGS:S_SKIN,id);U(o,cap(p,k,f+V{0,.06,0},.10,.085),K?S_LEGS:S_SKIN,id+1);U(o,ell(p,f+V{0,.03,.06},{.105,.075,.165}),K?S_BOOT:S_SKIN,id+2);if(!K)for(int i=-1;i<=1;i++)U(o,sph(p,f+V{i*.055f,.02,.20},.038),S_SKIN,id+2);}}
 V ch=q.chest,pl=q.pel;
 if(G){U(o,rock(p,ch+V{0,.06,0},{.36,.30,.25},1)*.7f,S_TORSO,110);U(o,rock(p,pl+V{0,.14,.02},{.27,.20,.21},2)*.7f,S_TORSO,111);for(int i=0;i<9;i++){F a=i*.7f-2.6f;U(o,ell(p,ch+V{.30f*sinf(a),.26f+.03f*sinf(i*3.f),-.06f+.12f*cosf(a)},{.13,.055,.12}),S_EXTRA,112+i%3);if(i%2)U(o,cap(p,ch+V{.30f*sinf(a),.24,-.02},ch+V{.34f*sinf(a),.02f-.05f*(i%3),.12},.030,.008),S_EXTRA,112+i%3);}for(int i=0;i<3;i++)U(o,cap(p,ch+V{-.1f+.12f*i,.28,-.10},ch+V{-.14f+.15f*i,.44,-.12},.016,.006),S_EXTRA,115);}
 else{F d=ell(p,ch+V{0,.02,-.02},{K?.27f:.29f,.29,.21});d=smin(d,ell(p,pl+V{0,.16,O?.09f:.05f},{O?.28f:.24f,O?.27f:.23f,O?.25f:.20f}),.12f);d=smin(d,cap(p,q.shL,q.shR,.125),.08);U(o,d,K?S_TORSO:S_SKIN,110);
  if(T||O){V l=p-pl;F an=atan2f(l.x,l.z);F t=cl1(-(l.y-.10f)/.34f);F r=sqrtf(l.x*l.x+l.z*l.z*1.1f);U(o,max(r-mix(O?.29f:.25f,.31f,t)-.012f*sinf(an*8),max(l.y-.10f,-l.y-.24f-.05f*sinf(an*6)))*.7f,S_SKIRT,112);U(o,max(r-.295f+(T?.03f:0),fabsf(l.y-.08f)-.035f)*.7f,S_BELT,113);
   V a=q.shR+V{.02,.10,.02},c=pl+V{.20,.16,.16};U(o,max(fabsf(d-.012f)-.012f,cap(p,mix(a,c,.0f),c,.075))*.8f,S_BELT,114);if(T)for(int i=0;i<7;i++){F a2=i*.8f-2.4f;U(o,ell(p,ch+V{.26f*sinf(a2),.24,-.05f+.12f*cosf(a2)},{.10,.045,.09}),S_EXTRA,115+i%2);}else U(o,cap(p,ch+V{.08,-.02,.19},ch+V{-.02,-.10,.21},.014,.010),RED,117);}
  if(K){V l=p-pl;F t=cl1(-(l.y-.1f)/.75f);F an=atan2f(l.x,l.z);F r=sqrtf(l.x*l.x+l.z*l.z*1.2f);U(o,max(max(r-mix(.24f,.44f,t)-.014f*sinf(an*9),max(l.y-.10f,.09f-p.y)),-max(fabsf(l.x)-.03f-.20f*t,-l.z))*.65f,S_SKIRT,112);U(o,max(max(r-mix(.24f,.44f,t)-.014f*sinf(an*9)-.012f,max(p.y-.18f,.08f-p.y)),-max(fabsf(l.x)-.03f-.20f*t,-l.z))*.65f,S_TTRIM,113);U(o,max(r-.255f,fabsf(l.y-.08f)-.04f)*.7f,S_BELT,114);U(o,box(p,pl+V{0,.08,.24},{.05,.05,.02},.01),S_FIT,115);
   // the collar, and the cloak off the back
   for(int i=0;i<11;i++){F a=i*.571f;V c=q.neck+V{.21f*sinf(a),-.05f-.03f*cosf(a),.02f+.17f*cosf(a)};U(o,sph(p,c,.080),S_TTRIM,116+i%2);if(i%2)U(o,cap(p,c+V{.06f*sinf(a),-.02,.06f*cosf(a)},c+V{.085f*sinf(a),-.055,.085f*cosf(a)},.018,.006),DARK,118);}
   F tt=cl1((1.5f-p.y)/1.3f);F zb=-.20f-.24f*tt+.03f*sinf(p.x*16+tt*3);U(o,max(fabsf(p.z-ch.z-zb)-.018f,max(fabsf(p.x)-.26f-.24f*tt,max(p.y-ch.y-.24f,.10f+.03f*sinf(p.x*14)-p.y)))*.6f,S_CLOAK,119);}}
 for(int s=0;s<2;s++){V a=s?q.shL:q.shR,e=s?q.elL:q.elR,h=s?q.haL:q.haR;int id=s?120:130;if(G){U(o,rock(p,a+V{0,.02,0},{.17,.16,.17},id)*.7f,S_TORSO,id);U(o,rock(p,mix(a,e,.75f),{.10,.13,.10},id+1)*.7f,S_TORSO,id+1);U(o,rock(p,mix(e,h,.62f),{.13,.15,.13},id+2)*.7f,S_TORSO,id+2);U(o,rock(p,h,{.13,.12,.13},id+3)*.7f,S_TORSO,id+3);U(o,ell(p,a+V{0,.15,0},{.13,.05,.12}),S_EXTRA,id+4);}
  else{U(o,cap(p,a,e,.125,.095),K?S_SLEEVE:S_SKIN,id);U(o,cap(p,e,mix(e,h,.9f),K?.10f:.105f,K?.115f:.085f),K?S_SLEEVE:S_SKIN,id+1);if(K)U(o,max(cap(p,e,h,.128),fabsf(dot(p-mix(e,h,.82f),norm(h-e)))-.03f),S_TTRIM,id+2);else U(o,max(cap(p,e,h,.112),fabsf(dot(p-mix(e,h,.70f),norm(h-e)))-.045f),S_ARM,id+2);U(o,ell(p,h,{.105,.095,.105}),K?S_HEAD:S_SKIN,id+3);if(T||K){V f=norm(h-e);for(int i=-1;i<=1;i++)U(o,cap(p,h+V{i*.05f,0,.04}+f*.05f,h+V{i*.06f,-.02,.08}+f*.10f,.026,.006),S_TOOTH,id+4);}}}
 // heads
 V c=q.head;V l=rx(ry(p-c,-q.headYaw),.18f);H h{1e9,0,0};
 if(!K&&!G)U(o,cap(p,q.neck+V{0,-.05,0},c+V{0,-.05,-.02},.12),S_SKIN,140);
 if(T){F d=ell(l,{0,.0,0},{.165,.150,.150});d=smin(d,ell(l,{0,-.09,.06},{.155,.085,.125}),.05);U(h,d,S_SKIN,141);U(h,smin(cap(l,{0,.01,.14},{0,-.055,.225},.040,.052),ell(l,{0,-.06,.215},{.062,.040,.045}),.02),S_SKIN,142);
  for(int s=-1;s<=1;s+=2){U(h,ell(l,{s*.066f,.025,.142},{.026,.020,.018}),S_EYE,143);U(h,sph(l,{s*.066f,.024,.160},.010),DARK,144);U(h,cap(l,{s*.015f,.060,.150},{s*.125f,.058,.105},.026,.018),S_SKIN,145);V a={s*.15f,.0,0},z={s*.33f,.05,-.07};U(h,cap(l,a,z,.060,.010),S_SKIN,146);U(h,cap(l,{s*.085f,-.115,.155},{s*.100f,-.020,.180},.024,.004),S_TOOTH,147);}
  U(h,cap(l,{-.10,-.110,.150},{.10,-.110,.150},.012),DARK,148);for(int i=0;i<9;i++){F x=(i-4)*.032f;U(h,cap(l,{x,.12f-1.2f*x*x*4,.02},{x*1.5f,.225f-.02f*(i%2),-.03f+.05f*(i%3)},.036,.008),S_HAIR,149+i%2);}}
 else if(O){F d=ell(l,{0,.0,0},{.150,.155,.145});d=smin(d,ell(l,{0,-.10,.045},{.165,.095,.130}),.06);U(h,d,S_SKIN,141);U(h,ell(l,{0,-.025,.155},{.036,.032,.040}),S_SKIN,142);
  for(int s=-1;s<=1;s+=2){U(h,ell(l,{s*.055f,.020,.132},{.017,.014,.014}),DARK,143);U(h,cap(l,{s*.012f,.052,.136},{s*.110f,.050,.095},.026,.018),S_SKIN,145);U(h,ell(l,{s*.165f,-.01,-.01},{.050,.065,.035}),S_SKIN,146);U(h,cap(l,{s*.055f,-.125,.160},{s*.058f,-.070,.172},.017,.005),S_TOOTH,147);}
  U(h,cap(l,{-.075,-.115,.155},{.075,-.115,.155},.011),DARK,148);U(h,cap(l,{0,.14,-.02},{0,.21,-.05},.030,.036),S_HAIR,149);U(h,cap(l,{0,.21,-.05},{.05,.28,-.12},.034,.006),S_HAIR,149);}
 else if(G){U(h,rock(l,{0,.02,0},{.18,.17,.16},9)*.7f,S_TORSO,141);for(int s=-1;s<=1;s+=2){U(h,ell(l,{s*.070f,.030,.140},{.034,.022,.030}),S_GLOW,143);U(h,box(l,{s*.070f,.070,.130},{.055,.018,.035},.01),S_TORSO,144);}U(h,box(l,{0,-.065,.145},{.075,.010,.02},.005),DARK,145);U(h,cap(l,{.05,.15,.12},{.09,.06,.155},.007),DARK,146);for(int i=0;i<6;i++){F a=i*1.05f;U(h,ell(l,{.09f*sinf(a),.16f+.01f*(i%2),.08f*cosf(a)},{.080,.035,.075}),S_EXTRA,147+i%2);}for(int i=0;i<3;i++)U(h,cap(l,{(i-1)*.07f,.17,0},{(i-1)*.12f,.28f-.02f*i,-.02},.014,.006),S_EXTRA,149);}
 else{F d=ell(l,{0,.02,0},{.150,.140,.150});d=smin(d,cap(l,{0,-.02,.08},{0,-.065,.235},.095,.050),.06);F ax=fabsf(l.x);bool strp=ax>.030f&&ax<.030f+.075f-.10f*max(0.f,l.z-.12f)&&l.y>-.075f;U(h,d,strp?S_HAIR:S_HEAD,strp?142:141);U(h,ell(l,{0,-.045,.275},{.036,.028,.028}),DARK,143);
  for(int s=-1;s<=1;s+=2){U(h,sph(l,{s*.066f,.035,.128},.018),S_EYE,144);U(h,sph(l,{s*.068f,.035,.143},.009),DARK,145);U(h,cap(l,{s*.028f,.052,.145},{s*.100f,.078,.110},.014,.010),S_HAIR,146);U(h,ell(l,{s*.125f,.120,-.03},{.045,.050,.028}),S_HAIR,147);U(h,ell(l,{s*.128f,.122,-.012},{.026,.030,.020}),S_HEAD,148);U(h,cap(l,{s*.13f,-.06,.03},{s*.18f,-.17,.03},.055,.010),S_BELLY,149);}
  U(h,cap(l,{-.05,-.105,.17},{.05,-.105,.17},.009),DARK,150);{F R=.090;V k={0,.175,-.015};U(h,max(fabsf(sqrtf(powf(l.x-k.x,2)+powf(l.z-k.z,2))-R)-.011f,fabsf(l.y-k.y)-.030f),S_FIT,151);for(int i=0;i<6;i++){F a=i*1.0472f;V e=k+V{sinf(a)*R,.02,cosf(a)*R};U(h,cap(l,e,e+V{sinf(a)*.018f,.070,cosf(a)*.018f},.024,.005),S_FIT,151);U(h,sph(l,k+V{sinf(a)*(R+.010f),0,cosf(a)*(R+.010f)},.014),S_GEM,152);}}}
 if(h.d<o.d)o=h;return o;}
