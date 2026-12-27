# the harbour chart: paper, coast, hills, woods, a rose and a serpent, inked
import json,numpy as np,cv2,sys
sys.path.insert(0,'.');from inkfig import noise
P=json.load(open('plans/chart.json'));K=6;W,H=340*K,300*K;rng=np.random.default_rng(4)
INK=np.array([40,28,20],'f4')
def curve(p,m=14):
    p=np.array(p,'f4');n=len(p);o=[]
    for i in range(n):
        a,b,c,d=p[i-1],p[i],p[(i+1)%n],p[(i+2)%n]
        for k in range(m):
            t=k/m;o.append(.5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    return np.array(o)
n1,n2,n3=noise(H,W,300,1),noise(H,W,60,2),noise(H,W,9,3)
land=np.zeros((H,W),'u1')
for k,p in P.items():
    c=curve(p)*K;c+=np.stack([6*np.sin(np.arange(len(c))*.9)+4*np.sin(np.arange(len(c))*2.3),6*np.cos(np.arange(len(c))*1.1)],1)*.7;cv2.fillPoly(land,[np.round(c*16).astype('i4')],255,cv2.LINE_AA,4)
L=land>127;ds=cv2.distanceTransform((~L).astype('u1'),cv2.DIST_L2,5)/K;dl=cv2.distanceTransform(L.astype('u1'),cv2.DIST_L2,5)/K
im=np.ones((H,W,3),'f4')*[226,205,158];im*=(1+.10*(n1-.5)+.08*(n2-.5)+.05*(n3-.5))[...,None]
def wash(m,c,a):
    global im;im=im*(1-(m*a)[...,None])+im*np.array(c,'f4')/255*(m*a)[...,None]
wash((~L)*1.,[150,196,190],.55);wash((~L)*np.clip(1-ds/16+.5*(n2-.5),0,1),[96,160,166],.55)
wash(L*1.,[232,214,150],.35);wash(L*np.clip(1-dl/7+.6*(n2-.5),0,1),[214,166,98],.55)
ink=np.zeros((H,W),'f4')
def line(pts,w,a=1.):
    q=np.zeros((H,W),'u1');cv2.polylines(q,[np.round(np.array(pts)*K*16).astype('i4')],False,255,max(1,int(round(w*K))),cv2.LINE_AA,4);np.maximum(ink,q/255.*a,ink)
def poly(pts,c,w=.9):
    q=np.zeros((H,W),'u1');cv2.fillPoly(q,[np.round(np.array(pts)*K*16).astype('i4')],255,cv2.LINE_AA,4);k=(q/255.)[...,None]
    global im,ink;im=im*(1-k)+np.array(c,'f4')*k;ink*=1-k[...,0]
    line(list(pts)+[pts[0]],w)
cs,_=cv2.findContours(land,cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)
q=np.zeros((H,W),'u1');cv2.drawContours(q,cs,-1,255,int(1.7*K),cv2.LINE_AA);ink=np.maximum(ink,q/255.)
wob=ds+.9*(n2-.5)
for i,(r,w) in enumerate([(3.4,.55),(6.6,.42),(10.8,.32)]):
    k=np.clip((w-np.abs(wob-r))*K+.5,0,1)*(noise(H,W,34,20+i)>.30+.10*i)*(~L);ink=np.maximum(ink,k*.8)
# hachures on the land side of the coast, from the light
yy,xx=np.mgrid[0:H,0:W].astype('f4');h=np.abs(((xx*.7+yy*.7)/K/2.3)%1-.5)*2;gy=cv2.Sobel(cv2.GaussianBlur(land.astype('f4'),(0,0),K*2),cv2.CV_32F,1,1,ksize=5);sh=cv2.GaussianBlur(land.astype('f4'),(0,0),K*2);sh=np.roll(sh,(-3*K,-3*K),(0,1))-sh
ink=np.maximum(ink,np.clip((.42-h)*K*.9,0,1)*(sh<-26)*L*.75)
def hill(x,y,s,c=(206,176,112)):
    a=[[x-s,y],[x-s*.55,y-s*.62],[x-s*.08,y-s*.98],[x+s*.18,y-s*.90],[x+s*.6,y-s*.45],[x+s,y]];a=curve(a+[[x,y+.5]],5)
    a=np.array([v for v in a if v[1]<=y+.2]);poly(a,c,.8)
    for i in range(4):
        t=.15+i*.19;line([[x+s*(.10+t*.9)-.4,y-s*(.86-t*.92)],[x+s*(.02+t*.62),y-s*(.40-t*.42)]],.5,.85)
def tree(x,y,s=2.6,c=(126,150,88)):
    a=[[x-s*.62,y-s*.35],[x-s*.4,y-s*1.05],[x,y-s*1.75],[x+s*.4,y-s*1.05],[x+s*.62,y-s*.35]];poly(a,c,.62);line([[x,y-s*.3],[x,y+s*.25]],.7);line([[x+s*.12,y-s*1.0],[x+s*.36,y-s*.45]],.45)
def on(x,y,m=5):
    i,j=int(y*K),int(x*K);return 0<=i<H and 0<=j<W and dl[i,j]>m
keep=[(52,84,17),(128,100,20),(239,116,16),(106,170,14)]
pts=[]
def free(x,y,r):return all((x-a)**2+((y-b)*1.3)**2>(r+q)**2 for a,b,q in pts) and all((x-a)**2+(y-b)**2>c*c for a,b,c in keep)
it=[]
for _ in range(900):
    x,y=rng.uniform(4,336),rng.uniform(10,298)
    if x<96 and y<78:
        if on(x,y,3) and free(x,y,1.9):pts.append((x,y,1.6));it.append((y,'t',x,rng.uniform(2.4,3.3)))
    elif on(x,y,8) and free(x,y,8) and y<62:pts.append((x,y,7.5));it.append((y,'h',x,rng.uniform(6.5,9.5)))
    elif on(x,y,3.4) and free(x,y,3) and rng.random()<.5:pts.append((x,y,2.5));it.append((y,'t' if rng.random()<.7 else 'h',x,rng.uniform(2.2,3.0)))
for y,k,x,s in sorted(it):(tree if k=='t' else hill)(x,y,s)
def house(x,y,s,c=(196,84,58)):
    poly([[x-s,y],[x-s,y-s*.9],[x+s,y-s*.9],[x+s,y]],(236,220,182),.6);poly([[x-s*1.25,y-s*.85],[x-s*.7,y-s*1.75],[x+s*.7,y-s*1.75],[x+s*1.25,y-s*.85]],c,.65);line([[x,y],[x,y-s*.5]],.8)
for x,y,s in((116,88,2.7),(124,83,3.0),(133,86,3.2),(141,90,2.6),(121,93,2.4),(130,94,2.6)):house(x,y,s)
poly([[148,86],[148.6,75],[151.4,75],[152,86]],(236,220,182),.7);poly([[147.8,75.4],[150,70.6],[152.2,75.4]],(224,150,60),.7)
for i in range(7):a=-2.6+i*.35;line([[150+4*np.cos(a),73+4*np.sin(a)],[150+7*np.cos(a),73+7*np.sin(a)]],.4,.8)
line([[126,104],[126,112]],1.3);line([[130,104],[130,110]],1.1)
# the rose, with lines running out from it
cx,cy=292,232
for i in range(16):
    a=i*np.pi/8;q=np.zeros((H,W),'u1');cv2.line(q,(int(cx*K),int(cy*K)),(int((cx+500*np.cos(a))*K),int((cy+500*np.sin(a))*K)),255,2,cv2.LINE_AA);ink=np.maximum(ink,q/255.*(~L)*.20)
for r in(23,20.6):line([[cx+r*np.cos(t),cy+r*np.sin(t)] for t in np.linspace(0,6.2832,90)],.6 if r>22 else .4)
for o,R,w in((np.pi/4,17,3.4),(0,27,4.4)):
    for i in range(4):
        a=i*np.pi/2+o;t=[cx+R*np.sin(a),cy-R*np.cos(a)]
        for s,c in((-1,(238,222,184)),(1,(190,66,44) if o==0 else (70,54,44))):poly([[cx,cy],[cx+w*np.sin(a+s*np.pi/4)*1.2,cy-w*np.cos(a+s*np.pi/4)*1.2],t],c,.55)
# a serpent in three humps
sx,sy=150,232
for i,(w,h_) in enumerate(((9,13),(8,10),(6,7))):
    x=sx+i*21;o=[[x-w,sy],[x-w*.9,sy-h_*.7],[x,sy-h_],[x+w*.9,sy-h_*.7],[x+w,sy]];n=[[x+w*.42,sy],[x+w*.34,sy-h_*.42],[x,sy-h_*.55],[x-w*.34,sy-h_*.42],[x-w*.42,sy]]
    poly(np.vstack([curve(o,4)[:17],curve(n,4)[:17]]),(118,158,138),.85)
    for j in range(5):a=np.pi*(.18+.16*j);line([[x-np.cos(a)*w*.95,sy-np.sin(a)*h_*.98],[x-np.cos(a)*w*.72,sy-np.sin(a)*h_*.80]],.5)
    line([[x-w-4,sy+.6],[x-w-1,sy],[x-w+3,sy+.8],[x+w-2,sy],[x+w+4,sy+.8]],.55)
hd=curve([[136,232],[134,220],[130,213],[122,212],[114,216],[112,219],[120,220],[125,222],[127,232]],5);poly(hd,(118,158,138),.9);poly([[124,211.6],[127,206],[129.5,212.6]],(190,66,44),.6);line([[122,215.4],[122.1,215.4]],1.5);line([[112.5,219],[107,219.6],[105,218]],.6);line([[122,232.8],[128,232],[140,232.8]],.55)
tl=[[206,232],[208,224],[213,220],[219,221],[215,224.5],[213,232]];poly(tl,(118,158,138),.8)
# soundings and small waves on the open water
for _ in range(70):
    x,y=rng.uniform(18,322),rng.uniform(120,286);i,j=int(y*K),int(x*K)
    if ds[i,j]<15 or (x-cx)**2+(y-cy)**2<33**2 or (98<x<224 and 200<y<240) or any((x-a)**2+(y-b)**2<22**2 for a,b in((250,178),(42,154),(196,262),(106,170))):continue
    w=rng.uniform(2.4,4);line([[x-w,y],[x-w*.4,y-1.1],[x+.2,y+.2],[x+w*.5,y-1.1],[x+w,y]],.45,.65)
ink*=.86+.14*(n3>.34)
im=im*(1-ink[...,None])+INK*ink[...,None]
# the frame, then the torn, browned edge
e=np.minimum(np.minimum(xx,W-xx),np.minimum(yy,H-yy))/K;t=e-1.4-2.4*(n2-.5)-1.0*(n3-.5)
for r,w in((9.6,.75),(7.2,.35)):k=np.clip((w-np.abs(e-r))*K*.8+.5,0,1);im=im*(1-.9*k[...,None])+INK*.9*k[...,None]
b=np.clip(1-e/7.4,0,1);im*=(1-b[...,None]*np.array([.18,.30,.44]))
d=np.abs(((xx+yy)/K/6.0)%1-.5)*2;im=np.where(((e>7.4)&(e<9.4)&(d<.5))[...,None],im*.0+INK*.55+im*.45,im)
a=np.clip(t*K+.5,0,1);im=im*(np.clip((t-.9)*K+.5,0,1))[...,None]+INK*(1-np.clip((t-.9)*K+.5,0,1))[...,None]
o=np.dstack([im[...,::-1],a*255]).clip(0,255);o[...,:3]*=a[...,None];o=cv2.resize(o,(1020,900),interpolation=cv2.INTER_AREA);o[...,:3]/=np.maximum(o[...,3:]/255,1e-3)
cv2.imwrite('out/chart.webp',o.clip(0,255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,88]);cv2.imwrite('out/tmp/chart.png',o[...,:3].clip(0,255).astype('u1'))
