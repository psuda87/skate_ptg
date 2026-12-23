// Uruchom w katalogu rysunek: node dump.js, potem python3 rysunek.py
const W=require('../src/world.js');
const out=W.prisms.map(p=>({poly:p.poly,pl:p.pl,mat:p.mat,hidden:!!p.hidden,fn:!!p.fn,mx:Math.max(...p.poly.map(a=>W.topAt(p,...a))),mn:Math.min(...p.poly.map(a=>W.topAt(p,...a)))}));
require('fs').writeFileSync('w.json',JSON.stringify({prisms:out,rails:W.rails}));
const g=(u,v)=>+W.ground(u,v).toFixed(2);
const line=(n,f,a,b,s)=>{let o=[],l=null;for(let x=a;x<=b+1e-9;x+=s){const h=f(x);if(l===null||Math.abs(h-l)>.004){o.push(x.toFixed(2)+':'+h);l=h}}console.log(n,o.join(' '))};
line('S u=-16.5',x=>g(-16.5,x),-36,-28,.1);line('NE v=10',x=>g(x,10),-4,4,.1);line('SE v=-26',x=>g(x,-26),-4,4,.1);line('mon v=-8',x=>g(x,-8),-4,14,.1);line('arena v=-40',x=>g(x,-40),-10,0,.1);line('S2 u=-23',x=>g(-23,x),-36,-29,.1);line('SEb u=-9.5',x=>g(-9.5,x),-36,-29,.1);
let P=out.flatMap(p=>p.poly);console.log(Math.min(...P.map(a=>a[0])),Math.max(...P.map(a=>a[0])),Math.min(...P.map(a=>a[1])),Math.max(...P.map(a=>a[1])));
const d=JSON.parse(require('fs').readFileSync('w.json'));d.edges=W.edges.filter(e=>!e.rail).map(e=>[e.a,e.b]);require('fs').writeFileSync('w.json',JSON.stringify(d));
