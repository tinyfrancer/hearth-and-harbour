import sys,json,os,re,numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor
from inkland import *
from inkland import LIGHT
O='out/house';BOX={m[0]:list(map(int,m[1:])) for m in re.findall(r'P\["(\w+)"\]=.*?\},(?:HA|LO|CE),(\d+),(\d+),(\d+),(\d+),\{',open('house.cpp').read(),re.S)}
BOX.update(shell=[0,360,0,418],ladder_loft=[50,104,104,292]);LIGHT['room']=dict(sun=.80,sky=.30,lamp=.35);LIGHT['dusk']=dict(sun=.0,sky=.27,lamp=.8,moon=.34)
BOX.update(loft=[18,72,88,142],trophy0=[166,200,158,198],trophy1=[194,228,158,198],trophy2=[220,254,158,198],trophy0_more=[164,202,154,200],trophy1_more=[190,231,152,202],trophy2_more=[218,258,152,204],gilt0=[166,200,156,202],gilt1=[193,227,156,202],gilt2=[220,254,156,202],fire0=[280,324,230,280],fire1=[280,324,230,280],fire2=[280,324,230,280],fire3=[280,324,230,280],ladder_cellar=[50,104,280,405])
def one(n):
    os.makedirs(O,exist_ok=True)
    for a,A,ax,tag,px,E in shots(['./house',n],{'NT':os.environ.get('NT','2')}):
        a=a.copy();wall=a[...,6]==99;S=a[...,9].copy();fl=a[...,4]>.8;flat=np.where(fl,.78,.39);sh=np.clip(1-S/flat,0,1)*wall*(a[...,2]<=.0)*(1-0*fl);a[wall,6]=0;a[wall,7]=0
        h,w=wall.shape;y,x=np.mgrid[0:h,0:w].astype('f4');q=np.abs(((x*-.35+y)/5.2+noise(h,w,26*2.35,1)*1.1)%1-.5)*2;sh=cv2.GaussianBlur(sh,(0,0),1.2);hat=np.clip((.62*(sh>.45)-q)*5.2/2.2+.5,0,1)*(sh>.45);sa=np.maximum(.34*np.clip((sh-.45)/.12+.5,0,1),hat*.85)
        x0,_,r0,_=BOX[n];full={}
        for t,tm in(('day','room'),('dusk','dusk')):
            im,al=ink(a,tm,px,E,litpane=False);al2=np.maximum(al,sa*wall);im=np.where((al>0)[...,None],im*al[...,None]/np.maximum(al2[...,None],1e-3)+INK*(1-al[...,None]/np.maximum(al2[...,None],1e-3)),INK);full[t]=out(im,al2)
        if n=='shell':shut(full)
        k=full['day'][...,3]>5;ys=np.where(k.any(1))[0];xs=np.where(k.any(0))[0];Y0,Y1,X0,X1=ys[0],ys[-1]+1,xs[0],xs[-1]+1
        for t,im in full.items():webp(f'{O}/{n}.{t}.webp',im[Y0:Y1,X0:X1],86)
        return n,[int(X0+x0*3),int(Y0+r0*3),int(X1-X0),int(Y1-Y0)],os.path.getsize(f'{O}/{n}.day.webp')//1024
def web(im,cx,cy,s,r,c):
    R=np.random.RandomState(int(cx));A=np.linspace(.08,1.5,6);L=r*(.8+.35*R.rand(6));pt=lambda k,u:(int((cx+s*np.cos(A[k])*L[k]*u)*3),int((cy+np.sin(A[k])*L[k]*u)*3))
    for k in range(6):cv2.line(im,(int(cx*3),int(cy*3)),pt(k,1),c,2,cv2.LINE_AA)
    for u in(.3,.52,.74,.94):
        for k in range(5):
            a,b=pt(k,u),pt(k+1,u);m=((a[0]+b[0])/2*.88+cx*3*.12,(a[1]+b[1])/2*.88+cy*3*.12);t=np.linspace(0,1,7)[:,None];q=(1-t)**2*np.array(a)+2*t*(1-t)*np.array(m)+t*t*np.array(b);cv2.polylines(im,[q.astype('i4')],False,c,2,cv2.LINE_AA)
def shut(full):
    for nm,poly in(('loft_shut',[(12,113),(92,30),(268,30),(348,113),(348,129),(12,129)]),('cellar_shut',[(12,302),(348,302),(348,404),(12,404)])):
        x0,x1=12*3,348*3;y0,y1=min(p[1] for p in poly)*3,max(p[1] for p in poly)*3;M=np.zeros(full['day'].shape[:2],'u1');cv2.fillPoly(M,[np.array(poly)*3],255,cv2.LINE_AA)
        for t,im in full.items():
            b=im[...,:3].astype('f4');g=b.mean(-1,keepdims=True)/255;d=np.array([30,32,58])*(.62+.75*g);d=d*(1 if t=='day' else .7);d=np.ascontiguousarray(d.clip(0,255).astype('u1'));c=(126,130,160) if t=='day' else (70,76,116)
            if nm=='loft_shut':
                web(d,95,33,1,28,c);web(d,266,33,-1,24,c)
                X,Y=209*3,113*3;ink=(14,14,28);cv2.ellipse(d,(X,Y),(17,22),0,0,360,ink,-1,cv2.LINE_AA);cv2.ellipse(d,(X,Y),(13,18),0,0,360,(92,70,66),-1,cv2.LINE_AA);cv2.ellipse(d,(X,Y+6),(8,11),0,0,360,(150,126,104),-1,cv2.LINE_AA)
                for s in(-1,1):cv2.fillPoly(d,[np.array([(X+s*4,Y-19),(X+s*14,Y-27),(X+s*14,Y-12)])],ink,cv2.LINE_AA);cv2.circle(d,(X+s*7,Y-8),7,ink,-1,cv2.LINE_AA);cv2.circle(d,(X+s*7,Y-8),5,(252,206,84),-1,cv2.LINE_AA);cv2.circle(d,(X+s*6,Y-8),2,ink,-1,cv2.LINE_AA)
                cv2.fillPoly(d,[np.array([(X-3,Y-3),(X+3,Y-3),(X,Y+3)])],(230,150,60),cv2.LINE_AA)
            else:web(d,13,303,1,26,c);web(d,347,303,-1,32,c)
            webp(f'{O}/{nm}.{t}.webp',np.dstack([d,M])[y0:y1,x0:x1],86)
        json.dump([x0,y0,x1-x0,y1-y0],open(f'{O}/{nm}.box','w'))
if __name__=='__main__':
    names=sys.argv[1:] or subprocess.run(['./house','list'],stdout=subprocess.PIPE,text=True).stdout.split();f=f'{O}/house.json';J=json.load(open(f)) if os.path.exists(f) else {}
    with ProcessPoolExecutor(2) as ex:
        for n,b,k in ex.map(one,names):J[n]=b;print(n,b,k,flush=True)
    for b in('loft_shut','cellar_shut'):J[b]=json.load(open(f'{O}/{b}.box'))
    json.dump(J,open(f,'w'))
