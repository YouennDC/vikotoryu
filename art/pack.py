import sys,json; sys.path.insert(0,'.')
from kit import *; import sprites,dragons,sky,os,fauna,jungle,metro,city,duel,pact,modes,alt,party
S={**sprites.S,**dragons.D,**{k:v for k,v in fauna.F.items() if k not in('wasp0','wasp1')},**metro.M,**duel.U,**pact.U,**modes.M,**alt.H,**party.E}
from sprites import tiny
for n,(a,b,c) in {'kabuto':('#8a5a1c','#ffd24a','#fff3ae'),'kumo':('#1f4b96','#66bdf0','#ffffff')}.items(): S['shot_'+n]=tiny(['..aa..','.abba.','abccba','abccba','.abba.','..aa..'],{'a':a,'b':b,'c':c})
S['shot_hebi']=tiny(['.a.','aba','bcb','bcb','aba','.a.'],{'a':'#437f16','b':'#b6ec48','c':'#ffffff'})
S['spore']=tiny(['..mmmmmm..','.mppmmppm.','mppppppppm','mpmpwwpmpm','mpppwwwppm','mppwwwpppm','mpmpwwpmpm','mppppppppm','.mppmmppm.','..mmmmmm..'],{'m':'#a3004f','p':'#ff2e88','w':'#ffffff'})
si=tiny(['...mmmm...','.mmpppppm.','mppwwwwppm','mpww..wwpm','mpw....wpm','mpw....mpm','mpm.....mm','mm........'],{'m':'#a3004f','p':'#ff2e88','w':'#ffffff'})
for i in range(8): S[f'sickle_{i}']=rot(si,i*45,16);
# four families of enemies, four inks; all keep a dark ring and a white heart
S.update(alt.all_alt(S))
INK=[None,('#1d5200','#7dff2a'),('#7a2400','#ff7414'),('#3d1592','#b06cff')]
def ink(im,c):
    a=np.array(im.convert('RGBA')); 
    for o,n in(('#a3004f',c[0]),('#ff2e88',c[1])): m=(np.abs(a[...,:3].astype(int)-hx(o)).sum(-1)<40)&(a[...,3]>0); a[m,:3]=hx(n)
    return Image.fromarray(a)
for q in(1,2,3):
    for n in['foe','spore']+[f'sickle_{i}' for i in range(8)]: S[f'{n}_i{q}']=ink(S[n],INK[q])
OUT='/home/claude/vikotoryu/img'; os.makedirs(OUT,exist_ok=True)
FONT={'0':'111101101101111','1':'010110010010111','2':'111001111100111','3':'111001011001111','4':'101101111001001','5':'111100111001111','6':'111100111101111','7':'111001010010010','8':'111101111101111','9':'111101111001111'}
for c,b in FONT.items():
    a=np.zeros((7,5,4),np.uint8)
    for i,q in enumerate(b):
        if q=='1': a[1+i//3,1+i%3]=(255,255,255,255)
    e=ND.binary_dilation(a[...,3]>0,np.ones((3,3)))&(a[...,3]==0); a[e]=(20,8,16,255); S['n'+c]=Image.fromarray(a)
items=[]
for n,im in S.items():
    b=im.getbbox() or (0,0,1,1); items.append((n,im.crop(b),b,im.size))
items.sort(key=lambda t:-t[1].height); W=2048; x=y=0;h=0;pos={}
for n,im,b,sz in items:
    if x+im.width+1>W: x=0;y+=h+1;h=0
    pos[n]=(x,y);x+=im.width+1;h=max(h,im.height)
H=y+h; sheet=Image.new('RGBA',(W,H)); fr={}
for n,im,b,sz in items:
    p=pos[n]; sheet.paste(im,p); fr[n]={'frame':{'x':p[0],'y':p[1],'w':im.width,'h':im.height},'rotated':False,'trimmed':True,'spriteSourceSize':{'x':b[0],'y':b[1],'w':im.width,'h':im.height},'sourceSize':{'w':sz[0],'h':sz[1]}}
sheet.save(OUT+'/atlas.png',optimize=True)
sky.BG.update(jungle.JG); sky.BG.update(city.CT); city.FIN.quantize(128,dither=0).save(OUT+'/fin.png',optimize=True)
open('/home/claude/vikotoryu/js/frames.js','w').write('// frames.js: where each drawing sits in img/atlas.png (made by the art scripts)\nexport const ATLAS = '+json.dumps({'frames':fr},separators=(',',':')).replace('},"','},\n"')+';\n')
for n,im in sky.BG.items():
    if n.startswith('neb'): im.convert('RGB').quantize(64 if int(n[3:])<7 else 128,dither=0).save(f'{OUT}/{n}.png',optimize=True)
    else: im.save(f'{OUT}/{n}.png',optimize=True)
for n in('hayabusa','genbu','tsubame','kage','kabuto','hebi','kumo','kitsune','karasu','kuma','hoshi'): S[n].save(f'{OUT}/{n}.png')
print(W,H,len(S)); 
# ---------- card icons, 24 px cells ----------
def ic(f):
    s=Spr(24,24,2); f(s); return s.rim().img()
def bolt(s,x,y,h,c='aqua'): s.P([(x,y),(x+3,y+3),(x+3,y+h),(x,y+h)],c,mirror=False)
I=[]
I.append(('canon',ic(lambda s:[s.P([(4,8),(8,8),(8,20),(4,20)],'aqua',mirror=False),s.P([(10,3),(14,3),(14,20),(10,20)],'aqua',mirror=False),s.P([(16,8),(20,8),(20,20),(16,20)],'aqua',mirror=False)])))
I.append(('cadence',ic(lambda s:[s.P([(0,2+d),(9,9+d),(9,13+d),(0,6+d)],'aqua') for d in(0,6,11)])))
I.append(('power',ic(lambda s:[s.P([(12+np.cos(a)*r-0,12+np.sin(a)*r) for a,r in((i*np.pi/8,11 if i%2==0 else 5) for i in range(16))],'orange',mirror=False),s.D(12,12,4,'gold',base=3.5)])))
I.append(('missile',ic(lambda s:[s.P([(2,14),(8,18),(7,22),(2,20)],'red'),s.P([(0,1),(4,6),(4,20),(0,21)],'white'),s.P([(0,1),(4,6),(0,8)],'red')])))
I.append(('orb',ic(lambda s:[s.D(7,8,5.5,'aqua',base=2.6),s.D(17,16,5.5,'aqua',base=2.6)])))
I.append(('pierce',ic(lambda s:[s.P([(2,14),(10,14),(10,18),(2,18)],'steel'),s.P([(0,1),(5,8),(2,8),(2,23),(0,23)],'aqua')])))
I.append(('chain',ic(lambda s:s.P([(14,1),(5,13),(11,13),(9,23),(19,9),(13,9)],'gold',mirror=False))))
I.append(('graze',ic(lambda s:[s.P([(0,5),(4,17),(0,20)],'white'),s.P([(8,2),(11,8),(11,16),(8,22),(9,12)],'aqua')])))
I.append(('magnet',ic(lambda s:[s.P([(4,8),(10,8),(10,14),(6,21),(0,22),(0,16),(4,13)],'red'),s.P([(4,3),(10,3),(10,8),(4,8)],'white')])))
I.append(('hull',ic(lambda s:[s.P([(0,1),(10,4),(9,14),(0,23)],'steel'),s.px(10,7,'#6ef5dc',False,4,10),s.px(7,10,'#6ef5dc',False,10,4)])))
I.append(('phase',ic(lambda s:[s.D(12,12,11,'blue',base=1.6),s.P([(0,6),(4,17),(0,15)],'white')])))
I.append(('rage',ic(lambda s:[s.P([(12,1),(18,9),(20,15),(17,21),(12,23),(6,21),(4,14),(8,10),(10,13)],'red',mirror=False),s.P([(12,11),(16,17),(12,22),(8,18)],'gold',mirror=False)])))
I.append(('repair',ic(lambda s:[s.D(12,12,11,'lime',base=1.6),s.px(10,5,'#ffffff',False,4,14),s.px(5,10,'#ffffff',False,14,4)])))
I.append(('glass',ic(lambda s:[s.P([(0,1),(7,9),(5,17),(0,23)],'blue'),s.P([(9,4),(11,8),(9,13),(8,8)],'white'),s.px(11,6,'#ffffff',False,1,12)])))
I.append(('shell',ic(lambda s:[s.D(12,12,11,'lime',base=1.9),s.D(12,12,7,'gold',base=2.4),s.D(12,12,3.4,'lime',base=3)])))
I.append(('hunter',ic(lambda s:[s.D(12,12,10.5,'red',base=1.8),s.D(12,12,6.5,'black'),s.px(11,1,'#ffd24a',False,2,7),s.px(11,16,'#ffd24a',False,2,7),s.px(1,11,'#ffd24a',False,7,2),s.px(16,11,'#ffd24a',False,7,2)])))
I.append(('smoke',ic(lambda s:[s.D(8,14,6,'steel',base=2.6),s.D(16,14,6,'steel',base=2.6),s.D(12,8,6.5,'white',base=2.4)])))
I.append(('haste',ic(lambda s:[s.D(12,13,10,'gold',base=2.3),s.D(12,13,7,'white',base=3),s.px(11,7,'#5c0f17',False,2,7),s.px(12,12,'#5c0f17',False,5,2),s.px(10,1,'#ffd24a',False,4,2)])))
I.append(('luck',ic(lambda s:[s.D(7.5,7.5,5.4,'lime',base=2.7),s.D(16.5,7.5,5.4,'lime',base=2.7),s.D(7.5,16.5,5.4,'lime',base=2.7),s.D(16.5,16.5,5.4,'lime',base=2.7),s.px(11,11,'#efffae',False,2,2)])))
sh=Image.new('RGBA',(24*len(I),24)); [sh.paste(im,(24*i,0)) for i,(n,im) in enumerate(I)]; sh.save(OUT+'/icons.png'); print([n for n,_ in I])
for k in dragons.KIND: im=dragons.head(k); im.crop(im.getbbox()).save(f'{OUT}/head_{k}.png'); print(k,im.crop(im.getbbox()).size)
S['gem_0'].save(OUT+'/gem.png')

for k,f in modes.PORT.items(): f().save(f'{OUT}/port_{k}.png')
for k in('egg','inno0_1','inno1_1','inno2_1','rapt_0'): modes.M[k].save(f'{OUT}/{k}.png')

S['heart'].save(OUT+'/heart.png')
