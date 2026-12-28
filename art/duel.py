from kit import *; from city import NEON
U={}
def P(t): return [hx(c) for c in t.split()]
IVORY=P('#1a1626 #4a4460 #8a86a0 #c4c2cc #ecebe6 #ffffff'); JADE=P('#04140e #0c3324 #17603e #2f9458 #72c878 #d2f4b0'); INDI=P('#080a22 #171c4a #2c3682 #4a5cc0 #8a9cf0 #dce4ff')
s=Spr(57,61,3)                                                     # Kagami: one half of a mirror, blade on its outer side
s.P([(24,4),(44,0),(54,12),(56,30),(50,46),(38,60),(40,44),(43,28),(38,14)],INDI,mirror=False,panels=3,greeb=8); s.P([(44,6),(50,14),(51,30),(46,42),(46,26)],'white',mirror=False,lift=1.6)
s.P([(8,10),(26,6),(36,14),(38,30),(32,44),(20,50),(10,42)],'black',mirror=False,panels=4,greeb=14); s.P([(12,14),(24,11),(31,18),(31,30),(24,40),(14,38)],IVORY,mirror=False,panels=2,greeb=4); s.D(21.5,26,9,'black',greeb=3); s.orb(21.5,26,6.5,'blue')
s.P([(4,20),(9,18),(9,36),(4,34)],'gold',mirror=False,lift=1.4); s.P([(14,48),(24,49),(20,59),(15,56)],'gold',mirror=False,lift=1.4); s.px(33,12,'#ffb233',False,3,2); s.px(29,45,'#ff8145',False,3,2); U['twin']=s.rim().img()
for f in(0,1):                                                     # Kaeru: a jade toad with engine eyes
    s=Spr(79,71,8+f); d=6*f
    s.P([(14,34),(26+d,26-d),(34+d,34-d),(33+d,52),(24,60+d),(16,54)],JADE,panels=2,greeb=6); s.P([(22,56+f*4),(34+d,58+d),(37,64),(24,66)],JADE,lift=1.6); s.P([(12,16),(24+d,10-f*4),(30+d,4),(28+d,16),(16,26)],JADE,lift=1.8,greeb=2)
    s.P([(0,6),(14,9),(22,20),(24,38),(18,54),(0,60)],JADE,panels=5,greeb=20,base=2.6); s.P([(0,10),(8,13),(10,26),(6,36),(0,38)],'gold',panels=2,greeb=5,base=2.4)
    for x,y in((15,14),(19,24),(18,36),(12,46)): s.D(39.5+x,y,2.6,'lime',mirror=True,lift=1.6)
    s.P([(4,40),(18,38),(17,50),(9,58),(0,60),(0,42)],'black',greeb=4); s.P([(0,46),(14,44),(12,52),(5,57),(0,58)],'ember',base=2.8 if f else 1.6); s.D(39.5+15,40,6.4,'black',mirror=True); 
    for q in(-1,1): s.orb(39.5+q*15,40,4.4,'orange')
    U[f'toad_{f}']=s.rim().img()
def kasa(r):                                                       # Karakasa: a neon umbrella seen from above
    n=101; C=n/2; s=Spr(n,n,5); y,x=np.mgrid[:n,:n]; dx,dy=x+.5-C,y+.5-C; q=np.hypot(dx,dy); a=(np.arctan2(dy,dx)-r)%(2*np.pi); k=a/(2*np.pi)*12; f=np.abs((k%1)-.5)*2; edge=47-5*(1-f**2); m=q<edge
    cols=[P('#24060c #5c0f17 #a01f1f #dc4329 #ff8145 #ffc58a'),P('#1a0c22 #33204a #5a3f78 #8d6cb0 #c4a4dc #f0e2ff')]; lit=np.clip(2.6-(dx*.45+dy*.9)/26*1.3-(1-f)*.9+(q/47)*.5,1,5).round().astype(int); w=np.array(cols,np.uint8)[(k.astype(int)%2),lit]; s.a[m,:3]=w[m]; s.a[m,3]=255
    rib=m&(f>.93)&(q>9); s.a[rib,:3]=hx('#ffe85a'); ring=m&(np.abs(q-30)<1); s.a[ring,:3]=hx('#38f0ff'); ring=m&(q>edge-1.8); s.a[ring,:3]=hx('#ffb52e')
    s.D(C,C,9,'black',greeb=4); s.orb(C,C,6,'aqua'); return s.rim().img()
for i in range(6): U[f'kasa_{i}']=kasa(i*np.pi/36*2)
s=Spr(33,87,9); s.P([(0,8),(5,12),(10,40),(8,62),(3,82),(0,86)],P('#24060c #5c0f17 #a01f1f #dc4329 #ff8145 #ffc58a'),panels=2,greeb=6); s.P([(5,20),(12,44),(8,62),(6,44)],P('#1a0c22 #33204a #5a3f78 #8d6cb0 #c4a4dc #f0e2ff'),lift=1.8); s.P([(0,0),(2.5,2),(2.5,14),(0,14)],'gold'); s.P([(0,34),(6,38),(6,50),(0,54)],'black'); s.orb(16.5,44,4.6,'aqua'); s.P([(0,72),(2.2,76),(0,86)],'gold',base=3.4); s.px(8,60,'#38f0ff',True,1,4); U['kasa_fold']=s.rim().img()
o=Image.new('RGB',(480,110),(30,34,52)); x=4
for n in('twin','toad_0','toad_1','kasa_0','kasa_1','kasa_fold'): o.paste(U[n],(x,4),U[n]); x+=U[n].width+4
o.resize((1440,330),0).save('/home/claude/art/d0.png')
