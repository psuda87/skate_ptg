// Blat deski liczony z wymiarów prawdziwego blatu ulicznego 8,5 cala: 21,6 x 81,9 cm, nos 17,8 cm, tail 17,1 cm,
// rozstaw otworów 36,8 cm (Creature Colossus Coldpress 8.5"). Kąty podgięć (nos 23, tail 21 stopni), promień i głębokość
// wklęśnięcia (11,5 mm) są z tabeli profili Powell Peralta (K15). Przebieg fali wzdłuż blatu jest zmierzony na gotowym
// modelu 3D deski: przed podgięciem blat lekko opada, wklęśnięcie jest największe przy truckach, a na podgięciu prawie znika.
// Układ jak w modelu trucków: x wzdłuż (nos dodatni), y w górę, z w poprzek, zero w środku grubości między truckami.
const Deck = (() => {
  const L=.819, HW=.108, T=.0114, NOSE=.4125, TAIL=L-NOSE;     // długość po powierzchni, połowa szerokości, grubość
  const BEND=.248, ARC=.092, AN=.405, AT=.37, DIP=.075;         // początek podgięcia, długość łuku, kąt nosa i taila w radianach, spadek przed podgięciem
  const sm=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x);};
  // linia środka blatu: płaski środek, zagłębienie przed podgięciem, potem łuk o łagodnym wejściu
  const bend=x=>{ x=Math.min(1,Math.max(0,x)); return x<.25?2*x*x/1.5:x>.75?1-2*(1-x)*(1-x)/1.5:(x-.125)/.75; };
  const ang=(A,s)=>A*bend((s-BEND)/ARC)-DIP*sm((s-.196)/.034)*(1-sm((s-.236)/.034));
  const N=240, line=[[],[]]; for(const k of[0,1]){ const end=k?TAIL:NOSE, A=k?AT:AN; let x=0,y=0; for(let i=0;i<=N;i++){ const s=end*i/N, a=ang(A,s); line[k].push([x,y,a]); const m=ang(A,s+end/N/2); x+=Math.cos(m)*end/N; y+=Math.sin(m)*end/N; } }
  const at=s=>{ const k=s<0?1:0, e=k?TAIL:NOSE, f=Math.min(N,Math.abs(s)/e*N), i=Math.min(N-1,Math.floor(f)), t=f-i, a=line[k][i], b=line[k][i+1]; const q=[0,1,2].map(j=>a[j]+(b[j]-a[j])*t); return k?[-q[0],q[1],-q[2]]:q; };
  // wklęsłość: płaskie dno i podniesione boki. Głębokość [m od środka, m]: rośnie w stronę trucków, w zagłębieniu maleje,
  // na wejściu w podgięcie prawie znika, a przy samym czubku brzeg znowu się podnosi (łyżka).
  const DEPTH=[[0,.0104],[.08,.0110],[.165,.0128],[.215,.0112],[.262,.0070],[.305,.0030],[.340,.0014],[.375,.0030],[.415,.0052]];
  const depth=s=>{ s=Math.abs(s); let i=1; while(i<DEPTH.length-1&&s>DEPTH[i][0])i++; const a=DEPTH[i-1],b=DEPTH[i]; return a[1]+(b[1]-a[1])*sm((s-a[0])/(b[0]-a[0])); };
  const conc=(s,z)=>depth(s)*Math.pow(Math.abs(z)/HW,2.4);
  function point(s,z,o){ const [x,y,a]=at(s), h=conc(s,z)+o; return [x-Math.sin(a)*h,y+Math.cos(a)*h,z]; }
  function normal(s,z){ const e=.0015, a=point(s+e,z,0),b=point(s-e,z,0),c=point(s,z+e,0),d=point(s,z-e,0), u=[a[0]-b[0],a[1]-b[1],a[2]-b[2]], v=[c[0]-d[0],c[1]-d[1],c[2]-d[2]], n=[v[1]*u[2]-v[2]*u[1],v[2]*u[0]-v[0]*u[2],v[0]*u[1]-v[1]*u[0]], l=Math.hypot(...n); return n.map(x=>x/l); }
  // obrys [s, z] górnej połowy od taila do nosa: boki prawie proste, końce pełne i zaokrąglone
  const RN=.132, RT=.124, P=2.3, B=.1045, side=s=>HW-(HW-B)*sm((Math.abs(s)-.10)/.18);
  const half=(()=>{ const o=[], M=26; for(let i=0;i<=M;i++){ const t=i/M*Math.PI/2; o.push([-(TAIL-RT)-RT*Math.pow(Math.cos(t),2/P),side(-(TAIL-RT))*Math.pow(Math.sin(t),2/P)]); }
    const a=-(TAIL-RT), b=NOSE-RN, K=60; for(let i=1;i<K;i++){ const s=a+(b-a)*i/K; o.push([s,side(s)]); }
    for(let i=M;i>=0;i--){ const t=i/M*Math.PI/2; o.push([b+RN*Math.pow(Math.cos(t),2/P),side(b)*Math.pow(Math.sin(t),2/P)]); } o[0][1]=o[o.length-1][1]=0; return o; })();
  const out=half.map((p,i)=>{ const n=half.length, a=i?half[i-1]:[half[1][0],-half[1][1]], b=i<n-1?half[i+1]:[half[n-2][0],-half[n-2][1]], dx=b[0]-a[0], dz=b[1]-a[1], l=Math.hypot(dx,dz)||1; return i===0?[-1,0]:i===n-1?[1,0]:[-dz/l,dx/l]; });
  const inset=e=>half.map((p,i)=>[p[0]-out[i][0]*e,Math.max(0,p[1]-out[i][1]*e)]);
  const E=.0024;                                               // zaokrąglenie krawędzi
  // powierzchnia: siatka między lewym i prawym brzegiem. Grafika 4:1 leży bez rozciągania, na czubkach wychodzi poza blat.
  function face(o,up){ const b=inset(E), NT=14, p=[],n=[],u=[],ix=[], W4=8*HW; for(const [s,z] of b)for(let j=0;j<=NT;j++){ const q=z*(2*j/NT-1), v=normal(s,q); p.push(...point(s,q,o)); n.push(...v.map(x=>up?x:-x)); u.push(.5+(s-(NOSE-TAIL)/2)/W4,.5+(up?q:-q)/(2*HW)); }
    for(let i=0;i<b.length-1;i++)for(let j=0;j<NT;j++){ const a=i*(NT+1)+j,c=a+NT+1; up?ix.push(a,a+1,c,c,a+1,c+1):ix.push(a,c,a+1,c,c+1,a+1); } return {p:new Float32Array(p),n:new Float32Array(n),u:new Float32Array(u),i:ix}; }
  // bok: widać siedem warstw klonu
  function edge(){ const R=[[E,.5,1.2],[.0007,.5-.12,.7],[0,.5-.27,0],[0,-.5+.27,0],[.0007,-.5+.12,-.7],[E,-.5,-1.2]], full=half.map((q,i)=>[q,out[i]]); for(let i=half.length-2;i>0;i--) full.push([[half[i][0],-half[i][1]],[out[i][0],-out[i][1]]]); full.push(full[0]);
    const p=[],n=[],u=[],ix=[]; let run=0; full.forEach(([q,o],i)=>{ if(i)run+=Math.hypot(q[0]-full[i-1][0][0],q[1]-full[i-1][0][1]); const v=normal(...q), a=at(q[0])[2], d=[Math.cos(a)*o[0],Math.sin(a)*o[0],o[1]]; for(const [e,h,b] of R){ p.push(...point(q[0]-o[0]*e,q[1]-o[1]*e,h*T)); const c=Math.cos(b),k=Math.sin(b); n.push(...[0,1,2].map(j=>d[j]*c+v[j]*k)); u.push(run/.5,.5+h); } });
    const K=R.length; for(let i=0;i<full.length-1;i++)for(let j=0;j<K-1;j++){ const a=i*K+j,c=a+K; ix.push(a,a+1,c,c,a+1,c+1); } return {p:new Float32Array(p),n:new Float32Array(n),u:new Float32Array(u),i:ix}; }
  // wysokość spodu i wierzchu w punkcie x, z oraz szerokość w tym miejscu; do stóp i do kolizji z rurką albo murkiem
  const arcAt=x=>{ let a=x<0?-TAIL:0,b=x<0?0:NOSE; for(let i=0;i<18;i++){ const m=(a+b)/2; at(m)[0]<x?a=m:b=m; } return (a+b)/2; };
  const width=s=>{ for(let i=1;i<half.length;i++) if(half[i][0]>=s){ const a=half[i-1],b=half[i]; return a[1]+(b[1]-a[1])*(s-a[0])/((b[0]-a[0])||1); } return 0; };
  const lift=(x,z=0)=>{ const s=arcAt(x); return point(s,z,0)[1]; }, inside=(x,z)=>Math.abs(z)<=width(arcAt(x))+1e-6;
  const x1=at(NOSE)[0], x0=at(-TAIL)[0];
  return {L,HW,T,NOSE,TAIL,x0,x1,half,grip:()=>face(T/2,true),graphic:()=>face(-T/2,false),edge,lift,inside};
})();
if(typeof module!=='undefined') module.exports=Deck;
