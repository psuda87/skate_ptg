#!/bin/sh
# sheet.sh plik.jpg obraz1 obraz2 ... : zestawienie po 2 w rzędzie
cd "$(dirname "$0")/../out"; python3 -c "
from PIL import Image
import sys
o,*n=sys.argv[1:]
s=Image.new('RGB',(1920,540*((len(n)+1)//2)))
for i,x in enumerate(n): s.paste(Image.open(x+'.jpg').convert('RGB').resize((960,540),3),(i%2*960,i//2*540))
s.save(o,quality=88)" "$@"
