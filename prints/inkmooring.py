# The rowing boat's mooring with the boat away: the same ground, inked with no boat, no shadow and no lantern of its own.
import json,cv2,numpy as np,inkground as G
B=(428,1436,204,142) # art px: the boat, its lantern, its sign's side left alone, and its shadow
def still(t):return np.load(f'out/tmp/comp.{t}.npy',mmap_mode='r')
if __name__=='__main__':
    p=[q for q in G.T['layout'] if q['id']=='rowboat'][0];G.LAMPS.remove((p['x']+130,p['base'],.6,1.2));G.T['layout'].remove(p);s,o=G.shadows();G._g['sh']=np.stack([s,o]);G._g['tu']=G.tufts()
    x,y,w,h=[v*3 for v in B]
    for t in('day','dusk'):
        y0,_,im=G.band((y,y+h,t));c=im[:,x:x+w];old=np.load(f'out/tmp/town.{t}.npy',mmap_mode='r')[y:y+h,x:x+w];d=np.abs(c.astype(int)-old).max(2)>6
        print(t,'edges that differ',d[0].sum(),d[-1].sum(),d[:,0].sum(),d[:,-1].sum(),'rows',np.where(d.any(1))[0][[0,-1]]//3+B[1],'cols',np.where(d.any(0))[0][[0,-1]]//3+B[0])
        cv2.imwrite(f'out/tmp/moor-{t}.png',np.hstack([c[...,::-1],old[...,::-1]]));f=22;k=np.ones(c.shape[:2],"f4");r=(np.arange(f)+.5)/f;k[:f]*=r[:,None];k[-f:]*=r[::-1,None];k[:,:f]*=r;k[:,-f:]*=r[::-1];cv2.imwrite(f"{G.O}/still/mooring.{t}.webp",np.dstack([c[...,::-1],(k*255+.5).astype("u1")]),[cv2.IMWRITE_WEBP_QUALITY,82])
