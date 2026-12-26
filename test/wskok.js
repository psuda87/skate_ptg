// Jak często ollie obok murka kończy się tym slajdem lub grindem, który pokazują gałki. Zmienne: strona, stance, odległość, kąt, prędkość i chwila ruchu gałki.
require('./murek.js');
const P=require(process.argv[2]||'../src/physics.js'),S=P.S,H=Math.PI/2,Z={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0},only=process.argv[3];
const K={noseslide:[{lx:1},/Noseslide/],'noseslide w drugą':[{lx:-1},/Noseslide/],'noseslide krzywo':[{lx:.95,ly:.3},/Noseslide/],tailslide:[{rx:1},/Tailslide/],'tailslide krzywo':[{rx:.95,ry:-.3},/Tailslide/],boardslide:[{lx:1,rx:-1},/Boardslide|Lipslide/],'50-50':[{ly:1,ry:-1},/50-50/],nosegrind:[{ly:1},/Nosegrind/],'5-0':[{ry:-1},/5-0/]};
const out={};
for(const k in K){ if(only&&!k.includes(only)) continue; const [w,ok]=K[k], R={n:0,ok:0,why:{},off:{},t:{},an:{},s:{}};
 for(const goofy of[false,true])for(const side of[1,-1])for(const off of[.15,.3,.45,.6])for(const an of[0,8,16])for(const s of[3,4.5,6])for(const t of[.02,.1,.2,.3]){
  P.cfg.goofy=goofy; S.safe=null; const T=.62, a=an*Math.PI/180, e=side>0?-23.2:-22.6, tm=T+.36;   // side 1: murek po prawej; w połowie lotu gracz jest off od krawędzi bez skrętu, a kąt go do niej zbliża
  P.reset({u:e-side*(off+Math.sin(a)*s*tm*.0+Math.sin(a)*s*T),v:-22.2-Math.cos(a)*s*T,yaw:H-side*a}); S.s=s; P.drain(); const i={...Z}, m=o=>goofy?{lx:-(o.rx||0),ly:o.ry||0,rx:-(o.lx||0),ry:o.ly||0}:o; let r='';
  for(let n=60;n<420&&!r;n++){ const q=n/240,g={...Z}; if(q>.3&&q<T)Object.assign(g,m({ry:-1})); if(q>=T-.02&&q<T+Math.max(.07,t))Object.assign(g,m({ly:1})); if(q>=T+t+.05&&q<T+1)Object.assign(g,{...Z},m(w)); for(const j in Z)i[j]+=Math.max(-.07,Math.min(.07,g[j]-i[j]));
   P.step(i); for(const x of P.drain()){ if(x.why)r='!'+x.why; else if(x.name&&!/^(Ollie|Boned|FS 180|BS 180)/.test(x.name))r=x.name; } if(S.mode==='ground'&&q>T+.2&&!r)r='minął'; }
  const good=ok.test(r); R.n++; if(good)R.ok++; else R.why[r]=(R.why[r]||0)+1; for(const [q,v] of[['off',off],['t',t],['an',an],['s',s]]){ const o=R[q][v]=R[q][v]||[0,0]; o[1]++; if(good)o[0]++; } }
 out[k]=R.ok/R.n; const f=o=>Object.keys(o).sort((a,b)=>a-b).map(x=>x+':'+Math.round(100*o[x][0]/o[x][1])+'%').join(' ');
 console.log(k.padEnd(18),(100*R.ok/R.n).toFixed(0)+'%','| odl.',f(R.off),'| kąt',f(R.an),'| prędkość',f(R.s),'| gałka',f(R.t),'|',Object.entries(R.why).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x.join(' ')).join(', ')); }
for(const k in out) if(/noseslide|tailslide/.test(k)&&out[k]<.95){ console.log('BŁĄD',k,'łapie za rzadko'); process.exitCode=1; }
