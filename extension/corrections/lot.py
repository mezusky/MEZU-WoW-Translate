import json,re,sys
sys.path.insert(0,'/home/claude/mezu-wow-translate/extension/corrections')
from modele_cles import corrige
# lot.py entrée.txt sortie.json : lignes « anglais|français » ; section « ## libelles »
D={'phrases':{},'libelles':{}};r='phrases'
for l in open(sys.argv[1]):
    l=l.strip()
    if l.startswith('## '): r=l[3:];continue
    if '|' not in l: continue
    k,v=l.split('|'); v=v.replace('d’{','de {') if False else re.sub(r'\{([^}]+)\}',lambda m:'{'+m[1].lower()+'}',v)
    if '<' in k+v or '>' in v: print('SAUTÉ',k[:60]);continue
    k=k.lower()
    if r=='phrases': k,v=corrige(k,v)
    D[r][k]=v
json.dump(D,open(sys.argv[2],'w'),ensure_ascii=False,indent=1);print(len(D['phrases']),len(D['libelles']))
