/* Mezusky : traduction des guides WoW en français de joueur.
   1. On découpe la page en phrases sans casser les liens (chaque lien devient une balise numérotée).
   2. Les noms de sorts et d'objets viennent de Wowhead (noms officiels français).
   3. Chrome traduit sur l'ordinateur, gratuitement. Rien n'est envoyé ailleurs.
   4. Si le résultat est douteux (lien ou nombre perdu), on garde le texte d'origine. */
(() => {
  if (globalThis.MZT) return;
  const X = globalThis.MZT_LEX, R = globalThis.MZT_REGLES;
  const BLOC = 'ADDRESS,ARTICLE,ASIDE,BLOCKQUOTE,BR,CENTER,DD,DETAILS,DIV,DL,DT,FIGCAPTION,FIGURE,FOOTER,FORM,H1,H2,H3,H4,H5,H6,HEADER,HR,LI,MAIN,NAV,OL,P,PRE,SECTION,SUMMARY,TABLE,TBODY,TD,TFOOT,TH,THEAD,TR,UL';
  const ESBLOC = new Set(BLOC.split(','));
  const SAUTE = new Set('SCRIPT,STYLE,NOSCRIPT,TEXTAREA,INPUT,SELECT,CODE,PRE,IFRAME,CANVAS,VIDEO,AUDIO,OBJECT,EMBED,SVG,svg,INS,TEMPLATE'.split(','));
  const SAUTE_SEL = (/curseforge\.com$/.test(location.hostname) ? 'h1,[class*=project-card] .name,' : '') + '[translate=no],.notranslate,.mzt,[contenteditable=true],.user-name,.guide-author,.guide-content-byline a,[class*=author-name],[href*="/profile/"],[href*="/creators/"],[href*="/user/"],[href*="/users/"],[href*="/members/"],[href*="/character/"],[href*="/characters/"],[href*="/guild/"],[class*=username],[rel~=author],.author-social-links-name,.comment-header,.wowhead-tooltip,.tooltip,#ad,[class*=talent-calc],[class*=ad-container]';
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const net = (s) => s.replace(/[\u200b\ufeff]/g, '').replace(/\s+/g, ' ');
  const lit = (t) => new RegExp('(?<![\\p{L}\\p{N}])(?:' + t.sort((a, b) => b.length - a.length).map(esc).join('|') + ')(?![\\p{L}\\p{N}])', 'gu');
  const liti = (t) => new RegExp('(?<![\\p{L}\\p{N}])(?:' + t.sort((a, b) => b.length - a.length).map(esc).join('|') + ')(?![\\p{L}\\p{N}])', 'giu');

  // ---------- noms officiels ----------
  const SORTE = '(item|spell|quest|npc|achievement|zone|event|object|currency|mount|item-set|faction|skill|battle-pet)';
  const entite = (a) => {
    const w = a.getAttribute && (a.getAttribute('data-wowhead') || ''); const h = (a.href || '') + '';
    const m = w.match(new RegExp('(?:^|&)' + SORTE + '=(\\d+)')) || (/wowhead\.com/.test(h) && h.match(new RegExp('[/?&]' + SORTE + '=(\\d+)')));
    return m ? m[1] + '/' + m[2] : '';
  };
  const ENV = [[/^\/forever\//, 16], [/^\/tbc\//, 5], [/^\/wotlk\//, 8], [/^\/cata\//, 11], [/^\/mop-classic\//, 15], [/^\/classic\//, 4], [/^\/(ptr|ptr-2)\//, 2], [/^\/beta\//, 3]];
  const envDe = (href) => { try { const u = new URL(href, location.href); const e = ENV.find(([r]) => r.test(u.pathname + '/')); if (e) return e[1]; } catch (e) { /* */ } return 1; };
  const NOMS = new Map(); // clé « env/sorte/id » -> nom français
  const DITS = new Map(); // nom anglais vu dans un lien -> nom français
  let ENV_PAGE = 1;
  // ailleurs que sur Wowhead, les liens ne disent pas toujours quel sort c'est : on reconnaît son nom anglais
  const WH = /(^|\.)wowhead\.com$/.test(location.hostname), SO = globalThis.MZT_SORTS || { S: {}, V: {} }, APPRIS = { v: {}, r: {} };
  const ENV_SITE = [[/^(www\.)?mobalytics\.gg$/, 16], [/^forever\.warcraftlogs\.com$/, 16], [/wow-forever\.gg$/, 16], [/warcraftmaps\.com$/, 16], [/ahledger\.com$/, 16], [/^(classic|vanilla|sod|fresh)\.warcraftlogs\.com$/, 4]];
  const envPage = () => { if (WH) return envDe(location.href); const e = ENV_SITE.find(([x]) => x.test(location.hostname)); return e ? e[1] : /\/(wow-)?forever(\/|-|$)/.test(location.pathname) ? 16 : /wow-?classic|\/classic(\/|-|$)/.test(location.pathname) ? 4 : 1; };
  const ere = () => (ENV_PAGE > 3 ? 'v' : 'r');
  const a1 = (o, k) => (Object.hasOwn(o, k) ? o[k] : '');
  const nomFr = (t) => { t = net(t).trim().replace(/’/g, "'").replace(/ \(?rank \d+\)?$/i, ''); if (t.length < 3 || t.length > 60 || !/^[A-Z]/.test(t) || R.GARDER.includes(t)) return ''; const v = ere() === 'v'; return a1(APPRIS[ere()], t) || (v ? a1(SO.V, t) || a1(SO.S, t) : a1(SO.S, t) || a1(SO.V, t)); };
  const nomEl = (n) => { if (WH || !/^(A|SPAN|B|STRONG|EM|I|U|MARK)$/.test(n.tagName)) return ''; const t = net(n.textContent).trim(); if (!/ /.test(t) && !/^(A|SPAN)$/.test(n.tagName)) return ''; return nomFr(t) || (n.tagName === 'A' || n.tagName === 'SPAN' ? a1(X.classes, t) || a1(X.specs, t) || a1(X.noms, t) : ''); };
  const nom = (n) => (n.tagName === 'A' && NOMS.get(cle(n))) || nomEl(n);
  const RE_NOM = /\p{Lu}[\p{L}'’-]+(?::)?(?: (?:of|the|and|to|on|in|\p{Lu}[\p{L}'’:-]+))+/gu;
  function nomsDuTexte(racine) { // « Curse of Agony » écrit en toutes lettres, « Wrack » vu une fois dans une étiquette
    if (WH) return; const T = racine.textContent; const vus = new Set();
    for (const [m] of T.matchAll(RE_NOM)) { if (vus.has(m)) continue; vus.add(m); const q = m.split(' '); for (let i = 0; i < q.length; i++) for (let j = q.length; j > i + 1; j--) { const k = q.slice(i, j).join(' ').replace(/[:'’-]+$/, ''); if (Object.hasOwn(X.classes, q[j - 1].replace(/s$/, ''))) continue; const f = nomFr(k); if (f) { if (!DITS.has(k)) DITS.set(k, f); i = j - 1; break; } } }
    for (const n of racine.querySelectorAll('a,span')) { if (n.childElementCount > 3) continue; const t = net(n.textContent).trim(); if (/^[A-Z][a-z'’-]{3,20}$/.test(t) && !DITS.has(t) && !Object.hasOwn(X.classes, t) && !Object.hasOwn(X.specs, t) && !R.TITRES[t.toLowerCase()]) { const f = nomFr(t); if (f) DITS.set(t, f); } }
  }
  const cle = (a) => { const k = entite(a); return k ? (envDe(a.href) === 1 ? ENV_PAGE : envDe(a.href)) + '/' + k : ''; };
  async function chercheNoms(racine, stock) {
    const L = [...racine.querySelectorAll('a')].map((a) => [a, cle(a)]).filter((x) => x[1]);
    const faire = [...new Set(L.map((x) => x[1]))].filter((k) => !NOMS.has(k));
    if (stock && faire.length) { const s = await stock.lire(faire.map((k) => 'n:' + k)); for (const k of faire) if (s['n:' + k]) NOMS.set(k, s['n:' + k]); }
    const reste = faire.filter((k) => !NOMS.has(k)).slice(0, 400), neuf = {};
    let i = 0; const un = async () => {
      while (i < reste.length) {
        const k = reste[i++], [e, s, id] = k.split('/');
        try { const r = await fetch(`https://nether.wowhead.com/tooltip/${s}/${id}?dataEnv=${e}&locale=2`, { credentials: 'omit' }); const n = r.ok && (await r.json()).name; NOMS.set(k, n || ''); if (n) neuf['n:' + k] = n; } catch (err) { NOMS.set(k, ''); }
      }
    };
    await Promise.all([un(), un(), un(), un(), un(), un()]);
    if (stock && Object.keys(neuf).length) stock.garder(neuf);
    for (const [a, k] of L) { const fr = NOMS.get(k), en = net(a.textContent).trim(); if (fr && en.length > 3 && /^[A-Z]/.test(en) && en.length < 60 && !DITS.has(en)) DITS.set(en, fr); }
    if (WH && stock && L.length) { const e = ere(), o = {}; for (const [en, f] of DITS) if (a1(APPRIS[e], en) !== f && nomFr(en) !== f) o[en] = f; if (Object.keys(o).length) { Object.assign(APPRIS[e], o); stock.garder({ ['d:' + e]: APPRIS[e] }); } }
    nomsDuTexte(racine);
    for (const [en, f] of [...DITS]) { const m = en.match(/^Seal of (?:the )?(Command|Righteousness|Crusader)$/); if (m && !DITS.has(m[1])) DITS.set(m[1], f); }
  }

  // ---------- phrases ----------
  const classes = Object.keys(X.classes), specs = Object.keys(X.specs);
  const reDuo = new RegExp('\\b(' + specs.join('|') + ') (' + classes.join('|') + ')s?\\b', 'g');
  const reClasse = new RegExp('\\b(' + classes.join('|') + ')(s?)\\b', 'g');
  const pl = (m, s) => (s ? m.replace(/^(\S+)/, (x) => (/[sx]$/.test(x) ? x : x + 's')) : m);
  const reJargon = liti(Object.keys(X.jargon)), reNoms = lit(Object.keys(X.noms)), reGarde = lit(R.GARDER.slice());
  let reDits = null, nDits = 0;
  const maj1 = (s, m) => (/^\p{Lu}/u.test(m) && s ? s[0].toUpperCase() + s.slice(1) : s);
  // un mot seul (« Warrior », « Arms », « Reset ») n'a pas de contexte : dictionnaire exact, jamais le traducteur
  const seul = (t) => { let k = net(t).trim(); const pt = k.match(/\s*[:.]$/); if (pt) k = k.slice(0, -pt[0].length); if (k.length > 60) return ''; const c = Object.keys(X.classes).find((x) => x.toLowerCase() === k.toLowerCase().replace(/s$/, '')) , q = specs.find((x) => x.toLowerCase() === k.toLowerCase());
    let f = c ? pl(X.classes[c], /s$/i.test(k)) : q ? X.specs[q] : ''; if (!f) { const n = k.match(/^(level|lvl|rank|tier|phase|season|week|page|step|patch|build|top|slot|tab|row) ([\d.,–-]+)$/i); if (n) f = { level: 'Niveau', lvl: 'Niv.', rank: 'Rang', tier: 'Palier', phase: 'Phase', season: 'Saison', week: 'Semaine', page: 'Page', step: 'Étape', patch: 'Patch', build: 'Build', top: 'Top', slot: 'Emplacement', tab: 'Onglet', row: 'Ligne' }[n[1].toLowerCase()] + ' ' + n[2]; }
    if (!f && !WH) f = nomFr(k) || a1(X.noms, k); if (!f) f = a1(R.LIBELLES, k.toLowerCase()); if (!f) return ''; if (/^[A-Z]/.test(k)) f = f[0].toUpperCase() + f.slice(1); return (k === k.toUpperCase() && k.length > 3 && /[A-Z]/.test(k) ? f.toUpperCase() : f) + (pt ? (/:/.test(pt[0]) ? '\u00a0:' : '.') : ''); };
  const titre = (t) => { const k = net(t).trim().toLowerCase().replace(/\s*:$/, ''); let f = R.TITRES[k] || titreClasse(t); if (!f) { const p = net(t).trim().match(/^(.{3,40}?)\s*([(–—:-].{2,60})$/); const g = p && R.TITRES[p[1].toLowerCase().trim()]; if (g) { let q = p[2]; for (const [en, fr] of DITS) q = q.split(en).join(fr); if (/^[(]/.test(q) || !/ (the|and|of|to|for|in) /i.test(q)) f = g + ' ' + q; } } if (!f) return ''; const b = net(t).trim(); return (b === b.toUpperCase() && b.length > 3 && !/^(FAQ|PVP|PVE)$/.test(b) ? f.toUpperCase() : f) + (/:$/.test(b) ? '\u00a0:' : ''); };
  const DU = (c) => (/^[ÉEAIOUH]/.test(c) ? 'de l’' : 'du ') + c;
  const reTD = new RegExp('^(best |the best )?(?:wow:? ?)?(?:forever )?(' + specs.join('|') + ') (' + classes.join('|') + ')s?\\b[ :\\-–—]*(.*)$', 'i');
  const reTF = new RegExp('^(best |the best )?(.{3,40}?) for (?:a |the )?(' + specs.join('|') + ') (' + classes.join('|') + ')s?\\b(?: (?:dps|tanks?|healers?|healing))?(.*)$', 'i');
  const casse = (o, k) => Object.keys(o).find((x) => x.toLowerCase() === k.toLowerCase());
  // titres du genre « Best Affliction Warlock AoE Rotation in Midnight Season 2 »
  function titreClasse(t) {
    let q = net(t).trim().replace(/^all (?:the )?/i, ''); const v = q.match(reTF); if (v) q = v[3] + ' ' + v[4] + ' ' + v[2] + ' ' + v[5];
    const m = q.match(reTD); if (!m) return ''; let r = m[4].trim(), fin = '';
    r = r.replace(/[\s\-–—]*(?:in |for |on )?(?:wow:? ?)?(midnight|forever|classic|the war within)?\s*(?:season (\d+))?\s*(?:\(?patch ([\d.]+)\)?)?$/i, (z, e, n, p) => { if (e) fin = ' dans ' + e[0].toUpperCase() + e.slice(1).toLowerCase(); if (n) fin += (e ? ', ' : ' en ') + 'saison ' + n; if (p) fin += ' (' + p + ')'; return ''; }).trim();
    const g = /\bguides?$/i.test(r); r = r.replace(/\s*guides?$/i, '').replace(/^for\s+/i, '').replace(/^(?:dps|pve|tank|healer|healing)\s+(?=\S)/i, '').replace(/^(?:dps|pve)\s+(?=\S)/i, '').trim(); const duo = DU(X.classes[casse(X.classes, m[3])]) + ' ' + X.specs[casse(X.specs, m[2])];
    if (!r) return (g ? 'Guide ' : '') + (g ? duo : duo.replace(/^du |^de l’/, '')) + fin;
    const k = R.TITRES[r.toLowerCase()] || (g && R.TITRES[r.toLowerCase() + ' guide']); return k ? (g ? 'Guide\u00a0: ' + k[0].toLowerCase() + k.slice(1) : k) + ' ' + duo + fin : '';
  }
  let SPE = null; // la spé du guide, quand elle est citée seule (« Retribution » -> Vindicte)
  function spePage() { const m = (document.title + ' ' + location.pathname.replace(/[-/]/g, ' ')).match(new RegExp('\\b(' + specs.join('|') + ')\\b(?=.*\\b(' + classes.join('|') + ')\\b)|\\b(' + classes.join('|') + ')\\b.*?\\b(' + specs.join('|') + ')\\b', 'i')); if (!m) return; const s = casse(X.specs, m[1] || m[4]); if (X.specs[s] === s) return; const c = { Retribution: 'Retribution|Ret', Restoration: 'Restoration|Resto', Protection: 'Protection|Prot' }[s] || s; SPE = [new RegExp('\\b(?:' + c + ')\\b(?! (?:Aura|Shock|Light|Strike|Power|damage|spell|Wrath|Nova))', 'g'), '⟦' + X.specs[s] + '⟧']; }
  function prepare(t, poser) {
    for (const [r, b] of R.DEBUT) t = t.replace(r, b);
    if (DITS.size !== nDits) { nDits = DITS.size; reDits = lit([...DITS.keys()]); }
    if (reDits) t = t.replace(reDits, (m) => poser(null, DITS.get(m), 1));
    t = t.replace(reGarde, (m) => poser(null, m, 1));
    const hors = (f) => t.split(/(<a id=\d+>.*?<\/a>)/).map((p, i) => (i % 2 ? p : f(p))).join('');
    t = hors((p) => {
      for (const [r, b] of R.AVANT) p = p.replace(r, b);
      p = p.replace(reDuo, (m, s, c) => '⟦' + (/s$/.test(m) ? pl(X.classes[c], 1) : X.classes[c]) + ' ' + X.specs[s] + '⟧');
      p = p.split(/(⟦[^⟧]*⟧)/).map((q, i) => (i % 2 ? q : q.replace(reNoms, (m) => '⟦' + X.noms[m] + '⟧'))).join('');
      p = p.split(/(⟦[^⟧]*⟧)/).map((q, i) => (i % 2 ? q : q.replace(reJargon, (m) => '⟦' + (X.jargon[m.toLowerCase()] || m) + '⟧'))).join('');
      if (SPE) p = p.split(/(⟦[^⟧]*⟧)/).map((q, i) => (i % 2 ? q : q.replace(SPE[0], SPE[1]))).join('');
      p = p.split(/(⟦[^⟧]*⟧)/).map((q, i) => (i % 2 ? q : q.replace(reClasse, (m, c, s) => pl(X.classes[c], s)))).join('');
      for (const [r, b] of R.POSES) p = p.replace(r, b);
      return p;
    });
    return t.replace(/⟦([^⟧]*)⟧/g, (m, x) => poser(null, x, /^(?:Démoniste|Paladin|Guerrier|Voleur|Prêtre|Mage|Chaman|Chasseur|Druide|Moine|Chevalier|Évocateur)s? /.test(x)));
  }
  const finit = (t) => { for (const [r, b] of R.APRES) t = t.replace(r, b); return t; };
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
  function morceaux(el, L = []) {
    let cur = []; const fin = () => { if (cur.some((n) => !(n.nodeType === 1 && saute(n)) && /\p{L}{2}/u.test(n.textContent))) L.push(cur); cur = []; };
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
    if (R.ABSURDE.test(b)) n += 3; const bas = b.toLowerCase();
    if (brut) for (const m of brut.matchAll(/<a id=(\d+)>([^<]*)<\/a>/g)) if (!M[m[1]][0] && !bas.replace(/['’]/g, '').includes(m[2].toLowerCase().replace(/['’]/g, '').slice(0, 7))) n += 0.8;
    return n;
  }
  async function essai(p, M) {
    if (!/[a-z]{2}/i.test(p.replace(/<a id=\d+>[^<]*<\/a>/g, ''))) return p;
    const A = await traduit(p); let best = A, n = note(p, A, M); const q = plat(p, M);
    if (q !== p && n > 0.15) { const B = await traduit(q), k = note(q, B, M, p); if (k < n) { best = B; n = k; } }
    if (n > 2.5 && /[;,–—]| - /.test(q)) { // phrase longue mal partie : on la coupe en deux
      const c = q.split(/(?<=[;,–—]|\s-)\s+(?=(?:and|but|or|which|so|then|because|while|if|when|with|as|to|you|it|this|use)\b)/i); if (c.length > 1 && c.every((x) => (x.match(/<a /g) || []).length === (x.match(/<\/a>/g) || []).length)) { const o = []; for (const x of c) { const y = await traduit(x); o.push(bon(x, y) ? y.replace(/^\p{Lu}(?=\p{Ll})/u, (z) => (o.length ? z.toLowerCase() : z)).replace(/[.]$/, (z) => (x.endsWith('.') ? z : '')) : x); } const C = o.join(' '), k = note(q, C, M, p); if (k < n) { best = C; n = k; } }
    }
    if (n >= 6 && /, /.test(q)) { // le traducteur rend parfois la phrase telle quelle : morceau par morceau, ça passe
      const c = q.split(/(?<=,)\s+/); if (c.every((x) => (x.match(/<a /g) || []).length === (x.match(/<\/a>/g) || []).length)) { const o = []; for (const x of c) o.push((await traduit(x)).replace(/^\p{Lu}(?=\p{Ll})/u, (z) => (o.length ? z.toLowerCase() : z))); const y = o.join(' '), k = note(q, y, M, p); if (k < n) { best = y; n = k; } } }
    if (n >= 6) { const st = []; const z = p.replace(/<a id=(\d+)>|<\/a>/g, (m, i) => { if (i === undefined) return st.pop() ? '' : m; const f = M[i][0] && M[i][1] === null && !M[i][0].matches('a') && !M[i][0].querySelector('img,svg'); st.push(f); return f ? '' : m; }); if (z !== p) { const o = await traduit(z), k = note(z, o, M); if (k < n) { best = o; n = k; } }
      if (n >= 6) { const N = {}; const y = z.replace(/<a id=(\d+)>([^<]*)<\/a>/g, (m, i, x) => { N[i] = x; return 'Zq' + i; }); if (!/</.test(y)) { const o = (await traduit(y)).replace(/zq\s?(\d+)/gi, (m, i) => (N[i] === undefined ? m : `<a id=${i}>${N[i]}</a>`)), k = note(z, o, M); if (k < n) { best = o; n = k; } } } }
    return n < 6 ? best : null;
  }
  async function phrase(src, M) {
    const P = src.split(/(?<=[.!?](?:<\/a>|[)"”])?)\s+(?=(?:<a id=\d+>)?["“(]?[A-Z0-9<])/), Q = []; let b = '';
    for (const p of P) { b += (b ? ' ' : '') + p; if ((b.match(/<a /g) || []).length === (b.match(/<\/a>/g) || []).length && !/\b(e\.g|i\.e|vs|incl|approx)\.$/i.test(b)) { Q.push(b); b = ''; } } if (b) Q.push(b);
    const S = []; let n = 0; for (const p of Q) { const o = await essai(p, M); if (o) n++; S.push(o || p); if (!o && bilan.ratés.length < 40) bilan.ratés.push(p.slice(0, 160)); }
    return n ? S.join(' ') : null;
  }
  const poseNom = (el, nom) => { const w = document.createTreeWalker(el, 4); let x, g = null; while ((x = w.nextNode())) { if (/\S/.test(x.nodeValue) && (!g || x.nodeValue.length > g.nodeValue.length)) g = x; } if (g) { g.nodeValue = g.nodeValue.match(/^\s*/)[0] + nom + g.nodeValue.match(/\s*$/)[0]; FAIT.add(g); } };
  const vu = {};
  const reMots = lit(Object.keys(R.MOTS));
  function texte(t) { // texte final, avec au plus deux explications par mot et par page
    const f = document.createDocumentFragment(); let p = 0; const add = (s) => { if (s) { const n = document.createTextNode(s); FAIT.add(n); f.append(n); } };
    if (MZT.mots) for (const m of t.matchAll(reMots)) { if ((vu[m[0]] = (vu[m[0]] || 0) + 1) > 2) continue; add(t.slice(p, m.index)); const s = document.createElement('span'); s.className = 'mzt-mot'; s.dataset.mzt = R.MOTS[m[0]]; s.tabIndex = 0; const n = document.createTextNode(m[0]); FAIT.add(n); s.append(n); f.append(s); p = m.index + m[0].length; }
    add(t.slice(p)); return f;
  }
  async function morceau(run) {
    const pleins = run.filter((n) => /\p{L}/u.test(n.textContent)); if (!pleins.length) return;
    const brut = net(run.map((n) => n.textContent).join('')).trim();
    const txts = []; for (const n of run) { if (n.nodeType === 3) txts.push(n); else { const w = document.createTreeWalker(n, 4); let x; while ((x = w.nextNode())) txts.push(x); } }
    if (txts.filter((x) => /\p{L}/u.test(x.nodeValue)).every((x) => FAIT.has(x)) || dejaFr(brut)) return;
    // titres et petits boutons : dictionnaire exact
    const seuls = txts.filter((x) => /\S/.test(x.nodeValue)); const T = seuls.length === 1 && (titre(brut) || seul(brut));
    if (T) { const x = seuls[0]; x.nodeValue = x.nodeValue.match(/^\s*/)[0] + T + x.nodeValue.match(/\s*$/)[0]; FAIT.add(x); retient(brut, [x]); bilan.titre++; return; }
    if (/^[\d\s.,:%+\-–/()xX]*$/.test(brut) || /^\S+ ?[-–] ?.{3,30} \((eu|us|kr|tw|cn)\)$/i.test(brut) || /^[^\p{L}]*[^\x00-\u024f]/u.test(brut)) return; // nombres, « perso - royaume (EU) », autres alphabets
    const M = [], avant = [], apres = []; const pose = (el, t, g) => { M.push([el, t, g]); return `<a id=${M.length - 1}>${t}</a>`; };
    const lire = (n) => {
      if (n.nodeType === 3) return n.nodeValue.replace(/[<>]/g, ' '); if (n.nodeType !== 1) return '';
      if (!/\S/.test(n.textContent) || saute(n)) return pose(n, '•');
      const k = nom(n); if (k) return pose(n, k);
      if (!WH && n.tagName === 'SPAN' && !n.childElementCount && n.parentElement && !n.id) { // simple enveloppe sans style à elle : inutile de la garder à part
        const c = getComputedStyle(n), b = getComputedStyle(n.parentElement); if (c.color === b.color && c.fontWeight === b.fontWeight && c.fontStyle === b.fontStyle && c.backgroundColor === 'rgba(0, 0, 0, 0)' && c.textDecorationLine === 'none') return n.textContent.replace(/[<>]/g, ' '); }
      const i = M.length; M.push([n, null]); return `<a id=${i}>` + [...n.childNodes].map((c) => (c.nodeType === 1 && !/\S/.test(c.textContent) ? '' : lire(c))).join('') + '</a>';
    };
    // éléments sans texte (icônes) au début et à la fin : on n'y touche pas
    const corps = run.slice(); while (corps.length && !/\S/.test(corps[0].textContent)) avant.push(corps.shift()); while (corps.length && !/\S/.test(corps[corps.length - 1].textContent)) apres.unshift(corps.pop());
    let s = net(corps.map(lire).join('')); const d = s.match(/^\s*/)[0], q = s.match(/\s*$/)[0]; s = s.trim();
    // le texte entre les balises passe par le dictionnaire de joueur
    s = s.split(/(<\/?a[^>]*>)/).map((p, i) => (i % 2 ? p : p)).join('');
    const T2 = s.split(/(<a id=\d+>|<\/a>)/); let prof = []; for (let i = 0; i < T2.length; i++) { const p = T2[i]; const o = p.match(/^<a id=(\d+)>$/); if (o) prof.push(+o[1]); else if (p === '</a>') prof.pop(); else if (p && !(prof.length && M[prof[prof.length - 1]][1] !== null)) T2[i] = prepare(p, pose); }
    s = T2.join('');
    for (const [r, b] of R.PHRASE) s = s.replace(r, b);
    let direct = ''; for (const [r, b] of R.DIRECT) if (r.test(s)) direct = s.replace(r, b);
    const seulNom = /^<a id=(\d+)>[^<]*<\/a>$/.exec(s); let out;
    if (direct) out = direct;
    else if (seulNom && M[seulNom[1]][1] !== null) out = s;
    else if (!/[A-Za-z]{2}/.test(s.replace(/<a id=\d+>[^<]*<\/a>/g, ''))) out = s;
    else { out = await phrase(s, M).catch(() => null); }
    if (!out) { // on garde l'anglais, mais avec les vrais noms français
      bilan.garde++; for (const n of corps) if (n.nodeType === 1) for (const a of [n, ...n.querySelectorAll('a,span')]) { const k = nom(a); if (k) poseNom(a, k); } txts.forEach((x) => FAIT.add(x)); retient(brut, txts); return;
    }
    out = out.replace(/(\p{L})\.\s*(<a id=["']?\d+["']?>[^<]{2,40}<\/a>)\s*\.\s*$/u, '$1 $2.');
    // les mots posés (sans lien) rentrent dans le texte, avec les bonnes élisions
    out = out.replace(/<a id=["']?(\d+)["']?>[^<]*<\/a>/gi, (m, i) => (M[i][0] ? m : '\u2060' + M[i][1] + '\u2061')).replace(/(\p{L})\. \u2060([^\u2061]*)\u2061\s*\./gu, '$1 \u2060$2\u2061.')
      .replace(/\u2061(?=[\p{L}\d(])/gu, '\u2061 ').replace(/([\p{L}\d,])\u2060/gu, '$1 \u2060')
      .replace(/(^|[\s(])(le|la|de|que|ne|se) \u2060(?=[aeiouyàâéèêîôûAEIOUYÀÂÉÈÊÎÔÛ])/gi, (m, p, q) => p + q.slice(0, -1) + '’')
      .replace(/(^|[\s(])(l|d|qu)['’] ?\u2060(?=[^aeiouyàâéèêîôûAEIOUYÀÂÉÈÊÎÔÛ])/gi, (m, p, q) => p + ({ l: 'le', L: 'Le', d: 'de', D: 'De', qu: 'que', Qu: 'Que' }[q] || q) + ' ')
      .replace(/(^|[\s(])l['’]\u2060(?=éclats|charges|points)/gi, '$1les \u2060').replace(/(^|[\s(])(la|l['’]) ?\u2060(?=(?:Démoniste|Paladin|Guerrier|Voleur|Prêtre|Mage|Chaman|Chasseur|Druide|Moine|Chevalier) )/g, '$1le \u2060')
      .replace(/(^|[.!?] |\b(?:pour|que|comme|avec|par|plus|contre|est) )\u2060(?=(Démoniste|Paladin|Guerrier|Voleur|Prêtre|Mage|Chaman|Chasseur|Druide|Moine|Chevalier)(s?) )/g, (m, a, c, p) => a + (p ? 'les ' : 'le ') + '\u2060')
      .replace(/(^|\s)de le \u2060?/g, '$1du ').replace(/(^|\s)de les \u2060?/g, '$1des ').replace(/(^|\s)à le \u2060?/g, '$1au ').replace(/[\u2060\u2061]/g, '');
    // reconstruction
    if (!run[0].parentNode) return;
    const racine = document.createDocumentFragment(), pile = [racine]; let c = 0; const re = /<a id=["']?(\d+)["']?>|<\/a>/gi; const parts = []; let m; while ((m = re.exec(out))) { parts.push(out.slice(c, m.index), m[0], m[1]); c = m.index + m[0].length; } parts.push(out.slice(c));
    // les textes passent par les retouches, en gardant les espaces du bord
    const ret = (t) => { const a = t.match(/^\s*/)[0] ? ' ' : '', z = t.length > 1 && /\s$/.test(t) ? ' ' : ''; const b = finit(t.trim()); return /\S/.test(b) ? (/^[\u00a0]?[.,;:!?]/.test(b) && !/^[\u00a0]/.test(b) ? '' : a) + b + z : (t ? ' ' : ''); };
    const icones = new Map(); for (const [el] of M) if (el && !nom(el)) icones.set(el, [...el.childNodes].filter((x) => x.nodeType === 1 && !/\S/.test(x.textContent)));
    const marque = document.createComment('mzt'); corps[0].before(marque); corps.forEach((n) => n.remove());
    let saut = null;
    for (let i = 0; i < parts.length; i += 3) {
      if (saut === null && parts[i]) pile[pile.length - 1].append(texte(ret(parts[i])));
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
  function recolle(f) {
    const w = document.createTreeWalker(f, 4), L = []; let x; while ((x = w.nextNode())) if (x.nodeValue) L.push(x);
    for (let i = 0; i + 1 < L.length; i++) {
      const a = L[i], b = L[i + 1].nodeValue.replace(/^[\s\u00a0]+/, ''); let v = a.nodeValue; const voy = /^[AEIOUYÀÂÉÈÊÎÔÛaeiouyàâéèêîôû]/.test(b) || /^h(?!éros|aut|ors|ache|âte)/i.test(b);
      if (voy) v = v.replace(/(^|[\s(])(le|la|de|que|ne|se|me|te|je)\s$/i, (m, p, q) => p + q.slice(0, -1) + '’'); else v = v.replace(/(^|[\s(])(l|d|qu)['’]\s?$/i, (m, p, q) => p + ({ l: 'le', L: 'Le', d: 'de', D: 'De', qu: 'que', Qu: 'Que' }[q] || q) + ' ');
      if (/^(Démoniste|Paladin|Guerrier|Voleur|Prêtre|Mage|Chaman|Chasseur|Druide|Moine|Chevalier)/.test(b)) v = v.replace(/(^|\s)de (le )?$/i, '$1du ').replace(/(^|\s)(la|les) $/i, (m, p) => p + 'le '); 
      if (v !== a.nodeValue) a.nodeValue = v;
    }
  }
  // les infobulles Wowhead passent en français
  const fr = (a) => { if (a.tagName !== 'A') return; const w = a.getAttribute('data-wowhead') || ''; if (!/domain=/.test(w)) a.setAttribute('data-wowhead', (w ? w + '&' : '') + 'domain=' + (envDe(a.href) === 16 || ENV_PAGE === 16 ? 'fr.forever' : 'fr')); };

  // ---------- page ----------
  const RACINES = ['#main-contents', '#guide-body', '.page_content', '#content', 'main', 'article', 'body'];
  const racine = () => { for (const s of RACINES) { const e = document.querySelector(s); if (e && e.textContent.length > 300) return e; } return document.body; };
  async function passe(el, stock) {
    await chercheNoms(el, stock);
    const L = morceaux(el); const h = innerHeight; const y = (r) => { const n = r.find((k) => k.nodeType === 1) || r[0].parentElement; const b = n.getBoundingClientRect(); return b.width ? (b.bottom < 0 ? 5e5 - b.bottom : b.top) : 9e5; };
    // le plus proche de ce que tu lis d'abord, même si tu défiles pendant la traduction
    let T = L.map((r) => [y(r), r]).sort((a, b) => a[0] - b[0]), i = 0, haut = scrollY; const total = T.length;
    while (T.length) { const r = T.shift()[1]; if (Math.abs(scrollY - haut) > h / 2) { haut = scrollY; T = T.map((k) => [y(k[1]), k[1]]).sort((a, b) => a[0] - b[0]); } try { await morceau(r); } catch (e) { bilan.ratés.push('! ' + e.message); } if (++i % 12 === 0) { MZT.etat && MZT.etat(i / total); await new Promise((k) => setTimeout(k)); } }
  }
  let obs = null, attente = null, neufs = new Set(), travail = Promise.resolve(), suite = Promise.resolve();
  const MZT = globalThis.MZT = {
    mots: true, bilan, NOMS, DITS, etat: null,
    // la phrase sélectionnée : son anglais d'origine et ce qu'on affiche
    source(r) {
      const c = r.commonAncestorContainer, L = []; if (c.nodeType === 3) L.push(c); else { const w = document.createTreeWalker(c, 4); let x; while ((x = w.nextNode())) if (r.intersectsNode(x) && /\S/.test(x.nodeValue)) L.push(x); }
      const E = [...new Set(L.map((x) => SOURCE.get(x)).filter(Boolean))].slice(0, 4); if (!E.length) return null;
      return { en: E.map((e) => e.en).join(' / ').slice(0, 600), fr: E.map((e) => net(e.n.filter((x) => x.isConnected).map((x) => x.nodeValue).join('')).trim()).join(' / ').slice(0, 600) };
    },
    async prete() { return !('Translator' in self) ? 'absent' : Translator.availability({ sourceLanguage: 'en', targetLanguage: 'fr' }); },
    async lance({ stock = null, suivi = null } = {}) {
      TR = TR || await Translator.create({ sourceLanguage: 'en', targetLanguage: 'fr', monitor(m) { m.addEventListener('downloadprogress', (e) => suivi && suivi(e.loaded)); } });
      ENV_PAGE = envPage(); spePage(); const el = racine();
      if (stock && !APPRIS.lu) { APPRIS.lu = 1; const a = await stock.lire(['d:v', 'd:r']); Object.assign(APPRIS.v, a['d:v']); Object.assign(APPRIS.r, a['d:r']); }
      if (!obs) { // les morceaux que le site ajoute ou remet en anglais sont repris tout de suite, sans attendre la fin de la page
        const aFaire = (n) => { const w = document.createTreeWalker(n, 4); let x; while ((x = w.nextNode())) if (/\p{L}{2}/u.test(x.nodeValue) && !FAIT.has(x)) return true; return false; };
        obs = new MutationObserver((ms) => {
          for (const m of ms) for (const k of m.addedNodes) { const n = k.nodeType === 3 ? k.parentElement : k; if (n && n.nodeType === 1 && n.isConnected && !saute(n) && !n.closest('.mzt') && aFaire(n)) neufs.add(n); }
          if (neufs.size && !attente) attente = setTimeout(() => { attente = null; const A = [...neufs].filter((n) => n.isConnected); neufs.clear(); const B = A.filter((n) => !A.some((k) => k !== n && k.contains(n))); suite = suite.then(async () => { for (const n of B) if (n.isConnected) await passe(enLigne(n) && n.parentElement ? n.parentElement : n, stock); }).catch(() => {}); }, 300);
        });
        obs.observe(WH ? el : document.body, { childList: true, subtree: true });
      }
      travail = travail.then(() => passe(el, stock)); await travail;
      return bilan;
    }
  };
})();
