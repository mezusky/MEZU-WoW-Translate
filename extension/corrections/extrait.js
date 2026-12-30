// À lancer dans une page Wowhead en anglais : liste les phrases que la banque ne connaît pas encore ({nom officiel}, [lien ordinaire]).
globalThis.EXTR = async () => {
  const B = JSON.parse(await fetch('https://raw.githubusercontent.com/mezusky/MEZU-WoW-Translate/moteur-v2/extension/banque.json?' + Date.now(), { cache: 'reload' }).then((r) => r.text()));
  const g = document.querySelector('#guide-body'); g.querySelectorAll('wbr').forEach((w) => w.remove());
  g.querySelectorAll('*').forEach((e) => { if (!/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(e.tagName) && getComputedStyle(e).display === 'none' && e.textContent.trim().length > 30) e.style.setProperty('display', 'block', 'important'); }); // onglets cachés (AoE, donjon…)
  g.querySelectorAll('a').forEach((a) => { const t = a.innerText.trim(); if (!t) return; const e = /(item|spell|quest|npc|object|achievement|faction)=\d+/.test(a.getAttribute('href') || ''); a.textContent = (e ? '{' : '[') + t + (e ? '}' : ']'); });
  const nn = (k) => k.toLowerCase().replace(/\u2019/g, "'").replace(/[[\]]/g, '').replace(/\*c\*|\*k\*|\*cs\*|\*ks\*/g, '~').replace(/\*n\*/g, '#');
  const S = new Set(Object.keys(B.phrases).map(nn)), SP = 'arms|fury|protection|feral|retribution|holy|frost|fire|arcane|shadow|discipline|restoration|enhancement|elemental|balance|survival|marksmanship|beast mastery|assassination|combat|subtlety|affliction|destruction|demonology', K = 'warrior|druid|paladin|mage|priest|shaman|hunter|rogue|warlock';
  const c = (k) => nn(k).replace(new RegExp(`\\b(${SP}) (${K})s?\\b`, 'g'), '~'), c2 = (k) => c(k).replace(new RegExp(`\\b(${K})s?\\b`, 'g'), '~');
  const L = g.innerText.split('\n').map((x) => x.trim().replace(/\s+/g, ' ')).filter((x) => x.length > 28 && !/^[^a-z]+$/.test(x)).flatMap((x) => x.split(/(?<=[.!?])\s+(?=[A-Z{["(])/));
  return [...new Set(L)].filter((x) => x.length > 22 && ![nn, c, c2].some((h) => S.has(h(x)) || S.has(h(x).replace(/\d+/g, '#'))));
};
