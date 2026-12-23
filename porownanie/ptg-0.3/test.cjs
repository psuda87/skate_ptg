// Po zbudowaniu uruchom poleceniem node porownanie/ptg-0.3/test.cjs
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const html = fs.readFileSync(path.resolve(__dirname, '../../dist/ptg-0.3.html'), 'utf8');
const scripts = Array.from(html.matchAll(/<script>(.*?)<\/script>/gs), m => m[1]);
assert.equal(scripts.length, 13);
const window = {};
new Function('window', scripts[1])(window);
const src = [...scripts.slice(2, 8), scripts[10]].join('\n;\n');
const load = new Function('THREE', 'module', 'require', src + '\nreturn {World,Phys,Foot,Skater}');
const {World: W, Phys, Foot, Skater} = load(window.THREE);
const near = (x,y) => assert(Math.abs(x-y) < 1e-6, x+' != '+y);

// Profil fal i obu banków, brak dodatkowej piramidy pod pole jamem.
for(let i=0;i<4;i++){
  for(const v of [19.01,20,21.18])near(W.ground(-19+4*i,v),W.H1+.18+i*.08);
}
for(const v of [8.35,-24.25]){
  for(let k=-105;k<=105;k++)near(W.ground(12.45,v+k*.05),W.H1+.50*(1-Math.abs(k)/105));
}
for(const [x,y] of [[4.65,-55.65],[5.85,26.75],[13.45,-4.5]])near(W.ground(x,y),W.H1);
near(W.ground(-23,-33.95),W.HC);
for(let x=-27;x<-3.21;x+=.05)assert(W.ground(x,16.76)>=W.H1);
const [rail] = W.rails.filter(r=>r.a[0]>10);
assert.equal(W.rails.filter(r=>r.a[0]>10).length,1);
near(rail.a[1],-24.25);
near(rail.b[1],-29.5);
for(let k=0;k<=50;k++){
  const [x,y,h]=rail.a.map((v,i)=>v+(rail.b[i]-v)*k/50);
  near(h-W.ground(x,y),.48);
}
for(const p of [W.pole.a,W.pole.b])near(W.ground(p[0],p[1]),W.H1);
assert(W.pole.a[2]<W.H1 && W.pole.b[2]>W.H1);

// Sprawdzenie postaci w obu ustawieniach bez przeglądarki i bez sprzętu 3D.
const S=Phys.S;
function run(frames,buttons={}){
  const inp={lx:0,ly:0,rx:0,ry:0,rt:0,lt:0,...buttons};
  const frame=new Float32Array(Skater.FR);
  for(let k=0;k<frames;k++){
    for(let i=0;i<4;i++)Foot.step(inp,1/240);
    Skater.updatePose(S,inp,1/60,Foot.a);
    Skater.save(frame,0);
    assert(frame.every(Number.isFinite));
  }
}
for(const stance of [1,-1]){
  Phys.reset({...W.spawn,stance});
  Foot.clear();
  run(15);
  Foot.toggle();
  run(80,{ly:1});
  assert(S.mode==='walk' && S.u>-23.5 && S.s>1.7);
  run(20,{rx:1,ly:1,a:true});
  assert(S.s>3.5 && S.v<-7.9);
  run(45);
  Foot.toggle();
  run(40);
  assert.equal(S.mode,'ground');
  run(120,{a:true});
  assert(S.s>2.3);
  Foot.toggle();
  run(160);
  assert.equal(S.mode,'walk');
}
for(const [u,v,yaw] of [[-4.1,17.92,Math.PI/2],[-39,5.6,Math.PI]]){
  Phys.reset({u,v,yaw});
  Foot.clear();
  Foot.toggle();
  run(180,{a:true,ly:1});
  assert(S.u>-44 && S.v<21.65 && S.h<1.6);
}
console.log('OK: fale, banki, poręcz, pole jam, chód, bieg, kamera, powrót na deskę i kolizje.');
