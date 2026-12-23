"""Pakuje postacie z avatar.mjs: siatki do src/body.js, tekstury do assets/.
Użycie: python3 pack.py av.json KATALOG_Rocketbox/Assets/Avatars"""
import sys,json,base64,os,numpy as np
from PIL import Image,ImageDraw,ImageFont,ImageFilter
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..'); d=json.load(open(sys.argv[1])); A=sys.argv[2]+'/'
SRC={'flanela':('Professions/Delivery_Male_01','m112'),'koszulka':('Adults/Male_Adult_09','m017'),'bluza':('Adults/Male_Adult_17','m022'),'kaptur':('Adults/Male_Adult_18','m023')}
buf=bytearray()
def put(a):
    while len(buf)%4: buf.append(0)
    o=len(buf); buf.extend(a.tobytes()); return o
o={'names':d['names'],'bones':d['av'][0]['bones'],'eye':d['av'][0]['eye'],'av':[]}
for a in d['av']:
    P={}
    for k,p in a['parts'].items():
        q=np.array(p['p']).reshape(-1,3); u=np.array(p['u']).reshape(-1,2); w=np.array(p['w']).reshape(-1,4); W=np.round(w*255); W[:,0]+=255-W.sum(1); n=np.array(p['nr']).reshape(-1,3); n8=np.zeros((len(n),4),np.int8); n8[:,:3]=np.round(n*127)
        assert u.min()>-.01 and u.max()<1.01,(k,u.min(),u.max()); assert np.abs(q[:,[0,2]]).max()<1
        P[k]=dict(n=p['n'],f=p['f'],p=put(np.round(np.stack([q[:,0]*30000,(q[:,1]-.9)*30000,q[:,2]*30000],1)).astype('<i2')),q=put(n8),u=put(np.round(np.clip(u,0,1)*65535).astype('<u2')),s=put(np.array(p['s'],np.uint8)),w=put(W.astype(np.uint8)),i=put(np.array(p['ix'],'<u2')))
    o['av'].append({'id':a['id'],'parts':P})
open(R+'/src/body.js','w').write('// Siatki postaci z biblioteki Microsoft Rocketbox (licencja MIT), tworzone przez tools/avatar.\nconst Body='+json.dumps(o,separators=(',',':'))+';\nBody.data="'+base64.b64encode(bytes(buf)).decode()+'";\n')
T=lambda s,m,k:Image.open(A+s+'/Textures/'+m+'_'+k+'.tga')
for i,(id,(s,m)) in enumerate((a['id'],SRC[a['id']]) for a in d['av']):
    b=T(s,m,'body_color').convert('RGB')
    if id=='koszulka':   # nadruk ze zdjęcia zastąpiony własnym
        X=b.crop((700,180,1130,560)); pt=b.crop((720,220,1140,600)).transpose(Image.FLIP_TOP_BOTTOM); mk=Image.new('L',pt.size,0); ImageDraw.Draw(mk).rectangle((26,26,pt.size[0]-26,pt.size[1]-26),fill=255); mk=mk.filter(ImageFilter.GaussianBlur(14)); b.paste(pt,(820,1080),mk)
        p2=b.crop((900,250,1160,480)); mk=Image.new('L',p2.size,0); ImageDraw.Draw(mk).rectangle((16,16,244,214),fill=255); b.paste(p2,(1100,1500),mk.filter(ImageFilter.GaussianBlur(8)))
        F=[f for f in('/usr/share/fonts/truetype/dejavu/DejaVuSansCondensed-Bold.ttf','/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf') if os.path.exists(f)][0]
        t=Image.new('L',b.size,0); D=ImageDraw.Draw(t); D.text((1024,1235),'PTG',font=ImageFont.truetype(F,190),fill=255,anchor='mm'); D.text((1024,1350),'PADEREWA KATOWICE',font=ImageFont.truetype(F,31),fill=255,anchor='mm'); a=np.asarray(t,np.float32)[...,None]/255*.86; c=np.asarray(b,np.float32); sh=np.clip(c.mean(2,keepdims=True)/38,.5,1.35); b=Image.fromarray(np.clip(c*(1-a)+np.array([226,221,208])*sh*a,0,255).astype(np.uint8))
    b.save(R+f'/assets/av{i}_b.webp',quality=82,method=5); T(s,m,'head_color').convert('RGB').resize((1024,1024),Image.LANCZOS).save(R+f'/assets/av{i}_h.webp',quality=86,method=5)
    for k,z,lo in(('body',1024,.50),('head',768,.36)):
        n=np.asarray(T(s,m,k+'_normal').convert('RGB').resize((z,z),Image.LANCZOS)).copy(); sp=np.asarray(T(s,m,k+'_specular').convert('L').resize((z,z),Image.LANCZOS),np.float32)/255; n[...,2]=np.clip(255*(.95-np.clip(sp*1.6,0,1)*(.95-lo)),0,255); Image.fromarray(n).save(R+f'/assets/av{i}_{k[0]}n.webp',quality=88,method=5)
    if os.path.exists(A+s+'/Textures/'+m+'_opacity_color.tga'): T(s,m,'opacity_color').convert('RGBA').resize((512,512),Image.LANCZOS).save(R+f'/assets/av{i}_o.webp',quality=88,method=5)
print(len(buf)//1024,'KB siatek')
