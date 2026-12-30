// À lancer dans une page Wowhead laissée en anglais (sessionStorage['mzt-anglais']='1') : traduit la page avec un commit du dépôt,
// puis RELU = ce qui est encore passé par le traducteur de Chrome (donc à relire en priorité).
globalThis.RELIRE = async (sha) => {
  const g = (f) => fetch(`https://raw.githubusercontent.com/mezusky/MEZU-WoW-Translate/${sha}/extension/${f}.js`, { cache: 'reload' }).then((r) => r.text());
  globalThis.VU = []; const c = Translator.create.bind(Translator);
  Translator.create = async (o) => { const t = await c(o); return { translate: async (s) => { const r = await t.translate(s); VU.push([s, r]); return r; } }; };
  for (const f of ['lexique', 'noms', 'regles', 'banque', 'moteur']) (0, eval)(await g(f));
  globalThis.FINI = 0; MZT.lance({ stock: null, suivi() {} }).then(() => (globalThis.FINI = 1));
};
globalThis.LIGNES = () => document.querySelector('#guide-body').innerText.split('\n').map((x) => x.trim().replace(/\s+/g, ' ')).filter((x) => x.length > 25);
