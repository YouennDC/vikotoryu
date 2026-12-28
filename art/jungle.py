from kit import *
W,H=240,600
JG={}
P=lambda s:[hx(c) for c in s.split()]
G={ # foliage ramps: shadow .. light
 'leaf':P('#06120e #0c2418 #153c22 #25592a #438036 #86b04a'),'olive':P('#0b1208 #1c2610 #344018 #566022 #828a34 #bcb95c'),'teal':P('#04120f #082622 #0f4038 #1b6050 #358a68 #7cc492'),
 'gold':P('#1a1006 #3a240a #664312 #94671e #c4953a #ecca72'),'night':P('#04070f #0a1424 #10263a #193f50 #2c6668 #5fa58e'),'blue':P('#050a18 #0c1a36 #153056 #22507a #3f7fa0 #8ac8cc'),
 'rust':P('#120706 #2a0f0b #4a1c10 #713017 #a04e22 #d08a42'),'dead':P('#0b0a0a #1c1816 #342c26 #51463a #766851 #a4957a'),'blood':P('#0d0406 #230a0c #431210 #6a1f15 #93381c #c4662c')}
def blit(o,im,x,y,wrap=True):
    for yy in ((y,y-H,y+H) if wrap else (y,)):
        h,w=im.shape[:2]; x0,y0=max(0,x),max(0,yy); x1,y1=min(o.shape[1],x+w),min(o.shape[0],yy+h)
        if x1<=x0 or y1<=y0: continue
        s=im[y0-yy:y1-yy,x0-x:x1-x]; m=s[...,3]>0; t=o[y0:y1,x0:x1]; t[m]=s[m] if o.shape[2]==4 else s[m][:,:3]
def shade(o,m,x,y,k=.45):
    for yy in (y,y-H,y+H):
        h,w=m.shape; x0,y0=max(0,x),max(0,yy); x1,y1=min(o.shape[1],x+w),min(o.shape[0],yy+h)
        if x1<=x0 or y1<=y0: continue
        s=m[y0-yy:y1-yy,x0-x:x1-x]; t=o[y0:y1,x0:x1]
        if o.shape[2]==4: s=s&(t[...,3]>0)
        t[s,:3]=(t[s,:3]*k).astype(np.uint8)
def crown(d,ramp,seed):
    """a broad tree from above, built leaf clump by leaf clump, lit from the upper left"""
    rng=np.random.default_rng(seed); n=d+8; o=np.zeros((n,n,4),np.uint8); C=n/2; y,x=np.mgrid[:n,:n]; R_=d/2; cl=[]
    for _ in range(int(d*d/7)+6):
        a,b=rng.uniform(0,6.283),np.sqrt(rng.random())*R_*(.84+.16*np.sin(3*rng.uniform(0,6.283))); cl.append((np.cos(a)*b,np.sin(a)*b,rng.uniform(1.6,2.6+d/34)))
    cl.sort(key=lambda c:-(c[0]*.6+c[1]*.8)+rng.uniform(-R_*.5,R_*.5)*.5)
    for u,v,r in cl:
        q=np.hypot(x+.5-C-u,y+.5-C-v); m=q<=r; l=1.55+2.2*(-(u*.55+v*.75)/R_*.75+.35)+(rng.random()-.5)*.9; t=((x+.5-C-u)*.55+(y+.5-C-v)*.8)/r; k=np.clip(np.round(l-t*1.25),0,5).astype(int); o[m,:3]=np.array(ramp,np.uint8)[k][m]; o[m,3]=255
    a=o[...,3]>0; e=a&~ND.binary_erosion(a); low=e&((x-C)*.5+(y-C)*.8>-R_*.2); o[low,:3]=ramp[0]; return o
def palm(d,ramp,seed):
    rng=np.random.default_rng(seed); n=d+6; im=Image.new('RGBA',(n*3,n*3)); g=ImageDraw.Draw(im); C=n*1.5; f=int(rng.integers(8,11)); off=rng.uniform(0,6)
    for i in np.argsort([-np.sin(off+k/f*6.283) for k in range(f)]):
        a=off+i/f*6.283+rng.uniform(-.12,.12); L=d*1.5*rng.uniform(.82,1); c,s=np.cos(a),np.sin(a); bend=rng.uniform(-.18,.18); pts=[(C+c*L*t-s*L*bend*t*t,C+s*L*t+c*L*bend*t*t) for t in np.linspace(0,1,9)]; li=int(np.clip(3-(c*.5+s*.9)*1.4,1,4))
        for w,col in((8.5,0),(6.4,li),(2.2,min(5,li+1))):
            for j in range(8): g.line([pts[j],pts[j+1]],fill=(*ramp[col],255),width=max(1,int(w*np.sin(min(1,(j+1.5)/9)*np.pi*.95)+1)))
        for j in range(1,8):
            for q in(1,-1): p=pts[j]; g.line([p,(p[0]+c*7-s*q*8.500,p[1]+s*7+c*q*8.500)],fill=(*ramp[li if q*(-s)<0 else max(1,li-1)],255),width=2)
    a=np.asarray(im)[1::3,1::3].copy(); a[a[...,3]<200]=0; y,x=np.mgrid[:n,:n]; m=np.hypot(x-n/2,y-n/2)<2; a[m]=(*ramp[2],255); return a
def bigshroom(d,ramp,seed,glow):
    n=d+6; C=n/2; y,x=np.mgrid[:n,:n]; u,v=(x+.5-C)/(d/2),(y+.5-C)/(d/2*.95); q=np.hypot(u,v); m=q<=1; z=np.sqrt(np.clip(1-q*q,0,1)); l=np.clip(u*-.5+v*-.55+z*.62,0,1); a=np.arctan2(v,u); val=.14+.72*l+(fbm(x/9,y/9,x*0+seed,seed+2,4)-.5)*.3-.1*(np.sin(a*26+seed)>.55)*(q>.72); o=np.zeros((n,n,4),np.uint8); o[...,:3]=ramp_dither(np.clip(val,0,1),R[ramp],.8); o[...,3]=m*255; g=hx(glow); rng=np.random.default_rng(seed)
    for _ in range(15):
        t,b=rng.uniform(0,6.28),np.sqrt(rng.random())*.78; r=rng.uniform(.045,.12)*np.sqrt(1-b*b*.7); w=np.hypot(u-np.cos(t)*b,(v-np.sin(t)*b)*1.05)/r; s1=(w<1)&m; hal=(w<1.7)&(w>=1)&m&((x+y)%2==0); o[hal,:3]=(o[hal,:3]*.55+np.array(g)*.45).astype(np.uint8); o[s1,:3]=(np.array(g)*np.clip(.62+.5*l[s1],0,1)[:,None]).astype(np.uint8)
    e=m&~ND.binary_erosion(m); o[e,:3]=R[ramp][0]; return o
def shroom(d,ramp,seed,glow='#8ff0d8'):
    if d>24: return bigshroom(d,ramp,seed,glow)
    s=Spr(d+4,d+4,seed); C=(d+4)/2; s.D(C,C,d/2,ramp,ry=d/2*.92,base=2.4,lift=2.6); rng=np.random.default_rng(seed)
    for _ in range(int(d/3)):
        a,b=rng.uniform(0,6.28),np.sqrt(rng.random())*d*.36; r=int(rng.integers(1,max(2,d//12)+1)); s.px(int(C+np.cos(a)*b),int(C+np.sin(a)*b*.9),glow,False,r,r)
    return s.rim().a
def lily(d,ramp,seed):
    s=Spr(d+4,d+4,seed); C=(d+4)/2; s.D(C,C,d/2,ramp,ry=d/2*.9,base=2.6,lift=1.3); a0=seed*1.3
    y,x=np.mgrid[:s.h,:s.w]; an=np.arctan2(y+.5-C,x+.5-C); q=np.hypot(x+.5-C,y+.5-C); cut=np.abs(((an-a0+np.pi)%(2*np.pi))-np.pi)<.28; s.a[cut&(q>1)]=0
    for k in range(7): b=a0+.6+k*.85; m=(np.abs(((an-b+np.pi)%(2*np.pi))-np.pi)*q<.5)&(q<d*.44)&(s.a[...,3]>0); s.a[m,:3]=ramp[2]
    return s.a
def slab(w,h,seed,moss='leaf'):
    s=Spr(w,h,seed); s.P([(1,1),(w-1,0),(w,h-1),(0,h)],P('#12110f #2a2a24 #474638 #6b6850 #938d6a #c4ba8c'),mirror=False,panels=2,greeb=max(2,w*h//60),base=2.5); y,x=np.mgrid[:h,:w]; m=(fbm(x/7+seed,y/7,x*0+2,seed+5,3)>.57)&(s.a[...,3]>0); s.a[m,:3]=np.array(G[moss],np.uint8)[np.clip((fbm(x/3,y/3,x*0,seed,2)*6).astype(int),1,4)][m]; return s.a
ROOMS=[
 dict(n='canopee',gr='#0a1008 #161f0e #263314 #3b4a1c #586426 #7c8538',trees=[('leaf',.5),('olive',.3),('gold',.08),('teal',.12)],dens=1.25,palm=.06,water=None),
 dict(n='fleuve',gr='#1c1409 #35260f #574019 #7d6026 #a58338 #c9a855',trees=[('leaf',.5),('olive',.3),('teal',.2)],dens=.75,palm=.4,water=dict(c='#062029 #0a3a47 #105c67 #1d8488 #46b3a4 #a4e6c6',amp=34,w=40)),
 dict(n='ruines',gr='#0f100b #1f2114 #353620 #50502f #6e6c42 #928c5a',trees=[('leaf',.5),('teal',.25),('olive',.25)],dens=.62,palm=.12,water=None,ruin=1),
 dict(n='marais',gr='#080d0b #121b14 #1e2c1d #2f4027 #455534 #647046',trees=[('dead',.35),('teal',.4),('olive',.25)],dens=.5,palm=.05,water=dict(c='#040f10 #08201e #0e332c #17493b #2a654c #58916a',amp=26,w=104),lily=1),
 dict(n='champignons',gr='#04060e #0a0f20 #101c33 #182d45 #224455 #32615f',trees=[('night',.6),('blue',.4)],dens=.6,palm=.04,water=None,shroom=1),
 dict(n='gorge',gr='#190d08 #35190c #5a2d13 #82461d #ad6a2e #d69a50',trees=[('olive',.45),('leaf',.35),('gold',.2)],dens=.5,palm=.18,water=dict(c='#08202b #0d3f50 #156675 #2a959b #6bc8ba #d4fbe4',amp=18,w=30,foam=1)),
 dict(n='coeur',gr='#080405 #16080a #2a0f0e #431812 #5f2817 #84431f',trees=[('blood',.45),('rust',.25),('dead',.2),('teal',.1)],dens=.7,palm=.02,water=dict(c='#0a0d04 #1a2406 #33440a #587010 #8ba81e #d2e45a',amp=30,w=22),roots=1)]
def terrain(r,seed):
    rng=np.random.default_rng(seed); y,x=np.mgrid[:H,:W]; ty=y/H*2*np.pi; a,b=np.cos(ty)*3.2,np.sin(ty)*3.2
    v=fbm(x/26,a*1.6+5,b*1.6+5,seed,5)*.75+fbm(x/6,a*7+5,b*7+5,seed+3,3)*.3; o=ramp_dither(np.clip((v-.2)*1.15,0,1),P(r['gr']),.8); wet=np.zeros((H,W),bool)
    if r['water']:
        w=r['water']; c=W/2+w['amp']*np.sin(ty+seed)+w['amp']*.55*np.sin(ty*2+1.7)+(fbm(x*0+1,a*2,b*2,seed+9,3)-.5)*30; e=(fbm(x/15,a*4,b*4,seed+11,4)-.5)*26; q=np.abs(x-c)+e; wd=w['w']/2*(1+.22*np.sin(ty*3+.6)); wet=q<wd; bank=(q>=wd)&(q<wd+4); o[bank]=np.array(P(r['gr'])[4]); o[(q>=wd)&(q<wd+1)]=np.array(P(r['gr'])[0])
        rip=fbm((x-c)/5+3,a*8.5,b*8.5,seed+13,3); d=np.clip(1-q/np.maximum(wd,1),0,1); wv=np.clip(.62-d*.42+(rip-.5)*.75,0,1); o[wet]=ramp_dither(wv,P(w['c']),.7)[wet]; foam=wet&((q>wd-2.2)|((rip>.66)&(d<.8 if w.get('foam') else d<.4)))&(((x*3+y*5)%7)<5); o[foam]=np.array(P(w['c'])[5 if w.get('foam') else 4])
    items=[]
    if r.get('ruin'):
        for i in range(26): k=int(rng.integers(12,34)); items.append((int(rng.integers(H)),int(rng.integers(-6,W-10)) if i%3 else int(W/2-18+rng.integers(-6,6)),slab(k,int(rng.integers(10,26)),int(rng.integers(999))),1))
        for k in range(0,H,22): items.append((k,W//2-21+int(rng.integers(-2,3)),slab(42,20,k+7),0))
    if r.get('lily'):
        for _ in range(60): d=int(rng.integers(7,19)); yy,xx=int(rng.integers(H)),int(rng.integers(W-10)); 
        for _ in range(80):
            d=int(rng.integers(7,19)); yy,xx=int(rng.integers(H)),int(rng.integers(W-10))
            if wet[yy,xx] and wet[(yy+d)%H,min(W-1,xx+d)]: items.append((yy-999,xx,lily(d,G['teal' if rng.random()<.7 else 'leaf'],int(rng.integers(99))),0))
    n=int(W*H/250*r['dens']); names=[t for t,_ in r['trees']]; pr=np.array([p for _,p in r['trees']]); pr=pr/pr.sum(); pts=[]
    for _ in range(n*6):
        d=int(rng.choice([rng.integers(11,18),rng.integers(17,28),rng.integers(27,42)],p=[.5,.36,.14])); px,py=int(rng.integers(-10,W+10)),int(rng.integers(H)); edge=abs(px-W/2)/(W/2)
        if rng.random()>.34+.75*edge**1.3: continue
        cx=min(max(px,0),W-1)
        if wet[py%H,cx] or wet[py%H,min(W-1,max(0,cx+d//3))] or wet[py%H,min(W-1,max(0,cx-d//3))]: continue
        if any((px-u)**2+min(abs(py-w_),H-abs(py-w_))**2<((d+k)*.36)**2 for u,w_,k in pts): continue
        pts.append((px,py,d)); 
        if len(pts)>=n: break
    for px,py,d in pts:
        ra=G[names[rng.choice(len(names),p=pr)]]; sd=int(rng.integers(1e6)); 
        if r.get('shroom') and rng.random()<.42: im=shroom(max(9,int(d*.75)),['blue','teal','violet','gold'][int(rng.choice(4,p=[.42,.3,.16,.12]))],sd,['#a8fff0','#ffe9a0'][int(rng.random()<.25)])
        else: im=palm(max(20,d+6),ra,sd) if rng.random()<r['palm'] else crown(d,ra,sd)
        items.append((py,px-im.shape[1]//2,im,1))
    if r.get('roots'):
        for k in range(9):
            q=[(rng.uniform(0,W),rng.uniform(0,H))]; an=rng.uniform(0,6.28)
            for _ in range(46): an+=rng.uniform(-.4,.4); q.append((q[-1][0]+np.cos(an)*7,q[-1][1]+np.sin(an)*7))
            im=Image.new('L',(W,H)); g=ImageDraw.Draw(im)
            for off in(-H,0,H):
                for j in range(45): g.line([(q[j][0],q[j][1]+off),(q[j+1][0],q[j+1][1]+off)],fill=255,width=max(2,int(8-j/7)))
            m=np.asarray(im)>0; sh=np.roll(m,(3,2),(0,1))&~m; o[sh]=(o[sh]*.45).astype(np.uint8); dd=ND.distance_transform_edt(m); gy,gx=np.gradient(ND.gaussian_filter(np.minimum(dd,4),.7)); kk=np.clip(np.round(2.4-(-gx*.5-gy*.9)*2.6),1,5).astype(int); o[m]=np.array(G['rust'],np.uint8)[kk][m]; e=m&(dd<=1); o[e]=np.array(G['rust'][0])
    for yy,xx,im,sh in sorted(items,key=lambda t:t[0]):
        yy=yy%H if yy>=0 else (yy+999)%H
        if sh: shade(o,im[...,3]>0,xx+3,yy-im.shape[0]//2+5,.5)
        blit(o,im,xx,yy-im.shape[0]//2)
    return Image.fromarray(o)
def canopy(r,seed):                                                # nearer tree tops, only along the sides
    rng=np.random.default_rng(seed); o=np.zeros((H,W,4),np.uint8); nm=[t for t,_ in r['trees']][:2]; L=[]
    for i in range(17):
        side=i%2; d=int(rng.integers(34,62)); L.append((int((i+rng.random()*.6)/17*H),int(rng.integers(-14,16)) if side else W-int(rng.integers(-14,16)),d,G[nm[int(rng.random()<.35)]]))
    for y,x,d,ra in L: im=crown(d,[tuple(int(c*.8) for c in k) for k in ra],int(rng.integers(1e6))); shade(o,im[...,3]>0,x-d//2+5,y-d//2+7,.55); blit(o,im,x-d//2-4,y-d//2-4)
    return Image.fromarray(o)
def edge(r,seed):                                                  # out-of-focus fronds right under the camera
    rng=np.random.default_rng(seed); o=np.zeros((H,W,4),np.uint8); b=P(r['gr'])[0]; dk=[tuple(int(c*.55) for c in b)]*2+[tuple(int(c*.8+3) for c in b)]*2+[tuple(int(c*1.2+8) for c in b)]*2
    for i in range(8): im=palm(int(rng.integers(74,104)),dk,int(rng.integers(1e6))); blit(o,im,(-int(rng.integers(62,74)) if i%2 else W-int(rng.integers(26,38))),int((i+rng.random()*.5)/8*H))
    return Image.fromarray(o)
STONE=P('#12110f #2a2a24 #474638 #6b6850 #938d6a #c4ba8c')
def landmark(i):
    if i==0:                                                       # the great tree: many crowns on one trunk
        o=np.zeros((190,190,4),np.uint8); rng=np.random.default_rng(6); L=[(95+np.cos(a)*r,95+np.sin(a)*r*.95,int(d)) for a,r,d in [(k/11*6.283+.2,64+rng.uniform(-6,6),rng.integers(44,60)) for k in range(11)]+[(k/7*6.283+.5,34+rng.uniform(-5,5),rng.integers(46,62)) for k in range(7)]+[(0,0,66)]]
        for x,y,d in L[:11]+sorted(L[11:],key=lambda t:t[1]): im=crown(d,G[['leaf','leaf','olive','teal'][int(rng.integers(4))]],int(rng.integers(1e6))); shade(o,im[...,3]>0,int(x-d/2)+4,int(y-d/2)+6,.5); blit(o,im,int(x-d/2-4),int(y-d/2-4),False)
        return Image.fromarray(o)
    if i==1:                                                       # a Kuroboshi carrier, long lost
        s=Spr(190,120,31); s.P([(20,20),(120,8),(170,40),(182,66),(150,92),(80,104),(26,84),(8,50)],'dead' if 0 else G['dead'],mirror=False,panels=12,greeb=80,lift=1.6); s.P([(40,30),(110,20),(140,44),(120,60),(50,62)],G['rust'],mirror=False,panels=6,greeb=20); s.P([(60,68),(130,66),(120,90),(70,94)],'black',mirror=False,panels=4,greeb=20); s.D(150,60,13,'black'); s.D(150,60,8,G['rust'])
        o=s.rim().a; rng=np.random.default_rng(4)
        for _ in range(15): d=int(rng.integers(12,30)); x,y=int(rng.integers(0,170)),int(rng.integers(0,96)); im=crown(d,G['leaf' if rng.random()<.6 else 'olive'],int(rng.integers(1e6))); blit(o,im,x,y,False)
        return Image.fromarray(o)
    if i==2:                                                       # stepped temple seen from the air
        s=Spr(170,170,8)
        for k,q in enumerate((4,20,36,52)): s.P([(q,q),(170-q,q),(170-q,170-q),(q,170-q)],STONE,mirror=False,panels=9,greeb=60,lift=3,base=1.9+k*.35)
        s.P([(74,6),(96,6),(96,164),(74,164)],STONE,mirror=False,base=2.9,lift=1.2)
        for y in range(8,162,3): s.px(75,y,STONE[1],False,20,1)
        s.P([(66,66),(104,66),(104,104),(66,104)],STONE,mirror=False,base=3.2); s.P([(74,74),(96,74),(96,96),(74,96)],'black',mirror=False); s.D(85,85,8,'aqua',base=3.4); s.px(83,81,'#ffffff',False,2,2)
        o=s.rim().a; y,x=np.mgrid[:170,:170]; m=(fbm(x/15,y/15,x*0+3,91,5)>.565)&(o[...,3]>0); o[m,:3]=np.array(G['leaf'],np.uint8)[np.clip((fbm(x/3,y/3,x*0,5,3)*6.6).astype(int),1,4)][m]; rng=np.random.default_rng(9)
        for x,y,d in((2,130,34),(128,4,30),(140,120,24),(20,14,20)): blit(o,crown(d,G['teal'],x),x,y,False)
        return Image.fromarray(o)
    if i==3:                                                       # one enormous water flower
        s=Spr(160,160,5); s.a[:]=lily(156,G['teal'],2); 
        for R0,n,ra,l in((60,10,'white',2),(46,9,'gold',2),(30,8,'white',2)):
            for k in range(n):
                a=k/n*6.283+R0; c,q=np.cos(a),np.sin(a); f=lambda u,v:(80+u*c-v*q,80+u*q+v*c); s.P([f(8,-5),f(R0*.6,-11),f(R0,0),f(R0*.6,11),f(8,5)],ra,mirror=False,lift=1.8,base=2.7)
        s.D(80,80,12,'orange',base=3,greeb=14); return s.rim().img()
    if i==4:
        o=np.zeros((180,180,4),np.uint8)
        for x,y,d,ra in((58,60,112,'violet'),(6,20,62,'blue'),(104,8,58,'teal'),(12,104,52,'teal'),(118,122,46,'blue')): im=shroom(d,ra,x,'#a8fff0'); shade(o,im[...,3]>0,x+5,y+8,.5); blit(o,im,x,y,False)
        return Image.fromarray(o)
    if i==5:                                                       # sinkhole with falling water
        n=176; y,x=np.mgrid[:n,:n]; C=n/2; a=np.arctan2(y-C,x-C); q=np.hypot(x-C,y-C); ed=70+22*(fbm(np.cos(a)*1.6+4,np.sin(a)*1.6+4,a*0,17,4)-.5)*2; t=q/ed; o=np.zeros((n,n,4),np.uint8); cl=P('#190d08 #35190c #5a2d13 #82461d #ad6a2e #d69a50'); v=np.clip(.75-(1.16-t)*1.5+(fbm(a*7,q/5,q*0,3,4)-.5)*.8+np.sin(q*.9)*.05,0,1); o[...,:3]=ramp_dither(v,cl,.6); m=t<1.16; o[...,3]=m*255; w=P('#041820 #08303c #0f5060 #1f7f88 #5abcb0 #e4fff0'); pool=t<.55; o[pool,:3]=ramp_dither(np.clip(.3+(fbm(x/6,y/6,x*0,8,4)-.5)*1.3+(t-.3)*.5,0,1),w,.7)[pool]; fall=(np.abs(x-C-6-4*np.sin(y/9))<11)&(y<C-8)&m; o[fall,:3]=ramp_dither(np.clip(.72+(fbm(x/1.6,y/16,x*0,9,3)-.5)*1.5,0,1),w,.6)[fall]; sp=(np.hypot(x-C-6,(y-C+8)*1.6)<17)&(fbm(x/3,y/3,x*0,12,3)>.45); o[sp,:3]=w[5]; return Image.fromarray(o)
    n=190; y,x=np.mgrid[:n,:n]; C=n/2; a=np.arctan2(y-C,x-C); q=np.hypot(x-C,y-C); ed=80+14*np.sin(a*7)*.6+20*(fbm(np.cos(a)*2+4,np.sin(a)*2+4,a*0,27,4)-.5); t=q/ed; o=np.zeros((n,n,4),np.uint8); v=np.clip(.9-np.abs(t-.86)*3.2+(fbm(a*9+q/19,q/7,q*0,3,4)-.5)*.9,0,1); o[...,:3]=ramp_dither(np.where(t<.62,np.clip(.1+(fbm(x/7,y/7,x*0,6,4)-.4)*.5,0,1),v),G['blood'],.6); o[...,3]=(t<1.12)*255; ac=P('#1a2406 #33440a #587010 #8ba81e #d2e45a #f8ffb0'); pool=t<.34+.1*np.sin(a*5); o[pool,:3]=ramp_dither(np.clip(1-t*2+(fbm(x/5,y/5,x*0,2,3)-.5)*.6,0,1),ac,.6)[pool]; return Image.fromarray(o)
if __name__=='__main__' or True:
    for i,r in enumerate(ROOMS): JG[f'neb{7+i}']=terrain(r,500+i*31); JG[f'far{7+i}']=canopy(r,600+i*7); JG[f'edge{7+i}']=edge(r,700+i*3); JG[f'planet{7+i}']=landmark(i)
