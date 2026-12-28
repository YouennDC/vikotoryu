"""The same bosses in another livery (story mode), and Hoshi, the ship that is a dragon."""
from kit import *; import colorsys, dragons
from sprites import tiny
def recolor(im,f):
    a=np.array(im.convert('RGBA')); u,inv=np.unique(a[...,:3].reshape(-1,3),axis=0,return_inverse=True); o=np.zeros_like(u)
    for i,c in enumerate(u):
        h,s,v=colorsys.rgb_to_hsv(*(c/255.)); h,s,v=f(h*360,s,v); o[i]=[round(255*q) for q in colorsys.hsv_to_rgb((h%360)/360,min(1,max(0,s)),min(1,max(0,v)))]
    a[...,:3]=o[inv.reshape(-1)].reshape(a.shape[:2]+(3,)); return Image.fromarray(a)
near=lambda h,a,b:a<=h<=b
def twin(h,s,v):                                                   # indigo turns scarlet, ivory turns gold
    if s<.2: return (42,.25+.5*(1-v),v) if v>.4 else (350,.35,v)
    if near(h,185,290): return (352,min(1,s*1.15+.1),min(1,v*1.12))
    return (190,s,v) if near(h,20,60) else (h,s,v)
def toad(h,s,v):                                                   # jade turns to basalt and embers
    if near(h,60,175) and s>.2: return (20-22*(1-v),.55+.4*v,min(1,v*1.02)) if v>.55 else (8,.45,v*.72)
    return (195,s,v) if near(h,15,58) and s>.35 else (h,s*.8,v)
def kasa(h,s,v):                                                   # red lacquer turns to frost
    if (h<28 or h>335) and s>.3: return (202,s*.62,min(1,v*1.18+.06))
    if near(h,255,335): return (228,s*.75,min(1,v*1.02))
    return (190,s*.22,1) if near(h,40,66) and s>.4 else (h,s,v)
def boss(h,s,v):                                                   # the black star turns gold, its fire turns blue
    if (h<48 or h>340) and s>.45: return (198,s*.92,min(1,v*1.05))
    return (40,.62,min(1,v*1.38+.03)) if s<.5 and near(h,190,270) else (h,s,v)
def queen(h,s,v):                                                  # a white flower with blood in its veins
    if near(h,225,325) and s>.2: return (340,s*.22,min(1,v*1.45+.14))
    if near(h,60,170) and s>.2: return (350,min(1,s*1.05),min(1,v*1.02))
    return h,s,v
def train(h,s,v):                                                  # the ghost train
    if (h<20 or h>335) and s>.3: return (268,s*.72,min(1,v*.98+.02))
    if near(h,20,60) and s>.3: return (168,s*.9,min(1,v*1.02))
    return (250,s*.8,v*.9) if near(h,195,245) else (h,s,v)
GROUP=[(twin,['twin']),(toad,['toad_0','toad_1']),(kasa,[f'kasa_{i}' for i in range(6)]+['kasa_fold']),(boss,['ring0_0','ring1_0','core','iris','pod']),(queen,['petals0','petals1','petals2','heartq','irisq','snapper_0','snapper_1']),(train,['loco0','loco1','loco2','voiture','escorte','affut'])]
def all_alt(S): return {n+'_alt':recolor(S[n],f) for f,l in GROUP for n in l}
H={}
s=Spr(47,47,11)                                                    # Hoshi, seen from above: skull, horns, neck and folded wings
s.P([(3,20),(12,15),(20,18),(23,28),(19,25),(18,33),(14,27),(12,35),(8,28),(5,33)],'nuit',lift=2,panels=0); s.P([(4,20),(12,17),(19,20),(12,20),(6,24)],'white',lift=1.4)
s.P([(3,10),(8,5),(9,0),(11,6),(7,13)],'gold',lift=1.6); s.P([(4,14),(11,11),(8,16)],'gold',lift=1.4); s.P([(4,17),(9,17),(6,20)],'gold',lift=1.4)
s.P([(0,2),(2.6,4),(4,9),(6,14),(4.6,19),(5,28),(3,38),(0,43)],'nuit',lift=2.5,base=2.6); s.P([(0,14),(1.8,17),(1.6,24),(0,40)],'gold',lift=1.5,base=2.8); s.P([(0,2),(1.6,4),(1.6,9),(0,11)],'white',lift=1.4,base=3)
s.px(3,5,'#05060c',True,1,1); s.D(23.5+3.6,13,1.8,'gold',mirror=True,base=4,outline=False)
for y in(22,27,32): s.px(3,y,'#9cc4ff',True,1,2)
s.P([(1,38),(6,41),(4,46),(2,43)],'gold',lift=1.4); H['hoshi']=s.rim().img()
H['shot_hoshi']=tiny(['...a...','...b...','..bcb..','abcccba','..bcb..','..bcb..','...b...','...b...','...a...'],{'a':'#3b56c8','b':'#ffd24a','c':'#ffffff'})
if __name__=='__main__':
    import pack
