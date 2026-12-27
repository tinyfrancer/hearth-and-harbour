import json,numpy as np,cv2,sys
T=json.load(open('plans/town.json'));O='out/town'
for t in sys.argv[1:] or ['day','dusk']:
    im=np.load(f'out/tmp/town.{t}.npy').astype('f4')[...,::-1].copy();H,W=im.shape[:2]
    for p in sorted(T['layout'],key=lambda p:(p['layer']!='ground',p.get('base',0))):
        if p['id'].endswith('smoke') or p['id']=='gull':continue
        a=cv2.imread(f"{O}/{p['id']}.{t}.webp",-1).astype('f4');q=json.load(open(f"{O}/{p['id']}.json"));f=T['pieces'][p['id']];X=(p['x']+f['foot'])*3-q['ax'];Y=(p['y']+f['base'])*3-q['ay'];h,w=a.shape[:2];y0,x0=max(0,-Y),max(0,-X);y1,x1=min(h,H-Y),min(w,W-X)
        if y1<=y0 or x1<=x0:continue
        k=a[y0:y1,x0:x1,3:]/255;v=im[Y+y0:Y+y1,X+x0:X+x1];v[:]=v*(1-k)+a[y0:y1,x0:x1,:3]*k
    np.save(f'out/tmp/comp.{t}.npy',im.astype('u1'));cv2.imwrite(f'out/tmp/town-{t}.png',cv2.resize(im.astype('u1'),(W//3,H//3),interpolation=cv2.INTER_AREA))
