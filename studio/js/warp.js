// Recalage du temps : relie le « temps d'écriture » u (histoire écrite sur une voix de référence) au temps réel t de la vidéo
// finale (autre voix, autre rythme). Pur (aucune dépendance navigateur) : utilisable par le lecteur et en ligne de commande.
//
//   relax(paires, {lo, hi})  paires = [[t réel, u d'écriture, poids], …] → { pts:[[t,u]…], err:[…] }
//       moindres carrés sous contrainte : la vitesse de lecture de l'histoire du/dt reste dans [lo, hi] (pas d'accélération
//       brutale quand la nouvelle voix n'a plus la même pause qu'avant) ; chaque repère est respecté au mieux.
//   makeWarp(pts)            → { toStory(t), toReal(u) }  interpolation monotone C1 (PCHIP) ; l'inverse se fait par dichotomie.

//   options : lo/hi = bornes de vitesse ; wide:[[u0,u1],…] = zones d'écriture où la nouvelle voix a perdu une pause (bornes élargies wlo/whi
//   pour le tronçon qui les recouvre : on comprime un temps mort de l'histoire plutôt que de décaler tout le reste).
export function relax(pairs, { lo = .8, hi = 1.3, wide = [], wlo = .6, whi = 1.7, iters = 30000 } = {}) {
  const P = pairs.map(p => ({ t: p[0], u: p[1], w: p[2] ?? 1 })).sort((a, b) => a.u - b.u || a.t - b.t);
  const Q = [];
  for (const p of P) { const l = Q[Q.length - 1]; if (l && p.u - l.u < .03) { const W = l.w + p.w; l.t = (l.t * l.w + p.t * p.w) / W; l.u = (l.u * l.w + p.u * p.w) / W; l.w = W; } else Q.push({ ...p }); }
  const n = Q.length; if (n < 2) return { pts: Q.map(q => [q.t, q.u]), err: Q.map(() => 0) };
  const xl = [], xh = []; for (let j = 0; j < n - 1; j++) { const du = Q[j + 1].u - Q[j].u, w = wide.some(([a, b]) => Q[j + 1].u > a + 1e-6 && Q[j].u < b - 1e-6); xl.push(du / (w ? whi : hi)); xh.push(du / (w ? wlo : lo)); }
  const L = Q.reduce((s, q, k) => s + q.w * k, 0) || 1;
  const clampJ = (v, j) => Math.min(xh[j], Math.max(xl[j], v));
  let x = xl.map((_, j) => clampJ(Q[j + 1].u - Q[j].u, j)), y = x.slice(), tk = 1;
  const grad = v => { const g = new Array(n - 1).fill(0); let T = Q[0].t; const r = new Array(n).fill(0); for (let k = 1; k < n; k++) { T += v[k - 1]; r[k] = Q[k].w * (T - Q[k].t); } let acc = 0; for (let j = n - 2; j >= 0; j--) { acc += r[j + 1]; g[j] = acc; } return g; };
  for (let it = 0; it < iters; it++) {
    const g = grad(y), xn = y.map((v, j) => clampJ(v - g[j] / L, j)), tn = (1 + Math.sqrt(1 + 4 * tk * tk)) / 2;
    y = xn.map((v, j) => v + ((tk - 1) / tn) * (v - x[j])); x = xn; tk = tn;
  }
  const pts = [[Q[0].t, Q[0].u]]; for (let j = 0; j < n - 1; j++) pts.push([pts[j][0] + x[j], Q[j + 1].u]);
  return { pts, err: pts.map((p, k) => p[0] - Q[k].t), anchors: Q };
}

export function makeWarp(pts) {
  const n = pts.length, T = pts.map(p => p[0]), U = pts.map(p => p[1]), h = [], del = [];
  for (let k = 0; k < n - 1; k++) { h[k] = T[k + 1] - T[k]; del[k] = (U[k + 1] - U[k]) / h[k]; }
  const d = new Array(n); d[0] = del[0]; d[n - 1] = del[n - 2];
  for (let k = 1; k < n - 1; k++) { if (del[k - 1] * del[k] <= 0) d[k] = 0; else { const w1 = 2 * h[k] + h[k - 1], w2 = h[k] + 2 * h[k - 1]; d[k] = (w1 + w2) / (w1 / del[k - 1] + w2 / del[k]); } }
  const toStory = t => {
    if (t <= T[0]) return U[0] + d[0] * (t - T[0]); if (t >= T[n - 1]) return U[n - 1] + d[n - 1] * (t - T[n - 1]);
    let a = 0, b = n - 1; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= t) a = m; else b = m; }
    const s = (t - T[a]) / h[a], s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * U[a] + (s3 - 2 * s2 + s) * h[a] * d[a] + (-2 * s3 + 3 * s2) * U[a + 1] + (s3 - s2) * h[a] * d[a + 1];
  };
  const toReal = u => {
    if (u <= U[0]) return T[0] + (u - U[0]) / d[0]; if (u >= U[n - 1]) return T[n - 1] + (u - U[n - 1]) / d[n - 1];
    let a = T[0], b = T[n - 1]; for (let i = 0; i < 48; i++) { const m = (a + b) / 2; if (toStory(m) < u) a = m; else b = m; } return (a + b) / 2;
  };
  return { toStory, toReal, slope: t => { const e = 1e-3; return (toStory(t + e) - toStory(t - e)) / (2 * e); } };
}
