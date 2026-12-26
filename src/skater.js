// Postać i deska: gotowa siatka człowieka na szkielecie liczonym ze stanu fizyki (sprężyny i IK), w upadku ragdoll (Verlet).
const Skater = (() => {
  const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
  const J={hips:0,neck:1,head:2,shF:3,elF:4,haF:5,shB:6,elB:7,haB:8,hiF:9,knF:10,anF:11,toF:12,hiB:13,knB:14,anB:15,toB:16}, N=17;
  // wymiary szkieletu odczytane z siatki
  const BP=Body.bones, dist=(a,b)=>Math.hypot(BP[a][0]-BP[b][0],BP[a][1]-BP[b][1],BP[a][2]-BP[b][2]);
  const LT=dist('thL','shL'), LS=dist('shL','ftL'), AU=dist('uaL','faL'), AF=dist('faL','hdL'), HY=BP.pelvis[1], NK=BP.neck[1]-HY, SHW=BP.uaL[0], SHD=BP.neck[1]-BP.uaL[1], SHZ=BP.uaL[2]-BP.neck[2], HW=BP.thL[0], ANK=BP.ftL[1], HDY=BP.head[1]-BP.neck[1], KC=(BP.chest[1]-HY)/NK, KM=(BP.mid[1]-HY)/NK;
  const joints=Array.from({length:N},()=>V()), prev=Array.from({length:N},()=>V());
  const board={pos:V(),q:new THREE.Quaternion(),tilt:0};
  const an={}, D2=Math.PI/180;
  let group,bMesh;
  const leftFront={v:true}, look3=V(1,0,0), toe=[0,0];

  const noise=(c,w,h,n,a)=>{for(let i=0;i<n;i++){const v=Math.random()<.5?0:255;c.fillStyle=`rgba(${v},${v},${v},${Math.random()*a})`;c.fillRect(Math.random()*w,Math.random()*h,1.5,1.5);}};
  const T2=(w,h,fn,srgb)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.redraw=()=>{fn(c.getContext('2d'),w,h);t.needsUpdate=true;};t.redraw();if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;};
  const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
  // ── deska: blat z src/deck.js (21,6 x 81,9 cm, 7 warstw), trucki poszerzone do osi 21,6 cm, kółka 53 mm ──
  function buildBoard(){
    const g=new THREE.Group(), deckG=new THREE.Group(), bin=bytes(BoardM.data), R0=BoardM.rest; BoardM.data=null; g.add(deckG); g.deckG=deckG; g.wheels=[]; g.trucks=[];
    const raw=k=>{ const d=BoardM.parts[k],q=new Int16Array(bin,d.p,d.n*3),n=new Int8Array(bin,d.q,d.n*4),p=new Float32Array(d.n*3),nn=new Float32Array(d.n*3); for(let i=0;i<d.n;i++)for(let a=0;a<3;a++){p[i*3+a]=q[i*3+a]/60000;nn[i*3+a]=n[i*4+a]/127;} return {p,n:nn,u:d.u>=0?new Uint16Array(bin,d.u,d.n*2):null,i:Array.from(new Uint16Array(bin,d.i,d.f)),c:d.c}; };
    const geo=(r,ix=r.i)=>{ const G=new THREE.BufferGeometry(); G.setAttribute('position',new THREE.BufferAttribute(r.p,3)); G.setAttribute('normal',new THREE.BufferAttribute(r.n,3)); if(r.u)G.setAttribute('uv',new THREE.BufferAttribute(r.u,2,true)); G.setIndex(ix); return G; };
    const pick=(r,f)=>{ const o=[]; for(let i=0;i<r.i.length;i+=3) if(f(r.p[r.i[i]*3],r.p[r.i[i]*3+1]))o.push(r.i[i],r.i[i+1],r.i[i+2]); return geo(r,o); };
    const M=(o,k)=>Gfx.patch(new THREE.MeshStandardMaterial(o),k||{});
    const grip=T2(512,128,(c,w,h)=>{ c.fillStyle='#262628';c.fillRect(0,0,w,h);
      // papier zużyty jak w klipie z Session: kurz na całości, a pod stopami i na podgięciach przetarty na szaro
      for(const [x,y,rx,ry,a] of[[.5,.5,.5,.5,.10],[.20,.5,.12,.42,.26],[.71,.5,.13,.42,.26],[.045,.5,.07,.40,.24],[.955,.5,.07,.40,.24]]){ c.save();c.translate(x*w,y*h);c.scale(rx*w,ry*h);const q=c.createRadialGradient(0,0,.1,0,0,1);q.addColorStop(0,`rgba(168,158,142,${a})`);q.addColorStop(.6,`rgba(168,158,142,${a*.6})`);q.addColorStop(1,'rgba(168,158,142,0)');c.fillStyle=q;c.beginPath();c.arc(0,0,1,0,7);c.fill();c.restore(); }
      noise(c,w,h,16000,.24); for(let i=0;i<60;i++){ c.fillStyle=`rgba(190,184,172,${Math.random()*.10})`; const x=(Math.random()<.5?.18+Math.random()*.16:.62+Math.random()*.2)*w; c.beginPath();c.ellipse(x,h*(.25+Math.random()*.5),18+Math.random()*26,5+Math.random()*7,Math.random()*3,0,7);c.fill(); } },true);
    // siedem warstw klonu, środkowa barwiona
    const ply=T2(1024,64,(c,w,h)=>{ const P=['#c59a63','#b98a52','#cfa874','#7d2a22','#cba06a','#b58750','#c79c66']; for(let i=0;i<7;i++){c.fillStyle=P[i];c.fillRect(0,i*h/7,w,h/7+1);c.fillStyle='rgba(60,35,15,.45)';c.fillRect(0,i*h/7,w,1.4);} for(let i=0;i<1500;i++){c.fillStyle=`rgba(70,40,15,${Math.random()*.12})`;c.fillRect(Math.random()*w,Math.random()*h,20+Math.random()*50,1);} },true);
    // grafika blatu ze zdjęcia: nos po lewej, na desce oglądanej od spodu odbity w poziomie
    const art=T2(2048,512,(c,w,h)=>{ c.setTransform(-1,0,0,1,w,0); c.drawImage(Assets.img[LOOK.deck[look.deck][1]],0,0,w,h);
      // starcia od grindów i ślizgów
      c.globalAlpha=.5;for(let i=0;i<90;i++){ const y=h*(.12+Math.random()*.76),x=w*(.36+Math.random()*.16); c.strokeStyle=Math.random()<.7?'#c9a679':'#1c1a18'; c.lineWidth=1+Math.random()*3; c.globalAlpha=.06+Math.random()*.16; c.beginPath();c.moveTo(x,y);c.lineTo(x+w*(.05+Math.random()*.16),y+(Math.random()-.5)*14);c.stroke(); } c.globalAlpha=1; },true); g.art=art;
    const am=M({map:art,roughness:.36}); const mesh=(G,m,p)=>{ const o=new THREE.Mesh(G,m); o.castShadow=o.receiveShadow=true; p.add(o); return o; };
    deckG.position.y=R0; const own=r=>{ const G=new THREE.BufferGeometry(); G.setAttribute('position',new THREE.BufferAttribute(r.p,3)); G.setAttribute('normal',new THREE.BufferAttribute(r.n,3)); G.setAttribute('uv',new THREE.BufferAttribute(r.u,2)); G.setIndex(r.i); return G; }; ply.wrapS=THREE.RepeatWrapping; mesh(own(Deck.grip()),M({map:grip,roughness:.97}),deckG); mesh(own(Deck.edge()),M({map:ply,roughness:.62}),deckG); mesh(own(Deck.graphic()),am,deckG);
    const al=M({color:0x8b9096,metalness:.85,roughness:.5}), st=M({color:0xc9ced2,metalness:.95,roughness:.24}), blk=M({color:0x1c1d1f,metalness:.6,roughness:.4}), bu=M({color:0xd98f1f,roughness:.5}), ur=M({color:0xd8ccb4,roughness:.58}), hub=M({color:0x9c3324,roughness:.6});
    const A=raw('Truck_Aluminium'),S=raw('Truck_Steel'),U=raw('Truck_Bushings'),W=raw('Wheels'), TW=Deck.HW/.1015; for(const r of[A,S])for(let i=2;i<r.p.length;i+=3)r.p[i]*=TW; W.c=[W.c[0],W.c[1],W.c[2]*TW]; mesh(pick(S,(x,y)=>y>-.004),blk,deckG);
    for(const s of[1,-1]){ const t=new THREE.Group(), q=new THREE.Group(); t.position.set(s*.208,R0,0); q.position.x=-s*.208; t.add(q); g.add(t); g.trucks.push(t); const f=x=>x*s>0; mesh(pick(A,f),al,q); mesh(pick(S,(x,y)=>f(x)&&y<=-.004),st,q); mesh(pick(U,f),bu,q); for(const z of[1,-1]){ const w=new THREE.Group(); w.position.set(s*W.c[0],W.c[1],z*W.c[2]); const m=mesh(geo(W),ur,w); if(z<0)m.rotation.y=Math.PI; const h=mesh(new THREE.CylinderGeometry(.0145,.0145,.0305,20).rotateX(Math.PI/2),hub,w); q.add(w); g.wheels.push(w); } }
    return g; }
  // ── postać ──
  const BN=Body.names, bw=BN.map(()=>new THREE.Matrix4()), bi=[], bonesO=[], uaB={}; let skel, mats={}, meshes={}, binB, fine=true;
  const LOOK={who:[['Flanela i czapka'],['Koszulka PTG'],['Kurtka i daszek'],['Szara bluza z kapturem']],
deck:[['Etam Moon','deck_moon'],['Etam Woodlogo','deck_wood'],['Etam Maska','deck_mask'],['Etam Mr. E','deck_mre'],['Etam Mr. E 2','deck_mre2'],['Etam Tygrys','deck_tiger']]};
  const look={who:2,deck:0};
  // gładsza siatka: każdy trójkąt dzielony na cztery, nowe punkty wypchnięte według normalnych (Phong)
  function subdivide(d){ const P=[...d.p],Q=[...d.q],U=[...d.u],SI=[...d.s],SW=[...d.w],ix=[],E=new Map(); const mid=(a,b)=>{ const k=a<b?a*65536+b:b*65536+a; let m=E.get(k); if(m!==undefined)return m; m=P.length/3; E.set(k,m); const pa=[P[a*3],P[a*3+1],P[a*3+2]],pb=[P[b*3],P[b*3+1],P[b*3+2]],na=[Q[a*3],Q[a*3+1],Q[a*3+2]],nb=[Q[b*3],Q[b*3+1],Q[b*3+2]],c=[0,1,2].map(i=>(pa[i]+pb[i])/2); const da=[0,1,2].reduce((s,i)=>s+(c[i]-pa[i])*na[i],0),db=[0,1,2].reduce((s,i)=>s+(c[i]-pb[i])*nb[i],0); for(let i=0;i<3;i++)P.push(c[i]-.62*(da*na[i]+db*nb[i])/2); const n=[0,1,2].map(i=>na[i]+nb[i]),l=Math.hypot(...n)||1; Q.push(n[0]/l,n[1]/l,n[2]/l); U.push((U[a*2]+U[b*2])/2,(U[a*2+1]+U[b*2+1])/2); const W=new Map(); for(const v of[a,b])for(let i=0;i<4;i++){const w=SW[v*4+i];if(w)W.set(SI[v*4+i],(W.get(SI[v*4+i])||0)+w/2);} const o=[...W].sort((x,y)=>y[1]-x[1]).slice(0,4); while(o.length<4)o.push([0,0]); const t=o.reduce((s,x)=>s+x[1],0); SI.push(...o.map(x=>x[0])); SW.push(...o.map(x=>x[1]/t)); return m; };
    for(let i=0;i<d.i.length;i+=3){ const a=d.i[i],b=d.i[i+1],c=d.i[i+2],x=mid(a,b),y=mid(b,c),z=mid(c,a); ix.push(a,x,z,x,b,y,z,y,c,x,y,z); } return {p:P,q:Q,u:U,s:SI,w:SW,i:ix}; }
  const cache={};
  function geom(a,k){ const id=a+k; if(cache[id])return cache[id]; const d=Body.av[a].parts[k],n=d.n,q=new Int16Array(binB,d.p,n*3),m=new Int8Array(binB,d.q,n*4),uv=new Uint16Array(binB,d.u,n*2); let o={p:[],q:[],u:[],s:Array.from(new Uint8Array(binB,d.s,n*4)),w:Array.from(new Uint8Array(binB,d.w,n*4),x=>x/255),i:Array.from(new Uint16Array(binB,d.i,d.f))}; for(let i=0;i<n;i++){ o.p.push(q[i*3]/30000,q[i*3+1]/30000+.9,q[i*3+2]/30000); const l=Math.hypot(m[i*4],m[i*4+1],m[i*4+2])||1; o.q.push(m[i*4]/l,m[i*4+1]/l,m[i*4+2]/l); o.u.push(uv[i*2]/65535,uv[i*2+1]/65535); } if(fine&&k!=='opac')o=subdivide(o);
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(o.q,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2)); g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(o.s,4)); g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(o.w,4)); g.setIndex(o.i); return cache[id]=g; }
  function dress(o){ Object.assign(look,o||{}); for(const k in look) if(!LOOK[k])delete look[k]; for(const k in LOOK) look[k]=((look[k]|0)%LOOK[k].length+LOOK[k].length)%LOOK[k].length; const a=look.who; for(const k in meshes){ const m=meshes[k],has=!!Body.av[a].parts[k]; m.visible=has; if(!has)continue; m.geometry=geom(a,k); const t=k==='body'?'b':k==='head'?'h':'o'; m.material.map=Assets.tex('av'+a+'_'+t,true); if(k!=='opac')m.material.normalMap=Assets.tex('av'+a+'_'+t+'n'); m.material.needsUpdate=true; } bMesh.art.redraw(); }
  // kierunek zgięcia: środkowy staw względem prostej między końcami
  function pole(a,b,c,o){ const d=_p1.copy(c).sub(a), l=d.lengthSq()||1; o.copy(b).sub(a); o.addScaledVector(d,-o.dot(d)/l); return o; } const _p1=V();
  function frame3(o,p,dir,ref){ const y=_f1.copy(dir).normalize(), z=_f2.copy(ref).addScaledVector(y,-ref.dot(y)).normalize(), x=_f3.crossVectors(y,z); o.makeBasis(x,y,z); o.setPosition(p); return o; }
  const _f1=V(),_f2=V(),_f3=V();
  function build(scene,lo){
    fine=!lo; group=new THREE.Group(); group.userData.dyn=1; binB=bytes(Body.data); Body.data=null;
    const B={}; for(const k in BP)B[k]=V(...BP[k]); const bind=BN.map(()=>new THREE.Matrix4()), Z=V(0,0,1), b=n=>bind[BN.indexOf(n)];
    ['pelvis','mid','chest','neck','head','ftL','ftR','toL','toR'].forEach(n=>b(n).setPosition(B[n]));
    for(const s of['L','R']){ const u=B['ua'+s],f=B['fa'+s],h=B['hd'+s],t=B['tip'+s], pl=pole(u,f,h,V()); frame3(b('cl'+s),B['cl'+s],V().copy(u).sub(B['cl'+s]),Z); frame3(b('ua'+s),u,V().copy(f).sub(u),pl); frame3(b('fa'+s),f,V().copy(h).sub(f),pl); frame3(b('hd'+s),h,V().copy(t).sub(h),pl); const H=B['th'+s],K=B['sh'+s],A=B['ft'+s]; frame3(b('th'+s),H,V().copy(K).sub(H),Z); frame3(b('sh'+s),K,V().copy(A).sub(K),Z); }
    for(const s of['L','R']) uaB[s]=b('ua'+s).clone();
    bind.forEach(m=>{ bi.push(m.clone().invert()); const o=new THREE.Bone(); o.matrixAutoUpdate=false; o.matrixWorldAutoUpdate=false; bonesO.push(o); }); skel=new THREE.Skeleton(bonesO,bi);
    const nv=x=>new THREE.Vector2(x,x); mats.body=Gfx.patch(new THREE.MeshStandardMaterial({roughness:1,normalScale:nv(1),normalMap:Assets.tex('av0_bn'),map:Assets.tex('av0_b',true)}),{pack:1}); mats.head=Gfx.patch(new THREE.MeshStandardMaterial({roughness:1,normalScale:nv(.9),normalMap:Assets.tex('av0_hn'),map:Assets.tex('av0_h',true)}),{pack:1}); mats.opac=Gfx.patch(new THREE.MeshStandardMaterial({roughness:.6,alphaTest:.35,side:THREE.DoubleSide,map:Assets.tex('av1_o',true)}),{});
    for(const k of['body','head','opac']){ const m=new THREE.SkinnedMesh(geom(k==='opac'?1:0,k),mats[k]); m.bindMode='detached'; m.bind(skel,new THREE.Matrix4()); m.frustumCulled=false; m.castShadow=m.receiveShadow=true; meshes[k]=m; group.add(m); }
    scene.add(group); bMesh=buildBoard(); bMesh.userData.dyn=1; scene.add(bMesh); dress();
  }
  const _a=V(),_b=V(),_c=V(),UP=V(0,1,0);
  function ik(root,tip,l1,l2,pole,out){ const d=_a.copy(tip).sub(root); let L=d.length(); const M=(l1+l2)*.9985; if(L>M){ d.multiplyScalar(M/L); tip.copy(root).add(d); L=M; } if(L<1e-4)L=1e-4; const x=(l1*l1-l2*l2+L*L)/(2*L), y=Math.sqrt(Math.max(0,l1*l1-x*x)); d.normalize(); const p=_b.copy(pole).addScaledVector(d,-pole.dot(d)).normalize(); out.copy(root).addScaledVector(d,x).addScaledVector(p,y); }
  const q1=new THREE.Quaternion(),q2=new THREE.Quaternion(),e1=new THREE.Euler();
  const F=V(),R=V(),Fa=V(),tmp=V(),ft=[V(),V()],hov=V(),wn=V(),nrm=V(0,1,0),upv=V(),face=V(),ax=V(),dn=V(),flipD=V();

  // miejsca chwytu na desce: [wzdłuż, strona palców +1 / pięt -1]
  const GRB={Melon:{f:[.08,-1]},Mute:{f:[.10,1]},Nosegrab:{f:[.39,0]},Seatbelt:{f:[-.38,.2]},Indy:{b:[-.05,1]},Stalefish:{b:[-.10,-1]},Crail:{b:[.39,0]},Tailgrab:{b:[-.39,0]},'Double Grab':{f:[.12,-1],b:[-.10,1]},'Rocket Air':{f:[.38,-.5],b:[.38,.5]},Truckdriver:{f:[.24,-1],b:[.10,-1]}};
  // Ułożenie rąk: kierunki ramienia i przedramienia w układzie klatki [góra, w stronę przodu deski, przed siebie],
  // kolejno: ramię i przedramię ręki przedniej, ramię i przedramię ręki tylnej. Wzór: nagranie ruchu skatera, mocap.cs.cmu.edu, osoba 134
  // (jazda 03, skręt 08, odpychanie 02, przysiad i skok 05). Lot złagodzony według klipu z Session.
  const ARM={idle:[-.99,.10,.03,-.84,.08,.50,-.99,-.08,.06,-.82,-.02,.55],ride:[-.95,.24,-.10,-.76,.06,.62,-.95,-.20,.05,-.62,.02,.75],turn:[-.68,.69,-.24,-.57,.22,.79,-.76,-.61,.22,-.25,-.38,.89],
    load:[-.92,.30,-.22,-.80,.14,.56,-.84,-.40,-.34,-.58,.06,.80],snap:[-.80,.58,.17,-.45,.22,.84,-.54,-.72,.40,.10,.25,.90],pop:[-.42,.88,.02,.16,.22,.94,-.27,-.93,.08,.12,-.35,.90],
    air:[.22,.92,-.12,.24,.12,.94,.02,-.93,-.22,-.60,-.18,.78],fall:[-.06,.92,-.20,.18,.28,.92,-.26,-.88,-.28,-.60,-.36,.70],land:[-.72,.62,.02,-.46,.30,.82,-.70,-.62,-.10,-.42,-.30,.84],
    grind:[-.30,.92,-.12,.06,.74,.62,-.42,-.88,-.16,-.16,-.78,.58],man:[-.46,.86,-.10,-.10,.66,.70,-.46,-.86,-.12,-.20,-.68,.66],brake:[-.66,.70,.06,-.36,.44,.82,-.72,-.66,.06,-.36,-.42,.82],
    rev:[-.62,.76,-.10,-.20,.30,.92,-.62,-.74,.16,-.16,-.30,.92],wall:[-.48,.84,.10,-.10,.52,.82,-.62,-.74,.06,-.30,-.44,.84],hop:[-.30,.92,.06,.20,.50,.82,-.32,-.92,.02,.10,-.55,.82]};
  // ręce w czasie jednego odepchnięcia, co 0,1 s: tylna ręka idzie do przodu, gdy noga odpycha się w tył
  const PUSHARM=[[-.98,.13,-.17,-.90,.12,.41,-.97,-.14,-.19,-.69,.12,.72],[-.97,.14,-.17,-.90,.13,.42,-.96,-.15,-.24,-.64,.16,.75],[-.98,.14,-.16,-.88,.11,.46,-.95,-.14,-.27,-.66,.16,.73],[-.97,.19,-.16,-.83,.07,.55,-.97,-.18,-.15,-.64,.19,.74],[-.95,.30,-.09,-.81,.09,.58,-.95,-.27,.14,-.22,.34,.91],
    [-.94,.34,.03,-.77,.09,.64,-.89,-.32,.33,.21,.36,.91],[-.92,.40,.05,-.70,.08,.71,-.82,-.25,.52,.43,.42,.80],[-.89,.46,-.01,-.63,.14,.76,-.82,-.10,.57,.52,.49,.71],[-.90,.41,-.14,-.62,.19,.76,-.89,-.02,.45,.47,.49,.73],[-.88,.35,-.31,-.68,.18,.71,-.94,.03,.34,.33,.50,.80]];
  let snap=false; const sm=(a,b,x)=>{x=Phys.clamp((x-a)/(b-a),0,1);return x*x*(3-2*x);};
  const lag=(k,t,r,dt)=>an[k]=snap||an[k]===undefined?t:an[k]+(t-an[k])*(1-Math.exp(-dt*r));
  function spr(k,t,w,z,dt){ const v=k+'_'; if(snap||an[k]===undefined){an[k]=t;an[v]=0;return t;} const n=Math.max(1,Math.ceil(dt*w*3)),h=dt/n; for(let i=0;i<n;i++){ an[v]+=((t-an[k])*w*w-2*z*w*an[v])*h; an[k]+=an[v]*h; } return an[k]; }

  // Punkty spodu deski (blat z podgięciami, trucki, kółka) w układzie deski. Z nich liczymy, jak wysoko deska musi leżeć, żeby nie przecinać rurki ani murka.
  const PTS=(()=>{ const p=[]; for(let i=-10;i<=10;i++)for(const z of[-.1,-.05,0,.05,.1]){ const x=i*.0400; if(Deck.inside(x,z)) p.push([x,BoardM.rest-Deck.T/2+Deck.lift(x,z),z]); } for(const s of[-1,1]){ for(const z of[-.064,-.032,0,.032,.064]) for(const x of[-.022,.022]) p.push([s*.208+x,.015,z]); for(const q of[-1,1]) for(const z of[.067,.099]) for(const [x,y] of[[0,0],[-.0187,.0078],[.0187,.0078],[-.0265,.0265],[.0265,.0265]]) p.push([s*.208+x,y,q*z]); } return p; })();
  function need(e,q,pos){ // o ile podnieść deskę nad krawędzią e, ujemne = tyle luzu
    let m=-9; const x0=e.a[0],y0=e.a[1],dx=e.d[0],dy=e.d[1],r=.028; for(const c of PTS){ _pt.set(c[0],c[1],c[2]).applyQuaternion(q).add(pos); const u=_pt.x-x0,v=-_pt.z-y0,t=u*dx+v*dy; if(t<-.02||t>e.len+.02)continue; const h=e.a[2]+e.sl*t; let top;
      if(e.rail){ const d=Math.abs(-u*dy+v*dx); if(d>=r)continue; top=h-r+Math.sqrt(r*r-d*d); } else { const o=e.n[0]*u+e.n[1]*v; if(o>.004||o<-.7)continue; top=h; } if(top-_pt.y>m)m=top-_pt.y; } return m; }
  const _pt=V();
  // pochylenie nosa w 360 flipie: [część obrotu, kąt]
  const TRE=[[0,.55],[.09,1.05],[.19,1.32],[.29,1.12],[.40,.52],[.50,.20],[.62,-.02],[.76,-.24],[.88,-.28],[1,-.16]];
  const curve=(P,x)=>{ let i=1; while(i<P.length-1&&x>P[i][0])i++; const a=P[i-1],b=P[i],t=Phys.clamp((x-a[0])/(b[0]-a[0]),0,1); return a[1]+(b[1]-a[1])*t*t*(3-2*t); };
  function rest(S,gr,dt){ let n=-9; if(gr){ n=need(S.g.e,board.q,board.pos); const x=S.g.dir>0?S.g.e.next:S.g.e.prev; if(x)n=Math.max(n,need(x,board.q,board.pos)); if(n<-.2)n=0; }
    else { for(const e of World.edges){ const t=(S.u-e.a[0])*e.d[0]+(S.v-e.a[1])*e.d[1]; if(t<-.4||t>e.len+.4)continue; const d=Math.abs((S.v-e.a[1])*e.d[0]-(S.u-e.a[0])*e.d[1]); if(d>.42)continue; const h=e.a[2]+e.sl*Phys.clamp(t,0,e.len); if(S.h<h-.2||S.h>h+.3)continue; const k=need(e,board.q,board.pos); if(k<.2&&k>n)n=k; } n=Math.max(0,n); }
    const o=an.go||0; an.go=snap?n:o+(n-o)*(1-Math.exp(-dt*(n>o?55:gr?26:12))); board.pos.y+=an.go; }

  function ridePose(S,i,dt){
    snap=dt>=1; const cl=Phys.clamp, psi=S.yaw+S.visYaw, air=S.mode==='air', gnd=S.mode==='ground', gr=S.mode==='grind', wall=S.mode==='wall', st=S.stance, T=S.time;
    F.set(Math.cos(psi),0,-Math.sin(psi)); R.set(Math.sin(psi),0,Math.cos(psi)); Fa.copy(R).multiplyScalar(st); leftFront.v=st>0;
    if(!(dt>0))dt=1e-4;
    if(an.st&&an.st!==st&&!snap){ for(let n=0;n<6;n++) for(const e of['','_']){ const g=n%3===1?-1:1,x=an['A'+n+e]; an['A'+n+e]=g*(an['A'+(n+6)+e]||0); an['A'+(n+6)+e]=g*(x||0); } for(const [a,b] of[['h0','h1']]) for(const e of['','_']){ const x=an[a+e]; an[a+e]=an[b+e]; an[b+e]=x; } for(const k of['tw','lz','hx','ln']) for(const e of['','_']) if(an[k+e])an[k+e]=-an[k+e]; const x=an.x0; an.x0=-an.x1; an.x1=-x; an.sl=-(an.sl||0); an.cx=-(an.cx||0); an.tilt=-(an.tilt||0); } an.st=st;
    // ── deska ──
    { let sl=Math.atan(S.slope), dy=0; if(gnd){ const hF=World.ground(S.u+F.x*.215,S.v-F.z*.215),hB=World.ground(S.u-F.x*.215,S.v+F.z*.215); if(Math.abs(hF-hB)<.34&&Math.abs((hF+hB)/2-S.h)<.10){ sl=Math.atan2(hF-hB,.43); dy=(hF+hB)/2-S.h; } } lag('sl',gnd?sl:0,55,dt); lag('dy',gnd?dy:0,70,dt); } lag('cx',gnd?Math.atan(S.cross):0,20,dt);
    q1.setFromEuler(e1.set(an.cx,psi,an.sl,'YZX')); lag('rl',S.rv?.17*Math.sin(Math.PI*Math.min(1,S.rv.T/S.rv.D)):0,40,dt); const steep=air&&S.popT<.34&&S.trick&&S.trick.popped&&!S.ep?(S.nollie?-1:1)*.08*sm(.015,.085,S.popT)*(1-sm(.13,.27,S.popT))*cl(Math.abs(S.bp)/.8,0,1):0; // 360 flip i jemu podobne (wzór: klip z Session): deska staje na tailu, obraca się prawie pionowo do ćwierci obrotu, w połowie leży kołami do góry, a kończy z nosem lekko w dół
    { const Q=S.flip, on=air&&!S.caught&&Q&&Q.rollT&&Math.abs(Q.yawT)>5&&!Q.sp; an.tr=on?Math.min(1,Math.abs(Q.yaw/Q.yawT)):-1; if(on)an.trT=0; else an.trT=(an.trT??9)+dt; }
    lag('sp',an.tr>=0?(S.nollie?-1:1)*curve(TRE,an.tr)-S.bp:steep,an.tr>=0?80:an.trT<.3?16:60,dt); q2.setFromEuler(e1.set(S.br+(an.cr||0),S.by,S.bp+an.sp+S.ep+(an.cp||0)+(S.man?0:an.rl),'YZX'));
    lag('wl',wall?1:0,16,dt); if(wall){ wn.set(S.wall.n[0],0,-S.wall.n[1]); an.wa=Math.asin(cl(wn.dot(R),-1,1)); } if(an.wl>.01){ e1.set((an.wa||0)*an.wl*.96,psi,wall?Math.atan2(S.vh,S.s)*.7*an.wl:0,'YZX'); q1.setFromEuler(e1); }
    nrm.set(0,1,0).applyQuaternion(q1); board.q.copy(q1).multiply(q2);
    board.pos.set(S.u,S.h+an.dy,-S.v); const ap=Math.abs(S.bp+an.sp)+(S.man?0:an.rl);
    if(!gr) board.pos.y+=.2*Math.sin(ap)*(air?Math.max(0,1-S.airT*4):1)+(air?0:Math.abs(Math.sin(an.cx))*.08);
    const fly=air&&!S.caught&&!!S.flip; lag('up',fly?.05+(an.tr>=0?.21*sm(.24,.46,an.tr)*(1-sm(.62,.88,an.tr)):0):0,24,dt); if(an.fl&&!fly&&S.caught){ an.cr_=(an.cr_||0)+(Math.random()<.5?-1:1)*(2.2+Math.random()*1.4); an.cp_=(an.cp_||0)-2.4; } spr('cr',0,24,.32,dt); spr('cp',0,21,.4,dt);
    tmp.set(0,.07,0).applyQuaternion(board.q); board.pos.x-=tmp.x; board.pos.y+=.07-tmp.y+an.up; board.pos.z-=tmp.z; if(wall) board.pos.set(S.u,S.h,-S.v);
    if(gr||air) rest(S,gr,dt); else { an.go=0; }
    if(S.stall) board.pos.y+=S.stall.k==='primo'?.035:-.03;
    // impossible: deska owija się wokół stopy przy tailu
    if(S.flip&&Math.abs(S.flip.pitT)>5&&!S.caught){ const w=Math.sin(Math.min(1,Math.abs(S.ep)/6.28)*Math.PI), e=Math.sign(S.flip.pitT); tmp.set(-.2*e,.1,0); _c.copy(tmp).applyQuaternion(q1).sub(tmp.applyQuaternion(board.q)); board.pos.addScaledVector(_c,w); }
    if(S.cave>=0){ const t=Math.min(1,S.cave/.3); board.pos.y+=.55*(1-t); board.pos.addScaledVector(Fa,.22*(1-t)); }
    board.tilt=lag('tilt',gnd&&!S.stall?S.lean*.17:0,14,dt);

    // ── stopy ──
    const snp=!!S.snap&&gnd, nol=S.load==='nollie'||(air&&S.nollie), rel=air&&S.popT<.30, kick=x=>Deck.lift(x,.098)-.002;
    const X0=S.load==='ollie'?.065:S.load==='nollie'?.335:S.load==='alt'?.20:S.load==='nalt'?.06:rel&&!nol?.225+.075*sm(.03,.11,S.popT):.19, X1=S.load==='ollie'?-.325:S.load==='nollie'?-.075:S.load==='alt'?-.05:S.load==='nalt'?-.21:rel&&nol?-.225-.075*sm(.03,.11,S.popT):-.245;
    lag('x0',X0,rel?20:13,dt); lag('x1',X1,rel?16:13,dt);
    const heel=[S.load==='nollie'?.35:rel&&nol&&S.popT<.13?.75:0, S.load==='ollie'?.35:rel&&!nol&&S.popT<.13?.75:0]; lag('h0',snp&&nol?1:heel[0],snp?40:22,dt); lag('h1',snp&&!nol?1:heel[1],snp?40:22,dt);
    const deck=(x,y,o)=>o.set(x,ANK+.095+kick(x)+y,-st*.055).applyQuaternion(board.q).add(board.pos);
    deck(an.x0,an.h0*.045,ft[0]); deck(an.x1,an.h1*.045,ft[1]);
    // deska do góry kołami albo na boku: stopy na tym, co jest na wierzchu
    { const bu=tmp.set(0,1,0).applyQuaternion(board.q).y; if(S.caught&&!wall&&bu<.5&&(S.stall||(gr&&S.g.dark))){ const y=S.stall&&S.stall.k==='primo'?board.pos.y+.104+ANK:board.pos.y+.075; ft[0].set(S.u+F.x*.2,y,-S.v+F.z*.2); ft[1].set(S.u-F.x*.22,y,-S.v-F.z*.22); } }
    // lot deski: jedna stopa kopie, druga podbija, potem obie czekają nad deską i łapią, przednia pierwsza
    if(fly){ an.ft=(an.fl?an.ft:0)+dt; an.fl=1; } else an.fl=0;
    lag('w0',fly?1:0,fly?36:30,dt); const tre=an.tr>=0||an.trT<.3; lag('w1',fly?1:0,fly?30:tre&&!S.nollie?10:19,dt); const tuckA=an.tuck||0;
    if(an.w0>.004||an.w1>.004){ const Q=S.flip||{}, t=an.ft||0, fi=S.nollie?1:0, tr=S.trick||{}; let pr=1; for(const [a,b] of[[Q.roll,Q.rollT],[Q.yaw,Q.yawT],[Q.pit,Q.pitT]]) if(b)pr=Math.min(pr,Math.abs(a/b)); if(!fly)pr=1;
      if(fly){ an.fk=tr.flips?(tr.flips>0?-1:1):Q.rollT?(-Math.sign(Q.rollT)*st):0; an.sc=tr.shuv?Math.sign(tr.shuv):0; an.fi=fi; }
      const kk=sm(0,.10,t)*(1-sm(.19,.38,t)), sc=sm(0,.055,t)*(1-sm(.12,.28,t)), Y=S.h+ANK+.205+.19*tuckA-.12*sm(.62,1,pr);
      for(let f=0;f<2;f++){ hov.set(S.u,Y+(f?-.015:0),-S.v).addScaledVector(F,(f?-1:1)*(.20+.10*tuckA*(1-sm(.70,1,pr)))).addScaledVector(Fa,-.055); if(f===fi)hov.y+=.17*(1-sm(.12,.26,t)); if(f===an.fi&&an.fk){ hov.addScaledVector(F,(f?-1:1)*.15*kk).addScaledVector(Fa,an.fk*.27*kk).y+=.05*kk; } else if(an.sc&&f!==an.fi){ hov.addScaledVector(Fa,an.sc*.15*sc).addScaledVector(F,(f?-1:1)*.03*sc).y-=.03*sc; } if(tre&&f!==fi){ const b=sm(.05,.3,t); hov.addScaledVector(F,(f?-1:1)*.13*b).addScaledVector(Fa,-.05*b).y+=.07*b; }   // noga, która zakręciła deską, zostaje z tyłu i łapie jako druga
        ft[f].lerp(hov,f?an.w1:an.w0); } an.kk=fly?kk:0; } else an.kk=0;
    const at0=1-an.w0, at1=1-an.w1;
    // stopy i ciężar ciała idą za gałkami, więc postać reaguje także na postoju
    { const lf=st>0||Phys.cfg.fb, q=[lf?i.lx:i.rx,lf?i.ly:i.ry,lf?i.rx:i.lx,lf?i.ry:i.ly], on=S.caught&&!air?1:0; an.s=an.s||[0,0,0,0]; q.forEach((v,n)=>{an.s[n]+=(v*on-an.s[n])*(1-Math.exp(-dt*16));});
      ft[0].addScaledVector(F,an.s[1]*.045).addScaledVector(R,an.s[0]*.04); ft[1].addScaledVector(F,an.s[3]*.045).addScaledVector(R,an.s[2]*.04); }
    // stopa zdjęta z deski, airwalk
    lag('oF',S.one&2?1:0,14,dt); lag('oB',S.one&1?1:0,14,dt); if(an.oF>.01) ft[0].addScaledVector(F,.26*an.oF).addScaledVector(Fa,.16*an.oF).y+=.10*an.oF; if(an.oB>.01) ft[1].addScaledVector(F,-.30*an.oB).addScaledVector(Fa,-.10*an.oB).y-=.05*an.oB;
    // boneless, fastplant, no comply: przednia stopa odbija się od ziemi
    { const pl=S.plant&&S.plant.T<.12?1:0; lag('pl',pl,pl?40:12,dt); if(an.pl>.02&&S.plant){ an.px=S.plant.u+F.x*.42+Fa.x*.26; an.pz=-S.plant.v+F.z*.42+Fa.z*.26; an.py=World.ground(an.px,-an.pz)+ANK; } if(an.pl>.02){ hov.set(an.px,an.py,an.pz); ft[0].lerp(hov,an.pl); } }
    // hippie jump i caveman: ciało skacze osobno
    const hj=S.hippie>=0?Math.sin(Math.min(1,S.hippie/.58)*Math.PI):0, cv=S.cave>=0?Math.sin(Math.min(1,S.cave/.42)*Math.PI):0; if(hj||cv) for(const f of ft) f.y+=hj*.62+cv*.38;
    // odpychanie: noga na desce ugina się i niesie ciężar, druga stoi na ziemi w miejscu, wyrzuca w tył i przechodzi nisko do przodu.
    // Przy trzymanym przycisku stopa nie wraca na deskę, tylko od razu idzie do następnego kroku.
    const P=S.push>=0?S.push:-1, on=P>=0&&(P<.70||S.pushC)?1:0; lag('push',on,on?12:8,dt); const pu=an.push; let bFoot=ft[1], contact=0;
    if(P>=0&&(an.pt===undefined||P<an.pt)){ an.f0=an.pt<8&&an.pt>.5?.10:0; an.fx=.33; an.tl=0; an.tx=0; } an.pt=P>=0?P:9; lag('pc',S.pushC?1:0,16,dt);
    const eP=lag('eP',P>=0?sm(.12,.34,P)*(1-sm(.60,.92,P)):0,18,dt);
    if(P>=0||pu>.015){ const t=P>=0?P:.95, C=1.02; let x,y,hb=0,ap=0;
      if(t<.17){ const k=sm(0,.17,t); x=-.25+.58*k; y=.13*Math.sin(k*Math.PI)+.09*(1-k); if(an.f0){ x=.33;y=0; } }
      else if(!an.tl&&t<.50&&an.fx>-.44){ an.fx-=Math.max(1.7,S.s)*dt; x=an.fx; y=0; contact=1; hb=sm(.10,-.40,x); }
      else { if(!an.tl){an.tl=Math.min(t,.50);an.tx=an.fx;} const T0=an.tl, a=sm(T0-.04,T0+.15,t), up=sm(T0-.02,T0+.17,t); x=an.tx+(-.42-an.tx)*a; y=.43*up; ap=up*(1-sm(T0+.20,.88,t)); hb=1-up;
        const k=sm(T0+.17,.87,t), w=sm(.79,C,t), xc=x+(.06-x)*k+.27*w, yc=y+(.20-y)*k-.20*w*w, r=sm(T0+.17,.90,t), xr=x+(-.25-x)*r, yr=y+(.09-y)*r+.07*Math.sin(r*Math.PI), q=an.pc; x=xr+(xc-xr)*q; y=yr+(yc-yr)*q; ap*=1-.35*k; }
      const lat=.195-.10*(1-contact)*sm(-.25,-.55,x), gx=S.u+F.x*x+Fa.x*lat,gz=-S.v+F.z*x+Fa.z*lat; hov.set(gx,Math.max(World.ground(gx,-gz),S.h-.2)+ANK+y+hb*.085,gz); bFoot.lerp(hov,sm(0,1,Math.min(1,pu*1.35))); an.hb=hb*pu; an.ap=ap*pu; } else an.hb=an.ap=0;

    // ── ciężar ciała: biodra na sprężynie, uginają się od prędkości lądowania ──
    if(S.landT<(an.lT??9)-1e-6&&gnd&&!snap){ an.y_=(an.y_||0)-Math.min(3.4,S.impact*5.2); an.ld=S.impact; an.la=.10+.62*sm(.12,.85,S.impact); for(const k of[0,3,6,9])an['A'+k+'_']=(an['A'+k+'_']||0)-S.impact*(k%6?6:4); an.lx_=(an.lx_||0)+S.impact*3.2; } an.lT=S.landT;
    if(air&&!an.wasAir) an.v0=Math.max(1.6,Math.abs(S.vh)); an.wasAir=air; if(air&&S.vh>an.v0)an.v0=S.vh;
    const pop=air&&S.popT<.12, tk=air?1-sm(.25,1.12,S.vh>0?Math.max(0,S.vh-1.1)/Math.max(.6,an.v0-1.1):(.1-S.vh)/(an.v0||2)):0; lag('tuck',pop?0:tk,24,dt);
    const RV=S.rv, rk=RV?cl(RV.T/RV.D,0,1):1; if(RV)an.rvd=RV.d; const hold=(air&&S.caught&&!S.plant)||!!S.load&&gnd, grabs=hold&&(i.lb||i.rb), land=gnd&&S.landT<.25+1.1*(an.la||0), ab=gnd?(an.la||0)*(1-sm(.22+.30*(an.la||0),.52+.85*(an.la||0),S.landT)):0, wob=Math.sin(T*3.1)*.6+Math.sin(T*5.3+1)*.4, sp=Math.abs(S.s);
    let th=.885-.012*Math.min(6,sp)*.6-.05*Math.abs(S.steer)*Math.min(1,sp/2)-(S.man?.06:0)-(S.braking?.10:0)-.05*pu-.20*eP+Math.sin(T*1.9)*.004; if(sp<.3)th=Math.min(.945,th+.03);
    if(snp)th=1.0; else if(S.load)th=.905-.415*S.crouch; else if(gnd)th-=.10*S.crouch+.64*ab; if(gr)th=.665+.012*wob+.05*sm(.5,1.6,S.g.T||0)-.075*sm(.1,.34,Math.abs(S.bp)); if(air)th=pop?.955:S.popT<9?.945-(fly||an.w0>.3?.225:.43)*an.tuck:.88-.14*an.tuck; if(wall)th=.76; if(RV)th=.80; if(S.stall)th=.82; if(S.plant&&air)th=.95; if(grabs)th=.46; if(hj||cv)th=.90-.30*Math.max(hj,cv);
    const om=snp?46:pop?34:air?19:land?13:S.load?10:12; spr('y',th,om,snp||pop?.9:land?.80:.85,dt); an.y=cl(an.y,.42,1.0);
    const cr=cl((.905-an.y)/.40,-.2,1);
    spr('ln',gnd?S.lean:0,9,.75,dt); lag('nx',gnd||gr?nrm.x*.7:0,9,dt); lag('nz',gnd||gr?nrm.z*.7:0,9,dt); upv.set(an.nx,1,an.nz).normalize();
    lag('tk',grabs?1:0,13,dt); const GP=GRB[air&&S.grabN]||GRB.Indy; lag('gx',grabs?(GP.f||GP.b)[0]:0,13,dt);
    const hips=joints[J.hips]; tmp.copy(ft[0]).add(ft[1]).multiplyScalar(.5); const fw=lag('fw',pu>.3?.0:.6,10,dt), ta=air?an.tuck:0;
    hips.set(S.u+(tmp.x-S.u)*fw,S.h,-S.v+(tmp.z+S.v)*fw).addScaledVector(upv,an.y); hips.y+=hj*.46+cv*.34;
    // biodra cofają się przy przysiadzie, a przy jeździe wychylają w stronę skrętu
    spr('hx',.03+(an.s[1]+an.s[3])*.05+(S.man?-.10*S.man.d:0)+.10*pu+.06*eP-(S.load==='ollie'?.05:S.load==='nollie'?-.05:0)-(S.braking?.10:0)+(pop?(S.nollie?-.02:.05):0)+.20*lag('bo',air&&S.caught?Phys.clamp(S.bp,-.6,.6):0,16,dt),11,.8,dt);
    // przy odpychaniu ciężar stoi nad nogą na desce, a biodro nogi odpychającej wypada nad jej stopą, dzięki temu kolano nie ucieka do środka
    hips.addScaledVector(Fa,(-.055-.21*Math.max(0,cr)-.05*ta)*(1-pu)+.02*pu).addScaledVector(R,an.ln*.27+(an.s[0]+an.s[2])*.04).addScaledVector(F,an.hx);
    { let gx=0,gz=0; if(gr&&S.g.e){ const e=S.g.e,k=(S.u-e.a[0])*e.d[0]+(S.v-e.a[1])*e.d[1]; gx=(e.a[0]+e.d[0]*k-S.u)*.55; gz=-(e.a[1]+e.d[1]*k-S.v)*.55; const b=-S.bp*.62; gx+=F.x*b; gz+=F.z*b; } lag('wx',gx,11,dt); lag('wz',gz,11,dt); hips.x+=an.wx; hips.z+=an.wz; }
    if(an.wl>.01&&wn.lengthSq()){ tmp.copy(ft[0]).add(ft[1]).multiplyScalar(.5).addScaledVector(wn,.50).addScaledVector(UP,.52); hips.lerp(tmp,an.wl); }

    // ── tułów: pochylenie i skręt barków z bezwładnością ──
    spr('lx',snp?.30:.27+(gnd&&S.load?.95:.72)*Math.max(0,cr)*(1-pu)+(pop?.42:.62*ta)+(S.braking?.1:0)-(S.stall?.1:0)+(gr?.22:0)+(RV?.18:0),snp?18:12,.66,dt); spr('lz',.04+.20*pu+.88*eP+(S.man?-.16*S.man.d:0)-(S.load==='ollie'?.06:S.load==='nollie'?-.08:0)+(S.braking?-.18:0),10,.7,dt);
    const turn=(i.lt-i.rt), tw=.38+.98*pu+(air?.10+.24*ta:0)+(RV?-1.15*Math.sin(Math.PI*Math.min(1,rk))*RV.d*st*RV.A/Math.PI:0)+(gnd&&!S.load?turn*.42*st*Math.min(1,sp/1.5):0)-(S.load?turn*.50*st*sm(0,.2,S.wind):0)+(air?cl(S.spin*st*.15,-.95,.95)-(an.w0>.3?.34*(an.sc||0)*st:0):0)+cl(Phys.wrap(S.by)*st*(gr?.78:S.braking?.62:air&&S.caught?.4:0),-1.25,1.25); spr('tw',tw,RV?22:air?13:10,.74,dt); const lt=an.tw*.8*(1-pu), lF=Math.cos(lt), lS=Math.sin(lt);
    const up=dn.copy(upv).addScaledVector(Fa,an.lx*lF+an.tk*.75).addScaledVector(F,an.lx*lS+an.lz+an.tk*an.gx*1.5).addScaledVector(R,an.ln*.24).addScaledVector(wn,an.wl*.35).normalize();
    const neck=joints[J.neck].copy(hips).addScaledVector(up,NK);
    face.copy(Fa).multiplyScalar(Math.cos(an.tw)).addScaledVector(F,Math.sin(an.tw)); face.addScaledVector(up,-face.dot(up)).normalize();
    ax.copy(F).multiplyScalar(Math.cos(an.tw)).addScaledVector(Fa,-Math.sin(an.tw)); ax.addScaledVector(up,-ax.dot(up)).normalize();

    // ── ręce: równowaga, zamach przy wybiciu, opóźnienie przy lądowaniu ──
    const A=RV?ARM.rev:snp?ARM.snap:wall?ARM.wall:hj||cv?ARM.hop:gr?ARM.grind:air?(S.popT<.13?ARM.pop:S.vh>-1.7?ARM.air:ARM.fall):S.load?ARM.load:S.man?ARM.man:S.braking?ARM.brake:land&&(an.ld||0)>.2?ARM.land:sp<.35?ARM.idle:ARM.ride;
    // luz: ręce lekko pływają, odpowiadają na przyspieszenie, a przedramię spóźnia się za ramieniem
    const lz=gnd&&!S.load&&pu<.3?1:.35, cy=lag('cy',(S.s-(an.ps??S.s))/Math.max(dt,.004),4,dt), sw=cl(cy*.04,-.16,.16)*lz; an.ps=S.s;
    const wb=(gr||S.man?.17:.03)*wob, stp=A===ARM.ride?cl(Math.abs(S.steer)*Math.min(1,sp/2),0,1)*.8:0, w=snp?20:S.popT<.2&&air?17:air?12:9;
    const pt=P<0?-1:P<.17?P/.17*2.3:2.3+(P-.17)*11.5, p0=Math.min(8,Math.floor(Math.max(0,pt))), pk=cl(pt-p0,0,1);
    for(let n=0;n<12;n++){ let v=A[n]+(ARM.turn[n]-A[n])*stp; if(pu>.02&&pt>=0)v+=(PUSHARM[p0][n]+(PUSHARM[p0+1][n]-PUSHARM[p0][n])*pk-v)*Math.min(1,pu*1.3); const c=n%3, fo=n%6>2; if(c===0)v+=(n<6?1:-1)*wb+(fo?.05:.02)*lz*Math.sin(T*(.7+n*.05)+n); if(c===2)v+=(fo?.07:.04)*lz*Math.sin(T*(.8+n*.04)+n*2)-sw*(fo?1.4:1); spr('A'+n,v,fo?w*.85:w,.62,dt); }
    const el0=n=>Math.acos(cl(-an['A'+n]/(Math.hypot(an['A'+n],an['A'+(n+1)],an['A'+(n+2)])||1),-1,1)), shr=a=>.045*sm(.7,1.6,a), aF=el0(0), aB=el0(6);
    joints[J.shF].copy(neck).addScaledVector(ax,SHW-.015*sm(.7,1.6,aF)).addScaledVector(up,-SHD+shr(aF)).addScaledVector(face,SHZ); joints[J.shB].copy(neck).addScaledVector(ax,-SHW+.015*sm(.7,1.6,aB)).addScaledVector(up,-SHD+shr(aB)).addScaledVector(face,SHZ);
    aU.copy(up).multiplyScalar(.4).addScaledVector(UP,.6).normalize(); aX.copy(ax).addScaledVector(aU,-ax.dot(aU)).normalize(); aZ.copy(face).addScaledVector(aU,-face.dot(aU)).addScaledVector(aX,-face.dot(aX)).normalize();
    const seg=(o,a,n,L)=>{ tmp.set(0,0,0).addScaledVector(aU,an['A'+n]).addScaledVector(aX,an['A'+(n+1)]).addScaledVector(aZ,an['A'+(n+2)]).normalize(); joints[o].copy(joints[a]).addScaledVector(tmp,L); };
    seg(J.elF,J.shF,0,AU); seg(J.haF,J.elF,3,AF); seg(J.elB,J.shB,6,AU); seg(J.haB,J.elB,9,AF);
    // głowa: patrzy tam, dokąd jedzie, przed trikiem na deskę
    { const v=Math.hypot(S.vu,S.vv); tmp.copy(F); if(air&&v>.8)tmp.set(S.vu/v,0,-S.vv/v); const w=S.load?.45:air?.38:gr?.18:sp<.35?.55:.22, dw=S.load?.50:air?.58-.2*an.tuck:gr?.36:pu>.3?.18:.20; tmp.multiplyScalar(1-w*.6).addScaledVector(Fa,w).addScaledVector(UP,-dw); if(sp<.35&&gnd&&!S.load)tmp.addScaledVector(ax,Math.sin(T*.37)*.35); tmp.normalize(); const k=snap?1:1-Math.exp(-dt*9); look3.lerp(tmp,k).normalize(); }
    joints[J.head].copy(neck).addScaledVector(tmp.copy(up).addScaledVector(UP,.55+.8*an.tk).normalize(),.172).addScaledVector(face,.022);
    lag('gL',i.lb&&hold?1:0,18,dt); lag('gR',i.rb&&hold?1:0,18,dt);
    { const lf=st>0; let gF=lf?an.gL:an.gR, gB=lf?an.gR:an.gL; const G=GRB[S.grabN]||GRB.Indy, both=gF>.02&&gB>.02, gf=both?G.f||[.12,-1]:G.f||[.1,-1], gb=G.b||[-.05,1];
      const pt=(a,o)=>o.set(a[0],.10+(Math.abs(a[0])>.3?.05:0),a[1]*.1*st).applyQuaternion(board.q).add(board.pos);
      // ręka omija nogi: sięga przed ciałem albo za nim
      const reach=(j,a,g)=>{ const h=joints[j]; h.lerp(pt(a,tmp),g*.97); if(a[1]<0)return; const d=tmp.copy(h).sub(hips).dot(Fa), m=.24*g*cl((h.y-hips.y+.62)/.25,0,1); if(d<m) h.addScaledVector(Fa,m-d); };
      if(gF>.02) reach(J.haF,gf,gF); if(gB>.02) reach(J.haB,gb,gB); }
    // chwyt przesuwa dłoń, więc łokieć liczy się wtedy od nowa
    { const pl=hov.copy(face).multiplyScalar(-.55).addScaledVector(UP,-.2); if(an.gL>.02||an.gR>.02) for(const [s,h,e,g] of[[J.shF,J.haF,J.elF,.6],[J.shB,J.haB,J.elB,-.6]]){ _d1.copy(pl).addScaledVector(ax,g); ik(joints[s],joints[h],AU,AF,_d1,joints[e]); } }

    // ── nogi ──
    // miednica skręca się w połowie między stopami a barkami
    tmp.copy(ft[0]).sub(bFoot); tmp.y=0; if(tmp.lengthSq()>.01)tmp.normalize(); else tmp.copy(ax); if(tmp.dot(ax)<0)tmp.multiplyScalar(-1); tmp.lerp(ax,.5+.45*pu); tmp.addScaledVector(up,-tmp.dot(up)*.8).normalize();
    // biodra nie wyżej, niż pozwala noga stojąca na desce lub na ziemi
    for(const [f,s,w] of[[ft[0],1,1],[bFoot,-1,contact?1:1-pu]]){ if(w<.05||an.w0>.5)continue; const hx=hips.x+tmp.x*HW*s-f.x,hz=hips.z+tmp.z*HW*s-f.z,m=.792*.792-hx*hx-hz*hz,y=f.y+Math.sqrt(Math.max(.01,m)); if(hips.y>y){ const d=Math.min((hips.y-y)*w,s<0&&pu>.05?.035:9); hips.y-=d; for(const j of[1,2,3,4,5,6,7,8])joints[j].y-=d; } }
    joints[J.hiF].copy(hips).addScaledVector(tmp,HW); joints[J.hiB].copy(hips).addScaledVector(tmp,-HW);
    // Kostka przechyla się na bok najwyżej o ok. 32 stopnie od linii nogi. Przy stromej desce but opiera się krawędzią podeszwy, zamiast stawać razem z deską.
    { const bu=nrm.set(0,1,0).applyQuaternion(board.q); if(bu.y<.2)bu.set(0,1,0); for(const [f,j,k,w] of[[ft[0],J.hiF,0,at0],[bFoot,J.hiB,1,at1*(1-pu)]]){ const o=footUp[k].set(0,1,0).lerp(bu,w).normalize(); leg.copy(joints[j]).sub(f).normalize(); const a=o.angleTo(leg), m=.56; if(w>.3&&a>m){ hov.copy(o); o.lerp(leg,1-Math.sin(m)/Math.sin(Math.min(1.5,a))*.999).normalize(); f.addScaledVector(o,ANK).addScaledVector(hov,-ANK+.045*Math.sin(hov.angleTo(o))); } } }
    joints[J.anF].copy(ft[0]); joints[J.anB].copy(bFoot);
    // kierunek palców
    tmp.set(0,0,st).applyQuaternion(board.q); const tF=_d1.copy(Fa).lerp(tmp,at0*.999).normalize().addScaledVector(F,(S.load==='ollie'?.75:.42)+1.7*pu+.55*(an.kk||0)*(an.fi===0?1:0)).normalize(), tB=_d2.copy(Fa).lerp(tmp,at1*(1-pu)).normalize().multiplyScalar(1-.72*pu).addScaledVector(F,-.04+2.4*pu).normalize();
    { toe[0]=an.h0*at0; toe[1]=Math.max(an.h1*at1*(1-pu),(an.hb||0)*.9)+(fly?.25*an.w1:0); if((an.ap||0)>.01){ const a=an.ap*1.05,c=Math.cos(a),q=Math.sin(a); tB.addScaledVector(footUp[1],-tB.dot(footUp[1])).normalize(); hov.copy(tB); tB.multiplyScalar(c).addScaledVector(footUp[1],-q); footUp[1].multiplyScalar(c).addScaledVector(hov,q); } [[tF,0],[tB,1]].forEach(([t,k])=>{ t.addScaledVector(footUp[k],-t.dot(footUp[k])).normalize(); if(toe[k]>.01){ const a=toe[k]*.62,c=Math.cos(a),s=Math.sin(a); hov.copy(t); t.multiplyScalar(c).addScaledVector(footUp[k],-s); footUp[k].multiplyScalar(c).addScaledVector(hov,s); } }); }
    // stopy oderwane od deski: palce opadają w dół
    [[tF,0,an.w0],[tB,1,an.w1]].forEach(([t,k,w])=>{ const a=(k?.42:.50)*w*(1-(k===an.fi?.5*(an.kk||0):0)); if(!air||a<.02)return; const c=Math.cos(a),q=Math.sin(a); hov.copy(t); t.multiplyScalar(c).addScaledVector(footUp[k],-q); footUp[k].multiplyScalar(c).addScaledVector(hov,q); });
    ik(joints[J.hiF],joints[J.anF],LT,LS,hov.copy(tF).multiplyScalar(.6).addScaledVector(Fa,.55*(1-.8*pu)).addScaledVector(F,.12+.8*pu+.95*ta),joints[J.knF]); ik(joints[J.hiB],joints[J.anB],LT,LS,hov.copy(tB).multiplyScalar(.5).addScaledVector(Fa,.55*(1-pu)).addScaledVector(F,-.10+pu*.9-.95*ta).addScaledVector(UP,-.7*pu),joints[J.knB]);
    joints[J.toF].copy(joints[J.anF]).addScaledVector(tF,.15); joints[J.toB].copy(joints[J.anB]).addScaledVector(tB,.15);
    if(bMesh)bMesh.wheels.forEach(w=>w.rotation.z-=S.s*dt/.0265*(S.mode==='bail'?0:1));
  }
  const _d1=V(),_d2=V(), aU=V(),aX=V(),aZ=V(), leg=V();

  // ── chód i bieg: krok liczony z fazy w fizyce, deska niesiona pod prawą ręką ──
  const wk={}, D=V(), RT=V(), bm=new THREE.Matrix4(), bx=V(), by=V(), bz=V();
  const ease=(k,t,r,dt,sn)=>wk[k]=sn||wk[k]===undefined?t:wk[k]+(t-wk[k])*(1-Math.exp(-dt*r));
  const TOE=.25, HEEL=.08;
  function walkPose(S,i,dt){
    const sn=dt>=1, cl=Phys.clamp, w=S.walk, lf=S.stance>0, sF=lf?-1:1, T=S.time, air=w.fall; leftFront.v=lf; if(!(dt>0))dt=1e-4;
    D.set(Math.cos(S.yaw),0,-Math.sin(S.yaw)); RT.set(Math.sin(S.yaw),0,Math.cos(S.yaw));
    const sp=ease('sp',Math.hypot(S.vu,S.vv)*(S.s>.05||air?1:0),12,dt,sn), mv=cl(sp/.7,0,1), run=sm(2.1,3.7,sp), len=.42+.23*sp, beta=.61-.24*run, A=beta*len*mv, up=ease('air',air?1:0,air?20:14,dt,sn), dip=(w.land||0)>1?.16*cl(w.land/6,.2,1)*sm(0,.07,w.lt)*(1-sm(.10,.42,w.lt)):0;
    const lean=ease('ln',.045+.02*sp+.07*run,7,dt,sn), bob=mv*(.016+.028*run)*Math.cos(w.ph*Math.PI*4+(run>.5?.9:.3));
    const hy=ease('hy',S.h,16,dt,sn||air), hips=joints[J.hips].set(S.u,hy+.925-.03*mv-.05*run+bob-dip-.02*up,-S.v).addScaledVector(RT,Math.sin(w.ph*Math.PI*2)*.018*mv*(1-run)+(1-mv)*.012*Math.sin(T*.7));
    // stopy: podpór, odbicie z palców, przeniesienie
    const foot=[0,1].map(k=>{ const p=((w.ph+(k?.5:0))%1+1)%1, side=k?-sF:sF; let x,y=0,h=0; if(p<beta){ const q=p/beta; x=A*(1-2*q); h=sm(.62,1,q)*mv; } else { const t=(p-beta)/(1-beta); x=-A*Math.cos(Math.PI*t); y=(.075+.17*run)*Math.sin(Math.PI*Math.pow(t,.8))*mv; h=(1-sm(.05,.55,t))*mv; }
      x+=(1-mv)*(k?-.05:.06)+lean*.3; const sd=side*(.085+.02*(1-mv)), at=d=>{ const h=World.ground(S.u+D.x*d+RT.x*sd,S.v-D.z*d-RT.z*sd), e=sd+side*.05; return Math.max(h,World.ground(S.u+D.x*d+RT.x*e,S.v-D.z*d-RT.z*e)); };
      // but nie wchodzi w ścianę (krok się skraca), a na stopniu staje cały na wyższym poziomie
      if(!air){ const top=Math.max(S.h,World.ground(S.u,S.v))+.405; let a=0,b=0; const F=x+TOE, B=x-HEEL; while(a<F&&at(a+.03)<=top)a+=.03; while(b>B&&at(b-.03)<=top)b-=.03; if(a<F)x=Math.max(a-TOE,-.12); else if(b>B)x=Math.min(b+HEEL,.12); }
      const o=ft[k].set(S.u,0,-S.v).addScaledVector(D,x).addScaledVector(RT,sd);
      let g=-9; for(const d of[-HEEL,0,TOE*.5,TOE]){ const q=at(x+d); if(q<=S.h+.45&&q>g)g=q; } if(g<S.h-.45)g=S.h; g=ease('g'+k,g,g>(wk['g'+k]??g)?45:p<beta?30:14,dt,sn||air); const ya=g+ANK+y+h*(.055+.04*run), yb=hy+ANK+(k?.10:.24)*(w.jump?1:.5); o.y=ya+(yb-ya)*up; if(up>.02)o.addScaledVector(D,(k?-.16:.14)*up); return {x,h:h*(1-up)+.45*up}; });
    // tułów i barki obracają się przeciwnie do nóg
    upv.set(0,1,0).addScaledVector(D,lean+dip*1.6).normalize(); const tw=mv*(.13+.10*run)*Math.cos(w.ph*Math.PI*2)*(lf?1:-1); face.copy(D).multiplyScalar(Math.cos(tw)).addScaledVector(RT,Math.sin(tw)); face.addScaledVector(upv,-face.dot(upv)).normalize(); ax.crossVectors(face,upv).normalize().multiplyScalar(sF);
    const neck=joints[J.neck].copy(hips).addScaledVector(upv,NK);
    joints[J.shF].copy(neck).addScaledVector(ax,SHW).addScaledVector(upv,-SHD).addScaledVector(face,SHZ); joints[J.shB].copy(neck).addScaledVector(ax,-SHW).addScaledVector(upv,-SHD).addScaledVector(face,SHZ);
    const L0=Math.max(.2,len), pl=_d2.copy(face).multiplyScalar(-1).addScaledVector(UP,-.35);
    const arm=(sh,ha,el,sg,f,a,e)=>{ const L=Math.sqrt(AU*AU+AF*AF+2*AU*AF*Math.cos(e)); joints[ha].copy(joints[sh]).addScaledVector(UP,-L*Math.cos(a)*Math.cos(f)).addScaledVector(ax,sg*L*Math.sin(a)).addScaledVector(face,L*Math.sin(f)); ik(joints[sh],joints[ha],AU,AF,_d1.copy(pl).addScaledVector(ax,sg*.25),joints[el]); };
    const free=lf?0:1, sw=k=>cl(-foot[k].x/L0*(1.0+.7*run),-1,1)*mv; // ręka wolna macha, prawa trzyma deskę
    const F0=[J.shF,J.haF,J.elF,1],B0=[J.shB,J.haB,J.elB,-1], fr=free===0?F0:B0, bo=free===0?B0:F0;
    arm(...fr,.06+sw(free)*.62+.55*up,.12+.05*run+.5*up,.28+1.15*run+.3*up); arm(...bo,.04+sw(1-free)*.16,.20,.62);
    // deska: blat pionowo przy biodrze, nos w przód i lekko w górę, a przy ścianie wyżej, żeby w nią nie wszedł
    const hd=joints[bo[1]]; let fr2=.5; for(let d=.1;d<.5;d+=.05)if(World.ground(S.u+D.x*d+RT.x*.25,S.v-D.z*d-RT.z*.25)>S.h+.6){fr2=d-.05;break;} const nose=ease('ns',Math.acos(cl(fr2/.45,.3,1)),9,dt,sn); bx.copy(D).multiplyScalar(Math.cos(nose)).addScaledVector(UP,Math.sin(nose)+.20+.05*Math.sin(w.ph*Math.PI*4)*mv).normalize(); by.copy(RT).multiplyScalar(-1).addScaledVector(UP,.10); by.addScaledVector(bx,-by.dot(bx)).normalize(); bz.crossVectors(bx,by); board.q.setFromRotationMatrix(bm.makeBasis(bx,by,bz)); board.pos.copy(hd).addScaledVector(UP,.075).addScaledVector(D,.03).addScaledVector(RT,.035); board.tilt=0;
    // głowa: przed siebie, na postoju rozgląda się
    tmp.copy(D).addScaledVector(UP,-.10).addScaledVector(RT,(1-mv)*.35*Math.sin(T*.45)).normalize(); look3.lerp(tmp,sn?1:1-Math.exp(-dt*7)).normalize(); joints[J.head].copy(neck).addScaledVector(tmp.copy(upv).addScaledVector(UP,.8).normalize(),.172).addScaledVector(face,.022);
    // nogi
    joints[J.hiF].copy(hips).addScaledVector(RT,sF*HW).addScaledVector(D,foot[0].x*.10); joints[J.hiB].copy(hips).addScaledVector(RT,-sF*HW).addScaledVector(D,foot[1].x*.10);
    for(const k of[0,1]){ const an2=k?J.anB:J.anF, hp=joints[k?J.hiB:J.hiF], side=k?-sF:sF; joints[an2].copy(ft[k]); const a=foot[k].h*.62, c=Math.cos(a), q=Math.sin(a); tmp.copy(D).addScaledVector(RT,side*.13).normalize(); footUp[k].set(0,1,0); _c.copy(tmp).multiplyScalar(c).addScaledVector(UP,-q); footUp[k].multiplyScalar(c).addScaledVector(tmp,q); toe[k]=foot[k].h; ik(hp,joints[an2],LT,LS,hov.copy(D).addScaledVector(RT,side*.10),joints[k?J.knB:J.knF]); joints[k?J.toB:J.toF].copy(joints[an2]).addScaledVector(_c,.15); }
  }
  // Przejście między jazdą a chodem: przez chwilę ciało płynie z poprzedniego ułożenia do nowego.
  const mj=joints.map(()=>V()), mb={pos:V(),q:new THREE.Quaternion(),lf:true}; let mix=0, was=null; const PAIR=[[3,6],[4,7],[5,8],[9,13],[10,14],[11,15],[12,16]];
  function pose(S,i,dt){ const w=S.mode==='walk';
    if(was!==w){ if(was!==null&&dt<1){ const o=_m0.set(S.u,S.h,-S.v); joints.forEach((j,k)=>mj[k].copy(j).sub(o)); mb.pos.copy(board.pos).sub(o); mb.q.copy(board.q); mb.lf=leftFront.v; mix=1; } was=w; if(w)walkPose(S,i,1); else if(dt<1)ridePose(S,i,1); }
    if(dt>=1)mix=0; w?walkPose(S,i,dt):ridePose(S,i,dt); if(mix<=0)return; mix-=dt/.34; if(mix<=0)return;
    if(mb.lf!==leftFront.v){ for(const [a,b] of PAIR){ _m1.copy(mj[a]);mj[a].copy(mj[b]);mj[b].copy(_m1); } mb.lf=leftFront.v; }
    const k=mix*mix*(3-2*mix); _m0.set(S.u,S.h,-S.v); joints.forEach((j,n)=>j.lerp(_m1.copy(mj[n]).add(_m0),k)); board.pos.lerp(_m1.copy(mb.pos).add(_m0),k); board.q.slerp(mb.q,k); }
  const _m0=V(),_m1=V();

  // ── ragdoll ──
  const links=[]; const link=(a,b,s=1)=>links.push([a,b,0,s]);
  [[0,1],[1,2],[1,3],[1,6],[3,6],[0,9],[0,13],[9,13],[3,9],[6,13],[3,13],[6,9],[2,3],[2,6],[0,2],[3,4],[4,5],[6,7],[7,8],[9,10],[10,11],[11,12],[13,14],[14,15],[15,16],[10,12],[14,16]].forEach(([a,b])=>link(a,b));
  [[0,3],[0,6],[1,9],[1,13]].forEach(([a,b])=>link(a,b)); 
  const minL=[[9,11,.4],[13,15,.4],[3,5,.24],[6,8,.24],[10,14,.16],[11,15,.16],[2,0,.55]];
  const bv={v:V(),w:V()};
  function startRag(S){ const dt=1/120; const v=V(S.vu,S.vh,-S.vv); for(let j=0;j<N;j++){ const hgt=(joints[j].y-S.h); const vv=V().copy(v).multiplyScalar(.75+hgt*.35); vv.x+=(Math.random()-.5)*.5; vv.z+=(Math.random()-.5)*.5; prev[j].copy(joints[j]).addScaledVector(vv,-dt); }
    links.forEach(l=>l[2]=joints[l[0]].distanceTo(joints[l[1]])); bv.v.copy(v).multiplyScalar(.7).add(V((Math.random()-.5)*1.6,1.4,(Math.random()-.5)*1.6)); bv.w.set((Math.random()-.5)*10,(Math.random()-.5)*8,(Math.random()-.5)*7); acc=0; }
  let acc=0;
  function rag(dt){ acc+=Math.min(dt,.05); const h=1/120; while(acc>=h){ acc-=h;
      for(let j=0;j<N;j++){ const p=joints[j],q=prev[j]; const vx=(p.x-q.x)*.998,vy=(p.y-q.y)*.998,vz=(p.z-q.z)*.998; q.copy(p); p.x+=vx;p.y+=vy-9.81*h*h;p.z+=vz; }
      for(let it=0;it<7;it++){ for(const [a,b,L] of links){ const A=joints[a],B=joints[b]; _c.copy(B).sub(A); const d=_c.length()||1e-5; _c.multiplyScalar((d-L)/d*.5); A.add(_c); B.sub(_c); }
        for(const [a,b,L] of minL){ const A=joints[a],B=joints[b]; _c.copy(B).sub(A); const d=_c.length()||1e-5; if(d<L){ _c.multiplyScalar((d-L)/d*.5); A.add(_c);B.sub(_c);} } }
      for(let j=0;j<N;j++){ const p=joints[j],q=prev[j], r=j===2?.12:j<=1||j===9||j===13?.12:.055; const g=World.ground(p.x,-p.z); if(p.y<g+r){ if(g+r-p.y>.28&&World.ground(q.x,-q.z)<g-.2){ p.x=q.x+(q.x-p.x)*.3; p.z=q.z+(q.z-p.z)*.3; } else { p.y=g+r; const f=.80; q.x=p.x-(p.x-q.x)*f; q.z=p.z-(p.z-q.z)*f; q.y=p.y+Math.min(0,(p.y-q.y))*.1; } } }
      // deska
      bv.v.y-=9.81*h; const ox=board.pos.x,oz=board.pos.z; board.pos.addScaledVector(bv.v,h); const w=bv.w.length(); if(w>.01){ q1.setFromAxisAngle(_c.copy(bv.w).multiplyScalar(1/w),w*h); board.q.premultiply(q1); }
      const g=World.ground(board.pos.x,-board.pos.z); if(g>board.pos.y+.2){ board.pos.x=ox;board.pos.z=oz;bv.v.x*=-.4;bv.v.z*=-.4; } else if(board.pos.y<g+.01){ board.pos.y=g+.01; if(bv.v.y<-1){bv.v.y*=-.32;bv.w.multiplyScalar(.6);} else {bv.v.y=0;} bv.v.x*=.985;bv.v.z*=.985; e1.setFromQuaternion(board.q,'YZX'); const flip=Math.abs(e1.x)>Math.PI/2?Math.PI:0; q2.setFromEuler(new THREE.Euler(flip,e1.y,0,'YZX')); board.q.slerp(q2,.12); bv.w.multiplyScalar(.93); if(flip)board.pos.y=g+.0; }
    } }
  const cv1=V(), mx=V(),my=V(),mz=V(),up1=V(),pv=V(),cz=V(),QA=new THREE.Quaternion(),QB=new THREE.Quaternion(),MM=new THREE.Matrix4(),MR=new THREE.Matrix4(),ONE=V(1,1,1);
  // Rękaw w barku: sam obrót do łokcia, a skręt wokół ramienia tylko w połowie. Pełny skręt zwijał materiał przy barku.
  const s0=V(),s1=V(),sq=new THREE.Quaternion();
  function shoulder(s,dir,pl){ const m=MR.copy(bw[I('chest')]).multiply(bi[I('chest')]).multiply(uaB[s]); s0.setFromMatrixColumn(m,1).normalize(); s1.setFromMatrixColumn(m,2).normalize(); const d=_p1.copy(dir).normalize(); s1.applyQuaternion(sq.setFromUnitVectors(s0,d)); s0.copy(pl).addScaledVector(d,-pl.dot(d)).normalize(); return s0.dot(s1)<-.95?pl:s1.add(s0); }
  const I=n=>BN.indexOf(n), setB=(n,m)=>bw[I(n)].copy(m);
  function mixB(n,a,b,t,p){ QA.setFromRotationMatrix(bw[I(a)]); QB.setFromRotationMatrix(bw[I(b)]); bw[I(n)].compose(p,QA.slerp(QB,t),ONE); }
  function render(){
    const lf=leftFront.v?1:-1, L=lf>0?'L':'R', Rr=lf>0?'R':'L', h=joints[0], nk=joints[1];
    // tułów: x = lewo postaci, z = przód
    up1.copy(nk).sub(h); const tl=up1.length()||1; my.copy(up1).normalize(); const bd=stat?0:Phys.clamp((Math.acos(Phys.clamp(my.y,-1,1))-.12)*.42,0,.40), bo=tl*Math.tan(bd)*.5; mx.copy(joints[3]).sub(joints[6]).multiplyScalar(lf).normalize(); mz.crossVectors(mx,my).normalize(); mx.crossVectors(my,mz).normalize(); const face=pv.copy(mz), hu=cv1.copy(my); my.multiplyScalar(Math.cos(bd)).addScaledVector(face,Math.sin(bd)); mz.multiplyScalar(Math.cos(bd)).addScaledVector(hu,-Math.sin(bd)); MM.makeBasis(mx,my,mz); MM.setPosition(_c.copy(h).addScaledVector(hu,KC*tl).addScaledVector(face,-bo*4*KC*(1-KC)).addScaledVector(mz,BP.chest[2])); setB('chest',MM); cz.copy(mz);
    // obojczyki idą za barkami
    for(const [s,sh] of[[L,3],[Rr,6]]){ _c.set(...BP['cl'+s]).sub(_b.set(...BP.chest)).applyMatrix4(MR.copy(bw[I('chest')])); setB('cl'+s,frame3(MM,_c,_b.copy(joints[sh]).sub(_c),cz)); }
    my.copy(up1).normalize().multiplyScalar(Math.cos(bd*.8)).addScaledVector(face,-Math.sin(bd*.8)); mx.copy(joints[9]).sub(joints[13]).multiplyScalar(lf).normalize(); mz.crossVectors(mx,my).normalize(); mx.crossVectors(my,mz); MM.makeBasis(mx,my,mz); MM.setPosition(h); setB('pelvis',MM); mixB('mid','pelvis','chest',.5,_c.copy(h).addScaledVector(hu,KM*tl).addScaledVector(face,BP.mid[2]-bo*4*KM*(1-KM)));
    // głowa patrzy w stronę jazdy, najwyżej ok. 80 stopni od klatki
    my.copy(joints[2]).sub(nk).normalize(); if(stat)mz.copy(face); else { mz.copy(look3); const d=mz.dot(face); if(d<.22){ mz.addScaledVector(face,.22-d).normalize(); } mz.addScaledVector(face,.28); my.addScaledVector(mz,-.35*my.dot(mz)).normalize(); } mz.addScaledVector(my,-mz.dot(my)*(stat?1:.55)).normalize(); mx.crossVectors(my,mz).normalize(); my.crossVectors(mz,mx).normalize(); _b.copy(joints[2]).sub(nk).normalize(); MM.makeBasis(mx,my,mz); MM.setPosition(_c.copy(nk).addScaledVector(_b,HDY).addScaledVector(face,.020)); setB('head',MM); mixB('neck','chest','head',.45,nk);
    for(const [s,sh,el,ha,hi,kn,an2,to] of [[L,3,4,5,9,10,11,12],[Rr,6,7,8,13,14,15,16]]){
      const a=joints[sh],b=joints[el],c=joints[ha]; pole(a,b,c,_a); if(_a.lengthSq()<4e-4)_a.copy(face).multiplyScalar(-1).addScaledVector(up1,-.4); _b.copy(b).sub(a); setB('ua'+s,frame3(MM,a,_b,shoulder(s,_b,_a))); setB('fa'+s,frame3(MM,b,_b.copy(c).sub(b),_a)); 
      // nadgarstek: dłoń opada, gdy przedramię jest poziomo, a przy opuszczonej ręce lekko zgina się do przodu
      _b.normalize(); _a.normalize(); _b.addScaledVector(UP,-.62*(1-Math.abs(_b.y))).addScaledVector(_a,-.26); setB('hd'+s,frame3(MM,c,_b,_a));
      const H=joints[hi],K=joints[kn],A=joints[an2],T=joints[to], k=s===L?0:1; mz.copy(T).sub(A).normalize(); pole(H,K,A,_a); if(_a.lengthSq()<2.5e-3){ const w=Math.sqrt(_a.lengthSq()/2.5e-3); _a.normalize().multiplyScalar(w).addScaledVector(mz,(1-w)); } setB('th'+s,frame3(MM,H,_b.copy(K).sub(H),_a)); setB('sh'+s,frame3(MM,K,_b.copy(A).sub(K),_a));
      my.copy(footUp[k]); mx.crossVectors(my,mz).normalize(); my.crossVectors(mz,mx).normalize(); MM.makeBasis(mx,my,mz); MM.setPosition(A); setB('ft'+s,MM);
      _c.set(...BP['to'+s]).sub(_b.set(...BP['ft'+s])); MR.makeRotationX(stat?0:-toe[k]*.62).setPosition(_c); bw[I('to'+s)].multiplyMatrices(MM,MR);
    }
    bw.forEach((m,i)=>bonesO[i].matrixWorld.copy(m)); skel.update();
    bMesh.position.copy(board.pos); bMesh.quaternion.copy(board.q); bMesh.deckG.rotation.x=board.tilt; bMesh.trucks[0].rotation.y=-board.tilt*1.1; bMesh.trucks[1].rotation.y=board.tilt*1.1;
  }
  // posągi górników: ta sama siatka ustawiona w pozie i zapisana na stałe (przód w stronę +z, stopy na y=0)
  function statue(k,cs=.013){ const Q=[{l:[.14,-.42,.10],r:[-.10,-.10,.30],fl:.10,fr:-.06,t:0},{l:[.12,-.44,.04],r:[-.06,.02,.26],fl:-.05,fr:.10,t:1},{l:[.10,-.16,.28],r:[-.13,-.43,.05],fl:.08,fr:-.02,t:0},{l:[.13,-.42,.06],r:[-.14,-.40,.10],fl:0,fr:0,t:0},{l:[.20,-.02,.22],r:[-.12,-.42,.06],fl:.04,fr:0,t:0}][k];
    const J_=joints, set=(j,x,y,z)=>J_[j].set(x,y,z), sv=J_.map(j=>j.clone()), lf0=leftFront.v, fu=footUp.map(f=>f.clone()); leftFront.v=true; footUp[0].set(0,1,0);footUp[1].set(0,1,0);
    set(0,0,HY-.01,0);set(1,0,HY-.01+NK,.012);set(2,0,HY+NK+.16,.030);set(3,SHW,HY-.01+NK-SHD,0);set(6,-SHW,HY-.01+NK-SHD,0); set(9,HW,HY-.01,0);set(13,-HW,HY-.01,0);set(11,.13,ANK,Q.fl-.02);set(15,-.13,ANK,Q.fr-.02);set(12,.17,ANK,Q.fl+.12);set(16,-.17,ANK,Q.fr+.12); J_[5].copy(J_[3]).add(V(...Q.l));J_[8].copy(J_[6]).add(V(...Q.r));
    const pl=V(0,-.5,-.7); ik(J_[3],J_[5],AU,AF,pl.clone().add(V(.35,0,0)),J_[4]);ik(J_[6],J_[8],AU,AF,pl.clone().add(V(-.35,0,0)),J_[7]);ik(J_[9],J_[11],LT,LS,V(.15,0,1),J_[10]);ik(J_[13],J_[15],LT,LS,V(-.15,0,1),J_[14]); stat=true; render(); stat=false;
    const P=[],N_=[],I_=[],M=bw.map((m,i)=>new THREE.Matrix4().multiplyMatrices(m,bi[i])),v=V(),n=V(),a=V(),b=V(); for(const pk of['body','head']){ const g=geom(3,pk),p=g.attributes.position,nn=g.attributes.normal,si=g.attributes.skinIndex,w=g.attributes.skinWeight,o=P.length/3; for(let i=0;i<p.count;i++){ a.set(0,0,0);b.set(0,0,0); for(let q=0;q<4;q++){const W=w.getComponent(i,q);if(!W)continue;const mm=M[si.getComponent(i,q)];a.addScaledVector(v.fromBufferAttribute(p,i).applyMatrix4(mm),W);b.addScaledVector(n.fromBufferAttribute(nn,i).transformDirection(mm),W);} P.push(a.x,a.y,a.z);b.normalize();N_.push(b.x,b.y,b.z);} for(let i=0;i<g.index.count;i++)I_.push(o+g.index.getX(i)); }
    // uproszczenie siatki: punkty w kostkach 13 mm łączone w jeden
    const cm=new Map(),mp=[],P2=[],N2=[],I2=[],cn=[]; for(let i=0;i<P.length/3;i++){ const k=Math.floor(P[i*3]/cs)+','+Math.floor(P[i*3+1]/cs)+','+Math.floor(P[i*3+2]/cs)+','+(N_[i*3]>0?1:0)+(N_[i*3+2]>0?1:0); let q=cm.get(k); if(q===undefined){q=P2.length/3;cm.set(k,q);P2.push(0,0,0);N2.push(0,0,0);cn.push(0);} mp.push(q);cn[q]++;for(let a=0;a<3;a++){P2[q*3+a]+=P[i*3+a];N2[q*3+a]+=N_[i*3+a];} } cn.forEach((c,q)=>{for(let a=0;a<3;a++)P2[q*3+a]/=c;}); for(let i=0;i<I_.length;i+=3){const a=mp[I_[i]],b=mp[I_[i+1]],c=mp[I_[i+2]];if(a!==b&&b!==c&&a!==c)I2.push(a,b,c);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(P2,3));geo.setAttribute('normal',new THREE.Float32BufferAttribute(N2,3));geo.setIndex(I2);geo.normalizeNormals(); const head=V(0,1.70,.055), h=J_[8]; const r={geo,head,tool:Q.t?[V(h.x+.02,h.y-.35,h.z+.10),V(h.x-.06,h.y+.62,h.z-.05)]:null};
    J_.forEach((j,i)=>j.copy(sv[i])); leftFront.v=lf0; footUp.forEach((f,i)=>f.copy(fu[i])); return r; }
  let stat=false;
  const footUp=[V(0,1,0),V(0,1,0)];
  const FR=N*3+20;
  function save(b,o){ for(let j=0;j<N;j++){b[o++]=joints[j].x;b[o++]=joints[j].y;b[o++]=joints[j].z;} b[o++]=board.pos.x;b[o++]=board.pos.y;b[o++]=board.pos.z;b[o++]=board.q.x;b[o++]=board.q.y;b[o++]=board.q.z;b[o++]=board.q.w;b[o++]=leftFront.v?1:0;b[o++]=look3.x;b[o++]=look3.y;b[o++]=look3.z;for(const f of footUp){b[o++]=f.x;b[o++]=f.y;b[o++]=f.z;}b[o++]=toe[0];b[o++]=toe[1];b[o]=board.tilt; }
  function load(b,o){ for(let j=0;j<N;j++)joints[j].set(b[o++],b[o++],b[o++]); board.pos.set(b[o++],b[o++],b[o++]); board.q.set(b[o++],b[o++],b[o++],b[o++]); leftFront.v=b[o++]>.5; look3.set(b[o++],b[o++],b[o++]); for(const f of footUp)f.set(b[o++],b[o++],b[o++]); toe[0]=b[o++];toe[1]=b[o++];board.tilt=b[o]; }
  return {need,build,statue,dress,LOOK,look,pose,startRag,rag,render,save,load,FR,joints,J,board,an};
})();
