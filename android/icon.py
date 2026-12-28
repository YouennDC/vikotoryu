import sys; sys.path.insert(0,'/home/claude/art')
from kit import *; import dragons
n=108; y,x=np.mgrid[:n,:n]                                         # one drawn pixel per dp, enlarged without blur
b=ramp_dither(np.clip(1-y/108+(fbm(x/20,y/8,x*0,7,3)-.5)*.3,0,1),[hx(c) for c in '#c23a30 #8a2540 #4a1840 #1c0c22 #0a0610'.split()],.8)
q=np.hypot(x-54+.5,y-54+.5); sun=(q<31)&~(((y-26)%8<np.clip((y-46)/7,0,5))&(y>48)); c=ramp_dither(np.clip((y-22)/64,0,1),[hx(c) for c in '#fff3ae #ffd24a #ffa02e #f0602a #d92a2a'.split()],.6); b[sun]=c[sun]
B=Image.fromarray(b).convert('RGBA'); h=dragons.head('fire'); h=h.crop(h.getbbox()); F=Image.new('RGBA',(n,n)); F.paste(h,((n-h.width)//2+1,(n-h.height)//2+3),h)
R_='/home/claude/apk/res/'; B.resize((432,432),0).save(R_+'mipmap-xxxhdpi/ic_back.png'); F.resize((432,432),0).save(R_+'mipmap-xxxhdpi/ic_front.png')
A=Image.alpha_composite(B,F); A.crop((18,18,90,90)).resize((192,192),0).save(R_+'mipmap-xxxhdpi/ic_launcher.png'); m=Image.new('L',(432,432)); ImageDraw.Draw(m).ellipse((72,72,360,360),fill=255); p=Image.new('RGB',(432,432),(60,64,72)); p.paste(A.resize((432,432),0).convert('RGB'),(0,0),m); p.crop((60,60,372,372)).save('/home/claude/shot/icon.png')
