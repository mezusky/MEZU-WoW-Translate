/* Mezusky : traduction des guides WoW en français de joueur.
   1. On découpe la page en phrases sans casser les liens (chaque lien devient une balise numérotée).
   2. Les noms de sorts et d'objets viennent de Wowhead (noms officiels français).
   3. Le navigateur (Chrome ou Edge) traduit sur l'ordinateur, gratuitement. Rien n'est envoyé ailleurs.
   4. Si le résultat est douteux (lien ou nombre perdu), on garde le texte d'origine. */
(() => {
  if (globalThis.MZT) return;
  const X = globalThis.MZT_LEX, R = globalThis.MZT_REGLES;
  const BLOC = 'ADDRESS,ARTICLE,ASIDE,BLOCKQUOTE,BR,CENTER,DD,DETAILS,DIV,DL,DT,FIGCAPTION,FIGURE,FOOTER,FORM,H1,H2,H3,H4,H5,H6,HEADER,HR,LI,MAIN,NAV,OL,P,PRE,SECTION,SUMMARY,TABLE,TBODY,TD,TFOOT,TH,THEAD,TR,UL';
  const ESBLOC = new Set(BLOC.split(','));
  const SAUTE = new Set('SCRIPT,STYLE,NOSCRIPT,TEXTAREA,INPUT,SELECT,CODE,PRE,IFRAME,CANVAS,VIDEO,AUDIO,OBJECT,EMBED,SVG,svg,TEMPLATE'.split(','));
  const SAUTE_SEL = (/curseforge\.com$/.test(location.hostname) ? 'h1,[class*=project-card] .name,' : '') + 'ins.adsbygoogle,[translate=no],.notranslate,.mzt,[contenteditable=true],.user-name,.guide-author,.guide-content-byline a,[class*=author-name],[href*="/profile/"],[href*="/creators/"],[href*="/user/"],[href*="/users/"],[href*="/members/"],[href*="/character/"],[href*="/characters/"],[href*="/guild/"],[href*="/players/"],[href*="/guilds/"],[class*=username],[rel~=author],.author-social-links-name,.comment-header,.wowhead-tooltip,.tooltip,#ad,[class*=talent-calc],[class*=ad-container]';
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const net = (s) => s.replace(/[\u200b\ufeff]/g, '').replace(/\s+/g, ' ');
  const lit = (t) => new RegExp('(?<![\\p{L}\\p{N}])(?:' + t.sort((a, b) => b.length - a.length).map(esc).join('|') + ')(?![\\p{L}\\p{N}])', 'gu');
  const liti = (t) => new RegExp('(?<![\\p{L}\\p{N}])(?:' + t.sort((a, b) => b.length - a.length).map(esc).join('|') + ')(?![\\p{L}\\p{N}])', 'giu');

  // ---------- banque de corrections ----------
  // Des données seulement (mots et phrases), jamais du code : livrées avec l'extension, puis complétées en ligne.
  const BQ = { noms: {}, avant: {}, apres: {}, phrases: {}, libelles: {} }; let reAvant = null, reApres = null;
  const qk = (t) => net(String(t)).trim().toLowerCase().replace(/[’`]/g, "'").replace(/[“”]/g, '"').replace(/\s+([,.;:!?)])/g, '$1');
  function ajoute(b) {
    if (!b || typeof b !== 'object') return;
    if (b.modeles && typeof b.modeles === 'object') b = { ...b, phrases: { ...b.phrases, ...b.modeles } }; // modèles rangés à part en ligne : le moteur 1.6.1 les ignore
    for (const k of Object.keys(BQ)) if (b[k] && typeof b[k] === 'object') for (const [e, f] of Object.entries(b[k]).slice(0, 20000)) if (typeof f === 'string' && f && f.length < 900 && e.length < 900 && !/[<>]/.test(f)) BQ[k][k === 'noms' ? e : qk(e)] = f;
    const re = (o) => { const L = Object.keys(o).sort((x, y) => y.length - x.length); return L.length ? new RegExp("(?<![\\p{L}\\p{N}'])(?:" + L.map((x) => esc(x).replace(/'/g, "['’]").replace(/ /g, '[ -]')).join('|') + ")(?![\\p{L}\\p{N}]|['’]\\p{L})", 'giu') : null; };
    reAvant = re(BQ.avant); reApres = re(BQ.apres);
  }
  ajoute(globalThis.MZT_BANQUE);

  // ---------- noms officiels ----------
  const SORTE = '(item|spell|quest|npc|achievement|zone|event|object|currency|mount|item-set|faction|skill|battle-pet)';
  const entite = (a) => {
    const w = a.getAttribute && (a.getAttribute('data-wowhead') || ''); const h = (a.href || '') + '';
    const m = w.match(new RegExp('(?:^|&)' + SORTE + '=(\\d+)')) || (/wowhead\.com/.test(h) && h.match(new RegExp('[/?&]' + SORTE + '=(\\d+)')));
    const o = !m && h.match(/ahledger\.com\/items\/(\d+)-/); return m ? m[1] + '/' + m[2] : o ? 'item/' + o[1] : '';
  };
  const ENV = [[/^\/forever\//, 16], [/^\/tbc\//, 5], [/^\/wotlk\//, 8], [/^\/cata\//, 11], [/^\/mop-classic\//, 15], [/^\/classic\//, 4], [/^\/(ptr|ptr-2)\//, 2], [/^\/beta\//, 3]];
  const envDe = (href) => { try { const u = new URL(href, location.href); const e = ENV.find(([r]) => r.test(u.pathname + '/')); if (e) return e[1]; } catch (e) { /* */ } return 1; };
  // ailleurs que sur Wowhead, le numéro du sort ou de l'objet est souvent caché dans la page : Icy Veins, WoW Forever Database, Warcraft Maps
  const CLEF = new WeakMap(), IVENV = { wow: 1, wowf: 16, wowc: 4 }, PORTE = '[data-iv-tooltip],[data-tip],[class*=talent-details][data-spell],a[href*="/item/"]';
  function porteurs(racine) {
    const L = []; if (WH) return L; const T = [...racine.querySelectorAll(PORTE)], h = racine.closest && racine.closest(PORTE); if (h) T.push(h);
    for (const e of T) {
      let c = e, k = ''; const iv = (e.getAttribute('data-iv-tooltip') || '').match(/^(wow[a-z]?)\/(spell|item|quest|npc|achievement)\/(\d+)/), tip = (e.getAttribute('data-tip') || '').match(/^(spell|item|quest|npc|achievement)[:=](\d+)$/), sp = e.getAttribute('data-spell'), it = /warcraftmaps\.com$/.test(location.hostname) && ((e.href || '') + '').match(/\/item\/(\d+)(?:\/|$)/);
      if (iv) k = IVENV[iv[1]] ? IVENV[iv[1]] + '/' + iv[2] + '/' + iv[3] : ''; else if (tip) k = ENV_PAGE + '/' + tip[1] + '/' + tip[2]; else if (/^\d+$/.test(sp || '')) { c = e.querySelector('[class*=details-name]'); k = ENV_PAGE + '/spell/' + sp; } else if (it) { c = e.querySelector('[class*="q-"],[class*=Navn]'); k = '16/item/' + it[1]; }
      if (c && k && /\p{L}/u.test(c.textContent)) { CLEF.set(c, k); L.push([c, k]); }
    }
    // Raidbots : le lien n'entoure que l'icône, le nom est juste à côté
    if (/raidbots\.com$/.test(location.hostname)) for (const a of racine.querySelectorAll('a[href*="wowhead.com/"]')) {
      if (/\S/.test(a.textContent) || !a.querySelector('img')) continue; const k = cle(a); let e = a; for (let i = 0; k && i < 4 && e; i++, e = e.parentElement) { const v = e.nextElementSibling; if (!v || !/\p{L}{3}/u.test(v.textContent)) continue;
        const w = document.createTreeWalker(v, 4); let x; while ((x = w.nextNode()) && !/\S/.test(x.nodeValue)); const t = x ? net(x.nodeValue).trim() : ''; if (/^[A-Z].* /.test(t) && t.length < 60 && !titre(t) && !seul(t)) { CLEF.set(x.parentElement, k); L.push([x.parentElement, k]); } break; }
    }
    return L;
  }
  const pluriel = (t, f) => (/[^s'’]s$/.test(t) && f && DITS.get(t.slice(0, -1)) === f ? f.replace(/^\p{L}+/u, (m) => (/[sxz]$/.test(m) ? m : m + 's')) : f); // « Soul Shards » : Fragments d'âme
  const nomClef = (n) => { const k = CLEF.get(n); if (!k) return ''; const t = net(n.textContent).trim(); let o = NOMS.get(k) || ''; if (o.endsWith(` (${t})`)) o = o.slice(0, -t.length - 3); /* « Marche de l'Ouest (Westfall) » */ return pluriel(t, o) || (/^[A-Z]/.test(t) && t.length < 60 ? nomFr(t) || t : ''); };
  const ANG = new Map(); // noms qui n'existent pas encore en français : on garde l'anglais
  const PLUR = new WeakSet();
  const pluFr = (f) => { let fini = false; return f.split(' ').map((w) => { if (fini || /^(?:de|du|des|la|à|au|aux|en|sans|d['’].*)$/i.test(w)) { fini = true; return w; } return /[sxz]$|-/.test(w) ? w : /al$/.test(w) ? w.slice(0, -1) + 'ux' : /eau$/.test(w) ? w + 'x' : w + 's'; }).join(' '); };
  const nomLien = (n) => { const k = cle(n); if (!k) return ''; const t = net(n.textContent).trim(), f = NOMS.get(k); if (!f) { const a = ANG.get(k); return a && t.toLowerCase().replace(/s$/, '') === a.toLowerCase().replace(/s$/, '') ? t : ''; } const sl = ((n.getAttribute('href') || '').match(/(?:npc|item|object)=\d+\/([a-z0-9-]+)/) || [])[1]; if (sl && /[^s]s$/.test(t) && t.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-') === sl + 's') { PLUR.add(n); return pluFr(f); } return f; };
  // « Blacksmithing » posé sur le lien d'une épée : ce n'est pas le nom de l'épée, on ne l'apprend pas
  const bonTexte = (a, en) => { const sl = ((a.getAttribute && a.getAttribute('href') || '').match(/=\d+\/([a-z0-9-]+)/) || [])[1]; return !sl || en.toLowerCase().replace(/['’]/g, '').split(/[^a-z0-9]+/).some((w) => w.length > 2 && sl.includes(w)); };
  const NOMS = new Map(); // clé « env/sorte/id » -> nom français
  const DITS = new Map(); // nom anglais vu dans un lien -> nom français
  let ENV_PAGE = 1;
  // ailleurs que sur Wowhead, les liens ne disent pas toujours quel sort c'est : on reconnaît son nom anglais
  const WH = /(^|\.)wowhead\.com$/.test(location.hostname), SO = globalThis.MZT_SORTS || { S: {}, V: {} }, APPRIS = { v: {}, r: {} };
  const ENV_SITE = [[/^(www\.)?mobalytics\.gg$/, 16], [/^forever\.warcraftlogs\.com$/, 16], [/wow-forever\.gg$/, 16], [/warcraftmaps\.com$/, 16], [/ahledger\.com$/, 16], [/^(classic|vanilla|sod|fresh)\.warcraftlogs\.com$/, 4]];
  const envPage = () => { if (WH) return envDe(location.href); const e = ENV_SITE.find(([x]) => x.test(location.hostname)); return e ? e[1] : /\/(wow-)?forever(\/|-|$)/.test(location.pathname) ? 16 : /wow-?classic|\/classic(\/|-|$)/.test(location.pathname) ? 4 : 1; };
  const ere = () => (ENV_PAGE > 3 ? 'v' : 'r');
  const a1 = (o, k) => (Object.hasOwn(o, k) ? o[k] : '');
  const nomFr = (t) => { t = net(t).trim().replace(/’/g, "'").replace(/ \(?rank \d+\)?$/i, ''); if (t.length < 3 || t.length > 60 || !/^[A-Z]/.test(t) || R.GARDER.includes(t)) return ''; const v = ere() === 'v'; return a1(BQ.noms, t) || a1(APPRIS[ere()], t) || (v ? a1(SO.V, t) || a1(SO.S, t) : a1(SO.S, t) || a1(SO.V, t)); };
  // une étiquette de sort ou d'objet qu'on ne connaît pas garde son nom anglais : mieux que d'inventer
  const etiquette = (n) => n.matches('[data-lexical-decorator],[data-testid*=widget]') || (/^(A|SPAN)$/.test(n.tagName) && n.querySelector('img'));
  const NOM_PROPRE = /^\p{Lu}[\p{L}'’-]*(?: (?:of|the|and|to|in|\p{Lu}[\p{L}'’-]*))*[!]?$/u;
  const nomEl = (n) => { if (WH || !/^(A|SPAN|B|STRONG|EM|I|U|MARK)$/.test(n.tagName)) return ''; const t = net(n.textContent).trim(); if (!/ /.test(t) && !/^(A|SPAN)$/.test(n.tagName)) return ''; return nomFr(t) || (n.tagName === 'A' || n.tagName === 'SPAN' ? a1(X.classes, t) || a1(X.specs, t) || a1(X.noms, t) || (t.length < 45 && NOM_PROPRE.test(t) && etiquette(n) ? t : '') : ''); };
  const nom = (n) => nomClef(n) || (!WH && n.matches(SANSNUM) && /^[A-Z]/.test(net(n.textContent).trim()) ? DITS.get(net(n.textContent).trim()) || nomFr(n.textContent) || seul(n.textContent) || net(n.textContent).trim() : '') || (n.tagName === 'A' && nomLien(n)) || nomEl(n);
  // noms d'un seul mot qui ne veulent rien dire d'autre : reconnus partout dans le texte
  const SURS = /\b(?:Fireball|Frostbolt|Pyroblast|Scorch|Flamestrike|Counterspell|Polymorph|Evocation|Clearcasting|Moonfire|Starfire|Starsurge|Rejuvenation|Regrowth|Lifebloom|Swiftmend|Backstab|Eviscerate|Garrote|Hemorrhage|Consecration|Exorcism|Stormstrike|Bloodthirst|Whirlwind|Hamstring|Shadowstep|Shadowburn|Immolate|Conflagrate|Incinerate|Frostbite|Frostfire Bolt)\b/g;
  const RE_NOM = /\p{Lu}[\p{L}'’-]+(?::)?(?: (?:of|the|and|to|on|in|\p{Lu}[\p{L}'’:-]+))+/gu;
  function nomsDuTexte(racine) { // « Curse of Agony » écrit en toutes lettres, « Wrack » vu une fois dans une étiquette
    const T = racine.textContent; const vus = new Set();
    for (const [m] of T.matchAll(RE_NOM)) { if (vus.has(m)) continue; vus.add(m); const q = m.split(' '); for (let i = 0; i < q.length; i++) for (let j = q.length; j > i + 1; j--) { const k = q.slice(i, j).join(' ').replace(/[:'’-]+$/, ''); if (Object.hasOwn(X.classes, q[j - 1].replace(/s$/, ''))) continue; const f = (WH && (!/ /.test(k) || /^(?:Spell|Attack|Healing) Power$|^(?:Critical Strike|Shadow Damage|Fire Damage)$/.test(k))) ? '' : nomFr(k); if (f) { if (!DITS.has(k)) DITS.set(k, f); i = j - 1; break; } } }
    if (!WH) for (const [m] of T.matchAll(SURS)) { const f = !DITS.has(m) && nomFr(m); if (f) DITS.set(m, f); }
    if (!WH) for (const n of racine.querySelectorAll('a,span')) { if (n.childElementCount > 3) continue; const t = net(n.textContent).trim(); if (/^[A-Z][a-z'’-]{3,20}$/.test(t) && !DITS.has(t) && !Object.hasOwn(X.classes, t) && !Object.hasOwn(X.specs, t) && !R.TITRES[t.toLowerCase()]) { const f = nomFr(t); if (f) DITS.set(t, f); } }
  }
  const cle = (a) => { const k = entite(a); return k ? (envDe(a.href) === 1 ? ENV_PAGE : envDe(a.href)) + '/' + k : ''; };
  const ACC = /(^|[\s’'-])E(?=(?:clair|clat|cho|vocation|vasion|viscér|touff|tincel|toile|treint|tourd|cran|cras|corc|pine|paul|peron|preuve|puis|lémen|limin|merg|quilib|quip|rupt|radi|veil|nergie|gid|tat )[\p{L} ]*)/gu;
  const vraiNom = (n) => (n && !/^\[.*\]$/.test(n) ? n.replace(ACC, '$1É') : ''); // [Destiny] : Wowhead n'a pas le nom français, on garde l'anglais
  async function chercheNoms(racine, stock) {
    const L = [...racine.querySelectorAll('a')].map((a) => [a, cle(a)]).filter((x) => x[1]).concat(porteurs(racine));
    const faire = [...new Set(L.map((x) => x[1]))].filter((k) => !NOMS.has(k));
    if (stock && faire.length) { const s = await stock.lire(faire.map((k) => 'n:' + k)); for (const k of faire) if (s['n:' + k]) NOMS.set(k, vraiNom(s['n:' + k])); }
    const reste = faire.filter((k) => !NOMS.has(k)).slice(0, 300), neuf = {};
    let i = 0; const un = async () => {
      while (i < reste.length) {
        const k = reste[i++], [e, s, id] = k.split('/');
        try { const r = await fetch(`https://nether.wowhead.com/tooltip/${s}/${id}?dataEnv=${e}&locale=2`, { credentials: 'omit' }); let brutN = r.ok ? (await r.json()).name || '' : ''; if (/^\[.*\]$/.test(brutN)) { ANG.set(k, brutN.slice(1, -1)); if (e === '16') try { const r4 = await fetch(`https://nether.wowhead.com/tooltip/${s}/${id}?dataEnv=4&locale=2`, { credentials: 'omit' }); const n4 = r4.ok ? (await r4.json()).name || '' : ''; brutN = /^\[/.test(n4) ? '' : n4; } catch (err) { brutN = ''; } } const n = brutN && vraiNom(s === 'zone' ? brutN.replace(/\s\([A-Z][A-Za-z' -]+\)$/, '') : brutN); NOMS.set(k, n || ''); if (n) neuf['n:' + k] = n; } catch (err) { NOMS.set(k, ''); }
      }
    };
    await Promise.all([un(), un(), un(), un(), un(), un()]);
    if (stock && Object.keys(neuf).length) stock.garder(neuf);
    for (const [a, k] of L) { const fr = NOMS.get(k), en = net(a.textContent).trim(); if (fr && fr !== en && en.length > 3 && /^[A-Z]/.test(en) && en.length < 60 && !DITS.has(en) && bonTexte(a, en)) DITS.set(en, fr); }
    if (stock && L.length) { const e = ere(), o = {}; for (const [en, f] of DITS) if (a1(APPRIS[e], en) !== f && nomFr(en) !== f) o[en] = f; if (Object.keys(o).length) { Object.assign(APPRIS[e], o); stock.garder({ ['d:' + e]: APPRIS[e] }); } }
    nomsDuTexte(racine);
    for (const [en, f] of [...DITS]) { const m = en.match(/^Seal of (?:the )?(Command|Righteousness|Crusader)$/); if (m && !DITS.has(m[1])) { DITS.set(m[1], f); DITS.set(m[1] + ' Seal', f); } }
  }

  // ---------- phrases ----------
  const classes = Object.keys(X.classes), specs = Object.keys(X.specs);
  const reDuo = new RegExp('\\b(' + specs.join('|') + ') (' + classes.join('|') + ')s?\\b', 'g');
  const reClasse = new RegExp('\\b(' + classes.join('|') + ')(s?)\\b', 'g');
  const reModele = new RegExp('\\b(' + specs.join('|') + ') (' + classes.join('|') + ')(s?)\\b|\\b(' + classes.join('|') + ')(s?)\\b|\\b\\d+\\b', 'g');
  const pl = (m, s) => (s ? m.replace(/^(\S+)/, (x) => (/[sx]$/.test(x) ? x : x + 's')) : m);
  const reJargon = liti(Object.keys(X.jargon)), reNoms = lit(Object.keys(X.noms)), reGarde = lit(R.GARDER.slice());
  let reDits = null, nDits = 0;
  const maj1 = (s, m) => (/^\p{Lu}/u.test(m) && s ? s[0].toUpperCase() + s.slice(1) : s);
  // un mot seul (« Warrior », « Arms », « Reset ») n'a pas de contexte : dictionnaire exact, jamais le traducteur
  const seul = (t) => { let k = net(t).trim(); const pt = k.match(/\s*[:.]$/); if (pt) k = k.slice(0, -pt[0].length); if (k.length > 60) return ''; const c = Object.keys(X.classes).find((x) => x.toLowerCase() === k.toLowerCase().replace(/s$/, '')) , q = specs.find((x) => x.toLowerCase() === k.toLowerCase());
    let f = c ? pl(X.classes[c], /s$/i.test(k)) : q ? X.specs[q] : ''; if (!f) { const n = k.match(/^(level|lvl|rank|tier|phase|season|week|page|step|patch|build|top|slot|tab|row) ([\d.,–-]+)$/i); const d = k.match(/^([\d.,]+)% (over|under)$/i); if (d) f = d[1] + '\u00a0% ' + (/o/i.test(d[2][0]) ? 'au-dessus' : 'en dessous'); if (n) f = { level: 'Niveau', lvl: 'Niv.', rank: 'Rang', tier: 'Palier', phase: 'Phase', season: 'Saison', week: 'Semaine', page: 'Page', step: 'Étape', patch: 'Patch', build: 'Build', top: 'Top', slot: 'Emplacement', tab: 'Onglet', row: 'Ligne' }[n[1].toLowerCase()] + ' ' + n[2]; }
    if (!f && !WH) f = nomFr(k) || a1(X.noms, k); if (!f) f = a1(BQ.libelles, qk(k)) || a1(R.LIBELLES, k.toLowerCase()); if (!f) return ''; if (/^[A-Z]/.test(k)) f = f[0].toUpperCase() + f.slice(1); return (k === k.toUpperCase() && k.length > 3 && /[A-Z]/.test(k) ? f.toUpperCase() : f) + (pt ? (/:/.test(pt[0]) ? '\u00a0:' : '.') : ''); };
  const titre = (t) => { const k = net(t).trim().toLowerCase().replace(/\s*:$/, ''); let f = R.TITRES[k] || (/[{<]/.test(t) ? '' : modele(net(t).trim())) || titreClasse(t) || titreJeu(t) || titreLieu(t); if (!f) { const p = net(t).trim().match(/^(.{3,40}?)\s*([(–—:-].{2,60})$/); const g = p && R.TITRES[p[1].toLowerCase().trim()]; if (g) { let q = p[2]; for (const [en, fr] of DITS) q = q.split(en).join(fr); if (/^[(]/.test(q) || !/ (the|and|of|to|for|in) /i.test(q)) f = g + ' ' + q; } } if (!f) return ''; const b = net(t).trim(); return (b === b.toUpperCase() && b.length > 3 && !/^(FAQ|PVP|PVE)$/.test(b) ? f.toUpperCase() : f) + (/:$/.test(b) && !/:\s*$/.test(f) ? '\u00a0:' : ''); };
  const LT = [[/^(?:every|all) (.+?) quests?$/i, 'Toutes les quêtes'], [/^(?:every|all) quests? (?:for|in) (.+)$/i, 'Toutes les quêtes'], [/^location of (.+)$/i, 'Emplacement'], [/^(.+?) raid: overview, location, rewards(?: - wow:? forever)?$/i, 'Présentation, emplacement et récompenses'], [/^(.+?) (?:dungeon |raid )?layout and boss order$/i, 'Plan et ordre des boss'], [/^every (.+?) boss$/i, 'Tous les boss'], [/^(.+?) legacy achievement points$/i, 'Points d’héritage'], [/^(.+?) zone$/i, 'Zone'], [/^how (?:to access|to get to|do you get to) (.+)$/i, 'Comment y aller'], [/^prepar(?:ing for|ation for) (.+)$/i, 'Bien se préparer'], [/^(.+?) (?:dungeon |raid )?quick facts$/i, 'L’essentiel'], [/^(.+?) (?:dungeon |raid )?overview$/i, 'Présentation'], [/^(.+?) (?:dungeon |raid )?(?:entrance )?location$/i, 'Emplacement'], [/^(.+?) (?:dungeon |raid )?loot(?: (?:and|&) rewards)?$/i, 'Butin'], [/^(.+?) (?:dungeon |raid )?rewards$/i, 'Récompenses'], [/^(.+?) (?:dungeon |raid )?boss(?:es)?(?: strateg(?:y|ies))?$/i, 'Boss'], [/^(.+?) (?:dungeon |raid )?quests$/i, 'Quêtes'], [/^(.+?) (?:dungeon |raid )?maps?$/i, 'Carte'], [/^(.+?) death and wipe recovery$/i, 'En cas de mort ou de wipe'], [/^(.+?) (?:weekly )?lockout (?:and|&) raid reset$/i, 'Verrouillage et réinitialisation'], [/^(.+?) attunement(?: guide)?$/i, 'Accès'], [/^alliance quests for (.+?) attunement$/i, 'Quêtes d’accès de l’Alliance'], [/^horde quests for (.+?) attunement$/i, 'Quêtes d’accès de la Horde'], [/^unlocking (.+)$/i, 'Débloquer'], [/^(?:best way to farm|farming) (.+?) reputation$/i, 'Monter la réputation'], [/^(.+?) reputation rewards$/i, 'Récompenses de réputation'], [/^(.+?) reputation levels$/i, 'Paliers de réputation'], [/^(.+?) reputation guide$/i, 'Guide de réputation'], [/^(.+?) vendors$/i, 'Vendeurs'], [/^(.+?) achievements?$/i, 'Hauts faits'], [/^(.+?) (?:trash|trash mobs)$/i, 'Trashs']];
  // titres sans classe : on enlève « in WoW: Forever » avant de chercher
  // phrase à trous de la banque (*c*, *k*, *n*)
  function modele(brutP) {
    let tpl = '';
    {
        const V = []; const k2 = brutP.split(/(\{[^}]*\})/).map((q, i) => (i % 2 ? q : q.replace(reModele, (m, sp, c1, s1, c2, s2) => { const c = c1 || c2, pls = s1 || s2; V.push([c ? (sp ? 'c' : 'k') : 'n', c ? pl(X.classes[c], pls) + (sp ? ' ' + X.specs[sp] : '') : m]); return c ? (sp ? '*c' : '*k') + (pls ? 's*' : '*') : '*n*'; }))).join('');
        tpl = V.length ? a1(BQ.phrases, qk(k2)) : ''; if (tpl) tpl = tpl.replace(/\*([ckn])s?\*/g, (m, g) => { const i = V.findIndex((v) => v[0] === g); return i < 0 ? '' : V.splice(i, 1)[0][1]; });
      }
    return tpl;
  }
  const titreJeu = (t) => { const c1 = net(t).trim().match(new RegExp('^(' + classes.join('|') + ') (talent calculator|consumables guide|class guides?|pet guide|leveling guide)$', 'i')); if (c1) return { 'talent calculator': 'Calculateur de talents', 'consumables guide': 'Guide des consommables', 'class guide': 'Guide', 'class guides': 'Guides', 'pet guide': 'Guide des familiers', 'leveling guide': 'Guide de leveling' }[c1[2].toLowerCase()] + ' ' + DU(X.classes[casse(X.classes, c1[1])]); const k = net(t).trim(), b = k.replace(/\s+(?:in|-) (?:(?:wow|world of warcraft):? ?)?forever$/i, ''); if (b === k) return ''; const e = b.match(/^(?:every|all) level (\d+)-(\d+) dungeons?$/i), f = e ? `Donjons du niveau ${e[1]} au niveau ${e[2]}` : R.TITRES[b.toLowerCase()] || ''; if (!f) { const n = b.match(/^(.+?) (?:raid|dungeon)$/i), g = n && (DITS.get(n[1]) || nomFr(n[1])); return g || ''; } return k === k.toUpperCase() ? f.toUpperCase() : f; };
  const titreLieu = (t) => { const k = net(t).trim(), b = k.replace(/\s+(?:in|-) (?:(?:wow|world of warcraft):? ?)?forever$/i, '').replace(/\s*:$/, ''); if (b.length > 80 || /[.!?]$/.test(b)) return ''; for (const [r, f] of LT) { const m = b.match(r); if (!m) continue; const n = [...DITS.keys()].find((x) => x.toLowerCase() === m[1].toLowerCase()), g = (n && DITS.get(n)) || nomFr(m[1].toLowerCase().replace(/(^|[\s-])\p{L}/gu, (x) => x.toUpperCase())); if (!g) continue; const o = f + '\u00a0: ' + g; return k === k.toUpperCase() ? o.toUpperCase() : o; } return ''; };
  const liste = (t) => { if (!/[^\s-]\s*[>·•\/]\s*\S/.test(t) || t.length > 90) return ''; const P = net(t).trim().split(/(\s*(?:>=|>|≥|\/|=|·|•)\s*)/), o = []; for (let i = 0; i < P.length; i++) { if (i % 2) { o.push(' ' + P[i].trim() + ' '); continue; } const f = seul(P[i]) || a1(X.jargon, P[i].toLowerCase()); if (!f) return ''; o.push(f[0].toUpperCase() + f.slice(1)); } return o.join(''); };
  const DU = (c) => (/^[ÉEAIOUH]/.test(c) ? 'de l’' : 'du ') + c;
  const reTD = new RegExp('^(best |the best )?(?:wow:? ?)?(?:forever )?(' + specs.join('|') + ') (' + classes.join('|') + ')s?\\b[ :\\-–—]*(.*)$', 'i');
  const reTF = new RegExp('^(best |the best )?(.{3,40}?) for (?:a |the )?(' + specs.join('|') + ') (' + classes.join('|') + ')s?\\b(?: (?:dps|tanks?|healers?|healing))?(.*)$', 'i');
  const casse = (o, k) => Object.keys(o).find((x) => x.toLowerCase() === k.toLowerCase());
  // titres du genre « Best Affliction Warlock AoE Rotation in Midnight Season 2 »
  const jeu = (t) => net(t).trim().replace(/^(?:the )?(?:world of warcraft|wow):? forever:? (.+)$/i, '$1 for WoW Forever').replace(/^world of warcraft:? /i, '');
  // titre inconnu qui commence par la spé : « Frost Mage X » se lit « X for the Frost Mage »
  function retourne(t) {
    const b = jeu(t), m = b.match(reTD); if (!m || !m[4] || /[.!?;]$|\b(?:is|are|was|will|has|have|can|needs?|you|your|we|likes?|does|do)\b/i.test(b) || b.split(' ').length > 15) return '';
    const k = m[4].match(/^(.*?)(\s*(?:[—–|-]\s*[\d.]+|(?:in|for|on) (?:WoW |Midnight|Forever|World).*)?)$/i); if (!k || !/\p{L}{2}/u.test(k[1])) return ''; return `${m[1] || ''}${k[1][0].toUpperCase()}${k[1].slice(1)} for the ${casse(X.specs, m[2])} ${casse(X.classes, m[3])}${k[2] ? ' ' + k[2].trim() : ''}`;
  }
  function titreClasse(t) {
    let q = jeu(t).replace(/(forever) classic$/i, '$1').replace(/^all (?:the )?/i, '').replace(/^(best )?(.+?) for leveling as (?:an? )?/i, '$1leveling $2 for ').replace(/^(?:leveling|playing) as (?:an? )?(.+?)(?: dps| tank| healer)?(?= in | - |$)/i, '$1 leveling'); const v = q.match(reTF); if (v) q = v[3] + ' ' + v[4] + ' ' + v[2] + ' ' + v[5];
    const m = q.match(reTD); if (!m) return ''; let r = m[4].trim(), fin = '';
    r = r.replace(/[\s\-–—]*(?:in |for |on )?(?:wow ?:? ?)?(midnight|forever|classic|the war within)?\s*(?:season (\d+))?\s*(?:\(?patch ([\d.]+)\)?)?$/i, (z, e, n, p) => { if (e) fin = ' dans ' + e[0].toUpperCase() + e.slice(1).toLowerCase(); if (n) fin += (e ? ', ' : ' en ') + 'saison ' + n; if (p) fin += ' (' + p + ')'; return ''; }).trim();
    r = r.replace(/[\s,]*(?:in |for )?phase (\d+)$/i, (z, n) => { fin = ' (phase ' + n + ')' + fin; return ''; }).trim();
    const g = /\bguides?$/i.test(r); r = r.replace(/\s*guides?$/i, '').replace(/^(?:dps|pve|tank|healer|healing)$/i, '').replace(/^for\s+/i, '').replace(/^(?:dps|pve|tank|healer|healing)\s+(?=\S)/i, '').replace(/^(?:dps|pve)\s+(?=\S)/i, '').trim(); const duo = DU(X.classes[casse(X.classes, m[3])]) + ' ' + X.specs[casse(X.specs, m[2])];
    if (!r) return (g ? 'Guide ' : '') + (g ? duo : duo.replace(/^du |^de l’/, '')) + fin;
    const k = R.TITRES[r.toLowerCase()] || R.TITRES['best ' + r.toLowerCase()] || (g && R.TITRES[r.toLowerCase() + ' guide']); return k ? (g ? 'Guide\u00a0: ' + k[0].toLowerCase() + k.slice(1) : k) + ' ' + duo + fin : '';
  }
  let SPE = null; // la spé du guide, quand elle est citée seule (« Retribution » -> Vindicte)
  function spePage() { const m = (document.title + ' ' + location.pathname.replace(/[-/]/g, ' ')).match(new RegExp('\\b(' + specs.join('|') + ')\\b(?=.*\\b(' + classes.join('|') + ')\\b)|\\b(' + classes.join('|') + ')\\b.*?\\b(' + specs.join('|') + ')\\b', 'i')); if (!m) return; const s = casse(X.specs, m[1] || m[4]); if (X.specs[s] === s) return; const c = { Retribution: 'Retribution|Ret', Restoration: 'Restoration|Resto', Protection: 'Protection|Prot' }[s] || s; SPE = [new RegExp('\\b(?:' + c + ')\\b(?! (?:Aura|Shock|Light|Strike|Power|damage|spell|Wrath|Nova))', 'g'), '⟦' + X.specs[s] + '⟧']; }
  const SIG = new Set(R.SIGLES); let PHR = ''; // la phrase entière, pour juger des majuscules
  function propre(t) {
    if (/\p{Lu}{3}/u.test(t)) t = t.replace(/(?<![\p{L}\d\/#@[])\p{Lu}[\p{Lu}'’]{2,}(?![\p{L}\d])/gu, (m, i) => (SIG.has(m) || (m.length < 6 && !/ /.test(t.trim())) ? m : (/(^|[.!?:] )$/.test(t.slice(0, i)) ? m[0] : m[0].toLowerCase()) + m.slice(1).toLowerCase()));
    const W = (PHR || t).match(/\p{L}{4,}/gu) || []; if (W.length > 5 && W.filter((x) => /^\p{Lu}/u.test(x)).length / W.length < 0.5) t = t.replace(R.COMMUNS, (m) => m.toLowerCase());
    if (reAvant) t = t.replace(reAvant, (m, ...a) => { const i = a[a.length - 2], f = BQ.avant[qk(m).replace(/-/g, ' ')] || BQ.avant[qk(m)]; return f ? (/^\p{Lu}/u.test(m) && /(^|[.!?:] )$/.test(t.slice(0, i)) ? f[0].toUpperCase() + f.slice(1) : f) : m; });
    return t;
  }
  function prepare(t, poser, debut = true, suite = false) {
    const ici = (r) => debut || r.source[0] !== '^';
    t = t.replace(/(?<![\w<\/])\/[a-z]{2,}(?: \d+)?/gi, (m) => (/^\/(?:and|or|a|b|i|em|day|week|h|s|min)\b/i.test(m) ? m : poser(null, m, 1)));
    for (const [r, b] of R.DEBUT) if (ici(r)) t = t.replace(r, b);
    if (DITS.size !== nDits) { nDits = DITS.size; reDits = lit([...DITS.keys()]); }
    if (reDits) t = t.replace(reDits, (m) => poser(null, DITS.get(m), 1));
    t = t.replace(reGarde, (m) => poser(null, m, 1));
    const hors = (f) => t.split(/(<a id=\d+>.*?<\/a>)/).map((p, i, L) => (i % 2 ? p : f(((i < L.length - 1) || suite) && /\d\s$/.test(p) ? p + '\u2063' : p).replace(/\u2063/g, ''))).join(''); // « at 2 [Doigts de givre] » n'est pas un niveau
    t = hors((p) => {
      const sp = a1(X.specs, p.trim()); if (sp) return p.match(/^\s*/)[0] + '⟦' + sp + '⟧' + p.match(/\s*$/)[0]; // « Arms <b>17</b> talents »
      p = propre(p); for (const [r, b] of R.AVANT) if (ici(r)) p = p.replace(r, b); for (let q = ''; q !== p;) { q = p; p = p.replace(/⟦([^⟦⟧]*)⟦([^⟦⟧]*)⟧/g, '⟦$1$2'); }
      p = p.replace(reDuo, (m, s, c) => '⟦' + (/s$/.test(m) ? pl(X.classes[c], 1) : X.classes[c]) + ' ' + X.specs[s] + '⟧');
      p = p.split(/(⟦[^⟧]*⟧)/).map((q, i) => (i % 2 ? q : q.replace(reNoms, (m) => '⟦' + X.noms[m] + '⟧'))).join('');
      p = p.split(/(⟦[^⟧]*⟧)/).map((q, i) => (i % 2 ? q : q.replace(reJargon, (m) => '⟦' + (X.jargon[m.toLowerCase()] || m) + '⟧'))).join('');
      if (SPE) p = p.split(/(⟦[^⟧]*⟧)/).map((q, i) => (i % 2 ? q : q.replace(SPE[0], SPE[1]))).join('');
      p = p.split(/(⟦[^⟧]*⟧)/).map((q, i) => (i % 2 ? q : q.replace(reClasse, (m, c, s) => pl(X.classes[c], s)))).join('');
      for (const [r, b] of R.POSES) p = p.replace(r, b);
      const mots = PHR.match(/\p{L}{2,}/gu) || []; // un nom propre inconnu, au milieu d'une vraie phrase : gardé tel quel
      if (mots.length > 7 && mots.filter((x) => /^\p{Lu}/u.test(x)).length / mots.length < 0.42) p = p.split(/(⟦[^⟧]*⟧)/).map((z, i) => (i % 2 ? z : z.replace(/(?<=[\p{L}\d,;)"“] )\p{Lu}[\p{Ll}'’-]+(?: (?:of|of the|the) (?=\p{Lu}\p{Ll})| (?=\p{Lu}\p{Ll}))(?:\p{Lu}[\p{Ll}'’-]+(?: (?=\p{Lu}\p{Ll}))?)+/gu, (n) => { const w = n.trim().split(/ /), inc = w.filter((x) => !R.COURANTS.has(x.toLowerCase().replace(/['’]s?$/, '')) && !Object.hasOwn(X.classes, x.replace(/s$/, '')) && !Object.hasOwn(X.specs, x)); return inc.length && inc.length >= w.filter((x) => /^\p{Lu}/u.test(x)).length / 2 ? '⟦' + n.trim() + '⟧' + (/ $/.test(n) ? ' ' : '') : n; }).replace(/(?<=\b(?:in|at|from|near|to|inside|outside) (?:the )?)\p{Lu}\p{Ll}{3,}(?![\p{L}'’-]| \p{Lu})/gu, (n) => (R.COURANTS.has(n.toLowerCase()) || R.COURANTS.has(n.toLowerCase().replace(/s$/, '')) || Object.hasOwn(X.classes, n.replace(/s$/, '')) || Object.hasOwn(X.specs, n) ? n : '⟦' + n + '⟧')))).join('');
      return p;
    });
    return t.replace(/⟦([^⟧]*)⟧/g, (m, x) => poser(null, x, /^(?:DoTs?$|(?:US|EU|CN|KR|TW|victoires honorables)$|(?:RP|PvP|Normal) |(?:Démoniste|Paladin|Guerrier|Voleur|Prêtre|Mage|Chaman|Chasseur|Druide|Moine|Chevalier|Évocateur)s? )/.test(x)));
  }
  const finit = (t) => { for (const [r, b] of R.APRES) t = t.replace(r, b); if (reApres) t = t.replace(reApres, (m) => maj1(BQ.apres[qk(m)] || m, m)); return lieuxT(t); };
  const LX = Object.entries(R.LIEUX).map(([g, r]) => [g, r.source.replace(/^\^/, '')]);
  // les lieux au milieu du texte : « sur Repaire d'Onyxia » -> « sur le Repaire d'Onyxia »
  function lieuxT(t) {
    for (const [g, src] of LX) { const A = { m: 'le ', f: 'la ', p: 'les ' }[g], D = { m: 'du ', f: 'de la ', p: 'des ' }[g], U = { m: 'au ', f: 'à la ', p: 'aux ' }[g];
      t = t.replace(new RegExp('(?<!\\p{L})(dans|via|vers|par|sur|pour|avec|sous|rejoindre|atteindre|nettoyer|terminer|visiter|quitter|et|ou|que) (?=' + src + ')', 'gu'), (m) => m + A).replace(new RegExp('(?<!\\p{L})(?:de |d[\'’])(?=' + src + ')', 'gu'), D).replace(new RegExp('(?<!\\p{L})à (?=' + src + ')', 'gu'), U).replace(new RegExp('(?<!\\p{L})entrer (?=' + src + ')', 'gu'), 'entrer dans ' + A)
        .replace(new RegExp('(^|[.!?] )(?=' + src + "[^.,;:]{0,32}? (?:n['’]|est|sera|était|a|aura|se|contient|compte|propose|offre|dispose|abrite|reste|ouvre|peut)(?!\\p{L}))", 'gu'), (m, a) => a + A[0].toUpperCase() + A.slice(1)); }
    return t;
  }
  const nombres = (s) => (s.replace(/<[^>]*>/g, ' ').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').replace(/(\d)[\s\u00a0\u202f](?=\d{3}\b)/g, '$1').match(/\d+(?:[.,]\d+)?/g) || []).map((x) => x.replace(',', '.').replace(/\.0+$/, '')).sort().join(' ');
  const LETTRES = { 1: /(?<!\p{L})une?(?!\p{L})/iu, 2: /deux/i, 3: /trois/i, 4: /quatre/i, 5: /cinq/i, 6: /six/i, 8: /huit/i, 10: /dix/i };
  const memesNombres = (a, b) => { const A = nombres(a).split(' ').filter(Boolean), B = nombres(b).split(' ').filter(Boolean); for (const n of A) { const i = B.indexOf(n); if (i >= 0) B.splice(i, 1); else if (!(LETTRES[n] && LETTRES[n].test(b))) return false; } return !B.length || /\b(one|two|three|four|five|six|eight|ten|hundred|second|first|half)\b/i.test(a); };
  const dejaFr = (s) => { const f = (s.match(/(?<!\p{L})(le|la|les|des|une|est|sont|vous|votre|dans|avec|pour|que|qui|sur|et)(?!\p{L})/giu) || []).length, e = (s.match(/\b(the|and|you|your|with|for|that|is|are|of|to|in|on)\b/gi) || []).length; return f > 2 && f > e * 2; };

  // découpe : suites d'éléments « en ligne » entre deux blocs
  const enLigne = (n) => {
    if (ESBLOC.has(n.tagName)) return false;
    if (!WH && n.tagName === 'SPAN' && n.textContent.length < 60 && (/^(P|LI)$/.test((n.parentElement || n).tagName) || nomEl(n))) { const d = getComputedStyle(n).display; if (/^inline/.test(d)) return true; }
    if (n.querySelector && n.querySelector(BLOC)) return false;
    if (n.tagName === 'A' || n.tagName === 'B' || n.tagName === 'I' || n.tagName === 'EM' || n.tagName === 'STRONG') { const d = getComputedStyle(n).display; return d !== 'block' && d !== 'flex' && d !== 'grid'; }
    return /^(inline|contents)$/.test(getComputedStyle(n).display);
  };
  const saute = (n) => SAUTE.has(n.tagName) || (n.matches && n.matches(SAUTE_SEL));
  // un paragraphe entier en italique ou en gras : on lit ses phrases une par une, comme un paragraphe ordinaire
  const deballe = (r) => { const v = r.filter((n) => /\S/.test(n.textContent) || (n.nodeType === 1 && n.querySelector('*'))); return v.length === 1 && v[0].nodeType === 1 && /^(I|EM|B|STRONG)$/.test(v[0].tagName) && !v[0].id && /[.!?:]\s+\S/.test(v[0].textContent) && v[0].textContent.length > 60 ? deballe([...v[0].childNodes]) : r; };
  function morceaux(el, L = []) {
    let cur = []; const fin = () => { if (cur.some((n) => !(n.nodeType === 1 && saute(n)) && /\p{L}{2}/u.test(n.textContent))) L.push(deballe(cur)); cur = []; };
    for (const n of [...el.childNodes]) {
      if (n.nodeType === 3) cur.push(n);
      else if (n.nodeType === 1) { if (saute(n)) { if (!/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(n.tagName)) fin(); continue; } if (enLigne(n)) cur.push(n); else { fin(); if (n.tagName !== 'BR') morceaux(n, L); } }
    }
    fin(); return L;
  }

  // ---------- traduction d'un morceau ----------
  const SOURCE = new WeakMap(); // texte affiché -> phrase anglaise d'origine, pour signaler une mauvaise traduction
  const retient = (en, L) => { const e = { en, n: L }; for (const x of L) SOURCE.set(x, e); };
  const FAIT = new WeakSet(), MEMO = new Map();
  let TR = null; const bilan = { ok: 0, titre: 0, garde: 0, ratés: [] };
  async function traduit(src) { if (MEMO.has(src)) return MEMO.get(src); const o = await TR.translate(src); MEMO.set(src, o); return o; }
  const etiq = (s) => [...s.matchAll(/<a id=["']?(\d+)["']?>/gi)].map((m) => +m[1]).sort((a, b) => a - b).join();
  const bon = (src, out) => etiq(src) === etiq(out) && (out.match(/<\/a>/gi) || []).length === (src.match(/<\/a>/g) || []).length && memesNombres(src, out) && out.replace(/<[^>]*>/g, '').length > src.replace(/<[^>]*>/g, '').length * 0.45;
  // Deux façons de traduire chaque phrase, on garde la meilleure.
  const plat = (s, M) => s.replace(/<a id=(\d+)>([^<]*)<\/a>/g, (m, i, x) => (M[i][0] || M[i][2] ? m : x[0].toUpperCase() + x.slice(1)));
  const nu = (s) => s.replace(/<[^>]*>/g, '');
  const reste = (s) => (nu(s).match(/\b(the|and|your|you|with|for|that|this|which|are|is|will|have|has|when|while|should|from|into|more|than|be|of|to|it|as|by|deals?|use|cast)\b/gi) || []).length;
  function note(src, out, M, brut) {
    if (!bon(src, out)) return 99; const a = nu(src), b = nu(out); let n = Math.max(0, 1.02 - b.length / a.length) * 9 + Math.max(0, b.length / a.length - 1.5) * 3 + reste(out) * 1.2;
    if (a.trim() === b.trim() && a.trim().split(/\s+/).length > 3) n += 7; // rendu tel quel : pas traduit
    if (b.length > 120 && (b.length / a.length > 1.75 || b.indexOf(b.slice(20, 60), 60) > 0 || b.indexOf(b.slice(b.length >> 2, (b.length >> 2) + 40), (b.length >> 2) + 40) > 0)) n += 6; // phrase répétée
    if (R.ABSURDE.test(b)) n += 3; const bas = b.toLowerCase();
    if (brut) for (const m of brut.matchAll(/<a id=(\d+)>([^<]*)<\/a>/g)) if (!M[m[1]][0] && !bas.replace(/['’]/g, '').includes(m[2].toLowerCase().replace(/['’]/g, '').slice(0, 7))) n += 0.8;
    return n;
  }
  // ce qu'il reste à traduire une fois les noms français retirés
  const vide = (p, M) => !/[a-z]{2}/i.test(p.replace(/<a id=(\d+)>([^<]*)<\/a>/g, (m, i, x) => (M[i][1] !== null ? '' : ' ' + x + ' ')).replace(/<[^>]*>/g, ''));
  async function essai(p, M) {
    const env = p.match(/^<a id=(\d+)>([^<]+)<\/a>(\s*[.!?:]*)$/); // toute la phrase est en gras ou en couleur
    if (env && M[env[1]][0] && M[env[1]][1] === null && / /.test(env[2])) { const o = await essai(env[2], M); return o ? `<a id=${env[1]}>${o}</a>${env[3]}` : null; }
    if (vide(p, M)) return p;
    const A = await traduit(p); let best = A, n = note(p, A, M); const q = plat(p, M);
    if (q !== p && n > 0.15) { const B = await traduit(q), k = note(q, B, M, p); if (k < n) { best = B; n = k; } }
    if (n > 2.5 && /[;,–—]| - /.test(q)) { // phrase longue mal partie : on la coupe en deux
      const c = q.split(/(?<=[;,–—]|\s-)\s+(?=(?:and|but|or|which|so|then|because|while|if|when|with|as|to|you|it|this|use)\b)/i); if (c.length > 1 && c.every((x) => (x.match(/<a /g) || []).length === (x.match(/<\/a>/g) || []).length)) { const o = []; for (const x of c) { const y = await traduit(x); o.push(bon(x, y) ? y.replace(/^\p{Lu}(?=\p{Ll})/u, (z) => (o.length ? z.toLowerCase() : z)).replace(/[.]$/, (z) => (x.endsWith('.') ? z : '')) : x); } const C = o.join(' '), k = note(q, C, M, p); if (k < n) { best = C; n = k; } }
    }
    if (n >= 6 && /\([^()]{8,}\)/.test(q)) { // une longue parenthèse le bloque : à part
      const c = q.split(/\s*(\([^()]{8,}\))/); if (c.every((x) => (x.match(/<a /g) || []).length === (x.match(/<\/a>/g) || []).length)) { const o = []; for (const x of c) { if (!/[a-z]{2}/i.test(x)) { o.push(x); continue; } if (x[0] === '(') { const y = await traduit(x.slice(1, -1)); o.push(' (' + y.replace(/^\p{Lu}(?=\p{Ll})/u, (z) => z.toLowerCase()).replace(/\.$/, '') + ')'); } else o.push((await traduit(x)).replace(/[.]$/, (z) => (/\.$/.test(x) ? z : ''))); } const y = o.join(''), k = note(q, y, M, p); if (k < n) { best = y; n = k; } } }
    if (n >= 6 && /, /.test(q)) { // le traducteur rend parfois la phrase telle quelle : morceau par morceau, ça passe
      const c = q.split(/(?<=,)\s+/); if (c.every((x) => (x.match(/<a /g) || []).length === (x.match(/<\/a>/g) || []).length)) { const o = []; for (const x of c) o.push((await traduit(x)).replace(/^\p{Lu}(?=\p{Ll})/u, (z) => (o.length ? z.toLowerCase() : z))); const y = o.join(' '), k = note(q, y, M, p); if (k < n) { best = y; n = k; } } }
    if (n >= 6) for (const v of [q[0].toLowerCase() + q.slice(1), q.replace(/[!.]+$/, ''), 'I think ' + q[0].toLowerCase() + q.slice(1)]) { let o = await traduit(v); if (/^I think /.test(v)) { if (!/^je pense qu/i.test(o)) continue; o = o.replace(/^je pense qu(?:e |['’])/i, ''); } o = o[0].toUpperCase() + o.slice(1); const k = note(q, o, M, p); if (k < n) { best = o; n = k; } if (n < 3) break; }
    if (n >= 6) { const st = []; const z = p.replace(/<a id=(\d+)>|<\/a>/g, (m, i) => { if (i === undefined) return st.pop() ? '' : m; const f = M[i][0] && M[i][1] === null && !M[i][0].matches('a') && !M[i][0].querySelector('img,svg'); st.push(f); return f ? '' : m; }); if (z !== p) { const o = await traduit(z), k = note(z, o, M); if (k < n) { best = o; n = k; } }
      if (n >= 6) { const N = {}; const y = z.replace(/<a id=(\d+)>([^<]*)<\/a>/g, (m, i, x) => { N[i] = x; return 'Zq' + i; }); if (!/</.test(y)) { const o = (await traduit(y)).replace(/zq\s?(\d+)/gi, (m, i) => (N[i] === undefined ? m : `<a id=${i}>${N[i]}</a>`)), k = note(z, o, M); if (k < n) { best = o; n = k; } } } }
    return n < 6 ? best : null;
  }
  function decoupe(src) {
    const P = src.split(/(?<=[.!?](?:<\/a>|[)"”])?)\s+(?=(?:<a id=\d+>)?["“(]?[A-Z0-9<])/), Q = []; let b = '';
    for (const p of P) { b += (b ? ' ' : '') + p; if ((b.match(/<a /g) || []).length === (b.match(/<\/a>/g) || []).length && !/\b(e\.g|i\.e|vs|incl|approx)\.$/i.test(b)) { Q.push(b); b = ''; } } if (b) Q.push(b);
    return Q;
  }
  // une majuscule au milieu d'une phrase, absente du texte préparé, n'a rien à faire là
  const minus = (o, src) => { const L = new Set(nu(src).match(/\p{Lu}\p{Ll}*/gu) || []); o = o.replace(/((?<![.!?:]\s*)<\/a>|[\p{L},;])( )(\p{Lu}\p{Ll}*)(?![\p{L}\d.])(?![^<]*<\/a>)/gu, (m, a, e, w) => (L.has(w) ? m : a + e + w.toLowerCase())); return /^[A-Z]/.test(src) ? o.replace(/^\p{Ll}/u, (m) => m.toUpperCase()) : o; };
  async function phrase(src, M) {
    const Q = decoupe(src);
    const S = []; let n = 0; for (const p of Q) { const o = await essai(p, M); if (o) n++; S.push(o ? minus(o, p) : p); if (!o && bilan.ratés.length < 40) bilan.ratés.push(p.slice(0, 160)); }
    return n ? S.join(' ') : null;
  }
  const poseNom = (el, nom) => { const w = document.createTreeWalker(el, 4); let x, g = null; while ((x = w.nextNode())) { if (/\S/.test(x.nodeValue) && (!g || x.nodeValue.length > g.nodeValue.length)) g = x; } if (g) { // le nom peut être coupé en deux (« Iron » puis « Will ») : le reste s'efface, sauf un rang ou un nombre
    const w2 = document.createTreeWalker(el, 4); while ((x = w2.nextNode())) if (x !== g && /\p{L}/u.test(x.nodeValue) && !/\d|rank|rang/i.test(x.nodeValue)) { x.nodeValue = ''; }
    g.nodeValue = g.nodeValue.match(/^\s*/)[0] + nom + g.nodeValue.match(/\s*$/)[0]; FAIT.add(g); } };
  const vu = {};
  const reMots = lit(Object.keys(R.MOTS));
  function texte(t) { // texte final, avec au plus deux explications par mot et par page
    const f = document.createDocumentFragment(); let p = 0; const add = (s) => { if (s) { const n = document.createTextNode(s); FAIT.add(n); f.append(n); } };
    if (MZT.mots) for (const m of t.matchAll(reMots)) { if ((vu[m[0]] = (vu[m[0]] || 0) + 1) > 2) continue; add(t.slice(p, m.index)); const s = document.createElement('span'); s.className = 'mzt-mot'; s.dataset.mzt = R.MOTS[m[0]]; s.tabIndex = 0; const n = document.createTextNode(m[0]); FAIT.add(n); s.append(n); f.append(s); p = m.index + m[0].length; }
    add(t.slice(p)); return f;
  }
  // un morceau déjà repris par l'autre passage n'est jamais refait : sinon la phrase s'affiche deux fois
  const perime = (run) => run.some((n) => !n.isConnected || n.parentNode !== run[0].parentNode) || run.every((n) => { if (n.nodeType === 3) return !/\p{L}/u.test(n.nodeValue) || FAIT.has(n); const w = document.createTreeWalker(n, 4); let x; while ((x = w.nextNode())) if (/\p{L}/u.test(x.nodeValue) && !FAIT.has(x)) return false; return true; });
  // un nom d'objet affiché dans son propre lien : le nom officiel, sinon l'anglais, jamais une invention
  const limace = (t) => t.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const SANSNUM = '.gear-item .normal-text,[class*=comboSlag]~[class*=comboNavn],[class*=transmog_settNavn],[class*=panelSett] a,[class*=transmog_rekke] a>span,[class~="q-common"],[class~="q-uncommon"],[class~="q-rare"],[class~="q-epic"],[class~="q-legendary"]';
  const etiquetee = (run) => {
    if (WH) return null; const p = run[0].parentElement; if (!p) return null; const b = net(run.map((n) => n.textContent).join('')).trim(); let e = p;
    for (let i = 0; e && i < 3; i++, e = e.parentElement) { if (net(e.textContent).trim() !== b) break; if (CLEF.has(e)) { const f = nomClef(e); return [b, f === b ? '' : f]; } }
    if (/raidbots\.com$/.test(location.hostname) && /^[A-Z]/.test(b) && NOM_PROPRE.test(b.replace(/[-–:,]/g, '')) && /['’]s |\bof\b|['’]\p{Ll}/u.test(b) && !titre(b) && !seul(b)) return [b, DITS.get(b) || nomFr(b)];
    return p.closest(SANSNUM) && /^[A-Z]/.test(b) && b.length < 80 ? [b, DITS.get(b) || nomFr(b) || seul(b)] : null;
  };
  const objet = (run) => { const q = etiquetee(run); if (q) return q; const a = !WH && run[0].parentElement && run[0].parentElement.closest('a[href*="/items/"]'), b = a && net(run.map((n) => n.textContent).join('')).trim(), m = b && a.href.match(/\/items\/\d+-([^/?#]+)/); return m && (limace(b) === m[1] || limace(b.replace(/['’]/g, ' ')) === m[1]) ? [b, NOMS.get(cle(a)) || a1(BQ.noms, b) || ''] : null; };
  // « PvP Alliance EU » : le nom du marché, tel qu'il est écrit dans les listes du site
  const MARCHE = /^(?:RP PvP|Roleplay PvP|Normal|PvP|RP|Roleplay) (?:Alliance|Horde)(?: (?:US|EU|CN|KR|TW))?$/;
  // Mobalytics écrit la phrase avec des trous, puis ajoute les noms de sorts : on attend qu'ils soient là (4 s au plus)
  const TROU = '[data-lexical-decorator]', DEPUIS = new WeakMap();
  const troue = (run) => run.some((n) => n.nodeType === 1 && [n, ...n.querySelectorAll(TROU)].some((e) => e.matches(TROU) && !/\S/.test(e.textContent) && !e.querySelector('img,svg,video,iframe,canvas')));
  const attend = (run) => {
    const b = run[0].parentElement; if (!b || !troue(run)) return false; if (!DEPUIS.has(b)) DEPUIS.set(b, Date.now()); if (Date.now() - DEPUIS.get(b) > 4000) return false;
    MZT.enCours++; if (MZT.suit) MZT.suit(); setTimeout(() => { neufs.add(b); reprend(0); MZT.enCours--; if (MZT.suit) MZT.suit(); }, 400); return true;
  };
  async function morceau(run) {
    if (perime(run) || attend(run)) return;
    const pleins = run.filter((n) => /\p{L}/u.test(n.textContent)); if (!pleins.length) return;
    const brut = net(run.map((n) => n.textContent).join('')).trim();
    const txts = []; for (const n of run) { if (n.nodeType === 3) txts.push(n); else { const w = document.createTreeWalker(n, 4); let x; while ((x = w.nextNode())) txts.push(x); } }
    if (txts.filter((x) => /\p{L}/u.test(x.nodeValue)).every((x) => FAIT.has(x)) || dejaFr(brut)) return;
    const ob = objet(run); if (ob || MARCHE.test(brut)) { if (ob && ob[1]) for (const n of run) if (/\S/.test(n.textContent)) { if (n.nodeType === 3) n.nodeValue = ob[1]; else poseNom(n, ob[1]); break; } txts.forEach((x) => FAIT.add(x)); return; }
    // titres et petits boutons : dictionnaire exact
    const seuls = txts.filter((x) => /\S/.test(x.nodeValue)); const T = seuls.length === 1 && (titre(brut) || seul(brut) || liste(brut));
    if (T) { const x = seuls[0]; x.nodeValue = x.nodeValue.match(/^\s*/)[0] + T + x.nodeValue.match(/\s*$/)[0]; FAIT.add(x); retient(brut, [x]); bilan.titre++; return; }
    if (/^[\d\s.,:%+\-–/()xX]*$/.test(brut) || /^\S+ ?[-–] ?.{3,30} \((eu|us|kr|tw|cn)\)$/i.test(brut) || /^[^\p{L}]*[^\x00-\u024f]/u.test(brut)) return; // nombres, « perso - royaume (EU) », autres alphabets
    if (/^\s*(?:#show|\/(?:cast|use|tar|target|petattack|equipslot|castsequence|startattack|stopcasting|click|run|script)\b)|\[(?:@|mod|nochanneling|pet:)/i.test(brut)) { txts.forEach((x) => FAIT.add(x)); return; } // macros : telles quelles
    if (!WH && seuls.length === 1 && !/\s/.test(brut) && !dejaFr(brut)) { txts.forEach((x) => FAIT.add(x)); return; } // un mot inconnu tout seul (pseudo, nom) : on n'invente rien
    const M = [], avant = [], apres = []; const pose = (el, t, g) => { M.push([el, t, g, el && t !== '•' ? qk(el.textContent) : '']); return `<a id=${M.length - 1}>${t}</a>`; };
    // Mobalytics emballe chaque bout de phrase : les emballages identiques sont retirés, puis remis autour du texte français
    const allure = (n) => { const c = getComputedStyle(n); return [c.color, c.fontWeight, c.fontStyle, c.fontSize, c.backgroundColor, c.textDecorationLine].join(); };
    const nus = WH ? [] : run.filter((n) => n.nodeType === 1 && n.tagName === 'SPAN' && !n.childElementCount && !n.id && /\S/.test(n.textContent) && !nom(n)); const base = nus.sort((a, b) => b.textContent.length - a.textContent.length)[0], air = base && allure(base); const enrobe = (f) => { if (!base) return f; const e = base.cloneNode(false); e.append(f); return e; };
    const lire = (n) => {
      if (n.nodeType === 3) return n.nodeValue.replace(/[<>]/g, ' '); if (n.nodeType !== 1) return '';
      if (n.tagName === 'WBR') return ''; // « mail/<wbr>plate » : simple endroit où couper la ligne
      if (!/\S/.test(n.textContent) && !n.querySelector('*')) return ' ';
      if (!/\S/.test(n.textContent) || saute(n)) return pose(n, '•');
      if (n.tagName !== 'A' && !n.childElementCount && R.INSISTE.test(n.textContent.trim())) return n.textContent;
      const k = nom(n); if (k) return pose(n, k);
      if (base && n.tagName === 'SPAN' && !n.childElementCount && !n.id && allure(n) === air) return n.textContent.replace(/[<>]/g, ' ');
      if (!WH && n.tagName === 'SPAN' && !n.childElementCount && n.parentElement && !n.id) { // simple enveloppe sans style à elle : inutile de la garder à part
        const c = getComputedStyle(n), b = getComputedStyle(n.parentElement); if (c.color === b.color && c.fontWeight === b.fontWeight && c.fontStyle === b.fontStyle && c.backgroundColor === 'rgba(0, 0, 0, 0)' && c.textDecorationLine === 'none') return n.textContent.replace(/[<>]/g, ' '); }
      const i = M.length; M.push([n, null]); return `<a id=${i}>` + [...n.childNodes].map((c) => (c.nodeType === 1 && !/\S/.test(c.textContent) ? '' : lire(c))).join('') + '</a>';
    };
    // éléments sans texte (icônes) au début et à la fin : on n'y touche pas
    const corps = run.slice(); while (corps.length && !/\S/.test(corps[0].textContent)) avant.push(corps.shift()); while (corps.length && !/\S/.test(corps[corps.length - 1].textContent)) apres.unshift(corps.pop());
    const tourne = seuls.length === 1 && corps.length === 1 && corps[0].nodeType === 3 ? retourne(brut) : '';
    let s = tourne || net(corps.map(lire).join('')).replace(/([a-z]{3}[.!?])(?=[A-Z][a-z])/g, '$1 '); const d = s.match(/^\s*/)[0], q = s.match(/\s*$/)[0]; s = s.trim();
    s = s.replace(/<a id=(\d+)>([^<]*)<\/a>s(?![\p{L}'’])/gu, (m0, i, x) => { if (!M[i][0] || M[i][1] === null) return m0; M[i][1] = pluFr(M[i][1]); PLUR.add(M[i][0]); return `<a id=${i}>${M[i][1]}</a>`; }); // « <lien>Champion</lien>s »
    // « Niveaux 10–14 : Corruption améliorée » puis la phrase : deux morceaux
    let tete = ''; const mt = s.match(/^(?:<a id=(\d+)>)?\s*Level(s?) (\d+)(?:\s?[–-]\s?(\d+))?\s*:?\s*(?:<\/a>)?\s*:?\s*(?:<a id=\d+>[\s:•]*<\/a>\s*)*:?\s*(<a id=\d+>[^<]*<\/a>)(?:\s*&\s*(<a id=\d+>[^<]*<\/a>))?\s+(?=\S)/u);
    if (mt) { const g = `Niveau${mt[4] ? 'x' : ''} ${mt[3]}${mt[4] ? '-' + mt[4] : ''}\u00a0:`; tete = `${mt[1] ? `<a id=${mt[1]}>${g}</a>` : g} ${mt[5]}${mt[6] ? ' et ' + mt[6] : ''}. `; s = s.slice(mt[0].length).replace(/^(Gives|Increases|Buffs|Allows|Reduces|Lets|Makes)\b/i, (m) => 'It ' + m.toLowerCase()).replace(/^\p{Ll}/u, (m) => m.toUpperCase()); }
    // une phrase de la banque est prise telle quelle ; les autres passent par le dictionnaire puis Chrome
    // Dans la banque : {nom} = un nom officiel, [mot] = un lien ordinaire, *c* = spé et classe, *k* = classe, *n* = un nombre (*cs*, *ks* au pluriel).
    // Un lien vers une zone peut être écrit {nom} ou [mot] : on essaie les deux.
    const estZone = (k) => { const e = M[k][0], l = e && e.closest && e.closest('a'); return !!l && /[/?&]zone=\d/.test(l.getAttribute('href') || ''); };
    const banque = (p) => banque1(p, (k) => !!M[k][3]) || (/<a id=/.test(p) ? banque1(p, (k) => !!M[k][3] && !estZone(k)) : '');
    const banque1 = (p, off) => {
      const brutP = p.replace(/<a id=(\d+)>([^<]*)<\/a>/g, (m, k) => (off(k) ? '{' + M[k][3] + '}' : M[k][3] && estZone(k) ? M[k][3] : m)).replace(/<[^>]*>/g, ''); let tpl = a1(BQ.phrases, qk(brutP));
      if (!tpl) tpl = modele(brutP);
      if (!tpl) return '';
      const tous = [...p.matchAll(/<a id=(\d+)>/g)].map((k) => +k[1]), ids = tous.filter(off), liens = tous.filter((k) => !off(k) && M[k][0] && M[k][0].matches && M[k][0].matches('a'));
      if ((tpl.match(/\[[^\]]+\]/g) || []).length !== liens.length) return '';
      const pris = new Set(); let rate = false; const o = tpl.replace(/\{([^}]+)\}/g, (m, n) => { const k = ids.find((q) => !pris.has(q) && M[q][3] === qk(n)); if (k === undefined) { rate = true; return n; } pris.add(k); return `<a id=${k}>${M[k][1]}</a>`; }).replace(/\[([^\]]+)\]/g, (m, x) => { const k = liens.shift(); if (M[k][1] !== null) M[k][1] = x; return `<a id=${k}>${x}</a>`; });
      return rate || pris.size !== ids.length ? '' : o;
    };
    // « sacrifice the [Summon Imp] » : dans une phrase, on parle du démon ou de la pierre, pas du sort
    const enProse = (p) => (!vide(p, M) ? p.replace(/(\S*\s*)<a id=(\d+)>([^<]*)<\/a>/g, (m, av, i, x, pos, tout) => { const f = M[i][0] && a1(R.PROSE, M[i][3]); if (!f || (!av && !pos && /^\s*[:–-]/.test(tout.slice(m.length))) || /^(cast|casting|cancel)\s*$/i.test(av)) return m; M[i][1] = f; const det = /^(?:the|an?|your|our|my|his|its|their|another|this|that|any|which|two|\d+)\s+$/i.test(av) || /<a id=\d+>$/.test(av) || !/^$|\s$/.test(av); return av + (/^will\s/i.test(av) ? 'summon the ' : det ? '' : /^pierre/.test(f) && av ? 'a ' : av ? 'the ' : 'The ') + `<a id=${i}>${f}</a>`; }) : p);
    const prep = (p) => { PHR = p.replace(/<[^>]*>/g, ' '); const T2 = p.split(/(<a id=\d+>|<\/a>)/); const prof = []; for (let i = 0; i < T2.length; i++) { const q = T2[i]; const o = q.match(/^<a id=(\d+)>$/); if (o) prof.push(+o[1]); else if (q === '</a>') prof.pop(); else if (q && !(prof.length && M[prof[prof.length - 1]][1] !== null)) T2[i] = prepare(q, pose, !T2.slice(0, i).some((x) => x && !/^</.test(x) && /\p{L}/u.test(x)), /^<a /.test(T2[i + 1] || '')); } p = enProse(T2.join('')); p = p.replace(/(^|[.!?:,] |\b(?:and|or|with|from|of|by|to|for|all|kill|summon|summons|the) )\s*<a id=(\d+)>/gi, (m, a, i) => (M[i][0] && PLUR.has(M[i][0]) && !/the $/i.test(a) ? a + (a === '' || /[.!?:] $/.test(a) ? 'The ' : 'the ') + `<a id=${i}>` : m)); for (const [r, b] of R.PHRASE) p = p.replace(r, b); return p; };
    const traite = async (p) => {
      p = prep(p); for (const [r, b] of R.DIRECT) if (r.test(p)) return p.replace(r, b);
      const seulNom = /^<a id=(\d+)>[^<]*<\/a>$/.exec(p); if ((seulNom && M[seulNom[1]][1] !== null) || vide(p, M)) return p;
      return phrase(p, M).catch(() => null);
    };
    let out; const Ph = decoupe(s), De = Ph.map(banque);
    if (De.some(Boolean)) { out = []; for (let i = 0; i < Ph.length; i++) out.push(De[i] || (await traite(Ph[i])) || Ph[i]); out = out.join(' '); } else out = await traite(s);
    if (out && tete) out = tete + out;
    if (perime(run)) return;
    if (!out) { // on garde l'anglais, mais avec les vrais noms français
      bilan.garde++; for (const n of corps) if (n.nodeType === 1) for (const a of [n, ...n.querySelectorAll('a,span')]) { const k = nom(a); if (k) poseNom(a, k); } txts.forEach((x) => FAIT.add(x)); retient(brut, txts); return;
    }
    out = out.replace(/(\p{L})\.\s*(<a id=["']?\d+["']?>[^<]{2,40}<\/a>)\s*\.\s*$/u, '$1 $2.');
    out = out.replace(/([\p{L}\d;:,.])(?=<a id=)/gu, '$1 ').replace(/<\/a>(?=[\p{L}\d])/gu, '</a> ');
    out = out.replace(/(^|[\s('’])(une|la|le) (?=<a id=["']?(\d+)["']?>)/giu, (m, p, q, i) => { const w = (M[i] && M[i][1]) || ''; if (!/^(diablotin|incube|marcheur|chasseur)(?!\p{L})/iu.test(w)) return m; return /^u/i.test(q) ? p + q.slice(0, 2) + ' ' : /^i/i.test(w) ? p + q[0] + '’' : p + q[0] + 'e '; });
    // les mots posés (sans lien) rentrent dans le texte, avec les bonnes élisions
    out = out.replace(/<a id=["']?(\d+)["']?>[^<]*<\/a>/gi, (m, i) => (M[i][0] ? m : '\u2060' + M[i][1] + '\u2061')).replace(/(\p{L})\. \u2060([^\u2061]*)\u2061\s*\./gu, '$1 \u2060$2\u2061.')
      .replace(/\u2061(?=[\p{L}\d(])/gu, '\u2061 ').replace(/([\p{L}\d,])\u2060/gu, '$1 \u2060')
      .replace(/(^|[\s(])(le|la|de|que|ne|se) \u2060(?=[aeiouyàâéèêîôûAEIOUYÀÂÉÈÊÎÔÛ])/gi, (m, p, q) => p + q.slice(0, -1) + '’')
      .replace(/(^|[\s(])(l|d|qu)['’] ?\u2060(?=[^aeiouyàâéèêîôûAEIOUYÀÂÉÈÊÎÔÛ])/gi, (m, p, q) => p + ({ l: 'le', L: 'Le', d: 'de', D: 'De', qu: 'que', Qu: 'Que' }[q] || q) + ' ')
      .replace(/(^|[\s(])à l['’]\u2060(?=éclats|effets)/gi, '$1aux \u2060').replace(/(^|[\s(])l['’]\u2060(?=éclats|charges|points|effets)/gi, '$1les \u2060').replace(/(^|[\s(])(la|l['’]) ?\u2060(?=(?:Démoniste|Paladin|Guerrier|Voleur|Prêtre|Mage|Chaman|Chasseur|Druide|Moine|Chevalier) )/g, '$1le \u2060')
      .replace(/(^|[.!?] |\b(?:pour|que|comme|avec|par|plus|contre|est) )\u2060(?=(Démoniste|Paladin|Guerrier|Voleur|Prêtre|Mage|Chaman|Chasseur|Druide|Moine|Chevalier)(s?) )/g, (m, a, c, p) => a + (p ? 'les ' : 'le ') + '\u2060')
      .replace(/(^|[.!?] )(<a id=["']?\d+["']?>)(Démoniste|Paladin|Guerrier|Voleur|Prêtre|Mage|Chaman|Chasseur|Druide|Moine|Chevalier de la mort)(<\/a>)(?= (?:est|a|peut|doit|utilise|possède|reste|gagne)\b)/g, '$1Le $2$3$4')
      .replace(/(^|\s)de le \u2060/g, '$1du ').replace(/(^|\s)de les \u2060/g, '$1des ').replace(/(^|\s)à le \u2060/g, '$1au ').replace(/[\u2060\u2061]/g, '');
    // reconstruction
    if (!run[0].parentNode) return;
    const racine = document.createDocumentFragment(), pile = [racine]; let c = 0; const re = /<a id=["']?(\d+)["']?>|<\/a>/gi; const parts = []; let m; while ((m = re.exec(out))) { parts.push(out.slice(c, m.index), m[0], m[1]); c = m.index + m[0].length; } parts.push(out.slice(c));
    // les textes passent par les retouches, en gardant les espaces du bord
    const ret = (t) => { const a = t.match(/^\s*/)[0] ? ' ' : '', z = t.length > 1 && /\s$/.test(t) ? ' ' : ''; const b = finit(t.trim()); return /\S/.test(b) ? (/^[\u00a0]?[.,;:!?]/.test(b) && !/^[\u00a0]/.test(b) ? '' : a) + b + z : (t ? ' ' : ''); };
    const icones = new Map(); for (const [el] of M) if (el && !nom(el)) icones.set(el, [...el.childNodes].filter((x) => x.nodeType === 1 && !/\S/.test(x.textContent)));
    const marque = document.createComment('mzt'); corps[0].before(marque); corps.forEach((n) => n.remove());
    let saut = null;
    for (let i = 0; i < parts.length; i += 3) {
      if (saut === null && parts[i]) pile[pile.length - 1].append(pile.length === 1 ? enrobe(texte(ret(parts[i]))) : texte(ret(parts[i])));
      const b = parts[i + 1]; if (!b) continue;
      if (b === '</a>' || b === '</A>') { if (saut !== null && --saut === 0) saut = null; else if (saut === null && pile.length > 1) pile.pop(); continue; }
      const [el, t] = M[+parts[i + 2]]; if (saut !== null) { saut++; continue; }
      if (!el) { pile[pile.length - 1].append(texte(t)); saut = 1; } else if (t !== null) { if (t !== '•') { poseNom(el, t); fr(el); } pile[pile.length - 1].append(el); saut = 1; } else { el.replaceChildren(...(icones.get(el) || [])); pile[pile.length - 1].append(el); pile.push(el); }
    }
    if (d) racine.prepend(' '); if (q) racine.append(' ');
    recolle(racine);
    // majuscule au début
    const w = document.createTreeWalker(racine, 4); let x; while ((x = w.nextNode())) if (/\S/.test(x.nodeValue)) { if (/^[A-Z"“(]/.test(brut)) { const y = x.nodeValue.replace(/^(\s*["“(«]?\s*)(\p{Ll})/u, (m0, a, b) => a + b.toUpperCase()); if (y !== x.nodeValue) x.nodeValue = y; } break; }
    const poses = [], w2 = document.createTreeWalker(racine, 4); while ((x = w2.nextNode())) poses.push(x); retient(brut, poses);
    marque.replaceWith(racine); bilan.ok++;
  }
  // « de le », « l’Démoniste » : retouches entre deux morceaux de texte voisins
  const VERBE = /^\s*(?:n['’]|est|sera|était|a|aura|avait|se|s['’]|contient|compte|propose|offre|possède|dispose|abrite|reste|devient|ouvre|donne|réinitialise|peut|doit)(?!\p{L})/u;
  const genre = (t) => (R.LIEUX.m.test(t) ? 'm' : R.LIEUX.f.test(t) ? 'f' : R.LIEUX.p.test(t) ? 'p' : '');
  // « dans Marécage d'Âprefange » : les lieux prennent leur article
  function lieux(f) {
    const w = document.createTreeWalker(f, 4), L = []; let x; while ((x = w.nextNode())) if (/\S/.test(x.nodeValue)) L.push(x);
    const art = { m: 'le ', f: 'la ', p: 'les ' }, de = { m: 'du ', f: 'de la ', p: 'des ' }, a = { m: 'au ', f: 'à la ', p: 'aux ' };
    // « Horde les joueurs » -> « Les joueurs de la Horde »
    L.forEach((n, i) => { const c = n.nodeValue.trim(), s = L[i + 1]; if (!/^(?:Horde|Alliance)$/.test(c) || !s || !/^\s*les joueurs(?!\p{L})/iu.test(s.nodeValue)) return; s.nodeValue = s.nodeValue.replace(/^\s*les joueurs/i, ''); const deb = !i || /[.!?]\s*$/.test(L[i - 1].nodeValue), T = (deb ? 'Les' : 'les') + ' joueurs de ' + (c === 'Horde' ? 'la ' : 'l’'); if (i) L[i - 1].nodeValue = L[i - 1].nodeValue.replace(/\s*$/, ' ' + T); else { let t = n; while (t.parentNode && t.parentNode !== f) t = t.parentNode; f.insertBefore(document.createTextNode(T), t); } });
    L.forEach((n, i) => {
      const g = genre(n.nodeValue.trim()); if (!g) return; const av = i && L[i - 1];
      if (av) av.nodeValue = av.nodeValue.replace(/(^|[\s(])(dans|via|vers|par|sur|pour|avec|sous|rejoindre|entrer dans|atteindre|nettoyer|terminer|visiter|quitter|et|ou|que) $/i, (m) => m + art[g]).replace(/(^|[\s(])(d)(?:e |['’]\s?)$/i, (m, p, d) => p + (d === 'D' ? de[g][0].toUpperCase() + de[g].slice(1) : de[g])).replace(/(^|[\s(])(à) $/i, (m, p) => p + a[g]).replace(/(^|[\s(])(entrer|accéder) $/i, (m, p, v) => p + v + (/^e/i.test(v) ? ' dans ' + art[g] : ' ' + a[g]));
      if ((!av || /[.!?]\s*$/.test(av.nodeValue)) && L[i + 1] && VERBE.test(L[i + 1].nodeValue)) { const A = art[g][0].toUpperCase() + art[g].slice(1); if (av) av.nodeValue = av.nodeValue.replace(/\s*$/, ' ' + A); else { let t = n; while (t.parentNode && t.parentNode !== f) t = t.parentNode; f.insertBefore(document.createTextNode(A), t); } }
    });
  }
  function recolle(f) { lieux(f);
    const w = document.createTreeWalker(f, 4), L = []; let x; while ((x = w.nextNode())) if (/\S/.test(x.nodeValue)) L.push(x); else if (x.nodeValue && L.length) (L[L.length - 1].vides = L[L.length - 1].vides || []).push(x);
    for (let i = 0; i + 1 < L.length; i++) {
      const a = L[i], b = L[i + 1].nodeValue.replace(/^[\s\u00a0]+/, ''); let v = a.nodeValue; const voy = /^[AEIOUYÀÂÉÈÊÎÔÛaeiouyàâéèêîôû]/.test(b) || /^h(?!éros|aut|ors|ach|âte|orde|ibou|arpie|allebarde|eaume|urle|arpon)/i.test(b);
      if (voy) v = v.replace(/(^|[\s(])(le|la|de|que|ne|se|me|te|je)\s$/i, (m, p, q) => p + q.slice(0, -1) + '’'); else v = v.replace(/(^|[\s(])(l|d|qu)['’]\s?$/i, (m, p, q) => p + ({ l: 'le', L: 'Le', d: 'de', D: 'De', qu: 'que', Qu: 'Que' }[q] || q) + ' ');
      if (/^(Démoniste|Paladin|Guerrier|Voleur|Prêtre|Mage|Chaman|Chasseur|Druide|Moine|Chevalier)/.test(b)) v = v.replace(/(^|\s)de (le )?$/i, '$1du ').replace(/(^|\s)(la|les) $/i, (m, p) => p + 'le '); 
      if (/(^|[\s(’])(l|d|qu|n|s|tandis qu|lorsqu|jusqu)’$/i.test(v)) { L[i + 1].nodeValue = b; (a.vides || []).forEach((e) => { e.nodeValue = ''; }); }
      if (/^(?:Monastère|Kraal|Donjon|Temple|Bois de la|Cratère)(?!\p{L})/u.test(b)) v = v.replace(/(^|\s)(dans|via|vers|par) $/i, '$1$2 le ').replace(/(^|\s)de $/, '$1du ').replace(/(^|\s)à $/, '$1au ');
      if (/^(?:Mortemines|Cavernes|Paluns|Carmines|Tarides)/.test(b)) v = v.replace(/(^|\s)(dans|via|vers|par) $/i, '$1$2 les ').replace(/(^|\s)de $/, '$1des ').replace(/(^|\s)à $/, '$1aux ');
      if (/^(?:Mortemines|Cavernes|Paluns|Carmines|Tarides)/.test(b)) v = v.replace(/(^|\s)(l)e $/i, '$1$2es ').replace(/(^|\s)du $/i, '$1des ').replace(/(^|\s)au $/i, '$1aux ');
      if (/^(?:Camouflage|Posture |Forme )/.test(b)) v = v.replace(/(^|\s)(d)ans $/i, (m, p, d) => p + (d === 'D' ? 'En ' : 'en '));
      if (/^(?:Tente|Bougie|Chaise|Meule|Trousse|Lame|Griffe|Bague|Cape|Robe|Ceinture|Masse|Dague|Lance|Bénédiction|Posture|Frappe|Forme|Rage|Peste|Malédiction|Vision|Connexion|Lumière|Rafale|Volée|Fureur|Prière|Gemme|Potion|Tunique|Baguette|Morsure|Marque|Flèche|Salve|Nova|Boule|Barrière|Immolation|Attaque|Arme|Épée|Aura|Imposition|Étreinte|Évasion|Embuscade)(?!\p{L})/u.test(b)) v = v.replace(/(^|\s)(le|un|du|au|ce|cet) $/i, (m, p, q) => { const r = { le: 'la ', un: 'une ', du: 'de la ', au: 'à la ', ce: 'cette ', cet: 'cette ' }[q.toLowerCase()]; return p + (q[0] === q[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1) : r); });
      if (/^(?:Marteau|Bouclier|Sceau|Jugement|Cri|Coup|Mot|Fouet|Poison|Anneau|Bâton|Casque|Fendoir|Hachoir|Tourbillon|Souhait|Châtiment|Trait|Totem|Fléau|Déluge|Sacrifice|Drain|Feu)(?!\p{L})/u.test(b)) v = v.replace(/(^|\s)(la|une|de la|à la|cette) $/i, (m, p, q) => { const r = { la: 'le ', une: 'un ', 'de la': 'du ', 'à la': 'au ', cette: 'ce ' }[q.toLowerCase()]; return p + (q[0] === q[0].toUpperCase() ? r[0].toUpperCase() + r.slice(1) : r); });
      if (/^(succube|pierre)/.test(b)) v = v.replace(/(^|\s)(le|un|du|un autre) $/i, (m, p, q) => p + ({ le: 'la ', Le: 'La ', un: 'une ', Un: 'Une ', du: 'de la ', Du: 'De la ', 'un autre': 'une autre ' })[q]);
      if (v !== a.nodeValue) a.nodeValue = v;
    }
  }
  // les infobulles Wowhead passent en français
  const fr = (a) => { if (a.tagName !== 'A') return; const w = a.getAttribute('data-wowhead') || ''; if (!/domain=/.test(w)) a.setAttribute('data-wowhead', (w ? w + '&' : '') + 'domain=' + (envDe(a.href) === 16 || ENV_PAGE === 16 ? 'fr.forever' : 'fr')); };

  // ---------- page ----------
  const RACINES = ['#main-contents', '#guide-body', '.page_content', '#content', 'main', 'article', 'body'];
  const racine = () => { for (const s of RACINES) { const e = document.querySelector(s); if (e && e.textContent.length > 300) return e; } return document.body; };
  async function passe(el, stock) {
    menus(el); if (el.closest('select,option,script,style,[contenteditable=true]')) return;
    await chercheNoms(el, stock);
    const L = morceaux(el); const h = innerHeight; const y = (r) => { const n = r.find((k) => k.nodeType === 1) || r[0].parentElement; if (!n || !n.isConnected) return 9e5; const b = n.getBoundingClientRect(); return b.width ? (b.bottom < 0 ? 5e5 - b.bottom : b.top) : 9e5; };
    // le plus proche de ce que tu lis d'abord, même si tu défiles pendant la traduction
    let T = L.map((r) => [y(r), r]).sort((a, b) => a[0] - b[0]), i = 0, haut = scrollY; const total = T.length;
    while (T.length) { const r = T.shift()[1]; if (Math.abs(scrollY - haut) > h / 2) { haut = scrollY; T = T.map((k) => [y(k[1]), k[1]]).sort((a, b) => a[0] - b[0]); } try { await morceau(r); } catch (e) { bilan.ratés.push('! ' + e.message); } if (++i % 12 === 0) { MZT.etat && MZT.etat(i / total); await new Promise((k) => setTimeout(k)); } }
  }
  // menus déroulants : dictionnaire seulement, sans toucher à la valeur que le site attend
  function menus(el) { if (WH) return; for (const o of [...el.querySelectorAll('option'), ...(el.matches('option') ? [el] : [])]) { const x = o.firstChild; if (!x || x.nodeType !== 3 || FAIT.has(x) || o.childNodes.length > 1) continue; const f = titre(o.text) || seul(o.text); FAIT.add(x); if (f && f !== o.text) { if (!o.hasAttribute('value')) o.setAttribute('value', o.value); x.nodeValue = f; } } }
  let obs = null, attente = null, neufs = new Set(), travail = Promise.resolve(), suite = Promise.resolve();
  // un bout ajouté au milieu d'une phrase : on reprend la phrase entière, sauf si elle est déjà en français
  const phraseDe = (n) => { let e = n; while (enLigne(e) && e.parentElement && e.parentElement !== document.body) e = e.parentElement; if (e === n) return n; const w = document.createTreeWalker(e, 4); let x; while ((x = w.nextNode())) if (/\p{L}{3}/u.test(x.nodeValue) && FAIT.has(x)) return enLigne(n) && n.parentElement ? n.parentElement : n; return e; };
  let leStock = null;
  function reprend(ms) {
    if (!neufs.size || attente) return;
    attente = setTimeout(() => {
      attente = null; const V = [...new Set([...neufs].filter((n) => n.isConnected).map(phraseDe))]; neufs.clear(); const B = V.filter((n) => !V.some((k) => k !== n && k.contains(n)));
      MZT.enCours++; if (MZT.suit) MZT.suit();
      suite = suite.then(async () => { for (const n of B) if (n.isConnected) await passe(n, leStock); }).catch(() => {}).then(() => { MZT.enCours--; if (MZT.suit) MZT.suit(); });
    }, ms);
  }
  const MZT = globalThis.MZT = {
    mots: true, bilan, NOMS, DITS, etat: null, enCours: 0, suit: null,
    // la phrase sélectionnée : son anglais d'origine et ce qu'on affiche
    source(r) {
      const c = r.commonAncestorContainer, L = []; if (c.nodeType === 3) L.push(c); else { const w = document.createTreeWalker(c, 4); let x; while ((x = w.nextNode())) if (r.intersectsNode(x) && /\S/.test(x.nodeValue)) L.push(x); }
      const E = [...new Set(L.map((x) => SOURCE.get(x)).filter(Boolean))].slice(0, 4); if (!E.length) return null;
      return { en: E.map((e) => e.en).join(' / ').slice(0, 600), fr: E.map((e) => net(e.n.filter((x) => x.isConnected).map((x) => x.nodeValue).join('')).trim()).join(' / ').slice(0, 600) };
    },
    async prete() { return !('Translator' in self) ? 'absent' : Translator.availability({ sourceLanguage: R.SOURCE || 'en', targetLanguage: 'fr' }); },
    async lance({ stock = null, suivi = null } = {}) {
      TR = TR || await Translator.create({ sourceLanguage: R.SOURCE || 'en', targetLanguage: 'fr', monitor(m) { m.addEventListener('downloadprogress', (e) => suivi && suivi(e.loaded)); } });
      ENV_PAGE = envPage(); leStock = stock; spePage(); const el = WH ? racine() : document.body; // ailleurs que sur Wowhead, menus et bas de page compris (le visible d'abord)
      if (stock && !APPRIS.lu) { APPRIS.lu = 1; const a = await stock.lire(['d:v', 'd:r', 'mzt-banque']); const q = a['mzt-banque']; if (q && q.maj >= ((globalThis.MZT_BANQUE || {}).maj || '')) { for (const k of Object.keys(BQ)) BQ[k] = {}; ajoute(q); } Object.assign(APPRIS.v, a['d:v']); Object.assign(APPRIS.r, a['d:r']); }
      if (!obs) { // les morceaux que le site ajoute ou remet en anglais sont repris tout de suite, sans attendre la fin de la page
        const aFaire = (n) => { const w = document.createTreeWalker(n, 4); let x; while ((x = w.nextNode())) if (/\p{L}{2}/u.test(x.nodeValue) && !FAIT.has(x)) return true; return false; };
        obs = new MutationObserver((ms) => {
          for (const m of ms) for (const k of m.addedNodes) { const n = k.nodeType === 3 ? k.parentElement : k; if (n && n.nodeType === 1 && n.isConnected && !saute(n) && !n.closest('.mzt') && aFaire(n)) neufs.add(n); }
          reprend(300);
        });
        obs.observe(WH ? el : document.body, { childList: true, subtree: true });
      }
      travail = travail.then(() => passe(el, stock)); await travail;
      return bilan;
    }
  };
})();
