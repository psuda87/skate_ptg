// Deska niedokręcona przy lądowaniu = upadek. Flipy i shove-ity zaczynane coraz później, przy niskim i wysokim wybiciu, wolną i szybką gałką, z automatycznym łapaniem i bez.
const P=require(process.argv[2]||'../src/physics.js'),S=P.S,Z={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0},D=57.3;
let n=0,land=0,fall=0,bad=0,worst=0;
const K={kickflip:[{lx:-.85,ly:.55},{ry:-1}],heelflip:[{lx:.85,ly:.55},{ry:-1}],'360 flip':[{lx:-.85,ly:.55},{rx:.8,ry:-.75}],shove:[{ly:0},{rx:.9,ry:-.4}],spozniony:[{lx:-1},{}]};
for(const goofy of[false,true])for(const auto of[true,false])for(const flip of[1,.5])for(const pop of[1,.5])for(const load of[.05,.25])for(const k in K)for(let late=0;late<.62;late+=.03){
  Object.assign(P.cfg,P.DEF,{goofy,autoCatch:auto,flip,pop}); S.safe=null; P.reset({u:-26,v:-7.8,yaw:0}); S.s=4; P.drain(); const m=o=>goofy?{lx:-(o.rx||0),ly:o.ry||0,rx:-(o.lx||0),ry:o.ly||0}:o, T=.3+load; let was=null,air=false; n++;
  for(let i=66;i<440;i++){ const q=i/240,g={...Z}; if(q>.3&&q<T)Object.assign(g,m({ry:-1})); const t0=k==='spozniony'?T+.12+late:T+late*.25; if(q>=T-.02&&q<t0&&k!=='spozniony')Object.assign(g,m({ry:-1})); if(k==='spozniony'&&q>=T-.02&&q<T+.05)Object.assign(g,m({ly:1})); if(q>=t0&&q<t0+.07)Object.assign(g,m(Object.assign({},K[k][0],K[k][1])));
    if(S.mode==='air'){ air=true; was=[P.wrap(S.br)*D,P.wrap(S.by*2)/2*D]; } P.step(g); const ev=P.drain(); if(!air)continue;
    if(ev.some(e=>e.t==='bail')||S.mode==='bail'){ fall++; break; }
    if(S.mode==='ground'){ land++; const w=Math.abs(was[0]); worst=Math.max(worst,w); if(w>25){ bad++; if(bad<8)console.log('BŁĄD',goofy?'goofy':'regular',k,'flip',flip,'wybicie',pop,load,'opóźnienie',late.toFixed(2),'przechył',w|0); } break; } } }
Object.assign(P.cfg,P.DEF); console.log(`niedokręcona deska: ${n} prób, lądowania ${land}, upadki ${fall}, największy przechył przy lądowaniu ${worst|0} stopni, błędy: ${bad}`); process.exitCode=bad||!fall?1:0;
