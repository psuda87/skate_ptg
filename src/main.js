// Pętla gry: pad, kamera, dźwięk, podpowiedzi, menu i powtórka.
Assets.load(p=>{const m=document.getElementById('padmsg');if(m)m.textContent='Wczytuję plac: '+Math.round(p*100)+'%';}).then(async()=>{ await new Promise(r=>setTimeout(r,30));
  const $=id=>document.getElementById(id), S=Phys.S, cfg=Phys.cfg;
  const KEY='ptg-skate-1'; try{ Object.assign(cfg,JSON.parse(localStorage.getItem(KEY)||'{}')); }catch(e){}
  const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(cfg)); }catch(e){} };

  // ustawienia wygody: osobno od fizyki, żeby jej przywrócenie ich nie kasowało
  const OD={dist:1,high:1,side:1,vib:true,vol:1,amb:1,hud:true}, opt=Object.assign({},OD); try{ Object.assign(opt,JSON.parse(localStorage.getItem(KEY+'-o')||'{}')); }catch(e){} const saveO=()=>{ try{ localStorage.setItem(KEY+'-o',JSON.stringify(opt)); }catch(e){} };

  let renderer; try{ renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'}); }catch(e){ $('padmsg').textContent='Ta przeglądarka nie uruchomiła WebGL, więc gra nie ruszy. Włącz akcelerację sprzętową albo użyj Chrome lub Edge.'; return; }
  renderer.shadowMap.enabled=true; renderer.shadowMap.type=THREE.PCFSoftShadowMap; renderer.info.autoReset=false;
  const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(58,1,.18,700), coarse=matchMedia('(pointer:coarse)').matches;
  // jakość obrazu: wybór gracza albo automatycznie według urządzenia i płynności
  const QN={high:'Wysoka',mid:'Średnia',low:'Niska'}, QL=['low','mid','high']; let qSet='auto'; try{ qSet=localStorage.getItem(KEY+'-q')||'auto'; }catch(e){} const q0=/[?&#]q=(low|mid|high)/.exec(location.href); if(q0)qSet=q0[1]; 
  // automat: zintegrowane karty zaczynają od średniej, a raz znaleziony poziom zostaje zapamiętany
  const QA=()=>{ if(coarse)return'low'; try{ const s=localStorage.getItem(KEY+'-qa'); if(QN[s])return s; }catch(e){} let g=''; try{ const x=renderer.getContext(),d=x.getExtension('WEBGL_debug_renderer_info'); g=String(d?x.getParameter(d.UNMASKED_RENDERER_WEBGL):x.getParameter(x.RENDERER)); }catch(e){} return /Intel|UHD|Iris|Mali|Adreno|PowerVR|Vega|Radeon\(TM\) Graphics/i.test(g)&&!/Arc/i.test(g)?'mid':'high'; };
  let qual=qSet!=='auto'?qSet:QA();
  try{ Object.assign(Skater.look,JSON.parse(localStorage.getItem(KEY+'-w')||'{}')); }catch(e){} Skater.build(scene,qual==='low');
  const env=Scene3.build(scene,renderer,qual); env.quality(qual); env.bake();
  let pr=1,rs=1; const setPR=()=>{ rs=1; Gfx.scale(1); pr=Math.min(devicePixelRatio||1,qual==='high'?1.5:qual==='mid'?1.25:1); if(qual==='low')env.sun.shadow.mapSize.set(1024,1024); }; setPR();
  function setQ(q,keep){ qual=q; env.quality(q); setPR(); size(); if(keep){ qSet=keep; try{localStorage.setItem(KEY+'-q',keep);}catch(e){} } }
  function size(){ const w=innerWidth,h=innerHeight; renderer.setPixelRatio(pr); renderer.setSize(w,h,false); cam.aspect=w/h; cam.updateProjectionMatrix(); } addEventListener('resize',size); size();

  // ── pad ──
  const {inp,btn,edge}=Pad; let pad=null,padErr=null;
  const readPad=dt=>{ Pad.read(dt); pad=Pad.pad; padErr=Pad.err; };
  const lsFront=()=>S.stance>0||cfg.fb;
  // nazwy przycisków zgodne z podłączonym padem
  let psNow=null; const NR={A:'krzyżyk',B:'kwadrat',X:'kwadrat',LT:'L2',RT:'R2',LB:'L1',RB:'trójkąt',REV:'krzyżak w prawo',SP:'krzyżak w lewo',Y:'menu, Zejdź z deski',ON:'kwadrat',View:'wciśnięta lewa gałka',Start:'wciśnięta prawa gałka'}; const NM={A:'krzyżyk',B:'kółko',X:'kwadrat',LT:'L2',RT:'R2',LB:'L1',RB:'R1',REV:'krzyżak w prawo',SP:'krzyżak w lewo',Y:'trójkąt',ON:'trójkąt',View:'Create / Share',Start:'Options'}; const nm=t=>t.replace(/\{(\w+)\}/g,(_,k)=>Pad.raw?NR[k]:Pad.ps||k==='REV'||k==='SP'?NM[k]:k==='ON'?'Y':k);
  function names(){ const q=Pad.raw?2:Pad.ps?1:0; if(psNow===q)return; psNow=q; document.querySelectorAll('[data-t]').forEach(e=>e.textContent=nm(e.dataset.t)); lesson(); }
  const buzz=(w,s,d)=>{ try{ opt.vib&&pad&&pad.vibrationActuator&&pad.vibrationActuator.playEffect('dual-rumble',{duration:d,weakMagnitude:w,strongMagnitude:s}).catch(()=>{}); }catch(e){} };

  // ── dźwięk ──
  const audio=()=>{ Sound.unlock(); Sound.volume(opt.vol,opt.amb); }; Sound.volume(opt.vol,opt.amb);
  for(const e of ['pointerdown','pointerup','touchend','click','keydown']) addEventListener(e,audio,{passive:true}); document.addEventListener('visibilitychange',()=>Sound.hidden(document.hidden));
  let sndEv=[],recEv=[]; const track=[];
  function sound(dt){ let q; if(replay){ const r=replay,i=Math.floor(r.t); q=Object.assign({},track[(rh-rc+RN+i)%RN]); q.ev=[]; if(r.snd!==undefined&&i>r.snd&&i-r.snd<8) for(let k=r.snd+1;k<=i;k++) q.ev.push(...track[(rh-rc+RN+k)%RN].ev); q.s*=Phys.clamp((i-(r.snd===undefined?i:r.snd))/Math.max(1,dt*60),0,1.5); r.snd=i; }
    else { q=Sound.state(S); q.ev=sndEv; sndEv=[]; }
    Sound.frame(q,dt,playing&&(!paused||!!replay)); $('snd').hidden=!(playing&&Sound.blocked); }

  // ── kamera ──
  const cp=new THREE.Vector3(-4,2,0),ct=new THREE.Vector3(),want=new THREE.Vector3(),look=new THREE.Vector3(); let camYaw=0,camSide=.32*opt.side,fov=64,shake=0;
  // chodzenie: kamerą kręci prawa gałka, a gdy nikt jej nie rusza, powoli wraca za plecy
  let wp=0,wIdle=0; const inShop=()=>{ const q=World.SHOP,[u,v]=q.loc(S.u,S.v); return u>q.u0&&u<q.u1&&v>q.v0&&v<q.v1; };
  function walkCam(dt,snap){ if(snap){Gfx.cut();camYaw=S.yaw;wp=0;} const v=Math.hypot(S.vu,S.vv), my=Math.abs(inp.ry)>.15?inp.ry:0; camYaw=Phys.wrap(camYaw-inp.rx*2.9*dt); wp=Phys.clamp(wp+my*1.7*dt,-.55,.75); wIdle=Math.hypot(inp.rx,inp.ry)>.15?0:wIdle+dt; if(wIdle>.6&&v>.6){ const e=Phys.wrap(S.yaw-camYaw); if(Math.abs(e)<2.2)camYaw+=e*(1-Math.exp(-dt*1.1)); }
    const fx=Math.cos(camYaw),fz=-Math.sin(camYaw), D=(inShop()?1.9:2.5)*opt.dist, cp_=Math.cos(wp), sd=.30*opt.side; look.set(S.u-fz*sd,S.h+1.42,-S.v+fx*sd); want.set(look.x-fx*D*cp_,S.h+1.42+.22*opt.high-Math.sin(wp)*D,look.z-fz*D*cp_);
    let q=1; for(let t=.06;t<=1.01;t+=.03){ const x=S.u+(want.x-S.u)*t,z=-S.v+(want.z+S.v)*t,y=S.h+1.42+(want.y-S.h-1.42)*t; if(World.ground(x,-z)>y-.12){ q=Math.max(.05,t-.09); break; } } if(q<1)want.set(S.u+(want.x-S.u)*q,S.h+1.42+(want.y-S.h-1.42)*q,-S.v+(want.z+S.v)*q);
    want.y=Math.max(want.y,World.ground(want.x,-want.z)+.25); const kp=snap?1:1-Math.exp(-dt*(q<1?18:12)); cp.lerp(want,kp); ct.lerp(look.addScaledVector(want.set(fx*cp_,Math.sin(wp),fz*cp_),1.2),snap?1:1-Math.exp(-dt*16)); shake*=Math.exp(-dt*9); cam.position.copy(cp); cam.lookAt(ct); fov+=(60+Math.min(5,v)-fov)*(1-Math.exp(-dt*3)); cam.fov=fov; cam.updateProjectionMatrix(); }
  // w locie kamera unosi się mniej niż postać, więc widać wysokość skoku (wzór: klip z Session)
  function camera(dt,snap){ if(S.mode==='walk')return walkCam(dt,snap); if(snap)Gfx.cut(); const j=Skater.joints[0], v=Math.hypot(S.vu,S.vv); let ty=camYaw; if(S.mode==='ground')ty=S.yaw; else if(S.mode==='wall')ty=S.yaw; else if(S.mode!=='bail'&&v>.5)ty=Math.atan2(S.vv,S.vu); const k=snap?1:1-Math.exp(-dt*(S.mode==='ground'?3.4:2.2)); camYaw+=Phys.wrap(ty-camYaw)*k;
    const fx=Math.cos(camYaw),fz=-Math.sin(camYaw), D=(1.86+Math.min(.30,v*.035))*opt.dist, base=S.mode==='bail'?j.y-.5:S.mode==='air'&&S.h>S.air0?S.air0+(S.h-S.air0)*.45:S.h; want.set((S.mode==='bail'?j.x:S.u)-fx*D-fz*camSide,base+.40+.55*opt.high*(.5+.5*opt.dist),(S.mode==='bail'?j.z:-S.v)-fz*D+fx*camSide);
    look.set((S.mode==='bail'?j.x:S.u)+fx*.9,base+.76,(S.mode==='bail'?j.z:-S.v)+fz*.9);
    for(let t=.25;t<=1.01;t+=.05){ const x=look.x+(want.x-look.x)*t,z=look.z+(want.z-look.z)*t,y=look.y+(want.y-look.y)*t,g=World.ground(x,-z); if(g>y+1.5){ want.lerpVectors(look,want,Math.max(.15,t-.12)); break; } }
    want.y=Math.max(want.y,World.ground(want.x,-want.z)+.45);
    const kp=snap?1:1-Math.exp(-dt*11), kh=snap?1:1-Math.exp(-dt*7); cp.x+=(want.x-cp.x)*kp;cp.z+=(want.z-cp.z)*kp;cp.y+=(want.y-cp.y)*kh; const kt=snap?1:1-Math.exp(-dt*14); ct.x+=(look.x-ct.x)*kt;ct.z+=(look.z-ct.z)*kt;ct.y+=(look.y-ct.y)*(snap?1:1-Math.exp(-dt*9));
    shake*=Math.exp(-dt*9); cam.position.copy(cp); cam.position.y+=Math.sin(S.time*70)*shake*.03; cam.lookAt(ct); fov+=(60+Math.min(8,v*1.1)-fov)*(1-Math.exp(-dt*3)); cam.fov=fov; cam.updateProjectionMatrix(); }
  // ekran startowy: postać na desce, za nią pomnik
  let orb=0;
  function introCam(dt){ orb+=dt; const a=.22*Math.sin(orb*.16)+.72, w=innerWidth/innerHeight, d=6.2, h=Skater.joints[0], x=S.u-Math.cos(a)*d, z=-S.v+Math.sin(a)*d*S.stance; cam.position.set(x,S.h+1.0,z); cam.fov=44; cam.updateProjectionMatrix(); const s=Math.max(0,Math.min(1.75,(w-.8)*1.6))*S.stance; cam.lookAt(S.u-Math.sin(a)*s*S.stance,S.h+.12,-S.v-Math.cos(a)*s); }

  // ── powtórka ──
  const RN=60*14, FR=Skater.FR, rec=new Float32Array(RN*FR); let rh=0,rc=0,ra=0,replay=null;
  function record(dt){ ra+=dt; if(ra<1/60)return; ra=Math.min(ra-1/60,1/60); Skater.save(rec,rh*FR); track[rh]=Sound.state(S); track[rh].ev=recEv; recEv=[]; rh=(rh+1)%RN; rc=Math.min(rc+1,RN); }
  function startReplay(){ if(rc<30)return; replay={t:0,o:camYaw+2.4,h:.9,d:3.2}; Gfx.cut(); document.body.classList.add('replay'); }
  function stopReplay(){ replay=null; Gfx.cut(); document.body.classList.remove('replay'); }
  function doReplay(dt){ const r=replay, sp=1+inp.rt*2-inp.lt*1.75; r.t+=dt*(inp.lb?-1:sp)*60; if(r.t>=rc-1){r.t=0;Gfx.cut();} if(r.t<0)r.t=0; const st=(rh-rc+RN)%RN, i=(st+Math.floor(r.t))%RN; Skater.load(rec,i*FR); r.o+=inp.rx*dt*2.6; r.h=Phys.clamp(r.h+inp.ry*dt*1.8,.12,4); r.d=Phys.clamp(r.d-inp.ly*dt*3,1.3,9);
    const h=Skater.joints[0], f=1-Math.exp(-dt*9); ct.lerp(want.set(h.x,h.y-.15,h.z),f); const x=ct.x+Math.cos(r.o)*r.d,z=ct.z+Math.sin(r.o)*r.d,y=Math.max(World.ground(x,-z)+.12,ct.y-.6+r.h); cam.position.set(x,y,z); cam.fov=48;cam.updateProjectionMatrix();cam.lookAt(ct); $('rbar').style.width=(r.t/(rc-1)*100)+'%'; if(edge.back||edge.b)stopReplay(); }

  // ── książka trików ──
  let prac=null, book=null, done={}; try{ done=JSON.parse(localStorage.getItem(KEY+'-t')||'{}'); }catch(e){}
  // opisy są dla ustawienia regular; goofy to lustrzane odbicie
  const btxt=t=>{ let d=t.txt; if(cfg.goofy) d=d.replace(/w lewo|w prawo|\{LT\}|\{RT\}|\{LB\}|\{RB\}/g,m=>({'w lewo':'w prawo','w prawo':'w lewo','{LT}':'{RT}','{RT}':'{LT}','{LB}':'{RB}','{RB}':'{LB}'})[m]); d=nm(d); const f=cfg.fb||!cfg.goofy; return d.replace(/^(Tylna|Przednia)/,(m)=>m+' ('+((m==='Tylna')===f?'prawa':'lewa')+')'); };
  const bare=n=>n.replace(/^(Nollie|Switch|Fakie) (?=.)/,'').replace(/^(FS|BS) (?=\D)/,''), match=(t,n)=>n===t.name||n===t.alt||(t.grind&&n.replace(/^[FB]S /,'')===t.name)||(/Graby/.test(t.cat)&&n.endsWith(t.alt||t.name))||(!/^(FS|BS|Nollie|Fakie|Switch)/.test(t.name)&&bare(n)===t.name);
  function bookEv(n){ let ch=false; for(const t of Tricks) if(match(t,n)&&!done[t.name]){ done[t.name]=1; ch=true; } if(prac&&match(prac.t,n)){ prac.ok=true; lesson(); setTimeout(()=>{ if(prac&&prac.ok){ prac=null; lesson(); } },2500); } if(ch) try{localStorage.setItem(KEY+'-t',JSON.stringify(done));}catch(e){} }
  function openBook(v){ book=v?{i:book?book.i:lastB,t:0,rep:0}:null; $('book').hidden=!v; if(v){ $('menu').hidden=true; let h='',c=''; Tricks.forEach((t,i)=>{ if(t.cat!==c){c=t.cat;h+=`<h3>${c}</h3>`;} h+=`<button type="button" data-i="${i}"><span>${t.name}</span><i>${done[t.name]?'zrobione':''}</i></button>`; }); $('blist').innerHTML=h; $('bs').textContent=nm('Zrobione: '+Tricks.filter(t=>done[t.name]).length+' z '+Tricks.length+'. Krzyżak lub lewa gałka wybiera, {A} zaczyna ćwiczenie, {B} wraca.'); showB(); } else if(paused) $('menu').hidden=false; }
  let lastB=0; function showB(){ const t=Tricks[book.i]; lastB=book.i; book.t=0; $('bn').textContent=t.name; $('bt').textContent=btxt(t); let el; $('blist').querySelectorAll('button').forEach(b=>{const o=+b.dataset.i===book.i;b.classList.toggle('on',o);if(o)el=b;}); el&&el.scrollIntoView({block:'nearest'}); }
  function goB(){ prac={t:Tricks[book.i],ok:false}; openBook(false); menu(false); lesson(); }
  $('blist').addEventListener('click',e=>{const b=e.target.closest('button');if(b){book.i=+b.dataset.i;showB();}}); $('bgo').addEventListener('click',goB); $('bx').addEventListener('click',()=>openBook(false));
  const bctx=$('bc').getContext('2d');
  function drawB(dt){ const t=Tricks[book.i], end=Math.max(...t.demo.map(d=>d[1]))+.7; book.t=(book.t+dt*.55)%end; const c=bctx,W=840,H=400; const at=q=>{ const o={lx:0,ly:0,rx:0,ry:0}; for(const [a,b,k] of t.demo) if(q>=a&&q<b) Object.assign(o,k); return o; };
      const mir=o=>{ if(!cfg.goofy)return o; const m=Object.assign({},o,{lx:-o.lx,rx:-o.rx,lt:o.rt,rt:o.lt,lb:o.rb,rb:o.lb}); if(cfg.fb)return m; return Object.assign(m,{lx:-o.rx,ly:o.ry,rx:-o.lx,ry:o.ly}); };
      const cur=mir(at(book.t)); c.clearRect(0,0,W,H); const swap=cfg.goofy&&!cfg.fb!==!!t.sw&&!cfg.fb, lab=swap?['tylna','przednia']:['przednia','tylna'];
      [[210,'lx','ly',0],[630,'rx','ry',1]].forEach(([x,a,b,n])=>{ const y=190,r=118; c.lineWidth=5;c.strokeStyle='#f3eee255';c.beginPath();c.arc(x,y,r+34,0,7);c.stroke(); c.strokeStyle='#d8321f';c.lineWidth=12;c.lineCap='round';c.lineJoin='round';c.beginPath(); let px=0,py=0; for(let q=0;q<=book.t;q+=1/60){const o=mir(at(q));px+=Math.max(-.25,Math.min(.25,o[a]-px));py+=Math.max(-.25,Math.min(.25,o[b]-py));q===0?c.moveTo(x+px*r,y-py*r):c.lineTo(x+px*r,y-py*r);} c.stroke(); c.fillStyle='#f3eee2';c.beginPath();c.arc(x+px*r,y-py*r,34,0,7);c.fill(); c.font='700 34px "Sofia Sans Condensed",Arial';c.textAlign='center';c.fillText((n?'prawa':'lewa')+', '+lab[n],x,388); });
      const B=[['lt','{LT}'],['rt','{RT}'],['lb','{LB}'],['rb','{RB}'],['b','{B}'],['right','{REV}'],['left','{SP}'],['l3','obie gałki wciśnięte']].filter(q=>cur[q[0]]).map(q=>nm(q[1])).join(' + '); if(B){c.fillStyle='#d8321f';c.font='900 40px "Sofia Sans Condensed",Arial';const w=c.measureText(B).width+36;c.fillRect(420-w/2,166,w,56);c.fillStyle='#fff';c.fillText(B,420,208);} }
  function bookInput(dt){ book.rep-=dt; const y=btn.up?1:btn.down?-1:Math.abs(inp.ly)>.6?Math.sign(inp.ly):0, x=btn.right||inp.lx>.7?1:btn.left||inp.lx<-.7?-1:0; if(!x&&!y){book.rep=0;book.n=0;} else if(book.rep<=0){ book.rep=(book.n=(book.n||0)+1)>4?.07:.17; if(y) book.i=(book.i-y+Tricks.length)%Tricks.length; else { const cs=[...new Set(Tricks.map(t=>t.cat))], c=(cs.indexOf(Tricks[book.i].cat)+x+cs.length)%cs.length; book.i=Tricks.findIndex(t=>t.cat===cs[c]); book.rep=.3; } showB(); } drawB(dt); if(edge.a)goB(); else if(edge.b)openBook(false); else if(edge.start){openBook(false);menu(false);} }

  // ── lekcje ──
  const L=[['Odepchnij się','Trzymaj {A}',e=>S.s>3],['Skręć','{LT} w lewo, {RT} w prawo. Możesz też skręcać lewą gałką',e=>Math.abs(S.steer)>.6&&S.s>1],['Zrób ollie','Tylna gałka w dół i trzymaj, potem szybko przednia w górę',e=>e.t==='trick'&&/Ollie/.test(e.name)],['Zrób kickflipa','Tylna w dół, potem przednia szybko w bok, w stronę pięt',e=>e.t==='trick'&&/Kickflip/.test(e.name)],['Zrób shove-it','Tylna w dół i łukiem w bok, do połowy koła. Aż do góry wyjdzie 360',e=>e.t==='trick'&&/Shove/.test(e.name)],['Zagrinduj murek','Jedź wzdłuż krawędzi, zrób ollie i wyląduj na niej',e=>e.t==='grind'],['Przejedź manuala','Tylna gałka lekko w dół, mniej więcej do połowy',e=>e.t==='trick'&&/Manual/.test(e.name)],['Zrób revert','Podczas jazdy kliknij szybko dwa razy {LT} albo {RT}',e=>e.t==='trick'&&/Revert/.test(e.name)]]; let ln=0; try{ ln=+localStorage.getItem(KEY+'-l')||0; }catch(e){}
  function lesson(){ if(prac&&playing){ $('lesson').hidden=false; $('lt').textContent=prac.ok?prac.t.name+': zaliczone':prac.t.name; $('ld').textContent=btxt(prac.t); return; } const l=L[ln]; $('lesson').hidden=!l||!playing||S.mode==='walk'; if(l){ $('lt').textContent=l[0]; let d=nm(l[1]); const reg=lsFront(), hl=S.stance>0; d=d.replace('Tylna gałka','Tylna gałka ('+(reg?'prawa':'lewa')+')').replace('przednia w górę','przednia ('+(reg?'lewa':'prawa')+') w górę').replace('w bok, w stronę pięt',(hl?'w lewo':'w prawo')+' (to strona pięt)'); $('ld').textContent=d; } }
  function lessonEv(e){ if(prac||S.mode==='walk')return; const l=L[ln]; if(l&&l[2](e)){ ln++; try{localStorage.setItem(KEY+'-l',ln);}catch(x){} lesson(); } }

  // ── menu ──
  const pct=v=>Math.round(v*100)+'%', num=(k,n,a,b)=>({n,v:()=>pct(cfg[k]),d:s=>{cfg[k]=Math.round(Phys.clamp(cfg[k]+s*.05,a,b)*100)/100;}});
  const onum=(k,n,a,b,f)=>({n,v:()=>pct(opt[k]),d:s=>{opt[k]=Math.round(Phys.clamp(opt[k]+s*.1,a,b)*100)/100;saveO();f&&f();}}), yn=(n,g,f)=>({n,v:()=>g()?'Tak':'Nie',d:()=>f(!g())});
  const hudOn=()=>document.body.classList.toggle('nohud',!opt.hud); hudOn();
  // stance: regular = lewa noga z przodu, goofy = prawa
  function setStance(g){ if(cfg.goofy===g)return; cfg.goofy=g; S.stance=-S.stance; save(); lesson(); stanceUI(); if(!playing){ Skater.pose(S,inp,1); Gfx.cut(); } }
  const stanceI={n:'Stance',v:()=>cfg.goofy?'Goofy (prawa z przodu)':'Regular (lewa z przodu)',d:()=>setStance(!cfg.goofy)};
  function stanceUI(){ $('sreg').setAttribute('aria-pressed',!cfg.goofy); $('sgoo').setAttribute('aria-pressed',!!cfg.goofy); }
  $('sreg').addEventListener('click',()=>setStance(false)); $('sgoo').addEventListener('click',()=>setStance(true));
  const back={n:'Wróć do menu',a:()=>page('main')}, wear=(k,n)=>({n,v:()=>Skater.LOOK[k][Skater.look[k]][0],d:q=>{Skater.dress({[k]:Skater.look[k]+q});try{localStorage.setItem(KEY+'-w',JSON.stringify(Skater.look));}catch(e){}}});
  // strona sklepu: przeglądarka nie uznaje przycisku pada za kliknięcie, więc pewny jest tylko link, który się klika albo dotyka
  const KORPOW='https://korpow.com/shop/'; let kFrom='main'; const card=f=>{ kFrom=f; if(!paused)menu(true); page('korpow'); }, leave=()=>kFrom==='game'?menu(false):page(kFrom);
  function openK(url){ let w=null; try{ w=window.open(url||KORPOW,'_blank'); if(w)w.opener=null; }catch(e){} $('note').textContent=w?'Strona otworzyła się w nowej karcie.':'Przeglądarka nie pozwala otworzyć strony z pada. Kliknij żółty link myszą albo dotknij go palcem.'; }
  // rozkład jazdy z przystanku: stanowisko, linia i dzień do wyboru, dane w src/bus.js
  let bSt=2,bLn='910',bDay=0,bMin=-1; const DN=['niedziela','poniedziałek','wtorek','środa','czwartek','piątek','sobota'], plDay=d=>{const x=new Date(d+'T12:00:00Z');return DN[x.getUTCDay()]+' '+d.slice(8)+'.'+d.slice(5,7);}, waitT=w=>w<1?'teraz':w<60?'za '+w+' min':'za '+(w/60|0)+' godz.'+(w%60?' '+w%60+' min':'');
  function busCard(){ const now=Bus.now(), d=Bus.add(now.day,bDay), info=Bus.day(d,bSt), L=Bus.lines(d,bSt); if(L.length&&!L.includes(bLn))bLn=L[0]; bMin=now.min; const nx=Bus.next(bSt,3,now), T=Bus.table(d,bSt,bLn), first=bDay===0?T.hours.flatMap(h=>h.m).find(m=>m.t>=now.min):null;
    items[3].href=Bus.LINK[bSt]; $('card').innerHTML=`<div class="bus"><p class="bh"><b>${Bus.NAME}</b> stanowisko ${bSt}, w Polsce jest ${String(now.min/60|0).padStart(2,'0')}:${String(now.min%60).padStart(2,'0')}</p><ol>${nx.map(n=>`<li><b>${n.line}</b><span>${n.dir}</span><em>${n.at}${n.day?' jutro':''}, ${waitT(n.wait)}</em></li>`).join('')||'<li>Brak danych o najbliższych odjazdach</li>'}</ol>`+(info.lines&&T.hours.length?`<p class="bd"><b>${bLn}</b> ${T.dir}, ${plDay(d)}</p><div class="bt">${T.hours.map(h=>`<span><b>${h.h}</b>${h.m.map(m=>`<i class="${m===first?'nx':bDay===0&&m.t<now.min?'old':''}">${m.m}${m.y?'y':''}</i>`).join('')}</span>`).join('')}</div>${T.alt.length?`<p class="bn">y: kurs do ${T.alt.join(', ')}</p>`:''}`:`<p class="bd">${plDay(d)}: na ten dzień nie było opublikowanego rozkładu.</p>`)+`<p class="bn">${info.sure?'':'Ten dzień jest poza pobranym rozkładem, godziny mogą być inne. '}Źródło: Transport GZM, stan na ${Bus.D.stan.split('-').reverse().join('.')}. Opóźnienia sprawdzisz pod żółtym linkiem.</p></div>`; }
  // czułość gałek: progi skosu w stopniach i tarcze, na których prawa gałka pokazuje na żywo, co z niej wyjdzie
  const deg=(k,n,a,b)=>({n,v:()=>cfg[k]+'°',d:s=>{cfg[k]=Phys.clamp(cfg[k]+s*(cfg[k]%2&&s?1:2),a,b);dials();}}), STK=['flipA','shoveA','grindA','slideA','flickK'];
  function dials(){ const xy=(a,r)=>[Math.sin(a*Math.PI/180)*r,-Math.cos(a*Math.PI/180)*r].map(v=>v.toFixed(1)), sec=(a,b,c)=>`<path d="M0 0L${xy(a,100)}A100 100 0 0 1 ${xy(b,100)}Z" fill="${c}"/>`, C=['#5d6166','#f2c81b','#e8743b'];
    const dial=(t,up,dn)=>{ let g='',l=''; [[up,0],[dn,180]].forEach(([z,o])=>{ let a=0; z.forEach(([to,n,c],i)=>{ g+=sec(o+a,o+to,C[c])+sec(o-to,o-a,C[c]); const m=i?(a+to)/2:0; for(const q of i?[1,-1]:[1]){ const [x,y]=xy(o+q*m,i?(m>70?64:70):76); l+=`<text x="${x}" y="${+y+4}" class="${c?'d':''}">${n}</text>`; } a=to; }); }); return `<figure><svg viewBox="-104 -104 208 208">${g}<path d="M-100 0H100" stroke="#191a1c" stroke-width="2"/>${l}<circle r="7" class="dot"/></svg><figcaption>${t}</figcaption></figure>`; };
    const {flipA:f,shoveA:h,grindA:G,slideA:L}=cfg; $('card').innerHTML=`<div class="dials">${dial('Na ziemi',[[f,'ollie',0],[90,'flip',1]],[[h,'ollie',0],[90,'shove-it',1]])}${dial('Nad krawędzią',[[G,'nosegrind',0],[L,'crooked',1],[90,'noseslide',2]],[[G,'5-0',0],[L,'salad',1],[90,'tailslide',2]])}</div><p id="dt"></p>`; dialDot(); }
  function dialDot(){ const x=inp.rx,y=inp.ry,m=Math.min(1,Math.hypot(x,y)),a=Math.round(Math.atan2(Math.abs(x),Math.abs(y))*180/Math.PI); document.querySelectorAll('.dials .dot').forEach(c=>{c.setAttribute('cx',x*92);c.setAttribute('cy',-y*92);}); const t=$('dt'); if(t)t.textContent=m<.45?'Góra tarczy to przednia gałka, dół to tylna. Wychyl prawą gałkę, żeby zobaczyć skos.':'Skos gałki: '+a+'°'; }
  const PG={
    main:['Menu',[{n:'Wróć do gry',a:()=>menu(false)},{n:'Lista trików',a:()=>openBook(true)},{n:'Sterowanie',a:()=>page('ctl')},{n:'Zejdź z deski / wsiądź na deskę',a:()=>{ if(S.mode==='walk'?getOn():getOff())menu(false); }},stanceI,{n:'Ustawienia',a:()=>page('set')},{n:'Wygląd postaci i deski',a:()=>page('look')},{n:'Fizyka',a:()=>page('phys')},{n:'Czułość gałek w trikach',a:()=>page('stick')},{n:'Rozkład jazdy autobusów',a:()=>page('bus')},{n:'Skateshop KORPOW (strona)',a:()=>card('main')},{n:'Lekcje od początku',a:()=>{prac=null;ln=0;lesson();menu(false);}},{n:'Wróć na start placu',a:()=>{respawn(World.spawn);menu(false);}},{n:'Autorzy i licencje',a:()=>page('info')}]],
    set:['Ustawienia',[back,stanceI,{n:'Gałki',v:()=>cfg.fb?'Przód / tył':'Lewa / prawa stopa',d:()=>{cfg.fb=!cfg.fb;lesson();}},yn('Skręt także lewą gałką',()=>cfg.stickTurn,v=>cfg.stickTurn=v),num('turn','Czułość skrętu',.5,1.8),num('flip','Szybkość flipów',.6,1.6),{n:'Łapanie deski',v:()=>cfg.autoCatch?'Automatyczne':'Ręczne (gałką)',d:()=>{cfg.autoCatch=!cfg.autoCatch;}},
      onum('dist','Odległość kamery',.7,1.8),onum('high','Wysokość kamery',.4,2),{n:'Kamera za ramieniem',v:()=>opt.side>0?'Prawym':opt.side<0?'Lewym':'Na środku',d:x=>{opt.side=(opt.side+1+(x||1)+3)%3-1;camSide=.32*opt.side;saveO();}},
      {n:'Grafika',v:()=>qSet==='auto'?'Auto ('+QN[qual].toLowerCase()+')':QN[qual],d:x=>{const L=['auto',...QL],i=(L.indexOf(qSet)+(x||1)+4)%4,k=L[i];if(k==='auto')try{localStorage.removeItem(KEY+'-qa');}catch(e){} setQ(k==='auto'?QA():k,k);}},
      onum('vol','Głośność',0,1.5,()=>Sound.volume(opt.vol,opt.amb)),onum('amb','Głośność tła placu',0,2,()=>Sound.volume(opt.vol,opt.amb)),yn('Wibracje pada',()=>opt.vib,v=>{opt.vib=v;saveO();buzz(.5,.5,120);}),yn('Podgląd gałek na ekranie',()=>opt.hud,v=>{opt.hud=v;saveO();hudOn();}),{n:'Ustaw przyciski pada od nowa',a:()=>{menu(false);Pad.startWizard();}},{n:'Przywróć ustawienia domyślne',a:()=>{Object.assign(opt,OD);saveO();hudOn();camSide=.32;Sound.volume(opt.vol,opt.amb);Object.assign(cfg,{fb:false,stickTurn:true,autoCatch:true,turn:1,flip:1});lesson();}}]],
    stick:['Czułość gałek',[back,deg('flipA','Flip od skosu',20,70),deg('shoveA','Shove-it od skosu',16,60),deg('grindA','Crooked i salad od skosu',10,45),deg('slideA','Noseslide i tailslide od skosu',50,85),num('flickK','Szybkość gałki a flip',0,1.5),{n:'Przywróć domyślne',a:()=>{for(const k of STK)cfg[k]=Phys.DEF[k];dials();}}]],
    ctl:['Sterowanie',[back]],
    info:['Autorzy i licencje',[back]],
    look:['Wygląd',[back,wear('who','Postać'),wear('deck','Deska')]],
    shop:['KORPOW',[{n:'Wróć do sklepu',a:()=>menu(false)},wear('deck','Deska'),wear('who','Postać'),{n:'Strona sklepu',a:()=>card('shop')}]],
    bus:['Rozkład jazdy',[{n:'Stanowisko',v:()=>bSt===2?'2, linia 910':'1, wszystkie linie',d:()=>{bSt=3-bSt;busCard();}},{n:'Linia',v:()=>bLn,d:x=>{const L=Bus.lines(Bus.add(Bus.now().day,bDay),bSt);if(L.length)bLn=L[(L.indexOf(bLn)+x+L.length)%L.length];busCard();}},{n:'Dzień',v:()=>bDay?bDay===1?'jutro':plDay(Bus.add(Bus.now().day,bDay)):'dzisiaj',d:x=>{bDay=(bDay+x+7)%7;busCard();}},{n:'Odjazdy na żywo, strona GZM',href:Bus.LINK[2],a:()=>openK(Bus.LINK[bSt])},{n:'Wróć',a:()=>menu(false)}]],
    korpow:['KORPOW skate shop',[{n:'korpow.com/shop',href:KORPOW,a:()=>openK()},{n:'Wróć',a:()=>leave()}]],
    phys:['Fizyka',[back,num('pop','Wysokość wybicia',.5,1.8),num('flip','Szybkość flipów',.6,1.6),num('spin','Szybkość obrotu ciała',.5,1.6),num('turn','Luz trucków (skręt)',.5,1.8),num('push','Siła odepchnięcia',.5,1.6),num('friction','Opór i tarcie',.3,2),num('magnet','Przyciąganie do krawędzi',.3,2),num('gravity','Grawitacja',.6,1.4),{n:'Przywróć ustawienia fizyki',a:()=>{const keep={};for(const k of['goofy','fb','stickTurn','autoCatch',...STK])keep[k]=cfg[k];Object.assign(cfg,Phys.DEF,keep);}}]]};
  let items=PG.main[1], pg='main'; function page(n){ pg=n; items=PG[n][1]; mi=0; $('mh').textContent=PG[n][0]; $('menu').classList.toggle('side',n==='look'||n==='shop'); $('note').hidden=n!=='info'&&n!=='korpow'&&n!=='bus'; $('note').textContent=n==='info'?NOTE:n==='korpow'?'Kliknij albo dotknij żółtego linku. Strona otworzy się w nowej karcie.':''; $('card').hidden=n!=='korpow'&&n!=='bus'&&n!=='stick'; $('menu').classList.toggle('wide',n==='bus'||n==='stick'); $('menu').classList.toggle('full',n==='ctl'); $('help').hidden=n!=='ctl'; $('menu').firstElementChild.scrollTop=0; if(n==='stick')dials(); if(n==='korpow')$('card').replaceChildren(Scene3.logo(420)); if(n==='bus'){bSt=2;bLn='910';bDay=0;busCard();} Gfx.cut(); draw(); }
  const NOTE='Ułożenie rąk postaci: dane z mocap.cs.cmu.edu (osoba 134). Dźwięki: nagrania z Freesound (CC0), autorzy: 21100495, BlackNeon1234, Bruno_Garcez, bspiller5, C-V, DariusOW, FOSSarts, gerardcatala, jarrondesnudo, MattyCauldron, mbezzola, neotronable, nico-audio, nolimitkid, pawsound, PHetish, Rbrtbiehl, rokenjocu, Sheyvan, takeabeat, tjandrasounds, visionear, Wastefield.\nPostacie: Microsoft Rocketbox Avatar Library (Microsoft, licencja MIT), przerobione na potrzeby gry.\nGrafiki desek: Etam Boards.\nLogo sklepu: KORPOW, korpow.com.\nRozkład jazdy: Transport GZM, rj.transportgzm.pl.\nModel deskorolki i wzory ustawienia ciała: Trick Lab (Vibin LLC, licencja MIT).\nSilnik obrazu i drzewa: three.js, EZ-Tree (licencja MIT), N8AO (CC0).\nTekstury i niebo: ambientCG, Poly Haven, cgbookcase (CC0).\nPlac: obrys OpenStreetMap (© autorzy OpenStreetMap, ODbL), ortofotomapa i wysokości Geoportal (GUGiK).\nPełne teksty licencji są w źródle strony.';
  let lookA=0,lookD=false; function lookCam(dt){ lookA+=inp.rx*dt*2.4; const h=Skater.joints[0], shop=pg==='shop', a=shop?Phys.clamp(lookA,-.6,.25)-World.SHOP.rot:S.mode==='walk'?-S.yaw+lookA:-S.yaw+(S.stance>0?1:-1)*1.25+lookA, d=shop?2.15:2.7; if(shop){ lookA=Phys.clamp(lookA,-.6,.25); Skater.pose(S,inp,dt); } cam.position.set(h.x+Math.cos(a)*d,S.h+1.15,h.z+Math.sin(a)*d); cam.fov=shop?53:44; cam.updateProjectionMatrix(); const sx=-Math.sin(a)*.45,sz=Math.cos(a)*.45; cam.lookAt(h.x+sx,S.h+.86,h.z+sz); cp.copy(cam.position);
    // wybór deski: spód deski pokazany przed kamerą
    const bd=Skater.board; if(items[mi]&&items[mi].n==='Deska'){ const f=new THREE.Vector3(-Math.cos(a),0,-Math.sin(a)), r=new THREE.Vector3(-f.z,0,f.x); bd.pos.set(h.x,S.h+1.0,h.z).addScaledVector(f,-.62).addScaledVector(r,-.02); bd.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r,f,new THREE.Vector3().crossVectors(r,f))).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI-.35)); lookD=true; } else if(lookD){ lookD=false; Skater.pose(S,inp,1e-4); } }
  let paused=false,mi=0,rep=0; function draw(){ $('items').innerHTML=items.map((t,i)=>t.href?`<li class="link${i===mi?' on':''}" data-i="${i}"><a href="${t.href}" target="_blank" rel="noopener">${t.n}</a></li>`:`<li class="${i===mi?'on':''}" data-i="${i}"><span>${t.n}</span>${t.v?`<b><i data-s="-1">−</i> ${t.v()} <i data-s="1">+</i></b>`:''}</li>`).join(''); const o=$('items').children[mi]; o&&o.scrollIntoView({block:'nearest'}); }
  function menu(v){ paused=v; if(v)$('tip').hidden=true; document.body.classList.toggle('paused',v); $('menu').hidden=!v; if(v)page('main'); else { save(); Gfx.cut(); $('menu').classList.remove('side','wide','full'); } }
  function menuInput(dt){ rep-=dt; const y=btn.up?1:btn.down?-1:Math.abs(inp.ly)>.6?Math.sign(inp.ly):0, x=btn.right?1:btn.left?-1:Math.abs(inp.lx)>.6?Math.sign(inp.lx):0; if(y&&items.length===1)$('menu').firstElementChild.scrollTop-=y*dt*700; else if(!x&&!y)rep=0; else if(rep<=0){ rep=.17; if(y)mi=(mi-y+items.length)%items.length; else if(items[mi].d)items[mi].d(x); draw(); } if(edge.a){ const t=items[mi]; t.a?t.a():t.d(1); if(paused)draw(); } else if(edge.b){ if(pg==='main'||pg==='shop'||pg==='bus')menu(false); else if(pg==='korpow')leave(); else page('main'); } }
  $('items').addEventListener('click',e=>{const li=e.target.closest('li');if(!li)return;mi=+li.dataset.i;const t=items[mi];if(t.href)return;t.a?t.a():t.d(+(e.target.dataset.s||1));if(paused)draw();});
  $('tm').addEventListener('click',()=>{ if(!playing)return; if(replay)stopReplay(); if(book)openBook(false); menu(!paused); }); $('tr').addEventListener('click',()=>{ if(!playing||paused)return; replay?stopReplay():startReplay(); });

  // ── zejście z deski, chodzenie i skateshop ──
  function getOff(){ if(!Phys.walkOn())return false; camYaw=S.yaw; wp=0; $('hud').classList.remove('show'); nameT=0; prac=null; lesson(); return true; }
  function getOn(){ if(!Phys.walkOff())return false; lesson(); return true; }
  // przystanek: przy słupku z rozkładem albo pod wiatą
  const atBus=()=>{ const q=World.STOP; return Math.hypot(S.u-(q.u-1.85),S.v-(q.v0-1.1))<1.9||(S.u>q.u-2.4&&S.u<q.u+.9&&S.v>q.v0-1.5&&S.v<q.v1+.9); };
  const zone=()=>{ const q=World.SHOP,[u,v]=q.loc(S.u,S.v); return atBus()?3:!inShop()?(u>q.u0-.4&&u<q.u1+.4&&v>q.v0-1.7&&v<q.v0?2:null):v>q.v1-1.35&&u<-2.9&&u>-6?0:u<-4.9?1:null; };   // 0 ściana desek, 1 wieszak z ubraniami, 2 przed witryną z logo, 3 przystanek
  function walkInput(){ const z=zone(), use=Pad.raw?edge.b:edge.x, tip=$('tip'); let t='';
    if(S.mode==='walk'){ if(z===2&&use){ card('game'); return true; } if(z===3&&use){ menu(true); page('bus'); return true; } if(z!==null&&use){ page0('shop',z?2:1); return true; } t=z===0?nm('{X}: wybierz deskę'):z===1?nm('{X}: wybierz postać'):z===3?nm(Pad.raw?'{X}: rozkład jazdy':'{X}: rozkład jazdy. {ON}: wsiądź na deskę'):z===2?nm(Pad.raw?'{X}: strona sklepu KORPOW':'{X}: strona sklepu KORPOW. {ON}: wsiądź na deskę'):nm('{ON}: wsiądź na deskę. {RT}: biegnij. {A}: skacz'); if(edge.y||(Pad.raw&&edge.b&&z===null)){ getOn(); inp.b=false; } }
    else if(edge.y&&S.mode==='ground')getOff();
    if(S.mode!=='walk')t=''; if(tip.textContent!==t)tip.textContent=t; tip.hidden=!t; return false; }
  function page0(n,k){ S.vu=S.vv=S.s=0; [S.u,S.v]=World.SHOP.at(-4.75,23.95); S.yaw=World.SHOP.rot; lookA=0; Skater.pose(S,inp,1); Gfx.cut(); paused=true; document.body.classList.add('paused'); $('menu').hidden=false; page(n); mi=k; draw(); }

  // ── zdarzenia ──
  let marker=null, nameT=0; const mk=new THREE.Mesh(new THREE.RingGeometry(.22,.3,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xd8321f,transparent:true,opacity:.85})); mk.visible=false; mk.userData.dyn=1; scene.add(mk);
  function respawn(p){ p=Object.assign({},p,{stance:cfg.goofy?-1:1}); const t=S.time; S.safe=null; Phys.reset(p); S.time=t; bailed=false; Phys.drain(); $('bail').hidden=true; Skater.pose(S,inp,1); camera(1,true); }
  let bailed=false;
  function onEvents(){ for(const e of Phys.drain()){ if(e.t!=='trick'){ sndEv.push(e); recEv.push(e); } lessonEv(e); if(e.t==='trick')bookEv(e.name);
      if(e.t==='trick'){ $('trick').textContent=e.name; $('line').textContent=e.combo.length>1?e.combo.join('  +  '):''; $('hud').classList.add('show'); nameT=2.6; }
      else if(e.t==='pop'){ buzz(.5,.2,45); } 
      else if(e.t==='land'){ const v=Math.min(1,e.v/6); shake=Math.max(shake,v); buzz(.3,.3+v*.6,90); if(!e.clean&&nameT>0) $('line').textContent=($('line').textContent?$('line').textContent+'  ·  ':'')+'krzywe lądowanie'; }
      else if(e.t==='grind')buzz(.6,.3,70);
      else if(e.t==='bail'){ Skater.startRag(S); bailed=true; $('bw').textContent=e.why; $('bail').hidden=false; buzz(1,1,220); }
      else if(e.t==='respawn'){ bailed=false; $('bail').hidden=true; Skater.pose(S,inp,1); camera(1,true); } } }

  // ── pętla ──
  respawn(World.spawn); stanceUI(); let go=false,goM=false,dWas=false,anyWas=true,probeWas=false; $('padmsg').addEventListener('click',()=>{ if(pad&&!Pad.needs){ go=!Pad.probe; audio(); if(coarse&&document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>{}); } });
  let playing=false,last=0,slow=0,frames=0,padT=0;
  function padMessage(){ const m=$('padmsg'); let t; if(padErr==='blokada')t='To okno blokuje dostęp do pada. Pobierz plik gry z wątku i otwórz go w Chrome lub Edge.'; else if(padErr==='brak')t='Ta przeglądarka nie obsługuje padów. Otwórz grę w Chrome lub Edge.'; else if(!pad)t='Podłącz pada i naciśnij na nim dowolny przycisk.'; else if(Pad.probe)t='Pociągnij R2 (dolny prawy spust), żeby zacząć'; else if(Pad.stuck)t='Gra źle odczytuje prawą gałkę lub spusty tego pada. Kliknij „Ustaw pada”.'; else if(Pad.needs)t='Ten pad ma nietypowy układ. Ustawimy go razem, to zajmie chwilę.'; else t='Start: naciśnij dowolny przycisk pada albo kliknij tutaj'; if(m.textContent!==t)m.textContent=t; document.body.classList.toggle('haspad',!!pad); document.body.classList.toggle('badpad',!!pad&&!!(Pad.stuck||Pad.needs)); }
  let autoWiz='';
  function wizardUI(){ if(Pad.needs&&!Pad.wiz&&autoWiz!==pad.id){ autoWiz=pad.id; Pad.startWizard(); } const w=Pad.wiz; $('wiz').hidden=!w; if(w){ const t=w.st==='puszczenie'?'Dobrze, teraz puść':w.text; if($('wt').textContent!==t)$('wt').textContent=t; $('wn').textContent=(w.i+1)+' z '+w.n; }
    const p=v=>Math.round(v*100); const bad=!!pad&&!playing&&!w&&!!(Pad.stuck||Pad.needs); $('live').hidden=!bad; if(bad){ const dir=(x,y)=>Math.hypot(x,y)<.3?'środek':Math.abs(x)>Math.abs(y)?(x>0?'w prawo':'w lewo'):(y>0?'w górę':'w dół'); $('live').textContent=`Podgląd pada: lewa gałka ${dir(inp.lx,inp.ly)}, prawa gałka ${dir(inp.rx,inp.ry)}, ${nm('{LT}')} ${p(inp.lt)}%, ${nm('{RT}')} ${p(inp.rt)}%, przyciski: ${pad.buttons.map((b,i)=>b.pressed||b.value>.5?i:-1).filter(i=>i>=0).join(' ')||'żaden'}`; } }
  $('wskip').addEventListener('click',()=>Pad.skip()); $('wstop').addEventListener('click',()=>Pad.cancel()); $('wgo').addEventListener('click',()=>{ if(pad)Pad.startWizard(); });
  $('mgo').addEventListener('click',()=>{ if(pad&&!Pad.needs){ goM=true; go=!Pad.probe; audio(); } });
  function overlay(){ const st=(d,x,y)=>{d.style.transform=`translate(${x*20}px,${-y*20}px)`;}; st($('dl'),inp.lx,inp.ly); st($('dr'),inp.rx,inp.ry); const lf=lsFront(); $('nl').textContent=lf?'przód':'tył'; $('nr').textContent=lf?'tył':'przód'; $('pl').classList.toggle('load',S.load&&(/^n/.test(S.load)===lf)); $('pr').classList.toggle('load',S.load&&(/^n/.test(S.load)!==lf)); $('spd').textContent=Math.round((S.mode==='bail'?0:S.mode==='ground'||S.mode==='grind'?S.s:Math.hypot(S.vu,S.vv))*3.6)+' km/h'; }
  function frame(t){ requestAnimationFrame(frame); tick(Math.min(.1,(t-last)/1000||0)); last=t; }
  function tick(dt,noDraw){
    readPad(dt); names(); wizardUI();
    if(!playing){ padMessage(); S.time+=dt; if(!pad)go=goM=false; else if(Pad.probe&&btn.start)goM=true; Skater.pose(S,inp,dt); Skater.render(); introCam(dt); env.follow(Skater.joints[0]); { const d=btn.left||btn.right; if(d&&!dWas&&!Pad.wiz&&!Pad.needs)setStance(!!btn.right); dWas=d; } if(pad&&!Pad.wiz&&!Pad.needs&&!Pad.probe&&(go||(Pad.any&&!btn.left&&!btn.right&&(!anyWas||probeWas)))){ playing=true; Pad.hold=true; audio(); document.body.classList.add('play'); respawn(World.spawn); lesson(); if(goM||btn.start)menu(true); goM=false; } anyWas=Pad.any||!!Pad.wiz; probeWas=!!pad&&Pad.probe; }
    else if(!pad){ $('lost').hidden=false; }
    else if(Pad.wiz){ $('lost').hidden=true; }
    else { $('lost').hidden=true;
      if(edge.a)audio();
      if(replay)doReplay(dt);
      else if(book){ bookInput(dt); }
      else if(paused){ if(pg==='bus'&&Bus.now().min!==bMin)busCard(); menuInput(dt); if(pg==='stick')dialDot(); if(edge.start)menu(false); if(paused&&(pg==='look'||pg==='shop'))lookCam(dt); }
      else { if(edge.start)menu(true); else if(walkInput()){} if(edge.back)startReplay(); if(edge.r3&&S.mode==='ground'&&!btn.l3)camSide=-camSide;
        if(edge.down&&S.mode==='ground'){ marker={u:S.u,v:S.v,yaw:S.yaw,stance:S.stance}; mk.position.set(S.u,S.h+.02,-S.v); mk.visible=true; sndEv.push({t:'mark'}); } if(edge.up)respawn(marker||World.spawn);
        if(edge.start||paused||replay){} else { const n=Math.max(1,Math.min(26,Math.ceil(dt*240-.02))); inp.cy=camYaw; for(let k=0;k<n&&dt>0;k++)Phys.step(inp,Math.min(dt,.11)/n); onEvents(); if(bailed&&S.mode!=='bail'){bailed=false;$('bail').hidden=true;} if(bailed)Skater.rag(dt); else Skater.pose(S,inp,dt); record(dt); camera(dt); lessonEv({}); }
        if(nameT>0&&(nameT-=dt)<=0)$('hud').classList.remove('show'); overlay(); }
      Skater.render(); env.follow(Skater.joints[0]); }
    sound(dt); if(noDraw)return;
    // zmiana rozdzielczości zawsze tuż przed rysowaniem, żeby na ekran nie trafiła pusta klatka
    if(playing&&!paused&&!document.hidden&&++frames>90){ if(dt>.024)slow++; else slow=Math.max(0,slow-1); if(slow>70){ slow=0; frames=0; if(qual!=='low'&&rs>.7){ rs=rs>.9?.82:.68; Gfx.scale(rs); } else if(qSet==='auto'&&qual!=='low'){ setQ(qual==='high'?'mid':'low'); try{localStorage.setItem(KEY+'-qa',qual);}catch(e){} } else if(qual==='low'&&pr>.7){ pr=Math.max(.7,pr*.85); size(); } } }
    renderer.info.reset(); env.render(cam,performance.now()/1000);
  }
  lesson();
  window.__game={tick,getOff,getOn,S,Phys,cam,scene,renderer,Skater,env,setQ,stop(){this.stopped=true;}};
  if(!window.__noLoop) requestAnimationFrame(frame);
});
