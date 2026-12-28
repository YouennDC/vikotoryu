from kit import *; from sprites import tiny
M={}
def add(n,s): M[n]=s.rim().img() if isinstance(s,Spr) else s
def P(t): return [hx(c) for c in t.split()]
NAVY=P('#050915 #0e1a33 #1b3157 #2f5288 #5a86bc #b9d8f0'); PLUM=P('#0b0716 #1f1435 #38265c #5a4090 #8a70c4 #d2c4f4'); OLIV=P('#0a0c0c #1c2422 #33403a #56675a #8b9c84 #d2dcc0')
# ---------- ships, nose up ----------
s=Spr(39,41,3)                                                     # Kitsune: the fox, two tall ears and two tails
s.P([(5,30),(12,28),(17,33),(13,40),(9,37),(5,36)],'orange',lift=1.8); s.P([(12,33),(17,34),(13,40)],'white',lift=1.2); s.P([(3,14),(12,17),(18,26),(12,29),(4,28)],'orange',panels=2,greeb=3); s.P([(9,19),(14,22),(13,26),(8,25)],'black')
s.P([(0,2),(3,6),(6,13),(6,24),(3,33),(0,35)],'orange',panels=1,greeb=2,base=2.7); s.P([(3,1),(7,0),(7,10),(4,12)],'orange',lift=1.6); s.P([(4,3),(6,3),(6,9),(5,10)],'black',lift=1); s.P([(0,3),(2.4,8),(2.6,14),(0,17)],'white',base=3.2); s.P([(0,18),(3,20),(2.500,27),(0,30)],'black'); s.P([(0,20),(1.8,22),(0,27)],'aqua',base=3.6); s.px(15,12,'#6ef5dc',True,2,2); add('kitsune',s)
s=Spr(45,37,5)                                                     # Karasu: the crow, feathered blades
for i,(a,b) in enumerate(((21,9),(20,15),(17,21),(13,26))): s.P([(4,8+i*4),(a-3,b-4),(a+1,b),(a-2,b+5),(4,15+i*4)],PLUM if i%2 else 'black',lift=1.8,panels=0,greeb=1)
s.P([(0,2),(4,7),(6,16),(4,28),(0,35)],'black',panels=2,greeb=3,base=2.6); s.P([(0,0),(1.8,3),(2.4,8),(0,11)],'gold',lift=1.6,base=2.9); s.P([(0,13),(2.6,15),(2.2,21),(0,24)],'gold',base=3.3); s.P([(1,29),(5,30),(7,36),(3,33)],PLUM); s.px(20,9,'#ffd24a',True,2,1); s.px(4,18,'#ffd24a',True,1,3); add('karasu',s)
s=Spr(45,41,7)                                                     # Kuma: the bear, one very large gun
s.P([(5,10),(17,9),(21,15),(21,30),(16,37),(5,36)],'ember',panels=3,greeb=9); s.P([(11,13),(18,13),(18,22),(11,23)],'steel',panels=1,greeb=3); s.D(33,29,4.4,'black',mirror=True,greeb=2); s.px(31,27,'#ffb233',True,3,3); s.P([(5,3),(10,2),(12,8),(8,12),(5,10)],'ember',lift=1.6)
s.P([(0,0),(4,0),(4.4,14),(7,18),(7,32),(3,39),(0,40)],'steel',panels=4,greeb=6); s.P([(0,1),(2,1),(2,12),(0,12)],'black'); s.P([(0,20),(4,21),(4,28),(0,31)],'gold',base=2.9); s.px(6,37,'#ffb233',True,4,2); add('kuma',s)
# ---------- the Tetsuja company, nose down ----------
s=Spr(19,27,2); s.P([(0,1),(3,3),(4,9),(3,19),(1.6,25),(0,26)],NAVY,panels=1,greeb=2); s.P([(3,4),(8,2),(8,9),(4,12)],'black'); s.P([(2,16),(7,15),(7,18),(2,20)],'black',lift=1); s.P([(0,9),(2,10),(2,15),(0,16)],'gold',base=3.2); s.px(8,24,'#d9fff4',False,3,2); s.px(2,2,'#ff8145',True,1,2); add('moto_b',s)
for i in range(16): M[f'moto_{i}']=rot(M['moto_b'],i*22.5)
del M['moto_b']
for i,(b,t) in enumerate((('gold','black'),('teal','white'),('red','black'))):       # driverless cars: cover for both sides
    s=Spr(29,45,4+i); s.P([(0,1),(10,2),(13,9),(13,37),(10,43),(0,44)],b,panels=2,greeb=4,base=2.3); s.P([(0,26),(8,27),(10,34),(0,36)],'black',lift=1.6); s.P([(0,9),(8,10),(8,14),(0,14)],'black',lift=1.2); s.P([(0,16),(8,16),(8,25),(0,25)],t if t!='black' else b,base=2.9); s.px(3,41,'#fff3ae',True,5,2); s.px(4,1,'#ff5a34',True,4,1); 
    if i==0: s.px(11,19,'#05060c',False,7,3); s.px(12,20,'#ffe794',False,5,1)
    add(f'auto_{i}',s)
s=Spr(43,37,6)                                                     # vigie: one eye between two rotors
for q in(8,35): s.D(q,13,7.5,'black',greeb=3); s.D(q,13,4,NAVY,base=2)
s.P([(8,11),(14,10),(14,15),(8,16)],'steel'); s.P([(0,3),(7,5),(10,13),(7,26),(3,33),(0,34)],NAVY,panels=2,greeb=6); s.D(21.5,18,6.4,'black'); s.orb(21.5,18,4.6,'blue'); s.px(20,31,'#ffb233',False,3,2); s.px(15,6,'#ff8145',True,2,1); add('vigie',s)
for f in(0,1):                                                     # rotor: a gunship under two crossed blades
    s=Spr(61,55,7); s.P([(4,10),(9,13),(11,24),(8,38),(3,46),(0,47)],OLIV,panels=3,greeb=8); s.P([(9,18),(21,20),(22,25),(10,28)],OLIV,panels=1,greeb=3); s.P([(17,17),(23,18),(23,34),(18,34)],'black',greeb=3); s.px(8,33,'#ffb233',True,3,2); s.P([(0,33),(5,34),(4,42),(0,45)],'gold',base=3); s.P([(0,1),(2,2),(3,12),(0,13)],OLIV); s.P([(1,2),(9,1),(9,4),(1,5)],'black',lift=1)
    a=s.a; y,x=np.mgrid[:55,:61]; 
    for k in range(4):
        t=k*np.pi/2+(.35 if f else 1.13); u=(x-30)*np.cos(t)+(y-24)*np.sin(t); v=-(x-30)*np.sin(t)+(y-24)*np.cos(t); m=(u>4)&(u<27)&(np.abs(v)<1.3); a[m]=(*hx('#aab8b4'),255); m=(u>23)&(u<27)&(np.abs(v)<1.3); a[m]=(*hx('#ffb233'),255)
    s.D(30.5,24.5,4.5,'steel'); add(f'rotor_{f}',s)
s=Spr(47,47,9)                                                     # toit: a gun bolted to a roof
s.P([(6,4),(18,6),(22,18),(22,30),(16,42),(6,43),(0,44),(0,3)],'black',panels=3,greeb=12); s.D(23.5,23.5,15,NAVY,panels=2,greeb=8); s.D(23.5,23.5,10,'black'); 
for x,y in((6,8),(6,37)): s.px(x,y,'#ffb233',True,3,2)
add('toit',s)
for h in(0,1):
    s=Spr(47,47,3); f=lambda u,v:(23.5+u,23.5+v); s.P([f(-9,-7),f(4,-6),f(7,-3),f(20,-2.6),f(20,2.6),f(7,3),f(4,6),f(-9,7)],'steel',mirror=False,panels=1,greeb=4); s.D(21.5,23.5,4.4,'gold' if h else 'blue',base=3.4); s.px(41,22,'#fff3ae' if h else '#8494a3',False,3,3); add(f'canon_{h}',s)
for f in(0,1):                                                     # brouil: the jammer, a ring of antennas
    s=Spr(47,47,11); 
    for k in range(6):
        a=k/6*6.283+(.26 if f else 0); c,q=np.cos(a),np.sin(a); g=lambda u,v:(23.5+u*c-v*q,23.5+u*q+v*c); s.P([g(8,-2),g(21,-1),g(21,1),g(8,2)],'steel',mirror=False,lift=1); s.P([g(18,-3.5),g(22,-3),g(22,3),g(18,3.5)],'aqua',mirror=False,lift=1.4,base=3)
    s.D(23.5,23.5,11,PLUM,panels=2,greeb=6); s.D(23.5,23.5,7,'black'); s.orb(23.5,23.5,5,'aqua'); add(f'brouil_{f}',s)
s=Spr(75,53,12)                                                    # fourgon: armoured carrier
s.P([(0,2),(26,4),(35,12),(36,34),(28,44),(0,46)],NAVY,panels=7,greeb=26); s.P([(8,8),(24,9),(30,15),(30,28),(8,28)],'black',panels=3,greeb=8); s.P([(0,6),(6,7),(6,30),(0,31)],'steel',panels=2,greeb=4)
for x in range(12,28,5): s.px(37-x,13,'#ffb233',True,3,10); s.px(37-x,13,'#fff3ae',True,3,2)
s.P([(12,36),(26,35),(24,43),(12,45)],'gold',base=2.6); s.P([(0,34),(9,35),(7,48),(3,51),(0,51)],'black',greeb=4); s.px(33,46,'#ff8145',True,3,2); s.px(4,20,'#66bdf0',True,1,8); add('fourgon',s)
s=Spr(61,55,14)                                                    # oni: a walking mask with two sabres
s.P([(14,14),(25,8),(29,18),(27,27),(18,26)],'red',panels=1,greeb=4); s.P([(25,24),(28,24),(29,46),(26,53),(24,44)],'steel',lift=1.6); s.P([(23,23),(30,23),(30,26),(23,26)],'gold',lift=1.4); s.P([(0,4),(12,6),(17,16),(14,32),(7,43),(0,46)],'black',panels=3,greeb=10); s.P([(0,12),(10,13),(13,22),(9,34),(4,40),(0,41)],'red',panels=1,greeb=3,base=2.7)
s.P([(8,12),(12,2),(15,0),(13,10),(11,15)],'gold',lift=1.4); s.P([(3,20),(10,18),(9,24),(4,24)],'black',outline=False); s.px(23,21,'#fff3ae',True,4,2); s.P([(0,31),(7,30),(5,36),(0,37)],'black',outline=False); s.px(25,31,'#fffbe6',True,2,4); s.px(29,31,'#fffbe6',True,1,2); add('oni',s)
for h in(0,1):                                                     # convoy: wagons on a sky rail, seen travelling right
    s=Spr(41,31,16+h); s.P([(1,5),(34,5),(39 if h else 36,10),(39 if h else 36,20),(34,25),(1,25)],NAVY if h else OLIV,mirror=False,panels=3,greeb=8); s.P([(4,9),(28,9),(28,21),(4,21)],'black' if h else 'steel',mirror=False,panels=1,greeb=5); s.px(8,13,'#66bdf0' if h else '#ffb233',False,14,1); s.px(8,17,'#66bdf0' if h else '#ffb233',False,14,1)
    if h: s.px(37,9,'#fff3ae',False,2,3); s.px(37,19,'#fff3ae',False,2,3)
    add(f'wagon_{h}',s)
# ---------- the Tetsuja express ----------
def loco(st):
    s=Spr(77,125,20+st); s.P([(0,2),(26,2),(32,10),(33,88),(26,104),(0,106)],'black',panels=9,greeb=60); s.P([(26,8),(37,14),(37,40),(31,46),(27,40)],'steel',panels=2,greeb=8); s.P([(26,52),(36,56),(36,82),(28,88)],'steel',panels=2,greeb=8)
    if st<2: s.P([(5,8),(22,8),(26,20),(24,44),(5,46)],'red',panels=3,greeb=10); s.P([(0,58),(12,60),(20,72),(22,92),(14,108),(4,120),(0,122)],'red',panels=3,greeb=12,base=2.6)
    else: s.P([(5,8),(16,12),(20,24),(16,40),(5,42)],'ember',panels=3,greeb=22); s.P([(0,60),(9,64),(16,78),(12,96),(4,118),(0,120)],'ember',panels=4,greeb=26)
    s.P([(8,64),(17,76),(18,92),(9,106)],'gold' if st<2 else 'black',lift=1.8,base=2.5); s.P([(0,10),(4,11),(4,46),(0,48)],'steel',panels=2)
    for y in(14,22,30,38): s.px(25,y,'#ffb233' if st<2 else '#54231f',True,6,2)
    s.D(38.5,62,17,'steel',greeb=12); s.D(38.5,62,12.5,'black',greeb=6)
    if st: s.orb(38.5,62,9.5,'orange' if st==1 else 'gold')
    else: s.D(38.5,62,8,'steel',base=2); s.px(31,61,'#05060c',False,15,2)
    s.px(24,100,'#fff3ae',True,5,3); s.px(22,103,'#ffb233',True,6,2); return s.rim().img()
for i in range(3): M[f'loco{i}']=loco(i)
s=Spr(69,95,31); s.P([(0,2),(28,3),(33,9),(33,86),(28,92),(0,93)],'black',panels=9,greeb=54); s.P([(0,10),(24,11),(27,17),(27,38),(0,40)],'red',panels=4,greeb=14); s.P([(0,50),(27,51),(27,76),(24,82),(0,83)],'red',panels=4,greeb=14); s.P([(0,8),(5,9),(5,85),(0,86)],'steel',panels=6,greeb=6)
for y in(16,56,72): s.px(9,y,'#ffb233',True,8,2)
s.P([(0,0),(5,0),(5,3),(0,3)],'steel',lift=1); add('voiture',s)
s=Spr(47,121,33); s.P([(0,2),(18,3),(21,8),(21,112),(18,118),(0,119)],NAVY,panels=10,greeb=40); s.P([(0,10),(14,11),(14,50),(0,51)],'black',panels=2,greeb=10); s.P([(0,68),(14,69),(14,108),(0,109)],'black',panels=2,greeb=10); s.px(4,58,'#ffb233',True,8,2); s.px(4,62,'#ffb233',True,8,2); add('escorte',s)
s=Spr(39,39,34); s.D(19.5,19.5,17,'steel',greeb=14,panels=3); s.D(19.5,19.5,12,'red',base=2.2,greeb=4); s.D(19.5,19.5,7,'black'); add('affut',s)
# ---------- shots and lures ----------
M['shot_kitsune']=tiny(['..a..','.aba.','.aba.','abcba','abcba','abcba','.aba.','.aba.','..a..','..a..'],{'a':'#b8440c','b':'#ffb233','c':'#ffffff'})
M['shot_karasu']=tiny(['..bb..','.bccb.','bccccb','bccccb','.bccb.','..bb..'],{'b':'#5a7ad0','c':'#ffffff'})
M['shot_kuma']=tiny(['...bb...','..bccb..','.bccccb.','.accccca'[:8],'.abccba.','.abbbba.','.aabbaa.','..a..a..'],{'a':'#6e2109','b':'#ee7a16','c':'#fff3ae'})
