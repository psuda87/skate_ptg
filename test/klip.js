// node test/klip.js wyjście.jpg [side] : ta sama kolejność ruchów co w klipie z Session (odpychanie, przysiad, boned ollie, lądowanie), z kamery w grze.
// Kadr jest pionowy jak w klipie. Czasy pod klatkami liczone są od początku ruchu. „side” pokazuje to samo z boku.
const E=require('./env.js'), {chromium}=E, {execFileSync}=require('child_process');
const [out='out/klip.jpg',side]=process.argv.slice(2), H=404, W=240, VW=718;
const PAD=[[0,1.71,{a:1}],[2.17,2.75,{ry:-1}],[2.75,3.67,{ry:1,ly:1}]];
const T=[]; for(let t=.04;t<4.75;t+=.0835) T.push(+t.toFixed(3));
(async()=>{ const b=await chromium.launch({executablePath:E.CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:VW,height:H}}); p.on('pageerror',e=>console.log('ERR',e.message));
 await p.addInitScript(()=>{ window.__noLoop=true; window.gp={id:'x',connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}; navigator.getGamepads=()=>[gp]; window.pad=o=>{ gp.axes=[o.lx||0,-(o.ly||0),o.rx||0,-(o.ry||0)]; gp.buttons.forEach((x,i)=>{const v=i===0&&o.a?1:0;x.pressed=!!v;x.value=v;}); }; });
 await p.goto(`${E.PAGE}/dist/ptg-skate.html?q=low`,{waitUntil:'domcontentloaded'}); await p.waitForFunction('window.__game',{timeout:60000}); await p.addStyleTag({content:'.game{visibility:hidden}'});
 await p.evaluate(()=>{ const G=__game; pad({});G.tick(.016,true);pad({a:1});G.tick(.016,true);pad({});G.tick(.016,true); G.Phys.reset({u:-31,v:-13,yaw:0,stance:1}); for(let i=0;i<60;i++){G.S.u=-31;G.S.v=-13;G.S.s=3;G.tick(1/60,true);} window.__t=0; window.__log=[]; });
 const fs=[]; for(const [n,t] of T.entries()){ const st=await p.evaluate(([t,P,side])=>{ const G=__game,S=G.S; while(__t<t-1e-6){ let o={}; for(const [a,e,k] of P) if(__t>=a&&__t<e) Object.assign(o,k); pad(o); G.tick(1/120,true); __t+=1/120; } if(side){ const c=G.cam; c.position.set(S.u+.1,S.h+.9,-S.v+3.3); c.fov=35; c.updateProjectionMatrix(); c.lookAt(S.u,S.h+.75,-S.v); } G.env.render(G.cam,1); return [S.mode,S.h,S.s,S.bp]; },[t,PAD,!!side]);
   const f=`${E.ROOT}/out/_klip${side?'s':''}_${n}.jpg`; await p.screenshot({path:f,type:'jpeg',quality:85,clip:{x:(VW-W)/2,y:0,width:W,height:H}}); fs.push([f,t.toFixed(2)+' '+st[0]+' h'+st[1].toFixed(2)+' '+Math.round(-st[3]*57)]); }
 await b.close(); execFileSync('python3',['-I','-c',`from PIL import Image,ImageDraw
import sys,json
fs=json.loads(sys.argv[2]); c=12; r=-(-len(fs)//c); s=Image.new('RGB',(c*160,r*269))
for i,(f,l) in enumerate(fs):
    im=Image.open(f).resize((160,269)); ImageDraw.Draw(im).text((4,254),l,fill=(255,255,0)); s.paste(im,(i%c*160,i//c*269))
s.save(sys.argv[1],quality=88)`,out,JSON.stringify(fs)]); console.log('ok',out); })();
