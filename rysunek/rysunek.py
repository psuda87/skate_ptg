import json,math,sys
from reportlab.pdfgen import canvas
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor as H, white
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
F='/usr/share/fonts/truetype/liberation/LiberationSans-'
pdfmetrics.registerFont(TTFont('R',F+'Regular.ttf'));pdfmetrics.registerFont(TTFont('B',F+'Bold.ttf'))
W=json.load(open('w.json'))
OUT=sys.argv[1]; PW,PH=210,297
A,B_,C_=H('#1d4f91'),H('#0b7a64'),H('#c2500a')   # źródło / zdjęcie lotnicze / szacunek
INK,MUT=H('#22262b'),H('#5d646c')
c=canvas.Canvas(OUT,pagesize=(PW*mm,PH*mm))
c.setTitle('Plac PTG w Katowicach: rysunek orientacyjny z wymiarami'); c.setAuthor('Projekt gry PTG Skate')
def T(x,y,s,sz=9,f='R',col=INK,al='l',rot=0,bg=False):
    c.saveState();c.translate(x*mm,y*mm);c.rotate(rot);w=pdfmetrics.stringWidth(s,f,sz);ox={'l':0,'c':-w/2,'r':-w}[al]
    if bg: c.setFillColor(white);c.setFillAlpha(.88);c.rect(ox-1.5,-sz*.28,w+3,sz*1.12,stroke=0,fill=1);c.setFillAlpha(1)
    c.setFillColor(col);c.setFont(f,sz);c.drawString(ox,0,s);c.restoreState();return w/mm
def L(x1,y1,x2,y2,w=.5,col=INK,dash=None):
    c.saveState();c.setStrokeColor(col);c.setLineWidth(w);c.setLineCap(1)
    if dash:c.setDash(*dash)
    c.line(x1*mm,y1*mm,x2*mm,y2*mm);c.restoreState()
def poly(P,fill=None,stroke=None,w=.4):
    p=c.beginPath();p.moveTo(P[0][0]*mm,P[0][1]*mm)
    for q in P[1:]:p.lineTo(q[0]*mm,q[1]*mm)
    p.close();c.saveState()
    if fill:c.setFillColor(fill)
    if stroke:c.setStrokeColor(stroke);c.setLineWidth(w);c.setLineJoin(1)
    c.drawPath(p,stroke=1 if stroke else 0,fill=1 if fill else 0);c.restoreState()
def dim(x1,y1,x2,y2,s,col=B_,off=0,sz=8,ts=1.2,f='B'):
    """linia wymiarowa przesunięta o off (w lewo od kierunku)"""
    l=math.hypot(x2-x1,y2-y1);dx,dy=(x2-x1)/l,(y2-y1)/l;nx,ny=-dy,dx
    a=(x1+nx*off,y1+ny*off);b=(x2+nx*off,y2+ny*off)
    if abs(off)>.5:
        k=1 if off>0 else -1
        for p,q in((( x1,y1),a),((x2,y2),b)):L(p[0]+nx*k*.5,p[1]+ny*k*.5,q[0]+nx*k*.9,q[1]+ny*k*.9,.25,col)
    L(*a,*b,.5,col)
    for p in(a,b):L(p[0]-(dx+nx)*.8,p[1]-(dy+ny)*.8,p[0]+(dx+nx)*.8,p[1]+(dy+ny)*.8,.9,col)
    r=math.degrees(math.atan2(dy,dx))
    if r>90.1 or r<=-89.9:r+=180
    ux,uy=-math.sin(math.radians(r)),math.cos(math.radians(r))
    T((a[0]+b[0])/2+ux*ts,(a[1]+b[1])/2+uy*ts,s,sz,f,col,'c',r,True)
def tag(x,y,n,r=2.5):
    c.saveState();c.setFillColor(INK);c.setStrokeColor(white);c.setLineWidth(.7);c.circle(x*mm,y*mm,r*mm,fill=1,stroke=1);c.restoreState();T(x,y-1.0,str(n),8,'B',white,'c')
page=[0]
def head(t,sub):
    page[0]+=1
    T(14,281,t,17,'B');T(14,275,sub,9.5,'R',MUT);L(14,271.5,196,271.5,.8)
    T(14,8,'Rysunek orientacyjny. Nie jest to dokumentacja techniczna ani projekt budowlany.',8,'R',MUT);T(196,8,f'{page[0]} / 5',8,'B',MUT,'r')
def legend(x,y,vert=True,gap=62):
    for i,(col,s) in enumerate(((A,'ze źródeł (mapy, prasa)'),(B_,'ze zdjęcia lotniczego'),(C_,'szacunek, do sprawdzenia'))):
        X,Y=(x,y-i*5.2) if vert else (x+i*gap,y)
        c.setFillColor(col);c.rect(X*mm,Y*mm,3.2*mm,3.2*mm,stroke=0,fill=1);T(X+4.8,Y+.4,s,9,'R',INK)
def lvl(h,mat,hid,flat):
    if hid:return H('#4d4a47')
    if mat=='soil':return H('#a9bd86')
    if mat=='wood':return H('#b98f5e')
    if mat=='red':return H('#b5382a')
    if mat=='graffiti':return H('#c9b3cf')
    if mat=='concreteDark':return H('#8f9296')
    if not flat:return H('#d3dbe2')
    return None
def plan(x0,y0,S,u0,v0,u1,v1,grid,names):
    X=lambda u:x0+(u-u0)*S;Y=lambda v:y0+(v-v0)*S
    c.saveState();p=c.beginPath();p.rect(x0*mm,y0*mm,(u1-u0)*S*mm,(v1-v0)*S*mm);c.clipPath(p,stroke=0)
    for q in sorted(W['prisms'],key=lambda q:(q['mx'],q['mat'] in('soil','red'))):
        flat=q['pl'][0]==0==q['pl'][1] and not q['fn'];col=lvl(q['mx'],q['mat'],q['hidden'],flat);h=q['mx']
        if col is None:
            big=max(a[0] for a in q['poly'])-min(a[0] for a in q['poly'])
            wid=min(big,max(a[1] for a in q['poly'])-min(a[1] for a in q['poly']))
            if abs(h)<.01:col=H('#eceff1')
            elif abs(h-.77)<.01:col=H('#e6dfcf')
            elif abs(h-1.15)<.01:col=H('#d9cdb4')
            elif abs(h-.96)<.01:col=H('#dfd6c2')
            else:col=H('#c3c8cd')
        if q['fn']:col=H('#c9d6df')
        P=[(X(a[0]),Y(a[1])) for a in q['poly']]
        ob=q['mat'] in('granite','wood','soil','graffiti','red') or q['hidden'] or q['fn'];poly(P,col,H('#6b7178') if ob else col,.35)
    for a,b in W['edges']:L(X(a[0]),Y(a[1]),X(b[0]),Y(b[1]),.55,H('#4a5057'))
    # fale
    if v1>20:
        for i in range(5):L(X(-19-0+i*4) if i<4 else X(-19),Y(19.2),X(-19+i*4) if i<4 else X(-19),Y(21.2),.4,H('#7f929e'),(1.5,1.5))
    for r in W['rails']:
        a,b=r['a'],r['b'];L(X(a[0]),Y(a[1]),X(b[0]),Y(b[1]),2,white);L(X(a[0]),Y(a[1]),X(b[0]),Y(b[1]),1.3,H('#b3121d'))
    c.restoreState()
    if grid:
        g=grid
        k=math.ceil((u0+34.2)/g)
        while -34.2+k*g<=u1:
            if -34.2+k*g>=u0:L(X(-34.2+k*g),y0,X(-34.2+k*g),Y(v1),.2,H('#9aa3ab'),(1,2));T(X(-34.2+k*g),y0-3.4,f'{k*g}',7.5,'R',MUT,'c')
            k+=1
        k=math.ceil((v0+59)/g)
        while -59+k*g<=v1:
            if -59+k*g>=v0:L(x0,Y(-59+k*g),X(u1),Y(-59+k*g),.2,H('#9aa3ab'),(1,2));T(x0-1.2,Y(-59+k*g)-.9,f'{k*g}',7.5,'R',MUT,'r')
            k+=1
    return X,Y
def north(x,y,r=8):
    a=math.radians(90+8);dx,dy=math.cos(a),math.sin(a);nx,ny=-dy,dx
    poly([(x+dx*r,y+dy*r),(x-dx*r*.6+nx*r*.4,y-dy*r*.6+ny*r*.4),(x-dx*r*.25,y-dy*r*.25),(x-dx*r*.6-nx*r*.4,y-dy*r*.6-ny*r*.4)],INK);T(x+dx*(r+2),y+dy*(r+2)-1,'N',11,'B',INK,'c')
def scalebar(x,y,S,n,step):
    for i in range(n):c.setFillColor(INK if i%2==0 else white);c.setStrokeColor(INK);c.setLineWidth(.5);c.rect((x+i*step*S)*mm,y*mm,step*S*mm,1.6*mm,fill=1,stroke=1)
    for i in range(n+1):T(x+i*step*S,y+2.8,f'{i*step}'+(' m' if i==n else ''),8,'R',INK,'c')

# ── 1. rzut całości, 1:400 ──
head('Plac przy Pomniku Trudu Górniczego, Katowice','Rzut całego placu, skala 1:400 przy druku na A4 w 100%. Numery są opisane na stronie 5.')
S=2.5;X,Y=plan(24,30,S,-41,-60,16,31,10,1)
dim(X(-34.2),Y(30.3),X(14.9),Y(30.3),'ok. 49 m',A,4,10)
dim(X(14.9),Y(-59),X(14.9),Y(30.3),'ok. 89 m',A,-6,10,ts=1)
for u,v,s,col in((-19,-11.6,'± 0,00 m',A),(-15,-36,'+ 0,77 m',A),(4.5,17.6,'+ 1,15 m',A),(8,-37.5,'+ 1,15 m',A)):T(X(u),Y(v),s,10,'B',col,'c',0,True)
T(X(-37.2),Y(-8.2),'wejście',8,'R',MUT,'c')
tg={1:(-21.4,4.5),2:(-27.6,4.4),3:(-27.6,-19.8),4:(-21.2,-20.3),5:(-13.7,0),6:(-6.3,-7.8),7:(-13.75,-15.2),8:(-14.5,-20.6),9:(-29.1,-7.8),10:(-15.5,16),11:(-13,20.3),12:(-1,14),13:(3.4,0.1),14:(7.7,9.5),15:(4.3,5.8),16:(10,21.7-.0),17:(-2.6,-28),18:(-14.4,-31.6),19:(-9.4,-30.4),20:(-23.7,-31.2),21:(-22.9,-34.9),22:(-8.8,-42),23:(.4,-41),24:(8.7,-43.4),25:(9.9,-11.3),26:(-1.4,-7.9),27:(-31.4,4.6)}
tg[16]=(10,21.7);tg[13]=(3.4,.1)
for n,(u,v) in tg.items():tag(X(u),Y(v),n,2.3)
tag(X(3.6),Y(-16),13,2.3);tag(X(7.7),Y(-24),14,2.3)
T(X(6.9),Y(-7.9),'pomnik',8,'B',white,'c')
x=172;north(x+10,250);T(x,232,'Poziomy',10,'B')
for i,(col,s) in enumerate((('#eceff1','plac 0,00'),('#e6dfcf','płd. +0,77'),('#d9cdb4','taras +1,15'),('#d3dbe2','pochyłe'),('#c3c8cd','przeszkody'),('#a9bd86','zieleń'))):
    c.setFillColor(H(col));c.setStrokeColor(MUT);c.setLineWidth(.3);c.rect(x*mm,(225-i*6)*mm,4.5*mm,4*mm,fill=1,stroke=1);T(x+6,226-i*6,s,8.5)
L(x,191,x+4.5,191,1.6,H('#b3121d'));T(x+6,190,'poręcze',8.5)
T(x,178,'Kolor liczby',10,'B')
for i,(col,a,b) in enumerate(((A,'ze źródeł','(mapy, prasa)'),(B_,'ze zdjęcia','lotniczego'),(C_,'szacunek,','do sprawdzenia'))):
    c.setFillColor(col);c.rect(x*mm,(170-i*10)*mm,3.5*mm,3.5*mm,stroke=0,fill=1);T(x+5,170.6-i*10,a,8.5);T(x+5,167-i*10,b,8.5)
scalebar(26,17.5,S,4,5)
T(196,20.5,'Siatka co 10 m, liczona od lewego dolnego rogu placu.',8,'R',MUT,'r')
T(196,16.6,'Obrys: © autorzy OpenStreetMap. Poziomy i zdjęcie lotnicze: Geoportal.',8,'R',MUT,'r')
c.showPage()

# ── 2. przeszkody, 1:200 ──
head('Przeszkody na placu głównym','Skala 1:200 przy druku na A4 w 100%. Wysokości liczone od powierzchni placu.')
legend(14,264.5,False,60)
S=5;X,Y=plan(24,88,S,-34.6,-24,-2.4,9.6,5,1)
def box(u0,v0,u1,v1,sw,sd,h,w='b',d='l',o=3.5,at=None):
    if w=='b':dim(X(u0),Y(v0),X(u1),Y(v0),sw,B_,-o,8.5,ts=-3.3)
    if w=='t':dim(X(u0),Y(v1),X(u1),Y(v1),sw,B_,o,8.5)
    if d=='l':dim(X(u0),Y(v0),X(u0),Y(v1),sd,B_,o,8.5)
    if d=='r':dim(X(u1),Y(v0),X(u1),Y(v1),sd,B_,-o,8.5,ts=-3.3)
    if h:T(X(at[0]),Y(at[1]),'wys. '+h,8.5,'B',C_,'c',0,True)
box(-29.5,2.7,-28.8,6,'0,7','3,3 m','40 cm','b','l',at=(-26.5,2.4));tag(X(-27.6),Y(4.4),2)
box(-29.7,-21.4,-28.9,-18.3,'0,8','3,1 m','40 cm','b','l',at=(-26.6,-21.6));tag(X(-27.7),Y(-19.8),3)
box(-23.2,-22.8,-22.6,-17.7,'0,6','5,1 m','48 cm',None,'r',at=(-19.3,-22.3));tag(X(-24.3),Y(-20.2),4)
box(-15.6,-2.2,-11.8,2.1,'3,8 m','4,3 m','34 cm','b','l',at=(-13.7,-1.2));tag(X(-13.7),Y(.6),5)
box(-7.7,-9.3,-4.9,-6.3,'2,8 m','3,0 m','28 cm','b','l',at=(-6.3,-5.6));tag(X(-6.3),Y(-7.8),6)
box(-15.7,-17.8,-11.8,-13.9,'3,9 m','3,9 m','42 cm','t','r',at=(-13.75,-17));tag(X(-13.75),Y(-15.4),7)
dim(X(-15.6),Y(-19),X(-13.5),Y(-19),'2,1 × 0,7 m',B_,-3.5,8.5,ts=-3.3);T(X(-10.7),Y(-18.9),'wys. 44 cm',8.5,'B',C_,'c',0,True);tag(X(-16.6),Y(-18.65),8)
dim(X(-22.9),Y(2),X(-22.9),Y(7),'5,0 m',B_,-3.5,8.5,ts=-3.3);T(X(-22.9),Y(.8),'wys. 36 cm',8.5,'B',C_,'c',0,True);tag(X(-24.1),Y(5),1)
box(-30.6,-4.9,-27.8,-3.4,'2,8 m','1,5','46 cm','t','r',at=(-22.4,-6.3));box(-30.6,-12,-27.8,-10.6,'2,8 m','1,4','', 'b','r')
dim(X(-28.3),Y(-10.6),X(-28.3),Y(-4.9),'5,7 m',B_,-5,8.5,ts=-3.3);tag(X(-29.1),Y(-7.8),9)
T(X(-22.4),Y(-7.4),'(podesty i poręcze)',8,'R',C_,'c',0,True)
dim(X(-22.9),Y(6.3),X(-15.6),Y(6.3),'7,3 m',B_,0,8.5);L(X(-15.6),Y(2.1),X(-15.6),Y(6.6),.25,B_)
dim(X(-13.7),Y(-13.0),X(-13.7),Y(-3.5),'',B_,0) if 0 else None
north(188,248,6);scalebar(26,74,S,5,2)
T(196,75,'Siatka co 5 m, liczby jak na stronie 1.',8,'R',MUT,'r')
T(14,60,'Jak to poprawiać',11,'B')
for i,s in enumerate(('Napisz numer i to, co się nie zgadza, na przykład „4: wysokość 55 cm” albo „17: jest 5 stopni”.','Najbardziej liczą się pomarańczowe wysokości, bo na zdjęciu z góry ich nie widać i liczyłem je z cieni.','Nie znam daty zdjęcia lotniczego. Jeśli po remoncie z 2022 r. coś doszło lub zniknęło, dopisz to.')):
    T(14,53.5-i*5.6,s,9.3)
c.showPage()

# ── 3. przekroje, 1:60 ──
head('Schody i banki w przekroju','Skala 1:60 przy druku na A4 w 100%. Człowiek na rysunku ma 1,75 m.')
legend(14,264.5,False,60)
K=1000/60
def sec(x,y,n,title,pts,note,extra=None,x1=None):
    tag(x+2.5,y+44.6,n);T(x+7,y+43.4,title,10.5,'B');P=[(x+a*K,y+b*K) for a,b in pts]
    e=P[-1][0];poly([(x,y-5)]+P+[(e,y-5)],H('#d5d9dd'))
    for p,q in zip(P,P[1:]):L(*p,*q,1,INK)
    for i,s in enumerate(note):T(x,y-10.5-i*4.3,s,8.5,'R',INK if i else INK)
    if extra:extra(lambda a:x+a*K,lambda b:y+b*K)
def man(x,y,K,h=1.75):
    k=h*K/1.75;col=H('#8b949c');c.setFillColor(col);c.setStrokeColor(col);c.setLineCap(1)
    c.circle(x*mm,(y+1.62*k)*mm,.13*k*mm,fill=1,stroke=0)
    for a,b,p,q,w in((0,.85,0,1.4,.3),(-.07,.08,-.05,.85,.14),(.09,.08,.05,.85,.14),(-.2,.85,-.14,1.35,.09),(.2,.85,.14,1.35,.09)):L(x+a*k,y+b*k,x+p*k,y+q*k,w*k*mm,col)
def stairs(n,h,t,pre,post):
    r=[(0,0)];xx=pre
    for i in range(n):r+=[(xx,h*i/n),(xx,h*(i+1)/n)];xx+=t
    return r+[(xx-t+post,h)]
LX,RX=14,110
# 18: poręcz
def e18(X,Y):
    a,b=(X(.5),Y(.60)),(X(4.5),Y(1.39))
    poly([(X(.9),Y(0)),(X(.9),Y(1.0)),(X(4.3),Y(1.0)),(X(4.3),Y(.77)),(X(3.48),Y(.77)),(X(.9),Y(0))],None,H('#7d858c'),.6)
    L(*a,*b,2.2,H('#b3121d'))
    for t,gy in((.04,0),(.5,.31),(.96,.77)):
        px=.5+4*t;L(X(px),Y(gy),X(px),Y(.6+.79*t),1.2,H('#b3121d'))
    (dim(X(4.75),Y(.77),X(4.75),Y(1.39),'',C_),T(X(4.82),Y(1.02),'62 cm',8.5,'B',C_));dim(X(.25),Y(0),X(.25),Y(.77),'77 cm',A,0,8.5)
    dim(X(.5),Y(1.39),X(4.5),Y(1.39),'poręcz ok. 4,0 m w rzucie',B_,4,8.5)
sec(LX,212,18,'Schody południowe z poręczą',stairs(5,.77,.62,1.2,1.3),('5 stopni po ok. 15 cm, szerokość schodów 4,4 m.','Szara linia: murek obok (19), 23 cm nad górnym poziomem.'),e18)
def e20(X,Y):
    dim(X(.5),Y(0),X(.5),Y(.77),'77 cm',A,0,8.5);dim(X(3.9),Y(.77),X(3.9),Y(1.19),'42 cm',C_,0,8.5,ts=-3.3);tag(X(3.4),Y(1.19)+4,21)
sec(RX,212,20,'Schodki południowo-zachodnie',[(0,0),(.9,0),(.9,.26),(2,.26),(2,.51),(3.2-.0,.51),(3.2,.77),(3.0+.2,.77),(3.2,.77),(3.2,1.19),(3.7,1.19),(3.7,.77),(5,.77)] if 0 else [(0,0),(.7,0),(.7,.26),(1.8,.26),(1.8,.51),(3.0,.51),(3.0,.77),(3.5,.77),(3.5,1.19),(4.3,1.19),(4.3,.77),(5.1,.77)],('3 stopnie po ok. 26 cm, szerokość 5,5 m.','Murek 21 stoi 0,5 m za schodkami: 3,8 × 0,8 m.'),lambda X,Y:(dim(X(.35),Y(0),X(.35),Y(.77),'77 cm',A,0,8.5),dim(X(4.5),Y(.77),X(4.5),Y(1.19),'',C_),T(X(4.6),Y(.92),'42 cm',8.5,'B',C_),tag(X(3.9),Y(1.19)+4,21)))
def e12(X,Y):
    dim(X(.5),Y(0),X(.5),Y(1.15),'1,15 m',A,0,8.5);dim(X(1.2),Y(.2875),X(2.0),Y(.2875),'80 cm',B_,2.5,8);man(X(4.7),Y(1.15),K)
sec(LX,143,12,'Schody północno-wschodnie',stairs(4,1.15,.8,1.2,1.4),('4 stopnie po ok. 29 cm, głębokość ok. 80 cm.','Wysokie jak siedziska, więc stopni może być więcej.'),e12)
def e17(X,Y):
    dim(X(.5),Y(0),X(.5),Y(1.15),'1,15 m',A,0,8.5);dim(X(1.2),Y(.383),X(2.0),Y(.383),'80 cm',B_,2.5,8);man(X(4.75),Y(1.15),K)
sec(RX,143,17,'Schody południowo-wschodnie',[(0,0),(1.2,0),(1.2,.383),(2,.383),(2,.767),(3,.767),(3,1.15),(5.1,1.15)],('3 stopnie po ok. 38 cm.','Też wysokie, tu najłatwiej o pomyłkę w liczbie stopni.'),e17)
def e10(X,Y):
    dim(X(3.7),Y(0),X(3.7),Y(1.15),'1,15 m',A,0,8.5);L(X(3.0),Y(0),X(3.95),Y(0),.25,A);dim(X(1),Y(0),X(3),Y(0),'2,0 m',B_,-3,8.5,ts=1);T(X(1.75),Y(.12),'ok. 30°',8.5,'B',C_,'l')
sec(LX,74,10,'Bank północny',[(0,0),(1,0),(3,1.15),(5.1,1.15)],('Długość ok. 25 m. Za nim fale (11): 16 × 2 m,','cztery garby po ok. 42 cm.'),e10)
def e22(X,Y):
    dim(X(.8),Y(.77),X(.8),Y(1.15),'',A);T(X(.72),Y(1.03),'38 cm',8.5,'B',A,'r');L(X(.6),Y(1.15),X(1.7),Y(1.15),.25,A,(1,1));dim(X(1.2),Y(.96),X(1.65),Y(.96),'45 cm',B_,4,8);T(X(.05),Y(.77)-4,'+0,77',8.5,'B',A);T(X(4.0),Y(1.15)+1.2,'+1,15',8.5,'B',A)
sec(RX,74,22,'Podest południowy (arena)',[(0,.77),(1.2,.77),(1.2,.96),(1.65,.96),(1.65,1.15),(5.1,1.15)],('2 stopnie po ok. 19 cm, po łuku.','Na podeście: skośny murek (23) i litery PTG (24).'),e22)
T(14,42,'Skąd te liczby',11,'B')
for i,s in enumerate(('Różnice poziomów (0,77 m i 1,15 m) są z danych Geoportalu. Liczba stopni jest szacunkowa,','a wysokość jednego stopnia to różnica poziomów podzielona przez tę liczbę. Jeśli podasz mi','prawdziwą liczbę stopni, wysokość stopnia wyjdzie od razu.')):T(14,36-i*4.8,s,9.3)
c.showPage()

# ── 4. pomnik, 1:150 ──
head('Pomnik Trudu Górniczego','Skala 1:150 przy druku na A4 w 100%. Kształt uproszczony, rzeźby tylko zaznaczone.')
legend(14,264.5,False,60)
K=1000/150;y0=106;ST=H('#cfcac2');DK=H('#2b2b2b');BR=H('#6d7f73');GR=H('#dcdfe1');ED=H('#4a4f55');b=1.58
def mk(ox):return (lambda a:ox+a*K),(lambda h:y0+h*K)
def R(X,Y,a0,h0,a1,h1,f,w=.5):poly([(X(a0),Y(h0)),(X(a1),Y(h0)),(X(a1),Y(h1)),(X(a0),Y(h1))],f,ED,w)
# przód: a = położenie w poprzek, 0 = oś
X,Y=mk(50);L(17,y0,90,y0,1)
for i,h in enumerate((.17,.34,.51)):R(X,Y,-4.45,h-.17,4.45,h,GR)
R(X,Y,-4.6,.51,4.6,.98,H('#c9cdd0'));R(X,Y,-3.5,.98,3.5,b,H('#d5d8da'))
poly([(X(-.4),Y(b)),(X(.4),Y(b)),(X(.3),Y(b+16.4)),(X(-.3),Y(b+16.4))],DK)
for s in(-1,1):poly([(X(s*(1.28-.975)),Y(b)),(X(s*(1.28+.975)),Y(b)),(X(s*(.794+.575)),Y(b+16.6)),(X(s*(.794-.575)),Y(b+16.6))],ST,ED,.6)
R(X,Y,-1.15,b+16.05,1.15,b+18.4,H('#fbfaf6'),.7)
T(X(0),Y(b+17.45),'orzeł',7.5,'R',INK,'c');T(X(0),Y(b+16.35),'1986',7.5,'B',INK,'c')
R(X,Y,-1.3,b,1.3,b+2.2,H('#bdb8b0'))
def miner(px,py,k):
    L(px,py+.2*k,px,py+1.35*k,.5*k*mm,BR);c.setFillColor(BR);c.circle(px*mm,(py+1.95*k)*mm,.2*k*mm,fill=1,stroke=0)
for a in(-.85,-.28,.28,.85):miner(X(a),Y(b+2.25),K*1.25)
T(X(0),y0-13,'Przód, widok z placu (od zachodu)',10,'B',INK,'c')
dim(X(-4.6),Y(0),X(-4.6),Y(20),'20 m',A,4,11)
dim(X(1.15),Y(b+18.4),X(-1.15),Y(b+18.4),'2,3 m',C_,-3,8.5)
dim(X(-2.26),Y(b),X(2.26),Y(b),'',C_,0) if 0 else None
T(X(2.4),Y(b+1.9),'u dołu 4,5 m',8.5,'B',C_);T(X(1.7),Y(b+15.2),'u góry 2,7 m',8.5,'B',C_)
T(X(1.6),Y(b+3.6),'górnicy',8.5,'R',INK) if 0 else None
L(X(1.1),Y(b+3.6),X(2.7),Y(b+5.2),.4,INK);T(X(2.8),Y(b+5.1),'górnicy na cokole',8.5);T(X(2.8),Y(b+5.1)-3.8,'cokół 2,6 × 2,2 m',8.5,'B',C_)
dim(X(-4.6),Y(0),X(4.6),Y(0),'9,2 m',B_,-5,8.5,ts=-3.5)
man(X(5.4),Y(0),K);T(X(5.4),Y(2.1),'1,75 m',8,'R',MUT,'c')
# bok: a = u, widok z południa
ox=97+2.8*K;X,Y=mk(ox);L(95,y0,193,y0,1)
for e,h in((-2.8,.17),(-1.6,.34),(-.4,.51)):R(X,Y,e,h-.17,1.2,h,GR)
R(X,Y,1.2,0,11,.98,H('#c9cdd0'));R(X,Y,2.9,.98,10.5,b,H('#d5d8da'))
R(X,Y,3.15,b,4.85,b+2.2,H('#bdb8b0'))
poly([(X(5),Y(b)),(X(9),Y(b)),(X(8.15),Y(b+16.6)),(X(5.85),Y(b+16.6))],ST,ED,.6)
for a in(3.6,4.25):miner(X(a),Y(b+2.25),K*1.25)
R(X,Y,5.7,b+2.25,9.0,b+5.15,BR)
T(X(7.35),Y(b+3.6),'płasko-',7.5,'R',white,'c');T(X(7.35),Y(b+3.6)-3,'rzeźba',7.5,'R',white,'c')
poly([(X(7+p),Y(b+16.55+q)) for p,q in((-1.5,-.5),(-1.5,1.85),(1,1.85),(2.1,1.25),(1.3,0),(-1,0),(-1,-.5))],H('#fbfaf6'),ED,.7)
T(X(4.5),y0-13,'Bok, widok od południa',10,'B',INK,'c')
T(X(9.2),Y(b+1),'u dołu 4,0 m',8.5,'B',C_);T(X(8.5),Y(b+14.6),'u góry 2,3 m',8.5,'B',C_);T(X(9.3),Y(b+3.7),'3,3 × 2,9 m',8.5,'B',C_)
dim(X(1.2),Y(0),X(11),Y(0),'9,8 m',B_,-5,8.5,ts=-3.5);dim(X(-2.8),Y(0),X(1.2),Y(0),'4,0 m',B_,-5,8.5,ts=-3.5)
T(X(-2.9),Y(.98)+1.6,'3 × 17 cm',8.5,'B',C_)
tag(X(-1.6),Y(3.0),26);tag(X(2.0),Y(3.0),25)
T(14,78,'Cokół i stopnie',11,'B')
rows=(('Trzy szerokie stopnie od strony placu: po ok. 17 cm, szerokość ok. 8,9 m, głębokość ok. 1,2 m każdy.'),('Dolna płyta pod pomnikiem: 9,8 × 9,2 m, góra ok. 0,98 m nad placem.'),('Górna płyta: 7,6 × 7,0 m, góra ok. 1,58 m nad placem.'),('20 m podaje „Dziennik Zachodni”. Nie wiadomo, czy z cokołem, więc tutaj liczę od poziomu placu.'),('Szerokości pylonów, cokołu górników i płaskorzeźby są ocenione na oko ze zdjęcia.'))
for i,s in enumerate(rows):T(14,71.5-i*5.6,s,9.3)
c.showPage()

# ── 5. lista ──
head('Lista elementów','Numery jak na rzucie. Ostatnia kolumna jest na Twoje poprawki.')
legend(14,264.5,False,60)
rows=[(1,'Płaska poręcz','5,0 m','36 cm'),(2,'Murek przy zachodniej krawędzi, północny','0,7 × 3,3 m','40 cm'),(3,'Murek przy zachodniej krawędzi, południowy','0,8 × 3,1 m','40 cm'),(4,'Murek na płytach','0,6 × 5,1 m','48 cm'),(5,'Manual pad, większy','3,8 × 4,3 m','34 cm'),(6,'Manual pad, niższy','2,8 × 3,0 m','28 cm'),(7,'Klomb','3,9 × 3,9 m','42 cm'),(8,'Drewniana ławka przy klombie','2,1 × 0,7 m','44 cm'),(9,'Dwa podesty i dwie poręcze przy wejściu','2,8 × 1,5 m, poręcze 5,7 m','46 cm'),(10,'Bank północny','25 × 2,0 m','1,15 m*'),(11,'Fale za bankiem','16 × 2,0 m','42 cm'),(12,'Schody północno-wschodnie, łukowe','stopnie co 0,8 m','4 × 29 cm'),(13,'Zjazdy z tarasu po obu stronach pomnika','5,2 × 6,9 i 5,7 × 7,4 m','1,15 m*'),(14,'Zieleńce na tarasie','5,0 × 12,7 i 5,0 × 12,9 m','42 cm'),(15,'Banki z graffiti przy zieleńcach','10 i 11 m długości','42 cm'),(16,'Okrągły podest','średnica 4,2 m','24 cm'),(17,'Schody południowo-wschodnie, narożne','stopnie co 0,8–1,0 m','3 × 38 cm'),(18,'Schody południowe z poręczą','szer. 4,4 m, poręcz 4,0 m','5 × 15, poręcz 62 cm'),(19,'Murki przy schodach (3 sztuki)','0,4 × 3,4 m','23 cm nad górą'),(20,'Schodki południowo-zachodnie','szer. 5,5 m','3 × 26 cm'),(21,'Murek nad schodkami','3,8 × 0,8 m','42 cm'),(22,'Podest południowy (arena)','stopnie co 0,45 m','2 × 19 cm'),(23,'Skośny murek na arenie','3,4 × 0,8 m','42 cm'),(24,'Litery PTG','ok. 1,7 m każda','45 cm'),(25,'Pomnik z cokołem','płyta 9,8 × 9,2 m','20 m**'),(26,'Stopnie przed pomnikiem','szer. 8,9 m','3 × 17 cm'),(27,'Murki i ławki na krawędzi placu','grubość ok. 0,4 m','ok. 45 cm')]
yy=256;cx=(14,22,89,133,166)
for x,s in zip(cx,('Nr','Element','Wymiar w rzucie','Wysokość','Poprawka')):T(x,yy,s,9,'B',MUT)
L(14,yy-2.2,196,yy-2.2,.8);h=7.6
for i,(n,a,w,z) in enumerate(rows):
    y=yy-8-i*h
    T(14,y,str(n),9.5,'B');T(22,y,a,9);T(89,y,w,8.8,'B',B_);T(133,y,z,8.8,'B',A if '*' in z else C_);L(14,y-2.5,196,y-2.5,.25,H('#b8bec4'))
y=yy-8-27*h+1
T(14,y,'* Różnica poziomów z Geoportalu.   ** Według „Dziennika Zachodniego”, punkt odniesienia nieznany.',8.3,'R',MUT)
T(14,y-5,'Źródła: obrys OpenStreetMap (© autorzy OpenStreetMap, ODbL), poziomy i zdjęcie lotnicze Geoportal (GUGiK), zdjęcie pomnika:',8.3,'R',MUT)
T(14,y-9.2,'Marek Mróz, Wikimedia Commons, CC BY-SA 4.0. Zdjęcie lotnicze i zdjęcie pomnika mogą być sprzed remontu z 2022 r.',8.3,'R',MUT)
T(14,y-14.2,'Na miejscu nic nie było mierzone. Wszystkie liczby pochodzą z map, zdjęć i szacunków.',8.3,'B',INK)
c.save()
