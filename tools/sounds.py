# Dźwięki gry: z nagrań CC0 (lista źródeł w tools/sounds.txt) robi krótkie próbki i pętle w assets/snd_*.mp3.
# python3 -I tools/sounds.py <katalog z nagraniami mp3> <katalog z tłem ogg> <katalog assets>
import sys,os,subprocess,numpy as np
RAW,AMB,OUT=sys.argv[1:4]; SR=44100; rng=np.random.default_rng(7)
def rd(p,flt=None):
    a=['ffmpeg','-v','error','-i',p]+(['-af',flt] if flt else [])+['-ac','1','-ar',str(SR),'-f','f32le','-']
    return np.frombuffer(subprocess.run(a,capture_output=True,check=True).stdout,np.float32).copy()
def wr(name,x,kb=80,ch=1):
    x=np.clip(x,-.98,.98).astype(np.float32)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac',str(ch),'-i','-','-map_metadata','-1','-b:a',f'{kb}k',f'{OUT}/snd_{name}.mp3'],input=x.tobytes(),check=True)
def raw(n,flt=None): return rd(f'{RAW}/{n}.mp3',flt)
def level(x,w=.06,k=.8):   # wyrównuje głośność w czasie, żeby pętla nie miała powtarzających się uderzeń
    n=int(w*SR)|1; e=np.sqrt(np.convolve(x*x,np.ones(n)/n,'same')+1e-7); return x*(np.median(e)/e)**k
def texture(srcs,T,lo=.16,hi=.32):   # długa pętla z losowych kawałków nagrania, łączonych na zakładkę; koniec przechodzi w początek
    N=int(T*SR); o=np.zeros(N); p=0
    while p<N:
        s=srcs[rng.integers(len(srcs))]; L=min(int(rng.uniform(lo,hi)*SR),len(s)-2); f=int(L*.35); i=rng.integers(0,len(s)-L); g=s[i:i+L].astype(float).copy(); r=np.sin(np.linspace(0,np.pi/2,f)); g[:f]*=r; g[-f:]*=r[::-1]
        if p+L-f>N: pass
        idx=(p+np.arange(L))%N; o[idx]+=g; p+=L-f
    return o
def loop(name,x,kb=80,rms=.13):
    x=x*rms/np.sqrt((x**2).mean()); m=np.abs(x); x=np.where(m>.75,np.sign(x)*(.75+.2*np.tanh((m-.75)/.2)),x); a=int(.12*SR); wr(name,np.concatenate([x[-a:],x,x[:a]]),kb)   # zapas po obu stronach: mp3 przesuwa początek
HP='highpass=f=70'
R=lambda n,flt=HP,**k:level(raw(n,flt),**k)[int(.05*SR):-int(.05*SR)]
loop('roll',texture([R('roll-concrete-b')],6,.3,.6)); loop('rollfast',texture([R('roll-asphalt-b')],5,.3,.6)); loop('rollrough',texture([R('roll-asphalt-c',k=.35)],5,.4,.7)); loop('rollwood',texture([R('roll-wood-b'),R('roll-wood-c')],4))
loop('grindm',texture([R('grind-metal-a'),R('grind-metal-b','highpass=f=160'),R('grind-metal-c','highpass=f=120')],5)); loop('grindc',texture([R('grind-concrete-a'),R('grind-concrete-b')],4))
loop('slidem',texture([R('grind-metal-d','highpass=f=120'),R('slide-concrete-d')],4)); loop('slidec',texture([R('slide-concrete-a'),R('slide-concrete-c')],5))
loop('cess',texture([R('cess-concrete-a3'),R('cess-concrete-c2'),R('cess-concrete-b2')],4,.12,.26)); loop('spin',texture([R('spin-b'),.5*R('spin-a')],3,.3,.6),64)
def amb(name,p,flt,T,X=2.0,rms=.1):
    x=rd(p,flt); x=level(x,1.2,.5); n=int(T*SR); f=int(X*SR); x=x[:n+f]; y=x[:n].copy(); r=np.sin(np.linspace(0,np.pi/2,f)); y[:f]=y[:f]*r+x[n:n+f]*r[::-1]; loop(name,y,56,rms)
amb('city',f'{AMB}/traffic-154858.ogg','highpass=f=50,lowpass=f=3200',19); amb('birds',f'{AMB}/bird-song-city-park-154835.ogg','highpass=f=1700,lowpass=f=9000',18,1.5)
G={'pop':['jump-concrete-a','jump-concrete-d','jump-concrete-b','jump-asphalt-a1','jump-asphalt-c'],'popw':['jump-wood-a','jump-wood-b'],
 'land':['land-concrete-a','land-concrete-c','land-asphalt-a1','land-asphalt-b','land-asphalt-c'],'landw':['land-wood-b2','land-wood-c','land-wood-d1'],'low':['bonk-wood-a1','boom-c1'],
 'catch':['bonk-wood-b1','bonk-wood-b2','bonk-wood-b3'],'push':['push-a1','push-a2','push-a3'],'onm':['grind-land-metal-a1','grind-land-metal-b1','grind-land-metal-c','bonk-metal-a1'],'onc':['grind-land-concrete-a1','grind-land-concrete-a2','slide-land-concrete-b1'],
 'offm':['grind-jump-metal-a1','grind-jump-metal-a2','grind-jump-metal-a3'],'offc':['grind-jump-concrete-a1','slide-jump-concrete-a1','slide-jump-concrete-b1'],'bump':['bonk-concrete-b','bonk-concrete-c'],
 'skid':['cess-concrete-a1','cess-concrete-a2','cess-concrete-b1','cess-concrete-c1'],'bail':['bail-a','bail-b','bail-c'],'drop':['on-b']}
def shot(name,x,cut=None):
    p=np.abs(x).max(); i=int(np.argmax(np.abs(x)>.12*p)); x=x[max(0,i-int(.002*SR)):]
    if cut: x=x[:int(cut*SR)]
    f=min(len(x)//3,int(.04*SR)); x[-f:]*=np.linspace(1,0,f)**1.5; x[:44]*=np.linspace(0,1,44)
    n=int(.03*SR); e=np.sqrt(np.convolve(x*x,np.ones(n)/n,'same').max()); g=min(.92/np.abs(x).max(),.24/e); wr(name,x*g,96)
for k,v in G.items():
    for i,n in enumerate(v): shot(f'{k}{i}',raw(n,'highpass=f=45'))
for i,n in enumerate(['bonk-concrete-a1','bonk-asphalt-a1','bonk-concrete-a2']): shot(f'seam{i}',raw(n,'highpass=f=180'),.075)
