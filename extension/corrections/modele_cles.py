"""Une clé avec un modèle doit l'être partout : tous les nombres en *n*, les classes en *k*/*c* (sinon le moteur ne la reconnaît pas)."""
import re
K='warrior|druid|paladin|mage|priest|shaman|hunter|rogue|warlock'
S='arms|fury|protection|feral|retribution|holy|frost|fire|arcane|shadow|discipline|restoration|enhancement|elemental|balance|survival|marksmanship|beast mastery|assassination|combat|subtlety|affliction|destruction|demonology'
def corrige(k, v):
    q = re.sub(r'\{[^}]*\}', '', k)
    if '*' not in q: return k, v
    P = re.split(r'(\{[^}]*\})', k)
    for a, b in ((rf'\b({S}) ({K})s\b', '*cs*'), (rf'\b({S}) ({K})\b', '*c*'), (rf'\b({K})s\b', '*ks*'), (rf'\b({K})\b', '*k*')):
        P = [p if i % 2 else re.sub(a, b, p) for i, p in enumerate(P)]
    if re.search(r'\d', q) and '*n*' in q:
        P = [p if i % 2 else re.sub(r'\b\d+\b', '*n*', p) for i, p in enumerate(P)]
        v = ''.join(p if i % 2 else re.sub(r'\b\d+\b', '*n*', p) for i, p in enumerate(re.split(r'(\{[^}]*\})', v)))
        assert ''.join(P).count('*n*') == v.count('*n*'), ('nombres', k, v)
    elif re.search(r'\b\d+\b', q):
        P = [p if i % 2 else re.sub(r'\b\d+\b', '*n*', p) for i, p in enumerate(P)]
        v = ''.join(p if i % 2 else re.sub(r'\b\d+\b', '*n*', p) for i, p in enumerate(re.split(r'(\{[^}]*\})', v)))
    return ''.join(P), v
