// node test/deska.js wyjście.jpg [wersja strony .html] : sama deska z bliska: bok, przód, trzy czwarte z góry, spód
const E=require('./env.js'),{chromium}=E,{execFileSync}=require('child_process'),W=660,H=400;
(async()=>{ const b=await chromium.launch({executablePath:E.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:W,height:H}}); p.on('pageerror',e=>console.log('ERR',e.message));
 await p.addInitScript(()=>{ window.__noLoop=true; window.gp={id:'x',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}; navigator.getGamepads=()=>[gp]; });
 await p.goto(`${E.PAGE}/${process.argv[3]||'dist/ptg-skate.html'}?q=mid`,{waitUntil:'domcontentloaded'}); await p.waitForFunction('window.__game',{timeout:60000}); await p.addStyleTag({content:'body>*:not(canvas){visibility:hidden}'});
 await p.evaluate(()=>{ const G=__game; for(const k of[0,1,0]){gp.buttons[0]={pressed:!!k,value:k};G.tick(.016,true);} G.Phys.reset({u:-27,v:-9,yaw:.6,stance:1}); for(let i=0;i<40;i++){G.S.s=0;G.S.u=-27;G.S.v=-9;G.tick(1/60,true);} G.scene.traverse(o=>{ if(o.isSkinnedMesh)o.visible=false; }); });
 // [wzdłuż, w górę, w bok, obrót deski wokół osi długiej, kąt widzenia]
 const V=[[0,.05,1.5,0,34],[1.25,.16,0,0,14],[.85,.62,.85,0,36],[-.75,.28,1.0,0,32],[.1,.1,1.5,-1.9,34],[.9,.35,.9,-2.2,36]], fs=[];
 for(const [n,v] of V.entries()){ await p.evaluate(v=>{ const G=__game,S=G.S,B=Skater.board,q0=B.q.clone(),p0=B.pos.clone(); if(v[3]){ B.pos.y+=.6; B.q.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),v[3])); } Skater.render(); const c=G.cam,x=v[0],z=v[2],k=Math.cos(S.yaw),s=Math.sin(S.yaw),o=B.pos.clone(); o.y+=v[3]?0:.07; c.position.set(o.x+k*x+s*z,o.y+v[1],o.z-s*x+k*z); c.fov=v[4]; c.aspect=innerWidth/innerHeight; c.updateProjectionMatrix(); c.lookAt(o); for(let i=0;i<4;i++)G.env.render(c,1); B.q.copy(q0); B.pos.copy(p0); },v); const f=`${E.ROOT}/out/_deska${process.pid}_${n}.jpg`; await p.screenshot({path:f,type:'jpeg',quality:92}); fs.push(f); }
 await b.close(); execFileSync('python3',['-I','-c',`from PIL import Image
import sys
fs=sys.argv[2:]; s=Image.new('RGB',(3*${W},2*${H}))
for i,f in enumerate(fs): s.paste(Image.open(f),(i%3*${W},i//3*${H}))
s.save(sys.argv[1],quality=90)`,process.argv[2],...fs]); console.log('ok'); })();
