# Inks townsfolk, creatures and every likeness.
import sys,subprocess,json,os,numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor
from ramps import *;from suits import *;from inkfig import base,colour,noise,trim,INK
from inkhero import pack
cv2.setNumThreads(1);OUT='out/folk'
def c(a,**k):return cloth(a,**{**dict(BL='leather',BT='leather',GV=k.get('SN','skin')),**k})
def man(skin,hair,a,**k):return c(a,**{**dict(SN=skin,GV=skin,HR=hair,BE=hair),**k})
def beast(a,**k):return s(**{**dict(T=a,BY=a,HR=a,SN='ratskin',EY='gemyellow',TO='white',EX='wood',PM='forest',LG=a,TT='bone'),**k})
W={
'smith':man('golden','h-auburn','studded',EX='leather',SL='linen',LG='studded',BD='iron',FT='iron',SK='studded'),
'trader':man('fair','redhair','plum',H='forest',TT='linen',FT='gold'),
'pirate':man('brownskin','h-black','crimson',H='char',HT='gold',TT='gold',PM='crimson',LG='black',BD='steel',FT='gold'),
'alewife':man('fair','h-auburn','red',TT='linen',SL='linen',FT='gold'),
'market':man('brownskin','h-black','ochre',H='thatch',HT='red',PM='red',TT='linen',SL='linen',FT='gold'),
'docker':man('brownskin','h-black','forest',H='brown',HT='brown',SL='linen',TT='linen',LG='leather'),
'elder':man('deepsk','h-grey','brown',TT='linen',HF='wood',GM='gemteal',FT='gold'),
'ferryman':man('golden','h-grey','oil',HT='leather',TT='leather',HF='wood',BD='steel'),
'footpad':man('fair','h-brown','leather',H='char',HT='studded',CK='char',TT='studded',EX='brown',HF='wood',FT='iron',BD='leather'),
'smuggler':man('fair','h-black','leather',H='blue',HT='blue',TT='studded',BD='steel',FT='bronze'),
'brigand':man('golden','h-black','brown',EX='red',SL='brown',TT='iron',PL='leather',BD='iron',FT='iron',TO='steel'),
'deckhand':man('brownskin','h-black','linen',H='red',SL='linen',TT='red',LG='blue',AR='leather',BD='steel',FT='gold',SK='linen'),
'powder_monkey':man('golden','h-brown','blue',TT='red',SL='blue',AR='blue',LG='linen',HF='red',BD='iron',ST='linen'),
'brinebeard':man('fair','h-grey','violet',H='char',HT='gold',PM='plum',TT='gold',LG='black',BD='iron',FT='rust',HF='wood',EX='weed'),
'cap_guard':man('bone','bone','linen',H='brown',HT='bone',TO='linen',SL='bone',TT='red',PL='mush',AR='bone',LG='bone',BD='steel',FT='iron',GV='bone'),
'steal_fisherman':man('brownskin','h-black','blue',H='ochre',HT='red',PM='linen',TT='linen'),
'steal_fish_stall':man('fair','h-auburn','linen',H='crimson',TT='red',BD='steel',SL='linen'),
'steal_sailor':man('deepsk','h-black','linen',H='red',HT='crimson',TT='blue',SL='linen',SK='linen'),
'steal_pedlar':man('golden','h-brown','brown',H='char',HT='gold',PM='red',TT='leather',GM='gemteal'),
'steal_strongbox':man('fair','h-black','violet',TT='linen',FT='gold',TO='white'),
'steal_spice_merchant':man('deepsk','h-black','ochre',H='linen',HT='red',TT='gold',SL='linen',GM='gemred',TO='white'),
'steal_customs_house':man('fair','h-chestnut','blue',TT='linen',FT='gold',O1='red',O2='leather'),
'steal_noble':man('fair','h-grey','plum',H='white',TT='white',FT='gold'),
'steal_guild_coffer':man('golden','h-black','studded',H='iron',HT='char',TT='iron',HF='wood',BD='iron',FT='gold'),
'steal_counting_house':man('golden','h-grey','brown',TT='linen',FT='gold'),
'goblin_poacher':man('goblin','h-black','leather',SL='forest',TT='linen',LG='forest',HF='wood',FT='leather',BE='goblin',EY='gemyellow'),
'hobgoblin':man('brownskin','h-black','leather',H='iron',HT='iron',SL='crimson',TT='iron',LG='leather',BD='iron',FT='iron',TO='steel',BE='brownskin',EY='gemyellow'),
'briar_hag':man('fenhide','wood','forest',TT='brown',PM='forest',HF='wood',GM='gemgreen',FT='gold',EY='spray'),
'dock_rat':beast('rat',BY='ratskin',EY='black'),'sand_crab':beast('crab',BY='crabbelly',TT='crabbelly',EY='white'),'giant_crab':beast('red',BY='crabbelly',TT='bone',EY='white'),
'grey_wolf':beast('iron',BY='rat',HR='char'),'dire_wolf':beast('char',BY='studded',HR='black',EY='gemred'),'bramble_boar':beast('brown',BY='leather',HR='forest',EY='gemred'),
'black_bear':beast('char',BY='char',SN='brown',EY='ochre',LG='black'),'bramble_hound':beast('forest',BY='fenhide',HR='wood',EX='wood',PM='wyrm',LG='wood',EY='gemyellow',SN='weed'),
'bramble_wyrm':beast('fenweave',BY='spray',TT='wood',PM='forest',SN='mouth'),'thieving_gull':beast('white',H='white',SL='masonry',LG='char',EY='gemred'),
'ships_parrot':beast('red',H='red',SL='forest',PM='blue',TO='bone',EY='gemyellow'),'lantern_moth':beast('linen',BY='white',SL='brown',PM='ochre',LG='leather',EY='gemred',glow='wick'),
'spore_puff':beast('linen',BY='white',LG='ochre',EX='wyrm'),'old_snapper':beast('fenhide',TT='ochre',SN='toad',EX='weed',PM='gempurple',EY='gemyellow'),
'marsh_troll':beast('fenhide',SN='wyrm',HR='weed',EX='weed',SK='leather',BL='wood',AR='leather'),'hill_ogre':beast('ochre',SN='grave',HR='char',SK='brown',BL='leather',AR='leather',TO='bone',HF='wood',FT='iron',BD='leather'),
'moss_golem':beast('masonry',EX='weed',glow='glass'),'badger_king':beast('violet',H='white',HR='char',SK='plum',SL='plum',TT='white',CK='crimson',LG='char',BT='leather',FT='gold',GM='gemred',BL='gold',BY='white',EY='gemyellow'),
}
BG=dict(navy=('1f2a52','2c3d6e'),teal=('174552','22616b'),plum=('3a2150','553069'),wine=('4f1c30','702a3c'),moss=('2c3f27','44592f'),umber=('4a3020','69462a'),gold=('7a4f1c','a37029'),sky=('235c86','347da6'))
OF=dict(smith='navy',trader='plum',pirate='teal',alewife='wine',market='gold',docker='navy',elder='plum',ferryman='sky',footpad='moss',smuggler='navy',brigand='umber',deckhand='teal',powder_monkey='gold',brinebeard='navy',cap_guard='navy',steal_fisherman='teal',steal_fish_stall='umber',steal_sailor='navy',steal_pedlar='plum',steal_strongbox='navy',steal_spice_merchant='wine',steal_customs_house='navy',steal_noble='plum',steal_guild_coffer='navy',steal_counting_house='gold',goblin_poacher='moss',hobgoblin='moss',briar_hag='moss',dock_rat='navy',sand_crab='navy',giant_crab='teal',grey_wolf='plum',dire_wolf='plum',bramble_boar='teal',black_bear='teal',bramble_hound='plum',bramble_wyrm='navy',thieving_gull='sky',ships_parrot='navy',lantern_moth='plum',spore_puff='moss',old_snapper='teal',marsh_troll='umber',hill_ogre='umber',moss_golem='teal',badger_king='plum')
Z=432
def disc(name,z=Z):
    d,l=[hexs(v)[0] for v in BG[name]];y,x=np.mgrid[0:z,0:z].astype('f4')+.5;r=np.hypot(x-z/2,y-z/2);n=noise(z,z,60,3)
    t=(x*.5+y)/z+n*.35;im=np.where((t<.72)[...,None],l,d);q=np.abs(((x*.42+y)/11+n*2)%1-.5)*2;h=np.clip((np.clip((t-.45)/.5,0,1)*.62-q)*5+.5,0,1)*(t<1.4);im=im*(1-h[...,None]*.55)+INK*h[...,None]*.55
    im=im*(1+noise(z,z,3,8,2)[...,None]*.10);w=4.5+2.2*noise(z,z,40,9);ring=np.clip(w-np.abs(r-(z/2-9))+.5,0,1);im=im*(1-ring[...,None])+INK*ring[...,None];return im,np.clip(z/2-9-r+w+.5,0,1),r
def face(who,im,ax,ay):
    bg,al,r=disc(OF[who]);c=np.zeros((Z,Z,4),'f4');h,w=im.shape[:2];x0,y0=int(round(Z/2-ax)),int(round(Z/2-ay));a0,b0=max(0,-y0),max(0,-x0);a1,b1=min(h,Z-y0),min(w,Z-x0);c[y0+a0:y0+a1,x0+b0:x0+b1]=im[a0:a1,b0:b1]/255.
    y,x=np.mgrid[0:Z,0:Z];inside=np.clip(Z/2-10-r+.5,0,1);k=np.where(y<Z*.56,1,inside);a=c[...,3]*k;o=bg*(1-a[...,None])+c[...,:3]*a[...,None];A=np.maximum(al,a);ring=np.clip(5-np.abs(r-(Z/2-9))+.5,0,1)*(y>=Z*.56);o=o*(1-ring[...,None])+INK*ring[...,None]
    return (np.dstack([o,A]).clip(0,1)*255+.5).astype('u1')
def run(who,extra=()):
    os.makedirs(OUT,exist_ok=True);p=subprocess.Popen(['./folk',who]+list(extra),stdout=subprocess.PIPE,env={**os.environ,'NT':'2'});it=[];n=0;ramp,glow=W[who]
    while True:
        b=p.stdout.read(40)
        if len(b)<40:break
        w,h,ch,A,t,d,f,ax,E,px=map(int,np.frombuffer(b,'i4'));a=np.frombuffer(p.stdout.read(w*h*ch*4),'f4').reshape(h,w,ch)
        k=a[...,6]>0;ys=np.where(k.any(1))[0];xs=np.where(k.any(0))[0]
        if not len(ys):continue
        y0,y1,x0,x1=max(ys[0]-9,0),ys[-1]+10,max(xs[0]-9,0),xs[-1]+10;a=a[y0:y1,x0:x1]
        im,x,y=trim(colour(base(a,3.6 if t==20 else 2.3*px/1600,E/1e4),ramp,glow),ax-x0,A-y0)
        if t==20:cv2.imwrite(f'{OUT}/face-{who}.webp',face(who,im,x,y)[...,[2,1,0,3]],[cv2.IMWRITE_WEBP_QUALITY,88])
        else:it.append((im,x,y,t,d,f))
    if it:
        sz=[i[0].shape[:2] for i in it];wid=int(max(np.sqrt(sum(h*w for h,w in sz))*1.05,max(w for h,w in sz)+4));pos,H=pack(sz,wid);S=np.zeros((H+2,wid+2,4),'u1');rows=[]
        for i,(im,x,y,t,d,f) in enumerate(it):X,Y=pos[i];h,w=im.shape[:2];S[Y:Y+h,X:X+w]=im;rows.append([t,d,f,X,Y,w,h,x,y])
        cv2.imwrite(f'{OUT}/{who}.webp',S[...,[2,1,0,3]],[cv2.IMWRITE_WEBP_QUALITY,86]);json.dump(rows,open(f'{OUT}/{who}.json','w'));n=len(rows)
    return who,n
if __name__=='__main__':
    ex_=[sys.argv[1]] if len(sys.argv)>1 and sys.argv[1].isdigit() else [];names=sys.argv[1+len(ex_):] or list(W)
    from functools import partial
    with ProcessPoolExecutor(4) as ex:
        for r in ex.map(partial(run,extra=ex_),names):print(*r,flush=True)
