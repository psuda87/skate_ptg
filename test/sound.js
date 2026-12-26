// node test/sound.js --seams: sam przebieg stuknięć, bez Chrome i urządzenia audio.
function testSeams(){
  const assert=require('node:assert/strict'), vm=require('node:vm');
  const World=require('../src/world.js');
  const source=require('node:fs').readFileSync(require.resolve('../src/audio.js'),'utf8');
  const Sound=vm.runInNewContext(source+'\nSound',{World});
  function ride({fps=60,s=3,d=0,mode='ground',start=-26.1,v=-7.8,yaw=0,slide=0,on=true}={}){
    const hits=[];
    Sound.reset();
    for(let i=0;i<=fps;i++){
      const u=start+Math.cos(yaw)*s*i/fps, y=v+Math.sin(yaw)*s*i/fps;
      const q=Sound.state({u,v:y,s,vu:s,vv:0,yaw,mode,man:d?{d}:null,slide});
      Sound.seams(q,1/fps,on,(name,g,opt)=>{
        assert.equal(name,'joint');
        assert(g>0&&g<.65&&opt.at>=0&&opt.at<=1/fps+1e-10);
        hits.push({t:(i-1)/fps+opt.at,front:opt.rate>1});
      });
    }
    return hits;
  }
  for(const fps of [15,30,60,120]){
    for(const s of [3,6,9]){
      const hits=ride({fps,s});
      assert.equal(hits.length,2*s/.6);
      const lead=hits.filter(h=>h.front), rear=hits.filter(h=>!h.front);
      assert(Math.abs(lead[0].t-(.3-.20801)/s)<1e-7);
      for(let i=0;i<lead.length;i++)assert(Math.abs(rear[i].t-lead[i].t-.41602/s)<1e-7);
    }
    assert.equal(ride({fps,yaw:Math.PI}).length,10);
    assert.equal(ride({fps,s:12}).length,40);
  }
  for(const d of [1,-1]){
    const hits=ride({d});assert.equal(hits.length,5);assert(hits.every(h=>h.front===(d<0)));
  }
  for(const opt of [{mode:'air'},{mode:'walk'},{on:false},{s:0},{s:.2},{slide:1},{start:-39,v:3}])
    assert.equal(ride(opt).length,0);
  // Jedna pionowa fuga x = -24. Punkt środkowy deski przecina ją w połowie próby.
  // W tym oknie żadne z kół nie przekracza poziomej fugi.
  function oneJoint(degrees,steps,manual=0,speed=4){
    Sound.reset();
    const yaw=degrees*Math.PI/180, hits=[], mid=steps.reduce((a,b)=>a+b)/2;
    let elapsed=0;
    for(const dt of [0,...steps]){
      const along=(elapsed+dt-mid)*speed;
      const q=Sound.state({u:-24+along*Math.cos(yaw),v:-7.5+along*Math.sin(yaw),
        yaw,mode:'ground',s:speed,man:manual?{d:manual}:null});
      Sound.seams(q,dt,true,(_,g,opt)=>hits.push(elapsed+opt.at));
      elapsed+=dt;
    }
    const expected=[];
    for(const axle of [1,-1]){
      if(axle===manual)continue;
      const center=mid-axle*.20801/speed;
      const half=.078*Math.abs(Math.tan(yaw))/speed;
      if(degrees===0)expected.push(center);
      else expected.push(center-half,center+half);
    }
    hits.sort((a,b)=>a-b);
    assert.equal(hits.length,expected.length,'kąt '+degrees+'°, krok '+steps[0]);
    expected.forEach((t,i)=>assert(Math.abs(t-hits[i])<1e-7,'czas koła '+i));
  }
  for(const fps of [15,30,60,120]){
    const steps=Array(fps*2/15).fill(1/fps);
    for(const angle of [0,7.5,-7.5,22.5,-22.5])oneJoint(angle,steps);
    for(const manual of [1,-1])oneJoint(22.5,steps,manual);
  }
  oneJoint(7.5,[.012,.013,.024,.016,.034,.014,2/15-.113]);
  oneJoint(22.5,Array(16).fill(1/60),0,2);

  const none=()=>assert.fail('Stuk po przeskoku pozycji');
  for(const [u,on,ev] of [[-25,true,[]],[-18,true,[]],[-17.9,false,[]],[-17.8,true,[]],[-17.7,true,[{t:'respawn'}]],[-17.6,true,[]]])
    Sound.seams({u,v:-7.8,s:6,yaw:0,m:'ground',ev},1/60,on,none);
  console.log('Fugi OK: czas obu osi, 15–120 FPS, skos, manuale, powietrze, pauza, powrót do znacznika.');
}
function testContacts(){
  const assert=require('node:assert/strict'), vm=require('node:vm');
  const source=require('node:fs').readFileSync(require.resolve('../src/audio.js'),'utf8');
  const Sound=vm.runInNewContext(source+'\nSound');
  function contact(e,q={}){
    const hits=[];
    Sound.event(e,{m:'walk',mat:'tile',s:1.65,...q},(name,g,opt={})=>hits.push({name,g,...opt}));
    return hits;
  }
  const push={t:'push'}, step={t:'step'}, land={t:'land',v:3.5,clean:true};
  const walk=contact(push), run=contact(step,{s:4.4}), grass=contact(step,{mat:'soft'});
  assert.deepEqual(walk,contact(step));
  assert.deepEqual(walk.map(h=>h.name),['step']);
  assert(run[0].g>walk[0].g && grass[0].g<walk[0].g && grass[0].lp<walk[0].lp);
  assert.deepEqual(contact({...land,foot:true}).map(h=>h.name),['step']);
  assert.deepEqual(contact(push,{m:'ground'}).map(h=>h.name),['push']);
  for(const wood of [false,true]){
    const h=contact(land,{m:'ground',wood});
    assert.deepEqual(h.map(x=>x.name),[wood?'landw':'land','low']);
    assert(h.every(x=>!x.at),'Fuga wyłącznie po kontakcie kół z łączeniem');
  }
  console.log('Kontakty OK: marsz, bieg, trawa, lądowanie pieszo, odpychanie i lądowania deski.');
}
if(process.argv[2]==='--seams'){testSeams();testContacts();return;}

// node test/sound.js [katalog na wav]: 1) czy start samym padem pokazuje prośbę o dotknięcie i czy kliknięcie włącza dźwięk, 2) przejazdy zapisane do wav, poziomy i przesterowanie.
const {chromium}=require('./env.js'),fs=require('fs'); const dir=process.argv[2]||`${require("./env.js").ROOT}/out/snd`; fs.mkdirSync(dir,{recursive:true});
(async()=>{ const b=await chromium.launch({executablePath:require('./env.js').CHROME,args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
 const p=await b.newPage({viewport:{width:480,height:300}}); p.on('pageerror',e=>console.log('ERR',e.message,e.stack.slice(0,300)));
 await p.addInitScript(()=>{ window.__noLoop=true; window.gp={connected:true,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))}; navigator.getGamepads=()=>[gp]; window.pad=o=>{ gp.axes=[o.lx||0,-(o.ly||0),o.rx||0,-(o.ry||0)]; const B={a:0,b:1,lt:6,rt:7}; gp.buttons.forEach((x,i)=>{x.pressed=false;x.value=0;}); for(const k in B)if(o[k]){gp.buttons[B[k]].pressed=true;gp.buttons[B[k]].value=o[k];} }; });
 await p.goto(`${require("./env.js").PAGE}/dist/ptg-skate.html?q=low`,{waitUntil:'domcontentloaded'}); await p.waitForFunction('window.__game',{timeout:60000});
 await p.evaluate(()=>{const G=__game;pad({});G.tick(.016,true);pad({a:1});G.tick(.016,true);pad({});G.tick(.016,true);});
 const st=()=>p.evaluate(()=>{__game.tick(.016,true);return {kontekst:Sound.ctx&&Sound.ctx.state,prosba:!document.getElementById('snd').hidden};}); console.log('start samym padem',await st()); await p.waitForTimeout(300); await p.mouse.click(200,120); await p.waitForTimeout(1200); console.log('po kliknięciu',await st(),'gotowe',await p.evaluate('Sound.ready'));
 await p.evaluate(async()=>{ for(let i=0;i<40;i++)__game.tick(.016,true); });
 const L=[.1,.62,{ry:-1}],P=[.62,.7,{ry:-1,ly:1}], R={
  jazda:[{u:-26,v:-7.8,yaw:0},0,[[.2,3.5,{a:1}],[4,4.6,{b:1}]],5], ollie:[{u:-26,v:-7.8,yaw:0},4,[L,P],2.4], kickflip:[{u:-26,v:-7.8,yaw:0},4,[L,[.62,.67,{lx:-1}]],2.4], powerslide:[{u:-26,v:-7.8,yaw:0},5.5,[[.5,1.5,{lx:-1,rx:1}]],2.2],
  '50-50 murek':[{u:-23.35,v:-26,yaw:Math.PI/2},4.5,[L,P,[.86,2,{ly:1,ry:-1}]],3], '50-50 rurka':[{u:-23.15,v:-2.5,yaw:Math.PI/2},4.5,[L,P,[.86,2,{ly:1,ry:-1}]],3], 'boardslide rurka':[{u:-23.15,v:-2.5,yaw:Math.PI/2},4.5,[L,P,[.86,2,{lx:1,rx:-1}]],3], 'noseslide murek':[{u:-23.35,v:-26,yaw:Math.PI/2},4.5,[L,P,[.86,2,{lx:1}]],3], manual:[{u:-26,v:-7.8,yaw:0},4.5,[[.2,1.8,{ry:-.45}]],2.4], upadek:[{u:-26,v:-7.8,yaw:0},4,[L,[.62,.67,{lx:-1}],[.75,1.3,{lt:1}]],2.6]};
 for(const n in R){ const r=await p.evaluate(async([[pos,s,demo,T],rate])=>{ const o=new OfflineAudioContext(2,T*rate,rate); Sound.reset(); await Sound.offline(o); const S=Phys.S,Z={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0}; Phys.reset(pos); S.s=s; Phys.drain(); const N=Math.floor(T*60)-1; const ev=[],mode=[];
   for(let k=1;k<=N;k++) o.suspend(k/60).then(()=>{ const t=k/60; let i={...Z}; for(const [a,e,v] of demo)if(t>=a&&t<e)Object.assign(i,v); const E=[]; for(let j=0;j<4;j++){Phys.step(i);E.push(...Phys.drain());} const q=Sound.state(S); q.ev=E.filter(e=>e.t!=='trick'); for(const e of E)ev.push(t.toFixed(2)+' '+(e.name||e.t)); Sound.frame(q,1/60,true); o.resume(); });
   const B=await o.startRendering(), a=B.getChannelData(0), c=B.getChannelData(1); let pk=0; for(const x of a)pk=Math.max(pk,Math.abs(x)); const rms=[]; for(let t=0;t<T;t+=.1){ let q=0,i0=t*rate|0,i1=Math.min(a.length,(t+.1)*rate|0); for(let i=i0;i<i1;i++)q+=a[i]*a[i]; rms.push(Math.sqrt(q/(i1-i0))); }
   const w=new Int16Array(a.length*2); for(let i=0;i<a.length;i++){w[2*i]=Math.max(-1,Math.min(1,a[i]))*32767;w[2*i+1]=Math.max(-1,Math.min(1,c[i]))*32767;} const u=new Uint8Array(w.buffer); let str=''; for(let i=0;i<u.length;i+=32768)str+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); return {pk,rms,ev,raw:btoa(str)}; },[R[n],44100]);
  const d=Buffer.from(r.raw,'base64'),h=Buffer.alloc(44); h.write('RIFF',0);h.writeUInt32LE(36+d.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(44100,24);h.writeUInt32LE(176400,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(d.length,40); fs.writeFileSync(dir+'/'+n.replace(/ /g,'_')+'.wav',Buffer.concat([h,d]));
  console.log(n.padEnd(17),'szczyt',r.pk.toFixed(2),'| dB co 0,1 s',r.rms.map(x=>Math.round(20*Math.log10(x+1e-5))).join(' '),'|',r.ev.join(', ')); }
 await b.close(); })();
