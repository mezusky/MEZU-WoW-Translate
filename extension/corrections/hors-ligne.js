// Moteur du dépôt dans Chromium avec un faux traducteur : tout ce qui sort encore entre «» serait passé par Chrome.
const { chromium } = require('playwright'), fs = require('fs'), D = process.argv[2], L = JSON.parse(fs.readFileSync(process.argv[3]));
(async () => {
  const b = await chromium.launch(); const c = await b.newContext(); await c.route('**/*', (r) => (r.request().resourceType() === 'document' ? r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>Test</title><body><main></main></body>' }) : r.fulfill({ status: 404, body: '{}' })));
  const p = await c.newPage(); const err = []; p.on('pageerror', (e) => err.push(e.message)); await p.goto('https://www.wowhead.com/forever/guide/essai');
  await p.evaluate(() => { self.Translator = { availability: async () => 'available', create: async () => ({ translate: async (s) => { (self.VU = self.VU || []).push(s); return s; } }) }; });
  for (const f of ['lexique', 'noms', 'regles', 'banque', 'moteur']) await p.evaluate((s) => (0, eval)(s), fs.readFileSync(`${D}/${f}.js`, 'utf8'));
  await p.evaluate((L) => { document.querySelector('main').innerHTML = L.map((x) => `<div><${x.b || 'p'}>${x.en}</${x.b || 'p'}></div>`).join(''); return MZT.lance({ stock: null, suivi() {} }); }, L);
  await p.waitForTimeout(3500); const o = await p.evaluate(() => [[...document.querySelectorAll('main>div')].map((e) => e.textContent), self.VU || []]);
  o[0].forEach((t, i) => { const tr = o[1].some((v) => v.replace(/<[^>]*>/g, '').slice(0, 25) === t.replace(/<[^>]*>/g, '').slice(0, 25)); const mele = t !== L[i].en && /(?<![\p{L}-])(?:the|for|and|of|your|with|to|new|get|which|how|best|what|farming)(?![\p{L}-])/iu.test(t.replace(/World of Warcraft/g, '')); console.log((mele ? 'MÉLANGE ' : t === L[i].en ? 'ANGLAIS ' : tr ? 'CHROME  ' : 'OK      ') + L[i].en.slice(0, 90) + '  =>  ' + t); }); console.log('erreurs', err); await b.close();
})();
