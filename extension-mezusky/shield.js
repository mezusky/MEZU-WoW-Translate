// Sécurité : repère les faux sites Ankama et Blizzard. Tout est vérifié dans le navigateur :
// aucune adresse visitée n'est envoyée nulle part.
const SHIELD = (() => {
  // sites officiels (et leurs sous-domaines) : jamais bloqués
  const OFFICIAL = ['ankama.com', 'dofus.com', 'dofus.fr', 'dofus-retro.com', 'dofus-touch.com', 'dofus-la-serie.com', 'dofus-le-film.com',
    'wakfu.com', 'waven-game.com', 'krosmaga.com', 'krosmaster.com', 'krosmoz.com', 'ankama-events.com', 'ankama-games.com',
    'ankama-shop.com', 'ankama-editions.com', 'ankama-group.com',
    'blizzard.com', 'battle.net', 'battlenet.com.cn', 'blizzard.cn', 'worldofwarcraft.com', 'wow-europe.com', 'blizzardgearstore.com'];
  const BRANDS = ['ankama', 'dofus', 'wakfu', 'waven', 'blizzard', 'battlenet', 'battle-net', 'battle.net', 'worldofwarcraft'];
  // mots typiques des pièges : connexion, compte, cadeau, boutique, quête…
  const BAIT = /(login|log-in|signin|sign-in|connexion|connect|account|compte|secur|verif|auth|support|gift|cadeau|reward|recompense|giveaway|free|gratuit|bonus|promo|event|evenement|shop|boutique|store|retro|beta|launcher|download|telecharg|claim|grimoire|parchemin|quete|quest|tournoi|tournament|tournois|actualit|news|devblog|forum|succes|consommable|tutori|unity|mmorpg|xn--|(^|[.-])w{2,4}-|^w{3,4}(dofus|ankama|wakfu|blizzard)|^[wv]{3,4}-?(dofus|ankama|wakfu|blizzard))/;
  const LOOK = (s) => s.replace(/rn/g, 'm').replace(/vv/g, 'w').replace(/0/g, 'o').replace(/1/g, 'l').replace(/3/g, 'e');
  const under = (host, d) => host === d || host.endsWith('.' + d);
  const inList = (host, l) => (l || []).some((d) => under(host, d));
  // archives et traducteurs : ils affichent de vraies pages sous une autre adresse
  const MIRROR = ['archive.org', 'translate.goog', 'googleusercontent.com', 'archive.ph', 'archive.today'];
  // Les faux sites recopient les adresses de dofus.com (/fr/mmorpg/actualites/…), même quand leur nom ne ressemble à rien.
  const COPY = /^\/(?:[a-z]{2}\d?\/)?mmorpg\/(?:actualites|news|noticias|event|evenement|cadeau|boutique|recompense|grimoire|parchemin|succes)|\/anomalie-des-[a-z]+\/quete\/|\/anomalie-\d+\/ins/;

  // nombre de lettres à changer pour passer d'un nom à l'autre
  function gap(a, b) {
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const c = [i];
      for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      p = c;
    }
    return p[b.length];
  }

  function verdict(url, blocked, warn, safe) {
    let host; let path;
    try { const u = new URL(url); if (!/^https?:$/.test(u.protocol)) return null; host = u.hostname.toLowerCase().replace(/\.$/, '').replace(/^www\./, ''); path = u.pathname.toLowerCase(); } catch { return null; }
    if (inList(host, OFFICIAL)) return null;
    // la liste des sites bloqués passe avant celle des sites sûrs : un site sûr piraté peut être bloqué
    if (inList(host, blocked)) return { host, level: 'blocked' };
    if (inList(host, safe) || inList(host, MIRROR)) return null;
    if (inList(host, warn)) return { host, level: 'warn' };
    if (COPY.test(path)) return { host, level: 'suspect' };
    let brands = BRANDS.filter((b) => host.includes(b));
    // « blizzard » veut aussi dire tempête : skis, lampes, déneigement… On n'alerte que si le nom ne dit rien d'autre.
    if (brands.length === 1 && brands[0] === 'blizzard') {
      const rest = (host.split('.').slice(-2, -1)[0] || '').split('blizzard');
      const other = rest.join('-').replace(new RegExp(BAIT.source.split('|xn--')[0].slice(1), 'g'), '').replace(/(^|-)(eu|us|uk|fr|de|gm|net|battle|wow|classic|warning|anniversary|customer|service)+(?=-|$)/g, '').replace(/-/g, '');
      if (rest.length < 2 || other.length > 1) brands = [];
      else if (rest.join('').replace(/-/g, '')) return { host, level: 'suspect' };
    }
    if (brands.length && (BAIT.test(host) || new Set(brands.map((b) => b.replace(/[-.]/, ''))).size >= 2)) return { host, level: 'suspect' };
    // imitations du nom : « ankarna », « d0fus », « bIizzard »…
    const label = host.split('.').slice(-2, -1)[0] || '';
    if (!brands.length && BRANDS.some((b) => LOOK(label) === b || LOOK(label).replace(/-/g, '') === b.replace('-', ''))) return { host, level: 'suspect' };
    // imitations de Dofus pour les Noobs, le fan-site le plus copié
    const flat = label.replace(/-/g, '');
    if (flat.length > 12 && gap(flat, 'dofuspourlesnoobs') <= 4) return { host, level: 'suspect' };
    return null;
  }
  return { verdict };
})();
