#!/usr/bin/env python3
"""Ajoute un lot de corrections à la banque : python3 corriger.py corrections/AAAA-MM-JJ-nom.json
Un lot = { "noms": {en: fr}, "avant": {anglais de joueur: anglais simple}, "apres": {faute: correction},
           "phrases": {phrase entière: français}, "libelles": {mot seul: français}, "retire": {rayon: [clés]} }
Sans argument : reconstruit seulement banque.js."""
import json, re, sys, datetime
b = json.load(open('banque.json')); n = 0
for f in sys.argv[1:]:
    lot = json.load(open(f))
    for r, L in lot.pop('retire', {}).items():
        for k in L: b[r].pop(k, None)
    for r, d in lot.items():
        for k, v in d.items():
            if r != 'noms': k = k.lower().replace('’', "'")
            if r == 'phrases': k = re.sub(r'[\[\]]', '', k)  # la clé s'écrit sans crochets : le moteur lit le texte nu du lien
            assert v and '<' not in v and '>' not in v, (k, v)
            n += b[r].get(k) != v; b[r][k] = v
b['maj'] = datetime.date.today().isoformat()
json.dump(b, open('banque.json', 'w'), ensure_ascii=False, indent=1)
open('banque.js', 'w').write('/* La banque de corrections livrée avec l’extension. La version en ligne la complète : mezusky.com/extension/traductions.json */\nglobalThis.MZT_BANQUE=' + json.dumps(b, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(n, 'corrections ajoutées ;', {k: len(v) for k, v in b.items() if isinstance(v, dict)})
