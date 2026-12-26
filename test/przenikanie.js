// node test/przenikanie.js [ile] : czy nogi, biodra i deska nie wchodzą w murki, stopnie, banki i rampy. Cały plac, jazda, postój i chodzenie, z pozą postaci z gry.
const E=require('./env.js'), N=+(process.argv[2]||900);
(async()=>{ const b=await E.chromium.launch({executablePath:E.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:200,height:200}}); p.on('pageerror',e=>console.log('ERR',e.message));
 await p.addInitScript(()=>{ window.__noLoop=true; }); await p.goto(`${E.PAGE}/dist/ptg-skate.html?q=low`,{waitUntil:'domcontentloaded'}); await p.waitForFunction('window.__game',{timeout:60000});
 const R=await p.evaluate(N=>{ const G=__game,S=G.S,P=G.Phys,K=G.Skater,j=K.joints,J=K.J,W=World,Z={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0}, V=THREE.Vector3,c=new V(); let r=11; const rnd=()=>(r=(r*16807)%2147483647)/2147483647, out={};
  // miejsca: przy krawędziach wszystkich brył (z obu stron) i losowo po placu
  const spots=[]; for(const q of W.prisms){ if(q.hidden)continue; for(let i=0;i<q.poly.length;i++){ const a=q.poly[i],e=q.poly[(i+1)%q.poly.length],l=Math.hypot(e[0]-a[0],e[1]-a[1]); if(l<.3)continue; const t=rnd(),s=(rnd()-.5)*.8,nx=(e[1]-a[1])/l,ny=(a[0]-e[0])/l; spots.push([a[0]+(e[0]-a[0])*t+nx*s,a[1]+(e[1]-a[1])*t+ny*s,Math.atan2(e[1]-a[1],e[0]-a[0])]); } }
  const pick=()=>{ const q=spots[Math.floor(rnd()*spots.length)]; return rnd()<.8?[q[0],q[1],q[2]+(rnd()<.5?0:Math.PI)+(rnd()<.5?0:(rnd()-.5)*2.5)]:[-40+rnd()*54,-55+rnd()*85,rnd()*6.28]; };
  const PARTS=[['anF',.0],['anB',.0],['knF',.02],['knB',.02],['hips',.1],['toF',-.04],['toB',-.04]];
  for(let n=0;n<N;n++){ const [u,v,y]=pick(), walk=n%2===1; P.reset({u,v,yaw:y,stance:rnd()<.5?1:-1}); S.s=rnd()<.4?0:rnd()*4; if(walk)P.walkOn(); K.pose(S,Z,1); const i={...Z,cy:rnd()*6.28}; const mv=rnd(), run={};
   for(let f=0;f<150;f++){ if(f%50===0){ i.ly=walk&&mv>.3?rnd()<.8?1:0:0; i.rt=walk?(rnd()<.4?1:0):rnd()<.25?rnd():0; i.lt=!walk&&rnd()<.25?rnd():0; i.a=!walk&&rnd()<.3; i.cy=rnd()*6.28; } if(f>=100){ i.ly=i.lt=i.rt=0;i.a=false; if(!walk&&f===100)S.s=Math.min(S.s,1.2); }
    for(let k=0;k<4;k++)P.step(i); P.drain(); K.pose(S,i,1/60); const deep={}; if(S.mode==='bail')break; if(S.mode!=='ground'&&S.mode!=='walk'||f<45||S.snap)continue; { const [a,b]=W.SHOP.loc(S.u,S.v); if(a>-7.6&&a<.4&&b>21.7&&b<27.3)continue; } if(S.u>2&&S.u<7.6&&S.v>-45.6&&S.v<-42)continue;   // w sklepie i w dziurach liter PTG deska się nie mieści
    const chk=(name,x,y,z,m)=>{ const r=Math.hypot(x-S.u,-z-S.v)||1,q=Math.max(0,1-.04/r), g=Math.min(W.ground(x,-z),W.ground(S.u+(x-S.u)*q,S.v+(-z-S.v)*q)), d=g-m-y, key=S.mode+' '+name, o=out[key]||(out[key]={max:0,long:0,at:[]}); o.max=Math.max(o.max,d); if(d>.11)deep[key]=d; };
    for(const [n2,m] of PARTS){ const q=j[J[n2]]; chk(n2,q.x,q.y,q.z,m); }
    const B=K.board; for(const x of[-.36,-.2,.2,.36])for(const z of[-.09,.09]){ c.set(x,.07,z).applyQuaternion(B.q).add(B.pos); chk('deska',c.x,c.y,c.z,0); }
    for(const k in out){ if(!deep[k]){run[k]=0;continue;} run[k]=(run[k]||0)+1; if(run[k]===20){ out[k].long++; out[k].at.push([deep[k],S.u,S.v,S.h,S.yaw,S.s].map(q=>q.toFixed(2)).join(' ')); } } } }
  return out; },N);
 // przez chwilę po lądowaniu przy murku but może go dotknąć, błąd to wejście w bryłę na ponad 4 cm w głąb i 11 cm w pionie dłużej niż 1/3 sekundy
 let bad=0; for(const k in R){ const o=R[k]; if(o.long)bad+=o.long; console.log(o.long?'ŹLE':'ok ',k.padEnd(12),'przez chwilę do',Math.max(0,o.max*100).toFixed(0)+' cm, dłużej:',o.long,o.at.slice(0,+process.env.V||3).join(' | ')); }
 console.log('przenikanie: błędy',bad); await b.close(); process.exit(bad?1:0); })();
