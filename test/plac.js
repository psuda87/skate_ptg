// Przejazdy przez zmienione przeszkody: fale w obie strony, ćwiartka w narożniku, zaokrąglony murek, brak szpary przy stopniach.
const W=require('../src/world.js'); global.World=W; const Phys=require('../src/physics.js'); let bad=0; const ok=(n,c,x='')=>{if(!c)bad++;console.log(c?'ok  ':'BŁĄD',n,x);};
const Z={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0,a:false,b:false,x:false,y:false,lb:false,rb:false}, S=Phys.S;
function ride(u,v,yaw,s,sec){ Phys.reset({u,v,yaw}); S.s=s; let fall='',top=-9,air=0; for(let i=0;i<sec*240;i++){ Phys.step(Object.assign({},Z),1/240); top=Math.max(top,S.h); if(S.mode==='air')air++; for(const e of Phys.drain())if(e.t==='bail')fall=e.why; if(fall)break; } return {fall,top:+top.toFixed(2),air:+(air/240).toFixed(2),u:+S.u.toFixed(1),v:+S.v.toFixed(1),s:+S.s.toFixed(1),mode:S.mode}; }
for(const s of [3,4.5,6,7.5]){ let r=ride(-23,20.1,0,s,4); ok('fale w stronę sklepu, '+s+' m/s',!r.fall,JSON.stringify(r)); r=ride(-3.4,20.1,Math.PI,s,4); ok('fale w stronę ulicy, '+s+' m/s',!r.fall,JSON.stringify(r)); }
for(const s of [3,4.5,6]){ const r=ride(-27,-27,-Math.PI/2,s,1.2); ok('ćwiartka w narożniku, '+s+' m/s',!r.fall||/przeszkod/i.test(r.fall),JSON.stringify(r)); }
{ let gap=0; for(let u=-27;u<-4;u+=.5)for(let v=14.5;v<17.4;v+=.02)if(W.ground(u,v)<W.ground(u,v-.1)-.02&&W.ground(u,v+.25)>W.ground(u,v)+.02)gap++; ok('brak szpary między stopniami a tarasem',!gap,gap); }
{ const h=[0,1,2,3].map(k=>{let m=0;for(let u=-21+4*k;u<-17+4*k;u+=.05)m=Math.max(m,W.ground(u,20)-W.H1);return +m.toFixed(2);}); ok('fale rosną w stronę sklepu',h.every((x,i)=>!i||x>h[i-1]+.05),h.join(' ')); }
console.log('błędy:',bad); process.exitCode=bad?1:0;
