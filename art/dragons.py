from kit import *
# One dragon drawn once in neutral ramps, then coloured four ways. Side view, facing right.
KIND={'fire':dict(body='red',belly='gold',mane='orange',horn='bone',eye='#fff3ae'),'ice':dict(body='teal',belly='white',mane='blue',horn='white',eye='#ffffff'),'bolt':dict(body='violet',belly='gold',mane='gold',horn='bone',eye='#ffffff'),'dark':dict(body='black',belly='violet',mane='violet',horn='red',eye='#ff8145'),'stone':dict(body='stone',belly='bone',mane='moss',horn='bone',eye='#6ef5dc'),'venom':dict(body='lime',belly='violet',mane='violet',horn='gold',eye='#ffffff'),'wind':dict(body='white',belly='aqua',mane='teal',horn='gold',eye='#ffd24a'),'mirage':dict(body='aqua',belly='white',mane='orange',horn='bone',eye='#ffffff'),'light':dict(body='gold',belly='white',mane='white',horn='orange',eye='#ffffff'),'iron':dict(body='steel',belly='ember',mane='red',horn='gold',eye='#ffb233')}
NUIT=[hx(c) for c in '#080a26 #1a1f5e #3040a4 #5a78e6 #9cc4ff #f0faff'.split()]; R['nuit']=NUIT; KIND['star']=dict(body='nuit',belly='white',mane='gold',horn='gold',eye='#fff3ae')
D={}
def head(k):
    c=KIND[k]; s=Spr(56,46,3); P=lambda pts,r,**q:s.P(pts,r,mirror=False,**q)
    for pts in([(20,14),(8,3),(12,13)],[(18,17),(1,10),(10,20)],[(18,21),(0,21),(11,27)],[(18,25),(3,33),(15,32)],[(22,29),(12,41),(25,34)]): P(pts,c['mane'],lift=1.6)
    P([(25,14),(18,8),(8,1),(6,2),(15,11),(22,18)],c['horn'],lift=1.4); P([(17,8),(15,1),(13,1),(13,6)],c['horn'],lift=1)
    P([(22,29),(30,31),(38,35),(47,34),(51,31),(50,36),(42,40),(31,39),(22,35)],c['belly'],base=2.2); 
    P([(29,30),(47,28),(47,33),(38,34)],[hx('#1c0308'),hx('#3a0810'),hx('#6d1420'),hx('#a02a2c'),hx('#d0504a'),hx('#ff9a80')],base=1.4,outline=False)
    P([(14,20),(18,14),(25,12),(32,14),(37,18),(44,17),(50,19),(54,23),(53,28),(46,30),(36,29),(30,31),(24,35),(17,33),(13,27)],c['body'],lift=2.6,base=2.5)
    P([(27,13),(33,14),(37,18),(33,20),(27,17)],c['mane'],lift=1.6); P([(16,24),(22,22),(25,27),(21,32),(16,30)],c['belly'],base=2.6,lift=1.6)
    for x,y in((19,18),(22,20),(19,21),(26,22),(29,24),(26,26),(33,24),(37,24),(41,22)): s.px(x,y,R[c['body']][4],False,2,1); s.px(x+1,y+1,R[c['body']][1],False,2,1)
    for x,y,h in((50,28,4),(46,29,3),(41,30,3),(37,30,2)): s.px(x,y,'#fffbe6',False,2,h-1); s.px(x+1,y+h-1,'#f5ebc0',False,1,1)
    for x in(43,48): s.px(x,31,'#fffbe6',False,2,3)
    s.px(28,18,'#05060c',False,6,4); s.px(29,19,c['eye'],False,4,2); s.px(31,19,'#05060c',False,1,2); s.px(50,21,'#05060c',False,2,1)
    s.rim(); w=R[c['horn']][4]
    im=s.img(); from PIL import ImageDraw as Q; g=Q.Draw(im)
    for pts in([(52,24),(55,27),(55,31),(52,35),(47,38),(41,40),(35,39)],[(50,18),(52,14),(50,10),(45,7),(39,7),(35,9)]): g.line(pts,fill=(*R[c['horn']][2],255),width=1); g.line([(x,y-1) for x,y in pts],fill=(*w,255),width=1)
    return im
def seg(k,r):
    c=KIND[k]; n=2*r+15; s=Spr(n,n,5); C=n/2
    s.P([(C-4,C-r+2),(C-5,C-r-5),(C+4,C-r+2)],c['mane'],mirror=False,lift=1.4)
    m=disc(n,n,C,C,r+.6,r); low=m.copy(); low[:int(C+r*.32)]=False; s.part(m,c['body'],lift=2.5,base=2.5,sym=False,outline=False); s.part(low,c['belly'],lift=1.4,base=2.5,sym=False,outline=False)
    b=R[c['body']]
    for i,(u,v) in enumerate(((-.45,-.45),(.1,-.55),(-.2,-.05),(.4,-.1),(-.6,.05))):
        x,y=int(C+u*r),int(C+v*r)
        if r>3: s.px(x,y,b[4],False,max(1,r//4),1); s.px(x+1,y+1,b[1],False,max(1,r//4),1)
    a=s.a; ys,xs=np.where(m); top=m&~np.roll(m,1,0); bot=m&~np.roll(m,-1,0); a[top,:3]=b[1]; a[bot,:3]=R[c['belly']][1]; return s.img()
def dark(r):
    n=2*r+7; s=Spr(n,n); s.a[disc(n,n,n/2,n/2,r+2.2)]=(6,5,12,255); return s.img()
def leg(k):
    c=KIND[k]; s=Spr(26,30,5); P=lambda pts,r,**q:s.P(pts,r,mirror=False,**q)
    P([(10,1),(17,2),(16,11),(9,17),(6,13)],c['body']); P([(7,13),(10,16),(17,21),(14,24),(6,19)],c['body']); 
    for t in([(14,20),(23,19),(18,23)],[(14,22),(22,26),(15,25)],[(11,22),(15,29),(10,25)]): P(t,c['horn'],lift=1)
    return s.rim().img()
def tail(k):
    c=KIND[k]; s=Spr(34,28,5)
    for t in([(31,14),(12,3),(16,12)],[(31,14),(2,11),(12,15)],[(31,14),(8,25),(16,17)]): s.P(t,c['mane'],mirror=False,lift=1.6)
    return s.rim().img()
SIZES=[9,8,8,7,6,5,4,3]
for j,r in enumerate(SIZES): D[f'rim_{j}']=dark(r)
for k in KIND:
    for i in range(17):
        a=-90+i*11.25
        D[f'{k}_head_{i}']=rot(head(k),a,74); D[f'{k}_leg_{i}']=rot(leg(k),a,40); D[f'{k}_tail_{i}']=rot(tail(k),a,44)
        for j,r in enumerate(SIZES): D[f'{k}_s{j}_{i}']=rot(seg(k,r),a)
