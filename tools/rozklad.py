#!/usr/bin/env python3
# Rozkład jazdy z przystanku Osiedle Paderewskiego Pomnik do src/bus.js.
# Źródło: strony rj.transportgzm.pl/v2/rozklady/przystanek/RRRRMMDD/stop/ID/c/ (ID 2178 = stanowisko 2, 2177 = stanowisko 1),
# zapisane wcześniej jako ID-RRRRMMDD.html. Użycie: python3 tools/rozklad.py katalog_ze_stronami RRRR-MM-DD(dzień pobrania)
import re,glob,html,json,sys,os,datetime
src,stan=sys.argv[1:3]; STOPS={'2178':'2','2177':'1'}; data={'1':{},'2':{}}
def rows(t):
    i=t.find('id="current"'); o=[]
    if i<0: return o
    for r in re.findall(r'<tr class="[^"]*">(.*?)</tr>',t[i:],re.S):
        c=[html.unescape(re.sub(r'\s+',' ',re.sub(r'<[^>]+>','',x))).strip() for x in re.findall(r'<td[^>]*>(.*?)</td>',r,re.S)]
        assert re.fullmatch(r'\d{1,2}:\d\d',c[1]) and re.fullmatch(r'\w{1,5}',c[2]),c
        o.append((c[1],c[2],c[3].replace('Kierunek: ','')))
    return o
for f in sorted(glob.glob(src+'/*.html')):
    s,d=re.search(r'(\d+)-(\d{8})\.html$',f).groups(); g={}
    for t,l,k in rows(open(f,encoding='utf-8').read()): g.setdefault((l,k),[]).append(t)
    data[STOPS[s]][f'{d[:4]}-{d[4:6]}-{d[6:]}']=[[l,k,' '.join(v)] for (l,k),v in g.items()]
days=sorted(data['2']); types={}; use={}
for d in days:
    a=[sorted(data[s][d]) for s in('2','1')]
    if not a[0]: use[d]=None; continue      # dzień bez opublikowanego rozkładu
    use[d]=types.setdefault(json.dumps(a,ensure_ascii=False),d)
wd=lambda d:datetime.date.fromisoformat(d).weekday()
work=next(d for d in days if use[d] and wd(d)==0); sun=next(d for d in reversed(days) if use[d] and wd(d)==6)
o={'stan':stan,'od':days[0],'do':days[-1],'roboczy':use[work],'weekend':use[sun],'dni':use,'typy':{d:{s:data[s][d] for s in('2','1')} for d in types.values()}}
p=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src','bus.js')
code=open(p,encoding='utf-8').read(); a,b='/*DANE*/','/*KONIEC*/'; i,j=code.index(a)+len(a),code.index(b)
open(p,'w',encoding='utf-8').write(code[:i]+json.dumps(o,ensure_ascii=False,separators=(',',':'))+code[j:])
print(len(types),'rodzajów dni:',list(types.values()),'roboczy',o['roboczy'],'weekend',o['weekend'],'bez rozkładu:',[d for d in days if not use[d]])
