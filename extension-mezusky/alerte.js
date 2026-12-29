// Page d'alerte : le site demandé ressemble à un faux site (ou est connu comme tel).
const q = new URLSearchParams(location.search);
const url = q.get('u') || ''; const level = ['blocked', 'warn'].includes(q.get('l')) ? q.get('l') : 'suspect';
let host = ''; try { host = new URL(url).hostname; } catch { /* adresse illisible */ }
document.getElementById('h').textContent = host;
const t = document.getElementById('t'); document.body.className = level;
if (level === 'blocked') {
  t.textContent = 'Faux site bloqué';
  document.getElementById('d').textContent = 'Ce site cherche à voler tes identifiants. Ne te connecte pas.';
} else if (level === 'warn') {
  t.textContent = 'Site à risque'; t.className = 'suspect';
  document.getElementById('d').textContent = "Triche, vente de kamas ou d'or, ou fausse boutique : tu peux perdre ton argent et ton compte.";
  document.getElementById('tip').textContent = "Ne télécharge rien ici, et n'y tape jamais tes identifiants Ankama ou Blizzard.";
} else {
  t.textContent = 'Site suspect détecté'; t.className = 'suspect';
  document.getElementById('d').textContent = "Cette adresse ressemble à celle d'un site connu. C'est peut-être un faux : vérifie-la lettre par lettre.";
}
document.getElementById('back').addEventListener('click', () => { if (history.length > 2) history.go(-2); else location.href = 'https://www.google.com/'; });
document.getElementById('go').addEventListener('click', async () => {
  if (!host || !/^https?:\/\//i.test(url)) return;
  await chrome.runtime.sendMessage({ type: 'shield-allow', host });
  location.href = url;
});
