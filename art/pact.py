from kit import *
U={}
def P(t): return [hx(c) for c in t.split()]
BLOOD=P('#16040a #3a0a14 #74141c #b8302a #ec6a3a #ffd0a0'); GHOST=P('#04141c #0a3644 #127084 #28b4c0 #84ecec #ecffff'); TOTEM=P('#120a05 #38200f #6a3d1a #9c642a #cf9c4c #f4dc9c')
s=Spr(43,55,3)                                                     # rodeur: it hunts from below, so its nose points up
s.P([(3,22),(12,26),(20,40),(19,50),(12,46),(4,42)],'black',panels=3,greeb=6); s.P([(8,28),(14,31),(18,42),(12,40)],BLOOD); s.P([(0,2),(3,8),(5,20),(5,40),(3,50),(0,52)],BLOOD,panels=2,greeb=4,base=2.7); s.P([(3,10),(8,3),(9,16),(5,24)],'bone',lift=1.6); s.P([(0,22),(3,24),(3,32),(0,35)],'black'); s.P([(0,24),(1.8,26),(0,33)],'gold',base=3.6); s.px(12,48,'#ffb233',True,3,3); s.px(18,51,'#ffd24a',True,2,2); U['rodeur']=s.rim().img()
for f in(0,1):                                                     # totem: three faces and a green flame; it raises the dead
    s=Spr(47,67,8); s.P([(8,10-f),(21,4-f*2),(20,13),(9,18)],'teal',panels=1,lift=1.8); s.P([(9,36),(20,33+f),(19,41),(9,44)],'teal',lift=1.8)
    for y,r in((8,'bone'),(26,TOTEM),(44,BLOOD)): s.P([(0,y),(10,y),(12,y+5),(11,y+16),(0,y+17)],r,panels=1,greeb=4); s.px(16,y+5,'#0a0608',True,4,3); s.px(17,y+5,'#b6ec48',True,2,2); s.px(19,y+12,'#0a0608',True,4,2); s.px(20,y+12,'#fffbe6',True,1,1)
    s.P([(0,60),(9,61),(6,66),(0,66)],'black'); s.orb(23.5,5-f*.5,4.6,'lime'); U[f'totem_{f}']=s.rim().img()
s=Spr(51,51,5); y,x=np.mgrid[:51,:51]                              # spectre: a hologram assassin, four blades of light
for k in range(4):
    a=k*np.pi/2; c,q=np.cos(a),np.sin(a); g=lambda u,v:(25.5+u*c-v*q,25.5+u*q+v*c); s.P([g(8,-3),g(24,0),g(8,3)],GHOST,mirror=False,lift=1.8,base=3); s.P([g(5,-9),g(14,-8),g(9,-3)],'black',mirror=False,lift=1.2)
s.D(25.5,25.5,10,'black',greeb=5); s.P([(0,18),(7,20),(6,29),(0,33)],GHOST,base=2.8); s.px(20,23,'#ffffff',True,4,2); s.px(24,29,'#04141c',True,1,3); m=(s.a[...,3]>0)&(y%4==3); s.a[m,:3]=(s.a[m,:3]*.55).astype(np.uint8); U['spectre']=s.rim('#0a3644').img()
o=Image.new('RGB',(240,75),(30,34,52)); X=4
for n in U: o.paste(U[n],(X,4),U[n]); X+=U[n].width+5
o.resize((960,300),0).save('/home/claude/art/e0.png')
