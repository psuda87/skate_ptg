// Dźwięk: nagrania deskorolki CC0 i osobne próbki kroków (tools/sounds.txt) sterowane stanem fizyki.
// Pętle (toczenie, grind, slajd, powerslide, kółka w locie, tło) grają cały czas i zmienia się ich głośność, wysokość i barwa. Uderzenia losują jedną z kilku próbek.
const Sound=(()=>{
  const PAD=.12;                         // zapas dźwięku przed i za pętlą w pliku mp3
  const LOOPS={roll:1,rollfast:1,rollrough:1,rollwood:1,grindm:1,grindc:1,slidem:1,slidec:1,cess:1,spin:1,city:1,birds:1};
  const clamp=(x,a,b)=>x<a?a:x>b?b:x, rnd=(a,b)=>a+Math.random()*(b-a);
  let c=null,off=false,out,amb,noise,ring,ready=false,vol=1,ambVol=1;
  const buf={}, bank={}, last={}, bed={}; let lfo=1,lfoT=0,lfoG=1, was={}, spinV=0, birdT=6;

  const live=()=>off||c.state==='running';
  const decode=(ctx,b64)=>{ const s=atob(b64),a=new Uint8Array(s.length); for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i); return new Promise((ok,no)=>{ const p=ctx.decodeAudioData(a.buffer,ok,no); if(p&&p.catch)p.catch(no); }); };
  const gain=(v,to)=>{ const g=c.createGain(); g.gain.value=v; if(to)g.connect(to); return g; };
  const filt=(type,f,q,to)=>{ const b=c.createBiquadFilter(); b.type=type; b.frequency.value=f; b.Q.value=q; if(to)b.connect(to); return b; };

  function graph(ctx){
    c=ctx; const comp=c.createDynamicsCompressor(); comp.threshold.value=-14; comp.knee.value=10; comp.ratio.value=4; comp.attack.value=.004; comp.release.value=.16;
    // Zachowaj dynamikę jazdy i zaokrąglij tylko szczyty przy nakładających się uderzeniach.
    const guard=c.createWaveShaper(),curve=new Float32Array(4097);
    for(let i=0;i<curve.length;i++){
      const x=2*i/(curve.length-1)-1;
      curve[i]=Math.abs(x)<=.84 ? x : Math.sign(x)*(.84+.13*Math.tanh((Math.abs(x)-.84)/.13));
    }
    guard.curve=curve; comp.connect(guard).connect(c.destination);
    out=gain(vol,comp); amb=gain(ambVol,out);
    const n=c.sampleRate; noise=c.createBuffer(1,n*2,n); { const d=noise.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1; }
    // rurka dzwoni na swoich częstotliwościach, także chwilę po zejściu
    ring=gain(0); for(const [f,q,g] of [[392,26,.9],[1065,34,.7],[2090,40,.5],[3420,44,.32]]) ring.connect(filt('bandpass',f,q,gain(g*2.2,out)));
  }
  function mkBed(k,to,src){ const s=c.createBufferSource(); s.buffer=src||buf[k]; s.loop=true; if(!src){ s.loopStart=PAD; s.loopEnd=s.buffer.duration-PAD; } const lp=filt('lowpass',18000,.4), g=gain(0,to); s.connect(lp).connect(g); s.start(0,src?0:PAD+Math.random()*(s.buffer.duration-PAD*2.5)); return bed[k]={s,lp,g,k}; }
  function set(k,g,rate,lp,tau=.03){ const b=bed[k]; if(!b)return; const t=c.currentTime; b.g.gain.setTargetAtTime(g,t,tau); if(rate)b.s.playbackRate.setTargetAtTime(rate,t,.05); if(lp)b.lp.frequency.setTargetAtTime(lp,t,.05); }

  // Zachowaj atak nagrania, wygaszając wtórne uderzenia i odbicia tylko raz przy dekodowaniu.
  // Czasy w ms względem pierwszego kontaktu. Nie zmieniamy pętli ani próbek fug.
  const tails={pop:[34,112],popw:[38,122],land:[45,118],landw:[45,132],catch:[23,61],low:[65,160]};
  function addShot(n,b){
    const group=n.replace(/\d+$/,''), d=b.getChannelData(0), rate=b.sampleRate;
    // W pop3 pomiń cichy stuk ok. 70 ms przed właściwym uderzeniem ogona.
    const threshold=n==='pop3' ? .19 : .06;
    let i=0;
    while(i<d.length&&Math.abs(d[i])<threshold)i++;
    if(i===d.length)i=0;
    b.on=Math.max(0,i/rate-.0015);
    const tail=tails[group];
    if(tail){
      const start=i+Math.round(tail[0]*rate/1000), len=Math.round((tail[1]-tail[0])*rate/1000);
      for(let k=0;k<b.numberOfChannels;k++){
        const a=b.getChannelData(k);
        for(let j=start;j<a.length;j++)a[j]*=Math.max(0,1-(j-start)/len)**2;
      }
    }
    (bank[group]||=[]).push(b);
  }

  async function load(){
    const names=Object.keys(ASSETS).filter(k=>/^snd_/.test(k));
    await Promise.all(names.map(async k=>{ const n=k.slice(4); try{ buf[n]=await decode(c,ASSETS[k]); }catch(e){ return; } if(LOOPS[n])return;
      addShot(n,buf[n]);
    }));
    bank.joint=bank.seam ? bank.seam.map(makeJoint) : [makeJoint(c.createBuffer(1,1,c.sampleRate))];
    for(const k in LOOPS) if(buf[k]&&k!=='city'&&k!=='birds') mkBed(k,out);
    mkBed('wind',out,noise); mkBed('shoe',out,noise);
    if(bed.grindm) bed.grindm.lp.connect(ring);
    if(buf.city) for(const p of [-.7,.7]){ let to=amb; if(c.createStereoPanner){ to=c.createStereoPanner(); to.pan.value=p; to.connect(amb); } mkBed('city',to); bed.city.g.gain.value=.16; }
    if(buf.birds){ mkBed('birds',amb); bed.birds.g.gain.value=.035; }
    ready=true;
  }

  function shot(name,g=1,o={}){
    const L=bank[name]; if(!ready||!L||!L.length||!live())return; let i=Math.random()*L.length|0; if(L.length>1&&i===last[name])i=(i+1)%L.length; last[name]=i;
    const s=c.createBufferSource(); s.buffer=L[i]; s.playbackRate.value=(o.rate||1)*rnd(.95,1.06); let to=gain(g*rnd(.9,1.08),out);
    if(o.lp)to=filt('lowpass',o.lp,.5,to); if(o.hp)to=filt('highpass',o.hp,.5,to); s.connect(to); s.start((o.origin??c.currentTime)+(o.at||0),L[i].on);
  }
  function thud(f0,f1,d,v){ if(!ready||!live())return; const t=c.currentTime,o=c.createOscillator(),g=gain(0,out); o.type='sine'; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(f1,t+d); g.gain.setValueAtTime(v,t); g.gain.exponentialRampToValueAtTime(.001,t+d); o.connect(g); o.start(t); o.stop(t+d); }

  // Stan z fizyki: zwykły obiekt, który da się też zapisać do powtórki.
  const q={};
  function state(S){ const h=World.ground(S.u,S.v,q), mat=q.soft?'soft':q.p?q.p.mat:'tile', mode=S.stall?'stall':S.mode, g=S.g;
    return {m:mode,mat,s:mode==='grind'?g.s:mode==='air'||mode==='bail'?Math.hypot(S.vu,S.vv):Math.abs(S.s),u:S.u,v:S.v,yaw:S.yaw+(S.visYaw||0)+(S.by||0),rail:mode==='grind'&&!!(g.e.rail||g.e.mat==='red'),fam:mode==='grind'?(g.dark?2:g.fam):0,wood:mode==='grind'?g.e.mat==='wood':mat==='wood',
      slide:S.slide>0&&mode!=='wall'?1:0,scrape:S.man&&S.man.scrape?1:0,man:S.man?S.man.d:0,brake:S.braking&&!(S.slide>0)?1:0,steer:Math.abs(S.steer||0),hit:S.impact||0,ev:[]}; }

  // Rozstaw z BoardM.parts.Wheels. Na teksturze placu jest 8 płyt na 4,8 m.
  const axle=.20801, track=.078, surface={}, hits=[];
  let previous=null;
  function spacing(mat){
    return mat==='tile' ? .6 : mat==='granite' ? 1.2 :
      mat==='concrete'||mat==='concreteDark' ? 2 : 0;
  }
  // Sprawdzamy przecięcie odcinka z liniami fug, także przy ujemnych współrzędnych.
  function cross(a,b,normalSpeed,axis,step){
    if(normalSpeed<.3)return;
    const lo=Math.floor(Math.min(a,b)/step), hi=Math.floor(Math.max(a,b)/step);
    for(let i=lo+1;i<=hi;i++){
      const t=(i*step-a)/(b-a);
      // Te same koła trafiają w tę samą, mniej lub bardziej wykruszoną krawędź.
      const wear=.74+.26*Math.abs(Math.sin(i*12.9898+axis*4.13));
      const force=wear*clamp((normalSpeed-.3)/3,0,1)**.55;
      hits.push({t,force});
    }
  }
  function seams(q,dt,on,play){
    const p=previous;
    previous=on&&q.m==='ground'&&q.s>.3&&!q.slide&&!q.ev.some(e=>e.t==='respawn') ? q : null;
    if(!previous||!p||dt<=0||dt>.105)return;
    // Skok do znacznika lub początku powtórki nie jest przejazdem po płytach.
    const dist=Math.hypot(q.u-p.u,q.v-p.v);
    if(dist<1e-6||dist>Math.min(1.8,.025+1.6*dt*Math.max(p.s,q.s)))return;
    const c0=Math.cos(p.yaw),s0=Math.sin(p.yaw),c1=Math.cos(q.yaw),s1=Math.sin(q.yaw);
    if(c0*c1+s0*s1<.76)return;
    // Jeden odczyt zegara na wszystkie koła. Łączymy tylko kontakt w tej samej próbce.
    const origin=c?.currentTime, rate=c?.sampleRate||48000;
    for(const end of [1,-1]){
      // d=1 oznacza manual na tylnej osi, d=-1 nose manual.
      if(p.man===end||q.man===end)continue;
      hits.length=0;
      for(const side of [-1,1]){
        const x=end*axle,y=side*track;
        const u0=p.u+c0*x-s0*y,v0=p.v+s0*x+c0*y;
        const u1=q.u+c1*x-s1*y,v1=q.v+s1*x+c1*y;
        World.ground(u1,v1,surface);
        const step=surface.soft||!surface.p ? 0 : spacing(surface.p.mat);
        if(!step)continue;
        World.ground(u0,v0,surface);
        if(surface.soft||!surface.p||spacing(surface.p.mat)!==step)continue;
        const first=hits.length;
        cross(u0,u1,Math.abs(u1-u0)/dt,0,step);
        cross(v0,v1,Math.abs(v1-v0)/dt,1,step);
        for(let i=first;i<hits.length;i++)hits[i].tile=step===.6;
      }
      // Prostopadle słychać jeden stuk osi. Po skosie koła trafiają w fugę kolejno.
      hits.sort((a,b)=>a.t-b.t);
      for(let i=0;i<hits.length;){
        const hit=hits[i++]; let pair=false;
        while(i<hits.length&&Math.round(hits[i].t*dt*rate)===Math.round(hit.t*dt*rate)){
          hit.force=Math.max(hit.force,hits[i++].force); pair=true;
        }
        const level=(hit.tile ? .415 : .20)*hit.force*(pair?1:.60);
        play('joint',level,{origin,at:hit.t*dt,rate:(end>0?1.06:.93)*(.96+.012*Math.min(q.s,8)),lp:3200+Math.min(q.s,10)*650});
      }
    }
  }
  // Krótki, suchy atak kółka i rezonans deski. Bufor przygotowany tylko przy ładowaniu.
  function makeJoint(src){
    const rate=src.sampleRate, start=Math.floor((src.on||0)*rate), samples=src.getChannelData(0);
    const dst=c.createBuffer(1,Math.ceil(rate*.050),rate), d=dst.getChannelData(0);
    for(let i=0;i<d.length;i++){
      const t=i/rate, w=2*Math.PI*t;
      const knock=.20*Math.sin(322*w)*Math.exp(-160*t)+.235*Math.sin(969*w)*Math.exp(-215*t);
      const tick=.33*Math.sin(2650*w)*Math.exp(-720*t);
      d[i]=((samples[start+i]||0)*.91*Math.exp(-62*t)+knock+tick)*Math.min(1,(.05-t)*220);
    }
    dst.on=0;
    return dst;
  }

  function frame(q,dt,on){
    if(!ready)return; const s=on?q.s:0, m=on?q.m:'', f=clamp(s/7,0,1.3);
    if((lfoT-=dt)<=0){ lfoT=rnd(.04,.13); lfoG=rnd(.72,1.18); } lfo+=(lfoG-lfo)*Math.min(1,dt*22);
    // toczenie
    const roll=m==='ground'||m==='wall', soft=q.mat==='soft', rough=q.mat==='cobble', wood=q.wood&&roll, base=roll?Math.pow(clamp(s/6,0,1.4),.75)*(q.man?.72:1)*(1+.22*q.steer*Math.min(1,s/4)):0, cut=roll?.018:.008;
    const smooth=q.mat==='granite'||q.mat==='monument'?.8:1;
    set('roll',soft||wood?0:base*(rough?.35:.62)*smooth*(1-.35*clamp(f-.45,0,1)),.72+.085*s,1100+s*900,cut);
    set('rollfast',soft||wood||rough?0:base*.42*clamp((s-2.2)/4,0,1),.8+.05*s,1500+s*900,cut);
    set('rollrough',rough?base*.75:soft?base*.3:0,.75+.07*s,soft?420:5200,cut);
    set('rollwood',wood?base*.8:0,.8+.06*s,5000,cut);
    seams(q,dt,on&&live(),shot);
    // kółka kręcą się w powietrzu i powoli zwalniają
    if(roll)spinV=s; else spinV*=Math.exp(-dt*(m==='air'?.35:2.2)); set('spin',m==='air'?clamp(spinV/6,0,1)*.085:0,.7+.075*spinV,9000,m==='air'?.03:.05);
    // grind i slajd
    const gr=m==='grind', gs=clamp(s/4.5,.15,1.3), ga=gr?(.45+.55*gs)*lfo:0, sl=q.fam===2;
    set('grindm',gr&&q.rail&&!sl?ga*.62:0,.82+.05*s,3200+s*1300,.012); set('slidem',gr&&q.rail&&sl?ga*.62:0,.82+.045*s,3600+s*900,.012);
    set('grindc',gr&&!q.rail&&!sl?ga*.7:0,(q.wood?.78:.86)+.045*s,q.wood?2200:9000,.012); set('slidec',gr&&!q.rail&&sl||q.scrape&&on?(q.scrape?.3:ga*.62):0,.84+.045*s,q.wood?2400:8000,.012);
    ring.gain.setTargetAtTime(gr&&q.rail?(sl?.32:.5)*gs:0,c.currentTime,.03);
    // powerslide, revert i hamowanie butem
    set('cess',on&&q.slide&&m!=='grind'?clamp(.18+s*.1,0,.72)*lfo:0,.8+.055*s,2600+s*1100,.02);
    set('shoe',on&&q.brake&&m==='ground'&&s>.3?.05+.02*s:0,0,650+s*160,.03);
    set('wind',on?.004+.0042*s*s*.35:0,0,260+s*70,.12);
    if(bed.birds&&(birdT-=dt)<0){ birdT=rnd(5,14); bed.birds.g.gain.setTargetAtTime(rnd(0,.075),c.currentTime,1.4); }
    if(on) for(const e of q.ev) event(e,q); was=q;
  }

  function event(e,q,play=shot){
    const wood=q.wood, soft=q.mat==='soft', v=e.v||0;
    // main.js zamienia step na push także w zapisie powtórki. Odpychanie na desce zostaje osobno.
    if(e.t==='step'||(e.t==='push'&&q.m==='walk')||(e.t==='land'&&e.foot)){
      const down=e.t==='land', speed=clamp((down?q.s:v||q.s)/4.4,0,1);
      const level=down ? .53+.19*clamp(v/4,0,1) : .28+.245*speed;
      play('step',level*(soft ? .67 : 1),{
        rate:down ? .86 : .91+.14*speed, lp:soft ? 1450 : wood ? 3500 : 4700+speed*2300, hp:55
      });
      return;
    }
    if(e.t==='pop'){ const g=.62+.1*clamp(v,0,4); play(wood?'popw':'pop',g); if(was.m==='grind')play(was.rail?'offm':'offc',.55); }
    else if(e.t==='catch')play('catch',.22,{hp:260,rate:1.12});
    else if(e.t==='late')play('catch',.42,{rate:1.25,hp:300});
    else if(e.t==='land'){ const k=clamp(v/5.5,.12,1.1); if(soft){ play('low',.5*k+.15,{lp:700}); thud(95,45,.13,.28*k); } else { play(wood?'landw':'land',.42+.55*k,{rate:1.04-.1*k}); play('low',.42*k*k,{lp:650}); if(!e.clean)play('skid',.3*k+.1); } }
    else if(e.t==='push')play('push',soft?.2:.42+.02*q.s,{rate:.96});
    else if(e.t==='grind'){ if(e.rail||e.mat==='red'){ play('onm',.72); } else play('onc',.8,wood?{lp:2600,rate:.85}:{}); }
    else if(e.t==='exit')play(was.rail?'offm':'offc',.5);
    else if(e.t==='bump')play('bump',.55+.08*clamp(v,0,4));
    else if(e.t==='slide'&&q.m!=='air')play('skid',clamp(.12+q.s*.06,0,.5));
    else if(e.t==='scrape')play('onc',.35,{hp:400});
    else if(e.t==='bail'){ play('bail',.9); play('low',.6,{lp:500,at:.05}); thud(110,40,.24,.55); play('drop',.35,{at:rnd(.28,.42),rate:1.1}); }
    else if(e.t==='respawn')play('drop',.3);
    else if(e.t==='mark')play('catch',.35,{rate:1.6,hp:500});
  }

  return {
    // przeglądarka włącza dźwięk dopiero po dotknięciu, kliknięciu albo klawiszu; przycisk pada jej nie wystarcza
    unlock(){ if(!c){ const C=window.AudioContext||window.webkitAudioContext; if(!C)return; try{ graph(new C({latencyHint:'interactive'})); load(); }catch(e){ c=null; return; } } if(c.state!=='running'&&!document.hidden)c.resume().catch(()=>{}); },
    get blocked(){ return !!c&&c.state!=='running'; }, get ready(){ return ready; }, get ctx(){ return c; }, bed, bank,
    volume(v,a){ vol=v; ambVol=a; if(c){ out.gain.setTargetAtTime(v,c.currentTime,.02); amb.gain.setTargetAtTime(a,c.currentTime,.05); } },
    hidden(h){ previous=null; if(c)(h?c.suspend():c.resume()).catch(()=>{}); },
    state,frame,event,seams,
    reset(){ if(c&&!off)c.close(); c=null; ready=false; for(const o of [buf,bank,bed])for(const k in o)delete o[k]; was={}; previous=null; off=false; },
    async offline(ctx){ off=true; graph(ctx); await load(); return this; }
  };
})();
