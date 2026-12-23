const P=require('../src/physics.js'),W=require('../src/world.js'),S=P.S;
const Z={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0,a:0,b:0,x:0,y:0,lb:0,rb:0};
function run(name,start,s0,script,T=3,cfg={}){ Object.assign(P.cfg,P.DEF,cfg); S.safe=null; P.reset(start); P.drain(); S.s=s0; let log=[],maxh=0,modes='',i={...Z},idx=0,bad=0,ty=0;
 for(let n=0;n<T*240;n++){ const t=n/240; let tgt={...Z}; for(const [a,b,k] of script) if(t>=a&&t<b) Object.assign(tgt,k); 
  for(const k in Z){ if('lxlyrxry'.includes(k)&&k.length==2&&k!='lt'&&k!='rt'&&k!='lb'&&k!='rb'){ i[k]+=Math.max(-.07,Math.min(.07,tgt[k]-i[k])); } else i[k]=tgt[k]; }
  P.step(i); maxh=Math.max(maxh,S.h); if(!modes.endsWith(S.mode[0])) modes+=S.mode[0]; for(const e of P.drain()) { if(e.t=='trick')log.push(e.name); if(e.t=='bail')log.push('BAIL:'+e.why+'@'+S.u.toFixed(1)+','+S.v.toFixed(1)); if(e.t=='land')log.push('land'+t.toFixed(2)+(e.clean?'':'~')); } if(S.mode=='bail'&&S.bailT>.1)break; }
 console.log(name.padEnd(24),modes.padEnd(8),'maxh',maxh.toFixed(2),'pos',S.u.toFixed(1),S.v.toFixed(1),S.h.toFixed(2),'s',S.s.toFixed(1),'st',S.stance,'|',log.join(' | ')); }
module.exports={run,S,P,W};
const A={u:-26,v:0,yaw:0,h:0}; const A2={u:-26,v:-7.8,yaw:0};
if(require.main===module){
const load=[.1,.4,{ry:-1}]; const K=(l,r={},extra=[])=>[load,[.4,.52,{ry:-1,...l,...r}],...extra];
run('push x3',A2,0,[[.1,2.6,{a:1}]],3);
run('gałka w prawo',{u:-26,v:10,yaw:0},4,[[.1,1,{lx:1}]],1.2);
run('gałka w lewo',{u:-26,v:5,yaw:0},4,[[.1,1,{lx:-1}]],1.2);
run('LT w lewo',{u:-26,v:5,yaw:0},4,[[.1,1,{lt:1}]],1.2);
run('turn right',{u:-26,v:10,yaw:0},4,[[.1,1,{rt:1}]],1.2);
run('ollie',A2,4,K({ly:1}),1.5);
run('kickflip',A2,4,K({lx:-1}),1.5);
run('kickflip diag',A2,4,K({lx:-.75,ly:.7}),1.5);
run('heelflip',A2,4,K({lx:1}),1.5);
run('bs shuv',A2,4,[load,[.4,.52,{rx:-.65,ry:-.75,ly:1}]],1.5);
run('fs shuv',A2,4,[load,[.4,.52,{rx:.65,ry:-.75,ly:1}]],1.5);
run('360 shuv',A2,4,[load,[.4,.52,{rx:-1,ry:0,ly:1}]],1.5);
run('varial kick',A2,4,[load,[.4,.52,{rx:-.65,ry:-.75,lx:-1}]],1.5);
run('360 flip',A2,4,[load,[.4,.52,{rx:-1,ry:0,lx:-1}]],1.5);
run('hardflip',A2,4,[load,[.4,.52,{rx:.65,ry:-.7,lx:-1}]],1.5);
run('laser',A2,4,[load,[.4,.52,{rx:1,ry:0,lx:1}]],1.5);
run('fs180 (LT)',A2,4,K({ly:1},{},[[.3,1.02,{lt:1}]]),1.8);
run('bs180 kickflip',A2,4,K({lx:-1},{},[[.3,1.02,{rt:1}]]),1.8);
run('nollie',A2,4,[[.1,.4,{ly:1}],[.4,.52,{ly:1,ry:-1}]],1.5);
run('nollie kickflip',A2,4,[[.1,.4,{ly:1}],[.4,.52,{ly:1,rx:-1}]],1.5);
run('manual',{u:-26,v:10,yaw:0},4,[[.1,2,{ry:-.45}]],2.6);
run('manual over',{u:-26,v:10,yaw:0},4,[[.1,2,{ry:-.76}]],2.6);
run('revert',A2,4,[[.3,.4,{rb:1}]],1.5);
run('pad A wall',A,4,[],3);
run('pad A slow',A,2,[],5);
run('ollie onto padA',{u:-21,v:0,yaw:0},5,K({ly:1}),2.2);
run('bank up',{u:-20,v:8,yaw:Math.PI/2},5,[],3);
run('bank up slow',{u:-20,v:8,yaw:Math.PI/2},3,[],5);
run('stairs down E',{u:3,v:10,yaw:Math.PI},4,[],2);
run('stairset S ollie',{u:-16.5,v:-37.6,yaw:Math.PI/2},5.5,[[.1,.62,{ry:-1}],[.62,.74,{ry:-1,ly:1}]],2.5);
run('rail S 5050',{u:-15.4,v:-37.6,yaw:Math.PI/2},5,[[.1,.62,{ry:-1}],[.62,.74,{ry:-1,ly:1}]],2.5);
run('ledge 5050',{u:-23.35,v:-26,yaw:Math.PI/2},4.5,[[.1,.5,{ry:-1}],[.5,.62,{ry:-1,ly:1}]],3);
run('ledge 5-0',{u:-23.35,v:-26,yaw:Math.PI/2},4.5,[[.1,.5,{ry:-1}],[.5,.62,{ry:-1,ly:1}],[.62,1.4,{ry:-.8}]],3);
run('flatbar board',{u:-23.15,v:-2.5,yaw:Math.PI/2},4.5,[[.1,.62,{ry:-1}],[.62,.74,{ry:-1,ly:1}],[.85,1.6,{lx:-1,rx:1}]],3);
run('flatbar board other',{u:-23.15,v:-2.5,yaw:Math.PI/2},4.5,[[.1,.62,{ry:-1}],[.62,.74,{ry:-1,ly:1}],[.85,1.6,{lx:1,rx:-1}]],3);
run('kf no push still',A2,0,K({lx:-1}),1.5);
run('weak kickflip',A2,4,[[.3,.4,{ry:-1}],[.4,.5,{ry:-1,lx:-1}]],1.5,{pop:.5});
}
