# The rooms as a trip shows them: a strip of each, with what stands in it, for the card on the Combat page.
# x: left edge of the strip, feet: the line figures stand on, both in art pixels of the room print. Three dots a pixel.
import json
import numpy as np
from PIL import Image
O='out/';W,H,UP=480,150,122
P=json.load(open('plans/props.json'));R=json.load(open(O+'rooms/rooms.json'))
def faded(path):
    # A long shadow runs out before the edge of its print, instead of being cut off at it.
    a=np.array(Image.open(path).convert('RGBA'));n=min(60,a.shape[1]//3);a[:,-n:,3]=(a[:,-n:,3]*np.linspace(1,0,n)).astype('u1');return Image.fromarray(a)
ROOMS={'tidepool_cave/landing':(130,150),'tidepool_cave/pools':(72,178),'tidepool_cave/snapper':(72,150),
'brinebeards_grotto/pools':(180,152),'brinebeards_grotto/store':(180,152),'brinebeards_grotto/bridge':(168,160),'brinebeards_grotto/brig':(168,186),'brinebeards_grotto/cove':(168,160),
'thistlewood_burrow/hollow':(168,152),'thistlewood_burrow/watch':(168,152),'thistlewood_burrow/gallery':(168,152),'thistlewood_burrow/run':(168,152),'thistlewood_burrow/sett':(168,160)}
import os;os.makedirs(O+'trips',exist_ok=True)
by={v['key']:k for k,v in R.items()}
for key,(x0,feet) in ROOMS.items():
    im=Image.open(O+f'rooms/{by[key]}.webp').convert('RGBA')
    for p in sorted(P[key],key=lambda p:p['y']):
        # Nothing stands where the figures do.
        if p['y']>feet-14: continue
        f=p['p']
        if not f: continue
        s=faded(O+f['path'].replace('post_lantern_out','post_lantern'));im.alpha_composite(s,(max(0,round(p['x']*3-f['ax'])),max(0,round(p['y']*3-f['ay']))))
    c=im.crop((x0*3,(feet-UP)*3,(x0+W)*3,(feet-UP+H)*3)).convert('RGB').resize((W*2,H*2),Image.LANCZOS)
    c.save(O+'trips/'+key.split('/')[0]+'-'+key.split('/')[1]+'.webp',quality=82,method=6)
