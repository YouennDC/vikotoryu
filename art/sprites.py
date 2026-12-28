from kit import *
S={}
def add(n,s,rim=True): S[n]=(s.rim() if rim else s).img() if isinstance(s,Spr) else s
# ---------- player ships, nose up ----------
s=Spr(35,40,3)                                                     # Hayabusa: the falcon, all-rounder
s.P([(3,13),(17,25),(17,30),(9,31),(3,29)],'white',panels=2,greeb=3); s.P([(8,20),(17,26),(17,29),(10,26)],'aqua')
s.P([(6,26),(10,27),(10,36),(6,35)],'steel',greeb=2); s.P([(0,1),(2,6),(4.5,16),(5,30),(3,36),(0,37)],'white',panels=3,greeb=3)
s.P([(0,10),(2,13),(2.4,19),(0,22)],'blue',base=3); s.P([(0,2),(1.3,6),(0,9)],'gold'); s.px(16,13,'#e9fdff',False,1,2); s.px(1,24,'#ffd24a',True,1,5); s.px(8,33,'#6ef5dc',True,2,1); add('hayabusa',s)
s=Spr(43,40,5)                                                     # Genbu: the tortoise, slow and armoured
s.P([(6,8),(18,12),(21,20),(20,32),(12,36),(5,34)],'steel',panels=3,greeb=8); s.P([(9,11),(18,14),(20,21),(12,20)],'lime'); s.P([(12,23),(20,24),(19,31),(13,32)],'lime',panels=1)
s.P([(0,3),(6,5),(9,14),(9,30),(5,37),(0,38)],'steel',panels=3,greeb=5); s.P([(0,8),(5,11),(6,20),(4,28),(0,30)],'lime',panels=2,base=2.6); s.P([(0,12),(2.6,14),(2.6,19),(0,21)],'gold',base=3.2)
s.px(3,15,'#b6ec48',True,1,6); s.px(12,2,'#8494a3',True,2,8); s.px(12,1,'#ffb233',True,2,1); s.px(9,35,'#ffb233',True,3,1); add('genbu',s)
s=Spr(33,38,7)                                                     # Tsubame: the swallow, thin and quick
s.P([(2,12),(9,18),(16,33),(15,35),(8,27),(2,25)],'blue',panels=1); s.P([(5,17),(9,20),(14,31),(8,25)],'gold'); s.P([(2,24),(4,28),(7,37),(3,33)],'white')
s.P([(0,0),(1.6,7),(3.2,16),(3,27),(0,32)],'white',panels=2,greeb=2); s.P([(0,9),(1.7,13),(1.5,18),(0,20)],'violet',base=3.3); s.px(1,34,'#ffd24a'); add('tsubame',s)
s=Spr(37,38,11)                                                    # Kage: the shadow, a black sickle
s.P([(4,8),(12,3),(18,12),(17,24),(12,33),(13,22),(9,15),(4,17)],'black',panels=2,greeb=4); s.P([(11,5),(17,12),(16,21),(14,13)],'violet'); s.P([(0,6),(4,12),(5,22),(3,33),(0,36)],'black',panels=2,greeb=3)
s.P([(0,12),(2.5,17),(0,25)],'red',base=3.2); s.px(18,17,'#ffc58a',False,1,3); s.px(6,30,'#a99bf6',True,1,1); s.px(2,21,'#a99bf6',True,1,3); S['kage']=s.rim('#5a45b8').img()
# ---------- Kuroboshi fleet, nose down ----------
s=Spr(21,23,2); s.P([(2,3),(10,1),(8,9),(3,14)],'orange'); s.P([(0,2),(3.6,4),(3.6,12),(1.5,20),(0,22)],'black',panels=2,greeb=2); s.P([(0,10),(1.6,12),(0,16)],'gold',base=3.4); s.px(9,1,'#ffb233',True,1,1); add('dart',s)
s=Spr(45,33,4)                                                     # saucer: a gunship with two cannon arms
s.P([(10,6),(21,9),(22,16),(18,28),(15,28),(16,18),(9,17)],'black',panels=2,greeb=7); s.P([(14,8),(21,10),(21,15),(14,14)],'blue',panels=1); s.P([(0,2),(9,4),(13,12),(9,22),(4,27),(0,28)],'steel',panels=3,greeb=8)
s.P([(0,8),(6,10),(7,16),(3,21),(0,22)],'black'); s.D(22.5,15,4.2,'blue',base=3.4); s.px(21,13,'#ffffff',False,2,1); s.px(5,28,'#66bdf0',True,2,2); s.px(12,6,'#ffb233',True,2,1); s.px(9,23,'#ff8145',True,1,1); add('saucer',s)
s=Spr(39,39,6)                                                     # spinner: three-bladed mine layer
for k in range(3):
    a=np.radians(k*120-90); c,q=np.cos(a),np.sin(a); f=lambda u,v:(19.5+u*c-v*q,19.5+u*q+v*c)
    s.P([f(4,-4.5),f(13,-6),f(18.5,1),f(12,4),f(4,3.5)],'violet',mirror=False,panels=1); s.P([f(5,-1),f(12,-2),f(12,1),f(5,1.5)],'black',mirror=False)
s.D(19.5,19.5,8.2,'black',greeb=6); s.D(19.5,19.5,4.6,'violet',base=3.6); s.px(18,18,'#ffffff',False,2,2); add('spinner',s)
s=Spr(43,43,8)                                                     # pulsar: a caged reactor
for k in range(4):
    a=np.radians(k*90+45); c,q=np.cos(a),np.sin(a); f=lambda u,v:(21.5+u*c-v*q,21.5+u*q+v*c)
    s.P([f(9,-5.5),f(18,-4),f(20,0),f(18,4),f(9,5.5)],'black',mirror=False,panels=1,greeb=3); s.P([f(13,-2),f(18,-1.6),f(18,1.6),f(13,2)],'lime',mirror=False)
s.D(21.5,21.5,12.6,'steel',greeb=8,panels=2); s.D(21.5,21.5,8.6,'black'); s.orb(21.5,21.5,6.6,'lime'); add('pulsar',s)
s=Spr(87,47,9)                                                     # herse: the blockade carrier
s.P([(10,8),(40,12),(43,20),(38,30),(28,27),(12,30)],'black',panels=7,greeb=26); s.P([(16,11),(39,14),(41,19),(17,17)],'red',panels=3); s.P([(26,24),(36,27),(34,39),(29,41)],'steel',panels=1,greeb=4); s.P([(27,28),(34,30),(33,35),(28,34)],'red')
s.P([(0,2),(10,3),(17,12),(16,30),(8,42),(0,45)],'steel',panels=5,greeb=14); s.P([(0,7),(8,9),(11,16),(8,26),(0,28)],'black',greeb=5); s.P([(0,30),(6,31),(4,39),(0,41)],'red',base=2.8); s.D(43.5,17,5,'orange',base=3.6)
for x in range(8,40,4): s.px(x,21,'#ffe794' if x%8 else '#ff8145',True,2,1)
s.px(31,40,'#ffb233',True,2,2); s.px(41,15,'#ffffff',False,2,1); add('herse',s)
s=Spr(29,43,10)                                                    # comet: the ram
s.P([(5,2),(12,8),(13,18),(8,24),(4,20)],'black',panels=2,greeb=4); s.P([(8,7),(12,10),(12,16),(8,15)],'gold'); s.P([(0,3),(6,5),(8,16),(5,28),(0,41)],'steel',panels=3,greeb=5); s.P([(0,18),(5,20),(3,30),(0,39)],'gold',base=2.8); s.P([(0,8),(3,10),(3,15),(0,16)],'red',base=3.2); add('comet',s)
s=Spr(35,35,12)                                                    # pod: shield turret of the station
for k in range(6):
    a=np.radians(k*60); c,q=np.cos(a),np.sin(a); f=lambda u,v:(17.5+u*c-v*q,17.5+u*q+v*c); s.P([f(6,-5),f(15,-5),f(16.5,0),f(15,5),f(6,5)],'steel' if k%2 else 'orange',mirror=False,panels=1,greeb=2)
s.D(17.5,17.5,8.5,'black',greeb=5); s.orb(17.5,17.5,5,'orange'); add('pod',s)
# ---------- asteroids ----------
def rockspr(d,seed):
    n=d+6; y,x=np.mgrid[:n,:n]; c=n/2; dx,dy=(x+.5-c),(y+.5-c); a=np.arctan2(dy,dx); q=np.hypot(dx,dy)
    edge=d/2*(.74+.34*fbm(np.cos(a)*1.3+5,np.sin(a)*1.3+5,np.full_like(a,seed*1.7),21,3)); m=q<edge
    z=np.sqrt(np.clip(1-(q/np.maximum(edge,1))**2,0,1)); nx,ny=dx/np.maximum(edge,1),dy/np.maximum(edge,1)
    v=.12+.62*np.clip(nx*-.45+ny*-.65+z*.62,0,1)+.42*(fbm(x/7+seed,y/7,x*0+seed,31,4)-.5)
    rng=np.random.default_rng(seed)
    for _ in range(max(2,d//7)):
        r=rng.uniform(1.6,d/9+1); an,rr=rng.uniform(0,6.28),rng.uniform(0,d*.32); cx,cy=c+np.cos(an)*rr,c+np.sin(an)*rr; t=np.hypot(x+.5-cx,y+.5-cy); v=np.where(t<r,v-.2+.16*((x-cx)+(y-cy))/r,v); v=np.where((t>=r)&(t<r+1)&((x-cx)+(y-cy)>0),v+.14,v)
    o=np.zeros((n,n,4),np.uint8); o[...,:3]=ramp_dither(np.clip(v,0,1),R['rock'],.5); o[...,3]=m*255; e=m&~ND.binary_erosion(m); o[e,:3]=R['rock'][0]
    ve=(fbm(x/6+seed*3,y/6,x*0+9,41,3)-.5); vein=(np.abs(ve)<.018)&m&~e&(v>.25); o[vein,:3]=hx('#6ef5dc') if seed%2 else hx('#ffb233'); return Image.fromarray(o)
for k,d in(('rock3',42),('rock2',26),('rock1',15)):
    b=rockspr(d,{'rock3':3,'rock2':6,'rock1':9}[k])
    for i in range(16): S[f'{k}_{i}']=rot(b,i*22.5)
for i in range(16): S[f'dart_{i}']=rot(S['dart'],i*22.5)              # 0 = nose down, clockwise
for i in range(12): S[f'spinner_{i}']=rot(S['spinner'],i*10,46)
del S['dart'],S['spinner']
# ---------- the station Kuroboshi ----------
def ring(broken):
    s=Spr(127,127,14+broken); C=63.5
    for k in range(8):
        a=np.radians(k*45); c,q=np.cos(a),np.sin(a); f=lambda u,v:(C+u*c-v*q,C+u*q+v*c)
        if broken and k in(1,4,6): s.P([f(34,-9),f(48,-10),f(44,-3),f(50,2),f(43,8),f(34,9)],'black',mirror=False,greeb=8); continue
        s.P([f(32,-15),f(50,-13),f(60,-7),f(62,0),f(60,7),f(50,13),f(32,15)],'black',mirror=False,panels=2,greeb=10); s.P([f(44,-9),f(56,-6),f(58,0),f(56,6),f(44,9)],'ember' if broken else 'orange',mirror=False,panels=1); s.P([f(50,-2),f(62,-2),f(62,2),f(50,2)],'steel',mirror=False)
    m=disc(127,127,C,C,40)&~disc(127,127,C,C,25); s.part(m,'steel',greeb=60,sym=False)
    for k in range(24):
        a=np.radians(k*15+4); x,y=int(C+np.cos(a)*35),int(C+np.sin(a)*35); s.px(x,y,['#ffb233','#ff8145','#66bdf0'][k%3],False,2,2)
    s.a[disc(127,127,C,C,24)]=0; return s.rim().img()
for b in(0,1):
    r=ring(b)
    for i in range(6 if not b else 16): S[f'ring{b}_{i}']=rot(r,i*(7.5 if not b else 22.5),130)
s=Spr(55,55,15); s.D(27.5,27.5,27,'black',greeb=34,panels=4); s.D(27.5,27.5,20,'red',base=2,greeb=12); s.D(27.5,27.5,15.5,'black',greeb=6); s.orb(27.5,27.5,12.5,'orange'); add('core',s)
s=Spr(17,17,1); s.D(8.5,8.5,7,'red',base=3); s.P([(7,2),(10,2),(10.5,15),(6.5,15)],'black',mirror=False); s.px(6,4,'#fff3ae',False,2,2); add('iris',s)
# ---------- small things ----------
def tiny(rows,pal):
    h,w=len(rows),len(rows[0]); a=np.zeros((h,w,4),np.uint8)
    for y,l in enumerate(rows):
        for x,c in enumerate(l):
            if c in pal: a[y,x,:3]=hx(pal[c]); a[y,x,3]=255
    return Image.fromarray(a)
S['foe']=tiny(['..mmmm..','.mppppm.','mppwwppm','mpwwwwpm','mpwwwwpm','mppwwppm','.mppppm.','..mmmm..'],{'m':'#a3004f','p':'#ff2e88','w':'#ffffff'})
for n,(a,b) in {'hayabusa':('#22c7b4','#d9fff4'),'genbu':('#76ba22','#efffae'),'tsubame':('#2f82cf','#c4efff'),'kage':('#7660d6','#e2dcff')}.items(): S['shot_'+n]=tiny(['.a.','aba','aba','bbb','bbb','bbb','bbb','aba','aba','.a.','.a.'],{'a':a,'b':b})
for i in range(4):
    w=[4,3,1,3][i]; a=np.zeros((9,9,4),np.uint8)
    for y in range(9):
        k=max(0,w-abs(y-4)*w/4.4)
        for x in range(9):
            if abs(x-4)<=k and abs(y-4)<4.3: a[y,x]=(*hx('#fff3ae' if x<4 else '#ffd24a' if x==4 else '#ae6a10'),255)
    S[f'gem_{i}']=Image.fromarray(a)
S['missile']=tiny(['..w..','.wrw.','.www.','.wsw.','.wsw.','rwswr','rsssr','.y.y.'],{'w':'#e8efe9','r':'#dc4329','s':'#8492a8','y':'#ffb233'})
S['missile_r']=S['missile']
for i in range(16): S[f'missile_{i}']=rot(S['missile'],i*22.5)
del S['missile'],S['missile_r']
s=Spr(17,17,1); s.D(8.5,8.5,8,'lime',base=1.6); s.px(7,4,'#ffffff',False,3,9); s.px(4,7,'#ffffff',False,9,3); add('heart',s)
s=Spr(13,13,1); s.D(6.5,6.5,6,'aqua',base=2.4); s.px(4,3,'#ffffff',False,2,2); add('orb',s)
# ---------- explosions: noise burning from white to smoke ----------
FIRE=[hx(c) for c in '#17101c #2c1a24 #54231f #96330f #dd5f12 #ffa42a #ffe27a #fffbe2'.split()]
def boom(n,frames,seed):
    out=[]; y,x=np.mgrid[:n,:n]; c=n/2; q=np.hypot(x+.5-c,y+.5-c)/(n/2); a=np.arctan2(y+.5-c,x+.5-c)
    for f in range(frames):
        t=(f+.6)/frames; grow=1-(1-t)**2.6; nz=fbm(x/n*5+seed+np.cos(a)*t*1.2,y/n*5+np.sin(a)*t*1.2,x*0+t*2.4,51+seed,4); heat=(1.28-t*1.35)-(q/(.35+.62*grow))**2.2*.75+(nz-.5)*1.5
        hole=(q<(t-.42)*1.5+(nz-.5)*.9) if t>.42 else np.zeros_like(q,bool); m=(q<.34+.64*grow+(nz-.5)*.55)&(heat>.02)&~hole&(q<.98)
        o=np.zeros((n,n,4),np.uint8); o[...,:3]=ramp_dither(np.clip(heat,0,1),FIRE,.55); o[...,3]=m*255; out.append(Image.fromarray(o))
    return out
for n,k,fr in((26,'bs',9),(52,'bm',11),(92,'bl',13)):
    for v in range(2 if n<90 else 1):
        for i,f in enumerate(boom(n,fr,v*5+n)): S[f'{k}{v}_{i}']=f
for i in range(6): S[f'bit_{i}']=tiny([['aab','bbc','.cc'],['ab.','bbc','cc.'],['.a.','abc','.c.'],['aa','bc','bc'],['ab','bc'],['abc','bc.']][i],{'a':'#8494a3','b':'#2f3746','c':'#10131d'})
