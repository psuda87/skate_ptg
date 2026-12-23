const {chromium}=require('./env.js');
(async()=>{ const want=process.argv.slice(2);
 const b=await chromium.launch({executablePath:require('./env.js').CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:1100,height:620}}); p.on('console',m=>['error','warning'].includes(m.type())&&!/GPU stall|fonts|ERR_/.test(m.text())&&console.log('LOG',m.text().slice(0,300))); p.on('pageerror',e=>console.log('ERR',e.message,e.stack.slice(0,300)));
 await p.addInitScript(()=>{ window.__noLoop=true; window.gp={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}; window.gpOn=false; navigator.getGamepads=()=>window.gpOn?[window.gp]:[];
  window.pad=(o)=>{ gp.axes=[o.lx||0,-(o.ly||0),o.rx||0,-(o.ry||0)]; gp.buttons.forEach((x,i)=>{const v=(o.b||{})[i]||0;x.pressed=v>.5;x.value=v;}); };
  // skrypt: [[t0,t1,{...}]], zwraca po T sekundach
  window.play=(sc,T)=>{ const n=Math.round(T*60); for(let k=0;k<n;k++){ const t=window.__t=(window.__t||0)+1/60; let o={b:{}}; for(const [a,b,v] of sc) if(t>=a&&t<b){ o=Object.assign({},o,v,{b:Object.assign({},o.b,v.b)}); } pad(o); __game.tick(1/60,true); } }; });
 await p.goto(`${require("./env.js").PAGE}/dist/ptg-skate.html`,{waitUntil:'domcontentloaded'}); await p.waitForFunction('window.__game',{timeout:60000});
 const shot=async n=>{ await p.evaluate(()=>__game.tick(0.0001)); await p.screenshot({path:`${require("./env.js").ROOT}/out/${n}.jpg`,type:'jpeg',quality:80}); console.log('shot',n); };
 require('fs').mkdirSync(`${require("./env.js").ROOT}/out`,{recursive:true});
 const start=async(st,s)=>p.evaluate(([st,s])=>{ gpOn=true; const G=__game; if(!document.body.classList.contains('play')){ pad({}); G.tick(.016,true); pad({b:{0:1}}); G.tick(.016,true); pad({}); G.tick(.016,true);} window.__t=0; G.S.safe=null; G.Phys.reset(st); G.S.s=s; G.S.push=-1; for(let i=0;i<30;i++){G.S.u=st.u;G.S.v=st.v;G.S.s=0;G.tick(1/60,true);} G.S.s=s; window.__t=0; },[st,s]);
 const seq=async(name,st,s,sc,times)=>{ if(want.length&&!want.includes(name))return; await start(st,s); let t0=0; for(const t of times){ await p.evaluate(([sc,d])=>play(sc,d),[sc,t-t0]); t0=t; await shot(name+'_'+t); } };
 if(!want.length||want.includes('intro')){ await shot('intro'); }
 const load=[.1,.4,{ry:-1}];
 await seq('ride',{u:-25,v:-7.8,yaw:0},4,[],[.3]);
 await seq('push',{u:-25,v:4,yaw:0},2,[[0,.3,{b:{0:1}}]],[.15,.32,.45,.6]);
 await seq('kick',{u:-25,v:-7.8,yaw:0},4,[load,[.4,.5,{ry:-1,lx:-1}]],[.38,.48,.6,.72,.85,1.08]);
 await seq('grind',{u:-23.35,v:-26,yaw:Math.PI/2},4.5,[[.1,.5,{ry:-1}],[.5,.62,{ry:-1,ly:1}]],[1.4]);
 await seq('board',{u:-23.15,v:-2.5,yaw:Math.PI/2},4.5,[[.1,.62,{ry:-1}],[.62,.74,{ry:-1,ly:1}],[.85,1.6,{lx:1,rx:-1}]],[1.45]);
 await seq('bail',{u:-21,v:0,yaw:0},5,[],[1.15,1.4,1.9]);
 await seq('stairs',{u:-16.5,v:-37.6,yaw:Math.PI/2},5.5,[[.1,.62,{ry:-1}],[.62,.74,{ry:-1,ly:1}]],[.9]);
 await seq('manual',{u:-25,v:10,yaw:0},4,[[.1,3,{ry:-.45}]],[1]);
 if(want.includes('views')){ await start({u:-25,v:-7.8,yaw:0},0); for(const [n,c,l] of [['v1',[-34,2,22],[4,5,6]],['v2',[-20,30,45],[-8,0,10]],['v3',[-2,2.2,8],[6,6,7.7]],['v4',[10,3.4,-14],[-14,0,2]],['v5',[-20,2.4,22],[-10,.8,40]],['v6',[4,2.8,52],[2,1,38]],['v8',[60,12,0],[15,0,5]],['v7',[-4,2,7.5],[4,3.8,7.7]]]) { await p.evaluate(([c,l])=>{const G=__game;G.cam.position.set(...c);G.cam.fov=60;G.cam.updateProjectionMatrix();G.cam.lookAt(...l);G.scene.traverse(o=>{if(o.isDirectionalLight){o.shadow.camera.left=o.shadow.camera.bottom=-40;o.shadow.camera.right=o.shadow.camera.top=40;o.shadow.camera.updateProjectionMatrix();}});G.env.render(G.cam,1);},[c,l]); await p.screenshot({path:`${require("./env.js").ROOT}/out/${n}.jpg`,type:'jpeg',quality:80}); } }
 if(want.includes('close')){ await p.addStyleTag({content:'.game{visibility:hidden}'}); await start({u:-25,v:-7.8,yaw:0},4); await p.evaluate(()=>play([],.3)); for(const [n,a,h,r,ty] of [['c1',2.2,.9,2.4],['c2',.7,.7,2.4],['c3',-1.2,1,2.4],['c4',3.6,.5,2.4],['h1',.5,1.55,1.0,1.4],['h2',1.7,1.2,1.4,1.1]]){ await p.evaluate(([a,h,r,ty])=>{const G=__game,j=G.Skater.joints[0];G.cam.position.set(j.x+Math.cos(a)*r,G.S.h+h,j.z+Math.sin(a)*r);G.cam.fov=48;G.cam.updateProjectionMatrix();G.cam.lookAt(j.x,G.S.h+(ty||.85),j.z);G.env.render(G.cam,1);},[a,h,r,ty||0]); await p.screenshot({path:`${require("./env.js").ROOT}/out/${n}.jpg`,type:'jpeg',quality:85}); } }
 if(want.includes('ui')){ await start({u:-25,v:-7.8,yaw:0},4); await p.evaluate(()=>{play([[0,3,{b:{0:1}}]],3);pad({b:{9:1}});__game.tick(.016,true);pad({});__game.tick(.016,true);}); await shot('menu'); await p.evaluate(()=>{pad({b:{1:1}});__game.tick(.016,true);pad({});__game.tick(.016,true);pad({b:{8:1}});__game.tick(.016,true);pad({rx:.5});for(let i=0;i<60;i++)__game.tick(.016,true);}); await shot('replay'); }
 await b.close(); })();
