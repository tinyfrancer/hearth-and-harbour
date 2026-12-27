# Puts the title's harbour together: sky, hills, the town over the water and what it shows back.
import cv2,json,os,numpy as np
from ramps import hexs,INK
from inkfig import noise
from inkland import webp
W,H,WL,CX=2600,2600,1480,1300;O='out/title';os.makedirs(O,exist_ok=True)
y,x=np.mgrid[0:H,0:W].astype('f4');n1=noise(H,W,420,3);n2=noise(H,W,60,4);n3=noise(H,W,14,5)
hx=lambda s:np.array(hexs(s)[0],'f4')
im=np.zeros((H,W,3),'f4')
S=[(-400,'0b1128'),(330,'121c3f'),(560,'1b2d58'),(760,'2a4a78'),(920,'3f6f92'),(1040,'6d99a2'),(1120,'b5b896'),(1180,'e8c88c')]
v=y+n1*70+n2*10+n3*3;im[:]=hx(S[0][1])
for a,c in S:
    k=np.clip((v-a)/2.2+.5,0,1)[...,None];im=im*(1-k)+hx(c)*k
    d=np.abs(v-a);t=np.clip((1.1+2.2*n2+1.2*n3)-d*.8,0,1)*.35;im=im*(1-t[...,None])+INK*t[...,None]
im*=1+(noise(H,W,5,8)*.03+noise(H,W,240,9)*.05)[...,None]
# hatching where the sky is darkest
q=np.abs(((x*.35+y)/11+n2*.5)%1-.5)*2;h=np.clip((.42-(y-120+n1*160)/900-q)*4+.3,0,1)*.0
def over(b,a,x0,y0):
    h,w=a.shape[:2];X0,Y0=max(0,-x0),max(0,-y0);X1,Y1=min(w,b.shape[1]-x0),min(h,b.shape[0]-y0)
    if X1<=X0 or Y1<=Y0:return
    s=a[Y0:Y1,X0:X1];k=s[...,3:];z=b[y0+Y0:y0+Y1,x0+X0:x0+X1];z[:]=z*(1-k)+s[...,:3]*k
def shape(mask,col,edge=2.2,hat=0.,dark=None):
    global im
    d=cv2.distanceTransform((mask>.5).astype('u1'),cv2.DIST_L2,5);k=(mask>.5)[...,None];c=np.broadcast_to(hx(col),im.shape).copy()
    if dark is not None:c=np.where((n2+n1*.8>.12)[...,None],c,hx(dark))
    if hat:
        g=np.abs(((x*.42+y)/9+n2*1.2)%1-.5)*2;t=np.clip((hat*(.55+.9*n1+.5*n2)-g)*4+.5,0,1);c=c*(1-t[...,None]*.7)+INK*t[...,None]*.7
    l=np.clip(edge*(1+1.2*n2)-d+.5,0,1)*(mask>.5);c=c*(1-l[...,None])+INK*l[...,None];im=np.where(k,c,im)
# stars and the moon
rng=np.random.default_rng(5);stars=[]
for i in range(150):
    sx,sy=int(rng.uniform(20,W-20)),int(80+rng.beta(1,2.2)*780);r=rng.choice([1.3,1.8,2.6],p=[.6,.3,.1]);stars.append([sx,sy,float(r)])
    d=np.hypot(x[sy-8:sy+9,sx-8:sx+9]-sx,y[sy-8:sy+9,sx-8:sx+9]-sy);k=np.clip(r-d+.5,0,1)[...,None]*.85;im[sy-8:sy+9,sx-8:sx+9]=im[sy-8:sy+9,sx-8:sx+9]*(1-k)+hx('fff1cf')*k
mx,my,R=1775,905,44;d=np.hypot(x-mx,y-my);d2=np.hypot(x-mx-20,y-my-9);gl=np.exp(-(d/190)**2)[...,None]*.20;im=im*(1-gl)+hx('ffe9b8')*gl
k=np.clip(R-d+.5,0,1)*np.clip(d2-R*.86+.5,0,1);ou=np.clip(R+3.5-d,0,1)*np.clip(d2-R*.86+4,0,1);im=im*(1-ou[...,None])+INK*ou[...,None];im=im*(1-k[...,None])+hx('fff1cf')*k[...,None]
# clouds: long flat lumps lit from below
for cx,cy,w,hh in((520,800,240,24),(2020,860,300,28),(980,960,330,24),(1560,1030,220,18),(300,1015,300,22),(2360,980,260,22),(1240,700,170,16)):
    t=(x-cx)/w;top=cy-hh*np.clip(1-t*t,0,1)*(1+.9*noise(H,W,70,int(cx)))-2;m=(np.abs(t)<1)&(y>top)&(y<cy+6*np.clip(1-t*t,0,1));dd=cv2.distanceTransform(m.astype('u1'),cv2.DIST_L2,5)
    c=np.where((y>cy-hh*.32+n2*8)[...,None],hx('f0cf96'),hx('8fb0b0'));l=np.clip(1.7*(1+n2)-dd+.5,0,1);c=c*(1-l[...,None])+INK*l[...,None];im=np.where(m[...,None],c,im)
def ridge(base,amp,sc,s):return base-amp*(noise(1,W,sc,s)[0]*1.5+.5*noise(1,W,sc/4,s+1)[0]) if 0 else base-amp*sum(np.sin(np.arange(W)/(sc/k)+s*k*1.7)/k for k in(1,2,3.3))
r=ridge(1120,38,300,1);shape(y>r[None],'3d6684',2.4,.55)
r=ridge(1190,30,210,4);shape(y>r[None],'2b4c6e',2.4,.75)
P={}
def pr(n,s,tint=None,mix=0):
    a=cv2.imread(f'out/tmp/title/{n}.png',-1).astype('f4')/255;J=json.load(open(f'out/tmp/title/{n}.json'));a=a[...,[2,1,0,3]];a[...,:3]*=a[...,3:]
    a=cv2.resize(a,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);a[...,:3]/=np.maximum(a[...,3:],1e-3)
    if tint is not None:a[...,:3]=a[...,:3]*(1-mix)+hx(tint)*mix
    return a,J['ax']*s,J['A']*s
def put(n,s,X,Y,tint=None,mix=0,cut=None,flip=False):
    a,ax,A=pr(n,s,tint,mix)
    if flip:a=a[:,::-1];ax=a.shape[1]-ax
    if cut is not None:a=a[:int(A+cut)].copy()
    over(im,a,int(round(X-ax)),int(round(Y-A)))
# the wood behind the town
for row,(by,sc,mx_) in enumerate(((1310,.30,.62),(1350,.36,.42),(1392,.42,.24))):
    X=-30+row*23
    while X<W+60:
        gap=abs(X-CX);sc_=sc*rng.uniform(.8,1.15);yy=by+rng.uniform(-10,10)
        if not(row>0 and gap<430):put(rng.choice(['pine','pine_2','pine_3']),sc_,X,yy,'2f5576',mx_,cut=2)
        X+=rng.uniform(26,48)*(1+row*.25)
# the hill the house stands on
hill=1420-225*np.exp(-((np.arange(W)-CX)/330.)**4)-14*np.sin(np.arange(W)/60.);ground=np.minimum(hill,1408+8*np.sin(np.arange(W)/90.))
shape(y>ground[None],'33584f',3.2,.62,'2b4a4c')
# tufts and the path up
for i in range(230):
    X=rng.uniform(0,W);g=ground[int(X)];Y=rng.uniform(g+4,g+190)
    if Y>1412:continue
    for k in(-1,0,1):cv2.line(im,(int(X+k*3),int(Y)),(int(X+k*6),int(Y-9)),INK.tolist(),2,cv2.LINE_AA)
pts=np.array([[1312,1212],[1376,1250],[1250,1292],[1392,1340],[1300,1382],[1330,1420]],'f4');from numpy import interp
t=np.linspace(0,len(pts)-1,90);c=np.stack([interp(t,range(len(pts)),pts[:,0]),interp(t,range(len(pts)),pts[:,1])],1);c=cv2.GaussianBlur(c.astype('f4'),(1,9),2)
for wd,co in((1.0,INK),(.72,hx('b98f63'))):
    for i in range(len(c)-1):cv2.line(im,tuple(int(v) for v in c[i]),tuple(int(v) for v in c[i+1]),co.tolist(),max(2,int((9+17*i/len(c))*wd)),cv2.LINE_AA)
put('oak',.30,1530,1262,'2f5a5a',.12,cut=2);put('bush',.40,1118,1240,None,0,cut=2);put('bush',.34,1470,1250,None,0,cut=2)
put('house',.33,1300,1222,None,0,cut=3)
# the quay
q,ax,A=pr('quay',.5);Y0=WL-76;over(im,q[:int(A+76)],int(CX-ax),int(Y0-A))
for X in(-20,150,2010,2190,2420):put('oak',rng.uniform(.42,.5),X,1412,'2b5060',.2,cut=2)
put('tavern',.5,905,1412,None,0,cut=3);put('smithy',.5,1650,1412,None,0,cut=3)
for X in(300,560):put('house',.44,X-60,1410,None,0,cut=3)
put('tavern',.42,2180,1408,None,0,cut=3,flip=True)
for X in(1190,1345,2010,690,410):put('lamp',.5,X,1416,None,0,cut=3)
for X,n in((1235,'barrel'),(1262,'crate'),(1420,'barrel'),(1880,'crate'),(1905,'barrel')):put(n,.5,X,1420,None,0,cut=3)
lamps=[[X,1416-int(3.1*84*.5*.99)] for X in(1190,1345,2010,690,410)]
# a warm bloom round each lamp and window bank
def bloom(X,Y,R,a):
    global im
    k=np.exp(-(((x-X)**2+(y-Y)**2)/R**2))[...,None]*a;im=im+(1-im)*k*hx('ffb45c')
for X,Y in lamps:bloom(X,Y,62,.42)
bloom(1590,1350,80,.35);bloom(905,1360,230,.16);bloom(1300,1190,90,.18)
land=im[:WL].copy()
# the water shows it back
deep=np.clip((y[WL:]-WL)/(H-WL),0,1);dy=y[WL:]-WL
wob=(noise(H-WL,W,26,31)*9+np.sin(dy/6.5+n1[WL:]*9)*5)*(.35+1.8*deep);src=np.clip(WL-2-dy*1.18-np.abs(wob)*.5,0,WL-1);sx=np.clip(x[WL:]+wob*.9,0,W-1)
ref=cv2.remap(land,sx.astype('f4'),src.astype('f4'),cv2.INTER_LINEAR);g=(ref*[.3,.59,.11]).sum(-1,keepdims=True)
wat=(ref*.86+g*.14)*np.array([.62,.72,.82],'f4');base=hx('14294d')*(1-deep[...,None])+hx('0d1836')*deep[...,None];k=np.clip(.30+.62*deep,0,1)[...,None];lit=np.clip((g-.45)*3,0,1);k=k*(1-.65*lit*(1-deep[...,None]*.8));w_=wat*(1-k)+base*k
# strokes of light and dark across it, longer as they come nearer
per=9+34*deep;ph=np.cumsum(1/per[:,:1],0);row=np.floor(ph+n1[WL:]*.4);f=(ph+n1[WL:]*.4)%1
L=150+620*deep;seg=noise(H-WL,W,60,77);z=np.sin(x[WL:]/L*6.28+row*2.399+seg*2.2)
th=.10+.03*n2[WL:];a_=np.clip((th*np.clip((z-.35)*2.2,0,1)-np.abs(f-.5))*per/1.6+.4,0,1);b_=np.clip((th*1.15*np.clip((-z-.25)*2,0,1)-np.abs(f-.32))*per/1.6+.4,0,1)
w_=w_*(1-a_[...,None]*.42)+hx('8fb9bd')*a_[...,None]*.42;w_=w_*(1-b_[...,None]*.7)+INK*b_[...,None]*.7
im[WL:]=w_
e=np.clip(3.4+2*n2-np.abs(y-WL),0,1)[...,None];im=im*(1-e)+INK*e
# the ship, with its own likeness under it
a,ax,A=pr('ship',.56);X0,Y=int(1360-ax),WL+46;a=a[:int(A+4)]
rf=a[::-1].copy();hh=rf.shape[0];yy,xx=np.mgrid[0:hh,0:rf.shape[1]].astype('f4');wb=np.sin(yy/6.5)*3+noise(hh,rf.shape[1],22,5)*7
rf=cv2.remap(rf,xx+wb,yy*1.2,cv2.INTER_LINEAR,borderMode=cv2.BORDER_CONSTANT);rf[...,:3]=rf[...,:3]*.45+hx('12264a')*.4;rf[...,3]*=np.clip(1-yy/ (hh*.62),0,1)*.86;over(im,rf,X0,Y);over(im,a,X0,int(Y-A))
bloom(X0+ax+4.3*47,Y-3.1*47*1.3,90,.22)
for i in range(16):
    s=rng.uniform(-150,250);yy=Y+rng.uniform(-3,8);cv2.line(im,(int(1360+s),int(yy)),(int(1360+s+rng.uniform(20,60)),int(yy)),hx('b9d6d2').tolist(),2,cv2.LINE_AA)
put('buoy',.5,1880,1700,None,0,cut=2)
im=im.clip(0,1);u=(im*255+.5).astype('u1');cv2.imwrite(f'{O}/harbour.webp',u[...,::-1],[cv2.IMWRITE_WEBP_QUALITY,80])
j=cv2.imread('out/tmp/title/jetty.png',-1);J=json.load(open('out/tmp/title/jetty.json'));k=np.where((j[...,3]>5).any(1))[0];j=j[k[0]:k[-1]+1];cv2.imwrite(f'{O}/jetty.webp',j,[cv2.IMWRITE_WEBP_QUALITY,84])
json.dump(dict(w=W,h=H,water=WL,cx=CX,stars=sorted(stars,key=lambda s:-s[2])[:40],lamps=lamps,chimneys=[[1328,1078],[1062,1194],[1520,1190]],jetty=[int(j.shape[1]),int(j.shape[0]),J['ax'],int(J['A']-k[0])]),open(f'../game/ink/title.json','w'))
print(os.path.getsize(f'{O}/harbour.webp')//1024,os.path.getsize(f'{O}/jetty.webp')//1024,j.shape,J['ax'],J['A']-k[0]);cv2.imwrite('out/tmp/m.png',cv2.resize(u[...,::-1],None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA))
