function buildStructures(scene,THREE){
 const pos=[],nrm=[],rgb=[],idx=[],T=THREE;
 const frame=0x262b30,trim=0x50565a,white=0xf5f2e5,glass=0x39515b,black=0x13181d,silver=0x9ca5a6,wood=0xb47c50,lime=0xd4f542
 function add(g,u,v,h,col,rot=0){
  g.rotateZ(rot).translate(u,h,-v)
  const base=pos.length/3,cl=new T.Color(col)
  pos.push(...g.attributes.position.array);nrm.push(...g.attributes.normal.array)
  for(let k=0;k<g.attributes.position.count;k++)rgb.push(cl.r,cl.g,cl.b)
  for(const a of g.index.array)idx.push(base+a)
  g.dispose()
 }
 const box=(x,y,h,w,d,z,col,r)=>add(new T.BoxGeometry(w,z,d),x,y,h,col,r)
 const shop=(x,y,h,w,d,z,col,r)=>box(x-4.7,y+23.22,h+World.H1,w,d,z,col,r)
 for(const h of [.075,2.78])shop(0,0,h,6.7,3.24,.15,frame)
 shop(0,0,2.92,6.8,3.32,.08,trim)
 shop(0,1.52,1.42,6.5,.1,2.66,frame)
 for(let x=-3.16;x<3.2;x+=.17)shop(x,1.58,1.43,.074,.042,2.56,trim)
 for(const s of [-1,1]){
  shop(3.21*s,0,1.42,.09,3.1,2.62,glass)
  for(const y of [-1.52,0,1.52])shop(3.24*s,y,1.4,.15,.13,2.8,frame)
  for(const h of [.22,2.39])shop(s*3.23,0,h,.14,3.12,.075,trim)
  shop(1.95*s,-1.34,1.35,2.56,.075,2.42,glass)
  for(const x of [.65,1.95,3.22])shop(x*s,-1.53,1.4,.084,.11,2.74,frame)
  for(const h of [.29,1.34,2.3])shop(s*1.94,-1.5,h,2.55,.09,.04,silver)
  for(const h of [.83,1.84])for(let i=0;i<6;i++){
   const x=s*(.88+.417*i),col=[0xd15033,white,0x1e2529,0xe29d3d,0x59988f,0x802d32][(i+(s>0?2:0)+(h>1?1:0))%6]
   shop(x,-1.44,h,.204,.043,.6,col)
   for(const k of [-1,1]){
    add(new T.CylinderGeometry(.102,.102,.042,16).rotateX(Math.PI/2),x-4.7,21.78,World.H1+h+k*.299,col)
    shop(x,-1.47,h+k*.201,.061,.02,.036,trim)
   }
   shop(x,-1.47,h,.198,.016,.075,i%2?lime:black,.24)
  }
 }
 shop(0,-1.5,1.35,1.22,.04,2.4,0x283941)
 shop(.48,-1.56,1.22,.041,.08,.56,white)
 shop(0,-1.66,2.61,6.76,.39,.45,black)
 shop(0,-1.63,2.38,6.65,.17,.025,white)
 const letters={P:[30,17,17,30,16,16,16],T:[31,4,4,4,4,4,4],G:[15,16,16,23,17,17,15],S:[15,16,16,14,1,1,30],K:[17,18,20,24,20,18,17],A:[14,17,17,31,17,17,17],E:[31,16,16,30,16,16,31],H:[17,17,17,31,17,17,17],O:[14,17,17,17,17,17,14]}
 ;[...'PTG SKATESHOP'].forEach((a,i)=>letters[a]?.forEach((row,j)=>{for(let k=0;k<5;k++)if(row&(16>>k))shop((i-6)*.28+(k-2)*.04,-1.87,2.61+(.041*(3-j)),.041,.032,.042,i<3?lime:white)}))
 // wiata od strony jezdni
 const bus=(x,y,h,w,d,z,c)=>box(x-44.94,y+5.6,h+.012,w,d,z,c)
 bus(0,0,2.5,1.84,4.7,.105,trim)
 bus(-.85,0,2.39,.105,4.68,.17,0x993929)
 for(const s of [-1,1]){
  for(const x of [-.61,.7])bus(x,s*2.15,1.23,.091,.092,2.46,frame)
  for(const h of [.2,1.28,2.3])bus(.04,s*2.15,h,1.28,.05,.05,silver)
  bus(.68,.75*s,1.22,.066,.059,2.43,trim)
  bus(.23,s*.88,.245,.07,.45,.43,frame)
 }
 for(const h of [.2,1.23,1.32,2.27])bus(.68,0,h,.046,4.29,.047,trim)
 for(let i=0;i<4;i++)bus(.05+i*.117,0,.49,.108,2.38,.082,wood)
 for(const h of [.75,.89])bus(.52,0,h,.055,2.38,.121,wood)
 bus(.62,1.46,1.41,.093,.88,1.42,frame);bus(.56,1.46,1.41,.04,.79,1.32,white)
 for(let i=0;i<12;i++)bus(.535,1.46,1.94-i*.09,.02,.66,.027,i%4?trim:0x912222)
 bus(-.33,-2.67,1.5,.071,.071,3,silver)
 for(const [x,w,h,c] of [[0,.66,.66,0x184b9b],[.01,.54,.52,white],[.024,.46,.22,frame]])bus(-.33,-2.67+x,2.86,w,.06,h,c)
 for(let i=0;i<4;i++)bus(-.488+i*.103,-2.628,2.9,.079,.04,.081,white)
 for(const s of [-1,1])bus(-.33+s*.14,-2.627,2.74,.073,.04,.064,frame)
 const g=new T.BufferGeometry()
 for(const [key,arr] of [['position',pos],['normal',nrm],['color',rgb]])g.setAttribute(key,new T.Float32BufferAttribute(arr,3))
 g.setIndex(idx)
 const m=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.13}));m.castShadow=m.receiveShadow=true;scene.add(m)
}
