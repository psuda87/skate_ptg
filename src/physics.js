// Fizyka deski i jazdy. Układ (u, v, h): u wschód, v północ, h góra, metry i sekundy. Krok najwyżej 1/240 s.
// Wejście z pada: lx,ly,rx,ry (góra = +1), lt,rt 0..1, a,b,x,y,lb,rb.
const Phys = ((W) => {
  const PI = Math.PI, TAU = PI*2; let DT = 1/240;   // krok dopasowany do odświeżania ekranu, nigdy dłuższy niż 1/240 s
  const clamp=(x,a,b)=>x<a?a:x>b?b:x, wrap=a=>{a=(a+PI)%TAU; if(a<0)a+=TAU; return a-PI;};
  const foldPi=a=>{a=wrap(a); if(a>PI/2)a-=PI; if(a<-PI/2)a+=PI; return a;};
  // ciężar w locie: większy niż w naturze, bo przy 9,4 właściciel projektu uznał lot za zbyt lekki. Ollie: ok. 0,9 m wysokości i 0,70 s lotu
  const AG = 15;
  const ROLL = .35;   // deska przekręcona przy lądowaniu o więcej niż 20 stopni = upadek
  const SNAP = .052, TAILA = .34;                 // od strzału gałką do uderzenia ogona w ziemię; kąt deski w tej chwili
  const DEF = { goofy:false, fb:false, stickTurn:true, pop:1, flip:1, spin:1, turn:1, magnet:1, push:1, friction:1, gravity:1, autoCatch:true , flipA:38, shoveA:30, grindA:25, slideA:65, flickK:1};
  const cfg = Object.assign({}, DEF);
  const S = {};                                   // stan
  let events = [];
  const PUSH={plant:.17,pick:.62,cycle:.85,end:.95};   // chwile kroku: postawienie stopy, decyzja o kolejnym odepchnięciu, długość cyklu, powrót na deskę
  const ev=(t,d)=>events.push(Object.assign({t},d));

  function reset(p){
    Object.assign(S,{ u:p.u,v:p.v,h:W.ground(p.u,p.v),yaw:p.yaw,mode:'ground',s:0,lat:0,vu:0,vv:0,vh:0,slope:0,cross:0,
      stance:p.stance||(cfg.goofy?-1:1), by:0,br:0,bp:0,wy:0,wr:0,wp:0, steer:0,lean:0,crouch:0,push:-1,pushC:false,rv:null,tap:null,load:null,loadT:0,snap:null,zoneT:0,man:null,
      airT:0,so:null,spin:0,spinAcc:0,flip:null,caught:true,tweakArmed:false,popT:9,nollie:false,g:null,visYaw:0,impact:0,slide:0,grindCd:0,wallCd:0,wind:0,spinK:1,grabbing:false,grabT:0,oneT:0,grabN:null,pend:null,
      feet:1,bailT:0,ep:0,stall:null,hippie:-1,plant:null,cave:-1,wall:null,one:0,late:null,slideT:0,slideD:0,prevSp:false,fN:0,bN:0,soft:false,trick:null,combo:[],comboT:0,braking:false,prevRB:false,prevA:false,prevAny:false,landT:9,time:S.time||0,air0:0 });
    if(!S.safe) S.safe={u:p.u,v:p.v,yaw:p.yaw,stance:S.stance};
  }
  const fwd=()=>[Math.cos(S.yaw),Math.sin(S.yaw)];

  function feet(i){
    const L={x:i.lx,y:i.ly},R={x:i.rx,y:i.ry};
    return S.stance>0||cfg.fb?{f:L,b:R}:{f:R,b:L};
  }
  // Nachylenie z obu stron punktu. Uskok (krawędź murka, stopień) to nie zbocze: wtedy liczy się tylko strona, na której stoi deska.
  function slopeAt(u,v,du,dv){ const e=.05, h=W.ground(u,v), b=(h-W.ground(u-du*e,v-dv*e))/e, a=(W.ground(u+du*e,v+dv*e)-h)/e, A=Math.abs(a)>1.8, B=Math.abs(b)>1.8; return A&&B?0:A?b:B?a:(a+b)/2; }
  // Czyste ollie: gałka strzelająca poszła prosto w górę, a druga nie była w boku. Późniejsze wychylenie w bok jest już tylko slajdem, nigdy flipem.
  // Gałka tuż przed progiem flipa jeszcze niczego nie rozstrzyga, dopóki się rusza: łuk może dopiero skręcać w bok.
  const straight=(fl,sc)=>{ const a=tilt(fl); return Math.abs(fl.y)>.7&&a<cfg.flipA&&(a<cfg.flipA-9||fv<3&&bv<3)&&!scooped(sc)&&!S.scoopSide; };
  // Skos gałki w stopniach: 0 = prosto w górę lub w dół, 90 = całkiem w bok. Progi flipów, shove-itów, grindów i slajdów są w cfg i mają suwaki w menu.
  const tilt=q=>Math.atan2(Math.abs(q.x),Math.abs(q.y))*180/PI;
  const scooped=sc=>Math.abs(sc.x)>.35&&tilt(sc)>=cfg.shoveA;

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
    if(!n) n=t.nollie?'Nollie':t.bone>.12?'Boned Ollie':'Ollie'; else if(t.nollie) n='Nollie '+n;
    if(t.sw) n='Switch '+n;
    return n;
  }
  function pushTrick(name){ S.combo.push(name); S.comboT=0; ev('trick',{name,combo:S.combo.slice()}); }

  // ── upadek ──
  function bail(why){
    if(S.mode==='bail') return;
    const f=fwd(); if(S.mode==='ground'){ S.vu=f[0]*S.s; S.vv=f[1]*S.s; S.vh=S.s*S.slope; }
    S.mode='bail'; S.bailT=0; S.load=null; S.snap=null; S.man=null; S.flip=null; S.g=null; S.push=-1; S.rv=null; S.combo=[]; S.stall=null; S.wall=null; S.hippie=-1; S.cave=-1; S.plant=null;
    ev('bail',{why,v:Math.hypot(S.vu,S.vv,S.vh)});
  }

  // ── wybicie ──
  // Wybicie ma dwie fazy, tak jak w prawdziwym ollie: nogi się prostują, a ogon schodzi do ziemi, dopiero potem deska odrywa się od podłoża.
  // W tym czasie pamiętamy największe wychylenie obu gałek, żeby krótki ruch też się liczył.
  function strike(i,front,back,flick,kind){
    if(S.mode!=='ground') return pop(i,front,back,flick,kind);
    S.snap={T:0,flick,scoop:0,kind,plain:!kind&&(()=>{const nl=S.load==='nollie'||S.load==='nalt',a=nl?back:front,b=nl?front:back;return Math.abs(a.y)>.4&&tilt(a)<cfg.flipA&&!scooped(b);})(),f:{x:front.x,y:front.y},b:{x:back.x,y:back.y},e:S.load==='nollie'||S.load==='nalt'?-1:1}; S.push=-1;
  }
  function stepSnap(i,front,back,now){
    const Q=S.snap, nol=Q.e<0, keep=(o,q,k)=>{ if(Math.hypot(q.x*k,q.y)>Math.hypot(o.x*k,o.y)){ o.x=q.x;o.y=q.y; } }; Q.T+=DT;
    if(!Q.kind&&S.load!=='alt'&&S.load!=='nalt'&&straight(nol?back:front,nol?front:back)) Q.ol=true;
    const wish=Q.ol||Q.plain&&slideWish(front,back); if(!wish){ keep(Q.f,front,nol?1.6:1.15); keep(Q.b,back,nol?1.15:1.6); } const sc=nol?front:back; if(!wish&&Math.abs(sc.x)>.45&&scooped(sc)) S.scoopSide=Math.sign(sc.x);
    Q.flick=Math.max(Q.flick,nol?bv:fv); Q.scoop=Math.max(Q.scoop,nol?fv:bv); S.crouch*=1-Math.min(1,DT*30); const k=Math.min(1,Q.T/SNAP); S.bp=Q.e*TAILA*k*k;
    if(now||k>=1){ S.snap=null; const big=!wish&&Math.hypot(sc.x,sc.y)>.55; pop(i,Q.f,nol||!big?Q.b:back,Q.flick,Q.kind,Q.plain,Q.ol,Q.scoop); if(S.mode==='air'){ S.bp=Q.e*TAILA*Math.max(.4,k); } }
  }
  function pop(i,front,back,flick,kind,plain,ollie,scoop){
    const f=fwd(), ld=S.load, alt=ld==='alt'||ld==='nalt', nol=ld==='nollie'||ld==='nalt', fl=nol?back:front, sc=nol?front:back, sw=S.stance!==(cfg.goofy?-1:1);
    const depth=clamp(S.loadT/.16,.55,1);
    const hold=(S.mode==='ground')&&(i.lb||i.rb); if(!kind&&hold) kind=(S.stance>0?i.rb:i.lb)?'Boneless':'Fastplant';
    const hgt=.92*cfg.pop*depth*(.82+.18*clamp(flick/14,0,1))*(kind==='Boneless'?1.35:kind==='Fastplant'?1.25:1);
    const vPop=Math.sqrt(2*AG*hgt);
    let vu,vv,vh;
    if(S.mode==='grind'){ const g=S.g; if(!g.named) nameGrind(); S.pend=null; vu=g.e.d[0]*g.dir*g.s; vv=g.e.d[1]*g.dir*g.s; vh=g.e.sl*g.dir*g.s+vPop*.85;
      slideOut(clamp(i.lt-i.rt,-1,1),true); const k=(i.rt-i.lt); const lft=S.so?[-Math.sin(g.travel),Math.cos(g.travel)]:[-Math.sin(S.yaw),Math.cos(S.yaw)]; let o=-k*1.4; if(Math.abs(k)<.2&&g.out) { vu+=g.out[0]*.55; vv+=g.out[1]*.55; } vu+=lft[0]*o; vv+=lft[1]*o; S.grindCd=.28; }
    else { vu=f[0]*S.s-Math.sin(S.yaw)*S.lat; vv=f[1]*S.s+Math.cos(S.yaw)*S.lat; vh=S.s*S.slope+vPop; }
    S.offG=S.mode==='grind'; S.vu=vu;S.vv=vv;S.vh=vh; S.mode='air'; S.airT=0; S.popT=0; S.nollie=nol; S.caught=true; S.tweakArmed=false; S.spinAcc=0; S.air0=S.h;
    S.spinK=1+.6*clamp((S.wind-.15)/.12,0,1); S.spin=(i.lt-i.rt)*(S.spinK>1.05?7.4:3.2)*cfg.spin; S.wp=(nol?-1:1)*16; if(S.so){ S.so.wound=S.spinK>1.05; S.spin=0; } S.load=null; S.man=null; S.push=-1; S.visYaw=0;
    S.g=null; S.snap=null; S.trick={flips:0,shuv:0,body:0,nollie:nol,sw,popped:true}; S.ep=0; S.lateK=0; S.lateN=false; S.late=null; S.grabT=0; S.oneT=0; S.plant=null; S.stall=null; S.wall=null; S.grabFree=!(i.lb||i.rb);
    if(kind&&kind!=='Pressure'&&kind!=='Impossible'){ S.trick.plant=kind; S.plant={k:kind,T:0,u:S.u,v:S.v,h:S.h}; if(kind!=='No Comply') S.trick.nollie=false; }
    S.flip={roll:0,rollT:0,yaw:0,yawT:0,pit:0,pitT:0,vf:nol?bv:fv,vs:scoop||0,open:!kind&&!ollie,plain:!!plain,alt,sp:false};
    if(!kind) S.flip.vf=Math.max(S.flip.vf,flick);
    if(kind==='Pressure'){ const d=Math.sign(S.pr)*(nol?-1:1), F=S.flip; F.yawT=d*PI; S.trick.shuv=d*S.stance; const kick=S.trick.shuv<0; F.rollT=(kick?-S.stance:S.stance)*TAU; F.sp=true; S.trick.flips=0; S.trick.sp=kick?'Pressure Flip':'Pressure Heelflip'; S.trick.spS=true; S.caught=false; }
    else if(kind==='Impossible'){ const F=S.flip; F.pitT=(nol?-1:1)*TAU; F.sp=true; F.side=S.scoopSide; S.trick.sp='Impossible'; S.trick.spS=true; S.caught=false; }
    else if(!kind) readFlick(fl,sc); ev('pop',{v:vPop});
  }
  function readFlick(fl,sc){
    const F=S.flip; if(!F||!F.open||F.sp) return; const e=S.nollie?-1:1;           // e: kierunek "do nosa" dla stopy strzelającej
    // drugi zestaw (gałka strzelająca pchnięta w przeciwną stronę przed strzałem): flipy przez nos i ogon
    if(F.alt&&Math.abs(fl.y)>.62&&tilt(fl)<cfg.flipA&&!F.rollT){ const up=fl.y*e>0; F.pitT=(up?-1:1)*e*PI; F.rollT=S.stance*PI*(up?1:-1); F.sp=true; F.half=true; S.trick.sp=up?'Dolphin Flip':'Monster Flip'; S.trick.spS=true; S.caught=false; return; }
    if(!F.alt&&!F.rollT&&!F.yawT&&(straight(fl,sc)||F.plain&&slideWish(fl,sc))){ F.open=false; return; }
    if(Math.hypot(fl.x,fl.y)>.58&&Math.abs(fl.x)>.25&&tilt(fl)>=cfg.flipA&&!F.rollT){
      const kick=fl.x*S.stance<0; F.rollT=(kick?-S.stance:S.stance)*TAU; S.trick.flips=kick?1:-1; S.caught=false; F.side=Math.sign(fl.x); }
    const m=Math.max(sc.y*e>0||scooped(sc)?Math.abs(sc.x):0,!F.alt&&S.scoopSide&&sc.y*e>.6?.5:0);
    if(m>.38){ // 180: gałka do boku, choćby do oporu. 360: łuk wyraźnie za bok, w drugą stronę
      const turns=sc.y*e>.42&&Math.hypot(sc.x,sc.y)>.8&&!F.alt?2:1; if(turns>Math.abs(S.trick.shuv)){ const dir=(Math.abs(sc.x)>.38?Math.sign(sc.x):S.scoopSide)*(S.nollie?-1:1); F.yawT=dir*PI*turns; S.trick.shuv=dir*S.stance*turns; S.caught=false; } }
    if(F.alt&&F.rollT&&F.yawT&&!F.dbl){ const k=S.trick.flips,h=S.trick.shuv; if(k*h<0){ F.dbl=true; F.rollT*=2; S.trick.flips*=2; } }
  }
  // spóźniony trick: obie gałki puszczone, potem jedna szybko strzela w bok i wraca. Gałka przytrzymana w boku to zamiar slajdu, nie flip.
  function lateFlick(front,back){
    const mf=Math.hypot(front.x,front.y),mb=Math.hypot(back.x,back.y); if(mf<.3&&mb<.3&&!S.lateK) S.lateN=true;
    if(!S.tweakArmed||S.late||S.near||S.popT<.18&&S.popT<9||!S.trick||S.grabbing||!S.lateN){ if(S.grabbing) S.lateN=false; S.lateK=0; return; }
    const k=Math.abs(front.x)>.8&&mb<.3?Math.sign(front.x):Math.abs(back.x)>.8&&mf<.3?2*Math.sign(back.x):0;
    if(k){ if(k!==S.lateK){ S.lateK=k; S.lateT=0; } if((S.lateT+=DT)>.17){ S.lateK=0; S.lateN=false; } return; }
    if(!S.lateK||mf>.45||mb>.45) return; const K=S.lateK,fr=Math.abs(K)===1; S.lateK=0; S.lateN=false; if(timeLeft()<.25) return;
    const F=S.flip={roll:0,rollT:0,yaw:0,yawT:0,pit:0,pitT:0,open:false,sp:true,fast:1.75}; S.by=foldPi(S.by); S.caught=false;
    if(fr){ const kick=K*S.stance<0; F.rollT=(kick?-S.stance:S.stance)*TAU; S.late=S.trick.late=kick?'Late Kickflip':'Late Heelflip'; }
    else { const d=Math.sign(K); F.yawT=d*PI; S.late=S.trick.late='Late '+(d*S.stance>0?'FS':'BS')+' Shove-it'; }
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
  // W noseslide i tailslide na krawędzi leży koniec deski, a jej środek jedzie ok. 30 cm obok. Tyle dalej wolno złapać krawędź, ale tylko od zewnątrz murka.
  function reach(H,e,du,dv){ return H.fam===2&&(H.one||H.nose!==H.tail)&&(!e.n||e.n[0]*du+e.n[1]*dv>0)?.28:0; }
  function tryGrind(front,back){
    if(S.grindCd>0||S.airT<.07||S.vh>.7||Math.abs(S.spin)>9.9) return false;
    const F0=S.flip, up=Math.abs(wrap(S.br-PI)), opp=front.x*back.x<-.12, dark=!!F0&&!S.caught&&F0.rollT&&opp&&up<1.0;
    if(F0&&!S.caught&&!dark&&(F0.pitT||Math.abs(F0.rollT-F0.roll)>.7||Math.abs(F0.yawT-F0.yaw)>.8)) return false;
    const mg=cfg.magnet; let best=null,bd=1e9;
    for(const e of W.edges){
      if(S.u<Math.min(e.a[0],e.b[0])-.6||S.u>Math.max(e.a[0],e.b[0])+.6||S.v<Math.min(e.a[1],e.b[1])-.6||S.v>Math.max(e.a[1],e.b[1])+.6) continue;
      const t=(S.u-e.a[0])*e.d[0]+(S.v-e.a[1])*e.d[1]; if(t<-.12||t>e.len+.05) continue;
      const pu=e.a[0]+e.d[0]*t,pv=e.a[1]+e.d[1]*t,d=Math.hypot(S.u-pu,S.v-pv),he=e.a[2]+e.sl*t;
      const SH=stickShape(front,back), wish=SH.fam>=0; if(d>(wish?.17+reach(SH,e,S.u-pu,S.v-pv):.10)*mg) continue; const dh=S.h-he; if(dh<-(wish?.13:.07)*mg||dh>.035+Math.max(0,-S.vh)*DT*2) continue;
      const vt=S.vu*e.d[0]+S.vv*e.d[1],sp=Math.hypot(S.vu,S.vv); if(Math.abs(vt)<.9||Math.abs(vt)/sp<.62) continue;
      if(d<bd){bd=d;best={e,t:clamp(t,0,e.len),vt};}
    }
    if(!best) return false;
    const {e,t,vt}=best,dir=vt>0?1:-1,d=[e.d[0]*dir,e.d[1]*dir],left=[-d[1],d[0]];
    const pu=e.a[0]+e.d[0]*t,pv=e.a[1]+e.d[1]*t;
    let side=(S.u-pu)*left[0]+(S.v-pv)*left[1]; const vl=S.vu*left[0]+S.vv*left[1]; if(Math.abs(vl)>.15) side=-vl;   // skąd przyjechał: + lewa
    side=side>=0?1:-1; if(e.n) side=(e.n[0]*left[0]+e.n[1]*left[1])>0?1:-1;
    const travel=Math.atan2(d[1],d[0]), HS=stickShape(front,back);
    if(HS.fam===2&&!dark&&Math.abs(wrap(travel+slideSide(HS,-side)*PI/2-S.yaw-(F0&&(F0.rollT||F0.yawT)?foldPi(S.by):S.by)))>2.1) return false;   // ciało w połowie obrotu: deska musiałaby przeskoczyć o ponad 120 stopni
    settle(); S.ep=0; const ang=foldPi(S.yaw+S.by-travel), spun=S.trick?Math.abs(Math.round(S.spinAcc/PI)):0, clean=!S.trick||(!S.trick.flips&&!S.trick.shuv&&!S.trick.sp);
    const face=S.stance>0?-1:1, fs=(face===-side);
    const g=S.g={e,t,dir,s:Math.min(Math.hypot(S.vu,S.vv),Math.abs(vt)*.6+Math.hypot(S.vu,S.vv)*.4)*.99,side,fs,ang,spun:clean&&spun===1,dark,T:0,out:e.n,travel,name:'',fam:0,rel:0,pit:0,off:0,mu:.08,named:false};
    if(S.trick&&g.spun) g.spinName=trickName(Object.assign({},S.trick,{body:S.spinAcc*S.stance*180/PI})); setGrind(front,back,true);
    if(!g.spun) finishTrick(true); else S.pend=S.trick, S.trick=null;
    S.mode='grind'; S.so=null; S.load=null; S.impact=clamp(-S.vh/6,0.1,.6); S.vh=0; S.flip=null; S.caught=true; S.late=null; if(dark) S.br=PI; ev('grind',{rail:e.rail,mat:e.mat});
    return true;
  }
  // Co mówią gałki: fam 0 = deska prosto (50-50, 5-0, nosegrind), 1 = po skosie (smith, crooked), 2 = bokiem (slide), -1 = nic.
  // Układ jak w Session: przednia w górę i tylna w dół = 50-50, sama gałka w dół = 5-0, sama w górę = nosegrind, tylna w dół po skosie = salad, przednia w górę po skosie = crooked,
  // sama przednia w bok = noseslide, sama tylna w bok = tailslide, obie w przeciwne boki = boardslide. Lekko krzywe pociągnięcie w dół zostaje five-0.
  // O rodzaju decyduje skos gałki: do cfg.grindA prosto, dalej po skosie, od cfg.slideA bokiem.
  function stickShape(front,back){
    const R={fam:-1,sg:0,nose:false,tail:false,dn:false,up:false,one:0}, w=slideWish(front,back), fy=front.y, by=back.y, fm=Math.hypot(front.x,fy), bm=Math.hypot(back.x,by), G=cfg.grindA, SL=Math.max(cfg.slideA,G+5); R.dn=fy<-.4&&by<-.4; R.up=fy>.4&&by>.4;
    if(w){ R.fam=2; R.sg=w; if(!R.dn&&!R.up){ R.tail=by<-.4||fy<-.4; R.nose=!R.tail&&(fy>.4||by>.4); } return R; }
    if(R.dn||R.up){ const L=(back.x-front.x)/2; R.fam=front.x*back.x<0&&(tilt(front)+tilt(back))/2>G*.75?1:0; R.sg=Math.sign(L); if(!R.fam){ R.tail=R.dn; R.nose=R.up; } return R; }
    if(Math.max(fm,bm)>.45&&Math.min(fm,bm)<.4){ const f=fm>bm, v=f?front:back, a=tilt(v), sg=Math.sign(v.x)*(f?-1:1);   // tylko jedna gałka
      if(a>=SL){ if(Math.abs(v.x)>.5){ R.fam=2; R.one=f?1:-1; R.sg=sg; } return R; }
      R.tail=v.y<0; R.nose=!R.tail; R.fam=a>=G?1:0; if(R.fam){ R.sg=sg; R.dn=R.tail; } return R; }
    if(fy>.4&&by<-.4&&tilt(front)<G+4&&tilt(back)<G+4){ R.fam=0; return R; }
    R.tail=by<-.4||fy<-.4&&by<.4; R.nose=!R.tail&&(fy>.4||by>.4);
    if(R.tail||R.nose){ const v=R.tail?(by<-.4?back:front):(fy>.4?front:back), o=v===front?back:front; R.fam=Math.abs(o.x)>.4&&tilt(o)>=G?1:0; R.sg=Math.sign(o.x)*(o===back?1:-1); }
    return R;
  }
  // Który koniec deski ma leżeć na krawędzi: noseslide i noseblunt nos, tailslide i bluntslide tył. Bok wynika z tego, po której stronie jest krawędź (+1 z lewej), a nie z kierunku gałki.
  function slideSide(H,edge){ if(H.fam!==2) return H.sg; if(H.one) return H.one*edge; if(H.up||H.nose) return edge; if(H.dn||H.tail) return -edge; return H.sg; }
  // Rodzaj grindu: kąt deski z ustawienia w locie albo z gałek w bok, docisk nosa i ogona z gałek w górę i w dół.
  function setGrind(front,back,first){
    const g=S.g;
    let fam=g.fam, a=g.ang; const deg=Math.abs(a)*180/PI, H=stickShape(front,back); if(!first&&H.fam<0&&fam) return;   // puszczone gałki nie zmieniają slajdu
    if(first){ fam=deg<45?0:2; if(fam) a=Math.sign(Math.sin(S.yaw+S.by-g.travel))||1; }                                            // bez gałek decyduje tylko to, jak deska leży
    if(H.fam>=0&&(first||g.T<.35)){ if(H.fam) { fam=H.fam; a=slideSide(H,-g.side); } else if(!g.fam||first&&deg<45) fam=0; }
    const nose=H.nose, tail=H.tail, dn=H.dn, up=H.up, one=H.one;
    const sg=Math.sign(a)||1, rel0=a, away=(sg>0?1:-1)!==g.side, rail=g.e.rail; let nm,mu,pit=0,off=0,rel=0;
    if(g.dark){ nm='Darkslide'; mu=.06; rel=sg*PI/2; }
    else if(fam===0){ nm=tail?'5-0':nose?'Nosegrind':'50-50'; mu=.03; pit=tail?.35:nose?-.35:0; }
    else if(fam===1){ mu=.036; rel=sg*.5; 
      if(dn){ nm=away?'Salad Grind':'Suski Grind'; pit=.34; off=-.2; }
      else if(up){ nm=away?'Overwilly':'Willy Grind'; pit=-.1; off=.2; }
      else if(tail){ nm=away?'Feeble':'Smith'; pit=-.13; off=-.2; if(g.spun) nm=away?'Hurricane':'Barley Grind'; }
      else { nm=away?'Crooked Grind':'Overcrook'; pit=-.34; off=.2; } }
    else { rel=sg*PI/2; mu=.05;
      if(dn){ nm='Bluntslide'; off=-.13; pit=.46; } else if(up){ nm='Nosebluntslide'; off=.13; pit=-.46; }
      else if(tail||one<0){ nm='Tailslide'; off=-.3; pit=.12; } else if(nose||one>0){ nm='Noseslide'; off=.3; pit=-.12; }
      else { nm=away?'Boardslide':'Lipslide'; if(!rail) pit=away?.3:-.3; } }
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
    const so=S.so; S.so=null;
    const F=S.flip; if(F&&F.lock) return landStall(g,F.lock); if(F&&!S.caught&&F.half&&Math.abs(F.rollT-F.roll)<ROLL) doCatch(true);
    let er=wrap(S.br), ey=foldPi(S.by); if(!S.caught&&F&&F.pitT&&Math.abs(F.pitT-F.pit)>.6) return bail('Deska nieobrócona do końca');
    if(!S.caught&&F){ if(Math.abs(er)>ROLL||Math.abs(ey)>.6) return bail(Math.abs(er)>ROLL?'Deska nieobrócona do końca':'Deska stanęła bokiem'); }
    else if(Math.abs(er)>ROLL) return bail('Deska nieobrócona do końca');
    const sp=Math.hypot(S.vu,S.vv);
    const su=slopeAt(S.u,S.v,1,0), sv=slopeAt(S.u,S.v,0,1); const flat=Math.abs(su)<1.2&&Math.abs(sv)<1.2; const vn=S.vh-(flat?su*S.vu+sv*S.vv:0);
    if(vn<-9.8) return bail('Za wysoki upadek');
    settle(); ey=foldPi(S.by); if(!so&&S.tweakArmed&&S.caught&&Math.abs(ey)>.7&&sp>.8&&Math.abs(foldPi(S.yaw-Math.atan2(S.vv,S.vu)))<.8){ ey=0; S.vu*=.9; S.vv*=.9; ev('slide',{}); }   // minięta krawędź: nogi zdążą obrócić deskę z powrotem
    const bodyYaw=S.yaw; let bd=S.yaw+ey; const vdir=Math.atan2(S.vv,S.vu); let phi=sp>.8?foldPi(bd-vdir):0; const a=Math.abs(phi)*180/PI;
    const tr=clamp((i.lt||0)-(i.rt||0),-1,1), sd=Math.sign(S.spinAcc); let rest=0;
    if(sp>1.4&&Math.abs(S.spinAcc)>.6&&tr*sd>.3){ const m=wrap(bd-vdir)*sd, r=((PI-m)%PI+PI)%PI; if(r>.22&&r<2.0) rest=r*sd; }   // tyle brakuje do 180 albo 360
    if(!rest&&a>58&&sp>(so?SIDE:1.6)) return bail('Lądowanie bokiem do jazdy');
    if(rest&&S.trick) S.spinAcc+=rest; finishTrick(false);
    // ciało i deska wracają do wspólnego kierunku
    const al=!rest&&sp>.8&&a<=58; if(al) bd-=phi; S.yaw=wrap(bd+rest); S.visYaw=rest?0:wrap(bodyYaw-bd); 
    if(sp>.3&&Math.cos(S.yaw-vdir)<0){ S.yaw=wrap(S.yaw+PI); S.visYaw=wrap(S.visYaw); S.stance=-S.stance; }
    const f=fwd(); let along=S.vu*f[0]+S.vv*f[1]; const sl=clamp(slopeAt(S.u,S.v,f[0],f[1]),-1,1);
    const e=1+sl*sl; if(al) along=Math.sign(along||1)*sp; S.s=clamp((along+S.vh*sl)/e,-14,14); 
    S.lat=-S.vu*f[1]+S.vv*f[0]; S.slope=sl; if(rest){ S.lat=0; S.s*=.94; S.rv={d:Math.sign(rest),T:0,A:Math.abs(rest),D:.14+.19*Math.abs(rest)/PI}; S.visYaw=-rest; S.slide=S.rv.D; if(Math.abs(rest)>.7) pushTrick((rest*S.stance>0?'BS':'FS')+' Revert'); ev('slide',{}); } else if(a>24){ S.s*=1-.25*clamp((a-24)/34,0,1); ev('slide',{}); S.slide=.3; }
    S.h=g.h; S.mode='ground'; S.impact=clamp(-vn/7.6,.12,1); S.s*=1-.07*Math.max(0,S.impact-.35); S.landT=0; S.by=0; S.wy=0; S.wr=0; S.wp=0; S.flip=null; S.caught=true; S.load=null; S.zoneT=.2; S.vh=0; S.ep=0; S.grabbing=false; S.one=0; S.plant=null;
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
    if(Q.free&&(m>.75||i.a)){ const casper=Q.k==='casper', sx=Math.abs(front.x)>.6||Math.abs(back.x)>.6; S.stall=null; S.mode='air'; S.vh=3.75; S.airT=0; S.popT=0; S.nollie=false; S.caught=false; S.tweakArmed=false; S.spin=0; S.spinAcc=0; S.trick={flips:0,shuv:0,body:0,nollie:false,sw:false,popped:true,sp:casper?(sx?'Casper 360 Flip':'Casper Flip'):(sx?'Primo Shove Out':'Primo Flip'),spS:true};
      const r0=S.br; S.flip={roll:r0,rollT:r0>0?TAU:-TAU,yaw:0,yawT:sx?PI*(casper?2:1)*Math.sign(front.x+back.x||1):0,pit:0,pitT:0,flick:1,open:false,sp:true}; if(!casper) S.flip.rollT=0; ev('pop',{v:2.75}); }
  }

  function hitWall(p,u,v,vu,vv){
    const n=p?W.nearestEdgeNormal(p,u,v):[-vu,-vv].map(x=>x/(Math.hypot(vu,vv)||1)); const vn=vu*n[0]+vv*n[1];
    return {n,vn:-vn};
  }
  const gq={},g2={};

  // revert: deska i nogi obracają się o 180 stopni na kółkach, kierunek jazdy zostaje. done = ile obrotu deska już ma za sobą.
  function revert(d,done){
    const left=PI-done; if(left<.15) return; pushTrick((d*S.stance>0?'FS':'BS')+(S.man?' Manual':'')+' Revert'); S.stance=-S.stance; S.push=-1; S.braking=false; S.steer*=-.2;
    S.rv={d,T:0,A:left,D:.15+.19*left/PI}; S.by=0; S.visYaw=-d*left; S.s*=1-.05*left/PI; S.slide=S.rv.D; S.slideT=0; S.slideN=false; ev('slide',{});
    if(S.man){ S.man.d=-S.man.d; S.man.inv=true; S.man.p=Math.max(S.man.p,.16); }
  }
  // dwa szybkie kliknięcia tego samego triggera, tak jak w Session. Zwraca kierunek obrotu: L2 w lewo, R2 w prawo.
  function doubleTap(i){
    const Q=S.tap||(S.tap={k:0,on:false,t:9,n:0}), a=i.lt||0,b=i.rt||0, k=a>b?1:-1, v=Math.max(a,b); Q.t+=DT;
    if(!Q.on&&v>.45){ Q.on=true; if(Q.k===k&&Q.n===1&&Q.t<.30){ Q.n=0; Q.t=9; return k; } Q.k=k; Q.n=0; Q.t=0; }
    else if(Q.on&&v<.25){ Q.on=false; Q.n=Q.t<.20?1:0; Q.t=0; }
    return 0;
  }
  function slideStick(i){ if(S.load||S.man||S.rv||S.snap||S.s<1||S.landT<.1) return 0; const a=i.lx||0,b=i.rx||0; if(Math.abs(a)<.7||Math.abs(b)<.7||a*b>0||Math.abs(i.ly)>.5||Math.abs(i.ry)>.5) return 0; return a>0?-S.stance:S.stance; }

  // skręt lewą gałką w bok, tylko gdy nic nie jest szykowane do tricku
  function stickSteer(i,back){ if(!cfg.stickTurn||S.load||S.man||Math.abs(i.rx)>.5) return 0; const x=i.lx,a=Math.abs(x); if(a<.22||a<Math.abs(i.ly)*.8) return 0; return Math.sign(x)*Math.min(1,(a-.22)/.7); }
  function stepGround(i,F){
    const {f:front,b:back}=F; let f=fwd(); if(S.stall) return stepStall(i,front,back);
    const spc=!!i.left, rev=!!(i.right||(i.l3&&i.r3)); 
    if(spc&&!S.prevSp&&!S.load&&!S.man&&S.hippie<0&&S.cave<0){ if(S.s<.6){ S.cave=0; S.s=0; } else { S.hippie=0; S.push=-1; ev('hop',{}); } }
    if(S.cave>=0){ S.cave+=DT; S.s=0; if(S.cave>.42){ S.cave=-1; S.s=3.0; S.impact=.7; S.push=-1; pushTrick('Caveman'); ev('land',{v:2.5,clean:true}); } S.prevRB=rev; return; }
    if(S.hippie>=0){ S.hippie+=DT; if(S.hippie>.62){ S.hippie=-1; S.impact=.45; pushTrick('Hippie Jump'); ev('land',{v:2,clean:true}); } }
    // skręt: triggery pochylają deskę
    const sx=stickSteer(i,back), want=sx||clamp(i.rt-i.lt,-1,1); S.steer+=(want*(S.load&&!sx?.15:1)-S.steer)*Math.min(1,DT*(want*S.steer<0?11:9.5-Math.min(3.5,S.s*.5))); S.lean=S.steer*clamp(S.s/4,.25,1);
    const rate=S.steer*cfg.turn*(S.s<1?2.3*(1-S.s)+.75*S.s:Math.min(S.s/1.35,6.2/S.s)); 
    if(!S.braking) S.yaw=wrap(S.yaw-rate*DT); else S.yaw=wrap(S.yaw-rate*.35*DT);
    // odpychanie
    const go=!!(i.a||i.x)&&S.hippie<0&&!S.man&&!S.load&&!S.rv&&!S.braking&&S.s<7.2; if(go&&S.push<0&&S.landT>.12){ S.push=0; S.pushC=false; }
    if(S.push>=0){ const T=S.push; S.push+=DT; if(T<PUSH.plant&&S.push>=PUSH.plant){ ev('push',{}); S.pushD=clamp(.78/Math.max(S.s,1.7),.14,.40); S.pushV=Math.max(.12,1.9*cfg.push*(1-S.s/7.6)); }
      const D=S.pushD||.3; if(T>=PUSH.plant&&T<PUSH.plant+D) S.s+=DT/D*(PI/2)*Math.sin(PI*(T-PUSH.plant)/D)*S.pushV;
      if(T<PUSH.pick&&S.push>=PUSH.pick) S.pushC=go; if(S.pushC&&S.push>=PUSH.plant+PUSH.cycle){ S.push=PUSH.plant-1e-6; S.pushC=false; } else if(!S.pushC&&S.push>PUSH.end) S.push=-1; if(S.load||S.rv) S.push=-1; }
    // opory, hamowanie
    let a=(.10+.010*S.s*S.s+.16*Math.abs(S.steer)*Math.min(3,S.s))*cfg.friction; if(S.soft) a+=5.5; S.braking=false;
    const ps=slideStick(i); if(i.b||ps){ S.braking=true; const side=!!ps||Math.abs(want)>.35, dir=ps||-Math.sign(want); S.push=-1; a+=side?6.2:3.6; S.by+=((side?dir*1.35:0)-S.by)*Math.min(1,DT*12); if(side&&S.s>1){S.slide=.1; S.slideT+=DT; S.slideD=dir; if(S.slideT>.3&&!S.slideN){ S.slideN=true; pushTrick((S.slideD*S.stance>0?'FS':'BS')+' Powerslide'); } } }
    else { if(S.slideT>.12&&Math.abs(S.by)>.9&&S.s>.8&&(i.lt-i.rt)*S.slideD>.35) revert(S.slideD,Math.abs(S.by)); S.by+=(0-S.by)*Math.min(1,DT*12); S.slideT=0; S.slideN=false; }
    if(S.man&&S.man.sT>.3) a+=.35*Math.min(1,S.man.sT-.3);
    const c=1/Math.sqrt(1+S.slope*S.slope);
    S.s-=9.81*cfg.gravity*S.slope*c*c*DT; S.s-=Math.sign(S.s)*Math.min(Math.abs(S.s),a*DT);
    S.lat-=S.lat*Math.min(1,DT*9);
    if(S.s<-.12){ S.s=-S.s; S.yaw=wrap(S.yaw+PI); S.stance=-S.stance; S.slope=-S.slope; f=fwd(); S.push=-1; S.steer=-S.steer; return; }
    // revert
    if(S.rv){ const Q=S.rv; Q.T+=DT; if(Q.T>=Q.D){ S.rv=null; S.visYaw=0; } }
    const tp=doubleTap(i); if(!S.rv&&S.s>.6&&!S.load&&!S.snap&&S.hippie<0&&S.cave<0){ if(tp) revert(tp,0); else if(rev&&!S.prevRB) revert(Math.abs(want)>.1?-Math.sign(want):S.stance,0); }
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
      if(!hit) for(const r of W.rails){ if(S.hippie>.08&&S.hippie<.6&&Math.min(r.a[2],r.b[2])-h0>.2) continue; const x=segX(S.u,S.v,S.u+ux*.32,S.v+uy*.32,r); if(x!==null&&r.a[2]+(r.b[2]-r.a[2])*x-h0>.12){ const e=[r.b[0]-r.a[0],r.b[1]-r.a[1]],l=Math.hypot(e[0],e[1]); hit={n:[-e[1]/l,e[0]/l]}; break; } }
      if(hit&&S.snap) return stepSnap(i,front,back,true);
      if(hit){ let n,vn; if(hit.n){ n=hit.n; vn=mu*n[0]+mv*n[1]; if(vn>0){n=[-n[0],-n[1]];vn=-vn;} vn=-vn; } else ({n,vn}=hitWall(hit.p,hit.u,hit.v,mu,mv));
        if(vn>0){ if((S.load||S.landT>.2)&&!S.rv&&tryWall(n,vn,mu,mv,S.h,!!S.load)) return; if(vn>3.1) return bail('Uderzenie w przeszkodę'); 
          if(vn>.4) ev('bump',{v:vn});
          const tu=mu+n[0]*vn,tv=mv+n[1]*vn,ts=Math.hypot(tu,tv);
          if(ts>.75*sp&&ts>.5){ const y=Math.atan2(tv,tu); S.visYaw=clamp(S.visYaw+wrap(S.yaw-y),-1.2,1.2); S.yaw=y; S.s=ts*.94; S.lat=0; S.u+=n[0]*.004; S.v+=n[1]*.004; } else { S.s=0; S.lat=0; S.u+=n[0]*.012; S.v+=n[1]*.012; }
          S.h=Math.max(W.ground(S.u,S.v),h0-.02); if(++sideN%3===0&&!S.snap) sideClear(fwd()); return; } }
    }
    const nu=S.u+du*c, nv=S.v+dv*c, h1=W.ground(nu,nv,gq), rise=h1-h0; S.soft=gq.soft;
    S.u=nu;S.v=nv;
    if(rise<-(.045+dist*1.7)){ if(S.snap) return stepSnap(i,front,back,true); return leaveGround(mu*c,mv*c,S.s*S.slope*c); }
    const ns=clamp(slopeAt(nu,nv,f[0],f[1]),-1.7,1.7); const jump=Math.abs(rise)>.03;
    if(!jump){ const dv0=S.s*(S.slope-ns); if(dv0>2.0&&S.s>3.2){ S.h=h1; if(S.snap) return stepSnap(i,front,back,true); return leaveGround(mu*c,mv*c,S.s*S.slope*c); }
      if(ns-S.slope>.15) S.impact=Math.max(S.impact,clamp(S.s*(ns-S.slope)/9,0,.6));
      S.slope=ns; S.cross=clamp(slopeAt(nu,nv,-f[1],f[0]),-1,1); }
    S.h=h1; S.vu=mu;S.vv=mv;
    if(++sideN%3===0&&!S.snap) sideClear(f);
    // manual
    const z=-back.y, zn=front.y, zone=q=>q>.16&&q<.80; const wantM=!S.load&&S.hippie<0&&S.push<0&&!S.braking&&(zone(z)&&Math.abs(front.y)<.3?1:zone(zn)&&Math.abs(back.y)<.3?-1:0);
    if(wantM){ S.zoneT+=DT; if(!S.man&&S.zoneT>.13&&S.s>.4) S.man={d:wantM,T:0,p:0,named:false}; } else S.zoneT=0;
    if(S.man){ const M=S.man; if(M.inv&&Math.max(Math.abs(front.y),Math.abs(back.y))<.12) M.inv=false; if(M.inv&&zone(M.d>0?z:zn)) M.inv=false; const q=M.inv?Math.max(Math.abs(front.y),Math.abs(back.y)):M.d>0?z:zn; M.T+=DT; const wob=Math.sin(S.time*5.1)*.5+Math.sin(S.time*8.3+1)*.35; const tgt=q>.1&&!S.load?.055+q*.46+wob*Math.min(.075,.012*M.T):-.03;
      M.p+=(tgt-M.p)*Math.min(1,DT*8); S.bp=M.d*M.p; M.scrape=M.p>.375; M.sT=M.scrape&&!S.load?(M.sT||0)+DT:0; if(M.scrape&&!M.sc){ev('scrape',{});} M.sc=M.scrape;
      if(M.T>.35&&!M.named){ M.named=true; pushTrick(M.d>0?'Manual':'Nose Manual'); }
      if(M.p<.015&&M.T>.15){ S.man=null; S.impact=Math.max(S.impact,.15);} S.comboT=0; }
    else S.bp+=(0-S.bp)*Math.min(1,DT*18);
    if(S.snap) stepSnap(i,front,back,false); else if(S.hippie<0) loadPop(i,front,back);
  }
  function leaveGround(vu,vv,vh){ S.offG=false; S.so=null; S.vu=vu;S.vv=vv;S.vh=vh; S.mode='air'; S.airT=0; S.popT=9; S.spin=0; S.spinAcc=0; S.caught=true; S.tweakArmed=true; S.nollie=false; S.man=null; S.push=-1; S.air0=S.h; S.by=0; S.ep=0; S.late=null; S.grabT=S.oneT=0; S.grabFree=true; S.hippie=-1;
    S.flip={roll:0,rollT:0,yaw:0,yawT:0,pit:0,pitT:0,open:false}; S.trick={flips:0,shuv:0,body:0,nollie:false,sw:S.stance!==(cfg.goofy?-1:1),popped:false}; S.lateK=0; S.lateN=false; S.wp=0; S.load=null; }
  // Miejsce na deskę i nogi: przy murku, stopniu lub ścianie deska odsuwa się, zanim blat, but albo kolano wejdzie w przeszkodę.
  // Promienie idą od środka deski do jej obrysu [wzdłuż, w bok]. Wysoka przeszkoda sięga bioder i barków, więc potrzebuje więcej miejsca z boku. W rozpędzie, przed wybiciem, wysoka ściana nie odpycha, bo wtedy zaczyna się wallride.
  const RAYS=[[0,.21],[0,-.21],[.2,.21],[.2,-.21],[-.2,.21],[-.2,-.21],[.38,.1],[.38,-.1],[-.38,.1],[-.38,-.1],[.42,0],[-.42,0]], BODY=.36, cq={}; let sideN=0;
  // przy małej prędkości także 8 cm przed nosem: kolano wystaje tam poza deskę
  function sideClear(f){
    let pu=0,pv=0,qu=0,qv=0; const slow=S.s<.7;
    for(const [a,b] of RAYS){ const side=Math.abs(b)>.15; const R0=Math.hypot(a,b), nose=slow?.08:0, x=(f[0]*a-f[1]*b)/R0, y=(f[1]*a+f[0]*b)/R0, end=side?R0*BODY/.21:R0+nose; let p=S.h, d0=0;
      for(let d=.05;d0<end;d=Math.min(end,d+.05)){ const h=W.ground(S.u+x*d,S.v+y*d,cq), up=h-p; if(up>.10+(d-d0)*.6-.03){ if(S.load&&S.s>2&&h-S.h>.45) break; const R=h-S.h>.45?end:R0, dep=R-d0; if(dep>.004){ let n=cq.p&&!cq.p.fn&&W.nearestEdgeNormal(cq.p,S.u+x*d,S.v+y*d); if(!n||n[0]*x+n[1]*y>-.05) n=[-x,-y]; if(!side&&!slow&&Math.abs(n[0]*f[0]+n[1]*f[1])>.75) break; const k=dep*-(n[0]*x+n[1]*y); pu=n[0]*k>0?Math.max(pu,n[0]*k):pu; qu=n[0]*k<0?Math.min(qu,n[0]*k):qu; pv=n[1]*k>0?Math.max(pv,n[1]*k):pv; qv=n[1]*k<0?Math.min(qv,n[1]*k):qv; } break; } p=h; d0=d; if(d>=end) break; } }
    const du=pu+qu, dv=pv+qv, m=Math.hypot(du,dv); if(m<.004){ S.rub=Math.max(0,(S.rub||0)-3*DT); return; } const k=Math.min(1,3*DT*(.7+8*m)/m), go=(x,y)=>{ const u=S.u+x*k, v=S.v+y*k, h=W.ground(u,v); if(Math.abs(h-S.h)>=.03+m*k*1.5) return false; S.u=u; S.v=v; S.h=h; return true; }; go(du,dv)||go(du,0)||go(0,dv);   // przy stopniu obok murka: chociaż wzdłuż jednej osi
    // jazda skosem w murek: deska nie sunie bokiem wzdłuż ściany, tylko skręca równolegle do niej
    const vn=-(f[0]*du+f[1]*dv)/m; if(S.load||S.s<.3||vn<.03) S.rub=0; else if((S.rub=(S.rub||0)+3*DT)>.1){ const t=Math.atan2(f[1]+dv/m*vn,f[0]+du/m*vn), q=wrap(t-S.yaw)*Math.min(1,3*DT*16); S.yaw=wrap(S.yaw+q); S.s*=1-.25*Math.abs(q); } }
  function segX(ax,ay,bx,by,r){ const cx=r.a[0],cy=r.a[1],dx=r.b[0]-cx,dy=r.b[1]-cy,ex=bx-ax,ey=by-ay,den=ex*dy-ey*dx; if(Math.abs(den)<1e-9) return null; const t=((cx-ax)*dy-(cy-ay)*dx)/den,q=((cx-ax)*ey-(cy-ay)*ex)/den; return t>=0&&t<=1&&q>=0&&q<=1?q:null; }

  // przygotowanie (gałka w dół) i wybicie (druga gałka)
  // Szybkość gałki: droga w ostatnich 50 ms, w wychyleniach na sekundę (20 = od środka do oporu w 50 ms albo szybciej). Nie zależy od tego, jak często odświeża się ekran. Powrót puszczonej gałki się nie liczy.
  const HF=[],HB=[]; let fv=0,bv=0;
  function speedOf(H,q){ H.push(q.x,q.y); const n=2*(Math.round(.05/DT)+1); if(H.length>n) H.splice(0,H.length-n); return Math.hypot(q.x,q.y)<Math.hypot(H[0],H[1])-.15?0:Math.hypot(q.x-H[0],q.y-H[1])/.05; }
  // Jak szybkość gałki zmienia szybkość deski: ok. 75 ms od środka do oporu to zwykły flip, 50 ms o jedną czwartą szybszy, 170 ms i więcej o jedną trzecią wolniejszy.
  function flickRate(v){ const k=clamp((v-6)/14,0,1); return Math.max(.4,1+(k<.55?-.32*(1-k/.55):.25*(k-.55)/.45)*cfg.flickK); }
  function loadPop(i,front,back){
    const gnd=S.mode==='ground';
    if(!S.load){ S.loadT=0; S.scoopSide=0; S.prT=0; const fm=Math.hypot(front.x,front.y), bm=Math.hypot(back.x,back.y); S.offT=(S.offT||0)+DT;
      // impossible: gałka prosto z dołu do góry, przez środek
      if(gnd&&S.offT<.14&&S.offL){ const nol=S.offL==='nollie', q=nol?front:back; if((nol?-q.y:q.y)>.8&&Math.abs(q.x)<.45&&(nol?bm:fm)<.45){ S.load=S.offL; S.offL=null; S.scoopSide=S.stance; return strike(i,front,back,12,'Impossible'); } }
      if(back.y<-.8&&fm<.45) S.load='ollie'; else if(front.y>.8&&bm<.45) S.load='nollie'; else if(gnd&&back.y>.8&&fm<.45) S.load='alt'; else if(gnd&&front.y<-.8&&bm<.45) S.load='nalt';
      S.wind=0; S.crouch+=(0-S.crouch)*Math.min(1,DT*9); S.away=0; S.pr=0; return; }
    S.loadT+=DT; S.offT=0; S.offL=S.load; if(Math.abs(i.lt-i.rt)>.6) S.wind+=DT; S.crouch+=(1-S.crouch)*Math.min(1,DT*14);
    const nol=S.load==='nollie'||S.load==='nalt', sc=nol?front:back, fl=nol?back:front, e=(nol?-1:1)*(S.load==='alt'||S.load==='nalt'?-1:1);  // e*y<0: gałka strzelająca trzyma ogon
    const m=Math.hypot(fl.x,fl.y), pull=-sc.y*e; if(Math.abs(sc.x)>.45&&scooped(sc)) S.scoopSide=Math.sign(sc.x);
    // sama tylna gałka łukiem po obwodzie: do połowy koła shove-it 180, dalej aż do góry 360 (dalszy ciąg w readFlick)
    const arc=Math.atan2(Math.abs(sc.x),pull); if((S.load==='ollie'||S.load==='nollie')&&m<.45&&arc>1.15&&Math.hypot(sc.x,sc.y)>.75&&S.loadT>.05){ if(!S.scoopSide&&sc.y*e>.8&&Math.abs(sc.x)<.45){ S.scoopSide=S.stance; return strike(i,front,back,12,'Impossible'); } return strike(i,front,back,10); }
    if(S.load==='nalt'&&m>.6&&Math.abs(fl.x)>.75&&Math.abs(fl.y)<.45){ S.load='ollie'; return strike(i,front,back,bv,'No Comply'); }
    if(m>.6&&!(S.load==='nalt'&&Math.abs(fl.x)>Math.abs(fl.y))&&(S.load==='ollie'?fl.y>-.45:S.load==='nollie'?fl.y<.45:true)) return strike(i,front,back,nol?bv:fv);
    // pressure flip: tylko gałka strzelająca, w bok i puszczona
    if(Math.abs(sc.x)>.5&&arc>.5&&arc<1.1&&m<.35&&(S.load==='ollie'||S.load==='nollie')){ S.prT=(S.prT||0)+DT; if(S.prT>.04) S.pr=sc.x; S.away=0; } else if(pull>.35) S.prT=0;
    if(pull<.35){ S.away+=DT; if(S.pr&&Math.hypot(sc.x,sc.y)<.4&&m<.35&&S.away<.25&&S.loadT>.1&&gnd) return strike(i,front,back,10,'Pressure'); if(Math.abs(sc.x)<.6&&S.away>(S.pr||S.scoopSide?.2:0)) S.load=null; else if(S.away>.6) S.load=null; } else if(pull>.8){ S.pr=0; S.away=0; }
  }

  // ── wallride i wallie ──
  function tryWall(n,vn,vu,vv,h,popped){
    const tu=vu+n[0]*vn,tv=vv+n[1]*vn,ts=Math.hypot(tu,tv); if(ts<2||vn<.35||vn>ts*1.15) return false; if(!popped&&S.mode==='ground') return false;
    const top=W.ground(S.u-n[0]*.32,S.v-n[1]*.32); if(top<h+.38) return false; if(S.flip&&!S.caught) return false;
    if(S.mode==='air') finishTrick(true); S.wall={n,T:0,wh:top}; S.mode='wall'; S.yaw=Math.atan2(tv,tu); S.visYaw=0; S.s=ts*.97; S.vh=S.mode==='air'?Math.max(S.vh,.6):1.9; S.vh=Math.max(S.vh,1.5); S.load=null; S.man=null; S.push=-1; S.by=0;S.br=0;S.bp=0;S.ep=0; S.flip=null; S.caught=true; ev('grind',{rail:false,mat:'wall'}); return true;
  }
  function stepWall(i,F){
    const {f:front,b:back}=F, Q=S.wall, n=Q.n, f=fwd(); Q.T+=DT; S.comboT=0; S.vh-=9.81*.42*cfg.gravity*DT; S.s-=.9*DT; S.slide=.05;
    S.u+=f[0]*S.s*DT; S.v+=f[1]*S.s*DT; S.h+=S.vh*DT; const top=W.ground(S.u-n[0]*.36,S.v-n[1]*.36), g=W.ground(S.u,S.v,g2), m=Math.max(Math.hypot(front.x,front.y),Math.hypot(back.x,back.y)); if(m<.35) Q.free=true;
    S.vu=f[0]*S.s;S.vv=f[1]*S.s; const nameIt=x=>pushTrick(((n[0]*Math.sin(S.yaw)-n[1]*Math.cos(S.yaw))*S.stance>0?'BS ':'FS ')+x);
    if(m>.7&&Q.free&&Q.T>.06){ const sh=Math.abs(back.x)>.7||Math.abs(front.x)>.7; nameIt(Q.T<.28?'Wallie':'Wallride'); S.wall=null; const y=S.yaw; S.vu+=n[0]*1.7;S.vv+=n[1]*1.7;S.vh=3.2; airFrom(); S.yaw=y; if(sh) S.trick.popped=true; return; }
    if(Q.T>.95||S.h>top-.12||top<S.h+.1||S.h<=g+.01&&Q.T>.12||S.s<1){ if(Q.T>.22) nameIt('Wallride'); S.wall=null; S.vu+=n[0]*1.2;S.vv+=n[1]*1.2; if(S.h<g) S.h=g; S.vh=Math.max(S.vh,.4); airFrom(); }
  }
  function airFrom(){ const vu=S.vu,vv=S.vv,vh=S.vh; leaveGround(vu,vv,vh); S.grindCd=.1; S.wallCd=.5; S.u+=0; ev('pop',{v:2}); }

  function stepAir(i,F){
    const {f:front,b:back}=F; S.airT+=DT; S.popT+=DT; S.grindCd-=DT; S.wallCd=Math.max(0,(S.wallCd||0)-DT); if(S.plant){ S.plant.T+=DT; if(S.plant.T>.3) S.plant=null; }
    S.grabbing=!!(i.lb||i.rb)&&S.caught&&S.popT>.12; if(!(i.lb||i.rb)) S.grabFree=true; if(S.grabbing&&(S.grabFree||!S.trick||!S.trick.plant)){ S.grabT+=DT; const nm=grabName(i,front,back); if(S.grabT<.3||nm!=='Indy'&&nm!=='Melon') S.grabN=nm; }
    S.one=0; if(S.caught&&!S.grabbing&&S.popT>.1){ const r=!!(i.right||i.r3),l=!!(i.left||i.l3); if(r||l){ S.one=r&&l?3:r?1:2; S.oneT+=DT; S.footN=r&&l?'Airwalk':'One Foot'; } }
    S.vh-=AG*cfg.gravity*DT; 
    // obrót ciała
    const so=S.so; if(so) turnOut(so,clamp(i.lt-i.rt,-1,1));
    const want=S.so?0:(i.lt-i.rt)*5.9*cfg.spin*(S.spinK||1); if(!S.so) S.spin+=clamp(want-S.spin,-DT*(Math.abs(want)>.3?26:10),DT*(Math.abs(want)>.3?26:10));
    S.yaw=wrap(S.yaw+S.spin*DT); S.spinAcc+=S.spin*DT;
    if(!S.so&&Math.abs(want)<.3){ // asysta: domyka obrót do kierunku jazdy
      const sp=Math.hypot(S.vu,S.vv); if(sp>.8){ const e=foldPi(S.yaw-Math.atan2(S.vv,S.vu)); if(Math.abs(e)<1.0){ const c=-e*Math.min(1,DT*6.5); S.yaw+=c; S.spinAcc+=c; } } }
    // flip i shuv
    const P=S.flip;
    if(P){ if(P.open&&!P.under&&S.popT<.17-SNAP&&!i.lb&&!i.rb){ P.vf=Math.max(P.vf||0,S.nollie?bv:fv); P.vs=Math.max(P.vs||0,S.nollie?fv:bv); readFlick(S.nollie?back:front,S.nollie?front:back); } else P.open=false;
      if(!S.caught){
        const ramp=clamp(S.popT/.06,.25,1)*(P.fast||1)*cfg.flip, vr=P.sp?1:flickRate(P.vf||0), vy=P.sp?1:P.rollT?vr:flickRate(P.vs||0), wp=TAU/(P.half?.66:.38)*ramp;
        let wr=TAU/.44*(P.dbl?2.5:P.half?.5:1), wyaw=Math.abs(P.yawT)>PI*1.5?TAU/.50:PI/.34;   // w klipie z Session flip zajmuje ok. 70% lotu; tu tyle samo, żeby zmieścił się też podwójny
        if(!P.sp&&!P.lock){ // flip i obrót deski naraz idą równo i kończą się razem, jak w Session; wolny ruch gałki nie może skończyć się dopiero po lądowaniu
          const rr=Math.abs(P.rollT-P.roll)/wr, ry=Math.abs(P.yawT-P.yaw)/wyaw, D=Math.max(rr,ry,1e-6), low=D/Math.max(.05,timeLeft()-.10)/ramp, k=q=>Math.max(q,Math.min(low,1.0));
          if(P.rollT&&P.yawT&&cfg.autoCatch){ const kk=k(vr); wr*=rr/D*kk; wyaw*=ry/D*kk; } else { wr*=k(vr); wyaw*=k(vy); } }
        wr*=ramp; wyaw*=ramp;
        const go=(cur,tgt,w,over)=>{ const d=tgt-cur, s=Math.sign(tgt); if(over) return cur+s*w*DT; return Math.abs(d)<=w*DT?tgt:cur+Math.sign(d)*w*DT; };
        const sticks=Math.max(Math.hypot(front.x,front.y),Math.hypot(back.x,back.y));
        if(sticks<.3) P.neutral=true; airSpecials(P,front,back);
        if(P.lock){ const tg=P.lockR; P.roll=go(P.roll,tg,wr); P.yaw=go(P.yaw,0,wyaw); }
        else if(cfg.autoCatch||P.sp){
          const flk=S.nollie?back:front; if(!P.sp&&!P.dbl&&!P.under&&S.trick&&Math.abs(S.trick.flips)===1&&S.popT>.2&&S.popT<.26&&Math.abs(flk.x)>.85&&!P.neutral&&!P.yawT){ P.dbl=true; P.rollT*=2; S.trick.flips*=2; }
          if(Math.hypot((S.nollie?back:front).x,(S.nollie?back:front).y)>.8&&!P.sp&&!P.under&&P.rollT&&Math.abs(P.rollT-P.roll)<1.3&&Math.abs(P.rollT)<TAU*2.5&&timeLeft()>(P.dbl?.18:.28)/cfg.flip){ P.rollT+=Math.sign(P.rollT)*TAU; S.trick.flips+=Math.sign(S.trick.flips); }
          P.roll=go(P.roll,P.dark?Math.sign(P.rollT)*PI:P.rollT,wr); P.yaw=go(P.yaw,P.yawT,wyaw); if(P.pitT) P.pit=go(P.pit,P.pitT,wp);
          if(P.roll===P.rollT&&P.yaw===P.yawT&&P.pit===(P.pitT||0)) doCatch();
        } else {
          if(P.rollT) P.roll=go(P.roll,P.rollT,wr,true); if(P.yawT) P.yaw=go(P.yaw,P.yawT,wyaw,true);
          if(P.neutral&&sticks>.5){ const nr=Math.round(P.roll/TAU), ny=Math.round(P.yaw/PI); if(Math.abs(P.roll-nr*TAU)<1.15&&Math.abs(P.yaw-ny*PI)<.95){ S.trick.flips=Math.sign(S.trick.flips)*Math.abs(nr); S.trick.shuv=ny*S.stance; P.rollT=nr*TAU; P.yawT=ny*PI; doCatch(); } }
        }
        S.br=P.roll; S.by=P.yaw; S.ep=P.pit||0;
      } else { // deska złapana: stopy ustawiają nos i skręt deski
        S.br+=(0-S.br)*Math.min(1,DT*16);
        if(!S.tweakArmed&&!S.offG&&S.popT>.06&&stickShape(front,back).fam===2) S.tweakArmed=true;
        if(!S.tweakArmed&&Math.abs(front.x)<.35&&Math.abs(back.x)<.35&&S.popT>.1) S.tweakArmed=true;
        lateFlick(front,back); const H=stickShape(front,back);
        const tail0=Math.cos(S.yaw-Math.atan2(S.vv,S.vu))<0?-1:1; let tw=S.tweakArmed&&!S.grabbing&&S.caught&&H.fam>0?(S.near?slideSide(H,S.edgeS||1):H.sg)*(H.fam===2?(H.one&&!S.near?.95:PI/2)*tail0:PI/4):0; if(tw&&!S.near&&timeLeft()<.17) tw=0; if(S.so) tw=S.by;   // obok przeszkody deska wraca pod nogi przed lądowaniem
        S.by+=(tw-S.by)*Math.min(1,DT*19);
      }
    }
    // pochylenie deski: strzał z tailu, potem przednia stopa poziomuje
    let pt=0; if(S.caught&&S.popT>.16&&!S.grabbing){ const H=stickShape(front,back), lead=Math.cos(S.yaw-Math.atan2(S.vv,S.vu)); const near=S.near||timeLeft()>.16; if(H.tail) pt=H.dn&&near?.5:.3; else if(H.nose) pt=S.popT<(H.up?.2:.3)?0:S.near?-.24:H.up?-.26*clamp((S.popT-.2)/.28,0,1):0; if(!near) pt=0; if(H.up&&S.bp<-.14&&S.trick&&!S.offG) S.trick.bone=(S.trick.bone||0)+DT; if(S.near&&Math.hypot(S.vu,S.vv)>.8) pt*=clamp(lead*2,-1,1); }   // przy krawędzi w dół = tył deski, także po obrocie o 180
    const sp=Math.hypot(S.vu,S.vv); 
    S.wp+=((pt-S.bp)*170-S.wp*17.5)*DT; S.bp=clamp(S.bp+S.wp*DT,-1.22,1.22);
    // ruch
    const nu=S.u+S.vu*DT,nv=S.v+S.vv*DT,nh=S.h+S.vh*DT; const g=W.ground(nu,nv,gq);
    const here=W.ground(S.u,S.v,g2);
    if(g-S.h>.09&&here<=S.h+.02&&sp>.05){ const {n,vn}=hitWall(gq.p,nu,nv,S.vu,S.vv);
      if(g-S.h<.16&&S.vh>-1){ S.h=g; } else { if(vn>0&&!S.wallCd&&tryWall(n,vn,S.vu,S.vv,S.h,true)) return; if(vn>2.4) return bail('Zahaczenie o krawędź'); if(vn>0){ S.vu+=n[0]*vn*1.15; S.vv+=n[1]*vn*1.15; ev('bump',{v:vn}); } return; } }
    for(const r of W.rails){ const x=segX(S.u,S.v,nu,nv,r); if(x!==null){ const rh=r.a[2]+(r.b[2]-r.a[2])*x; if(S.h<rh-(slideWish(front,back)?.18:.1)&&S.h>rh-.7&&S.airT>.05){ return bail('Zahaczenie o poręcz'); } } }
    if(tryGrind(front,back)) return; guide(front,back);
    S.u=nu;S.v=nv;S.h=nh;
    if(S.h<=g){ if(S.h<g-.16&&here<g-.16) { S.h=g; } S.h=Math.max(S.h,g); if(S.vh<.4||S.airT>.1) land({h:g},front,back,i); }
  }
  function timeLeft(){ const g=W.ground(S.u+S.vu*.2,S.v+S.vv*.2), G=AG*cfg.gravity, d=Math.max(0,S.h-g); return (S.vh+Math.sqrt(Math.max(0,S.vh*S.vh+2*G*d)))/G; }
  function airSpecials(P,front,back){
    if(P.sp||P.lock||!S.trick||!P.rollT) return; const fl=S.nollie?back:front, sc=S.nollie?front:back, e=S.nollie?-1:1, T=Math.abs(P.roll)%TAU/TAU, low=Math.abs(P.rollT)-Math.abs(P.roll);
    if(P.neutral&&back.y>.5&&front.y<-.5&&T>.12&&T<.85){ P.lock='primo'; P.lockR=Math.sign(P.rollT)*(Math.floor(Math.abs(P.roll)/TAU)*TAU+(T<.5?PI/2:PI*1.5)); P.sp=true; return; }
    if(Math.abs(P.rollT)>TAU+.1) return;
    P.dark=S.near&&front.x*back.x<-.4&&T>.12&&T<.62; if(P.dark) return;   // gałki w przeciwne boki przy krawędzi: deska czeka do góry kołami na darkslide
    if(!P.under&&!P.yawT&&T>.2&&T<.72&&fl.x*P.side<-.7){ P.under=true; P.rollT=0; S.trick.under=true; return; }
    if(P.neutral&&!P.yawT&&T>.25&&T<.75&&fl.y*e<-.7&&Math.abs(fl.x)<.5&&Math.hypot(sc.x,sc.y)<.4){ P.yawT=-S.stance*Math.sign(S.trick.flips)*PI; P.sp=true; P.fast=1.25; S.trick.sp='Hospital Flip'; S.trick.spS=true; return; }
    if(P.neutral&&T>.2&&T<.75&&sc.y*e<-.4&&Math.hypot(fl.x,fl.y)<.4){ P.lock='casper'; P.lockR=Math.sign(P.rollT)*PI; P.sp=true; }
  }
  // gałki w przeciwne boki i bez wyraźnego ruchu w górę lub w dół: zamiar boardslide'u, +1 na zewnątrz, -1 do środka
  function slideWish(front,back){ return front.x*back.x<-.12&&Math.abs(front.x)>.4&&Math.abs(back.x)>.4&&Math.abs(back.x-front.x)>1&&Math.abs(front.x)>Math.abs(front.y)*.9&&Math.abs(back.x)>Math.abs(back.y)*.9?Math.sign(back.x-front.x):0; }
  // w locie z takim zamiarem deska jest delikatnie prowadzona nad najbliższą krawędź, jeśli lot i tak biegnie wzdłuż niej
  function guide(front,back){
    S.near=false; if(S.grindCd>0||S.airT<.05) return; const sp=Math.hypot(S.vu,S.vv); if(sp<1) return; let B=null,bd=.68*cfg.magnet;
    for(const e of W.edges){ const t=(S.u-e.a[0])*e.d[0]+(S.v-e.a[1])*e.d[1]; const lead=Math.sign(S.vu*e.d[0]+S.vv*e.d[1]), ah=sp*.4; if(t<(lead>0?-ah:0)||t>e.len+(lead<0?ah:0)) continue; const du=e.a[0]+e.d[0]*t-S.u,dv=e.a[1]+e.d[1]*t-S.v,d=Math.hypot(du,dv),he=e.a[2]+e.sl*clamp(t,0,e.len); if(d>=bd||S.h<he-.45||S.h>he+.7||Math.abs(S.vu*e.d[0]+S.vv*e.d[1])/sp<.75) continue; bd=d; B={e,du,dv,he}; }
    if(!B) return; S.near=true;
    { const l=-S.vv/sp*B.du+S.vu/sp*B.dv, e=B.e.n?S.vv/sp*B.e.n[0]-S.vu/sp*B.e.n[1]:Math.abs(l)>.03?l:0; if(e) S.edgeS=Math.sign(e); }   // krawędź z lewej +1, z prawej -1
    const H=stickShape(front,back); const R=H.fam<0?0:reach(H,B.e,-B.du,-B.dv); if(H.fam<0||bd<.01||bd>((H.fam===2?.42:.34)+R)*cfg.magnet||S.popT<(H.nose?.3:.14)) return; const n=[B.du/bd,B.dv/bd], v=S.vu*n[0]+S.vv*n[1], w=Math.min(R?2:1.8,Math.max(0,bd-R)*7); const c=clamp(w-v,-16*DT,16*DT); S.vu+=n[0]*c; S.vv+=n[1]*c;
    if(S.vh<0&&S.h<B.he+.04&&S.h>B.he-.16&&bd<.3+R) S.h+=Math.min(B.he+.02-S.h,1.6*DT);
  }
  function doCatch(){ const F=S.flip; if(F.half){ S.br=0; S.by=0; } S.ep=0; F.pit=F.pitT=0; F.half=false; S.caught=true; const k=Math.round(F.yaw/PI); S.br=wrap(S.br); S.by=foldPi(S.by); F.rollT=F.yawT=F.roll=F.yaw=0; S.tweakArmed=false; ev('catch',{}); }

  // Zejście ze slajdu. dir: kierunek nosa deski w slajdzie, by0: skręt deski względem ciała, psi: ile już obrócono (+ w lewo), 90 stopni = deska wzdłuż jazdy.
  // Od strony obrotu zależy, czy wyjdzie jazda przodem, czy fakie. Ciało dogania deskę i po obrocie stoi na niej prosto. Zwraca kierunek ciała i skręt deski.
  const SIDE=2.3;                                   // powyżej tej prędkości lądowanie bokiem kończy się upadkiem
  function turned(dir,by0,psi){ const by=by0*(1-Math.min(1,Math.abs(psi)/(PI/2))); return [wrap(dir+psi-by),by]; }
  function slideOut(k,pop){ const g=S.g; S.so=null; if(!g||g.fam!==2||g.dark) return; const psi=g.psi||0, sig=Math.abs(k)>.25?Math.sign(k):Math.abs(psi)>.2?Math.sign(psi):0; if(pop&&!sig) return;   // wybicie bez L2 i R2 prostuje deskę jak dotąd
    S.so={dir:g.travel+g.rel,by0:wrap(g.rel-(g.base||0)),psi,sig,done:false,wound:false}; }
  function turnOut(o,k){
    if(o.done&&(Math.abs(k)<.2||o.wound)&&Math.abs(S.by)<.05){ S.so=null; return; }
    if(!o.sig&&Math.abs(k)>.25) o.sig=Math.sign(k);
    if(o.sig&&!o.done){ const t=o.sig*PI/2; o.psi+=clamp(t-o.psi,-6.5*DT,6.5*DT); if(o.psi===t) o.done=true; }
    const [y,b]=turned(o.dir,o.by0,o.psi), m=Math.min(1,DT*22); S.yaw=wrap(S.yaw+wrap(y-S.yaw)*m); S.by+=(b-S.by)*m; S.spin=0;
  }

  function stepGrind(i,F){
    const {f:front,b:back}=F, g=S.g; let e=g.e; g.T+=DT; S.comboT=0;
    if(g.T<.35||g.fam===0&&!g.dark) setGrind(front,back,false); if(g.wantL!==g.want){ g.wantL=g.want; g.wT=0; } g.wT=(g.wT||0)+DT; if(g.T>.2&&g.wT>(S.load?.35:.08)) nameGrind();
    const sl=e.sl*g.dir; g.s-=(9.81*cfg.gravity*(sl+g.mu*cfg.friction))*DT; 
    if(g.s<.35){ const o=g.out||[-e.d[1],e.d[0]]; S.vu=e.d[0]*g.dir*g.s+o[0]*.9;S.vv=e.d[1]*g.dir*g.s+o[1]*.9;S.vh=.3; exitGrind(); return; }
    g.t+=g.dir*g.s*DT;
    if(g.t>e.len||g.t<0){ const nx=g.dir>0?e.next:e.prev; if(nx){ const r=g.dir>0?g.t-e.len:nx.len+g.t; const nt=Math.atan2(nx.d[1]*g.dir,nx.d[0]*g.dir); S.yaw=wrap(S.yaw+wrap(nt-g.travel)); g.travel=nt; g.e=e=nx; g.t=clamp(r,0,nx.len); g.out=nx.n; g.s*=.995; }
      else { S.vu=e.d[0]*g.dir*g.s;S.vv=e.d[1]*g.dir*g.s;S.vh=sl*g.s+.25; slideOut(clamp(i.lt-i.rt,-1,1)); exitGrind(); return; } }
    const pu=e.a[0]+e.d[0]*g.t,pv=e.a[1]+e.d[1]*g.t,ph=e.a[2]+e.sl*g.t, k=Math.min(1,DT*22);
    const by=g.travel+g.rel; const cu=pu-Math.cos(by)*g.off,cv=pv-Math.sin(by)*g.off;
    S.u+=e.d[0]*g.dir*g.s*DT; S.v+=e.d[1]*g.dir*g.s*DT; S.u+=(cu-S.u)*k; S.v+=(cv-S.v)*k; S.h+=(ph-.015-S.h)*k;
    // tył lub przód ciała zostaje w kierunku jazdy, deska obrócona pod nogami
    const ty=wrap(S.yaw-g.travel), side=g.fam===2&&!g.dark; if(!side||g.base===undefined) g.base=Math.cos(ty)>=0?0:PI; const base=g.base;
    // L2 obraca w lewo, R2 w prawo: jeszcze na przeszkodzie deska i ciało skręcają w stronę zejścia
    if(side){ const k=g.T>.2?clamp(i.lt-i.rt,-1,1):0; g.psi=(g.psi||0)+clamp((Math.abs(k)>.12?k*.85:0)-(g.psi||0),-2.8*DT,2.8*DT); } else g.psi=0;
    const dy=side?wrap(turned(g.travel+g.rel,wrap(g.rel-base),g.psi)[0]-S.yaw):wrap(g.travel+base-S.yaw); S.yaw=wrap(S.yaw+dy*Math.min(1,DT*(g.psi?14:7)));
    S.by+=((side?wrap(g.travel+g.rel+g.psi-S.yaw):foldPi(g.travel+g.rel-S.yaw))-S.by)*Math.min(1,DT*16); S.bp+=(g.pit*(base?-1:1)+Math.atan(sl)*(Math.abs(g.rel)<1?1:0)-S.bp)*Math.min(1,DT*14); S.br+=((g.dark?PI:0)-S.br)*Math.min(1,DT*14);
    S.vu=e.d[0]*g.dir*g.s;S.vv=e.d[1]*g.dir*g.s;S.vh=sl*g.s; S.s=g.s;
    if(g.T>.22&&(g.fam===0||armed(g,front,back))) { if(g.dark){ if(Math.max(Math.hypot(front.x,front.y),Math.hypot(back.x,back.y))>.7) darkOut(); } else loadPop(i,front,back); }
  }
  // w grindach trzymanych gałkami wybicie dopiero po powrocie gałek do środka
  function armed(g,front,back){ if(Math.hypot(front.x,front.y)<.35&&Math.hypot(back.x,back.y)<.35) g.free=true; return !!g.free; }
  function darkOut(){ const g=S.g, o=g.out||[0,0]; nameGrind(); S.vu+=o[0]*.6;S.vv+=o[1]*.6; S.vh=3.3; exitGrind(); darkFlip(); }
  function darkFlip(){ S.flip={roll:PI,rollT:TAU,yaw:0,yawT:0,pit:0,pitT:0,flick:1,open:false,sp:true,fast:1.5}; S.br=PI; S.caught=false; S.popT=.2; S.vh=Math.max(S.vh,1.9); }
  function exitGrind(){ const g0=S.g; if(g0&&!g0.named&&g0.T>.08) nameGrind(); S.pend=null; S.ep=0; S.late=null; S.grabT=S.oneT=0; exitG(); if(g0&&g0.dark) darkFlip(); }
  function exitG(){ S.mode='air'; S.offG=true; S.h+=.03; S.airT=0; S.popT=9; S.spin=0; S.spinAcc=0; S.flip={roll:0,rollT:0,yaw:0,yawT:0,open:false}; S.caught=true; S.tweakArmed=false; S.trick={flips:0,shuv:0,body:0,nollie:false,sw:false,popped:false}; S.g=null; S.grindCd=.35; S.load=null; ev('exit',{}); }

  // ── chodzenie: postać zeszła z deski i niesie ją w ręce ──
  // i.cy = kierunek kamery. Lewa gałka chodzi względem kamery, R2 biegnie, A skacze.
  const WR=.34, STEP=.40;                          // promień postaci i najwyższy stopień, na który da się wejść
  function walkOn(){ if(S.mode!=='ground'||S.stall||S.rv||S.snap||S.cave>=0||S.hippie>=0) return false; const f=fwd(), v=Math.min(S.s,4.2);
    S.vu=f[0]*v; S.vv=f[1]*v; S.vh=0; S.mode='walk'; S.walk={fall:false,air:0,ph:0,m:0}; S.load=null; S.man=null; S.push=-1; S.braking=false; S.combo=[]; S.trick=null; S.flip=null; S.steer=S.lean=0; S.by=S.br=S.bp=0; S.visYaw=0; S.s=v; S.slope=S.cross=0; S.prevA=true; ev('off',{}); return true; }
  function walkOff(){ if(S.mode!=='walk'||S.walk.fall) return false; const t=S.time, safe=S.safe, v=Math.min(3.2,Math.hypot(S.vu,S.vv)); reset({u:S.u,v:S.v,yaw:v>.6?Math.atan2(S.vv,S.vu):S.yaw}); S.time=t; S.safe=safe; S.s=v; S.landT=.2; S.prevAny=S.prevSp=true; ev('on',{}); return true; }
  // czy da się stanąć: nic wyższego niż stopień w kole wokół postaci
  let nr=null;                                      // bryły w pobliżu, żeby nie przeglądać całego placu przy każdym sprawdzeniu
  function blocked(u,v,h){ if(!nr||Math.abs(u-nr.u)>1||Math.abs(v-nr.v)>1) nr={u,v,L:W.prisms.filter(p=>p.x0<u+1.5&&p.x1>u-1.5&&p.y0<v+1.5&&p.y1>v-1.5)};
    const hi=(x,y)=>{ for(const p of nr.L) if(x>=p.x0&&x<=p.x1&&y>=p.y0&&y<=p.y1&&W.inPoly(p.poly,x,y)&&W.topAt(p,x,y)+(p.mat==='soil'?3:0)>h+STEP) return true; return false; };   // w krzewy na klombie nie da się wejść
    for(let k=0;k<16;k++){ const a=k*PI/8; if(hi(u+Math.cos(a)*WR,v+Math.sin(a)*WR)) return true; } return hi(u,v); }
  // stoi za blisko ściany (po zejściu z deski albo z murka): kierunek do najbliższego wolnego miejsca
  function wayOut(u,v,h){ for(let r=.04;r<1.7;r+=r<.4?.04:.12) for(let k=0;k<16;k++){ const a=k*PI/8,c=Math.cos(a),s=Math.sin(a); if(!blocked(u+c*r,v+s*r,h)) return [c,s]; } return null; }
  function railHit(u,v,nu,nv,h){ for(const r of W.rails){ const d=Math.hypot(nu-u,nv-v)||1, x=segX(u,v,nu+(nu-u)/d*WR,nv+(nv-v)/d*WR,r); if(x===null) continue; const rh=r.a[2]+(r.b[2]-r.a[2])*x; if(rh>h+STEP&&rh<h+1.8) return r; } return null; }
  function stepWalk(i){
    const w=S.walk, cy=i.cy??S.yaw, m=Math.min(1,Math.hypot(i.lx,i.ly)), run=clamp(i.rt||0,0,1), top=m*(1.65+2.75*run), c=Math.cos(cy), s=Math.sin(cy), k=m>.01?top/Math.hypot(i.lx,i.ly):0;
    const tu=(c*i.ly+s*i.lx)*k, tv=(s*i.ly-c*i.lx)*k, du=tu-S.vu, dv=tv-S.vv, d=Math.hypot(du,dv), a=Math.min(d,(w.fall?3:m>.05?13:10)*DT); if(d>1e-6){ S.vu+=du/d*a; S.vv+=dv/d*a; }
    if(m>.12){ const e=wrap(Math.atan2(tv,tu)-S.yaw); S.yaw=wrap(S.yaw+clamp(e*11*DT,-9*DT,9*DT)); }
    let sp=Math.hypot(S.vu,S.vv); const feetH=S.h+(w.fall?-.1:0), exit=blocked(S.u,S.v,feetH)?wayOut(S.u,S.v,feetH):null;
    if(exit){ const k=S.vu*exit[0]+S.vv*exit[1], add=Math.max(0,-k)+1.3; S.u=clamp(S.u+(S.vu+exit[0]*add)*DT,-52.4,45); S.v=clamp(S.v+(S.vv+exit[1]*add)*DT,-75,45); }
    else if(sp>.02){ const ok=(u,v)=>!blocked(u,v,feetH)&&!railHit(S.u,S.v,u,v,S.h), nu=clamp(S.u+S.vu*DT,-52.4,45), nv=clamp(S.v+S.vv*DT,-75,45);
      if(ok(nu,nv)){ S.u=nu;S.v=nv; } else { let best=null; for(const q of[.35,-.35,.7,-.7,1.05,-1.05,1.4,-1.4]){ const C=Math.cos(q),N=Math.sin(q),x=(S.vu*C-S.vv*N)*C,y=(S.vu*N+S.vv*C)*C; if(ok(S.u+x*DT,S.v+y*DT)){ best=[x,y]; break; } } if(best){ S.u+=best[0]*DT; S.v+=best[1]*DT; sp=Math.hypot(...best); } else { S.vu*=1-Math.min(1,DT*30); S.vv*=1-Math.min(1,DT*30); sp=0; } } }
    const g=W.ground(S.u,S.v,gq); S.soft=gq.soft;
    if(!w.fall){ if(i.a&&!S.prevA){ w.fall=true; w.jump=true; w.air=0; S.vh=3.35; ev('step',{}); } else if(g<S.h-.45){ w.fall=true; w.jump=false; w.air=0; S.vh=0; } else S.h+=(g-S.h)*Math.min(1,DT*16); }
    if(w.fall){ w.air+=DT; S.vh-=9.81*DT; S.h+=S.vh*DT; if(S.h<=g&&S.vh<=0){ const v=-S.vh; S.h=g; S.vh=0; w.fall=false; w.land=v; w.lt=0; S.landT=0; ev('land',{v:v*.7,clean:true,foot:true}); if(v>5){ S.vu*=.4; S.vv*=.4; } } }
    w.lt=(w.lt??9)+DT; S.prevA=!!i.a; S.s=sp;
    // rytm kroków: długość kroku rośnie z prędkością
    if(!w.fall&&sp>.12){ const p0=w.ph; w.ph+=sp/(.84+.46*sp)*DT; if(Math.floor(p0*2)!==Math.floor(w.ph*2)) ev('step',{v:sp}); }
  }

  function step(i,h){ DT=h||1/240;
    S.time+=DT; S.landT+=DT; S.slide=Math.max(0,S.slide-DT); S.impact*=1-DT*5; if(S.rv){ const k=clamp(S.rv.T/S.rv.D,0,1); S.visYaw=-S.rv.d*S.rv.A*(1-k*k*(3-2*k)); } else S.visYaw*=1-DT*8;
    const F=feet(i); { const a=F.f,b=F.b; const k=.5; fv=Math.max(fv*(1-DT*12),speedOf(HF,a)); bv=Math.max(bv*(1-DT*12),speedOf(HB,b)); }
    if(S.mode==='ground'){ stepGround(i,F); if(S.mode==='ground'&&!S.man){ S.comboT+=DT; if(S.comboT>.9&&S.combo.length){ ev('line',{combo:S.combo}); S.combo=[]; } }
      if(S.mode==='ground'&&!S.soft&&S.landT>.6&&Math.abs(S.slope)<.03){ S.safeT=(S.safeT||0)+DT; if(S.safeT>.5){ S.safeT=0; S.safe={u:S.u,v:S.v,yaw:S.yaw,stance:S.stance}; } } }
    else if(S.mode==='air') stepAir(i,F);
    else if(S.mode==='grind') stepGrind(i,F);
    else if(S.mode==='wall') stepWall(i,F);
    else if(S.mode==='walk') stepWalk(i);
    else { S.bailT+=DT; const any=i.a||i.y; if((S.bailT>.7&&any&&!S.prevAny)||S.bailT>3.2){ const st=Object.assign({},S.safe,{stance:cfg.goofy?-1:1}); reset(st); ev('respawn',{}); } }
    S.prevRB=!!(i.right||(i.l3&&i.r3)); S.prevSp=!!i.left; S.prevAny=i.a||i.y;
    if(S.mode!=='bail'&&(!isFinite(S.u+S.v+S.h+S.yaw)||Math.abs(S.u)>75||Math.abs(S.v)>90)){ reset(W.spawn); ev('respawn',{}); }
  }
  function drain(){ const e=events; events=[]; return e; }
  reset(W.spawn);
  return {S,cfg,DEF,DT,step,walkOn,walkOff,reset,drain,wrap,foldPi,clamp,bail,trickName};
})(typeof module!=='undefined'?require('./world.js'):World);
if (typeof module!=='undefined') module.exports=Phys;
