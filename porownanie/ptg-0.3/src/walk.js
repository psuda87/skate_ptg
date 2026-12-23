// Ruch po zejściu z deski. Kierunek gałki względem kamery, metry, sekundy.
const Foot = (()=>{
 const S=Phys.S, W=World,clamp=Phys.clamp
 const a={yaw:0,pitch:0,stride:0,walk:0,blend:0,stop:false,release:false}
 const rest={lx:0,ly:0,rx:0,ry:0,lt:0,rt:0}
 function clear(){Object.assign(a,{stop:false,blend:0,release:false,pitch:0,stride:0,walk:0})}
 function toggle(){
  if(S.mode==='walk'){
    const c=Math.cos(S.yaw),s=Math.sin(S.yaw)
    for(const k of [-.32,0,.32])if(Math.abs(W.ground(S.u+c*k,S.v+s*k)-S.h)>.23||!free(S.u+c*k,S.v+s*k,.12))return 'Znajdź równe miejsce na deskę'
    const v=Math.max(0,S.vu*c+S.vv*s)
    Phys.reset({u:S.u,v:S.v,yaw:S.yaw,stance:S.stance});S.s=v;S.vu=v*c;S.vv=v*s
    S.safe={u:S.u,v:S.v,yaw:S.yaw,stance:S.stance}
    a.release=true;a.blend=.32;a.stop=false
    return 'Na desce'
  }
  if(S.mode!=='ground'||S.stall||S.cave>=0||S.hippie>=0)return 'Zejdź po lądowaniu'
  if(S.s>2.3){a.stop=!a.stop;return a.stop?'Zwalniam przed zejściem':'Na desce'}
  const speed=S.s
  Phys.reset({u:S.u,v:S.v,yaw:S.yaw,stance:S.stance})
  S.mode='walk';S.vu=speed*Math.cos(S.yaw);S.vv=speed*Math.sin(S.yaw)
  clear();a.yaw=S.yaw;a.blend=.32
  return 'Pieszo'
 }
 function free(u,v,r){
  for(const p of W.rails){
   const x=p.b[0]-p.a[0],y=p.b[1]-p.a[1],t=clamp(((u-p.a[0])*x+(v-p.a[1])*y)/(x*x+y*y),0,1)
   if(Math.hypot(u-p.a[0]-t*x,v-p.a[1]-t*y)<r)return false
  }
  return !W.blocks.some(([x,y,w,d])=>Math.abs(u-x)<w/2+r&&Math.abs(v-y)<d/2+r)
 }
 function sub(i,dt){
  S.time+=dt
  a.yaw=Phys.wrap(a.yaw-i.rx*dt*2.7);a.pitch=clamp(a.pitch+i.ry*dt*1.65,-.55,.62)
  const c=Math.cos(a.yaw),s=Math.sin(a.yaw),vel=(i.a?3.9:1.75)*clamp(1-a.blend/.32,0,1)
  const x=(i.ly*c+i.lx*s)*vel,y=(i.ly*s-i.lx*c)*vel,k=1-Math.exp(-dt*13)
  S.vu+=(x-S.vu)*k;S.vv+=(y-S.vv)*k
  if(Math.hypot(x,y)>.04)S.yaw=Phys.wrap(S.yaw+Phys.wrap(Math.atan2(y,x)-S.yaw)*(1-Math.exp(-dt*15)))
  const u=S.u,v=S.v
  function ok(x,y){
   if(x< -46||x>17||y< -60||y>32||!free(x,y,.19))return false
   for(const [dx,dy] of [[0,0],[.14,0],[-.14,0],[0,.14],[0,-.14]])if(W.ground(x+dx,y+dy)>S.h+.45)return false
   return W.ground(x,y)>S.h-1.36
  }
  if(ok(S.u+S.vu*dt,S.v))S.u+=S.vu*dt;else S.vu=0
  if(ok(S.u,S.v+S.vv*dt))S.v+=S.vv*dt;else S.vv=0
  S.h=W.ground(S.u,S.v);S.s=Math.hypot(S.vu,S.vv)
  a.walk+=(Math.min(1,S.s/1.65)-a.walk)*k
  a.stride=(a.stride+Math.hypot(S.u-u,S.v-v)*Math.PI*2/(1.37+.20*Math.max(0,S.s-1.75)))%(2*Math.PI)
 }
 function step(i,h){
  if(S.mode==='walk')sub(i,h)
  else {
   if(a.stop&&S.mode!=='ground')a.stop=false
   if(a.stop&&S.s<=2.3){toggle();return}
   if(a.release&&Math.max(Math.abs(i.lx),Math.abs(i.ly),Math.abs(i.rx),Math.abs(i.ry))<.2&&!i.a)a.release=false
   Phys.step(a.stop?{...rest,b:true}:a.blend>0||a.release?rest:i,h)
  }
 }
 return {a,clear,toggle,step}
})()
