from kit import *
W,H=240,600
BG={}
# room: nebula ramp, planet recipe
ROOMS=[
 dict(n='approche', neb='#050713 #0a1024 #101b3a #182a52 #223d6c #31578a', neb2='#16163f #2a2768 #463f94', pl='gas', pr='#1a0c14 #3d1a1c #6e2f20 #a65a2a #d18f45 #efc67d', d=190, at='#e0a868', ring=1),
 dict(n='ceinture', neb='#04100f #081d1d #0e2f2c #17483e #24664f #3b8764', neb2='#0e2b44 #17466a #256a92', pl='rocky', pr='#0b0f14 #202a30 #3b4a4c #5e6e66 #8d9a83 #c6cbaa', d=170, at='#7fd8c0', ring=0),
 dict(n='lave', neb='#0e0508 #1f0a0e #381112 #571d16 #7c301c #a24a26', neb2='#2b1420 #4a2418 #6b3a1c', pl='lava', pr='#0a0608 #1f1214 #38211f #55342b #77503d #a2795a', d=220, at='#ffa050', ring=0),
 dict(n='glace', neb='#050a18 #0a1630 #10264a #1a3d66 #2a5a84 #447fa4', neb2='#23204f #393478 #5550a0', pl='ice', pr='#0c1a33 #1b3a62 #33689a #5e9cc6 #a3d3e6 #eafaff', d=180, at='#9fe4ff', ring=1),
 dict(n='ocean', neb='#070814 #0f1230 #181f4a #242f68 #354587 #4d62a6', neb2='#0f3344 #175468 #2a7d8c', pl='ocean', pr='#06142c #0b2c55 #13508a #2c7fb0 #58a86a #d8e6b0', d=200, at='#7cc4ff', ring=0),
 dict(n='desert', neb='#0d0906 #1d150b #332510 #503a17 #735524 #977338', neb2='#33201a #55342a #7a4d3a', pl='desert', pr='#1c0f0c #432418 #784425 #ae7038 #d8a65c #f4d999', d=205, at='#ffd68a', ring=1),
 dict(n='kuroboshi', neb='#070306 #14060a #260a0e #401110 #611c12 #872d15', neb2='#190c28 #28143f #3a2058', pl='black', pr='#020204 #08070d #110e18 #1c1724 #2b2331 #40323f', d=230, at='#ff6a2a', ring=1),
]
P=lambda s:[hx(c) for c in s.split()]
def planet(r,seed):
    d=r['d']; n=d+(120 if r['ring'] else 16); C=n/2; y,x=np.mgrid[:n,:n]; u,v=(x+.5-C)/(d/2),(y+.5-C)/(d/2); q=np.hypot(u,v); m=q<=1; z=np.sqrt(np.clip(1-q*q,0,1)); ti=.42; uu=u*np.cos(ti)+v*np.sin(ti); vv=-u*np.sin(ti)+v*np.cos(ti)
    light=np.clip(u*-.55+v*-.5+z*.68,0,1); f=lambda s,o=5,k=0:fbm(uu*s+9+k,vv*s+9,z*s+9,seed+k,o); ramp=P(r['pr']); t=r['pl']; extra=None
    if t in('gas','desert','black'):
        warp=(f(2.2)-.5)*(.5 if t=='gas' else .9); val=.5+.5*np.sin((vv+warp*.55)*(13 if t=='gas' else 8))*(.55 if t=='gas' else .4)+(f(7,4,3)-.5)*.75; val=val*.62+.2
        if t=='gas': sp=((uu-.25)/.24)**2+((vv-.28)/.11)**2; val=np.where(sp<1,.85-.35*sp+(f(9,3,5)-.5)*.5,val)
    elif t=='lava': val=.12+f(3.2)*.75; c=np.abs(f(2.6,5,11)-.5); c2=np.abs(f(5.5,4,17)-.5); extra=np.where((c<.021)|((c2<.012)&(c<.09)),1-c/.021*.45,0)
    elif t=='rocky': val=.08+f(3)*.95
    elif t=='ice': val=.3+f(2.6)*.75; c=np.abs(f(3.6,5,13)-.5); val=np.where(c<.014,val-.35,val)
    elif t=='ocean': h=f(2.1); val=np.where(h>.53,.74+(h-.53)*1.6,.2+h*.62); cl=f(3.4,5,23)+.12*np.sin(vv*9); val=np.where(cl>.62,1,val)
    if t in('rocky','ice','lava'):
        rng=np.random.default_rng(seed)
        for _ in range(26 if t=='rocky' else 9):
            a,b=rng.uniform(0,6.28),np.sqrt(rng.random())*.86; cx,cy=np.cos(a)*b,np.sin(a)*b; rr=rng.uniform(.03,.13)*np.sqrt(1-b*b*.75); w=np.hypot(u-cx,v-cy)/rr; sd=((u-cx)+(v-cy))/rr; val=np.where(w<1,val-.1+sd*.16,val); val=np.where((w>=1)&(w<1.25),val+.1-sd*.05,val)
    lit=np.clip((light-.06)*1.35,0,1); s=np.clip(val*(.28+.86*lit)-(1-lit)*.28,0,1)
    o=np.zeros((n,n,4),np.uint8); o[...,:3]=ramp_dither(s,ramp,.75); o[...,3]=m*255
    if extra is not None:
        L=P('#5c1408 #b8380c #ff8a1c #ffd25a'); e=(extra>0)&m; o[e,:3]=ramp_dither(np.clip(extra*(.45+.6*lit),0,1),L,.4)[e]; g=ND.gaussian_filter(e.astype(float),2.2)*m; h=(g>.16)&~e&m; o[h,:3]=np.clip(o[h,:3].astype(int)+np.array([46,14,2]),0,255)
    at=np.array(hx(r['at'])); rim=m&(q>.955)&(light>.12); o[rim,:3]=(o[rim,:3]*.35+at*.65).astype(np.uint8); rim2=m&(q>.9)&(q<=.955)&(light>.25)&((x+y)%2==0); o[rim2,:3]=(o[rim2,:3]*.6+at*.4).astype(np.uint8)
    b=np.tile(BAYER,(n//4+1,n//4+1))[:n,:n]; hal=(q>1)&(q<1.075)&(u*-.55+v*-.5>.12)&(b>(q-1)/.075); o[hal]=(*(at*.55).astype(int),255)
    if r['ring']:
        ra,rb=uu,vv/.2; rq=np.hypot(ra,rb); band=(rq>1.32)&(rq<1.86)&~((rq>1.56)&(rq<1.61)); front=(vv>0)|(q>1); sh=.35+.5*fbm(rq*22,rq*0+3,rq*0+4,seed+40,3)+.2*(rq>1.61); sha=(u*-.5+v*-.5<-.2)&(rq<1.7); sh=np.where(sha,sh-.25,sh); mm=band&front&(b>.12+.35*(rq>1.75)); o[mm,:3]=ramp_dither(np.clip(sh,0,1),[tuple((np.array(c)*.8+at*.2).astype(int)) for c in ramp],.6)[mm]; o[mm,3]=255
    return Image.fromarray(o)
def nebula(r,seed):
    y,x=np.mgrid[:H,:W]; ty=y/H*2*np.pi; a,b=np.cos(ty)*1.7,np.sin(ty)*1.7                         # vertical wrap, so it can scroll for ever
    w=fbm(x/70,a+3,b+3,seed,4); w2=fbm(x/60+w*2.2,a*1.2+w*1.6+8,b*1.2+8,seed+1,6); v=np.clip((w2-.36)*2.0,0,1)**1.35; o=ramp_dither(v,P(r['neb']),1.0)
    c=fbm(x/44+w*2.6+20,a*1.8+w*1.4+2,b*1.8+5,seed+2,6); k=np.clip((c-.56)*4.2,0,1); bb=np.tile(BAYER,(H//4+1,W//4+1))[:H,:W]; n2=P(r['neb2']); mm=k>bb*.9+.05; o[mm]=ramp_dither(np.clip(k,0,1),n2,.8)[mm]
    du=np.abs(fbm(x/34+w*1.5,a*2.4+w*2,b*2.4,seed+5,5)-.5); vein=(du<.03)&(v>.3)&(bb>.35); o[vein]=(o[vein]*.55).astype(np.uint8)
    rng=np.random.default_rng(seed)
    for _ in range(170):
        sx,sy=int(rng.integers(W)),int(rng.integers(H)); g=rng.choice([70,110,160,215],p=[.4,.33,.2,.07]); col=np.array([[1,1,1],[1,.86,.66],[.7,.88,1]][rng.integers(3)])*g; o[sy,sx]=np.maximum(o[sy,sx],col.astype(np.uint8))
        if g==215:
            for dx,dy in((1,0),(-1,0),(0,1),(0,-1)): o[(sy+dy)%H,(sx+dx)%W]=np.maximum(o[(sy+dy)%H,(sx+dx)%W],(col*.42).astype(np.uint8))
    return Image.fromarray(o)
def wreck(seed,ramp):                                              # far silhouettes: broken hulls and rock fields, tileable column
    rng=np.random.default_rng(seed); s=Spr(W,H,seed)
    for i in range(9):
        cx=int(rng.choice([rng.integers(-8,46),rng.integers(W-46,W+8)])); cy=int((i+.5)*H/9+rng.integers(-14,14)); r=int(rng.integers(5,17)); 
        if i%3==1:
            w,h=int(rng.integers(26,54)),int(rng.integers(8,16)); pts=[(cx-w//2,cy-h//2),(cx+w//3,cy-h//2-3),(cx+w//2,cy),(cx+w//4,cy+h//2),(cx+w//8,cy+h//4),(cx-w//6,cy+h//2+3),(cx-w//2,cy+h//3)]; s.P(pts,ramp,mirror=False,panels=3,greeb=10,lift=1.1,base=1.5)
        else:
            k=int(rng.integers(6,9)); an=np.sort(rng.uniform(0,6.28,k)); s.P([(cx+np.cos(t)*r*rng.uniform(.7,1.15),cy+np.sin(t)*r*rng.uniform(.7,1.1)) for t in an],ramp,mirror=False,greeb=3,lift=1.2,base=1.5)
    return s.img()
for i,r in enumerate(ROOMS):
    ne=P(r['neb']); BG[f'neb{i}']=nebula(r,100+i*13); BG[f'planet{i}']=planet(r,200+i*17); BG[f'far{i}']=wreck(300+i,[ne[0],ne[1],ne[2],ne[3],ne[4],ne[5]])
