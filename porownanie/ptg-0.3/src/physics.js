
// Fizyka deski i jazdy. Układ (u, v, h): u wschód, v północ, h góra, metry i sekundy. Krok najwyżej 1/240 s.
// Wejście z pada: lx,ly,rx,ry (góra = +1), lt,rt 0..1, a,b,x,y,lb,rb.
const Phys = ((W) => {
  const PI = Math.PI, TAU = PI*2; let DT = 1/240;   // krok dopasowany do odświeżania ekranu, nigdy dłuższy niż 1/240 s
  const clamp=(x,a,b)=>x<a?a:x>b?b:x, wrap=a=>{a=(a+PI)%TAU; if(a<0)a+=TAU; return a-PI;};
  const foldPi=a=>{a=wrap(a); if(a>PI/2)a-=PI; if(a<-PI/2)a+=PI; return a;};
  // P2. Jednostki SI. Prędkość jazdy S.s wzdłuż nawierzchni, g.s w rzucie poziomym.
  const AG = 9.81;
  const SNAP = .052, TAILA = .34;                 // od strzału gałką do uderzenia ogona w ziemię; kąt deski w tej chwili
  const DEF = { goofy:false, fb:false, stickTurn:true, pop:1, flip:1, spin:1, turn:1, magnet:1, push:1, friction:1, gravity:1, autoCatch:true };
  const cfg = Object.assign({}, DEF);
  const S = {};                                   // stan
  let events = [];
  const ev=(t,d)=>events.push(Object.assign({t},d));

  let pf={x:0,y:0},pb={x:0,y:0},fv=0,bv=0;
  // P2. Punkt pod środkiem pozostaje zabezpieczeniem przy schodach i progach.
  // Kolejność kół: przednie lewe, prawe, tylne lewe, prawe. Siły / ciężar.
  const surfaces={
    tile:[1,1,1], concrete:[1.18,.97,1.26], granite:[.88,.94,.93],
    metal:[.78,.81,.82], cobble:[1.8,.89,1.55], lawn:[4,.39,2]
  };
  function chassis(){
    return {x:0,y:0,dx:0,dy:0,front:.5,back:.5,grip:1,drag:1,lift:0,sl:0,cx:0,
      wheels:Array.from({length:4},()=>({query:{},load:.25,touch:true})),
      trucks:[{angle:0,w:0},{angle:0,w:0}]};
  }
  function spring(q,x,v,goal,k,d){
    q[v]+=((goal-q[x])*k-d*q[v])*DT;
    q[x]+=q[v]*DT;
  }
  function pressure(F,i){
    const c=S.chassis;
    const nose=clamp(F.f.y,0,1),tail=clamp(-F.b.y,0,1);
    // Przesunięcie środka masy wzdłuż deski i w prawo w metrach.
    const manual=S.man?-S.man.d*.091:0;
    spring(c,'x','dx',clamp(.17*(nose-tail)+manual+(S.braking?.064:0),-.20,.20),235,26);
    const side=S.mode==='grind'?(i.rt-i.lt)*.075+(F.f.x+F.b.x)*.04:S.steer*.062;
    spring(c,'y','dy',side,168,21);
    c.front=clamp(.5+c.x/.416,.015,.985); c.back=1-c.front;
  }
  function contacts(f){
    const c=S.chassis, w=c.wheels;
    const sl=slopeAt(S.u,S.v,f[0],f[1]),cx=slopeAt(S.u,S.v,-f[1],f[0]);
    const right=clamp(.5+c.y/.156,.04,.96);
    let load=0, mask=0;
    for(let j=0;j<4;j++){
      const a=j<2?.208:-.208,b=j%2?-.078:.078,r=w[j];
      r.h=W.ground(S.u+f[0]*a-f[1]*b,S.v+f[1]*a+f[0]*b,r.query);
      r.mat=r.query.soft?'lawn':r.query.p.mat;
      const gap=r.h-S.h-sl*a-cx*b;
      const raised=S.man&&S.man.p>.035&&S.man.d*a>0;
      r.touch=!raised && gap>-.047 && gap<.047;
      r.load=r.touch?(j<2?c.front:c.back)*(j%2?right:1-right)*clamp(1+gap*30,.08,2):0;
      if(r.touch)mask|=1<<j;
      load+=r.load;
    }
    let grip=0,drag=0;
    for(const r of w){
      if(load>0)r.load/=load;
      const mat=surfaces[r.mat]||surfaces.tile;
      grip+=r.load*mat[1];drag+=r.load*mat[0];
    }
    c.drag=drag||1;c.grip=grip||1;c.mask=mask;
    // Płaszczyzna podparcia z obu osi. Nie uśredniamy nad krawędzią uskoku.
    c.sl=sl;c.cx=cx;c.lift=0;
    if(mask===15){
      const a=w[0].h,b=w[1].h,d=w[2].h,e=w[3].h;
      c.sl=(a+b-d-e)/.832;c.cx=(a-b+d-e)/.312;
      c.lift=clamp((a+b+d+e)*.25-S.h,-.019,.032);
    }
    const l=w[0].load+w[1].load;
    for(let j=0;j<2;j++){
      const t=c.trucks[j],mass=j?1-l:l,drive=S.steer*cfg.turn;
      // Sprężystość gum trucków oraz tłumienie po zmianie kierunku.
      const goal=(j?-1:1)*.142*drive*(.68+.64*mass);
      spring(t,'angle','w',goal,650+mass*200,43);
    }
    const k0=Math.tan(c.trucks[0].angle), k1=Math.tan(c.trucks[1].angle);
    return 2*(k0*l-k1*(1-l))/.416;
  }
  function grindBalance(g,sl){
    // Wychylenie w poprzek przeszkody. Pomoc maleje z czasem.
    const c=S.chassis, support=g.e.rail?.049:.086;
    const target=c.y+c.x*Math.sin(g.rel)*.36;
    const help=clamp(1.15-.32*g.T,.32,1);
    const torque=9.81*(target+.42*g.balance);
    g.vel+=(torque-(3.5+help*7.7)*g.balance-3.85*g.vel)*DT;
    g.balance+=g.vel*DT;
    if(Math.abs(g.balance)*.81<support||g.T<.15)return false;
    const kick=1.17*Math.sign(g.balance),x=g.e.d[0]*g.dir,y=g.e.d[1]*g.dir;
    S.vu=x*g.s+y*kick;S.vv=y*g.s-x*kick;S.vh=g.s*sl;
    exitGrind();S.grindCd=.28;return true;
  }
  // Po impulsie stopą deska zachowuje prędkość kątową niezależnie od ciała.
  // Wspomaganie zatrzymuje obrót na zadanym kącie. Bez niego wymagamy chwytu.
  function rotateFree(p,key,target,speed,assist){
    const k=key==='roll'?'omegaRoll':'omegaYaw',x=p[key];
    if(!target)return x;
    let v=p[k]||0;
    const sign=Math.sign(target);
    if(!v||Math.sign(v)!==sign||p.dbl&&!p.boosted){
      v=sign*speed;
      if(p.dbl&&key==='roll')p.boosted=true;
    }
    v*=Math.exp(-.115*DT);
    if(assist&&(target-x-v*DT)*sign<=0){p[k]=0;return target;}
    p[k]=v;return x+v*DT;
  }
  function reset(p){
    S.chassis=chassis();
    pf={x:0,y:0};pb={x:0,y:0};fv=bv=0;S.safeT=S.lateT=0;
    S.slideN=false;S.away=0;S.pr=0;S.scoopSide=0;
    Object.assign(S,{ u:p.u,v:p.v,h:W.ground(p.u,p.v),yaw:p.yaw,mode:'ground',s:0,lat:0,vu:0,vv:0,vh:0,slope:0,cross:0,
      stance:p.stance||(cfg.goofy?-1:1), by:0,br:0,bp:0,wy:0,wr:0,wp:0, steer:0,lean:0,crouch:0,push:-1,pushSide:0,load:null,loadT:0,snap:null,zoneT:0,man:null,
      airT:0,spin:0,spinAcc:0,flip:null,caught:true,tweakArmed:false,popT:9,nollie:false,g:null,visYaw:0,impact:0,slide:0,grindCd:0,wallCd:0,wind:0,spinK:1,grabbing:false,grabT:0,oneT:0,grabN:null,pend:null,
      feet:1,bailT:0,ep:0,stall:null,hippie:-1,plant:null,cave:-1,wall:null,one:0,late:null,slideT:0,slideD:0,prevSp:false,fN:0,bN:0,soft:false,trick:null,combo:[],comboT:0,braking:false,prevRB:false,prevA:false,prevAny:false,landT:9,time:S.time||0,air0:0 });
    if(!S.safe) S.safe={u:p.u,v:p.v,yaw:p.yaw,stance:S.stance};
  }
  const fwd=()=>[Math.cos(S.yaw),Math.sin(S.yaw)];

  function feet(i){
    const L={x:i.lx,y:i.ly},R={x:i.rx,y:i.ry};
    return S.stance>0||cfg.fb?{f:L,b:R}:{f:R,b:L};
  }
  function slopeAt(u,v,du,dv){
    // Pionowy uskok nie jest rampą. Nie różniczkuj wysokości przez ścianę.
    const ds=.035,h=W.ground(u,v), a=W.ground(u+du*ds,v+dv*ds)-h, b=h-W.ground(u-du*ds,v-dv*ds);
    const okA=Math.abs(a)<.053,okB=Math.abs(b)<.053;
    return okA?(okB?(a+b)/(2*ds):a/ds):okB?b/ds:0;
  }

  // ── nazwy ──
  // t: flips (+ kick / - heel), shuv (półobroty, + frontside), body (stopnie, + frontside), sp: ruch specjalny, late: spóźniony trick
  function trickName(t){
    // jazda tyłem: strony liczymy dla naturalnego ustawienia
    const fk=t.sw&&t.nollie?-1:1, sh=t.shuv*fk;
    const body=Math.round(t.body/180)*180*fk, ab=Math.abs(body), side=body>0?'FS':'BS';
    const k=Math.abs(t.flips), kick=t.flips>0, as=Math.abs(sh); let n='',used=false;
    const mul=k===2?'Double ':k===3?'Triple ':k>3?k+'x ':'', same=as&&Math.sign(sh)===Math.sign(body);
    if(t.sp){ n=t.sp; if(as&&!t.spS) n=(as>1?as*180+' ':sh>0?'FS ':'BS ')+n; }
    else if(k){
      if(!as) n=mul+(kick?'Kickflip':'Heelflip');
      else if(k===2&&as===1&&(kick?sh<0:sh>0)) n=kick?'Nightmare Flip':'Daydream Flip';
      else if(kick) n=sh<0?(as===1?mul+'Varial Kickflip':as===2?mul+'360 Flip':'540 Flip'):(as===1?mul+'Hardflip':'360 Hardflip');
      else n=sh>0?(as===1?mul+'Varial Heelflip':as===2?mul+'Laser Flip':'540 Heelflip'):(as===1?mul+'Inward Heelflip':'360 Inward Heelflip');
    } else if(as) n=(sh>0?'FS ':'BS ')+(as===1?'Pop Shove-it':as*180+' Shove-it');
    if(t.under&&k) n+=' Underflip';
    if(ab&&!t.sp&&!t.under&&as){
      const fl=k?(kick?' Flip':' Heelflip'):'';
      if(same&&ab===180&&as===1){ n=k?side+' Bigspin'+fl:side+' Bigspin'; used=true; }
      else if(same&&ab===180&&as===2){ n=side+' Biggerspin'+fl; used=true; }
      else if(same&&ab===360&&as===1){ n=k?side+' Gazelle'+fl:side+' Gazelle Spin'; used=true; }
      else if(!same&&ab===180&&as===1){ n=(k?mul+(kick?'Kickflip ':'Heelflip '):side+' ')+'Body Varial'; used=true; }
    }
    if(ab&&!used){ if(k&&!as&&ab===180&&!t.sp&&!t.under) n=side+' '+mul+(kick?'Flip':'Heelflip'); else n=side+' '+ab+(n?' '+n:''); }
    if(t.plant) n=t.plant+(n?' '+n:'');
    if(t.late) n=(n?n+' ':'')+t.late;
    if(t.grab) n=(n?n+' ':'')+t.grab;
    if(t.foot) n=(n?n+' ':'')+t.foot;
    if(fk<0) return n==='BS 180'?'Half Cab':n==='BS 360'?'Full Cab':n?'Fakie '+n:'Fakie Ollie';
    if(t.plant) return (t.sw?'Switch ':'')+n;
    if(!n) n=t.nollie?'Nollie':'Ollie'; else if(t.nollie) n='Nollie '+n;
    if(t.sw) n='Switch '+n;
    return n;
  }
  function pushTrick(name){ S.combo.push(name); S.comboT=0; ev('trick',{name,combo:S.combo.slice()}); }

  // ── upadek ──
  function bail(why){
    if(S.mode==='bail') return;
    const f=fwd(); if(S.mode==='ground'){ S.vu=f[0]*S.s; S.vv=f[1]*S.s; S.vh=S.s*S.slope; }
    S.mode='bail'; S.bailT=0; S.load=null; S.snap=null; S.man=null; S.flip=null; S.g=null; S.push=-1; S.combo=[]; S.stall=null; S.wall=null; S.hippie=-1; S.cave=-1; S.plant=null;
    ev('bail',{why,v:Math.hypot(S.vu,S.vv,S.vh)});
  }

  // ── wybicie ──
  // Wybicie ma dwie fazy, tak jak w prawdziwym ollie: nogi się prostują, a ogon schodzi do ziemi, dopiero potem deska odrywa się od podłoża.
  // W tym czasie pamiętamy największe wychylenie obu gałek, żeby krótki ruch też się liczył.
  function strike(i,front,back,flick,kind){
    if(S.mode!=='ground') return pop(i,front,back,flick,kind);
    S.snap={T:0,flick,kind,f:{x:front.x,y:front.y},b:{x:back.x,y:back.y},e:S.load==='nollie'||S.load==='nalt'?-1:1}; S.push=-1;
  }
  function stepSnap(i,front,back,now){
    const Q=S.snap, nol=Q.e<0, keep=(o,q,k)=>{ if(Math.hypot(q.x*k,q.y)>Math.hypot(o.x*k,o.y)){ o.x=q.x;o.y=q.y; } }; Q.T+=DT;
    keep(Q.f,front,nol?1.6:1.15); keep(Q.b,back,nol?1.15:1.6); const sc=nol?front:back; if(Math.abs(sc.x)>.5) S.scoopSide=Math.sign(sc.x);
    Q.flick=Math.max(Q.flick,nol?bv:fv); S.crouch*=1-Math.min(1,DT*30); const k=Math.min(1,Q.T/SNAP); S.bp=Q.e*TAILA*k*k;
    if(now||k>=1){ S.snap=null; const big=Math.hypot(sc.x,sc.y)>.55; pop(i,Q.f,nol||!big?Q.b:back,Q.flick,Q.kind); if(S.mode==='air'){ S.bp=Q.e*TAILA*Math.max(.4,k); } }
  }
  function pop(i,front,back,flick,kind){
    const f=fwd(), ld=S.load, alt=ld==='alt'||ld==='nalt', nol=ld==='nollie'||ld==='nalt', fl=nol?back:front, sc=nol?front:back, sw=S.stance!==(cfg.goofy?-1:1);
    const charge=clamp((S.loadT-.045)/.265,0,1);
    const depth=.43+.57*charge*(2-charge);
    const hold=(S.mode==='ground')&&(i.lb||i.rb); if(!kind&&hold) kind=(S.stance>0?i.rb:i.lb)?'Boneless':'Fastplant';
    const hgt=.615*cfg.pop*depth*(.79+.21*clamp(flick/13,0,1))*(kind==='Boneless'?1.35:kind==='Fastplant'?1.25:1);
    const vPop=Math.sqrt(2*AG*hgt);
    let vu,vv,vh;
    if(S.mode==='grind'){ const g=S.g; if(!g.named) nameGrind(); S.pend=null; vu=g.e.d[0]*g.dir*g.s; vv=g.e.d[1]*g.dir*g.s; vh=g.e.sl*g.dir*g.s+vPop*.85;
      const k=(i.rt-i.lt); const lft=[-Math.sin(S.yaw),Math.cos(S.yaw)]; let o=-k*1.4; if(Math.abs(k)<.2&&g.out) { vu+=g.out[0]*.55; vv+=g.out[1]*.55; } vu+=lft[0]*o; vv+=lft[1]*o; S.grindCd=.28; }
    else {
      const along=S.s/Math.hypot(1,S.slope);
      vu=f[0]*along-f[1]*S.lat; vv=f[1]*along+f[0]*S.lat; vh=along*S.slope+vPop;
    }
    S.vu=vu;S.vv=vv;S.vh=vh; S.mode='air'; S.airT=0; S.popT=0; S.nollie=nol; S.caught=true; S.tweakArmed=false; S.spinAcc=0; S.air0=S.h;
    S.spinK=1+.48*clamp((S.wind-.10)/.22,0,1); S.spin=(i.lt-i.rt)*(2.3+6.8*(S.spinK-1))*cfg.spin; S.wp=(nol?-1:1)*(6.6+2.6*depth); S.load=null; S.man=null; S.push=-1; S.visYaw=0;
    S.g=null; S.snap=null; S.trick={flips:0,shuv:0,body:0,nollie:nol,sw,popped:true}; S.ep=0; S.late=null; S.grabT=0; S.oneT=0; S.plant=null; S.stall=null; S.wall=null; S.grabFree=!(i.lb||i.rb);
    if(kind&&kind!=='Pressure'){ S.trick.plant=kind; S.plant={k:kind,T:0,u:S.u,v:S.v,h:S.h}; if(kind!=='No Comply') S.trick.nollie=false; }
    S.flip={roll:0,rollT:0,yaw:0,yawT:0,pit:0,pitT:0,flick:0,scoop:0,p:0,open:!kind,alt,sp:false};
    if(kind==='Pressure'){ const d=Math.sign(S.pr)*(nol?-1:1), F=S.flip; F.yawT=d*PI; S.trick.shuv=d*S.stance; const kick=S.trick.shuv<0; F.rollT=(kick?-S.stance:S.stance)*TAU; F.flick=.8; F.sp=true; S.trick.flips=0; S.trick.sp=kick?'Pressure Flip':'Pressure Heelflip'; S.trick.spS=true; S.caught=false; }
    else if(!kind) readFlick(fl,sc); ev('pop',{v:vPop});
  }
  function readFlick(fl,sc){
    const F=S.flip; if(!F||!F.open||F.sp) return; const e=S.nollie?-1:1;           // e: kierunek "do nosa" dla stopy strzelającej
    // drugi zestaw (gałka strzelająca pchnięta w przeciwną stronę przed strzałem): flipy przez nos i ogon
    if(F.alt&&Math.abs(fl.y)>.62&&Math.abs(fl.x)<Math.abs(fl.y)*.62&&!F.rollT){ const up=fl.y*e>0; F.pitT=(up?-1:1)*e*PI; F.rollT=S.stance*PI*(up?1:-1); F.flick=1; F.sp=true; F.half=true; S.trick.sp=up?'Dolphin Flip':'Monster Flip'; S.trick.spS=true; S.caught=false; return; }
    if(Math.abs(fl.x)>.5 && Math.abs(fl.x)>Math.abs(fl.y)*.62 && !F.rollT){
      const kick=fl.x*S.stance<0; F.rollT=(kick?-S.stance:S.stance)*TAU; F.flick=Math.min(1,Math.hypot(fl.x,fl.y)); S.trick.flips=kick?1:-1; S.caught=false; F.side=Math.sign(fl.x); }
    // impossible: gałka strzelająca robi pół koła, z dołu bokiem do góry
    if(!F.alt&&sc.y*e>.55&&Math.abs(sc.x)<sc.y*e*.55&&!F.rollT&&S.scoopSide){ F.yawT=0; S.trick.shuv=0; F.pitT=e*TAU; F.sp=true; F.flick=1; F.side=S.scoopSide; S.trick.sp='Impossible'; S.trick.spS=true; S.caught=false; return; }
    const m=Math.abs(sc.x);
    if(m>.38){ // 180: gałka do boku, choćby do oporu. 360: łuk wyraźnie za bok, w drugą stronę
      const turns=sc.y*e>.34&&Math.hypot(sc.x,sc.y)>.8&&S.popT<.06&&!F.alt?2:1; if(turns>Math.abs(S.trick.shuv)){ const dir=Math.sign(sc.x)*(S.nollie?-1:1); F.omegaYaw=0; F.yawT=dir*PI*turns; S.trick.shuv=dir*S.stance*turns; S.caught=false; } }
    if(F.alt&&F.rollT&&F.yawT&&!F.dbl){ const k=S.trick.flips,h=S.trick.shuv; if(k*h<0){ F.dbl=true; F.rollT*=2; S.trick.flips*=2; } }
  }
  // spóźniony trick: deska już złapana, jedna gałka strzela w bok, druga puszczona
  function lateFlick(front,back){
    if(!S.tweakArmed||S.late||S.popT<.18&&S.popT<9||!S.trick||S.grabbing||timeLeft()<.27) return;
    const mf=Math.hypot(front.x,front.y),mb=Math.hypot(back.x,back.y), fr=Math.abs(front.x)>.85&&mb<.25, bk=Math.abs(back.x)>.85&&mf<.25;
    if(!fr&&!bk){ S.lateT=0; return; } S.lateT=(S.lateT||0)+DT; if(S.lateT<.05) return;
    const F=S.flip={roll:0,rollT:0,yaw:0,yawT:0,pit:0,pitT:0,flick:1,open:false,sp:true,fast:1.75}; S.by=foldPi(S.by); F.by0=0; S.caught=false; S.lateT=0;
    if(fr){ const kick=front.x*S.stance<0; F.rollT=(kick?-S.stance:S.stance)*TAU; S.late=S.trick.late=kick?'Late Kickflip':'Late Heelflip'; }
    else { const d=Math.sign(back.x); F.yawT=d*PI; S.late=S.trick.late='Late '+(d*S.stance>0?'FS':'BS')+' Shove-it'; }
    if(!S.trick.popped) S.trick.popped=true; ev('late',{});
  }
  const GR={F:['Melon','Mute','Nosegrab','Seatbelt'],B:['Stalefish','Indy','Crail','Tailgrab']};
  function grabName(i,front,back){
    const f=S.stance>0?i.lb:i.rb, b=S.stance>0?i.rb:i.lb, a=Math.hypot(front.x,front.y)>Math.hypot(back.x,back.y)?front:back, m=Math.hypot(a.x,a.y)>.5;
    const ver=m&&Math.abs(a.y)>Math.abs(a.x), toe=a.x*S.stance>0;
    if(f&&b) return ver?(a.y>0?'Rocket Air':'Truckdriver'):'Double Grab';
    if(ver) return f?(a.y>0?'Nosegrab':'Seatbelt'):(a.y>0?'Crail':'Tailgrab');
    if(f) return m&&toe?'Mute':'Melon'; return m&&!toe?'Stalefish':'Indy';
  }

  // ── krawędzie ──
  function tryGrind(front,back){
    if(S.grindCd>0||S.airT<.07||S.vh>.7||Math.abs(S.spin)>6.6) return false;
    const F0=S.flip, up=Math.abs(wrap(S.br-PI)), opp=front.x*back.x<-.12, dark=!!F0&&!S.caught&&F0.rollT&&opp&&up<1.0;
    if(F0&&!S.caught&&!dark&&(F0.pitT||Math.abs(F0.rollT-F0.roll)>1.1||Math.abs(F0.yawT-F0.yaw)>1.0)) return false;
    if(!cfg.autoCatch&&!S.caught&&!dark&&!F0?.sp)return false;
    const mg=cfg.magnet; let best=null,bd=1e9;
    for(const e of W.edges){
      if(S.u<Math.min(e.a[0],e.b[0])-.6||S.u>Math.max(e.a[0],e.b[0])+.6||S.v<Math.min(e.a[1],e.b[1])-.6||S.v>Math.max(e.a[1],e.b[1])+.6) continue;
      const t=(S.u-e.a[0])*e.d[0]+(S.v-e.a[1])*e.d[1]; if(t<-.12||t>e.len+.05) continue;
      const pu=e.a[0]+e.d[0]*t,pv=e.a[1]+e.d[1]*t,d=Math.hypot(S.u-pu,S.v-pv),he=e.a[2]+e.sl*t;
      // Ten sam układ kontaktu dla płaskiej krawędzi i pochylonej poręczy.
      const across=Math.abs(Math.sin(S.yaw+S.by-Math.atan2(e.d[1],e.d[0])));
      const tolerance=(e.rail?.105:.121)*mg + .012 + .051*across;
      if(d>tolerance) continue;
      const dh=S.h-he, closing=S.vh-e.sl*(S.vu*e.d[0]+S.vv*e.d[1]);
      if(closing>.09||dh<-.057*mg || dh>.029+Math.max(0,-closing)*DT*1.35)continue;
      const vt=S.vu*e.d[0]+S.vv*e.d[1],sp=Math.hypot(S.vu,S.vv); if(Math.abs(vt)<.9||Math.abs(vt)/sp<.76) continue;
      const score=d+.65*Math.abs(dh);if(score<bd){bd=score;best={e,t:clamp(t,0,e.len),vt};}
    }
    if(!best) return false;
    const {e,t,vt}=best,dir=vt>0?1:-1,d=[e.d[0]*dir,e.d[1]*dir],left=[-d[1],d[0]];
    const pu=e.a[0]+e.d[0]*t,pv=e.a[1]+e.d[1]*t;
    let side=(S.u-pu)*left[0]+(S.v-pv)*left[1]; const vl=S.vu*left[0]+S.vv*left[1]; if(Math.abs(vl)>.15) side=-vl;   // skąd przyjechał: + lewa
    side=side>=0?1:-1; if(e.n) side=(e.n[0]*left[0]+e.n[1]*left[1])>0?1:-1;
    const travel=Math.atan2(d[1],d[0]); settle(); S.ep=0; const ang=foldPi(S.yaw+S.by-travel), spun=S.trick?Math.abs(Math.round(S.spinAcc/PI)):0, clean=!S.trick||(!S.trick.flips&&!S.trick.shuv&&!S.trick.sp);
    const face=S.stance>0?-1:1, fs=(face===-side);
    const g=S.g={e,t,dir,s:Math.abs(vt)*.97,side,fs,ang,spun:clean&&spun===1,dark,T:0,out:e.n,travel,balance:0,vel:clamp(-vl*.28,-.38,.38),name:'',fam:0,rel:0,pit:0,off:0,mu:.08,named:false};
    if(S.trick&&g.spun) g.spinName=trickName(Object.assign({},S.trick,{body:S.spinAcc*S.stance*180/PI})); setGrind(front,back,true);
    if(!g.spun) finishTrick(true); else S.pend=S.trick, S.trick=null;
    S.mode='grind'; S.load=null; S.impact=clamp(-S.vh/6,0.1,.6); S.vh=0; S.flip=null; S.caught=true; S.late=null; if(dark) S.br=PI; ev('grind',{rail:e.rail,mat:e.mat});
    return true;
  }
  // Rodzaj grindu: kąt deski z ustawienia w locie albo z gałek w bok, docisk nosa i ogona z gałek w górę i w dół.
  function setGrind(front,back,first){
    const g=S.g, fy=front.y, by=back.y, L=(back.x-front.x)/2, x=Math.abs(L), nose=fy>.4, tail=by<-.4, dn=tail&&fy<-.4, up=nose&&by>.4, opp=front.x*back.x<-.12;
    let fam=g.fam, a=g.ang; const deg=Math.abs(a)*180/PI;
    if(first) fam=deg<20?0:deg<62?1:2;
    if(first||g.T<.2){ if(opp||x>.3){ const both=dn||up; const w=(nose||tail)?(both&&x>.55?2:x>.15?1:0):x>.62?2:x>.25?1:0; if(w>=fam||first){ fam=w; a=Math.sign(L)||1; } } }
    const sg=Math.sign(a)||1, rel0=a, away=(sg>0?1:-1)!==g.side, rail=g.e.rail; let nm,mu,pit=0,off=0,rel=0;
    if(g.dark){ nm='Darkslide'; mu=.15; rel=sg*PI/2; }
    else if(fam===0){ nm=tail?'5-0':nose?'Nosegrind':'50-50'; mu=.075; pit=tail?.2:nose?-.2:0; }
    else if(fam===1){ mu=.1; rel=sg*.5; 
      if(dn){ nm=away?'Salad Grind':'Suski Grind'; pit=.26; off=-.2; }
      else if(up){ nm=away?'Overwilly':'Willy Grind'; pit=-.1; off=.2; }
      else if(tail){ nm=away?'Feeble':'Smith'; pit=-.13; off=-.2; if(g.spun) nm=away?'Hurricane':'Barley Grind'; }
      else { nm=away?'Crooked Grind':'Overcrook'; pit=-.2; off=.2; } }
    else { rel=sg*PI/2; mu=.17;
      if(dn){ nm='Bluntslide'; off=-.33; pit=.42; } else if(up){ nm='Nosebluntslide'; off=.33; pit=-.42; }
      else if(tail&&rail){ nm='Tailslide'; off=-.3; pit=.1; } else if(nose&&rail){ nm='Noseslide'; off=.3; pit=-.1; }
      else if(rail) nm=away?'Boardslide':'Lipslide'; else { nm=away?'Noseslide':'Tailslide'; off=away?.3:-.3; pit=away?-.12:.12; } }
    g.fam=fam; if(rel) g.ang=rel; nm=(g.fs?'FS ':'BS ')+nm; Object.assign(g,{mu,rel,pit,off}); g.want=nm;
  }
  function nameGrind(){ const g=S.g; if(g.named===g.want) return; const h=/Hurricane|Barley/.test(g.want); if(!g.named&&S.pend){ if(h) S.pend=null; else { S.trick=S.pend; S.pend=null; finishTrick(true); } }
    g.named=g.name=g.want; pushTrick(g.want); }
  // zamyka obrót deski do najbliższej poprawnej pozycji i przelicza ciało
  function settle(){
    const F=S.flip; if(F&&(F.rollT||F.yawT)){ S.br=wrap(S.br); const k=Math.round(S.by/PI); S.by-=k*PI; F.rollT=F.yawT=F.pitT=0; F.roll=F.yaw=F.pit=0; S.ep=0; }
  }
  function finishTrick(intoGrind){
    const t=S.trick; if(!t) return; t.body=S.spinAcc*S.stance*180/PI; S.trick=null;
    if(S.grabT>.12&&S.grabN&&!intoGrind) t.grab=S.grabN; if(S.oneT>.1) t.foot=S.footN; S.grabT=S.oneT=0;
    const body=Math.abs(Math.round(t.body/180)); if(!t.popped&&!body&&!t.grab&&!t.late) return; if(!t.popped&&!body&&t.grab){ pushTrick(t.grab); return; }
    if(intoGrind&&!t.flips&&!t.shuv&&!body&&!t.sp&&!t.plant&&!t.late) { if(t.nollie||t.sw) pushTrick(trickName(t)); return; }
    pushTrick(trickName(t));
  }

  // ── lądowanie ──
  function land(g,front,back,i){
    const F=S.flip; if(F&&F.lock) return landStall(g,F.lock); if(F&&!S.caught&&F.half&&Math.abs(F.rollT-F.roll)<.8) doCatch(true);
    if(!S.caught&&F&&!F.sp&&!cfg.autoCatch)return bail('Złap deskę przed lądowaniem');
    if(!S.caught&&F&&!F.sp&&(Math.abs(F.rollT-F.roll)>.83||Math.abs(F.yawT-F.yaw)>.87))return bail('Niedokończony obrót');
    let er=wrap(S.br), ey=foldPi(S.by); if(!S.caught&&F&&F.pitT&&Math.abs(F.pitT-F.pit)>1.1) return bail('Deska nieobrócona do końca');
    if(!S.caught&&F){ if(Math.abs(er)>.95||Math.abs(ey)>1.0) return bail(Math.abs(er)>.95?'Deska nieobrócona do końca':'Deska stanęła bokiem'); }
    else if(Math.abs(er)>.95) return bail('Deska nieobrócona do końca');
    const sp=Math.hypot(S.vu,S.vv);
    const su=slopeAt(S.u,S.v,1,0), sv=slopeAt(S.u,S.v,0,1); const flat=Math.abs(su)<1.2&&Math.abs(sv)<1.2; const vn=flat?(S.vh-su*S.vu-sv*S.vv)/Math.hypot(1,su,sv):S.vh;
    if(vn<-7.8) return bail('Za wysoki upadek');
    settle(); ey=foldPi(S.by);
    const bodyYaw=S.yaw; let bd=S.yaw+ey; const vdir=Math.atan2(S.vv,S.vu); let phi=sp>.8?foldPi(bd-vdir):0; const a=Math.abs(phi)*180/PI;
    if((a>53&&sp>1.6)||(a>40&&sp>4.5&&Math.abs(vn)>3.4)) return bail('Lądowanie bokiem do jazdy');
    finishTrick(false);
    // ciało i deska wracają do wspólnego kierunku
    S.yaw=bd; S.visYaw=wrap(bodyYaw-bd); 
    if(sp>.3&&Math.cos(S.yaw-vdir)<0){ S.yaw=wrap(S.yaw+PI); S.visYaw=wrap(S.visYaw); S.stance=-S.stance; }
    const f=fwd(); let along=S.vu*f[0]+S.vv*f[1]; const sl=clamp(slopeAt(S.u,S.v,f[0],f[1]),-1,1);
    const e=Math.hypot(1,sl); S.s=clamp((along+S.vh*sl)/e,-14,14); 
    S.lat=-S.vu*f[1]+S.vv*f[0]; S.slope=sl; S.s*=1-.22*clamp((a-9)/36,0,1); if(a>20){ ev('slide',{}); S.slide=.3; }
    S.h=g.h; S.mode='ground'; S.impact=clamp(-vn/6.5,.12,1); S.s*=1-.07*Math.max(0,S.impact-.35); S.landT=0; S.by=0; S.wy=0; S.wr=0; S.wp=0; S.flip=null; S.caught=true; S.load=null; S.zoneT=.2; S.vh=0; S.ep=0; S.grabbing=false; S.one=0; S.plant=null;
    ev('land',{v:-vn,clean:a<14&&Math.abs(er)<.35});
    if(S.s<0){ S.s=-S.s; S.yaw=wrap(S.yaw+PI); S.stance=-S.stance; }
  }

  // casper i primo: deska staje odwrócona albo na boku, wybicie gałką wraca na kółka
  function landStall(g,k){
    if(S.vh<-6) return bail('Za wysoki upadek'); const f=fwd(), t=S.trick; const nm=k==='primo'?'Primo':'Casper'; 
    if(t){ t.body=S.spinAcc*S.stance*180/PI; const b=Math.round(t.body/180)*180; pushTrick((b?(b>0?'FS ':'BS ')+Math.abs(b)+' ':'')+(t.nollie?'Nollie ':'')+nm); S.trick=null; }
    S.s=Math.max(0,S.vu*f[0]+S.vv*f[1]); S.lat=0; S.h=g.h; S.mode='ground'; S.vh=0; S.impact=.4; S.landT=0; S.stall={k,T:0,br:wrap(S.br)>0?1:-1}; S.br=S.stall.br*(k==='primo'?PI/2:PI); S.by=0; S.bp=0; S.ep=0; S.wp=0; S.flip=null; S.caught=true; S.load=null; S.grabbing=false; ev('land',{v:2,clean:true}); ev('scrape',{});
  }
  function stepStall(i,front,back){
    const Q=S.stall, f=fwd(); Q.T+=DT; S.comboT=0; S.s=Math.max(0,S.s-(Q.k==='primo'?4.2:3.2)*cfg.friction*DT); if(S.s>.5) S.slide=.08;
    S.yaw=wrap(S.yaw-clamp(i.rt-i.lt,-1,1)*2.2*DT); S.crouch+=(.55-S.crouch)*Math.min(1,DT*8);
    const nu=S.u+f[0]*S.s*DT,nv=S.v+f[1]*S.s*DT,h=W.ground(nu,nv,gq); if(Math.abs(h-S.h)>.05){ if(h>S.h) S.s=0; else { S.stall=null; return bail('Deska spadła z krawędzi'); } } else { S.u=nu;S.v=nv;S.h=h; }
    S.vu=f[0]*S.s;S.vv=f[1]*S.s; const m=Math.max(Math.hypot(front.x,front.y),Math.hypot(back.x,back.y)); if(m<.3) Q.free=true;
    if(Q.free&&(m>.75||i.a)){ const casper=Q.k==='casper', sx=Math.abs(front.x)>.6||Math.abs(back.x)>.6; S.stall=null; S.mode='air'; S.vh=2.75; S.airT=0; S.popT=0; S.nollie=false; S.caught=false; S.tweakArmed=false; S.spin=0; S.spinAcc=0; S.trick={flips:0,shuv:0,body:0,nollie:false,sw:false,popped:true,sp:casper?(sx?'Casper 360 Flip':'Casper Flip'):(sx?'Primo Shove Out':'Primo Flip'),spS:true};
      const r0=S.br; S.flip={roll:r0,rollT:r0>0?TAU:-TAU,yaw:0,yawT:sx?PI*(casper?2:1)*Math.sign(front.x+back.x||1):0,pit:0,pitT:0,flick:1,open:false,sp:true}; if(!casper) S.flip.rollT=0; ev('pop',{v:2.75}); }
  }

  function hitWall(p,u,v,vu,vv){
    const n=p?W.nearestEdgeNormal(p,u,v):[-vu,-vv].map(x=>x/(Math.hypot(vu,vv)||1)); const vn=vu*n[0]+vv*n[1];
    return {n,vn:-vn};
  }
  const gq={},g2={};

  // skręt lewą gałką w bok, tylko gdy nic nie jest szykowane do tricku
  function stickSteer(i,back){ if(!cfg.stickTurn||S.load||S.man) return 0; const x=i.lx,a=Math.abs(x); if(a<.22||a<Math.abs(i.ly)*.8) return 0; return Math.sign(x)*Math.min(1,(a-.22)/.7); }
  function stepGround(i,F){
    const {f:front,b:back}=F; let f=fwd(); if(S.stall) return stepStall(i,front,back);
    const spc=!!(i.left), rev=!!(i.right||(i.l3&&i.r3)); 
    if(spc&&!S.prevSp&&!S.load&&!S.man&&S.hippie<0&&S.cave<0){ if(S.s<.6){ S.cave=0; S.s=0; } else { S.hippie=0; S.push=-1; ev('hop',{}); } }
    if(S.cave>=0){ S.cave+=DT; S.s=0; if(S.cave>.42){ S.cave=-1; S.s=3.0; S.impact=.7; S.push=-1; pushTrick('Caveman'); ev('land',{v:2.5,clean:true}); } S.prevRB=rev; return; }
    if(S.hippie>=0){ S.hippie+=DT; if(S.hippie>.62){ S.hippie=-1; S.impact=.45; pushTrick('Hippie Jump'); ev('land',{v:2,clean:true}); } }
    // skręt: triggery pochylają deskę
    const sx=stickSteer(i,back), raw=sx||clamp(i.rt-i.lt,-1,1);
    const want=raw*(.50+.50*Math.abs(raw)); S.steer+=(want*(S.load&&!sx?.15:1)-S.steer)*Math.min(1,DT*(want*S.steer<0?11:9.5-Math.min(3.5,S.s*.5))); S.lean=S.steer*clamp(S.s/4,.25,1);
    // Dwie skrętne osie, rozstaw 416 mm. Łagodne ograniczenie przyczepności bocznej.
    const curve=contacts(f), chassisNow=S.chassis;
    const rate=S.s*curve/Math.hypot(1,curve*S.s*S.s/(6.1*chassisNow.grip)); 
    if(!S.braking) S.yaw=wrap(S.yaw-rate*DT); else S.yaw=wrap(S.yaw-rate*.35*DT);
    // odpychanie
    if((i.a||i.x)&&S.push<0&&S.hippie<0&&!S.man&&!S.load&&S.s<7.2&&S.landT>.12){ S.push=0; }
    if(S.push>=0){ const T=S.push; S.push+=DT; if(T<.16&&S.push>=.16) ev('push',{}); if(T>=.16&&T<.42) S.s+=DT/.26*(PI/2)*Math.sin(PI*(T-.16)/.26)*Math.max(.12,1.91*cfg.push*(1-S.s/8.1)); if(S.push>.82) S.push=-1; if(S.load) S.push=-1; }
    // opory, hamowanie
    let a=(.112*chassisNow.drag+.009*S.s*S.s+.096*Math.abs(S.steer)*Math.min(3,S.s))*cfg.friction; if(S.soft) a+=5.5; S.braking=false;
    if(i.b){ S.braking=true; const side=Math.abs(want)>.35; a+=(side?6.2:3.6)*chassisNow.grip; S.by+=((side?-Math.sign(want)*1.35:0)-S.by)*Math.min(1,DT*12); if(side&&S.s>1){S.slide=.1; S.slideT+=DT; S.slideD=-Math.sign(want); if(S.slideT>.3&&!S.slideN){ S.slideN=true; pushTrick((S.slideD*S.stance>0?'FS':'BS')+' Powerslide'); } } }
    else { S.by+=(0-S.by)*Math.min(1,DT*12); S.slideT=0; S.slideN=false; }
    if(S.man&&S.man.scrape) a+=5;
    const c=1/Math.sqrt(1+S.slope*S.slope);
    S.s-=AG*cfg.gravity*S.slope*c*DT; S.s-=Math.sign(S.s)*Math.min(Math.abs(S.s),a*DT);
    const lateral=DT*(i.b?3:8.2)*chassisNow.grip; S.lat-=clamp(S.lat,-lateral,lateral);
    if(S.s<-.12){ S.s=-S.s; S.yaw=wrap(S.yaw+PI); S.stance=-S.stance; S.slope=-S.slope; f=fwd(); S.push=-1; S.steer=-S.steer; return; }
    // revert
    if(rev&&!S.prevRB&&S.s>.6&&!S.load&&!S.man){ const d=Math.abs(want)>.1?-Math.sign(want):S.stance; pushTrick((d*S.stance>0?'FS':'BS')+' Revert'); S.stance=-S.stance; S.visYaw=-d*PI; S.s*=.95; ev('slide',{}); S.slide=.25; }
    f=fwd();
    // ruch i kolizje
    const mu=f[0]*S.s-f[1]*S.lat, mv=f[1]*S.s+f[0]*S.lat, sp=Math.hypot(mu,mv), du=mu*DT, dv=mv*DT, dist=sp*DT;
    const h0=S.h;
    if(sp>.02){
      const L=.30, k=.04, ux=mu/sp,uy=mv/sp;
      const hA=W.ground(S.u+ux*L,S.v+uy*L), hB=W.ground(S.u+ux*(L+k),S.v+uy*(L+k),gq);
      const hC=W.ground(S.u+du,S.v+dv,g2);
      let hit=null;
      if(hB-hA>.035+k*1.7&&hB-h0>.035) hit={p:gq.p,u:S.u+ux*(L+k),v:S.v+uy*(L+k)}; else if(hC-h0>.035+dist*1.7) hit={p:g2.p,u:S.u+du,v:S.v+dv};
      // Najazd po osi poręczy nie przecina odcinka szyny. Sprawdź również jego końce.
      if(!hit)for(const r of W.rails){
        if(S.hippie>.08&&S.hippie<.6&&Math.min(r.a[2],r.b[2])-h0>.2)continue;
        const dx=r.b[0]-r.a[0],dy=r.b[1]-r.a[1],len=Math.hypot(dx,dy),dir=dx*ux+dy*uy>0?1:-1;
        const end=dir>0?r.a:r.b,x=end[0]-S.u,y=end[1]-S.v,along=x*ux+y*uy;
        if(along>=0&&along<.31&&Math.abs(x*uy-y*ux)<.089&&end[2]-h0>.11){
          hit={n:[-dir*dx/len,-dir*dy/len]};break;
        }
      }
      if(!hit) for(const r of W.rails){ if(S.hippie>.08&&S.hippie<.6&&Math.min(r.a[2],r.b[2])-h0>.2) continue; const x=segX(S.u,S.v,S.u+ux*.32,S.v+uy*.32,r); if(x!==null&&r.a[2]+(r.b[2]-r.a[2])*x-h0>.12){ const e=[r.b[0]-r.a[0],r.b[1]-r.a[1]],l=Math.hypot(e[0],e[1]); hit={n:[-e[1]/l,e[0]/l]}; break; } }
      if(hit&&S.snap) return stepSnap(i,front,back,true);
      if(hit){ let n,vn; if(hit.n){ n=hit.n; vn=mu*n[0]+mv*n[1]; if(vn>0){n=[-n[0],-n[1]];vn=-vn;} vn=-vn; } else ({n,vn}=hitWall(hit.p,hit.u,hit.v,mu,mv));
        if(vn>0){ if((S.load||S.landT>.2)&&tryWall(n,vn,mu,mv,S.h,!!S.load)) return; if(vn>3.1) return bail('Uderzenie w przeszkodę'); 
          if(vn>.4) ev('bump',{v:vn});
          const tu=mu+n[0]*vn,tv=mv+n[1]*vn,ts=Math.hypot(tu,tv);
          if(ts>.75*sp&&ts>.5){ const y=Math.atan2(tv,tu); S.visYaw=clamp(S.visYaw+wrap(S.yaw-y),-1.2,1.2); S.yaw=y; S.s=ts*.94; S.lat=0; S.u+=n[0]*.004; S.v+=n[1]*.004; } else { S.s=0; S.lat=0; S.u+=n[0]*.012; S.v+=n[1]*.012; }
          S.h=Math.max(W.ground(S.u,S.v),h0-.02); return; } }
    }
    const nu=S.u+du*c, nv=S.v+dv*c, h1=W.ground(nu,nv,gq), rise=h1-h0; S.soft=gq.soft;
    S.u=nu;S.v=nv;
    if(rise<-(.045+dist*1.7)){ if(S.snap) return stepSnap(i,front,back,true); return leaveGround(mu*c,mv*c,S.s*S.slope*c); }
    const ns=clamp(chassisNow.mask===15?chassisNow.sl:slopeAt(nu,nv,f[0],f[1]),-1.7,1.7); const jump=Math.abs(rise)>.03;
    if(!jump){ const dv0=S.s*(S.slope-ns); if(dv0>2.0&&S.s>3.2){ S.h=h1; if(S.snap) return stepSnap(i,front,back,true); return leaveGround(mu*c,mv*c,S.s*S.slope*c); }
      if(ns-S.slope>.15) S.impact=Math.max(S.impact,clamp(S.s*(ns-S.slope)/9,0,.6));
      S.slope=ns; S.cross=clamp(chassisNow.cx,-1,1); }
    S.h=h1; S.vu=mu*c;S.vv=mv*c;
    // manual
    const z=-back.y, zn=front.y, zone=q=>q>.16&&q<.80; const wantM=!S.load&&S.hippie<0&&S.push<0&&!S.braking&&(zone(z)&&Math.abs(front.y)<.3?1:zone(zn)&&Math.abs(back.y)<.3?-1:0);
    if(wantM){ S.zoneT+=DT; if(!S.man&&S.zoneT>.13&&S.s>.4) S.man={d:wantM,T:0,p:0,omega:0,named:false}; } else S.zoneT=0;
    if(S.man){ const M=S.man, q=M.d>0?z:zn; M.T+=DT; // Moment grawitacji względem osi podparcia i korekta naciskiem stopy.
      const offset=-M.d*chassisNow.x, target=q>.1&&!S.load?.19+.32*(q-.5):-.055;
      const torque=9.81*(offset-.168+.55*M.p)/.61;
      M.omega+=(torque+52*(target-M.p)-9.8*M.omega)*DT;
      M.p=clamp(M.p+M.omega*DT,0,.395);
      S.bp=M.d*M.p; M.scrape=M.p>.342; if(M.scrape&&!M.sc){ev('scrape',{});} M.sc=M.scrape;
      if(M.T>.35&&!M.named){ M.named=true; pushTrick(M.d>0?'Manual':'Nose Manual'); }
      if((M.p<.015&&M.T>.15)||(M.scrape&&M.omega>.18&&M.T>.4)){ S.man=null; S.impact=Math.max(S.impact,.15);} S.comboT=0; }
    else S.bp+=(0-S.bp)*Math.min(1,DT*18);
    if(S.snap) stepSnap(i,front,back,false); else if(S.hippie<0) loadPop(i,front,back);
  }
  function leaveGround(vu,vv,vh){ S.vu=vu;S.vv=vv;S.vh=vh; S.mode='air'; S.airT=0; S.popT=9; S.spin=0; S.spinAcc=0; S.caught=true; S.tweakArmed=true; S.nollie=false; S.man=null; S.push=-1; S.air0=S.h; S.by=0; S.ep=0; S.late=null; S.grabT=S.oneT=0; S.grabFree=true; S.hippie=-1;
    S.flip={roll:0,rollT:0,yaw:0,yawT:0,pit:0,pitT:0,open:false}; S.trick={flips:0,shuv:0,body:0,nollie:false,sw:S.stance!==(cfg.goofy?-1:1),popped:false}; S.wp=0; S.load=null; }
  function segX(ax,ay,bx,by,r){ const cx=r.a[0],cy=r.a[1],dx=r.b[0]-cx,dy=r.b[1]-cy,ex=bx-ax,ey=by-ay,den=ex*dy-ey*dx; if(Math.abs(den)<1e-9) return null; const t=((cx-ax)*dy-(cy-ay)*dx)/den,q=((cx-ax)*ey-(cy-ay)*ex)/den; return t>=0&&t<=1&&q>=0&&q<=1?q:null; }

  // przygotowanie (gałka w dół) i wybicie (druga gałka)
  
  function loadPop(i,front,back){
    const gnd=S.mode==='ground';
    if(!S.load){ S.loadT=0; S.scoopSide=0; const fm=Math.hypot(front.x,front.y), bm=Math.hypot(back.x,back.y);
      if(back.y<-.8&&fm<.45) S.load='ollie'; else if(front.y>.8&&bm<.45) S.load='nollie'; else if(gnd&&back.y>.8&&fm<.45) S.load='alt'; else if(gnd&&front.y<-.8&&bm<.45) S.load='nalt';
      S.wind=0; S.crouch+=(0-S.crouch)*Math.min(1,DT*9); S.away=0; S.pr=0; return; }
    S.loadT+=DT; if(Math.abs(i.lt-i.rt)>.6) S.wind+=DT; S.crouch+=(1-S.crouch)*Math.min(1,DT*14);
    const nol=S.load==='nollie'||S.load==='nalt', sc=nol?front:back, fl=nol?back:front, e=(nol?-1:1)*(S.load==='alt'||S.load==='nalt'?-1:1);  // e*y<0: gałka strzelająca trzyma ogon
    const m=Math.hypot(fl.x,fl.y), pull=-sc.y*e; if(Math.abs(sc.x)>.5) S.scoopSide=Math.sign(sc.x);
    if(S.load==='nalt'&&m>.6&&Math.abs(fl.x)>.75&&Math.abs(fl.y)<.45){ S.load='ollie'; return strike(i,front,back,bv,'No Comply'); }
    if(m>.6&&!(S.load==='nalt'&&Math.abs(fl.x)>Math.abs(fl.y))&&(S.load==='ollie'?fl.y>-.45:S.load==='nollie'?fl.y<.45:true)) return strike(i,front,back,nol?bv:fv);
    // pressure flip: tylko gałka strzelająca, w bok i puszczona
    if(Math.abs(sc.x)>.8&&m<.35&&(S.load==='ollie'||S.load==='nollie')){ S.pr=sc.x; S.away=0; }
    if(pull<.35){ S.away+=DT; if(S.pr&&Math.hypot(sc.x,sc.y)<.4&&m<.35&&S.away<.25&&S.loadT>.1&&gnd) return strike(i,front,back,10,'Pressure'); if(Math.abs(sc.x)<.6&&S.away>(S.pr||S.scoopSide?.2:0)) S.load=null; else if(S.away>.6) S.load=null; } else if(pull>.8){ S.pr=0; S.away=0; }
  }

  // ── wallride i wallie ──
  function tryWall(n,vn,vu,vv,h,popped){
    const tu=vu+n[0]*vn,tv=vv+n[1]*vn,ts=Math.hypot(tu,tv); if(ts<2||vn<.35||vn>ts*1.15) return false; if(!popped&&S.mode==='ground') return false;
    const top=W.ground(S.u-n[0]*.32,S.v-n[1]*.32); if(top<h+.5) return false; if(S.flip&&!S.caught) return false;
    const fromAir=S.mode==='air'; if(fromAir) finishTrick(true); S.wall={n,T:0,wh:top}; S.mode='wall'; S.yaw=Math.atan2(tv,tu); S.visYaw=0; S.s=ts*.97; S.vh=fromAir?Math.max(S.vh,.6):1.9; S.load=null; S.man=null; S.push=-1; S.by=0;S.br=0;S.bp=0;S.ep=0; S.flip=null; S.caught=true; ev('grind',{rail:false,mat:'wall'}); return true;
  }
  function stepWall(i,F){
    const {f:front,b:back}=F, Q=S.wall, n=Q.n, f=fwd(); Q.T+=DT; S.comboT=0; S.vh-=9.81*.42*cfg.gravity*DT; S.s-=.9*DT; S.slide=.05;
    S.u+=f[0]*S.s*DT; S.v+=f[1]*S.s*DT; S.h+=S.vh*DT; const top=W.ground(S.u-n[0]*.36,S.v-n[1]*.36), g=W.ground(S.u,S.v,g2), m=Math.max(Math.hypot(front.x,front.y),Math.hypot(back.x,back.y)); if(m<.35) Q.free=true;
    S.vu=f[0]*S.s;S.vv=f[1]*S.s; const nameIt=x=>pushTrick(((n[0]*Math.sin(S.yaw)-n[1]*Math.cos(S.yaw))*S.stance>0?'BS ':'FS ')+x);
    if(m>.7&&Q.free&&Q.T>.06){ const sh=Math.abs(back.x)>.7||Math.abs(front.x)>.7; nameIt(Q.T<.28?'Wallie':'Wallride'); S.wall=null; const y=S.yaw; S.vu+=n[0]*1.7;S.vv+=n[1]*1.7;S.vh=2.5; airFrom(); S.yaw=y; if(sh) S.trick.popped=true; return; }
    if(Q.T>.95||S.h>top-.12||top<S.h+.1||S.h<=g+.01&&Q.T>.12||S.s<1){ if(Q.T>.22) nameIt('Wallride'); S.wall=null; S.vu+=n[0]*1.2;S.vv+=n[1]*1.2; if(S.h<g) S.h=g; S.vh=Math.max(S.vh,.4); airFrom(); }
  }
  function airFrom(){ const vu=S.vu,vv=S.vv,vh=S.vh; leaveGround(vu,vv,vh); S.grindCd=.1; S.wallCd=.5; S.u+=0; ev('pop',{v:2}); }

  function stepAir(i,F){
    const {f:front,b:back}=F; S.airT+=DT; S.popT+=DT; if(S.plant){ S.plant.T+=DT; if(S.plant.T>.3) S.plant=null; }
    S.grabbing=!!(i.lb||i.rb)&&S.caught&&S.popT>.12; if(!(i.lb||i.rb)) S.grabFree=true; if(S.grabbing&&(S.grabFree||!S.trick||!S.trick.plant)){ S.grabT+=DT; const nm=grabName(i,front,back); if(S.grabT<.3||nm!=='Indy'&&nm!=='Melon') S.grabN=nm; }
    S.one=0; if(S.caught&&!S.grabbing&&S.popT>.1){ const r=!!(i.right||i.r3),l=!!(i.left||i.l3); if(r||l){ S.one=r&&l?3:r?1:2; S.oneT+=DT; S.footN=r&&l?'Airwalk':'One Foot'; } }
    S.vh-=AG*cfg.gravity*DT; 
    // obrót ciała
    const want=(i.lt-i.rt)*4.7*cfg.spin*(S.spinK||1); S.spin+=clamp(want-S.spin,-DT*(Math.abs(want)>.3?17:11),DT*(Math.abs(want)>.3?17:11));
    S.yaw=wrap(S.yaw+S.spin*DT); S.spinAcc+=S.spin*DT;
    if(Math.abs(want)<.3){ // asysta: domyka obrót do kierunku jazdy
      const sp=Math.hypot(S.vu,S.vv); if(sp>.8){ const e=foldPi(S.yaw-Math.atan2(S.vv,S.vu)); if(Math.abs(e)<.36 && S.vh<0){ const c=-e*Math.min(1,DT*2.7); S.yaw+=c; S.spinAcc+=c; } } }
    // flip i shuv
    const P=S.flip;
    if(P){ if(P.open&&!P.under&&S.popT<.17-SNAP&&!i.lb&&!i.rb) readFlick(S.nollie?back:front,S.nollie?front:back); else P.open=false;
      if(!S.caught){
        const ramp=clamp(S.popT/.06,.25,1)*(P.fast||1), wr=TAU/.355*cfg.flip*(.75+.25*P.flick)*ramp*(P.dbl?1.95:P.half?.5:1), wp=TAU/(P.half?.8:.46)*cfg.flip*ramp, wyaw=(Math.abs(P.yawT)>PI*1.5?TAU/.47:PI/.36)*cfg.flip*ramp;
        const go=(cur,tgt,w,over)=>{ const d=tgt-cur, s=Math.sign(tgt); if(over) return cur+s*w*DT; return Math.abs(d)<=w*DT?tgt:cur+Math.sign(d)*w*DT; };
        const sticks=Math.max(Math.hypot(front.x,front.y),Math.hypot(back.x,back.y));
        if(sticks<.3) P.neutral=true; airSpecials(P,front,back);
        if(P.lock){ const tg=P.lockR; P.roll=go(P.roll,tg,wr); P.yaw=go(P.yaw,0,wyaw); }
        else if(cfg.autoCatch||P.sp){
          const flk=S.nollie?back:front; if(!P.sp&&!P.dbl&&!P.under&&S.trick&&Math.abs(S.trick.flips)===1&&S.popT>.2&&S.popT<.26&&Math.abs(flk.x)>.85&&!P.neutral&&!P.yawT){ P.dbl=true; P.rollT*=2; S.trick.flips*=2; }
          if(Math.hypot((S.nollie?back:front).x,(S.nollie?back:front).y)>.8&&!P.sp&&!P.under&&P.rollT&&Math.abs(P.rollT-P.roll)<1.3&&Math.abs(P.rollT)<TAU*2.5&&timeLeft()>(P.dbl?.22:.34)/cfg.flip){ P.rollT+=Math.sign(P.rollT)*TAU; S.trick.flips+=Math.sign(S.trick.flips); }
          if(P.sp||P.under){P.roll=go(P.roll,P.rollT,wr); P.yaw=go(P.yaw,P.yawT,wyaw);}
          else {P.roll=rotateFree(P,'roll',P.rollT,wr/ramp,true);P.yaw=rotateFree(P,'yaw',P.yawT,wyaw/ramp,true);} if(P.pitT) P.pit=go(P.pit,P.pitT,wp);
          if(P.roll===P.rollT&&P.yaw===P.yawT&&P.pit===(P.pitT||0)) doCatch();
        } else {
          if(P.rollT) P.roll=rotateFree(P,'roll',P.rollT,wr/ramp,false); if(P.yawT) P.yaw=rotateFree(P,'yaw',P.yawT,wyaw/ramp,false);
          if(P.neutral&&sticks>.5){ const nr=Math.round(P.roll/TAU), ny=Math.round(P.yaw/PI); if(Math.abs(P.roll-nr*TAU)<1.15&&Math.abs(P.yaw-ny*PI)<.95){ S.trick.flips=Math.sign(S.trick.flips)*Math.abs(nr); S.trick.shuv=ny*S.stance; P.rollT=nr*TAU; P.yawT=ny*PI; doCatch(); } }
        }
        S.br=P.roll; S.by=P.yaw; S.ep=P.pit||0;
      } else { // deska złapana: stopy ustawiają nos i skręt deski
        S.br+=(0-S.br)*Math.min(1,DT*16);
        if(!S.tweakArmed&&Math.abs(front.x)<.35&&Math.abs(back.x)<.35&&S.popT>.1) S.tweakArmed=true;
        lateFlick(front,back); const L=(back.x-front.x)/2, yy=Math.max(Math.abs(front.y),Math.abs(back.y))>.4, both=front.y*back.y>.16;
        const tw=S.tweakArmed&&!S.grabbing&&S.caught?(yy?(Math.abs(L)>.55&&both?PI/2:Math.abs(L)>.15&&front.x*back.x<.1?PI/4:0)*Math.sign(L):front.x*back.x<-.06?clamp(L/.75,-1,1)*PI/2:0):0;
        S.by+=(tw-S.by)*Math.min(1,DT*13);
      }
    }
    // pochylenie deski: strzał z tailu, potem przednia stopa poziomuje
    let pt=0; if(S.caught&&S.popT>.16&&!S.grabbing){ if(back.y<-.4) pt=.3*-back.y; if(front.y>.4) pt=S.popT<.3?0:-.28*front.y; }
    const sp=Math.hypot(S.vu,S.vv); 
    S.wp+=((pt-S.bp)*170-S.wp*17.5)*DT; S.bp=clamp(S.bp+S.wp*DT,-1.05,1.05);
    // ruch
    const nu=S.u+S.vu*DT,nv=S.v+S.vv*DT,nh=S.h+S.vh*DT; const g=W.ground(nu,nv,gq);
    const here=W.ground(S.u,S.v,g2);
    if(g-S.h>.09&&here<=S.h+.02&&sp>.05){ const {n,vn}=hitWall(gq.p,nu,nv,S.vu,S.vv);
      if(g-S.h<.16&&S.vh>-1){ S.h=g; } else { if(vn>0&&!S.wallCd&&tryWall(n,vn,S.vu,S.vv,S.h,true)) return; if(vn>2.4) return bail('Zahaczenie o krawędź'); if(vn>0){ S.vu+=n[0]*vn*1.15; S.vv+=n[1]*vn*1.15; ev('bump',{v:vn}); } return; } }
    for(const r of W.rails){
      for(const tip of [r.a,r.b])if(Math.hypot(nu-tip[0],nv-tip[1])<.064&&nh<tip[2]-.095&&nh>tip[2]-.72&&S.airT>.05)return bail('Zahaczenie o poręcz');
      const x=segX(S.u,S.v,nu,nv,r); if(x!==null){ const rh=r.a[2]+(r.b[2]-r.a[2])*x; if(S.h<rh-.1&&S.h>rh-.7&&S.airT>.05){ return bail('Zahaczenie o poręcz'); } } }
    if(tryGrind(front,back)) return;
    S.u=nu;S.v=nv;S.h=nh;
    if(S.h<=g){ if(S.h<g-.16&&here<g-.16) { S.h=g; } S.h=Math.max(S.h,g); if(S.vh<.4||S.airT>.1) land({h:g},front,back,i); }
  }
  function timeLeft(){ const g=W.ground(S.u+S.vu*.2,S.v+S.vv*.2), G=AG*cfg.gravity, d=Math.max(0,S.h-g); return (S.vh+Math.sqrt(Math.max(0,S.vh*S.vh+2*G*d)))/G; }
  function airSpecials(P,front,back){
    if(P.sp||P.lock||!S.trick||!P.rollT) return; const fl=S.nollie?back:front, sc=S.nollie?front:back, e=S.nollie?-1:1, T=Math.abs(P.roll)%TAU/TAU, low=Math.abs(P.rollT)-Math.abs(P.roll);
    if(P.neutral&&back.y>.5&&front.y<-.5&&T>.12&&T<.85){ P.lock='primo'; P.lockR=Math.sign(P.rollT)*(Math.floor(Math.abs(P.roll)/TAU)*TAU+(T<.5?PI/2:PI*1.5)); P.sp=true; return; }
    if(Math.abs(P.rollT)>TAU+.1) return;
    if(!P.under&&!P.yawT&&T>.2&&T<.72&&fl.x*P.side<-.7){ P.under=true; P.rollT=0; S.trick.under=true; return; }
    if(P.neutral&&!P.yawT&&T>.25&&T<.75&&fl.y*e<-.7&&Math.abs(fl.x)<.5&&Math.hypot(sc.x,sc.y)<.4){ P.yawT=-S.stance*Math.sign(S.trick.flips)*PI; P.sp=true; P.fast=1.25; S.trick.sp='Hospital Flip'; S.trick.spS=true; return; }
    if(P.neutral&&T>.2&&T<.75&&sc.y*e<-.4&&Math.hypot(fl.x,fl.y)<.4){ P.lock='casper'; P.lockR=Math.sign(P.rollT)*PI; P.sp=true; }
  }
  function doCatch(){ const F=S.flip; if(F.half){ S.br=0; S.by=0; } S.ep=0; F.pit=F.pitT=0; F.half=false; S.caught=true; const k=Math.round(F.yaw/PI); S.br=wrap(S.br); S.by=foldPi(S.by); F.rollT=F.yawT=F.roll=F.yaw=0; S.tweakArmed=false; ev('catch',{}); }

  function stepGrind(i,F){
    const {f:front,b:back}=F, g=S.g; let e=g.e; g.T+=DT; S.comboT=0;
    if(g.T<.2||g.fam===0&&!g.dark) setGrind(front,back,false); if(g.wantL!==g.want){ g.wantL=g.want; g.wT=0; } g.wT=(g.wT||0)+DT; if(g.T>.2&&g.wT>(S.load?.35:.08)) nameGrind();
    const sl=e.sl*g.dir;
    if(grindBalance(g,sl))return;
    const mu=g.mu*(surfaces[e.mat]||surfaces.tile)[2]*(1+Math.abs(g.balance)*1.3);
    g.s-=AG*cfg.gravity*(sl+mu*cfg.friction)*DT/(1+sl*sl); 
    if(g.s<.35){ const o=g.out||[-e.d[1],e.d[0]]; S.vu=e.d[0]*g.dir*g.s+o[0]*.9;S.vv=e.d[1]*g.dir*g.s+o[1]*.9;S.vh=.3; exitGrind(); return; }
    g.t+=g.dir*g.s*DT;
    if(g.t>e.len||g.t<0){ const nx=g.dir>0?e.next:e.prev; if(nx){ const r=g.dir>0?g.t-e.len:nx.len+g.t; const nt=Math.atan2(nx.d[1]*g.dir,nx.d[0]*g.dir); S.yaw=wrap(S.yaw+wrap(nt-g.travel)); g.travel=nt; g.e=e=nx; g.t=clamp(r,0,nx.len); g.out=nx.n; g.s*=.995; }
      else { S.vu=e.d[0]*g.dir*g.s;S.vv=e.d[1]*g.dir*g.s;S.vh=sl*g.s; exitGrind(); return; } }
    const pu=e.a[0]+e.d[0]*g.t,pv=e.a[1]+e.d[1]*g.t,ph=e.a[2]+e.sl*g.t, k=Math.min(1,DT*22);
    const by=g.travel+g.rel; const cu=pu-Math.cos(by)*g.off,cv=pv-Math.sin(by)*g.off;
    S.u+=e.d[0]*g.dir*g.s*DT; S.v+=e.d[1]*g.dir*g.s*DT; S.u+=(cu-S.u)*k; S.v+=(cv-S.v)*k; const support=g.dark?.089:Math.abs(g.rel)>1?.0785:e.rail?.0155:0;
    S.h+=sl*g.s*DT;
    S.h+=(ph-support-S.h)*Math.min(1,DT/Math.max(DT,.065-g.T));
    // tył lub przód ciała zostaje w kierunku jazdy, deska obrócona pod nogami
    const ty=wrap(S.yaw-g.travel), base=Math.cos(ty)>=0?0:PI; const dy=wrap(g.travel+base-S.yaw); S.yaw=wrap(S.yaw+dy*Math.min(1,DT*7)); 
    S.by+=(foldPi(g.travel+g.rel-S.yaw)-S.by)*Math.min(1,DT*16); S.bp+=(g.pit*(base?-1:1)+Math.atan(sl)*(Math.abs(g.rel)<1?1:0)-S.bp)*Math.min(1,DT*14); S.br+=((g.dark?PI:0)-S.br)*Math.min(1,DT*14);
    S.vu=e.d[0]*g.dir*g.s;S.vv=e.d[1]*g.dir*g.s;S.vh=sl*g.s; S.s=g.s;
    if(g.T>.22&&(g.fam===0||armed(g,front,back))) { if(g.dark){ if(Math.max(Math.hypot(front.x,front.y),Math.hypot(back.x,back.y))>.7) darkOut(); } else loadPop(i,front,back); }
  }
  // w grindach trzymanych gałkami wybicie dopiero po powrocie gałek do środka
  function armed(g,front,back){ if(Math.hypot(front.x,front.y)<.35&&Math.hypot(back.x,back.y)<.35) g.free=true; return !!g.free; }
  function darkOut(){ const g=S.g, o=g.out||[0,0]; nameGrind(); S.vu+=o[0]*.6;S.vv+=o[1]*.6; S.vh=2.6; exitGrind(); darkFlip(); }
  function darkFlip(){ S.flip={roll:PI,rollT:TAU,yaw:0,yawT:0,pit:0,pitT:0,flick:1,open:false,sp:true,fast:1.5}; S.br=PI; S.caught=false; S.popT=.2; S.vh=Math.max(S.vh,1.9); }
  function exitGrind(){ const g0=S.g; if(g0&&!g0.named&&g0.T>.08) nameGrind(); S.pend=null; S.ep=0; S.late=null; S.grabT=S.oneT=0; exitG(); if(g0&&g0.dark) darkFlip(); }
  function exitG(){ S.mode='air'; S.airT=0; S.popT=9; S.spin=0; S.spinAcc=0; S.flip={roll:0,rollT:0,yaw:0,yawT:0,open:false}; S.caught=true; S.tweakArmed=false; S.trick={flips:0,shuv:0,body:0,nollie:false,sw:false,popped:false}; S.g=null; S.grindCd=.35; S.load=null; ev('exit',{}); }

  function step(i,h){ DT=h||1/240;
    S.grindCd=Math.max(0,S.grindCd-DT); S.wallCd=Math.max(0,S.wallCd-DT); S.time+=DT; S.landT+=DT; S.slide=Math.max(0,S.slide-DT); S.impact*=1-DT*5; S.visYaw*=1-DT*8;
    const F=feet(i); pressure(F,i); { const a=F.f,b=F.b; const k=.5; fv=Math.max(fv*(1-DT*12),Math.hypot(a.x-pf.x,a.y-pf.y)/DT*.25); bv=Math.max(bv*(1-DT*12),Math.hypot(b.x-pb.x,b.y-pb.y)/DT*.25); pf={x:a.x,y:a.y}; pb={x:b.x,y:b.y}; }
    if(S.mode==='ground'){ stepGround(i,F); if(S.mode==='ground'&&!S.man){ S.comboT+=DT; if(S.comboT>.9&&S.combo.length){ ev('line',{combo:S.combo}); S.combo=[]; } }
      if(S.mode==='ground'&&!S.soft&&S.landT>.6&&Math.abs(S.slope)<.03){ S.safeT=(S.safeT||0)+DT; if(S.safeT>.5){ S.safeT=0; S.safe={u:S.u,v:S.v,yaw:S.yaw,stance:S.stance}; } } }
    else if(S.mode==='air') stepAir(i,F);
    else if(S.mode==='grind') stepGrind(i,F);
    else if(S.mode==='wall') stepWall(i,F);
    else { S.bailT+=DT; const any=i.a||i.y; if((S.bailT>.7&&any&&!S.prevAny)||S.bailT>3.2){ const st=Object.assign({},S.safe,{stance:cfg.goofy?-1:1}); reset(st); ev('respawn',{}); } }
    if(S.mode!=='ground'&&S.chassis.mask!==0){
      S.chassis.mask=0;for(const w of S.chassis.wheels){w.touch=false;w.load=0;}
      for(const t of S.chassis.trucks)t.angle=t.w=0;
    }
    S.prevRB=!!(i.right||(i.l3&&i.r3)); S.prevSp=!!(i.left); S.prevAny=i.a||i.y;
    if(S.mode!=='bail'&&(!isFinite(S.u+S.v+S.h+S.yaw)||Math.abs(S.u)>75||Math.abs(S.v)>90)){ reset(W.spawn); ev('respawn',{}); }
  }
  function drain(){ const e=events; events=[]; return e; }
  reset(W.spawn);
  return {S,cfg,DEF,DT,step,reset,drain,wrap,foldPi,clamp,bail,trickName};
})(typeof module!=='undefined'?require('./world.js'):World);
if (typeof module!=='undefined') module.exports=Phys;

