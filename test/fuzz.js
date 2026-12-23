const {run,S,P,W}=require('./t.js');
const A={u:-20,v:8,yaw:Math.PI/2};
run('bank up slow',A,3,[],3);
run('bank air 180',A,5.5,[[.7,1.0,{ry:-1}],[1.0,1.1,{ry:-1,ly:1}],[1,1.7,{lt:1}]],3);
run('pad kick',{u:-19.6,v:0,yaw:0},5,[[.1,.3,{ry:-1}],[.3,.42,{ry:-1,lx:-1}]],1.5);
run('terrace gap',{u:3,v:10,yaw:Math.PI},5,[[.1,.35,{ry:-1}],[.35,.47,{ry:-1,rx:-1,lx:-1}]],2);
run('terrace dbl kick',{u:4,v:9,yaw:Math.PI},6,[[.1,.45,{ry:-1}],[.45,.55,{ry:-1,lx:-1}],[.5,1.1,{rb:1}]],2);
run('manual catch',{u:-26,v:-7.8,yaw:0},4,[[.1,.4,{ry:-1}],[.4,.5,{ry:-1,lx:-1}],[.72,.85,{ly:.8}]],2,{autoCatch:false});
run('manual nocatch',{u:-26,v:-7.8,yaw:0},4,[[.1,.4,{ry:-1}],[.4,.5,{ry:-1,lx:-1}]],2,{autoCatch:false});
run('goofy kickflip',{u:-26,v:-7.8,yaw:0},4,[[.1,.4,{ly:-1}],[.4,.5,{ly:-1,rx:1}]],2,{goofy:true});
// losowe wejścia
Object.assign(P.cfg,P.DEF); P.reset(W.spawn); P.drain(); let rnd=(s=>()=>(s=Math.imul(s^s>>>15,s|1),s^=s+Math.imul(s^s>>>7,s|61),((s^s>>>14)>>>0)/4294967296))(5);
let c={},stuck=0,maxs=0,worst=0,i={}; const t0=Date.now();
for(let n=0;n<240*400;n++){ if(n%48==0){ const st=()=>rnd()<.45?0:[-1,1,-.5,.5][rnd()*4|0]; i={lx:st(),ly:st(),rx:st(),ry:rnd()<.4?-1:st(),lt:rnd()<.25?1:0,rt:rnd()<.25?1:0,a:rnd()<.6,b:rnd()<.04,rb:rnd()<.05,lb:0,l3:0,r3:0,x:0,y:0}; }
 P.step(i); if(!isFinite(S.u+S.h+S.s+S.yaw+S.by+S.br+S.bp)) throw 'NaN'; maxs=Math.max(maxs,Math.abs(S.s)); if(S.mode!='bail'){ const d=W.ground(S.u,S.v)-S.h; if(d>.2){worst=Math.max(worst,d);stuck++;} }
 for(const e of P.drain()){ const k=e.t=='trick'?'T:'+e.name:e.t=='bail'?'B:'+e.why:e.t; c[k]=(c[k]||0)+1; } }
console.log('us/step',(Date.now()-t0)*1000/96000,'maxs',maxs,'under',stuck,worst); console.log(Object.entries(c).sort((a,b)=>b[1]-a[1]).map(x=>x.join(' ')).join('; '));
