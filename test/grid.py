import os;O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','out','')
import sys
from PIL import Image
o,c,*L=sys.argv[1:]; c=int(c); I=[Image.open(O+f'{n}.jpg') for n in L]; w=1600//c; h=int(w*I[0].height/I[0].width); s=Image.new('RGB',(1600,h*((len(I)+c-1)//c)))
for i,m in enumerate(I): s.paste(m.resize((w,h)),(i%c*w,i//c*h))
s.save(O+f'{o}.jpg')
