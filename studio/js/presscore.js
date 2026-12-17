// « La roue tourne, les boules se multiplient » (format satisfying, bruitages seulement) : un grand cercle blanc, une roue dentée au centre,
// deux bras courbes (arcs de cercle accrochés à la roue) qui tournent en sens inverse. Toutes les C.period secondes ils se rejoignent en « O »,
// puis se croisent : la lentille entre les deux arcs rétrécit et écrase les boules prises dedans. Chaque écrasement fait naître un paquet
// de boules d'une nouvelle couleur ; le cercle se remplit, les boules rapetissent, puis le cercle éclate.
// Module partagé : le calcul (node press_sim.mjs <video>) et la page (press.html + js/press.js). Réglages : videos/<v>/press.json.
const TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = u => u * u * (3 - 2 * u);

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// Bras : le bras A est un arc du cercle de rayon ρ dont le centre tourne autour de la roue (angle φA décroissant, vitesse wA en °/s),
// le bras B part dans l'autre sens (φB croissant, vitesse wB). Ils coïncident (forment un « O ») aux instants tc0 + k·période, dans la
// direction phic au premier « O » ; avec wA ≠ wB le « O » se déplace autour de la roue à chaque tour (comme dans la référence).
// Sans wA/wB : bras symétriques de période C.period (le « O » alterne gauche/droite).
export function makeArms(C) {
  const D2R = Math.PI / 180, tc0 = C.tc0, rho = C.rho, S = C.span * D2R;
  const wA = C.wA != null ? C.wA * D2R : Math.PI / C.period, wB = C.wB != null ? C.wB * D2R : Math.PI / C.period;
  const period = 2 * Math.PI / (wA + wB), om = Math.PI / period, phic = C.phic != null ? C.phic * D2R : Math.PI;
  const phiA = t => phic - wA * (t - tc0), phiB = t => phic + wB * (t - tc0);
  const arm = (k, t) => { const ph = k ? phiB(t) : phiA(t); return { cx: rho * Math.cos(ph), cy: rho * Math.sin(ph), s: ph + Math.PI, dir: k ? 1 : -1, S, w: k ? wB : -wA }; };
  // dernière coïncidence et demi-écart δ = (écart angulaire entre les deux centres) / 2 ; la lentille est fermée tant que 0 ≤ δ < π/2
  const phase = t => { const k = Math.floor((t - tc0) / period); const tk = tc0 + k * period; return { k, tk, delta: om * (t - tk) }; };
  return { om, arm, phase, rho, S, period };
}

// aire de l'intersection de deux disques de rayon a dont les centres sont à la distance d
export function lensArea(a, d) { if (d >= 2 * a) return 0; if (d <= 0) return Math.PI * a * a; return 2 * a * a * Math.acos(d / (2 * a)) - d / 2 * Math.sqrt(4 * a * a - d * d); }

const interp = (tab, t) => { if (t <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (t < tab[i][0]) { const [a, va] = tab[i - 1], [b, vb] = tab[i]; return va + (vb - va) * (t - a) / (b - a); } return tab[tab.length - 1][1]; };

// Simulation déterministe (Verlet + contraintes de position, sans gravité).
// onFrame(f, st) reçoit l'état de l'image : st.n, st.x, st.y, st.col (Uint8), st.r, et les statistiques pour le son.
export function simulate(C, onFrame) {
  const FPS = C.fps || 60, SUB = C.sub || 3, IT = C.iters || 3, dt = 1 / (FPS * SUB), RC = C.RC, G = C.gear, rho = C.rho, AW = C.armW / 2;
  const EP = C.ePair ?? .9, EW = C.eWall ?? .92, R = rng(C.seed || 1), arms = makeArms(C), MAXN = C.maxN || 4000, TB = C.burst ?? 1e9;
  const x = new Float64Array(MAXN), y = new Float64Array(MAXN), px = new Float64Array(MAXN), py = new Float64Array(MAXN), col = new Uint8Array(MAXN), born = new Float64Array(MAXN), grp = new Int32Array(MAXN);
  let n = 0, r = C.rMax, rB = -1, colIdx = 0, popK = 0;
  const add = (X, Y, VX, VY, c, t, g = -1) => { if (n >= MAXN) return; x[n] = X; y[n] = Y; px[n] = X - VX * dt; py[n] = Y - VY * dt; col[n] = c; born[n] = t; grp[n] = g; n++; };
  const del = i => { n--; x[i] = x[n]; y[i] = y[n]; px[i] = px[n]; py[i] = py[n]; col[i] = col[n]; born[i] = born[n]; grp[i] = grp[n]; };
  { const [X, Y, VX, VY] = C.start; add(X, Y, VX, VY, 0, -9); }
  const NCOL = C.colors.length;
  // grille
  const CS = 2 * C.rMax + 2, EXT = 3000, GN = Math.ceil(2 * EXT / CS) + 2;
  const cell = (xx, yy) => { const cx = Math.floor((xx + EXT) / CS) + 1, cy = Math.floor((yy + EXT) / CS) + 1; return (cx < 1 || cy < 1 || cx >= GN - 1 || cy >= GN - 1) ? -1 : cy * GN + cx; };
  const head = new Int32Array(GN * GN).fill(-1), next = new Int32Array(MAXN), used = [];
  // écrasements en cours, naissances en attente
  let finalDone = false, burstDone = false, expDone = false, cyc = -1, crushedCyc = 0, lastLens = [0, 0], lensOn = false, cycPos = [];
  const spawnQ = [], doneCyc = new Set();   // { t0, dur, n, done, cx, cy, c, ax, ay, final, vx, vy }
  const POPS = [], CRUSH = [];
  let st = null, FACC = 0, FAX = 0, FAY = 1;
  const target = t => interp(C.N, t);
  function popNow(t, cxp, cyp, ax, ay) {
    // couleur la plus écrasée pendant ce cycle (la « boule condensée »), puis nouvelle couleur différente
    const cnt = new Map(); for (const p of cycPos) cnt.set(p[2], (cnt.get(p[2]) || 0) + 1);
    let maj = 0, mx = -1; for (const [c, k] of cnt) if (k > mx) { mx = k; maj = c; }
    const final = C.finalPop != null && t >= C.finalPop, NC = NCOL - (C.finalCol != null ? 1 : 0);
    do { popK++; colIdx = C.colorOrder ? C.colorOrder[(popK - 1) % C.colorOrder.length] : 1 + ((popK - 1) % (NC - 1)); } while (colIdx === maj && NC > 2);
    if (final) colIdx = C.finalCol ?? colIdx;
    const ns = final ? C.finalSpawn : Math.round(clamp(target(t + .5) - n, crushedCyc, crushedCyc * (C.mult || 8)));
    const dur = final ? (C.finalDur || .45) : clamp(.08 + ns * .0003, .08, .22), fv = final ? (C.finalV || 120) : 0;
    let sx = cxp, sy = cyp, mxp = 0, myp = 0; for (const p of cycPos) { mxp += p[0]; myp += p[1]; } if (cycPos.length) { mxp /= cycPos.length; myp /= cycPos.length; }
    let dx = ax, dy = ay;
    if (final) { const fd = C.finalDir || [ax, ay], fl = Math.hypot(fd[0], fd[1]) || 1; dx = fd[0] / fl; dy = fd[1] / fl; sx = dx * (C.finalDist ?? 60); sy = dy * (C.finalDist ?? 60); finalDone = true; FACC = C.finalAcc || 0; FAX = dx; FAY = dy; }
    spawnQ.push({ t0: t + (C.spawnDelay ?? .08), dur, n: ns, done: 0, cx: sx, cy: sy, c: colIdx, ax: dx, ay: dy, final, vx: dx * fv, vy: dy * fv, v0: fv, pos: cycPos.slice() });
    POPS.push([+t.toFixed(4), +cxp.toFixed(1), +cyp.toFixed(1), colIdx, crushedCyc, ns, final ? 1 : 0, maj, +(final ? sx : mxp).toFixed(1), +(final ? sy : myp).toFixed(1)]);
    if (st) { st.pop = 1; st.popN = ns; st.popC = crushedCyc; }
  }
  function step(t) {
    const burst = t >= TB;
    // vitesse « vivante » : chaque boule tend vers vt (sauf après l'éclatement et dans la masse finale)
    const dens = n * r * r / (RC * RC), vt = (C.vt || 260) * clamp(1 - dens / .8, C.vtFloor ?? .4, 1) * dt, kreg = dt / (C.tau || 1.2), VMAX = (C.vmax || 1400) * dt;
    for (let i = 0; i < n; i++) {
      let vx = x[i] - px[i], vy = y[i] - py[i]; let s = Math.hypot(vx, vy);
      if (!burst && grp[i] < 0) { if (s > 1e-9) { const ns = s + (vt - s) * kreg; vx *= ns / s; vy *= ns / s; } else { const a = R() * TAU; vx = Math.cos(a) * vt * .2; vy = Math.sin(a) * vt * .2; } }
      if (s > VMAX) { vx *= VMAX / s; vy *= VMAX / s; }
      if (grp[i] >= 0 && FACC) { vx += FAX * FACC * dt * dt; vy += FAY * FACC * dt * dt; }   // la masse finale s'éloigne en accélérant
      px[i] = x[i]; py[i] = y[i]; x[i] += vx; y[i] += vy;
    }
    // naissances progressives
    for (const q of spawnQ) {
      if (q.done >= q.n || t < q.t0) continue;
      const want = Math.min(q.n, Math.ceil(q.n * clamp((t - q.t0) / q.dur)));
      while (q.done < want) {
        const k = q.done++;
        let X, Y;
        if (q.final) {   // grille serrée remplie à partir d'un point proche de la roue : la masse naît sous la roue, grossit et s'éloigne
          if (!q.lat) { const d = 2 * r * (C.finalGap ?? 1.0), RM = d * Math.sqrt(q.n * .866 / Math.PI) + r, L = []; const sy = -RM * .75;
            const NJ = Math.ceil(2.2 * RM / d) + 2; for (let j = -NJ; j <= NJ; j++) for (let i2 = -NJ; i2 <= NJ; i2++) { const lx = (i2 + (j & 1) * .5) * d + (R() - .5) * r * .3, ly = j * d * .866 + (R() - .5) * r * .3; if (Math.hypot(lx, ly) <= RM) L.push([lx, ly, Math.hypot(lx, ly - sy)]); }
            L.sort((p, q2) => p[2] - q2[2]); q.lat = L.slice(0, q.n); q.n = q.lat.length; q.off = (C.finalDist ?? 60) + RM; }
          const u = t - q.t0, cd = q.off + q.v0 * u + .5 * FACC * u * u, p = q.lat[k], ax = q.ax, ay = q.ay;   // repère local : +y = direction de la masse
          X = ax * cd + (-ay) * p[0] + ax * p[1]; Y = ay * cd + ax * p[0] + ay * p[1]; }
        else { const p = q.pos[k % q.pos.length], a = R() * TAU, rr = r * (k < q.pos.length ? .2 : .9) * Math.sqrt(R()); X = p[0] + Math.cos(a) * rr; Y = p[1] + Math.sin(a) * rr; }   // là où étaient les boules écrasées
        let VX, VY;
        if (q.final) { const u = t - q.t0, v = q.v0 + FACC * u; VX = q.ax * v; VY = q.ay * v; }
        else { const a = R() * TAU, sp = (C.spawnV || 60) * R(); VX = Math.cos(a) * sp + q.ax * 40; VY = Math.sin(a) * sp + q.ay * 40; }
        add(X, Y, VX, VY, q.c, t, q.final ? 1 : -1);
        if (st) st.spawn++;
      }
    }
    // bras à l'instant t (et t − dt pour savoir de quel côté était la boule)
    const A = [arms.arm(0, t), arms.arm(1, t)], Ap = [arms.arm(0, t - dt), arms.arm(1, t - dt)];
    const H = AW + r;
    for (let it = 0; it < IT; it++) {
      // grille chaînée
      for (const c of used) head[c] = -1; used.length = 0;
      for (let i = 0; i < n; i++) { const c = cell(x[i], y[i]); if (c < 0) { next[i] = -2; continue; } if (head[c] === -1) used.push(c); next[i] = head[c]; head[c] = i; }
      const D = 2 * r, D2 = D * D, OMAX = .45 * r, first = it === 0;
      // chocs entre boules : impulsion élastique (au 1er passage) puis séparation sans ajouter de vitesse
      for (let i = 0; i < n; i++) {
        if (next[i] === -2) continue; const c0 = cell(x[i], y[i]);
        for (let oy = -GN; oy <= GN; oy += GN) for (let ox = -1; ox <= 1; ox++) {
          for (let j = head[c0 + oy + ox]; j !== -1; j = next[j]) { if (j <= i) continue;
            const dx = x[j] - x[i], dy = y[j] - y[i], d2 = dx * dx + dy * dy; if (d2 >= D2 || d2 < 1e-12) continue;
            const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, o = Math.min(OMAX, (D - d) * .5), gi = grp[i] >= 0, gj = grp[j] >= 0, wi = gi === gj ? 1 : gi ? 0 : 2, wj = 2 - wi;
            if (first) { const vr = ((x[j] - px[j]) - (x[i] - px[i])) * nx + ((y[j] - py[j]) - (y[i] - py[i])) * ny;
              if (vr < 0) { const J = -(1 + EP) * vr / 2; px[i] += wi * J * nx; py[i] += wi * J * ny; px[j] -= wj * J * nx; py[j] -= wj * J * ny; if (st) { const v = -vr / dt; if (v > 40) { st.pairN++; st.pairE += v; } } } }
            x[i] -= wi * nx * o; y[i] -= wi * ny * o; px[i] -= wi * nx * o; py[i] -= wi * ny * o; x[j] += wj * nx * o; y[j] += wj * ny * o; px[j] += wj * nx * o; py[j] += wj * ny * o; }
        }
      }
      // bras : arcs épais (contrainte radiale du côté où se trouvait la boule), bouts arrondis ; rebond sur le bras qui bouge
      for (let a = 0; a < 2; a++) {
        const B = A[a], Bp = Ap[a], w = B.w * dt;          // vitesse angulaire du bras (par pas)
        const ex = B.cx + rho * Math.cos(B.s + B.dir * B.S), ey = B.cy + rho * Math.sin(B.s + B.dir * B.S);
        for (let i = 0; i < n; i++) {
          if (grp[i] >= 0 && C.finalNoArms) continue;
          const vx = x[i] - B.cx, vy = y[i] - B.cy, d = Math.hypot(vx, vy);
          let hit = false, nx = 0, ny = 0, X2 = 0, Y2 = 0;
          if (d <= rho + H + 2 && d >= rho - H - 2) {
            let u = (Math.atan2(vy, vx) - B.s) * B.dir; u = ((u % TAU) + TAU) % TAU;
            if (u <= B.S) {
              const inside = Math.hypot(px[i] - Bp.cx, py[i] - Bp.cy) < rho, tgt = inside ? rho - H : rho + H;
              if (inside ? d > tgt : d < tgt) { const k = tgt / (d || 1e-9); X2 = B.cx + vx * k; Y2 = B.cy + vy * k; nx = (inside ? -vx : vx) / (d || 1); ny = (inside ? -vy : vy) / (d || 1); hit = true; }
            }
          }
          if (!hit) { const qx = x[i] - ex, qy = y[i] - ey, qd = Math.hypot(qx, qy); if (qd < H && qd > 1e-9) { X2 = ex + qx / qd * H; Y2 = ey + qy / qd * H; nx = qx / qd; ny = qy / qd; hit = true; } }
          if (!hit) continue;
          const sx = X2 - x[i], sy = Y2 - y[i]; x[i] = X2; y[i] = Y2; px[i] += sx; py[i] += sy;
          // vitesse du bras au point de contact (rotation autour de la roue)
          const ux = -w * y[i], uy = w * x[i]; let rvx = x[i] - px[i] - ux, rvy = y[i] - py[i] - uy; const vn = rvx * nx + rvy * ny;
          if (vn < 0) { rvx -= (1 + EW) * vn * nx; rvy -= (1 + EW) * vn * ny; px[i] = x[i] - (rvx + ux); py[i] = y[i] - (rvy + uy); if (st && first) { const v = -vn / dt; if (v > 30) { st.armN++; st.armE += v; } } }
        }
      }
      // roue (fixe)
      for (let i = 0; i < n; i++) { const d = Math.hypot(x[i], y[i]); if (d < G + r) { const nx = x[i] / (d || 1e-9), ny = y[i] / (d || 1e-9), k = (G + r) / (d || 1e-9), X2 = x[i] * k, Y2 = y[i] * k;
        px[i] += X2 - x[i]; py[i] += Y2 - y[i]; x[i] = X2; y[i] = Y2; const vn = (x[i] - px[i]) * nx + (y[i] - py[i]) * ny; if (vn < 0) { px[i] += (1 + EW) * vn * nx; py[i] += (1 + EW) * vn * ny; } } }
      // paroi du cercle (jusqu'à l'éclatement)
      if (!burst) { const RW = RC - r - 1.5; for (let i = 0; i < n; i++) { const d2 = x[i] * x[i] + y[i] * y[i]; if (d2 > RW * RW) { const d = Math.sqrt(d2), k = RW / d, nx = -x[i] / d, ny = -y[i] / d;
        const X2 = x[i] * k, Y2 = y[i] * k; px[i] += X2 - x[i]; py[i] += Y2 - y[i]; x[i] = X2; y[i] = Y2;
        const vn = (x[i] - px[i]) * nx + (y[i] - py[i]) * ny;
        if (vn < 0) { if (st && first) { const v = -vn / dt; if (v > 60) { st.wallN++; st.wallE += v; st.wallX += x[i] / RC; } } px[i] += (1 + EW) * vn * nx; py[i] += (1 + EW) * vn * ny; } } } }
    }
    // éclatement : poussée vers l'extérieur une seule fois
    if (burst && !burstDone) { burstDone = true; for (let i = 0; i < n; i++) { const d = Math.hypot(x[i], y[i]) || 1, v = ((C.burstV || [120, 380])[0] + (C.burstV || [120, 380])[1] * d / RC) * dt; px[i] -= x[i] / d * v; py[i] -= y[i] / d * v; } if (st) st.burst = 1; }
    if (C.expand && !expDone && t >= C.expand[0]) { expDone = true; const k = C.expand[1] * dt; for (let i = 0; i < n; i++) if (grp[i] < 0) { px[i] -= x[i] * k; py[i] -= y[i] * k; } }
    // lentille : écrasement des boules en trop
    const ph = arms.phase(t);
    if (ph.k !== cyc) { cyc = ph.k; crushedCyc = 0; lensOn = false; cycPos = []; }
    if (!finalDone && ph.delta >= 0 && ph.delta < Math.PI / 2 && !doneCyc.has(cyc)) {
      const B0 = A[0], B1 = A[1], ar = rho - AW, dc = Math.hypot(B0.cx - B1.cx, B0.cy - B1.cy), area = lensArea(ar, dc);
      const lx = (B0.cx + B1.cx) / 2, ly = (B0.cy + B1.cy) / 2; lastLens = [lx, ly];
      const inL = [];
      for (let i = 0; i < n; i++) { if (t - born[i] < .35) continue; const m0 = ar - Math.hypot(x[i] - B0.cx, y[i] - B0.cy), m1 = ar - Math.hypot(x[i] - B1.cx, y[i] - B1.cy); if (m0 > 0 && m1 > 0) inL.push([Math.min(m0, m1), i]); }
      if (st) st.lensN = Math.max(st.lensN, inL.length);
      const cap = Math.floor(area * (C.fill || .72) / (Math.PI * r * r));
      if (inL.length > cap) {
        inL.sort((p, q) => p[0] - q[0]); const kill = inL.slice(0, inL.length - cap).map(p => p[1]).sort((p, q) => q - p);
        for (const i of kill) { CRUSH.push([+t.toFixed(4), +x[i].toFixed(1), +y[i].toFixed(1), col[i]]); cycPos.push([x[i], y[i], col[i]]); crushedCyc++; if (st) st.crush++; del(i); }
        lensOn = true;
      }
      // le « pop » : la lentille ne peut plus contenir une seule boule, et on a écrasé quelque chose pendant ce cycle
      if (lensOn && cap < 1 && crushedCyc > 0) { doneCyc.add(cyc); const ax = Math.cos(B0.s - Math.PI) + Math.cos(B1.s - Math.PI), ay = Math.sin(B0.s - Math.PI) + Math.sin(B1.s - Math.PI), al = Math.hypot(ax, ay) || 1; popNow(t, lx, ly, ax / al, ay / al); }
    }
    // rayon des boules : on rapetisse quand il y en a beaucoup (le cercle reste « plein » sans déborder)
    const pend = spawnQ.reduce((s, q) => s + (q.final ? 0 : q.n - q.done), 0);
    const rt = Math.min(C.rMax, RC * Math.sqrt((C.pack || .72) / Math.max(1, n + pend)));
    if (!burst) r += (rt - r) * Math.min(1, dt / .35);
    else if (C.burstGrow) { if (rB < 0) rB = r; const [g, gd] = C.burstGrow; r = rB * (1 + (g - 1) * ease(clamp((t - TB) / gd))); }   // après l'éclatement, les boules grossissent et débordent
    // nettoyage des boules parties très loin
    for (let i = n - 1; i >= 0; i--) if (x[i] * x[i] + y[i] * y[i] > 2600 * 2600) del(i);
  }
  const NF = Math.ceil(C.total * FPS) + 1;
  for (let f = 0; f < NF; f++) {
    st = { pairN: 0, pairE: 0, armN: 0, armE: 0, wallN: 0, wallE: 0, wallX: 0, lensN: 0, crush: 0, spawn: 0, pop: 0, popN: 0, popC: 0, burst: 0 };
    if (f > 0) for (let s = 0; s < SUB; s++) step((f - 1) / FPS + (s + 1) * dt);
    onFrame(f, { n, x, y, col, r, st });
  }
  return { NF, POPS, CRUSH };
}
