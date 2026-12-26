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
const Q=W.SHOP, HS=H+Q.rot, L=()=>Q.loc(S.u,S.v); start(...Q.at((Q.d0+Q.d1)/2,20.6),HS); go(3,{ly:1,cy:HS}); ok('wejście drzwiami do sklepu',L()[1]>Q.v0+1&&L()[1]<Q.v1-.2&&Math.abs(S.h-Q.h)<.02,at());
let out=false; const ins=()=>{const [u,v]=L();return u>Q.u0&&u<Q.u1&&v>Q.v0&&v<Q.v1;}; for(let a=0;a<48;a++){ start(...Q.at((Q.d0+Q.d1)/2,24.2),HS); let was=ins(); for(let k=0;k<240*4;k++){P.step({...Z,ly:1,rt:1,cy:a*Math.PI/24}); const now=ins(); const [u,v]=L(); if(now!==was&&(u<Q.d0||u>Q.d1||Math.abs(v-Q.v0)>.2))out=true; was=now;} } ok('ściany sklepu trzymają',!out);
start(...Q.at(-3.9,24),0); go(.2,{}); ok('powrót na deskę',P.walkOff()&&S.mode==='ground'); start(-20,-7.8,0); go(1.5,{ly:1,rt:1,cy:0}); const v=S.s; P.walkOff(); ok('rozbieg przechodzi na deskę',S.s>2.8,v.toFixed(2)+' → '+S.s.toFixed(2)); P.reset({u:-20,v:-7.8,yaw:0}); S.s=5; P.walkOn(); go(.05,{cy:0}); ok('zejście w biegu',S.mode==='walk'&&S.s>3);
// chodnikiem z placu do sklepu, a potem ściany: po zejściu z deski tuż przy murku postać odsuwa się i nie wchodzi w niego
start(3,29.4,Math.PI); { const [u,v]=[-1.5,29.3]; go(3.4,{ly:1,cy:Math.atan2(v-S.v,u-S.u)}); ok('chodnik do sklepu',Math.abs(S.h-W.H1)<.02&&S.u<-1.2,at()); }
{ let bad2='',near=9; const clear=()=>{ let d=9; for(let r=.05;r<.6&&d>r;r+=.05)for(let a=0;a<24;a++)if(W.ground(S.u+Math.cos(a*PI2/24)*r,S.v+Math.sin(a*PI2/24)*r)>S.h+.41)d=Math.min(d,r); return d; }, PI2=Math.PI*2;
  for(const [n,u,v,cy] of [['klomb',-15.75,-16,0],['klomb od wschodu',-11.72,-16,Math.PI],['klomb od południa',-13.7,-17.85,H],['murek przy sklepie',1.2,25.6,Math.PI],['huba',-18.1,-31,0],['drewniany murek',14.3,-40,0],['skrzynka',...Q.at(-.4,20.7),-H]]){ start(u,v,cy); go(1.2,{}); const c0=clear(); go(1.5,{ly:1,cy}); const c1=clear(); near=Math.min(near,c0,c1); if(Math.min(c0,c1)<.27)bad2+=n+' '+c0.toFixed(2)+' '+c1.toFixed(2)+'; '; } ok('odstęp od murków',!bad2,bad2||near.toFixed(2)); }
// losowe chodzenie: bez utknięcia w ścianie i bez wejścia na pomnik
let r=5; const rnd=()=>(r=(r*16807)%2147483647)/2147483647; let hi=0,moved=0; for(let q=0;q<60;q++){ start(-28+rnd()*38,-50+rnd()*70,0); const u=S.u,v=S.v; for(let j=0;j<8;j++){ const cy=rnd()*6.28,a=rnd()<.4; for(let k=0;k<200;k++){ P.step({...Z,ly:1,rt:rnd()<.5?1:0,a:a&&k<20,cy}); hi=Math.max(hi,S.h); } } if(Math.hypot(S.u-u,S.v-v)>.5)moved++; } ok('losowe chodzenie',hi<4.2&&moved>=57,'najwyżej '+hi.toFixed(2)+' ruszyło '+moved+'/60');
console.log('błędy:',bad); process.exitCode=bad?1:0;
