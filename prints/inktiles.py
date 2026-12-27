# the whole town, everything standing on it, in tiles a phone can hold, and small to show while they come
import numpy as np,cv2,os
os.makedirs('out/town/still',exist_ok=True)
for t in ('day','dusk'):
    im=np.load(f'out/tmp/comp.{t}.npy')
    if im.dtype!=np.uint8: im=np.clip(im*(255 if im.max()<=1.01 else 1),0,255).astype(np.uint8)
    H,W=im.shape[:2];n=0
    for j in range(0,H,1080):
        for i in range(0,W,1080):
            p=f'out/town/still/{t}-{i//1080}-{j//1080}.webp';cv2.imwrite(p,im[j:j+1080,i:i+1080,:3],[cv2.IMWRITE_WEBP_QUALITY,84]);n+=os.path.getsize(p)
    p=f'out/town/still/{t}-small.webp';cv2.imwrite(p,cv2.resize(im[:,:,:3],(W//6,H//6),interpolation=cv2.INTER_AREA),[cv2.IMWRITE_WEBP_QUALITY,76])
    print(t,im.shape,n,os.path.getsize(p))
