import os,sys
r=os.path.dirname(os.path.abspath(__file__)); s=lambda p:open(os.path.join(r,p),encoding='utf-8').read()
h=s('src/index.src.html'); js=['world.js','bus.js','physics.js','tricks.js','pad.js','body.js','board.js','deck.js','assets.js','gfx.js','skater.js','scene.js','audio.js','main.js']; os.makedirs(r+'/dist/web',exist_ok=True)
import base64
def assets():
    o=[]
    for f in sorted(os.listdir(r+'/assets')):
        n,e=f.rsplit('.',1); b=base64.b64encode(open(r+'/assets/'+f,'rb').read()).decode()
        if e in('jpg','webp','bin','mp3'): o.append(f'{n}:"'+('' if e in('bin','mp3') else 'data:image/'+('jpeg' if e=='jpg' else e)+';base64,')+b+'"')
    return '<script>\nconst ASSETS={'+',\n'.join(o)+'};</script>\n<script>'+s('lib/gfx.js').replace('</script','<\\/script')+'</script>\n'
body=assets()+'\n'.join('<script>\n'+s('src/'+j).replace('</script','<\\/script')+'</script>' for j in js)
# jeden plik: przeglądarka nie zmiesza starych i nowych skryptów z pamięci podręcznej
for p in('/dist/web/index.html','/dist/ptg-skate.html'): open(r+p,'w').write(h.replace('<!--SCRIPTS-->',body))
print(len(body)//1024,'KB')
