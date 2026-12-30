#!/usr/bin/env python3
"""Banque à mettre en ligne : python3 en_ligne.py chemin/traductions.json
Tant que la 1.6.1 (ou plus ancienne) est installée chez des joueurs, on met à part les modèles que son moteur
afficherait tels quels ([mot], {nom}, *c*…) : ils vont dans le rayon « modeles », que seul le moteur 1.6.2 lit."""
import json, re, sys
b = json.load(open('banque.json')); av = len(b['phrases'])
M = {k: v for k, v in b['phrases'].items() if re.search(r'[\[\]{}*]', k + v)}
b['phrases'] = {k: v for k, v in b['phrases'].items() if k not in M}; b['modeles'] = M
json.dump(b, open(sys.argv[1], 'w'), ensure_ascii=False, indent=1)
print(av, 'phrases ->', len(b['phrases']), '+', len(M), 'modèles')
