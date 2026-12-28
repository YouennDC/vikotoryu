"""Pixel-art kit: polygons in, shaded, panelled, outlined sprites out. Everything is an original design."""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ND
def hx(s): return tuple(int(s[i:i+2],16) for i in (1,3,5))
R={k:[hx(c) for c in v.split()] for k,v in {
 'steel':'#0a0c16 #171c2b #28324a #43536c #7088a0 #b4cad6',
 'black':'#06070d #10131d #1c212e #2f3746 #4e5a6b #8494a3',
 'white':'#1a1c2c #4a5470 #8492a8 #bccad3 #e8efe9 #ffffff',
 'orange':'#2b0c08 #6e2109 #b8440c #ee7a16 #ffb233 #ffe794',
 'red':'#24060c #5c0f17 #a01f1f #dc4329 #ff8145 #ffc58a',
 'gold':'#2c1405 #6b380a #ae6a10 #e8a41e #ffd24a #fff3ae',
 'aqua':'#04212c #0a4a56 #0e8583 #22c7b4 #6ef5dc #d9fff4',
 'blue':'#070d2c #12275c #1f4b96 #2f82cf #66bdf0 #c4efff',
 'violet':'#120b30 #2b1c62 #4b369c #7660d6 #a99bf6 #e2dcff',
 'lime':'#0d1f0a #234a10 #437f16 #76ba22 #b6ec48 #efffae',
 'bone':'#2a1c18 #6b5138 #a88a5a #d9c48c #f5ebc0 #fffbe6',
 'rock':'#0d0b18 #232035 #3d3852 #5f5873 #8b8398 #c3bcc4',
 'stone':'#14120f #302c25 #57503f #857a5c #b5a881 #e4dab4',
 'moss':'#0a140a #1a3014 #30551c #558a2a #8cbc42 #cfe98a',
 'teal':'#04161c #0b3340 #13596a #1f8794 #4fbcc0 #b6eee6',
 'ember':'#1a0708 #3c1110 #6e2413 #a9471a #df8030 #ffc777'}.items()}
SS=4
def poly(w,h,pts,mirror=True):
    im=Image.new('L',(w*SS,h*SS)); d=ImageDraw.Draw(im); cx=w/2
    for s in ((1,-1) if mirror else (1,)):
        d.polygon([((cx+s*x if mirror else x)*SS,y*SS) for x,y in pts],fill=255)
    a=np.asarray(im,float).reshape(h,SS,w,SS).mean((1,3)); return a>127
def disc(w,h,cx,cy,rx,ry=None):
    y,x=np.mgrid[:h,:w]; ry=ry or rx; return ((x+.5-cx)/rx)**2+((y+.5-cy)/ry)**2<=1
class Spr:
    def __init__(s,w,h,seed=1): s.w,s.h=w,h; s.a=np.zeros((h,w,4),np.uint8); s.rng=np.random.default_rng(seed)
    def part(s,mask,ramp,lift=2.2,base=2.3,panels=0,greeb=0,sym=True,outline=True,light=(-.45,-.9)):
        """one armour plate: bevelled from its own edge, cut by panel lines, dark outline"""
        if mask is None or not mask.any(): return s
        r=R[ramp] if isinstance(ramp,str) else ramp
        d=ND.distance_transform_edt(np.pad(mask,1))[1:-1,1:-1]; dd=ND.gaussian_filter(np.minimum(d,4.5),.8)
        gy,gx=np.gradient(dd); sh=base+lift*(gx*light[0]*-1*-1+gy*light[1]*-1*-1)*-1*-1
        sh=base-lift*(-(gx*-light[0]+gy*-light[1]))
        yy=np.linspace(.35,-.35,s.h)[:,None]; sh=sh+yy
        if panels:
            ys,xs=np.where(mask); y0,y1,x0,x1=ys.min(),ys.max(),xs.min(),xs.max()
            for _ in range(panels):
                if s.rng.random()<.6: 
                    y=int(s.rng.integers(y0+2,max(y0+3,y1-1))); sh[y]-=1.05; 
                    if y+1<s.h: sh[y+1]+=.45
                else:
                    x=int(s.rng.integers(x0+2,max(x0+3,x1-1)))
                    for q in ({x,s.w-1-x} if sym else {x}): sh[:,q]-=.95
        if greeb:
            ys,xs=np.where(d>2)
            for _ in range(greeb):
                if not len(ys): break
                i=s.rng.integers(len(ys)); y,x=ys[i],xs[i]; w_=int(s.rng.integers(1,4)); v=s.rng.choice([-1.2,-.9,.9])
                for q in ({x,s.w-w_-x} if sym else {x}): sh[y,max(0,q):q+w_]+=v
        k=np.clip(np.round(sh),1,5).astype(int)
        if outline: k[(d<=1)&mask]=np.where(k[(d<=1)&mask]>=4,3,0)
        col=np.array(r,np.uint8)[k]; s.a[mask,:3]=col[mask]; s.a[mask,3]=255; return s
    def P(s,pts,ramp,mirror=True,**k): return s.part(poly(s.w,s.h,pts,mirror),ramp,sym=mirror,**k)
    def D(s,cx,cy,rx,ramp,ry=None,mirror=False,**k):
        m=disc(s.w,s.h,cx,cy,rx,ry); 
        if mirror: m=m|m[:,::-1]
        return s.part(m,ramp,sym=mirror,**k)
    def px(s,x,y,c,mirror=True,w=1,h=1):
        c=hx(c) if isinstance(c,str) else c
        for q in ({x,s.w-w-x} if mirror else {x}): s.a[y:y+h,q:q+w,:3]=c; s.a[y:y+h,q:q+w,3]=255
        return s
    def rim(s,c='#05060c'):
        a=s.a[...,3]>0; e=ND.binary_dilation(a)&~a; s.a[e,:3]=hx(c); s.a[e,3]=255; return s
    def orb(s,cx,cy,r,ramp,hot=True):
        y,x=np.mgrid[:s.h,:s.w]; q=np.hypot(x+.5-cx,y+.5-cy)/r; m=q<=1; rr=R[ramp]
        k=np.clip(5.4-q*4.6 if hot else 4-q*3-((x-cx)*.5+(y-cy))/r,0,5).astype(int); s.a[m,:3]=np.array(rr,np.uint8)[k][m]; s.a[m,3]=255; return s
    def img(s): return Image.fromarray(s.a)
def rot(im,ang,size=None):
    """rotate and stay on the pixel grid (scale up, turn, sample back)"""
    n=size or int(np.ceil(np.hypot(*im.size)))+1; n+=n%2; b=Image.new('RGBA',(n,n)); b.paste(im,((n-im.width)//2,(n-im.height)//2))
    a=np.asarray(b); K=6; big=Image.fromarray(a.repeat(K,0).repeat(K,1)).rotate(-ang,Image.NEAREST); g=np.asarray(big)
    q=np.stack([g[K//2+o::K,K//2+p::K] for o in(-1,1) for p in(-1,1)]); al=(q[...,3]>0).sum(0)>=2
    pick=g[K//2::K,K//2::K].copy(); miss=al&(pick[...,3]==0)
    for f in q: m=miss&(f[...,3]>0); pick[m]=f[m]; miss&=~m
    pick[~al]=0; return Image.fromarray(pick)
# ---------- noise ----------
def lattice(seed): return np.random.default_rng(seed).random((64,64,64)).astype(np.float32)
_L={}
def noise3(x,y,z,seed):
    L=_L.setdefault(seed,lattice(seed)); xi,yi,zi=[np.floor(v).astype(int) for v in(x,y,z)]; f=[v-np.floor(v) for v in(x,y,z)]; u,v,w=[t*t*(3-2*t) for t in f]
    g=lambda a,b,c:L[(xi+a)%64,(yi+b)%64,(zi+c)%64]; l=lambda a,b,t:a+(b-a)*t
    return l(l(l(g(0,0,0),g(1,0,0),u),l(g(0,1,0),g(1,1,0),u),v),l(l(g(0,0,1),g(1,0,1),u),l(g(0,1,1),g(1,1,1),u),v),w)
def fbm(x,y,z,seed,o=5):
    s=0;a=.5;t=0
    for i in range(o): s=s+a*noise3(x*2**i+i*7.3,y*2**i+i*3.1,z*2**i,seed); t+=a; a*=.5
    return s/t
BAYER=np.array([[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]])/16+1/32
def ramp_dither(v,ramp,amt=1.):
    h,w=v.shape; b=np.tile(BAYER,(h//4+1,w//4+1))[:h,:w]; k=np.clip(np.floor(v*(len(ramp)-1)+.5+(b-.5)*amt),0,len(ramp)-1).astype(int); return np.array(ramp,np.uint8)[k]
