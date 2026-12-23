
// Pętla gry: pad, kamera, dźwięk, podpowiedzi, menu i powtórka.
Assets.load(p=>{const m=document.getElementById('padmsg');if(m)m.textContent='Wczytuję plac: '+Math.round(p*100)+'%';}).then(async()=>{ await new Promise(r=>setTimeout(r,30));
  const $=id=>document.getElementById(id), S=Phys.S, cfg=Phys.cfg;
  const KEY='ptg-skate-02-P2'; try{ Object.assign(cfg,JSON.parse(localStorage.getItem(KEY)||'{}')); }catch(e){}
  const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(cfg)); }catch(e){} };

  // ustawienia wygody: osobno od fizyki, żeby jej przywrócenie ich nie kasowało
  const OD={dist:1,high:1,side:1,vib:true,vol:1,hud:true}, opt=Object.assign({},OD); try{ Object.assign(opt,JSON.parse(localStorage.getItem(KEY+'-o')||'{}')); }catch(e){} const saveO=()=>{ try{ localStorage.setItem(KEY+'-o',JSON.stringify(opt)); }catch(e){} };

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
  let psNow=null; const NR={Y:'L1 + krzyżyk',A:'krzyżyk',B:'kwadrat',X:'kwadrat',LT:'L2',RT:'R2',LB:'L1',RB:'trójkąt',REV:'krzyżak w prawo',SP:'krzyżak w lewo',View:'wciśnięta lewa gałka',Start:'wciśnięta prawa gałka'}; const NM={Y:'trójkąt',A:'krzyżyk',B:'kółko',X:'kwadrat',LT:'L2',RT:'R2',LB:'L1',RB:'R1',REV:'krzyżak w prawo',SP:'krzyżak w lewo',View:'Create / Share',Start:'Options'}; const nm=t=>t.replace(/\{(\w+)\}/g,(_,k)=>Pad.raw?NR[k]:Pad.ps||k==='REV'||k==='SP'?NM[k]:k);
  function names(){ const q=Pad.raw?2:Pad.ps?1:0; if(psNow===q)return; psNow=q; document.querySelectorAll('[data-t]').forEach(e=>e.textContent=nm(e.dataset.t)); lesson(); }
  const buzz=(w,s,d)=>{ try{ opt.vib&&pad&&pad.vibrationActuator&&pad.vibrationActuator.playEffect('dual-rumble',{duration:d,weakMagnitude:w,strongMagnitude:s}).catch(()=>{}); }catch(e){} };

  // ── dźwięk ──
  const A={}; function audio(){ if(A.c){ if(A.c.state==='suspended')A.c.resume().catch(()=>{}); return; } try{ const c=A.c=new (window.AudioContext||window.webkitAudioContext)(); const n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0); for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1; A.n=n; A.out=c.createGain();A.out.gain.value=.7*opt.vol;A.out.connect(c.destination);
      const loop=(type,f,q)=>{const s=c.createBufferSource();s.buffer=n;s.loop=true;const b=c.createBiquadFilter();b.type=type;b.frequency.value=f;b.Q.value=q;const g=c.createGain();g.gain.value=0;s.connect(b).connect(g).connect(A.out);s.start();return{b,g,s};}; A.roll=loop('bandpass',420,.6);A.hi=loop('bandpass',2400,.5);A.grind=loop('bandpass',1500,1.2);A.ring=loop('bandpass',3300,14);A.wind=loop('lowpass',240,.3);A.wind.g.gain.value=.05;A.slide=loop('bandpass',900,.8); }catch(e){} }
  function hit(f0,f1,d,v,nf,nv){ if(!A.c||A.c.state!=='running')return; const c=A.c,t=c.currentTime; if(v){const o=c.createOscillator(),g=c.createGain();o.type='triangle';o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(A.out);o.start(t);o.stop(t+d);} if(nv){const s=c.createBufferSource();s.buffer=A.n;const b=c.createBiquadFilter();b.type='bandpass';b.frequency.value=nf;b.Q.value=.9;const g=c.createGain();g.gain.setValueAtTime(nv,t);g.gain.exponentialRampToValueAtTime(.001,t+d*.9);s.connect(b).connect(g).connect(A.out);s.start(t,Math.random());s.stop(t+d);} }
  let seam=0;
  function sound(dt){ if(!A.c)return; const t=A.c.currentTime,set=(g,v)=>g.gain.setTargetAtTime(v,t,.025), on=playing&&!paused&&!replay, sp=on&&(S.mode==='ground'&&!S.stall||S.mode==='wall')?S.s:0; set(A.roll.g,Math.min(.5,sp*.075)*(S.soft?.3:1)); set(A.hi.g,Math.min(.10,sp*.014)*(S.soft?0:1)); A.roll.b.frequency.setTargetAtTime(230+sp*75,t,.05); const gr=on&&S.mode==='grind',rail=gr&&S.g.e.rail; set(A.grind.g,gr?.42:0); A.grind.b.frequency.setTargetAtTime(rail?2100:S.g&&Math.abs(S.g.rel)>1?650:1300,t,.03); set(A.ring.g,rail?.5:0); set(A.slide.g,on&&(S.slide>0||(S.man&&S.man.scrape))?.4:0);
    if(sp>.6&&!S.soft){ seam+=sp*dt; if(seam>.6){ seam-=.6; hit(0,0,.03,0,1500,Math.min(.10,sp*.02)); } } }

  // ── kamera ──
  const cp=new THREE.Vector3(-4,2,0),ct=new THREE.Vector3(),want=new THREE.Vector3(),look=new THREE.Vector3(); let camYaw=0,camSide=.32*opt.side,fov=64,shake=0;
  function camera(dt,snap){
    if(S.mode==='walk'){
      camYaw=Foot.a.yaw
      const x=Math.cos(camYaw),z=-Math.sin(camYaw),d=3.25*opt.dist
      look.set(S.u,S.h+1.04,-S.v)
      want.set(S.u-x*d,S.h+1.73-d*Math.tan(Foot.a.pitch),-S.v-z*d)
      for(let t=.06;t<=1.01;t+=.04){
        const g=World.ground(look.x+(want.x-look.x)*t,-look.z-(want.z-look.z)*t)
        if(g+.12>look.y+(want.y-look.y)*t){want.lerpVectors(look,want,Math.max(.055,t-.057));break}
      }
      const f=1-Math.exp(-dt*17)
      if(snap||want.distanceTo(look)<d*.88)cp.copy(want);else cp.lerp(want,f)
      ct.lerp(look,snap?1:f);cam.position.copy(cp);cam.fov=58;cam.updateProjectionMatrix();cam.lookAt(ct);return
    } if(snap)Gfx.cut(); const j=Skater.joints[0], v=Math.hypot(S.vu,S.vv); let ty=camYaw; if(S.mode==='ground')ty=S.yaw; else if(S.mode==='wall')ty=S.yaw; else if(S.mode!=='bail'&&v>.5)ty=Math.atan2(S.vv,S.vu); const k=snap?1:1-Math.exp(-dt*(S.mode==='ground'?3.4:2.2)); camYaw+=Phys.wrap(ty-camYaw)*k;
    const fx=Math.cos(camYaw),fz=-Math.sin(camYaw), D=(2.5+Math.min(.5,v*.055))*opt.dist, base=S.mode==='bail'?j.y-.5:S.h; want.set((S.mode==='bail'?j.x:S.u)-fx*D-fz*camSide,base+.42+.6*opt.high*(.5+.5*opt.dist),(S.mode==='bail'?j.z:-S.v)-fz*D+fx*camSide);
    look.set((S.mode==='bail'?j.x:S.u)+fx*.9,base+.76,(S.mode==='bail'?j.z:-S.v)+fz*.9);
    for(let t=.25;t<=1.01;t+=.125){ const x=look.x+(want.x-look.x)*t,z=look.z+(want.z-look.z)*t,y=look.y+(want.y-look.y)*t,g=World.ground(x,-z); if(g>y+1.5){ want.lerpVectors(look,want,Math.max(.15,t-.14)); break; } }
    want.y=Math.max(want.y,World.ground(want.x,-want.z)+.45);
    const kp=snap?1:1-Math.exp(-dt*11), kh=snap?1:1-Math.exp(-dt*7); cp.x+=(want.x-cp.x)*kp;cp.z+=(want.z-cp.z)*kp;cp.y+=(want.y-cp.y)*kh; const kt=snap?1:1-Math.exp(-dt*14); ct.x+=(look.x-ct.x)*kt;ct.z+=(look.z-ct.z)*kt;ct.y+=(look.y-ct.y)*(snap?1:1-Math.exp(-dt*9));
    shake*=Math.exp(-dt*9); cam.position.copy(cp); cam.position.y+=Math.sin(S.time*70)*shake*.03; cam.lookAt(ct); fov+=(64+Math.min(9,v*1.2)-fov)*(1-Math.exp(-dt*3)); cam.fov=fov; cam.updateProjectionMatrix(); }
  // ekran startowy: postać na desce, za nią pomnik
  let orb=0;
  function introCam(dt){ orb+=dt; const a=.22*Math.sin(orb*.16)+.72, w=innerWidth/innerHeight, d=6.2, h=Skater.joints[0], x=S.u-Math.cos(a)*d, z=-S.v+Math.sin(a)*d*S.stance; cam.position.set(x,S.h+1.0,z); cam.fov=44; cam.updateProjectionMatrix(); const s=Math.max(0,Math.min(1.75,(w-.8)*1.6))*S.stance; cam.lookAt(S.u-Math.sin(a)*s*S.stance,S.h+.12,-S.v-Math.cos(a)*s); }

  // ── powtórka ──
  const RN=60*14, FR=Skater.FR, rec=new Float32Array(RN*FR); let rh=0,rc=0,ra=0,replay=null;
  function record(dt){ ra+=dt; if(ra<1/60)return; ra=Math.min(ra-1/60,1/60); Skater.save(rec,rh*FR); rh=(rh+1)%RN; rc=Math.min(rc+1,RN); }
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
  const L=[['Odepchnij się','Trzymaj {A}',e=>S.s>3],['Skręć','{LT} w lewo, {RT} w prawo. Możesz też skręcać lewą gałką',e=>Math.abs(S.steer)>.6&&S.s>1],['Zrób ollie','Tylna gałka w dół i trzymaj, potem szybko przednia w górę',e=>e.t==='trick'&&/Ollie/.test(e.name)],['Zrób kickflipa','Tylna w dół, potem przednia szybko w bok, w stronę pięt',e=>e.t==='trick'&&/Kickflip/.test(e.name)],['Zrób shove-it','Tylna w dół, przesuń ją w bok i strzel przednią w górę',e=>e.t==='trick'&&/Shove/.test(e.name)],['Zagrinduj murek','Jedź wzdłuż krawędzi, zrób ollie i wyląduj na niej',e=>e.t==='grind'],['Przejedź manuala','Tylna gałka lekko w dół, mniej więcej do połowy',e=>e.t==='trick'&&/Manual/.test(e.name)]]; let ln=0; try{ ln=+localStorage.getItem(KEY+'-l')||0; }catch(e){}
  function lesson(){ if(prac&&playing){ $('lesson').hidden=false; $('lt').textContent=prac.ok?prac.t.name+': zaliczone':prac.t.name; $('ld').textContent=btxt(prac.t); return; } const l=L[ln]; $('lesson').hidden=!l||!playing; if(l){ $('lt').textContent=l[0]; let d=nm(l[1]); const reg=lsFront(), hl=S.stance>0; d=d.replace('Tylna gałka','Tylna gałka ('+(reg?'prawa':'lewa')+')').replace('przednia w górę','przednia ('+(reg?'lewa':'prawa')+') w górę').replace('w bok, w stronę pięt',(hl?'w lewo':'w prawo')+' (to strona pięt)'); $('ld').textContent=d; } }
  function lessonEv(e){ if(prac)return; const l=L[ln]; if(l&&l[2](e)){ ln++; try{localStorage.setItem(KEY+'-l',ln);}catch(x){} lesson(); } }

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
  const PG={
    spots:['Wybierz miejsce',[
     ['Plac główny',-25,-7.8,0],['Fale',-24,20.02,0],['Lewy bank',12.46,1,1.5708],['Prawy bank i poręcz',11.6,-16,-1.5708],['Pole jam',8.5,-54.607,-2.897],['Skateshop',-4.1,17.92,1.5708],['Przystanek',-39,5.6,Math.PI],['Schody południowe',-23.9,-36,1.5708],['Ćwiartki z graffiti',-27,-26.7,Math.PI]
    ].map(([n,u,v,yaw])=>({n,a:()=>{respawn({u,v,yaw});menu(false)}}))],
    main:['Menu',[{n:'Wróć do gry',a:()=>menu(false)},{n:'Wybierz miejsce',a:()=>page('spots')},{n:'Deska / pieszo',a:()=>{menu(false);switchMode()} },{n:'Lista trików',a:()=>openBook(true)},stanceI,{n:'Ustawienia',a:()=>page('set')},{n:'Wygląd postaci i deski',a:()=>page('look')},{n:'Fizyka',a:()=>page('phys')},{n:'Lekcje od początku',a:()=>{prac=null;ln=0;lesson();menu(false);}},{n:'Wróć na start placu',a:()=>{respawn(World.spawn);menu(false);}},{n:'Autorzy modeli i licencje',a:()=>page('info')}]],
    set:['Ustawienia',[back,stanceI,{n:'Gałki',v:()=>cfg.fb?'Przód / tył':'Lewa / prawa stopa',d:()=>{cfg.fb=!cfg.fb;lesson();}},yn('Skręt także lewą gałką',()=>cfg.stickTurn,v=>cfg.stickTurn=v),num('turn','Czułość skrętu',.5,1.8),num('flip','Szybkość flipów',.6,1.6),{n:'Łapanie deski',v:()=>cfg.autoCatch?'Automatyczne':'Ręczne (gałką)',d:()=>{cfg.autoCatch=!cfg.autoCatch;}},
      onum('dist','Odległość kamery',.7,1.8),onum('high','Wysokość kamery',.4,2),{n:'Kamera za ramieniem',v:()=>opt.side>0?'Prawym':opt.side<0?'Lewym':'Na środku',d:x=>{opt.side=(opt.side+1+(x||1)+3)%3-1;camSide=.32*opt.side;saveO();}},
      {n:'Grafika',v:()=>qSet==='auto'?'Auto ('+QN[qual].toLowerCase()+')':QN[qual],d:x=>{const L=['auto',...QL],i=(L.indexOf(qSet)+(x||1)+4)%4,k=L[i];if(k==='auto')try{localStorage.removeItem(KEY+'-qa');}catch(e){} setQ(k==='auto'?QA():k,k);}},
      onum('vol','Głośność',0,1.5,()=>{if(A.out)A.out.gain.value=.7*opt.vol;}),yn('Wibracje pada',()=>opt.vib,v=>{opt.vib=v;saveO();buzz(.5,.5,120);}),yn('Podgląd gałek na ekranie',()=>opt.hud,v=>{opt.hud=v;saveO();hudOn();}),{n:'Ustaw przyciski pada od nowa',a:()=>{menu(false);Pad.startWizard();}},{n:'Przywróć ustawienia domyślne',a:()=>{Object.assign(opt,OD);saveO();hudOn();camSide=.32;if(A.out)A.out.gain.value=.7;Object.assign(cfg,{fb:false,stickTurn:true,autoCatch:true,turn:1,flip:1});lesson();}}]],
    info:['Autorzy modeli i licencje',[back]],
    look:['Wygląd',[back,wear('who','Postać'),wear('deck','Deska')]],
    phys:['Fizyka',[back,num('pop','Wysokość wybicia',.5,1.8),num('flip','Szybkość flipów',.6,1.6),num('spin','Szybkość obrotu ciała',.5,1.6),num('turn','Luz trucków (skręt)',.5,1.8),num('push','Siła odepchnięcia',.5,1.6),num('friction','Opór i tarcie',.3,2),num('magnet','Przyciąganie do krawędzi',.3,2),num('gravity','Grawitacja',.6,1.4),{n:'Przywróć ustawienia fizyki',a:()=>{const {goofy,fb,stickTurn,autoCatch}=cfg;Object.assign(cfg,Phys.DEF,{goofy,fb,stickTurn,autoCatch});}}]]};
  let items=PG.main[1], pg='main'; function page(n){ pg=n; items=PG[n][1]; mi=0; $('mh').textContent=PG[n][0]; $('menu').classList.toggle('side',n==='look'); $('note').hidden=n!=='info'; $('note').textContent=n==='info'?NOTE:''; Gfx.cut(); draw(); }
  const NOTE='Postacie: Microsoft Rocketbox Avatar Library (Microsoft, licencja MIT), przerobione na potrzeby gry.\nModel deskorolki i wzory ustawienia ciała: Trick Lab (Vibin LLC, licencja MIT).\nSilnik obrazu i drzewa: three.js, EZ-Tree (licencja MIT), N8AO (CC0).\nTekstury i niebo: ambientCG, Poly Haven, cgbookcase (CC0).\nPlac: obrys OpenStreetMap (© autorzy OpenStreetMap, ODbL), ortofotomapa i wysokości Geoportal (GUGiK).\nPełne teksty licencji są w źródle strony.';
  let lookA=0,lookD=false; function lookCam(dt){ lookA+=inp.rx*dt*2.4; const h=Skater.joints[0], a=-S.yaw+(S.stance>0?1:-1)*1.25+lookA, d=2.7; cam.position.set(h.x+Math.cos(a)*d,S.h+1.15,h.z+Math.sin(a)*d); cam.fov=44; cam.updateProjectionMatrix(); const sx=-Math.sin(a)*.45,sz=Math.cos(a)*.45; cam.lookAt(h.x+sx,S.h+.86,h.z+sz); cp.copy(cam.position);
    // wybór deski: spód deski pokazany przed kamerą
    const bd=Skater.board; if(items[mi]&&items[mi].n==='Deska'){ const f=new THREE.Vector3(-Math.cos(a),0,-Math.sin(a)), r=new THREE.Vector3(-f.z,0,f.x); bd.pos.set(h.x,S.h+1.0,h.z).addScaledVector(f,-.62).addScaledVector(r,-.02); bd.q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r,f,new THREE.Vector3().crossVectors(r,f))).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),Math.PI-.35)); lookD=true; } else if(lookD){ lookD=false; Skater.pose(S,inp,1e-4); } }
  let paused=false,mi=0,rep=0; function draw(){ $('items').innerHTML=items.map((t,i)=>`<li class="${i===mi?'on':''}" data-i="${i}"><span>${t.n}</span>${t.v?`<b><i data-s="-1">−</i> ${t.v()} <i data-s="1">+</i></b>`:''}</li>`).join(''); const o=$('items').children[mi]; o&&o.scrollIntoView({block:'nearest'}); }
  function menu(v){ paused=v; document.body.classList.toggle('paused',v); $('menu').hidden=!v; if(v)page('main'); else { save(); Gfx.cut(); $('menu').classList.remove('side'); } }
  function menuInput(dt){ rep-=dt; const y=btn.up?1:btn.down?-1:Math.abs(inp.ly)>.6?Math.sign(inp.ly):0, x=btn.right?1:btn.left?-1:Math.abs(inp.lx)>.6?Math.sign(inp.lx):0; if(!x&&!y)rep=0; else if(rep<=0){ rep=.17; if(y)mi=(mi-y+items.length)%items.length; else if(items[mi].d)items[mi].d(x); draw(); } if(edge.a){ const t=items[mi]; t.a?t.a():t.d(1); if(paused)draw(); } else if(edge.b){ if(pg==='main')menu(false); else page('main'); } }
  $('items').addEventListener('click',e=>{const li=e.target.closest('li');if(!li)return;mi=+li.dataset.i;const t=items[mi];t.a?t.a():t.d(+(e.target.dataset.s||1));if(paused)draw();});
  $('tm').addEventListener('click',()=>{ if(!playing)return; if(replay)stopReplay(); if(book)openBook(false); menu(!paused); }); $('tr').addEventListener('click',()=>{ if(!playing||paused)return; replay?stopReplay():startReplay(); });

  // ── zdarzenia ──
  let marker=null, nameT=0,accum=0; const mk=new THREE.Mesh(new THREE.RingGeometry(.22,.3,28).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xd8321f,transparent:true,opacity:.85})); mk.visible=false; mk.userData.dyn=1; scene.add(mk);
  function respawn(p){ Foot.clear(); accum=0; p=Object.assign({},p,{stance:cfg.goofy?-1:1}); const t=S.time; S.safe=null; Phys.reset(p); S.time=t; bailed=false; Phys.drain(); $('bail').hidden=true; Skater.pose(S,inp,1); camera(1,true); }
  let bailed=false;
  function onEvents(){ for(const e of Phys.drain()){ lessonEv(e); if(e.t==='trick')bookEv(e.name);
      if(e.t==='trick'){ $('trick').textContent=e.name; $('line').textContent=e.combo.length>1?e.combo.join('  +  '):''; $('hud').classList.add('show'); nameT=2.6; }
      else if(e.t==='pop'){ hit(230,70,.09,.5,2300,.75); buzz(.5,.2,45); } else if(e.t==='catch')hit(170,110,.04,.12,1500,.22);
      else if(e.t==='land'){ const v=Math.min(1,e.v/6); hit(150,48,.14,.35+.5*v,700,.35+.4*v); shake=Math.max(shake,v); buzz(.3,.3+v*.6,90); if(!e.clean&&nameT>0) $('line').textContent=($('line').textContent?$('line').textContent+'  ·  ':'')+'krzywe lądowanie'; }
      else if(e.t==='late')hit(200,120,.05,.2,1800,.3); else if(e.t==='push')hit(90,60,.12,.1,900,.22); else if(e.t==='grind'){ hit(e.rail?900:260,e.rail?500:120,.12,.3,2400,.5); buzz(.6,.3,70);} else if(e.t==='bump')hit(140,60,.1,.4,900,.4);
      else if(e.t==='bail'){ Skater.startRag(S); bailed=true; $('bw').textContent=e.why; $('bail').hidden=false; hit(110,38,.25,.8,500,.7); buzz(1,1,220); }
      else if(e.t==='respawn'){ bailed=false; $('bail').hidden=true; Skater.pose(S,inp,1); camera(1,true); } } }

  // ── pętla ──
  respawn(World.spawn); stanceUI(); let go=false,dWas=false,anyWas=true,probeWas=false; $('padmsg').addEventListener('click',()=>{ if(pad&&!Pad.needs){ go=!Pad.probe; audio(); if(coarse&&document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(()=>{}); } });
  let playing=false,last=0,slow=0,frames=0,padT=0;
  function padMessage(){ const m=$('padmsg'); let t; if(padErr==='blokada')t='To okno blokuje dostęp do pada. Pobierz plik gry z wątku i otwórz go w Chrome lub Edge.'; else if(padErr==='brak')t='Ta przeglądarka nie obsługuje padów. Otwórz grę w Chrome lub Edge.'; else if(!pad)t='Podłącz pada i naciśnij na nim dowolny przycisk.'; else if(Pad.probe)t='Pociągnij R2 (dolny prawy spust), żeby zacząć'; else if(Pad.stuck)t='Gra źle odczytuje prawą gałkę lub spusty tego pada. Kliknij „Ustaw pada”, a potem zacznij.'; else if(Pad.needs)t='Ten pad ma nietypowy układ. Ustawimy go razem, to zajmie chwilę.'; else t=nm('Start: naciśnij dowolny przycisk pada albo dotknij tutaj'); if(m.textContent!==t)m.textContent=t; document.body.classList.toggle('haspad',!!pad); }
  let autoWiz='';
  function wizardUI(){ if(Pad.needs&&!Pad.wiz&&autoWiz!==pad.id){ autoWiz=pad.id; Pad.startWizard(); } const w=Pad.wiz; $('wiz').hidden=!w; if(w){ const t=w.st==='puszczenie'?'Dobrze, teraz puść':w.text; if($('wt').textContent!==t)$('wt').textContent=t; $('wn').textContent=(w.i+1)+' z '+w.n; }
    const p=v=>Math.round(v*100); $('live').hidden=!pad||!!w; if(pad&&!playing){ const dir=(x,y)=>Math.hypot(x,y)<.3?'środek':Math.abs(x)>Math.abs(y)?(x>0?'w prawo':'w lewo'):(y>0?'w górę':'w dół'); $('live').textContent=`Podgląd pada: lewa gałka ${dir(inp.lx,inp.ly)}, prawa gałka ${dir(inp.rx,inp.ry)}, ${nm('{LT}')} ${p(inp.lt)}%, ${nm('{RT}')} ${p(inp.rt)}%, przyciski: ${pad.buttons.map((b,i)=>b.pressed||b.value>.5?i:-1).filter(i=>i>=0).join(' ')||'żaden'}`; } }
  $('wskip').addEventListener('click',()=>Pad.skip()); $('wstop').addEventListener('click',()=>Pad.cancel()); $('wgo').addEventListener('click',()=>{ if(pad)Pad.startWizard(); });
  function switchMode(){
    $('trick').textContent=Foot.toggle();$('line').textContent='';nameT=1.5;$('hud').classList.add('show')
  }
  function overlay(){ const st=(d,x,y)=>{d.style.transform=`translate(${x*20}px,${-y*20}px)`;}; st($('dl'),inp.lx,inp.ly); st($('dr'),inp.rx,inp.ry); const lf=lsFront(),walk=S.mode==='walk';document.body.classList.toggle('walking',walk); $('nl').textContent=walk?'ruch':lf?'przód':'tył'; $('nr').textContent=walk?'kamera':lf?'tył':'przód'; $('pl').classList.toggle('load',S.load&&(/^n/.test(S.load)===lf)); $('pr').classList.toggle('load',S.load&&(/^n/.test(S.load)!==lf)); $('spd').textContent=Math.round((S.mode==='bail'?0:S.mode==='ground'||S.mode==='grind'?S.s:Math.hypot(S.vu,S.vv))*3.6)+' km/h'; }
  function frame(t){ requestAnimationFrame(frame); if(!document.hidden)tick(Math.min(.1,(t-last)/1000||0)); last=t; }
  function tick(dt,noDraw){
    readPad(dt); names(); wizardUI();
    if(!playing){ padMessage(); S.time+=dt; if(!pad)go=false; Skater.pose(S,inp,dt); Skater.render(); introCam(dt); env.follow(Skater.joints[0]); { const d=btn.left||btn.right; if(d&&!dWas&&!Pad.wiz&&!Pad.needs)setStance(!!btn.right); dWas=d; } if(pad&&!Pad.wiz&&!Pad.needs&&!Pad.probe&&(go||(Pad.any&&!btn.left&&!btn.right&&(!anyWas||probeWas)))){ playing=true; Pad.hold=true; audio(); document.body.classList.add('play'); respawn(World.spawn); lesson(); } anyWas=Pad.any||!!Pad.wiz; probeWas=!!pad&&Pad.probe; }
    else if(!pad){ $('lost').hidden=false; }
    else if(Pad.wiz){ $('lost').hidden=true; }
    else { $('lost').hidden=true;
      if(edge.a)audio();
      if(replay)doReplay(dt);
      else if(book){ bookInput(dt); }
      else if(paused){ menuInput(dt); if(edge.start)menu(false); if(paused&&pg==='look')lookCam(dt); }
      else { if(edge.start)menu(true); if(edge.back)startReplay(); if(edge.r3&&S.mode==='ground'&&!btn.l3)camSide=-camSide;
        if(edge.down&&(S.mode==='ground'||S.mode==='walk')){ marker={u:S.u,v:S.v,yaw:S.yaw,stance:S.stance}; mk.position.set(S.u,S.h+.02,-S.v); mk.visible=true; hit(700,900,.08,.15,0,0); } if(edge.up)respawn(marker||World.spawn);
        if(edge.start||paused||replay){} else {
          if(!edge.up&&(edge.y||(Pad.raw&&btn.lb&&edge.a))&&S.mode!=='bail')switchMode()
          accum+=Math.max(0,Math.min(dt,.1)); while(accum+1e-10>=1/240){Foot.step(inp,1/240);accum-=1/240;onEvents();} if(bailed&&S.mode!=='bail'){bailed=false;$('bail').hidden=true;} if(bailed)Skater.rag(dt); else Skater.updatePose(S,inp,dt,Foot.a); record(dt); camera(dt); if(S.mode!=='walk')lessonEv({}); }
        if(nameT>0&&(nameT-=dt)<=0)$('hud').classList.remove('show'); overlay(); }
      Skater.render(); env.follow(Skater.joints[0]); }
    sound(dt); if(noDraw)return;
    // zmiana rozdzielczości zawsze tuż przed rysowaniem, żeby na ekran nie trafiła pusta klatka
    if(playing&&!paused&&!document.hidden&&++frames>90){ if(dt>.024)slow++; else slow=Math.max(0,slow-1); if(slow>70){ slow=0; frames=0; if(qual!=='low'&&rs>.7){ rs=rs>.9?.82:.68; Gfx.scale(rs); } else if(qSet==='auto'&&qual!=='low'){ setQ(qual==='high'?'mid':'low'); try{localStorage.setItem(KEY+'-qa',qual);}catch(e){} } else if(qual==='low'&&pr>.7){ pr=Math.max(.7,pr*.85); size(); } } }
    renderer.info.reset(); env.render(cam,performance.now()/1000);
  }
  addEventListener('pointerdown',audio); lesson();
  window.__game={tick,S,Phys,cam,scene,renderer,Skater,env,setQ,stop(){this.stopped=true;}};
  if(!window.__noLoop) requestAnimationFrame(frame);
});
