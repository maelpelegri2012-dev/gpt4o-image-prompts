// usage: node snap.cjs <video> <outDir> t1 t2 ...   -> stills PNG (échelle rs=1 par défaut pour aller vite : RS=1.5 pour la qualité finale)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const attach = require('./serve.cjs');
(async () => {
  const [vid, out, ...ts] = process.argv.slice(2); fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); await attach(p);
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (['error', 'warning'].includes(m.type())) console.log('CON', m.text().slice(0, 300)); });
  await p.goto(`http://app.local/${process.env.PAGE || 'index.html'}?v=${vid}&rs=${process.env.RS || 1}`); await p.waitForFunction('window.ready===true', null, { timeout: 120000 });
  const tl = await p.evaluate(() => window.timeline()); fs.writeFileSync(path.join(out, 'timeline.json'), JSON.stringify(tl)); console.log('total', tl.total.toFixed(1), 's, plans', tl.shots.map(s => s.id + '@' + s.t0.toFixed(1)).join(' '));
  let list = ts.map(Number); if (ts[0] === 'auto') { const fr = (ts[1] || '.2,.55,.9').split(',').map(Number); list = []; tl.shots.forEach(sh => fr.forEach(f => list.push(+(sh.t0 + (sh.t1 - sh.t0) * f).toFixed(2)))); }
  for (const t of list) { const t0 = Date.now(); const b64 = await p.evaluate(({ t, c }) => c ? window.coverAt(t) : window.pngAt(t), { t: +t, c: !!process.env.COVER }); fs.writeFileSync(path.join(out, `t_${(+t).toFixed(2).replace('.', '_')}.png`), Buffer.from(b64, 'base64')); console.log(t, Date.now() - t0, 'ms'); }
  await b.close();
})();
