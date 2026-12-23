// Kreator i odczyt dla kilku układów pada, bez przeglądarki.
const store={}; global.localStorage={getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v}; global.document={}; let list=[]; Object.defineProperty(global,'navigator',{value:{getGamepads:()=>list},configurable:true});
const Pad=require('../src/pad.js'); const ok=(n,c)=>{console.log(c?'ok  ':'BŁĄD',n); if(!c)process.exitCode=1;};
const mk=(id,mapping,na,nb,rest={})=>{const p={id,mapping,connected:true,index:0,axes:Array(na).fill(0),buttons:Array.from({length:nb},()=>({pressed:false,value:0}))};for(const k in rest)p.axes[k]=rest[k];p.rest=[...p.axes];return p;};
const B=i=>(p,v)=>{p.buttons[i]={pressed:v>.5,value:v};}, A=(i,to)=>(p,v)=>{p.axes[i]=p.rest[i]+(to-p.rest[i])*v;}, H=(i,to)=>(p,v)=>{p.axes[i]=v?to:p.rest[i];};
function run(p,sec=.4){ for(let t=0;t<sec;t+=1/60)Pad.read(1/60); }
function calib(p,L){ Pad.startWizard(); const K=['lsx','lsy','rsx','rsy','lt','rt','lb','rb','a','b','x','y','start','back','up','down','left','right']; for(const k of K){ run(p); const f=L[k]; if(!f){Pad.skip();continue;} for(let v=.1;v<=1.01;v+=.15){f(p,Math.min(1,v));Pad.read(1/60);} f(p,1);run(p,.2);f(p,0);run(p,.4);} run(p); ok(p.id+': kreator zakończony',!Pad.wiz&&!Pad.needs); }
function check(p,L){ const i=Pad.inp; const t=(k,f)=>{L[k](p,1);run(p,.05);ok(p.id+': '+k,f());L[k](p,0);run(p,.05);}; t('lsx',()=>i.lx>.9&&Math.abs(i.ly)<.1);t('lsy',()=>i.ly>.9);t('rsx',()=>i.rx>.9&&Math.abs(i.ry)<.1);t('rsy',()=>i.ry>.9);t('lt',()=>i.lt>.9&&!i.rt);t('rt',()=>i.rt>.9&&!i.lt); for(const k of['lb','rb','a','b','start','up','left'])if(L[k])t(k,()=>i[k]===true); ok(p.id+': w spoczynku zero',!i.lx&&!i.ly&&!i.rx&&!i.ry&&!i.lt&&!i.rt&&!i.a); }
const btns=(o)=>Object.fromEntries(Object.entries(o).map(([k,i])=>[k,B(i)]));
const std={lsx:A(0,1),lsy:A(1,-1),rsx:A(2,1),rsy:A(3,-1),lt:B(6),rt:B(7),...btns({lb:4,rb:5,a:0,b:1,x:2,y:3,start:9,back:8,up:12,down:13,left:14,right:15})};
let p=mk('Xbox standard','standard',4,17); list=[p]; run(p); check(p,std);
// lewa gałka zamieniona stronami mimo układu "standard": naprawia kreator
p=mk('Odwrócony standard','standard',4,17); list=[p]; const inv={...std,lsx:A(0,-1)}; run(p); calib(p,inv); check(p,inv);
// PS4 po DirectInput: spusty na osiach 3 i 4 (spoczynek -1), prawa gałka 2 i 5, krzyżak na osi 9
p=mk('054c PS4 surowy','',10,14,{3:-1,4:-1,9:3.28}); list=[p]; run(p); ok('PS4 surowy wymaga ustawienia',Pad.needs); const ps={lsx:A(0,1),lsy:A(1,-1),rsx:A(2,1),rsy:A(5,-1),lt:A(3,1),rt:A(4,1),...btns({lb:4,rb:5,a:1,b:2,x:0,y:3,start:9,back:8}),up:H(9,-1),right:H(9,-.43),down:H(9,.14),left:H(9,.71)}; calib(p,ps); check(p,ps);
// tani pad: spusty cyfrowe, osie w innej kolejności
p=mk('Generic USB Joystick','',5,12); list=[p]; const ge={lsx:A(0,1),lsy:A(1,-1),rsx:A(4,1),rsy:A(2,-1),lt:B(6),rt:B(7),...btns({lb:4,rb:5,a:2,b:1,x:3,y:0,start:9,back:8})}; run(p); calib(p,ge); check(p,ge);
// martwy wirtualny pad na pierwszym miejscu
const dead=mk('vJoy','standard',4,17); p=mk('Prawdziwy','standard',4,17); p.index=1; list=[dead,p]; run(p); std.rt(p,1); run(p,.05); ok('wybiera używany pad',Pad.pad.id==='Prawdziwy'&&Pad.inp.rt>.9);

// pad "standard", w którym spust siedzi na osi prawej gałki (spoczynek -1 lub 1) i LT spoczywa na 50%
for(const [n,ax,v] of [['prawa Y = -1',3,-1],['prawa Y = 1',3,1],['prawa X = -1',2,-1]]){ const q=mk('Krzywy '+n,'standard',4,17); q.axes[ax]=v; q.buttons[6]={pressed:false,value:.5}; list=[q]; run(q,2.3); q.axes[0]=1; run(q,.1); ok(n+': gałki nie blokują, zostaje lewa',Pad.inp.lx>.9&&!Pad.inp.rx&&!Pad.inp.ry&&!Pad.inp.lt&&Pad.stuck); }
{ const q=mk('Dobry','standard',4,17); list=[q]; run(q,1); q.axes[3]=.5; run(q,.05); q.axes[3]=0; run(q,.5); q.axes[3]=1; run(q,5); ok('długie trzymanie tylnej gałki działa',Pad.inp.ry<-.9&&!Pad.stuck); }
{ const q=mk('Pierwszy ruch','standard',4,17); q.index=2; list=[q]; run(q,.5); q.axes[0]=1; run(q,5); ok('długi pierwszy ruch lewą gałką działa',Pad.inp.lx>.9); q.axes[0]=0; for(const v of[.2,.6,1]){q.axes[3]=v;run(q,.02);} run(q,5); ok('długi pierwszy ruch prawą gałką działa',Pad.inp.ry<-.9); }

// DualSense na Androidzie: zły układ (R2 zgłasza się jako przycisk 5) i dobry układ
{ const q=mk('DualSense Wireless Controller','standard',4,17); q.index=3; list=[q]; run(q,.5); ok('PS5: czeka na R2',Pad.probe&&Pad.ps); B(5)(q,1); run(q,.3); ok('PS5 Android: rozpoznany zły układ',Pad.raw&&!Pad.probe); B(5)(q,0); run(q,.2);
  const L={lsx:A(0,1),lsy:A(1,-1),rsx:A(2,1),rsy:A(3,-1),lt:B(4),rt:B(5),...btns({a:1,b:0,rb:2,lb:3,start:9,up:12,left:14})}; check(q,L);
  B(7)(q,1); run(q,.1); ok('PS5: prawdziwe R2 cofa pomyłkę',!Pad.raw); B(7)(q,0); run(q,.2);
  const g=mk('Wireless Controller (Vendor: 054c Product: 0ce6)','standard',4,17); g.index=4; list=[g]; run(g,.3); for(const v of[.2,.6,1]){B(7)(g,v);run(g,.05);} B(7)(g,0); run(g,.2); ok('PS5 z dobrym układem bez zmian',!Pad.raw&&!Pad.probe); check(g,{...L,lt:B(6),rt:B(7),...btns({a:0,b:1,rb:5,lb:4,start:9,up:12,left:14})}); }
