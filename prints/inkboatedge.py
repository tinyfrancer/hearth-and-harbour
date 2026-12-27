# The rowing boat's soft shadow ran to the edge of its print and showed as a box over a dark sea: let it run out first. Run once.
from PIL import Image;import numpy as np
for t in('day','dusk'):
    p=f'out/job/dungeon.{t}.webp';a=np.array(Image.open(p).convert('RGBA')).astype(float);h,w=a.shape[:2]
    if a[...,3][:3].max()<1: print('done already');continue
    y=np.minimum(np.arange(h),np.arange(h)[::-1])[:,None];x=np.minimum(np.arange(w),np.arange(w)[::-1])[None]
    r=np.clip(np.minimum(x,y)/45,0,1);r=r*r*(3-2*r);solid=a[...,3]>200
    a[...,3]*=np.where(solid,1,r);Image.fromarray(a.astype('u1')).save(p,quality=92,method=6)
