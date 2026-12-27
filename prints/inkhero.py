# Inks one layer of the hero in every colour it comes in, with a depth sheet beside it so layers can be laid over each other.
import sys,subprocess,json,os,numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor
from ramps import *;from suits import *;from inkfig import base,colour,noise,down
cv2.setNumThreads(1)
D0,D1=-1.5,2.1
SK=['fair','pale','golden','brown','deep'];SKR=dict(zip(SK,['fair','pale','golden','brownskin','deepsk']))
HC=['brown','black','chestnut','auburn','blonde','grey']
hair={c:s(HR='h-'+c,BE='h-'+c,FT='leather') for c in HC}
w=lambda b,f='gold',h='leather',g='gemred',**k:s(BD=b,FT=f,HF=h,GM=g,**k)
L={ # geometry -> item (or colour) -> what it is made of
'skin':{k:s(SN=SKR[k],GV=SKR[k]) for k in SK},
'body-tunic':{'everyday':s(T='teal',TT='linen',SK='teal',SL='teal',AR='teal',BL='leather',BT='leather',FT='gold'),'linen_tunic':s(T='linen',TT='brown',SK='linen',SL='linen',AR='linen',BL='brown',FT='bronze')},
'body-disc':{'bronze_breastplate':s(T='leather',TT='bronze',SK='leather',SL='teal',AR='leather',BL='brown',FT='bronze',PL='bronze')},
'body-mail':{'iron_breastplate':s(T='iron',TT='leather',SK='iron',SL='iron',AR='leather',BL='leather',FT='steel',PL='iron')},
'body-jerkin':{'leather_jerkin':s(T='brown',TT='linen',SK='brown',SL='linen',AR='leather',BL='leather',FT='bronze',PL='brown')},
'body-coat':{'captains_coat':s(T='violet',TT='gold',SK='violet',SL='violet',AR='violet',BL='black',FT='gold')},
'body-studcoat':{'ranger_coat':s(T='forest',TT='bronze',SK='forest',SL='brown',AR='leather',BL='leather',FT='bronze',PL='leather')},
'body-plate':{'salt_iron_plate':s(T='saltiron',TT='gold',HT='gold',SK='blue',SL='blue',AR='saltiron',PL='saltiron',BL='leather',FT='gold',GV='leather')},
'legs-plain':{'everyday':s(LG='trous',BT='leather'),'linen_trousers':s(LG='linen',BT='leather')},
'legs-greaves':{'bronze_greaves':s(LG='trous',KN='bronze',BT='leather'),'iron_greaves':s(LG='trous',KN='iron',BT='leather'),'salt_iron_greaves':s(LG='blue',KN='saltiron',BT='saltiron')},
'head-skull':{'bronze_helmet':s(H='bronze',HT='leather',FT='gold')},
'head-nasal':{'iron_helmet':s(H='iron',HT='steel',AR='iron')},
'head-hood':{'linen_hood':s(H='linen',HT='linen',CK='linen',TT='brown')},
'head-flaps':{'leather_cap':s(H='brown',HT='leather',BL='leather')},
'head-broad':{'feathered_hat':s(H='forest',HT='leather',PM='red',FT='gold',BL='leather')},
'head-tricorn':{'tricorn':s(H='char',HT='gold',FT='gold',PM='crimson')},
'head-slouch':{'velvet_cap':s(H='plum',HT='gold',FT='gold',PM='linen')},
'head-helm':{'salt_iron_helm':s(H='saltiron',HT='gold',PM='red',FT='gold')},
'head-cowl':{'ranger_hood':s(H='forest',HT='leather',CK='forest',TT='leather')},
'head-mush':{'capguard_helm':s(H='mush',HT='bone',TO='white')},
'cloak':{'red_cloak':s(CK='red',FT='gold')},
'off-round':{'bronze_shield':s(O1='wood',O2='bronze',O3='gold')},
'off-heater':{'iron_shield':s(O1='blue',O2='iron',O3='steel')},
'off-kite':{'salt_iron_shield':s(O1='red',O2='saltiron',O3='gold')},
'off-scale':{'wyrmscale_shield':s(O1='wyrm',O2='bone',O3='gold')},
'off-shell':{'mossback_shield':s(O1='fenhide',O2='wood',O3='weed')},
'off-spyglass':{'spyglass':s(O1='leather',O2='gold',O3='gold')},
'off-quiver':{'plain':s(O1='leather',O2='bronze',CK='red',TO='white',HF='wood'),'barbed':s(O1='fenhide',O2='steel',CK='black',TO='rust',HF='wood')},
'neck-shell':{'shell_necklace':s(NK='spray',BL='brown')},'neck-stone':{'trollstone':s(NK='gemteal',BL='brown')},'neck-tooth':{'hunters_charm':s(NK='bone',BL='leather',FT='bronze')},'neck-amulet':{'gold_amulet':s(NK='gemred',BL='gold',FT='gold')},'neck-briar':{'briar_charm':s(NK='forest',BL='brown')},
'wrist-bracer':{'leather_bracers':s(WR='brown',BL='bronze'),'ranger_bracers':s(WR='forest',BL='gold')},'wrist-shells':{'shell_bracelet':s(WR='spray')},'wrist-bangle':{'silver_bangle':s(WR='silver')},
'arm-short':{'bronze_sword':w('bronze','bronze')},'arm-sword':{'iron_sword':w('steel','iron')},'arm-knight':{'salt_iron_sword':w('saltiron','gold','blue','gemteal')},
'arm-cutlass':{'smugglers_cutlass':w('iron','bronze','wood'),'pirate_cutlass':w('steel','gold','crimson')},
'arm-hatchet':{'bronze_axe':w('bronze','bronze','wood',TO='gold')},'arm-axe':{'iron_axe':w('iron','iron','wood',TO='steel'),'salt_iron_axe':w('saltiron','gold','wood',TO='white')},'arm-board':{'boarding_axe':w('steel','iron','wood','red',TO='white')},
'arm-club':{'cudgel':w('leather','iron','wood')},'arm-maul':{'ogre_maul':w('masonry','rust','wood')},'arm-anchor':{'brinebeards_anchor':w('iron','rust','wood')},
'arm-bow1':{'pine_shortbow':w('steel','leather','ochre'),'oak_shortbow':w('steel','bronze','wood'),'willow_shortbow':w('steel','forest','thatch'),'driftwood_shortbow':w('steel','spray','bone')},
'arm-bow2':{'poachers_longbow':w('steel','forest','brown'),'elm_longbow':w('steel','iron','wood'),'yew_longbow':w('steel','gold','red')},
'arm-bow3':{'thornwood_bow':w('steel','crimson','violet')},
'tools':{'tools':w('steel','iron','wood','red',TO='white')},
}
for h in ['short','long','braid','shaggy','bald','ponytail','topknot','curly','mohawk','bob','twin_braids']:
    L['hair-'+h]=hair
    if h not in('bald','mohawk'):L['under-'+h]=hair
for b in ['stubble','moustache','short_beard','full_beard','braided_beard','mutton_chops']:L['beard-'+b]=hair
UW={20:4.4,21:3.5}
def one(job):
    a,A,ax,t,d,f,E,px,geo=job;k=a[...,6]>0;ys=np.where(k.any(1))[0];xs=np.where(k.any(0))[0]
    if not len(ys):return None
    y0,y1,x0,x1=max(ys[0]-9,0),ys[-1]+10,max(xs[0]-9,0),xs[-1]+10;a=a[y0:y1,x0:x1]
    b=base(a,UW.get(t,2.3*px/160),E);out={}
    for v,(ramp,glow) in L[geo].items():out[v]=colour(b,ramp,glow)
    al=next(iter(out.values()))[...,3];q=al>6;yy=np.where(q.any(1))[0];xx=np.where(q.any(0))[0]
    if not len(yy):return None
    Y0,Y1,X0,X1=yy[0],yy[-1]+1,xx[0],xx[-1]+1
    H,W=(Y1-Y0+1)//2*2,(X1-X0+1)//2*2;Y1=min(Y0+H,q.shape[0]);X1=min(X0+W,q.shape[1])
    dep=b['dep'];body=b['body'];_,lb=cv2.distanceTransformWithLabels((~body).astype('u1'),cv2.DIST_L2,5,labelType=cv2.DIST_LABEL_PIXEL)
    lut=np.zeros(lb.max()+1,'f4');lut[lb[body]]=dep[body];dep=lut[lb];g=np.clip((dep-D0)/(D1-D0)*254+1,1,255);g=np.where(q,g,0).astype('u1')[Y0:Y1,X0:X1]
    g2=g.reshape(g.shape[0],-1);h2,w2=(g.shape[0]+1)//2,(g.shape[1]+1)//2;p=np.zeros((h2*2,w2*2),'u1');p[:g.shape[0],:g.shape[1]]=g;p=p.reshape(h2,2,w2,2).max((1,3))
    return {v:im[Y0:Y1,X0:X1] for v,im in out.items()},p,int(ax-x0-X0),int(A-y0-Y0),t,d,f
def frames(geo,extra):
    p=subprocess.Popen(['./hero',geo]+extra,stdout=subprocess.PIPE,env={**os.environ,'NT':'2'})
    while True:
        b=p.stdout.read(40)
        if len(b)<40:break
        W,H,C,A,tag,d,f,ax,E,px=map(int,np.frombuffer(b,'i4'));a=np.frombuffer(p.stdout.read(W*H*C*4),'f4').reshape(H,W,C);yield a,A,ax,tag,d,f,E/1e4,px/10,geo
def pack(sz,wid):
    o=sorted(range(len(sz)),key=lambda i:-sz[i][0]);x=y=rh=0;pos={}
    for i in o:
        h,w=[(v+1)//2*2 for v in sz[i]]
        if x+w+2>wid:x=0;y+=rh+2;rh=0
        pos[i]=(x,y);x+=w+2;rh=max(rh,h)
    return pos,y+rh
def layer(geo,extra=(),out='out/hero'):
    fr=[r for r in map(one,frames(geo,list(extra))) if r];os.makedirs(out,exist_ok=True)
    sz=[r[1].shape for r in fr];sz=[(h*2,w*2) for h,w in sz];wid=int(max(np.sqrt(sum(h*w for h,w in sz))*1.05,max(w for h,w in sz)+4))//2*2+2;pos,Hh=pack(sz,wid);Hh=(Hh+1)//2*2
    rows=[];dp=np.zeros((Hh//2,wid//2),'u1');S={v:np.zeros((Hh,wid,4),'u1') for v in L[geo]}
    for i,(ims,p,ax,ay,t,d,f) in enumerate(fr):
        x,y=pos[i];dp[y//2:y//2+p.shape[0],x//2:x//2+p.shape[1]]=p
        for v,im in ims.items():h,w=im.shape[:2];S[v][y:y+h,x:x+w]=im
        rows.append([t,d,f,x,y,w,h,ax,ay])
    cv2.imwrite(f'{out}/{geo}.d.webp',cv2.cvtColor(dp,cv2.COLOR_GRAY2BGR),[cv2.IMWRITE_WEBP_QUALITY,101])
    n=0
    for v,im in S.items():
        f=f'{out}/{geo}.{v}.webp';cv2.imwrite(f,im[...,[2,1,0,3]],[cv2.IMWRITE_WEBP_QUALITY,84]);n+=os.path.getsize(f)
    json.dump(rows,open(f'{out}/{geo}.json','w'));return geo,S[next(iter(S))].shape,len(rows),n//1024,os.path.getsize(f'{out}/{geo}.d.webp')//1024
if __name__=='__main__':
    names=sys.argv[1:] or list(L)
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(layer,names):print(*r,flush=True)
