
// Odczyt pada. Standardowy układ działa od razu, każdy inny pad przechodzi krótkie ustawienie (kreator).
const Pad = (() => {
  const BT={a:0,b:1,x:2,y:3,lb:4,rb:5,back:8,start:9,l3:10,r3:11,up:12,down:13,left:14,right:15};
  const inp={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0}, btn={}, edge={}, KEY='ptg-skate-pady';
  const P={inp,btn,edge,pad:null,err:null,ps:false,wiz:null,custom:false};
  let maps={}; try{ maps=JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){}
  // DualSense na Androidzie bez sterownika PS5: Chrome uznaje układ za standardowy, ale przyciski są przesunięte
  // (kwadrat=0, krzyżyk=1, trójkąt=2, L1=3, L2=4, R2=5, L3=8, R3=9; kółka, R1, Create i Options w ogóle nie widać).
  // Źródło układu: GamepadMappings.java w Chromium. Brakujące funkcje dostają inne przyciski.
  const RAW={raw:1,lsx:{a:0,r:0,t:1},lsy:{a:1,r:0,t:-1},rsx:{a:2,r:0,t:1},rsy:{a:3,r:0,t:-1},a:{b:1},b:{b:0},rb:{b:2},lb:{b:3},lt:{b:4},rt:{b:5},back:{b:8},start:{b:9},up:{b:12},down:{b:13},left:{b:14},right:{b:15}};
  let probeT=0;
  function probe(p,dt){ const b=i=>bval(p.buttons[i]), m=maps[p.id]; const put=v=>{ if(v)maps[p.id]=v; else delete maps[p.id]; try{ localStorage.setItem(KEY,JSON.stringify(maps)); }catch(e){} P.hold=true; };
    const t0=(seen[p.index]||{}).t0||[0,0], trig=(b(6)>.4&&!t0[0])||(b(7)>.4&&!t0[1]);
    if(m&&m.raw){ if(trig) put({ok:1}); return; } if(m) return;
    if(trig){ put({ok:1}); return; } if(b(4)>.5||b(5)>.5){ probeT+=dt; if(probeT>.12) put(RAW); } else probeT=0; }
  const seen={}; let cur=-1;
  const clamp=(x,a,b)=>x<a?a:x>b?b:x;
  const dz=(x,y)=>{ const m=Math.hypot(x,y); if(m<.14) return [0,0]; const k=Math.min(1,(m-.14)/.80)/m; return [x*k,y*k]; };
  const bval=b=>b?Math.max(+b.value||0,b.pressed?1:0):0;
  // powiązanie: {b:i} przycisk, {a:i,r:spoczynek,t:cel} oś, {h:i,t:wartość} krzyżak zapisany na jednej osi
  function val(p,m){ if(!m) return 0; if(m.b!==undefined) return bval(p.buttons[m.b]); const v=p.axes[m.a!==undefined?m.a:m.h]; if(v===undefined) return 0; if(m.h!==undefined) return Math.abs(v-m.t)<.12?1:0; return clamp((v-m.r)/(m.t-m.r),-1,1); }
  function pick(list){ // gra ten pad, którego ktoś ostatnio dotknął (pomija martwe, wirtualne pady)
    for(const p of list){ const s=(seen[p.index]&&seen[p.index].id===p.id&&seen[p.index])||(seen[p.index]={id:p.id,t0:[6,7].map(i=>{const v=bval(p.buttons[i]);return v>.2?v:0;}),ax:[...p.axes],bt:p.buttons.map(bval)}); let act=false; p.axes.forEach((v,i)=>{ if(Math.abs(v-(s.ax[i]||0))>.35){act=true;s.ax[i]=v;} }); p.buttons.forEach((b,i)=>{ const v=bval(b); if(Math.abs(v-(s.bt[i]||0))>.4){ act=act||v>.4; s.bt[i]=v; } }); if(act) cur=p.index; }
    return list.find(p=>p.index===cur)||list.find(p=>p.mapping==='standard')||list[0]||null; }
  // Oś, która od podłączenia ani razu nie wróciła do środka (np. spust zgłaszany jako prawa gałka), nie może blokować gry.
  const track={};
  function rests(p,dt){ const k=p.index+'|'+p.id, T=track[k]||(track[k]=p.axes.map(()=>({ch:false,mid:0,off:0,rest:0,ok:false}))); let bad=false;
    for(const i of [2,3]){ const t=T[i], v=p.axes[i]; if(!t||t.ok) continue; const m=Math.abs(v); if(m>.3) t.ch=true; if(!t.ch) continue;
      if(m>.3&&m<.93){ t.ok=true; t.rest=0; continue; }           // wartości pośrednie: to prawdziwa gałka
      if(m<=.3){ t.off=0; t.mid+=dt; if(t.mid>.2){ t.ok=true; t.rest=0; } } else { t.mid=0; t.off+=dt; if(t.off>2) t.rest=v; } if(t.rest) bad=true; }
    P.stuck=bad; return T; }
  const STEPS=[['ls','x','Wychyl LEWĄ gałkę w PRAWO',1],['ls','y','Wychyl LEWĄ gałkę w GÓRĘ',1],['rs','x','Wychyl PRAWĄ gałkę w PRAWO',1],['rs','y','Wychyl PRAWĄ gałkę w GÓRĘ',1],
    ['lt','','Wciśnij do końca lewy spust (LT / L2)',1],['rt','','Wciśnij do końca prawy spust (RT / R2)',1],['lb','','Wciśnij lewy bumper (LB / L1)'],['rb','','Wciśnij prawy bumper (RB / R1)'],
    ['a','','Wciśnij A (PlayStation: krzyżyk)',1],['b','','Wciśnij B (PlayStation: kółko)',1],['x','','Wciśnij X (PlayStation: kwadrat)'],['y','','Wciśnij Y (PlayStation: trójkąt)'],
    ['start','','Wciśnij Start (Menu / Options)',1],['back','','Wciśnij View (Share / Create)'],['up','','Wciśnij krzyżak w GÓRĘ'],['down','','Wciśnij krzyżak w DÓŁ'],['left','','Wciśnij krzyżak w LEWO'],['right','','Wciśnij krzyżak w PRAWO']];
  function snap(p){ return {ax:[...p.axes],bt:p.buttons.map(bval)}; }
  function startWizard(){ P.wiz={i:0,m:{},st:'cisza',T:0,rest:null,hit:null,text:STEPS[0][2],n:STEPS.length}; }
  function nextStep(p){ const w=P.wiz; w.i++; w.hit=null; w.st='cisza'; w.T=0; w.rest=null; if(w.i>=STEPS.length){ maps[p.id]=w.m; try{ localStorage.setItem(KEY,JSON.stringify(maps)); }catch(e){} P.wiz=null; } else w.text=STEPS[w.i][2]; }
  const skip=()=>{ if(P.wiz&&P.pad) nextStep(P.pad); };
  const cancel=()=>{ P.wiz=null; if(P.pad) P.noWiz=P.pad.id; };
  const forget=()=>{ if(P.pad){ delete maps[P.pad.id]; try{ localStorage.setItem(KEY,JSON.stringify(maps)); }catch(e){} } };
  function wizard(p,dt){ const w=P.wiz; w.T+=dt; const s=snap(p);
    if(w.st==='cisza'){ // czekaj, aż nic nie jest wciśnięte
      if(!w.last||s.ax.some((v,i)=>Math.abs(v-w.last.ax[i])>.06)||s.bt.some(v=>v>.3)){ w.last=s; w.T=0; } else if(w.T>.22){ w.rest=s; w.st='ruch'; } return; }
    if(w.st==='ruch'){ const [k,ax]=STEPS[w.i]; let best=null,bd=.55; s.ax.forEach((v,i)=>{ const d=Math.abs(v-w.rest.ax[i]); if(d>bd){bd=d;best={a:i};} });
      const bi=s.bt.findIndex((v,i)=>v>.55&&w.rest.bt[i]<.3); if(bi>=0&&!ax) best={b:bi}; if(ax&&best&&best.a===undefined) best=null;
      if(best){ w.hit=best; w.st='puszczenie'; w.T=0; w.ext=best.a!==undefined?s.ax[best.a]:1; } return; }
    const [k,ax]=STEPS[w.i], h=w.hit; let done; // puszczenie: zapamiętaj skrajną i spoczynkową wartość
    if(h.b!==undefined) done=s.bt[h.b]<.3; else { const v=s.ax[h.a], r=w.rest.ax[h.a]; if(Math.abs(v-r)>Math.abs(w.ext-r)&&Math.sign(v-r)===Math.sign(w.ext-r)){ w.ext=v; w.T=0; } done=Math.abs(v-w.ext)>.45*Math.abs(w.ext-r)&&w.T>.12; if(done){ if(w.rel==null){w.rel=v;w.T=0;return;} if(Math.abs(v-w.rel)>.03){w.rel=v;w.T=0;return;} if(w.T<.12)return; } }
    if(!done) return; let m;
    if(h.b!==undefined) m={b:h.b}; else { const r=w.rel; m=!ax&&(Math.abs(r)>1.05)?{h:h.a,t:w.ext}:{a:h.a,r:ax?w.rest.ax[h.a]:r,t:w.ext}; }
    w.rel=null; const key=ax?k+ax:k; w.m[key]=m; nextStep(p); }
  function read(dt){
    let list=[]; P.err=null; try{ if(!navigator.getGamepads) P.err='brak'; else list=[...navigator.getGamepads()].filter(p=>p&&p.connected); }catch(e){ P.err='blokada'; }
    if(!P.err){ const pol=document.permissionsPolicy||document.featurePolicy; if(pol&&pol.allowsFeature&&!pol.allowsFeature('gamepad')) P.err='blokada'; }
    const p=P.pad=pick(list), raw={}; P.ps=!!p&&(/054c|playstation|dualshock|dualsense|sony/i.test(p.id)||(/wireless controller/i.test(p.id)&&!/xbox/i.test(p.id))); const psStd=P.ps&&p.mapping==='standard'; if(psStd&&!P.wiz){if(!/Android/i.test(navigator.userAgent)&&!maps[p.id])maps[p.id]={ok:1};probe(p,dt);} const m0=p&&maps[p.id], m=m0&&!m0.ok?m0:null; P.raw=!!(m&&m.raw); P.probe=psStd&&!m0; P.custom=!!m; P.needs=!!p&&p.mapping!=='standard'&&!m&&P.noWiz!==p.id; P.stuck=false;
    const zero=()=>{ Object.assign(inp,{lx:0,ly:0,rx:0,ry:0,lt:0,rt:0}); for(const k in BT){edge[k]=false;btn[k]=inp[k]=false;} };
    if(!p){ zero(); P.wiz=null; return; }
    if(P.wiz){ wizard(p,dt); zero(); P.hold=true; return; }
    let a,t; if(m){ a=[val(p,m.lsx),val(p,m.lsy),val(p,m.rsx),val(p,m.rsy)]; t=[val(p,m.lt),val(p,m.rt)]; for(const k in BT) raw[k]=val(p,m[k])>.5; }
    else { const T=rests(p,dt), x=i=>{ const v=p.axes[i]||0, r=T[i]?T[i].rest:0; return r?0:v; }; a=[x(0),-x(1),x(2),-x(3)]; t=[bval(p.buttons[6]),bval(p.buttons[7])];
      P.t0=seen[p.index].t0; t=t.map((v,i)=>{ if(v<P.t0[i]-.05) P.t0[i]=v<.1?0:v; return P.t0[i]?Math.max(0,(v-P.t0[i])/Math.max(.2,1-P.t0[i])):v; }); for(const k in BT) raw[k]=bval(p.buttons[BT[k]])>.5; }
    P.any=p.buttons.some((b,i)=>bval(b)>.5&&!(P.t0&&(i===6||i===7)&&P.t0[i-6]));
    if(P.hold){ if(Object.values(raw).some(Boolean)) { zero(); return; } P.hold=false; }
    for(const k in BT){ edge[k]=raw[k]&&!btn[k]; btn[k]=inp[k]=raw[k]; }
    [inp.lx,inp.ly]=dz(a[0],a[1]); [inp.rx,inp.ry]=dz(a[2],a[3]); const tr=v=>v<.08?0:Math.min(1,(v-.08)/.87); inp.lt=tr(t[0]); inp.rt=tr(t[1]);
  }
  return Object.assign(P,{read,startWizard,skip,cancel,forget,STEPS});
})();
if (typeof module!=='undefined') module.exports=Pad;
