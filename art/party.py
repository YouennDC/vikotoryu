"""What turns up in the middle of a room: a freighter, a rival, falling things, a merchant."""
from kit import *; from alt import recolor
import sprites
E={}
def rot(im,k): return Image.fromarray(np.rot90(np.asarray(im),k).copy())
s=Spr(49,85,31)                                                    # freighter, nose up, then turned to the right
s.P([(0,2),(8,5),(13,14),(13,22),(0,24)],'steel',panels=2,greeb=4); s.P([(0,8),(6,9),(7,15),(0,16)],'aqua',base=3)
s.P([(0,20),(5,20),(5,78),(0,78)],'black',greeb=12)
for i,(y,c) in enumerate(((22,'gold'),(40,'orange'),(58,'gold'))):
    s.P([(4,y),(21,y),(21,y+16),(4,y+16)],c,panels=2,greeb=3,lift=1.8); s.px(12,y+7,'#2c1405',True,5,1); s.px(20,y+3,'#fff3ae',True,1,2)
s.P([(3,76),(12,76),(9,83),(4,83)],'steel'); s.px(18,81,'#6ef5dc',True,3,2); E['cargo']=rot(s.rim().img(),3)
def dark(h,s,v):                                                   # the rival flies the hero's own ship, in black and blood
    if s<.35: return (345,.5,v*.45)
    if near(h,150,250): return (4,min(1,s*1.1),min(1,v*1.05))
    return h,s,v
from alt import near
g=recolor(sprites.S['hayabusa'],dark); E['ginga']=Image.fromarray(np.asarray(g)[::-1].copy())
s=Spr(33,33,12)                                                    # jungle: a spiked fruit
for i in range(12):
    a=i*np.pi/6; c,q=np.cos(a),np.sin(a); s.P([(16.5+c*10-q*3.4,16.5+q*10+c*3.4),(16.5+c*16,16.5+q*16),(16.5+c*10+q*3.4,16.5+q*10-c*3.4)],'gold',mirror=False,lift=1.2) if 'mirror' in Spr.P.__code__.co_varnames else None
s.D(16.5,16.5,11.5,'lime',base=2.3)
for x,y in ((12,11),(19,12),(15,17),(21,19),(11,20),(17,23)): s.px(x,y,'#efffae',False,2,2)
E['chute1']=s.rim().img()
s=Spr(35,31,14); s.P([(0,2),(15,2),(15,28),(0,28)],'red',panels=3,greeb=5); s.P([(0,2),(3,2),(3,28),(0,28)],'steel'); s.P([(12,2),(16,2),(16,28),(12,28)],'steel',lift=1.4); s.px(7,8,'#ffd24a',True,4,2); s.px(7,20,'#ffd24a',True,4,2); E['chute2']=s.rim().img()
s=Spr(91,73,41)                                                    # the merchant: a junk with an awning and lanterns
s.P([(0,44),(34,44),(42,38),(36,60),(22,69),(0,71)],'ember',panels=3,greeb=5); s.P([(0,46),(33,46),(35,50),(0,51)],'gold',lift=1.4); s.P([(0,30),(26,30),(26,45),(0,45)],'black'); s.px(6,35,'#ffd98a',True,5,6); s.px(15,35,'#ffb233',True,5,6)
for i in range(7): s.P([(-32+i*9.2,31),(-32+i*9.2+9.2,31),(-24+i*6.9+6.9,14),(-24+i*6.9,14)],'red' if i%2==0 else 'bone',mirror=False,lift=1.3) if False else None
for a,b,c in ((0,5,'red'),(5,14,'bone'),(14,23,'red'),(23,32,'bone')): s.P([(a,31),(b,31),(b*.72,14),(a*.72,14)],c,lift=1.4)
s.P([(0,8),(25,12),(28,16),(0,17)],'gold',lift=1.5); s.P([(0,1),(4,6),(3,10),(0,10)],'gold')
for x in(36,): s.D(45.5+x,30,5,'orange',mirror=True,base=3.6); s.px(x-1,22,'#ae6a10',True,1,4); s.px(x-2,28,'#fff3ae',True,3,3)
E['shop']=s.rim().img()
if __name__=='__main__':
    o=Image.new('RGB',(420,100),(30,34,52)); x=4
    for k in E: o.paste(E[k],(x,6),E[k]); x+=E[k].width+6
    o.resize((1680,400),0).save('/home/claude/shot/party.png')
