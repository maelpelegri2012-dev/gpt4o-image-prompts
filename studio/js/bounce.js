// Balle qui rebondit dans un cercle (format « relaxing bouncing ball ») : à chaque rebond la balle grossit et change de couleur,
// le cercle prend sa couleur, et la balle laisse une traînée en « tube » (cercles noirs bordés d'un trait fin, empilés).
// Simulation déterministe faite au chargement ; la croissance par rebond est réglée pour que la balle remplisse le cercle à C.grow_until secondes.
// Config : videos/<v>/bounce.json. Page : bounce.html?v=<v>. Rendu : FPS=60 PAGE=bounce.html node render.cjs <v> 4
const q = new URLSearchParams(location.search); const VID = q.get('v') || 'c01';
const W = 1080, H = 1920, TAU = Math.PI * 2;
const C = await (await fetch(`/videos/${VID}/bounce.json`)).json();
const comp = document.createElement('canvas'); comp.width = W; comp.height = H; document.body.appendChild(comp); const cx = comp.getContext('2d');
const trail = document.createElement('canvas'); trail.width = W; trail.height = H; const tx = trail.getContext('2d');

function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), lerp = (a, b, u) => a + (b - a) * u, ease = u => u * u * (3 - 2 * u);
const CX = C.cx || 540, CY = C.cy || 960, RC = C.RC || 495, G = C.g || 1500, RB0 = C.r0 || 10, REND = C.rEnd || RC * .9, RW = C.ringW || 9;
const TGT = C.grow_until || 50, KE = C.kE || 2.0, VMIN = C.vmin || 650, JIT = C.jit || .16, SAT = C.sat || 92, LIG = C.light || 56;

// ---------- simulation ----------
function sim(dr, rec) {
  const R = rng(C.seed || 1); const rr = (a, b) => a + (b - a) * R();
  const st = C.start || [0, -150, 35, 0]; let x = st[0], y = st[1], vx = st[2], vy = st[3], r = RB0, t = 0, hue = C.hue0 == null ? rr(0, 360) : C.hue0;
  const dt = 1 / 2400, bounces = [], stamps = [], samp = []; let lastS = null, nextSamp = 0, sinceS = 0;
  while (t < 400) {
    vy += G * dt; x += vx * dt; y += vy * dt; t += dt;
    let d = Math.hypot(x, y);
    if (d + r >= RC) {
      const nx = x / d, ny = y / d, vn = vx * nx + vy * ny;
      if (vn > 0) {
        vx -= 2 * vn * nx; vy -= 2 * vn * ny;                                   // réflexion
        const D = Math.max(1, RC - r), sp = Math.max(VMIN, Math.sqrt(2 * G * D * KE)); // vitesse après rebond : de quoi traverser tout l'espace libre
        let a = Math.atan2(vy, vx) + rr(-JIT, JIT); vx = Math.cos(a) * sp; vy = Math.sin(a) * sp;
        const vin = -(vx * nx + vy * ny), VI = C.minIn || .3; if (vin < VI * sp) { a = Math.atan2(-ny, -nx) + (R() < .5 ? -1 : 1) * Math.acos(VI) * rr(.6, 1); vx = Math.cos(a) * sp; vy = Math.sin(a) * sp; }
        r += dr; hue = (hue + rr(75, 285)) % 360;
        bounces.push({ t, x: nx * RC, y: ny * RC, r, hue });
        if (r >= REND) return { t, bounces, stamps, samp, dr };
      }
      d = Math.hypot(x, y); const k = (RC - r - .01) / d; if (k < 1) { x *= k; y *= k; }
    }
    if (rec) {
      if (t >= nextSamp) { samp.push(t, x, y, r, hue); nextSamp += 1 / 600; }
      const sp = clamp(r * .028, 2.2, 6.5);
      if (!lastS) lastS = [x, y]; sinceS += Math.hypot(x - lastS[0], y - lastS[1]); lastS = [x, y];
      if (sinceS >= sp) { sinceS = 0; stamps.push([t, x, y, r, hue]); }
    }
  }
  return { t, bounces, stamps, samp, dr };
}
// ---------- chanson jouée par morceaux (C.song) : chaque rebond joue la suite de la chanson, au moins jusqu'au temps suivant ----------
// Quand les rebonds se rapprochent, les morceaux se touchent et la chanson joue en continu. La chanson est prise en entier (de 0 à C.song.len).
const SG = C.song || null, FIN = C.finale || 2.2;
function schedule(bounces, tEnd) {
  const P = SG.period, b0 = SG.beat0, Hh = SG.hold || .42, ceilB = s => b0 + Math.ceil((s - b0) / P - 1e-9) * P;
  const segs = []; let cur = null, pos = 0;
  const stopOf = c => c.t0 + (ceilB(c.s0 + (c.until - c.t0)) - c.s0);
  for (const b of bounces) {
    if (b.t >= tEnd) break;
    if (cur && b.t < stopOf(cur)) { cur.until = b.t + Hh; continue; }
    if (cur) { const d = stopOf(cur) - cur.t0; segs.push({ t: cur.t0, s: cur.s0, d }); pos = cur.s0 + d; }
    cur = { t0: b.t, s0: pos, until: b.t + Hh };
  }
  if (cur && tEnd < stopOf(cur)) return { segs, open: cur, posEnd: cur.s0 + (tEnd - cur.t0) };      // en train de jouer à la fin : on continue jusqu'au bout
  if (cur) { const d = stopOf(cur) - cur.t0; segs.push({ t: cur.t0, s: cur.s0, d }); pos = cur.s0 + d; }
  return { segs, open: { t0: tEnd, s0: pos }, posEnd: pos };
}
// croissance par rebond réglée par dichotomie : sans chanson, la balle remplit le cercle à TGT s ; avec chanson, la chanson se termine pile à la fin du final
const target = SG ? SG.len - FIN : TGT, score = s => SG ? schedule(s.bounces, s.t).posEnd : s.t;
let lo = .3, hi = 40, best = null;
for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2, s = sim(m, false), v = score(s); if (!best || Math.abs(v - target) < Math.abs(best.v - target)) best = { dr: m, v }; if (v > target) lo = m; else hi = m; }
const SIM = sim(C.dr || best.dr, true), tEnd = SIM.t, BOUNCES = SIM.bounces, STAMPS = SIM.stamps, SAMP = SIM.samp, NS = SAMP.length / 5;
const SCH = SG ? schedule(BOUNCES, tEnd) : null, TOTAL = SCH ? SCH.open.t0 + (SG.len - SCH.open.s0) : tEnd + FIN;
if (SCH) SCH.segs.push({ t: SCH.open.t0, s: SCH.open.s0, d: SG.len - SCH.open.s0, last: true });
const col = (h, l = LIG, a = 1) => `hsla(${h.toFixed(1)},${SAT}%,${l}%,${a})`;
function state(t) {             // position, rayon et couleur de la balle
  const i = clamp(Math.floor(t * 600), 0, NS - 2), u = clamp(t * 600 - i, 0, 1), o = i * 5;
  return { x: lerp(SAMP[o + 1], SAMP[o + 6], u), y: lerp(SAMP[o + 2], SAMP[o + 7], u), r: SAMP[o + 3], hue: SAMP[o + 4] };
}
const lastBounce = t => { let lo = 0, hi = BOUNCES.length; while (lo < hi) { const m = (lo + hi) >> 1; if (BOUNCES[m].t <= t) lo = m + 1; else hi = m; } return lo - 1; };

// ---------- final : la grande balle éclate en petites balles colorées (déterministe) ----------
const TEX = tEnd + (C.burstAt || .62), PRT = [];
{ const R = rng((C.seed || 1) * 31 + 9), rr = (a, b) => a + (b - a) * R();
  for (let i = 0; i < (C.burstN || 170); i++) { const a = rr(0, TAU), d = Math.sqrt(R()) * (RC - 30), sp = rr(500, 1700) * (.45 + .55 * d / RC);
    PRT.push({ x: Math.cos(a) * d, y: Math.sin(a) * d, vx: Math.cos(a) * sp + rr(-120, 120), vy: Math.sin(a) * sp - rr(0, 500), r: rr(7, 22), h: rr(0, 360) }); } }
function drawBurst(t) {
  const d = t - TEX; if (d < 0) return; const k = 2.2;                     // frottement de l'air
  for (const p of PRT) {
    const e = (1 - Math.exp(-k * d)) / k, x = p.x + p.vx * e, y = p.y + p.vy * e + .5 * G * .55 * d * d, a = clamp(1.4 - d / 1.6);
    if (a <= 0) continue; const e2 = (1 - Math.exp(-k * Math.max(0, d - .05))) / k, x2 = p.x + p.vx * e2, y2 = p.y + p.vy * e2 + .5 * G * .55 * (d - .05) ** 2;
    cx.strokeStyle = col(p.h, LIG, .35 * a); cx.lineWidth = p.r * 1.2; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(CX + x2, CY + y2); cx.lineTo(CX + x, CY + y); cx.stroke();
    cx.fillStyle = col(p.h, LIG + 4, a); cx.beginPath(); cx.arc(CX + x, CY + y, p.r * (1 + .5 * Math.exp(-d / .08)), 0, TAU); cx.fill();
  }
}

// ---------- traînée (toile persistante, avancée image par image) ----------
let tIdx = 0, tLast = -1;
function advanceTrail(t) {
  if (t < tLast) { tx.clearRect(0, 0, W, H); tIdx = 0; }
  tLast = t; tx.lineWidth = C.lineW || 1.25;
  while (tIdx < STAMPS.length && STAMPS[tIdx][0] <= t) {
    const [, x, y, r, h] = STAMPS[tIdx++];
    tx.beginPath(); tx.arc(CX + x, CY + y, r, 0, TAU); tx.fillStyle = '#000'; tx.fill();
    tx.strokeStyle = col(h, LIG + 8, .9); tx.stroke();
  }
}

// ---------- rendu ----------
function frame(t) {
  const tt = Math.min(t, tEnd); advanceTrail(tt);
  cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
  const ta = clamp(1 - (t - TEX) / .3); if (ta > 0) { cx.globalAlpha = ta; cx.drawImage(trail, 0, 0); cx.globalAlpha = 1; }
  let s = state(tt); const bi = lastBounce(tt), hue = bi >= 0 ? BOUNCES[bi].hue : s.hue, db = bi >= 0 ? tt - BOUNCES[bi].t : 9;
  let bx = s.x, by = s.y, br = s.r;
  const fd = t - tEnd;                                  // final : la balle se pose au centre et remplit le cercle
  if (fd > 0) { const u = ease(clamp(fd / .55)); bx = lerp(s.x, 0, u); by = lerp(s.y, 0, u); br = lerp(s.r, RC - RW / 2, u); }
  // balle (au final elle éclate)
  if (t < TEX) { cx.fillStyle = col(hue); cx.beginPath(); cx.arc(CX + bx, CY + by, br * (t > TEX - .1 ? 1 + .06 * Math.sin((t - TEX + .1) / .1 * Math.PI) : 1), 0, TAU); cx.fill(); }
  if (fd > .5 && t < TEX) {                                          // reflets qui tournent sur la grande balle
    const k = clamp((fd - .5) / .4); cx.save(); cx.beginPath(); cx.arc(CX, CY, br, 0, TAU); cx.clip(); cx.lineWidth = 1.25;
    for (let i = 0; i < 46; i++) { const rr = br * (1 - i / 46); cx.strokeStyle = col((hue + i * 7 + fd * 160) % 360, LIG + 10, .55 * k); cx.beginPath(); cx.arc(CX, CY, rr, 0, TAU); cx.stroke(); }
    cx.restore();
  }
  // cercle (épaissi un instant à chaque rebond)
  const pulse = Math.exp(-db / .09) * (C.pulse == null ? 5 : C.pulse);
  const ra = t < TEX ? 1 : clamp(1 - (t - TEX) / .5);
  if (ra > 0) { cx.strokeStyle = col(hue, LIG, ra); cx.lineWidth = RW + pulse + (t >= TEX ? 26 * (1 - ra) : 0); cx.beginPath(); cx.arc(CX, CY, RC + (t >= TEX ? 60 * (1 - ra) : 0), 0, TAU); cx.stroke(); }
  drawBurst(t);
  if (fd > 0) {                                           // éclair + onde de choc
    cx.globalCompositeOperation = 'lighter';
    for (const [k0, sp, w] of [[0, 1500, 16], [.1, 1000, 9]]) { const d = fd - k0; if (d < 0 || d > 1.2) continue; const a = 1 - d / 1.2;
      cx.strokeStyle = col(hue, 70, .8 * a); cx.lineWidth = w * a + 2; cx.beginPath(); cx.arc(CX, CY, RC + sp * d * (1 - d * .3), 0, TAU); cx.stroke(); }
    const fb = t - TEX; if (fb > 0 && fb < .35) { const a = .5 * (1 - fb / .35), g = cx.createRadialGradient(CX, CY, 0, CX, CY, RC * 1.4); g.addColorStop(0, `rgba(255,255,255,${a.toFixed(3)})`); g.addColorStop(.6, `rgba(255,255,255,${(a * .4).toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
    if (fd < .45) { const a = .55 * (1 - fd / .45), g = cx.createRadialGradient(CX, CY, RC * .2, CX, CY, RC * 1.5); g.addColorStop(0, `rgba(255,255,255,${a.toFixed(3)})`); g.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
    cx.globalCompositeOperation = 'source-over';
  }
}
window.frameAt = t => { frame(t); return comp.toDataURL('image/jpeg', .95).slice(23); };
window.pngAt = t => { frame(t); return comp.toDataURL('image/png').slice(22); };
window.coverAt = window.pngAt;
window.timeline = () => ({
  total: TOTAL, fps: C.fps || 60, final: tEnd, dr: SIM.dr, shots: [{ id: 'balle', t0: 0, t1: tEnd }], music: C.music || null, song: SG, songSegs: SCH ? SCH.segs.map(g => ({ t: +g.t.toFixed(4), s: +g.s.toFixed(4), d: +g.d.toFixed(4) })) : [],
  bounces: BOUNCES.map((b, i) => ({ t: +b.t.toFixed(4), i, r: +b.r.toFixed(1), pan: +(b.x / RC * .6).toFixed(3), hue: Math.round(b.hue) }))
});
window.ready = true;
