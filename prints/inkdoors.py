import sys,json,os,numpy as np
from concurrent.futures import ProcessPoolExecutor
from inkland import *
O='out/doors'
LIGHT['cave']=dict(sun=.10,sky=.30,lamp=.80,moon=.16)
def one(n):
    os.makedirs(O,exist_ok=True)
    for a,A,ax,tag,px,E in shots(['./doors',n],{'NT':'2'}):
        full={'day':ink(a,'day',px,E),'cave':ink(a,'cave',px,E,litpane=False,lamp=np.maximum(a[...,10],a[...,9]*.86))};g=a[...,11]>0;h,w=g.shape;y,x=np.mgrid[0:h,0:w].astype('f4')
        s=np.where(g,1-a[...,9],0);o=np.where(g,1-a[...,8],0);s=cv2.GaussianBlur(s.astype('f4'),(0,0),1.);q=np.abs(((x*.42+y)/5.2+noise(h,w,26*2.35,1)*1.1)%1-.5)*2;hat=np.clip((.55-q)*5.2/2.2+.5,0,1)*(s>.45);sa=np.maximum(np.maximum(.36*np.clip((s-.45)/.12+.5,0,1),hat*.8),.45*np.clip(o*1.3-.1,0,1))*g
        res={}
        for t,(im,al) in full.items():a2=np.maximum(al,sa);r=(al/np.maximum(a2,1e-3))[...,None];res[t]=out(im*r+INK*(1-r),a2)
        k=res['day'][...,3]>5;ys=np.where(k.any(1))[0];xs=np.where(k.any(0))[0];y0,y1,x0,x1=ys[0],ys[-1]+1,xs[0],xs[-1]+1
        for t,im in res.items():webp(f'{O}/{n}.{t}.webp',im[y0:y1,x0:x1],86)
        return n,[int(x1-x0),int(y1-y0),int(ax-x0),int(A-y0)]
if __name__=='__main__':
    names=sys.argv[1:] or subprocess.run(['./doors','list'],stdout=subprocess.PIPE,text=True).stdout.split();f=f'{O}/doors.json';J=json.load(open(f)) if os.path.exists(f) else {}
    with ProcessPoolExecutor(2) as ex:
        for n,b in ex.map(one,names):J[n]=b
    json.dump(J,open(f,'w'));T=[]
    for n in names:
        for t,bg in(('day',(150,190,215)),('cave',(80,62,54))):
            a=cv2.imread(f'{O}/{n}.{t}.webp',-1).astype('f4');k=a[...,3:]/255;im=(a[...,:3]*k+np.array(bg)*(1-k)).astype('u1');s=min(1,220/max(im.shape[:2]));im=cv2.resize(im,None,fx=s,fy=s,interpolation=cv2.INTER_AREA);c=np.full((224,224,3),bg,'u1');c[224-im.shape[0]:,:im.shape[1]]=im;cv2.putText(c,n,(3,12),0,.4,(255,255,255),1,cv2.LINE_AA);T.append(c)
    while len(T)%10:T.append(T[0]*0)
    cv2.imwrite('out/tmp/doors.png',np.vstack([np.hstack(T[i:i+10]) for i in range(0,len(T),10)]))
