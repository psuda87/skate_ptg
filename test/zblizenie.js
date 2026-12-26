// node test/zblizenie.js wyjście.jpg ollie|hold|bone|kick|push|ride kąt "czasy" [odległość] [wysokość celu] : postać z bliska (-90 = z boku, 150 = jak z kamery w grze)
const E=require('./env.js'),{chromium}=E,{execFileSync}=require('child_process');
const [out,sc,deg,times,dist='3.0',cy='.85']=process.argv.slice(2), T=times.split(',').map(Number), W=400,H=440;
const SC={ollie:[[.1,.5,{ry:-1}],[.5,.62,{ly:1}]],hold:[[.1,.5,{ry:-1}],[.5,1.3,{ly:1}]],bone:[[.1,.5,{ry:-1}],[.5,1.25,{ly:1,ry:1}]],kick:[[.1,.5,{ry:-1}],[.5,.6,{ly:1,lx:-1}]],push:[[0,3,{a:1}]],ride:[]}[sc];
(async()=>{ const b=await chromium.launch({executablePath:E.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:W,height:H}}); p.on('pageerror',e=>console.log('ERR',e.message));
 await p.addInitScript(()=>{ window.__noLoop=true; window.gp={id:'x',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}; navigator.getGamepads=()=>[gp]; window.pad=o=>{ gp.axes=[o.lx||0,-(o.ly||0),o.rx||0,-(o.ry||0)]; gp.buttons.forEach((x,i)=>{const v=i===0&&o.a?1:0;x.pressed=!!v;x.value=v;}); }; });
 await p.goto(`${E.PAGE}/dist/ptg-skate.html?q=low`,{waitUntil:'domcontentloaded'}); await p.waitForFunction('window.__game',{timeout:60000}); await p.addStyleTag({content:'.game{visibility:hidden}'});
 await p.evaluate(()=>{ const G=__game; pad({});G.tick(.016,true);pad({a:1});G.tick(.016,true);pad({});G.tick(.016,true); G.Phys.reset({u:-31,v:-13,yaw:0,stance:1}); for(let i=0;i<60;i++){G.S.u=-31;G.S.v=-13;G.S.s=3;G.tick(1/60,true);} window.__t=0; });
 const fs=[]; for(const [n,t] of T.entries()){ const l=await p.evaluate(([t,P,deg,dist,cy])=>{ const G=__game,S=G.S; while(__t<t-1e-6){ let o={}; for(const [a,e,k] of P) if(__t>=a&&__t<e) Object.assign(o,k); pad(o); G.tick(1/120,true); __t+=1/120; } const a=S.yaw+deg*Math.PI/180,c=G.cam; c.position.set(S.u+Math.cos(a)*dist,S.h+cy+.15,-S.v-Math.sin(a)*dist); c.fov=38; c.updateProjectionMatrix(); c.lookAt(S.u,S.h+cy,-S.v); G.env.render(c,1); return S.mode[0]+' '+Math.round(S.bp*57); },[t,SC,+deg,+dist,+cy]);
   const f=`/tmp/_c${process.pid}_${n}.jpg`; await p.screenshot({path:f,type:'jpeg',quality:88}); fs.push([f,t+' '+l]); }
 await b.close(); execFileSync('python3',['-I','-c',`from PIL import Image,ImageDraw
import sys,json
fs=json.loads(sys.argv[2]); c=min(5,len(fs)); r=-(-len(fs)//c); s=Image.new('RGB',(c*${W},r*${H}))
for i,(f,l) in enumerate(fs):
    im=Image.open(f); ImageDraw.Draw(im).text((4,4),l,fill=(255,0,0)); s.paste(im,(i%c*${W},i//c*${H}))
s.save(sys.argv[1],quality=88)`,out,JSON.stringify(fs)]); console.log('ok',out); })();
