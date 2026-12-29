"""Fabrique noms.js : noms officiels EN -> FR (sorts, talents, objets, boss), pour les sites qui n'indiquent pas l'identifiant."""
import json,collections,re,sys
D=json.load(open(sys.argv[1] if len(sys.argv)>1 else '../data/datapack.json'));E=D['entities'];C=collections.defaultdict(collections.Counter)
for k in('spell','talent','pvp_talent','item','creature','journal_encounter_search','conduit'):
    for v in E[k].values():
        e,f=(v.get('en')or'').strip(),(v.get('fr')or'').strip().replace("'",'’')
        if e and f and (e!=f or k in('spell','talent')) and len(e)>2 and len(e)<60 and not re.search(r'[\[\]<>]|DNT',e+f):C[e][f]+=1
N={e:c.most_common(1)[0][0] for e,c in C.items()};W={}
for l in open('noms_classic.txt'):
    if '=' in l:
        e,f=l.strip().split('=',1);o=e[0]=='!';e=e.lstrip('!');W[e]=f
        if e in N and not o:W.pop(e);continue
print(len(N),len(W),'absents du pack :',sum(e not in N for e in W))
open('noms.js','w').write('/* Fabriqué par construire_noms.py. S : noms Retail, V : noms Forever et Classic. */\nglobalThis.MZT_SORTS='+json.dumps({'S':N,'V':W},ensure_ascii=False,separators=(',',':'))+';\n')
