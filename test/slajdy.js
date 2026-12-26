// Slajdy po czystym ollie i prędkość po zjechaniu z krawędzi.
// 1. Gałka w dół, druga w górę, potem w bok: zawsze slajd, nigdy flip. Każda strona murka, regular i goofy, gałka w obie strony, różne chwile i odległości.
// 2. Spadnięcie z padu (także w manualu) nie zabiera prędkości.
require('./murek.js');
const P=require('../src/physics.js'),S=P.S,H=Math.PI/2,Z={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0}; let bad=0,n0=0;
const K={'Noseslide':[m=>({f:[m,0]}),m=>({f:[-m,0]})],'Tailslide':[m=>({b:[m,0]}),m=>({b:[-m,0]})],'Bluntslide':[()=>({f:[-.75,-.65],b:[.75,-.65]}),()=>({f:[.75,-.65],b:[-.75,-.65]})],'Nosebluntslide':[()=>({f:[-.75,.65],b:[.75,.65]}),()=>({f:[.75,.65],b:[-.75,.65]})]};
for(const goofy of[false,true])for(const right of[true,false])for(const name in K)K[name].forEach((k,ki)=>{for(const hold of[.10,.14,.18,.26])for(const off of[.12,.2])for(const rel of[0,1]){
  P.cfg.goofy=goofy;S.safe=null;P.reset({u:right?-23.2-off:-22.6+off,v:-26.2,yaw:H});S.s=4.5;P.drain();const log=[],T=.62,c={...Z};
  for(let n=0;n<430;n++){const q=n/240;let f=[0,0],b=[0,0];if(q>.3&&q<T)b=[0,-1];if(q>=T-.03&&q<T+.06){f=[0,1];b=[0,-1];}if(q>=T+.06&&q<T+hold)f=rel?[0,0]:[0,1];if(q>=T+hold&&q<T+1.1){const z=k(right?1:-1);f=z.f||[0,0];b=z.b||[0,0];}
    const[L,R]=goofy?[b,f]:[f,b],w={lx:L[0],ly:L[1],rx:R[0],ry:R[1]};for(const j in w)c[j]+=Math.max(-.09,Math.min(.09,w[j]-c[j]));P.step({...c});for(const e of P.drain()){if(e.why)log.push('!'+e.why);else if(e.t==='trick')log.push(e.name);}}
  n0++;const want=(right!==goofy?'FS ':'BS ')+name;if(log.join()!==want){bad++;if(bad<9)console.log('BŁĄD',goofy?'goofy':'regular',right?'murek z prawej':'murek z lewej','oczekiwane',want,'jest',log.join(' | ')||'nic',{ki,hold,off,rel});}}});
console.log('slajdy:',n0,'prób, błędy:',bad);
P.cfg.goofy=false;for(const [nm,st,end] of[['pad',{u:-15,v:0,yaw:0},2],['niski pad',{u:-7.4,v:-7.8,yaw:Math.PI},2],['stopnie w dół',{u:-15.4,v:-37,yaw:H},2.4]])for(const [m,i] of[['bez manuala',{}],['manual',{ry:-.45}],['nose manual',{ly:.45}],['manual do oporu',{ry:-.75}]]){
  S.safe=null;P.reset({...st});S.s=4;P.drain();let s0=0,why='';for(let n=0;n<end*240;n++){P.step({...Z,...i});for(const e of P.drain())if(e.why)why=e.why;}
  const ok=!why&&S.s>2.9;if(!ok){bad++;console.log('BŁĄD',nm,m,'prędkość',S.s.toFixed(2),why);}}
console.log('wszystkie błędy:',bad);process.exitCode=bad?1:0;
