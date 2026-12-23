// Zejścia ze slajdów: L2 obraca deskę w lewo, R2 w prawo, bez spustu deska spada bokiem (wolno: bez upadku, szybko: upadek).
// Każdy slajd na murku i na rurce, z obu stron, w obie strony jazdy, regular i goofy, spust wcześnie, przy końcu, w locie i przy wybiciu.
require('./murek.js');
const P=require('../src/physics.js'),S=P.S,PI=Math.PI,Z={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0},wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)); let bad=0,n0=0,miss=0,jump=0; const seen={};
const K={Noseslide:m=>({f:[m,0]}),Tailslide:m=>({b:[m,0]}),Boardslide:()=>({f:[1,0],b:[-1,0]}),Lipslide:()=>({f:[-1,0],b:[1,0]}),Bluntslide:()=>({f:[-.75,-.65],b:[.75,-.65]}),Nosebluntslide:()=>({f:[-.75,.65],b:[.75,.65]})};
const WHERE={murek:{u:[-23.2,-22.6],v:[-22.8,-17.7],run:3.4},rurka:{u:[-22.9,-22.9],v:[2,7],run:3.4}};
const fails={}, bug=(k,x)=>{bad++;(fails[k]??=[]).push(x);};
for(const at in WHERE)for(const name in K)for(const goofy of[false,true])for(const north of[true,false])for(const right of[true,false])for(const sp of[3,4.5,6])for(const trig of['lt','rt','']) for(const when of trig?['wcześnie','koniec','w locie','wybicie']:['koniec','wybicie']){
  if(at==='murek'&&/Boardslide|Lipslide/.test(name))continue;
  const w=WHERE[at], dir=north?1:-1, side=right===north?-1:1, edge=side<0?w.u[0]:w.u[1];   // right: przeszkoda z prawej
  P.cfg.goofy=goofy; S.safe=null; P.reset({u:edge+side*.16,v:(north?w.v[0]:w.v[1])-dir*sp*.70,yaw:dir*PI/2}); S.s=sp; P.drain();
  const st0=S.stance, c={...Z}, k=K[name](right?1:-1); let D0=null,tOut=0,why='',land=false,tG=0,last=null,on=false,popped=false,again=false,tL=9;
  for(let n=0;n<240*3.4;n++){ const q=n/240,T=.52; let f=[0,0],b=[0,0]; const G=S.mode==='grind'; if(q>.2&&q<T)b=[0,-1]; if(q>=T-.03&&q<T+.06){f=[0,1];b=[0,-1];}
    if(G&&!tG){tG=q;} if(tG&&!tOut&&!G)tOut=q; const left=G?(S.g.dir*S.g.e.d[1]>0?w.v[1]-S.v:S.v-w.v[0])/Math.max(.5,S.g.s):9;
    let hold=q>=T+.12&&!tOut; const popNow=when==='wybicie'&&tG&&q>tG+.42; if(popNow)hold=false; if(hold){f=k.f||[0,0];b=k.b||[0,0];} if(popNow&&!tOut){ const d=q-tG-.42; if(d>.12&&d<.26)b=[0,-1]; else if(d>=.26)f=[0,1]; }
    let tr=0; if(trig&&tG){ if(when==='wcześnie')tr=q>tG+.25?1:0; else if(when==='koniec')tr=left<.3||tOut?1:0; else if(when==='w locie')tr=tOut?1:0; else tr=tOut||popNow&&q>tG+.62?1:0; }
    if(G&&S.g.fam===2){ on=true; if(D0===null&&q>tG+.2||!tr&&q>tG+.2)D0=S.yaw+S.by; }
    const L=goofy?b:f,R=goofy?f:b,t={lx:L[0],ly:L[1],rx:R[0],ry:R[1]}; for(const j in t)c[j]+=Math.max(-.1,Math.min(.1,t[j]-c[j])); c.lt=trig==='lt'?tr:0; c.rt=trig==='rt'?tr:0;
    P.step({...c}); for(const e of P.drain()){ if(e.why&&!why)why=e.why; if(e.t==='pop'&&tG)popped=true; if(e.t==='land'&&tOut&&!land){land=true;tL=q;} }
    const br=S.yaw+S.by; if(last!==null&&tG&&!land)jump=Math.max(jump,Math.abs(wrap(2*(br-last)))/2); last=br; if(tOut&&S.mode==='grind'){again=true;break;} if(why||land&&q>tL+.05)break; }
  if(again||when==='wybicie'&&!popped){   // zjechał, zanim się wybił, albo wskoczył drugi raz
    miss++;continue;}
  if(!on){miss++;continue;} n0++; seen[at+' '+name]=(seen[at+' '+name]||0)+1;
  const key=[at,name,trig||'bez spustu',when].join(' '), info=[goofy?'goofy':'regular',north?'pn':'pd',right?'z prawej':'z lewej',sp+' m/s'].join(' ');
  if(trig||when==='wybicie'){ if(why){bug(key,info+': '+why);continue;} if(!land){bug(key,info+': brak lądowania');continue;}
    if(trig){ const nose=S.yaw+(S.stance!==st0?PI:0), want=D0+(trig==='lt'?1:-1)*PI/2; if(Math.cos(nose-want)<.8)bug(key,info+': nos w złą stronę '+(wrap(nose-want)*57.3|0)); if(S.s<sp*.6)bug(key,info+': utrata prędkości '+S.s.toFixed(2)); } }
  else if(sp>=4.5?!why:0)bug(key,info+': szybko i bokiem, a bez upadku'); }
// powoli i bokiem: bez upadku
for(const goofy of[false,true]){ P.cfg.goofy=goofy; S.safe=null; P.reset({u:-23.06,v:.1,yaw:PI/2}); S.s=3; P.drain(); let why='',g=false; const c={...Z}; for(let n=0;n<240*3.5;n++){ const q=n/240; let a=0,l=0; if(q>.2&&q<.52)a=-1; const w={lx:0,ly:0,rx:0,ry:0}; if(q>.2&&q<.58)w[goofy?'ly':'ry']=-1; if(q>.49&&q<.58)w[goofy?'ry':'ly']=1; if(q>.64){w.lx=1;w.rx=-1;} for(const j in w)c[j]+=Math.max(-.1,Math.min(.1,w[j]-c[j])); if(S.mode==='grind'){g=true; if(S.g.s>1.7)S.g.s=1.7;} P.step({...c}); for(const e of P.drain())if(e.why)why=e.why; } if(!g||why){bad++;console.log('BŁĄD wolne zejście bokiem',goofy?'goofy':'regular',g,why);} }
for(const k in fails)console.log('BŁĄD',k,fails[k].length+'x, np.',fails[k][0]);
console.log('zejścia:',n0,'prób (poza przeszkodą',miss+'), największy przeskok deski',(jump*57.3).toFixed(0),'stopni, błędy:',bad); if(process.argv[2])console.log(seen); if(n0<400){bad++;console.log('BŁĄD za mało udanych wejść');} process.exitCode=bad?1:0;
