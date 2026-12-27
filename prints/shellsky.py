# lets the sky outside the roof show through the house's shell
import cv2,numpy as np
a={t:cv2.imread(f'out/house/shell.{t}.webp',-1) for t in('day','dusk')}
d=a['day'];lum=d[...,:3].max(2);m=((lum<60)|(d[...,3]<128)).astype('u1');m[420:]=0
m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((9,9),'u1'))
n,l,s,_=cv2.connectedComponentsWithStats(cv2.erode(m,np.ones((13,13),'u1')))
out=np.zeros_like(m)
for y,x in((5,5),(5,1074),(60,20),(60,1060)):
    if l[y,x]:out|=(l==l[y,x]).astype('u1')
tri=np.zeros_like(m);cv2.fillPoly(tri,[np.array([[0,0],[205,0],[0,285]])],1);out&=tri
out=cv2.dilate(out,np.ones((7,7),'u1'));out&=m;out[:3]=out[3:4];out=out|out[:,::-1]
k=cv2.GaussianBlur(out.astype('f4'),(0,0),1.0)
for t,im in a.items():
    im=im.astype('f4');im[...,3]=255*(1-k);im[out>0,:3]=(20,14,10);cv2.imwrite(f'out/house/shell.{t}.webp',im.clip(0,255).astype('u1'),[cv2.IMWRITE_WEBP_QUALITY,88])
print(out.mean());cv2.imwrite('out/tmp/m.png',(np.dstack([a['day'][...,:3]*1.])*(1-k[...,None])+np.array([200,190,140])*k[...,None])[:500].astype('u1'))
