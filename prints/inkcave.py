# The dungeon rooms: every room's ground dry, then each rise of the tide as what it changes; the burrow lit and dark.
import sys,json,os,numpy as np,cv2,time as _t
from concurrent.futures import ProcessPoolExecutor
from inkland import *
from inkground import stamp,blade,shore
O='out/rooms';J=json.load(open('plans/kinds.json'));TH=dict(grotto=0,tidepool=1,burrow=2)
CODE=dict(wall_top=0,wall_face=0,wall_face_high=0,rock_floor=1,sand=2,planks=3,shallows=4,deep_water=5,door_side_open=6)
LIGHT['cave']=dict(sun=.0,sky=.34,lamp=.95,moon=.20)
def grid(k,l):
    r=J[k];g=[[CODE[x] for x in row] for row in r['levels'][str(l)]];[row.__setitem__(i,3) for row in g for i in range(1,len(row)-1) if r['theme']=='burrow' and row[i]==1 and row[i-1]==3 and row[i+1]==3];f=f"out/tmp/hr/g-{k.replace('/','-')}-{l}.txt";open(f,'w').write(f"{len(g[0])} {len(g)}\n"+'\n'.join(''.join(map(str,x)) for x in g));return f,len(g[0]),len(g)
def small(im,m,th,seed,tt):
    r=np.random.RandomState(seed);H,W=m.shape;T=lambda c:(hexs(c)[0]*tt).tolist();pts=sorted([(r.randint(20,W-20),r.randint(150,H-90)) for _ in range(int(W*H/5200))],key=lambda p:p[1])
    for X,Y in pts:
        k=m[Y,X];q=r.rand();far=m[min(Y+14,H-1),X]==k and m[max(Y-14,0),X]==k
        if not far:continue
        if k==ID['SANDM'] and q<.60:shore(X,Y,im,r.randint(1<<30),20+r.rand(),tt)
        elif k in(ID['DIRT'],ID['MOSSM'],ID['GRASS']) and th==2:
            if q<.22:stamp(im,X,Y,[blade((i-2)*3,9+r.rand()*9,1.8,(i-2)*.16) for i in range(5)],[T(['6f8a4a','4f6f40'][i%2]) for i in range(5)])
            elif q<.36:
                s=3+r.rand()*3;a=np.linspace(3.14,6.283,8);stamp(im,X,Y,[np.array([[-1.5,0],[1.5,0],[1.3,-s*1.6],[-1.3,-s*1.6]]),np.stack([s*np.cos(a),-s*1.5+s*.9*np.sin(a)],1)],[T('e8dcc0'),T(['c8402c','d8a040','e8dcc0'][r.randint(3)])],1.0)
            elif q<.62:
                a=r.rand()*6.28;l=5+r.rand()*4;t=np.linspace(0,1,6);w=np.sin(t*3.14)*l*.42;d=np.array([np.cos(a),np.sin(a)*.7]);n=np.array([-d[1],d[0]]);p=np.concatenate([d*(t[:,None]*l*2)+n*w[:,None],(d*(t[:,None]*l*2)-n*w[:,None])[::-1]]);stamp(im,X,Y,[p],[T(['b8743a','9a5a30','c89a48','7a6a3a'][r.randint(4)])],1.)
            elif q<.70:
                t=np.linspace(0,1,9);w=26+r.rand()*30;up=np.stack([t*w-w/2,5*np.sin(t*7+q*50)-1.8*(1-t)],1);lo=np.stack([t*w-w/2,5*np.sin(t*7+q*50)+1.8*(1-t)],1)[::-1];stamp(im,X,Y,[np.concatenate([up,lo])],[T('74503c')],1.)
        elif k in(ID['CAVEF'],ID['ROCKM'],ID['BOARDM'],ID['FLAG']):
            if q<.12 and k!=ID['BOARDM']:a=np.linspace(0,6.283,9)[:-1];w=3+r.rand()*4;stamp(im,X,Y,[np.stack([w*np.cos(a)*(1+.2*np.sin(a*3+X)),w*.65*np.sin(a)],1)],[T('a8a4ae')],1.)
            elif q<.15 and th==0 and k!=ID['BOARDM']:stamp(im,X,Y,[blade(-4,8,2.4,-.35),blade(0,11,2.6,.1),blade(4,8,2.4,.4)],[T('4c7a3a')]*3)
def room(a):
    k,l,mode=a;t0=_t.time();r=J[k];th=TH[r['theme']];f,co,ro=grid(k,l);b=np.frombuffer(subprocess.run(['./cave',f,str(th)],stdout=subprocess.PIPE).stdout,'f4').reshape(ro*72,co*72,12).copy();H,W=b.shape[:2]
    y,x=np.mgrid[0:H,0:W].astype('f4')/3;face=b[...,5]>.55;F=np.zeros((H,W),'f4')
    for q in r['lights']:
        if q.get('rgb') or th==2:continue
        px,py,R=q['x'],q['y'],q['pool'];d=np.where(face,np.hypot(x-px,(y-py)*1.1)/(R*.95),np.hypot(x-px,(y-py-q['drop']-4)/.66)/(R*1.25));F+=1.0/(1+2.2*d**2+1.2*d**6)
    sun=b[...,9];nd=np.clip(sun*1.15+.18,0,1.1)
    if th==0:tm='cave';lamp=F*nd;s=None;b[...,9]=sun*.55
    elif th==1:
        tm='day';lamp=F*0;s=sun.copy();D=np.zeros_like(F)
        for q in r['lights']:d=np.hypot(x-q['x'],(y-q['y']-4)/.6)/q['pool'];D+=np.exp(-(d*1.5)**4)
        s=s*(.86+.34*np.clip(D,0,1))
    else:tm='cave';lamp=nd*(1.0 if mode=='lit' else 0)*(.92+0*F);s=None;b[...,9]=sun*(.55 if mode=='lit' else .75)
    look=dict(SEA='2a6f86 4fa0ac a4dcd8',TIDEW='16405c 235f7c 5aa0ac') if th!=1 else dict(SEA='3aa0b4 66ccd0 b4f0ea',TIDEW='1c6c94 2f8fb4 7cccd4')
    if th==2:look.update(DIRT='3a2a28 684a3a 9c7450',MOSSM='2f4a2c 4f7038 80984a',ROCKM='5c5450 8c8274 bcae94',FLAG='5a5658 8a8078 b8aa94',GRASS='3f5a34 66803e 98a650',TIMBER='4a2c20 744830 a4704a')
    im,al=ink(b,tm,136,lamp=lamp,sun=s,look=look,litpane=False,seed=3+th);m=b[...,6].astype(int);small(im,m,th,len(k)*7+ord(k[-1]),np.array([1,1,1.]) if th==1 or mode=='lit' else np.array([.44,.52,.80]) if th==2 else np.array([.62,.62,.78]))
    return k,l,mode,(im.clip(0,1)*255+.5).astype('u1'),_t.time()-t0
def save(n,im,q=80):webp(f'{O}/{n}.webp',im,q);return os.path.getsize(f'{O}/{n}.webp')//1024
if __name__=='__main__':
    os.makedirs(O,exist_ok=True);want=sys.argv[1:] or list(J);jobs=[]
    for k in J:
        if not any(w in k for w in want):continue
        for l in J[k]['levels']:
            for md in(['lit','dark'] if J[k]['theme']=='burrow' else ['lit']):jobs.append((k,int(l),md))
    base={};X=json.load(open(f'{O}/rooms.json')) if os.path.exists(f'{O}/rooms.json') else {}
    with ProcessPoolExecutor(2) as ex:
        for k,l,md,im,dt in ex.map(room,jobs):
            n=k.split('/')[1]+'-'+{'grotto':'g','tidepool':'t','burrow':'b'}[J[k]['theme']]
            if l==0:base[n]=im;kb=save(n+('-dark' if md=='dark' else ''),im);X.setdefault(n,{});X[n].update(w=im.shape[1],h=im.shape[0],key=k)
            else:
                d=np.abs(im.astype('i2')-base[n]).max(-1)>10;d=cv2.dilate(d.astype('u1'),np.ones((9,9),'u1'));d=cv2.morphologyEx(d,cv2.MORPH_OPEN,np.ones((13,13),'u1'));ys=np.where(d.any(1))[0];xs=np.where(d.any(0))[0]
                if not len(ys):X[n][f'tide{l}']=None;kb=0
                else:y0,y1,x0,x1=ys[0],ys[-1]+1,xs[0],xs[-1]+1;al=cv2.GaussianBlur(d.astype('f4'),(0,0),1.5);kb=save(f'{n}-{l}',np.dstack([im,(al*255).astype('u1')])[y0:y1,x0:x1],78);X[n][f'tide{l}']=[int(x0),int(y0)]
            print(n,l,md,im.shape,kb,'KB',round(dt,1),flush=True)
    json.dump(X,open(f'{O}/rooms.json','w'))
