// Każdy trik z książki odtworzony w fizyce: nazwa musi się zgadzać i nie może być upadku.
require('./murek.js');
const P=require('../src/physics.js'),T=require('../src/tricks.js'),S=P.S;
const AT={flat:[{u:-26,v:-7.8,yaw:0},4],stairs:[{u:-16.5,v:-37.15,yaw:Math.PI/2},5.5],ledge:[{u:-23.35,v:-26,yaw:Math.PI/2},4.5],rail:[{u:-23.15,v:-2.5,yaw:Math.PI/2},4.5],wall:[{u:.4,v:-2.4,yaw:-.35},4.8]};
const Z={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0}; let bad=0; const only=process.argv[2]; if(process.env.WALL)AT.wall=eval(process.env.WALL);
function play(t,goofy){ const [st,s0]=AT[t.at||'flat']; Object.assign(P.cfg,P.DEF,t.cfg||{},{goofy}); S.safe=null; const p={...st}; if(goofy&&t.at==='ledge')p.u=-22.45; if(goofy&&t.at==='rail')p.u=-22.65; P.reset(p); P.drain(); const nat=goofy?-1:1; if(t.sw)S.stance=-nat; S.s=t.s??s0; const i={...Z}, log=[]; let bail='',landed=false;
  for(let n=0;n<2.8*240;n++){ const q=n/240, g={...Z}, b={}; for(const [a,e,k] of t.demo) if(q>=a&&q<e) for(const j in k) (j in Z)?g[j]=k[j]:b[j]=1;
    const g2={...g},b2={...b}; if((goofy)!==(!!t.sw)){ /* gałki: lewa stopa to lewa gałka */ const m=1; g2.lx=-g.rx;g2.ly=g.ry;g2.rx=-g.lx;g2.ry=g.ly; g2.lt=g.rt;g2.rt=g.lt; if(b.lb||b.rb){b2.lb=b.rb;b2.rb=b.lb;} }
    for(const k in Z) i[k]= k==='lt'||k==='rt'?g2[k]:i[k]+Math.max(-.07,Math.min(.07,g2[k]-i[k])); for(const k of['a','b','x','y','lb','rb','l3','r3','left','right']) i[k]=!!b2[k];
    P.step(i); for(const e of P.drain()){ if(e.t==='trick')log.push(e.name); if(e.t==='bail'&&!bail)bail=e.why+' @'+q.toFixed(2); if(e.t==='land')landed=true; } if(bail||(t.grind&&log.some(x=>x.endsWith(t.name))))break; }
  return {log,bail}; }
for(const t of T){ if(only&&t.name!==only)continue; for(const g of[false,true]){ const r=play(t,g), ok=r.log.some(x=>x===t.name||x===t.alt||(t.grind&&x.replace(/^[FB]S /,'')===t.name)||x.replace(/^[FB]S /,'')===t.name)&&!r.bail; if(!ok){bad++; console.log('BŁĄD',g?'goofy  ':'regular',t.name.padEnd(22),'|',r.log.join(' | '),r.bail);} else if(only) console.log('ok',r.log); } }
console.log(T.length+' trików, błędy: '+bad); process.exitCode=bad?1:0;
