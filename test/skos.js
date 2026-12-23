// Skos i szybkość gałki. Sprawdza progi z ustawień: od jakiego skosu jest flip i shove-it, co daje skos w grindzie, i czy szybkość ruchu gałki zmienia szybkość flipa
// tak samo przy odczycie pada 60, 120 i 144 razy na sekundę.
require('./murek.js');
const P=require('../src/physics.js'),S=P.S,H=Math.PI/2,R=Math.PI/180,Z={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0}; let bad=0;
const ok=(c,t)=>{ if(!c){ bad++; console.log('BŁĄD',t); } };
// gałki jako funkcja czasu, odczyt co 1/hz s; zwraca nazwy trików, upadek i czas od wybicia do złapania deski
function run(pos,s,T,fn,hz=60){ S.safe=null; P.reset({...pos}); P.drain(); S.s=s; let i={...Z},log=[],why='',t0=0,ct=0,nx=0; for(let n=0;n<T*240;n++){ const q=n/240; if(q>=nx-1e-9){ nx+=1/hz; i={...Z,...fn(q)}; } P.step(i); for(const e of P.drain()){ if(e.t==='pop'&&!t0)t0=q; if(e.t==='catch'&&!ct)ct=q-t0; if(e.name)log.push(e.name); if(e.why)why=e.why; } } return {log,why,ct}; }
const FLAT={u:-26,v:-7.8,yaw:0}, v=(a,m)=>[Math.sin(a*R)*m,Math.cos(a*R)*m], move=(q,t,d)=>Math.max(0,Math.min(1,(q-t)/d));
const flick=(a,ms,hz,back=0)=>run(FLAT,4,1.6,q=>{ const o={}; if(q>.1&&q<.5+ms/1000){ const [x,y]=v(q>.36?back:0,1); o.rx=-x; o.ry=-y; } const k=q<.4+ms/1000+.06?move(q,.4,ms/1000):0; if(k){ const [x,y]=v(a,k); o.lx=-x; o.ly=y; } return o; },hz);
for(const [name,c] of[['domyślnie',{}],['próg 25',{flipA:25}],['próg 55',{flipA:55}]]){ Object.assign(P.cfg,P.DEF,c,{goofy:false}); const A=P.cfg.flipA, line=[];
  for(let a=0;a<=90;a+=5) for(const ms of[17,50,90]) for(const hz of[60,144]){ const r=flick(a,ms,hz), n=r.log.join('+'); if(ms===50&&hz===60)line.push(a+':'+n); if(Math.abs(a-A)>2) ok(!r.why&&n===(a<A?'Ollie':'Kickflip'),`${name}, skos ${a}, ${ms} ms, ${hz} Hz: ${n} ${r.why}`); }
  console.log('flip',name,line.join(' ')); }
Object.assign(P.cfg,P.DEF,{goofy:false});
{ const line=[]; for(let b=0;b<=50;b+=5){ const n=flick(0,50,60,b).log.join('+'); line.push(b+':'+n); if(Math.abs(b-P.cfg.shoveA)>2) ok(/Shove/.test(n)===(b>P.cfg.shoveA),`skos tylnej ${b}: ${n}`); } console.log('shove',line.join(' ')); }
// grindy: skos przedniej i tylnej gałki nad murkiem i rurką
for(const c of[{},{grindA:15,slideA:50},{grindA:40,slideA:80}]) for(const [at,e,v0] of[['rurka',-22.9,-.6],['murek',-23.2,-21.8]]) for(const st of['l','r']){ Object.assign(P.cfg,P.DEF,c,{goofy:false}); const line=[]; for(let a=0;a<=90;a+=5){ const [x,y]=v(a,1), k=.1, r=run({u:e-k,v:v0-4.5*(at==='rurka'?.55:.75),yaw:H},4.5,1.8,q=>q>.3&&q<.67?{ry:-1,ly:q>.59?1:0}:q>.8&&q<1.62?(st==='l'?{lx:x,ly:y}:{rx:x,ry:-y}):{});
  const n=(r.log.find(z=>!/Ollie/.test(z))||'—').replace(/^[FB]S /,''); line.push(a+':'+n); const {grindA:G,slideA:L}=P.cfg, w=a<G?(st==='l'?/^Nosegrind/:/^5-0/):a<L?(st==='l'?/Crook/:/Salad|Suski/):(st==='l'?/^Noseslide/:/^Tailslide/); if(Math.abs(a-G)>2&&Math.abs(a-L)>2) ok(w.test(n),`${at} ${st} skos ${a}: ${n}`); } if(!c.grindA)console.log(at,st==='l'?'przednia':'tylna',line.join(' ')); }
// szybkość
for(const w of[1,0]){ Object.assign(P.cfg,P.DEF,{goofy:false,flickK:w}); for(const ms of[17,50,80,120,170,230]){ const t=[60,120,144].map(hz=>flick(60,ms,hz)); console.log(`wpływ ${w}, gałka ${ms} ms: deska złapana po`,t.map(r=>r.ct.toFixed(2)).join(' / '),'s',t[0].log.join('+')); for(const r of t) ok(!r.why&&/Kickflip/.test(r.log[0])&&Math.abs(r.ct-t[0].ct)<.05,`szybkość ${ms}: ${r.log} ${r.why} ${r.ct}`); if(w)run.t=(run.t||[]).concat(t[0].ct); } }
ok(run.t[0]<run.t[2]-.05&&run.t[2]<run.t[4]-.05,'szybkość gałki nie zmienia flipa');
console.log('błędy:',bad); process.exitCode=bad?1:0;
