import sys,json,os,numpy as np
from inkland import *
O='out/tmp/title';os.makedirs(O,exist_ok=True)
def one(n,px):
    for a,A,ax,tag,p,E in shots(['./title',n],{'NT':'4','PXM':str(px)}):
        im=out(*ink(a,'dusk',p*(1.25 if n!='jetty' else 1),E));cv2.imwrite(f'{O}/{n}.png',im[...,[2,1,0,3]]);json.dump(dict(ax=ax,A=A),open(f'{O}/{n}.json','w'));print(n,im.shape,ax,A)
for n in sys.argv[2:]:one(n,float(sys.argv[1]))
