import subprocess,json,numpy as np,cv2
from inkhero import frames,pack;from inkfig import base,INK
fr=[]
for a,A,ax,t,d,f,E,px,_ in frames('shade',[]):
    b=base(a,2.3*px/160,E);body=b['body'];floor=a[...,6]==1
    sh=np.where(body|~floor,1,b['sh']);sh=cv2.GaussianBlur(sh.astype('f4'),(0,0),1.2)
    sa=np.clip((.40-sh)/.10,0,1);hs=np.clip((np.clip((.80-sh)/.5,0,1)*.9-b['q3'])*b['per']/2.2+.5,0,1)*(sh<.78);al=np.maximum(sa,hs)*.70
    al=np.where(body,cv2.dilate(np.where(body,0,al).astype('f4'),np.ones((9,9))),al);q=al>.02
    if not q.any():continue
    ys=np.where(q.any(1))[0];xs=np.where(q.any(0))[0];y0,y1,x0,x1=ys[0],ys[-1]+1,xs[0],xs[-1]+1
    fr.append(((al[y0:y1,x0:x1]*255).astype('u1'),ax-x0,A-y0,t,d,f))
sz=[r[0].shape for r in fr];pos,H=pack(sz,1200);S=np.zeros((H+2,1204,4),'u1');S[...,:3]=(INK*255).astype('u1');rows=[]
for i,(im,ax,ay,t,d,f) in enumerate(fr):x,y=pos[i];h,w=im.shape;S[y:y+h,x:x+w,3]=im;rows.append([t,d,f,x,y,w,h,int(ax),int(ay)])
cv2.imwrite('out/hero/shade.webp',S[...,[2,1,0,3]],[cv2.IMWRITE_WEBP_QUALITY,80]);json.dump(rows,open('out/hero/shade.json','w'));print(S.shape,len(rows))
