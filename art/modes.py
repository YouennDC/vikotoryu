from kit import *; from sprites import tiny
import dragons
M={}
# ---------- the innocents: one kind per universe, two frames (arms up, arms down) ----------
PA={'k':'#0a0c16','w':'#ffffff','l':'#c4d4e4','g':'#7088a0','o':'#ffb233','b':'#2f82cf','c':'#8ff0ff','s':'#f2c39a','r':'#dc4329','y':'#ffe35a','n':'#6b3a1c','m':'#437f16','v':'#b6ec48','h':'#2a1c30','p':'#c04fd0','t':'#22c7b4'}
astro=[['....kkkkkk....','...kwwwwwwk...','..kwkkkkkkwk..','..kwkccwckwk..','..kwkcccckwk..','..klkkkkkklk..','.kkkllllllkkk.','klwkwwrrwwkwlk','klwkwwwwwwkwlk','.kkkloooolkkk.','...kwwwwwwk...','...kwlkklwk...','...kggkkggk...','...kkk..kkk...'],
       ['kkk.kkkkkk.kkk','klwkwwwwwwkwlk','klwwkkkkkkwwlk','.kkwkccwckwkk.','..kwkcccckwk..','..klkkkkkklk..','...kllllllk...','...kwwrrwwk...','...kwwwwwwk...','...kloooolk...','...kwwwwwwk...','..kwlk..klwk..','..kggk..kggk..','..kkk....kkk..']]
child=[['.....kkk......','...kkvvvkk....','..kvvmvvmvkk..','.kmvvvvmvvvvk.','.kkkmmmmmmkkk.','..khsssssshk..','..kskssskssk..','..ksssrrsssk..','.kkkssssssskk.','ksskoyoyoksssk','.kkkyoyoyokkk.','...koyoyok....','...kskksk.....','...kkk.kkk....'],
       ['.....kkk......','...kkvvvkk....','ksskvmvvmvkssk','ksmvvvvmvvvvsk','.kkkmmmmmmkkk.','..khsssssshk..','..kskssskssk..','..kssrrrsssk..','...ksssssskk..','...koyoyok....','...kyoyoyk....','...koyoyok....','..ksk..ksk....','..kkk..kkk....']]
citi=[['....kkkkkk....','..kkppyyppkk..','.kppppyyppppk.','.kkkkkkkkkkkk.','..khhhhhhhhk..','..khsssssshk..','..ksksssksk...','..ksssrsssk...','.kkkttttttkkk.','kssktwttwtkssk','.kkkttttttkkk.','...kbbbbbbk...','...kbbkkbbk...','...kkk..kkk...'],
      ['....kkkkkk....','..kkppyyppkk..','.kppppyyppppk.','kkkkkkkkkkkkkk','ksshhhhhhhhssk','.kkhsssssshkk.','..ksksssksk...','..kssrrrssk...','...kttttttk...','...ktwttwtk...','...kttttttk...','..kbbk..kbbk..','..kbbk..kbbk..','..kkk....kkk..']]
for i,g in enumerate((astro,child,citi)):
    for f in(0,1): M[f'inno{i}_{f}']=tiny(g[f],PA)
# ---------- the kidnapper: a claw under two rotors ----------
for f in(0,1):
    s=Spr(47,43,21); o=4*f
    s.P([(8,8),(20,4),(23,8),(22,14),(12,16)],'violet',panels=2,greeb=5); s.P([(0,3),(8,5),(11,14),(8,22),(0,24)],'black',greeb=10,panels=2,base=2.6); s.P([(5,20),(10+o,24),(13+o,33),(8+o*.5,41),(6+o*.5,36),(8+o,32),(4,25)],'gold',lift=1.8)
    s.orb(23.5,13,5,'red'); s.px(43,9,'#ff8145',False,2,2); s.px(2,9,'#ff8145',False,2,2); M[f'rapt_{f}']=s.rim().img()
# ---------- the egg in its cradle ----------
s=Spr(61,61,5); y,x=np.mgrid[:61,:61]
egg=((x+.5-30.5)/17)**2+((y+.5-27)/np.where(y<27,24,19))**2<=1; s.part(egg,'gold',base=2.9,lift=2.6)
for r in range(6):
    for c in range(-3,4):
        cx,cy=30.5+c*8+(r%2)*4,7+r*7; q=np.hypot(x+.5-cx,(y+.5-cy)); m=egg&(q<4.6)&(q>3.3)&(y+.5>cy); s.a[m,:3]=hx('#ae6a10')
        d=egg&(q<1.3); s.a[d,:3]=hx('#fff3ae')
s.P([(0,44),(16,42),(25,34),(29,38),(24,52),(14,58),(0,59)],'black',panels=3,greeb=16,base=2.4); s.P([(0,49),(12,48),(17,44),(18,49),(12,54),(0,55)],'orange',panels=2); s.D(30.5,51.5,3.4,'aqua',base=3.2); M['egg']=s.rim().img()
# ---------- portraits, 56 x 56 ----------
SKIN='#2a1210 #6b3a28 #a8663c #d9955c #f2c39a #ffe6cc'; HAIR='#07060d #15121f #2a2436 #463c56 #6e6280 #a79cb4'; GREY='#1a1c24 #3c404c #6a7080 #9aa2ae #c8ced4 #f2f4f4'
P=lambda t:[hx(c) for c in t.split()]
def base(bg):
    s=Spr(56,56,9); a,b=hx(bg[0]),hx(bg[1])
    for yy in range(56):
        t=yy/55
        for xx in range(56): k=1 if t+((xx+yy)%2)*.12+((xx//2+yy//2)%2)*.06>.62 else 0; s.a[yy,xx]=(*(b if k else a),255)
    return s
def eyes(s,y,dx,col,h=3,w=4,brow=None,c=28):
    for q in(-1,1):
        x=c+q*dx-w//2; s.px(x,y,'#ffffff',False,w,h); s.px(x+(1 if q<0 else 1),y,col,False,2,h); s.px(x,y-1,'#15121f',False,w,1)
        if brow: s.px(x-(q<0),y-3-(brow[1] if q>0 else brow[1]),brow[0],False,w+1,1)
def viko():
    s=base(('#12275c','#2f82cf')); s.P([(0,44),(12,44),(22,49),(26,56),(0,56)],'orange',panels=1); s.P([(0,40),(8,40),(9,48),(0,50)],'white')
    s.P([(0,16),(12,17),(14,28),(12,38),(6,44),(0,45)],P(SKIN),base=3.3,lift=1.5)
    s.P([(0,4),(10,6),(17,13),(19,26),(17,36),(13,36),(14,24),(10,18),(0,16)],'orange',panels=2,base=2.6); s.P([(0,4),(5,5),(5,16),(0,17)],'white',lift=1.4); s.P([(0,17),(5,17),(13,20),(9,24),(6,20),(3,25),(0,20)],P(HAIR),lift=1.4)
    s.D(47-1,29,4.5,'steel',mirror=True); eyes(s,28,6,'#1f4b96',4,4,('#2a2436',0)); s.px(27,34,'#a8663c',False,2,1); s.px(25,38,'#7a2a20',False,6,1); s.px(26,39,'#c25a48',False,4,1); return s.img()
def genzo():
    s=base(('#3c1110','#a9471a')); s.P([(0,46),(14,45),(25,50),(28,56),(0,56)],'teal',panels=2); s.P([(0,42),(9,42),(10,52),(0,54)],'bone')
    s.P([(0,12),(12,14),(15,26),(13,38),(7,46),(0,47)],P(SKIN),base=3.1,lift=1.6); s.P([(0,4),(9,5),(16,11),(18,24),(15,26),(12,16),(0,13)],P(GREY),lift=1.6)
    s.P([(0,35),(4,33),(10,36),(14,30),(15,39),(10,48),(0,52)],P(GREY),lift=1.8,base=3); s.P([(0,8),(15,10),(16,17),(0,16)],'black',greeb=2); s.D(28+7,13,5,'gold',mirror=True); s.D(28+7,13,3.4,'aqua',mirror=True,base=3)
    eyes(s,25,6,'#2a1c18',3,4,('#c8ced4',0)); s.px(27,30,'#a8663c',False,2,3); s.px(25,38,'#7a2a20',False,6,1); s.px(38,30,'#a8663c',False,1,4); return s.img()
def hana():
    s=base(('#0b3340','#4fbcc0')); s.P([(9,14),(20,20),(22,36),(18,48),(12,46)],P('#24060c #5c0f17 #a01f3f #dc4369 #ff81a5 #ffc5da'),lift=1.6); s.P([(0,45),(11,45),(21,50),(24,56),(0,56)],'gold',panels=1); s.P([(0,41),(6,41),(7,49),(0,50)],P(SKIN),base=3)
    s.P([(0,15),(12,16),(14,28),(11,38),(5,44),(0,45)],P(SKIN),base=3.4,lift=1.4); s.P([(0,5),(11,6),(18,14),(18,28),(14,26),(12,19),(4,22),(0,17)],P('#24060c #5c0f17 #a01f3f #dc4369 #ff81a5 #ffc5da'),lift=1.7)
    s.P([(0,8),(14,9),(15,15),(0,14)],'black'); s.D(28+7,11.5,4.6,'steel',mirror=True); s.D(28+7,11.5,3,'orange',mirror=True,base=3.4); eyes(s,27,6,'#437f16',4,4,('#a01f3f',0)); s.px(18,33,'#ff9a80',False,3,1); s.px(35,33,'#ff9a80',False,3,1); s.px(25,38,'#7a2a20',False,6,1); s.px(26,39,'#ffffff',False,4,1); return s.img()
def kuroda():
    s=base(('#120b1c','#3d1230')); s.P([(0,44),(16,38),(27,46),(28,56),(0,56)],'black',panels=3,greeb=10); s.P([(10,40),(18,28),(20,32),(16,46)],'red',lift=1.8)
    s.P([(0,8),(12,12),(15,26),(12,40),(5,48),(0,50)],'steel',panels=3,greeb=6,base=2.8); s.P([(0,2),(6,6),(20,0),(14,12),(16,20),(0,18)],'black',lift=1.8,greeb=4); s.P([(0,3),(3,8),(3,16),(0,18)],'gold',lift=1.4)
    s.P([(0,23),(13,21),(13,28),(0,29)],[hx('#05060c')]*6); s.D(28,26,3.2,'red',base=4.4,outline=False); s.px(27,25,'#fff3ae',False,2,2)
    for i in range(-3,4): s.px(28+i*3-1,35+abs(i)//2,'#05060c',False,1,7)
    return s.img()
def ryu():                                                      # just hatched: big eyes, soft horns, a piece of shell for a hat
    s=base(('#5a2a08','#ffb233')); F=P('#3c1006 #8a2a0c #d9541a #f58a34 #ffb968 #ffe7bd')
    for q in(1,): s.P([(13,22),(25,13),(27,20),(23,24),(26,30),(15,32)],'gold',lift=1.6)
    s.P([(0,56),(16,56),(14,46),(0,44)],F,base=2.9); s.P([(0,56),(8,56),(7,48),(0,47)],'bone',lift=1.4)
    s.P([(0,12),(13,14),(20,24),(20,35),(14,44),(6,48),(0,48)],F,base=3,lift=2.2); s.P([(0,34),(9,34),(12,40),(8,46),(0,47)],'bone',base=3.1,lift=1.6)
    s.P([(0,3),(10,6),(16,14),(17,20),(13,17),(9,21),(5,17),(0,21)],P('#6b4a2a #a88a5a #d9c48c #f5ebc0 #fffbe6 #ffffff'),lift=1.8,base=2.9); s.px(24,9,'#d9b44a',False,3,2); s.px(33,12,'#d9b44a',False,2,2); s.px(18,14,'#d9b44a',False,2,2)
    s.D(28+10,29,6,[hx('#1a0c10')]*6,mirror=True,outline=False); s.D(28+10,29,5,'gold',mirror=True,base=3.4,outline=False)
    for q in(-1,1): x=28+q*10; s.px(x-2,26,'#1a0c10',False,4,7); s.px(x-2,26,'#ffffff',False,2,3); s.px(x+1,31,'#fff3ae',False,1,1)
    s.px(24,37,'#6b3a18',False,2,1); s.px(30,37,'#6b3a18',False,2,1); s.px(23,41,'#7a2a20',False,10,1); s.px(24,42,'#c2564a',False,8,2); s.px(24,42,'#ffffff',False,2,2); s.px(30,42,'#ffffff',False,2,2); s.px(14,35,'#ff8a80',False,4,2); s.px(38,35,'#ff8a80',False,4,2); return s.img()
PORT={'viko':viko,'genzo':genzo,'hana':hana,'kuroda':kuroda,'ryu':ryu}
if __name__=='__main__':
    o=Image.new('RGB',(560,130),(30,34,52)); x=4
    for k in M: o.paste(M[k],(x,4),M[k]); x+=M[k].width+4
    x=4
    for k in PORT: im=PORT[k](); o.paste(im,(x,70),im); x+=60
    o.resize((1680,390),0).save('/home/claude/shot/art.png')
