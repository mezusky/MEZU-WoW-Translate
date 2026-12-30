// Vérifie la dernière vidéo YouTube toutes les 20 minutes et allume le point rouge s'il y a du nouveau.
importScripts('config.js', 'shield.js');

async function channelId() {
  if (MZ.YOUTUBE_CHANNEL_ID) return MZ.YOUTUBE_CHANNEL_ID;
  const { ytChannel } = await chrome.storage.local.get('ytChannel');
  if (ytChannel) return ytChannel;
  const html = await (await fetch(`https://www.youtube.com/@${MZ.YOUTUBE_HANDLE}`)).text();
  const m = html.match(/"(?:externalId|channelId)":"(UC[\w-]{22})"/);
  if (!m) throw new Error('chaîne introuvable');
  await chrome.storage.local.set({ ytChannel: m[1] });
  return m[1];
}

async function checkVideos() {
  try {
    const id = await channelId();
    const xml = await (await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`)).text();
    // les Shorts ne comptent pas : seulement les vidéos
    const entry = xml.split('<entry>').slice(1).find((e) => !e.includes('/shorts/'));
    if (!entry) return;
    const pick = (re) => (entry.match(re) || [])[1] || '';
    const video = {
      id: pick(/<yt:videoId>([^<]+)</),
      title: pick(/<title>([^<]+)</).replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"'),
      published: pick(/<published>([^<]+)</),
    };
    if (!video.id) return;
    const { lastSeenVideo, notify = true } = await chrome.storage.local.get(['lastSeenVideo', 'notify']);
    await chrome.storage.local.set({ latestVideo: video });
    const fresh = video.id !== lastSeenVideo;
    // point blanc : il ressort sur l'icône rouge
    await chrome.action.setBadgeBackgroundColor({ color: '#ffffff' });
    if (chrome.action.setBadgeTextColor) await chrome.action.setBadgeTextColor({ color: '#c90e1e' });
    await chrome.action.setBadgeText({ text: fresh && notify ? '●' : '' });
  } catch (e) { /* hors ligne : on réessaiera */ }
}

// Notification quand un nouveau boss Passe-Mondes apparaît (vérifié toutes les 5 minutes)
async function checkBoss() {
  try {
    const { bossNotif = true, lastBoss = 0 } = await chrome.storage.local.get(['bossNotif', 'lastBoss']);
    const r = await fetch(MZ.PM_API + '/api/boss');
    const { boss } = await r.json();
    if (!boss || boss.status !== 'active' || boss.id === lastBoss) return;
    await chrome.storage.local.set({ lastBoss: boss.id });
    if (!bossNotif) return;
    // boss trop récent pour avoir son image ici : on montre l'icône plutôt que de perdre l'alerte
    let image = `img/boss/${boss.kind}.webp`; try { if (!(await fetch(chrome.runtime.getURL(image))).ok) image = 'img/icon128.png'; } catch (e) { image = 'img/icon128.png'; }
    const alerte = (iconUrl) => chrome.notifications.create('boss-' + boss.id, {
      type: 'basic',
      iconUrl: chrome.runtime.getURL(iconUrl),
      title: `Un boss surgit : ${boss.name} !`,
      message: 'Viens l\'attaquer avec la communauté : Feu, Givre ou Foudre ?',
      contextMessage: 'Passe-Mondes · Mezusky',
      priority: 1,
    });
    await alerte(image).catch(() => alerte('img/icon128.png'));
  } catch (e) { /* jeu injoignable : on réessaiera */ }
}
chrome.notifications.onClicked.addListener((id) => {
  if (id.startsWith('boss-')) { chrome.tabs.create({ url: MZ.PM_SITE }); chrome.notifications.clear(id); }
});

// ---------- Sécurité : faux sites ----------
// Deux sources, fusionnées toutes les 6 h : le serveur (veille et signalements) et les listes du hub Mezusky.
// Une copie des listes est livrée avec l'extension : la protection marche dès l'installation, même hors ligne.
// Chaque adresse est vérifiée ici, sans rien envoyer.
// La nouvelle adresse d'abord, l'ancienne en secours.
const LISTS = ['https://mezusky.com/extension/listes.json', 'https://mezusky.github.io/extension/listes.json'];
const names = (a) => (Array.isArray(a) ? a.filter((d) => typeof d === 'string' && /^[a-z0-9.-]+\.[a-z0-9-]{2,}$/.test(d)) : []);
const getJson = async (u) => { try { const r = await fetch(u, { cache: 'no-cache' }); return r.ok ? await r.json() : null; } catch (e) { return null; } };
async function refreshShield() {
  const [srv, web, local] = await Promise.all([getJson(MZ.PM_API + '/api/shield/list'), getJson(LISTS[0]).then((j) => j || getJson(LISTS[1])), getJson(chrome.runtime.getURL('listes.json'))]);
  const old = await chrome.storage.local.get(['shieldSrv', 'shieldWeb']);
  // une source injoignable : on garde sa dernière version connue
  const s = srv && Array.isArray(srv.domains) ? { b: names(srv.domains), w: names(srv.warn) } : old.shieldSrv || { b: [], w: [] };
  const fresh = web && Array.isArray(web.bloques) ? web : null;
  const h = fresh ? { b: names(fresh.bloques), w: names(fresh.avertir), s: names(fresh.surs) }
    : old.shieldWeb || (local ? { b: names(local.bloques), w: names(local.avertir), s: names(local.surs) } : { b: [], w: [], s: [] });
  await chrome.storage.local.set({ shieldSrv: s, shieldWeb: h, shieldList: [...new Set([...s.b, ...h.b])], shieldWarn: [...new Set([...s.w, ...h.w])], shieldSafe: h.s, shieldAt: Date.now() });
}
chrome.webNavigation.onBeforeNavigate.addListener(async (d) => {
  if (d.frameId !== 0) return;
  const { shieldOn = true, shieldList = [], shieldWarn = [], shieldSafe = [] } = await chrome.storage.local.get(['shieldOn', 'shieldList', 'shieldWarn', 'shieldSafe']);
  if (!shieldOn) return;
  const v = SHIELD.verdict(d.url, shieldList, shieldWarn, shieldSafe);
  if (!v) return;
  const { allow = {} } = await chrome.storage.session.get('allow');
  if ((allow[d.tabId] || []).includes(v.host)) return;
  chrome.tabs.update(d.tabId, { url: chrome.runtime.getURL(`alerte.html?l=${v.level}&u=${encodeURIComponent(d.url)}`) });
});
chrome.tabs.onRemoved.addListener(async (tabId) => {
  const { allow = {} } = await chrome.storage.session.get('allow');
  if (allow[tabId]) { delete allow[tabId]; chrome.storage.session.set({ allow }); }
});

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create('videos', { periodInMinutes: 20 });
  chrome.alarms.create('boss', { periodInMinutes: 5 });
  chrome.alarms.create('shield', { periodInMinutes: 360 });
  checkVideos(); checkBoss(); refreshShield();
});
chrome.runtime.onStartup.addListener(() => { checkVideos(); checkBoss(); refreshShield(); });
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'videos') checkVideos(); if (a.name === 'boss') checkBoss(); if (a.name === 'shield') refreshShield(); });
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg === 'check') checkVideos();
  if (msg && msg.type === 'shield-allow' && sender.tab) {
    // « Continuer quand même » : seulement ce site, seulement dans cet onglet
    (async () => {
      const { allow = {} } = await chrome.storage.session.get('allow');
      allow[sender.tab.id] = [...new Set([...(allow[sender.tab.id] || []), msg.host])];
      await chrome.storage.session.set({ allow }); reply(true);
    })();
    return true;
  }
});

// ---------- Passe-Mondes sur mezusky.com ----------
// Le jeu demande lui-même à l'extension de retenir le héros, ou de le lui redonner sur un nouvel appareil.
// Aucune autre adresse n'est écoutée (voir « externally_connectable » dans manifest.json).
const heroOk = (t) => typeof t === 'string' && /^[\w.~+/=-]{8,400}$/.test(t);
chrome.runtime.onMessageExternal.addListener((msg, sender, reply) => {
  let u; try { u = new URL(sender.url); } catch (e) { return; }
  if (u.origin !== 'https://mezusky.com' || !u.pathname.startsWith('/passe-mondes') || sender.frameId) return;
  (async () => {
    const { pmToken, pmAuto } = await chrome.storage.sync.get({ pmToken: '', pmAuto: true });
    if (!pmAuto) return reply({});
    if (msg && msg.type === 'pm-lire') return reply({ token: pmToken });
    if (msg && msg.type === 'pm-garder' && heroOk(msg.token)) { if (msg.token !== pmToken) await chrome.storage.sync.set({ pmToken: msg.token }); return reply({ ok: true }); }
    reply({});
  })();
  return true;
});

// ---------- Traduction des guides WoW ----------
// Rien n'est chargé tant que le joueur ne l'a pas activée (l'autorisation pour Wowhead est demandée à ce moment-là).
// autorisations demandées une seule fois, quand on allume l'option ; puis les pages concernées seulement
const TRAD_SITES = chrome.runtime.getManifest().optional_host_permissions;
const TRAD_PAGES = ["https://www.wowhead.com/*", "https://mobalytics.gg/wow*", "https://www.icy-veins.com/wow*", "https://wow-forever.gg/*", "https://murlok.io/*", "https://www.curseforge.com/wow*", "https://www.raidbots.com/*", "https://warcraftmaps.com/*", "https://hallofmogs.com/*", "https://ahledger.com/*"];
let tradFile = Promise.resolve();
const regleTrad = () => (tradFile = tradFile.then(async () => {
  try {
    const { trad = false } = await chrome.storage.sync.get('trad');
    const ok = trad && await chrome.permissions.contains({ origins: TRAD_SITES });
    const la = await chrome.scripting.getRegisteredContentScripts({ ids: ['trad-wow', 'trad-pause'] });
    if (la.length) await chrome.scripting.unregisterContentScripts({ ids: la.map((x) => x.id) });
    if (ok) await chrome.scripting.registerContentScripts([{ id: 'trad-wow', matches: TRAD_PAGES, js: ['traduction/lexique.js', 'traduction/noms.js', 'traduction/regles.js', 'traduction/banque.js', 'traduction/moteur.js', 'traduction/page.js'], css: ['traduction/page.css'], runAt: 'document_idle', persistAcrossSessions: true },
      { id: 'trad-pause', matches: ['https://mobalytics.gg/wow*'], js: ['traduction/pause.js'], runAt: 'document_idle', world: 'MAIN', persistAcrossSessions: true }]);
  } catch (e) { /* on réessaiera au prochain démarrage */ }
}));
chrome.runtime.onInstalled.addListener(regleTrad); chrome.runtime.onStartup.addListener(regleTrad);
chrome.permissions.onAdded.addListener(regleTrad); chrome.permissions.onRemoved.addListener(regleTrad);
chrome.storage.onChanged.addListener((c, z) => { if (z === 'sync' && c.trad) regleTrad(); });

// Les corrections de traduction : une liste de mots et de phrases (jamais du code), relue une fois par jour quand la traduction est allumée
const BANQUE = 'https://mezusky.com/extension/traductions.json';
async function majBanque() {
  try {
    const { trad = false } = await chrome.storage.sync.get('trad'); if (!trad) return;
    const { 'mzt-banque-vue': vue = 0 } = await chrome.storage.local.get('mzt-banque-vue'); if (Date.now() - vue < 20 * 3600e3) return;
    const r = await fetch(BANQUE, { cache: 'no-cache', credentials: 'omit' }); const t = r.ok ? await r.text() : ''; if (!t || t.length > 2e6) return;
    const j = JSON.parse(t); if (j.v !== 1 || !/^\d{4}-\d\d-\d\d$/.test(j.maj)) return; const b = { v: 1, maj: j.maj };
    for (const k of ['noms', 'avant', 'apres', 'phrases', 'libelles', 'modeles']) b[k] = Object.fromEntries(Object.entries(j[k] || {}).filter(([e, f]) => typeof f === 'string' && f && f.length < 900 && e.length < 900 && !/[<>]/.test(f)).slice(0, 20000));
    await chrome.storage.local.set({ 'mzt-banque': b, 'mzt-banque-vue': Date.now() });
  } catch (e) { /* on garde la liste livrée avec l'extension */ }
}
chrome.runtime.onInstalled.addListener(majBanque); chrome.runtime.onStartup.addListener(majBanque);
chrome.alarms.onAlarm.addListener((a) => { if (a.name === 'shield') majBanque(); });
chrome.storage.onChanged.addListener((c, z) => { if (z === 'sync' && c.trad && c.trad.newValue) majBanque(); });

// Une traduction signalée depuis une page : seul l'arrière-plan parle au serveur
chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (!msg || msg.type !== 'mal-traduit' || sender.id !== chrome.runtime.id) return;
  const { en, fr, mieux, page } = msg;
  fetch(MZ.PM_API + '/api/trad/report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ en, fr, mieux, page, v: chrome.runtime.getManifest().version }) })
    .then(async (r) => { const j = await r.json().catch(() => ({})); reply({ ok: r.ok, message: j.error || '' }); }).catch(() => reply({ ok: false }));
  return true;
});
