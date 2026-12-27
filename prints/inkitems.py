import sys,subprocess,json,os,math,numpy as np,cv2
from concurrent.futures import ProcessPoolExecutor
from ramps import *;from suits import *;from inkfig import base,colour,trim,down
cv2.setNumThreads(1);K=128
def i(a=None,**k):
    d=dict(H=a,HT=a,T=a,TT=a,SL=a,AR=a,LG=a,KN=a,SK=a,CK=a,BD=a,GM=a,BY=a,PM=a,EX='forest',HF='wood',FT='gold',TO='white',EY='white',ST='linen',BL='leather',BT='leather',SN='skin') if a else {}
    return s(**{**d,**k})
W=lambda b,f='gold',h='leather',g='gemred',**k:s(**{**dict(BD=b,FT=f,HF=h,GM=g,ST='linen'),**k})
V_=lambda c,f='bronze':i(c,FT=f,HF='brown',ST='leather')
raw=lambda a,b,f=None,e='leather':dict(T=a,BY=b,PM=f or a,EX=e,EY='white')
I={
'amber':('amber',i(GM='gemyellow')),'arrow_shafts':('shafts',i(HF='wood',BL='leather')),'badger_crown':('crown',i(GM='gempurple',FT='gold')),
'barbed_arrows':('barbs',W('steel',PM='crimson',HF='wood')),'broadhead_arrows':('barbs',W('silver',PM='forest',HF='wood')),'bronze_arrows':('arrows',W('bronze',PM='linen',HF='wood')),'iron_arrows':('arrows',W('iron',PM='linen',HF='wood')),'salt_iron_arrows':('arrows',W('saltiron',PM='spray',HF='wood')),
'boarding_axe':('board',W('steel','iron','wood','red',TO='white')),'bowstring':('coil',i(ST='linen',BL='wood')),
'briar_charm':('g-n-briar',i(NK='forest',BL='brown')),'gold_amulet':('g-n-amulet',i(NK='spray',BL='gold',FT='gold')),'hunters_charm':('g-n-tooth',i(NK='bone',BL='leather',FT='gemred')),'shell_necklace':('g-n-shell',i(NK='spray',BL='brown')),'trollstone':('g-n-stone',i(NK='gemteal',BL='brown')),
'brinebeards_anchor':('anchor',W('iron','rust','wood')),'bronze_arrowheads':('heads',W('bronze','bronze')),'iron_arrowheads':('heads',W('iron','iron')),'salt_iron_arrowheads':('heads',W('saltiron','saltiron')),
'bronze_axe':('hatchet',W('bronze','bronze','wood',TO='gold')),'iron_axe':('axe',W('iron','iron','wood',TO='steel')),'salt_iron_axe':('axe',W('saltiron','gold','wood',TO='white')),
'bronze_bar':('bar',i(BD='bronze',TO='bronze')),'iron_bar':('bar',i(BD='iron',TO='iron')),'gold_bar':('bar',i(BD='gold',TO='gold')),'silver_bar':('bar',i(BD='silver',TO='silver')),'salt_iron_bar':('bar',i(BD='saltiron',TO='saltiron')),
'bronze_breastplate':('g-t-disc',i(T='leather',TT='bronze',SK='leather',SL='leather',AR='leather',BL='brown',FT='bronze',PL='bronze')),'iron_breastplate':('g-t-mail',i(T='iron',TT='leather',SK='iron',SL='iron',AR='leather',BL='leather',FT='steel',PL='iron')),'salt_iron_plate':('g-t-plate',i(T='saltiron',TT='gold',HT='gold',SK='blue',SL='blue',AR='saltiron',PL='saltiron',BL='leather',FT='gold',GV='leather')),
'captains_coat':('g-t-coat',i('violet',TT='gold',PL='violet',BL='black',FT='gold')),'leather_jerkin':('g-t-jerkin',i('brown',TT='linen',SL='linen',AR='leather',PL='brown')),'linen_tunic':('g-t-tunic',i('linen',TT='brown',PL='linen',BL='brown')),'ranger_coat':('g-t-stud',i('forest',TT='bronze',SL='brown',AR='leather',PL='leather')),
'bronze_greaves':('g-l-greaves',i(LG='trous',KN='bronze',BT='leather')),'iron_greaves':('g-l-greaves',i(LG='trous',KN='iron',BT='leather')),'salt_iron_greaves':('g-l-greaves',i(LG='blue',KN='saltiron',BT='saltiron')),'linen_trousers':('g-l-plain',i(LG='linen',BT='leather')),
'bronze_helmet':('g-h-skull',i('bronze',HT='leather')),'iron_helmet':('g-h-nasal',i('iron',HT='steel')),'salt_iron_helm':('g-h-helm',i('saltiron',HT='gold',PM='red')),'capguard_helm':('g-h-mush',i('mush',HT='bone',TO='white')),'feathered_hat':('g-h-broad',i('brown',HT='red',PM='linen')),'leather_cap':('g-h-flaps',i('brown',HT='leather')),'linen_hood':('g-h-hood',i('linen',TT='brown')),'ranger_hood':('g-h-cowl',i('forest',HT='leather',TT='leather')),'tricorn':('g-h-tricorn',i('char',HT='gold',PM='crimson')),'velvet_cap':('g-h-slouch',i('plum',HT='gold',PM='linen')),
'bronze_shield':('round',i(O1='wood',O2='bronze',O3='gold')),'iron_shield':('heater',i(O1='blue',O2='iron',O3='steel')),'salt_iron_shield':('kite',i(O1='red',O2='saltiron',O3='gold')),'wyrmscale_shield':('scale',i(O1='wyrm',O2='bone',O3='gold')),'mossback_shield':('shell',i(O1='fenhide',O2='wood',O3='weed')),
'bronze_sword':('short',W('bronze','bronze')),'iron_sword':('sword',W('steel','iron')),'salt_iron_sword':('knight',W('saltiron','gold','blue','gemteal')),'pirate_cutlass':('cutlass',W('steel','gold','crimson')),'smugglers_cutlass':('cutlass',W('iron','bronze','wood')),
'cudgel':('club',W('leather','iron','wood')),'ogre_maul':('maul',W('masonry','rust','wood')),
'pine_shortbow':('bow1',W('steel','leather','ochre')),'oak_shortbow':('bow1',W('steel','bronze','wood')),'willow_shortbow':('bow1',W('steel','forest','thatch')),'driftwood_shortbow':('bow1',W('steel','spray','bone')),'poachers_longbow':('bow2',W('steel','forest','brown')),'elm_longbow':('bow2',W('steel','iron','wood')),'yew_longbow':('bow2',W('steel','gold','red')),'thornwood_bow':('bow3',W('steel','crimson','violet')),
'raw_herring':('fish1',i(**raw('blue','silver','masonry','iron'))),'raw_cod':('fish0',i(**raw('ochre','bone','ochre'))),'raw_mackerel':('fish1',i(**raw('teal','white','teal','black'))),'raw_halibut':('fish2',i(**raw('fenhide','bone','fenhide'))),'raw_swordfish':('fish3',i(**raw('blue','white','blue'))),'raw_shrimp':('shrimp',i(**raw('masonry','white','masonry'))),
'cooked_herring':('fish1',i(**raw('brown','ochre','brown','dark'))),'cooked_cod':('fish0',i(**raw('thatch','bone','ochre','brown'))),'cooked_mackerel':('fish1',i(**raw('rust','ochre','rust','dark'))),'cooked_halibut':('fish2',i(**raw('ochre','thatch','ochre'))),'cooked_swordfish':('fish3',i(**raw('rust','thatch','rust'))),'cooked_shrimp':('shrimp',i(**raw('crab','crabbelly','crab'))),
'copper_ore':('ore',i(T='masonry',GM='bronze')),'tin_ore':('ore',i(T='studded',GM='silver')),'iron_ore':('ore',i(T='leather',GM='rust')),'silver_ore':('ore',i(T='iron',GM='white')),'gold_ore':('ore',i(T='fenhide',GM='gold')),'salt_iron_ore':('ore',i(T='studded',GM='saltiron')),
'doubloon':('coins',i(FT='gold',TO='ochre')),'driftwood':('branch',i(HF='bone',EX='masonry')),
'pine_logs':('logs',i(HF='wood',T='thatch',EX='ochre')),'oak_logs':('logs',i(HF='brown',T='ochre',EX='brown')),'willow_logs':('logs',i(HF='fenhide',T='bone',EX='fenhide')),'elm_logs':('logs',i(HF='leather',T='linen',EX='leather')),'yew_logs':('logs',i(HF='red',T='ochre',EX='red')),
'duskbloom':('bloom',i(T='violet',BY='plum',GM='gemyellow')),'sea_glass':('glass',i(GM='gemgreen',BD='gemteal',T='spray')),'sea_holly':('holly',i(T='blue',EX='teal',GM='violet')),'sageleaf':('sprig',i(T='grave',EX='fenhide')),'nettles':('nettle',i(T='forest',EX='weed')),'flax':('flax',i(T='blue',EX='forest')),'glowcap':('cap2',i(T='gemteal',BY='bone',TO='white',glow='green')),'seashells':('shells',i(T='crabbelly',BY='plum')),'pearl':('pearl',i(T='masonry',BY='plum',TO='white')),
'sage_tonic':('vial',V_('gemgreen')),'steady_draught':('vial',V_('fire')),'glowcap_tincture':('vial',V_('gemteal')),'midnight_oil':('vial',V_('violet')),'shell_vial':('vial',V_('bone')),'holly_tonic':('vial',V_('spray')),'forgehand_draught':('vial',V_('gemred')),'duskbloom_tincture':('vial',V_('gempurple')),'twilight_elixir':('vial',V_('blue','gold')),
'feathers':('feathers',i(T='white',BY='studded',HF='bone')),'hide':('hide',i(T='brown',BY='leather')),'thick_hide':('hide',i(T='rust',BY='brown')),'leather':('leather',i(T='rust',TO='linen')),'thick_leather':('leather',i(T='leather',TO='linen')),'linen':('roll',i(T='linen',TT='ochre')),'nettle_cloth':('roll',i(T='wyrm',TT='forest')),
'leather_bracers':('bracer',i(WR='brown',BL='bronze')),'ranger_bracers':('bracer',i(WR='forest',BL='gold')),'shell_bracelet':('bracelet',i(WR='spray',TO='crabbelly')),'silver_bangle':('bangle',i(WR='silver')),'red_cloak':('g-cloak',i(CK='red')),
'ships_figurehead':('figure',i(SN='fair',HR='h-auburn',T='crimson')),'smuggled_tea':('tea',i(HF='wood',TT='leather',EX='forest')),'spyglass':('spy',i(HF='leather',FT='gold')),
'red_rag':('rag',i(T='red',BY='crimson')),'lamp_stone':('lampstone',i(T='masonry')),
}
SKL={'alchemy':('mortar',i(BD='iron',HF='wood',EX='forest',glow='green')),'cooking':('pot',i(BD='iron',T='ochre',FT='iron',HF='wood')),'crafting':('spool',i(T='red',BD='steel',HF='wood')),'defence':('heater',i(O1='red',O2='steel',O3='gold')),'fishing':('hookfish',i(**raw('blue','silver','teal'))),'fletching':('knife',W('steel','bronze','wood',T='thatch')),'foraging':('basket',i(HF='ochre',T='forest',GM='gemred')),'melee':('swords',W('steel','gold')),'mining':('pick',W('steel','iron','wood')),'ranged':('bowarrow',W('steel','gold','wood',PM='red')),'smithing':('anvil',W('iron','steel','wood')),'thieving':('purse',i(T='ochre',FT='gold')),'vitality':('heart',i(GM='gemred')),'woodcutting':('stump',W('steel','iron','wood',T='thatch',EX='ochre'))}
TAB={'skills':('axes',W('steel','iron','wood',TO='white')),'bank':('chest',W('iron','gold','wood')),'character':('g-h-slouch',i('forest',HT='gold',PM='linen')),'menu':('scroll',i(T='bone',HF='wood')),'town':('house',i(T='linen',GM='red',BD='masonry',HF='wood',glow='glass'))}
ALL={**{'item-'+k:v for k,v in I.items()},**{'skill-'+k:v for k,v in SKL.items()},**{'tab-'+k:v for k,v in TAB.items()},'lock':('lock',W('steel','bronze'))}
def job(a):
    sh,ks=a;p=subprocess.run(['./items',sh],stdout=subprocess.PIPE,env={**os.environ,'NT':'1'}).stdout
    w,h,ch,A,t,d,f,ax,E,px=map(int,np.frombuffer(p[:40],'i4'));im=np.frombuffer(p[40:],'f4').reshape(h,w,ch);k=im[...,6]>0
    if not k.any():return sh,None
    ys=np.where(k.any(1))[0];xs=np.where(k.any(0))[0];x0,y0=max(xs[0]-9,0),max(ys[0]-9,0);im=im[y0:ys[-1]+10,x0:xs[-1]+10];b=base(im,max(im.shape[:2])/50,E/1e4);o=[]
    for n in ks:
        q,_,_=trim(colour(b,*ALL[n][1]),0,0);z=(K-4)/max(q.shape[:2]);q=down(q,z) if z<1 else cv2.resize(q,None,fx=z,fy=z,interpolation=3);c=np.zeros((K,K,4),'u1');h,w=q.shape[:2];h,w=min(h,K),min(w,K);c[(K-h)//2:(K-h)//2+h,(K-w)//2:(K-w)//2+w]=q[:h,:w];o.append((n,c))
    return sh,o
if __name__=='__main__':
    want=sys.argv[1:];G={}
    for n,(sh,_) in ALL.items():
        if not want or sh in want or n in want:G.setdefault(sh,[]).append(n)
    os.makedirs('out/icons',exist_ok=True)
    with ProcessPoolExecutor(4) as ex:
        for sh,o in ex.map(job,G.items()):
            if o is None:print('EMPTY',sh);continue
            for n,c in o:cv2.imwrite(f'out/icons/{n}.png',c[...,[2,1,0,3]])
    if not want:
        ns=list(ALL);C=16;S=np.zeros((math.ceil(len(ns)/C)*K,C*K,4),'u1')
        for j,n in enumerate(ns):S[j//C*K:j//C*K+K,j%C*K:j%C*K+K]=cv2.imread(f'out/icons/{n}.png',-1)
        cv2.imwrite('out/icons.webp',S,[cv2.IMWRITE_WEBP_QUALITY,90]);json.dump(dict(cell=K,cols=C,names=ns),open('out/icons.json','w'));print(S.shape,os.path.getsize('out/icons.webp'))
