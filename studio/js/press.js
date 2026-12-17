// Rendu de « la roue tourne, les boules se multiplient » : lit videos/<v>/sim.bin (calculé par node press_sim.mjs <v>) et dessine chaque image (Canvas 2D).
// API commune : window.ready, frameAt(t), pngAt(t), coverAt(t), timeline() — compatible render.cjs / snap.cjs.
import { makeArms, ease } from './presscore.js';
const q = new URLSearchParams(location.search); const VID = q.get('v') || 'k01';
const W = 1080, H = 1920, TAU = Math.PI * 2;
const C = await (await fetch(`/videos/${VID}/press.json`)).json();
const SJ = await (await fetch(`/videos/${VID}/sim.json`)).json();
const BIN = new DataView(await (await fetch(`/videos/${VID}/sim.bin`)).arrayBuffer());
const CX = C.cx, CY = C.cy, RC = C.RC, FPS = SJ.fps, NF = SJ.NF, arms = makeArms(C), rho = C.rho, AW = C.armW;
const comp = document.createElement('canvas'); comp.width = W; comp.height = H; document.body.appendChild(comp); const cx = comp.getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const COLS = C.colors.map(hex), rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
// boules brillantes : reflet en haut à gauche, bord plus sombre, petit point de lumière
const SR = 40, SS = SR * 2 + 4, SPR = COLS.map(([R, G, B]) => {
  const c = document.createElement('canvas'); c.width = c.height = SS; const g = c.getContext('2d'), m = SS / 2;
  let gr = g.createRadialGradient(m - SR * .32, m - SR * .38, SR * .05, m, m, SR);
  gr.addColorStop(0, `rgb(${Math.min(255, R + 95)},${Math.min(255, G + 95)},${Math.min(255, B + 95)})`); gr.addColorStop(.42, `rgb(${R},${G},${B})`);
  gr.addColorStop(.86, `rgb(${R * .62 | 0},${G * .62 | 0},${B * .62 | 0})`); gr.addColorStop(1, `rgb(${R * .35 | 0},${G * .35 | 0},${B * .35 | 0})`);
  g.fillStyle = gr; g.beginPath(); g.arc(m, m, SR, 0, TAU); g.fill();
  gr = g.createRadialGradient(m - SR * .38, m - SR * .42, 0, m - SR * .38, m - SR * .42, SR * .3); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.beginPath(); g.arc(m - SR * .38, m - SR * .42, SR * .3, 0, TAU); g.fill();
  return c;
});
// lueur douce (écrasement) par couleur
const GL = COLS.map(([R, G, B]) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, `rgba(${Math.min(255, R + 80)},${Math.min(255, G + 80)},${Math.min(255, B + 80)},.9)`); gr.addColorStop(.45, `rgba(${R},${G},${B},.45)`); gr.addColorStop(1, `rgba(${R},${G},${B},0)`); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return c; });
// éclats des boules écrasées (précalculés à partir des événements)
const R0 = (() => { let a = 99991; return () => (a = (a * 16807) % 2147483647) / 2147483647; })();
const SHARDS = []; for (const [t, x, y, c] of SJ.crush) for (let k = 0; k < 2; k++) { const a = R0() * TAU, v = 120 + 260 * R0(); SHARDS.push({ t, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c, rot: R0() * TAU, sp: (R0() - .5) * 18, sz: 3 + 4 * R0(), life: .35 + .3 * R0() }); }
// éclats blancs du cercle qui se brise
if (C.burst != null) for (let k = 0; k < (C.burstShards ?? 140); k++) { const a = R0() * TAU, v = 160 + 420 * R0(), d = C.RC + 1.6; SHARDS.push({ t: C.burst + R0() * .05, x: Math.cos(a) * d, y: Math.sin(a) * d, vx: Math.cos(a) * v + (R0() - .5) * 120, vy: Math.sin(a) * v + (R0() - .5) * 120, c: -1, rot: R0() * TAU, sp: (R0() - .5) * 22, sz: 3 + 5 * R0(), life: .4 + .45 * R0() }); }
SHARDS.sort((a, b) => a.t - b.t);
const POPS = SJ.pops;
const CLIFE = SJ.crush.map(([tc]) => { const p = POPS.find(q => q[0] >= tc - 1e-6); return p ? clamp(p[0] - tc + .3, .6, 1.4) : .6; });
const TB = C.burst ?? 1e9, [ZT, ZD, ZK] = C.zoom || [1e9, 1, 1];
const zoomAt = t => 1 + (ZK - 1) * ease(clamp((t - ZT) / ZD));

function arcPath(B) { cx.beginPath(); cx.arc(B.cx, B.cy, rho, B.s, B.s + B.dir * B.S, B.dir < 0); }
function drawArm(B, alpha) {
  cx.save(); cx.globalAlpha = alpha; cx.lineCap = 'round';
  if (alpha > .9) { cx.shadowColor = 'rgba(0,0,0,.7)'; cx.shadowBlur = 10; }
  arcPath(B); cx.strokeStyle = '#4e5056'; cx.lineWidth = AW + 3; cx.stroke(); cx.shadowBlur = 0;
  arcPath(B); cx.strokeStyle = '#8f9197'; cx.lineWidth = AW; cx.stroke();
  // reflet le long du bord extérieur, ombre le long du bord intérieur
  cx.beginPath(); cx.arc(B.cx, B.cy, rho + AW * .27, B.s, B.s + B.dir * B.S, B.dir < 0); cx.strokeStyle = 'rgba(214,216,222,.85)'; cx.lineWidth = AW * .22; cx.stroke();
  cx.beginPath(); cx.arc(B.cx, B.cy, rho - AW * .3, B.s, B.s + B.dir * B.S, B.dir < 0); cx.strokeStyle = 'rgba(70,72,78,.6)'; cx.lineWidth = AW * .16; cx.stroke();
  if (alpha > .9) { const nR = Math.floor(rho * B.S / 30); cx.fillStyle = '#56585e'; for (let k = 1; k < nR; k++) { const a = B.s + B.dir * B.S * k / nR; cx.beginPath(); cx.arc(B.cx + rho * Math.cos(a), B.cy + rho * Math.sin(a), 1.9, 0, TAU); cx.fill(); } }
  cx.restore();
}
function drawGear(t) {
  const Ro = 56, Ri = 46, NT = 12, rot = t * 1.1;
  cx.save(); cx.rotate(rot); cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 10;
  const g = cx.createRadialGradient(-14, -16, 4, 0, 0, Ro); g.addColorStop(0, '#ffffff'); g.addColorStop(.7, '#e4e5e8'); g.addColorStop(1, '#b9bbc0');
  cx.fillStyle = g; cx.beginPath();
  for (let k = 0; k < NT; k++) { const a0 = k / NT * TAU, w = TAU / NT; const pts = [[Ri, a0], [Ri, a0 + w * .18], [Ro, a0 + w * .3], [Ro, a0 + w * .62], [Ri, a0 + w * .74], [Ri, a0 + w]];
    for (const [rr, a] of pts) cx.lineTo(rr * Math.cos(a), rr * Math.sin(a)); }
  cx.closePath(); cx.fill(); cx.shadowBlur = 0; cx.strokeStyle = 'rgba(120,122,128,.7)'; cx.lineWidth = 1.5; cx.stroke();
  cx.fillStyle = '#c9cace'; cx.beginPath(); cx.arc(0, 0, 25, 0, TAU); cx.fill();
  cx.strokeStyle = '#8a8c92'; cx.lineWidth = 3; cx.beginPath(); cx.arc(0, 0, 17, 0, TAU); cx.stroke();
  cx.fillStyle = '#5d5f65'; cx.beginPath(); cx.arc(0, 0, 8, 0, TAU); cx.fill();
  cx.fillStyle = '#9a9ca2'; for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + .4; cx.beginPath(); cx.arc(33 * Math.cos(a), 33 * Math.sin(a), 3, 0, TAU); cx.fill(); }
  cx.restore();
}
function frame(t) {
  const f = clamp(Math.round(t * FPS), 0, NF - 1), z = zoomAt(t), r = SJ.r[f];
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
  cx.setTransform(z, 0, 0, z, CX, CY);
  // paroi
  if (t < TB) { cx.strokeStyle = '#ffffff'; cx.lineWidth = 3.2; cx.beginPath(); cx.arc(0, 0, RC + 1.6, 0, TAU); cx.stroke(); }
  // bulle de pression juste avant chaque « pop »
  for (const [tp, x, y, c, nc] of POPS) { const a = tp - t; if (a < -.06 || a > .38) continue; const u = 1 - clamp(a / .38), rad = (34 + 9 * Math.sqrt(nc)) * (.55 + .45 * ease(u)), al = a < 0 ? .3 * (1 + a / .06) : .3 * ease(u);
    const g = cx.createRadialGradient(x, y, 0, x, y, rad); g.addColorStop(0, `rgba(225,230,240,${(al * .55).toFixed(3)})`); g.addColorStop(.8, `rgba(225,230,240,${al.toFixed(3)})`); g.addColorStop(1, 'rgba(225,230,240,0)');
    cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, rad, 0, TAU); cx.fill(); }
  // boules
  // dans la phase pleine, les boules sont dessinées un peu plus grosses que leur taille physique : la masse paraît pleine, sans trous noirs (comme la référence)
  const o = SJ.off[f], n = BIN.getUint16(o, true), dens = n * r * r / (RC * RC), dw = 2 * r * (1 + (C.drawGrow ?? .16) * ease(clamp((dens - .45) / .4)) * (1 - ease(clamp((t - TB - 1) / 1)))) * SS / (2 * SR);
  for (let i = 0; i < n; i++) { const p = o + 2 + i * 5, X = BIN.getInt16(p, true) / 8, Y = BIN.getInt16(p + 2, true) / 8, c = BIN.getUint8(p + 4);
    cx.drawImage(SPR[c], X - dw / 2, Y - dw / 2, dw, dw); }
  // éclats
  for (const s of SHARDS) { if (s.t > t) break; const a = t - s.t; if (a > s.life) continue; const u = a / s.life, X = s.x + s.vx * a * (1 - u * .5), Y = s.y + s.vy * a * (1 - u * .5);
    cx.save(); cx.translate(X, Y); cx.rotate(s.rot + s.sp * a); cx.globalAlpha = 1 - u; cx.fillStyle = s.c < 0 ? '#ffffff' : rgba(COLS[s.c], 1); const k = s.sz * (1 - u * .4);
    cx.beginPath(); cx.moveTo(k, 0); cx.lineTo(-k * .6, k * .8); cx.lineTo(-k * .5, -k * .7); cx.closePath(); cx.fill(); cx.restore(); }
  // lueur des boules écrasées (le contenu du « O » se change en lumière)
  cx.globalCompositeOperation = 'lighter';
  // chaque lueur dure jusqu'au « pop » qui suit (+ 0,3 s) : là où les boules ont disparu, on voit de la lumière, pas du noir
  { let lo = 0, hi = SJ.crush.length; while (lo < hi) { const m = (lo + hi) >> 1; if (SJ.crush[m][0] < t - 1.4) lo = m + 1; else hi = m; }
    for (let k = lo; k < SJ.crush.length; k++) { const [tc, x, y, c] = SJ.crush[k]; if (tc > t) break; const life = CLIFE[k], u = (t - tc) / life; if (u >= 1) continue; const rad = r * (2.4 + 1.0 * u); cx.globalAlpha = .5 * Math.pow(1 - u, 1.5); cx.drawImage(GL[c], x - rad, y - rad, rad * 2, rad * 2); } }
  cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  // « pop » : boule condensée (couleur écrasée) puis halo de la nouvelle couleur là où renaissent les boules
  for (const [tp, x, y, c, nc, ns, fin, maj, mx, my] of POPS) { const a = t - tp; if (a < -.14 || a > .75) continue;
    if (a < .1) { const u = clamp((a + .14) / .24), rad = (12 + 10 * Math.sqrt(Math.min(nc, 400)) ** .5) * (.5 + .5 * ease(u)) * (a > 0 ? 1 + a * 6 : 1), al = a > 0 ? 1 - a / .1 : 1;
      cx.globalAlpha = al; cx.drawImage(SPR[maj], x - rad, y - rad, rad * 2, rad * 2); cx.strokeStyle = 'rgba(255,255,255,.9)'; cx.lineWidth = 3; cx.beginPath(); cx.arc(x, y, rad + 2, 0, TAU); cx.stroke(); cx.globalAlpha = 1; }
    const v = clamp(a / .3); if (v < 1) { cx.strokeStyle = `rgba(255,255,255,${(.8 * (1 - v)).toFixed(3)})`; cx.lineWidth = 6 * (1 - v) + 1; cx.beginPath(); cx.arc(x, y, 16 + 70 * ease(v), 0, TAU); cx.stroke(); }
    const b = a - .06; if (b > 0) { const k = clamp(Math.sqrt(ns) / 6, .9, 4.2), col = COLS[c], u = clamp(b / .65), rad = 60 * k * (.5 + .7 * ease(u)), g = cx.createRadialGradient(mx, my, 0, mx, my, rad);
      g.addColorStop(0, rgba(col, .45 * (1 - u))); g.addColorStop(.6, rgba(col, .22 * (1 - u))); g.addColorStop(1, rgba(col, 0)); cx.fillStyle = g; cx.beginPath(); cx.arc(mx, my, rad, 0, TAU); cx.fill(); } }
  // bras (léger flou de mouvement) + roue
  for (let k = 3; k >= 1; k--) { const tt = t - k / 120; drawArm(arms.arm(0, tt), .1); drawArm(arms.arm(1, tt), .1); }
  drawArm(arms.arm(0, t), 1); drawArm(arms.arm(1, t), 1); drawGear(t);
}
const TOTAL = C.total;
window.frameAt = t => { frame(t); return comp.toDataURL('image/jpeg', .95).slice(23); };
window.pngAt = t => { frame(t); return comp.toDataURL('image/png').slice(22); };
window.coverAt = window.pngAt;
window.timeline = () => ({ total: TOTAL, fps: FPS, shots: [{ id: 'k', t0: 0, t1: TOTAL }], pops: POPS, burst: TB, period: arms.period, tc0: C.tc0 });
window.ready = true;
