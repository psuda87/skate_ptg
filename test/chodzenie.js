// Chodzenie po placu: zejście z deski, schody, ściany, skok, wejście do skateshopu i powrót na deskę.
const P=require('../src/physics.js'),W=require('../src/world.js'),S=P.S,H=Math.PI/2,Z={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0}; let bad=0;
const ok=(n,c,x='')=>{ if(!c)bad++; console.log(c?'ok  ':'BŁĄD',n,x); }, go=(T,i)=>{ let steps=0; for(let k=0;k<T*240;k++){ P.step({...Z,...i}); for(const e of P.drain())if(e.t==='step')steps++; if(!isFinite(S.u+S.v+S.h))throw Error('NaN'); } return steps; }, at=()=>[S.u,S.v,S.h].map(x=>x.toFixed(2)).join(' ');
const start=(u,v,yaw)=>{ S.safe=null; P.reset({u,v,yaw}); P.walkOn(); };
start(-20,-7.8,0); let n=go(2,{ly:1,cy:0}); ok('chód na wschód',S.mode==='walk'&&S.u>-17.3&&S.u<-16&&Math.abs(S.v+7.8)<.05,at()+' kroków '+n); ok('rytm kroków',n>=3&&n<=6);
go(2,{ly:1,rt:1,cy:0}); ok('bieg szybszy',S.s>3.9,S.s.toFixed(2)); go(1,{lx:1,cy:0}); ok('gałka w prawo to na południe',S.vv<-1.2,at());
start(-20,-7.8,0); go(.1,{}); let top=0; for(let k=0;k<200;k++){ P.step({...Z,a:k<20,cy:0}); top=Math.max(top,S.h); } ok('skok',top>.45&&top<.7&&!S.walk.fall,top.toFixed(2));
start(-3,1,H); go(1,{}); start(-6,8,H); go(9,{ly:1,cy:H}); ok('wejście po schodach na taras',Math.abs(S.h-W.H1)<.02||S.h>1.1,at());
start(-5,-7.75,0); go(5,{ly:1,cy:0}); ok('podstawa pomnika zatrzymuje',S.h<.6&&S.u<1.2,at());
start(-22.9,-1,H); S.u=-24; go(3,{ly:1,cy:0}); ok('niska rurka do przejścia',S.u>-20.5,at());
const Q=W.SHOP; start((Q.d0+Q.d1)/2,20.6,H); go(3,{ly:1,cy:H}); ok('wejście drzwiami do sklepu',S.v>Q.v0+1&&S.v<Q.v1-.2&&Math.abs(S.h-Q.h)<.02,at());
let out=false; const ins=()=>S.u>Q.u0&&S.u<Q.u1&&S.v>Q.v0&&S.v<Q.v1; for(let a=0;a<48;a++){ start((Q.d0+Q.d1)/2,24.2,H); let was=ins(); for(let k=0;k<240*4;k++){P.step({...Z,ly:1,rt:1,cy:a*Math.PI/24}); const now=ins(); if(now!==was&&(S.u<Q.d0||S.u>Q.d1||Math.abs(S.v-Q.v0)>.2))out=true; was=now;} } ok('ściany sklepu trzymają',!out);
start(-3.9,24,0); go(.2,{}); ok('powrót na deskę',P.walkOff()&&S.mode==='ground'); start(-20,-7.8,0); go(1.5,{ly:1,rt:1,cy:0}); const v=S.s; P.walkOff(); ok('rozbieg przechodzi na deskę',S.s>2.8,v.toFixed(2)+' → '+S.s.toFixed(2)); P.reset({u:-20,v:-7.8,yaw:0}); S.s=5; P.walkOn(); go(.05,{cy:0}); ok('zejście w biegu',S.mode==='walk'&&S.s>3);
// losowe chodzenie: bez utknięcia w ścianie i bez wejścia na pomnik
let r=5; const rnd=()=>(r=(r*16807)%2147483647)/2147483647; let hi=0,moved=0; for(let q=0;q<60;q++){ start(-28+rnd()*38,-50+rnd()*70,0); const u=S.u,v=S.v; for(let j=0;j<8;j++){ const cy=rnd()*6.28,a=rnd()<.4; for(let k=0;k<200;k++){ P.step({...Z,ly:1,rt:rnd()<.5?1:0,a:a&&k<20,cy}); hi=Math.max(hi,S.h); } } if(Math.hypot(S.u-u,S.v-v)>.5)moved++; } ok('losowe chodzenie',hi<4.2&&moved>=57,'najwyżej '+hi.toFixed(2)+' ruszyło '+moved+'/60');
console.log('błędy:',bad); process.exitCode=bad?1:0;
