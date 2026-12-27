# Inks places and what stands in them, once by day and once at dusk with the lamps lit.
import sys,subprocess,json,os,re,numpy as np,cv2
from ramps import hexs,INK,GLOWS
from inkfig import noise
cv2.setNumThreads(1)
NM=[x.strip().split('=')[0] for x in re.search(r'enum Mat\{([^}]*)\}',open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'mats.h')).read()).group(1).split(',')]
ID={n:100+i for i,n in enumerate(NM)}
# by full sun: dark, middle, light
DAY=dict(GRASS='5f8a3c 8fb552 bcd672',PATH='a87a48 d8ab6c f2d19a',SANDM='c09a58 e8c884 f8e4b0',ROCKM='7c7a80 aca9a8 d6d2c6',MASON='7f858f aab2b8 d6dad6',DRESS='8f9296 bcc0bf e4e4da',COBB='9c8d74 c9b896 e9dcbc',FLAG='8f9296 b9bfc0 dfe2da',
PLASTER_='cfa974 f2ddae fff3d4',TIMBER='54301f 8a5230 bc7c48',TILER='8c2a22 c8402c e66a44',SLATE='38485f 5a7590 8aa6b8',THATCH='a06f26 dba53f f6d272',DOORB='1f4a80 3a7cb8 78b2dc',DOORW='7a4524 b0713a dba25e',SHUT='1f5f5c 3b938a 78c4b0',PANE='28508a 4a86bc a4d4ea',LEAFM='2f6338 5b9a44 98c65a',PINEM='17443f 2f7458 64a468',BARKM='4a2f28 77513a a67c56',
VOIDM='0b0d1c 0b0d1c 0b0d1c',IRONM='2c3046 545c74 8f9aac',BRASS='8a5f1c d6a43a fbe28a',CLOTHR='9c2430 d84038 f47a5a',CLOTHW='c8b48e f4ecd4 ffffff',FLOWR='a82a3a e64a46 ff8a70',FLOWY='c8901c f6c83c fff0a0',HULL='44281e 6f4630 9c6a44',HULLR='721c22 ac2f2c d8583e',SAIL='bfa67a ecdcb4 fff8e0',ROPEM='7f5f38 b8935a e4c890',
REDP='9c2430 d84038 f47a5a',WHITEP='b9b8b4 ecebe2 ffffff',SEA='1c5c88 2f8fae 7cc8cc',FOAM='a8dcd8 dcf4ec ffffff',MOSSM='4a6a2a 789a3c a8c45a',DIRT='6a4630 94663f c0905c',LAMPL='e8b860 ffe6a0 fffbe0',EMBER='c8301c ff8a2a ffe89a',BOARDM='7c4c28 b57840 deaa68',ENDGR='8f5e30 c8935a ecc48c',PAPER='c8b48a f2e6c4 fffaea',BLUEP='244f7c 3f7cac 7cb0d4',DARKM='14182c 22283e 3e4862',
CROP='3f6f2c 74a03c b4cc5c',WEED='2c5636 4c8246 86b058',BONEM='b0a07c e0d4b0 fbf4dc',CORAL='b04a5a e8806a ffc09a',SHROOM='8c2a22 c8402c e66a44',SHROOMW='b8a688 e8dcc0 fff8e8',GOLDM='8a5f1c d6a43a fbe28a',SHELL='b88a78 ecc4a8 fff0dc',LIME='b0a488 e0d6b8 fbf6e0',RUGR='7a1f2c b03434 d86a4a',RUGB='24406e 3c6a9c 7ca4c8',FUR='5a3a2a 8c6040 bc9060',
CAVE='4a4660 6e6a84 9c98a8',CAVEF='5c5870 827e94 b0acb8',PUDDLE='2a5a78 4a8aa4 a8d8dc',THORN='4a2f38 6f4a4a 9c7462',ROOTM='4a3028 74503c a07c58',BANNER='4a2470 7a3f9c b07cc8',GLOWM='3f9a7c 8ae0b0 e8ffe0',TIDEW='1a4a6c 2c7090 68b0b8',INKM='0b0d1c 0b0d1c 0b0d1c',COPPER='8a3a24 c8683a f6ae7c')
HATCHN='GRASS PATH SANDM ROCKM MASON DRESS COBB FLAG PLASTER_ TIMBER TILER SLATE THATCH DOORB DOORW LEAFM PINEM BARKM HULL BOARDM ENDGR CAVE CAVEF ROOTM FUR LIME DIRT CROP'.split()
SMOOTHN='GRASS PATH SANDM LEAFM PINEM SEA FOAM MOSSM WEED CROP TIDEW THATCH'.split()
def rgb(s):return hexs(*s.split())
def lum(c):return (c*[.3,.59,.11]).sum(-1,keepdims=True)
def pal(nm,time,look=None):
    c=rgb((look or {}).get(nm) or DAY[nm]);g=lum(c)
    if time=='day':sh=np.clip((c*.80+g*.20)*[.60,.66,.86]+[.02,.03,.07],0,1);return sh,c
    if time=='dusk':return np.clip((c*.62+g*.38)*[.36,.44,.72]+[.015,.03,.09],0,1),np.clip((c*.86+g*.14)*[1.08,.80,.50]+[.03,.0,.0],0,1)
    if time=='room':return np.clip((c*.80+g*.20)*[.56,.52,.62]+[.02,.02,.05],0,1),np.clip(c*[1.04,.96,.84],0,1)
    return np.clip((c*.70+g*.30)*[.40,.50,.74]+[.01,.03,.08],0,1),np.clip((c*.92+g*.08)*[1.04,.90,.70]+[.02,0,0],0,1) # 'cave'
LIGHT=dict(day=dict(sun=.92,sky=.27,lamp=.0),dusk=dict(sun=.0,sky=.25,lamp=1.0,moon=.42),room=dict(sun=.55,sky=.20,lamp=.8),cave=dict(sun=.10,sky=.24,lamp=1.,moon=.20))
def ink(a,time,px,E=.78,look=None,lamp=None,big=True,seed=1,litpane=None,sun=None):
    h,w=a.shape[:2];u=2.35*px/136;P=a[...,:3];N=a[...,3:6];m=a[...,6].astype(int);p=a[...,7].astype(int);ao=a[...,8];S=a[...,9] if sun is None else sun;F=a[...,10] if lamp is None else lamp;body=m>0;L=LIGHT[time]
    y,x=np.mgrid[0:h,0:w].astype('f4');n1=noise(h,w,26*u,seed);n2=noise(h,w,7*u,seed+1);per=5.2*u;fl=N[...,1]>.8;ny=np.clip(N[...,1]*.5+.5,0,1)
    q=np.abs((np.where(fl,(x*.42+y),np.where(np.abs(N[...,2])>.6,(x+y*.75),(x*-.35+y)))/per+n1*1.1)%1-.5)*2
    dep=np.where(body,P@np.array([0,np.sin(E),np.cos(E)],'f4'),-99);pp=np.where(body,p,-1);sil=np.zeros((h,w),bool);par=sil.copy()
    for dy,dx in((0,1),(1,0),(1,1),(1,-1)):
        k=np.roll(pp,(-dy,-dx),(0,1));e=np.roll(dep,(-dy,-dx),(0,1));par|=k!=pp;sil|=np.abs(e-dep)>.16
    for e in(sil,par):e[0]=e[-1]=False;e[:,0]=e[:,-1]=False
    nx=cv2.GaussianBlur(N,(0,0),.7);c=np.zeros((h,w),'f4')
    for dy,dx in((0,2),(2,0)):c=np.maximum(c,1-(nx*np.roll(nx,(-dy,-dx),(0,1))).sum(-1))
    d1=cv2.distanceTransform((~sil).astype('u1'),cv2.DIST_L2,5);d2=cv2.distanceTransform((~par).astype('u1'),cv2.DIST_L2,5);T=cv2.dilate(d2,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(int(9*u)|1,)*2))
    W=S*L['sun']+F*L['lamp'];C=L['sky']*(.45+.55*ny)+S*L.get('moon',0);v=(W+C)*(.46+.54*ao);b_=noise(h,w,150*u,9,2);v=v*(1+(.30 if time=='day' else .12)*b_*fl)+(n1*.11+n2*.05)*np.sqrt(np.clip(v,0,1))
    t0,t1,t2=(.085,.24,.80) if time in('day','room') else(.095,.24,.62);st=lambda t:np.clip((v-t)/.044+.5,0,1)[...,None]
    cr=np.zeros((h,w,3,3),'f4');wr=cr.copy()
    for k in np.unique(m):
        nm=NM[k-100] if 100<=k<100+len(NM) else {15:'EMBER',9:'GOLDM',18:'BOARDM',29:'IRONM',17:'SEA',34:'DARKM'}.get(int(k))
        if nm is None:continue
        z=m==k;a_,b=pal(nm,time,look)
        if nm=='PANE' and time!='day' and (litpane is None or litpane):a_=b=hexs('d8892c','ffc858','fff0b0')
        cr[z],wr[z]=a_,b
    wm=W/(W+C*1.15+1e-4)+n1*.10;wk=np.clip((wm-(.40 if time in('day','room') else .46))/.05+.5,0,1)[...,None];tone=lambda i:cr[:,:,i]*(1-wk)+wr[:,:,i]*wk
    im=tone(0)*(1-st(t1))+tone(1)*st(t1);im=im*(1-st(t2))+tone(2)*st(t2)
    pane=m==ID['PANE']
    if pane.any():
        if time=='day':
            r=((x+y*.9)/(16*u)+n1*.4)%1;im=np.where((pane&(r<.34))[...,None],tone(2),np.where(pane[...,None],np.where((v>.22)[...,None],tone(1),tone(0)),im))
        elif litpane is not False:im=np.where(pane[...,None],np.where((n1+n2*.6>.02)[...,None],cr[:,:,2],cr[:,:,1]),im)
    sea=(m==ID['SEA'])|(m==ID['TIDEW'])
    if sea.any():
        X,Z=P[...,0],P[...,2];f=np.sin(Z*9+1.7*np.sin(X*.9+Z*1.3)+n1*7);r=(f>.90)&(np.sin(X*2.1+Z*12+n2*6)>.15);ln_=tone(2);im=np.where((r&sea)[...,None],ln_,im)
        r2=(f<-.93)&(np.sin(X*1.7-Z*10+n2*6)>.35);im=np.where((r2&sea)[...,None],tone(0),im)
        d=cv2.distanceTransform(sea.astype('u1'),cv2.DIST_L2,5)/u;fo=((d<3.0+1.8*n2)|(np.abs(d-11-6*n1)<1.0+2.4*n2)|(np.abs(d-23-9*n1)<.4+2.6*n2))&sea;im=np.where(fo[...,None],np.minimum(ln_*1.12+.08,1),im)
    big_=np.isin(m,[ID[k] for k in HATCHN]);gg=np.clip((t1*1.45-v)/(t1*1.45-t0),0,1);th=.80*gg**.9;hat=np.clip((th-q)*per/2.2+.5,0,1)*big_*(gg>.04)
    blk=(1-st(t0)[...,0])*(m!=ID['FOAM'])*(m!=ID['SEA'])*(m!=ID['TIDEW']);dk=np.clip(1-v*1.1,0,1);ground=fl&np.isin(m,[ID[k] for k in('GRASS','PATH','SANDM','COBB','FLAG','DIRT','CAVEF')])
    w1=np.minimum((.95+.7*dk+1.1*n2+.6*n1)*u*1.1,.30*T+.38*u);w2=np.minimum((.32+.45*dk+.9*n2)*u*np.where(ground,.60,.88),.20*T+.12*u)
    ln=np.maximum(np.clip(w1-d1+.5,0,1),np.clip(w2-d2+.5,0,1));cc=np.clip((c-.36+.2*n2)/.12,0,1)*.9*~np.isin(m,[ID[k] for k in SMOOTHN]);ln=np.maximum(ln,cc);lf=np.isin(m,[ID[k] for k in('LEAFM','PINEM','WEED','MOSSM','THATCH')]);ln=np.maximum(ln,np.clip((c-.46+.3*n2)/.12,0,1)*.85*lf)
    ik=np.maximum(np.maximum(blk,hat),ln)*body
    for nm,gl in(('LAMPL','glass'),('EMBER','coal'),('GLOWM','green')):
        z=m==ID[nm]
        if z.any() and (time!='day' or nm!='LAMPL'):
            d=cv2.distanceTransform(z.astype('u1'),cv2.DIST_L2,5)/u+n2*1.6;k=GLOWS[gl];g=np.where((d>2.2)[...,None],hexs(k[2])[0],np.where((d>.9)[...,None],hexs(k[1])[0],hexs(k[0])[0]));im=np.where(z[...,None],g,im);ik=np.where(z,ln*.5,ik)
    im=im*(1-ik[...,None])+INK*ik[...,None];im=im*(1+noise(h,w,1.6*u,5,2)[...,None]*.055+noise(h,w,60*u,6,2)[...,None]*.06);im=np.clip(im*np.array([1.0,.99,.965],'f4')+np.array([.010,.009,.006],'f4'),0,1)
    db=cv2.distanceTransform((~body).astype('u1'),cv2.DIST_L2,5);al=np.where(body,1,np.clip((1.15+.9*n2)*u-db+.5,0,1));im=np.where(body[...,None],im,INK);return im,al
def shadow(a,px):
    # what it does to the light on the ground: sun kept, and how open the sky is
    g=a[...,11]>0;return np.where(g,a[...,9],1),np.where(g,a[...,8],1),g
def shots(cmd,env=None):
    p=subprocess.Popen(cmd,stdout=subprocess.PIPE,env={**os.environ,**(env or {})})
    while True:
        b=p.stdout.read(32)
        if len(b)<32:break
        W,H,C,A,ax,tag,px,E=map(int,np.frombuffer(b,'i4'));yield np.frombuffer(p.stdout.read(W*H*C*4),'f4').reshape(H,W,C),A,ax,tag,px/10,E/1e4
def out(im,al):return (np.dstack([im,al]).clip(0,1)*255+.5).astype('u1')
def webp(f,im,q=84):cv2.imwrite(f,im[...,[2,1,0,3]] if im.shape[2]==4 else im[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,q])
