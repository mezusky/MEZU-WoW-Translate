/* Mezusky : bouton de traduction sur les guides WoW en anglais. */
(async () => {
  if (window.top !== window || globalThis.MZT_PAGE) return; globalThis.MZT_PAGE = 1;
  if (/^(fr|de|es|it|pt|ru|ko|zh|cn)\b/i.test(document.documentElement.lang || '') || /^\/(fr|de|es|mx|it|pt|ru|ko|cn|tw)(\/|$)/.test(location.pathname)) return;
  const { trad = false, tradAuto = true, tradMots = true } = await chrome.storage.sync.get(['trad', 'tradAuto', 'tradMots']); if (!trad) return;
  const dit = await MZT.prete().catch(() => 'absent'); if (dit === 'absent' || dit === 'unavailable') return;
  MZT.mots = tradMots;
  const CLE = 'mzt-anglais'; let anglais = false; try { anglais = sessionStorage.getItem(CLE) === '1'; } catch (e) { /* */ }
  const b = document.createElement('div'); b.className = 'mzt mzt-barre'; b.setAttribute('translate', 'no');
  const t = document.createElement('span'), k = document.createElement('button'); k.type = 'button'; const be = document.createElement('em'); be.className = 'mzt-beta'; be.textContent = 'Bêta'; b.append(t, k, be);
  const montre = (txt, bouton, f) => { t.textContent = txt; t.hidden = !txt; k.textContent = bouton || ''; k.hidden = !bouton; k.onclick = f || null; if (!b.isConnected) document.body.append(b); };
  const stock = { lire: (c) => chrome.storage.local.get(c), garder: async (o) => { try { await chrome.storage.local.set(o); } catch (e) { const T = await chrome.storage.local.get(null); await chrome.storage.local.remove(Object.keys(T).filter((x) => x.startsWith('n:'))); } } };
  const recharge = (v) => { try { v ? sessionStorage.setItem(CLE, '1') : sessionStorage.removeItem(CLE); } catch (e) { /* */ } location.reload(); };
  // certains sites ajoutent leur texte après coup : on ne dit « Traduit » que quand tout est fait
  let fini = false, delai = null; const suit = () => { if (!fini) return; clearTimeout(delai); const p = !MZT.enCours; delai = setTimeout(() => { if (fini) montre(p ? 'Traduit par Mezusky' : 'Traduction en cours…', 'Voir en anglais', () => recharge(true)); }, p ? 0 : 600); };
  async function va() {
    fini = false; montre('Traduction en cours…'); MZT.etat = (p) => montre(`Traduction… ${Math.round(p * 100)} %`);
    try { await MZT.lance({ stock, suivi: (p) => montre(`Préparation du français… ${Math.round(p * 100)} %`) }); MZT.etat = null; fini = true; MZT.suit = suit; suit(); } catch (e) { MZT.etat = null; montre('', 'Traduire en français', va); }
  }
  // sites qui changent de page sans se recharger
  let ici = location.pathname; setInterval(() => { if (location.pathname !== ici) { ici = location.pathname; if (/en anglais/.test(k.textContent)) setTimeout(va, 900); } }, 700);
  if (anglais) montre('', 'Voir en français', () => recharge(false)); else if (dit === 'available' && tradAuto) va(); else montre('', 'Traduire en français', va);

  // explications au survol, au clavier et au doigt
  const i = document.createElement('div'); i.className = 'mzt mzt-info'; i.setAttribute('role', 'tooltip'); i.hidden = true;
  const ouvre = (e) => { const m = e.target.closest && e.target.closest('.mzt-mot'); if (!m) { i.hidden = true; return; } i.textContent = ''; const g = document.createElement('b'); g.textContent = m.textContent; i.append(g, ' ' + m.dataset.mzt); if (!i.isConnected) document.body.append(i); i.hidden = false; const r = m.getBoundingClientRect(), w = i.offsetWidth, h = i.offsetHeight; i.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; i.style.top = (r.top - h - 8 > 8 ? r.top - h - 8 : r.bottom + 8) + 'px'; };
  document.addEventListener('pointerover', ouvre); document.addEventListener('focusin', ouvre); document.addEventListener('click', ouvre); addEventListener('scroll', () => { i.hidden = true; }, { passive: true });

  // une phrase mal traduite ? on la sélectionne, et on l'envoie
  const e = document.createElement('div'); e.className = 'mzt mzt-err'; e.setAttribute('translate', 'no'); e.hidden = true; let choix = null;
  const el = (tag, txt, cl) => { const n = document.createElement(tag); if (txt) n.textContent = txt; if (cl) n.className = cl; if (tag === 'button') n.type = 'button'; return n; };
  const place = (r) => { if (!e.isConnected) document.body.append(e); e.hidden = false; const w = e.offsetWidth, h = e.offsetHeight; e.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left)) + 'px'; e.style.top = (r.bottom + h + 16 < innerHeight ? r.bottom + 8 : Math.max(8, r.top - h - 8)) + 'px'; };
  const cache = () => { e.hidden = true; e.replaceChildren(); choix = null; };
  function formulaire() {
    const c = choix, r = c.rect; e.replaceChildren(); e.classList.add('ouvert');
    const t = el('textarea'); t.rows = 3; t.maxLength = 600; t.placeholder = 'Ta version, si tu en as une'; t.setAttribute('aria-label', 'Ta version');
    const env = el('button', 'Envoyer', 'ok'), an = el('button', 'Annuler'), li = el('div', '', 'bas'); li.append(env, an); const m = el('small', 'Seules cette phrase et la page sont envoyées.');
    e.append(el('b', 'Mal traduit ?'), el('p', c.en), t, li, m); for (const k of ['keydown', 'keyup', 'keypress']) t.addEventListener(k, (x) => { x.stopPropagation(); if (x.key === 'Escape') cache(); });
    an.onclick = cache; env.onclick = async () => { env.disabled = true; env.textContent = 'Envoi…'; let k = null; try { k = await chrome.runtime.sendMessage({ type: 'mal-traduit', en: c.en, fr: c.fr, mieux: t.value.trim(), page: location.origin + location.pathname }); } catch (x) { /* */ } if (k && k.ok) { e.replaceChildren(el('b', 'Merci, c’est envoyé.')); setTimeout(cache, 1800); } else { env.disabled = false; env.textContent = 'Réessayer'; m.textContent = (k && k.message) || 'Pas envoyé : vérifie ta connexion.'; } };
    place(r); t.focus({ preventScroll: true });
  }
  document.addEventListener('mouseup', (x) => { if (e.contains(x.target)) return; setTimeout(() => {
    const s = getSelection(); if (!s || s.isCollapsed || !s.rangeCount || s.toString().trim().length < 3) { if (!e.classList.contains('ouvert') || e.hidden) cache(); return; }
    const r = s.getRangeAt(0), c = MZT.source(r); if (!c) return; choix = { ...c, rect: r.getBoundingClientRect() }; e.classList.remove('ouvert'); const k2 = el('button', 'Mal traduit ?'); k2.onclick = formulaire; e.replaceChildren(k2); place(choix.rect);
  }, 10); });
  document.addEventListener('mousedown', (x) => { if (!e.contains(x.target)) cache(); });
  addEventListener('scroll', () => { if (!e.classList.contains('ouvert')) cache(); }, { passive: true });
})();
