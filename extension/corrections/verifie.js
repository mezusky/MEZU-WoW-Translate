/* Rejoue tous les cas déjà corrigés, dans Chrome, moteur déjà lancé (MZT.lance). Renvoie les ratés. */
globalThis.verifieMZT = async (cas) => {
  const z = document.createElement('main'); document.body.prepend(z); const L = cas.map((c) => { const p = document.createElement('p'); p.innerHTML = c.en; const d = document.createElement('div'); d.append(p); return d; });
  z.append(...L); await new Promise((r) => setTimeout(r, 400)); for (let i = 0; i < 60; i++) { await new Promise((r) => setTimeout(r, 500)); if (i > 24) break; }
  const R = L.map((d, i) => { const t = d.textContent.replace(/\s+/g, ' ').trim(); return { t, ok: t.includes(cas[i].doit) && !(cas[i].interdit && new RegExp(cas[i].interdit).test(t)) }; }); z.remove(); return R;
};
