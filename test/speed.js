// Każdy trik przy gałkach przerzucanych natychmiast, w 60 ms i w 110 ms, przy odczycie pada 60 Hz.
require('./murek.js');
const P=require('../src/physics.js'),T=require('../src/tricks.js'),S=P.S;
const AT={flat:[{u:-26,v:-7.8,yaw:0},4],stairs:[{u:-16.5,v:-37.15,yaw:Math.PI/2},5.5],ledge:[{u:-23.35,v:-26,yaw:Math.PI/2},4.5],rail:[{u:-23.15,v:-2.5,yaw:Math.PI/2},4.5],wall:[{u:.4,v:-2.4,yaw:-.35},4.8]},Z={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0};
for(const ms of[0,60,110]){ let bad=[]; for(const t of T){ const [st,s0]=AT[t.at||'flat']; Object.assign(P.cfg,P.DEF,t.cfg||{},{goofy:false}); S.safe=null; P.reset({...st}); P.drain(); if(t.sw)S.stance=-1; S.s=t.s??s0; const i={...Z},cur={...Z},log=[]; let bail='';
 for(let n=0;n<2.8*240;n++){ const q=n/240,g={...Z},b={}; for(const [a,e,k] of t.demo) if(q>=a&&q<e) for(const j in k)(j in Z)?g[j]=k[j]:b[j]=1; let g2={...g},b2={...b}; if(t.sw){g2.lx=-g.rx;g2.ly=g.ry;g2.rx=-g.lx;g2.ry=g.ly;g2.lt=g.rt;g2.rt=g.lt;if(b.lb||b.rb){b2.lb=b.rb;b2.rb=b.lb;}}
  const d=ms?1/(ms*.24)*2:9; for(const k in Z)cur[k]=k==='lt'||k==='rt'?g2[k]:cur[k]+Math.max(-d,Math.min(d,g2[k]-cur[k])); if(n%4===0){Object.assign(i,cur);for(const k of['a','b','x','y','lb','rb','l3','r3','left','right'])i[k]=!!b2[k];}
  P.step(i); for(const e of P.drain()){if(e.t==='trick')log.push(e.name);if(e.t==='bail'&&!bail)bail=e.why;} if(bail||(t.grind&&log.some(x=>x.endsWith(t.name))))break; }
 if(bail||!log.some(x=>x===t.name||x===t.alt||x.replace(/^[FB]S /,'')===t.name))bad.push(t.name+' → '+log.join(', ')+' '+bail); } console.log(ms+' ms:',T.length-bad.length+'/'+T.length,'\n   '+bad.join('\n   ')); }
