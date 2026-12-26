// Murek ćwiczebny do testów trików: 60 cm szerokości i 48 cm wysokości, w miejscu niskiego murka z placu. Testy trików nie zależą wtedy od zmian na placu.
const W=require('../src/world.js'), u0=-23.2,u1=-22.6,v0=-22.8,v1=-17.7,h=.48;
const i=W.prisms.findIndex(p=>Math.abs(p.y0-v0)<.01&&Math.abs(p.y1-v1)<.01&&p.x0>=u0-.01&&p.x1<=u1+.01); if(i<0)throw new Error('Brak murka na placu');
W.prisms.splice(i,1,{poly:[[u0,v0],[u1,v0],[u1,v1],[u0,v1]],pl:[0,0,h],x0:u0,x1:u1,y0:v0,y1:v1,mat:'granite',grind:true,flat:true,fn:null,base:-.6});
for(let k=W.edges.length-1;k>=0;k--){const a=W.edges[k].a; if(a[0]>u0&&a[0]<u1&&a[1]>=v0-.01&&a[1]<=v1+.01)W.edges.splice(k,1);}
for(const [a,b,n] of [[[u0,v0],[u1,v0],[0,-1]],[[u1,v0],[u1,v1],[1,0]],[[u1,v1],[u0,v1],[0,1]],[[u0,v1],[u0,v0],[-1,0]]]){const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);W.edges.push({a:[...a,h],b:[...b,h],n,rail:false,mat:'granite',len,d:[dx/len,dy/len],sl:0,next:null,prev:null});}
module.exports=W;
