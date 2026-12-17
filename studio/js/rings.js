// « La balle qui sort des cercles » (format satisfying) : simulation calculée d'avance (déterministe) + rendu Canvas 2D en fonction du temps.
// API commune aux autres moteurs : window.ready, frameAt(t) (JPEG base64), pngAt(t), coverAt(t), timeline() — compatible render.cjs / snap.cjs.
// Réglages : videos/<v>/rings.json (plan des cascades calé sur les temps de la musique, voir docs/STORY_MODE.md § « balle et cercles »).
const q = new URLSearchParams(location.search); const VID = q.get('v') || 'b01';
const W = 1080, H = 1920, FPS = 60, TAU = Math.PI * 2;
const C = await (await fetch(`/videos/${VID}/rings.json`)).json();
// InterDisplay (.otf, hors git) si présent, sinon Inter variable (.woff2, sauvegardé) en graisse 800/900
for (const [n, u, d] of [['IDB', '/fonts/InterDisplay-Black.otf', { weight: '900' }], ['IDX', '/fonts/InterDisplay-ExtraBold.otf', { weight: '800' }], ['InterV', '/fonts/Inter-var.woff2', { weight: '100 900' }]]) {
  try { const f = new FontFace(n, `url(${u})`, d); await f.load(); document.fonts.add(f); } catch (e) { console.warn('police', n, e); }
}
const bg = await new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = `/videos/${VID}/${C.bg}`; });
const comp = document.createElement('canvas'); comp.width = W; comp.height = H; document.body.appendChild(comp); const cx = comp.getContext('2d');

// ---------- outils ----------
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(C.seed || 1); const rr = (a, b) => a + (b - a) * R();
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)); const lerp = (a, b, u) => a + (b - a) * u;
const wrap = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const ease = u => u * u * (3 - 2 * u);
const N = C.N, R0 = C.R0, S = C.s, BR = C.ballR, LW = 2.6, RB = R0 - BR - LW / 2, GW = C.gapW, AB = Math.asin(BR / R0);
const SPB = C.spb, beat = k => C.beat0 + k * SPB, CX = C.cx, CY = C.cy;

// ---------- rotation des cercles : Θ(t) = ∫ ω ----------
const DT = 0.001, TEND = (C.outro && C.outro.total) || 40, NT = Math.ceil((TEND + 2) / DT);
const spin = (C.spin || [[0, 1]]).map(([b, m]) => [beat(b), m]);
const spinAt = t => { if (t <= spin[0][0]) return spin[0][1]; for (let i = 1; i < spin.length; i++) if (t < spin[i][0]) { const [a, ma] = spin[i - 1], [b, mb] = spin[i]; return lerp(ma, mb, ease((t - a) / (b - a))); } return spin[spin.length - 1][1]; };
const THT = new Float64Array(NT + 1); for (let i = 1; i <= NT; i++) THT[i] = THT[i - 1] + C.omega * spinAt((i - .5) * DT) * DT;
const ThTime = t => { const x = clamp(t / DT, 0, NT - 1e-6), i = Math.floor(x); return lerp(THT[i], THT[i + 1], x - i); };
// mode « spirale » (comme la référence, bien plus fluide) : la rotation suit l'avancée des cercles, Θ = g(F) (+ dérive lente omega0·t).
// La spirale noire reste donc presque fixe à l'écran pendant que les cercles affluent, et rien ne tourne pendant les pauses.
// C.spiral = radians par cercle (nombre) ou [[n° de cercle, radians par cercle], ...] pour changer le sens de la spirale.
const SPI = C.spiral == null ? null : (Array.isArray(C.spiral) ? C.spiral : [[0, C.spiral]]);
const GF = new Float64Array(N + 3);
if (SPI) { let k = 0; for (let j = 1; j < GF.length; j++) { while (k + 1 < SPI.length && SPI[k + 1][0] <= j - .5) k++; GF[j] = GF[j - 1] + SPI[k][1]; } }
const gF = F => { const x = clamp(F, 0, GF.length - 1 - 1e-6), i = Math.floor(x); return lerp(GF[i], GF[i + 1], x - i); };
const Th = SPI ? (t => gF(Fat(t)) + (C.omega0 || 0) * t) : ThTime;
const SMOOTH = C.flow === 'smooth', PUL = C.pulse == null ? .9 : C.pulse;
const MONO = C.theme === 'mono';   // thème « mono » : anneaux blancs fins sur gris, halo arc-en-ciel quand ça casse, cœur bleu nuit étoilé
const MLW = C.lw || 4.4;
const GOLD = C.theme === 'gold';   // thème « gold » : anneaux dorés fins (reflets métal), fond bleu nuit, poussière d'étoiles au bord du cœur, visualiseur final
const TINT = C.theme === 'tint';   // thème « tint » : anneaux d'une seule couleur (C.tint.h = teinte : 130 vert, 28 orange…) à reflets métal, fond noir, cœur sombre
const TH = C.tint && C.tint.h != null ? C.tint.h : 130, TS = C.tint && C.tint.s != null ? C.tint.s : .75, TBS = C.tint && C.tint.ballS != null ? C.tint.ballS : TS, TK = C.tint && C.tint.k || 1;
const tc = (l, a = 1, h = TH, s = TS) => { const [r, g, b] = hsl2rgb(h, s, l); return `rgba(${r | 0},${g | 0},${b | 0},${(+a).toFixed(3)})`; };
const SPEC = C.viz ? await (await fetch(`/videos/${VID}/${C.viz.file}`)).json() : null;
function hsl2rgb(h, s, l) { h = ((h % 360) + 360) % 360 / 360; const f = n => { const k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l); return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0) * 255, f(8) * 255, f(4) * 255]; }

// ---------- simulation (une seule passe : chaque trou est placé là où la balle le traverse) ----------
const gapC = new Float64Array(N), tBreak = new Float64Array(N).fill(1e9), inkJ = [];
for (let j = 0; j < N; j++) inkJ.push([rr(-.14, .14), rr(-.14, .14), rr(-.2, .2), rr(-.2, .2), rr(.85, 1.15)]);
const segs = [];       // trajectoire de la balle : {k:'line',t0,t1,p0,p1} | {k:'casc',...} | {k:'fly',...}
const casc = [];       // cascades : {t0,t1,B,n,tab} -> F(t)
const bounces = [], escapes = [], sparks = []; let tFinal = null;
const pol = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
function cascadeTable(t0, t1, n) {          // F(t) = B + n·E : départ rapide, impulsions sur chaque temps, arrivée douce
  const K = Math.max(2, Math.round((t1 - t0) / 0.002)), tab = new Float64Array(K + 1); let acc = 0;
  for (let i = 1; i <= K; i++) {
    const t = lerp(t0, t1, (i - .5) / K), u = (i - .5) / K, ph = ((t - C.beat0) / SPB) % 1, d = Math.min(ph, 1 - ph);
    acc += (SMOOTH ? ease(clamp(u / .07)) * ease(clamp((1 - u) / .2)) * (.72 + .28 * (1 - u)) * (1 + PUL * Math.exp(-((d / .16) ** 2))) + 1e-5
                    : (Math.pow(1 - u, .55) * .85 + .15) * (1 + PUL * Math.exp(-((d / .13) ** 2)))); tab[i] = acc;
  }
  for (let i = 0; i <= K; i++) tab[i] /= acc; return tab;
}
function addSparks(t, p, dir, n, sp, life, cols, spread = 1.2) {
  for (let i = 0; i < n; i++) { const a = dir + rr(-spread, spread), v = rr(sp * .35, sp); sparks.push({ t, x: p[0], y: p[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rr(life * .5, life), sz: rr(1.6, 3.6), c: cols[Math.floor(R() * cols.length)] }); }
}
const SPK = ['#ffffff', '#ffe27a', '#ffb3e6', '#b8e8ff'];
(function simulate() {
  let B = 0, phi = rr(2.0, 2.6), tPrev = 0;
  // départ : la balle file vers le premier trou
  let T = beat(C.plan[0][0]); const p1 = pol(RB, phi), p0 = [p1[0] * -.15 + 30, p1[1] * -.15 - 40];
  segs.push({ k: 'line', t0: 0, t1: T, p0, p1 });
  let vin = [(p1[0] - p0[0]) / T, (p1[1] - p0[1]) / T];
  gapC[0] = phi - Th(T) + rr(-.05, .05);
  for (let ci = 0; ci < C.plan.length; ci++) {
    const [b0, b1, n] = C.plan[ci]; T = beat(b0); const last = B + n >= N;
    escapes.push({ t: T, B, n, last }); tBreak[B] = T;
    const pe = pol(RB, phi); addSparks(T, pe, phi, last ? 60 : 12, last ? 1400 : 700, .45, SPK, last ? 1.6 : .9);
    if (last) {                                   // dernière sortie : la balle s'envole
      tFinal = T; const sp = Math.hypot(...vin) || C.v, u = [Math.cos(phi), Math.sin(phi)];
      segs.push({ k: 'fly', t0: T, t1: 1e9, p0: pe, v: [u[0] * sp * 1.15, u[1] * sp * 1.15] }); B = N; break;
    }
    const T1 = beat(b1), tab = cascadeTable(T, T1, n); casc.push({ t0: T, t1: T1, B, n, tab });
    const vt = (-Math.sin(phi) * vin[0] + Math.cos(phi) * vin[1]);           // vitesse tangentielle à l'entrée
    const sg = { k: 'casc', t0: T, t1: T1, phi0: phi, drift: vt / RB * .11, td: .11, jit: rr(0, 1000) }; segs.push(sg);
    const ang = t => sg.phi0 + sg.drift * (1 - Math.exp(-(t - T) / sg.td));
    // ruptures des anneaux B+1..B+n-1 : quand F atteint j (l'anneau arrive sur la balle), son trou est à l'angle de la balle
    const K = tab.length - 1; let i = 0;
    for (let j = B + 1; j < B + n; j++) {
      const e = (j - B) / n; while (i < K && tab[i + 1] < e) i++;
      const tj = T + (T1 - T) * (i + (e - tab[i]) / Math.max(1e-9, tab[i + 1] - tab[i])) / K;
      tBreak[j] = tj; gapC[j] = ang(tj) - Th(tj) + rr(-.045, .045);
      if (R() < .55) { const a = ang(tj); addSparks(tj, pol(RB + BR * .4, a), a, 1, 900, .4, SPK, 1.0); }
    }
    B += n; phi = ang(T1);
    // plateau : rebond sur le nouvel anneau B, puis K coups jusqu'à la prochaine sortie, pile sur le temps prévu
    const Tn = beat(C.plan[ci + 1][0]), D = Tn - T1; let best = null;
    for (let tr = 0; tr < 400; tr++) {
      const al = rr(.22, 1.05), dir = R() < .5 ? -1 : 1, L = 2 * RB * Math.cos(al);
      let Kh = Math.max(1, Math.round(D * C.v / L)); if (tr % 3 === 2) Kh = Math.max(1, Kh + (R() < .5 ? -1 : 1));
      const v = Kh * L / D; if (v < C.v * .72 || v > C.v * 1.32) continue;
      const hits = []; for (let k = 0; k <= Kh; k++) { const tk = T1 + D * k / Kh, ak = phi + dir * k * (Math.PI - 2 * al); hits.push({ t: tk, a: ak, psi: ak - Th(tk) }); }
      const c = hits[Kh].psi + rr(-1, 1) * (GW / 2 - AB - .04);
      let mn = 9; for (let k = 0; k < Kh; k++) mn = Math.min(mn, Math.abs(wrap(hits[k].psi - c)) - (GW / 2 + AB * .3));
      if (mn <= 0) continue;
      const sc = (Kh > 1 ? Math.min(mn, .6) : .3) + rr(0, .08);       // on préfère les frôlements (suspense)
      if (!best || sc < best.sc) best = { sc, hits, c, v };
      if (tr > 60 && best) break;
    }
    if (!best) throw new Error('plateau impossible ' + ci);
    gapC[B] = best.c; const h = best.hits;
    for (let k = 0; k < h.length - 1; k++) {
      const pa = pol(RB, h[k].a), pb = pol(RB, h[k + 1].a); segs.push({ k: 'line', t0: h[k].t, t1: h[k + 1].t, p0: pa, p1: pb });
      bounces.push({ t: h[k].t, a: h[k].a, first: k === 0 }); addSparks(h[k].t, pa, h[k].a + Math.PI, k === 0 ? 10 : 6, 520, .35, SPK, .9);
    }
    const pl = pol(RB, h[h.length - 2].a), pn = pol(RB, h[h.length - 1].a), dd = h[h.length - 1].t - h[h.length - 2].t;
    vin = [(pn[0] - pl[0]) / dd, (pn[1] - pl[1]) / dd]; phi = h[h.length - 1].a;
  }
})();
sparks.sort((a, b) => a.t - b.t);
const ESC = escapes.map(e => e.t);

// ---------- état en fonction du temps ----------
function Fat(t) {               // position des anneaux (en nombre d'anneaux franchis, continu)
  let f = 0;
  for (const c of casc) { if (t < c.t0) return c.B; if (t <= c.t1) { const K = c.tab.length - 1, x = (t - c.t0) / (c.t1 - c.t0) * K, i = Math.min(K - 1, Math.floor(x)); return c.B + c.n * lerp(c.tab[i], c.tab[i + 1], x - i); } f = c.B + c.n; }
  return tFinal != null && t >= tFinal ? N - 1 + ease(clamp((t - tFinal) / .15)) : f;
}
function broken(t) { let lo = 0, hi = N; while (lo < hi) { const m = (lo + hi) >> 1; if (tBreak[m] <= t) lo = m + 1; else hi = m; } return lo; }   // tBreak est croissant
function noise1(x, s) { return Math.sin(x * 12.9898 + s) * .5 + Math.sin(x * 4.1 + s * 1.7) * .3 + Math.sin(x * 23.3 + s * .3) * .2; }
function ballAt(t) {
  if (t < 0) { const s = segs[0], u = t / (s.t1 - s.t0); return [lerp(s.p0[0], s.p1[0], u), lerp(s.p0[1], s.p1[1], u)]; }
  let lo = 0, hi = segs.length - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; if (segs[m].t0 <= t) lo = m; else hi = m - 1; }
  const s = segs[lo];
  if (s.k === 'line') { const u = clamp((t - s.t0) / (s.t1 - s.t0)); return [lerp(s.p0[0], s.p1[0], u), lerp(s.p0[1], s.p1[1], u)]; }
  if (s.k === 'fly') return [s.p0[0] + s.v[0] * (t - s.t0), s.p0[1] + s.v[1] * (t - s.t0)];
  const a = s.phi0 + s.drift * (1 - Math.exp(-(t - s.t0) / s.td)), into = SMOOTH ? ease(clamp((t - s.t0) / .08)) * ease(clamp((s.t1 - t) / .14)) : (1 - Math.exp(-(t - s.t0) / .025)) * clamp((s.t1 - t) / .06), d = RB + BR * (SMOOTH ? .35 : .55) * into;
  const j = SMOOTH ? 0 : 1.3 * into; return [d * Math.cos(a) + j * noise1(t * 3, s.jit), d * Math.sin(a) + j * noise1(t * 3, s.jit + 9)];
}
// intensité (cadence de franchissement lissée) -> halo central
const RATE = new Float32Array(Math.ceil(TEND * 100) + 2);
for (let j = 0; j < N; j++) { const k = Math.round(tBreak[j] * 100); if (k >= 0 && k < RATE.length) RATE[k] += 1; }
const RS = new Float32Array(RATE.length); { let a = 0; for (let i = 0; i < RATE.length; i++) { a = a * .9 + RATE[i] * 100 * .1; RS[i] = a; } }
const rateAt = t => RS[clamp(Math.round(t * 100), 0, RS.length - 1)];
function flashAt(t) { let f = 0; for (const b of bounces) { const d = t - b.t; if (d >= 0 && d < .3) f = Math.max(f, (SMOOTH ? (b.first ? .2 : .1) : (b.first ? .55 : .35)) * Math.exp(-d / .07)); } for (const e of escapes) { const d = t - e.t; if (d >= 0 && d < .5) f = Math.max(f, (e.last ? 1.6 : SMOOTH ? .35 : .7) * Math.exp(-d / (e.last ? .25 : SMOOTH ? .14 : .09))); } return f; }


// ---------- balles en plus (C.balls) : elles rebondissent dans le cercle de la balle ; quand deux balles se touchent, une nouvelle balle apparaît ----------
// Simulation fixe (pas de 1/480 s) faite une fois au chargement : positions enregistrées image par image, événements « pop » pour les bruitages.
const XB = C.balls ? (() => {
  const P = C.balls, rnd = rng((C.seed || 1) * 7919 + 3), rb = P.r || 8, Rc = R0 - LW - 1, DTs = 1 / 480, NF = Math.ceil(TEND * FPS) + 2;
  const cols = P.colors || ['#ff4fd8', '#4fe3ff', '#9dff5c', '#ffa24f', '#a77bff', '#ff5b6e', '#5cffc8'];
  const V0 = P.v || 330, VMAX = V0 * 2.2, GAP = P.gap || .12, START = P.start || 2, MAX = P.max || 60;
  const balls = [], ev = [], frames = new Array(NF);
  const add = (x, y, vx, vy, t, c) => balls.push({ x, y, vx, vy, t, c });
  for (let i = 0; i < START; i++) { const a = rnd() * TAU, d = Rc * (.25 + .3 * rnd()), b = rnd() * TAU; add(d * Math.cos(a), d * Math.sin(a), V0 * Math.cos(b), V0 * Math.sin(b), -1, i % cols.length); }
  const capAt = t => Math.round(START + (MAX - START) * Math.pow(clamp(Fat(t) / N), P.capCurve || .7));
  let lastSpawn = -9, lastHit = -9, prevM = ballAt(0), fi = 0, kicked = false;
  const spawn = (t, x, y, nx, ny) => {
    if (balls.length >= capAt(t) || t - lastSpawn < GAP) return false;
    const sgn = rnd() < .5 ? -1 : 1, px = -ny * sgn, py = nx * sgn, c = Math.floor(rnd() * cols.length);
    add(x + px * rb * 2.3, y + py * rb * 2.3, px * V0 * 1.1, py * V0 * 1.1, t, c); lastSpawn = t;
    ev.push({ t, x, y, k: 'spawn', c }); addSparks(t, [x, y], Math.atan2(py, px), 7, 520, .3, [cols[c], '#ffffff'], Math.PI); return true;
  };
  const nSteps = Math.ceil(TEND / DTs);
  for (let s = 0; s <= nSteps; s++) {
    const t = s * DTs, free = tFinal != null && t >= tFinal;
    const m = ballAt(t), mv = [(m[0] - prevM[0]) / DTs, (m[1] - prevM[1]) / DTs]; prevM = m;
    if (free && !kicked) { kicked = true; for (const b of balls) { const d = Math.hypot(b.x, b.y) || 1; b.vx += b.x / d * 1100; b.vy += b.y / d * 1100; } ev.push({ t, x: 0, y: 0, k: 'burst', c: 0 }); }
    for (const b of balls) { b.x += b.vx * DTs; b.y += b.vy * DTs; }
    if (!free) {
      for (const b of balls) {                                   // paroi du cercle
        const d = Math.hypot(b.x, b.y), lim = Rc - rb;
        if (d > lim) { const nx = b.x / d, ny = b.y / d, vn = b.vx * nx + b.vy * ny; if (vn > 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; } b.x = nx * lim; b.y = ny * lim; }
      }
      for (const b of balls) {                                   // balle principale : obstacle (masse infinie)
        const dx = b.x - m[0], dy = b.y - m[1], d = Math.hypot(dx, dy), mn = rb + BR;
        if (d < mn && d > 1e-6) {
          const nx = dx / d, ny = dy / d, rv = (b.vx - mv[0]) * nx + (b.vy - mv[1]) * ny;
          if (rv < 0) { b.vx -= 2 * rv * nx; b.vy -= 2 * rv * ny; if (!spawn(t, m[0] + nx * BR, m[1] + ny * BR, nx, ny) && t - lastHit > .06) { ev.push({ t, x: m[0] + nx * BR, y: m[1] + ny * BR, k: 'hit', c: b.c }); lastHit = t; } }
          b.x = m[0] + nx * mn; b.y = m[1] + ny * mn;
        }
      }
      const n = balls.length;                                    // chocs entre balles (masses égales)
      for (let i = 0; i < n; i++) { const a = balls[i]; for (let j = i + 1; j < n; j++) { const b = balls[j];
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, mn = 2 * rb; if (d2 >= mn * mn || d2 < 1e-9) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, ov = (mn - d) / 2;
        a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
        if (rv < 0) { a.vx += rv * nx; a.vy += rv * ny; b.vx -= rv * nx; b.vy -= rv * ny;
          if (!spawn(t, (a.x + b.x) / 2, (a.y + b.y) / 2, nx, ny) && t - lastHit > .06) { ev.push({ t, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, k: 'hit', c: a.c }); lastHit = t; } }
      } }
      for (const b of balls) { const sp = Math.hypot(b.vx, b.vy) || 1, tg = clamp(lerp(sp, V0, .004), V0 * .6, VMAX); b.vx *= tg / sp; b.vy *= tg / sp; }
    }
    while (fi < NF && fi / FPS <= t + 1e-9) { const a = new Float32Array(balls.length * 4); balls.forEach((b, i) => { a[i * 4] = b.x; a[i * 4 + 1] = b.y; a[i * 4 + 2] = b.c; a[i * 4 + 3] = b.t; }); frames[fi++] = a; }
  }
  for (; fi < NF; fi++) frames[fi] = frames[fi - 1];
  sparks.sort((a, b) => a.t - b.t);
  return { cols, frames, ev, rb };
})() : null;
function drawXBalls(t) {
  if (!XB) return; const f = clamp(Math.round(t * FPS), 0, XB.frames.length - 1), A = XB.frames[f], n = A.length / 4, rb = XB.rb;
  cx.globalCompositeOperation = 'lighter';
  for (const e of XB.ev) { const d = t - e.t; if (d < 0 || d > .35 || e.k === 'burst') continue; const u = d / .35, col = XB.cols[e.c];
    cx.strokeStyle = col; cx.globalAlpha = (e.k === 'spawn' ? .9 : .45) * (1 - u); cx.lineWidth = (e.k === 'spawn' ? 3 : 1.6) * (1 - u) + .5;
    cx.beginPath(); cx.arc(CX + e.x, CY + e.y, rb * .6 + (e.k === 'spawn' ? 34 : 16) * ease(u), 0, TAU); cx.stroke(); }
  cx.globalAlpha = 1;
  for (let i = 0; i < n; i++) {                 // traînées
    const x = A[i * 4], y = A[i * 4 + 1], col = XB.cols[A[i * 4 + 2]];
    for (let k = 1; k <= 3; k++) { const B2 = XB.frames[Math.max(0, f - k)]; if (i * 4 >= B2.length) break; const x0 = B2[i * 4], y0 = B2[i * 4 + 1];
      cx.strokeStyle = col; cx.globalAlpha = .22 * (1 - k / 4); cx.lineWidth = rb * 1.5 * (1 - k / 5); cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(CX + x0, CY + y0); cx.lineTo(CX + x, CY + y); cx.stroke(); }
    const g = cx.createRadialGradient(CX + x, CY + y, 0, CX + x, CY + y, rb * 3.2); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    cx.globalAlpha = .35; cx.fillStyle = g; cx.beginPath(); cx.arc(CX + x, CY + y, rb * 3.2, 0, TAU); cx.fill();
  }
  cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
  for (let i = 0; i < n; i++) {                 // balles (apparition en « pop »)
    const x = A[i * 4], y = A[i * 4 + 1], col = XB.cols[A[i * 4 + 2]], born = A[i * 4 + 3], age = t - born;
    const sc = born < 0 ? 1 : ease(clamp(age / .1)) * (1 + .35 * Math.exp(-Math.max(0, age - .1) / .07)); if (sc <= 0) continue; const r = rb * sc;
    const g = cx.createRadialGradient(CX + x - r * .35, CY + y - r * .4, 0, CX + x, CY + y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(.35, col); g.addColorStop(1, col);
    cx.fillStyle = g; cx.beginPath(); cx.arc(CX + x, CY + y, r, 0, TAU); cx.fill();
  }
}

// ---------- rendu ----------
let bgc = null;
if (bg) { bgc = document.createElement('canvas'); bgc.width = W; bgc.height = H; const g = bgc.getContext('2d'); const s = Math.max(W / bg.width, H / bg.height);
  g.drawImage(bg, (W - bg.width * s) / 2, (H - bg.height * s) / 2, bg.width * s, bg.height * s); g.fillStyle = 'rgba(14,6,40,.22)'; g.fillRect(0, 0, W, H); }
const STARS = []; for (let i = 0; i < 90; i++) STARS.push([rr(0, W), rr(0, H), rr(.6, 1.8), rr(0, TAU), rr(1.5, 4)]);
function drawBg(t) {
  cx.globalCompositeOperation = 'source-over'; cx.fillStyle = '#0b0820'; cx.fillRect(0, 0, W, H);
  if (MONO) { cx.fillStyle = C.bgColor || '#26252b'; fillAll(); return; }
  if (GOLD) { const g = cx.createRadialGradient(CX, CY, 0, CX, CY, H * .7); g.addColorStop(0, '#15123a'); g.addColorStop(1, '#07061a'); cx.fillStyle = g; fillAll(); return; }
  if (TINT) { const g = cx.createRadialGradient(CX, CY, 0, CX, CY, H * .7); g.addColorStop(0, tc(.05, 1, TH, .5)); g.addColorStop(1, '#010101'); cx.fillStyle = g; fillAll(); return; }
  if (bgc) { const z = 1.02 + .03 * (t / TEND); cx.drawImage(bgc, CX - CX * z, CY - CY * z, W * z, H * z); }
  else { const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#120a35'); g.addColorStop(.6, '#2b1650'); g.addColorStop(1, '#0d1b48'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
  cx.globalCompositeOperation = 'lighter';
  for (const [x, y, r, ph, f] of STARS) { const a = .25 + .35 * Math.max(0, Math.sin(ph + t * f)); cx.fillStyle = `rgba(255,255,255,${a.toFixed(3)})`; cx.beginPath(); cx.arc(x, y, r, 0, TAU); cx.fill(); }
  cx.globalCompositeOperation = 'source-over';
}
function glow(t) {
  const I = clamp(.32 + rateAt(t) / (SMOOTH ? 320 : 140) + flashAt(t), 0, 2.2);
  cx.globalCompositeOperation = 'lighter';
  if (GOLD) { const g = cx.createRadialGradient(CX, CY, R0 * .9, CX, CY, R0 * 3.2); g.addColorStop(0, `rgba(255,240,180,${(.75 * I).toFixed(3)})`); g.addColorStop(.25, `rgba(255,205,80,${(.3 * I).toFixed(3)})`); g.addColorStop(1, 'rgba(200,140,40,0)'); cx.fillStyle = g; fillAll(); cx.globalCompositeOperation = 'source-over'; return I; }
  if (TINT) { const g = cx.createRadialGradient(CX, CY, R0 * .9, CX, CY, R0 * 2.8); g.addColorStop(0, tc(.72, .4 * Math.min(I, 1.6))); g.addColorStop(.3, tc(.5, .14 * Math.min(I, 1.6))); g.addColorStop(1, tc(.4, 0)); cx.fillStyle = g; fillAll(); cx.globalCompositeOperation = 'source-over'; return I; }
  if (MONO) { const g = cx.createRadialGradient(CX, CY, R0 * .95, CX, CY, R0 * 1.9); g.addColorStop(0, `rgba(150,210,255,${(.16 * I).toFixed(3)})`); g.addColorStop(1, 'rgba(120,160,255,0)'); cx.fillStyle = g; fillAll(); cx.globalCompositeOperation = 'source-over'; return I; }
  const g = cx.createRadialGradient(CX, CY, R0 * .7, CX, CY, R0 * 4.2);
  g.addColorStop(0, 'rgba(255,200,235,0)'); g.addColorStop(.08, `rgba(255,214,236,${(.42 * I).toFixed(3)})`); g.addColorStop(.22, `rgba(236,150,255,${(.24 * I).toFixed(3)})`);
  g.addColorStop(.5, `rgba(130,110,255,${(.09 * I).toFixed(3)})`); g.addColorStop(1, 'rgba(60,40,160,0)');
  cx.fillStyle = g; fillAll(); cx.globalCompositeOperation = 'source-over'; return I;
}
function drawRings(t, F, Bk, I) {
  const th = Th(t), rmax = Math.hypot(Math.max(CX, W - CX), Math.max(CY, H - CY)) / ZC + S, LWK = C.zoom ? 1 / Math.sqrt(ZC) : 1;
  const rate = rateAt(t), dtf = 1 / FPS, dFf = Math.abs(F - Fat(t - dtf)), nsub = SMOOTH ? Math.max(1, Math.min(16, Math.ceil(dFf * (C.shutter || .6) * 8))) : rate > 150 ? 3 : rate > 70 ? 2 : 1;
  const flowK = SMOOTH ? clamp(dFf / .35) : 0;   // mode doux : pendant le défilement, liseré doré fixe au bord du cœur (pas de clignotement)
  const shut = SMOOTH ? (C.shutter || .6) : 1, A = a => nsub > 1 ? (SMOOTH ? 1 - Math.pow(1 - Math.min(a, .999), 1 / nsub) : a / nsub) : a;
  let GG = null; if (GOLD) { GG = cx.createConicGradient(.55 + .25 * Math.sin(t * .35), CX, CY);
    [[0, '#fff7d6'], [.1, '#ffd54a'], [.25, '#b07a12'], [.4, '#ffcc33'], [.5, '#fffbe8'], [.6, '#ffd447'], [.75, '#9c6a0e'], [.9, '#f5bd2c'], [1, '#fff7d6']].forEach(([o, c]) => GG.addColorStop(o, c)); }
  if (TINT) { GG = cx.createConicGradient(.55 + .25 * Math.sin(t * .35), CX, CY);   // reflets : secteurs clairs (presque blancs) et sombres de la même teinte
    [[0, .8], [.12, .52], [.27, .3], [.42, .56], [.5, .84], [.6, .54], [.76, .28], [.9, .48], [1, .8]].forEach(([o, l]) => GG.addColorStop(o, tc(l * TK, 1, TH, l > .7 ? TS * .55 : TS))); }
  const RBW = MONO ? clamp(.2 + .95 * clamp(rate / 60) + .6 * flashAt(t), 0, 1.15) : 0;   // force du halo arc-en-ciel
  for (let sb = 0; sb < nsub; sb++) {
    const ts = t - dtf * shut * sb / nsub, Fs = nsub > 1 ? Fat(ts) : F, ths = nsub > 1 ? Th(ts) : th;
    const j0 = Math.max(Bk, Math.ceil(Fs - 1e-9)), j1 = Math.min(N - 1, Math.floor(Fs + (rmax - R0) / S));
    // encre noire dans les trous (spirale)
    cx.lineCap = 'butt';
    for (let j = j0; j <= j1; j++) {
      const r = R0 + (j - Fs) * S; if (r < R0 - 1) continue; const g = gapC[j] + ths, k = inkJ[j];
      cx.strokeStyle = `rgba(4,2,12,${A(.9).toFixed(3)})`; cx.lineWidth = S * 1.06 * k[4];
      cx.beginPath(); cx.arc(CX, CY, r, g - GW / 2 * (1 + k[0]), g + GW / 2 * (1 + k[1])); cx.stroke();
      cx.strokeStyle = `rgba(4,2,12,${A(.55).toFixed(3)})`; cx.lineWidth = S * .55;
      cx.beginPath(); cx.arc(CX, CY, r + S * .35, g - GW / 2 * (1.12 + k[2]), g + GW / 2 * (1.05 + k[3])); cx.stroke();
      cx.beginPath(); cx.arc(CX, CY, r - S * .35, g - GW / 2 * (1.05 + k[3]), g + GW / 2 * (1.12 + k[2])); cx.stroke();
    }
    // traits des anneaux (le trou n'est pas tracé)
    for (let j = j0; j <= j1; j++) {
      const r = R0 + (j - Fs) * S; if (r < R0 - 1) continue; const g = gapC[j] + ths, u = clamp((r - R0) / (rmax - R0));
      const inner = clamp(1 - (r - R0) / (S * .9)) * (1 - flowK);
      const a0 = .86 - .5 * u, a = A(a0), ai = A(Math.min(1, a0 + .14 * inner));
      if (GOLD || TINT) { cx.strokeStyle = GG; cx.globalAlpha = A(clamp(.97 - .3 * u + .1 * inner)); cx.lineWidth = (MLW + .8 * inner) * LWK; }
      else if (MONO) {
        const m = clamp(RBW * Math.exp(-(r - R0) / (C.rainbowR || 300))), [hr, hg, hb] = hsl2rgb(r * .62 - t * 120, 1, .63);
        cx.strokeStyle = `rgba(${Math.round(lerp(246, hr, m))},${Math.round(lerp(246, hg, m))},${Math.round(lerp(250, hb, m))},${A(.97).toFixed(3)})`; cx.lineWidth = (MLW + 1.2 * inner) * LWK;
      } else {
      cx.strokeStyle = inner > 0 ? `rgba(255,${Math.round(lerp(236, 206, inner))},${Math.round(lerp(250, 120, inner))},${ai.toFixed(3)})` : `rgba(${Math.round(lerp(255, 200, u))},${Math.round(lerp(236, 215, u))},255,${a.toFixed(3)})`;
      cx.lineWidth = (LW + 1.2 * inner) * LWK; }
      cx.beginPath(); cx.arc(CX, CY, r, g + GW / 2, g - GW / 2 + TAU); cx.stroke(); cx.globalAlpha = 1;
      if (inner > 0 && sb === 0 && !MONO && !GOLD && !TINT) { cx.globalCompositeOperation = 'lighter'; cx.strokeStyle = `rgba(255,190,90,${(.22 * inner * (.7 + .3 * I)).toFixed(3)})`; cx.lineWidth = 9; cx.beginPath(); cx.arc(CX, CY, r, g + GW / 2, g - GW / 2 + TAU); cx.stroke(); cx.globalCompositeOperation = 'source-over'; }
    }
  }
  if (flowK > 0 && !MONO && !GOLD && !TINT) {
    cx.strokeStyle = `rgba(255,206,120,${(.95 * flowK).toFixed(3)})`; cx.lineWidth = (LW + 1.2) * LWK; cx.beginPath(); cx.arc(CX, CY, R0, 0, TAU); cx.stroke();
    cx.globalCompositeOperation = 'lighter'; cx.strokeStyle = `rgba(255,190,90,${(.22 * flowK * (.7 + .3 * I)).toFixed(3)})`; cx.lineWidth = 9; cx.beginPath(); cx.arc(CX, CY, R0, 0, TAU); cx.stroke(); cx.globalCompositeOperation = 'source-over';
  }
}
const CST = []; for (let i = 0; i < 110; i++) CST.push([rr(0, TAU), Math.sqrt(R()) * .93, rr(.7, 2.1), rr(0, TAU), rr(2, 6), rr(-.25, .25)]);
function drawCoreMono(t, I) {
  const rc = R0 - MLW / 2, g = cx.createRadialGradient(CX, CY, 0, CX, CY, rc);
  g.addColorStop(0, '#0b0a16'); g.addColorStop(.62, '#11132a'); g.addColorStop(.9, '#1d2a48'); g.addColorStop(1, '#2c4468');
  cx.fillStyle = g; cx.beginPath(); cx.arc(CX, CY, rc, 0, TAU); cx.fill();
  const fl = clamp(rateAt(t) / 40); cx.globalCompositeOperation = 'lighter';            // étoiles : elles apparaissent quand ça défile
  for (const [a, d, sz, ph, f, w] of CST) { const al = (.12 + .75 * fl) * (.45 + .55 * Math.max(0, Math.sin(ph + t * f))); if (al < .02) continue; const aa = a + w * t;
    cx.fillStyle = `rgba(255,255,255,${al.toFixed(3)})`; cx.beginPath(); cx.arc(CX + Math.cos(aa) * d * rc, CY + Math.sin(aa) * d * rc, sz, 0, TAU); cx.fill(); }
  cx.strokeStyle = `rgba(150,215,255,${(.18 + .3 * I).toFixed(3)})`; cx.lineWidth = 16; cx.beginPath(); cx.arc(CX, CY, R0, 0, TAU); cx.stroke();
  cx.globalCompositeOperation = 'source-over';
  cx.strokeStyle = `rgba(${Math.round(lerp(170, 235, clamp(I - .3)))},230,255,.95)`; cx.lineWidth = 3.2; cx.beginPath(); cx.arc(CX, CY, R0, 0, TAU); cx.stroke();
}
const DUST = []; for (let i = 0; i < 1100; i++) DUST.push([rr(0, TAU), 1 - Math.pow(R(), 2.2) * .22, rr(.9, 2.8), rr(0, TAU), rr(2, 7)]);
function drawCoreGold(t, I) {
  const rc = R0 - MLW / 2, g = cx.createRadialGradient(CX, CY, 0, CX, CY, rc);
  if (TINT) { g.addColorStop(0, tc(.035, 1, TH, .45)); g.addColorStop(.85, tc(.06, 1, TH, .5)); g.addColorStop(1, tc(.1, 1, TH, .55)); } else { g.addColorStop(0, '#120f33'); g.addColorStop(.85, '#171443'); g.addColorStop(1, '#221d55'); }
  cx.fillStyle = g; cx.beginPath(); cx.arc(CX, CY, rc, 0, TAU); cx.fill();
  const fl = clamp(.45 + rateAt(t) / 70 + flashAt(t), 0, 1.3), ad = t * .4 + 2.2; cx.globalCompositeOperation = 'lighter';   // poussière d'étoiles sur un côté du bord
  for (const [a, d, sz, ph, f] of DUST) { const w = Math.max(0, Math.cos(a - ad)); const al = fl * (.15 + .85 * w * w) * (.4 + .6 * Math.max(0, Math.sin(ph + t * f))); if (al < .03) continue;
    cx.fillStyle = TINT ? tc(.86, Math.min(1, al * .8), TH, .45) : `rgba(255,250,235,${Math.min(1, al).toFixed(3)})`; cx.fillRect(CX + Math.cos(a) * d * rc - sz / 2, CY + Math.sin(a) * d * rc - sz / 2, sz, sz); }
  cx.globalCompositeOperation = 'source-over';
}
function drawCore(t, F, I) {
  if (GOLD || TINT) return drawCoreGold(t, I);
  if (MONO) return drawCoreMono(t, I);
  cx.fillStyle = 'rgba(14,6,34,.5)'; cx.beginPath(); cx.arc(CX, CY, R0 - LW, 0, TAU); cx.fill();
  // anneaux franchis : ils filent vers le centre en s'éteignant (tunnel)
  cx.save(); cx.beginPath(); cx.arc(CX, CY, R0 - LW, 0, TAU); cx.clip(); cx.globalCompositeOperation = 'lighter';
  const th = Th(t), j1 = SMOOTH ? -1 : Math.min(N - 1, Math.ceil(F) - 1);   // mode doux : cœur propre comme la référence
  for (let j = j1; j >= Math.max(0, j1 - 7); j--) {
    const d = F - j; if (d <= 0 || tBreak[j] > t) continue; const r = R0 + (j - F) * S; if (r < 8) continue;
    const a = .5 * (1 - d / 8) * clamp(1 - (t - tBreak[j]) / .22); if (a <= 0) continue; const g = gapC[j] + th;
    cx.strokeStyle = `rgba(255,205,240,${a.toFixed(3)})`; cx.lineWidth = 2.2; cx.beginPath(); cx.arc(CX, CY, r, g + GW / 2, g - GW / 2 + TAU); cx.stroke();
  }
  cx.restore();
}
function drawSparks(t) {
  cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round';
  let lo = 0, hi = sparks.length; while (lo < hi) { const m = (lo + hi) >> 1; if (sparks[m].t < t - .8) lo = m + 1; else hi = m; }
  for (let i = lo; i < sparks.length && sparks[i].t <= t; i++) {
    const s = sparks[i], d = t - s.t; if (d > s.life) continue; const k = Math.exp(-d * 3.2), x = CX + s.x + s.vx * (1 - Math.exp(-d * 3.2)) / 3.2, y = CY + s.y + s.vy * (1 - Math.exp(-d * 3.2)) / 3.2;
    const a = (1 - d / s.life); cx.strokeStyle = s.c; cx.globalAlpha = a; cx.lineWidth = s.sz;
    cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - s.vx * k * .018, y - s.vy * k * .018); cx.stroke();
  }
  cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
}
function drawBall(t) {
  const NTR = 34, dtr = 1 / 520; const pts = []; for (let i = 0; i <= NTR; i++) { const p = ballAt(t - i * dtr); pts.push([CX + p[0], CY + p[1]]); }
  cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round';
  for (let i = NTR; i >= 1; i--) {
    const u = i / NTR, a = Math.pow(1 - u, 1.4); const [x0, y0] = pts[i], [x1, y1] = pts[i - 1]; if (Math.hypot(x1 - x0, y1 - y0) < .2) continue;
    cx.strokeStyle = TINT ? tc(lerp(.85, .55, u), .75 * a, TH, TBS) : `rgba(${Math.round(lerp(255, 120, u))},${Math.round(lerp(240, 220, u))},${Math.round(lerp(120, 255, u))},${(.75 * a).toFixed(3)})`;
    cx.lineWidth = lerp(BR * 1.7, 2, u); cx.beginPath(); cx.moveTo(x0, y0); cx.lineTo(x1, y1); cx.stroke();
  }
  const [x, y] = pts[0];
  let g = cx.createRadialGradient(x, y, 0, x, y, BR * 4.6);
  if (TINT) { g.addColorStop(0, tc(.7, .75, TH, TBS)); g.addColorStop(.3, tc(.55, .28, TH, TBS)); g.addColorStop(1, tc(.5, 0, TH, TBS)); } else { g.addColorStop(0, 'rgba(255,236,120,.75)'); g.addColorStop(.3, 'rgba(255,214,60,.28)'); g.addColorStop(1, 'rgba(255,190,40,0)'); }
  cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, BR * 4.6, 0, TAU); cx.fill(); cx.globalCompositeOperation = 'source-over';
  g = cx.createRadialGradient(x - BR * .3, y - BR * .35, 0, x, y, BR);
  if (TINT) { g.addColorStop(0, '#ffffff'); g.addColorStop(.45, tc(.82, 1, TH, TBS)); g.addColorStop(1, tc(.6, 1, TH, TBS)); } else { g.addColorStop(0, '#fffde8'); g.addColorStop(.45, '#fff07a'); g.addColorStop(1, '#ffc91a'); }
  cx.fillStyle = g; cx.beginPath(); cx.arc(x, y, BR, 0, TAU); cx.fill();
}
function textBlock(lines, y, size, font, alpha, scale = 1, fill = '#fff') {
  cx.save(); cx.globalAlpha = alpha; cx.translate(W / 2, y); cx.scale(scale, scale); cx.font = `${font === 'IDB' ? 900 : 800} ${size}px ${font}, InterV, sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.lineJoin = 'round';
  lines.forEach((l, i) => {        // *mot* = mot accentué (jaune)
    const yy = (i - (lines.length - 1) / 2) * size * 1.13, parts = l.split('*'), wd = parts.map(p => cx.measureText(p).width), tot = wd.reduce((a, b) => a + b, 0);
    let x = -tot / 2; cx.textAlign = 'left';
    parts.forEach((p, k) => { cx.strokeStyle = 'rgba(8,4,24,.92)'; cx.lineWidth = size * .2; cx.strokeText(p, x, yy); x += wd[k]; });
    x = -tot / 2; parts.forEach((p, k) => { cx.fillStyle = k % 2 ? '#ffe27a' : fill; cx.fillText(p, x, yy); x += wd[k]; });
  });
  cx.restore();
}
function drawCounter(t, Bk, Z = 1) {
  const n = C.countUp ? Bk : N - Bk; let sc = Z;
  const lastE = escapes.filter(e => e.t <= t).pop(); if (lastE && (N - lastE.B <= 12 || lastE.last)) sc = Z * (1 + (lastE.last ? .45 : .18) * Math.exp(-(t - lastE.t) / (lastE.last ? .18 : .09)));
  if (tFinal != null && t > tFinal) sc *= 1 + .04 * Math.sin((t - tFinal) * 6);
  cx.save(); cx.translate(CX, CY + 4); cx.scale(sc, sc); cx.font = `900 ${Math.round((n >= 1000 ? 118 : 128) * (C.counterScale || 1))}px IDB, InterV, sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'middle';
  cx.shadowColor = 'rgba(0,0,0,.55)'; cx.shadowBlur = 18; cx.shadowOffsetY = 4; cx.fillStyle = '#ffffff'; cx.fillText(String(n), 0, 0); cx.restore();
}
function drawTexts(t) {
  const h = C.hook; if (h && t < h.t1) { const a = clamp((h.t1 - t) / .35); textBlock(h.txt.split('\n'), 318, 70, 'IDX', a, 1); }
  if (tFinal != null && C.outro && C.outro.txt && t > tFinal + .12) { const d = t - tFinal - .12, sc = 1 + .25 * Math.exp(-d / .09) * Math.cos(d * 30); textBlock([C.outro.txt], 330, 92, 'IDB', clamp(d / .08), sc, '#ffe27a'); }
}
function finale(t) {
  if (tFinal == null || t < tFinal) return; const d = t - tFinal; cx.globalCompositeOperation = 'lighter';
  for (const [k, sp, w] of (MONO ? [...Array(12)].map((_, i) => [i * .07, 2300 - i * 90, 16 - i * .8]) : [[0, 2600, 18], [.08, 1700, 10]])) { const dd = d - k; if (dd < 0 || dd > .9) continue; const r = R0 + sp * dd * (1 - dd * .35), a = Math.max(0, 1 - dd / .9);
    if (MONO) { const [hr, hg, hb] = hsl2rgb(t * 300 + k * 900, 1, .65); cx.strokeStyle = `rgba(${hr | 0},${hg | 0},${hb | 0},${(.85 * a).toFixed(3)})`; } else if (TINT) cx.strokeStyle = tc(.72, .8 * a); else cx.strokeStyle = `rgba(255,226,140,${(.8 * a).toFixed(3)})`; cx.lineWidth = w * a + 2; cx.beginPath(); cx.arc(CX, CY, r, 0, TAU); cx.stroke(); }
  if (MONO || (TINT && !SPEC)) for (let k = 0; k < 200; k++) { const bt = beat(k); if (bt > t) break; if (bt < tFinal + .7) continue; const dd = t - bt; if (dd > 1.6) continue;   // victoire : un anneau par temps (arc-en-ciel, ou dans la teinte)
    const [hr, hg, hb] = MONO ? hsl2rgb(k * 47, 1, .66) : hsl2rgb(TH + (k * 23) % 50 - 25, TS, .62 + .12 * (k % 2)), a = 1 - dd / 1.6; cx.strokeStyle = `rgba(${hr | 0},${hg | 0},${hb | 0},${(.8 * a).toFixed(3)})`; cx.lineWidth = 3 + 7 * a; cx.beginPath(); cx.arc(CX, CY, R0 + 760 * dd * (1 - dd * .22), 0, TAU); cx.stroke(); }
  if (d < .35) { cx.fillStyle = TINT ? tc(.8, .22 * (1 - d / .35), TH, .5) : GOLD ? `rgba(255,230,170,${(.22 * (1 - d / .35)).toFixed(3)})` : `rgba(255,240,255,${(.5 * (1 - d / .35)).toFixed(3)})`; fillAll(); }
  cx.globalCompositeOperation = 'source-over';
}
function vignette() { if (MONO || GOLD || TINT) return; const g = cx.createRadialGradient(CX, CY, H * .3, CX, CY, H * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.38)'); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
// visualiseur final (thème gold) : hexagones, barres radiales en tirets et cadre octogonal, animés par le spectre de la musique (C.viz.file, py/spectrum.py)
const vizA = t => SPEC && tFinal != null ? clamp((t - tFinal - (C.viz.delay || .45)) / .5) : 0;
function poly(n, r, rot) { cx.beginPath(); for (let i = 0; i <= n; i++) { const a = rot + i * TAU / n; i ? cx.lineTo(Math.cos(a) * r, Math.sin(a) * r) : cx.moveTo(Math.cos(a) * r, Math.sin(a) * r); } }
function drawViz(t) {
  const al = vizA(t); if (al <= 0) return; const NB = SPEC.bands, fi = clamp(Math.round(t * SPEC.fps), 0, SPEC.n - 1), e = b => SPEC.data[fi * NB + b] / 255;
  const bass = (e(0) + e(1) + e(2) + e(3)) / 4, mid = (e(10) + e(14) + e(18)) / 3, sc = 1 + .05 * bass, d = t - tFinal;
  cx.save(); cx.translate(CX, CY); cx.scale(sc, sc); cx.globalAlpha = al; cx.lineCap = 'butt';
  const G = a => TINT ? tc(.62, a) : `rgba(240,190,78,${a})`;
  cx.globalCompositeOperation = 'lighter'; let g = cx.createRadialGradient(0, 0, 0, 0, 0, 300); g.addColorStop(0, TINT ? tc(.6, .16 + .2 * bass) : `rgba(255,200,90,${(.16 + .2 * bass).toFixed(3)})`); g.addColorStop(1, TINT ? tc(.55, 0) : 'rgba(255,180,60,0)'); cx.fillStyle = g; cx.fillRect(-320, -320, 640, 640); cx.globalCompositeOperation = 'source-over';
  // barres radiales (spectre en miroir)
  cx.setLineDash([7, 5]); cx.lineWidth = 4.5;
  for (let i = 0; i < 80; i++) { const a = -Math.PI / 2 + i * TAU / 80, k = i < 40 ? i : 79 - i, b = Math.min(NB - 1, Math.floor(k * NB / 40)), v = e(b), L = 14 + 200 * Math.pow(v, 1.3);
    cx.strokeStyle = G((.55 + .45 * v).toFixed(3)); cx.beginPath(); cx.moveTo(Math.cos(a) * 158, Math.sin(a) * 158); cx.lineTo(Math.cos(a) * (158 + L), Math.sin(a) * (158 + L)); cx.stroke(); }
  cx.setLineDash([]);
  // hexagones du centre
  cx.strokeStyle = G(.9); cx.lineWidth = 2.6; poly(6, 112, d * .5); cx.stroke(); cx.lineWidth = 1.8; cx.strokeStyle = G(.6); poly(6, 84, -d * .8 + .3); cx.stroke();
  const hr = 38 * (1 + .35 * bass); g = cx.createRadialGradient(0, 0, 0, 0, 0, hr * 2.4); g.addColorStop(0, TINT ? tc(.72, .55) : 'rgba(255,220,130,.55)'); g.addColorStop(1, TINT ? tc(.6, 0) : 'rgba(255,200,90,0)'); cx.fillStyle = g; cx.fillRect(-hr * 2.4, -hr * 2.4, hr * 4.8, hr * 4.8);
  cx.fillStyle = TINT ? tc(.72, 1) : '#ffd77a'; poly(6, hr, d * .3); cx.fill();
  // cadre octogonal + graduations, grand hexagone, arcs flottants
  cx.strokeStyle = G(.42); cx.lineWidth = 2; poly(8, 410, Math.PI / 8); cx.stroke(); poly(6, 420, Math.PI / 6 + d * .05); cx.stroke();
  cx.strokeStyle = G(.55); cx.lineWidth = 2; for (let i = 0; i < 64; i++) { const a = i * TAU / 64 + d * .05, l = i % 4 ? 8 : 16; cx.beginPath(); cx.moveTo(Math.cos(a) * 372, Math.sin(a) * 372); cx.lineTo(Math.cos(a) * (372 + l), Math.sin(a) * (372 + l)); cx.stroke(); }
  cx.lineWidth = 3.5; for (let i = 0; i < 9; i++) { const a = i * TAU / 9 - d * (.25 + .05 * (i % 3)), r = 470 + 18 * Math.sin(d * 2 + i) + 30 * mid; cx.strokeStyle = G((.5 + .4 * mid).toFixed(3)); cx.beginPath(); cx.arc(0, 0, r, a, a + .22); cx.stroke(); }
  cx.restore();
}
let ZC = 1;
function fillAll() { cx.fillRect(CX - CX / ZC - 2, CY - CY / ZC - 2, W / ZC + 4, H / ZC + 4); }
function zoomAt(t) {
  const z = C.zoom; if (!z) return 1; const tz = z.at || tFinal || TEND, u = z.by === 'count' ? clamp(Fat(t) / N) : Math.max(0, t / tz);
  return z.from * Math.pow(z.to / z.from, Math.pow(u, z.curve || 1.3));
}
function frame(t) {
  const F = Fat(t), Bk = broken(t), Z = zoomAt(t); drawBg(t);
  cx.save(); cx.translate(CX, CY); cx.scale(Z, Z); cx.translate(-CX, -CY); ZC = Z;
  const I = glow(t), VA = vizA(t); drawRings(t, F, Bk, I); cx.globalAlpha = 1 - VA; drawCore(t, F, I); cx.globalAlpha = 1; finale(t); drawXBalls(t); drawSparks(t); drawBall(t);
  cx.restore(); ZC = 1;
  vignette(); if (VA < 1) { cx.globalAlpha = 1 - VA; drawCounter(t, Bk, Z); cx.globalAlpha = 1; } drawViz(t); drawTexts(t);
}
const TOTAL = (C.outro && C.outro.total) || (tFinal + 4);
window.frameAt = t => { frame(t); return comp.toDataURL('image/jpeg', .95).slice(23); };
window.pngAt = t => { frame(t); return comp.toDataURL('image/png').slice(22); };
window.coverAt = t => { frame(t); return comp.toDataURL('image/png').slice(22); };
window.timeline = () => ({
  total: TOTAL, fps: FPS, shots: casc.map((c, i) => ({ id: 'c' + i, t0: c.t0, t1: c.t1 })), music: C.music,
  bounces: bounces.map(b => ({ t: +b.t.toFixed(4), first: b.first, pan: +(Math.cos(b.a) * .5).toFixed(3) })),
  escapes: escapes.map(e => ({ t: +e.t.toFixed(4), n: e.n, left: N - e.B, last: e.last })),
  breaks: Array.from(tBreak).filter(x => x < 1e8).map(x => +x.toFixed(4)), final: tFinal,
  pops: XB ? XB.ev.filter(e => e.k !== 'burst').map(e => ({ t: +e.t.toFixed(4), k: e.k, pan: +clamp(e.x / R0, -1, 1).toFixed(3) })) : []
});
window.debugState = t => ({ F: Fat(t), B: broken(t), ball: ballAt(t), rate: rateAt(t) });
window.ready = true;
