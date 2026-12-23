if(!process.env.PLAC)require('./murek.js');
const P=require(process.argv[2]||'../src/physics.js'),S=P.S,H=Math.PI/2,Z={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0};
// jak często wychodzi to, co pokazują gałki. at: rurka albo murek; podjazd pod kątem an, środek lotu trafia w odległość off od krawędzi
const K={'puszczone':{}, '50-50':{ly:1,ry:-1},'5-0':{ry:-1},'5-0 krzywo':{ry:-.92,rx:.38},'nosegrind':{ly:1},'crooked':{lx:.7,ly:.7},'salad':{rx:-.7,ry:-.7},'noseslide':{lx:1},'tailslide':{rx:1},'do środka':{lx:1,rx:-1},'na zewnątrz':{lx:-1,rx:1}};
const X={rurka:[-22.9,-.6],murek:[-23.2,-21.8]}; const W=require('../src/world.js');

let bad=0,n0=0,worst=0;for(const gf of[false,true])for(const spin of[0,1,-1])for(const at of['rurka','murek'])for(const k in K)for(const off of[-.15,0,.15])for(const an of[-14,0,14]){const [e,v0]=X[at],a=an*Math.PI/180,s=4.5,T=.62;P.cfg.goofy=gf;S.safe=null;P.reset({u:e+(at==='murek'?-.1:0)+off+Math.sin(a)*s*1,v:v0-Math.cos(a)*s*(at==='rurka'?.55:.75),yaw:H+a});S.s=s;P.drain();const bk=gf?'l':'r',fr=gf?'r':'l';let d0=null,tot=0,was=0;
for(let n=0;n<330;n++){const q=n/240,i={...Z};if(q>.3&&q<T)i[bk+'y']=-1;if(q>=T-.03&&q<T+.05){i[fr+'y']=1;i[bk+'y']=-1;}if(spin&&q>.36&&q<.98)i[spin>0?'lt':'rt']=1;if(q>T+.26)Object.assign(i,K[k]);P.step(i);P.drain();if(S.mode==='grind'){const d=S.yaw+S.by;if(d0===null){d0=d;was=0;}was+=P.wrap(d-d0);d0=d;}else if(d0!==null)break;}
if(d0!==null){n0++;const g=Math.abs(was)*180/Math.PI;worst=Math.max(worst,g);if(g>75){bad++;if(bad<8)console.log(gf,spin,at,k,off,an,g|0);}}}
console.log('grindów',n0,'przeskoków deski',bad,'największy obrót',worst|0);