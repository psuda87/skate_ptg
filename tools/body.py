"""Buduje src/body.js: sylwetka i ubrania postaci z siatki MakeHuman (zasoby na licencji CC0).
Użycie: python3 tools/body.py KATALOG_makehuman/data"""
import sys,json,base64,os,numpy as np
D=sys.argv[1]+'/'; CURL=float(os.environ.get('CURL','1')); OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','body.js')
V=[];VT=[];faces={};fuv={};g=''
for l in open(D+'3dobjs/base.obj'):
    t=l.split()
    if not t: continue
    if t[0]=='v': V.append([float(x) for x in t[1:4]])
    elif t[0]=='vt': VT.append([float(x) for x in t[1:3]])
    elif t[0]=='g': g=t[1]
    elif t[0]=='f' and not g.startswith('joint'): faces.setdefault(g,[]).append([int(q.split('/')[0])-1 for q in t[1:]]); fuv.setdefault(g,[]).append([int(q.split('/')[1])-1 for q in t[1:]])
V=np.array(V); VT=np.array(VT); MH=(sys.argv[2] if len(sys.argv)>2 else '/tmp/pk/x_ara3d-data-1.4.0/package/assets')+'/proxies/'
def tgt(p,k):
    for l in open(D+'targets/'+p+'.target'):
        a=l.split()
        if len(a)==4 and l[0]!='#': V[int(a[0])]+=k*np.array([float(x) for x in a[1:]])
tgt('macrodetails/caucasian-male-young',1); tgt('macrodetails/universal-male-young-averagemuscle-averageweight',.65); tgt('macrodetails/universal-male-young-averagemuscle-minweight',.35)
sk=json.load(open(D+'rigs/default.mhskel')); jp=lambda n:V[sk['joints'][n]].mean(0); hd=lambda b:jp(sk['bones'][b]['head'])
NAMES=['pelvis','mid','chest','neck','head','uaL','uaR','faL','faR','hdL','hdR','thL','thR','shL','shR','ftL','ftR']
def rb(b):
    s=1 if b.endswith('.R') else 0; n=b.split('.')[0]
    if n.startswith(('root','pelvis','spine05')): return 0
    if n.startswith(('spine04','spine03')): return 1
    if n.startswith(('spine','clav','shoulder','breast')): return 2
    if n.startswith('neck'): return 3
    if n.startswith('upperarm'): return 5+s
    if n.startswith('lowerarm'): return 7+s
    if n.startswith(('wrist','finger','metacarpal')): return 9+s
    if n.startswith('upperleg'): return 11+s
    if n.startswith('lowerleg'): return 13+s
    if n.startswith(('foot','toe')): return 15+s
    return 4
MW=json.load(open(D+'rigs/default_weights.mhw'))['weights']
def wv(b):
    a=np.zeros(len(V))
    for i,x in MW.get(b,[]): a[i]+=x
    return a
def rot(P,c,ax,an):
    ax=ax/np.linalg.norm(ax); d=P-c; return c+d*np.cos(an)+np.cross(ax,d)*np.sin(an)+np.outer(d@ax,ax)*(1-np.cos(an))
W=np.zeros((len(V),17))
for b,l in json.load(open(D+'rigs/default_weights.mhw'))['weights'].items():
    k=rb(b)
    for i,x in l: W[i,k]+=x
W/=np.maximum(W.sum(1,keepdims=True),1e-9)
bone={'pelvis':hd('upperleg01.L')*[0,1,1],'mid':hd('spine04')*[0,1,1],'chest':hd('spine02')*[0,1,1],'neck':hd('neck01')*[0,1,1],'head':hd('head')*[0,1,1]}
for s,S in(('L','.L'),('R','.R')): bone.update({'ua'+s:hd('upperarm01'+S),'fa'+s:hd('lowerarm01'+S),'hd'+s:hd('wrist'+S),'th'+s:hd('upperleg01'+S),'sh'+s:hd('lowerleg01'+S),'ft'+s:hd('foot'+S),'tip'+s:hd('finger3-1'+S)})
FLOOR=V[:13380,1].min()
for S,sg in(('.L',1),('.R',-1)):
    kn=[hd('finger%d-1'%f+S) for f in(2,3,4,5)]; across=kn[3]-kn[0]
    for f,an in((1,(.15,.25,.3)),(2,(.35,.5,.35)),(3,(.45,.6,.4)),(4,(.5,.65,.45)),(5,(.55,.65,.45))):
        J=[hd('finger%d-%d'%(f,q)+S) for q in(1,2,3)]; w3=[wv('finger%d-%d'%(f,q)+S) for q in(1,2,3)]; dr=J[2]-J[0]; ax=across-dr*(across@dr)/(dr@dr)
        for q in(2,1,0):   # od czubka do nasady
            m=np.clip(sum(w3[q:]),0,1); V=V+(rot(V,J[q],ax*sg*CURL,an)-V)*m[:,None]
def compact(F,X,w):
    u,inv=np.unique(np.array(F).ravel(),return_inverse=True); return inv.reshape(np.array(F).shape),X[u].copy(),w[u].copy(),u
def subdiv(F,X,w):   # Catmull-Clark dla czworokątów z brzegiem
    n=len(X); fc=X[F].mean(1); fw=w[F].mean(1); E={}; 
    for fi,f in enumerate(F):
        for a in range(4): E.setdefault(tuple(sorted((f[a],f[(a+1)%4]))),[]).append(fi)
    ek=list(E); ei={k:i for i,k in enumerate(ek)}; ea=np.array(ek); em=X[ea].mean(1); ew=w[ea].mean(1); ep=em.copy(); bnd=np.zeros(len(ek),bool)
    for i,k in enumerate(ek):
        if len(E[k])==2: ep[i]=(em[i]*2+fc[E[k][0]]+fc[E[k][1]])/4
        else: bnd[i]=True
    val=np.zeros(n);Fs=np.zeros((n,3));Rs=np.zeros((n,3)); np.add.at(val,F.ravel(),1); np.add.at(Fs,F.ravel(),np.repeat(fc,4,0)); ne=np.zeros(n); np.add.at(ne,ea.ravel(),1); np.add.at(Rs,ea.ravel(),np.repeat(em,2,0))
    P=(Fs/val[:,None]+2*Rs/ne[:,None]+(val[:,None]-3)*X)/val[:,None]
    bs=np.zeros((n,3));bc=np.zeros(n); be=ea[bnd]; np.add.at(bs,be.ravel(),np.repeat(em[bnd],2,0)); np.add.at(bc,be.ravel(),1); m=bc>0; P[m]=(bs[m]/bc[m][:,None]+X[m])/2
    nv=np.vstack([P,fc,ep]); nw=np.vstack([w,fw,ew]); G=[]
    for fi,f in enumerate(F):
        for a in range(4): G.append([f[a],n+len(F)+ei[tuple(sorted((f[a],f[(a+1)%4])))],n+fi,n+len(F)+ei[tuple(sorted((f[a-1],f[a])))]])
    return np.array(G),nv,nw
def wsmooth(F,w,it):
    e=np.vstack([np.stack([F[:,a],F[:,(a+1)%F.shape[1]]],1) for a in range(F.shape[1])]); e=np.vstack([e,e[:,::-1]]); d=np.zeros(len(w)); np.add.at(d,e[:,0],1)
    for _ in range(it): s=np.zeros_like(w); np.add.at(s,e[:,0],w[e[:,1]]); w=(w+s/d[:,None])/2
    return w
def normals(F,X):
    N=np.zeros_like(X); a=X[F]; c=np.cross(a[:,2]-a[:,0],a[:,3 if F.shape[1]==4 else 1]-a[:,1 if F.shape[1]==4 else 0]); 
    if F.shape[1]==3: c=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0])
    for k in range(F.shape[1]): np.add.at(N,F[:,k],c)
    return N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
def smooth(F,X,it,lam=.5,keep=None):
    e=np.vstack([np.stack([F[:,a],F[:,(a+1)%F.shape[1]]],1) for a in range(F.shape[1])]); e=np.vstack([e,e[:,::-1]]); d=np.zeros(len(X)); np.add.at(d,e[:,0],1)
    for _ in range(it):
        s=np.zeros_like(X); np.add.at(s,e[:,0],X[e[:,1]]); Y=X+lam*(s/d[:,None]-X); X=Y if keep is None else np.where(keep[:,None],X,Y)
    return X
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
parts=[]
def out(name,F,X,w,uv=None,col=None):
    if F.shape[1]==4: F=np.vstack([F[:,[0,1,2]],F[:,[0,2,3]]])
    parts.append((name,F,X,w,uv if uv is not None else np.zeros((len(X),2)),col if col is not None else np.full((len(X),3),255)))
def atlas(F,X,w,x0,x1,y0,y1):   # rzut z przodu i z tyłu na dwie połówki tekstury
    N=normals(F,X); front=N[F].mean(1)[:,2]>=0; Fo=[];Xo=[];wo=[];uo=[];b=0
    for k,m in enumerate((front,~front)):
        G,Y,v,_=compact(F[m],X,w); u=(Y[:,0]-x0)/(x1-x0); u=(u if k==0 else 1-u)*.5+.5*k; uo.append(np.stack([u,(Y[:,1]-y0)/(y1-y0)],1)); Fo.append(G+b);Xo.append(Y);wo.append(v);b+=len(Y)
    return np.vstack(Fo),np.vstack(Xo),np.vstack(wo),np.vstack(uo)

import gzip
def pack(n):
    d=gzip.open(MH+n+'.pack').read(); hl=int(np.frombuffer(d[4:8],'<u4')[0]); h=json.loads(d[8:8+hl].decode().rstrip('\0 ')); b=8+hl; ty=dict(Uint32Array='<u4',Float32Array='<f4',Uint8Array='u1',Uint16Array='<u2',Int16Array='<i2')
    A={}
    for a in h['arrays']:
        t=np.dtype(ty[a['type']]); A[a['name']]=np.frombuffer(d,t,a['length'],b+a['offset'])
    return h['meta'],A
# klatka: mniej wypukłe mięśnie piersiowe, sylwetka szczupła i płaska
def flatten(P):
    c=bone['chest']; y=P[:,1]; x=np.abs(P[:,0]); reg=np.exp(-((y-(c[1]+.95))/.95)**2)*(1-ss(1.25,1.75,x))*ss(.1,.7,P[:,2]); zm=.98-.10*x**2; Q=P.copy(); Q[:,2]=P[:,2]-np.maximum(0,P[:,2]-zm)*.85*reg; return Q
def proxy(n):   # siatka MakeHuman dopasowana do sylwetki
    m,A=pack(n); r=A['refs'].reshape(-1,3).astype(int); wt=A['weights'].reshape(-1,3); X=(V[r]*wt[...,None]).sum(1); sc=np.ones(3)
    for i,q in enumerate(m['scale']):
        if q: sc[i]=abs(V[q[0],i]-V[q[1],i])/q[2]
    X=X+A['offsets'].reshape(-1,3)*sc; w=(W[r]*np.abs(wt)[...,None]).sum(1); w/=w.sum(1,keepdims=True); assert (A['faceSizes']==4).all(),np.unique(A['faceSizes'])
    return A['faceVerts'].reshape(-1,4).astype(int),X,w,A['uvs'].reshape(-1,2)[A['faceUVs'].reshape(-1,4)],(A['deleteVerts'].astype(int) if 'deleteVerts' in A else np.array([],int))
def subuv(F,X,w,U):
    G,Y,v=subdiv(F,X,w); c=U.mean(1); q=np.zeros((len(F)*4,4,2))
    for a in range(4): q[a::4]=np.stack([U[:,a],(U[:,a]+U[:,(a+1)%4])/2,c,(U[:,a-1]+U[:,a])/2],1)
    return G,Y,v,q
def split(F,X,w,U):   # osobny wierzchołek dla każdej pary (punkt, uv)
    k=np.round(np.concatenate([F.reshape(-1,1),U.reshape(-1,2)*8192],1)).astype(np.int64); u,ix,inv=np.unique(k,axis=0,return_index=True,return_inverse=True); return inv.reshape(F.shape),X[u[:,0]],w[u[:,0]],U.reshape(-1,2)[ix]
bV=V.copy(); V=flatten(V)
F,X,w,U,dele=proxy('outfit_male_casualsuit06'); shirt=U[:,:,1].mean(1)>1-880/2048
# koszulka: luźny krój, prosty dół, rękaw odstaje od ramienia
Fs,Us=F[shirt],U[shirt]; F1,X1,w1,_=compact(Fs,X,w); F1,X1,w1,U1=subuv(F1,X1,w1,Us); N=normals(F1,X1); y=X1[:,1]; ax=np.abs(X1[:,0]); c=bone['chest']; slv=ss(1.75,2.3,ax)
X1=smooth(F1,X1,3,.4); lo=1-ss(c[1]-2.2,c[1]+.9,y); X1+=N*((.13+.20*lo)*(1-slv)+.17*slv)[:,None]
r=np.hypot(X1[:,0]/1.30,X1[:,2]-.03); mn=1.36; kk=np.where((slv<.5)&(r<mn),1+(mn/np.maximum(r,.1)-1)*.6*(1-ss(c[1]-.2,c[1]+1.2,y)),1); X1[:,0]*=kk; X1[:,2]=(X1[:,2]-.03)*kk+.03
hb=X1[:,1].min(); d=(1-ss(hb,hb+1.3,X1[:,1]))*(1-slv); X1[:,1]-=.55*d; X1=smooth(F1,X1,2,.4)
# dół koszulki opada prosto (bez ściągacza), a tył nie odstaje jak balon
hb=X1[:,1].min(); an=np.arctan2(X1[:,2],X1[:,0]); r=np.hypot(X1[:,0],X1[:,2]); bd=(slv<.3)&(X1[:,1]>hb+1.0)&(X1[:,1]<hb+1.5); bn=np.linspace(-np.pi,np.pi,37); pr_=np.array([np.median(r[bd&(np.abs((an-b+np.pi)%(2*np.pi)-np.pi)<.16)]) for b in bn]); pr_=(np.roll(pr_[:-1],1)+pr_[:-1]*2+np.roll(pr_[:-1],-1))/4; pr_=np.append(pr_,pr_[0]); lim=np.interp(an,bn,pr_)*(1-.10*np.clip(-np.sin(an),0,1))
q=(1-ss(hb+.7,hb+1.6,X1[:,1]))*(slv<.3); k=1+(lim*(1.03+.05*np.clip(np.sin(an),0,1))/np.maximum(r,.1)-1)*q; X1[:,0]*=k; X1[:,2]*=k; X1=smooth(F1,X1,1,.3); w1=wsmooth(F1,w1,6); tq=w1[:,11:15].sum(1); w1[:,0]+=tq; w1[:,11:15]=0; qt=(1-ss(hb-.3,hb+1.0,X1[:,1]))*(1-slv)*.62; lw=ss(-.55,.55,X1[:,0]); w1*=(1-qt)[:,None]; w1[:,11]+=qt*lw; w1[:,12]+=qt*(1-lw)
print('koszulka',X1.min(0).round(2),X1.max(0).round(2)); out('top',*split(F1,X1,w1,U1))
# jeansy: luźniejsza nogawka
Fp,Up=F[~shirt],U[~shirt]; F2,X2,w2,_=compact(Fp,X,w); F2,X2,w2,Up=subuv(F2,X2,w2,Up); N=normals(F2,X2); y=X2[:,1]; leg=1-ss(-1.8,-.6,y); K=bone['shL'][1]; X2+=N*(.03+leg*(.10+.13*ss(K+1.2,K-1.6,y)*0+.12*ss(-K-1.0,-K+2.2,-y)))[:,None]; X2=smooth(F2,X2,1,.3); w2=wsmooth(F2,w2,3); bk=w2[:,15:17].copy(); w2[:,13:15]+=bk; w2[:,15:17]=0
print('jeansy',X2.min(0).round(2),X2.max(0).round(2),'kostka',bone['ftL']); out('pants',*split(F2,X2,w2,U2:=Up))
# ── skóra: głowa, szyja, ręce ze skanu ──
B=np.array(faces['body']); BU=VT[np.array(fuv['body'])]; cb=V[B].mean(1); wb=W[B].mean(1); eye=V[np.unique(np.array(faces['helper-l-eye']).ravel())]; ec=eye.mean(0); er=(eye.max(0)-eye.min(0)).max()/2; EY=ec[1]; zf=ec[2]
hid=np.zeros(len(V),bool); hid[dele]=True; vis=~hid[B].all(1); head_=(wb[:,3]+wb[:,4])>.25; arms=wb[:,5:11].sum(1)>.3; up_=(cb[:,1]>bone['neck'][1]-.9)&(np.abs(cb[:,0])<1.6)
m=vis&(head_|up_)&(cb[:,1]<EY+.95)&~(wb[:,5:11].sum(1)>.3); F3,X3,w3,_=compact(B[m],V,W); F3,X3,w3,U3=subuv(F3,X3,w3,BU[m]); out('skin',*split(F3,X3,w3,U3))
m=vis&arms; F3,X3,w3,_=compact(B[m],V,W); U3=BU[m]; w3=wsmooth(F3,w3,1); out('skin',*split(F3,X3,w3,U3))
for n in('eyebrows_eyebrow001','eyelashes_eyelashes01'):
    F4,X4,w4,U4,_=proxy(n); X4=X4+np.array([0,0,.02]); w4=np.zeros_like(w4); w4[:,4]=1; out(n.split('_')[0],*split(F4,X4,w4,U4))
# ── czapka: siatka promieni z środka głowy ──
top=V[:13380]; HC=np.array([0,EY+.25,zf-1.05]); tri=np.vstack([B[:, [0,1,2]],B[:,[0,2,3]]]); tri=tri[(V[tri][:,:,1].min(1)>EY-1.3)&(np.abs(V[tri][:,:,0]).max(1)<1.2)]
P0=V[tri[:,0]];E1=V[tri[:,1]]-P0;E2=V[tri[:,2]]-P0
def ray(d):
    p=np.cross(d,E2);de=(E1*p).sum(1);ok=np.abs(de)>1e-9;iv=np.where(ok,1/np.where(ok,de,1),0);s=HC-P0;a=(s*p).sum(1)*iv;q=np.cross(s,E1);b=(q@d)*iv;t=(E2*q).sum(1)*iv;h=ok&(a>=-1e-4)&(b>=-1e-4)&(a+b<=1.0001)&(t>0); return t[h].max() if h.any() else 1.0
nt,np_=48,14; R=np.zeros((np_+1,nt)); dirs=np.zeros((np_+1,nt,3))
for i in range(np_+1):
    for j in range(nt):
        th=j/nt*2*np.pi; fr=np.cos(th); low=-.02+.30*max(0,fr)-.10*max(0,-fr); el=low+(np.pi/2-low)*(i/np_); d=np.array([np.sin(th)*np.cos(el),np.sin(el),np.cos(th)*np.cos(el)]); dirs[i,j]=d; R[i,j]=ray(d)
for _ in range(5): R=(R*2+np.roll(R,1,1)+np.roll(R,-1,1)+np.vstack([R[:1],R[:-1]])+np.vstack([R[1:],R[-1:]]))/6
R=np.maximum(R,np.roll(R,1,1)*.98)
rows=[]; 
def ring(i,off): 
    i0=int(np.floor(i)); f=i-i0; i1=min(i0+1,np_); return HC+(dirs[i0]*(R[i0]*(1-f))[:,None]+dirs[i1]*(R[i1]*f)[:,None])+(dirs[i0]*(1-f)+dirs[i1]*f)*off
for i,o in((.0,.05),(.0,.17),(.35,.21),(1.4,.21),(2.2,.20),(2.45,.17),(2.45,.10)): rows.append(ring(i,o))
for i in np.linspace(2.8,np_,14): rows.append(ring(i,.12+.05*np.sin(i/np_*np.pi)))
X=np.vstack(rows); nr=len(rows); F=np.array([[i*nt+j,i*nt+(j+1)%nt,(i+1)*nt+(j+1)%nt,(i+1)*nt+j] for i in range(nr-1) for j in range(nt)]); X[-nt:]=X[-nt:].mean(0)
w=np.zeros((len(X),17)); w[:,4]=1; uv=np.array([[j/nt,i/(nr-1)] for i in range(nr) for j in range(nt)]); out('hat',F,X,w,uv)
# ── but: przekroje od pięty do nosa (metry*10, podeszwa na y=0, kostka w z=0) ──
def shoe():
    Z=np.array([-.80,-.77,-.66,-.40,-.05,.30,.65,1.0,1.35,1.65,1.88,2.02,2.08]); Wd=np.array([.05,.22,.33,.375,.37,.36,.38,.44,.47,.44,.34,.18,.03]); Ht=np.array([.5,.98,1.12,1.10,1.02,.98,.86,.72,.60,.54,.47,.38,.28])
    n=22; up=[];so=[]
    for z,wd,h in zip(Z,Wd,Ht):
        for j in range(n):
            a=j/n*2*np.pi; c,s=np.cos(a),np.sin(a); hh=(h-.2)/2; q=.62 if z<.4 else .85; up.append([np.sign(c)*abs(c)**.75*(wd-.02)*(1-(.26 if z<.5 else .08)*max(0,s)),.2+hh+np.sign(s)*abs(s)**q*hh,z])
        for j in range(n):
            a=j/n*2*np.pi; c,s=np.cos(a),np.sin(a); so.append([np.sign(c)*abs(c)**.45*(wd+.035),.125+np.sign(s)*abs(s)**.35*.125+.05*max(0,(z-1.3)/.8)**2,z*1.025])
    m=len(Z); F=np.array([[i*n+j,(i+1)*n+j,(i+1)*n+(j+1)%n,i*n+(j+1)%n] for i in range(m-1) for j in range(n)]); return F,np.array(up),np.array(so)
F,up,so=shoe()
if (normals(F,up)*(up-up.mean(0))).sum()<0: F=F[:,::-1]
for k,s in enumerate((1,-1)):
    A=bone['ftL' if s==1 else 'ftR']; org=np.array([A[0],FLOOR,A[2]]); w=np.zeros((len(up),17)); w[:,15+k]=1; G=F
    out('shoe',G,up+org,w,np.stack([up[:,2]/3+.3,up[:,1]/1.2],1)); out('sole',G,so+org,w)
# ── zapis ──
merged={}
for n,F,X,w,uv,c in parts:
    if n in merged: a=merged[n]; b=len(a[1]); merged[n]=(np.vstack([a[0],F+b]),np.vstack([a[1],X]),np.vstack([a[2],w]),np.vstack([a[3],uv]),np.vstack([a[4],c]))
    else: merged[n]=(F,X,w,uv,c)
buf=bytearray(); meta={}
def put(a):
    while len(buf)%4: buf.append(0)
    o=len(buf); buf.extend(a.tobytes()); return o
for n,(F,X,w,uv,c) in merged.items():
    ix=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,ix,1); ww/=ww.sum(1,keepdims=True); q=np.round(ww*255).astype(int); q[:,0]+=255-q.sum(1)
    meta[n]=dict(n=len(X),f=len(F)*3,p=put(np.round((X-[0,FLOOR,0])*3000).clip(-32768,65535).astype(np.int32).clip(-32768,None).astype('<i4') if False else np.round((X-[0,FLOOR+9,0])*3000).astype('<i2')),i=put(F.astype('<u2')),s=put(ix.astype('u1')),w=put(q.astype('u1')),u=put(np.round(uv.clip(0,1)*65535).astype('<u2')) if n not in('sole',) else -1,c=-1)
    print(n,len(X),len(F),X.min(0).round(2),X.max(0).round(2))
bn={k:[round(float(x),4) for x in (v-[0,FLOOR,0])/10] for k,v in bone.items()}
eyes=dict(c=[round(float(x),4) for x in (ec-[0,FLOOR,0])/10],r=round(float(er)/10,4))
open(OUT,'w').write('// Siatka postaci, tworzona przez tools/body.py. Sylwetka: MakeHuman, zasoby CC0.\nconst Body='+json.dumps(dict(names=NAMES,bones=bn,eyes=eyes,parts=meta),separators=(',',':'))+';\nBody.data="'+base64.b64encode(bytes(buf)).decode()+'";\n'); print(len(buf),bn,eyes)
