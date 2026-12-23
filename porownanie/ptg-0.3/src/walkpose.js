  // Ustawienie szkieletu na podstawie przebytej drogi, także na pochyłościach.
  const walkL=V(),walkF=V(),walkPole=V(),walkQ=new THREE.Matrix4()
  function walking(S,a){
   const L=walkL.set(-Math.sin(S.yaw),0,-Math.cos(S.yaw)),D=walkF.set(Math.cos(S.yaw),0,-Math.sin(S.yaw))
   const t=a.stride,w=a.walk,run=Phys.clamp((S.s-1.75)/2.15,0,1),arm=Math.cos(t)*w
   const j=joints,st=S.stance>0?1:-1;leftFront.v=st>0
   const floor=(p)=>Phys.clamp(World.ground(p.x,-p.z)-S.h,-.21,.26)
   const bob=.016*w*Math.cos(2*t+Math.PI)+.003*Math.sin(S.time*3)
   j[0].set(S.u,S.h+HY-.025-.045*w+bob,-S.v).addScaledVector(L,.024*Math.sin(t)*w)
   j[1].copy(j[0]).addScaledVector(UP,NK-.012*run).addScaledVector(D,.035+.068*run)
   j[2].copy(j[1]).addScaledVector(UP,.185).addScaledVector(D,.026)
   look3.copy(D)
   for(let k=0;k<2;k++){
    const side=k?-st:st,b=9+k*4,sh=3+k*3,phase=t+(side<0?Math.PI:0)
    const s=Math.sin(phase),c=Math.cos(phase),lift=Math.max(0,-s)*w
    j[b].copy(j[0]).addScaledVector(L,HW*side).addScaledVector(D,c*.025*w)
    const foot=j[b+2].copy(j[0]).addScaledVector(L,side*.112).addScaledVector(D,c*(.282+.05*run)*w+.015)
    foot.y=S.h+ANK+.009+floor(foot)+lift*(.126+.105*run)
    ik(j[b],foot,LT,LS,walkPole.copy(D).addScaledVector(L,.09*side),j[b+1])
    j[b+3].copy(foot).addScaledVector(D,.154).addScaledVector(L,.011*side)
    j[b+3].y+=.035*lift*c
    toe[k]=0;footUp[k].copy(UP)
    const shoulder=j[sh].copy(j[1]).addScaledVector(UP,-SHD).addScaledVector(L,side*SHW).addScaledVector(D,-arm*.042*side+SHZ)
    const hand=j[sh+2].copy(shoulder).addScaledVector(L,side*(side<0?.153:.057)).addScaledVector(UP,-.534+.063*run+.032*w*c*c).addScaledVector(D,side<0?.044+.047*arm:.072-.19*arm)
    ik(shoulder,hand,AU,AF,walkPole.copy(D).negate().addScaledVector(L,side*.36),j[sh+1])
    if(side<0){
     board.pos.copy(hand).addScaledVector(UP,-.115).addScaledVector(L,-.042)
     board.q.setFromRotationMatrix(walkQ.makeBasis(D,L,UP))
     board.q.multiply(q1.setFromAxisAngle(_d1.set(0,1,0),-.16-.06*arm))
    }
   }
   board.axB=board.axF=board.tilt=0
  }
  const lastBody=Array.from({length:N},()=>V()),lastDeck=V(),lastQ=new THREE.Quaternion()
  function updatePose(S,i,dt,a){
   if(a.blend>0){for(let n=0;n<N;n++)lastBody[n].copy(joints[n]);lastDeck.copy(board.pos);lastQ.copy(board.q)}
   if(S.mode==='walk')walking(S,a);else pose(S,i,dt)
   if(a.blend>0){
    const t=Math.min(1,dt/a.blend)
    for(let n=0;n<N;n++)joints[n].lerp(lastBody[n],1-t)
    board.pos.lerp(lastDeck,1-t);board.q.slerp(lastQ,1-t)
    a.blend=Math.max(0,a.blend-dt)
   }
  }
