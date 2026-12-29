/* Rejoue tous les cas déjà corrigés, dans Chrome, moteur déjà lancé (MZT.lance). Renvoie les ratés.
   « trous » : les noms de sorts n'arrivent qu'après ce délai (ms), comme sur Mobalytics quand la page est lente. */
globalThis.verifieMZT = async (cas) => {
  const z = document.createElement('main'); document.body.prepend(z); const L = cas.map((c) => { const p = document.createElement('p'); p.innerHTML = c.en; const d = document.createElement('div'); d.append(p); return d; });
  const T = []; L.forEach((d, i) => { if (cas[i].trous) d.querySelectorAll('[data-lexical-decorator]').forEach((e, j) => { const k = [...e.childNodes]; e.replaceChildren(); T.push([cas[i].trous + j * 120, e, k]); }); });
  z.append(...L); for (const [ms, e, k] of T) setTimeout(() => e.append(...k), ms); await new Promise((r) => setTimeout(r, 400)); for (let i = 0; i < 60; i++) { await new Promise((r) => setTimeout(r, 500)); if (i > 24) break; }
  const R = L.map((d, i) => { const t = d.textContent.replace(/\s+/g, ' ').trim(); return { t, ok: t.includes(cas[i].doit) && !(cas[i].interdit && new RegExp(cas[i].interdit).test(t)) }; }); z.remove(); return R;
};
