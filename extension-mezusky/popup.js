// Mezusky : fenêtre de l'extension.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n || 0).toLocaleString('fr-FR');
  const EL = { feu: 'Feu', givre: 'Givre', foudre: 'Foudre' };
  const TIER = ['#9a9aa0', '#c08a52', '#c9ccd4', '#e0a83a'];
  const MODS = [
    ['video', 'Dernière vidéo'],
    ['pm', 'Passe-Mondes'],
    ['trad', 'Traduction'],
    ['notes', 'Bloc-notes'],
    ['sites', 'Créations'],
    ...(MZ.CREATOR_CODE ? [['support', 'Soutenir Mezusky']] : []),
  ];
  const sync = (d) => new Promise((r) => chrome.storage.sync.get(d, r));
  const local = (d) => new Promise((r) => chrome.storage.local.get(d, r));

  let S; // réglages + bloc-notes (synchronisés par le compte Google)
  let VUE = ''; // page ouverte dans la fenêtre ('' = accueil)
  let tour = 0; // évite qu'une réponse lente s'affiche sur une autre page

  async function api(path, opts = {}) {
    const r = await fetch(MZ.PM_API + path, {
      method: opts.method || 'GET',
      headers: { 'Content-Type': 'application/json', ...(S.pmToken ? { Authorization: 'Bearer ' + S.pmToken } : {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || 'Erreur'); e.status = r.status; throw e; }
    return j;
  }

  const ago = (iso) => {
    const d = (Date.now() - new Date(iso)) / 60000;
    if (d < 60) return `il y a ${Math.max(1, Math.round(d))} min`;
    if (d < 1440) return `il y a ${Math.round(d / 60)} h`;
    const j = Math.round(d / 1440); return `il y a ${j} jour${j > 1 ? 's' : ''}`;
  };

  // ---------- modules ----------
  async function videoCard() {
    const { latestVideo: v, lastSeenVideo } = await local({ latestVideo: null, lastSeenVideo: '' });
    if (!v) { chrome.runtime.sendMessage('check'); return '<p class="mut">La vidéo se charge. Rouvre la fenêtre dans un instant.</p>'; }
    const fresh = v.id !== lastSeenVideo;
    chrome.storage.local.set({ lastSeenVideo: v.id }); chrome.action.setBadgeText({ text: '' });
    return `<a class="video" href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">
        <img src="https://i.ytimg.com/vi/${esc(v.id)}/hq720.jpg" data-secours="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="">
        <b title="${esc(v.title)}">${esc(v.title)}</b><span class="mut">${fresh ? '<i class="neuf"></i>Nouvelle vidéo' : 'Dernière vidéo'}, ${ago(v.published)}</span></a>`;
  }

  async function pmCard() {
    const card = (body) => body;
    if (!S.pmToken) {
      return card(`<p class="soft" style="margin:0 0 10px">Ouvre le site une fois : ton héros sera relié tout seul. Ou colle ton code de récupération.</p>
        <div class="row"><input id="pmcode" placeholder="Code de récupération"><button class="btn" id="pmok">Relier</button></div>
        <div style="margin-top:8px"><a class="btn" href="${MZ.PM_SITE}" target="_blank" rel="noopener">Ouvrir Passe-Mondes</a></div>`);
    }
    let me, b;
    try {
      [me, b] = await Promise.all([api('/api/me'), api('/api/boss')]);
    } catch (e) {
      if (e.status === 401) { await chrome.storage.sync.set({ pmToken: '' }); S.pmToken = ''; return pmCard(); }
      return card('<div class="mut">Le jeu est injoignable pour le moment.</div>');
    }
    const m = me.me; const boss = b.boss && b.boss.status === 'active' ? b.boss : null;
    const title = m.eclats.length === 6 ? `<div style="color:var(--L);font:700 11px Cinzel,Georgia,serif">${m.hero === 'fille' ? 'Maîtresse des Mondes' : 'Maître des Mondes'}</div>` : '';
    let html = `<div class="hero"><img src="img/heros/${m.hero}-${m.tier + 1}.webp" alt="" style="--tier:${TIER[m.tier]}">
        <div style="flex:1;min-width:0"><b style="font:700 14px Cinzel,Georgia,serif">${esc(m.pseudo)}</b>${m.supporterUntil ? ' <span style="color:#b58cff" title="Soutien">♥</span>' : ''}${title}
          <div class="mut" style="font-size:12px">Niveau ${m.level} · ${esc(m.tierName)}</div>
          <div class="bar"><i style="width:${m.xpNext ? (m.xp / m.xpNext) * 100 : 100}%"></i></div></div></div>`;
    if (boss) {
      const mine = b.mine || { attacks: 0, damage: 0 };
      html += `<div class="boss"><img src="img/boss/${esc(boss.kind)}.webp" alt="">
          <div style="flex:1;min-width:0"><b>${esc(boss.name)}</b>
            <div class="bar hp"><i id="hp" style="width:${(boss.hp / boss.hpMax) * 100}%"></i></div>
            <div class="mut" style="font-size:11px;margin-top:4px"><span id="hpt">${fmt(boss.hp)} / ${fmt(boss.hpMax)} PV</span> · faiblesse : ${boss.noWeak ? 'aucune' : boss.weakness ? `<b style="color:var(--${boss.weakness.el})">${EL[boss.weakness.el]}</b>` : '???'}</div>${boss.special ? '<div style="color:var(--L);font-size:11px;font-weight:700;margin-top:3px">✦ Boss spécial · XP doublée</div>' : ''}</div></div>
        <div class="atk">${Object.keys(EL).map((e) => `<button class="${e}" data-el="${e}">${EL[e]}</button>`).join('')}</div>
        <div class="hit mut" id="hit">Tes attaques : <b id="att">${mine.attacks}</b> / 30 · maintiens pour enchaîner</div>`;
      pmBoss = boss;
    } else {
      html += '<div class="mut" style="margin-top:10px;font-size:12px">Pas de boss en ce moment : un nouveau arrive avec chaque nouvelle vidéo.</div>';
    }
    html += `<div style="margin-top:10px"><a class="btn" href="${MZ.PM_SITE}" target="_blank" rel="noopener">Ma fiche complète</a></div>`;
    if (!m.supporterUntil) html += `<details class="mcode"><summary class="mut">Membre de la chaîne YouTube ? Code du mois</summary>
        <div class="row" style="margin-top:6px"><input id="mcode" placeholder="Code du mois"><button class="btn" id="mcok">Valider</button></div><div class="mut" id="mcmsg" style="font-size:11px;margin-top:4px"></div></details>`;
    return card(html);
  }
  // image de boss pas encore livrée : on cache le cadre cassé
  document.addEventListener('error', (e) => { if (e.target.matches && e.target.matches('.boss img')) e.target.style.display = 'none'; }, true);
  let pmBoss = null;

  // Soutien : code créateur (affiché seulement quand il est renseigné dans config.js)
  function supportCard() {
    return `<p class="soft" style="margin:0 0 8px;font-size:12px">Sur la boutique Ankama, utilise mon code créateur : tu paies le même prix, et une petite part me revient.</p>
      <div class="code"><span style="letter-spacing:.08em;font-weight:700">${esc(MZ.CREATOR_CODE)}</span><button class="btn" id="ccode">Copier</button></div>`;
  }

  function notesCard() {
    const code = S.pmToken ? `<div class="code"><span id="cv">••••••••••••••••</span><button class="btn" id="cshow">Afficher</button><button class="btn" id="ccopy">Copier</button></div>
      <div class="mut" style="font-size:11px;margin:4px 0 10px">Code Passe-Mondes · retrouvé sur tes ordinateurs où ton navigateur est connecté au même compte.</div>` : '';
    return `${code}
      <textarea id="notes" maxlength="6000" placeholder="Tes codes, idées, notes…">${esc(S.notes)}</textarea>
      <div class="mut" style="font-size:11px;margin-top:4px" id="nsaved">Enregistré tout seul</div>`;
  }

  // les autres sites de Mezusky
  function sitesCard() {
    return `<div class="sites">${MZ.SITES.map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener"><img src="${esc(l.img)}" alt=""><span><b>${esc(l.name)}</b><small>${esc(l.text)}</small></span></a>`).join('')}</div>`;
  }

  // liens : une rangée d'icônes en bas
  const ICONS = {
    Twitch: 'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z',
    YouTube: 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
    X: 'M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z',
    Instagram: 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.95 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077',
    TikTok: 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
  };
  function linksBar() {
    return `<nav class="links">${MZ.LINKS.filter((l) => l.url).map((l) => `<a href="${esc(l.url)}" target="_blank" rel="noopener" title="${esc(l.name)}" aria-label="${esc(l.name)}" style="--c:${l.color}"><svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor"><path d="${ICONS[l.name] || ''}"/></svg></a>`).join('')}</nav>`;
  }

  // ---------- écrans ----------
  // Une page = une section. L'accueil montre la vidéo et des tuiles qui ouvrent les pages.
  const PAGES = {
    pm: ['Passe-Mondes', 'var(--L)', pmCard],
    notes: ['Bloc-notes', 'var(--givre)', notesCard],
    sites: ['Créations', '#4fd1a5', sitesCard],
    support: ['Soutenir', '#b58cff', supportCard],
    protection: ['Protection', 'var(--ok)', protection],
    trad: ['Traduction', '#7fb6ff', traduction],
    reglages: ['Réglages', 'var(--ink)', reglages],
  };
  const DESSINS = {
    trad: '<path d="M3.5 5.5h9M8 3.5v2M10.8 5.5c-.8 4-3.400 6.800-7 8.300M5.300 8.500c1.200 2.300 3.200 4.100 5.900 5.300M12.500 20.500l4-10 4 10M13.900 17h5.200"/>',
    pm: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5 18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2"/>',
    notes: '<path d="M6 3.5h9l4 4v13H6zM9.5 11h6M9.5 15h4"/>',
    sites: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    support: '<path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>',
  };
  async function home() {
    VUE = ''; const t = ++tour;
    const L = MODS.map((m) => m[0]).filter((k) => k !== 'video' && S.mods[k]);
    const video = S.mods.video ? await videoCard() : '';
    if (t !== tour) return;
    montre(false);
    $('#home').innerHTML = video + (L.length ? `<nav class="tuiles" style="--n:${L.length}">${L.map((k) => `<button type="button" data-vue="${k}" style="--c:${PAGES[k][1]}"><svg viewBox="0 0 24 24" aria-hidden="true">${DESSINS[k]}</svg>${PAGES[k][0]}${k === 'trad' ? '<em class="beta">Bêta</em>' : ''}</button>`).join('')}</nav>` : video ? '' : '<p class="mut">Tout est masqué. Choisis ce que tu veux voir dans les réglages.</p>') + linksBar();
    const im = $('.video img'); if (im) { const secours = () => { im.onerror = im.onload = null; im.src = im.dataset.secours; }; im.onerror = secours; im.onload = () => { if (im.naturalWidth < 200) secours(); }; }
    paintShield();
    // un point rouge quand un boss attend
    if (S.mods.pm) api('/api/boss').then((b) => { if (b.boss?.status === 'active') $('[data-vue=pm]')?.classList.add('point'); }).catch(() => {});
  }
  function montre(page) { $('#home').hidden = page; $('#page').hidden = !page; $('#top').hidden = page; $('#top2').hidden = !page; }
  async function ouvre(k) {
    VUE = k; const t = ++tour; const [nom, coul, f] = PAGES[k];
    $('#titre').textContent = nom; if (k === 'trad') $('#titre').insertAdjacentHTML('beforeend', '<em class="beta">Bêta</em>'); $('#titre').style.color = coul; $('#page').innerHTML = '<p class="mut">Chargement…</p>'; montre(true); $('#back').focus();
    const h = await f(); if (t !== tour) return;
    $('#page').innerHTML = h; bindHome(); if (k === 'reglages') bindReglages(); if (k === 'protection') bindProtection(); if (k === 'trad') bindTraduction();
  }
  const refait = () => (VUE ? ouvre(VUE) : home());
  $('#back').addEventListener('click', home);
  $('#home').addEventListener('click', (e) => { const b = e.target.closest('[data-vue]'); if (b) ouvre(b.dataset.vue); });

  function bindHome() {
    $('#pmok')?.addEventListener('click', async () => {
      const t = $('#pmcode').value.trim(); if (!t) return;
      S.pmToken = t; await chrome.storage.sync.set({ pmToken: t }); refait();
    });
    $('#mcok')?.addEventListener('click', async () => {
      try { const r = await api('/api/me/member-code', { method: 'POST', body: { code: $('#mcode').value } }); $('#mcmsg').textContent = r.message; setTimeout(refait, 1800); }
      catch (e) { $('#mcmsg').textContent = e.message; }
    });
    $('#ccode')?.addEventListener('click', async () => { await navigator.clipboard.writeText(MZ.CREATOR_CODE); $('#ccode').textContent = 'Copié'; });
    $('#cshow')?.addEventListener('click', () => { $('#cv').textContent = S.pmToken; });
    $('#ccopy')?.addEventListener('click', async () => { await navigator.clipboard.writeText(S.pmToken); $('#ccopy').textContent = 'Copié'; });
    let to; $('#notes')?.addEventListener('input', (e) => {
      $('#nsaved').textContent = '…'; clearTimeout(to);
      to = setTimeout(async () => { S.notes = e.target.value; await chrome.storage.sync.set({ notes: S.notes }); const n = $('#nsaved'); if (n) n.textContent = 'Enregistré tout seul'; }, 500);
    });
    // attaques : clic = une attaque, maintien = une par seconde
    document.querySelectorAll('.atk button').forEach((btn) => {
      let hold = null; const stop = () => { clearInterval(hold); hold = null; };
      btn.addEventListener('pointerdown', (e) => { e.preventDefault(); attack(btn.dataset.el); stop(); hold = setInterval(() => attack(btn.dataset.el), 1000); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => btn.addEventListener(ev, stop));
    });
  }

  let last = 0;
  async function attack(el) {
    if (Date.now() - last < 1000 || !pmBoss) return; last = Date.now();
    try {
      const r = await api('/api/attack', { method: 'POST', body: { attacks: [el], bossId: pmBoss.id } });
      const h = (r.results || [])[0];
      const hit = $('#hit');
      if (h) hit.innerHTML = h.heal ? `<span style="color:#5be38a">Mauvais élément : le boss récupère ${fmt(h.heal)} PV</span>`
        : `<b style="color:var(--${h.el})">−${fmt(h.dmg)}</b>${h.weak ? ' · <b>faiblesse !</b>' : ''}${h.crit ? ' · critique' : ''} · ${r.mine.attacks} / 30`;
      else hit.textContent = 'Tu as utilisé toutes tes attaques sur ce boss.';
      $('#hp').style.width = `${(r.boss.hp / r.boss.hpMax) * 100}%`; $('#hpt').textContent = `${fmt(r.boss.hp)} / ${fmt(r.boss.hpMax)} PV`;
      if (r.outcome === 'dead') setTimeout(() => { if (VUE === 'pm') refait(); }, 1200);
    } catch (e) { $('#hit').textContent = e.message; }
  }

  const inter = (id, nom, on) => `<label class="opt"><span>${nom}</span><input type="checkbox" class="switch" id="${id}"${on ? ' checked' : ''}></label>`;
  async function reglages() {
    const o = await local({ notify: true, ytBoss: true, bossNotif: true });
    return `<h2>Sur l'accueil</h2><div class="past">${MODS.map(([k, n]) => `<label><input type="checkbox" data-mod="${k}"${S.mods[k] ? ' checked' : ''}><span>${n === 'Dernière vidéo' ? 'Vidéo' : n === 'Soutenir Mezusky' ? 'Soutenir' : n}</span></label>`).join('')}</div>
      <h2>M'avertir</h2>${inter('notify', 'Nouvelle vidéo', o.notify)}${inter('bossnotif', 'Nouveau boss', o.bossNotif)}
      <h2>Passe-Mondes</h2>${inter('ytboss', 'Boss sur mes vidéos YouTube', o.ytBoss)}${inter('pmauto', 'Connexion automatique du héros', S.pmAuto)}
      <div class="foot"><span>Version ${chrome.runtime.getManifest().version}</span>${S.pmToken ? '<button type="button" id="forget">Dissocier mon héros</button>' : ''}</div>`;
  }
  function bindReglages() {
    document.querySelectorAll('[data-mod]').forEach((c) => c.addEventListener('change', () => { S.mods[c.dataset.mod] = c.checked; chrome.storage.sync.set({ mods: S.mods }); }));
    $('#notify').addEventListener('change', (e) => { chrome.storage.local.set({ notify: e.target.checked }); if (!e.target.checked) chrome.action.setBadgeText({ text: '' }); });
    $('#bossnotif').addEventListener('change', (e) => chrome.storage.local.set({ bossNotif: e.target.checked }));
    $('#ytboss').addEventListener('change', (e) => chrome.storage.local.set({ ytBoss: e.target.checked }));
    $('#pmauto').addEventListener('change', (e) => { S.pmAuto = e.target.checked; chrome.storage.sync.set({ pmAuto: S.pmAuto }); });
    $('#forget')?.addEventListener('click', async (e) => {
      if (!e.target.dataset.sur) { e.target.dataset.sur = 1; e.target.textContent = 'Confirmer ? Il reste sur le site'; return; }
      S.pmToken = ''; await chrome.storage.sync.set({ pmToken: '' }); refait();
    });
  }

  // Traduction : les guides WoW anglais, en français de joueur
  const WOWHEAD = { origins: chrome.runtime.getManifest().optional_host_permissions };
  const TRADUITS = [["Wowhead", "https://www.wowhead.com/forever/guides/classes"], ["Mobalytics", "https://mobalytics.gg/wow-forever"], ["Icy Veins", "https://www.icy-veins.com/wow/"], ["WoW Forever Database", "https://wow-forever.gg/"], ["Murlok", "https://murlok.io/"], ["CurseForge", "https://www.curseforge.com/wow"], ["Raidbots", "https://www.raidbots.com/simbot"], ["Warcraft Maps", "https://warcraftmaps.com/transmog"], ["Hall of Mogs", "https://hallofmogs.com/"], ["AHledger", "https://ahledger.com/"]];
  const saitTraduire = async () => { try { return 'Translator' in self && await Translator.availability({ sourceLanguage: 'en', targetLanguage: 'fr' }) !== 'unavailable'; } catch (e) { return false; } };
  async function traduction() {
    const o = await sync({ trad: false, tradAuto: true, tradMots: true });
    const ok = o.trad && await chrome.permissions.contains(WOWHEAD);
    if (!await saitTraduire()) return '<p class="soft">Ton navigateur ne sait pas encore traduire tout seul. Il faut Chrome ou Edge, à jour, sur ordinateur.</p>';
    return `${inter('trad', 'Traduire les sites WoW', ok)}<p class="soft">Les sites anglais passent en français, avec les vrais noms des sorts et les mots des joueurs. Tout se fait sur ton ordinateur.</p>
      <p class="soft">C'est une bêta : il reste des phrases maladroites. Sélectionne-en une et clique sur « Mal traduit ? » pour m'aider à la corriger.</p>
      <div id="tradplus"${ok ? '' : ' hidden'}>${inter('tradauto', 'Traduire tout seul', o.tradAuto)}${inter('tradmots', 'Expliquer les mots de joueur', o.tradMots)}
      <p class="tsi">Sites traduits</p><div class="tsl">${TRADUITS.map(([n, u]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join('')}</div></div>`;
  }
  function bindTraduction() {
    const t = $('#trad'); if (!t) return;
    t.addEventListener('change', async () => {
      if (!t.checked) { await chrome.storage.sync.set({ trad: false }); $('#tradplus').hidden = true; return; }
      // la fenêtre peut se fermer pendant la question du navigateur : on note le choix avant
      chrome.storage.sync.set({ trad: true });
      const ok = await chrome.permissions.request(WOWHEAD).catch(() => false);
      if (!ok) { chrome.storage.sync.set({ trad: false }); t.checked = false; toast('Sans l\'autorisation, je ne peux pas traduire Wowhead.'); return; }
      $('#tradplus').hidden = false; toast('C\'est activé. Recharge ta page Wowhead.');
    });
    $('#tradauto').addEventListener('change', (e) => chrome.storage.sync.set({ tradAuto: e.target.checked }));
    $('#tradmots').addEventListener('change', (e) => chrome.storage.sync.set({ tradMots: e.target.checked }));
  }

  // Protection : l'interrupteur et le signalement au même endroit
  let curHost = '';
  const RAISONS = [['phishing', 'Phishing', 'Faux site qui vole les comptes'], ['hack', 'Hack / triche', 'Faux logiciel de triche ou de bot'], ['arnaque', 'Arnaque', 'Faux cadeau, concours, vente de kamas ou d\'or'], ['virus', 'Virus', 'Téléchargement piégé']];
  async function protection() {
    const { shieldOn, shieldList } = await local({ shieldOn: true, shieldList: [] });
    curHost = '';
    try { const [tab] = await chrome.tabs.query({ active: true, currentWindow: true }); const u = new URL(tab.url); if (/^https?:$/.test(u.protocol)) curHost = u.hostname.replace(/^www\./, ''); } catch { /* onglet sans adresse */ }
    return `${inter('shieldon', 'Bloquer les faux sites', shieldOn)}<p class="soft">Les faux sites Ankama et Blizzard sont arrêtés avant que tu ne cliques.${shieldList.length ? ` ${fmt(shieldList.length)} sont déjà connus.` : ''}</p>
      <button type="button" class="large" id="m-report"${curHost ? '' : ' disabled'}>${curHost ? `Signaler ${esc(curHost)}` : 'Ouvre un site pour le signaler'}</button>
      <div id="why" class="why" hidden><p class="soft">Pourquoi ?</p>${RAISONS.map(([k, n, d]) => `<button type="button" data-reason="${k}">${n}<small>${d}</small></button>`).join('')}</div>`;
  }
  function bindProtection() {
    $('#shieldon').addEventListener('change', (e) => chrome.storage.local.set({ shieldOn: e.target.checked }));
    $('#m-report').addEventListener('click', () => { $('#why').hidden = !$('#why').hidden; });
    $('#why').addEventListener('click', async (e) => {
      const b = e.target.closest('button[data-reason]'); if (!b) return;
      $('#why').hidden = true;
      try {
        const r = await fetch(MZ.PM_API + '/api/shield/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: curHost, reason: b.dataset.reason }) });
        const j = await r.json(); toast(j.message || j.error || 'Merci !');
      } catch { toast('Impossible d\'envoyer pour le moment.'); }
    });
  }

  // en-tête : logo vers la chaîne, état de la protection, réglages
  $('#home-link').href = MZ.HOME_URL || (MZ.LINKS.find((l) => l.name === 'YouTube') || {}).url || MZ.PM_SITE;
  function toast(t) { const d = $('#toast'); d.textContent = t; d.hidden = false; clearTimeout(toast.to); toast.to = setTimeout(() => { d.hidden = true; }, 5000); }
  async function paintShield() {
    const { shieldOn } = await local({ shieldOn: true });
    $('#shield').classList.toggle('off', !shieldOn);
    $('#shield-t').textContent = shieldOn ? 'Protection active' : 'Protection désactivée';
  }
  $('#shield').addEventListener('click', () => ouvre('protection'));
  $('#gear').addEventListener('click', () => ouvre('reglages'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && VUE) { e.preventDefault(); home(); } });

  (async () => {
    S = await sync({ mods: {}, notes: '', pmToken: '', pmAuto: true });
    S.mods = { video: true, shield: true, pm: true, trad: true, notes: true, sites: true, support: true, links: true, ...S.mods };
    home();
  })();
})();
