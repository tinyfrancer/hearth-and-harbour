# The town's ground, inked in bands: shadows laid into the light first, then lamps, then ink. Cut into tiles.
import sys,json,os,subprocess,numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor
import inkland;from inkland import *;from inkfig import noise as full
W,H=4320,6408;S=3;O='out/town';T=json.load(open('plans/town.json'));_n={}
class Win:y0=0
def noise(h,w,s,seed,o=3):
    if w!=W:return full(h,w,s,seed,o)
    k=(s,seed,o)
    if k not in _n:_n[k]=full(H,W,s,seed,o)
    return _n[k][Win.y0:Win.y0+h]
inkland.noise=noise
LAMPS=[] # x, y (art px, on the ground), strength, reach in metres
for p in T['layout']:
    if p['id']=='lamp':LAMPS.append((p['x']+13,p['base'],1.25,2.0))
    if p['id']=='tavern':LAMPS+=[(p['x']+267+dx,1112,.85,1.0) for dx in(-190,-95,95,190)]+[(p['x']+309,1112,1.1,1.3)]
    if p['id']=='smithy':LAMPS+=[(p['x']+177,1114,2.0,1.9),(p['x']+375,1110,.6,.9)]
    if p['id']=='house':LAMPS+=[(p['x']+178-95,680,.9,1.1),(p['x']+178+73,680,.9,1.1)]
    if p['id']=='rowboat':LAMPS.append((p['x']+130,p['base'],.6,1.2))
    if p['id']=='ship':LAMPS+=[(p['x']+470,p['base']+6,.8,2.0)]
def lamps(x,y):
    F=0
    for lx,ly,pw,r in LAMPS:
        dx=(x-lx)/45.33;dy=(y-ly)/31.87;d=np.sqrt(dx*dx+dy*dy)/r;F=F+pw/(1+d*d*2.2+d**4*.6)*(d<6)
    return F
def shadows():
    s=np.full((H,W),255,'u1');o=s.copy();kinds={}
    for p in T['layout']:
        if p['id'] in('gull','crab') or p['id'].endswith('_smoke') or p['layer']=='above':continue
        if p['id'] not in kinds:z=np.load(f"{O}/{p['id']}.sh.npz");kinds[p['id']]=(z['s'],z['o'],int(z['ax']),int(z['A']))
        a,b,ax,A=kinds[p['id']];f=T['pieces'][p['id']];X=(p['x']+f['foot'])*S-ax;Y=(p['y']+f['base'])*S-A;h,w=a.shape;y0,x0=max(0,-Y),max(0,-X);y1,x1=min(h,H-Y),min(w,W-X)
        if y1<=y0 or x1<=x0:continue
        for d,q in((s,a),(o,b)):v=d[Y+y0:Y+y1,X+x0:X+x1];np.minimum(v,q[y0:y1,x0:x1],out=v)
    return s,o
def blade(x,l,w,k):
    t=np.linspace(0,1,7);cx=x+k*l*t*t;cy=-l*t;ww=w*(1-t)**.8;return np.concatenate([np.stack([cx-ww,cy],1),np.stack([cx+ww,cy],1)[::-1]])
def tufts():
    r=np.random.RandomState(4);out=[]
    from subprocess import run
    for _ in range(5200):
        x,y=r.randint(8,1432),r.randint(20,1090);q=r.rand();out.append((x,y,q,r.randint(1<<30)))
    dr=[(900,796,26,6,30,(0,1)),(1112,796,24,6,26,(3,2,0)),(632,410,16,8,22,(1,)),(770,960,20,8,26,(0,4)),(1236,902,24,7,28,(1,0)),(1100,470,28,12,40,(3,4,0)),(300,880,30,10,38,(1,0)),(480,300,20,9,26,(4,2)),(96,590,18,7,20,(0,)),(1330,620,22,9,26,(2,1)),(560,1000,18,6,20,(3,0))]
    for x,y,rx,ry,n,cs in dr:
        for i in range(n):a=r.rand()*6.283;q=np.sqrt(r.rand());out.append((x+rx*q*np.cos(a),y+ry*q*np.sin(a),2+cs[i%len(cs)],r.randint(1<<30)))
    for _ in range(230):
        x,y=r.randint(4,360),r.randint(1408,1556);out.append((x,y,20+r.rand(),r.randint(1<<30)))
    return sorted(out,key=lambda t:t[1])
def shore(X,Y,im,sd,q,tt):
    r=np.random.RandomState(sd);k=q-20;T=lambda c:(hexs(c)[0]*tt).tolist()
    if k<.80:
        l=8+r.rand()*18;t=np.linspace(-1,1,9);h=3+r.rand()*3;up=np.stack([t*l,-h*(1-t*t)],1);lo=np.stack([t*l,-h*(1-t*t)+1.7*(1-t*t)],1)[::-1];stamp(im,X,Y,[np.concatenate([up,lo])],[T('c9a062')],.01)
    elif k<.90:
        a=np.linspace(0,6.283,12)[:-1];w=4+r.rand()*5;stamp(im,X,Y,[np.stack([w*np.cos(a)*(1+.15*np.sin(a*3+k*90)),w*.62*np.sin(a)],1)],[T(['b9b6b0','9a97a0','d8d0c0'][sd%3])])
    elif k<.96:
        a=np.linspace(3.5,5.9,7);w=8;f=np.concatenate([[[-2,0]],np.stack([w*np.cos(a),w*np.sin(a)*1.1],1),[[2,0]]]);stamp(im,X,Y,[f]+[np.array([[0,-1],[w*.8*np.cos(b)-.6,w*.88*np.sin(b)],[w*.8*np.cos(b)+.6,w*.88*np.sin(b)]]) for b in(4.1,4.7,5.3)],[T(['f3c2ae','fbe9d2','e8a0a0'][sd%3])]+[T('a8604e')]*3,1.1)
    elif k<.98:
        a=np.arange(10)*.6283-1.57;w=np.where(np.arange(10)%2,4,11);stamp(im,X,Y,[np.stack([w*np.cos(a),w*.8*np.sin(a)],1)],[T('e8704a')])
    else:stamp(im,X,Y,[blade(-5,13,2.6,-.25),blade(0,17,2.8,.1),blade(5,12,2.6,.3)],[T('4c7a3a'),T('6a9a44'),T('4c7a3a')])
FL=['ffffff','ffd84a','ff9ab8','e8604a','6a8ee8']
def stamp(im,cx,cy,ps,cs,out=1.25):
    S4=4;lo=np.min([p.min(0) for p in ps],0)-4;hi=np.max([p.max(0) for p in ps],0)+4;x0,y0=int(cx+lo[0]),int(cy+lo[1]);x1,y1=int(cx+hi[0])+1,int(cy+hi[1])+1
    if x0<0 or y0<0 or x1>=im.shape[1] or y1>=im.shape[0]:return
    cv=np.zeros(((y1-y0)*S4,(x1-x0)*S4,4),'f4')
    for k in(0,1):
        for p,c in zip(ps,cs):
            q=((p+[cx-x0,cy-y0])*S4).astype('i4')[None]
            if k==0:cv2.polylines(cv,q,True,tuple(INK.tolist())+(1.,),int(out*2*S4),cv2.LINE_AA);cv2.fillPoly(cv,q,tuple(INK.tolist())+(1.,))
            else:cv2.fillPoly(cv,q,tuple(c)+(1.,),cv2.LINE_AA)
    cv=cv2.resize(cv,(x1-x0,y1-y0),interpolation=cv2.INTER_AREA);a=np.clip(cv[...,3:],0,1);z=im[y0:y1,x0:x1];im[y0:y1,x0:x1]=z*(1-a)+cv[...,:3]
def growth(im,m,y0,time,TU,F):
    G=ID['GRASS'];tint=np.array([1,1,1.]) if time=='day' else np.array([.40,.50,.80])
    for x,y,q,sd in TU:
        X,Y=int(x*3),int(y*3)-y0
        if q>=20:
            if 0<=Y<m.shape[0] and m[Y,X]==ID['SANDM'] and m[min(Y+24,m.shape[0]-1),X]!=ID['SEA'] and m[max(Y-20,0),X]==ID['SANDM']:shore(X,Y,im,sd,q,tint)
            continue
        if not(0<=Y<m.shape[0] and 0<=X<W) or (m[Y,X]!=G and q<2):continue
        r=np.random.RandomState(sd);l=F[Y,X]>.35 and time!='day';tt=np.array([1.05,.85,.55]) if l else tint
        if q<.62:c=hexs(['a9c95a','6f9a3c','cfe07c'][sd%3])[0]*tt;stamp(im,X,Y,[blade((i-2)*3.2+r.randn(),12+r.rand()*13,1.9,(i-2)*.16+r.randn()*.12) for i in range(5)],[c.tolist()]*5)
        elif q>=2:
            f=hexs(FL[int(q-2)])[0]*tt;a=np.linspace(0,6.283,11)[:-1];k=1+.35*(np.arange(10)%2);p=np.stack([1+4.2*np.cos(a)*k,-11+3.8*np.sin(a)*k],1);g=(hexs('5b9a44')[0]*tt).tolist();stamp(im,X,Y,[blade(0,11,1.2,.1),p],[g,f.tolist()],1.0)
_g={}
def band(a):
    y0,y1,time=a;pad=60;Y0,Y1=max(0,y0-pad),min(H,y1+pad);Win.y0=Y0
    if 'sh' not in _g:_g['sh']=np.load('out/tmp/town.sh.npy',mmap_mode='r');_g['tu']=tufts()
    b=np.frombuffer(subprocess.run(['./ground',str(Y0),str(Y1)],stdout=subprocess.PIPE).stdout,'f4').reshape(Y1-Y0,W,12).copy();s,o=_g['sh'][0,Y0:Y1]/255.,_g['sh'][1,Y0:Y1]/255.;b[...,9]*=s;b[...,8]*=.35+.65*o
    y,x=np.mgrid[Y0:Y1,0:W].astype('f4');F=lamps((x+.5)/3,(y+.5)/3)*(.55+.45*b[...,8])*np.clip(b[...,4]*.8+.3,0,1);m=b[...,6].astype(int);sea=(m==ID['SEA'])|(m==ID['TIDEW']);F=np.where(sea,F*.45,F).astype('f4')
    im,al=ink(b,time,136,lamp=F if time!='day' else F*0,look=dict(SEA='1f6c94 3a9cb8 86d0d0') if time=='day' else dict(SEA='1c5c88 2f7f9e 6cc0c4'));growth(im,m,Y0,time,_g['tu'],F)
    return y0,time,(im[y0-Y0:y1-Y0].clip(0,1)*255+.5).astype('u1')
if __name__=='__main__':
    s,o=shadows();np.save('out/tmp/town.sh.npy',np.stack([s,o]));times=sys.argv[1:] or ['day','dusk'];B=801;os.makedirs(f'{O}/ground',exist_ok=True)
    for time in times:
        full_=np.zeros((H,W,3),'u1')
        with ProcessPoolExecutor(3) as ex:
            for y0,t,im in ex.map(band,[(y,min(H,y+B),time) for y in range(0,H,B)]):full_[y0:y0+len(im)]=im
        np.save(f'out/tmp/town.{time}.npy',full_);n=0;Q=1080
        for j in range(0,H,Q):
            for i in range(0,W,Q):f=f'{O}/ground/{time}-{i//Q}-{j//Q}.webp';webp(f,full_[j:j+Q,i:i+Q],80);n+=os.path.getsize(f)
        print(time,n//1024,'KB',flush=True)
