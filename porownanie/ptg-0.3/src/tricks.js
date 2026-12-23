
// Książka trików: nazwa, opis ruchu i zapis gałek (ten sam zapis odtwarza test/book.js, więc każdy opis jest sprawdzony w fizyce).
// Zapis dla ustawienia regular: f = przednia (lewa) gałka, b = tylna (prawa). Goofy to lustrzane odbicie w poziomie.
const Tricks=(()=>{
  const T=[], add=(cat,name,txt,demo,o={})=>T.push(Object.assign({cat,name,txt,demo},o));
  const L=[.1,.4,{ry:-1}], N=[.1,.4,{ly:1}], A=[.1,.4,{ry:1}], n=(a,b,o)=>[a,b,o];
  const F=(o,x=[])=>[L,[.4,.5,Object.assign({ry:-1},o)],...x], NF=(o,x=[])=>[N,[.4,.5,Object.assign({ly:1},o)],...x], AF=(o,x=[])=>[A,[.4,.5,Object.assign({ry:1},o)],...x];
  // ── podstawy ──
  let c='Podstawy';
  add(c,'Ollie','Tylna w dół, potem szybko przednia w górę.',F({ly:1}));
  add(c,'Nollie','Przednia w górę, potem szybko tylna w dół.',NF({ry:-1}));
  add(c,'Fakie Ollie','Jadąc tyłem (po obrocie 180): przednia w górę, tylna w dół.',NF({ry:-1}),{sw:1});
  add(c,'Switch Ollie','Jadąc tyłem: tylna w dół, przednia w górę.',F({ly:1}),{sw:1});
  add(c,'FS 180','Ollie i {LT} w locie.',F({ly:1},[n(.3,1.02,{lt:1})]));
  add(c,'BS 180','Ollie i {RT} w locie.',F({ly:1},[n(.3,1.02,{rt:1})]));
  add(c,'FS 360','Trzymaj {LT} jeszcze przed strzałem ollie, żeby kręcić szybciej. Najłatwiej ze schodów.',[n(.1,.62,{ry:-1}),n(.62,.7,{ry:-1,ly:1}),n(.25,1.35,{lt:1})],{at:'stairs'});
  add(c,'BS 360','To samo z {RT}.',[n(.1,.62,{ry:-1}),n(.62,.7,{ry:-1,ly:1}),n(.25,1.35,{rt:1})],{at:'stairs'});
  add(c,'Half Cab','Jadąc tyłem: przednia w górę, tylna w dół i {RT} w locie.',NF({ry:-1},[n(.3,1.02,{lt:1})]),{sw:1});
  add(c,'FS Revert','Podczas jazdy {REV}.',[n(.3,.4,{right:1})]);
  add(c,'BS Revert','Podczas jazdy {REV} razem z {RT}.',[n(.25,.45,{right:1,rt:1})]);
  add(c,'Hippie Jump','Podczas jazdy {SP}. Deska przejeżdża pod niską poręczą.',[n(.2,.3,{left:1})]);
  add(c,'Caveman','Stojąc w miejscu {SP}: postać wskakuje na deskę.',[n(.2,.3,{left:1})],{s:0});
  add(c,'FS Powerslide','Podczas jazdy {B} razem z {LT}.',[n(.2,.75,{b:1,lt:1})],{s:6});
  add(c,'BS Powerslide','Podczas jazdy {B} razem z {RT}.',[n(.2,.75,{b:1,rt:1})],{s:6});
  // ── shove-ity ──
  c='Shove-ity';
  add(c,'BS Pop Shove-it','Tylna w dół i ćwierć koła w lewo, przednia w górę.',F({rx:-.65,ry:-.75,ly:1}));
  add(c,'FS Pop Shove-it','Tylna w dół i ćwierć koła w prawo, przednia w górę.',F({rx:.65,ry:-.75,ly:1}));
  add(c,'BS 360 Shove-it','Tylna w dół i łukiem przez lewą stronę aż za połowę, przednia w górę.',F({rx:-.82,ry:.57,ly:1}));
  add(c,'FS 360 Shove-it','Tylna w dół i łukiem przez prawą stronę aż za połowę, przednia w górę.',F({rx:.82,ry:.57,ly:1}));
  add(c,'BS Bigspin','BS pop shove-it i {RT} w locie.',F({rx:-.65,ry:-.75,ly:1},[n(.3,1.02,{rt:1})]));
  add(c,'FS Bigspin','FS pop shove-it i {LT} w locie.',F({rx:.65,ry:-.75,ly:1},[n(.3,1.02,{lt:1})]));
  add(c,'BS Biggerspin','BS 360 shove-it i {RT} w locie.',F({rx:-.82,ry:.57,ly:1},[n(.3,1.02,{rt:1})]));
  add(c,'BS Gazelle Spin','BS pop shove-it i pełny obrót ciała: {RT} trzymaj już przed strzałem. Najłatwiej ze schodów.',[n(.1,.62,{ry:-1}),n(.62,.72,{rx:-.65,ry:-.75,ly:1}),n(.25,1.35,{rt:1})],{at:'stairs'});
  add(c,'FS Body Varial','BS pop shove-it i {LT}: ciało kręci się w drugą stronę niż deska.',F({rx:-.65,ry:-.75,ly:1},[n(.3,1.02,{lt:1})]));
  // ── flipy ──
  c='Flipy';
  add(c,'Kickflip','Tylna w dół, przednia szybko w lewo i puść.',F({lx:-1}));
  add(c,'Heelflip','Tylna w dół, przednia szybko w prawo i puść.',F({lx:1}));
  add(c,'Double Kickflip','Kickflip, ale przednią przytrzymaj w lewo.',[L,n(.4,.72,{lx:-1})]);
  add(c,'Double Heelflip','Heelflip, ale przednią przytrzymaj w prawo.',[L,n(.4,.72,{lx:1})]);
  add(c,'Triple Kickflip','Double kickflip z większej wysokości: trzymaj przednią dłużej.',[n(.1,.62,{ry:-1}),n(.62,1.5,{lx:-1})],{at:'stairs',cfg:{pop:1.5}});
  add(c,'Varial Kickflip','Tylna w dół i ćwierć koła w lewo, przednia w lewo.',F({rx:-.65,ry:-.75,lx:-1}));
  add(c,'Varial Heelflip','Tylna w dół i ćwierć koła w prawo, przednia w prawo.',F({rx:.65,ry:-.75,lx:1}));
  add(c,'Hardflip','Tylna w dół i ćwierć koła w prawo, przednia w lewo.',F({rx:.65,ry:-.75,lx:-1}));
  add(c,'Inward Heelflip','Tylna w dół i ćwierć koła w lewo, przednia w prawo.',F({rx:-.65,ry:-.75,lx:1}));
  add(c,'360 Flip','Tylna w dół i łukiem przez lewą stronę aż za połowę, przednia w lewo.',F({rx:-.82,ry:.57,lx:-1}));
  add(c,'Laser Flip','Tylna w dół i łukiem przez prawą stronę aż za połowę, przednia w prawo.',F({rx:.82,ry:.57,lx:1}));
  add(c,'360 Hardflip','Tylna w dół i łukiem przez prawą stronę aż za połowę, przednia w lewo.',F({rx:.82,ry:.57,lx:-1}));
  add(c,'360 Inward Heelflip','Tylna w dół i łukiem przez lewą stronę aż za połowę, przednia w prawo.',F({rx:-.82,ry:.57,lx:1}));
  add(c,'FS Flip','Kickflip i {LT} w locie.',F({lx:-1},[n(.3,1.02,{lt:1})]));
  add(c,'BS Flip','Kickflip i {RT} w locie.',F({lx:-1},[n(.3,1.02,{rt:1})]));
  add(c,'FS Heelflip','Heelflip i {LT} w locie.',F({lx:1},[n(.3,1.02,{lt:1})]));
  add(c,'BS Heelflip','Heelflip i {RT} w locie.',F({lx:1},[n(.3,1.02,{rt:1})]));
  add(c,'BS Bigspin Flip','Varial kickflip i {RT} w locie.',F({rx:-.65,ry:-.75,lx:-1},[n(.3,1.02,{rt:1})]));
  add(c,'FS Bigspin Heelflip','Varial heelflip i {LT} w locie.',F({rx:.65,ry:-.75,lx:1},[n(.3,1.02,{lt:1})]));
  add(c,'BS Biggerspin Flip','360 flip i {RT} w locie.',F({rx:-.82,ry:.57,lx:-1},[n(.3,1.02,{rt:1})]));
  add(c,'Kickflip Body Varial','Varial kickflip i {LT}: ciało w drugą stronę niż deska.',F({rx:-.65,ry:-.75,lx:-1},[n(.3,1.02,{lt:1})]));
  add(c,'BS Gazelle Flip','Varial kickflip i pełny obrót ciała: {RT} trzymaj już przed strzałem. Najłatwiej ze schodów.',[n(.1,.62,{ry:-1}),n(.62,.72,{rx:-.65,ry:-.75,lx:-1}),n(.25,1.35,{rt:1})],{at:'stairs'});
  // ── z tylnej w górę ──
  c='Flipy specjalne';
  add(c,'Impossible','Tylna w dół, bokiem i do góry (pół koła), w trakcie przednia w górę.',[L,n(.4,.46,{rx:-.82,ry:.57,ly:1}),n(.46,.6,{rx:-.2,ry:1})]);
  add(c,'Nollie Impossible','Przednia w górę, bokiem i do dołu (pół koła), w trakcie tylna w dół.',[N,n(.4,.46,{lx:-1,ly:0,ry:-1}),n(.46,.6,{lx:-.2,ly:-1})]);
  add(c,'Pressure Flip','Tylna w dół, mocno w lewo i puść. Przedniej nie ruszaj.',[L,n(.4,.47,{rx:-1,ry:-.3})]);
  add(c,'Pressure Heelflip','Tylna w dół, mocno w prawo i puść. Przedniej nie ruszaj.',[L,n(.4,.47,{rx:1,ry:-.3})]);
  add(c,'Dolphin Flip','Tylna w GÓRĘ i trzymaj, przednia w górę.',AF({ly:1}));
  add(c,'Monster Flip','Tylna w GÓRĘ i trzymaj, przednia w dół.',AF({ly:-1}));
  add(c,'Nightmare Flip','Tylna w GÓRĘ, potem w lewo, przednia w lewo.',AF({rx:-.8,ry:.4,lx:-1}));
  add(c,'Daydream Flip','Tylna w GÓRĘ, potem w prawo, przednia w prawo.',AF({rx:.8,ry:.4,lx:1}));
  add(c,'Kickflip Underflip','Kickflip, a gdy deska jest do góry kołami, przednia w prawo.',[L,n(.4,.5,{lx:-1}),n(.55,.72,{lx:1})]);
  add(c,'Heelflip Underflip','Heelflip, a gdy deska jest do góry kołami, przednia w lewo.',[L,n(.4,.5,{lx:1}),n(.55,.72,{lx:-1})]);
  add(c,'Hospital Flip','Kickflip, puść gałki, a gdy deska jest do góry kołami, przednia w dół.',[L,n(.4,.45,{lx:-1}),n(.57,.75,{ly:-1})]);
  add(c,'Late Kickflip','Ollie, puść gałki, u szczytu sama przednia w lewo.',F({ly:1},[n(.62,.78,{lx:-1})]));
  add(c,'Late Heelflip','Ollie, puść gałki, u szczytu sama przednia w prawo.',F({ly:1},[n(.62,.78,{lx:1})]));
  add(c,'Late BS Shove-it','Ollie, puść gałki, u szczytu sama tylna w lewo.',F({ly:1},[n(.62,.78,{rx:-1})]));
  add(c,'Late FS Shove-it','Ollie, puść gałki, u szczytu sama tylna w prawo.',F({ly:1},[n(.62,.78,{rx:1})]));
  // ── casper i primo ──
  c='Casper i primo';
  add(c,'Casper','Kickflip, puść gałki, a gdy deska jest do góry kołami, tylna do połowy w dół.',[L,n(.4,.45,{lx:-1}),n(.57,1.1,{ry:-.6})],{s:2});
  add(c,'Casper Flip','Z caspera dowolna gałka w górę.',[L,n(.4,.45,{lx:-1}),n(.57,1.1,{ry:-.6}),n(1.4,1.6,{ly:1})],{s:2});
  add(c,'Casper 360 Flip','Z caspera gałka w bok.',[L,n(.4,.45,{lx:-1}),n(.57,1.1,{ry:-.6}),n(1.4,1.6,{lx:1})],{s:2});
  add(c,'Primo','Kickflip, puść gałki, a gdy deska jest bokiem, przednia w dół i tylna w górę.',[L,n(.4,.45,{lx:-1}),n(.55,1.1,{ly:-1,ry:1})],{s:2});
  add(c,'Primo Flip','Z primo dowolna gałka w górę.',[L,n(.4,.45,{lx:-1}),n(.55,1.1,{ly:-1,ry:1}),n(1.4,1.6,{ly:1})],{s:2});
  add(c,'Primo Shove Out','Z primo gałka w bok.',[L,n(.4,.45,{lx:-1}),n(.55,1.1,{ly:-1,ry:1}),n(1.4,1.6,{lx:1})],{s:2});
  // ── stopa na ziemi ──
  c='Z ręką i stopą';
  add(c,'No Comply','Przednia w DÓŁ i trzymaj, tylna w bok.',[n(.1,.4,{ly:-1}),n(.4,.5,{ly:-1,rx:-1})]);
  add(c,'BS 180 No Comply','No comply i {RT} w locie.',[n(.1,.4,{ly:-1}),n(.4,.5,{ly:-1,rx:-1}),n(.3,1.02,{rt:1})],{alt:'No Comply BS 180'});
  add(c,'Boneless','Trzymaj {RB} na ziemi i zrób ollie.',F({ly:1},[n(.05,.6,{rb:1})]));
  add(c,'Fastplant','Trzymaj {LB} na ziemi i zrób ollie.',F({ly:1},[n(.05,.6,{lb:1})]));
  // ── graby ──
  c='Graby'; const g=(k,o={})=>F({ly:1},[n(.55,.95,Object.assign({[k]:1},o))]);
  add(c,'Ollie Indy','Ollie i {RB}.',g('rb'),{alt:'Indy'});
  add(c,'Ollie Melon','Ollie i {LB}.',g('lb'),{alt:'Melon'});
  add(c,'Mute','Ollie i {LB}, gałka w prawo.',g('lb',{lx:1}));
  add(c,'Stalefish','Ollie i {RB}, gałka w lewo.',g('rb',{rx:-1}));
  add(c,'Nosegrab','Ollie i {LB}, gałka w górę.',g('lb',{ly:1}));
  add(c,'Tailgrab','Ollie i {RB}, gałka w dół.',g('rb',{ry:-1}));
  add(c,'Crail','Ollie i {RB}, gałka w górę.',g('rb',{ry:1}));
  add(c,'Seatbelt','Ollie i {LB}, gałka w dół.',g('lb',{ly:-1}));
  add(c,'Double Grab','Ollie i {LB} razem z {RB}.',g('lb',{rb:1}));
  add(c,'Rocket Air','Ollie i {LB} razem z {RB}, gałka w górę.',g('lb',{rb:1,ly:1}));
  add(c,'Truckdriver','Ollie i {LB} razem z {RB}, gałka w dół.',g('lb',{rb:1,ly:-1}));
  add(c,'One Foot','Ollie i w locie {REV} albo {SP}.',F({ly:1},[n(.6,.9,{right:1})]));
  add(c,'Airwalk','Ollie i w locie wciśnij obie gałki.',F({ly:1},[n(.6,.9,{l3:1,r3:1})]),{std:1});
  // ── grindy ──
  c='Grindy i slajdy'; const G=(h,o={})=>[n(.1,.62,{ry:-1}),n(.62,.7,{ry:-1,ly:1}),n(.86,1.75,h)], R=(h)=>({demo:G(h)});
  const gr=(name,txt,h,o)=>add(c,name,txt,G(h),Object.assign({at:'ledge',grind:1},o));
  gr('50-50','Ollie na krawędź, gałki puszczone.',{});
  gr('5-0','Na krawędzi tylna w dół.',{ry:-1});
  gr('Nosegrind','Na krawędzi przednia w górę.',{ly:1});
  gr('Smith','Tylna w dół, przednia w bok (nos od krawędzi).',{ry:-1,lx:-1});
  gr('Feeble','Tylna w dół, przednia w bok (nos za krawędź).',{ry:-1,lx:1});
  gr('Crooked Grind','Przednia w górę, tylna w bok (nos za krawędź).',{ly:1,rx:-1});
  gr('Overcrook','Przednia w górę, tylna w bok (nos od krawędzi).',{ly:1,rx:1});
  gr('Salad Grind','Obie w dół, lekko rozchylone (nos za krawędź).',{ry:-.9,ly:-.9,lx:.4,rx:-.4});
  gr('Suski Grind','Obie w dół, lekko rozchylone (nos od krawędzi).',{ry:-.9,ly:-.9,lx:-.4,rx:.4});
  gr('Overwilly','Obie w górę, lekko rozchylone (nos za krawędź).',{ry:.9,ly:.9,lx:.4,rx:-.4});
  gr('Willy Grind','Obie w górę, lekko rozchylone (nos od krawędzi).',{ry:.9,ly:.9,lx:-.4,rx:.4});
  gr('Noseslide','Obie gałki w przeciwne boki, nos na krawędź.',{lx:1,rx:-1});
  gr('Tailslide','Obie gałki w przeciwne boki, tail na krawędź.',{lx:-1,rx:1});
  gr('Boardslide','Na poręczy: gałki w przeciwne boki, nos nad poręczą.',{lx:1,rx:-1},{at:'rail'});
  gr('Lipslide','Na poręczy: gałki w przeciwne boki, tail nad poręczą.',{lx:-1,rx:1},{at:'rail'});
  gr('Bluntslide','Gałki po skosie: obie w dół i w przeciwne boki.',{lx:-.75,ly:-.65,rx:.75,ry:-.65});
  gr('Nosebluntslide','Gałki po skosie: obie w górę i w przeciwne boki.',{lx:-.75,ly:.65,rx:.75,ry:.65});
  add(c,'Hurricane','BS lub FS 180 do feeble: obrót spustem, potem tylna w dół i przednia w bok.',[n(.1,.62,{ry:-1}),n(.62,.7,{ry:-1,ly:1}),n(.35,.98,{lt:1}),n(.93,1.75,{ry:-1,lx:1})],{at:'ledge',grind:1});
  add(c,'Barley Grind','180 do smitha: obrót spustem, potem tylna w dół i przednia w bok.',[n(.1,.62,{ry:-1}),n(.62,.7,{ry:-1,ly:1}),n(.35,.98,{lt:1}),n(.93,1.75,{ry:-1,lx:-1})],{at:'ledge',grind:1});
  add(c,'Darkslide','Kickflip przy krawędzi, a gdy deska jest do góry kołami, gałki w przeciwne boki.',[n(.1,.62,{ry:-1}),n(.62,.67,{lx:-1}),n(.78,1.75,{lx:1,rx:-1})],{at:'ledge',grind:1});
  // ── manuale i ściana ──
  c='Manuale i ściana';
  add(c,'Manual','Tylna lekko w dół, mniej więcej do połowy.',[n(.1,1.2,{ry:-.45})]);
  add(c,'Nose Manual','Przednia lekko w górę, mniej więcej do połowy.',[n(.1,1.2,{ly:.45})]);
  add(c,'Wallride','Wskocz na ścianę pod małym kątem i jedź.',F({ly:1}),{at:'wall',grind:1});
  add(c,'Wallie','Jak wallride, ale od razu po dotknięciu ściany gałka w górę.',F({ly:1},[n(.8,1.1,{ly:1})]),{at:'wall',grind:1});
  return T;
})();
if(typeof module!=='undefined') module.exports=Tricks;
