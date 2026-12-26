require('./murek.js');
const P=require(process.argv[2]||'../src/physics.js'),S=P.S,H=Math.PI/2,Z={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0};
// jak często wychodzi to, co pokazują gałki. at: rurka albo murek; podjazd pod kątem an, środek lotu trafia w odległość off od krawędzi
const K={'puszczone':{}, '50-50':{ly:1,ry:-1},'5-0':{ry:-1},'5-0 krzywo':{ry:-.92,rx:.38},'nosegrind':{ly:1},'crooked':{lx:.7,ly:.7},'salad':{rx:-.7,ry:-.7},'noseslide':{lx:1},'tailslide':{rx:1},'do środka':{lx:1,rx:-1},'na zewnątrz':{lx:-1,rx:1}};
const X={rurka:[-22.9,-.6],murek:[-23.2,-21.8]}; const W=require('../src/world.js');
for(const at of['rurka','murek']){ for(const k in K){ const res={}, byo={}; for(const off of[0,.1,.2,.3,.4,.5])for(const an of[-14,-7,0])for(const t of[.1,.2,.28]){
  const [e,v0]=X[at], a=an*Math.PI/180; P.cfg.goofy=false;S.safe=null; const s=4.5,T=.62; P.reset({u:e-off-Math.sin(-a)*s*1.0,v:v0-Math.cos(a)*s*(at==='rurka'?.55:.75),yaw:H+a}); S.s=s; P.drain(); let r='';
  for(let n=0;n<430&&!r;n++){ const q=n/240,i={...Z}; if(q>.3&&q<T)i.ry=-1; if(q>=T-.03&&q<T+.05){i.ly=1;i.ry=-1;} if(q>T+t&&q<T+1)Object.assign(i,K[k]); P.step(i); for(const x of P.drain()){ if(x.why)r='!'+x.why.slice(0,14); else if(x.name&&!/Ollie|180/.test(x.name))r=x.name; } }
  r=r||'—'; res[r]=(res[r]||0)+1; (byo[off]=byo[off]||{})[r==='—'?'-':r[0]==='!'?'!':'+']=((byo[off]||{})[r==='—'?'-':r[0]==='!'?'!':'+']||0)+1; }
 console.log(at.padEnd(6),k.padEnd(12),JSON.stringify(res),' | ',Object.keys(byo).sort().map(o=>o+':'+(byo[o]['+']||0)).join(' ')); } }
