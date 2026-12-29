// Encart Passe-Mondes sur les vidéos YouTube de Mezusky Gaming :
// quand un boss est en cours, il apparaît tout seul à droite de la vidéo et on peut l'attaquer sans quitter YouTube.
(() => {
  const EL = { feu: 'Feu', givre: 'Givre', foudre: 'Foudre' };
  const COL = { feu: '#ff8a5c', givre: '#6cb8ff', foudre: '#f5c542' };
  const fmt = (n) => Number(n || 0).toLocaleString('fr-FR');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // YouTube interdit innerHTML (règle « Trusted Types ») : on construit l'encart élément par élément
  const h = (tag, props = {}, ...kids) => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'style') e.style.cssText = v; else if (k === 'on') Object.entries(v).forEach(([ev, fn]) => e.addEventListener(ev, fn));
      else if (k === 'text') e.textContent = v; else e.setAttribute(k, v);
    }
    kids.flat().forEach((c) => c != null && e.append(c.nodeType ? c : document.createTextNode(String(c))));
    return e;
  };
  let host = null; let boss = null; let mine = null; let token = ''; let timer = null; let last = 0;

  const get = (d) => new Promise((r) => chrome.storage.sync.get(d, r));
  async function api(path, opts = {}) {
    const r = await fetch(MZ.PM_API + path, {
      method: opts.method || 'GET',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || 'Erreur'); e.status = r.status; throw e; }
    return j;
  }

  // la vidéo ouverte est-elle de la chaîne Mezusky Gaming ?
  function isMezuskyVideo() {
    if (!location.pathname.startsWith('/watch') && !location.pathname.startsWith('/shorts')) return false;
    if (document.documentElement.dataset.mzTest === '1') return true; // page de test
    const re = /\/(@MezuskyGaming|channel\/UCVTF0z0W0h6YQKZtaYQKbUw)/i;
    const zone = document.querySelectorAll('ytd-watch-metadata a[href], #owner a[href], #upload-info a[href], ytd-video-owner-renderer a[href], ytd-reel-player-overlay-renderer a[href], [itemprop="author"] [href]');
    return [...zone].some((a) => re.test(a.getAttribute('href') || ''));
  }

  // place : colonne de droite en mode normal ; en mode cinéma la colonne passe sous la vidéo,
  // donc l'encart flotte en bas à droite de l'écran (et se cache en plein écran)
  const flexy = () => document.querySelector('ytd-watch-flexy');
  const theater = () => { const f = flexy(); return !!f && (f.hasAttribute('theater') || f.hasAttribute('fullscreen')); };
  function mount() {
    const wantFloat = theater() || !document.querySelector('#secondary-inner, #secondary');
    if (host && document.contains(host) && host.dataset.float === String(wantFloat)) return host;
    if (host) host.remove();
    host = document.createElement('div'); host.id = 'mezusky-boss'; host.dataset.float = String(wantFloat);
    if (wantFloat) { host.style.cssText = 'position:fixed;right:20px;bottom:24px;z-index:2200;width:300px;box-shadow:0 8px 30px rgba(0,0,0,.45);border-radius:12px'; document.body.append(host); }
    else { host.style.cssText = 'display:block;margin:0 0 12px'; document.querySelector('#secondary-inner, #secondary').prepend(host); }
    host.attachShadow({ mode: 'open' });
    host.style.display = flexy()?.hasAttribute('fullscreen') ? 'none' : '';
    return host;
  }
  // suit le passage en mode cinéma / plein écran
  let watched = null;
  function watchLayout() {
    const f = flexy(); if (!f || f === watched) return; watched = f;
    new MutationObserver(() => { if (host && boss) { mount(); render(); } }).observe(f, { attributes: true, attributeFilter: ['theater', 'fullscreen'] });
  }
  function unmount() { if (host) host.remove(); host = null; }

  const CSS = `:host { all: initial; }
      .c { font: 13px/1.4 Roboto, Arial, sans-serif; color: #f1f1f1; background: #1d1d20; border: 1px solid #303034; border-radius: 12px; padding: 10px 12px; }
      .h { display: flex; align-items: center; gap: 6px; font-size: 11px; letter-spacing: .08em; text-transform: uppercase; font-weight: 700; color: #e0a83a; }
      .h span { flex: 1; } .x { background: none; border: 0; color: #8e8e93; cursor: pointer; font-size: 16px; line-height: 1; padding: 2px 4px; border-radius: 6px; }
      .x:hover { color: #fff; background: #2a2a2e; }
      .b { display: flex; gap: 10px; align-items: center; margin-top: 8px; }
      .b img { width: 48px; height: 48px; object-fit: contain; flex: none; }
      .n { font-weight: 700; font-size: 14px; }
      .bar { height: 5px; background: #2a2a2e; border-radius: 99px; overflow: hidden; margin-top: 5px; }
      .bar i { display: block; height: 100%; background: #c90e1e; transition: width .3s; }
      .s { color: #a3a3aa; font-size: 11px; margin-top: 3px; }
      .a { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-top: 9px; }
      .a button { font: 700 12.5px Roboto, Arial, sans-serif; border-radius: 8px; padding: 7px 0; background: #141416; border: 1px solid #333; cursor: pointer; user-select: none; touch-action: none; }
      .a button:active { transform: translateY(1px); }
      .m { text-align: center; font-size: 12px; color: #a3a3aa; margin-top: 6px; min-height: 16px; }`;
  let ui = {};
  function setMsg(parts) { ui.m.replaceChildren(...parts.map((p) => (typeof p === 'string' ? document.createTextNode(p) : p))); }
  function paintBoss() {
    ui.hp.style.width = `${Math.max(0, (boss.hp / boss.hpMax) * 100)}%`;
    ui.hpt.textContent = `${fmt(boss.hp)} / ${fmt(boss.hpMax)} PV`;
    ui.weak.replaceChildren(boss.noWeak ? document.createTextNode('aucune') : boss.weakness ? h('b', { style: `color:${COL[boss.weakness.el]}`, text: EL[boss.weakness.el] }) : document.createTextNode('???'));
  }

  function render(msg) {
    const root = mount().shadowRoot;
    ui.hp = h('i'); ui.hpt = h('span'); ui.weak = h('span'); ui.m = h('div', { class: 'm' });
    const btns = Object.keys(EL).map((el) => {
      let hold = null; const stop = () => { clearInterval(hold); hold = null; };
      return h('button', { style: `color:${COL[el]}`, on: {
        pointerdown: (e) => { e.preventDefault(); attack(el); stop(); hold = setInterval(() => attack(el), 1000); },
        pointerup: stop, pointerleave: stop, pointercancel: stop,
      } }, EL[el]);
    });
    root.replaceChildren(
      h('style', { text: CSS }),
      h('div', { class: 'c' },
        h('div', { class: 'h' }, h('span', { text: boss.special ? 'Passe-Mondes · ✦ boss spécial' : 'Passe-Mondes · boss en cours' }),
          h('button', { class: 'x', title: 'Masquer pour ce boss', 'aria-label': 'Masquer', on: { click: () => { chrome.storage.local.set({ ytHidden: boss.id }); unmount(); } } }, '×')),
        h('div', { class: 'b' }, h('img', { src: chrome.runtime.getURL(`img/boss/${boss.kind}.webp`), alt: '', on: { error: (e) => { e.target.style.display = 'none'; } } }),
          h('div', { style: 'flex:1;min-width:0' }, h('div', { class: 'n', text: boss.name }),
            h('div', { class: 'bar' }, ui.hp), h('div', { class: 's' }, ui.hpt, ' · faiblesse : ', ui.weak))),
        h('div', { class: 'a' }, btns), ui.m));
    paintBoss();
    if (msg) setMsg(msg); else setMsg([token || mine ? `Tes attaques : ${mine?.attacks || 0} / 30 · maintiens pour enchaîner` : 'Attaque : ton héros naîtra à ton premier coup']);
  }

  async function ensureHero() {
    if (token) return;
    const r = await api('/api/player', { method: 'POST', body: { pseudo: 'Aventurier ' + Math.floor(1000 + Math.random() * 9000) } });
    token = r.token; await chrome.storage.sync.set({ pmToken: token });
  }

  async function attack(el) {
    if (Date.now() - last < 1000 || !boss) return; last = Date.now();
    if (!host?.shadowRoot) return;
    try {
      await ensureHero();
      const r = await api('/api/attack', { method: 'POST', body: { attacks: [el], bossId: boss.id } });
      const hit = (r.results || [])[0]; mine = r.mine; boss = r.boss; paintBoss();
      if (!hit) setMsg(['Tu as utilisé toutes tes attaques sur ce boss.']);
      else if (hit.heal) setMsg([h('span', { style: 'color:#5be38a', text: `Mauvais élément : il récupère ${fmt(hit.heal)} PV` })]);
      else setMsg([h('b', { style: `color:${COL[hit.el]}`, text: `−${fmt(hit.dmg)}` }), hit.weak ? ' · ' : '', hit.weak ? h('b', { text: 'faiblesse !' }) : '', hit.crit ? ' · critique' : '', ` · ${mine.attacks} / 30`]);
      if (r.outcome === 'dead') render([h('b', { style: 'color:#e0a83a', text: 'Boss vaincu !' }), ' Butin et XP sur ta fiche.']);
    } catch (e) { setMsg([e.message]); }
  }

  // après une mise à jour de l'extension, l'ancien script reste sur les onglets YouTube ouverts : il s'arrête proprement
  const alive = () => { try { return !!chrome.runtime?.id; } catch { return false; } };
  let early = null;
  const retire = () => { clearInterval(timer); clearInterval(early); document.removeEventListener('yt-navigate-finish', start); try { unmount(); } catch { /* */ } };
  async function check() {
    if (!alive()) return retire();
    const { ytBoss = true } = await new Promise((r) => chrome.storage.local.get('ytBoss', r));
    if (!ytBoss || !isMezuskyVideo()) { unmount(); return; }
    console.info('[Mezusky] vidéo Mezusky Gaming détectée, recherche du boss…');
    ({ pmToken: token } = await get({ pmToken: '' }));
    try {
      const b = await api('/api/boss');
      const { ytHidden } = await new Promise((r) => chrome.storage.local.get('ytHidden', r));
      if (!b.boss || b.boss.status !== 'active' || b.boss.id === ytHidden) { unmount(); return; }
      const first = !boss || boss.id !== b.boss.id || !host;
      boss = b.boss; mine = b.mine;
      if (first) render(); else if (host?.shadowRoot && ui.hp) paintBoss(); // PV à jour pendant la vidéo
      watchLayout();
    } catch (e) { console.info('[Mezusky] boss indisponible :', e.message); }
  }

  // la chaîne s'affiche quelques secondes après la vidéo : on regarde plusieurs fois au début
  const start = () => {
    if (!alive()) return retire();
    clearInterval(timer); clearInterval(early); let tries = 0;
    early = setInterval(async () => { tries++; if (isMezuskyVideo() || tries > 12) { clearInterval(early); await check(); } }, 1500);
    timer = setInterval(check, 30000);
  };
  document.addEventListener('yt-navigate-finish', start); // YouTube change de vidéo sans recharger la page
  start();
})();
