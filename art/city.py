from kit import *
W,H,M=240,600,130
CT={}
P=lambda s:[hx(c) for c in s.split()]
WALL={'bleu':P('#04060f #0a1020 #131d34 #20304c #35496a #5f7a98'),'prune':P('#07050f #120d20 #211a38 #342a50 #50426e #7e6f9c'),'vert':P('#030a0c #081618 #102628 #1b3b3a #2d5852 #5a8a7c'),'brun':P('#0a0608 #1a1012 #2e1d1c #49302a #6c4a3a #9c7458'),'gris':P('#06070b #11141b #1f242e #333a47 #505a69 #808c9a')}
NEON={'cyan':'#38f0ff','ambre':'#ffb52e','orange':'#ff7424','violet':'#9d6bff','vert':'#5dffa0','rouge':'#ff4a2a','bleu':'#4a8cff','jaune':'#ffe85a'}
class Scene:
    def __init__(s,base): s.o=np.zeros((H+2*M,W,3),np.uint8); s.o[:]=base; s.g=np.zeros((H+2*M,W,3),np.float32); s.off=0
    def box(s,x,y,w,h,c,glow=0):
        y+=M+s.off; x0,x1,y0,y1=max(0,int(x)),min(W,int(x+w)),max(0,int(y)),min(H+2*M,int(y+h))
        if x1>x0 and y1>y0:
            s.o[y0:y1,x0:x1]=c
            if glow: s.g[y0:y1,x0:x1]=np.array(c,np.float32)*glow
            else: s.g[y0:y1,x0:x1]*=.15
    def dim(s,x,y,w,h,k):
        y+=M+s.off; x0,x1,y0,y1=max(0,int(x)),min(W,int(x+w)),max(0,int(y)),min(H+2*M,int(y+h)); 
        if x1>x0 and y1>y0: s.o[y0:y1,x0:x1]=(s.o[y0:y1,x0:x1]*k).astype(np.uint8); s.g[y0:y1,x0:x1]*=k
    def dot(s,x,y,c,glow=0): s.box(x,y,1,1,c,glow)
    def done(s):
        b=np.zeros_like(s.g)
        for sg,k in((1.4,.55),(4.5,1.5),(12,2.0)):
            for c in range(3): b[...,c]+=ND.gaussian_filter(s.g[...,c],sg)*k
        yy,xx=np.mgrid[:s.o.shape[0],:W]; t=np.tile(BAYER,(s.o.shape[0]//4+1,W//4+1))[:s.o.shape[0],:W]; lv=np.floor(b/22+t[...,None])*22                          # light falls in steps, dithered
        return np.clip(s.o+lv*.62,0,255).astype(np.uint8)[M:M+H]
def glyph(s,x,y,c,rng,n=5):                                        # invented letters
    g=rng.random((n,n//2+1))<.55; g=np.concatenate([g,g[:,:n//2][:,::-1]],1)[:,:n] if rng.random()<.6 else rng.random((n,n))<.5
    g[rng.integers(n)]=1
    for j in range(n):
        for i in range(n):
            if g[j,i]: s.dot(x+i,y+j,c,1.1)
def sign(s,x,y,n,vert,col,rng):
    c=hx(NEON[col]); k=7; w,h=(9,n*k+3) if vert else (n*k+3,9); s.box(x-1,y-1,w+2,h+2,(4,4,8)); s.box(x,y,w,h,tuple(int(v*.16) for v in c),.25)
    for i in range(w): s.dot(x+i,y,c,.7); s.dot(x+i,y+h-1,c,.7)
    for j in range(h): s.dot(x,y+j,c,.7); s.dot(x+w-1,y+j,c,.7)
    for q in range(n): glyph(s,x+2+(0 if vert else q*k),y+2+(q*k if vert else 0),tuple(min(255,int(v*.6+110)) for v in c),rng)
def tower(s,x,y,w,d,f,wall,neons,rng,lit=.4):
    """seen from above and a little from the south: a roof, then a facade with its windows"""
    r=WALL[wall]; s.dim(x+4,y+6,w+6,d+f+3,.45); s.box(x-1,y-1,w+2,d+f+2,r[0]); s.box(x,y,w,d,r[2]); s.box(x,y,w,1,r[4]); s.box(x,y,1,d,r[4]); s.box(x+w-1,y,1,d,r[1]); s.box(x,y+d-1,w,1,r[3])
    s.box(x+2,y+2,w-4,d-4,r[3]); s.box(x+3,y+3,w-5,d-5,r[2])
    for _ in range(int(w*d/26)): s.dot(x+3+rng.integers(max(1,w-6)),y+3+rng.integers(max(1,d-6)),r[int(rng.choice([1,3]))])
    for _ in range(int(rng.integers(1,2+w*d//260))):
        k=rng.random(); a,b=x+3+int(rng.integers(max(1,w-13))),y+3+int(rng.integers(max(1,d-11)))
        if w<14 or d<12: break
        if k<.4: s.box(a,b,8,6,r[0]); s.box(a+1,b+1,6,4,r[4]); s.box(a+2,b+2,4,2,r[1])
        elif k<.62: s.box(a,b,7,7,r[0]); s.box(a+1,b,5,7,r[5]); s.box(a+2,b+1,3,5,r[3]); s.box(a+1,b+1,1,4,r[5])
        elif k<.8: c=hx(NEON[rng.choice(['ambre','cyan','jaune'])]); s.box(a,b,9,5,r[0]); [s.box(a+1+2*q,b+1,1,3,c,.55) for q in range(4)]
        else: s.box(a+2,b-7,1,9,r[5]); s.dot(a+2,b-8,hx(NEON['rouge']),2)
    y2=y+d
    if f:
        for j in range(f): s.box(x,y2+j,w,1,r[1] if j<f*.55 else r[0])
        s.box(x,y2,w,1,r[4]); wc=[hx(NEON[c]) for c in('ambre','jaune','cyan')]; band=rng.integers(3)
        for j in range(3,f-2,4):
            for i in range(2,w-2,3):
                if rng.random()<lit: c=wc[band] if rng.random()<.7 else wc[int(rng.integers(3))]; k=rng.uniform(.35,.95); s.box(x+i,y2+j,2 if rng.random()<.6 else 1,2,tuple(int(v*k) for v in c),.28*k)
                else: s.box(x+i,y2+j,2,2,r[2])
        if f>15 and rng.random()<.62:
            col=str(rng.choice(neons)); 
            if w>30 and rng.random()<.5: sign(s,x+int(rng.integers(2,max(3,w-26))),y2+3,int(rng.integers(2,min(4,w//8)+1)),False,col,rng)
            else: sign(s,x+int(rng.integers(1,max(2,w-11))),y2+2,max(1,min(4,(f-6)//7)),True,col,rng)
    if rng.random()<.22 and w>16: c=hx(NEON[str(rng.choice(neons))]); s.box(x,y,w,1,c,.8); s.box(x,y,1,d,c,.8); s.box(x+w-1,y,1,d,c,.8)
ROOMS=[
 dict(n='toits',base='#05070f',walls=['bleu','gris','prune'],neons=['cyan','ambre','orange'],st=16,cross=170,f=(12,34),lit=.34),
 dict(n='avenue',base='#070810',walls=['bleu','prune','brun'],neons=['orange','cyan','violet','jaune'],st=78,cross=230,f=(16,40),lit=.5,cars=1),
 dict(n='marche',base='#0a0708',walls=['brun','prune','gris'],neons=['orange','ambre','rouge','vert'],st=46,cross=150,f=(8,20),lit=.5,stalls=1),
 dict(n='canaux',base='#04090c',walls=['vert','bleu','gris'],neons=['vert','cyan','ambre'],st=70,cross=0,f=(12,30),lit=.4,canal=1),
 dict(n='fonderies',base='#0b0605',walls=['brun','gris','brun'],neons=['orange','ambre','rouge'],st=40,cross=190,f=(8,22),lit=.2,forge=1),
 dict(n='gare',base='#070711',walls=['prune','bleu','gris'],neons=['violet','cyan','jaune'],st=96,cross=0,f=(14,34),lit=.45,rails=4),
 dict(n='express',base='#080508',walls=['gris','prune','brun'],neons=['rouge','orange','violet'],st=200,cross=0,f=(18,42),lit=.3,rails=5,boss=1),
 dict(n='tour',base='#05080c',walls=['bleu','vert','gris'],neons=['cyan','rouge','bleu'],st=26,cross=120,f=(18,44),lit=.3)]
def ground(r,seed):
    s=Scene(hx(r['base'])); rng=np.random.default_rng(seed); st=r['st']; x0,x1=120-st//2,120+st//2; items=[]
    b=np.array(hx(r['base'])); y,x=np.mgrid[:H+2*M,:W]; n=fbm(x/9,(y%H)/9,x*0,seed,3); s.o[:]=np.clip(b*(.7+n[...,None]*.9),0,255).astype(np.uint8)
    def street(s,rng):
        if r.get('canal'):
            wv=fbm(x/5,(y%H)/2.4,x*0+2,seed+4,4); w=ramp_dither(np.clip(wv*.9,0,1),P('#030d12 #06202a #0b3a44 #145a60 #2a8280 #74c8b4'),.7); m=(x>=x0)&(x<x1); s.o[m]=w[m]; s.box(x0-3,-M,3,H+2*M,WALL['vert'][3]); s.box(x1,-M,3,H+2*M,WALL['vert'][3]); s.box(x0,-M,1,H+2*M,(2,5,8)); return
        s.box(x0,-M,st,H+2*M,tuple(int(c*1.5+5) for c in b)); s.box(x0-3,-M,3,H+2*M,tuple(int(c*2.6+12) for c in b)); s.box(x1,-M,3,H+2*M,tuple(int(c*2.6+12) for c in b))
        if r.get('rails'):
            for q in range(r['rails']):
                rx=x0+int((q+.5)*st/r['rails'])
                for yy in range(-M,H+M,5): s.box(rx-8,yy,17,2,(34,26,28))
                for e in(-5,5): s.box(rx+e-1,-M,3,H+2*M,(18,18,26)); s.box(rx+e,-M,1,H+2*M,(118,128,150))
        elif st>40:
            for yy in range(-M,H+M,20): s.box(119,yy,2,10,(120,104,60)); 
            if st>60:
                for q in(-19,19):
                    for yy in range(-M,H+M,24): s.box(120+q,yy,1,9,(80,84,100))
    street(s,rng)
    if r['cross']:
        for k in range(int(round(H/r['cross']))):
            cy=int(k*H/round(H/r['cross']))+40; items.append((-900,('cross',cy)))
    # columns of buildings on both sides
    for side in(0,1):
        xs=[]; cx=x0-5 if side==0 else x1+5
        while (cx>-6 if side==0 else cx<W+6): w=int(rng.integers(20,46)); xs.append((cx-w if side==0 else cx,w)); cx+=(-w-2 if side==0 else w+2)
        for bx,bw in xs:
            yy=int(rng.integers(0,30)); end=yy+H
            while yy<end-14:
                d=int(rng.integers(14,34)); f=int(rng.integers(*r['f'])); 
                if yy+d+f>end: d=max(10,end-yy-f)
                if rng.random()<.93: items.append((yy+d+f,('tower',bx,yy,bw,d,f,str(rng.choice(r['walls'])),int(rng.integers(1e9)))))
                yy+=d+f+int(rng.integers(1,5))
    if r.get('stalls'):
        for k in range(46): sx=int(rng.choice([x0-1+int(rng.integers(0,7)),x1-17+int(rng.integers(-4,3)),111+int(rng.integers(-3,3))],p=[.38,.38,.24])); items.append((int(rng.integers(H)),('stall',sx,None,int(rng.integers(1e9)))))
    if r.get('forge'):
        for k in range(5): items.append((k*120+30,('vat',int(rng.choice([x0+4,x1-28])),None,int(rng.integers(1e9)))))
    if r.get('canal'):
        for k in range(4): items.append((k*150+int(rng.integers(60)),('bridge',None,None,int(rng.integers(1e9)))))
        for k in range(7): items.append((int(rng.integers(H)),('boat',int(rng.integers(x0+6,x1-18)),None,int(rng.integers(1e9)))))
    for off in(-H,0,H):
        s.off=off
        for key,it in sorted(items,key=lambda t:t[0]):
            k=it[0]
            if k=='cross':
                cy=it[1]; s.box(0,cy,W,22,tuple(int(c*1.5+5) for c in b))
                for i in range(x0+2,x1-2,5): s.box(i,cy-6,3,5,(96,96,104)); s.box(i,cy+23,3,5,(96,96,104))
            elif k=='tower': tower(s,*it[1:7],r['neons'],np.random.default_rng(it[7]),r['lit'])
            elif k=='stall':
                g=np.random.default_rng(it[3]); c=hx(NEON[str(g.choice(['orange','ambre','rouge','vert','cyan']))]); yy=key; s.dim(it[1]+2,yy+3,18,12,.5); s.box(it[1]-1,yy-1,18,13,(5,4,6))
                for i in range(16): s.box(it[1]+i,yy,1,9,tuple(int(v*(.62 if (i//3)%2 else .26)) for v in c),.12)
                s.box(it[1],yy+9,16,2,tuple(int(v*.35) for v in c)); [s.box(it[1]+2+5*q,yy+11,2,2,hx(NEON['ambre']),1.6) for q in range(3)]
            elif k=='vat':
                yy=key; s.dim(it[1]+3,yy+4,26,26,.5); s.box(it[1],yy,24,24,(8,6,8)); s.box(it[1]+1,yy+1,22,22,WALL['brun'][3]); s.box(it[1]+4,yy+4,16,16,(196,72,14),.32); s.box(it[1]+6,yy+6,12,10,(238,126,30),.3); [s.box(it[1]+6+int(a),yy+6+int(b_),2,1,(255,214,110),.3) for a,b_ in np.random.default_rng(it[3]).random((9,2))*[11,10]]
            elif k=='bridge':
                yy=key; s.dim(x0,yy+5,st,22,.5); s.box(x0-5,yy,st+10,18,WALL['gris'][0]); s.box(x0-5,yy+1,st+10,16,WALL['gris'][2]); s.box(x0-5,yy+1,st+10,1,WALL['gris'][5]); s.box(x0-5,yy+15,st+10,2,WALL['gris'][1]); [s.box(q,yy+2,2,2,hx(NEON['ambre']),1.8) for q in range(x0+3,x1,13)]
            elif k=='boat':
                yy=key; s.dim(it[1]+2,yy+3,13,28,.5); s.box(it[1]+1,yy,10,26,(6,8,10)); s.box(it[1]+2,yy+2,8,22,(92,58,36)); s.box(it[1]+3,yy+9,6,10,(150,98,54)); s.box(it[1]+4,yy+4,4,2,hx(NEON['ambre']),1.8)
    s.off=0; out=s.done()
    if not r.get('rails'):                                         # wet ground doubles the lights
        yy,xx=np.mgrid[:H,:W]; m=(xx>=x0)&(xx<x1); g=np.concatenate([s.g[M:M+H]]*2); rf=np.stack([ND.uniform_filter1d(ND.gaussian_filter1d(np.roll(s.g[M:M+H,:,c],0,0),9,axis=1),23,axis=0,mode='wrap') for c in range(3)],-1); rp=.55+.75*fbm(xx/2.2,yy/9,xx*0,seed+8,3); lv=np.floor(rf*rp[...,None]*5.2/20+np.tile(BAYER,(H//4+1,W//4+1))[:H,:W,None])*20; out=np.where(m[...,None],np.clip(out+lv*(.5 if r.get('canal') else .8),0,255),out).astype(np.uint8)
    return Image.fromarray(out)
def high(r,seed):                                                  # the tallest towers, close to the camera, on both sides
    rng=np.random.default_rng(seed); s=Scene((0,0,0)); it=[]
    for side in(0,1):
        yy=int(rng.integers(40))
        while yy<H-40:
            w,d,f=int(rng.integers(26,44)),int(rng.integers(22,40)),int(rng.integers(44,86)); 
            if yy+d+f>H: break
            it.append((yy+d+f,(int(rng.integers(-16,-4)) if side==0 else W-w+int(rng.integers(4,16)),yy,w,d,f,str(rng.choice(r['walls'])),int(rng.integers(1e9))))); yy+=d+f+int(rng.integers(16,70))
    mk=np.zeros((H+2*M,W),bool)
    for off in(-H,0,H):
        s.off=off
        for _,(x,y,w,d,f,wl,sd) in sorted(it,key=lambda t:t[0]):
            tower(s,x,y,w,d,f,wl,r['neons'],np.random.default_rng(sd),r['lit']); a,b_=max(0,x-1),min(W,x+w+1); mk[max(0,y-1+M+off):max(0,y+d+f+1+M+off),a:b_]=True
    s.off=0; o=np.zeros((H,W,4),np.uint8); o[...,:3]=s.done(); o[...,3]=mk[M:M+H]*255; return Image.fromarray(o)
def wires(r,seed):                                                 # cables and hanging signs, right under the camera
    rng=np.random.default_rng(seed); im=Image.new('RGBA',(W,H)); g=ImageDraw.Draw(im)
    for k in range(7):
        y0=int((k+rng.random()*.6)/7*H); y1=y0+int(rng.integers(-30,30)); sag=int(rng.integers(10,34)); pts=[(W*t,y0+(y1-y0)*t+sag*4*t*(1-t)) for t in np.linspace(0,1,30)]
        for off in(-H,0,H): g.line([(x,y+off) for x,y in pts],fill=(6,7,13,255),width=2)
        if k%2==0:
            t=rng.choice([.05,.95]); x,y=W*t,y0+(y1-y0)*t+sag*4*t*(1-t); c=hx(NEON[str(rng.choice(r['neons']))]); g.rectangle([x-9,y,x+9,y+26],fill=(8,9,16,255),outline=tuple(int(v*.62) for v in c)+(255,)); [g.rectangle([x-5+int(rng.integers(4)),y+4+q*7,x+4,y+6+q*7],fill=tuple(int(v*.8) for v in c)+(255,)) for q in range(3)]
    return im
def holo(draw,w,h,col):                                            # a translucent projection: scan lines and a bright edge
    a=np.asarray(draw).astype(float); m=a[...,3]>0; l=a[...,:3].mean(-1)/255; o=np.zeros((h,w,4),np.uint8); c=np.array(hx(NEON[col]),float); y,x=np.mgrid[:h,:w]; e=m&~ND.binary_erosion(m); on=m&((y%3!=0)|e)&((l>BAYER[y%4,x%4]*.8)|e); o[on,:3]=np.clip(c*(.45+.75*l[on])[:,None]+(40*e[on])[:,None],0,255); o[on,3]=255; return Image.fromarray(o)
def mark(i):
    if i==0:                                                       # helipad on a great roof
        s=Scene((0,0,0)); s.off=-M; tower(s,10,6,150,120,44,'gris',['cyan'],np.random.default_rng(3),.5); a=s.o[:190,:180].copy(); y,x=np.mgrid[:190,:180]; q=np.hypot(x-85,y-66); r=(q<46)&(q>42); a[(q<48)]=(20,26,38); a[r]=hx(NEON['jaune']); 
        for bx in(68,98): a[44:88,bx:bx+6]=(200,208,214)
        a[62:69,68:104]=(200,208,214); 
        for t in range(12): u,v=int(85+np.cos(t/12*6.283)*46),int(66+np.sin(t/12*6.283)*46); a[v-1:v+2,u-1:u+2]=hx(NEON['cyan'])
        al=np.zeros((190,180),np.uint8); al[5:171,9:161]=255; return Image.fromarray(np.dstack([a,al]))
    if i==1:                                                       # a carp of light, swimming over the avenue
        im=Image.new('RGBA',(150,200)); g=ImageDraw.Draw(im); cx=lambda t:75+22*np.sin(t*4.2)
        for t in np.linspace(0,1,90): r=27*np.sin(min(1,t*1.25+.12)*np.pi*.92)**.8+3; y=22+t*128; k=int(120+90*np.sin(t*46)); g.ellipse([cx(t)-r,y-r*.8,cx(t)+r,y+r*.8],fill=(k,k,k,255))
        for q in(-1,1): g.polygon([(cx(.3)+q*22,52),(cx(.3)+q*54,84),(cx(.3)+q*20,80)],fill=(170,170,170,255)); g.polygon([(cx(.65)+q*14,104),(cx(.65)+q*32,124),(cx(.65)+q*10,122)],fill=(160,160,160,255)); g.line([(cx(0)+q*8,20),(cx(0)+q*26,4)],fill=(255,255,255,255),width=2); g.ellipse([cx(.05)+q*13-3,30,cx(.05)+q*13+3,36],fill=(10,10,10,255))
        g.polygon([(cx(1)-3,146),(cx(1)-34,196),(cx(1)-2,176),(cx(1)+32,196),(cx(1)+5,146)],fill=(190,190,190,255)); return holo(im,150,200,'cyan')
    if i==2:                                                       # the great gate of the night market
        s=Scene((0,0,0)); s.off=-M
        for y,w,h in((20,170,16),(52,150,12)): s.box(92-w//2-1,y-1,w+2,h+2,(5,4,6)); s.box(92-w//2,y,w,h,(120,34,22)); s.box(92-w//2,y,w,3,(206,76,40)); s.box(92-w//2,y+h-3,w,3,(62,16,14))
        for q in(30,140): s.box(q-1,30,16,96,(5,4,6)); s.box(q,31,14,94,(140,42,26)); s.box(q,31,4,94,(206,76,40)); s.box(q+11,31,3,94,(62,16,14))
        for k in range(9): x=18+k*18; s.box(x,72,8,10,hx(NEON['ambre']),1.6); s.box(x+2,69,4,3,(40,20,14)); s.box(x+1,82,6,2,(200,80,30))
        sign(s,76,34,4,False,'ambre',np.random.default_rng(5)); a=s.o[:130,:184].copy(); g=np.stack([ND.gaussian_filter(s.g[:130,:184,c],3) for c in range(3)],-1); al=(a.sum(-1)>0); a=np.clip(a+g*.8,0,255).astype(np.uint8); return Image.fromarray(np.dstack([a,al.astype(np.uint8)*255]))
    if i==3:                                                       # lock with a turning wheel
        s=Spr(150,150,4); s.D(75,75,70,'steel',greeb=60,panels=6); s.D(75,75,56,'black'); 
        for k in range(12): a=k/12*6.283; c,q=np.cos(a),np.sin(a); f=lambda u,v:(75+u*c-v*q,75+u*q+v*c); s.P([f(12,-4),f(52,-7),f(54,7),f(12,4)],'teal',mirror=False,lift=1.8)
        s.D(75,75,15,'orange',greeb=8); return s.rim().img()
    if i==4:                                                       # the furnace mouth
        s=Spr(170,170,7); s.D(85,85,82,'black',greeb=130,panels=10); s.D(85,85,64,'ember',greeb=40); a=s.rim().a; y,x=np.mgrid[:170,:170]; q=np.hypot(x-85,y-85); m=q<50; v=np.clip(1.1-q/50*.75+(fbm(x/9,y/9,x*0,3,4)-.5)*1.1,0,1); a[m,:3]=ramp_dither(v,P('#4a1206 #9c2c08 #e8620e #ffa62a #ffe07a #fffbe0'),.6)[m]; return Image.fromarray(a)
    if i==5:                                                       # glass vault of the station
        s=Scene((0,0,0)); s.off=-M; s.box(4,4,176,150,(8,8,16)); 
        for k in range(11):
            y=6+k*13
            for j in range(12): l=np.sin((j+.5)/12*np.pi); s.box(6,y+j,172,1,(int(24+44*l),int(28+58*l),int(56+88*l)))
            s.box(6,y+12,172,1,(150,160,190))
        for x in range(6,180,14): s.box(x,5,2,148,(96,104,134))
        [s.box(12+int(a),10+int(b),4,2,hx(NEON['jaune']),1) for a,b in np.random.default_rng(3).random((40,2))*[156,138]]; sign(s,64,70,8,False,'violet',np.random.default_rng(8)); a=s.o[:160,:186]; return Image.fromarray(np.dstack([a,((a.sum(-1)>0)*255).astype(np.uint8)]))
    if i==7:                                                       # relay tower: three lattice rings round a red beacon
        s=Spr(170,170,21)
        for q in range(4):
            a=q*np.pi/2+.785; c,z=np.cos(a),np.sin(a); f=lambda u,v:(85+u*c-v*z,85+u*z+v*c); s.P([f(10,-5),f(82,-3),f(82,3),f(10,5)],'steel',mirror=False,panels=5,greeb=10,lift=1.6)
        for r0,r1,rp in((74,64,'black'),(52,43,'steel'),(31,20,'black')): s.part(disc(170,170,85,85,r0)&~disc(170,170,85,85,r1),rp,greeb=50,sym=False)
        for q in range(24): a=q/24*6.283; s.px(int(85+np.cos(a)*69),int(85+np.sin(a)*69),['#38f0ff','#ff4a2a','#ffb52e'][q%3],False,2,2)
        s.D(85,85,16,'steel',greeb=10); s.orb(85,85,9,'red'); return s.rim().img()
    s=Spr(120,190,9)                                                # signal gantry over the express line
    s.P([(4,70),(116,70),(116,92),(4,92)],'steel',mirror=False,panels=8,greeb=40); s.P([(2,40),(18,40),(18,130),(2,130)],'black',mirror=False,panels=4,greeb=14); s.P([(102,40),(118,40),(118,130),(102,130)],'black',mirror=False,panels=4,greeb=14)
    for x in(34,54,74): s.D(x+6,81,8,'black'); s.orb(x+6,81,5.5,'red')
    return s.rim().img()
for i,r in enumerate(ROOMS): CT[f'neb{14+i}']=ground(r,900+i*17); CT[f'far{14+i}']=high(r,950+i*7); CT[f'edge{14+i}']=wires(r,980+i*3); CT[f'planet{14+i}']=mark(i)

def dawn():                                                        # the true ending: the striped sun of the logo over a city washed by the rain
    w,h=240,528; y,x=np.mgrid[:h,:w]; t=y/300; sky=ramp_dither(np.clip(1-t*.9+(fbm(x/60,y/14,x*0,77,4)-.5)*.28,0,1),P('#ffe08a #ffb04a #f0702e #c23a30 #7a2140 #3c1440 #180a28 #0a0616'),.8); o=sky.copy()
    q=np.hypot(x-120,(y-250)); sun=(q<74); bands=((y-190)%14<np.clip((y-196)/9,0,9)); v=np.clip((y-176)/150,0,1); col=ramp_dither(v,P('#fff3ae #ffd24a #ffa02e #f0602a #c42c2c'),.6); m=sun&~(bands&(y>206)); o[m]=col[m]
    rng=np.random.default_rng(5)
    for lay,(base,c0,c1,sp,lit) in enumerate(((268,'#7a2a40','#b04a40',(8,17),.0),(292,'#421a3c','#743048',(12,24),.10),(326,'#1c0f2a','#4a2340',(18,34),.2),(372,'#0a0714','#2a1630',(26,48),.26))):
        cx=-6
        while cx<w:
            bw=int(rng.integers(*sp)); top=base-int(rng.integers(6,40+lay*26)); 
            if abs(cx+bw/2-120)<46-lay*4: top=base-int(rng.integers(0,16))
            a,b=max(0,cx),min(w,cx+bw); o[top:h,a:b]=hx(c0); o[top:top+1,a:b]=hx(c1); 
            side=b-1 if cx+bw/2<120 else a; o[top:h,max(0,side-1):side+1]=hx(c1)
            for yy in range(top+4,min(h-3,top+170),5):
                for xx in range(a+3,b-3,4):
                    if rng.random()<lit: o[yy:yy+2,xx:xx+2]=hx(['#ffd24a','#ff9a3a','#7fe0e8'][int(rng.choice(3,p=[.5,.35,.15]))])
            if lay>1 and rng.random()<.5: o[max(0,top-14):top,(a+b)//2]=hx(c0); o[max(0,top-15),(a+b)//2]=hx('#ff5a34')
            cx+=bw+int(rng.integers(0,3))
    return Image.fromarray(o)
FIN=dawn()
