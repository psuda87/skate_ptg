"""Prostuje i czyści grafiki desek ze zdjęć: wynik to assets/deck_*.jpg (2048x512).
Zapis pracy jednorazowej: wejściem są wycinki zdjęć powiększone czterokrotnie (/tmp/sr/*4.rgb), których nie ma w repozytorium.
Użyte argumenty: python3 tools/decks.py -31 745 0 1870"""
import os; A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets')
import cv2,numpy as np,os,sys
S=4; R='/tmp/sr/'
# lewa krawędź (x u góry, x u dołu), prawa, góra, dół; w pikselach wycinka
Q={'moon':(186,660,(16,14),(172,171),14,647),'wood':(184,668,(14,14),(167,167),14,654),'mask':(190,675,(15,17),(173,172),16,662),'mre2':(210,706,(14,23),(188,191),14,688),'tiger':(194,626,(16,14),(178,176),14,673),'mre':(190,679,(14,9),(174,179),24,656)}
ov=[]
for n,(w,h,l,r,t,b) in Q.items():
    f=R+n+'4.rgb'
    if not os.path.exists(f): continue
    i=np.fromfile(f,np.uint8).reshape(h*S,w*S,3)
    if b>h: i=np.vstack([i,np.repeat(i[-3:-2],(b-h+2)*S,0)])
    src=np.float32([(l[0],t),(r[0],t),(r[1],b),(l[1],b)])*S; src+=np.float32([(7,8),(-7,8),(-7,-8),(7,-8)])
    o=i.copy(); cv2.polylines(o,[src.astype(int)],True,(255,0,255),3); ov.append(cv2.resize(o,(w*2,int(o.shape[0]/2)))[:1400])
    M=cv2.getPerspectiveTransform(src,np.float32([(0,0),(512,0),(512,2048),(0,2048)])); d=cv2.warpPerspective(i,M,(512,2048),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE); np.save(f'/tmp/snd/r_{n}.npy',d)
H=1400; cv2.imwrite('/tmp/snd/ov.jpg',cv2.cvtColor(np.hstack([np.vstack([x,np.zeros((H-len(x),x.shape[1],3),np.uint8)]) for x in ov]),cv2.COLOR_RGB2BGR))
# ── poprawki ──
def smooth(a,k): return cv2.GaussianBlur(a,(0,0),k)
D={}
n='mre'; w,h=190,679; i=np.fromfile(R+'mre4.rgb',np.uint8).reshape(h*S,w*S,3); src=np.float32([(16,13),(178,13),(178,672),(11.5,672)])*S+np.float32([(7,8),(-7,8),(-7,-8),(7,-8)])
D['mre']=cv2.warpPerspective(i,cv2.getPerspectiveTransform(src,np.float32([(0,0),(512,0),(512,2048),(0,2048)])),(512,2048),borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
for n in['moon','wood','mask','mre2','tiger']: D[n]=np.load(f'/tmp/snd/r_{n}.npy').astype(np.float32)
# kształt blatu w teksturze: poza nim powtarza się najbliższy kolor z wiersza
Y,X=np.mgrid[0:2048,0:512].astype(np.float32); ry=300.; e=np.where(Y<ry,(ry-Y)/ry,np.where(Y>2048-ry,(Y-2048+ry)/ry,0)); half=256*np.sqrt(np.clip(1-e*e,0,1)); inside=np.abs(X-255.5)<np.maximum(half-9,2)
def rim(a):
    o=a.copy()
    for y in list(range(0,310))+list(range(1738,2048)):
        xs=np.where(inside[y])[0]; x0,x1=xs[0],xs[-1]; o[y,:x0]=a[y,x0]; o[y,x1+1:]=a[y,x1]
    return o
for k in D: D[k]=rim(D[k])
def flat(a,y0,y1,tgt,feather=60,k=40):   # wyrównuje odblask na ciemnym tle do jednego koloru, zostawia rysunek i gwiazdy
    z=a[y0:y1].copy(); bg=np.stack([cv2.medianBlur(z[...,c].astype(np.uint8),61) for c in range(3)],-1).astype(np.float32); bg=smooth(bg,k); f=z-bg+np.float32(tgt); m=np.ones(y1-y0,np.float32); 
    if y0>0: m[:feather]=np.linspace(0,1,feather)
    if y1<2048: m[-feather:]=np.linspace(1,0,feather)
    a[y0:y1]=z+(f-z)*m[:,None,None]
print('moon ciemny',np.median(D['moon'][360:560,250:480],(0,1)),'mask',np.median(D['mask'][380:520],(0,1)),np.median(D['mask'][1350:1450,60:300],(0,1)))
flat(D['moon'],0,335,np.median(D['moon'][360:560,250:480],(0,1)),30)
flat(D['mask'],0,520,(62,64,70),160)
m=D['mask']; ys0,ys1,xs0,xs1=1440,1725,80,372; up=smooth(m[ys0-40:ys0-20],8).mean((0,1)); dn=np.median(m[1690:1725,20:70],(0,1)); t=np.linspace(0,1,ys1-ys0)[:,None,None]; fill=up*(1-t)+dn*t; mk=np.zeros((2048,512),np.float32); mk[ys0+25:ys1-20,xs0+25:xs1-25]=1; mk=smooth(mk,10)[...,None]; mk=np.maximum(mk,smooth(np.pad(np.ones((80,75),np.float32),((1690,278),(85,352))),10)[...,None]); full=m.copy(); full[ys0:ys1]=fill; full[ys1:1800]=dn; D['mask']=m*(1-mk)+full*mk
# woodlogo: jasny odblask u góry i szary na granacie u dołu
q=D['wood']; lum=q.mean(-1); ref=np.median(q[560:900][lum[560:900]>150],0)
for y in range(0,560):
    v=q[y][lum[y]>150]; 
    if len(v)>40: g=ref/np.median(v,0); kk=1 if y<480 else (560-y)/80; dk=lum[y]>95; L=q[y]; ch=(L.max(-1)-L.min(-1)); logo=(L.min(-1)>228)&(y>330); L[dk&~logo]*=(1+(g-1)*kk)
q[1700:2048]=np.where((q[1700:2048].max(-1)<105)[...,None],np.minimum(q[1700:2048],np.float32([30,32,46])+.25*np.clip(q[1700:2048]-60,0,60)),q[1700:2048])
# Mr. E 2: końce z odblaskiem zastępuje ten sam rysunek z czystej wersji, granat zamieniony na czerń
c=D['mre']; z=D['mre2']; navy=np.median(c[1500:1600,60:200],(0,1)); blk=np.median(z[1500:1600,60:200],(0,1)); r1=np.median(c[520:600,60:160],(0,1)); r2=np.median(z[520:600,60:160],(0,1)); print('kolory',navy,blk,r1,r2)
tn=np.clip((c[...,2]-c[...,0])/(navy[2]-navy[0]),0,1)[...,None]; tr=np.clip((c[...,0]-c[...,2])/(r1[0]-r1[2]),0,1)[...,None]; c2=c+tn*(np.float32([27,26,32])-navy)+tr*(r2-r1); np.save('/tmp/snd/c2.npy',c2)
def shift(a,d): return cv2.warpAffine(a,np.float32([[1,0,0],[0,1,d]]),(512,2048),borderMode=cv2.BORDER_REPLICATE)
if len(sys.argv)>4:
    d1,k1,d2,k2=map(float,sys.argv[1:5]); s=.915
    a1=smooth((Y+s*X<k1).astype(np.float32),3)[...,None]; a2=smooth((Y+s*X>k2).astype(np.float32),3)[...,None]; z=z*(1-a1)+shift(c2,d1)*a1; z=z*(1-a2)+cv2.warpAffine(c2,np.float32([[1,0,0],[0,.9,1641-.9*1552]]),(512,2048),flags=cv2.INTER_AREA,borderMode=cv2.BORDER_REPLICATE)*a2; z[1395:1530,372:]=np.where((np.mgrid[1395:1530,372:512][0]+s*np.mgrid[1395:1530,372:512][1]>k2-6)[...,None],np.float32([27,26,32]),z[1395:1530,372:]); D['mre2']=z
g=D['tiger']; g[1862:]=cv2.GaussianBlur(g[1862:],(0,0),9,sigmaY=1)
for k in D: np.save(f'/tmp/snd/f_{k}.npy',np.clip(D[k],0,255).astype(np.uint8))
o=np.hstack([np.clip(D[n],0,255).astype(np.uint8) for n in['moon','wood','mask','mre2','tiger','mre']]+[np.clip(c2,0,255).astype(np.uint8)]); cv2.imwrite('/tmp/snd/rects.jpg',cv2.cvtColor(cv2.resize(o,None,fx=.55,fy=.55,interpolation=cv2.INTER_AREA),cv2.COLOR_RGB2BGR))
D['mre2'][:]=rim(D['mre2'])
Y,X=np.mgrid[0:2048,0:512]; t=Y+.915*X; z=D['mre2']
q=(t>1660)&(t<1868)&(Y>1480)&(z.min(2)>48); q=cv2.dilate(q.astype(np.uint8),np.ones((5,5),np.uint8))>0; q&=(t>1655)&(t<1872); z[q]=(27,26,32)
z=D['mask']
for x0,x1,y0,y1 in((120,192,1680,1762),(120,300,1680,1708)):
    f=np.linspace(0,1,y1-y0)[:,None,None]; z[y0:y1,x0:x1]=z[y0-6:y0,x0:x1].mean(0)*(1-f)+(z[y1:y1+4,x0:x1].mean(0) if x1<200 else z[y0-6:y0,x0:x1].mean(0))*f
O=['moon','wood','mask','mre','mre2','tiger']
for n in O: a=np.clip(rim(D[n]),0,255).astype(np.uint8); cv2.imwrite(f'{A}/deck_{n}.jpg',cv2.cvtColor(np.rot90(a).copy(),cv2.COLOR_RGB2BGR),[cv2.IMWRITE_JPEG_QUALITY,82])
o=np.hstack([np.where(inside[...,None],np.clip(D[n],0,255),40).astype(np.uint8) for n in O]); cv2.imwrite('/tmp/snd/rects.jpg',cv2.cvtColor(cv2.resize(o,None,fx=.6,fy=.6,interpolation=cv2.INTER_AREA),cv2.COLOR_RGB2BGR))
