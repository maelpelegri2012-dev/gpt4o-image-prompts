// « La mâchoire » (format satisfying, bruitages seulement) : des milliers de billes dans un grand cercle, deux bras qui tournent autour du centre
// et se referment comme une mâchoire. Ce module est partagé : le calcul (node jaw_sim.mjs <video>) et la page (jaw.html + js/jaw.js).
// Réglages : videos/<v>/jaw.json (voir docs/STORY_MODE.md § « mâchoire »).
const TAU = Math.PI * 2;
const ease = u => u * u * (3 - 2 * u);
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// vitesse de rotation ω(t) en rad/s : C.rot = [[t, ω], ...] interpolé linéairement
export function makeArms(C) {
  const rot = C.rot, DT = 1 / 1200, NT = Math.ceil((C.total + 1) / DT) + 2, TH = new Float64Array(NT + 1);
  const om = t => { if (t <= rot[0][0]) return rot[0][1]; for (let i = 1; i < rot.length; i++) if (t < rot[i][0]) { const [a, wa] = rot[i - 1], [b, wb] = rot[i]; return wa + (wb - wa) * (t - a) / (b - a); } return rot[rot.length - 1][1]; };
  TH[0] = C.theta0 || 0; for (let i = 1; i <= NT; i++) TH[i] = TH[i - 1] + om((i - .5) * DT) * DT;
  const theta = t => { if (t <= 0) return TH[0] + om(0) * t; const x = Math.min(t / DT, NT - 1e-6), i = Math.floor(x); return TH[i] + (TH[i + 1] - TH[i]) * (x - i); };
  // ouverture φ(t) : ouverte (C.open) ; à chaque « morsure » tb elle se referme vite (C.snap s) jusqu'à C.closed puis se rouvre (C.reopen s)
  const bites = (C.bites || []).slice().sort((a, b) => a - b), OP = C.open, CL = C.closed, SN = C.snap || .2, RO = C.reopen || 1.1;
  const phi = t => {
    let f = OP;
    for (const tb of bites) {
      if (t < tb - SN) break;
      if (t < tb) f = OP + (CL - OP) * Math.pow((t - (tb - SN)) / SN, 2.2);            // fermeture qui accélère (claquement)
      else if (t < tb + .08) f = CL;                                                    // reste fermée un instant
      else if (t < tb + .08 + RO) f = CL + (OP - CL) * ease((t - tb - .08) / RO);       // réouverture douce
      else f = OP;
    }
    if (C.endClose != null && t > C.endClose) f = Math.min(f, OP + (CL - OP) * ease(clamp((t - C.endClose) / .5)));
    return f;
  };
  const angles = t => { const th = theta(t), f = phi(t); return [th - f / 2, th + f / 2]; };
  return { theta, phi, angles, om, bites };
}

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Simulation déterministe (intégration de Verlet + contraintes de position). onFrame(i, x, y, v, stats) est appelé à chaque image (après la mise en place).
export function simulate(C, onFrame) {
  const N = C.N, r = C.r, D = 2 * r, D2 = D * D, RC = C.RC, RW = RC - r, FPS = C.fps || 60, SUB = C.sub || 5, IT = C.iters || 3, dt = 1 / (FPS * SUB), g = C.g * dt * dt;
  const L = C.armL, HW = C.armW / 2 + r, VMAX = (C.vmax || 2600) * dt, DAMP = C.damp || .9995;
  const R = rng(C.seed || 1), arms = makeArms(C);
  const x = new Float64Array(N), y = new Float64Array(N), px = new Float64Array(N), py = new Float64Array(N);
  // remplissage : réseau hexagonal serré dans le bas du cercle (puis on laisse tomber pendant C.warm s, bras immobiles)
  { let k = 0; const dy = D * .87; for (let yy = RW - r; k < N && yy > -RW; yy -= dy) { const row = Math.round((RW - yy) / dy), off = row % 2 ? r : 0;
      for (let xx = -RW + r + off; xx < RW - r && k < N; xx += D * 1.005) if (xx * xx + yy * yy < (RW - r) * (RW - r)) { x[k] = xx + (R() - .5) * .3; y[k] = yy; px[k] = x[k]; py[k] = y[k]; k++; } }
    if (k < N) throw new Error('le cercle est trop petit pour ' + N + ' billes'); }
  const CS = D, GN = Math.ceil(2 * RC / CS) + 2, cellOf = (xx, yy) => (Math.floor((yy + RC) / CS) + 1) * GN + Math.floor((xx + RC) / CS) + 1;
  const cnt = new Int32Array(GN * GN + 1), idx = new Int32Array(N), cid = new Int32Array(N);
  let st = null;
  function step(t, tPrev, record) {
    for (let i = 0; i < N; i++) {                       // Verlet
      let vx = (x[i] - px[i]) * DAMP, vy = (y[i] - py[i]) * DAMP; const vv = vx * vx + vy * vy;
      if (vv > VMAX * VMAX) { const k = VMAX / Math.sqrt(vv); vx *= k; vy *= k; }
      px[i] = x[i]; py[i] = y[i]; x[i] += vx; y[i] += vy + g;
    }
    const [a0, a1] = arms.angles(t), [b0, b1] = arms.angles(tPrev), AU = [[Math.cos(a0), Math.sin(a0)], [Math.cos(a1), Math.sin(a1)]], BU = [[Math.cos(b0), Math.sin(b0)], [Math.cos(b1), Math.sin(b1)]];
    for (let it = 0; it < IT; it++) {
      // grille (tri par comptage)
      cnt.fill(0); for (let i = 0; i < N; i++) { const c = cellOf(x[i], y[i]); cid[i] = c; cnt[c + 1]++; }
      for (let c = 1; c <= GN * GN; c++) cnt[c] += cnt[c - 1];
      const pos = cnt.slice(0, GN * GN); for (let i = 0; i < N; i++) idx[pos[cid[i]]++] = i;
      for (let i = 0; i < N; i++) {
        const c = cid[i];
        for (let oy = -GN; oy <= GN; oy += GN) for (let ox = -1; ox <= 1; ox++) {
          const cc = c + oy + ox; if (cc < 0 || cc >= GN * GN) continue; const e = cnt[cc + 1];
          for (let q = cnt[cc]; q < e; q++) { const j = idx[q]; if (j <= i) continue;
            const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy; if (d2 >= D2 || d2 < 1e-12) continue;
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, o = (D - d) * .5;
            if (record && it === 0) { const vr = ((x[i] - px[i]) - (x[j] - px[j])) * nx + ((y[i] - py[i]) - (y[j] - py[j])) * ny; if (vr > 0) { const v = vr / dt; if (v > 60) { st.pairN++; st.pairE += v; st.pairX += (x[i] + x[j]) * .5 * v; } } }
            x[i] -= nx * o; y[i] -= ny * o; x[j] += nx * o; y[j] += ny * o; }
        }
      }
      // bras : segment épais du centre jusqu'à L, côté choisi d'après la position précédente
      for (let a = 0; a < 2; a++) {
        const [ux, uy] = AU[a], [wx, wy] = BU[a];
        for (let i = 0; i < N; i++) {
          const s = x[i] * ux + y[i] * uy; if (s < -HW || s > L + HW) continue;
          const pr = -x[i] * uy + y[i] * ux; if (pr >= HW || pr <= -HW) continue;
          if (s > L) { const ex = x[i] - L * ux, ey = y[i] - L * uy, d = Math.hypot(ex, ey); if (d >= HW || d < 1e-9) continue; const k = HW / d; x[i] = L * ux + ex * k; y[i] = L * uy + ey * k; continue; }
          let side = Math.sign(-px[i] * wy + py[i] * wx); if (side === 0) side = Math.sign(pr) || 1;
          const push = side * HW - pr;                      // on garde la position le long du bras, on repousse sur le bon côté
          x[i] = s * ux - (side * HW) * uy; y[i] = s * uy + (side * HW) * ux;
          if (record && it === 0) { const v = Math.abs(push) / dt; if (v > 80) { st.armN++; st.armE += v; st.armX += x[i] * v; } }
        }
      }
      // paroi du cercle
      for (let i = 0; i < N; i++) { const d2 = x[i] * x[i] + y[i] * y[i]; if (d2 > RW * RW) { const d = Math.sqrt(d2), k = RW / d;
          if (record && it === 0) { const vn = ((x[i] - px[i]) * x[i] + (y[i] - py[i]) * y[i]) / d / dt; if (vn > 90) { st.wallN++; st.wallE += vn; st.wallX += x[i] * vn; } }
          x[i] *= k; y[i] *= k; } }
    }
  }
  const warm = C.warm || 2.5, nW = Math.round(warm * FPS * SUB);
  for (let s = 0; s < nW; s++) step(0, 0, false);   // mise en place : bras figés dans leur position de départ
  const NF = Math.ceil(C.total * FPS) + 1, v = new Float32Array(N);
  for (let f = 0; f < NF; f++) {
    st = { pairN: 0, pairE: 0, pairX: 0, armN: 0, armE: 0, armX: 0, wallN: 0, wallE: 0, wallX: 0, ke: 0 };
    if (f > 0) for (let s = 0; s < SUB; s++) { const t = (f - 1) / FPS + (s + 1) * dt; step(t, t - dt, true); }
    for (let i = 0; i < N; i++) { const vx = (x[i] - px[i]) / dt, vy = (y[i] - py[i]) / dt; v[i] = Math.sqrt(vx * vx + vy * vy); st.ke += v[i] * v[i]; }
    onFrame(f, x, y, v, st);
  }
  return { NF };
}
