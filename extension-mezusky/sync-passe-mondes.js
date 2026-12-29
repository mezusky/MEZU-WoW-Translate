// Garde le héros Passe-Mondes dans le bloc-notes de l'extension (synchronisé par ton compte Google).
// - Le site a un héros : l'extension le retient.
// - Le site n'en a pas encore (nouvel appareil) : l'extension le lui redonne.
(() => {
  const KEY = 'guilde_token';
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  chrome.storage.sync.get({ pmToken: '', pmAuto: true }, ({ pmToken, pmAuto }) => {
    if (!pmAuto) return;
    if (!read() && pmToken) { try { localStorage.setItem(KEY, pmToken); } catch { /* navigation privée */ } }
    let last = read();
    const save = () => { const t = read(); if (t && t !== pmToken) { chrome.storage.sync.set({ pmToken: t }); pmToken = t; } last = t; };
    save();
    // le héros peut être créé pendant la visite (première attaque) : on regarde de temps en temps
    let n = 0; const iv = setInterval(() => { if (!chrome.runtime?.id) return clearInterval(iv); if (read() !== last) save(); if (++n > 120) clearInterval(iv); }, 5000);
  });
})();
