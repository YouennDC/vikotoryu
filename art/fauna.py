from kit import *; from jungle import G,P,crown
F={}
def add(n,s): F[n]=s.rim().img() if isinstance(s,Spr) else s
def rad(s,C,n,off,f0,pts,ramp,**k):
    for i in range(n):
        a=i/n*2*np.pi+off; c,q=np.cos(a),np.sin(a); s.P([(C+u*c-v*q,C+u*q+v*c) for u,v in pts],ramp,mirror=False,**k)
CH=P('#080d06 #16240c #2f4a12 #55801c #8cba36 #d4ea80')              # chitin
BR=P('#120a05 #2e1a0b #563312 #8a5a1c #c08f34 #ecd07c')              # brass shell
# ---------- ships, nose up ----------
s=Spr(41,41,3)                                                     # Kabuto: rhinoceros beetle
s.P([(5,15),(17,17),(20,26),(16,36),(8,38),(4,30)],BR,panels=2,greeb=4); s.P([(8,18),(15,20),(16,27),(10,30)],'aqua'); s.P([(0,12),(7,13),(9,20),(8,32),(4,39),(0,40)],BR,panels=2,greeb=4,base=2.7); s.P([(0,17),(4,19),(4,27),(0,31)],'black'); s.P([(0,19),(2.4,21),(2.4,25),(0,28)],'aqua',base=3.4)
s.P([(0,2),(1.8,3),(2.4,9),(4,14),(0,16)],'bone',lift=1.6); s.P([(1,2),(6,0),(7,2),(3,5)],'bone',lift=1.4); s.px(17,36,'#ffb233',True,2,2); s.px(4,22,'#ffd24a',True,1,4); add('kabuto',s)
s=Spr(35,43,5)                                                     # Hebi: the snake
s.P([(4,20),(12,15),(16,20),(13,27),(15,33),(9,38),(5,32)],CH,panels=2,greeb=3); s.P([(9,18),(13,19),(11,25),(8,24)],'violet'); s.P([(0,3),(4,5),(6,11),(3.5,17),(5,26),(3,36),(0,42)],CH,panels=2,greeb=3,base=2.8)
for y in(19,23,27,31,35): s.px(15,y,'#d4ea80',False,5,1); s.px(15,y+1,'#2f4a12',False,5,1)
s.P([(0,5),(2.4,8),(2,12),(0,14)],'violet',base=3.1); s.px(13,9,'#ffe794',True,2,2); s.px(17,1,'#dc4329',False,1,4); s.px(16,0,'#dc4329',True,1,1); s.px(6,36,'#a99bf6',True,2,2); add('hebi',s)
s=Spr(45,39,7)                                                     # Kumo: the spider
for pts in([(5,16),(13,8),(19,2),(20,3),(15,11),(6,19)],[(6,18),(15,14),(22,13),(22,15),(15,18),(6,21)],[(6,21),(14,23),(21,29),(20,31),(13,27),(5,25)],[(5,24),(11,30),(14,37),(12,38),(8,32),(3,27)]): s.P(pts,'steel',lift=1.7)
s.P([(0,5),(5,8),(7,14),(4,19),(0,20)],'white',panels=1,greeb=2); s.P([(0,18),(7,20),(9,27),(6,34),(0,37)],'black',greeb=5); s.P([(0,22),(4,24),(5,28),(0,33)],'orange',base=2.9); s.P([(0,8),(3,10),(2,14),(0,15)],'blue',base=3.3)
for x,y in((20,16),(18,14)): s.px(x,y,'#dc4329',True,1,1)
s.px(3,3,'#c4efff',True,2,2); s.px(1,14,'#c4efff',True,2,2); add('kumo',s)
s=Spr(17,17,2); s.D(8.5,9,6,'black',greeb=3); s.D(8.5,9,3,'orange',base=3.4); s.px(1,3,'#8494a3',True,2,1); s.px(1,14,'#8494a3',True,2,1); s.px(0,8,'#8494a3',True,2,1); add('drone',s)
# ---------- fauna, nose down ----------
def wings(s,pts,c1,c2):
    m=poly(s.w,s.h,pts,True); y,x=np.mgrid[:s.h,:s.w]; e=m&~ND.binary_erosion(m); k=m&~e; s.a[k,:3]=hx(c1); s.a[k&((x+y)%3==0),:3]=hx(c2); s.a[e,:3]=hx(c2); s.a[m,3]=255
for fr,wp in((0,[(2,8),(13,1),(16,4),(12,11),(3,13)]),(1,[(2,9),(14,9),(16,13),(10,17),(3,14)])):
    s=Spr(33,29,2+fr); wings(s,wp,'#8fd0c8','#e8fff6'); s.P([(0,1),(4,3),(5,8),(3,14),(0,16)],'gold',base=2.5); s.P([(0,15),(3.6,16),(4,21),(1.6,26),(0,28)],'black',greeb=2); s.px(12,5,'#12100c',True,5,2); s.px(12,9,'#12100c',True,5,2); s.px(13,22,'#ff8145',True,2,2); add(f'wasp{fr}',s)
for i in range(16):
    for fr in(0,1): F[f'wasp{fr}_{i}']=rot(F[f'wasp{fr}'],i*22.5)
for op in(0,1):                                                    # beetle: only the open shell can be hurt
    s=Spr(55,49,6)
    for y in(14,22,30): s.P([(12,y),(23,y-4),(26,y+1),(24,y+3),(12,y+4)],'black',lift=1.4)
    if op: s.D(27.5,20,11,'black',greeb=6); s.orb(27.5,20,7.5,'orange'); s.P([(8,2),(18,4),(25,12),(22,24),(15,26),(12,14)],BR,panels=3,greeb=6)
    else: s.P([(0,1),(11,3),(17,11),(16,24),(8,33),(0,35)],BR,panels=4,greeb=9); s.px(27,3,'#120a05',False,1,31); s.P([(5,8),(12,10),(12,20),(6,24)],'aqua',panels=1,lift=1.8)
    s.P([(0,31),(8,32),(9,37),(5,42),(0,43)],'black',greeb=4); s.P([(2,40),(6,41),(5,48),(2,46)],'bone'); s.px(20,35,'#ff8145',True,3,2); add(f'beetle_{op}',s)
for fr,k in((0,1.),(1,.62)):                                       # moth
    s=Spr(61,43,9); s.P([(3,10),(28*k,1),(30*k,9),(24*k,20),(4,20)],'teal',panels=1,lift=1.9); s.P([(4,18),(21*k,21),(20*k,33),(10*k,40),(3,28)],G['gold'],lift=1.9); m=disc(61,43,30.5+17*k,11,4.6*k+1,4.6)|disc(61,43,30.5-17*k,11,4.6*k+1,4.6); s.part(m,'bone',base=3); 
    for q in(-1,1): s.px(int(30+q*17*k)-(1 if q>0 else 0),10,'#0b3340',False,2,3)
    s.P([(0,4),(4,7),(4.6,20),(2.500,32),(0,35)],'white',panels=2,greeb=2,base=2.4); s.px(27,30,'#b6ec48',True,2,2); s.px(26,34,'#bccad3',True,1,5); s.px(24,38,'#bccad3',True,2,1); add(f'moth_{fr}',s)
s=Spr(61,55,12)                                                    # mantis: twin blades
s.P([(4,14),(14,10),(22,18),(24,30),(20,30),(17,21),(12,17),(4,21)],CH,lift=1.9); s.P([(20,27),(25,28),(27,38),(20,52),(17,53),(21,39)],'bone',lift=2); s.P([(3,20),(11,24),(15,34),(12,35),(8,28),(3,26)],CH,lift=1.5); s.P([(0,0),(6,3),(8,12),(5,24),(6,32),(0,38)],CH,panels=3,greeb=5,base=2.7); s.P([(0,4),(4,7),(4,15),(0,19)],'violet',base=2.8); s.P([(0,32),(6,33),(4,41),(0,45)],CH,base=3); s.px(24,35,'#ffb233',True,3,3); add('mantis',s)
for op in(0,1):                                                    # spitter: a flower bolted to the ground
    s=Spr(53,53,14); rad(s,26.5,7,.2,0,[(6,-6),(17,-8),(25,0),(17,8),(6,6)],G['leaf'],lift=2,panels=0); rad(s,26.5,7,.65,0,[(5,-5),(12 if not op else 15,-6),(15 if not op else 20,0),(12 if not op else 15,6),(5,5)],'orange' if op else 'red',lift=2); s.D(26.5,26.5,9 if not op else 8.5,'black',greeb=5)
    if op: s.orb(26.5,26.5,6,'gold')
    else: s.P([(22,24),(31,24),(31,29),(22,29)],'red',mirror=False)
    add(f'spitter_{op}',s)
s=Spr(31,29,3)                                                     # centipede plates
s.P([(8,7),(14,3),(15,6),(8,12)],'orange',lift=1.4); s.P([(8,14),(14,18),(14,21),(7,18)],'orange',lift=1.4); s.D(15.5,13.5,10,BR,base=2.4,greeb=7); s.D(15.5,13.5,5,'red',base=2.6); s.px(14,12,'#ffc58a',False,2,2); add('centi',s)
s=Spr(37,37,4); s.P([(9,24),(16,30),(12,36),(9,33),(11,30),(7,27)],'bone',lift=1.4); s.P([(7,5),(13,0),(15,2),(9,9)],'orange',lift=1.2); s.D(18.5,16,13,BR,base=2.5,greeb=8); s.P([(0,8),(6,10),(6,20),(0,24)],'red',base=2.6); s.px(10,23,'#ffe794',True,4,3); add('centih',s)
s=Spr(33,33,15); s.D(16.5,16.5,10.5,G['leaf'],base=2.3,greeb=12); rad(s,16.5,6,.3,0,[(8,-3),(15.5,0),(8,3)],'bone',lift=1.4); s.D(16.5,16.5,7,G['olive'],base=2.6); s.px(14,13,'#bcb95c',False,2,2); add('thorn',s)
for fr in(0,1):                                                    # puff: a balloon of spores
    s=Spr(43,43,16); d=16+fr; s.D(21.5,21.5,d,G['gold'],base=2.5,lift=2.6); rng=np.random.default_rng(3)
    for _ in range(26): a,b=rng.uniform(0,6.28),np.sqrt(rng.random())*(d-4); s.px(int(21.5+np.cos(a)*b),int(21.5+np.sin(a)*b),['#fff3ae','#94671e'][int(rng.integers(2))],False,2,2)
    s.P([(3,2),(6,2),(4,8),(2,8)],G['leaf'],lift=1); add(f'puff_{fr}',s)
for op in(0,1):                                                    # snapper: the queen's biting heads
    s=Spr(49,55,17); g=7*op; s.P([(0,4),(9,6),(17,15),(17,24),(8,27),(0,28)],G['leaf'],panels=2,greeb=6,base=2.5); s.P([(2+g*.6,24),(15,17),(19+g*.4,28),(12+g,48),(4+g,53),(6+g,38)],'lime',lift=2.2,panels=1); s.P([(2+g*.6,27),(8+g*.7,28),(6+g,44),(3+g,49)],'red',base=2.4)
    for y in(30,36,42): s.px(int(22-g*.7-(y-30)*.12),y,'#fffbe6',True,2,3)
    s.px(12,17,'#ffd24a',True,4,3); s.px(13,18,'#12100c',True,2,1); add(f'snapper_{op}',s)
s=Spr(15,15,1); s.D(7.5,7.5,6.5,G['leaf'],base=2.4,greeb=3); add('vine',s)
# ---------- Queen Dokubana ----------
def flower(state):
    n=151; s=Spr(n,n,40+state); C=n/2; rad(s,C,8,.39,0,[(30,-12),(56,-13),(74,0),(56,13),(30,12)],G['leaf'],lift=2.4,panels=2,greeb=5,base=2.1)
    if state==0: rad(s,C,6,.52,0,[(10,-17),(42,-19),(60,0),(42,19),(10,17)],'violet',lift=2.8,panels=2,greeb=6,base=2.2); rad(s,C,6,0,0,[(6,-14),(32,-15),(48,0),(32,15),(6,14)],'violet',lift=2.8,panels=1,greeb=4,base=2.7)
    else:
        for i in range(8):
            if state==2 and i in(1,4,6): continue
            a=i/8*2*np.pi; c,q=np.cos(a),np.sin(a); f=lambda u,v:(C+u*c-v*q,C+u*q+v*c); s.P([f(22,-10),f(48,-19),f(68,-11),f(72,0),f(68,11),f(48,19),f(22,10)],'violet',mirror=False,lift=2.6,panels=2,greeb=5,base=2.4); s.P([f(24,-4),f(56,-6),f(63,0),f(56,6),f(24,4)],'gold',mirror=False,lift=1.8,base=2.7 if state==1 else 1.9)
    s.part(disc(n,n,C,C,32)&~disc(n,n,C,C,22),BR,greeb=46,sym=False)
    for k in range(18): a=k/18*6.283; s.px(int(C+np.cos(a)*27),int(C+np.sin(a)*27),['#d4ea80','#ffb233'][k%2],False,2,2)
    return s.rim().img()
for i in range(3): F[f'petals{i}']=flower(i)
s=Spr(53,53,20); s.D(26.5,26.5,25,BR,greeb=24,panels=3); rad(s,26.5,10,0,0,[(20,-4),(9,0),(20,4)],'bone',lift=1.4); s.orb(26.5,26.5,12,'lime'); add('heartq',s)
s=Spr(17,17,1); s.D(8.5,8.5,7,'black',base=2); s.D(8.5,8.5,3.6,'red',base=3.6); s.px(6,5,'#fff3ae',False,2,2); add('irisq',s)
