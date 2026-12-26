"""Składa tekstury gry z darmowych skanów CC0 (Poly Haven, ambientCG, cgbookcase, MakeHuman) i EZ-Tree (MIT).
Użycie: python3 tools/assets.py  (źródła: /tmp/pk oraz sklonowane repozytoria, patrz README w assets/)"""
import numpy as np,sys,os
from PIL import Image,ImageFilter
sys.path.insert(0,'/tmp/pk')
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets')+'/'
RAW='/tmp/pk/raw/'; JP='/home/user/petroulacl/fps-buildings-env-kit/environment/ground-textures/ambientcg/'; EZ='/tmp/pk/x_dgreenheck-ez-tree-1.1.0/package/src/lib/assets/'; MH='/tmp/pk/x_ara3d-data-1.4.0/package/assets/textures/'
rng=np.random.default_rng(5); want=sys.argv[1:]
def raw(n): b=open(RAW+n+'.rgba','rb').read(); w,h=np.frombuffer(b[:8],'<u4'); return np.frombuffer(b[8:],np.uint8).reshape(h,w,4)[...,:3]
def rs(a,s): s=(s,s) if isinstance(s,int) else s; return np.asarray(Image.fromarray(a.astype('u1')).resize(s,Image.LANCZOS)).astype(np.float32)
def j2(n,k,s): return rs(np.asarray(Image.open(f'{JP}{n}_2K-JPG/{n}_2K-JPG_{k}.jpg').convert('RGB')),s)
def save(n,a,q=80,ss=2): im=Image.fromarray(np.clip(a,0,255).astype('u1')); im.save(OUT+n+'.jpg',quality=q,subsampling=ss,optimize=True)
def sat(a,k): g=a.mean(-1,keepdims=True); return g+(a-g)*k
def level(a,m,c=1): return (a-a.mean((0,1)))*c+np.array(m)
def pack(n,r): return np.dstack([n[...,0],n[...,1],r if r.ndim==2 else r[...,0]])
def blur(a,r):  # rozmycie z zawijaniem
    s=a.shape[0]; f=np.fft.fftfreq(s)[:,None]**2+np.fft.rfftfreq(s)[None]**2; return np.fft.irfft2(np.fft.rfft2(a)*np.exp(-2*(np.pi*r)**2*f),s=a.shape).astype(np.float32)
def fbm(s,r0=128,o=5):
    t=np.zeros((s,s),np.float32); k=1
    for i in range(o): n=blur(rng.standard_normal((s,s)).astype(np.float32),r0/2**i); t+=k*n/n.std(); k*=.6
    return t/t.std()
def nfromh(h,k): dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; l=np.sqrt(dx*dx+dy*dy+1); return np.dstack([-dx/l,dy/l])*127.5+127.5
def tile2(a,s):  # powiel 2x2 z obrotami, bez widocznego powtórzenia skali
    return np.tile(a,(2,2,1)) if s==a.shape[0]*2 else a
do=lambda n:not want or n in want
G=raw('Granite002A_c').astype(np.float32).mean(-1)
def spots(S,r,cut,k,seed):  # plamki ziaren: próg na szumie dwóch skal, wynik 0..1
    g=np.random.default_rng(seed); n=blur(g.standard_normal((S,S)).astype(np.float32),r); m=blur(g.standard_normal((S,S)).astype(np.float32),r*4.5); n=n/n.std()+.45*m/m.std(); return 1/(1+np.exp(-(n-cut)*k))
if do('tile'):   # sam kamień, 1,2 m na powtórzenie; podział na płyty, fugi i odcienie rysuje shader (Gfx.patch, opcja floor)
    S=1024; g=rs(raw('Granite002A_c'),1024).mean(-1); g=(g-g.mean())/g.std()
    # drobnoziarnisty, jasnoszary: główny plac
    d=spots(S,1.7,.75,2.4,1); l=spots(S,2.6,.7,2.2,2); C=np.full((S,S,3),1.,np.float32)*np.array([158,158,157.]); C+=(d*-30+l*17)[...,None]+g[...,None]*5+fbm(S,60)[...,None]*2.2; save('tile_c',C,84)
    save('tile_n',pack(nfromh(l*.5-d*.8+g*.12,.55),np.clip(116+d*26+g*5,60,240)),84,0)
if do('plate'):  # gruby granit przy pomniku: jasne tło, skupiska granatowoszarych i kremowych ziaren
    S=1024; d=spots(S,2.5,.12,3.4,3); k=spots(S,1.5,1.15,4,4); l=spots(S,3.1,.95,3,5); t=lambda a:a[...,None]
    C=np.full((S,S,3),1.,np.float32)*np.array([170,171,168.]); C=C*(1-t(d))+np.array([96,101,110.])*t(d); C=C*(1-t(l)*.6)+np.array([190,187,176.])*t(l)*.6; C=C*(1-t(k)*.75)+np.array([58,62,70.])*t(k)*.75; C+=fbm(S,70)[...,None]*3; save('plate_c',C,84)
if do('conc'):
    c=j2('Concrete012','Color',1024); c=level(sat(c,.45),(170,166,158),1.0); m=fbm(1024,90); c+=np.minimum(m,0)[...,None]*8; save('conc_c',c,82); n=j2('Concrete012','NormalGL',1024); r=j2('Concrete012','Roughness',1024); save('conc_n',pack(n,np.clip(level(r[...,0:1],(190,),1)[...,0],120,250)),84,0)
if do('wall'):   # boki murków: smugi zacieków, od dołu ciemniejsze (v=1 to góra)
    c=rs(raw('Concrete031_c'),1024); c=level(sat(c,.5),(150,147,141),1.15); m=fbm(1024,40); st=np.tile(blur(rng.standard_normal((1024,1024)).astype(np.float32),2).mean(0),(1024,1)); st=(st-st.mean())/st.std(); c+=np.minimum(st,0)[...,None]*4+m[...,None]*2.5; save('wall_c',c,80); save('wall_n',pack(rs(raw('Concrete031_n'),1024),np.clip(level(rs(raw('Concrete031_r'),1024)[...,:1],(200,))[...,0],150,250)),82,0)
if do('gran'):   # okładzina murków: bloki granitu 1,2 m, 2,4 m na powtórzenie
    S=1024; g=rs(raw('Granite002A_c'),512).mean(-1); g=np.tile((g-g.mean())/g.std(),(2,2)); C=np.zeros((S,S,3),np.float32); H=g*.04; R=130+g*8
    for j in range(2):
        for i in range(2):
            a=slice(i*512,(i+1)*512); b=slice(j*512,(j+1)*512); C[a,b]=np.array([150,149,147.])+rng.normal(0,5)
    C+=g[...,None]*11; x=np.arange(S)%512; k=np.exp(-np.minimum(x,511-x)/1.6); C*=1-.55*k[None,:,None]; H=H-2*k[None]; m=fbm(S,60); C+=np.minimum(m,.3)[...,None]*np.array([6,6.3,7]); save('gran_c',C,80); save('gran_n',pack(nfromh(H,.9),np.clip(R-m*14,70,240)),82,0)
if do('grass'):
    a=j2('Ground037','Color',1024); b=j2('Grass004','Color',1024); m=1/(1+np.exp(-(fbm(1024,80)*2.2+.4)))[...,None]; c=a*(1-m)+b*m*1.15; c=sat(c,.72)*np.array([1.02,.96,.92]); save('grass_c',c,78); save('grass_n',pack(j2('Ground037','NormalGL',1024)*(1-m)+j2('Grass004','NormalGL',1024)*m,np.full((1024,1024),225.)),76,0)
if do('forest'): save('forest_c',rs(raw('leaves_forest_ground_c'),1024)*.92,78); save('forest_n',pack(rs(raw('leaves_forest_ground_n'),1024),rs(raw('leaves_forest_ground_r'),1024)[...,0]),76,0)
if do('asph'):
    c=j2('Asphalt021','Color',1024); m=fbm(1024,120); c=level(sat(c,.4),(92,91,90),.9)+m[...,None]*4; save('asph_c',c,78); save('asph_n',pack(j2('Asphalt021','NormalGL',1024),np.clip(j2('Asphalt021','Roughness',1024)[...,0],150,250)),76,0)
if do('bike'): save('bike_c',sat(raw('PavingStones135_c').astype(np.float32),.75)*np.array([.86,.86,.88]),80); save('bike_n',pack(raw('PavingStones135_n').astype(np.float32),raw('PavingStones135_r')[...,0].astype(np.float32)),80,0)
if do('sett'): save('sett_c',raw('PavingStones046_c').astype(np.float32)*np.array([.92,.88,.82]),80); save('sett_n',pack(raw('PavingStones046_n').astype(np.float32),raw('PavingStones046_r')[...,0].astype(np.float32)),80,0)
if do('wood'): save('wood_c',level(sat(raw('wood_planks_grey_c').astype(np.float32),1.4),(122,104,86),1.5),82); save('wood_n',pack(raw('wood_planks_grey_n').astype(np.float32),raw('wood_planks_grey_r')[...,0].astype(np.float32)),82,0)
if do('plaster'): save('plaster_c',rs(raw('PaintedPlaster017_c'),512),80)
if do('metal'): c=rs(raw('Metal038_c'),512); r=rs(raw('Metal038_r'),512); save('metal_c',level(c,(150,150,150),1.6),80)
if do('stain'):  # R: plamy, G: drobny brud, B: zacieki pionowe
    a=rs(raw('Concrete019_c'),1024).mean(-1); b=rs(raw('concrete_floor_02_c'),1024).mean(-1); c=rs(raw('concrete_wall_006_c'),1024).mean(-1); f=lambda x,k:np.clip((x-blur(x,200))/x.std()*k+128,0,255); save('stain',np.dstack([f(a,46),f(b,46),f(c,50)]),72,0)
if do('bark'): save('bark_c',np.asarray(Image.open(EZ+'bark/oak_color_1k.jpg').convert('RGB').resize((512,1024))),78); save('bark_n',pack(np.asarray(Image.open(EZ+'bark/oak_normal_1k.jpg').convert('RGB').resize((512,1024))).astype(np.float32),np.full((1024,512),235.)),74,0)
def rgba(n,im,q=80): im.save(OUT+n+'.webp',quality=q,alpha_quality=85,method=6)
def bleed(im):  # kolor pod przezroczystością, żeby brzegi liści nie były ciemne
    a=np.asarray(im).astype(np.float32); al=a[...,3:]/255; f=[np.asarray(Image.fromarray((a[...,:3]*al).astype('u1')).filter(ImageFilter.GaussianBlur(9))).astype(np.float32),np.asarray(Image.fromarray((al[...,0]*255).astype('u1')).filter(ImageFilter.GaussianBlur(9))).astype(np.float32)[...,None]/255]; c=f[0]/np.maximum(f[1],.004); c=np.where(f[1]>.01,c,a[...,:3][al[...,0]>.5].mean(0)); a[...,:3]=a[...,:3]*al+c*(1-al); return Image.fromarray(np.clip(a,0,255).astype('u1'),'RGBA')
if do('leaves'):
    for n in('ash','aspen','oak'):
        im=Image.open(EZ+f'leaves/{n}_color.png').convert('RGBA').resize((512,512),Image.LANCZOS); a=np.asarray(im).astype(np.float32); l=a[...,:3]@[.35,.5,.15]; m=a[...,3]>128; l=(l-l[m].mean())/l[m].std()*34+176; br=(a[...,0]>a[...,1]*.98)&(a[...,:3].sum(-1)<230) if n!='aspen' else (a[...,:3].sum(-1)<230); t=np.dstack([l,l,l]); t[br]=a[...,:3][br]*1.1; t=np.dstack([t,a[...,3]]); rgba('leaf_'+n,bleed(Image.fromarray(np.clip(t,0,255).astype('u1'),'RGBA')))
if do('litter'):  # cztery pojedyncze liście
    im=Image.new('RGBA',(512,512))
    for i,n in enumerate(('AutumnLeaf12','AutumnLeaf20','AutumnLeaf08','AutumnLeaf28')):
        c=raw(n+'_c'); o=raw(n+'_o')[...,0]; q=Image.fromarray(np.dstack([c,o]),'RGBA'); s=236/max(q.size); q=q.resize((int(q.width*s),int(q.height*s)),Image.LANCZOS); im.paste(q,(i%2*256+(256-q.width)//2,i//2*256+(256-q.height)//2))
    rgba('litter',bleed(im))
if do('sky'):
    a=np.load('/tmp/pk/kloppenheim_06_puresky.npy'); l=a.sum(2)[:470]; l=blur(np.pad(l,((0,2048-470),(0,0))),30)[:470]; y,x=np.unravel_index(l[:440].argmax(),l[:440].shape); print('słońce: az',x/2048*360,'el',90-y/1024*180); sk=a[:560]; save('sky',(np.clip(sk/4,0,1)**(1/2.4))*255,86,0)
    import base64
    e=a.reshape(64,16,128,16,3).mean((1,3)); e[33:]=0; open(OUT+'env.bin','wb').write(e.astype('<f2').tobytes()); print('env',e[:32].mean((0,1)))
if do('body'):
    sk=Image.open(MH+'skin_young_caucasian_male2.jpg').convert('RGB'); save('skin',np.asarray(sk.resize((1536,1536),Image.LANCZOS)),84)
    c=np.asarray(Image.open(MH+'outfit_male_casualsuit06.jpg').convert('RGB')).astype(np.float32); l=c@[.3,.5,.2]; o=rs(np.asarray(Image.open(MH+'outfit_male_casualsuit06_solid.jpg').convert('RGB')),2048).mean(-1); j=np.zeros((2048,2048),bool); j[880:]=True   # jeansy w skali szarości, barwione w grze
    l=np.where(j,np.clip((l-l[1000:1900,150:700].mean())*1.25+150,0,255),o); save('suit_c',rs(np.dstack([l]*3),1536),84); save('suit_n',rs(np.asarray(Image.open(MH+'outfit_male_casualsuit06_normal.jpg').convert('RGB')),1536),84,0)
    for n in('eyebrows_eyebrow001','eyelashes_eyelashes01'): im=Image.open(MH+n+'.png').convert('RGBA'); print(n,im.size); rgba(n.split('_')[0],im.resize((256,256),Image.LANCZOS))
    rgba('eye',Image.open(MH+'eyes_brown.png').convert('RGBA').resize((256,256),Image.LANCZOS)); c=raw('cotton_jersey_n'); save('knit_n',rs(c,512),84,0)
