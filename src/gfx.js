// Obraz: wspólne materiały ze skanów, cień całego placu, odbicia w kamieniu, postprodukcja.
const Gfx = (() => {
  const SUN=new THREE.Vector3(-.42,.43,.74).normalize(), SUNC=new THREE.Color(1,.80,.56);
  const U={uStain:{value:null},uDet:{value:null},uFar:{value:null},uFarM:{value:new THREE.Matrix4()},uFarOn:{value:0},uRefl:{value:null},uReflM:{value:new THREE.Matrix4()},uReflOn:{value:0},uSun:{value:SUN},uTime:{value:0},uPlate:{value:null},uCell:{value:null}};
  const PARS=`varying vec3 vWp; uniform sampler2D uStain,uFar,uRefl,uDet; uniform mat4 uFarM,uReflM; uniform float uFarOn,uReflOn,uTime; uniform vec3 uSun;
  float farD(vec4 v){ return dot(v,vec4(1./16777216.,1./65536.,1./256.,1.)*(255./256.)); }
  float farShadow(vec3 p){ if(uFarOn<.5)return 1.; vec4 c=uFarM*vec4(p,1.); if(c.x<.002||c.y<.002||c.x>.998||c.y>.998||c.z>1.)return 1.; float s=0.,z=c.z-.0011; vec2 t=vec2(1./float(textureSize(uFar,0).x)); vec2 b=fract(c.xy/t-.5), o=(floor(c.xy/t-.5)+.5)*t; float g[16]; for(int j=0;j<4;j++)for(int i=0;i<4;i++)g[j*4+i]=step(z,farD(texture2D(uFar,o+vec2(float(i-1),float(j-1))*t))); for(int j=0;j<3;j++)for(int i=0;i<3;i++)s+=mix(mix(g[j*4+i],g[j*4+i+1],b.x),mix(g[j*4+i+4],g[j*4+i+5],b.x),b.y); return s/9.; }\n`;
  const lf=()=>THREE.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );','getDirectionalLightInfo( directionalLight, directLight ); directLight.color*=farSh;');
  // Płyty kamienne: ziarno z tekstury, podział na płyty, fugi, odcienie i zabrudzenia liczone w shaderze.
  // Cały plac, zjazdy i taras: te same płyty z grubego granitu co przy pomniku, 125 x 103 cm, co 10 na 11 płyt szeroka dylatacja wypełniona gumą.
  const SLAB=`uniform sampler2D uPlate,uCell; vec2 flUv,flDx,flDy; float flJ,flDirt;
  float h1_(vec2 p){ p=fract(p*vec2(.1031,.1030)+.013); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.13); }
  float cov_(float d,float hw,float fw){ return max(0.,min(d+fw*.5,hw)-max(d-fw*.5,-hw))/fw; }   // jaką część piksela zajmuje fuga
  float rim_(vec2 p,vec2 s,vec2 fw,float hw){ vec2 q=abs(fract(p/s+.5)-.5)*s; return 1.-(1.-cov_(q.x,hw,fw.x))*(1.-cov_(q.y,hw,fw.y)); }\n`;
  const slab=k=>`
    vec2 fp=${k==='wall'?'vMapUv':'vec2(vWp.x,-vWp.z)'}; vec2 fw=max(fwidth(${k==='wall'?'vMapUv':'vec2(vWp.x,-vWp.z)'}),vec2(1e-5)); vec2 org,sz;
    ${k==='wall'?'org=vec2(.62*mod(floor(fp.y/1.2),2.),0.); sz=vec2(1.24,1.2);':'org=vec2(-3.55,-2.1); sz=vec2(1.25,1.027);'}
    vec2 rel=fp-org, id=floor(rel/sz); float hA=h1_(id+31.7),hB=h1_(id.yx+28.),hC=h1_(id*1.7+3.);
    flUv=fp/1.2+vec2(hA,hB)*7.; flDx=dFdx(fp)/1.2; flDy=dFdy(fp)/1.2;
    vec3 st=textureGrad(uPlate,flUv,flDx,flDy).rgb; st*=1.+(hA-.5)*.13; st*=mix(vec3(1.),vec3(1.05,1.,.93),step(.86,hC)*.8); st*=mix(vec3(1.),vec3(.96,1.,1.05),step(hC,.2)*.7);
    ${k==='plaza'?`if(fp.x<-3.55){ vec2 mid=org+(id+.5)*sz; st=mix(st,st*vec3(1.22,1.18,1.12),texture2D(uCell,(floor(vec2(mid.x+.55,12.2-mid.y)/vec2(1.,.75))+vec2(40.5,16.5))/vec2(64.,96.)).r); }   // wymienione, jaśniejsze płyty
    if(fp.x>-1.7&&fp.x<-.45&&fp.y>1.42&&fp.y<2.45)st*=vec3(.80,.68,.56);`:''}
    float j=rim_(rel,sz,fw,.0035), halo=rim_(rel,sz,max(fw,vec2(.03)),.016);
    ${k==='wall'?'':'float wd=rim_(fp-vec2(-2.3,-2.1),vec2(12.5,11.297),fw,.014);'}
    vec3 wa=textureLod(uStain,fp*.043,2.).rgb, wb=texture2D(uStain,fp.yx*.171+.37).rgb; flDirt=clamp((wa.r-.5)*1.5+(wb.r-.5)*.9,-1.,1.);
    st*=1.-halo*(.16+.22*max(0.,flDirt)); st=mix(st,st*vec3(1.05,1.0,.86),halo*step(.78,hB)*.7);
    // jasne smugi, ciemne plamki gumy i zacieki
    st=mix(st,vec3(.44,.45,.46),smoothstep(.10,.42,-flDirt)*.14); { vec2 g=floor(fp/.55),c=(g+.2+.6*vec2(h1_(g+2.),h1_(g.yx+5.)))*.55; float r=.006+.014*h1_(g+9.); float gum=(1.-smoothstep(r*.75,r*1.15+max(fw.x,fw.y),length((fp-c)*vec2(1.,1.25))))*step(.45,h1_(g+4.)); st*=1.-gum*.42*r*r/(r*r+fw.x*fw.y*.3); }
    vec3 jc=vec3(.022,.021,.020); ${k==='wall'?'':'jc=mix(jc,vec3(.030,.031,.034)*(1.+(wb.g-.5)*3.),wd); j=max(j,wd);'} flJ=j; diffuseColor.rgb*=mix(st,jc,j*${k==='wall'?'.86':'.93'});`;
  // o: bounce (światło odbite od placu), floor (podział na płyty), stain (siła plam), pack (normalna w RG, szorstkość w B), refl, leaf, wind, drip
  function patch(m,o={}){
    if(m.userData.p) return m; m.userData.p=1; const old=m.onBeforeCompile;
    m.onBeforeCompile=(s,r)=>{ old&&old.call(m,s,r); Object.assign(s.uniforms,U);
      s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWp; uniform float uTime;'+(o.leaf?'\nattribute vec3 cn;':'')+(o.sh?'\nattribute float sh;varying float vSh;':'')).replace('#include <begin_vertex>','#include <begin_vertex>'+(o.wind?`\n{ float ph=0.; vec3 q=position;\n#ifdef USE_INSTANCING\n ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.9;\n#endif\n float k=${o.wind}; transformed.x+=k*(sin(uTime*1.3+ph+q.y*.35)*.6+sin(uTime*3.7+q.x*1.7+ph)*.25); transformed.z+=k*(cos(uTime*1.1+ph*1.3+q.y*.3)*.5+sin(uTime*4.1+q.z*1.9)*.22); }`:'')).replace('#include <project_vertex>',`#include <project_vertex>\n${o.sh?'vSh=sh;':''}{ vec4 wq=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n wq=instanceMatrix*wq;\n#endif\n vWp=(modelMatrix*wq).xyz; }`);
      if(o.leaf) s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n objectNormal=cn;');
      let f=s.fragmentShader.replace('#include <common>','#include <common>\n'+(o.sh?'varying float vSh;\n':'')+PARS).replace('#include <lights_fragment_begin>',`float farSh=farShadow(vWp+inverseTransformDirection(normal,viewMatrix)*.06)${o.sh?'*vSh':''};\n`+lf());
      if(o.stain) f=f.replace('#include <map_fragment>',`#include <map_fragment>
        vec3 wn_=normalize(cross(dFdx(vWp),dFdy(vWp))); vec2 su=abs(wn_.y)>.55?vWp.xz:vec2(vWp.x+vWp.z,vWp.y*1.0); vec3 st1=texture2D(uStain,su*.043).rgb, st2=texture2D(uStain,su.yx*.171+.37).rgb;
        vec3 dt_=texture2D(uDet,su*1.07).rgb/max(textureLod(uDet,vec2(.5),11.).rgb,vec3(.02)); diffuseColor.rgb*=mix(vec3(1.),vec3(dot(dt_,vec3(.3333))),${o.det??.75});
        float stn=(st1.r-.5)*1.1+(st2.r-.5)*.7+(st2.g-.5)*.55; diffuseColor.rgb*=clamp(1.+stn*${(+o.stain).toFixed(3)},.35,1.5); diffuseColor.rgb*=mix(vec3(1.),vec3(1.03,1.,.94),clamp(-stn*2.,0.,1.));`);
      if(o.floor) f=f.replace('#include <map_fragment>',slab(o.floor)).replace('void main() {',SLAB+'void main() {');
      if(o.pack) f=f.replace('#include <roughnessmap_fragment>',`vec3 nrT=texture2D(normalMap,vNormalMapUv).xyz; float roughnessFactor=clamp(roughness*nrT.b*1.0${o.stain?'-(st1.g-.5)*.30-(st2.r-.5)*.16':''},.08,1.);`).replace('#include <normal_fragment_maps>',THREE.ShaderChunk.normal_fragment_maps.replace(/vec3 mapN = texture2D\( normalMap, vNormalMapUv \)\.xyz \* 2\.0 - 1\.0;/,'vec3 mapN; mapN.xy=nrT.xy*2.-1.; mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));'));
      if(o.floor) f=f.replace('texture2D(normalMap,vNormalMapUv).xyz','textureGrad(normalMap,flUv,flDx,flDy).xyz').replace('float roughnessFactor=clamp(','float roughnessFactor=flJ*.45+clamp(').replace('sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));','sqrt(max(0.,1.-dot(mapN.xy,mapN.xy))); mapN.xy*=1.-flJ;');
      if(o.refl) f=f.replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
        if(uReflOn>.5&&abs(vWp.y)<.05){ vec4 rq=uReflM*vec4(vWp,1.); vec2 ru=rq.xy/rq.w; vec3 rn=inverseTransformDirection(normal,viewMatrix); ru+=rn.xz*.05; float rl=material.roughness*5.2; float rj=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.283; vec2 rd=vec2(cos(rj),sin(rj))*exp2(rl)*.6/vec2(textureSize(uRefl,0)); vec3 rc=textureLod(uRefl,ru+rd,rl).rgb+textureLod(uRefl,ru-rd,rl).rgb+textureLod(uRefl,ru+rd.yx*vec2(1,-1),rl).rgb+textureLod(uRefl,ru+rd.yx*vec2(-1,1),rl).rgb; radiance=rc*.25; }`);
      // światło słońca odbite od jasnych płyt: boki murków po stronie cienia nie są czarne
      if(o.bounce) f=f.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{ float up=inverseTransformDirection(normal,viewMatrix).y; reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.55,1.38,1.12)*(.5-.5*up)*RECIPROCAL_PI*'+(+o.bounce).toFixed(2)+'; }');
      if(o.leaf) f=f.replace('#include <normal_fragment_begin>','float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{ vec3 sv=(viewMatrix*vec4(uSun,0.)).xyz; float bk=pow(max(0.,dot(normalize(vViewPosition),-sv)),2.)*.55+.22; reflectedLight.directDiffuse+=diffuseColor.rgb*diffuseColor.rgb*directLight.color*bk*RECIPROCAL_PI*1.0; }');
      // mgła rozświetlona od strony słońca
      f=f.replace('#include <fog_fragment>',`#ifdef USE_FOG\n { float fd=vFogDepth; float ff=1.-exp(-pow(fd*fogDensity,1.35)); vec3 vd=normalize(vWp-cameraPosition); float sg=pow(max(dot(vd,uSun),0.),5.); gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,vec3(2.0,1.45,.95),sg*.75),ff*clamp(1.-vWp.y*.006,.35,1.)); }\n#endif\n gl_FragColor.rgb=min(max(gl_FragColor.rgb,vec3(0.)),vec3(40.));`);
      f=f.replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>\n { vec3 na=dFdx(normal),nb=dFdy(normal); float nk=min(.45*(dot(na,na)+dot(nb,nb)),.16); material.roughness=sqrt(min(1.,material.roughness*material.roughness+nk)); }`);
      s.fragmentShader=f; m.userData.shader=s; };
    m.customProgramCacheKey=()=>JSON.stringify(o)+(m.userData.k||''); return m; }
  const std=(n,o={},p={})=>patch(new THREE.MeshStandardMaterial(Object.assign({map:Assets.tex(n+'_c',true),normalMap:Assets.tex(n+'_n'),roughness:1},o)),Object.assign({pack:1,stain:.55},p));

  // niebo: panorama ze zdjęcia, słońce ustawione zgodnie ze światłem
  const SOFF=205.664/360-Math.atan2(SUN.z,SUN.x)/(2*Math.PI);
  function dome(tex,h,gain,pw,floor){ return new THREE.Mesh(new THREE.SphereGeometry(500,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{t:{value:tex},s:{value:SUN}},vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 d;uniform sampler2D t;uniform vec3 s;void main(){vec3 n=normalize(d);float u=atan(n.z,n.x)/6.2831853+${SOFF.toFixed(6)};float v=acos(clamp(n.y,-1.,1.))/3.14159265;vec3 c=textureGrad(t,vec2(u,1.-min(v,${(h-.004).toFixed(4)})/${h.toFixed(4)}),vec2(0),vec2(0)).rgb;c=pow(c,vec3(${pw.toFixed(2)}))*${gain.toFixed(2)};${floor?'if(n.y<0.)c=vec3(.50,.44,.36);':''}float k=max(dot(n,s),0.);c+=vec3(1.,.74,.42)*(pow(k,24.)*.55+pow(k,220.)*2.2+pow(k,3500.)*30.)*${floor?'.35':'1.'};gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}`})); }
  let R,scene,cam,Q='high',W=1,H=1,sky,sun,rt,out,n8,bloom,fin,reflRT,reflCam,noRefl=[];
  function initSky(sc){ scene=sc; const t=Assets.tex('sky',false); t.wrapT=THREE.ClampToEdgeWrapping; sky=dome(t,560/1024,3.7,2.4,false); sky.renderOrder=-1; sky.userData.dyn=1; sky.frustumCulled=false; scene.add(sky);
    const e=Assets.half('env'), d=new Uint16Array(128*64*4), one=THREE.DataUtils.toHalfFloat(1); for(let i=0;i<128*64;i++){ const j=(63-(i/128|0))*128+i%128; d[i*4]=e[j*3];d[i*4+1]=e[j*3+1];d[i*4+2]=e[j*3+2];d[i*4+3]=one; } const et=new THREE.DataTexture(d,128,64,THREE.RGBAFormat,THREE.HalfFloatType); et.wrapS=THREE.RepeatWrapping;et.minFilter=et.magFilter=THREE.LinearFilter;et.needsUpdate=true;
    const es=new THREE.Scene(); es.add(dome(et,1,.80,1,true)); const tm=R.toneMapping; R.toneMapping=THREE.NoToneMapping; scene.environment=new THREE.PMREMGenerator(R).fromScene(es,.015,.1,1000).texture; R.toneMapping=tm; scene.fog=new THREE.FogExp2(new THREE.Color(.80,.86,.97),.0036); }
  // cień drzew, bloków i pomnika na całym placu, liczony raz
  function bakeFar(size){ const l=new THREE.DirectionalLight(0xffffff,1),c=l.shadow.camera; l.castShadow=true; l.shadow.mapSize.set(size,size); c.left=-62;c.right=62;c.bottom=-52;c.top=52;c.near=5;c.far=330; const C=new THREE.Vector3(-8,0,12); l.target.position.copy(C); l.position.copy(C).addScaledVector(SUN,170); scene.add(l,l.target); const s0=sun.castShadow,t0=R.shadowMap.type; sun.castShadow=false; const dyn=[]; scene.traverse(o=>{ if(o.userData.dyn&&o.visible){dyn.push(o);o.visible=false;} }); const mini=new THREE.WebGLRenderTarget(8,8); R.shadowMap.type=THREE.PCFShadowMap; const pc=new THREE.PerspectiveCamera(20,1,.1,1); pc.position.set(0,400,0); R.setRenderTarget(mini); R.render(scene,pc); R.setRenderTarget(null); U.uFar.value=l.shadow.map.texture; U.uFarM.value.copy(l.shadow.matrix); U.uFarOn.value=1; scene.remove(l,l.target); sun.castShadow=s0; R.shadowMap.type=t0; dyn.forEach(o=>o.visible=true); mini.dispose(); }
  const FIN=`varying vec2 vUv; uniform sampler2D t; uniform float uT,uE,uV; uniform vec2 uR;
    vec3 aces(vec3 c){ mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c=a*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.4329510)+.238081); return clamp(b*c,0.,1.); }
    void main(){ vec2 p=vUv-.5; float r2=dot(p,p); vec2 q=.5+p*(1.-.035*uV*(.5-r2)); vec2 ca=p*r2*.0035*uV; vec3 c=vec3(texture2D(t,q-ca).r,texture2D(t,q).g,texture2D(t,q+ca).b);
      vec2 px=1./uR; vec3 bl=(texture2D(t,q+vec2(px.x,0)).rgb+texture2D(t,q-vec2(px.x,0)).rgb+texture2D(t,q+vec2(0,px.y)).rgb+texture2D(t,q-vec2(0,px.y)).rgb)*.25; c=max(vec3(0),c+clamp(c-bl,-.25,.25)*.24);
      c*=uE*(1.-r2*.55*uV); c=aces(c); float l=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(l),c,.90); c=mix(c,c*c*(3.-2.*c),.18); c+=mix(vec3(-.004,.002,.010),vec3(.012,.004,-.010),smoothstep(.1,.8,l)); c=max(c,0.);
      c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c)); float g=fract(sin(dot(gl_FragCoord.xy+uT*61.,vec2(12.9898,78.233)))*43758.5453); c+=(g-.5)*.010*(1.-l*.6); gl_FragColor=vec4(c,1.); }`;
  // wygładzanie w czasie: każda klatka jest łączona z poprzednią, więc liście, krawędzie i odblaski nie migoczą
  const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const TAA=`varying vec2 vUv; uniform sampler2D t,h; uniform highp sampler2D d; uniform mat4 iVP,cVP,pVP; uniform vec2 uR; uniform float uReset; uniform vec4 uSk; uniform vec3 uSkD;
    vec3 enc(vec3 c){ c=min(max(c,vec3(0.)),vec3(40.)); c/=1.+max(c.r,max(c.g,c.b)); return vec3(dot(c,vec3(.25,.5,.25)),dot(c,vec3(.5,0.,-.5)),dot(c,vec3(-.25,.5,-.25))); }
    vec3 dec(vec3 y){ float q=y.x-y.z; vec3 c=max(vec3(q+y.y,y.x+y.z,q-y.y),vec3(0.)); return c/max(1.-max(c.r,max(c.g,c.b)),.02); }
    vec3 hist(vec2 uv){ vec2 s=uv*uR,a=floor(s-.5)+.5,f=s-a; vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,o=w2/w; vec2 p0=(a-1.)/uR,p1=(a+o)/uR,p3=(a+2.)/uR; float k=w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y;
      vec3 c=enc(texture2D(h,vec2(p1.x,p0.y)).rgb)*(w.x*w0.y)+enc(texture2D(h,vec2(p0.x,p1.y)).rgb)*(w0.x*w.y)+enc(texture2D(h,p1).rgb)*(w.x*w.y)+enc(texture2D(h,vec2(p3.x,p1.y)).rgb)*(w3.x*w.y)+enc(texture2D(h,vec2(p1.x,p3.y)).rgb)*(w.x*w3.y); return c/k; }
    void main(){ vec2 px=1./uR; float z=1.; vec2 q=vUv; vec3 c=enc(texture2D(t,vUv).rgb),m=vec3(0.),v=vec3(0.);
      for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ vec2 u=vUv+vec2(float(i),float(j))*px; vec3 n=enc(texture2D(t,u).rgb); m+=n; v+=n*n; float e=texture2D(d,u).r; if(e<z){z=e;q=u;} }
      m/=9.; v=sqrt(max(v/9.-m*m,vec3(0.)));
      vec4 w=iVP*vec4(vec3(q,z)*2.-1.,1.); w/=w.w; vec4 a=cVP*w; vec3 p=w.xyz; vec3 s=p-uSk.xyz; if(dot(s.xz,s.xz)<uSk.w*uSk.w&&abs(s.y)<1.25)p-=uSkD; vec4 b=pVP*vec4(p,1.);
      vec2 mv=(b.xy/b.w-a.xy/a.w)*.5, u=vUv+mv; float k=mix(.09,.22,clamp(length(mv*uR)*.06,0.,1.)); if(uReset>.5||b.w<=0.||u.x<0.||u.y<0.||u.x>1.||u.y>1.)k=1.;
      vec3 o=c; if(k<1.){ vec3 g=hist(u); vec3 r=v*1.35+.002, dl=(g-m)/r; float x=max(abs(dl.x),max(abs(dl.y),abs(dl.z))); if(x>1.)g=m+(g-m)/x; o=mix(g,c,k); }
      gl_FragColor=vec4(dec(o),1.); }`;
  const CPY='varying vec2 vUv;uniform sampler2D t;void main(){gl_FragColor=vec4(min(max(texture2D(t,vUv).rgb,vec3(0.)),vec3(40.)),1.);}';
  let hA,hB,taa,cpy,reset=1,fr=0,RS=1; const cVP=new THREE.Matrix4(),pVP=new THREE.Matrix4(),sk=new THREE.Vector3(0,-99,0),skP=new THREE.Vector3(0,-99,0);
  const quad=(fs,u)=>new GFX.FullScreenQuad(new THREE.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:fs,depthTest:false,depthWrite:false,toneMapped:false}));
  const hal=(i,b)=>{let f=1,r=0;while(i>0){f/=b;r+=f*(i%b);i=Math.floor(i/b);}return r;};
  const EXPO=.78;
  function init(r,sc,s,q){ R=r; sun=s; Q=q; }
  function quality(q){ Q=q; [rt,out,reflRT,hA,hB].forEach(x=>x&&x.dispose()); rt=out=reflRT=hA=hB=null; reset=1; if(q!=='low'&&!taa){ const N=()=>({value:null}); taa=quad(TAA,{t:N(),h:N(),d:N(),iVP:{value:new THREE.Matrix4()},cVP:{value:cVP},pVP:{value:pVP},uR:{value:new THREE.Vector2()},uReset:{value:1},uSk:{value:new THREE.Vector4()},uSkD:{value:new THREE.Vector3()}}); cpy=quad(CPY,{t:N()}); } if(n8)n8.dispose&&n8.dispose(); if(bloom)bloom.dispose(); n8=bloom=null; U.uReflOn.value=0; R.toneMapping=q==='low'?THREE.ACESFilmicToneMapping:THREE.NoToneMapping; R.toneMappingExposure=EXPO*.66; if(q!=='low'&&!fin) fin=new GFX.FullScreenQuad(new THREE.ShaderMaterial({uniforms:{t:{value:null},uT:{value:0},uE:{value:EXPO},uV:{value:1},uR:{value:new THREE.Vector2()}},vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FIN,depthTest:false,depthWrite:false})); W=H=0; }
  function setup(w,h){ W=w;H=h; reset=1; [rt,out,reflRT,hA,hB].forEach(x=>x&&x.dispose()); if(n8){n8.beautyRenderTarget=null;} if(bloom)bloom.dispose();
    const o={type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter}; rt=new THREE.WebGLRenderTarget(w,h,{...o,samples:4}); rt.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType); out=new THREE.WebGLRenderTarget(w,h,{...o,depthBuffer:false}); hA=new THREE.WebGLRenderTarget(w,h,{...o,depthBuffer:false}); hB=new THREE.WebGLRenderTarget(w,h,{...o,depthBuffer:false});
    n8=new GFX.N8AOPass(scene,cam,w,h); n8.beautyRenderTarget.dispose(); n8.beautyRenderTarget=rt; n8.autoDetectTransparency=false; Object.assign(n8.configuration,{autoRenderBeauty:false,gammaCorrection:false,aoRadius:1.1,distanceFalloff:.7,intensity:2.6,aoSamples:Q==='high'?14:8,denoiseSamples:Q==='high'?8:4,denoiseRadius:8,color:new THREE.Color(.03,.03,.05)}); n8.renderToScreen=false;
    bloom=new GFX.UnrealBloomPass(new THREE.Vector2(w/2,h/2),.16,.55,1.35); if(Q==='high'){ reflRT=new THREE.WebGLRenderTarget(Math.max(64,w>>1),Math.max(64,h>>1),{type:THREE.HalfFloatType,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true}); reflCam=new THREE.PerspectiveCamera(); U.uRefl.value=reflRT.texture; } }
  const _v=new THREE.Vector3(),_p=new THREE.Vector4(),_q=new THREE.Vector4(),_pl=new THREE.Plane(),flip=new THREE.Matrix4().makeScale(1,-1,1);
  function reflect(){ // odbicie w płytach głównego poziomu (y=0)
    if(cam.position.y<.05)return; reflCam.matrixAutoUpdate=false; reflCam.matrixWorldAutoUpdate=false; cam.updateMatrixWorld(); reflCam.matrixWorld.copy(flip).multiply(cam.matrixWorld).multiply(flip); reflCam.matrixWorldInverse.copy(reflCam.matrixWorld).invert(); reflCam.projectionMatrix.copy(cam.projectionMatrix); reflCam.near=cam.near;reflCam.far=cam.far;
    U.uReflM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(reflCam.projectionMatrix).multiply(reflCam.matrixWorldInverse);
    _pl.setFromNormalAndCoplanarPoint(_v.set(0,1,0),new THREE.Vector3(0,.004,0)).applyMatrix4(reflCam.matrixWorldInverse); _p.set(_pl.normal.x,_pl.normal.y,_pl.normal.z,_pl.constant); const m=reflCam.projectionMatrix,e=m.elements; _q.set((Math.sign(_p.x)+e[8])/e[0],(Math.sign(_p.y)+e[9])/e[5],-1,(1+e[10])/e[14]); _p.multiplyScalar(2/_p.dot(_q)); e[2]=_p.x;e[6]=_p.y;e[10]=_p.z+1;e[14]=_p.w; reflCam.projectionMatrixInverse.copy(m).invert();
    const v=noRefl.filter(o=>o.visible); v.forEach(o=>o.visible=false); const a=R.shadowMap.autoUpdate; R.shadowMap.autoUpdate=false; U.uReflOn.value=0; U.uRefl.value=null; R.setRenderTarget(reflRT); R.clear(); R.render(scene,reflCam); R.shadowMap.autoUpdate=a; v.forEach(o=>o.visible=true); U.uRefl.value=reflRT.texture; U.uReflOn.value=1; }
  const sz=new THREE.Vector2();
  function render(c,t){ cam=c; sky.position.copy(c.position); U.uTime.value=t||0; if(Q==='low'){ R.setRenderTarget(null); R.render(scene,c); return; }
    R.getDrawingBufferSize(sz); const w=Math.round(sz.x*RS),h=Math.round(sz.y*RS); if(w!==W||h!==H)setup(w,h); if(n8.camera!==c)n8.camera=c; c.updateMatrixWorld(); if(Q==='high')reflect();
    // przesunięcie kamery o ułamek piksela, co klatkę inne
    cVP.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse); const e=c.projectionMatrix.elements,e8=e[8],e9=e[9]; fr=fr%8+1; e[8]+=(hal(fr,2)-.5)*2/w; e[9]+=(hal(fr,3)-.5)*2/h; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    R.setRenderTarget(rt); R.clear(); R.render(scene,c); n8.render(R,out,rt,0,false);
    { const u=taa.material.uniforms; if(reset)pVP.copy(cVP); u.t.value=out.texture;u.h.value=hA.texture;u.d.value=rt.depthTexture;u.iVP.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse).invert();u.uR.value.set(w,h);u.uReset.value=reset;u.uSk.value.set(sk.x,sk.y,sk.z,1.05);u.uSkD.value.subVectors(sk,skP); if(u.uSkD.value.lengthSq()>1)u.uSkD.value.set(0,0,0); skP.copy(sk); R.setRenderTarget(hB); taa.render(R); [hA,hB]=[hB,hA]; reset=0; pVP.copy(cVP); cpy.material.uniforms.t.value=hA.texture; R.setRenderTarget(out); cpy.render(R); }
    e[8]=e8;e[9]=e9; c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    bloom.render(R,null,out,0,false); const u=fin.material.uniforms; u.t.value=out.texture; u.uT.value=(t||0)%7; u.uR.value.set(w,h); R.setRenderTarget(null); fin.render(R); }
  return {SUN,SUNC,U,patch,std,initSky,bakeFar,init,quality,render,noRefl,get q(){return Q;},setR(r){R=r;},EXPO,sk,scale(k){RS=k;},cut(){reset=1;}};
})();
