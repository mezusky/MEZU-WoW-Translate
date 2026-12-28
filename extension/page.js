/* Mezusky : bouton de traduction sur les guides WoW en anglais. */
(async () => {
  if (window.top !== window || globalThis.MZT_PAGE) return; globalThis.MZT_PAGE = 1;
  if (/^(fr|de|es|it|pt|ru|ko|zh|cn)\b/i.test(document.documentElement.lang || '') || /^\/(fr|de|es|mx|it|pt|ru|ko|cn|tw)(\/|$)/.test(location.pathname)) return;
  const { trad = false, tradAuto = true, tradMots = true } = await chrome.storage.sync.get(['trad', 'tradAuto', 'tradMots']); if (!trad) return;
  const dit = await MZT.prete().catch(() => 'absent'); if (dit === 'absent' || dit === 'unavailable') return;
  MZT.mots = tradMots;
  const CLE = 'mzt-anglais'; let anglais = false; try { anglais = sessionStorage.getItem(CLE) === '1'; } catch (e) { /* */ }
  const b = document.createElement('div'); b.className = 'mzt mzt-barre'; b.setAttribute('translate', 'no');
  const t = document.createElement('span'), k = document.createElement('button'); k.type = 'button'; b.append(t, k);
  const montre = (txt, bouton, f) => { t.textContent = txt; t.hidden = !txt; k.textContent = bouton || ''; k.hidden = !bouton; k.onclick = f || null; if (!b.isConnected) document.body.append(b); };
  const stock = { lire: (c) => chrome.storage.local.get(c), garder: async (o) => { try { await chrome.storage.local.set(o); } catch (e) { const T = await chrome.storage.local.get(null); await chrome.storage.local.remove(Object.keys(T).filter((x) => x.startsWith('n:'))); } } };
  const recharge = (v) => { try { v ? sessionStorage.setItem(CLE, '1') : sessionStorage.removeItem(CLE); } catch (e) { /* */ } location.reload(); };
  async function va() {
    montre('Traduction en cours…'); MZT.etat = (p) => montre(`Traduction… ${Math.round(p * 100)} %`);
    try { await MZT.lance({ stock, suivi: (p) => montre(`Préparation du français… ${Math.round(p * 100)} %`) }); MZT.etat = null; montre('Traduit par Mezusky', 'Voir en anglais', () => recharge(true)); } catch (e) { MZT.etat = null; montre('', 'Traduire en français', va); }
  }
  // sites qui changent de page sans se recharger
  let ici = location.pathname; setInterval(() => { if (location.pathname !== ici) { ici = location.pathname; if (/en anglais/.test(k.textContent)) setTimeout(va, 900); } }, 700);
  if (anglais) montre('', 'Voir en français', () => recharge(false)); else if (dit === 'available' && tradAuto) va(); else montre('', 'Traduire en français', va);

  // explications au survol, au clavier et au doigt
  const i = document.createElement('div'); i.className = 'mzt mzt-info'; i.setAttribute('role', 'tooltip'); i.hidden = true;
  const ouvre = (e) => { const m = e.target.closest && e.target.closest('.mzt-mot'); if (!m) { i.hidden = true; return; } i.textContent = ''; const g = document.createElement('b'); g.textContent = m.textContent; i.append(g, ' ' + m.dataset.mzt); if (!i.isConnected) document.body.append(i); i.hidden = false; const r = m.getBoundingClientRect(), w = i.offsetWidth, h = i.offsetHeight; i.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; i.style.top = (r.top - h - 8 > 8 ? r.top - h - 8 : r.bottom + 8) + 'px'; };
  document.addEventListener('pointerover', ouvre); document.addEventListener('focusin', ouvre); document.addEventListener('click', ouvre); addEventListener('scroll', () => { i.hidden = true; }, { passive: true });
})();
