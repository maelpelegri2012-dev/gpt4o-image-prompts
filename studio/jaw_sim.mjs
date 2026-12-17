// Calcul de la simulation « mâchoire » : node jaw_sim.mjs <video>  -> videos/<v>/sim.bin (positions + vitesses par image) et sim.json (sons)
// sim.bin : pour chaque image, N × (x, y) en Uint16 (pixels × 16, origine au coin du cercle) puis N vitesses en Uint8 (px/s ÷ 12).
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import { simulate } from './js/jawcore.js';
const ROOT = path.dirname(fileURLToPath(import.meta.url)), vid = process.argv[2], V = path.join(ROOT, 'videos', vid);
const C = JSON.parse(fs.readFileSync(path.join(V, 'jaw.json'), 'utf8')), N = C.N, RC = C.RC;
const out = fs.openSync(path.join(V, 'sim.bin'), 'w'), stats = [], t0 = Date.now();
const buf = Buffer.alloc(N * 5);
const { NF } = simulate(C, (f, x, y, v, st) => {
  for (let i = 0; i < N; i++) { buf.writeUInt16LE(Math.max(0, Math.min(65535, Math.round((x[i] + RC) * 16))), i * 4); buf.writeUInt16LE(Math.max(0, Math.min(65535, Math.round((y[i] + RC) * 16))), i * 4 + 2); buf[N * 4 + i] = Math.min(255, Math.round(v[i] / 12)); }
  fs.writeSync(out, buf);
  stats.push([st.pairN, Math.round(st.pairE), st.pairE ? +(st.pairX / st.pairE / RC).toFixed(3) : 0, st.armN, Math.round(st.armE), st.armE ? +(st.armX / st.armE / RC).toFixed(3) : 0, st.wallN, Math.round(st.wallE), st.wallE ? +(st.wallX / st.wallE / RC).toFixed(3) : 0, Math.round(Math.sqrt(st.ke / N))]);
  if (f % 120 === 0) console.log('image', f, Math.round((Date.now() - t0) / 1000) + ' s', 'vitesse moyenne', stats[f][9], 'chocs', st.pairN, 'bras', st.armN, 'paroi', st.wallN);
});
fs.closeSync(out);
fs.writeFileSync(path.join(V, 'sim.json'), JSON.stringify({ N, NF, fps: C.fps || 60, RC, cols: ['pairN', 'pairE', 'pairPan', 'armN', 'armE', 'armPan', 'wallN', 'wallE', 'wallPan', 'vrms'], stats }));
console.log('terminé :', NF, 'images en', Math.round((Date.now() - t0) / 1000), 's');
