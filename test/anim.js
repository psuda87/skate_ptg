// node test/anim.js scenariusz [kąt kamery względem jazdy w stopniach] [postać] : zestawienie klatek ruchu z bliska -> out/a_<nazwa>.jpg
const {chromium}=require('./env.js'), {execFileSync}=require('child_process');
const load=[.1,.4,{ry:-1}], P2=Math.PI/2;
const SC={ ride:[{u:-25,v:-7.8,yaw:0},4,[[.6,1.4,{b:{7:.8}}],[1.4,2.2,{b:{6:.8}}]],[.1,.9,1.3,1.7,2.1,2.6]],
 push:[{u:-25,v:-2,yaw:0},2.5,[[0,.4,{b:{0:1}}]],[.05,.12,.2,.28,.36,.44,.52,.62,.75,.9]],
 kick:[{u:-25,v:-7.8,yaw:0},4,[load,[.4,.5,{ry:-1,lx:-1}]],[.2,.38,.45,.5,.55,.6,.65,.7,.78,.86,.95,1.05]],
 ollie:[{u:-25,v:-7.8,yaw:0},4,[load,[.4,.5,{ry:-1,ly:1}]],[.2,.38,.44,.48,.52,.58,.66,.74,.82,.9,.96,1.05]],
 shuv:[{u:-25,v:-7.8,yaw:0},4,[load,[.4,.5,{ry:-1,rx:-.8}]],[.2,.38,.45,.5,.55,.6,.65,.7,.78,.86,.95,1.05]],
 fs180:[{u:-25,v:-7.8,yaw:0},4,[[.1,.5,{ry:-1}],[.2,1,{b:{6:1}}],[.5,.6,{ry:-1,ly:1}]],[.3,.48,.54,.6,.66,.72,.8,.9,1,1.15]],
 grind:[{u:-23.35,v:-26,yaw:P2},4.5,[[.1,.5,{ry:-1}],[.5,.62,{ry:-1,ly:1}]],[.6,.8,1,1.2,1.4,1.6]],
 board:[{u:-23.15,v:-2.5,yaw:P2},4.5,[[.1,.62,{ry:-1}],[.62,.74,{ry:-1,ly:1}],[.85,1.6,{lx:1,rx:-1}]],[.8,1,1.2,1.45,1.7,2]],
 bail:[{u:-21,v:0,yaw:0},5,[],[1.1,1.25,1.4,1.6,1.9,2.3]],
 grab:[{u:-16.5,v:-37.6,yaw:P2},6,[[.1,.62,{ry:-1}],[.62,.74,{ry:-1,ly:1}],[.75,1.3,{b:{5:1}}]],[.6,.75,.85,.95,1.05,1.15,1.3,1.5]],
 drop:[{u:-15.4,v:-37.6,yaw:P2},6,[[.1,.62,{ry:-1}],[.62,.74,{ry:-1,lx:-1}]],[.6,.7,.8,.95,1.1,1.25,1.35,1.42,1.5,1.62,1.8,2.1]],
 carve:[{u:-26,v:0,yaw:0},5,[[.3,1.3,{b:{7:1}}],[1.3,2.3,{b:{6:1}}]],[.3,.6,.9,1.25,1.6,2]],
 manual:[{u:-25,v:10,yaw:0},4,[[.1,3,{ry:-.45}]],[.2,.5,1,1.5]], idle:[{u:-25,v:-7.8,yaw:0},0,[],[.1,.8,1.6,2.6]] };
(async()=>{ const [name,deg='-90',who='0']=process.argv.slice(2), S=SC[name], W=460,H=500;
 const b=await chromium.launch({executablePath:require('./env.js').CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--allow-file-access-from-files']});
 const p=await b.newPage({viewport:{width:W,height:H}}); p.on('pageerror',e=>console.log('ERR',e.message,e.stack.slice(0,300))); p.on('console',m=>m.type()==='error'&&!/ERR_|fonts/.test(m.text())&&console.log('LOG',m.text().slice(0,300)));
 await p.addInitScript(()=>{ window.__noLoop=true; window.gp={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}; window.gpOn=false; navigator.getGamepads=()=>window.gpOn?[window.gp]:[];
  window.pad=o=>{ gp.axes=[o.lx||0,-(o.ly||0),o.rx||0,-(o.ry||0)]; gp.buttons.forEach((x,i)=>{const v=(o.b||{})[i]||0;x.pressed=v>.5;x.value=v;}); };
  window.play=(sc,T)=>{ const n=Math.round(T*60); for(let k=0;k<n;k++){ const t=window.__t+=1/60; let o={b:{}}; for(const [a,b,v] of sc) if(t>=a&&t<b) o=Object.assign({},o,v,{b:Object.assign({},o.b,v.b)}); pad(o); __game.tick(1/60,true); } }; });
 await p.goto(`${require("./env.js").PAGE}/dist/ptg-skate.html?q=mid`,{waitUntil:'domcontentloaded'}); await p.waitForFunction('window.__game',{timeout:60000}); await p.addStyleTag({content:'.game{visibility:hidden}'});
 await p.evaluate(([st,s,who])=>{ const G=__game; gpOn=true; pad({});G.tick(.016,true);pad({b:{0:1}});G.tick(.016,true);pad({});G.tick(.016,true); if(+who)G.Skater.dress({who:+who}); window.__t=0; G.S.safe=null; G.Phys.reset(st); G.S.push=-1; for(let i=0;i<40;i++){G.S.u=st.u;G.S.v=st.v;G.S.s=0;G.tick(1/60,true);} G.S.s=s; window.__t=0; },[S[0],S[1],who]);
 let t0=0; const fs=[]; for(const [n,t] of S[3].entries()){ await p.evaluate(([sc,d,deg])=>{ play(sc,d); const G=__game,j=G.Skater.joints[0],c=G.cam,a=(G.S.yaw+deg*Math.PI/180); c.position.set(G.S.u+Math.cos(a)*3.1,G.S.h+1.0,-G.S.v-Math.sin(a)*3.1); c.fov=38; c.aspect=innerWidth/innerHeight; c.updateProjectionMatrix(); c.lookAt(G.S.u,G.S.h+.85,-G.S.v); G.env.render(c,1); },[S[2],t-t0,+deg]); t0=t; const f=`${require("./env.js").ROOT}/out/_${name}${n}.jpg`; fs.push(f); await p.screenshot({path:f,type:'jpeg',quality:85}); }
 await b.close(); execFileSync('python3',['-c',`from PIL import Image,ImageDraw
import sys
o,t,*n=sys.argv[1:]; c=min(6,(len(n)+1)//2) if len(n)>5 else len(n); r=-(-len(n)//c); s=Image.new('RGB',(c*${W},r*${H}))
for i,x in enumerate(n): s.paste(Image.open(x),(i%c*${W},i//c*${H})); ImageDraw.Draw(s).text((i%c*${W}+8,i//c*${H}+8),t.split(',')[i],fill=(255,255,0))
s.thumbnail((2000,2000)); s.save(o,quality=88)`,`${require("./env.js").ROOT}/out/a_${name}.jpg`,S[3].join(','),...fs]); console.log('ok',name); })();
