// usage: node snap_dev.cjs out.png '{"cam":{...},"st":{...}}' [more cfg json...]  -> out_0.png ...
const { chromium } = require('playwright'); const fs = require('fs'); const attach = require('./serve.cjs');
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
  const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); await attach(p);
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (m.type() === 'error') console.log('CON', m.text().slice(0, 400)); });
  await p.goto('http://app.local/' + (process.env.PAGE || 'dev.html') + (process.env.Q || '')); await p.waitForFunction('window.ready===true', null, { timeout: 120000 });
  const out = process.argv[2]; const cfgs = process.argv.slice(3);
  for (let i = 0; i < cfgs.length; i++) { const t0 = Date.now(); const b64 = await p.evaluate(c => window.snap(c), (cfgs[i].endsWith('.js') ? require(require('path').resolve(cfgs[i])) : JSON.parse(cfgs[i]))); fs.writeFileSync(out.replace('.png', `_${i}.png`), Buffer.from(b64, 'base64')); console.log(i, Date.now() - t0, 'ms'); }
  await b.close();
})();
