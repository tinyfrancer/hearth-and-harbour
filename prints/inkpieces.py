import sys,json,os,numpy as np
from concurrent.futures import ProcessPoolExecutor
from inkland import *
O='out/town'
def one(n):
    os.makedirs(O,exist_ok=True)
    for a,A,ax,tag,px,E in shots(['./pieces',n],{'NT':os.environ.get('NT','2')}):
        full={t:out(*ink(a,t,px,E)) for t in('day','dusk')};k=full['day'][...,3]>5;ys=np.where(k.any(1))[0];xs=np.where(k.any(0))[0];y0,y1,x0,x1=ys[0],ys[-1]+1,xs[0],xs[-1]+1
        for t,im in full.items():webp(f'{O}/{n}.{t}.webp',im[y0:y1,x0:x1])
        s,o,g=shadow(a,px);np.savez_compressed(f'{O}/{n}.sh.npz',s=(s*255).astype('u1'),o=(o*255).astype('u1'),ax=ax,A=A)
        json.dump(dict(w=int(x1-x0),h=int(y1-y0),ax=int(ax-x0),ay=int(A-y0)),open(f'{O}/{n}.json','w'));return n,(x1-x0)//3,(y1-y0)//3,[os.path.getsize(f'{O}/{n}.{t}.webp')//1024 for t in full]
if __name__=='__main__':
    names=sys.argv[1:] or subprocess.run(['./pieces','list'],stdout=subprocess.PIPE,text=True).stdout.split()
    with ProcessPoolExecutor(2) as ex:
        for r in ex.map(one,names):print(*r,flush=True)
