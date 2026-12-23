import os;O=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','out','')
from PIL import Image;import sys
fs=sys.argv[2:];w=640;h=361;c=3
s=Image.new('RGB',(c*w,h*((len(fs)+c-1)//c)))
for i,f in enumerate(fs): s.paste(Image.open(O+f+'.jpg').resize((w,h)),(i%c*w,i//c*h))
s.save(O+sys.argv[1]+'.jpg',quality=85)
