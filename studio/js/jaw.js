// Rendu de « la mâchoire » : lit videos/<v>/sim.bin (calculé par node jaw_sim.mjs <v>) et dessine chaque image (Canvas 2D).
// API commune : window.ready, frameAt(t), pngAt(t), coverAt(t), timeline() — compatible render.cjs / snap.cjs.
import { makeArms } from './jawcore.js';
const q = new URLSearchParams(location.search); const VID = q.get('v') || 'm01';
const W = 1080, H = 1920, TAU = Math.PI * 2;
const C = await (await fetch(`/videos/${VID}/jaw.json`)).json();
const SJ = await (await fetch(`/videos/${VID}/sim.json`)).json();
const BIN = new Uint8Array(await (await fetch(`/videos/${VID}/sim.bin`)).arrayBuffer());
const N = C.N, RC = C.RC, CX = C.cx, CY = C.cy, r = C.r, FPS = SJ.fps, NF = SJ.NF, FB = N * 5, arms = makeArms(C);
const comp = document.createElement('canvas'); comp.width = W; comp.height = H; document.body.appendChild(comp); const cx = comp.getContext('2d');
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u;
// couleur selon la vitesse : lavande au repos -> bleu -> cyan -> vert -> jaune (comme les simulations « satisfying »)
const PAL = C.palette || [[0, [205, 204, 240]], [90, [150, 160, 245]], [260, [70, 95, 235]], [560, [40, 175, 235]], [900, [70, 225, 160]], [1350, [200, 235, 90]], [1900, [255, 190, 70]]];
const NBK = 48, VMAXC = PAL[PAL.length - 1][0];
function colAt(v) { for (let i = 1; i < PAL.length; i++) if (v <= PAL[i][0]) { const [a, ca] = PAL[i - 1], [b, cb] = PAL[i], u = (v - a) / (b - a); return ca.map((c, k) => Math.round(lerp(c, cb[k], u))); } return PAL[PAL.length - 1][1]; }
const SPR = [], SS = Math.ceil(r * 2 + 2);
for (let k = 0; k < NBK; k++) {   // petites sphères : reflet en haut à gauche, bord plus sombre
  const [R, G, B] = colAt(VMAXC * Math.pow(k / (NBK - 1), 1.6)), c = document.createElement('canvas'); c.width = c.height = SS; const g = c.getContext('2d'), m = SS / 2;
  const gr = g.createRadialGradient(m - r * .35, m - r * .4, 0, m, m, r); gr.addColorStop(0, `rgb(${Math.min(255, R + 70)},${Math.min(255, G + 70)},${Math.min(255, B + 60)})`); gr.addColorStop(.55, `rgb(${R},${G},${B})`); gr.addColorStop(1, `rgb(${R * .55 | 0},${G * .55 | 0},${B * .6 | 0})`);
  g.fillStyle = gr; g.beginPath(); g.arc(m, m, r, 0, TAU); g.fill(); SPR.push(c);
}
const bucket = v => Math.min(NBK - 1, Math.round((NBK - 1) * Math.pow(clamp(v / VMAXC), 1 / 1.6)));
function drawArm(a, L, w) {
  cx.save(); cx.translate(CX, CY); cx.rotate(a);
  cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 14;
  const g = cx.createLinearGradient(0, -w / 2, 0, w / 2); g.addColorStop(0, '#f4f5f8'); g.addColorStop(.35, '#c9cbd2'); g.addColorStop(.6, '#8d9099'); g.addColorStop(1, '#5b5e66');
  cx.fillStyle = g; cx.beginPath(); cx.moveTo(0, -w / 2); cx.lineTo(L, -w / 2); cx.arc(L, 0, w / 2, -Math.PI / 2, Math.PI / 2); cx.lineTo(0, w / 2); cx.closePath(); cx.fill();
  cx.shadowBlur = 0; cx.fillStyle = 'rgba(255,255,255,.55)'; cx.fillRect(6, -w / 2 + 2, L - 10, 2.2);
  cx.restore();
}
function frame(t) {
  const f = clamp(Math.round(t * FPS), 0, NF - 1), o = f * FB;
  cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
  // halo très léger derrière le cercle selon l'agitation
  const st = SJ.stats[f], act = clamp(st[9] / 600);
  let g = cx.createRadialGradient(CX, CY, RC * .6, CX, CY, RC * 1.25); g.addColorStop(0, `rgba(70,110,255,${(.05 + .1 * act).toFixed(3)})`); g.addColorStop(1, 'rgba(40,60,200,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  // billes
  for (let i = 0; i < N; i++) {
    const p = o + i * 4, X = (BIN[p] | BIN[p + 1] << 8) / 16 - RC, Y = (BIN[p + 2] | BIN[p + 3] << 8) / 16 - RC, v = BIN[o + N * 4 + i] * 12;
    cx.drawImage(SPR[bucket(v)], CX + X - SS / 2, CY + Y - SS / 2);
  }
  // paroi
  cx.strokeStyle = 'rgba(225,228,240,.85)'; cx.lineWidth = 3; cx.beginPath(); cx.arc(CX, CY, RC + 1.5, 0, TAU); cx.stroke();
  // bras + axe
  const [a0, a1] = arms.angles(t); drawArm(a0, C.armL, C.armW); drawArm(a1, C.armL, C.armW);
  g = cx.createRadialGradient(CX - 3, CY - 3, 0, CX, CY, 16); g.addColorStop(0, '#6a6d75'); g.addColorStop(1, '#1b1c20'); cx.fillStyle = g; cx.beginPath(); cx.arc(CX, CY, 15, 0, TAU); cx.fill();
}
const TOTAL = C.total;
window.frameAt = t => { frame(t); return comp.toDataURL('image/jpeg', .95).slice(23); };
window.pngAt = t => { frame(t); return comp.toDataURL('image/png').slice(22); };
window.coverAt = window.pngAt;
window.timeline = () => ({ total: TOTAL, fps: FPS, shots: [{ id: 'm', t0: 0, t1: TOTAL }], bites: arms.bites, omega: [...Array(Math.ceil(TOTAL * 20))].map((_, i) => +arms.om(i / 20).toFixed(3)) });
window.ready = true;
