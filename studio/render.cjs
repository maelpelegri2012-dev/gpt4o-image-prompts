// Rendu des images : node render.cjs <video> [workers=4] [début] [fin]  -> videos/<video>/frames/f00000.jpg ... (reprend les images manquantes)
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const attach = require('./serve.cjs');
const [vid, nwS, sS, eS] = process.argv.slice(2); const FPS = +(process.env.FPS || 30), NW = +(nwS || 4), RS = process.env.RS || 1.5;
const OUT = path.join(__dirname, 'videos', vid, 'frames'); fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(path.join(__dirname, 'videos', vid, 'build'), { recursive: true });
const URL = `http://app.local/${process.env.PAGE || 'index.html'}?v=${vid}&rs=${RS}`;
const launch = () => chromium.launch({ args: ['--use-angle=swiftshader', '--use-gl=angle', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
async function open(b) { const p = await b.newPage({ viewport: { width: 1080, height: 1920 } }); await attach(p); p.on('pageerror', e => console.log('ERR', e.message)); await p.goto(URL); await p.waitForFunction('window.ready===true', null, { timeout: 240000 }); return p; }
(async () => {
  const b0 = await launch(); const p0 = await open(b0); const tl = await p0.evaluate(() => window.timeline());
  fs.writeFileSync(path.join(__dirname, 'videos', vid, 'build', 'timeline.json'), JSON.stringify(tl)); await b0.close();
  const N = Math.ceil(tl.total * FPS), s = +(sS || 0), e = Math.min(N, +(eS || N)); const todo = [];
  for (let i = s; i < e; i++) if (!fs.existsSync(path.join(OUT, `f${String(i).padStart(5, '0')}.jpg`))) todo.push(i);
  console.log('images au total', N, 'à rendre', todo.length, 'RS', RS); let done = 0; const t0 = Date.now();
  await Promise.all([...Array(NW)].map(async (_, w) => {
    const b = await launch(); const p = await open(b);
    for (let k = w; k < todo.length; k += NW) {
      const i = todo[k]; let b64; for (let tr = 0; tr < 3 && !b64; tr++) { try { b64 = await p.evaluate(t => window.frameAt(t), i / FPS); } catch (er) { console.log('retry', i, er.message.slice(0, 80)); } }
      fs.writeFileSync(path.join(OUT, `f${String(i).padStart(5, '0')}.jpg`), Buffer.from(b64, 'base64')); done++;
      if (done % 100 === 0) console.log(done + '/' + todo.length, Math.round((Date.now() - t0) / 1000) + 's', Math.round((Date.now() - t0) / done) + 'ms/img');
    }
    await b.close();
  }));
  console.log('terminé en', Math.round((Date.now() - t0) / 1000), 's');
})();
