const {chromium,devices}=require('./env.js');const URL=process.argv[2]||`${require("./env.js").PAGE}/dist/ptg-skate.html`;
(async()=>{ const b=await chromium.launch({executablePath:require('./env.js').CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const c=await b.newContext({viewport:{width:740,height:340},isMobile:true,hasTouch:true}); const p=await c.newPage(); p.on('pageerror',e=>console.log('ERR',e.message));
 await p.addInitScript(()=>{ window.__noLoop=true; window.gp={id:'Pad',index:0,connected:true,mapping:'standard',axes:[0.02,-0.03,0.01,0.04],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}; navigator.getGamepads=()=>[gp,null,null,null]; window.set=(ax,bt={})=>{gp.axes=ax;gp.buttons.forEach((x,i)=>{x.value=bt[i]||0;x.pressed=x.value>.5;});}; window.run=n=>{for(let i=0;i<n;i++)__game.tick(1/60,true);}; window.st=()=>{const S=__game.S;return {play:document.body.classList.contains('play'),mode:S.mode,u:+S.u.toFixed(2),v:+S.v.toFixed(2),yaw:+S.yaw.toFixed(2),s:+S.s.toFixed(2),load:S.load,man:!!S.man,soft:S.soft}}; });
 await p.goto(URL,{waitUntil:'domcontentloaded'}); await p.waitForFunction('window.__game');
 const R=[.01,.04]; const go=(n,ax,bt,f)=>p.evaluate(([ax,bt,f])=>{set(ax,bt);run(f);return st();},[ax,bt,f]).then(r=>console.log(n.padEnd(34),JSON.stringify(r)));
 await go('ekran startowy, gałka prawo',[1,0,...R],{},60);
 await p.evaluate(()=>{run(1);__game.tick(1e-4)}); await p.screenshot({path:`${require("./env.js").ROOT}/out/m_intro.jpg`,type:'jpeg'});
 await go('Start przyciskiem X',[0,0,...R],{2:1},3); await go('gałka od razu w grze',[1,0,...R],{},30); await go('A',[0,0,...R],{0:1},3); await go('puszczone',[0,0,...R],{},20);
 for(const [n,ax] of [['postój, prawo',[1,0]],['postój, lewo',[-1,0]],['postój, lekko prawo',[.5,0]],['postój, skos',[.75,-.7]],['postój, góra',[0,-1]],['postój, dół',[0,1]]]) { await go(n,[...ax,...R],{},60); await go('  po puszczeniu',[0,0,...R],{},30); }
 await go('jazda, trzymam A',[0,0,...R],{0:1},120); await go('A + gałka prawo',[1,0,...R],{0:1},60); await go('tylko prawo',[1,0,...R],{},60);
 await b.close(); })();
