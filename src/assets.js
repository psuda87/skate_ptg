// Wczytywanie obrazów zaszytych w stronie (ASSETS tworzy build.py z katalogu assets/).
const Assets = (() => {
  const img={}, T={};
  // telefon: obrazy najwyżej 1024 px, żeby starczyło pamięci
  const small=/[?&#]q=low/.test(location.href)||(matchMedia('(pointer:coarse)').matches&&!/[?&#]q=/.test(location.href));
  const shrink=i=>{ const k=1024/Math.max(i.width,i.height),c=document.createElement('canvas'); c.width=i.width*k|0;c.height=i.height*k|0; const x=c.getContext('2d'); x.imageSmoothingQuality='high'; x.drawImage(i,0,0,c.width,c.height); return c; };
  async function load(step){ const k=Object.keys(ASSETS).filter(n=>/^data:image/.test(ASSETS[n])); let n=0; await Promise.all(k.map(async q=>{ const i=new Image(); i.src=ASSETS[q]; try{ await i.decode(); }catch(e){ await new Promise(r=>{ if(i.complete)r(); else i.onload=i.onerror=r; }); } img[q]=small&&Math.max(i.width,i.height)>1024&&q!=='sky'?shrink(i):i; ASSETS[q]=null; step&&step(++n/k.length); })); }
  function tex(n,srgb,rep=true){ const id=n+(rep?'':'!'); if(T[id])return T[id]; const t=new THREE.Texture(img[n]); if(srgb)t.colorSpace=THREE.SRGBColorSpace; if(rep)t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=small?4:8; t.needsUpdate=true; return T[id]=t; }
  function half(n){ const b=Uint8Array.from(atob(ASSETS[n]),c=>c.charCodeAt(0)); return new Uint16Array(b.buffer); }
  return {load,tex,img,half};
})();
