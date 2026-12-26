// Plac przy Pomniku Trudu Górniczego w Katowicach (PTG).
// Układ (u, v) w metrach: u = wschód, v = północ, obrócony o 8 stopni tak, żeby osie placu były proste.
// Obrys z OpenStreetMap, położenie przeszkód z ortofotomapy, poziomy z danych wysokościowych Geoportalu.
// Kształt schodów, liter PTG, banków i poręczy poprawiony według nagrania z placu. Poziomy tarasu, zjazdów i dojścia od ulicy pochodzą z numerycznego modelu terenu (siatka 1 m), kształty ze zdjęć i nagrań.
const World = (() => {
  const H1 = 1.15, HC = 0.77;            // taras wschodni, korytarz południowy
  const HM = 1.33, HP = -0.42;           // podstawa pomnika, dojście od ulicy Pułaskiego
  const prisms = [], rails = [], edges = [];

  function area(p){ let s=0; for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length]; s+=a[0]*b[1]-b[0]*a[1];} return s/2; }
  // plane: [A,B,C] => h = A*u + B*v + C
  function prism(poly, top, o={}) {
    if (area(poly) < 0) poly = poly.slice().reverse();
    const pl = typeof top === 'number' ? [0,0,top] : top;
    let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
    for (const [u,v] of poly){ x0=Math.min(x0,u);x1=Math.max(x1,u);y0=Math.min(y0,v);y1=Math.max(y1,v); }
    const p = Object.assign({poly, pl, x0,x1,y0,y1, mat:'tile', grind:false, flat:pl[0]===0&&pl[1]===0, fn:null, base:-0.6}, o);
    prisms.push(p); return p;
  }
  const rect = (u0,v0,u1,v1) => [[u0,v0],[u1,v0],[u1,v1],[u0,v1]];
  const box = (u0,v0,u1,v1,top,o) => prism(rect(u0,v0,u1,v1), top, o);
  const slopeU = (u0,h0,u1,h1) => { const a=(h1-h0)/(u1-u0); return [a,0,h0-a*u0]; };
  const slopeV = (v0,h0,v1,h1) => { const b=(h1-h0)/(v1-v0); return [0,b,h0-b*v0]; };
  function arc(cu,cv,r,a0,a1,n){ const o=[]; for(let i=0;i<=n;i++){const a=(a0+(a1-a0)*i/n)*Math.PI/180; o.push([cu+r*Math.cos(a),cv+r*Math.sin(a)]);} return o; }
  function rotBox(cu,cv,w,d,deg,top,o){ const c=Math.cos(deg*Math.PI/180),s=Math.sin(deg*Math.PI/180);
    return prism([[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]].map(([a,b])=>[cu+a*c-b*s,cv+a*s+b*c]),top,o); }
  // murek wzdłuż łamanej; pts: [u,v,h], grubość do wnętrza (lewa strona kierunku)
  function wall(pts, t, o){
    const L=pts.length, off=[];
    for(let i=0;i<L;i++){ const a=pts[Math.max(0,i-1)],b=pts[Math.min(L-1,i+1)]; const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy); off.push([pts[i][0]-dy/l*t,pts[i][1]+dx/l*t]); }
    for(let i=0;i<L-1;i++){ const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy,k=(b[2]-a[2])/l2;
      prism([[a[0],a[1]],[b[0],b[1]],off[i+1],off[i]], [k*dx,k*dy,a[2]-k*(dx*a[0]+dy*a[1])], o); }
  }
  const G = {mat:'granite', grind:true}, GD = {mat:'granite', grind:true, side:'graniteD'}, GC = {mat:'granite', grind:true, side:'cobble'}, C = {mat:'concrete', look:'plate'};   // look: sam wygląd, wszędzie te same płyty

  // ── poziom główny ──
  prism([[-29.2,-29],[-29.2,-10.6],[-28.62,-10.6],[-28.62,-4.9],[-29.2,-4.9],[-29.2,14],[-28,14],[-28,17.2],[1,17.2],[11,14],[11,-33],[-28,-33],[-28,-29]], 0, {mat:'tile'});
  prism([[-33.8,-29],[-29.2,-29],[-29.2,-12],[-33.8,-12]], 0, C);
  prism([[-33.8,-3.4],[-29.2,-3.4],[-29.2,14],[-33.7,14]], 0, C);

  // ── wejście od ulicy Pułaskiego: dojście niżej o trzy stopnie, murki po bokach, poręcz wzdłuż ──
  box(-37.5,-10.6,-30.55,-4.9, HP, {mat:'tile'});
  box(-40.6,-10.6,-37.5,-4.9, slopeU(-40.6,0,-37.5,HP), {mat:'tile'});
  box(-33.8,-4.9,-30.6,-3.4, slopeV(-4.9,HP,-3.4,0), C);
  box(-33.8,-12,-30.6,-10.6, slopeV(-12,0,-10.6,HP), C);
  box(-30.55,-10.6,-28.6,-4.9, HP*2/3, G);
  box(-29.6,-10.6,-28.6,-4.9, HP/3, G);
  // skarpy trawnika po bokach dojścia
  for(const [a,b] of [[-4.9,-3.4],[-12.1,-10.6]]) prism(rect(-40.6,a,-33.8,b), 0, {mat:'lawn', soft:true, step:.2, fn:(u,v)=>-.02+(HP+.02)*Math.min(1,Math.max(0,(u+40.6)/3.1))*Math.min(1,Math.max(0,(4.35-Math.abs(v+7.75))/1.5))});
  for(const [a,b] of [[-4.9,-3.4],[-12,-10.6]]){ box(-30.6,a,-27.7,b, 0.46, GC); for(const u of [-30.6,-28.05]) for(const v of [a,b-.35]) box(u-.006,v-.006,u+.356,v+.356, .455, {mat:'graniteD',side:'graniteD'}); }

  // ── bank północny i korytarz nad nim ──
  prism([[-28,16.75],[-3.2,16.75],[-3.2,21.2],[-28,21.2]], H1, {mat:'concrete', look:'plate', grind:true});
  prism([[-33.7,14],[-28,14],[-28,16.4],[-30.6,16.4],[-30.6,19.5],[-32,19.5],[-33,18.3],[-33.6,15.9]], slopeV(14,0,19.5,H1), C);
  // między murkami podjazd przechodzi w korytarz równo, bez uskoku
  const ease=x=>{ x=Math.min(1,Math.max(0,x)); return x*x*(3-2*x); };
  prism(rect(-30.6,16.4,-28,19.5), 0, {mat:'concrete', look:'plate', step:.1, fn:(u,v)=>{ const h=(v-14)*H1/5.5; return h+(H1-h)*ease((u+30.6)/2.6)*ease((v-16.4)/1.3); }});
  prism([[-32,19.5],[-28,19.5],[-28,21.2],[-28.6,21.3],[-30.6,20.6],[-31.9,19.6]], H1, C);
  // cztery fale przy północnej krawędzi, każda wyższa od poprzedniej: od ulicy w stronę skateshopu (wysokości oszacowane ze zdjęć)
  const WAVE=[.40,.55,.70,.88];
  prism(rect(-21,19,-5,21.2), H1, {mat:'concreteDark', side:'concrete', step:.1, fn:u=>{ const k=Math.min(3,Math.max(0,Math.floor((u+21)/4))), t=Math.min(1,Math.max(0,(u+21-4*k-.2)/3.6)); return H1+WAVE[k]*Math.pow(Math.sin(Math.PI*t),2); }});

  // ── schody północno-wschodnie (łukowe) ──
  // trzy długie granitowe stopnie biegną wzdłuż placu i zakręcają łukiem na południe
  const pN = e => [[e,7],[e,13],...arc(-3.2,13,e+3.2,0,90,14).slice(1),[-28,16.2+e]];
  const neE = [-1.1,-0.3,0.55];
  for (let k=0;k<2;k++) prism([...pN(neE[k]), ...pN(0.55).reverse()], H1*(k+1)/3, G);
  prism([...pN(0.55).slice(1,-1), [-3.2,21.2], [-0.3,21.2],[0.8,22.3],[0.6,25.8],[0.8,27.8],[2.4,29],[4.6,29.7],[7.2,30.3],[10.9,29.7],[13,28.3],[14.7,25.8],[14.9,23],[14.9,12.6],[0.55,12.6]], H1, {mat:'concrete', look:'plate', grind:true});
  // granitowy murek na wysokości tarasu, przed nim bank, za nim łagodny podjazd na taras
  const RA=1.2, RB=10.3, cl=x=>Math.min(1,Math.max(0,x));
  box(0.55,3.2,1.3,12.6, H1, GD);
  box(-1.15,3.2,0.6,7, slopeU(-1.15,0,0.6,0.8), C);
  box(1.3,3.2,5.4,12.6, slopeV(3.2,0.01,12.6,H1), C);

  // ── zjazdy z tarasu po obu stronach pomnika: długie i łagodne, równo z tarasem u góry ──
  box(RA,-3.4,RB,.35, slopeU(RA,0,RB,H1), C); box(RA,.35,RB,12.6, slopeU(RA,0,RB,H1), C);
  box(RA,-30,RB,-16.15, slopeU(RA,0,RB,H1), C); box(RA,-16.15,RB,-12.6, slopeU(RA,0,RB,H1), C);
  box(RB,-30,14.8,12.6, H1, C);

  // ── pomnik: trzy szerokie stopnie i podstawa wystająca lekko ponad taras ──
  box(-2.8,-12.4,1.2,-3.5, 0.17, G);
  box(-1.6,-12.4,1.2,-3.5, 0.34, G);
  box(-0.4,-12.4,1.2,-3.5, 0.51, G);
  box(1.2,-12.6,11,-3.4, HM, {mat:'granite', grind:true, look:'plate'});
  box(3.2,-9.0,4.8,-6.5, HM+2.2, {mat:'monument', hidden:true});
  box(4.7,-10.0,9.1,-5.5, 20, {mat:'monument', hidden:true});

  // ── zieleńce z graffiti-bankami ──
  const PH = H1+0.42;                     // wierzch murku wokół zieleńców
  const gN = r => [[7.7-r,2.4+2.5-r],[7.7+r,2.4+2.5-r],[7.7+r,12.6],...arc(7.7,12.6,r,0,180,16).slice(1)];
  const gS = r => [[7.7-r,-18.2-2.5+r],...arc(7.7,-28.6,r,180,360,16),[7.7+r,-18.2-2.5+r]];
  prism(gN(2.5), PH, G); prism(gN(2.15), PH+0.01, {mat:'lawn', soft:true});
  prism(gS(2.5), PH, G); prism(gS(2.15), PH+0.01, {mat:'lawn', soft:true});
  // jedna pochyła płaszczyzna; jej dolną krawędź wyznacza wznoszący się podjazd
  { const g={mat:'graffiti'}, k=.76, w=2.05, a=slopeU(5.2-w,PH-k*w,5.2,PH);
    prism([[5.2-w,2.4-w],[5.2,2.4],[5.2,12.6],[4.5,12.05],[5.2-w,12.05]], a, g); prism([[5.2-w,2.4-w],[10.2+w,2.4-w],[10.2,2.4],[5.2,2.4]], slopeV(2.4-w,PH-k*w,2.4,PH), g);
    prism([[5.2-w,-18.2+w],[5.2,-18.2],[5.2,-28.6],[4.5,-28.05],[5.2-w,-28.05]], a, g); prism([[5.2-w,-18.2+w],[10.2+w,-18.2+w],[10.2,-18.2],[5.2,-18.2]], slopeV(-18.2,PH,-18.2+w,PH-k*w), g); }

  // ── pasy za zieleńcami: nawierzchnia wznosi się z obu końców do środkowej linii ──
  box(9.6,3.4,14.8,8.5, slopeV(3.4,H1,8.5,H1+.40), C); box(9.6,8.5,14.9,13.8, slopeV(8.5,H1+.40,13.8,H1), C);
  box(9.6,-24.6,14.8,-20.1, slopeV(-24.6,H1+.35,-20.1,H1), C); box(9.6,-29.6,14.8,-24.6, slopeV(-29.6,H1,-24.6,H1+.35), C);

  // ── schody południowo-wschodnie (narożne) ──
  const pS = (e,w) => [[e,-23.3],[e,-28.7],...arc(-3.2,-28.7,e+3.2,0,-90,14).slice(1),[w,-28.7-(e+3.2)]];
  prism([...pS(-1.2,-11.2),[-11.2,-33],[0.7,-33],[0.7,-23.3]], H1/3, G);
  prism([...pS(-0.4,-11.2),[-11.2,-33],[0.7,-33],[0.7,-23.3]], HC, G);
  prism([...pS(0.6,-6.9).slice(1),[-6.9,-34],[14.8,-34],[14.8,-30],[1.2,-30],[1.2,-28.7]], H1, {mat:'concrete', look:'plate', grind:true});
  box(0.6,-30,1.2,-20.1, H1, GD);
  box(-1.2,-23.3,0.62,-20.1, slopeU(-1.2,0,0.6,0.8), C);
  // za murkiem dwa małe stopnie i podjazd wzdłuż zieleńca
  box(1.2,-20.5,3.6,-20.1, 0.15, G);
  box(1.2,-30,5.8,-20.5, slopeV(-20.5,0.30,-30,H1), C);

  // ── korytarz południowy i arena ──
  prism([[-34.1,-29],[-29.4,-29],[-29.4,-34],[-33.1,-34],[-34.1,-32.1]], slopeV(-29,0,-34,HC), C);
  prism([[-33.1,-34],[-28,-34],[-28,-37.3],[-29.2,-37.2],[-31.6,-36],[-33,-34.3]], HC, C);
  // zaokrąglone ćwiartki przy końcach schodków
  const qh=(u,v,cu,cv,s,h,R)=>{ const d=Math.hypot(Math.max(0,cu-u)/1.5,Math.max(0,(cv-v)*s)/R); return d<1?h*Math.pow(1-d,1.7):-.3; }, quarter=(u0,v0,u1,v1,cu,cv,s,h,R=1.5)=>prism(rect(u0,v0,u1,v1), 0, {mat:'concrete', step:.1, fn:(u,v)=>qh(u,v,cu,cv,s,h,R)});
  quarter(-29,-32.8,-26.5,-30.4,-27.5,-31.5,-1,HC-.02,1.1);   // próg i dół równo z krawędziami obu dużych stopni
  // wschodni brzeg podjazdu schodzi się równo z placem, ćwiartką i korytarzem
  prism(rect(-29.4,-34,-28,-29), 0, {mat:'concrete', look:'plate', step:.1, fn:(u,v)=>{ const h=(-29-v)*HC/5, k=ease((u+29.4)/1.4), e=Math.max(0,qh(-28,v,-27.5,-31.5,-1,HC-.02,1.1)); return h+((e-h)*(1-ease((-31.9-v)/.6))+(HC-h)*ease((-33-v)/.5))*k; }});
  quarter(-30.6,14,-28,17,-29.1,15.5,1,H1-.02);
  box(-28.5,-33.5,-26.5,-32.2, HC+0.40, {mat:'concreteDark', grind:true});
  prism([[-27,17],[-27,17.7],...arc(-29.1,17.35,.35,90,270,8)], H1+0.40, {mat:'concreteDark', grind:true});
  prism([[-28,-32.7],[-8,-32.7],[-8,-56.4],[-10,-54.5],[-13.1,-49.4],[-14.3,-44.9],[-15.8,-42.3],[-18.1,-39.9],[-21,-38.4],[-24.6,-37.7],[-28,-37.3]], HC, {mat:'concrete', look:'plate', grind:true});
  box(-8,-46,2,-32.5, HC, C);
  prism([[-8,-46],[-8,-56.4],[-7.4,-56.8],[-4.1,-58.2],[-0.7,-59],[2,-58.8],[2,-46]], slopeU(-8,HC,2,H1), C);
  prism([[2,-46],[2,-58.8],[3.6,-58.6],[6.9,-57.4],[9.7,-55.5],[11.9,-53.1],[13.9,-48.7],[14.6,-46]], H1, C);
  const ar = d => [[-6.9-d,-33],[-6.9-d,-46],[-6.3-d,-49],[-5-d*.9,-51.2-d*.4],[-2.5-d*.5,-53.2-d*.8],[0,-54-d],[3,-54.3-d]];
  prism([...ar(0.45),[3,-33]], HC+0.19, G);
  prism([...ar(0),[14.6,-46],[14.8,-34],[14.8,-33]], H1, {mat:'concrete', look:'plate', grind:true});
  rotBox(2.4,-39.3,3.4,0.8,42,H1+0.42,G);
  // litery PTG: betonowe banki wycięte z jednej pochyłej płaszczyzny, wspólna prosta krawędź u góry
  { const an=155*Math.PI/180,c=Math.cos(an),s=Math.sin(an),D=1.8,W=4.6,H=.55, P0=[5.0-(W/2*c-D/2*s),-43.4-(W/2*s+D/2*c)], k=H/D, pl=[-s*k,c*k,H1+.004-k*(-s*P0[0]+c*P0[1])];
    const L=(pts,mat='red')=>prism(pts.map(([x,y])=>[P0[0]+x*c-y*s,P0[1]+x*s+y*c]),pl,{mat,grind:true}), bar=(a,b,m)=>L([[a,1.42],[b,1.42],[b,D],[a,D]],m);
    bar(0,1.25); bar(1.25,1.62,'concrete'); bar(1.62,2.84); bar(2.84,3.2,'concrete'); bar(3.2,W);                                                        // górna belka wszystkich liter
    L([[0,0],[.42,0],[.42,1.42],[0,1.42]]); L([[.42,.55],[1.25,.55],[1.25,.9],[.42,.9]]); L([[.9,.9],[1.25,.9],[1.25,1.42],[.9,1.42]]);  // P
    L([[2.02,0],[2.44,0],[2.44,1.42],[2.02,1.42]]);                                            // T
    L([[3.2,0],[3.62,0],[3.62,1.42],[3.2,1.42]]); L([[3.62,0],[W,0],[W,.38],[3.62,.38]]); L([[4.2,.38],[W,.38],[W,.88],[4.2,.88]]); L([[3.9,.6],[4.2,.6],[4.2,.88],[3.9,.88]]); }  // G

  // ── południowe schodki, set z poręczą, huby ──
  box(-26.5,-32.7,-21,-30.4, HC/2, G);
  box(-26.5,-32.7,-21,-31.5, HC, G);
  // po prawej stronie schodów (patrząc z dołu) jeden pełny bank
  box(-21,-32.7,-18.05,-30.0, slopeV(-30.0,0,-32.7,HC), C);
  // trzy niskie stopnie, podest i jeszcze trzy
  [-29.9,-30.25,-30.6,-31.55,-31.9].forEach((v,k)=>box(-17.6,-32.7,-13.2,v, HC*(k+1)/6, {mat:'granite'}));
  box(-17.6,-32.7,-13.2,-32.25, HC-.001, {mat:'granite'});
  // po lewej dwa banki przełamane prostym kawałkiem
  box(-13.2,-31.0,-11.4,-29.9, slopeV(-29.9,0,-31.0,HC/2), C); box(-13.2,-32.7,-11.4,-31.0, HC/2, C); box(-13.2,-32.7,-11.4,-31.6, slopeV(-31.6,HC/2,-32.7,HC), C);
  // dwie huby z opadającym wierzchem
  box(-18.05,-33.4,-17.6,-29.2, slopeV(-29.2,.68,-33.4,HC+.52), GD);
  box(-11.4,-33.4,-10.95,-29.2, slopeV(-29.2,.68,-33.4,HC+.52), GD);

  // ── przeszkody na placu ──
  box(-29.5,2.7,-28.8,6, 0.40, GC);
  box(-29.7,-21.4,-28.9,-18.3, 0.40, GC);
  // wąski, niski murek z zaokrągloną górą; krawędzie do grindów są tuż przy szczycie
  prism(rect(-23.05,-22.8,-22.75,-17.7), 0, {mat:'granite', step:.025, fn:u=>.12+.12*Math.sqrt(Math.max(0,1-Math.pow((u+22.9)/.15,2)))});
  box(-15.6,-2.2,-11.8,2.1, 0.34, GC);          // manual pad
  box(-7.7,-9.3,-4.9,-6.3, 0.28, GC);            // niższy pad
  box(-15.7,-17.8,-11.8,-13.9, 0.42, GC);        // klomb
  box(-15.35,-17.45,-12.15,-14.25, 0.43, {mat:'soil', soft:true});
  prism(arc(10,21.7,2.1,0,360,28).slice(1), H1+0.24, {mat:'granite', grind:true});

  // ── murki na obrzeżach ──
  const W={mat:'concreteDark', grind:true};
  wall([[-28.6,21.4,H1+.45],[-30.6,20.7,H1+.45],[-32,19.7,H1+.45],[-33.1,18.3,1.35],[-33.7,15.9,.85],[-33.8,12,.45]],0.42,W);
  wall([[-34.2,-31,1.05],[-34.2,-32.1,1.12],[-33.1,-34.4,1.22],[-31.7,-36.1,1.22],[-29.3,-37.3,1.22],[-27.4,-37.5,1.22]],0.42,W);
  wall([[14.9,18,H1+.45],[14.9,23,H1+.45],[14.7,25.8,H1+.45],[13,28.3,H1+.45],[10.9,29.7,H1+.45],[7.2,30.3,H1+.45],[4.6,29.7,H1+.45]],0.42,W);
  // zachodnia krawędź: granitowy bank ze ściętymi końcami i trzy małe ćwiartki z graffiti
  { const h=.75; prism([[-33.75,2.2],[-32.75,1.4],[-32.75,8.6],[-33.75,7.8]], slopeU(-32.75,0,-33.75,h), G); box(-34.2,2.2,-33.75,7.8, h, G);
    prism([[-34.2,1.4],[-32.75,1.4],[-33.75,2.2],[-34.2,2.2]], slopeV(1.4,0,2.2,h), G); prism([[-34.2,7.8],[-33.75,7.8],[-32.75,8.6],[-34.2,8.6]], slopeV(7.8,h,8.6,0), G); }
  for(const [u,v0,v1] of [[-34.2,-21.9,-18.3],[-34.1,-26.2,-22.9]]){ const h=.8;
    prism(rect(u+.1,v0,u+1.1,v1), [1e-9,0,0], {mat:'graffiti', step:.1, fn:x=>h*Math.pow(Math.min(1,Math.max(0,(u+1.1-x)/1.0)),1.8)}); box(u-.1,v0,u+.1,v1, h, {mat:'concrete', grind:true}); }
  // trzecia ćwiartka wznosi się razem z nawierzchnią i dochodzi równo do murku w narożniku
  { const b=v=>Math.max(0,(-29-v)*HC/5), T=v=>.8+.8*b(v), o={mat:'concrete', grind:true};
    prism(rect(-34.0,-31,-33.1,-27.4), [1e-9,0,0], {mat:'graffiti', step:.1, fn:(u,v)=>b(v)+(T(v)-b(v))*Math.pow(cl((-33.1-u)/.9),1.8)});
    box(-34.2,-29,-34.0,-27.4, .8, o); box(-34.2,-31,-34.0,-29, slopeV(-31,T(-31),-29,.8), o); }
  box(14.4,-42,14.8,-38, H1+0.45, {mat:'wood',grind:true});

  // ── skateshop w kontenerze i przystanek: tu tylko podłoga i niewidoczne ściany do kolizji, wygląd jest w scene.js ──
  // Sklep stoi na trawie, odsunięty od placu i skręcony (położenie policzone ze zdjęcia właściciela projektu). Wymiary SHOP są w układzie sklepu, at() zamienia je na plac, loc() odwrotnie.
  const SHOP={u0:-6.6,u1:-.6,v0:22.7,v1:26.3,h:H1,H:2.7,d0:-4.7,d1:-3.1,rot:20*Math.PI/180,pu:-4.3,pv:27.3}, STOP={u:-46.3,v0:6.1,v1:10.9};
  { const c=Math.cos(SHOP.rot),s=Math.sin(SHOP.rot),q=SHOP; q.at=(u,v)=>[q.pu+(u-q.u1)*c-(v-q.v0)*s,q.pv+(u-q.u1)*s+(v-q.v0)*c]; q.loc=(u,v)=>[q.u1+(u-q.pu)*c+(v-q.pv)*s,q.v0-(u-q.pu)*s+(v-q.pv)*c]; }
  const inS=(u0,v0,u1,v1,top,o)=>prism(rect(u0,v0,u1,v1).map(p=>SHOP.at(...p)),top,o);
  // betonowa opaska wzdłuż witryny i chodnik do placu
  inS(SHOP.u0,SHOP.v0-1.2,SHOP.u1+1.3,SHOP.v0+1.6, H1, C); inS(SHOP.u0,SHOP.v0+1.6,SHOP.u1,SHOP.v1, H1, C);
  prism([SHOP.at(SHOP.u1+1.3,SHOP.v0+.1),[-1.4,28.75],[2.1,28.8],[3.7,29.4],[3.1,30.0],[-1.6,30.1],SHOP.at(SHOP.u1+1.3,SHOP.v0+1.6)], H1, C);
  // ciemniejszy krawężnik po łuku, niski murek na skraju placu
  wall([[-3.2,21.2,H1+.004],[-.3,21.2,H1+.004],[.35,21.6,H1+.004],[.8,22.3,H1+.004],[.7,24,H1+.004],[.6,25.8,H1+.004],[.8,27.8,H1+.004],[2.1,28.8,H1+.004]],-.22,{mat:'concreteDark'});
  wall([[1.12,23.9,H1+.42],[1.0,25.1,H1+.42],[.98,26.3,H1+.42],[1.1,27.5,H1+.42]],.6,{mat:'concreteDark', side:'graniteD', grind:true});
  // skrzynka elektryczna, kosz i pień drzewa: tu tylko kolizja
  const YARD={box:[-.95,20.25,.2,20.62,1.1], bin:[.15,21.75], tree:[-3.2,23.5]};
  { const N={mat:'shop', hidden:true}, [a,b,c,d,h]=YARD.box, k=YARD.bin, t=YARD.tree; inS(a,b,c,d,H1+h,N); inS(k[0]-.2,k[1]-.2,k[0]+.2,k[1]+.2,H1+.85,N); box(t[0]-.25,t[1]-.25,t[0]+.25,t[1]+.25,H1+2.2,N); }
  { const w=.1, t=H1+6, N={mat:'shop', hidden:true}, q=SHOP, box=inS; box(q.u0,q.v1-w,q.u1,q.v1,t,N); box(q.u0,q.v0,q.u0+w,q.v1,t,N); box(q.u1-w,q.v0,q.u1,q.v1,t,N); box(q.u0,q.v0,q.d0,q.v0+w,t,N); box(q.d1,q.v0,q.u1,q.v0+w,t,N);
    box(-2.2,24.2,-1.5,25.7,H1+1,N); box(-6.5,23.3,-5.9,25.2,H1+1.5,N); }     // lada i wieszak
  { const N={mat:'shop', hidden:true}, S=STOP; box(S.u,S.v0,S.u+.06,S.v1,2.5,N); box(S.u-1.35,S.v1,S.u,S.v1+.14,2.5,N); box(S.u-.52,S.v0+.6,S.u-.12,S.v1-1.0,.46,N); }

  // ── poręcze: a, b = [u, v, h] ──
  const rail=(a,b,legs,sq)=>rails.push({a,b,legs,sq});   // sq: bok przekroju kwadratowego
  rail([-22.9,2,0.36],[-22.9,7,0.36],3);
  rail([-31.0,-7.75,HP+0.62],[-28.1,-7.75,0.62],3);
  rail([-13.42,-33.4,HC+0.62],[-13.42,-29.5,0.60],3);
  rail([-5,-33.2,H1+0.63],[-5,-30.2,0.68],2,.09);
  // rurka na południowym pasie za zieleńcem: środek pasa, połowa dalsza od pomnika, równolegle do nawierzchni; na północnym pasie rurki nie ma
  rail([12.5,-24.7,H1+.35+.42],[12.5,-29.4,H1+.01+.42],3);
  // pole jam: pochylona rurka wprost z płaskiego, na łuku za literami PTG
  rail([4.3,-55.5,H1+.03],[2.71,-55.7,H1+.62],1);

  // ── zapytania ──
  function inPoly(p,u,v){ let c=false; for(let i=0,j=p.length-1;i<p.length;j=i++){ const a=p[i],b=p[j]; if((a[1]>v)!==(b[1]>v) && u<(b[0]-a[0])*(v-a[1])/(b[1]-a[1])+a[0]) c=!c; } return c; }
  const topAt=(p,u,v)=>p.fn?p.fn(u,v):p.pl[0]*u+p.pl[1]*v+p.pl[2];
  const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
  // dalsze otoczenie: skarpa po drugiej stronie ulicy i nasyp drogi szybkiego ruchu na południu, z przejazdem pod wiaduktem
  const ROAD={v:-104, h:5.2, u0:-72, u1:-46.5};
  function hill(u,v,h){ const a=3.4*ss(-73,-83,u), k=ss(ROAD.v,ROAD.v-11,v)*Math.max(ss(ROAD.u1,ROAD.u1+4,u),ss(ROAD.u0,ROAD.u0-4,u)); h=Math.max(h,a); return h+(ROAD.h-h)*k; }
  function grass(u,v){
    const s=ss(-26,-35,v)*(HC-0.03)*ss(-40.6,-35.2,u), n=ss(12,21,v)*ss(-37,-24,u)*H1;
    const e=ss(-8,4,u)*(H1-0.03)*Math.max(ss(-50,-57,v),ss(17,24,v),ss(8.5,11,u)) - 0.22*Math.max(0,u-15);
    let h=Math.max(s,n,e); if(u>15) h=e; 
    if(u<-33) h+=-.55*ss(-33,-34.6,u)*Math.min(1,Math.max(0,(u+41.5)/3.6))*Math.min(1,Math.max(0,(4.6-Math.abs(v+7.75))/1.6));   // skarpa przy dojściu od ulicy
    h=Math.max(-3,h-0.03); return u<-73||v<-103?hill(u,v,h):h;
  }
  function ground(u,v,out){
    let h=-1e9,P=null;
    for(const p of prisms){ if(u<p.x0||u>p.x1||v<p.y0||v>p.y1) continue; if(!inPoly(p.poly,u,v)) continue; const t=topAt(p,u,v); if(t>h){h=t;P=p;} }
    if(!P) h=grass(u,v);
    if(out){ out.h=h; out.p=P; out.soft=!P||!!P.soft; }
    return h;
  }
  function nearestEdgeNormal(p,u,v){ let best=1e9,n=[1,0]; const q=p.poly; for(let i=0;i<q.length;i++){ const a=q[i],b=q[(i+1)%q.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1; let t=((u-a[0])*dx+(v-a[1])*dy)/(l*l); t=Math.min(1,Math.max(0,t)); const d=Math.hypot(u-a[0]-dx*t,v-a[1]-dy*t); if(d<best){best=d;n=[dy/l,-dx/l];} } return n; }

  // ── krawędzie do grindowania, wyliczane z geometrii ──
  function buildEdges(){
    for(const p of prisms){ if(!p.grind||p.fn) continue; const q=p.poly;
      for(let i=0;i<q.length;i++){ const a=q[i],b=q[(i+1)%q.length],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy); if(l<0.1) continue;
        const nx=dy/l,ny=-dx/l,N=Math.max(1,Math.round(l/0.4)); let st=-1;
        const flush=k=>{ if(st<0) return; const f=t=>[a[0]+dx*t,a[1]+dy*t,topAt(p,a[0]+dx*t,a[1]+dy*t)]; if((k-st)/N*l>0.3||l<0.5) edges.push({a:f(st/N),b:f(k/N),n:[nx,ny],rail:false,mat:p.mat}); st=-1; };
        for(let k=0;k<N;k++){ const t=(k+.5)/N,u=a[0]+dx*t,v=a[1]+dy*t,top=topAt(p,u,v);
          const ok=ground(u+nx*.14,v+ny*.14)<top-.13 && ground(u-nx*.06,v-ny*.06)<=top+.03;
          if(ok){ if(st<0) st=k; } else flush(k); }
        flush(N); } }
    for(const s of [-1,1]) edges.push({a:[-22.9+s*.05,-22.8,.236],b:[-22.9+s*.05,-17.7,.236],n:[s,0],rail:false,mat:'granite'});   // zaokrąglony murek
    for(const r of rails) edges.push({a:r.a,b:r.b,n:null,rail:true,mat:'metal'});
    for(const e of edges){ const dx=e.b[0]-e.a[0],dy=e.b[1]-e.a[1]; e.len=Math.hypot(dx,dy); e.d=[dx/e.len,dy/e.len]; e.sl=(e.b[2]-e.a[2])/e.len; }
    const near=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.12&&Math.abs(p[2]-q[2])<.06;
    for(const e of edges){ e.next=e.prev=null; for(const f of edges){ if(f===e) continue; if(e.d[0]*f.d[0]+e.d[1]*f.d[1]<.8) continue; if(near(e.b,f.a)) e.next=f; if(near(e.a,f.b)) e.prev=f; } }
  }
  buildEdges();
  return {H1,HC,HM,HP,prisms,rails,edges,ground,grass,topAt,inPoly,nearestEdgeNormal,SHOP,STOP,YARD,ROAD,spawn:{u:-25,v:-7.8,yaw:0}};
})();
if (typeof module!=='undefined') module.exports=World;
