// Calcul de la simulation « la roue tourne, les boules se multiplient » : node press_sim.mjs <video>
// -> videos/<v>/sim.bin : pour chaque image, Uint16 n puis n × (Int16 x·8, Int16 y·8, Uint8 couleur) ; videos/<v>/sim.json : décalages, rayon, sons, événements.
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { simulate } from './js/presscore.js';
const ROOT = path.dirname(fileURLToPath(import.meta.url)), vid = process.argv[2], V = path.join(ROOT, 'videos', vid);
const C = JSON.parse(fs.readFileSync(path.join(V, 'press.json'), 'utf8'));
const out = fs.openSync(path.join(V, 'sim.bin'), 'w'), off = [], rr = [], nn = [], stats = [], t0 = Date.now(); let pos = 0;
const { NF, POPS, CRUSH } = simulate(C, (f, S) => {
  const n = S.n, buf = Buffer.alloc(2 + n * 5); buf.writeUInt16LE(n, 0);
  for (let i = 0; i < n; i++) { const o = 2 + i * 5; buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(S.x[i] * 8))), o); buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(S.y[i] * 8))), o + 2); buf[o + 4] = S.col[i]; }
  fs.writeSync(out, buf); off.push(pos); pos += buf.length; rr.push(+S.r.toFixed(3)); nn.push(n);
  const s = S.st; stats.push([s.pairN, Math.round(s.pairE), s.armN, Math.round(s.armE), s.wallN, Math.round(s.wallE), +(s.wallN ? s.wallX / s.wallN : 0).toFixed(3), s.lensN, s.crush, s.spawn, s.pop, s.burst]);
  if (f % 300 === 0) console.log('image', f, Math.round((Date.now() - t0) / 1000) + ' s', 'boules', n, 'rayon', S.r.toFixed(1));
});
fs.closeSync(out);
fs.writeFileSync(path.join(V, 'sim.json'), JSON.stringify({ NF, fps: C.fps || 60, off, r: rr, n: nn, cols: ['pairN', 'pairE', 'armN', 'armE', 'wallN', 'wallE', 'wallPan', 'lensN', 'crush', 'spawn', 'pop', 'burst'], stats, pops: POPS, crush: CRUSH }));
console.log('terminé :', NF, 'images en', Math.round((Date.now() - t0) / 1000), 's ; écrasements', POPS.map(p => `${p[0].toFixed(2)}s:${p[4]}→${p[5]}`).join(' '));
