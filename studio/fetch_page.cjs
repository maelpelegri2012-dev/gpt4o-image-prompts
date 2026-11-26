// Lit une page web avec Chromium (utile pour les pages rendues en JavaScript) : node fetch_page.cjs <url> [max_caractères=12000] [attente_ms=2500]
const { chromium } = require('playwright');
(async () => {
  const [url, maxS, waitS] = process.argv.slice(2); const max = +(maxS || 12000);
  const b = await chromium.launch({ args: ['--no-sandbox'] }); const p = await b.newPage({ viewport: { width: 1280, height: 900 }, locale: 'fr-FR' });
  try { await p.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 }); await p.waitForTimeout(+(waitS || 2500)); const t = await p.evaluate(() => document.body.innerText); console.log(`# ${await p.title()}\n# ${p.url()}\n`); console.log(t.replace(/\n{3,}/g, '\n\n').slice(0, max)); }
  catch (e) { console.log('ERREUR', e.message.slice(0, 300)); } await b.close();
})();
